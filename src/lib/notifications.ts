import type { NotificationType, Prisma } from "@prisma/client";
import { mutualsWith, type Mutuals, type Person } from "@/lib/connections";
import { emojiFor } from "@/lib/posts";
import { prisma } from "@/lib/prisma";
import { visibleNotifications } from "@/lib/visibility";

export type NotificationView = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl: string | null;
  read: boolean;
  createdAt: string;
  /** Hace cuánto llegó, en milisegundos, medido en el servidor. */
  ageMs: number;
  /** Llegó en las últimas 24 horas (sección "Nuevas"). */
  recent: boolean;
  actor: Person | null;
  /** En reacciones: la que tiene puesta ahora esa persona. */
  emoji: string | null;
  /** En comentarios: lo que escribió. */
  excerpt: string | null;
  /** Solo en solicitudes de seguimiento: si aún espera respuesta. */
  request: { connectionId: string; mutuals: Mutuals } | null;
  accepted: boolean;
};

const DAY = 86_400_000;

/** Los avisos de una persona, listos para mostrar. */
export async function listNotifications(
  userId: string,
  take = 30,
  db: Prisma.TransactionClient = prisma
): Promise<NotificationView[]> {
  const rows = await db.notification.findMany({
    where: visibleNotifications(userId),
    include: {
      actor: { select: { id: true, name: true, avatarUrl: true } },
      comment: { select: { text: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });

  const askers = rows.flatMap((n) =>
    n.type === "CONNECTION_REQUEST" && n.actorId ? [n.actorId] : []
  );
  const connections = askers.length
    ? await db.connection.findMany({
        where: { addresseeId: userId, requesterId: { in: askers } },
        select: { id: true, requesterId: true, status: true },
      })
    : [];
  const mutuals = await mutualsWith(
    userId,
    connections.filter((c) => c.status === "PENDING").map((c) => c.requesterId),
    db
  );

  const reacted = rows.filter(
    (n) => n.type === "POST_REACTION" && n.messageId && n.actorId
  );
  const reactions = reacted.length
    ? await db.postReaction.findMany({
        where: {
          messageId: { in: reacted.map((n) => n.messageId!) },
          userId: { in: reacted.map((n) => n.actorId!) },
        },
        select: { messageId: true, userId: true, type: true },
      })
    : [];

  const onComments = rows.filter(
    (n) => n.type === "COMMENT_REACTION" && n.commentId && n.actorId
  );
  const commentReactions = onComments.length
    ? await db.commentReaction.findMany({
        where: {
          commentId: { in: onComments.map((n) => n.commentId!) },
          userId: { in: onComments.map((n) => n.actorId!) },
        },
        select: { commentId: true, userId: true, type: true },
      })
    : [];

  // Los botones van solo en el aviso más nuevo de cada solicitud.
  const used = new Set<string>();
  const now = Date.now();

  return rows.map((n) => {
    const connection =
      n.type === "CONNECTION_REQUEST" && n.actorId && !used.has(n.actorId)
        ? connections.find((c) => c.requesterId === n.actorId)
        : undefined;
    if (connection) used.add(connection.requesterId);
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      linkUrl: n.linkUrl,
      read: n.read,
      createdAt: n.createdAt.toISOString(),
      ageMs: now - n.createdAt.getTime(),
      recent: now - n.createdAt.getTime() < DAY,
      actor: n.actor,
      emoji: (() => {
        const type =
          n.type === "POST_REACTION"
            ? reactions.find(
                (r) => r.messageId === n.messageId && r.userId === n.actorId
              )?.type
            : n.type === "COMMENT_REACTION"
              ? commentReactions.find(
                  (r) => r.commentId === n.commentId && r.userId === n.actorId
                )?.type
              : null;
        return type ? emojiFor(type) : null;
      })(),
      excerpt: n.comment?.text ?? null,
      request:
        connection?.status === "PENDING"
          ? {
              connectionId: connection.id,
              mutuals: mutuals.get(connection.requesterId) ?? {
                count: 0,
                sample: [],
              },
            }
          : null,
      accepted: connection?.status === "ACCEPTED",
    };
  });
}

export async function notifyGuardianInvite(opts: {
  guardianEmail: string;
  guardianToken: string;
  ownerId: string;
  ownerName: string;
}) {
  const account = await prisma.user.findUnique({
    where: { email: opts.guardianEmail.toLowerCase() },
    select: { id: true },
  });
  if (!account) return false;

  await prisma.notification.create({
    data: {
      userId: account.id,
      actorId: opts.ownerId,
      type: "GUARDIAN_INVITE",
      title: "Te invitaron a ser guardián",
      body: `${opts.ownerName} te designó como guardián en Akashia.`,
      linkUrl: `/guardian/${opts.guardianToken}`,
    },
  });
  return true;
}

export async function notifyFollowRequest(opts: {
  toUserId: string;
  fromId: string;
  fromName: string;
}) {
  await prisma.notification.create({
    data: {
      userId: opts.toUserId,
      actorId: opts.fromId,
      type: "CONNECTION_REQUEST",
      title: "Quieren seguirte",
      body: `${opts.fromName} quiere seguirte en Akashia.`,
      linkUrl: "/dashboard/connections",
    },
  });
}

export async function notifyFollowInvite(opts: {
  toUserId: string;
  fromId: string;
  fromName: string;
}) {
  await prisma.notification.create({
    data: {
      userId: opts.toUserId,
      actorId: opts.fromId,
      type: "FOLLOW_INVITE",
      title: "Invitación para seguir",
      body: `${opts.fromName} te invita a seguirle en Akashia.`,
      // Su página, donde está el botón "Seguir".
      linkUrl: `/memorial/${opts.fromId}`,
    },
  });
}

export async function notifyFollowAccepted(opts: {
  toUserId: string;
  fromId: string;
  fromName: string;
}) {
  await prisma.notification.create({
    data: {
      userId: opts.toUserId,
      actorId: opts.fromId,
      type: "CONNECTION_ACCEPTED",
      title: "Solicitud aceptada",
      body: `${opts.fromName} aceptó tu solicitud. Ya puedes ver sus historias.`,
      linkUrl: "/inicio",
    },
  });
}

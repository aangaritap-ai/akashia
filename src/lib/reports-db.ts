import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { filesOwnedBy } from "@/lib/own-files";
import { postLink } from "@/lib/posts";
import { findVisiblePost } from "@/lib/posts-db";
import {
  REPORT_KEEP_DAYS,
  type ModerationAction,
  type ReportKind,
  type ReportReasonKind,
} from "@/lib/reports";
import { canViewStory } from "@/lib/stories";
import { textsFor, toLocale } from "@/lib/translator";
import { isStorageUrl } from "@/lib/uploads";
import { visibleUser } from "@/lib/visibility";

type Db = Prisma.TransactionClient;

type Target = {
  /** La cuenta responsable; vacía en mensajes dejados sin sesión. */
  reportedId: string | null;
  excerpt: string | null;
  imageUrl: string | null;
  /** Vacío en los mensajes del chat: nadie más puede abrirlos. */
  linkUrl: string | null;
};

const MAX_EXCERPT = 2000;

const joined = (...parts: (string | null | undefined)[]) =>
  parts.filter(Boolean).join("\n").slice(0, MAX_EXCERPT) || null;

/** Lo que se quiere reportar, solo si quien reporta puede verlo. */
async function findTarget(
  type: ReportKind,
  id: string,
  viewerId: string,
  db: Db
): Promise<Target | null> {
  if (type === "USER") {
    const user = await db.user.findFirst({
      where: { AND: [{ id }, visibleUser(viewerId)] },
      select: { name: true, motto: true, bio: true, avatarUrl: true },
    });
    return (
      user && {
        reportedId: id,
        excerpt: joined(user.name, user.motto, user.bio),
        imageUrl: user.avatarUrl,
        linkUrl: `/memorial/${id}`,
      }
    );
  }

  if (type === "PET") {
    const pet = await db.pet.findFirst({
      where: { id, owner: visibleUser(viewerId) },
      select: { ownerId: true, name: true, story: true, photoUrl: true },
    });
    return (
      pet && {
        reportedId: pet.ownerId,
        excerpt: joined(pet.name, pet.story),
        imageUrl: pet.photoUrl,
        linkUrl: `/huellitas/${id}`,
      }
    );
  }

  if (type === "MESSAGE") {
    // Solo quien lo recibió, y solo ese mensaje.
    const message = await db.chatMessage.findFirst({
      where: {
        id,
        sender: visibleUser(viewerId),
        conversation: { OR: [{ userAId: viewerId }, { userBId: viewerId }] },
      },
      select: {
        senderId: true,
        text: true,
        imageUrl: true,
        sender: { select: { name: true } },
      },
    });
    return (
      message && {
        reportedId: message.senderId,
        excerpt: joined(`${message.sender.name}: ${message.text}`),
        imageUrl: message.imageUrl,
        linkUrl: null,
      }
    );
  }

  if (type === "STORY") {
    const story = await db.story.findUnique({
      where: { id },
      select: {
        authorId: true,
        expiresAt: true,
        caption: true,
        imageUrl: true,
        videoUrl: true,
        sharedMessageId: true,
        shared: {
          select: {
            id: true,
            ownerId: true,
            petId: true,
            authorName: true,
            message: true,
            imageUrl: true,
          },
        },
      },
    });
    if (!story || !(await canViewStory(viewerId, story, db))) return null;
    const { shared } = story;
    return {
      reportedId: story.authorId,
      excerpt: shared
        ? `Compartida de ${shared.authorName}: ${shared.message}`
        : story.caption,
      imageUrl: shared ? shared.imageUrl : story.imageUrl,
      // En los videos, el enlace abre el video.
      linkUrl: shared
        ? postLink(shared)
        : (story.videoUrl ?? `/memorial/${story.authorId}`),
    };
  }

  if (type === "COMMENT") {
    const comment = await db.postComment.findFirst({
      where: { id, user: visibleUser(viewerId) },
      select: {
        userId: true,
        text: true,
        messageId: true,
        user: { select: { name: true } },
      },
    });
    const post =
      comment && (await findVisiblePost(comment.messageId, viewerId, db));
    if (!comment || !post) return null;
    return {
      reportedId: comment.userId,
      excerpt: joined(`${comment.user.name}: ${comment.text}`),
      imageUrl: null,
      linkUrl: postLink(post),
    };
  }

  const post = await findVisiblePost(id, viewerId, db);
  if (!post) return null;
  const message = await db.memorialMessage.findUniqueOrThrow({
    where: { id },
    select: {
      authorId: true,
      byOwner: true,
      authorName: true,
      message: true,
      imageUrl: true,
    },
  });
  return {
    reportedId: message.authorId ?? (message.byOwner ? post.ownerId : null),
    excerpt: joined(`${message.authorName}: ${message.message}`),
    imageUrl: message.imageUrl,
    linkUrl: postLink(post),
  };
}

async function notifyModerators(db: Db) {
  const moderators = await db.user.findMany({
    where: { isModerator: true },
    select: { id: true, locale: true },
  });
  for (const moderator of moderators) {
    const texts = textsFor(toLocale(moderator.locale), "saved");
    await db.notification.create({
      data: {
        userId: moderator.id,
        type: "NEW_REPORT",
        title: texts("reportTitle"),
        body: texts("reportBody"),
        linkUrl: "/dashboard/moderacion",
      },
    });
  }
}

/**
 * Guarda un reporte y avisa a quien modera. Repetir el mismo reporte
 * mientras sigue abierto solo actualiza el motivo.
 */
export async function createReport(
  report: {
    reporterId: string;
    type: ReportKind;
    targetId: string;
    reason: ReportReasonKind;
    details?: string | null;
  },
  db: Db = prisma
): Promise<
  { isNew: boolean; reportedId: string | null } | { error: "gone" | "own" }
> {
  const { reporterId, type, targetId, reason } = report;
  const target = await findTarget(type, targetId, reporterId, db);
  if (!target) return { error: "gone" };
  if (target.reportedId === reporterId) return { error: "own" };

  const key = { reporterId, targetType: type, targetId };
  const existing = await db.report.findUnique({
    where: { reporterId_targetType_targetId: key },
    select: { status: true },
  });
  const data = {
    ...target,
    reason,
    details: report.details || null,
    status: "OPEN" as const,
    action: null,
    resolvedAt: null,
    createdAt: new Date(),
  };
  await db.report.upsert({
    where: { reporterId_targetType_targetId: key },
    create: { ...key, ...data },
    update: data,
  });

  const isNew = existing?.status !== "OPEN";
  if (isNew) await notifyModerators(db);
  return { isNew, reportedId: target.reportedId };
}

export async function isModerator(userId: string, db: Db = prisma) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isModerator: true },
  });
  return user?.isModerator === true;
}

export function openReportCount(db: Db = prisma) {
  return db.report.count({ where: { status: "OPEN" } });
}

const listInclude = {
  reporter: { select: { id: true, name: true } },
  reported: {
    select: { id: true, name: true, suspendedAt: true, isModerator: true },
  },
} as const;

/** Lo pendiente (lo de menores primero) y lo último que se resolvió. */
export async function listReports(db: Db = prisma) {
  const open = await db.report.findMany({
    where: { status: "OPEN" },
    include: listInclude,
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  const resolved = await db.report.findMany({
    where: { status: "RESOLVED" },
    include: listInclude,
    orderBy: { resolvedAt: "desc" },
    take: 20,
  });
  const urgent = (r: { reason: string }) =>
    r.reason === "CHILD_SAFETY" ? 0 : 1;
  return { open: open.sort((a, b) => urgent(a) - urgent(b)), resolved };
}

export function listSuspended(db: Db = prisma) {
  return db.user.findMany({
    where: { suspendedAt: { not: null } },
    select: { id: true, name: true, avatarUrl: true, suspendedAt: true },
    orderBy: { suspendedAt: "desc" },
  });
}

const stored = (urls: (string | null | undefined)[]) =>
  urls.filter((url): url is string => !!url && isStorageUrl(url));

/** Borra lo reportado. Devuelve los archivos que sobran. */
async function removeTarget(
  type: ReportKind,
  id: string,
  db: Db
): Promise<string[]> {
  if (type === "COMMENT") {
    await db.postComment.deleteMany({ where: { id } });
    return [];
  }
  if (type === "MESSAGE") {
    const message = await db.chatMessage.findUnique({
      where: { id },
      select: { imageUrl: true },
    });
    if (!message) return [];
    await db.chatMessage.delete({ where: { id } });
    return stored([message.imageUrl]);
  }
  if (type === "POST") {
    const message = await db.memorialMessage.findUnique({
      where: { id },
      select: { imageUrl: true },
    });
    if (!message) return [];
    await db.memorialMessage.delete({ where: { id } });
    const [photo] = stored([message.imageUrl]);
    // La foto se borra solo si es de la carpeta de mensajes y nadie más la usa.
    return photo &&
      new URL(photo).pathname.startsWith("/memorial/") &&
      (await db.memorialMessage.count({ where: { imageUrl: photo } })) === 0
      ? [photo]
      : [];
  }
  if (type === "STORY") {
    const story = await db.story.findUnique({
      where: { id },
      select: { imageUrl: true, videoUrl: true },
    });
    if (!story) return [];
    await db.story.delete({ where: { id } });
    return stored([story.imageUrl, story.videoUrl]);
  }
  if (type === "PET") {
    // La página de la mascota se conserva, sin la foto ni el texto.
    const pet = await db.pet.findUnique({
      where: { id },
      select: { ownerId: true, photoUrl: true },
    });
    if (!pet) return [];
    await db.pet.update({
      where: { id },
      data: { photoUrl: null, story: null },
    });
    return filesOwnedBy(pet.ownerId, [pet.photoUrl]);
  }
  // Una persona: se vacía lo que escribió y subió a su perfil.
  const user = await db.user.findUnique({
    where: { id },
    select: { avatarUrl: true, coverUrl: true },
  });
  if (!user) return [];
  await db.user.update({
    where: { id },
    data: { avatarUrl: null, coverUrl: null, bio: null, motto: null },
  });
  return filesOwnedBy(id, [user.avatarUrl, user.coverUrl]);
}

/**
 * Atiende un reporte. Vale para todos los reportes abiertos sobre lo mismo.
 * Quien llama ya comprobó que quien lo pide modera.
 */
export async function resolveReport(
  reportId: string,
  action: ModerationAction,
  db: Db = prisma
): Promise<
  { files: string[] } | { error: "gone" | "noAccount" | "moderator" }
> {
  const report = await db.report.findUnique({
    where: { id: reportId },
    include: { reported: { select: { id: true, isModerator: true } } },
  });
  if (!report) return { error: "gone" };

  let files: string[] = [];
  if (action === "suspend") {
    if (!report.reported) return { error: "noAccount" };
    if (report.reported.isModerator) return { error: "moderator" };
    await db.user.updateMany({
      where: { id: report.reported.id, suspendedAt: null },
      data: { suspendedAt: new Date() },
    });
  } else if (action === "remove") {
    files = await removeTarget(report.targetType, report.targetId, db);
  }

  await db.report.updateMany({
    where: {
      OR: [
        { id: report.id },
        {
          targetType: report.targetType,
          targetId: report.targetId,
          status: "OPEN",
        },
      ],
    },
    data: {
      status: "RESOLVED",
      action:
        action === "remove"
          ? "REMOVED"
          : action === "suspend"
            ? "SUSPENDED"
            : "DISMISSED",
      resolvedAt: new Date(),
    },
  });
  return { files };
}

export async function reactivateUser(userId: string, db: Db = prisma) {
  const result = await db.user.updateMany({
    where: { id: userId, suspendedAt: { not: null } },
    data: { suspendedAt: null },
  });
  return result.count > 0;
}

/** Borra los reportes resueltos hace más de un año. Lo llama la tarea diaria. */
export async function cleanupOldReports(db: Db = prisma) {
  const result = await db.report.deleteMany({
    where: {
      status: "RESOLVED",
      resolvedAt: {
        lt: new Date(Date.now() - REPORT_KEEP_DAYS * 86_400_000),
      },
    },
  });
  return result.count;
}

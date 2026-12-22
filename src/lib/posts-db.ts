import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  emptySummary,
  postLink,
  type Activity,
  type CommentView,
  type ReactionKind,
  type Reactor,
} from "@/lib/posts";
import { visibleMessage, visibleUser } from "@/lib/visibility";

type Db = Prisma.TransactionClient;

export type Post = { id: string; ownerId: string; petId: string | null };

const MAX_LISTED = 200;
const personSelect = { id: true, name: true, avatarUrl: true } as const;

/**
 * Única regla de visibilidad: una publicación privada solo la ve (y solo la
 * comenta o reacciona) el dueño de la página, y nadie ve lo de las cuentas
 * suspendidas o con un bloqueo de por medio.
 */
export function findVisiblePost(
  messageId: string,
  viewerId: string | null,
  db: Db = prisma
): Promise<Post | null> {
  return db.memorialMessage.findFirst({
    where: {
      id: messageId,
      OR: [{ isPublic: true }, ...(viewerId ? [{ ownerId: viewerId }] : [])],
      AND: [visibleMessage(viewerId)],
    },
    select: { id: true, ownerId: true, petId: true },
  });
}

/** Agrega a cada publicación sus reacciones y cuántos comentarios tiene. */
export async function withActivity<T extends { id: string }>(
  posts: T[],
  viewerId: string | null,
  db: Db = prisma
): Promise<(T & { activity: Activity })[]> {
  const ids = posts.map((p) => p.id);
  if (ids.length === 0) return [];

  // Una consulta tras otra: dentro de una transacción no pueden ir a la vez.
  const reactions = await db.postReaction.groupBy({
    by: ["messageId", "type"],
    where: {
      messageId: { in: ids },
      type: { not: null },
      user: visibleUser(viewerId),
    },
    _count: { _all: true },
  });
  const mine = viewerId
    ? await db.postReaction.findMany({
        where: {
          messageId: { in: ids },
          userId: viewerId,
          type: { not: null },
        },
        select: { messageId: true, type: true },
      })
    : [];
  const comments = await db.postComment.groupBy({
    by: ["messageId"],
    where: { messageId: { in: ids }, user: visibleUser(viewerId) },
    _count: { _all: true },
  });

  const activity = new Map<string, Activity>(
    ids.map((id) => [id, { reactions: emptySummary(), comments: 0 }])
  );
  for (const row of reactions) {
    activity.get(row.messageId)!.reactions.counts[row.type!] = row._count._all;
  }
  for (const row of mine) {
    activity.get(row.messageId)!.reactions.mine = row.type;
  }
  for (const row of comments) {
    activity.get(row.messageId)!.comments = row._count._all;
  }
  return posts.map((p) => ({ ...p, activity: activity.get(p.id)! }));
}

/**
 * Pone, cambia o quita la reacción de una persona. La primera vez avisa al
 * dueño. Quien llama ya comprobó que puede ver la publicación.
 */
export async function setReaction(
  reaction: {
    post: Post;
    userId: string;
    userName: string;
    type: ReactionKind | null;
  },
  db: Db = prisma
) {
  const { post, userId, type } = reaction;
  const key = { messageId: post.id, userId };
  // Primero la fila: dos toques a la vez no crean dos.
  await db.postReaction.createMany({ data: [key], skipDuplicates: true });
  await db.postReaction.update({
    where: { messageId_userId: key },
    data: { type },
  });

  if (type && post.ownerId !== userId) {
    // Solo avisa quien logra marcar "ya avisado".
    const claimed = await db.postReaction.updateMany({
      where: { ...key, notified: false },
      data: { notified: true },
    });
    if (claimed.count > 0) {
      await db.notification.create({
        data: {
          userId: post.ownerId,
          actorId: userId,
          messageId: post.id,
          type: "POST_REACTION",
          title: "Nueva reacción",
          body: `${reaction.userName} reaccionó a tu publicación.`,
          linkUrl: postLink(post),
        },
      });
    }
  }

  const [updated] = await withActivity([{ id: post.id }], userId, db);
  return updated.activity.reactions;
}

/** Las reacciones de cada comentario, sin las de quienes no veo. */
async function commentReactions(ids: string[], viewerId: string | null, db: Db) {
  const summaries = new Map(ids.map((id) => [id, emptySummary()]));
  if (ids.length === 0) return summaries;
  const counts = await db.commentReaction.groupBy({
    by: ["commentId", "type"],
    where: {
      commentId: { in: ids },
      type: { not: null },
      user: visibleUser(viewerId),
    },
    _count: { _all: true },
  });
  for (const row of counts) {
    summaries.get(row.commentId)!.counts[row.type!] = row._count._all;
  }
  const mine = viewerId
    ? await db.commentReaction.findMany({
        where: {
          commentId: { in: ids },
          userId: viewerId,
          type: { not: null },
        },
        select: { commentId: true, type: true },
      })
    : [];
  for (const row of mine) summaries.get(row.commentId)!.mine = row.type;
  return summaries;
}

/** Un comentario que quien mira puede ver, con su publicación. */
export async function findVisibleComment(
  commentId: string,
  viewerId: string,
  db: Db = prisma
) {
  const comment = await db.postComment.findFirst({
    where: { id: commentId, user: visibleUser(viewerId) },
    select: { id: true, userId: true, messageId: true },
  });
  if (!comment) return null;
  const post = await findVisiblePost(comment.messageId, viewerId, db);
  return post && { id: comment.id, authorId: comment.userId, post };
}

/**
 * Pone, cambia o quita la reacción a un comentario. La primera vez avisa a
 * quien lo escribió. Quien llama ya comprobó que puede verlo.
 */
export async function setCommentReaction(
  reaction: {
    comment: { id: string; authorId: string; post: Post };
    userId: string;
    userName: string;
    type: ReactionKind | null;
  },
  db: Db = prisma
) {
  const { comment, userId, type } = reaction;
  const key = { commentId: comment.id, userId };
  // Primero la fila: dos toques a la vez no crean dos.
  await db.commentReaction.createMany({ data: [key], skipDuplicates: true });
  await db.commentReaction.update({
    where: { commentId_userId: key },
    data: { type },
  });

  if (type && comment.authorId !== userId) {
    const claimed = await db.commentReaction.updateMany({
      where: { ...key, notified: false },
      data: { notified: true },
    });
    if (claimed.count > 0) {
      await db.notification.create({
        data: {
          userId: comment.authorId,
          actorId: userId,
          messageId: comment.post.id,
          commentId: comment.id,
          type: "COMMENT_REACTION",
          title: "Nueva reacción",
          body: `${reaction.userName} reaccionó a tu comentario.`,
          linkUrl: postLink(comment.post),
        },
      });
    }
  }

  return (await commentReactions([comment.id], userId, db)).get(comment.id)!;
}

/** Guarda un comentario y avisa al dueño de la publicación. */
export async function addComment(
  comment: { post: Post; userId: string; text: string },
  db: Db = prisma
): Promise<CommentView> {
  const { post, userId, text } = comment;
  const created = await db.postComment.create({
    data: { messageId: post.id, userId, text },
    include: { user: { select: personSelect } },
  });
  if (post.ownerId !== userId) {
    await db.notification.create({
      data: {
        userId: post.ownerId,
        actorId: userId,
        messageId: post.id,
        commentId: created.id,
        type: "POST_COMMENT",
        title: "Nuevo comentario",
        body: `${created.user.name} comentó tu publicación.`,
        linkUrl: postLink(post),
      },
    });
  }
  return {
    id: created.id,
    text: created.text,
    createdAt: created.createdAt.toISOString(),
    author: created.user,
    canDelete: true,
    canReport: false,
    reactions: emptySummary(),
  };
}

/** Los comentarios de una publicación, del más antiguo al más nuevo. */
export async function listComments(
  post: Post,
  viewerId: string | null,
  db: Db = prisma
): Promise<CommentView[]> {
  const rows = await db.postComment.findMany({
    where: { messageId: post.id, user: visibleUser(viewerId) },
    include: { user: { select: personSelect } },
    // Si hay demasiados, se muestran los más recientes.
    orderBy: { createdAt: "desc" },
    take: MAX_LISTED,
  });
  const reactions = await commentReactions(
    rows.map((c) => c.id),
    viewerId,
    db
  );
  return rows.reverse().map((c) => ({
    reactions: reactions.get(c.id)!,
    id: c.id,
    text: c.text,
    createdAt: c.createdAt.toISOString(),
    author: c.user,
    canDelete: viewerId === c.userId || viewerId === post.ownerId,
    canReport: viewerId !== c.userId,
  }));
}

/** Lo borra quien lo escribió o el dueño de la publicación; su aviso también. */
export async function deleteComment(
  commentId: string,
  userId: string,
  db: Db = prisma
) {
  const result = await db.postComment.deleteMany({
    where: {
      id: commentId,
      OR: [{ userId }, { message: { ownerId: userId } }],
    },
  });
  return result.count > 0;
}

/** Quién reaccionó, para cualquiera que pueda ver la publicación, con lo que
 * cada quien es para mí (si la sigo, si me sigue). Null si no la puede ver. */
export async function listReactors(
  messageId: string,
  viewerId: string,
  db: Db = prisma
): Promise<Reactor[] | null> {
  if (!(await findVisiblePost(messageId, viewerId, db))) return null;
  const rows = await db.postReaction.findMany({
    where: { messageId, type: { not: null }, user: visibleUser(viewerId) },
    orderBy: { createdAt: "desc" },
    take: MAX_LISTED,
    select: { type: true, user: { select: personSelect } },
  });
  const ids = rows.map((r) => r.user.id).filter((id) => id !== viewerId);
  const following = await db.connection.findMany({
    where: { requesterId: viewerId, addresseeId: { in: ids } },
    select: { addresseeId: true, status: true },
  });
  const followers = await db.connection.findMany({
    where: { addresseeId: viewerId, requesterId: { in: ids } },
    select: { requesterId: true, status: true },
  });
  const invites = await db.notification.findMany({
    where: { type: "FOLLOW_INVITE", actorId: viewerId, userId: { in: ids } },
    select: { userId: true },
  });

  return rows.map((r) => {
    const mine = following.find((c) => c.addresseeId === r.user.id);
    const theirs = followers.find((c) => c.requesterId === r.user.id);
    return {
      ...r.user,
      type: r.type as ReactionKind,
      isMe: r.user.id === viewerId,
      follow: !mine ? "none" : mine.status === "ACCEPTED" ? "following" : "sent",
      followsMe: !theirs ? "no" : theirs.status === "ACCEPTED" ? "yes" : "asked",
      invited: invites.some((i) => i.userId === r.user.id),
    };
  });
}

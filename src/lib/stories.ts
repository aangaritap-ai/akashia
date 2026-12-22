import { del } from "@vercel/blob";
import type { Prisma } from "@prisma/client";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads";
import { prisma } from "@/lib/prisma";
import { getFollowingIds, isFollowing } from "@/lib/connections";
import { notHidden, visibleMessage, visibleUser } from "@/lib/visibility";
import { postLink } from "@/lib/posts";

export const STORY_HOURS = 24;
export const MAX_CAPTION = 140;
export const MAX_STORY_IMAGE_BYTES = MAX_UPLOAD_BYTES;
export const MAX_ACTIVE_STORIES = 20; // por persona
export const STORY_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type StoryDTO = {
  id: string;
  /** La foto; en los videos, su portada. Vacío si comparte una publicación. */
  imageUrl: string | null;
  /** La publicación compartida, con el nombre de quien la escribió. */
  shared: {
    name: string;
    avatarUrl: string | null;
    message: string;
    imageUrl: string | null;
    href: string;
  } | null;
  videoUrl: string | null;
  caption: string | null;
  createdAt: string;
  seen: boolean;
  /** Si quien mira le dio "me gusta". */
  liked: boolean;
  /** A quiénes les gustó; solo se llena en las historias propias. */
  likes: { name: string; avatarUrl: string | null }[];
};

export type StoryGroup = {
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  isMine: boolean;
  hasUnseen: boolean;
  stories: StoryDTO[];
};

/** Historias activas (no vencidas) que `userId` puede ver: las suyas y las de
 * las personas que sigue (con aprobación), agrupadas por autor. Mías primero;
 * luego las que tienen historias sin ver; luego por la más reciente. */
export async function getVisibleStories(userId: string): Promise<StoryGroup[]> {
  const followingIds = await getFollowingIds(userId);

  const stories = await prisma.story.findMany({
    where: {
      authorId: { in: [userId, ...followingIds] },
      expiresAt: { gt: new Date() },
      // Lo compartido solo se ve si quien mira puede ver la publicación.
      OR: [
        { sharedMessageId: null },
        {
          shared: {
            AND: [
              { isPublic: true },
              visibleMessage(userId),
              notHidden(userId),
            ],
          },
        },
      ],
    },
    orderBy: { createdAt: "asc" },
    include: {
      shared: {
        select: {
          id: true,
          ownerId: true,
          petId: true,
          byOwner: true,
          authorName: true,
          message: true,
          imageUrl: true,
          owner: { select: { name: true, avatarUrl: true } },
        },
      },
      author: { select: { id: true, name: true, avatarUrl: true } },
      views: { where: { viewerId: userId }, select: { likedAt: true } },
    },
  });

  // Quién dio "me gusta" se consulta aparte y solo para mis historias.
  const myLikes = await prisma.storyView.findMany({
    where: {
      likedAt: { not: null },
      viewer: visibleUser(userId),
      storyId: {
        in: stories.filter((s) => s.authorId === userId).map((s) => s.id),
      },
    },
    orderBy: { likedAt: "desc" },
    select: {
      storyId: true,
      viewer: { select: { name: true, avatarUrl: true } },
    },
  });

  const groups = new Map<string, StoryGroup>();
  for (const s of stories) {
    const isMine = s.authorId === userId;
    let group = groups.get(s.authorId);
    if (!group) {
      group = {
        authorId: s.authorId,
        authorName: s.author.name,
        authorAvatarUrl: s.author.avatarUrl,
        isMine,
        hasUnseen: false,
        stories: [],
      };
      groups.set(s.authorId, group);
    }
    // Las propias nunca cuentan como "sin ver".
    const seen = isMine || s.views.length > 0;
    if (!seen) group.hasUnseen = true;
    group.stories.push({
      id: s.id,
      imageUrl: s.imageUrl,
      videoUrl: s.videoUrl,
      shared: s.shared
        ? {
            name: s.shared.byOwner ? s.shared.owner.name : s.shared.authorName,
            avatarUrl: s.shared.byOwner ? s.shared.owner.avatarUrl : null,
            message: s.shared.message,
            imageUrl: s.shared.imageUrl,
            href: postLink(s.shared),
          }
        : null,
      caption: s.caption,
      createdAt: s.createdAt.toISOString(),
      seen,
      liked: Boolean(s.views[0]?.likedAt),
      likes: myLikes.filter((l) => l.storyId === s.id).map((l) => l.viewer),
    });
  }

  const latest = (g: StoryGroup) => g.stories[g.stories.length - 1].createdAt;
  return [...groups.values()].sort((a, b) => {
    if (a.isMine !== b.isMine) return a.isMine ? -1 : 1;
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return latest(b).localeCompare(latest(a));
  });
}

/** Única regla de visibilidad: la historia no venció y quien mira es el
 * autor o lo sigue (con su aprobación). */
export async function canViewStory(
  viewerId: string,
  story: {
    authorId: string;
    expiresAt: Date;
    sharedMessageId: string | null;
  },
  db: Prisma.TransactionClient = prisma
): Promise<boolean> {
  if (story.expiresAt.getTime() <= Date.now()) return false;
  if (story.sharedMessageId) {
    const post = await publicPost(story.sharedMessageId, viewerId, db);
    if (!post) return false;
  }
  if (viewerId === story.authorId) return true;
  return isFollowing(viewerId, story.authorId, db);
}

/** Solo lo público se comparte, y solo lo ve quien puede ver a su autor. */
function publicPost(
  messageId: string,
  viewerId: string,
  db: Prisma.TransactionClient
) {
  return db.memorialMessage.findFirst({
    where: {
      id: messageId,
      isPublic: true,
      AND: [visibleMessage(viewerId)],
    },
    select: { id: true },
  });
}

/** Pone una publicación pública en las historias de quien la comparte. */
export async function shareToStory(
  userId: string,
  messageId: string,
  db: Prisma.TransactionClient = prisma
): Promise<"ok" | "notFound" | "tooMany"> {
  const post = await publicPost(messageId, userId, db);
  if (!post) return "notFound";
  const active = { authorId: userId, expiresAt: { gt: new Date() } };
  // Ya está: no se repite.
  const already = await db.story.findFirst({
    where: { ...active, sharedMessageId: post.id },
    select: { id: true },
  });
  if (already) return "ok";
  if ((await db.story.count({ where: active })) >= MAX_ACTIVE_STORIES) {
    return "tooMany";
  }
  await db.story.create({
    data: {
      authorId: userId,
      sharedMessageId: post.id,
      expiresAt: new Date(Date.now() + STORY_HOURS * 60 * 60 * 1000),
    },
  });
  return "ok";
}

/**
 * Pone o quita el "me gusta" de una persona. La primera vez avisa al autor.
 * Quien llama ya comprobó que puede ver la historia y que no es la suya.
 */
export async function setStoryLike(
  like: {
    storyId: string;
    authorId: string;
    viewerId: string;
    viewerName: string;
    liked: boolean;
  },
  db: Prisma.TransactionClient = prisma
) {
  const { storyId, viewerId, liked } = like;
  const likedAt = liked ? new Date() : null;
  // Primero la fila (puede estar creándose a la vez al marcarla como vista).
  await db.storyView.createMany({
    data: [{ storyId, viewerId }],
    skipDuplicates: true,
  });
  await db.storyView.update({
    where: { storyId_viewerId: { storyId, viewerId } },
    data: { likedAt },
  });
  if (!liked) return;

  // Solo avisa quien logra marcar "ya avisado": dos toques seguidos no
  // duplican la notificación.
  const claimed = await db.storyView.updateMany({
    where: { storyId, viewerId, likeNotified: false },
    data: { likeNotified: true },
  });
  if (claimed.count === 0) return;
  await db.notification.create({
    data: {
      userId: like.authorId,
      actorId: viewerId,
      type: "STORY_LIKE",
      title: "Nuevo me gusta",
      body: `A ${like.viewerName} le gustó tu historia.`,
      linkUrl: "/inicio",
    },
  });
}

/** Borra las historias vencidas y sus fotos. Lo llama el cron diario; la
 * consulta de arriba ya oculta lo vencido, así que esto solo libera espacio. */
export async function cleanupExpiredStories(): Promise<number> {
  // Las que tienen un reporte sin atender se conservan para poder revisarlas.
  const reported = await prisma.report.findMany({
    where: { targetType: "STORY", status: "OPEN" },
    select: { targetId: true },
  });
  const expired = await prisma.story.findMany({
    where: {
      expiresAt: { lte: new Date() },
      id: { notIn: reported.map((r) => r.targetId) },
    },
    select: { id: true, imageUrl: true, videoUrl: true },
    take: 500,
  });
  if (expired.length === 0) return 0;

  // Las compartidas no tienen archivos: los de la publicación no se tocan.
  const files = expired
    .flatMap((s) => [s.imageUrl, s.videoUrl])
    .filter((url): url is string => Boolean(url));
  try {
    if (files.length > 0) await del(files);
  } catch (err) {
    // Si falla el borrado de archivos, se deja la fila para reintentar mañana.
    console.error(
      "[Akashia] No se pudieron borrar fotos de historias vencidas:",
      err instanceof Error ? err.message : err
    );
    return 0;
  }

  await prisma.story.deleteMany({
    where: { id: { in: expired.map((s) => s.id) } },
  });
  return expired.length;
}

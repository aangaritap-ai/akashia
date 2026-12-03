import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { StepsDone } from "@/lib/first-steps";

/** Qué ha hecho ya una cuenta, para la guía de Inicio. */
export async function firstSteps(
  userId: string,
  db: Prisma.TransactionClient = prisma
): Promise<StepsDone> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { avatarUrl: true },
  });
  const follow = await db.connection.findFirst({
    where: { requesterId: userId },
    select: { id: true },
  });
  const post = await db.memorialMessage.findFirst({
    where: { OR: [{ authorId: userId }, { ownerId: userId, byOwner: true }] },
    select: { id: true },
  });
  const story = post
    ? null
    : await db.story.findFirst({
        where: { authorId: userId },
        select: { id: true },
      });
  const capsule = await db.capsule.findFirst({
    where: { ownerId: userId },
    select: { id: true },
  });
  return {
    photo: Boolean(user.avatarUrl),
    follow: Boolean(follow),
    share: Boolean(post || story),
    capsule: Boolean(capsule),
  };
}

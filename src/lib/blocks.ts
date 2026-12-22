import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Db = Prisma.TransactionClient;

/**
 * Bloquea a alguien: dejan de verse y se cortan los seguimientos en los dos
 * sentidos. Desbloquear no los recupera.
 */
export async function blockUser(me: string, other: string, db: Db = prisma) {
  if (me === other) return false;
  const found = await db.user.findUnique({
    where: { id: other },
    select: { id: true },
  });
  if (!found) return false;

  // Primero el bloqueo: dos toques a la vez no crean dos.
  await db.block.createMany({
    data: [{ blockerId: me, blockedId: other }],
    skipDuplicates: true,
  });
  await db.connection.deleteMany({
    where: {
      OR: [
        { requesterId: me, addresseeId: other },
        { requesterId: other, addresseeId: me },
      ],
    },
  });
  // Sin relación, los avisos de solicitudes ya no tienen sentido.
  await db.notification.deleteMany({
    where: {
      type: {
        in: ["CONNECTION_REQUEST", "CONNECTION_ACCEPTED", "FOLLOW_INVITE"],
      },
      OR: [
        { userId: me, actorId: other },
        { userId: other, actorId: me },
      ],
    },
  });
  return true;
}

export async function unblockUser(me: string, other: string, db: Db = prisma) {
  const result = await db.block.deleteMany({
    where: { blockerId: me, blockedId: other },
  });
  return result.count > 0;
}

/** A quiénes bloqueé, del más reciente al más antiguo. */
export async function listBlocked(me: string, db: Db = prisma) {
  const rows = await db.block.findMany({
    where: { blockerId: me },
    include: {
      blocked: { select: { id: true, name: true, avatarUrl: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => r.blocked);
}

export async function hasBlocked(me: string, other: string, db: Db = prisma) {
  const row = await db.block.findUnique({
    where: { blockerId_blockedId: { blockerId: me, blockedId: other } },
    select: { blockerId: true },
  });
  return row !== null;
}

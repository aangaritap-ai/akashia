import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// "En línea": la app avisa que está abierta cada cierto tiempo mientras se ve.
// Solo se muestra entre quienes tienen una conversación aceptada, y cada quien
// puede ocultarlo.

/** Sin señal en este tiempo, deja de estar en línea. */
export const ONLINE_MS = 150_000;
/** No se escribe más seguido que esto. */
const TOUCH_MS = 45_000;

export function isOnline(
  user: { onlineAt: Date | null; showOnline: boolean },
  now = Date.now()
) {
  return (
    user.showOnline &&
    user.onlineAt !== null &&
    now - user.onlineAt.getTime() < ONLINE_MS
  );
}

export async function touchPresence(
  userId: string,
  db: Prisma.TransactionClient = prisma
) {
  await db.user.updateMany({
    where: {
      id: userId,
      OR: [
        { onlineAt: null },
        { onlineAt: { lt: new Date(Date.now() - TOUCH_MS) } },
      ],
    },
    data: { onlineAt: new Date() },
  });
}

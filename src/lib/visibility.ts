import type { Prisma } from "@prisma/client";

// Única regla de quién se ve. No se ven las cuentas suspendidas ni las que
// tienen un bloqueo con quien mira, en cualquiera de los dos sentidos.
// Todo lo que muestre a otras personas debe filtrar con estas condiciones.

export function visibleUser(viewerId: string | null): Prisma.UserWhereInput {
  return {
    suspendedAt: null,
    ...(viewerId
      ? {
          blocksMade: { none: { blockedId: viewerId } },
          blocksReceived: { none: { blockerId: viewerId } },
        }
      : {}),
  };
}

/** Una publicación se ve si se ven la dueña de la página y quien la escribió. */
export function visibleMessage(
  viewerId: string | null
): Prisma.MemorialMessageWhereInput {
  return {
    AND: [
      { owner: visibleUser(viewerId) },
      { OR: [{ authorId: null }, { author: visibleUser(viewerId) }] },
    ],
  };
}

/** Para las listas: sin lo que quien mira ocultó con "No me interesa". */
export function notHidden(
  viewerId: string | null
): Prisma.MemorialMessageWhereInput {
  return viewerId ? { hiddenBy: { none: { userId: viewerId } } } : {};
}

/** Mis avisos, sin los de quienes ya no veo. */
export function visibleNotifications(
  userId: string
): Prisma.NotificationWhereInput {
  return {
    userId,
    OR: [{ actorId: null }, { actor: visibleUser(userId) }],
  };
}

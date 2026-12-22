import { prisma } from "@/lib/prisma";
import { notHidden, visibleMessage } from "@/lib/visibility";

/** A quién va dirigido un mensaje del feed: una mascota o una persona. */
export function messageTarget(m: {
  owner: { id: string; name: string };
  pet: { id: string; name: string } | null;
}) {
  return m.pet
    ? { href: `/huellitas/${m.pet.id}`, name: m.pet.name, isPet: true }
    : { href: `/memorial/${m.owner.id}`, name: m.owner.name, isPet: false };
}

/** Mensajes públicos de la comunidad, del más reciente al más antiguo. */
export function publicMessages(take: number, viewerId: string | null) {
  return prisma.memorialMessage.findMany({
    where: {
      AND: [{ isPublic: true }, visibleMessage(viewerId), notHidden(viewerId)],
    },
    include: {
      owner: { select: { id: true, name: true, avatarUrl: true } },
      pet: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}

import type { Prisma } from "@prisma/client";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { pushConfig, sendToUser, type Sender } from "@/lib/push";
import { routing } from "@/i18n/routing";
import { textsFor, toLocale } from "@/lib/translator";

// Avisos al celular del chat. No salen en la campana.

type Db = Prisma.TransactionClient;

// Si la otra persona leyó hace nada, tiene la conversación abierta.
const WATCHING_MS = 8000;
const MAX_PREVIEW = 120;

export type ChatNotice =
  | { kind: "message"; messageId: string }
  | { kind: "accepted"; conversationId: string; by: string }
  | { kind: "liked"; messageId: string; by: string };

export async function sendChatNotice(
  notice: ChatNotice,
  db: Db = prisma,
  send?: Sender,
  retryMs?: number
) {
  if (!send && !pushConfig()) return 0;

  let conversationId: string;
  let fromId: string;
  let message: { text: string; imageUrl: string | null } | null = null;
  if (notice.kind === "message") {
    const row = await db.chatMessage.findUnique({
      where: { id: notice.messageId },
    });
    if (!row) return 0;
    conversationId = row.conversationId;
    fromId = row.senderId;
    message = row;
  } else if (notice.kind === "liked") {
    const row = await db.chatMessage.findUnique({
      where: { id: notice.messageId },
      select: { conversationId: true },
    });
    if (!row) return 0;
    conversationId = row.conversationId;
    fromId = notice.by;
  } else {
    conversationId = notice.conversationId;
    fromId = notice.by;
  }

  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
  });
  if (!conversation) return 0;
  const toA = conversation.userAId !== fromId;
  const toId = toA ? conversation.userAId : conversation.userBId;
  // Rechazada: no se avisa nada.
  if (conversation.status === "DECLINED") return 0;
  const readAt = toA ? conversation.userAReadAt : conversation.userBReadAt;
  if (
    notice.kind !== "accepted" &&
    readAt &&
    Date.now() - readAt.getTime() < WATCHING_MS
  ) {
    return 0;
  }

  const [from, to, blocked] = await Promise.all([
    db.user.findUnique({
      where: { id: fromId },
      select: { name: true, suspendedAt: true },
    }),
    db.user.findUnique({
      where: { id: toId },
      select: { locale: true, suspendedAt: true },
    }),
    db.block.findFirst({
      where: {
        OR: [
          { blockerId: fromId, blockedId: toId },
          { blockerId: toId, blockedId: fromId },
        ],
      },
      select: { blockerId: true },
    }),
  ]);
  if (!from || !to || from.suspendedAt || to.suspendedAt || blocked) return 0;

  const locale = toLocale(to.locale);
  const texts = textsFor(locale, "saved");
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const request = conversation.status === "PENDING";
  const preview = message?.text.replace(/\s+/g, " ").slice(0, MAX_PREVIEW);
  const body =
    notice.kind === "accepted"
      ? texts("chatAccepted", { name: from.name })
      : notice.kind === "liked"
        ? texts("chatLiked", { name: from.name })
        : // Una solicitud no muestra lo escrito hasta que se acepta.
          request
          ? texts("chatRequest", { name: from.name })
          : preview || texts("chatPhoto");

  return sendToUser(
    toId,
    {
      title: !request && notice.kind === "message" ? from.name : "Akashia",
      body,
      url: `${prefix}/chat/${conversationId}`,
      tag: `chat-${conversationId}`,
      // Cada mensaje vuelve a sonar aunque reemplace el aviso anterior.
      renotify: true,
    },
    db,
    send,
    retryMs
  );
}

/** Avisa después de responder; un fallo no afecta el envío. */
export function chatNoticeSoon(notice: ChatNotice) {
  after(() =>
    sendChatNotice(notice).catch((err) =>
      console.error("[Akashia] No se pudo avisar del chat:", err?.message)
    )
  );
}

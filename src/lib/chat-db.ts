import type { Conversation, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  CHAT_MAX,
  CHAT_PAGE,
  type ChatPerson,
  type ChatState,
  type ConversationView,
  type Inbox,
  type InboxRow,
} from "@/lib/chat";
import { isStorageUrl } from "@/lib/uploads";
import { visibleUser } from "@/lib/visibility";

// Reglas del chat.
//  - Cualquiera con cuenta puede escribirle a otra persona.
//  - Si ya hay un seguimiento aprobado entre las dos (en cualquier sentido),
//    el mensaje llega directo. Si no, es una solicitud: un solo mensaje de
//    texto, sin fotos, hasta que la acepten.
//  - Responder una solicitud la acepta. Si la rechazan, quien la envió no se
//    entera y no puede escribir más.
//  - No existe nada con cuentas bloqueadas o suspendidas.

type Db = Prisma.TransactionClient;

const personSelect = { id: true, name: true, avatarUrl: true } as const;

const pairOf = (a: string, b: string) =>
  a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };

const otherId = (c: Conversation, me: string) =>
  c.userAId === me ? c.userBId : c.userAId;

const myReadAt = (c: Conversation, me: string) =>
  c.userAId === me ? c.userAReadAt : c.userBReadAt;

const theirReadAt = (c: Conversation, me: string) =>
  c.userAId === me ? c.userBReadAt : c.userAReadAt;

const readData = (c: Conversation, me: string, at: Date) =>
  c.userAId === me ? { userAReadAt: at } : { userBReadAt: at };

/** Mis conversaciones con personas que puedo ver. */
const mineWhere = (me: string): Prisma.ConversationWhereInput => ({
  OR: [
    { userAId: me, userB: visibleUser(me) },
    { userBId: me, userA: visibleUser(me) },
  ],
});

function stateFor(c: Conversation, me: string): ChatState | null {
  if (c.status === "ACCEPTED") return "accepted";
  if (c.requesterId === me) return "waiting";
  // Las que rechacé desaparecen para mí.
  return c.status === "PENDING" ? "incoming" : null;
}

/** La otra persona, si existe, la puedo ver y se le puede escribir. */
export async function chatPerson(
  me: string,
  userId: string,
  db: Db = prisma
): Promise<ChatPerson | null> {
  if (me === userId) return null;
  return db.user.findFirst({
    where: { AND: [{ id: userId, isDeceased: false }, visibleUser(me)] },
    select: personSelect,
  });
}

async function connected(a: string, b: string, db: Db) {
  const row = await db.connection.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: a, addresseeId: b },
        { requesterId: b, addresseeId: a },
      ],
    },
    select: { id: true },
  });
  return row !== null;
}

export function conversationBetween(a: string, b: string, db: Db = prisma) {
  return db.conversation.findUnique({
    where: { userAId_userBId: pairOf(a, b) },
  });
}

async function myConversation(me: string, id: string, db: Db) {
  const conversation = await db.conversation.findFirst({
    where: { AND: [{ id }, mineWhere(me)] },
  });
  if (!conversation || !stateFor(conversation, me)) return null;
  return conversation;
}

/** Las fotos de un mensaje deben estar en mi carpeta del chat. */
export function isMyChatPhoto(url: string, me: string) {
  return isStorageUrl(url) && new URL(url).pathname.startsWith(`/chat/${me}/`);
}

export type SendError = "gone" | "waiting" | "textOnly" | "empty";

export type Sent = {
  conversationId: string;
  messageId: string;
  recipientId: string;
  /** Llegó como solicitud, todavía sin aceptar. */
  request: boolean;
};

/** Escribe a alguien. `startsRequest` dice si hay que contar una solicitud. */
export async function sendMessage(
  input: {
    me: string;
    to: { userId: string } | { conversationId: string };
    text: string;
    imageUrl?: string | null;
  },
  db: Db = prisma
): Promise<Sent | { error: SendError }> {
  const { me, to } = input;
  const text = input.text.trim();
  const imageUrl = input.imageUrl ?? null;
  if (!text && !imageUrl) return { error: "empty" };
  if (imageUrl && !isMyChatPhoto(imageUrl, me)) return { error: "empty" };

  let conversation =
    "conversationId" in to
      ? await myConversation(me, to.conversationId, db)
      : await conversationBetween(me, to.userId, db);
  if ("conversationId" in to && !conversation) return { error: "gone" };
  const recipientId =
    "userId" in to ? to.userId : otherId(conversation!, me);
  if (!(await chatPerson(me, recipientId, db))) return { error: "gone" };

  const linked = await connected(me, recipientId, db);
  let status: Conversation["status"];
  if (!conversation) {
    status = linked ? "ACCEPTED" : "PENDING";
    if (status === "PENDING") {
      if (imageUrl) return { error: "textOnly" };
      if (!text) return { error: "empty" };
    }
    // Dos envíos a la vez no crean dos conversaciones.
    const pair = pairOf(me, recipientId);
    const made = await db.conversation.createMany({
      data: [{ ...pair, requesterId: me, status }],
      skipDuplicates: true,
    });
    conversation = (await conversationBetween(me, recipientId, db))!;
    if (made.count === 0) return sendMessage(input, db);
  } else if (conversation.status === "ACCEPTED") {
    status = "ACCEPTED";
  } else if (conversation.requesterId === me) {
    // Esperando respuesta (o rechazada): solo se abre si ya nos seguimos.
    if (!linked) return { error: "waiting" };
    status = "ACCEPTED";
  } else {
    // Responder, o escribir después de haber rechazado, la acepta.
    status = "ACCEPTED";
  }

  const now = new Date();
  const message = await db.chatMessage.create({
    data: {
      conversationId: conversation.id,
      senderId: me,
      text,
      imageUrl,
      createdAt: now,
    },
    select: { id: true },
  });
  await db.conversation.update({
    where: { id: conversation.id },
    data: { status, lastMessageAt: now, ...readData(conversation, me, now) },
  });
  return {
    conversationId: conversation.id,
    messageId: message.id,
    recipientId,
    request: status === "PENDING",
  };
}

/** Aceptar o rechazar una solicitud que me hicieron. */
export async function answerRequest(
  me: string,
  conversationId: string,
  accept: boolean,
  db: Db = prisma
) {
  const conversation = await myConversation(me, conversationId, db);
  if (!conversation || stateFor(conversation, me) !== "incoming") return null;
  await db.conversation.update({
    where: { id: conversation.id },
    data: { status: accept ? "ACCEPTED" : "DECLINED" },
  });
  return { requesterId: conversation.requesterId };
}

/** La conversación para mostrarla; al verla quedan leídos sus mensajes. */
export async function openConversation(
  me: string,
  conversationId: string,
  limit = CHAT_PAGE,
  db: Db = prisma
): Promise<ConversationView | null> {
  const conversation = await myConversation(me, conversationId, db);
  if (!conversation) return null;
  const person = await db.user.findUniqueOrThrow({
    where: { id: otherId(conversation, me) },
    select: personSelect,
  });
  const take = Math.min(Math.max(limit, CHAT_PAGE), CHAT_MAX);
  const rows = await db.chatMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: take + 1,
  });
  const messages = rows.slice(0, take).reverse();

  const last = messages.at(-1);
  const read = myReadAt(conversation, me);
  if (last && last.senderId !== me && (!read || read < last.createdAt)) {
    await db.conversation.update({
      where: { id: conversationId },
      data: readData(conversation, me, new Date()),
    });
  }

  const state = stateFor(conversation, me)!;
  return {
    id: conversation.id,
    person,
    state,
    asRequest: false,
    hasOlder: rows.length > take && take < CHAT_MAX,
    seenAt:
      state === "accepted"
        ? (theirReadAt(conversation, me)?.toISOString() ?? null)
        : null,
    messages: messages.map((m) => ({
      id: m.id,
      mine: m.senderId === me,
      text: m.text,
      imageUrl: m.imageUrl,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

/** La pantalla para escribirle a alguien con quien aún no hay conversación. */
export async function newConversation(
  me: string,
  userId: string,
  db: Db = prisma
): Promise<ConversationView | null> {
  const person = await chatPerson(me, userId, db);
  if (!person) return null;
  return {
    id: null,
    person,
    state: "new",
    asRequest: !(await connected(me, userId, db)),
    messages: [],
    hasOlder: false,
    seenAt: null,
  };
}

async function myRows(me: string, db: Db) {
  return db.conversation.findMany({
    where: mineWhere(me),
    include: {
      userA: { select: personSelect },
      userB: { select: personSelect },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { lastMessageAt: "desc" },
    take: 100,
  });
}

/** Mis conversaciones y las solicitudes que esperan respuesta. */
export async function inbox(me: string, db: Db = prisma): Promise<Inbox> {
  const result: Inbox = { conversations: [], requests: [] };
  for (const c of await myRows(me, db)) {
    const state = stateFor(c, me);
    const last = c.messages[0];
    if (!state || !last) continue;
    const read = myReadAt(c, me);
    const mine = last.senderId === me;
    const row: InboxRow = {
      id: c.id,
      person: c.userAId === me ? c.userB : c.userA,
      text: last.text,
      hasPhoto: Boolean(last.imageUrl),
      mine,
      at: last.createdAt.toISOString(),
      unread: !mine && (!read || read < last.createdAt),
      waiting: state === "waiting",
    };
    result[state === "incoming" ? "requests" : "conversations"].push(row);
  }
  return result;
}

/** Cuántas conversaciones piden mi atención (sin leer o por aceptar). */
export async function chatPending(me: string, db: Db = prisma) {
  const { conversations, requests } = await inbox(me, db);
  return conversations.filter((c) => c.unread).length + requests.length;
}

/**
 * Borra un mensaje mío. Si era una solicitud sin responder y queda vacía,
 * desaparece. Devuelve la foto que sobra.
 */
export async function deleteMessage(
  me: string,
  messageId: string,
  db: Db = prisma
): Promise<{ files: string[] } | null> {
  const message = await db.chatMessage.findFirst({
    where: { id: messageId, senderId: me },
    select: { imageUrl: true, conversationId: true },
  });
  if (!message) return null;
  await db.chatMessage.delete({ where: { id: messageId } });
  await db.conversation.deleteMany({
    where: {
      id: message.conversationId,
      status: "PENDING",
      messages: { none: {} },
    },
  });
  return {
    files:
      message.imageUrl && isStorageUrl(message.imageUrl)
        ? [message.imageUrl]
        : [],
  };
}

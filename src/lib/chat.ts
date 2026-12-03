// Chat: tipos y límites. Sin dependencias de servidor.

export const MAX_CHAT_TEXT = 1000;
export const CHAT_PAGE = 50;
export const CHAT_MAX = 500;

/**
 * Cómo ve una persona su conversación:
 * accepted: se escriben con normalidad. incoming: me piden permiso para
 * escribirme. waiting: escribí primero y no me han aceptado. new: todavía no
 * hay conversación.
 */
export type ChatState = "accepted" | "incoming" | "waiting" | "new";

export type ChatPerson = {
  id: string;
  name: string;
  avatarUrl: string | null;
  /** Está usando la app ahora (solo en conversaciones aceptadas). */
  online?: boolean;
};

export type ChatMessageView = {
  id: string;
  mine: boolean;
  text: string;
  imageUrl: string | null;
  createdAt: string;
  /** El corazón de cada quien. */
  likes: { mine: boolean; theirs: boolean };
};

export type ConversationView = {
  id: string | null;
  person: ChatPerson;
  state: ChatState;
  /** En una conversación nueva: si lo que escriba llega como solicitud. */
  asRequest: boolean;
  messages: ChatMessageView[];
  /** Hay mensajes anteriores sin cargar. */
  hasOlder: boolean;
  /** Hasta cuándo ha leído la otra persona (solo en conversaciones aceptadas). */
  seenAt: string | null;
};

export type InboxRow = {
  id: string;
  person: ChatPerson;
  /** El último mensaje. */
  text: string;
  hasPhoto: boolean;
  mine: boolean;
  at: string;
  unread: boolean;
  waiting: boolean;
};

export type Inbox = {
  conversations: InboxRow[];
  requests: InboxRow[];
  /** Con quienes ya converso, primero quienes están en línea. */
  contacts: ChatPerson[];
};

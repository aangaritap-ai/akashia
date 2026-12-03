import type { Notification, Prisma } from "@prisma/client";
import webpush from "web-push";
import { LEGAL } from "@/lib/legal";
import { emojiFor } from "@/lib/posts";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";
import { textsFor, toLocale } from "@/lib/translator";
import { visibleNotifications } from "@/lib/visibility";

// Avisos en el celular o el navegador (Web Push). Necesita las claves
// VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY; sin ellas no se ofrece ni se envía.

type Db = Prisma.TransactionClient;

export const MAX_DEVICES = 10;
/** Un aviso más viejo que esto ya no se manda al celular. */
const FRESH_MINUTES = 15;
// Un aparato recién registrado puede tardar unos segundos en ser reconocido por
// el servicio de avisos, que mientras tanto responde como si no existiera.
const NEW_DEVICE_MS = 5 * 60_000;
const RETRIES = 3;
export const RETRY_MS = 4000;

export function pushConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  return publicKey && privateKey ? { publicKey, privateKey } : null;
}

// El servidor le escribe a la dirección que entrega el navegador: solo se
// aceptan los servicios de avisos conocidos.
const HOSTS = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
];

export function isPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))
    );
  } catch {
    return false;
  }
}

export type PushMessage = {
  title: string;
  body: string;
  url: string;
  tag: string;
  /** Que vuelva a sonar aunque reemplace otro con la misma etiqueta. */
  renotify?: boolean;
};

type Device = { endpoint: string; p256dh: string; auth: string };
export type Sender = (device: Device, message: PushMessage) => Promise<void>;

const sendWeb: Sender = async (device, message) => {
  const keys = pushConfig()!;
  await webpush.sendNotification(
    {
      endpoint: device.endpoint,
      keys: { p256dh: device.p256dh, auth: device.auth },
    },
    JSON.stringify(message),
    {
      vapidDetails: { subject: `mailto:${LEGAL.contact}`, ...keys },
      TTL: 24 * 3600,
      // Para que suene al momento y no espere a que el celular despierte.
      urgency: "high",
    }
  );
};

/** Manda un mensaje a todos los aparatos de una persona. */
export async function sendToUser(
  userId: string,
  message: PushMessage,
  db: Db = prisma,
  send: Sender = sendWeb,
  retryMs: number = RETRY_MS
) {
  const devices = await db.pushSubscription.findMany({ where: { userId } });
  let delivered = 0;
  for (const device of devices) {
    const isNew = Date.now() - device.createdAt.getTime() < NEW_DEVICE_MS;
    for (let attempt = 0; ; attempt++) {
      try {
        await send(device, message);
        delivered++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        const unknown = status === 404 || status === 410;
        if (unknown && isNew && attempt < RETRIES) {
          await new Promise((resolve) => setTimeout(resolve, retryMs));
          continue;
        }
        if (unknown && !isNew) {
          // El aparato ya no recibe (desinstaló o retiró el permiso).
          await db.pushSubscription.deleteMany({ where: { id: device.id } });
        } else {
          console.error(
            "[Akashia] No se pudo enviar un aviso al celular:",
            status ?? (err as Error).message
          );
        }
      }
      break;
    }
  }
  return delivered;
}

type Row = Notification & { actor: { name: string } | null };

async function reactionEmoji(n: Row, db: Db) {
  if (!n.actorId) return "";
  const row =
    n.type === "POST_REACTION" && n.messageId
      ? await db.postReaction.findUnique({
          where: {
            messageId_userId: { messageId: n.messageId, userId: n.actorId },
          },
          select: { type: true },
        })
      : n.type === "COMMENT_REACTION" && n.commentId
        ? await db.commentReaction.findUnique({
            where: {
              commentId_userId: { commentId: n.commentId, userId: n.actorId },
            },
            select: { type: true },
          })
        : null;
  return row?.type ? emojiFor(row.type) : "";
}

/** El aviso como se verá en el celular, en el idioma de quien lo recibe. */
export async function pushMessage(
  n: Row,
  language: string | null,
  db: Db = prisma
): Promise<PushMessage> {
  const locale = toLocale(language);
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const base = {
    url: prefix + (n.linkUrl ?? "/dashboard/notifications"),
    tag: `aviso-${n.id}`,
  };
  // Los avisos sin persona ya se guardaron escritos.
  if (!n.actor) return { ...base, title: n.title, body: n.body };
  const texts = textsFor(locale, "notifications");
  const body = texts.markup(`text${n.type}`, {
    name: n.actor.name,
    emoji: await reactionEmoji(n, db),
    b: (chunks) => chunks,
  });
  return { ...base, title: "Akashia", body: body.trim() };
}

/**
 * Envía los avisos recientes que aún no han salido. Cada uno se marca antes de
 * enviarlo, así dos peticiones a la vez no lo repiten.
 */
export async function deliverPush(
  db: Db = prisma,
  send: Sender = sendWeb,
  retryMs: number = RETRY_MS
) {
  if (send === sendWeb && !pushConfig()) return 0;
  const rows = await db.notification.findMany({
    where: {
      pushedAt: null,
      read: false,
      createdAt: { gte: new Date(Date.now() - FRESH_MINUTES * 60_000) },
      user: { suspendedAt: null, pushSubscriptions: { some: {} } },
    },
    include: {
      actor: { select: { name: true } },
      user: { select: { locale: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  let delivered = 0;
  for (const n of rows) {
    const claimed = await db.notification.updateMany({
      where: { id: n.id, pushedAt: null },
      data: { pushedAt: new Date() },
    });
    if (claimed.count === 0) continue;
    // Nada de quien está bloqueado o suspendido.
    const visible = await db.notification.findFirst({
      where: { AND: [{ id: n.id }, visibleNotifications(n.userId)] },
      select: { id: true },
    });
    if (!visible) continue;
    delivered += await sendToUser(
      n.userId,
      await pushMessage(n, n.user.locale, db),
      db,
      send,
      retryMs
    );
  }
  return delivered;
}

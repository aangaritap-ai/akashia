import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { readyAccount } from "@/lib/account-ready";
import { chatNoticeSoon } from "@/lib/chat-push";
import { MAX_CHAT_TEXT } from "@/lib/chat";
import { sendMessage, type SendError } from "@/lib/chat-db";
import { allow } from "@/lib/rate-limit";

// Lo común a las direcciones del chat.

export async function fail(key: Parameters<typeof apiText>[0], status: number) {
  return NextResponse.json({ error: await apiText(key) }, { status });
}

/** La cuenta con sesión y datos completos, o la respuesta de error. */
export async function chatUser(): Promise<{ me: string } | NextResponse> {
  const session = await auth();
  if (!session?.user?.id) return fail("notAuthenticated", 401);
  if (!(await readyAccount(session.user.id))) return fail("completeData", 403);
  return { me: session.user.id };
}

export const messageShape = {
  text: z.string().max(MAX_CHAT_TEXT).default(""),
  imageUrl: z.string().url().max(500).nullish(),
};

const ERRORS = {
  gone: ["notFound", 404],
  waiting: ["chatWaiting", 403],
  textOnly: ["chatTextOnly", 400],
  empty: ["invalidData", 400],
} as const satisfies Record<SendError, readonly [string, number]>;

/** Envía un mensaje y responde. Con límite de ritmo y de solicitudes nuevas. */
export async function deliverMessage(
  me: string,
  to: { userId: string } | { conversationId: string },
  body: { text: string; imageUrl?: string | null }
) {
  if (!(await allow(`chat:${me}`, 60, 60))) return fail("tooManyChat", 429);
  const result = await sendMessage({ me, to, ...body });
  if ("error" in result) {
    const [key, status] = ERRORS[result.error];
    return fail(key, status);
  }
  chatNoticeSoon({ kind: "message", messageId: result.messageId });
  return NextResponse.json({
    ok: true,
    conversationId: result.conversationId,
    messageId: result.messageId,
  });
}

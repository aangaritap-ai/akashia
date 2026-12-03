import { NextResponse } from "next/server";
import { z } from "zod";
import { chatUser, deliverMessage, fail, messageShape } from "@/lib/chat-api";
import { answerRequest, openConversation } from "@/lib/chat-db";
import { chatNoticeSoon } from "@/lib/chat-push";

const send = z.object(messageShape);
const answer = z.object({ action: z.enum(["accept", "decline"]) });

type Params = RouteContext<"/api/chat/[id]">;

// Ver la conversación; lo recibido queda leído.
export async function GET(req: Request, { params }: Params) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const limit = Number(new URL(req.url).searchParams.get("limit")) || undefined;
  const view = await openConversation(user.me, (await params).id, limit);
  return view ? NextResponse.json(view) : fail("notFound", 404);
}

export async function POST(req: Request, { params }: Params) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const parsed = send.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalidData", 400);
  return deliverMessage(
    user.me,
    { conversationId: (await params).id },
    parsed.data
  );
}

// Aceptar o rechazar una solicitud de mensaje.
export async function PATCH(req: Request, { params }: Params) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const parsed = answer.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalidData", 400);
  const { id } = await params;
  const accept = parsed.data.action === "accept";
  if (!(await answerRequest(user.me, id, accept))) return fail("notFound", 404);
  if (accept) {
    chatNoticeSoon({ kind: "accepted", conversationId: id, by: user.me });
  }
  return NextResponse.json({ ok: true });
}

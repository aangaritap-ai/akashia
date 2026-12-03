import { NextResponse } from "next/server";
import { z } from "zod";
import { chatUser, deliverMessage, fail, messageShape } from "@/lib/chat-api";
import { conversationBetween, inbox } from "@/lib/chat-db";
import { allow } from "@/lib/rate-limit";

const schema = z.object({ toUserId: z.string().min(1).max(60), ...messageShape });

// Mis conversaciones y solicitudes.
export async function GET() {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await inbox(user.me));
}

// Escribirle a alguien por su cuenta (empieza la conversación si no existe).
export async function POST(req: Request) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalidData", 400);
  const { toUserId, ...body } = parsed.data;
  // Escribirle a gente nueva tiene un tope diario.
  if (
    !(await conversationBetween(user.me, toUserId)) &&
    !(await allow(`chat-new:${user.me}`, 20, 24 * 3600))
  ) {
    return fail("tooManyChat", 429);
  }
  return deliverMessage(user.me, { userId: toUserId }, body);
}

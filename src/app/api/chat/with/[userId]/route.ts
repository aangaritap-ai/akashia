import { NextResponse } from "next/server";
import { chatUser, fail } from "@/lib/chat-api";
import {
  conversationBetween,
  newConversation,
  openConversation,
} from "@/lib/chat-db";

// La conversación con una persona: la que existe, o la pantalla para empezarla.
export async function GET(
  _req: Request,
  { params }: RouteContext<"/api/chat/with/[userId]">
) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const { userId } = await params;
  const existing = await conversationBetween(user.me, userId);
  const open = existing && (await openConversation(user.me, existing.id));
  if (open) return NextResponse.json(open);
  const view = await newConversation(user.me, userId);
  if (!view) return fail("notFound", 404);
  // Si la había rechazado, escribir la abre directamente.
  return NextResponse.json(existing ? { ...view, asRequest: false } : view);
}

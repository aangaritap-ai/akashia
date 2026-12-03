import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { chatPending } from "@/lib/chat-db";
import { touchPresence } from "@/lib/presence";

// La app abierta y a la vista avisa que está en línea y pide el número.
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ count: 0 });
  await touchPresence(session.user.id);
  return NextResponse.json({ count: await chatPending(session.user.id) });
}

// El número sobre el ícono del chat.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ count: 0 });
  return NextResponse.json({ count: await chatPending(session.user.id) });
}

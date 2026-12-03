import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { chatPending } from "@/lib/chat-db";

// El número sobre el ícono del chat.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ count: 0 });
  return NextResponse.json({ count: await chatPending(session.user.id) });
}

import { NextResponse } from "next/server";
import { chatUser, fail } from "@/lib/chat-api";
import { deleteMessage } from "@/lib/chat-db";
import { deleteFiles } from "@/lib/own-files";

// Borrar un mensaje propio; desaparece para las dos personas.
export async function DELETE(
  _req: Request,
  { params }: RouteContext<"/api/chat/messages/[id]">
) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const result = await deleteMessage(user.me, (await params).id);
  if (!result) return fail("notFound", 404);
  await deleteFiles(result.files);
  return NextResponse.json({ ok: true });
}

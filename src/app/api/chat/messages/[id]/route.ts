import { NextResponse } from "next/server";
import { z } from "zod";
import { chatUser, fail } from "@/lib/chat-api";
import { deleteMessage, likeMessage } from "@/lib/chat-db";
import { chatNoticeSoon } from "@/lib/chat-push";
import { allow } from "@/lib/rate-limit";
import { deleteFiles } from "@/lib/own-files";

const like = z.object({ liked: z.boolean() });

// Poner o quitar mi corazón.
export async function PATCH(
  req: Request,
  { params }: RouteContext<"/api/chat/messages/[id]">
) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  const parsed = like.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalidData", 400);
  if (!(await allow(`chat-like:${user.me}`, 120, 60))) {
    return fail("tooManyChat", 429);
  }
  const { id } = await params;
  const result = await likeMessage(user.me, id, parsed.data.liked);
  if (!result) return fail("notFound", 404);
  if (result.notify) {
    chatNoticeSoon({ kind: "liked", messageId: id, by: user.me });
  }
  return NextResponse.json({ ok: true });
}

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

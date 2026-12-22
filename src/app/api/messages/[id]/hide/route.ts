import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { findVisiblePost } from "@/lib/posts-db";
import { prisma } from "@/lib/prisma";
import { allow } from "@/lib/rate-limit";

// "No me interesa": la publicación deja de salirle a quien tiene la sesión.
export async function POST(
  _req: Request,
  { params }: RouteContext<"/api/messages/[id]/hide">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const userId = session.user.id;
  if (!(await allow(`hide:${userId}`, 60, 60))) {
    return NextResponse.json({ error: await apiText("tooManyReports") }, { status: 429 });
  }
  const post = await findVisiblePost((await params).id, userId);
  if (!post) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  const key = { userId, messageId: post.id };
  await prisma.hiddenPost.createMany({ data: [key], skipDuplicates: true });
  return NextResponse.json({ ok: true });
}

// Deshacer.
export async function DELETE(
  _req: Request,
  { params }: RouteContext<"/api/messages/[id]/hide">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  await prisma.hiddenPost.deleteMany({
    where: { userId: session.user.id, messageId: (await params).id },
  });
  return NextResponse.json({ ok: true });
}

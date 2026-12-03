import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { readyAccount } from "@/lib/account-ready";
import { findVisibleComment, setCommentReaction } from "@/lib/posts-db";
import { REACTIONS } from "@/lib/posts";
import { pushSoon } from "@/lib/push-soon";
import { allow } from "@/lib/rate-limit";

const schema = z.object({
  // Vacío para quitar la reacción.
  type: z.enum(REACTIONS.map((r) => r.type)).nullable(),
});

// Pone, cambia o quita mi reacción a un comentario.
export async function POST(
  req: Request,
  { params }: RouteContext<"/api/comments/[id]/reactions">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const userId = session.user.id;
  const me = await readyAccount(userId);
  if (!me) {
    return NextResponse.json({ error: await apiText("completeData") }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  if (!(await allow(`react:${userId}`, 60, 60))) {
    return NextResponse.json({ error: await apiText("tooManyReactions") }, { status: 429 });
  }

  const comment = await findVisibleComment((await params).id, userId);
  if (!comment) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }

  const reactions = await setCommentReaction({
    comment,
    userId,
    userName: me.name,
    type: parsed.data.type,
  });
  pushSoon();
  return NextResponse.json({ ok: true, reactions });
}

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { readyAccount } from "@/lib/account-ready";
import { allow } from "@/lib/rate-limit";
import { shareToStory } from "@/lib/stories";

// Compartir una publicación pública en las historias propias.
export async function POST(
  _req: Request,
  { params }: RouteContext<"/api/messages/[id]/story">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const userId = session.user.id;
  if (!(await readyAccount(userId))) {
    return NextResponse.json({ error: await apiText("completeData") }, { status: 403 });
  }
  if (!(await allow(`share-story:${userId}`, 20, 60))) {
    return NextResponse.json({ error: await apiText("tooManyStories") }, { status: 429 });
  }

  const result = await shareToStory(userId, (await params).id);
  if (result === "notFound") {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  if (result === "tooMany") {
    return NextResponse.json({ error: await apiText("tooManyStories") }, { status: 429 });
  }
  return NextResponse.json({ ok: true });
}

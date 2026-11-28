import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { isModerator, reactivateUser } from "@/lib/reports-db";

// Reactivar una cuenta suspendida. Solo quien modera.
export async function DELETE(
  _req: Request,
  { params }: RouteContext<"/api/moderation/suspensions/[userId]">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  if (
    !(await isModerator(session.user.id)) ||
    !(await reactivateUser((await params).userId))
  ) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { unblockUser } from "@/lib/blocks";

// Desbloquear. Solo quita mis propios bloqueos.
export async function DELETE(
  _req: Request,
  { params }: RouteContext<"/api/blocks/[userId]">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  if (!(await unblockUser(session.user.id, (await params).userId))) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

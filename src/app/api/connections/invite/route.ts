import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { readyAccount } from "@/lib/account-ready";
import { notifyFollowInvite } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { pushSoon } from "@/lib/push-soon";
import { allow } from "@/lib/rate-limit";
import { visibleUser } from "@/lib/visibility";

const schema = z.object({ userId: z.string().min(1).max(60) });
const DAY = 86_400;

// Invitar a alguien a que me siga. Solo le llega un aviso: decide esa persona.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const me = session.user.id;
  if (!(await readyAccount(me))) {
    return NextResponse.json({ error: await apiText("completeData") }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.userId === me) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  const targetId = parsed.data.userId;

  const target = await prisma.user.findFirst({
    where: { AND: [{ id: targetId }, visibleUser(me)] },
    select: { id: true },
  });
  if (!target) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  // Si ya me sigue o ya me lo pidió, no hay a qué invitar.
  const already = await prisma.connection.findFirst({
    where: { requesterId: targetId, addresseeId: me },
    select: { id: true },
  });
  if (already) return NextResponse.json({ ok: true });

  if (!(await allow(`invite:${me}`, 20, DAY))) {
    return NextResponse.json({ error: await apiText("tooManyInvites") }, { status: 429 });
  }
  // Una invitación por persona cada semana: la repetida no vuelve a avisar.
  if (await allow(`invite:${me}:${targetId}`, 1, 7 * DAY)) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: me },
      select: { name: true },
    });
    await notifyFollowInvite({
      toUserId: targetId,
      fromId: me,
      fromName: user.name,
    });
    pushSoon();
  }
  return NextResponse.json({ ok: true });
}

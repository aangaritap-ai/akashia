import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { blockUser } from "@/lib/blocks";
import { allow } from "@/lib/rate-limit";

const schema = z.object({ userId: z.string().min(1).max(60) });

// Bloquear a una persona.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const me = session.user.id;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  if (!(await allow(`block:${me}`, 30, 3600))) {
    return NextResponse.json({ error: await apiText("tooManyReports") }, { status: 429 });
  }
  if (!(await blockUser(me, parsed.data.userId))) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

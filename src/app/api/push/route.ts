import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { prisma } from "@/lib/prisma";
import { isPushEndpoint, MAX_DEVICES, pushConfig } from "@/lib/push";
import { allow } from "@/lib/rate-limit";

const device = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});

async function me() {
  return (await auth())?.user?.id ?? null;
}

const unauthorized = async () =>
  NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });

// La clave pública que necesita el navegador; vacía si no están configurados.
export async function GET() {
  if (!(await me())) return unauthorized();
  return NextResponse.json({ publicKey: pushConfig()?.publicKey ?? null });
}

// Este aparato quiere recibir mis avisos. Si antes era de otra cuenta, pasa a
// la mía.
export async function POST(req: Request) {
  const userId = await me();
  if (!userId) return unauthorized();
  const parsed = device.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  if (!(await allow(`push:${userId}`, 60, 3600))) {
    return NextResponse.json({ error: await apiText("tooManyReports") }, { status: 429 });
  }
  const { endpoint, keys } = parsed.data;
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    create: { userId, endpoint, ...keys },
    update: { userId, ...keys },
  });
  // Se conservan los aparatos más recientes.
  const old = await prisma.pushSubscription.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    skip: MAX_DEVICES,
    select: { id: true },
  });
  if (old.length > 0) {
    await prisma.pushSubscription.deleteMany({
      where: { id: { in: old.map((d) => d.id) } },
    });
  }
  return NextResponse.json({ ok: true });
}

// Dejar de recibir en este aparato.
export async function DELETE(req: Request) {
  const userId = await me();
  if (!userId) return unauthorized();
  const parsed = z
    .object({ endpoint: z.string().max(1000) })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  await prisma.pushSubscription.deleteMany({
    where: { userId, endpoint: parsed.data.endpoint },
  });
  return NextResponse.json({ ok: true });
}

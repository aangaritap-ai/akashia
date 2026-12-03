import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { prisma } from "@/lib/prisma";

const schema = z.object({ show: z.boolean() });

// Mostrar u ocultar que estoy en línea.
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  await prisma.user.update({
    where: { id: session.user.id },
    data: { showOnline: parsed.data.show },
  });
  return NextResponse.json({ ok: true });
}

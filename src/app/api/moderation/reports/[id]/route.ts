import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { deleteFiles } from "@/lib/own-files";
import { prisma } from "@/lib/prisma";
import { MODERATION_ACTIONS } from "@/lib/reports";
import { isModerator, resolveReport } from "@/lib/reports-db";

const schema = z.object({ action: z.enum(MODERATION_ACTIONS) });

// Atender un reporte. Solo quien modera.
export async function PATCH(
  req: Request,
  { params }: RouteContext<"/api/moderation/reports/[id]">
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  // Misma respuesta que una dirección inexistente.
  if (!(await isModerator(session.user.id))) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }

  const { id } = await params;
  const result = await prisma.$transaction(
    (tx) => resolveReport(id, parsed.data.action, tx),
    { timeout: 20_000, maxWait: 10_000 }
  );
  if ("error" in result) {
    if (result.error === "gone") {
      return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
    }
    return NextResponse.json(
      {
        error: await apiText(
          result.error === "moderator" ? "cannotSuspendModerator" : "noAccountToSuspend"
        ),
      },
      { status: 400 }
    );
  }
  await deleteFiles(result.files);
  return NextResponse.json({ ok: true });
}

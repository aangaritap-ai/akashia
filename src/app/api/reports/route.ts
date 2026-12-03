import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { apiText } from "@/lib/api-locale";
import { pushSoon } from "@/lib/push-soon";
import { blockUser } from "@/lib/blocks";
import { sendEmail } from "@/lib/email";
import { newReportEmail } from "@/lib/email-templates";
import { LEGAL } from "@/lib/legal";
import { allow } from "@/lib/rate-limit";
import {
  MAX_REPORT_DETAILS,
  REPORT_REASONS,
  REPORT_TARGETS,
} from "@/lib/reports";
import { createReport } from "@/lib/reports-db";

const schema = z.object({
  type: z.enum(REPORT_TARGETS),
  id: z.string().min(1).max(60),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(MAX_REPORT_DETAILS).optional(),
  // Además de reportar, bloquear a la persona responsable.
  block: z.boolean().optional(),
});

// Reportar algo que quien tiene la sesión puede ver.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const userId = session.user.id;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: await apiText("invalidData") }, { status: 400 });
  }
  if (!(await allow(`report:${userId}`, 20, 3600))) {
    return NextResponse.json({ error: await apiText("tooManyReports") }, { status: 429 });
  }

  const { type, id, reason, details, block } = parsed.data;
  const result = await createReport({
    reporterId: userId,
    type,
    targetId: id,
    reason,
    details,
  });
  if ("error" in result) {
    return result.error === "own"
      ? NextResponse.json({ error: await apiText("ownReport") }, { status: 400 })
      : NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }

  const blocked =
    block && result.reportedId
      ? await blockUser(userId, result.reportedId)
      : false;

  // Correo de aviso, sin contenido. Un fallo no debe perder el reporte.
  if (result.isNew && (await allow("report-mail", 20, 3600))) {
    await sendEmail({
      to: LEGAL.contact,
      ...newReportEmail({ reason }),
    }).catch((err) =>
      console.error("[Akashia] No se pudo avisar del reporte:", err?.message)
    );
  }

  pushSoon();
  return NextResponse.json({ ok: true, blocked });
}

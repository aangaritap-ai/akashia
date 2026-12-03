import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { apiText, callerLocale } from "@/lib/api-locale";
import { pushConfig, sendToUser } from "@/lib/push";
import { allow } from "@/lib/rate-limit";
import { textsFor } from "@/lib/translator";
import { routing } from "@/i18n/routing";

// "Enviar un aviso de prueba" a mis propios aparatos.
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: await apiText("notAuthenticated") }, { status: 401 });
  }
  const userId = session.user.id;
  if (!pushConfig()) {
    return NextResponse.json({ error: await apiText("notFound") }, { status: 404 });
  }
  if (!(await allow(`push-test:${userId}`, 5, 600))) {
    return NextResponse.json({ error: await apiText("tooManyReports") }, { status: 429 });
  }
  const locale = await callerLocale();
  const texts = textsFor(locale, "saved");
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const delivered = await sendToUser(userId, {
    title: "Akashia",
    body: texts("pushTest"),
    url: `${prefix}/dashboard/notifications`,
    tag: "prueba",
  });
  return NextResponse.json({ ok: true, delivered });
}

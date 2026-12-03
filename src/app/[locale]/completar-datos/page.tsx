import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import AuthShell from "@/components/AuthShell";
import ContactForm from "@/components/ContactForm";
import DeleteAccountSection from "@/components/DeleteAccountSection";
import { localizedPath } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import { isAccountReady, readySelect } from "@/lib/account-ready";
import { needsAgeCheck } from "@/lib/age";
import { splitName } from "@/lib/contact";
import { safeReturn } from "@/lib/return-to";
import { prisma } from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contact");
  return { title: t("meta") };
}

// Para cuentas que aún no tienen los datos obligatorios (las anteriores y las
// creadas con Google). Desde aquí también pueden eliminar la cuenta.
export default async function CompleteContactPage({
  searchParams,
}: PageProps<"/[locale]/completar-datos">) {
  const { eliminar, callbackUrl } = await searchParams;
  const back = safeReturn(callbackUrl);
  const locale = await getLocale();
  const session = await auth();
  if (!session?.user?.id) redirect(localizedPath("/login", locale));

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: readySelect,
  });
  if (!user) redirect(localizedPath("/login", locale));
  if (isAccountReady(user)) redirect(localizedPath(back, locale));

  const t = await getTranslations("contact");

  return (
    <AuthShell title={t("completeTitle")} subtitle={t("completeSubtitle")}>
      <ContactForm
        returnTo={back}
        askAge={needsAgeCheck(user)}
        values={{
          ...splitName(user.name, user.lastName),
          phone: user.phone ?? "",
          city: user.city ?? "",
        }}
      />
      <DeleteAccountSection
        returnTo="/completar-datos"
        error={typeof eliminar === "string" ? eliminar : undefined}
      />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import type { ComponentType } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import LegalPage from "@/components/LegalPage";
import DeleteAccountEn from "@/content/legal/delete-account.en";
import DeleteAccountEs from "@/content/legal/delete-account.es";
import type { AppLocale } from "@/i18n/routing";

// Al agregar un idioma, suma aquí su texto.
const CONTENT: Record<AppLocale, ComponentType> = {
  es: DeleteAccountEs,
  en: DeleteAccountEn,
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");
  return { title: `${t("deleteTitle")} — Akashia` };
}

export default async function DeleteAccountPage() {
  const t = await getTranslations("legal");
  const Content = CONTENT[await getLocale()];

  return (
    <LegalPage title={t("deleteTitle")}>
      <Content />
    </LegalPage>
  );
}

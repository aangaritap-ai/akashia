import type { Metadata } from "next";
import type { ComponentType } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import LegalPage from "@/components/LegalPage";
import ChildSafetyEn from "@/content/legal/child-safety.en";
import ChildSafetyEs from "@/content/legal/child-safety.es";
import type { AppLocale } from "@/i18n/routing";

// Al agregar un idioma, suma aquí su texto.
const CONTENT: Record<AppLocale, ComponentType> = {
  es: ChildSafetyEs,
  en: ChildSafetyEn,
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");
  return { title: `${t("childTitle")} — Akashia` };
}

export default async function ChildSafetyPage() {
  const t = await getTranslations("legal");
  const Content = CONTENT[await getLocale()];

  return (
    <LegalPage title={t("childTitle")}>
      <Content />
    </LegalPage>
  );
}

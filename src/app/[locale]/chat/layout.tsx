import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedPath } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import { requireContact } from "@/lib/require-contact";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("chat");
  return { title: t("title"), robots: { index: false, follow: false } };
}

// Al abrirse el teclado la pantalla se encoge: el campo de escribir no queda
// tapado.
export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ef" },
    { media: "(prefers-color-scheme: dark)", color: "#14120f" },
  ],
};

export default async function ChatLayout({
  children,
}: LayoutProps<"/[locale]/chat">) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(localizedPath("/login?callbackUrl=%2Fchat", await getLocale()));
  }
  await requireContact(session.user.id, "/chat");
  return children;
}

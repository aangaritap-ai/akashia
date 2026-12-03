"use client";

import { useTranslations } from "next-intl";
import { openChat } from "@/components/chat/dock-store";
import { IconChat } from "@/components/icons";
import { Link } from "@/i18n/navigation";

/** "Mensaje" en la página de alguien: en el computador abre una ventana. */
export default function MessageButton({ userId }: { userId: string }) {
  const t = useTranslations("share");

  return (
    <Link
      href={`/chat/nuevo/${userId}`}
      onClick={(e) => {
        const modified = e.metaKey || e.ctrlKey || e.shiftKey;
        if (modified || !window.matchMedia("(min-width: 1024px)").matches) {
          return;
        }
        e.preventDefault();
        openChat(`new:${userId}`);
      }}
      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-accent hover:border-accent"
    >
      <IconChat className="h-4 w-4" />
      {t("message")}
    </Link>
  );
}

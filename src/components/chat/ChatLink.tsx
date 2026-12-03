"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { toggleDock } from "@/components/chat/dock-store";
import { refreshPending, usePending } from "@/components/chat/pending-store";
import { IconChat } from "@/components/icons";
import { Link, usePathname } from "@/i18n/navigation";

/** El ícono del chat en la cabecera, con cuántas conversaciones esperan. */
export default function ChatLink({
  initial,
  dock = false,
  className = "",
}: {
  initial: number;
  /** En el computador abre el panel de mensajes en lugar de ir a la página. */
  dock?: boolean;
  className?: string;
}) {
  const t = useTranslations("chat");
  const pathname = usePathname();
  const count = usePending(initial);

  // Al cambiar de página puede haber cambiado (por ejemplo, tras leer).
  useEffect(() => {
    refreshPending();
  }, [pathname]);

  return (
    <Link
      href="/chat"
      aria-label={count > 0 ? t("openUnread", { count }) : t("title")}
      title={t("title")}
      onClick={(e) => {
        const modified = e.metaKey || e.ctrlKey || e.shiftKey;
        if (!dock || modified || pathname.startsWith("/chat")) return;
        e.preventDefault();
        toggleDock();
      }}
      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-foreground/[0.04] hover:text-foreground ${className}`}
    >
      <IconChat />
      {count > 0 && (
        <span className="absolute right-0 top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-red-600 px-0.5 text-[9px] font-semibold text-white ring-2 ring-background">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

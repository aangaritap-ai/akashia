"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useLive } from "@/components/chat/useLive";
import { IconChat } from "@/components/icons";
import { Link, usePathname } from "@/i18n/navigation";

/** El ícono del chat en la cabecera, con cuántas conversaciones esperan. */
export default function ChatLink({
  initial,
  className = "",
}: {
  initial: number;
  className?: string;
}) {
  const t = useTranslations("chat");
  const pathname = usePathname();
  const [count, setCount] = useState(initial);

  async function refresh() {
    const res = await fetch("/api/chat/unread").catch(() => null);
    if (res?.ok) setCount((await res.json()).count);
  }

  // Al cambiar de página puede haber cambiado (por ejemplo, tras leer).
  useEffect(() => {
    let alive = true;
    fetch("/api/chat/unread")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => alive && setCount(data.count))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  useLive(refresh, () => 60_000);

  return (
    <Link
      href="/chat"
      aria-label={count > 0 ? t("openUnread", { count }) : t("open")}
      title={t("title")}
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

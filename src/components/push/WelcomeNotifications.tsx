"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { answer, useAnswered } from "@/components/push/invite";
import { usePush } from "@/components/push/store";
import { IconChat, IconComment, IconHeart, IconUsers } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import { primaryButtonClass } from "@/components/ui";

function onModeChange(listener: () => void) {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Se está usando como aplicación instalada. */
function useIsApp() {
  return useSyncExternalStore(
    onModeChange,
    () => window.matchMedia("(display-mode: standalone)").matches,
    () => false
  );
}

const reasons = [
  { icon: IconHeart, key: "reactions" },
  { icon: IconComment, key: "comments" },
  { icon: IconUsers, key: "followers" },
  { icon: IconChat, key: "messages" },
] as const;

/**
 * La primera vez que se entra en la aplicación: pide permiso para los avisos,
 * explicando antes para qué.
 */
export default function WelcomeNotifications() {
  const t = useTranslations("welcome");
  const app = useIsApp();
  const done = useAnswered("welcome");
  const { state, busy, failed, enable } = usePush();

  if (!app || done || state !== "off") return null;

  async function allow() {
    await enable();
    answer("welcome");
  }

  function later() {
    answer("welcome");
    // Quien dice que ahora no, tampoco necesita la tarjeta enseguida.
    answer("card");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bienvenida"
      className="fixed inset-0 z-[80] flex flex-col items-center justify-between overflow-y-auto bg-background px-6 py-10 text-center"
    >
      <div className="flex flex-1 w-full max-w-sm flex-col items-center justify-center gap-5">
        <LogoMark className="h-20 w-20" variant="detail" />
        <h2
          id="bienvenida"
          className="font-display text-3xl font-medium text-foreground"
        >
          {t("title")}
        </h2>
        <p className="text-sm leading-relaxed text-muted">{t("body")}</p>
        <ul className="flex w-full flex-col gap-3 text-left">
          {reasons.map(({ icon: Icon, key }) => (
            <li
              key={key}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground"
            >
              <Icon className="h-5 w-5 shrink-0 text-gold" />
              {t(key)}
            </li>
          ))}
        </ul>
        {failed && (
          <p role="alert" className="text-sm text-red-600">
            {t("failed")}
          </p>
        )}
      </div>
      <div className="flex w-full max-w-sm flex-col gap-2 pt-6">
        <button
          type="button"
          onClick={allow}
          disabled={busy}
          className={`${primaryButtonClass} !py-3.5`}
        >
          {busy ? t("allowing") : t("allow")}
        </button>
        <button
          type="button"
          onClick={later}
          className="rounded-xl px-4 py-3 text-sm text-muted hover:bg-foreground/[0.04]"
        >
          {t("later")}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import {
  applyTheme,
  readTheme,
  saveTheme,
  subscribeTheme,
  THEMES,
} from "@/components/theme/theme";

function useTheme() {
  return useSyncExternalStore(subscribeTheme, readTheme, () => "auto" as const);
}

/** Automático (como el celular), claro u oscuro. */
export default function ThemeSwitcher() {
  const t = useTranslations("theme");
  const current = useTheme();

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface px-5 py-4 max-sm:flex-col max-sm:items-stretch">
      <div>
        <div className="text-sm font-semibold text-foreground">{t("label")}</div>
        <p className="text-xs text-muted">{t("hint")}</p>
      </div>
      <div
        role="radiogroup"
        aria-label={t("label")}
        className="flex shrink-0 gap-1 rounded-xl border border-border p-1"
      >
        {THEMES.map((theme) => (
          <button
            key={theme}
            type="button"
            role="radio"
            aria-checked={current === theme}
            onClick={() => saveTheme(theme)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-sm ${
              current === theme
                ? "bg-accent font-semibold text-accent-foreground"
                : "text-muted hover:bg-foreground/[0.05]"
            }`}
          >
            {t(theme)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Vuelve a poner el tema elegido si la página se redibuja entera. */
export function ThemeSync() {
  const current = useTheme();
  useEffect(() => {
    applyTheme(current);
  }, [current]);
  return null;
}

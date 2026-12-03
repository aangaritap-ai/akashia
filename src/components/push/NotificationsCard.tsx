"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { usePush } from "@/components/push/store";
import { IconBell } from "@/components/icons";
import { blockSecondaryClass, primaryButtonClass } from "@/components/ui";

const HIDDEN_KEY = "akashia:avisos-oculto";
const listeners = new Set<() => void>();
let hiddenNow = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readHidden() {
  if (hiddenNow) return true;
  try {
    return localStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

function hide() {
  hiddenNow = true;
  try {
    localStorage.setItem(HIDDEN_KEY, "1");
  } catch {
    // Sin almacenamiento, queda oculta hasta recargar.
  }
  listeners.forEach((listener) => listener());
}

/** En iPhone solo hay avisos con la aplicación instalada. */
function useIsApple() {
  return useSyncExternalStore(
    subscribe,
    () => /iPhone|iPad|iPod/.test(navigator.userAgent),
    () => false
  );
}

/**
 * Activar los avisos en este aparato. En Inicio es una invitación que se puede
 * cerrar; en el perfil queda fija con su estado.
 */
export default function NotificationsCard({
  dismissible = false,
}: {
  dismissible?: boolean;
}) {
  const t = useTranslations("push");
  const { state, busy, failed, enable, disable } = usePush();
  const hidden = useSyncExternalStore(subscribe, readHidden, () => true);
  const apple = useIsApple();
  const [test, setTest] = useState<"idle" | "sending" | "sent" | "failed">(
    "idle"
  );

  if (state === "checking" || state === "unavailable") return null;
  if (state === "unsupported" && (dismissible || !apple)) return null;
  // La invitación solo mientras falte activarlos.
  if (dismissible && (hidden || state !== "off")) return null;

  async function sendTest() {
    setTest("sending");
    const res = await fetch("/api/push/test", { method: "POST" }).catch(
      () => null
    );
    const data = await res?.json().catch(() => null);
    setTest(res?.ok && data?.delivered > 0 ? "sent" : "failed");
  }

  return (
    <section
      aria-label={t("title")}
      className="relative flex flex-col gap-3 rounded-2xl border border-gold/40 bg-surface px-4 py-4 shadow-sm"
    >
      <div className={`flex items-start gap-3 ${dismissible ? "pr-8" : ""}`}>
        <IconBell className="mt-0.5 h-6 w-6 shrink-0 text-accent" />
        <div>
          <h2 className="text-sm font-semibold text-foreground">{t("title")}</h2>
          <p className="text-xs leading-relaxed text-muted">
            {t(
              state === "on"
                ? "on"
                : state === "blocked"
                  ? "blocked"
                  : state === "unsupported"
                    ? "installFirst"
                    : "body"
            )}
          </p>
        </div>
      </div>

      {state === "off" && (
        <button
          type="button"
          onClick={enable}
          disabled={busy}
          className={primaryButtonClass}
        >
          {busy ? t("enabling") : t("enable")}
        </button>
      )}

      {state === "on" && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={sendTest}
            disabled={test === "sending"}
            className={`${blockSecondaryClass} !w-auto`}
          >
            {t("test")}
          </button>
          <button
            type="button"
            onClick={disable}
            disabled={busy}
            className="px-2 py-2 text-xs text-muted hover:text-red-600 hover:underline"
          >
            {t("disable")}
          </button>
          {(test === "sent" || test === "failed") && (
            <p role="status" className="w-full text-xs text-muted">
              {t(test === "sent" ? "testSent" : "testFailed")}
            </p>
          )}
        </div>
      )}

      {failed && (
        <p role="alert" className="text-xs text-red-600">
          {t("failed")}
        </p>
      )}

      {dismissible && (
        <button
          type="button"
          onClick={hide}
          aria-label={t("dismiss")}
          title={t("dismiss")}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-muted hover:bg-black/[0.05] hover:text-foreground"
        >
          ×
        </button>
      )}
    </section>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { requestCreate } from "@/components/mobile/create-store";
import { IconCapsule, IconCheck, IconPen, IconUsers, IconCamera } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { pendingSteps, type Step, type StepsDone } from "@/lib/first-steps";

const listeners = new Set<() => void>();
const closed = new Set<string>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const keyFor = (userId: string) => `akashia:pasos-oculto:${userId}`;

function isClosed(userId: string) {
  if (closed.has(userId)) return true;
  try {
    return localStorage.getItem(keyFor(userId)) === "1";
  } catch {
    return false;
  }
}

function close(userId: string) {
  closed.add(userId);
  try {
    localStorage.setItem(keyFor(userId), "1");
  } catch {
    // Sin almacenamiento, queda oculta hasta recargar.
  }
  listeners.forEach((listener) => listener());
}

const ICONS = {
  photo: IconCamera,
  follow: IconUsers,
  share: IconPen,
  capsule: IconCapsule,
} as const;

const LINKS: Partial<Record<Step, string>> = {
  photo: "/dashboard/profile",
  follow: "/dashboard/connections",
  capsule: "/dashboard/capsules/new",
};

/**
 * "Primeros pasos" en Inicio: lo que le falta a una cuenta para sacarle
 * provecho. Desaparece al completarlos o al cerrarla.
 */
export default function FirstSteps({
  userId,
  done,
}: {
  userId: string;
  done: StepsDone;
}) {
  const t = useTranslations("steps");
  const hidden = useSyncExternalStore(
    subscribe,
    () => isClosed(userId),
    () => true
  );
  const pending = pendingSteps(done);
  if (hidden || pending.length === 0) return null;

  const all = Object.keys(done) as Step[];
  const count = all.length - pending.length;
  const row =
    "flex w-full items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-left text-sm";

  return (
    <section
      aria-label={t("title")}
      className="relative flex flex-col gap-3 rounded-2xl border border-gold/40 bg-surface px-4 py-4 shadow-sm"
    >
      <div className="pr-8">
        <h2 className="font-display text-lg font-medium text-foreground">
          {t("title")}
        </h2>
        <p className="text-xs text-muted">
          {t("progress", { done: count, total: all.length })}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="h-1.5 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className="h-full rounded-full bg-gold"
          style={{ width: `${(count / all.length) * 100}%` }}
        />
      </div>
      <ul className="flex flex-col gap-2">
        {all.map((step) => {
          const Icon = done[step] ? IconCheck : ICONS[step];
          const content = (
            <>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  done[step]
                    ? "bg-emerald-600 text-white"
                    : "bg-accent/10 text-accent"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span
                  className={`block font-semibold ${done[step] ? "text-muted line-through" : "text-foreground"}`}
                >
                  {t(step)}
                </span>
                {!done[step] && (
                  <span className="block text-xs text-muted">
                    {t(`${step}Hint`)}
                  </span>
                )}
              </span>
            </>
          );
          const href = LINKS[step];
          return (
            <li key={step}>
              {done[step] ? (
                <div className={row}>{content}</div>
              ) : href ? (
                <Link href={href} className={`${row} hover:border-accent`}>
                  {content}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => requestCreate("post")}
                  className={`${row} hover:border-accent`}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => close(userId)}
        aria-label={t("dismiss")}
        title={t("dismiss")}
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-muted hover:bg-foreground/[0.05] hover:text-foreground"
      >
        ×
      </button>
    </section>
  );
}

"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { inputClass, primaryButtonClass } from "@/components/ui";
import {
  MAX_REPORT_DETAILS,
  REPORT_REASONS,
  type ReportKind,
  type ReportReasonKind,
} from "@/lib/reports";

/** La ventana para reportar algo y, si se quiere, bloquear a su autor. */
export default function ReportDialog({
  type,
  id,
  canBlock = false,
  onClose,
}: {
  type: ReportKind;
  id: string;
  /** Hay una cuenta responsable a la que se puede bloquear. */
  canBlock?: boolean;
  onClose: (blocked: boolean) => void;
}) {
  const t = useTranslations("safety");
  const common = useTranslations("common");
  const router = useRouter();
  const [reason, setReason] = useState<ReportReasonKind | null>(null);
  const [details, setDetails] = useState("");
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ blocked: boolean } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  function close() {
    onClose(Boolean(done?.blocked));
    // Lo bloqueado deja de verse.
    if (done?.blocked) router.refresh();
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    const previous = document.activeElement as HTMLElement | null;
    // Sobre una historia el fondo ya está quieto: de eso se encarga ella, y al
    // cerrarse las dos a la vez no hay que volver a dejarlo así.
    const lock = document.body.style.overflow !== "hidden";
    const overflow = document.body.style.overflow;
    if (lock) document.body.style.overflow = "hidden";
    boxRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", handler);
      if (lock) document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reason || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, reason, details, block }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) setDone({ blocked: Boolean(data?.blocked) });
      else setError(data?.error || common("actionFailed"));
    } catch {
      setError(common("offline"));
    }
    setBusy(false);
  }

  // En <body>: dentro de una tarjeta animada, "fixed" se mediría contra ella.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 sm:items-center sm:p-4">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t(`title${type}`)}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-surface p-5 text-left text-foreground shadow-xl outline-none sm:rounded-2xl"
      >
        <h2 className="font-display text-xl font-medium">{t(`title${type}`)}</h2>

        {done ? (
          <div className="mt-3 flex flex-col gap-4">
            <p role="status" className="text-sm leading-relaxed">
              {t("thanks")} {done.blocked && t("alsoBlocked")}
            </p>
            <button
              type="button"
              onClick={close}
              className={`${primaryButtonClass} self-end`}
            >
              {t("close")}
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="mt-3 flex flex-col gap-4">
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-sm text-muted">{t("why")}</legend>
              {REPORT_REASONS.map((value) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-foreground/[0.04]"
                >
                  <input
                    type="radio"
                    name="reason"
                    value={value}
                    checked={reason === value}
                    onChange={() => setReason(value)}
                    className="h-4 w-4 accent-accent"
                  />
                  {t(`reason${value}`)}
                </label>
              ))}
            </fieldset>

            {reason === "CHILD_SAFETY" && (
              <p className="text-xs leading-relaxed text-muted">
                {t("childHelp")}{" "}
                <Link
                  href="/seguridad-infantil"
                  className="text-accent underline"
                >
                  {t("childStandards")}
                </Link>
              </p>
            )}

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-muted">{t("details")}</span>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={MAX_REPORT_DETAILS}
                rows={3}
                className={inputClass}
              />
            </label>

            {canBlock && (
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={block}
                  onChange={(e) => setBlock(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-accent"
                />
                <span>
                  {t("blockToo")}
                  <span className="block text-xs text-muted">
                    {t("blockHint")}
                  </span>
                </span>
              </label>
            )}

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={close}
                className="rounded-xl px-4 py-2.5 text-sm text-muted hover:bg-foreground/[0.04]"
              >
                {common("cancel")}
              </button>
              <button
                type="submit"
                disabled={!reason || busy}
                className={primaryButtonClass}
              >
                {busy ? common("sending") : t("send")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}

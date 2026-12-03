"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

/** "Mostrar cuando estoy en línea", en el perfil. */
export default function OnlineToggle({ initial }: { initial: boolean }) {
  const t = useTranslations("chat");
  const common = useTranslations("common");
  const [show, setShow] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change() {
    const next = !show;
    setShow(next);
    setBusy(true);
    setFailed(false);
    const res = await fetch("/api/profile/online", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ show: next }),
    }).catch(() => null);
    if (!res?.ok) {
      setShow(!next);
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface px-5 py-4">
      <div>
        <div className="text-sm font-semibold text-foreground">
          {t("onlineLabel")}
        </div>
        <p className="text-xs text-muted">{t("onlineHint")}</p>
        {failed && (
          <p role="alert" className="text-xs text-red-600">
            {common("actionFailed")}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={show}
        aria-label={t("onlineLabel")}
        onClick={change}
        disabled={busy}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${show ? "bg-accent" : "bg-foreground/20"}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow transition-all ${show ? "left-6" : "left-1"}`}
        />
      </button>
    </div>
  );
}

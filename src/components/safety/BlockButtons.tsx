"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useApiAction } from "@/components/useApiAction";
import { blockSecondaryClass } from "@/components/ui";
import { hideSuggestion } from "@/lib/hidden-suggestions";

const quiet = "text-xs text-muted hover:text-red-600 hover:underline";

/** Bloquear a alguien, con una confirmación que explica qué pasa. */
export function BlockButton({
  userId,
  name,
}: {
  userId: string;
  name: string;
}) {
  const t = useTranslations("safety");
  const common = useTranslations("common");
  const { busy, error, run } = useApiAction();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={quiet}>
        {t("block")}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t("blockName", { name })}
      className="flex w-full flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <strong>{t("blockName", { name })}</strong>
      <span>{t("blockExplain")}</span>
      {error && <span role="alert">{error}</span>}
      <div className="flex gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run(
              () =>
                fetch("/api/blocks", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ userId }),
                }),
              () => hideSuggestion(userId)
            )
          }
          className="font-semibold hover:underline disabled:opacity-50"
        >
          {busy ? common("sending") : t("yesBlock")}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="hover:underline"
        >
          {common("cancel")}
        </button>
      </div>
    </div>
  );
}

export function UnblockButton({ userId }: { userId: string }) {
  const t = useTranslations("safety");
  const common = useTranslations("common");
  const { busy, error, run } = useApiAction();

  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          run(
            () => fetch(`/api/blocks/${userId}`, { method: "DELETE" }),
            () => {}
          )
        }
        className={`${blockSecondaryClass} !w-auto`}
      >
        {busy ? common("sending") : t("unblock")}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      )}
    </span>
  );
}

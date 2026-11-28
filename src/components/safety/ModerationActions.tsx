"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useApiAction } from "@/components/useApiAction";
import { blockSecondaryClass } from "@/components/ui";
import type { ModerationAction, ReportKind } from "@/lib/reports";

const button = `${blockSecondaryClass} !w-auto`;

/** Los botones de un reporte pendiente. Retirar y suspender piden confirmar. */
export function ReportActions({
  reportId,
  type,
  name,
}: {
  reportId: string;
  type: ReportKind;
  /** La cuenta responsable, si se puede suspender. */
  name: string | null;
}) {
  const t = useTranslations("moderation");
  const common = useTranslations("common");
  const { busy, error, run } = useApiAction();
  const [confirming, setConfirming] = useState<ModerationAction | null>(null);

  const apply = (action: ModerationAction) =>
    run(
      () =>
        fetch(`/api/moderation/reports/${reportId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }),
      () => setConfirming(null)
    );

  return (
    <div className="flex flex-col gap-2">
      {confirming ? (
        <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>
            {confirming === "suspend"
              ? t("confirmSuspend", { name: name ?? "" })
              : t(`confirmRemove${type}`)}
          </span>
          <div className="flex gap-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => apply(confirming)}
              className="font-semibold hover:underline disabled:opacity-50"
            >
              {busy ? common("sending") : t("confirm")}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className="hover:underline"
            >
              {common("cancel")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setConfirming("remove")}
            className={button}
          >
            {t(`remove${type}`)}
          </button>
          {name !== null && (
            <button
              type="button"
              onClick={() => setConfirming("suspend")}
              className={button}
            >
              {t("suspend")}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => apply("dismiss")}
            className={button}
          >
            {t("dismiss")}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function ReactivateButton({ userId }: { userId: string }) {
  const t = useTranslations("moderation");
  const common = useTranslations("common");
  const { busy, error, run } = useApiAction();

  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          run(
            () =>
              fetch(`/api/moderation/suspensions/${userId}`, {
                method: "DELETE",
              }),
            () => {}
          )
        }
        className={button}
      >
        {busy ? common("sending") : t("reactivate")}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      )}
    </span>
  );
}

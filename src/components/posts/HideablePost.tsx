"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

const Hide = createContext<() => void>(() => {});

/** Lo llama el menú de la publicación cuando ya quedó oculta. */
export const useHidePost = () => useContext(Hide);

/** Cambia la publicación por un aviso con "Deshacer". */
export default function HideablePost({
  messageId,
  children,
}: {
  messageId: string;
  children: ReactNode;
}) {
  const t = useTranslations("messages");
  const common = useTranslations("common");
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function undo() {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/messages/${messageId}/hide`, {
        method: "DELETE",
      });
      if (res.ok) setHidden(false);
      else setFailed(true);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  if (hidden) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-surface px-5 py-4 text-sm text-muted"
      >
        <span className="min-w-0 flex-1">
          {failed ? common("actionFailed") : t("hiddenNotice")}
        </span>
        <button
          type="button"
          onClick={undo}
          disabled={busy}
          className="font-semibold text-accent hover:underline disabled:opacity-50"
        >
          {t("undoHide")}
        </button>
      </div>
    );
  }
  return <Hide value={() => setHidden(true)}>{children}</Hide>;
}

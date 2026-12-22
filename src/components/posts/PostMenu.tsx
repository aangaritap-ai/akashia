"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { IconClose, IconDots, IconFlag, IconLock } from "@/components/icons";
import Sheet from "@/components/mobile/Sheet";
import { useHidePost } from "@/components/posts/HideablePost";
import ReportDialog from "@/components/safety/ReportDialog";
import { useApiAction } from "@/components/useApiAction";

const row =
  "flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left text-sm font-medium hover:bg-foreground/[0.04]";

/** El botón ⋯ de una publicación: no me interesa, reportar, bloquear, borrar. */
export default function PostMenu({
  messageId,
  name,
  signedIn,
  canHide = false,
  canReport = false,
  blockUserId,
  canDelete = false,
}: {
  messageId: string;
  /** Quien la escribió. */
  name: string;
  signedIn: boolean;
  canHide?: boolean;
  canReport?: boolean;
  /** La cuenta que se puede bloquear, si la hay. */
  blockUserId?: string;
  canDelete?: boolean;
}) {
  const t = useTranslations("messages");
  const safety = useTranslations("safety");
  const common = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const hide = useHidePost();
  const { busy, error, run } = useApiAction();
  const [view, setView] = useState<"menu" | "block" | "delete" | null>(null);
  const [reporting, setReporting] = useState(false);
  const [hiding, setHiding] = useState<"no" | "busy" | "failed">("no");

  // Sin useApiAction: recargar la página quitaría también el "Deshacer".
  async function notInterested() {
    setHiding("busy");
    const res = await fetch(`/api/messages/${messageId}/hide`, {
      method: "POST",
    }).catch(() => null);
    if (!res?.ok) {
      setHiding("failed");
      return;
    }
    setView(null);
    hide();
  }

  // Sin sesión, primero hay que entrar.
  function withSession(then: () => void) {
    if (signedIn) then();
    else router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
  }
  const post = (url: string, body?: object) => () =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      ...(body && { body: JSON.stringify(body) }),
    });

  function item(
    label: string,
    icon: ReactNode,
    onClick: () => void,
    tone = ""
  ) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={busy || hiding === "busy"}
        className={`${row} ${tone} disabled:opacity-50`}
      >
        <span aria-hidden="true" className="flex w-6 justify-center">
          {icon}
        </span>
        {label}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setView("menu")}
        aria-haspopup="dialog"
        aria-label={t("postMenu", { name })}
        className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-foreground/[0.05]"
      >
        <IconDots />
      </button>

      {view && (
        <Sheet label={t("postMenu", { name })} onClose={() => setView(null)}>
          {view === "menu" ? (
            <div className="flex flex-col">
              {canHide &&
                item(t("notInterested"), <IconClose />, () =>
                  withSession(notInterested)
                )}
              {canReport &&
                item(safety("titlePOST"), <IconFlag />, () =>
                  withSession(() => {
                    setView(null);
                    setReporting(true);
                  })
                )}
              {blockUserId &&
                item(
                  t("blockPerson", { name }),
                  <IconLock />,
                  () => withSession(() => setView("block")),
                  "text-red-600"
                )}
              {canDelete &&
                item(
                  t("deletePost"),
                  <IconClose />,
                  () => setView("delete"),
                  "text-red-600"
                )}
            </div>
          ) : (
            <div className="flex flex-col gap-3 px-2 py-1 text-center">
              <h2 className="font-semibold">
                {view === "block"
                  ? safety("blockName", { name })
                  : t("confirmDelete")}
              </h2>
              {view === "block" && (
                <p className="text-sm text-muted">{safety("blockExplain")}</p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(
                    view === "block"
                      ? post("/api/blocks", { userId: blockUserId })
                      : () =>
                          fetch(`/api/messages/${messageId}`, {
                            method: "DELETE",
                          }),
                    () => setView(null)
                  )
                }
                className="rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {view === "block" ? safety("yesBlock") : t("yesDelete")}
              </button>
              <button
                type="button"
                onClick={() => setView("menu")}
                className="py-2 text-sm text-muted"
              >
                {common("cancel")}
              </button>
            </div>
          )}
          {(error || hiding === "failed") && (
            <p role="alert" className="mt-2 text-center text-sm text-red-600">
              {error ?? common("actionFailed")}
            </p>
          )}
        </Sheet>
      )}

      {reporting && (
        <ReportDialog
          type="POST"
          id={messageId}
          canBlock={Boolean(blockUserId)}
          onClose={() => setReporting(false)}
        />
      )}
    </>
  );
}

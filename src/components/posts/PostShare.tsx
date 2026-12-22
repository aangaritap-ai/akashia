"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconShare } from "@/components/icons";
import Sheet from "@/components/mobile/Sheet";
import ShareButton from "@/components/ShareButton";
import { useApiAction } from "@/components/useApiAction";

const row =
  "flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left text-sm font-medium hover:bg-foreground/[0.04]";

/** Compartir una publicación pública: en mi historia o enviando el enlace. */
export default function PostShare({
  messageId,
  path,
}: {
  messageId: string;
  path: string;
}) {
  const t = useTranslations("share");
  const { busy, error, run } = useApiAction();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t("sharePost")}
        title={t("share")}
        className="flex items-center rounded-full border border-border px-3 py-1.5 text-muted transition hover:bg-foreground/[0.03]"
      >
        <IconShare className="h-[18px] w-[18px]" />
      </button>
      {open && (
        <Sheet label={t("sharePost")} onClose={() => setOpen(false)}>
          <div className="flex flex-col">
            {done ? (
              <p role="status" className="px-3 py-3.5 text-sm font-semibold text-accent">
                {t("inStoryDone")}
              </p>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(
                    () =>
                      fetch(`/api/messages/${messageId}/story`, {
                        method: "POST",
                      }),
                    () => setDone(true)
                  )
                }
                className={`${row} disabled:opacity-50`}
              >
                <span aria-hidden="true" className="flex w-6 justify-center text-xl text-accent">
                  ⊕
                </span>
                <span>
                  <span className="block">{t("inStory")}</span>
                  <span className="block text-xs font-normal text-muted">
                    {t("inStoryHint")}
                  </span>
                </span>
              </button>
            )}
            <ShareButton
              path={path}
              text={t("post")}
              caption={t("sendLink")}
              className={row}
            />
          </div>
          {error && (
            <p role="alert" className="mt-2 text-center text-sm text-red-600">
              {error}
            </p>
          )}
        </Sheet>
      )}
    </>
  );
}

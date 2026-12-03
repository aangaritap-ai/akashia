"use client";

import { useTranslations } from "next-intl";
import type { Chat } from "@/components/chat/useConversation";
import { IconCamera, IconImage } from "@/components/icons";
import { primaryButtonClass } from "@/components/ui";
import { MAX_CHAT_TEXT } from "@/lib/chat";

const round =
  "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.07] focus-within:bg-foreground/[0.07]";

/** Abajo de la conversación: escribir, o responder una solicitud. */
export default function Composer({
  chat,
  onOptions,
  compact = false,
}: {
  chat: Chat;
  onOptions: () => void;
  compact?: boolean;
}) {
  const t = useTranslations("chat");
  const camera = useTranslations("camera");
  const common = useTranslations("common");
  const { view, text, photo, busy, error } = chat;
  const { person, state } = view;
  const canWrite = state === "accepted" || state === "new";
  const canPhoto = state === "accepted" || (state === "new" && !view.asRequest);
  const typed = Boolean(text.trim() || photo);

  const fileInput = (capture?: "environment") => (
    <input
      type="file"
      accept="image/*"
      capture={capture}
      className="sr-only"
      disabled={busy}
      onChange={(e) => {
        const file = e.target.files?.[0] ?? null;
        e.target.value = "";
        chat.pick(file);
      }}
    />
  );

  return (
    <div
      className={`border-t border-border bg-surface px-3 py-2 ${compact ? "" : "pb-[calc(0.5rem+env(safe-area-inset-bottom))]"}`}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {state === "waiting" && (
          <p className="py-2 text-center text-sm text-muted">
            {t("waiting", { name: person.name })}
          </p>
        )}

        {state === "incoming" && (
          <div className="flex flex-col gap-3 py-1 text-center">
            <p className="text-sm leading-relaxed text-foreground">
              {t("incoming", { name: person.name })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => chat.respond("decline")}
                className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-foreground/[0.04] disabled:opacity-60"
              >
                {t("decline")}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => chat.respond("accept")}
                className={`flex-1 ${primaryButtonClass}`}
              >
                {t("accept")}
              </button>
            </div>
            <button
              type="button"
              onClick={onOptions}
              className="self-center text-xs text-muted hover:underline"
            >
              {t("blockOrReport")}
            </button>
          </div>
        )}

        {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              chat.send();
            }}
            className="flex flex-col gap-2"
          >
            {photo && (
              <div className="relative w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.preview}
                  alt={t("photo")}
                  className="max-h-28 rounded-2xl border border-border"
                />
                <button
                  type="button"
                  onClick={chat.dropPhoto}
                  disabled={busy}
                  aria-label={t("removePhoto")}
                  className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-xs text-muted"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="flex items-end gap-1 rounded-[24px] border border-border bg-background p-1 focus-within:border-accent">
              {canPhoto && (
                // La cámara, solo en celulares y tabletas.
                <label className="bubble-mine flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full pointer-fine:hidden">
                  <IconCamera className="h-5 w-5" />
                  <span className="sr-only">{camera("takePhoto")}</span>
                  {fileInput("environment")}
                </label>
              )}
              <textarea
                value={text}
                onChange={(e) => chat.setText(e.target.value)}
                onKeyDown={(e) => {
                  // En computador Enter envía; en celular hace otra línea.
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing &&
                    window.matchMedia("(pointer: fine)").matches
                  ) {
                    e.preventDefault();
                    chat.send();
                  }
                }}
                maxLength={MAX_CHAT_TEXT}
                rows={1}
                placeholder={t("placeholder")}
                aria-label={t("placeholder")}
                className="field-sizing-content max-h-28 min-w-0 flex-1 resize-none self-center bg-transparent px-3 py-1.5 text-[15px] text-foreground outline-none placeholder:text-muted"
              />
              {typed ? (
                <button
                  type="submit"
                  disabled={busy}
                  className="h-9 shrink-0 rounded-full px-3 text-sm font-semibold text-accent hover:bg-accent/10 disabled:opacity-50"
                >
                  {busy ? common("sending") : t("send")}
                </button>
              ) : (
                <>
                  {canPhoto && (
                    <label className={round}>
                      <IconImage className="h-5 w-5" />
                      <span className="sr-only">{t("addPhoto")}</span>
                      {fileInput()}
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => chat.send("❤️")}
                    disabled={busy}
                    aria-label={t("sendHeart")}
                    title={t("sendHeart")}
                    className={`${round} text-lg disabled:opacity-50`}
                  >
                    ❤️
                  </button>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

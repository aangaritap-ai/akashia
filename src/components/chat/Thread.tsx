"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import OnlineAvatar from "@/components/chat/OnlineAvatar";
import type { Chat } from "@/components/chat/useConversation";
import ReportButton from "@/components/safety/ReportButton";
import { Link } from "@/i18n/navigation";
import type { ChatMessageView } from "@/lib/chat";

const MINUTE = 60_000;
// Más separados que esto ya no van en el mismo grupo / llevan la hora.
const GROUP_GAP = 10 * MINUTE;
const TIME_GAP = 30 * MINUTE;
const DOUBLE_TAP = 280;
const HOLD = 450;
const HEART = "❤️";

const gap = (a: ChatMessageView, b: ChatMessageView) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt);

/**
 * Algo que se puede tocar una vez, dos veces o dejar presionado. Con teclado,
 * Enter hace lo de un toque.
 */
function Pressable({
  onTap,
  onDoubleTap,
  onHold,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "onClick"> & {
  onTap: () => void;
  onDoubleTap: () => void;
  onHold: () => void;
}) {
  const timers = useRef({ tap: 0, hold: 0, held: false });

  useEffect(() => {
    const pending = timers.current;
    return () => {
      window.clearTimeout(pending.tap);
      window.clearTimeout(pending.hold);
    };
  }, []);

  const release = () => window.clearTimeout(timers.current.hold);

  return (
    <div
      {...props}
      role="button"
      tabIndex={0}
      onClick={() => {
        const now = timers.current;
        // Soltar después de mantener presionado no cuenta como toque.
        if (now.held) {
          now.held = false;
          return;
        }
        if (now.tap) {
          window.clearTimeout(now.tap);
          now.tap = 0;
          onDoubleTap();
          return;
        }
        now.tap = window.setTimeout(() => {
          now.tap = 0;
          onTap();
        }, DOUBLE_TAP);
      }}
      onPointerDown={() => {
        timers.current.held = false;
        release();
        timers.current.hold = window.setTimeout(() => {
          timers.current.held = true;
          onHold();
        }, HOLD);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTap();
        }
      }}
    >
      {children}
    </div>
  );
}

/**
 * Los mensajes, al estilo de las aplicaciones de mensajería: agrupados por
 * quien escribe. Doble toque pone un corazón; un toque o mantener presionado
 * muestra la hora y las opciones.
 */
export default function Thread({
  chat,
  compact = false,
}: {
  chat: Chat;
  compact?: boolean;
}) {
  const t = useTranslations("chat");
  const locale = useLocale();
  const { view, mounted, busy, listRef, loadOlder } = chat;
  const { person, state, messages } = view;
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);

  const toggle = (id: string) =>
    setSelected((current) => (current === id ? null : id));

  const gestures = (id: string, single: () => void) => ({
    onTap: single,
    onDoubleTap: () => chat.like(id),
    onHold: () => setSelected(id),
  });

  const when = (m: ChatMessageView) =>
    new Date(m.createdAt).toLocaleString(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  const hour = (m: ChatMessageView) =>
    new Date(m.createdAt).toLocaleTimeString(locale, {
      hour: "numeric",
      minute: "2-digit",
    });
  const lastMine = [...messages].reverse().find((m) => m.mine);
  const seen =
    view.seenAt && lastMine && view.seenAt >= lastMine.createdAt
      ? lastMine.id
      : null;

  return (
    <div
      ref={listRef}
      onScroll={(e) => chat.onScroll(e.currentTarget)}
      className="flex-1 overflow-y-auto overscroll-contain bg-surface px-3 py-3"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col">
        {view.hasOlder ? (
          <button
            type="button"
            onClick={loadOlder}
            className="mb-2 self-center text-sm font-semibold text-accent hover:underline"
          >
            {t("older")}
          </button>
        ) : (
          <div
            className={`flex flex-col items-center gap-2 text-center ${compact ? "py-3" : "py-6"}`}
          >
            <OnlineAvatar person={person} size={compact ? "lg" : "xl"} />
            <span className="font-display text-lg font-medium text-foreground">
              {person.name}
            </span>
            <Link
              href={`/memorial/${person.id}`}
              className="rounded-full bg-foreground/[0.07] px-4 py-1.5 text-xs font-semibold text-foreground hover:bg-foreground/[0.12]"
            >
              {t("viewProfile")}
            </Link>
            {state === "new" && (
              <p className="max-w-xs text-sm leading-relaxed text-muted">
                {view.asRequest
                  ? t("asRequest", { name: person.name })
                  : t("startHint", { name: person.name })}
              </p>
            )}
          </div>
        )}

        {mounted &&
          messages.map((m, i) => {
            const before = messages[i - 1];
            const after = messages[i + 1];
            const timed = !before || gap(before, m) > TIME_GAP;
            const first =
              timed || before.mine !== m.mine || gap(before, m) > GROUP_GAP;
            const last =
              !after || after.mine !== m.mine || gap(m, after) > GROUP_GAP;
            const hearts = Number(m.likes.mine) + Number(m.likes.theirs);
            const corners = m.mine
              ? `${first ? "" : "rounded-tr-md"} ${last ? "" : "rounded-br-md"}`
              : `${first ? "" : "rounded-tl-md"} ${last ? "" : "rounded-bl-md"}`;
            const open = selected === m.id;

            return (
              <div key={m.id} className="flex flex-col">
                {timed && (
                  <div className="my-3 self-center text-[11px] text-muted">
                    {when(m)}
                  </div>
                )}
                <div
                  className={`flex items-end gap-2 ${first && !timed ? "mt-2" : "mt-0.5"} ${m.mine ? "justify-end" : ""}`}
                >
                  {!m.mine && (
                    <span className="w-7 shrink-0">
                      {last && <OnlineAvatar person={person} size="xs" />}
                    </span>
                  )}
                  <div
                    className={`relative flex max-w-[76%] flex-col gap-1 ${m.mine ? "items-end" : "items-start"} ${hearts ? "mb-3" : ""}`}
                  >
                    {m.imageUrl && (
                      <Pressable
                        aria-label={t("seePhoto")}
                        {...gestures(m.id, () => setZoom(m.imageUrl))}
                        className="cursor-pointer select-none touch-manipulation overflow-hidden rounded-[20px] border border-border [-webkit-touch-callout:none]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.imageUrl}
                          alt={t("photo")}
                          loading="lazy"
                          draggable={false}
                          onLoad={chat.stickToBottom}
                          className={`w-full object-cover ${compact ? "max-h-52" : "max-h-72"}`}
                        />
                      </Pressable>
                    )}
                    {m.text && (
                      <Pressable
                        aria-expanded={open}
                        {...gestures(m.id, () => toggle(m.id))}
                        className={`cursor-pointer select-none touch-manipulation whitespace-pre-line [overflow-wrap:anywhere] [-webkit-touch-callout:none] ${
                          // El corazón solo va grande y sin globo.
                          m.text === HEART
                            ? "px-1 text-4xl leading-tight"
                            : `rounded-[20px] px-3.5 py-2 leading-relaxed ${compact ? "text-sm" : "text-[15px]"} ${corners} ${
                                m.mine
                                  ? "bubble-mine"
                                  : "bg-foreground/[0.07] text-foreground"
                              }`
                        }`}
                      >
                        {m.text}
                      </Pressable>
                    )}
                    {hearts > 0 && (
                      <button
                        type="button"
                        onClick={() => chat.like(m.id)}
                        aria-label={t(m.likes.mine ? "unlike" : "like")}
                        aria-pressed={m.likes.mine}
                        className={`absolute -bottom-3 flex items-center gap-1 rounded-full border border-border bg-surface px-1.5 text-xs leading-5 shadow-sm ${m.mine ? "right-3" : "left-3"}`}
                      >
                        <span aria-hidden="true">❤️</span>
                        {hearts > 1 && (
                          <span className="text-muted">{hearts}</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
                {open && (
                  <div
                    className={`mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted ${m.mine ? "justify-end pr-1" : "pl-9"}`}
                  >
                    <span>{hour(m)}</span>
                    {state === "accepted" && (
                      <button
                        type="button"
                        onClick={() => {
                          chat.like(m.id);
                          setSelected(null);
                        }}
                        className="font-semibold text-accent hover:underline"
                      >
                        {t(m.likes.mine ? "unlike" : "like")}
                      </button>
                    )}
                    {m.mine ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => chat.remove(m.id)}
                        className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        {t("deleteForBoth")}
                      </button>
                    ) : (
                      <ReportButton
                        type="MESSAGE"
                        id={m.id}
                        signedIn
                        canBlock
                        onBlocked={chat.gone}
                      />
                    )}
                  </div>
                )}
                {seen === m.id && (
                  <div className="mt-1 pr-1 text-right text-[11px] text-muted">
                    {t("seen")}
                  </div>
                )}
              </div>
            );
          })}
      </div>

      {zoom && (
        <button
          type="button"
          onClick={() => setZoom(null)}
          aria-label={t("closePhoto")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoom}
            alt={t("photo")}
            className="max-h-full max-w-full object-contain"
          />
        </button>
      )}
    </div>
  );
}

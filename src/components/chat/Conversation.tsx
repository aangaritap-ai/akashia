"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import Avatar from "@/components/Avatar";
import { useLive } from "@/components/chat/useLive";
import {
  IconCamera,
  IconChevronLeft,
  IconDots,
  IconImage,
  IconSend,
} from "@/components/icons";
import Sheet from "@/components/mobile/Sheet";
import { BlockButton } from "@/components/safety/BlockButtons";
import ReportButton from "@/components/safety/ReportButton";
import { primaryButtonClass } from "@/components/ui";
import { Link, useRouter } from "@/i18n/navigation";
import {
  CHAT_PAGE,
  MAX_CHAT_TEXT,
  type ChatMessageView,
  type ConversationView,
} from "@/lib/chat";
import { shrinkImage } from "@/lib/shrink-image";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads";

const noChanges = () => () => {};

const iconButton =
  "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-accent hover:bg-accent/10 focus-within:bg-accent/10";

export default function Conversation({ initial }: { initial: ConversationView }) {
  const t = useTranslations("chat");
  const common = useTranslations("common");
  const camera = useTranslations("camera");
  const uploads = useTranslations("uploads");
  const locale = useLocale();
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  // Si se está leyendo lo último, lo nuevo se muestra solo.
  const atBottom = useRef(true);
  const limit = useRef(CHAT_PAGE);
  const changed = useRef(0);
  // Horas y fechas se escriben en el aparato, con su zona horaria.
  const mounted = useSyncExternalStore(
    noChanges,
    () => true,
    () => false
  );
  const { person, state, messages } = view;
  const lastId = messages.at(-1)?.id;

  async function load() {
    if (!view.id) return;
    const res = await fetch(`/api/chat/${view.id}?limit=${limit.current}`).catch(
      () => null
    );
    if (!res) return;
    // Bloqueo, suspensión o rechazo: la conversación ya no está.
    if (res.status === 404) {
      router.replace("/chat");
      return;
    }
    if (!res.ok) return;
    const next: ConversationView = await res.json();
    if (next.messages.at(-1)?.id !== lastId) changed.current = Date.now();
    setView(next);
  }

  useLive(load, () => {
    const quiet = Date.now() - changed.current;
    return quiet < 60_000 ? 3000 : quiet < 300_000 ? 8000 : 20_000;
  });

  useEffect(() => {
    changed.current = Date.now();
  }, []);

  useLayoutEffect(() => {
    const box = list.current;
    if (box && atBottom.current) box.scrollTop = box.scrollHeight;
  }, [lastId, mounted, state]);

  function pick(file: File | null) {
    if (!file) return;
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto({ file, preview: URL.createObjectURL(file) });
    setError(null);
  }

  function dropPhoto() {
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto(null);
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || (!text.trim() && !photo)) return;
    setBusy(true);
    setError(null);
    try {
      let imageUrl: string | null = null;
      if (photo) {
        const ready = await shrinkImage(photo.file);
        if (ready.size > MAX_UPLOAD_BYTES) throw new Error(uploads("tooBig"));
        const form = new FormData();
        form.append("file", ready);
        const res = await fetch("/api/chat/upload", {
          method: "POST",
          body: form,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t("failed"));
        imageUrl = data.url;
      }
      const res = await fetch(view.id ? `/api/chat/${view.id}` : "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          imageUrl,
          ...(view.id ? {} : { toUserId: person.id }),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t("failed"));
      setText("");
      dropPhoto();
      atBottom.current = true;
      changed.current = Date.now();
      if (view.id) await load();
      else router.replace(`/chat/${data.conversationId}`);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? common("offline")
          : err instanceof Error
            ? err.message
            : t("failed")
      );
    } finally {
      setBusy(false);
    }
  }

  async function respond(action: "accept" | "decline") {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/chat/${view.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    if (!res?.ok) setError(t("failed"));
    else if (action === "decline") router.replace("/chat");
    else await load();
    setBusy(false);
  }

  async function remove(id: string) {
    setBusy(true);
    const res = await fetch(`/api/chat/messages/${id}`, {
      method: "DELETE",
    }).catch(() => null);
    if (res?.ok || res?.status === 404) {
      setSelected(null);
      await load();
    } else {
      setError(t("failed"));
    }
    setBusy(false);
  }

  const day = (m: ChatMessageView) =>
    new Date(m.createdAt).toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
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
  const canWrite = state === "accepted" || state === "new";
  const canPhoto = state === "accepted" || (state === "new" && !view.asRequest);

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
        pick(file);
      }}
    />
  );

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-background">
      <header className="flex items-center gap-2 border-b border-border bg-surface px-2 py-2">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2">
          <Link href="/chat" aria-label={t("back")} className={iconButton}>
            <IconChevronLeft />
          </Link>
          <Link
            href={`/memorial/${person.id}`}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Avatar name={person.name} src={person.avatarUrl} size="sm" />
            <span className="truncate font-semibold text-foreground">
              {person.name}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-label={t("options")}
            className={iconButton}
          >
            <IconDots />
          </button>
        </div>
      </header>

      <div
        ref={list}
        onScroll={(e) => {
          const box = e.currentTarget;
          atBottom.current =
            box.scrollHeight - box.scrollTop - box.clientHeight < 80;
        }}
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-4"
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-1.5">
          {view.hasOlder && (
            <button
              type="button"
              onClick={() => {
                limit.current += CHAT_PAGE;
                atBottom.current = false;
                load();
              }}
              className="mb-2 self-center text-sm font-semibold text-accent hover:underline"
            >
              {t("older")}
            </button>
          )}
          {state === "new" && (
            <div className="mt-8 flex flex-col items-center gap-3 text-center">
              <Avatar name={person.name} src={person.avatarUrl} size="xl" />
              <p className="max-w-xs text-sm leading-relaxed text-muted">
                {view.asRequest
                  ? t("asRequest", { name: person.name })
                  : t("startHint", { name: person.name })}
              </p>
            </div>
          )}
          {mounted &&
            messages.map((m, i) => (
              <div key={m.id} className="flex flex-col">
                {(i === 0 || day(messages[i - 1]) !== day(m)) && (
                  <div className="my-3 self-center text-xs text-muted">
                    {day(m)}
                  </div>
                )}
                <div
                  className={`flex max-w-[82%] flex-col ${m.mine ? "items-end self-end" : "items-start self-start"}`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={selected === m.id}
                    onClick={() => setSelected(selected === m.id ? null : m.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setSelected(selected === m.id ? null : m.id);
                      }
                    }}
                    className={`cursor-pointer rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed ${
                      m.mine
                        ? "rounded-br-md bg-accent text-accent-foreground"
                        : "rounded-bl-md border border-border bg-surface text-foreground"
                    }`}
                  >
                    {m.imageUrl && (
                      <button
                        type="button"
                        aria-label={t("seePhoto")}
                        onClick={(e) => {
                          e.stopPropagation();
                          setZoom(m.imageUrl);
                        }}
                        className="-mx-1.5 mb-1 block"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.imageUrl}
                          alt={t("photo")}
                          loading="lazy"
                          onLoad={() => {
                            const box = list.current;
                            if (box && atBottom.current) {
                              box.scrollTop = box.scrollHeight;
                            }
                          }}
                          className="max-h-72 w-full rounded-xl object-cover"
                        />
                      </button>
                    )}
                    {m.text && (
                      <span className="whitespace-pre-line [overflow-wrap:anywhere]">
                        {m.text}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 px-1 text-[11px] text-muted">
                    <span>{hour(m)}</span>
                    {seen === m.id && <span>{t("seen")}</span>}
                    {selected === m.id &&
                      (m.mine ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => remove(m.id)}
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
                          onBlocked={() => router.replace("/chat")}
                        />
                      ))}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      <div className="border-t border-border bg-surface px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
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
            <div className="flex flex-col gap-3 py-2 text-center">
              <p className="text-sm leading-relaxed text-foreground">
                {t("incoming", { name: person.name })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => respond("decline")}
                  className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-foreground/[0.04] disabled:opacity-60"
                >
                  {t("decline")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => respond("accept")}
                  className={`flex-1 ${primaryButtonClass}`}
                >
                  {t("accept")}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMenu(true)}
                className="self-center text-xs text-muted hover:underline"
              >
                {t("blockOrReport")}
              </button>
            </div>
          )}

          {canWrite && (
            <form onSubmit={send} className="flex flex-col gap-2">
              {photo && (
                <div className="relative w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.preview}
                    alt={t("photo")}
                    className="max-h-32 rounded-xl border border-border"
                  />
                  <button
                    type="button"
                    onClick={dropPhoto}
                    disabled={busy}
                    aria-label={t("removePhoto")}
                    className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-xs text-muted"
                  >
                    ✕
                  </button>
                </div>
              )}
              <div className="flex items-end gap-1">
                {canPhoto && (
                  <>
                    <label className={`${iconButton} pointer-fine:hidden`}>
                      <IconCamera />
                      <span className="sr-only">{camera("takePhoto")}</span>
                      {fileInput("environment")}
                    </label>
                    <label className={iconButton}>
                      <IconImage />
                      <span className="sr-only">{t("addPhoto")}</span>
                      {fileInput()}
                    </label>
                  </>
                )}
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    // En computador Enter envía; en celular hace otra línea.
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      window.matchMedia("(pointer: fine)").matches
                    ) {
                      send(e);
                    }
                  }}
                  maxLength={MAX_CHAT_TEXT}
                  rows={1}
                  placeholder={t("placeholder")}
                  aria-label={t("placeholder")}
                  className="field-sizing-content max-h-32 min-w-0 flex-1 resize-none rounded-2xl border border-border bg-background px-4 py-2.5 text-[15px] text-foreground outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={busy || (!text.trim() && !photo)}
                  aria-label={t("send")}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground disabled:opacity-50"
                >
                  <IconSend />
                </button>
              </div>
              {busy && <p className="text-xs text-muted">{common("sending")}</p>}
            </form>
          )}
        </div>
      </div>

      {menu && (
        <Sheet label={t("options")} onClose={() => setMenu(false)}>
          <div className="flex flex-col gap-1 px-2 pb-2">
            <Link
              href={`/memorial/${person.id}`}
              className="rounded-xl px-2 py-3 text-[15px] hover:bg-foreground/[0.04]"
            >
              {t("seeProfile", { name: person.name })}
            </Link>
            <div className="flex flex-wrap items-center gap-5 border-t border-border px-2 pt-4">
              <ReportButton
                type="USER"
                id={person.id}
                signedIn
                canBlock
                showIcon
                onBlocked={() => router.replace("/chat")}
              />
              <BlockButton userId={person.id} name={person.name} />
            </div>
          </div>
        </Sheet>
      )}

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

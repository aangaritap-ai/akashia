"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import ChatRow from "@/components/chat/ChatRow";
import DockWindow from "@/components/chat/dock/DockWindow";
import {
  composeInDock,
  openChat,
  toggleDock,
  useDock,
} from "@/components/chat/dock-store";
import OnlineAvatar from "@/components/chat/OnlineAvatar";
import { usePending } from "@/components/chat/pending-store";
import { matches, useInbox, usePeople } from "@/components/chat/useInbox";
import { IconChevronDown, IconCompose, IconSearch } from "@/components/icons";
import { usePathname } from "@/i18n/navigation";
import type { ChatPerson } from "@/lib/chat";

const PANEL = 320;
const WINDOW = 360;
const SPACE = 12;
const EDGE = 16;
const MINUTE = 60_000;

function useMedia(query: string) {
  return useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

function onEachMinute(listener: () => void) {
  const timer = window.setInterval(listener, MINUTE / 2);
  return () => window.clearInterval(timer);
}
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE + MINUTE;

function List({ compose }: { compose: number }) {
  const t = useTranslations("chat");
  const common = useTranslations("common");
  const data = useInbox(null);
  const [requests, setRequests] = useState(false);
  const [query, setQuery] = useState("");
  const people = usePeople(query);
  const now = useSyncExternalStore(onEachMinute, thisMinute, () => 0);
  const input = useRef<HTMLInputElement>(null);
  const searching = query.trim().length > 0;

  // "Mensaje nuevo": a escribir el nombre.
  useEffect(() => {
    if (compose > 0) input.current?.focus();
  }, [compose]);

  const rows = !data
    ? []
    : searching
      ? data.conversations.filter((r) => matches(r.person.name, query))
      : requests
        ? data.requests
        : data.conversations;
  const others = people?.filter(
    (p) => !rows.some((r) => r.person.id === p.id)
  );
  const tab = (active: boolean) =>
    `flex-1 border-b-2 py-2 text-sm font-semibold ${
      active
        ? "border-accent text-accent"
        : "border-transparent text-muted hover:text-foreground"
    }`;
  const person = (p: ChatPerson) => (
    <li key={p.id}>
      <button
        type="button"
        onClick={() => {
          openChat(`new:${p.id}`);
          setQuery("");
        }}
        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-foreground/[0.05]"
      >
        <OnlineAvatar person={p} />
        <span className="truncate text-sm text-foreground">{p.name}</span>
      </button>
    </li>
  );

  return (
    <div className="flex h-[min(520px,calc(100vh-8rem))] flex-col border-t border-border">
      <label className="m-2 flex items-center gap-2 rounded-md bg-foreground/[0.06] px-3 text-muted">
        <IconSearch className="h-4 w-4 shrink-0" />
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchMessages")}
          aria-label={t("searchMessages")}
          className="w-full bg-transparent py-1.5 text-sm text-foreground outline-none placeholder:text-muted"
        />
      </label>
      {!searching && (
        <div role="tablist" className="flex border-b border-border">
          <button
            type="button"
            role="tab"
            aria-selected={!requests}
            onClick={() => setRequests(false)}
            className={tab(!requests)}
          >
            {t("messages")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={requests}
            onClick={() => setRequests(true)}
            className={tab(requests)}
          >
            {t("requests", { count: data?.requests.length ?? 0 })}
          </button>
        </div>
      )}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {!data && (
          <p className="px-4 py-8 text-center text-sm text-muted">
            {common("loading")}
          </p>
        )}
        <ul>
          {rows.map((row) => (
            <ChatRow
              key={row.id}
              row={row}
              now={now}
              onOpen={() => openChat(row.id)}
            />
          ))}
        </ul>
        {data && !searching && rows.length === 0 && (
          <p className="px-5 py-10 text-center text-sm leading-relaxed text-muted">
            {t(requests ? "noRequests" : "empty")}
          </p>
        )}
        {searching && others && others.length > 0 && (
          <>
            <h3 className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-muted">
              {t("people")}
            </h3>
            <ul>{others.map(person)}</ul>
          </>
        )}
        {searching && rows.length === 0 && others?.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted">
            {t("noResults")}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Mensajes en el computador: un panel fijo abajo a la derecha y ventanas de
 * conversación a su izquierda, sin salir de la página.
 */
export default function ChatDock({
  me,
  initialCount,
}: {
  me: ChatPerson;
  initialCount: number;
}) {
  const t = useTranslations("chat");
  const pathname = usePathname();
  const wide = useMedia("(min-width: 1024px)");
  // Caben dos conversaciones solo en pantallas muy anchas.
  const roomy = useMedia("(min-width: 1440px)");
  const dock = useDock();
  const count = usePending(initialCount);

  if (!wide || pathname.startsWith("/chat")) return null;

  const button =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-foreground/[0.07] hover:text-foreground";

  return (
    <>
      <aside
        aria-label={t("messages")}
        className="fixed bottom-0 z-30 flex flex-col overflow-hidden rounded-t-xl border border-border bg-surface shadow-2xl"
        style={{ right: EDGE, width: PANEL }}
      >
        <div className="flex h-12 items-center gap-1 px-2">
          <button
            type="button"
            onClick={toggleDock}
            aria-expanded={dock.open}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <OnlineAvatar person={{ ...me, online: true }} size="sm" />
            <span className="text-sm font-semibold text-foreground">
              {t("messages")}
            </span>
            {count > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={composeInDock}
            aria-label={t("compose")}
            title={t("compose")}
            className={button}
          >
            <IconCompose className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={toggleDock}
            aria-label={t(dock.open ? "collapse" : "unfold")}
            title={t(dock.open ? "collapse" : "unfold")}
            className={button}
          >
            <IconChevronDown
              className={`h-5 w-5 ${dock.open ? "" : "rotate-180"}`}
            />
          </button>
        </div>
        {dock.open && <List compose={dock.compose} />}
      </aside>

      {dock.chats.slice(0, roomy ? 2 : 1).map((key, i) => (
        <DockWindow
          key={key}
          chatKey={key}
          right={EDGE + PANEL + SPACE + i * (WINDOW + SPACE)}
        />
      ))}
    </>
  );
}

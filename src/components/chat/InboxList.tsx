"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import ChatRow from "@/components/chat/ChatRow";
import OnlineAvatar from "@/components/chat/OnlineAvatar";
import { matches, useInbox, usePeople } from "@/components/chat/useInbox";
import { IconChevronLeft, IconCompose, IconSearch } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import type { ChatPerson, Inbox } from "@/lib/chat";

const MINUTE = 60_000;

// La hora del aparato, redondeada al minuto para que no cambie en cada dibujo.
function onEachMinute(listener: () => void) {
  const timer = window.setInterval(listener, MINUTE / 2);
  return () => window.clearInterval(timer);
}
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE + MINUTE;

function People({ title, people }: { title: string; people: ChatPerson[] }) {
  return (
    <section>
      <h2 className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">
        {title}
      </h2>
      <ul>
        {people.map((person) => (
          <li key={person.id}>
            <Link
              href={`/chat/nuevo/${person.id}`}
              className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-foreground/[0.05]"
            >
              <OnlineAvatar person={person} />
              <span className="truncate text-[15px] text-foreground">
                {person.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** La bandeja de mensajes: en el celular ocupa toda la pantalla. */
export default function InboxList({
  initial,
  myName,
}: {
  initial: Inbox;
  myName: string;
}) {
  const t = useTranslations("chat");
  const data = useInbox(initial)!;
  const [requests, setRequests] = useState(false);
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const people = usePeople(query);
  const now = useSyncExternalStore(onEachMinute, thisMinute, () => 0);
  const searching = query.trim().length > 0;

  const rows = searching
    ? data.conversations.filter((r) => matches(r.person.name, query))
    : requests
      ? data.requests
      : data.conversations;
  // En la búsqueda no se repite a quien ya tiene conversación a la vista.
  const others = people?.filter(
    (p) => !rows.some((r) => r.person.id === p.id)
  );

  return (
    <div className="bg-surface max-lg:fixed max-lg:inset-0 max-lg:z-30 max-lg:overflow-y-auto lg:rounded-2xl lg:border lg:border-border lg:shadow-sm">
      <header className="sticky top-0 z-10 flex items-center gap-2 bg-surface px-2 py-2.5 lg:static lg:rounded-t-2xl lg:px-4">
        <Link
          href="/inicio"
          aria-label={t("backHome")}
          className="flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.07] lg:hidden"
        >
          <IconChevronLeft />
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold text-foreground">
          <span className="lg:hidden">{myName}</span>
          <span className="hidden lg:inline">{t("messages")}</span>
        </h1>
        <button
          type="button"
          onClick={() => search.current?.focus()}
          aria-label={t("compose")}
          title={t("compose")}
          className="flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.07]"
        >
          <IconCompose />
        </button>
      </header>

      <div className="px-3 pb-6 lg:px-4">
        <label className="flex items-center gap-2 rounded-xl bg-foreground/[0.06] px-3 text-muted">
          <IconSearch className="h-4 w-4 shrink-0" />
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="w-full bg-transparent py-2.5 text-[15px] text-foreground outline-none placeholder:text-muted"
          />
        </label>

        {!searching && data.contacts.length > 0 && (
          <ul
            aria-label={t("contacts")}
            className="-mx-1 mt-3 flex gap-3 overflow-x-auto px-1 pb-1"
          >
            {data.contacts.slice(0, 20).map((person) => (
              <li key={person.id}>
                <Link
                  href={`/chat/nuevo/${person.id}`}
                  className="flex w-[72px] flex-col items-center gap-1.5"
                >
                  <OnlineAvatar person={person} size="lg" />
                  <span className="w-full truncate text-center text-xs text-muted">
                    {person.name.split(" ")[0]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!searching && (
          <div className="mt-3 flex items-center justify-between gap-3 px-1 py-1">
            <h2 className="text-base font-semibold text-foreground">
              {t(requests ? "requestsTitle" : "messages")}
            </h2>
            <button
              type="button"
              onClick={() => setRequests(!requests)}
              className="text-sm font-semibold text-sky-700 hover:underline"
            >
              {requests
                ? t("backToMessages")
                : t("requests", { count: data.requests.length })}
            </button>
          </div>
        )}
        {requests && !searching && data.requests.length > 0 && (
          <p className="px-1 pb-1 text-xs text-muted">{t("requestsHint")}</p>
        )}

        <ul className="-mx-1 mt-1">
          {rows.map((row) => (
            <ChatRow key={row.id} row={row} now={now} />
          ))}
        </ul>

        {!searching && rows.length === 0 && (
          <p className="px-4 py-12 text-center text-sm leading-relaxed text-muted">
            {t(requests ? "noRequests" : "empty")}
          </p>
        )}
        {searching && others && others.length > 0 && (
          <People title={t("people")} people={others} />
        )}
        {searching && rows.length === 0 && others?.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted">
            {t("noResults")}
          </p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import Avatar from "@/components/Avatar";
import { useLive } from "@/components/chat/useLive";
import { inputClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import type { ChatPerson, Inbox, InboxRow } from "@/lib/chat";
import { timeAgo } from "@/lib/format";

const noChanges = () => () => {};

function Row({ row, ago }: { row: InboxRow; ago: string }) {
  const t = useTranslations("chat");
  const preview = row.text || (row.hasPhoto ? t("photo") : "");

  return (
    <li>
      <Link
        href={`/chat/${row.id}`}
        className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-foreground/[0.04]"
      >
        <Avatar name={row.person.name} src={row.person.avatarUrl} size="lg" />
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate text-[15px] text-foreground ${row.unread ? "font-semibold" : ""}`}
          >
            {row.person.name}
          </span>
          <span
            className={`block truncate text-sm ${row.unread ? "font-semibold text-foreground" : "text-muted"}`}
          >
            {row.mine ? t("you", { text: preview }) : preview}
          </span>
          <span className="block text-xs text-muted">
            {ago}
            {row.waiting && ` · ${t("waitingShort")}`}
          </span>
        </span>
        {row.unread && (
          <span
            role="img"
            aria-label={t("unread")}
            className="h-3 w-3 shrink-0 rounded-full bg-accent"
          />
        )}
      </Link>
    </li>
  );
}

/** Buscar a alguien para escribirle. */
function NewChat() {
  const t = useTranslations("chat");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ q: string; users: ChatPerson[] } | null>(
    null
  );
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      fetch(`/api/connections/search?q=${encodeURIComponent(q)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => alive && setFound({ q, users: data.users }))
        .catch(() => alive && setFound({ q, users: [] }));
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [q]);

  const results = q.length >= 2 && found?.q === q ? found.users : null;

  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("searchPlaceholder")}
        aria-label={t("searchPlaceholder")}
        className={inputClass}
      />
      {results && (
        <ul className="rounded-2xl border border-border bg-surface p-1">
          {results.length === 0 && (
            <li className="px-3 py-3 text-sm text-muted">{t("noResults")}</li>
          )}
          {results.map((person) => (
            <li key={person.id}>
              <Link
                href={`/chat/nuevo/${person.id}`}
                className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-foreground/[0.04]"
              >
                <Avatar name={person.name} src={person.avatarUrl} />
                <span className="truncate text-sm text-foreground">
                  {person.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function InboxList({ initial }: { initial: Inbox }) {
  const t = useTranslations("chat");
  const time = useTranslations("time");
  const locale = useLocale();
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<"conversations" | "requests">("conversations");
  // La hora relativa se calcula en el aparato, no en el servidor.
  const mounted = useSyncExternalStore(
    noChanges,
    () => true,
    () => false
  );

  async function refresh() {
    const res = await fetch("/api/chat").catch(() => null);
    if (res?.ok) setData(await res.json());
  }

  useEffect(() => {
    let alive = true;
    // Al volver atrás desde una conversación, lo guardado puede ser viejo.
    fetch("/api/chat")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((next) => alive && setData(next))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useLive(refresh, () => 12_000);

  const rows = data[tab];
  const tabClass = (active: boolean) =>
    `flex-1 rounded-xl px-3 py-2 text-sm ${
      active
        ? "bg-accent font-semibold text-accent-foreground"
        : "text-muted hover:bg-foreground/[0.04]"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <NewChat />
      <div
        role="tablist"
        className="flex gap-1 rounded-2xl border border-border bg-surface p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "conversations"}
          onClick={() => setTab("conversations")}
          className={tabClass(tab === "conversations")}
        >
          {t("messages")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "requests"}
          onClick={() => setTab("requests")}
          className={tabClass(tab === "requests")}
        >
          {t("requests", { count: data.requests.length })}
        </button>
      </div>

      {tab === "requests" && data.requests.length > 0 && (
        <p className="px-1 text-xs text-muted">{t("requestsHint")}</p>
      )}

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface px-6 py-12 text-center text-sm text-muted">
          {t(tab === "requests" ? "noRequests" : "empty")}
        </p>
      ) : (
        <ul className="rounded-2xl border border-border bg-surface p-1">
          {rows.map((row) => (
            <Row
              key={row.id}
              row={row}
              ago={mounted ? timeAgo(row.at, locale, time("justNow")) : ""}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import Sheet from "@/components/mobile/Sheet";
import ReactorActions from "@/components/posts/ReactorActions";
import {
  emojiFor,
  REACTIONS,
  type ReactionKind,
  type Reactor,
} from "@/lib/posts";

/** Quiénes reaccionaron, todos o por reacción; se pide al abrirla. */
export default function ReactorsSheet({
  messageId,
  onClose,
}: {
  messageId: string;
  onClose: () => void;
}) {
  const t = useTranslations("messages");
  const [people, setPeople] = useState<Reactor[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<ReactionKind | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/reactions/${messageId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => alive && setPeople(data.people))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [messageId]);

  // Se guarda en la lista para que no se pierda al cambiar de pestaña.
  const change = (id: string, next: Partial<Reactor>) =>
    setPeople(
      (list) => list?.map((p) => (p.id === id ? { ...p, ...next } : p)) ?? list
    );

  const count = (type: ReactionKind) =>
    people?.filter((p) => p.type === type).length ?? 0;
  const shown = people?.filter((p) => !filter || p.type === filter) ?? [];
  const tab = (active: boolean) =>
    `flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-semibold ${
      active ? "border-accent text-accent" : "border-transparent text-muted"
    }`;

  return (
    <Sheet label={t("reactorsTitle")} onClose={onClose}>
      <h2 className="sr-only">{t("reactorsTitle")}</h2>
      {failed ? (
        <p role="alert" className="py-4 text-center text-sm text-red-600">
          {t("reactorsFailed")}
        </p>
      ) : !people ? (
        <p role="status" className="py-4 text-center text-sm text-muted">
          {t("reactorsLoading")}
        </p>
      ) : people.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{t("reactorsEmpty")}</p>
      ) : (
        <>
          <div role="tablist" className="flex overflow-x-auto border-b border-border">
            <button
              type="button"
              role="tab"
              aria-selected={filter === null}
              onClick={() => setFilter(null)}
              className={tab(filter === null)}
            >
              {t("reactorsAll")} {people.length}
            </button>
            {REACTIONS.filter((r) => count(r.type) > 0).map((r) => (
              <button
                key={r.type}
                type="button"
                role="tab"
                aria-selected={filter === r.type}
                aria-label={`${t(r.label)}: ${count(r.type)}`}
                onClick={() => setFilter(r.type)}
                className={tab(filter === r.type)}
              >
                <span aria-hidden="true">{r.emoji}</span>
                {count(r.type)}
              </button>
            ))}
          </div>
          <ul className="flex min-h-40 flex-col pt-2">
            {shown.map((person) => (
              <li key={person.id} className="pb-1">
                <Link
                  href={`/memorial/${person.id}`}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-foreground/[0.04]"
                >
                  <span className="relative shrink-0">
                    <Avatar name={person.name} src={person.avatarUrl} />
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface text-xs shadow"
                    >
                      {emojiFor(person.type)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {person.name}
                  </span>
                </Link>
                {!person.isMe && (
                  <ReactorActions
                    person={person}
                    onChange={(next) => change(person.id, next)}
                    onLeave={onClose}
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

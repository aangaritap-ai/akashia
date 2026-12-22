"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import Sheet from "@/components/mobile/Sheet";
import { emojiFor, type ReactionKind } from "@/lib/posts";

type Person = {
  id: string;
  name: string;
  avatarUrl: string | null;
  type: ReactionKind;
};

/** La lista de quienes reaccionaron; se pide al abrirla. */
export default function ReactorsSheet({
  messageId,
  onClose,
}: {
  messageId: string;
  onClose: () => void;
}) {
  const t = useTranslations("messages");
  const [people, setPeople] = useState<Person[] | null>(null);
  const [failed, setFailed] = useState(false);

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

  return (
    <Sheet label={t("reactorsTitle")} onClose={onClose}>
      <h2 className="mb-3 text-center font-semibold">{t("reactorsTitle")}</h2>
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
        <ul className="flex flex-col">
          {people.map((person) => (
            <li key={person.id}>
              <Link
                href={`/memorial/${person.id}`}
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-foreground/[0.04]"
              >
                <Avatar name={person.name} src={person.avatarUrl} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {person.name}
                </span>
                <span aria-hidden="true" className="text-xl">
                  {emojiFor(person.type)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

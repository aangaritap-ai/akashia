"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useApiAction } from "@/components/useApiAction";
import type { Reactor } from "@/lib/posts";

const solid =
  "rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground disabled:opacity-50";
const soft =
  "rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-foreground disabled:opacity-50";
const state = "py-1.5 text-xs text-muted";

/** Junto a cada persona: seguirla, o invitarla a que me siga. */
export default function ReactorActions({
  person,
  onChange,
  onLeave,
}: {
  person: Reactor;
  onChange: (next: Partial<Reactor>) => void;
  onLeave: () => void;
}) {
  const t = useTranslations("messages");
  const { busy, error, run } = useApiAction();

  const send = (url: string, next: Partial<Reactor>) =>
    run(
      () =>
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: person.id }),
        }),
      () => onChange(next)
    );

  return (
    <div className="flex flex-wrap items-center gap-2 pl-[3.75rem]">
      {person.follow === "none" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => send("/api/connections", { follow: "sent" })}
          className={solid}
        >
          {t("follow")}
        </button>
      ) : (
        <span className={state}>
          {t(person.follow === "sent" ? "followSent" : "following")}
        </span>
      )}

      {person.followsMe === "yes" ? (
        <span className={state}>· {t("followsMe")}</span>
      ) : person.followsMe === "asked" ? (
        <Link
          href="/dashboard/connections"
          onClick={onLeave}
          className="py-1.5 text-xs font-semibold text-accent hover:underline"
        >
          {t("wantsToFollow")}
        </Link>
      ) : person.invited ? (
        <span className={state}>· {t("invited")}</span>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => send("/api/connections/invite", { invited: true })}
          className={soft}
        >
          {t("invite")}
        </button>
      )}

      {error && (
        <span role="alert" className="w-full text-xs text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}

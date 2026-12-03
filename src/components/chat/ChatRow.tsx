"use client";

import { useLocale, useTranslations } from "next-intl";
import OnlineAvatar from "@/components/chat/OnlineAvatar";
import { Link } from "@/i18n/navigation";
import type { InboxRow } from "@/lib/chat";
import { shortAgo } from "@/lib/format";

/**
 * Una conversación en la lista. Con `onOpen` (panel del computador) abre una
 * ventana; sin él, va a la pantalla de la conversación.
 */
export default function ChatRow({
  row,
  now,
  onOpen,
}: {
  row: InboxRow;
  /** La hora actual, o 0 mientras no se conozca en el aparato. */
  now: number;
  onOpen?: () => void;
}) {
  const t = useTranslations("chat");
  const time = useTranslations("time");
  const locale = useLocale();
  const preview = row.text || (row.hasPhoto ? t("photo") : "");
  const line = row.mine ? t("you", { text: preview }) : preview;
  const ago = now ? shortAgo(row.at, time, locale, now) : "";
  const dock = onOpen !== undefined;

  const content = (
    <>
      <OnlineAvatar person={row.person} size="lg" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span
            className={`min-w-0 flex-1 truncate text-[15px] text-foreground ${row.unread || dock ? "font-semibold" : ""}`}
          >
            {row.person.name}
          </span>
          {dock && <span className="shrink-0 text-xs text-muted">{ago}</span>}
        </span>
        <span className="flex items-baseline gap-1 text-sm">
          <span
            className={`min-w-0 truncate ${row.unread ? "font-semibold text-foreground" : "text-muted"} ${dock ? "line-clamp-2 whitespace-normal" : ""}`}
          >
            {line}
          </span>
          {!dock && ago && (
            <span className="shrink-0 text-muted">· {ago}</span>
          )}
        </span>
        {row.waiting && (
          <span className="block text-xs text-gold-strong">
            {t("waitingShort")}
          </span>
        )}
      </span>
      {row.unread && (
        <span
          role="img"
          aria-label={t("unread")}
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-sky-600"
        />
      )}
    </>
  );
  const style =
    "flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-foreground/[0.05]";

  return (
    <li className={dock ? "border-b border-border last:border-0" : ""}>
      {onOpen ? (
        <button type="button" onClick={onOpen} className={style}>
          {content}
        </button>
      ) : (
        <Link href={`/chat/${row.id}`} className={`${style} rounded-2xl`}>
          {content}
        </Link>
      )}
    </li>
  );
}

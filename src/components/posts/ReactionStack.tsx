"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import ReactorsSheet from "@/components/posts/ReactorsSheet";
import { REACTIONS, totalReactions, type ReactionSummary } from "@/lib/posts";

/** Los íconos de las reacciones que tiene una publicación. Quien la publicó
 * puede tocarlos para ver de quién son. */
export default function ReactionStack({
  messageId,
  summary,
  showWho,
}: {
  messageId: string;
  summary: ReactionSummary;
  showWho: boolean;
}) {
  const t = useTranslations("messages");
  const [open, setOpen] = useState(false);
  const { counts } = summary;
  const used = REACTIONS.filter((r) => counts[r.type] > 0).sort(
    (a, b) => counts[b.type] - counts[a.type]
  );
  if (used.length === 0) return null;

  const names = used.map((r) => `${t(r.label)}: ${counts[r.type]}`).join(", ");
  const icons = used.map((r, i) => (
    <span
      key={r.type}
      aria-hidden="true"
      className="-ml-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-accent/10 text-sm first:ml-0"
      style={{ zIndex: used.length - i }}
    >
      {r.emoji}
    </span>
  ));

  if (!showWho) {
    return (
      <span role="img" aria-label={names} title={names} className="isolate flex">
        {icons}
      </span>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t("seeReactors", { count: totalReactions(counts) })}
        title={names}
        className="isolate flex rounded-full py-1 pl-2"
      >
        {icons}
      </button>
      {open && (
        <ReactorsSheet messageId={messageId} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

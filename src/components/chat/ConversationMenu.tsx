"use client";

import { useTranslations } from "next-intl";
import Sheet from "@/components/mobile/Sheet";
import { BlockButton } from "@/components/safety/BlockButtons";
import ReportButton from "@/components/safety/ReportButton";
import { Link } from "@/i18n/navigation";
import type { ChatPerson } from "@/lib/chat";

/** Ver la página, reportar o bloquear a la persona de la conversación. */
export default function ConversationMenu({
  person,
  onClose,
  onBlocked,
}: {
  person: ChatPerson;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const t = useTranslations("chat");

  return (
    <Sheet label={t("options")} onClose={onClose}>
      <div className="flex flex-col gap-1 px-2 pb-2">
        <Link
          href={`/memorial/${person.id}`}
          onClick={onClose}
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
            onBlocked={onBlocked}
          />
          <BlockButton userId={person.id} name={person.name} />
        </div>
      </div>
    </Sheet>
  );
}

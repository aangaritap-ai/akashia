"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Composer from "@/components/chat/Composer";
import ConversationMenu from "@/components/chat/ConversationMenu";
import OnlineAvatar from "@/components/chat/OnlineAvatar";
import Thread from "@/components/chat/Thread";
import { useConversation } from "@/components/chat/useConversation";
import { IconChevronLeft, IconDots } from "@/components/icons";
import { Link, useRouter } from "@/i18n/navigation";
import type { ConversationView } from "@/lib/chat";

const iconButton =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.07]";

/** Una conversación a pantalla completa. */
export default function Conversation({ initial }: { initial: ConversationView }) {
  const t = useTranslations("chat");
  const router = useRouter();
  const chat = useConversation(initial, {
    onGone: () => router.replace("/chat"),
    onCreated: (id) => router.replace(`/chat/${id}`),
  });
  const [menu, setMenu] = useState(false);
  const { person } = chat.view;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-surface">
      <header className="border-b border-border px-2 py-2">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2">
          <Link href="/chat" aria-label={t("back")} className={iconButton}>
            <IconChevronLeft />
          </Link>
          <Link
            href={`/memorial/${person.id}`}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <OnlineAvatar person={person} size="sm" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-semibold text-foreground">
                {person.name}
              </span>
              {person.online && (
                <span className="block text-xs text-muted">
                  {t("activeNow")}
                </span>
              )}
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

      <Thread chat={chat} />
      <Composer chat={chat} onOptions={() => setMenu(true)} />

      {menu && (
        <ConversationMenu
          person={person}
          onClose={() => setMenu(false)}
          onBlocked={chat.gone}
        />
      )}
    </div>
  );
}

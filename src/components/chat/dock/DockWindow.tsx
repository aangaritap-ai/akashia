"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useTranslations } from "next-intl";
import Composer from "@/components/chat/Composer";
import ConversationMenu from "@/components/chat/ConversationMenu";
import { closeChat, replaceChat } from "@/components/chat/dock-store";
import OnlineAvatar from "@/components/chat/OnlineAvatar";
import Thread from "@/components/chat/Thread";
import { useConversation } from "@/components/chat/useConversation";
import { IconClose, IconDots, IconExpand } from "@/components/icons";
import { Link, useRouter } from "@/i18n/navigation";
import type { ConversationView } from "@/lib/chat";

const frame =
  "fixed bottom-0 z-30 flex h-[min(500px,calc(100vh-5.5rem))] w-[360px] flex-col overflow-hidden rounded-t-xl border border-border bg-surface shadow-2xl";
const iconButton =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-foreground/[0.07] hover:text-foreground";

function Open({
  chatKey,
  initial,
  right,
}: {
  chatKey: string;
  initial: ConversationView;
  right: number;
}) {
  const t = useTranslations("chat");
  const router = useRouter();
  const chat = useConversation(initial, {
    onGone: () => closeChat(chatKey),
    onCreated: (id) => replaceChat(chatKey, id),
  });
  const [menu, setMenu] = useState(false);
  const { person, id } = chat.view;

  return (
    <section aria-label={person.name} className={frame} style={{ right }}>
      <header className="flex items-center gap-2 border-b border-border px-2 py-2">
        <Link
          href={`/memorial/${person.id}`}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <OnlineAvatar person={person} size="sm" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold text-foreground">
              {person.name}
            </span>
            {person.online && (
              <span className="block text-[11px] text-muted">
                {t("activeNow")}
              </span>
            )}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMenu(true)}
          aria-label={t("options")}
          title={t("options")}
          className={iconButton}
        >
          <IconDots className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            closeChat(chatKey);
            router.push(id ? `/chat/${id}` : `/chat/nuevo/${person.id}`);
          }}
          aria-label={t("expand")}
          title={t("expand")}
          className={iconButton}
        >
          <IconExpand className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => closeChat(chatKey)}
          aria-label={t("closeWindow")}
          title={t("closeWindow")}
          className={iconButton}
        >
          <IconClose className="h-4 w-4" />
        </button>
      </header>

      <Thread chat={chat} compact />
      <Composer chat={chat} onOptions={() => setMenu(true)} compact />

      {menu && (
        <ConversationMenu
          person={person}
          onClose={() => setMenu(false)}
          onBlocked={chat.gone}
        />
      )}
    </section>
  );
}

/** Una ventana de conversación del computador: primero la trae. */
export default function DockWindow({
  chatKey,
  right,
}: {
  chatKey: string;
  right: number;
}) {
  const common = useTranslations("common");
  const [view, setView] = useState<ConversationView | null>(null);

  const arrived = useEffectEvent((next: ConversationView) => {
    // Ya existía conversación con esa persona: la ventana pasa a ser esa.
    if (chatKey.startsWith("new:") && next.id) replaceChat(chatKey, next.id);
    else setView(next);
  });

  useEffect(() => {
    let alive = true;
    const url = chatKey.startsWith("new:")
      ? `/api/chat/with/${chatKey.slice(4)}`
      : `/api/chat/${chatKey}`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((next) => alive && arrived(next))
      .catch(() => alive && closeChat(chatKey));
    return () => {
      alive = false;
    };
  }, [chatKey]);

  if (!view) {
    return (
      <div className={frame} style={{ right }}>
        <p className="m-auto text-sm text-muted">{common("loading")}</p>
      </div>
    );
  }
  return <Open chatKey={chatKey} initial={view} right={right} />;
}

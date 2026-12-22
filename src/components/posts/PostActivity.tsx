"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslations } from "next-intl";
import { IconComment } from "@/components/icons";
import Comments from "@/components/posts/Comments";
import PostShare from "@/components/posts/PostShare";
import ShareButton from "@/components/ShareButton";
import ReactionButton from "@/components/posts/ReactionButton";
import ReactionStack from "@/components/posts/ReactionStack";
import { postAnchor, type Activity } from "@/lib/posts";

function onHashChange(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

/** La barra de abajo de una publicación: reaccionar y comentar. */
export default function PostActivity({
  messageId,
  initial,
  signedIn,
  sharePath,
  showWho = false,
}: {
  messageId: string;
  initial: Activity;
  signedIn: boolean;
  /** La dirección de la publicación, si se puede compartir. */
  sharePath?: string;
  /** Si quien mira puede ver los nombres de quienes reaccionaron. */
  showWho?: boolean;
}) {
  const t = useTranslations("comments");
  const share = useTranslations("share");
  const [count, setCount] = useState(initial.comments);
  const [reactions, setReactions] = useState(initial.reactions);
  // Al llegar desde un aviso, los comentarios ya salen abiertos.
  const linked = useSyncExternalStore(
    onHashChange,
    () => window.location.hash === `#${postAnchor(messageId)}`,
    () => false
  );
  // Con la pantalla de carga, el navegador no siempre encuentra la publicación
  // del enlace: se baja hasta ella cuando ya está en la página.
  useEffect(() => {
    if (linked) document.getElementById(postAnchor(messageId))?.scrollIntoView();
  }, [linked, messageId]);
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? (linked && initial.comments > 0);

  return (
    <div className="mt-4 border-t border-border">
      <div className="px-5 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <ReactionButton
          messageId={messageId}
          initial={initial.reactions}
          signedIn={signedIn}
          onChange={setReactions}
        />
        <button
          type="button"
          onClick={() => setToggled(!open)}
          aria-expanded={open}
          aria-label={t("toggle", { count })}
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${
            open
              ? "border-accent text-accent"
              : "border-border text-muted hover:bg-foreground/[0.03]"
          }`}
        >
          <IconComment className="w-[18px] h-[18px]" />
          <span>{count}</span>
        </button>
        {sharePath &&
          (signedIn ? (
            <PostShare messageId={messageId} path={sharePath} />
          ) : (
            <ShareButton
              path={sharePath}
              text={share("post")}
              label={share("sharePost")}
              iconOnly
              className="flex items-center rounded-full border border-border px-3 py-1.5 text-muted transition hover:bg-foreground/[0.03]"
            />
          ))}
        <div className="ml-auto">
          <ReactionStack
            messageId={messageId}
            summary={reactions}
            showWho={showWho}
          />
        </div>
      </div>
      {open && (
        <div className="px-5 pb-4">
          <Comments
            messageId={messageId}
            signedIn={signedIn}
            onCount={setCount}
          />
        </div>
      )}
    </div>
  );
}

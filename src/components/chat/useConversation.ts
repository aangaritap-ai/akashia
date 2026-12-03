"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslations } from "next-intl";
import { useLive } from "@/components/chat/useLive";
import { CHAT_PAGE, type ConversationView } from "@/lib/chat";
import { shrinkImage } from "@/lib/shrink-image";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads";

const noChanges = () => () => {};

/**
 * Todo lo que hace una conversación abierta, sea a pantalla completa o en una
 * ventana del computador: consultar, enviar, responder, borrar y dar corazón.
 */
export function useConversation(
  initial: ConversationView,
  events: { onGone: () => void; onCreated: (id: string) => void }
) {
  const t = useTranslations("chat");
  const common = useTranslations("common");
  const uploads = useTranslations("uploads");
  const [view, setView] = useState(initial);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  // Si se está leyendo lo último, lo nuevo se muestra solo.
  const atBottom = useRef(true);
  const limit = useRef(CHAT_PAGE);
  const changed = useRef(0);
  // Horas y fechas se escriben en el aparato, con su zona horaria.
  const mounted = useSyncExternalStore(
    noChanges,
    () => true,
    () => false
  );
  const lastId = view.messages.at(-1)?.id;

  async function load() {
    if (!view.id) return;
    const res = await fetch(`/api/chat/${view.id}?limit=${limit.current}`).catch(
      () => null
    );
    if (!res) return;
    // Bloqueo, suspensión o rechazo: la conversación ya no está.
    if (res.status === 404) return events.onGone();
    if (!res.ok) return;
    const next: ConversationView = await res.json();
    if (next.messages.at(-1)?.id !== lastId) changed.current = Date.now();
    setView(next);
  }

  useLive(load, () => {
    const quiet = Date.now() - changed.current;
    return quiet < 60_000 ? 3000 : quiet < 300_000 ? 8000 : 20_000;
  });

  useEffect(() => {
    changed.current = Date.now();
  }, []);

  function stickToBottom() {
    const box = list.current;
    if (box && atBottom.current) box.scrollTop = box.scrollHeight;
  }

  useLayoutEffect(() => {
    stickToBottom();
  }, [lastId, mounted, view.state]);

  function onScroll(box: HTMLDivElement) {
    atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  }

  function loadOlder() {
    limit.current += CHAT_PAGE;
    atBottom.current = false;
    load();
  }

  function pick(file: File | null) {
    if (!file) return;
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto({ file, preview: URL.createObjectURL(file) });
    setError(null);
  }

  function dropPhoto() {
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto(null);
  }

  /** Envía lo escrito; con `quick`, solo eso (el corazón). */
  async function send(quick?: string) {
    const message = quick ?? text;
    const attached = quick ? null : photo;
    if (busy || (!message.trim() && !attached)) return;
    setBusy(true);
    setError(null);
    try {
      let imageUrl: string | null = null;
      if (attached) {
        const ready = await shrinkImage(attached.file);
        if (ready.size > MAX_UPLOAD_BYTES) throw new Error(uploads("tooBig"));
        const form = new FormData();
        form.append("file", ready);
        const res = await fetch("/api/chat/upload", {
          method: "POST",
          body: form,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t("failed"));
        imageUrl = data.url;
      }
      const res = await fetch(view.id ? `/api/chat/${view.id}` : "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: message,
          imageUrl,
          ...(view.id ? {} : { toUserId: view.person.id }),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t("failed"));
      if (!quick) {
        setText("");
        dropPhoto();
      }
      atBottom.current = true;
      changed.current = Date.now();
      if (view.id) await load();
      else events.onCreated(data.conversationId);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? common("offline")
          : err instanceof Error
            ? err.message
            : t("failed")
      );
    } finally {
      setBusy(false);
    }
  }

  async function respond(action: "accept" | "decline") {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/chat/${view.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    if (!res?.ok) setError(t("failed"));
    else if (action === "decline") events.onGone();
    else await load();
    setBusy(false);
  }

  async function remove(id: string) {
    setBusy(true);
    const res = await fetch(`/api/chat/messages/${id}`, {
      method: "DELETE",
    }).catch(() => null);
    if (res?.ok || res?.status === 404) await load();
    else setError(t("failed"));
    setBusy(false);
  }

  /** Pone o quita mi corazón; se ve enseguida. */
  async function like(id: string) {
    const target = view.messages.find((m) => m.id === id);
    if (!target || view.state !== "accepted") return;
    const liked = !target.likes.mine;
    const paint = (value: boolean) =>
      setView((v) => ({
        ...v,
        messages: v.messages.map((m) =>
          m.id === id ? { ...m, likes: { ...m.likes, mine: value } } : m
        ),
      }));
    paint(liked);
    const res = await fetch(`/api/chat/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ liked }),
    }).catch(() => null);
    if (!res?.ok) paint(!liked);
  }

  return {
    view,
    text,
    setText,
    photo,
    pick,
    dropPhoto,
    busy,
    error,
    mounted,
    listRef: list,
    onScroll,
    stickToBottom,
    loadOlder,
    send,
    respond,
    remove,
    like,
    gone: events.onGone,
  };
}

export type Chat = ReturnType<typeof useConversation>;

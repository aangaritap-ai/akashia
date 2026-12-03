"use client";

import { useSyncExternalStore } from "react";

// Cuántas conversaciones esperan, para todos los íconos a la vez. De paso, cada
// consulta dice que esta persona está en línea; solo con la app a la vista.

const EVERY_MS = 60_000;

let count: number | null = null;
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;

export async function refreshPending() {
  if (document.visibilityState !== "visible") return;
  const res = await fetch("/api/chat/unread", { method: "POST" }).catch(
    () => null
  );
  if (!res?.ok) return;
  count = (await res.json()).count;
  listeners.forEach((listener) => listener());
}

function start() {
  const message = (event: MessageEvent) => {
    if (event.data?.type === "akashia:aviso") refreshPending();
  };
  const timer = window.setInterval(refreshPending, EVERY_MS);
  document.addEventListener("visibilitychange", refreshPending);
  navigator.serviceWorker?.addEventListener("message", message);
  refreshPending();
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", refreshPending);
    navigator.serviceWorker?.removeEventListener("message", message);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  stop ??= start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = null;
      // Puede entrar otra cuenta: no se arrastra el número.
      count = null;
    }
  };
}

export function usePending(initial: number) {
  const current = useSyncExternalStore(
    subscribe,
    () => count,
    () => null
  );
  return current ?? initial;
}

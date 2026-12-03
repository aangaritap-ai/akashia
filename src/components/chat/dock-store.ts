"use client";

import { useSyncExternalStore } from "react";

// El panel de mensajes del computador: si está desplegado y qué ventanas de
// conversación hay. Una ventana se identifica por la conversación o, antes de
// que exista, por "new:<persona>".

type Dock = {
  open: boolean;
  chats: string[];
  /** Sube cada vez que se pide escribir un mensaje nuevo. */
  compose: number;
};

const OPEN_KEY = "akashia:panel-mensajes";
const MAX_CHATS = 2;
const closed: Dock = { open: false, chats: [], compose: 0 };

let state: Dock | null = null;
const listeners = new Set<() => void>();

function read(): Dock {
  if (!state) {
    let open = false;
    try {
      open = localStorage.getItem(OPEN_KEY) === "1";
    } catch {
      // Sin almacenamiento, empieza recogido.
    }
    state = { ...closed, open };
  }
  return state;
}

function update(next: Partial<Dock>) {
  state = { ...read(), ...next };
  try {
    localStorage.setItem(OPEN_KEY, state.open ? "1" : "0");
  } catch {
    // Se recuerda solo hasta recargar.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDock() {
  return useSyncExternalStore(subscribe, read, () => closed);
}

export const toggleDock = () => update({ open: !read().open });

export const composeInDock = () =>
  update({ open: true, compose: read().compose + 1 });

export function openChat(key: string) {
  const others = read().chats.filter((chat) => chat !== key);
  update({ chats: [key, ...others].slice(0, MAX_CHATS) });
}

export const closeChat = (key: string) =>
  update({ chats: read().chats.filter((chat) => chat !== key) });

export function replaceChat(from: string, to: string) {
  const chats = read().chats.map((chat) => (chat === from ? to : chat));
  update({ chats: [...new Set(chats)] });
}

export const closeAllChats = () => update({ chats: [] });

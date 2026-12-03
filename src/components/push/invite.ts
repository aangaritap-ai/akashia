"use client";

import { useSyncExternalStore } from "react";

// Lo que la persona ya respondió en este aparato sobre los avisos.
export type Invite = "card" | "welcome";

const KEYS: Record<Invite, string> = {
  card: "akashia:avisos-oculto",
  welcome: "akashia:bienvenida-avisos",
};

const answered = new Set<Invite>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function read(invite: Invite) {
  if (answered.has(invite)) return true;
  try {
    return localStorage.getItem(KEYS[invite]) === "1";
  } catch {
    return false;
  }
}

/** En el servidor se da por respondida: aparece al cargar en el aparato. */
export function useAnswered(invite: Invite) {
  return useSyncExternalStore(
    subscribe,
    () => read(invite),
    () => true
  );
}

export function answer(invite: Invite) {
  answered.add(invite);
  try {
    localStorage.setItem(KEYS[invite], "1");
  } catch {
    // Sin almacenamiento, se recuerda hasta recargar.
  }
  listeners.forEach((listener) => listener());
}

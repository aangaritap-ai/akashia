"use client";

import { useSyncExternalStore } from "react";

// "Crear → Publicación" o "Historia" desde la barra de abajo: se anota aquí y
// lo abre la pieza correspondiente de Inicio, aunque haya que navegar antes.
export type CreateKind = "post" | "story";

let pending: CreateKind | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function requestCreate(kind: CreateKind | null) {
  pending = kind;
  listeners.forEach((listener) => listener());
}

/** Se pidió crear algo de este tipo y todavía no se ha cerrado. */
export function useCreateRequest(kind: CreateKind) {
  return useSyncExternalStore(
    subscribe,
    () => pending === kind,
    () => false
  );
}

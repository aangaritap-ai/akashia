"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * unsupported: este navegador no puede. unavailable: faltan las claves en el
 * servidor. blocked: la persona negó el permiso.
 */
export type PushState =
  | "checking"
  | "unsupported"
  | "unavailable"
  | "blocked"
  | "off"
  | "on";

// Marca de "los apagué a propósito": sin ella, con el permiso ya dado, los
// avisos se vuelven a activar solos al entrar.
const DISABLED_KEY = "akashia:avisos-desactivados";

type Snapshot = { state: PushState; busy: boolean; failed: boolean };

const initial: Snapshot = { state: "checking", busy: false, failed: false };
let snapshot = initial;
let checking: Promise<void> | null = null;
const listeners = new Set<() => void>();

function update(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const supported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

function turnedOff() {
  try {
    return localStorage.getItem(DISABLED_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberTurnedOff(value: boolean) {
  try {
    if (value) localStorage.setItem(DISABLED_KEY, "1");
    else localStorage.removeItem(DISABLED_KEY);
  } catch {
    // Sin almacenamiento, se decide en cada visita.
  }
}

async function publicKey(): Promise<string | null> {
  const res = await fetch("/api/push");
  return res.ok ? ((await res.json()).publicKey ?? null) : null;
}

function keyBytes(key: string) {
  const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Registra este aparato. El permiso ya tiene que estar dado. */
async function register(key: string) {
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(key),
    }));
  const res = await fetch("/api/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!res.ok) throw new Error("no se guardó");
}

async function currentState(): Promise<PushState> {
  if (!supported()) return "unsupported";
  const key = await publicKey();
  if (!key) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted" || turnedOff()) return "off";
  // Con el permiso dado queda activo; y si en este aparato entró otra cuenta,
  // los avisos pasan a la de ahora.
  await register(key);
  return "on";
}

function refresh() {
  checking ??= currentState()
    .then((state) => update({ state }))
    .catch(() => update({ state: "off" }))
    .finally(() => {
      checking = null;
    });
}

async function enable() {
  update({ busy: true, failed: false });
  try {
    // Aquí el celular muestra su pregunta de permiso.
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      update({ state: permission === "denied" ? "blocked" : "off" });
      return;
    }
    const key = await publicKey();
    if (!key) throw new Error("sin clave");
    rememberTurnedOff(false);
    await register(key);
    update({ state: "on" });
  } catch {
    update({ failed: true });
  } finally {
    update({ busy: false });
  }
}

/** Deja de recibir en este aparato. Se usa también al cerrar sesión. */
export async function forgetDevice() {
  if (!supported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await fetch("/api/push", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
    keepalive: true,
  });
  await subscription.unsubscribe();
  update(initial);
}

async function disable() {
  update({ busy: true, failed: false });
  try {
    rememberTurnedOff(true);
    await forgetDevice();
    update({ state: "off" });
  } catch {
    update({ failed: true });
  } finally {
    update({ busy: false });
  }
}

export function usePush() {
  const current = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => initial
  );
  useEffect(() => {
    refresh();
  }, []);
  return { ...current, enable, disable };
}

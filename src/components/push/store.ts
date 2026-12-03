"use client";

import { useCallback, useEffect, useState } from "react";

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

const supported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

async function currentSubscription() {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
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

function save(subscription: PushSubscription) {
  return fetch("/api/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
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
}

export function usePush() {
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const check = useCallback(async (): Promise<PushState> => {
    if (!supported()) return "unsupported";
    if (!(await publicKey())) return "unavailable";
    if (Notification.permission === "denied") return "blocked";
    const subscription = await currentSubscription();
    if (!subscription || Notification.permission !== "granted") return "off";
    // Si en este aparato entró otra cuenta, los avisos pasan a la de ahora.
    await save(subscription);
    return "on";
  }, []);

  useEffect(() => {
    let alive = true;
    check()
      .then((next) => alive && setState(next))
      .catch(() => alive && setState("unsupported"));
    return () => {
      alive = false;
    };
  }, [check]);

  async function enable() {
    setBusy(true);
    setFailed(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const key = await publicKey();
      if (!key) throw new Error("sin clave");
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(key),
        }));
      if (!(await save(subscription)).ok) throw new Error("no se guardó");
      setState("on");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setFailed(false);
    try {
      await forgetDevice();
      setState("off");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return { state, busy, failed, enable, disable };
}

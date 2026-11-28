"use client";

import { useEffect } from "react";

/** Activa la pantalla de "sin conexión" (public/sw.js). */
export default function OfflineSupport() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

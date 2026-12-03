"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Vuelve a consultar cada cierto tiempo, solo mientras la pantalla está a la
 * vista, y enseguida cuando llega un aviso al celular o se vuelve a la app.
 */
export function useLive(refresh: () => void, delay: () => number) {
  const run = useEffectEvent(() => {
    if (document.visibilityState === "visible") refresh();
  });
  const pause = useEffectEvent(() => delay());

  useEffect(() => {
    let timer: number | undefined;
    const schedule = () => {
      timer = window.setTimeout(() => {
        run();
        schedule();
      }, pause());
    };
    const now = () => run();
    const message = (event: MessageEvent) => {
      if (event.data?.type === "akashia:aviso") run();
    };
    document.addEventListener("visibilitychange", now);
    navigator.serviceWorker?.addEventListener("message", message);
    schedule();
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", now);
      navigator.serviceWorker?.removeEventListener("message", message);
    };
  }, []);
}

"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Cuánto hay que arrastrar (px) o qué tan rápido (px/ms) para que se cierre.
const CLOSE_DISTANCE = 90;
const CLOSE_SPEED = 0.6;

/** Un panel que sube desde abajo, como en las aplicaciones del celular. Se
 * cierra tocando afuera o deslizándolo hacia abajo. */
export default function Sheet({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  });

  const close = useEffectEvent(() => onClose());

  useEffect(() => {
    const panel = box.current;
    if (!panel) return;
    let startY = 0;
    let startX = 0;
    let startTime = 0;
    let moved = 0;
    // null: aún no se sabe si el dedo va a arrastrar el panel o a otra cosa.
    let dragging: boolean | null = null;

    function start(e: TouchEvent) {
      if (e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      startTime = e.timeStamp;
      moved = 0;
      dragging = null;
    }
    function move(e: TouchEvent) {
      if (e.touches.length !== 1 || dragging === false) return;
      const dy = e.touches[0].clientY - startY;
      if (dragging === null) {
        const dx = Math.abs(e.touches[0].clientX - startX);
        if (Math.abs(dy) < 6 && dx < 6) return;
        // Solo hacia abajo y con la lista arriba del todo; si no, se desplaza.
        dragging = dy > dx && panel!.scrollTop <= 0;
        if (!dragging) return;
      }
      if (e.cancelable) e.preventDefault();
      moved = Math.max(0, dy);
      panel!.style.transition = "none";
      panel!.style.transform = `translateY(${moved}px)`;
    }
    function end(e: TouchEvent) {
      if (!dragging) return;
      dragging = null;
      const speed = moved / Math.max(1, e.timeStamp - startTime);
      const enough =
        e.type === "touchend" &&
        (moved > CLOSE_DISTANCE || (moved > 30 && speed > CLOSE_SPEED));
      if (enough) {
        close();
        return;
      }
      panel!.style.transition = "transform 180ms ease-out";
      panel!.style.transform = "";
    }

    panel.addEventListener("touchstart", start, { passive: true });
    panel.addEventListener("touchmove", move, { passive: false });
    panel.addEventListener("touchend", end);
    panel.addEventListener("touchcancel", end);
    return () => {
      panel.removeEventListener("touchstart", start);
      panel.removeEventListener("touchmove", move);
      panel.removeEventListener("touchend", end);
      panel.removeEventListener("touchcancel", end);
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = overflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="sheet-up max-h-[88dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-border bg-surface px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-foreground shadow-2xl !outline-none"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-foreground/15"
        />
        {children}
      </div>
    </div>,
    document.body
  );
}

"use client";

import { useEffect, useEffectEvent, useRef, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

/**
 * El final del feed: al acercarse carga más publicaciones (o con el botón).
 * La cantidad va en la dirección, así que al volver atrás no se pierde.
 */
export default function FeedMore({ next }: { next: number }) {
  const router = useRouter();
  const t = useTranslations("home");
  const [loading, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  // Cada tanda se pide sola una vez; si falla, queda el botón.
  const asked = useRef(0);

  function load() {
    start(() => router.replace(`/inicio?ver=${next}`, { scroll: false }));
  }

  const reached = useEffectEvent(() => {
    if (asked.current === next) return;
    asked.current = next;
    load();
  });

  useEffect(() => {
    const target = end.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && reached(),
      { rootMargin: "600px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [next]);

  return (
    <div ref={end} className="flex justify-center py-2">
      <button
        type="button"
        onClick={load}
        disabled={loading}
        className="rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-accent hover:border-accent disabled:opacity-60"
      >
        {loading ? t("loadingMore") : t("more")}
      </button>
    </div>
  );
}

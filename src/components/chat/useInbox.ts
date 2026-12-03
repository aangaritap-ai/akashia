"use client";

import { useEffect, useState } from "react";
import { useLive } from "@/components/chat/useLive";
import type { ChatPerson, Inbox } from "@/lib/chat";

/** La bandeja, al día mientras se está mirando. */
export function useInbox(initial: Inbox | null, active = true) {
  const [data, setData] = useState(initial);

  async function refresh() {
    if (!active) return;
    const res = await fetch("/api/chat").catch(() => null);
    if (res?.ok) setData(await res.json());
  }

  useEffect(() => {
    if (!active) return;
    let alive = true;
    // Lo que se tenía puede ser viejo (por ejemplo, al volver atrás).
    fetch("/api/chat")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((next) => alive && setData(next))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [active]);

  useLive(refresh, () => 12_000);

  return data;
}

/** Personas que coinciden con lo escrito, para empezar a conversar. */
export function usePeople(query: string) {
  const [found, setFound] = useState<{ q: string; users: ChatPerson[] } | null>(
    null
  );
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      fetch(`/api/connections/search?q=${encodeURIComponent(q)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => alive && setFound({ q, users: data.users }))
        .catch(() => alive && setFound({ q, users: [] }));
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [q]);

  return q.length >= 2 && found?.q === q ? found.users : null;
}

const plain = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** ¿El nombre coincide con lo buscado? Sin importar tildes. */
export const matches = (name: string, query: string) =>
  plain(name).includes(plain(query.trim()));

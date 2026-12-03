import { after } from "next/server";
import { deliverPush } from "@/lib/push";

/**
 * Envía al celular los avisos recién creados, después de responder. Se llama
 * donde se crea un aviso; un fallo nunca afecta lo que se hizo.
 */
export function pushSoon() {
  after(() =>
    deliverPush().catch((err) =>
      console.error("[Akashia] Fallaron los avisos al celular:", err?.message)
    )
  );
}

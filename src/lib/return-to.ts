/**
 * A dónde volver después de entrar o completar la cuenta. Solo direcciones de
 * este sitio.
 */
export function safeReturn(url: unknown, fallback = "/inicio") {
  return typeof url === "string" &&
    url.startsWith("/") &&
    !url.startsWith("//") &&
    !url.startsWith("/\\")
    ? url
    : fallback;
}

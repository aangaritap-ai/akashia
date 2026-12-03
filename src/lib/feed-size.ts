// Cuántas publicaciones se cargan en Inicio. Sin dependencias de servidor.
export const FEED_PAGE = 15;
export const FEED_MAX = 150;

/** La cantidad pedida en la dirección, en tandas completas y con tope. */
export function feedSize(value: unknown) {
  const asked = Number(value);
  if (!Number.isFinite(asked) || asked <= FEED_PAGE) return FEED_PAGE;
  return Math.min(Math.ceil(asked / FEED_PAGE) * FEED_PAGE, FEED_MAX);
}

// Muestra una pantalla propia cuando no hay conexión y los avisos que llegan al
// aparato. No guarda páginas ni datos de nadie: lo único almacenado es esa
// pantalla.
const CACHE = "akashia-sin-conexion-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // Solo al abrir una página; lo demás sigue su camino normal.
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => {
      const page = await caches.match(OFFLINE);
      return page || Response.error();
    })
  );
});

// Un aviso enviado por el servidor (src/lib/push.ts).
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || "Akashia", {
        body: data.body || "",
        icon: "/icons/192",
        badge: "/icons/badge",
        tag: data.tag,
        renotify: Boolean(data.renotify && data.tag),
        vibrate: [200, 100, 200],
        data: { url: data.url || "/inicio" },
      }),
      // Las pantallas abiertas se actualizan enseguida.
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((windows) =>
          windows.forEach((w) => w.postMessage({ type: "akashia:aviso" }))
        ),
    ])
  );
});

// Al tocarlo se abre lo que lo causó.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || "/inicio",
    self.location.origin
  );
  // Nunca se abre otro sitio.
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (windows) => {
        const open = windows[0];
        if (open) {
          try {
            await open.focus();
            return await open.navigate(target.href);
          } catch {
            // La ventana no se puede reutilizar: se abre otra.
          }
        }
        return self.clients.openWindow(target.href);
      })
  );
});

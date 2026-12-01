/* Turbo Drift service worker.
 * - Only touches caches whose names start with "turbo-drift-". It never reads or
 *   writes localStorage, IndexedDB, cookies or Supabase auth data, so accounts,
 *   sessions and saved progress are unaffected by installs or updates.
 * - Bump VERSION to roll out a new cache; old caches are deleted on activate.
 */
const VERSION = "v1";
const STATIC_CACHE = `turbo-drift-static-${VERSION}`;
const PAGE_CACHE = `turbo-drift-pages-${VERSION}`;
const PRECACHE = [
  "/offline.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-192.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, PAGE_CACHE]);
      const names = await caches.keys();
      await Promise.all(
        names.filter((n) => n.startsWith("turbo-drift-") && !keep.has(n)).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

// The page asks the waiting worker to take over when the player taps "Reload".
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Backend (Supabase), fonts and any other origin go straight to the network.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_server") || url.pathname.startsWith("/api")) return;

  // Page loads: network first, fall back to last good copy, then the offline page.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok) (await caches.open(PAGE_CACHE)).put(req, res.clone());
          return res;
        } catch {
          return (await caches.match(req)) || (await caches.match("/offline.html")) || Response.error();
        }
      })(),
    );
    return;
  }

  // Built assets are content-hashed, icons/images rarely change: cache first.
  const isStatic =
    url.pathname.startsWith("/assets/") ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|webmanifest)$/.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) (await caches.open(STATIC_CACHE)).put(req, res.clone());
        return res;
      })(),
    );
  }
});

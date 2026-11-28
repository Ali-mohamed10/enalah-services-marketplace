/**
 * Service Worker — Enalah Performance Cache
 *
 * Strategy:
 *  - Static assets (JS/CSS/images/fonts): Cache-first → very fast repeat visits
 *  - HTML (navigation): Network-first → always fresh markup
 *  - Firebase API: Network-only → never serve stale data
 *
 * This gives us:
 *  ✅ Instant repeat-visit loading (assets from cache)
 *  ✅ Always-fresh Firebase data
 *  ✅ Offline fallback for the shell
 */

const CACHE_NAME = "enalah-v1";
const OFFLINE_FALLBACK = "/index.html";

// Assets to pre-cache on install (app shell)
const PRECACHE_ASSETS = [
  "/",
  "/index.html",
  "/favicon.png",
  "/manifest.json",
];

// ─── Install ──────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// ─── Activate ─────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ─── Fetch ────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-HTTP(S) schemes (e.g. chrome-extension://)
  if (!url.protocol.startsWith("http")) {
    return;
  }

  // 1. Firebase / Firestore → NETWORK ONLY (never cache)
  if (
    url.hostname.includes("firestore.googleapis.com") ||
    url.hostname.includes("firebase") ||
    url.hostname.includes("googleapis.com")
  ) {
    return; // let the browser handle it normally
  }

  // 2. Navigation requests (HTML pages) → NETWORK FIRST, fallback to cache
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_FALLBACK))
    );
    return;
  }

  // 3. Static assets (JS, CSS, images, fonts, webp) → CACHE FIRST
  if (
    /\.(js|css|woff2?|ttf|otf|png|jpg|jpeg|svg|webp|avif|ico|gif)(\?.*)?$/.test(
      url.pathname
    )
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            // Only cache successful responses
            if (!response || response.status !== 200 || response.type === "opaque") {
              return response;
            }
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            return response;
          })
      )
    );
    return;
  }

  // 4. Everything else → network (default browser behavior)
});

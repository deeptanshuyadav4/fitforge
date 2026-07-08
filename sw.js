// sw.js — the service worker. This is what makes the app work offline and
// be installable. It runs in the background, separate from the page, and
// intercepts network requests so the app can load with no connection.
//
// Strategy: "stale-while-revalidate" for our own files —
//   1. Serve the cached copy instantly (fast, works offline).
//   2. In the background, fetch a fresh copy and update the cache.
// So the app opens instantly even in a dead-signal gym, and quietly updates
// itself the next time you have connection.

// Bump this version string whenever you change cached files, to force the
// old cache to be thrown away. (e.g. 'v1' -> 'v2')
const CACHE_NAME = 'workout-tracker-v1';

// The "app shell" — the files needed to boot the UI. Relative paths so this
// works whether hosted at a domain root or under /repo-name/ on GitHub Pages.
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/app.js',
  './js/storage.js',
  './js/units.js',
  './js/data/exercises.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// On install: pre-cache the app shell so the very first offline load works.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting(); // activate this new SW immediately
});

// On activate: delete any old caches from previous versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// On every request: try cache first, refresh in the background.
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GETs from our own origin; let everything else (e.g. the
  // Chart.js CDN, added later) go straight to the network.
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached); // offline and not cached — fall back to whatever we have

      // Return cached immediately if we have it; otherwise wait for network.
      return cached || networkFetch;
    })
  );
});

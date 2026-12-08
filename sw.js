const CACHE_NAME = 'hrithik-terminal-v7';
const ASSETS = [
  './',
  './index.html',
  './indices.html',
  './movers.html',
  './signals.html',
  './performance.html',
  './login.html',
  './styles.css',
  './common.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Install: Cache core shell and bypass waiting
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: Purge obsolete cache stores immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch: Network-first for dynamic APIs/HTML; Cache-first for static icons/styles
self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);

  // 1. Bypass Service Worker completely for live external APIs (FYERS, Cloudflare Proxy)
  if (
    requestUrl.origin !== location.origin ||
    requestUrl.pathname.includes('/quotes') ||
    requestUrl.pathname.includes('/data')
  ) {
    return;
  }

  // 2. HTML navigation requests: Network-First with Cache fallback (prevents stale layouts)
  if (event.request.mode === 'navigate' || event.request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // 3. Static Assets: Cache-First with Network fallback
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        }
        return networkResponse;
      });
    })
  );
});

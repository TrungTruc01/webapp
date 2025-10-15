// Versioned cache names to ensure old caches are purged on deploy
const SW_VERSION = 'v3';
const STATIC_CACHE = `t-zone-static-${SW_VERSION}`;
const RUNTIME_CACHE = `t-zone-runtime-${SW_VERSION}`;

// Minimal pre-cache: shell and icons/manifest (Vite assets are hashed; cache at runtime)
const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

// Allow page to request immediate activation
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Install: pre-cache minimal shell and activate immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

// Activate: clean old caches and take control of clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

// Fetch strategies:
// - HTML navigations: network-first (fresh UI after deploy), fallback to cache offline
// - Hashed assets under /assets/: cache-first (immutable)
// - Other same-origin GET: network-first with cache fallback
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Bypass Vite dev client/HMR and ping endpoints entirely
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/@fs') ||
    url.pathname.includes('__vite_ping') ||
    url.pathname.includes('vite')
  ) {
    return; // let the network handle it
  }

  // Handle navigations (HTML)
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req, { cache: 'no-store' });
          const cache = await caches.open(RUNTIME_CACHE);
          cache.put(req, fresh.clone());
          return fresh;
        } catch (err) {
          const cached = await caches.match(req);
          return cached || caches.match('/');
        }
      })()
    );
    return;
  }

  // Hashed static assets emitted by Vite
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(req, res.clone());
        return res;
      })()
    );
    return;
  }

  // Default: network-first
  event.respondWith(
    (async () => {
      try {
        return await fetch(req);
      } catch {
        const cached = await caches.match(req);
        if (cached) return cached;
        // Ensure we always return a Response
        return new Response('offline', { status: 503, statusText: 'Service Unavailable' });
      }
    })()
  );
});

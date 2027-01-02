/**
 * NexaCopier Ultra-Fast Edge & Asset Service Worker (v1)
 * - Cache-First (0ms disk hit) for immutable /assets/*, /logos/*, /hero-space-earth*, and /favicon*
 * - Stale-While-Revalidate (<10ms instant open + silent background refresh) for public SEO/marketing pages & /api/public/content
 * - Strictly bypasses /cockpit, /admin, and all dynamic /api/* endpoints so live trading & auth data is always 100% real-time.
 */
const STATIC_CACHE = 'nexa-static-v3';
const PAGE_CACHE = 'nexa-pages-v3';

const PRECACHE_URLS = [
  '/',
  '/assets/hero-space-earth-orig.webp',
  '/assets/hero-space-earth-mobile-orig.webp',
  '/favicon.svg',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(PAGE_CACHE).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== PAGE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const p = url.pathname;

  // Never intercept authenticated Cockpit, Admin, or live trading/auth APIs
  if (
    p === '/cockpit' ||
    p.startsWith('/cockpit/') ||
    p === '/admin' ||
    p.startsWith('/admin/') ||
    (p.startsWith('/api/') && p !== '/api/public/content')
  ) {
    return;
  }

  // 1. Cache-First for hashed Vite bundles, logos, favicons, blog images & Hero AVIF/WebP
  if (
    p.startsWith('/assets/') ||
    p.startsWith('/logos/') ||
    p.startsWith('/hero-space-earth') ||
    p.startsWith('/favicon') ||
    (p.startsWith('/blog/') && /\.(webp|jpg|png|avif)$/i.test(p))
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const resp = await fetch(req);
        if (resp && resp.status === 200) {
          cache.put(req, resp.clone());
        }
        return resp;
      })
    );
    return;
  }

  // 2. Stale-While-Revalidate for public HTML navigations & /api/public/content
  if (req.mode === 'navigate' || p === '/api/public/content') {
    event.respondWith(
      caches.open(PAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.status === 200) {
              cache.put(req, resp.clone());
            }
            return resp;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});

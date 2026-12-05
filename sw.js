/* Bump VERSION whenever any app file changes, so phones pick up the update. */
const VERSION = 'kcal-v10b';
const FILES = [
  './',
  './index.html',
  './i18n.js',
  './app.js',
  './tour.js',
  './background.js',
  './privacy.js',
  './about.html',
  './styles.css',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // cache: 'reload' skips the browser's HTTP cache (GitHub Pages caches for 10 min),
    // so a new version never gets stuck with old files.
    await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('kcal-') && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Cache-first: the app works fully offline. Pages get the cached index.html, except the
// About & privacy page, which is its own file.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (req.mode === 'navigate') {
      if (new URL(req.url).pathname.endsWith('/about.html')) {
        return (await cache.match('./about.html')) || fetch(req);
      }
      return (await cache.match('./index.html')) || fetch(req);
    }
    return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
  })());
});

// Offline-Cache. Bei jeder Änderung an der App VERSION hochzählen,
// dann holen sich alle Handys die neue Version beim nächsten Öffnen mit Internet.
const VERSION = 'v1.11'; // Schema v1.N: nächste Version v1.12 usw.
const CACHE = `dartboard-${VERSION}`;
const FILES = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/logic.js',
  './js/checkout.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

// Dateien immer frisch vom Server holen: ?v= umgeht den CDN-Cache von GitHub Pages,
// cache: 'reload' den Browser-Cache (beide halten Dateien sonst bis zu 10 Minuten).
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async (f) => {
      const res = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
      if (!res.ok) throw new Error(`${f}: ${res.status}`);
      await cache.put(f, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)),
  );
});

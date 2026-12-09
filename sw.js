// ============================================================
// sw.js: makes the app work offline.
// Strategy: try the network first (so a new design shows up as soon as
// you're online), fall back to the cached copy when offline.
// AFTER EVERY CHANGE YOU PUSH: bump VERSION below so phones pick it up.
// ============================================================
const VERSION = 'v1.1.1';
const CACHE = 'hero-training-' + VERSION;

const FILES = [
  './', './index.html', './manifest.webmanifest',
  './css/style.css', './js/app.js', './js/plan.js', './js/storage.js', './js/sync.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png',
  './fonts/bangers-400.woff2', './fonts/barlow-400.woff2', './fonts/barlow-600.woff2',
  './fonts/barlow-700.woff2', './fonts/barlow-condensed-700.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The app's "Update" button sends this.
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(r => r || caches.match('./index.html')))
  );
});

// Beerscore service worker (card 03, AC4): makes the app installable and lets it open offline.
// App files: network first (so updates show right away), falling back to the cached copy offline.
// The Firebase SDK files are versioned, so they're served from cache once fetched.
const CACHE = 'beerscore-v1';
const APP_FILES = [
  './', './index.html', './app.js', './style.css', './scoring.js', './listing.js', './data.js',
  './family.js', './firebase-config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
];
const SDK = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.href.startsWith(SDK)) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./'))));
  }
  // Everything else (Firestore, sign-in) goes straight to the network.
});

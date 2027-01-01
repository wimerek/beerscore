// Beerscore service worker (card 03, AC4): makes the app installable and lets it open offline.
// App files: network first (so updates show right away), falling back to the cached copy offline.
// They're always checked with the server (cache: 'no-cache'), so the browser's own 10-minute
// cache can't hand back an old app.js or family.js right after a deploy.
// The Firebase SDK files are versioned, so they're served from cache once fetched.
const CACHE = 'beerscore-v21';
const APP_FILES = [
  './', './index.html', './app.js', './style.css', './scoring.js', './listing.js', './photos.js', './data.js',
  './family.js', './firebase-config.js', './geo.js', './ui.js', './flavors.js', './hunt.js', './data/hunt-list.json', './fillins.js', './data/beer-fill-ins.json', './locations.js', './data/brewery-locations.json', './styles.js', './data/beer-styles.json', './vendor/leaflet.markercluster-global.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './logo-96.png',
];
const SDK = 'https://www.gstatic.com/firebasejs/';
const SDK_FILES = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js']
  .map((f) => `${SDK}13.4.0/${f}`);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([...APP_FILES.map((f) => new Request(f, { cache: 'reload' })), ...SDK_FILES])).then(() => self.skipWaiting()));
});

// Only keep good answers, so a 404 or server error never replaces a working cached file.
function remember(req, res) {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}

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
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => remember(req, res))));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => remember(req, res)).catch(() =>
      caches.match(req, { ignoreSearch: true }).then((hit) =>
        // Offline and not cached: page loads get the app; anything else just fails.
        hit || (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
  }
  // Everything else (Firestore, sign-in) goes straight to the network.
});

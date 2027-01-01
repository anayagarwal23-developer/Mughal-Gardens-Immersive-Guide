// Keeps the garden working if the museum Wi-Fi drops: always tries the network first
// (so updates show at once), and falls back to the last saved copy only when offline.
const CACHE = 'garden-v25';
const CORE = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/garden.js', 'js/content.js', 'js/drawings.js', 'js/wonders.js', 'js/waterworks.js', 'js/making.js', 'js/postcard.js',
  'js/three.module.min.js', 'js/BufferGeometryUtils.js', 'fonts/cormorant.woff2', 'icon.svg', 'img/built.webp', 'img/water.webp'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {})); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.headers.has('range')) return;
  e.respondWith(fetch(r).then((res) => {
    if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('index.html'))));
});

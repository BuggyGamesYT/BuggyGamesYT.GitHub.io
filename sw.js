// Network-first so the stats the GitHub Action updates always show fresh; cache is the offline fallback.
const CACHE = 'buggy-v14';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/index.html', '/site.css', '/site.js', '/avatar.jpg', '/icon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Gallery media (big photos and videos) and range requests go straight to the network, never into the cache.
  if (req.headers.has('range') || /^\/(memes|photos)\/media\//.test(url.pathname)) return;
  e.respondWith(
    fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('/index.html')))
  );
});

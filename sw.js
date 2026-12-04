/* Terrier Timing offline support.
   Online: always asks the network first, so you get the newest version.
   No signal (or very slow signal): opens the saved copy, so timing still works. */
const CACHE = 'terrier-timing-v7';
const FILES = ['./', './index.html', './app.mjs', './engine.mjs', './meet.mjs', './style.css', './logo.png', './icon-180.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const upgrading = keys.some(k => k !== CACHE);
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    // An older copy was in place: reload open windows once so nobody is stuck on stale files.
    if (upgrading) for (const c of await self.clients.matchAll({type: 'window'})) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // sheet traffic goes straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = new Request(url.origin + url.pathname);
    const net = fetch(new Request(req.url, {cache: 'no-cache'})).then(res => { if (res && res.ok) cache.put(key, res.clone()); return res; });
    net.catch(() => {});
    try {
      const res = await Promise.race([net, new Promise(r => setTimeout(() => r(null), 3000))]);
      if (res) return res;
    } catch {}
    const hit = await cache.match(req, {ignoreSearch: true});
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    try { return await net; } catch {}
    if (req.mode === 'navigate') { const home = await cache.match('./index.html'); if (home) return home; }
    return new Response('Offline', {status: 503});
  })());
});

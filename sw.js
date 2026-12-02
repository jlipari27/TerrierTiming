/* Terrier Timing offline cache. Stale-while-revalidate so the app opens with no signal
   and quietly picks up new versions when there is signal. */
const CACHE = 'terrier-timing-v6';
const FILES = ['./', './index.html', './app.mjs', './engine.mjs', './style.css', './logo.png', './icon-180.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function notify() { for (const c of await self.clients.matchAll()) c.postMessage({type: 'tt-update'}); }
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // sheet traffic always goes straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    const key = new Request(url.origin + url.pathname);
    const refresh = fetch(req.url ? new Request(req.url, {cache: 'no-cache'}) : req).then(async res => {
      if (res && res.ok) {
        const old = hit ? await hit.clone().text().catch(() => null) : null;
        const fresh = res.clone();
        await cache.put(key, res.clone());
        if (old != null && (await fresh.text().catch(() => null)) !== old && !/\.(png|jpg)$/.test(url.pathname)) notify();
      }
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(refresh); return hit; }
    return (await refresh) || new Response('Offline', {status: 503});
  })());
});

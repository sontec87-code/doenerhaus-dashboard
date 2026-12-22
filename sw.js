// Service Worker der Web-App: immer zuerst frische Daten aus dem Netz,
// die zuletzt geladene Version nur, wenn das Handy offline ist.
// Gespeichert wird ausschliesslich die VERSCHLUESSELTE Seite.
const CACHE = 'ddh-v1';
const XLSX = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
const ASSETS = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ASSETS);
    // Excel-Bibliothek ist optional: ihr Ausfall darf die Installation nicht verhindern
    try { await c.add(new Request(XLSX, { mode: 'cors' })); } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ddh-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.url === XLSX) { // feste Version, aendert sich nie
    e.respondWith(caches.match(XLSX).then((hit) => hit || fetch(req)));
    return;
  }
  if (!req.url.startsWith(self.registration.scope)) return;
  const key = req.mode === 'navigate' ? './' : req;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req.url, { cache: 'no-cache' });
      if (res.ok) e.waitUntil(c.put(key, res.clone()));
      return res;
    } catch (err) {
      const hit = await c.match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});

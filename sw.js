// Zorgt dat de app zonder internet opent. Het bouwscript vult versie en bestanden in.
const VERSION = '2427ff5e47ca';
const FILES = ["./","app.css","app.js","manifest.webmanifest","icons/apple-touch-icon.png","icons/favicon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"];
const PREFIX = `werplijn|${self.registration.scope}|`;
const CACHE = PREFIX + VERSION;
const FONTS = `werplijn-letters|${self.registration.scope}`;
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&display=swap';

// Lukt het lettertype niet, dan werkt de app met het lettertype van de telefoon.
async function keepFonts() {
  try {
    const cache = await caches.open(FONTS);
    if (await cache.match(FONT_CSS)) return;
    const res = await fetch(FONT_CSS);
    if (!res.ok) return;
    const css = res.clone();
    const urls = [...(await res.text()).matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(urls.map(async (u) => (await cache.match(u)) || cache.add(u)));
    await cache.put(FONT_CSS, css);
  } catch {}
}

self.addEventListener('install', (e) => {
  // Alles of niets: een halve download wordt nooit de nieuwe versie.
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(keepFonts),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'update') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(FONTS).then(async (c) => (await c.match(request.url)) || fetch(request)));
    return;
  }
  if (!url.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const hit = await c.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
      return hit || fetch(request);
    }),
  );
});

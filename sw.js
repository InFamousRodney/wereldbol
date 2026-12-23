// Bewaart de app op het toestel zodat hij ook zonder internet opent.
const CACHE = 'wereldbol-v15';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/app.js', 'js/globe.js', 'js/geo.js', 'js/store.js', 'js/config.js', 'js/sync.js', 'vendor/firebase-app.js', 'vendor/firebase-firestore.js',
  'vendor/topojson-client.min.js', 'vendor/earcut.min.js', 'data/world.json', 'data/cities.json', 'data/regions.json', 'icons/icon-192.png', 'icons/icon-180.png'];
// Bij een nieuwe versie alles vers ophalen, voorbij de tussenopslag van de browser, zodat de bestanden bij elkaar horen.
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Eerst het netwerk voor de nieuwste versie. Reageert dat niet binnen korte tijd (hotelwifi, één streepje bereik),
// dan komt de bewaarde kopie, en een halve minuut lang meteen, zodat de app niet bij elk bestand opnieuw wacht.
// Lettertypen komen altijd uit de bewaarde kopie.
const WAIT = 2500, SLOW_FOR = 30000;
let slowUntil = 0;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const fonts = /fonts\.(googleapis|gstatic)\.com/.test(e.request.url);
  if (!fonts && new URL(e.request.url).origin !== location.origin) return; // de database praat rechtstreeks met het netwerk
  const fromNet = () => fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  if (fonts) return e.respondWith(caches.match(e.request).then(r => r || fromNet()));
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const net = fromNet();
  e.waitUntil(net.then(() => {}, () => {})); // laat het ophalen op de achtergrond afmaken, ook als de kopie al getoond is
  const orNet = r => r || net;
  if (Date.now() < slowUntil) return e.respondWith(saved().then(orNet));
  e.respondWith(Promise.race([net, new Promise(res => setTimeout(() => res(null), WAIT))])
    .then(r => r || ((slowUntil = Date.now() + SLOW_FOR), saved().then(orNet)))
    .catch(() => saved().then(r => r || Response.error())));
});

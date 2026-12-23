// Bewaart de app op het toestel zodat hij ook zonder internet opent.
const CACHE = 'wereldbol-v10';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/app.js', 'js/globe.js', 'js/geo.js', 'js/store.js', 'js/config.js', 'js/sync.js', 'vendor/firebase-app.js', 'vendor/firebase-firestore.js',
  'vendor/topojson-client.min.js', 'vendor/earcut.min.js', 'data/world.json', 'data/cities.json', 'data/regions.json', 'icons/icon-192.png', 'icons/icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Eerst het netwerk voor de nieuwste versie, anders wat bewaard is; lettertypen komen uit de bewaarde kopie.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const fonts = /fonts\.(googleapis|gstatic)\.com/.test(e.request.url);
  if (!fonts && new URL(e.request.url).origin !== location.origin) return; // de database praat rechtstreeks met het netwerk
  const fromNet = () => fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  e.respondWith(fonts ? caches.match(e.request).then(r => r || fromNet()) : fromNet().catch(() => caches.match(e.request, { ignoreSearch: true })));
});

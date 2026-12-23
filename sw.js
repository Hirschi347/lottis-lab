// Damit die App auch ohne Internet läuft. VERSION und DATEIEN setzt tools/online.mjs beim Hochladen.
const VERSION = 'lab-b8900bb916';
const DATEIEN = ["./","./css/style.css","./fonts/fredoka-latin-400-normal.woff2","./fonts/fredoka-latin-600-normal.woff2","./fonts/fredoka-latin-700-normal.woff2","./fonts/pacifico-latin-400-normal.woff2","./icons/icon-192.png","./icons/icon-512.png","./index.html","./js/bauen.js","./js/dinge.js","./js/formen.js","./js/klang.js","./js/labor.js","./js/lauf.js","./js/main.js","./js/raum.js","./js/speicher.js","./js/teil.js","./js/ui.js","./js/wachs.js","./js/weich.js","./manifest.webmanifest","./vendor/three/addons/RoundedBoxGeometry.js","./vendor/three/addons/utils/BufferGeometryUtils.js","./vendor/three/three.core.js","./vendor/three/three.module.js"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('lab-') && n !== VERSION).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (VERSION === 'lab-lokal') return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});

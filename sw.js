// Service worker : met toute l'appli en cache pour qu'elle marche sans Internet.
// Changer VERSION à chaque mise à jour pour que les téléphones récupèrent les nouveaux fichiers.
const VERSION = 'gammewave-v1.3.0';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'js/app.js',
  'js/audio.js',
  'js/dom.js',
  'js/pitch.js',
  'js/progressions.js',
  'js/store.js',
  'js/theory.js',
  'js/ui.js',
  'js/render/chorddiagram.js',
  'js/render/chordtree.js',
  'js/render/circle.js',
  'js/render/guitar.js',
  'js/render/keyboard.js',
  'js/render/staff.js',
  'js/render/stairs.js',
  'js/screens/circle.js',
  'js/screens/explore.js',
  'js/screens/games.js',
  'js/screens/home.js',
  'js/screens/mic.js',
  'js/screens/modes.js',
  'js/screens/paths.js',
  'js/screens/progressions.js',
  'js/screens/settings.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match('index.html'))),
  );
});

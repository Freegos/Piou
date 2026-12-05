// Piou hors ligne : la page est servie depuis le cache si le réseau manque,
// et mise à jour en arrière-plan dès qu'il revient.
const C = 'piou-v21';
const CORE = ['./', './index.html', ...['core', 'ble', 'session', 'plans', 'draw', 'ui', 'games', 'extras', 'gami', 'sync', 'poems', 'world3d', 'cards', 'english-data', 'english', 'home'].map(n => './js/' + n + '.js'), './manifest.webmanifest', './icon-192.png', './icon-512.png', './vendor/three.module.min.js', './geo.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put('./index.html', cp)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); } return r; })));
});

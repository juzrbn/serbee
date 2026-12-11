const CACHE_NAME = 'serbee-v17';
const ASSETS = [
  './',
  './index.html',
  './game.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.26.9/babel.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  // Wetter- und Ortsdaten: immer frisch, offline aus dem Cache
  if (url.includes('api.open-meteo.com') || url.includes('geocoding-api')) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  // App-Seiten (index.html, game.html): zuerst Netz, damit Updates sofort ankommen; offline aus dem Cache
  const isPage = e.request.mode === 'navigate' || /\/(index|game)\.html(\?|$)/.test(url) || url.endsWith('/');
  if (isPage && e.request.method === 'GET') {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  // Bibliotheken, Icons: Cache zuerst
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

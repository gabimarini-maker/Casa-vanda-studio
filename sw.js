const CACHE = 'casa-vanda-studio-v7-1';
const ASSETS = [
  './', './index.html', './studio.js', './manifest.webmanifest',
  './fundo-0.png', './fundo-1.png', './fundo-2.png',
  './icon-180.png', './icon-192.png', './icon-512.png',
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('casa-vanda-studio-') && key !== CACHE)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (request.mode === 'navigate') {
      try {
        return await fetch(request);
      } catch {
        return cache.match('./index.html');
      }
    }
    return (await cache.match(request)) || fetch(request);
  }));
});

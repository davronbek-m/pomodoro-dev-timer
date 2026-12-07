'use strict';

const CACHE_NAME = 'pomodoro-dev-v3.0.4';
const APP_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.all(APP_ASSETS.map(async (asset) => {
          const cacheUrl = new URL(asset, self.registration.scope);
          const networkUrl = new URL(cacheUrl);
          networkUrl.searchParams.set('__precache', CACHE_NAME);
          const response = await fetch(networkUrl, { cache: 'reload' });
          if (!response.ok) throw new Error(`Failed to precache ${asset}: ${response.status}`);
          await cache.put(cacheUrl.href, response);
        }));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('pomodoro-dev-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;
      return fetch(request).then((networkResponse) => {
        if (networkResponse.ok) {
          const responseCopy = networkResponse.clone();
          return caches.open(CACHE_NAME)
            .then(cache => cache.put(request, responseCopy))
            .then(() => networkResponse);
        }
        return networkResponse;
      }).catch((error) => {
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        throw error;
      });
    })
  );
});

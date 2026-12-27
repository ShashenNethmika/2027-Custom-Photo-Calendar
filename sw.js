const CACHE_VERSION = 'momento-2027-v3.0.0';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './data/sri-lanka-holidays-2027.json',
  './assets/css/app.css',
  './assets/css/components.css',
  './assets/css/print.css',
  './assets/js/icons.js',
  './assets/js/translations.js',
  './assets/js/storage.js',
  './assets/js/calendar.js',
  './assets/js/events.js',
  './assets/js/tasks.js',
  './assets/js/habits.js',
  './assets/js/reminders.js',
  './assets/js/settings.js',
  './assets/js/statistics.js',
  './assets/js/backup.js',
  './assets/js/export.js',
  './assets/js/app.js',
  './assets/icons/calendar.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache backup/download blobs or user-specific query exports
  if (url.pathname.endsWith('.json') && !url.pathname.includes('sri-lanka-holidays-2027.json')) {
    return;
  }

  // Navigation requests: Network-first with offline fallback to cached index.html
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Static app assets: Stale-while-revalidate so updates propagate quickly while staying offline-capable
  event.respondWith(
    caches.match(req).then(cached => {
      const networkFetch = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => cached || new Response('', { status: 503, statusText: 'Offline' }));
      return cached || networkFetch;
    })
  );
});

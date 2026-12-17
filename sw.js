const CACHE_NAME = 'weather-v28';
const ASSETS = [
    '/',
    '/index.html',
    '/style.css?v=34',
    '/app.js?v=25',
    '/manifest.json',
    '/icons/favicon.svg'
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
    self.skipWaiting();
});

self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(keys =>
        Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ));
    self.clients.claim();
});

self.addEventListener('fetch', e => {
    if (e.request.url.includes('api.open-meteo.com')) {
        e.respondWith(
            fetch(e.request).catch(() => caches.match(e.request))
        );
    } else {
        e.respondWith(
            caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))
        );
    }
});

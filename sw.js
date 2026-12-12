/* مقر تَدَبُّر الافتراضي — عامل خدمة بسيط: تخزين محلي كامل، والموقع كله ملفات ثابتة.
   لا شبكة إلا عند أول زيارة أو تحديث. */
var CACHE = 'tadabbur-hq-v3';
var ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/style.css',
    './assets/app.js',
    './assets/scene3d.js',
    './assets/logo.webp',
    './assets/logo-sm.webp',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './assets/fonts/cairo-arabic.woff2',
    './assets/fonts/cairo-latin.woff2'
];

self.addEventListener('install', function (e) {
    e.waitUntil(
        caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (e) {
    e.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    if (req.mode === 'navigate') {
        e.respondWith(
            fetch(req).then(function (r) {
                var copy = r.clone();
                caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
                return r;
            }).catch(function () { return caches.match('./index.html'); })
        );
        return;
    }
    e.respondWith(
        caches.match(req).then(function (hit) {
            if (hit) return hit;
            return fetch(req).then(function (r) {
                if (r && r.ok && r.type === 'basic') {
                    var copy = r.clone();
                    caches.open(CACHE).then(function (c) { c.put(req, copy); });
                }
                return r;
            });
        })
    );
});

/* مقر تَدَبُّر الافتراضي — عامل خدمة: تخزين محلي كامل، والموقع كله ملفات ثابتة.
   الاستراتيجية: الشبكة أولاً (باش أي تحديث يبان فالحين)، والكاش بديل ملي ما كاينش الإنترنت. */
var CACHE = 'tadabbur-hq-v8';
var ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/style.css',
    './assets/app.js',
    './assets/ai-bridge.js',
    './assets/scene3d.js',
    './assets/vendor/three.min.js',
    './assets/office3d.js',
    './assets/vendor/firebase-app-compat.js',
    './assets/vendor/firebase-auth-compat.js',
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
            return Promise.all(keys.filter(function (k) { return k.indexOf('tadabbur-hq-')===0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    if (req.headers.has('authorization') || !req.url.startsWith(self.registration.scope)) return;
    e.respondWith(
        fetch(req).then(function (r) {
            if (r && r.ok) {
                var copy = r.clone();
                caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
            }
            return r;
        }).catch(function () {
            return caches.match(req).then(function (hit) {
                if (hit) return hit;
                return req.mode === 'navigate' ? caches.match('./index.html') : Response.error();
            });
        })
    );
});

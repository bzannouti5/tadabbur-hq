/* مقر تَدَبُّر الافتراضي — عامل خدمة: تخزين محلي كامل، والموقع كله ملفات ثابتة.
   الاستراتيجية: الشبكة أولاً (باش أي تحديث يبان فالحين)، والكاش بديل ملي ما كاينش الإنترنت. */
var CACHE = 'tadabbur-hq-v9';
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

/* ---------- Web Push: الإشعارات اللي كتوصل حتى والتطبيق مسدود ---------- */
self.addEventListener('push', function (e) {
    var d = {};
    try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: (e.data && e.data.text && e.data.text()) || '' }; }
    var title = d.title || 'مقر تَدَبُّر';
    var opts = {
        body: d.body || 'كاين نشاط جديد',
        icon: './assets/icon-192.png',
        badge: './assets/icon-192.png',
        tag: d.tag || 'hq',
        data: { url: d.url || './#/log' },
        dir: 'rtl',
        lang: 'ar'
    };
    e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (e) {
    e.notification.close();
    var target = (e.notification.data && e.notification.data.url) || './#/log';
    e.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
            for (var i = 0; i < list.length; i++) {
                if ('focus' in list[i]) { try { list[i].navigate(target); } catch (err) {} return list[i].focus(); }
            }
            if (self.clients.openWindow) return self.clients.openWindow(target);
        })
    );
});

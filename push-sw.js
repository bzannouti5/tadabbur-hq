/* push-sw.js — معالج الإشعارات لوحدو (نفس اللي فـsw.js).
   كيتستعمل إلا بغيتي عامل خدمة خاص بالإشعارات فقط. */
self.addEventListener('push', function (e) {
    var d = {};
    try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: (e.data && e.data.text && e.data.text()) || '' }; }
    e.waitUntil(self.registration.showNotification(d.title || 'مقر تَدَبُّر', {
        body: d.body || 'كاين نشاط جديد',
        icon: './assets/icon-192.png',
        badge: './assets/icon-192.png',
        tag: d.tag || 'hq',
        data: { url: d.url || './#/log' },
        dir: 'rtl',
        lang: 'ar'
    }));
});
self.addEventListener('notificationclick', function (e) {
    e.notification.close();
    var target = (e.notification.data && e.notification.data.url) || './#/log';
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
        for (var i = 0; i < list.length; i++) if ('focus' in list[i]) { try { list[i].navigate(target); } catch (err) {} return list[i].focus(); }
        if (self.clients.openWindow) return self.clients.openWindow(target);
    }));
});

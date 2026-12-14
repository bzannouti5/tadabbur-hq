/* جسر الوكلاء — يربط مقر تَدَبُّر بالـbackend (tadabbur-hq-api).
   يُحمَّل بعد assets/app.js. يعتمد على window.HQ الذي يوفّره app.js.
   v3: تكليف بالصوت (Whisper) + قراءة التسليم بالصوت (speechSynthesis) + اجتماع متعدد الوكلاء. */
(function () {
    'use strict';

    var API = 'https://tadabbur-hq-api.bzannouti5.workers.dev';
    var TICK = 1500;
    var busy = false;

    /* ------------------------------------------------------------------ أدوات */

    function chip(text, tone) {
        if (!authed()) return;
        var el = document.getElementById('hq-ai-chip');
        if (!el) {
            el = document.createElement('div');
            el.id = 'hq-ai-chip';
            el.setAttribute('role', 'status');
            el.style.cssText = 'position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;' +
                'font:600 13px/1.5 system-ui,sans-serif;padding:6px 12px;border-radius:999px;' +
                'background:#0b5c3a;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.18);opacity:.94;' +
                'pointer-events:none;transition:opacity .3s;max-width:80vw';
            document.body.appendChild(el);
        }
        el.textContent = text;
        el.style.background = tone === 'bad' ? '#8f2d35' : (tone === 'busy' ? '#b98a3c' : '#0b5c3a');
        el.style.opacity = '1';
    }

    function htmlText(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }

    async function hqFetch(url,init) {
        var session=window.HQ;
        if(!authed()||!session||!session.getToken)throw Error('login_required');
        var token=await session.getToken();
        if(!authed()||!window.HQ||window.HQ.sessionId!==session.sessionId||!token)throw Error('login_required');
        init=Object.assign({},init||{});init.headers=new Headers(init.headers);
        init.headers.set('Authorization','Bearer '+token);
        return fetch(url,init);
    }

    function stamp() { return new Date().toISOString(); }

    /* ------------------------------------------------ إشعارات Web Push */

    var pushBusy = false, pushDone = false;

    function b64ToU8(base64) {
        var pad = '='.repeat((4 - (base64.length % 4)) % 4);
        var raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
        var out = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
        return out;
    }

    async function ensurePush() {
        if (pushBusy || pushDone) return pushDone;
        if (!authed()) return false;
        if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return false;
        pushBusy = true;
        try {
            var perm = Notification.permission;
            if (perm === 'default') perm = await Notification.requestPermission();
            if (perm !== 'granted') return false;
            var reg = await navigator.serviceWorker.register('./sw.js');
            await navigator.serviceWorker.ready;
            var pk = await fetch(API + '/vapid-public').then(function (r) { return r.json(); });
            if (!pk || !pk.publicKey) return false;
            var sub = await reg.pushManager.getSubscription();
            if (!sub) {
                sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(pk.publicKey) });
            }
            var j = sub.toJSON ? sub.toJSON() : { endpoint: sub.endpoint, keys: { p256dh: '', auth: '' } };
            var r2 = await hqFetch(API + '/subscribe', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ endpoint: j.endpoint, keys: j.keys || {} })
            });
            var d2 = await r2.json().catch(function () { return null; });
            pushDone = !!(r2.ok && d2 && d2.ok);
            return pushDone;
        } catch (e) {
            return false;
        } finally {
            pushBusy = false;
        }
    }

    /* ---------------------------------------- زر الإشعارات: حالة ظاهرة وإلغاء */

    function pushState() {
        if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
        if (pushDone) return 'on';
        if (Notification.permission === 'denied') return 'denied';
        if (Notification.permission === 'granted') return 'ready';
        return 'off';
    }

    var PUSH_TEXT = {
        on: 'الإشعارات مفعّلة',
        ready: 'الإشعارات مسموحة فالمتصفح',
        off: 'الإشعارات ماشي مفعّلة',
        denied: 'المتصفح رفض الإشعارات',
        unsupported: 'هاد المتصفح ما كيدعمش الإشعارات'
    };

    async function disablePush() {
        try {
            var reg = await navigator.serviceWorker.getRegistration();
            var sub = reg ? await reg.pushManager.getSubscription() : null;
            if (sub) await sub.unsubscribe();
        } catch (e) {}
        pushDone = false;
        renderPushCard(true);
    }

    function renderPushCard(force) {
        var old = document.getElementById('hq-push');
        if (!authed()) { if (old && old.parentNode) old.parentNode.removeChild(old); return; }
        var st = pushState();
        var label = PUSH_TEXT[st] || PUSH_TEXT.off;
        var btn = '';
        if (st === 'on') btn = '<button type="button" data-push="off">إلغاء</button>';
        else if (st === 'off' || st === 'ready') btn = '<button type="button" data-push="on">فعّل</button>';
        else if (st === 'denied') btn = '<button type="button" data-push="hint">كيفاش؟</button>';
        var html = '<span data-push-state="' + st + '">' + label + '</span>' + btn;
        if (!old) {
            var d = document.createElement('div');
            d.id = 'hq-push';
            d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:118px;z-index:9997;display:flex;gap:10px;align-items:center;' +
                'max-width:calc(100% - 24px);white-space:nowrap;' +
                'background:#fff;border:1px solid #d7e3dc;border-radius:999px;box-shadow:0 6px 18px rgba(11,92,58,.14);' +
                'padding:6px 12px;font:13px/1.5 system-ui,sans-serif;color:#1d2b25;direction:rtl';
            d.addEventListener('click', function (ev) {
                var b = ev.target.closest('[data-push]');
                if (!b) return;
                var act = b.getAttribute('data-push');
                if (act === 'hint') {
                    alert('من إعدادات الموقع فالمتصفح: الإشعارات ← سمح. من بعد عاود حلّ الصفحة.');
                    return;
                }
                b.disabled = true;
                if (act === 'on') ensurePush().then(function () { renderPushCard(true); });
                else disablePush();
            });
            document.body.appendChild(d);
            old = d;
        }
        if (force || old.getAttribute('data-hq-state') !== st) {
            old.innerHTML = html;
            old.setAttribute('data-hq-state', st);
        }
    }

    /* ملي يكون المدير داخل: إلا الإذن معطى من قبل، سجل بوحدو، والزر كيبان فكل حال. */
    function armPush() {
        var tries = 0;
        var iv = setInterval(function () {
            tries++;
            if (!authed()) {
                if (tries > 120) clearInterval(iv);
                return;
            }
            renderPushCard();
            if (tries === 2 && Notification && Notification.permission === 'granted') ensurePush().then(function () { renderPushCard(true); });
            if (tries > 20) clearInterval(iv);
        }, 1000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armPush);
    else armPush();
    /* الزر كيبان دغيا ملي يتزاد hq-authed (بعد الدخول)، وكيتخبى ملي يخرج */
    try {
        new MutationObserver(function () { renderPushCard(); })
            .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
    window.HQPush = { enable: ensurePush, disable: disablePush, state: pushState, refresh: renderPushCard };

    /* البوابة: ما كيترسم حتى شي حاجة حتى يكون المدير داخل (app.js كيزيد hq-authed). */
    function authed() {
        return !!(document.documentElement && document.documentElement.classList &&
            document.documentElement.classList.contains('hq-authed'));
    }

    /* إصلاح احتياطي: بعض ردود الموديل كترجع JSON فيه أسطر جديدة، فكيتسرّب JSON خام للتسليم. */
    function tidy(t) {
        if (!t) return t;
        var d = String(t.delivery || '');
        if (d.indexOf('{') !== 0 && d.indexOf('"body"') < 0) return t;
        var a = d.indexOf('{'), b = d.lastIndexOf('}');
        if (a < 0 || b <= a) return t;
        var s2 = d.slice(a, b + 1), q = null;
        try { q = JSON.parse(s2); } catch (e) {}
        if (!q) {
            try {
                q = JSON.parse(s2.replace(/[\u0000-\u001f]/g, function (m) {
                    return m === '\n' ? '\\n' : m === '\r' ? '\\r' : m === '\t' ? '\\t' : ' ';
                }));
            } catch (e) {}
        }
        if (q && q.body) {
            t.delivery = q.delivery || t.delivery.slice(0, 120);
            t.body = q.body;
            t.notes = q.notes || t.notes || [];
        }
        return t;
    }

    /* ------------------------------------------- دورة التكليف: الوكيل كيخدم بوحدو */

    async function tick() {
        hydrateAgents();
        if (!authed()||!window.HQ||busy) return;
        var HQ=window.HQ;
        var a=(HQ.assignments||[]).find(function(x){return !x.demo&&((x.ai&&x.ai.state==='running'&&x.status==='in_progress')||(x.status==='assigned'&&(!x.ai||x.ai.state==='retry')));});
        if(!a)return;
        var recover=a.ai&&a.ai.state==='running', owner=HQ.sessionId, chosen=a.staffId, attempt=crypto.randomUUID();
        var same=function(){return authed()&&window.HQ&&window.HQ.sessionId===owner&&a.ai&&a.ai.attempt===attempt&&a.status==='in_progress'&&a.staffId===chosen;};
        busy=true;a.ai={state:'running',attempt:attempt,at:stamp()};a.status='in_progress';HQ.persist();
        chip('الوكيل يشتغل على: '+a.title,'busy');
        if(!document.activeElement.matches('input,textarea,select'))HQ.render();
        try {
            var r;
            if(recover){
                r=await hqFetch(API+'/assignment?id='+encodeURIComponent(a.id),{signal:AbortSignal.timeout(15000)});
                if(r.status===404)throw Error('interrupted');
            } else {
                r=await hqFetch(API+'/task',{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(60000),body:JSON.stringify({agent:chosen,title:a.title,brief:a.brief||'',outputs:a.outputs||'',context:(a.lesson||a.context||''),assignmentId:a.id})});
            }
            var data=await r.json();if(!r.ok||!data.ok||!data.task)throw Error(r.status===401?'login_required':'delivery_failed');
            if(!same())return;
            var t=tidy(data.task);a.status='submitted';a.delivery={note:t.delivery,at:t.at,body:t.body,notes:t.notes||[]};
            a.ai={state:'done',id:t.id};a.history.push({at:t.at,label:'تسليم الوكيل: '+t.delivery});
            HQ.record(a.title+': سلّم الوكيل النتيجة');chip('وصل تسليم جديد من الوكيل','ok');
            notifyUser('الوكيل ' + ((a.staffName || chosen) ? (a.staffName || chosen) : '') + ' سالا التكليف', a.title + ' — النتيجة كاملة فسجل النشاط', '#/log');
        }catch(e){
            if(!same())return;
            a.status='assigned';a.ai={state:'error'};
            HQ.record(a.title+': التنفيذ ما تأكّدش');chip('التنفيذ ما تأكّدش. افتح التكليف وعاود المحاولة.','bad');
            notifyUser('التكليف فشل', a.title + ' — ' + failureText(e), '#/log');
        }finally{
            busy=false;
            if(authed()&&window.HQ&&window.HQ.sessionId===owner){HQ.persist();if(!document.activeElement.matches('input,textarea,select'))HQ.render();}
        }
    }

    function failureText(e) {
        var m = String((e && e.message) || '');
        if (m === 'login_required') return 'الجلسة سالات، عاود الدخول';
        if (m === 'interrupted') return 'التنفيذ تقطع فوسط الطريق';
        return 'المزوّدين ما جاوبوش، عاود المحاولة';
    }

    function notifyUser(title, body, route) {
        try {
            if (window.TadabburNotify && typeof TadabburNotify.notifyEvent === 'function') {
                TadabburNotify.notifyEvent('task', title, body, route || '#/log');
                return;
            }
        } catch (e) {}
        try {
            if (window.TadabburNative && typeof TadabburNative.postMessage === 'function') {
                TadabburNative.postMessage(JSON.stringify({ action: 'notify', title: title, body: body, route: route || '#/log' }));
                return;
            }
        } catch (e) {}
        try {
            if (window.Notification) {
                if (Notification.permission === 'granted') {
                    var n = new Notification(title, { body: body, tag: 'hq-task' });
                    n.onclick = function () { try { location.hash = route || '#/log'; } catch (_) {} };
                } else if (Notification.permission === 'default') {
                    Notification.requestPermission();
                }
            }
        } catch (e) {}
    }

    /* ------------------------------------------------ اقتراحات وكيل التوظيف */

    function proposalsCard(pack) {
        if (!authed()) return;
        var old = document.getElementById('hq-recruit');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        if (!pack || !pack.items || !pack.items.length) return;
        var box = document.createElement('div');
        box.id = 'hq-recruit';
        box.style.cssText = 'position:fixed;inset-inline:8px;bottom:56px;z-index:9998;max-height:60vh;overflow:auto;' +
            'background:#fff;border:1px solid #d7e3dc;border-radius:14px;box-shadow:0 10px 30px rgba(11,92,58,.18);' +
            'font:14px/1.6 system-ui,sans-serif;color:#1d2b25;padding:12px;direction:rtl';
        var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<strong style="color:#0b5c3a">مسؤول التوظيف يقترح</strong>' +
            '<button type="button" id="hq-recruit-x" style="border:0;background:none;font-size:18px;color:#6b7a72">×</button></div>';
        pack.items.forEach(function (it) {
            html += '<div class="hq-prop" style="border:1px solid #e6ede9;border-radius:10px;padding:8px;margin-bottom:8px">' +
                '<div style="font-weight:700">' + htmlText(it.name) + '</div>' +
                '<div>' + htmlText((it.why || '')) + '</div>' +
                '<div style="color:#4b5b53;font-size:13px">مجاني: ' + htmlText((it.free || '—')) + '</div>' +
                '<div style="color:#4b5b53;font-size:13px">العربية: ' + htmlText((it.arabic || '—')) + '</div>' +
                '<div style="color:#8a6a3c;font-size:12px">الخطر: ' + htmlText((it.risk || '—')) + '</div>' +
                (it.url ? '<div style="font-size:12px;word-break:break-all;color:#0b5c3a">' + htmlText(it.url) + '</div>' : '') +
                '<div style="font-size:12px;color:#6b7a72">تحقّق: من المصدر الرسمي فقط (ما تجرّبش الـAPI)</div>' +
                '<div style="display:flex;gap:8px;margin-top:6px">' +
                '<button type="button" data-hq-decide="approve" data-id="' + htmlText(it.id) + '" style="flex:1;padding:8px;border:0;border-radius:8px;background:#0b5c3a;color:#fff;font-weight:600">وافق</button>' +
                '<button type="button" data-hq-decide="reject" data-id="' + htmlText(it.id) + '" style="flex:1;padding:8px;border:1px solid #c9d4ce;border-radius:8px;background:#fff;color:#8f2d35;font-weight:600">رفض</button>' +
                '</div></div>';
        });
        box.innerHTML = html;
        document.body.appendChild(box);
        box.addEventListener('click', function (e) {
            if (e.target.id === 'hq-recruit-x') { if (box.parentNode) box.parentNode.removeChild(box); return; }
            var b = e.target.closest('[data-hq-decide]');
            if (!b) return;
            b.disabled = true;
            hqFetch(API + '/decision', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ id: b.getAttribute('data-id'), decision: b.getAttribute('data-hq-decide') })
            }).then(function (r) { return r.json(); }).then(function (res) {
                if (!res.ok) throw new Error(res.error || 'failed');
                var card = b.closest('.hq-prop');
                if (card) card.style.opacity = '.45';
                chip(res.decision === 'approve' ? 'قبلت الاقتراح' : 'رفضت الاقتراح — ما غاديش يتعاود', 'ok');
            }).catch(function () { b.disabled = false; chip('تعذّر تسجيل القرار', 'bad'); });
        });
    }

    function loadProposals() {
        hqFetch(API + '/proposals').then(function (r) { return r.json(); }).then(function (d) {
            if (!d || !d.ok || !d.latest) return;
            var dec = d.decisions || {};
            var pending = (d.latest.items || []).filter(function (it) { return !dec[it.id]; });
            proposalsCard({ items: pending });
        }).catch(function () {});
    }

    /* ============================ الصوت ============================ */

    var rec = null, micPending = false, micStream = null, micRun = 0;
    var micIcon = '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:middle"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6"/></svg>';
    var stopIcon = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:middle"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';


    function micHelp(text) {
        var el = document.getElementById('hq-mic-help');
        if (el) el.remove();
        if (!text || !authed()) return;
        el = document.createElement('div');
        el.id = 'hq-mic-help';
        el.setAttribute('role', 'status');
        el.dir = 'rtl';
        var oldChip = document.getElementById('hq-ai-chip');
        if (oldChip) oldChip.remove();
        el.style.cssText = 'position:fixed;inset-inline:12px;bottom:70px;z-index:10001;padding:12px;background:#fff;color:#27352d;border:1px solid #0b5c3a;border-radius:12px;box-shadow:0 5px 15px #0002;font:15px/1.7 Cairo,system-ui,sans-serif';
        el.appendChild(document.createTextNode(text + ' '));
        var close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'سد';
        close.addEventListener('click', function () { el.remove(); });
        el.appendChild(close);
        document.body.appendChild(el);
    }

    function micError(err) {
        switch (err && err.name) {
            case 'NotAllowedError': case 'PermissionDeniedError': case 'SecurityError':
                return window.TadabburNative || window.__TDB_APP_VERSION
                    ? 'الميكرو مسدود. من إعدادات الهاتف ← التطبيقات ← مقر تدبر ← الأذونات ← الميكروفون ← السماح. من بعد عاود جرّب.'
                    : 'الميكرو مسدود. فـChrome، دوس على رمز إعدادات الموقع (أو 🔒) حدا العنوان ← الأذونات ← الميكروفون ← السماح. من بعد عاود جرّب.';
            case 'NotFoundError': case 'DevicesNotFoundError': return 'ما لقيناش ميكرو فهاد الجهاز. إلا كنت رابط سماعات، تأكد راه خدامين وعاود جرّب.';
            case 'NotReadableError': case 'TrackStartError': case 'AbortError': return 'الميكرو ما قدرش يبدا. سدّ أي تطبيق آخر كيسجّل بالصوت وعاود جرّب.';
            case 'NotSupportedError': return 'هاد المتصفح ما لقا حتى صيغة مدعومة للتسجيل. جرّب Chrome محدث، أو كتب التكليف.';
            default: return 'تعذّر التسجيل. تأكد من إذن الميكرو فإعدادات الجهاز وعاود جرّب، أو كتب التكليف.';
        }
    }

    function micButton() {
        if (document.getElementById('hq-mic')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'hq-mic';
        b.title = 'تكليف بالصوت (دارجة أو عربية)';
        b.setAttribute('aria-label', 'بدا تسجيل تكليف بالصوت');
        b.style.cssText = 'position:fixed;inset-inline-end:12px;bottom:12px;z-index:9999;width:52px;height:52px;' +
            'border-radius:50%;border:0;background:#0b5c3a;color:#fff;font-size:22px;line-height:52px;' +
            'box-shadow:0 6px 18px rgba(11,92,58,.35);cursor:pointer';
        b.innerHTML = micIcon;
        b.addEventListener('click', toggleRecording);
        document.body.appendChild(b);
        /* زر الميكرو فالشريط السفلي ديال الهاتف */
        if (!window.__hqMicDelegated) {
            window.__hqMicDelegated = true;
            document.addEventListener('click', function (ev) {
                var t = ev.target && ev.target.closest ? ev.target.closest('[data-hq-mic]') : null;
                if (!t) return;
                ev.preventDefault();
                toggleRecording();
            });
        }
    }

    function setField(attr, value) {
        var el = document.querySelector('[data-ndraft="' + attr + '"]');
        if (!el) return false;
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }

    function toggleRecording() {
        if (liveMeeting) { liveMeeting.send(); return; }
        if (authed() && /^#\/meeting(?:$|[/?])/.test(location.hash)) {
            var ended = document.getElementById('hq-live-room'); if (ended) ended.remove();
            var panel = document.getElementById('hq-meet'); if (panel) panel.remove();
            beginLiveMeeting(); return;
        }
        if (!authed() || micPending) return;
        var b = document.getElementById('hq-mic');
        if (rec && rec.state === 'recording') { rec.stop(); return; }
        micHelp('');
        if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
            micHelp('التسجيل ما متاحش هنا. حلّ المقر فـChrome محدث عبر HTTPS، أو كتب التكليف.');
            return;
        }
        var run = ++micRun;
        var chunks = [], timer = 0;
        micPending = true;
        b.disabled = true;
        var pending;
        try { pending = navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (err) { pending = Promise.reject(err); }
        function release() {
            clearTimeout(timer);
            if (run !== micRun) return;
            if (micStream) micStream.getTracks().forEach(function (t) { t.stop(); });
            micStream = null;
            rec = null;
            micPending = false;
            b.disabled = false;
            b.innerHTML = micIcon;
            b.style.background = '#0b5c3a';
            b.setAttribute('aria-label', 'بدا تسجيل تكليف بالصوت');
        }
        pending.then(function (stream) {
            if (!authed() || run !== micRun) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
            micStream = stream;
            var mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(function (type) {
                return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type);
            });
            rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
            var active = rec;
            active.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
            active.onerror = function (e) {
                release();
                if (run === micRun) { ++micRun; micHelp(micError(e.error)); }
            };
            active.onstop = function () {
                release();
                if (!authed() || run !== micRun) return;
                var blob = new Blob(chunks, { type: active.mimeType || (chunks[0] && chunks[0].type) || 'application/octet-stream' });
                if (blob.size < 800) { micHelp('التسجيل قصير بزاف. جرّب مرة أخرى.'); return; }
                micPending = true;
                b.disabled = true;
                chip('كنحوّل التسجيل لنص…', 'busy');
                hqFetch(API + '/transcribe?lang=ar', { method:'POST', headers:{ 'content-type':blob.type }, body:blob })
                    .then(function (r) { return r.json(); }).then(function (d) {
                        if (!authed() || run !== micRun) return;
                        var txt = d && d.ok && typeof d.text === 'string' ? d.text.trim() : '';
                        if (!txt) { micHelp('ما قدرناش نخرجو نص. جرّب التسجيل فبلاصة هادئة أو كتب التكليف.'); return; }
                        var okTitle = setField('title', txt.length > 90 ? txt.slice(0, 90) : txt);
                        if (okTitle && txt.length > 90) setField('brief', txt);
                        if (!okTitle) {
                            var t = document.querySelector('[data-draft="title"]');
                            if (t) { t.value = txt; t.dispatchEvent(new Event('input', { bubbles:true })); }
                            else { micHelp('النص المسجّل (راجعو ونسخو لخانة التكليف): ' + txt); return; }
                        }
                        chip('تسجل النص. راجعو ومن بعد أسند.', 'ok');
                    }).catch(function () {
                        if (run === micRun && authed()) micHelp('ما قدرناش نحوّلو الصوت دابا. تأكد من الإنترنت وعاود جرّب، أو كتب التكليف.');
                    }).finally(function () { if (run === micRun) { micPending = false; b.disabled = false; } });
            };
            active.start();
            micPending = false;
            b.disabled = false;
            b.innerHTML = stopIcon;
            b.style.background = '#8f2d35';
            b.setAttribute('aria-label', 'وقف التسجيل');
            timer = setTimeout(function () { if (active.state === 'recording') active.stop(); }, 60000);
            chip('كنسجّل… دوس باش تحبس.', 'busy');
        }).catch(function (err) {
            release();
            if (run === micRun && authed()) micHelp(micError(err));
        });
    }

    var nativeVoice = false, observedBridge = false;
    function arabicVoice() {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
        var voices = speechSynthesis.getVoices().filter(function (v) { return /^ar(?:[-_]|$)/i.test(v.lang); });
        return voices.find(function (v) { return /^ar[-_]ma$/i.test(v.lang); }) || voices[0] || null;
    }
    function voiceAvailable() {
        return window.TadabburNative || window.__TDB_APP_VERSION ? nativeVoice : !!arabicVoice();
    }
    function refreshVoice() {
        if (!authed()) return;
        var latest = document.getElementById('hq-speak');
        if (latest) latest.hidden = !voiceAvailable();
        document.querySelectorAll('[data-speak]').forEach(function (b) { b.hidden = !voiceAvailable(); });
        document.querySelectorAll('[data-voice-unavailable]').forEach(function (el) { el.hidden = voiceAvailable(); });
    }
    function setupVoice() {
        if (!authed()) return;
        if (window.TadabburNative && typeof TadabburNative.postMessage === 'function' && !observedBridge) {
            observedBridge = true;
            TadabburNative.onmessage = function (event) {
                if (typeof event.data !== 'string') return;
                var status = event.data;
                if (status === 'sequence-ready' || status === 'sequence-unavailable') nativeSequence = true;
                var signal = /^(done|error):(.+)$/.exec(status);
                if (signal && liveVoiceWait && signal[2] === liveVoiceWait.id) liveVoiceWait.finish(signal[1] === 'done');
                if (/^(sequence-)?(ready|unavailable)$/.test(status)) {
                    nativeVoice = status === 'ready' || status === 'sequence-ready';
                    refreshVoice();
                }
            };
            TadabburNative.postMessage(JSON.stringify({ action: 'status' }));
        }
        refreshVoice();
    }
    function speak(text) {
        if (liveMeeting) return;
        if (!authed() || !voiceAvailable()) return;
        if (window.TadabburNative && typeof TadabburNative.postMessage === 'function') {
            TadabburNative.postMessage(JSON.stringify({ action: 'speak', text: text.slice(0, 3800) }));
            return;
        }
        var voice = arabicVoice();
        if (!voice) return;
        if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
        var u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = 0.98;
        speechSynthesis.speak(u);
    }

    function lastDeliveryText() {
        var HQ = window.HQ;
        if (!HQ) return '';
        var list = HQ.assignments || [];
        for (var i = 0; i < list.length; i++) {
            var a = list[i];
            if (a.delivery && a.delivery.body) {
                return (a.title || '') + '.\n' + String(a.delivery.body).replace(/[#*_`>-]/g, ' ').slice(0, 1800);
            }
        }
        return '';
    }

    function speakButton() {
        if (document.getElementById('hq-speak')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'hq-speak';
        b.title = 'اسمع آخر تسليم';
        b.setAttribute('aria-label', b.title);
        b.hidden = !voiceAvailable();
        b.style.cssText = 'position:fixed;inset-inline-end:12px;bottom:72px;z-index:9999;width:52px;height:52px;' +
            'border-radius:50%;border:1px solid #1f3a5e;background:#0e1c30;color:#cfe0f6;display:grid;place-items:center;' +
            'box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer';
        b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
        b.addEventListener('click', function () {
            var t = lastDeliveryText();
            if (!t) { chip('ما كاين حتى تسليم نقراه', 'bad'); return; }
            speak(t);
        });
        document.body.appendChild(b);
    }

    /* ============================ اجتماع الوكلاء ============================ */

    /* اجتماع مباشر: دور للمدير، ثم دور للفريق. يبقى إذن الميكروفون مفتوحاً. */
    var liveMeeting = null, liveVoiceSerial = 0, liveVoiceWait = null, nativeSequence = false;

    function liveSpeakerReady() {
        return voiceAvailable() && (!(window.TadabburNative || window.__TDB_APP_VERSION) || nativeSequence);
    }

    function cancelLiveVoice() {
        if (liveVoiceWait) liveVoiceWait.finish(false);
        if (window.speechSynthesis) speechSynthesis.cancel();
        if (window.TadabburNative && typeof TadabburNative.postMessage === 'function') {
            TadabburNative.postMessage(JSON.stringify({ action: 'stop' }));
        }
    }

    function liveSay(text) {
        return new Promise(function (resolve) {
            var id = 'live-' + (++liveVoiceSerial);
            var wait = { id: id, finish: function (ok) {
                if (liveVoiceWait !== wait) return;
                clearTimeout(timeout);
                liveVoiceWait = null;
                resolve(ok);
            } };
            var timeout = setTimeout(function () { if (liveVoiceWait === wait) cancelLiveVoice(); }, 45000);
            liveVoiceWait = wait;
            try {
                if (window.TadabburNative && nativeSequence) {
                    TadabburNative.postMessage(JSON.stringify({action:'speak', id:id, text:text}));
                } else {
                    var voice = arabicVoice();
                    if (!voice) { wait.finish(false); return; }
                    var u = new SpeechSynthesisUtterance(text);
                    wait.utterance = u;
                    u.voice = voice;
                    u.lang = voice.lang;
                    u.onend = function () { wait.finish(true); };
                    u.onerror = function () { wait.finish(false); };
                    speechSynthesis.speak(u);
                }
            } catch (e) { wait.finish(false); }
        });
    }

    function beginLiveMeeting() {
        if (!authed() || liveMeeting) return;
        var staff = (window.HQ && window.HQ.staff || []).slice(0, 20);
        if (!staff.length) return;
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AudioCtx) {
            micHelp('الاجتماع الصوتي ما متاحش هنا. حلّ المقر فـChrome محدث أو استعمل الاجتماع المكتوب.'); return;
        }
        if (micPending || rec) { micHelp('حبس تسجيل التكليف قبل ما تبدا الاجتماع.'); return; }
        micHelp('');
        cancelLiveVoice();
        var box = document.createElement('section');
        box.dir = 'rtl';
        box.id = 'hq-live-room';
        box.setAttribute('aria-label', 'اجتماع مباشر');
        box.style.cssText = 'position:fixed;inset-inline:8px;bottom:8px;z-index:10002;max-height:83vh;max-height:83dvh;display:flex;flex-direction:column;background:#fff;color:#183327;border:1px solid #b7cec0;border-radius:16px;box-shadow:0 12px 38px #143c2533;padding:14px;font:14px/1.65 Cairo,system-ui,sans-serif';
        box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
            '<strong style="font-size:18px">اجتماع مباشر</strong><span style="color:#466256">' + staff.length + ' وكلاء</span></div>' +
            '<p id="hq-live-state" role="status" style="background:#eaf5ee;color:#124e31;border-radius:10px;padding:8px 10px;margin:9px 0;font-weight:700">كنطلب إذن الميكرو…</p>' +
            '<p id="hq-live-warning" hidden style="color:#654819;margin:0 0 7px"></p>' +
            '<div id="hq-live-review" hidden style="background:#fff8e8;border:1px solid #eddbb2;padding:8px;border-radius:8px;margin-bottom:8px">' +
            '<div id="hq-live-preview" style="overflow-wrap:anywhere"></div><small id="hq-live-low" hidden>التفريغ قصير؛ تأكّد منو إلا ما عطاش المعنى الصحيح.</small>' +
            '<textarea id="hq-live-edit" hidden maxlength="1600" rows="3" aria-label="صحح المداخلة" style="width:100%;box-sizing:border-box;font:inherit"></textarea>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"><button type="button" data-live="edit">صلّح</button>' +
            '<button type="button" data-live="raw" hidden>شوف الخام</button><button type="button" data-live="send" hidden>صيفط للوكلاء</button><button type="button" data-live="discard">ما تصيفطش</button></div><div id="hq-live-raw" hidden style="white-space:pre-wrap;overflow-wrap:anywhere;color:#60491e;margin-top:6px"></div></div>' +
            '<div id="hq-live-agents" role="group" aria-label="شكون كيهضر فهاد السؤال" style="display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 8px"></div>' +
            '<div id="hq-live-log" role="log" aria-label="نص المداخلات" style="min-height:85px;max-height:47vh;overflow:auto;padding-inline:2px"></div>' +
            '<div id="hq-live-type" style="display:flex;gap:6px;margin-top:8px">' +
            '<input id="hq-live-ask" type="text" maxlength="1600" placeholder="ولا كتب سؤالك هنا…" aria-label="اكتب سؤالك" ' +
            'style="flex:1;min-width:0;padding:10px;border:1px solid #1f3a5e;border-radius:10px;background:#0a1322;color:#e8f1ff;font:inherit">' +
            '<button type="button" data-live="ask">صيفط</button></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">' +
            '<button type="button" data-live="send-audio" disabled>وقف التسجيل وصيفط</button>' +
            '<button type="button" data-live="stop" disabled>قطع الوكيل</button>' +
            '<button type="button" data-live="replay" disabled>عاود آخر الردود</button>' +
            '<button type="button" data-live="end">سالي الاجتماع</button></div>';
        box.querySelectorAll('button').forEach(function (b) {
            b.style.cssText = 'border:1px solid #bad0c3;background:#f5faf6;color:#143f2a;border-radius:8px;padding:7px 10px;font:inherit;cursor:pointer;min-height:40px';
        });
        var style = document.createElement('style');
        style.textContent = '#hq-live-room button:disabled{opacity:.42;cursor:default}';
        box.appendChild(style);
        document.body.appendChild(box);
        var state = box.querySelector('#hq-live-state'), logPane = box.querySelector('#hq-live-log');
        var warn = box.querySelector('#hq-live-warning'), stopBtn = box.querySelector('[data-live=stop]');
        var replayBtn = box.querySelector('[data-live=replay]'), sendAudio=box.querySelector('[data-live=send-audio]');
        var review=box.querySelector('#hq-live-review'), input=box.querySelector('#hq-live-edit'), reviewTimer=0;
        var audio, stream, source, pcmNode, muted, parts=[], sampleCount=0, sentSpeech=false, phase='permission';
        var lastSpeech=0, firstSpeech=0, above=0, audioEpoch=0;
        function resetDraft(){ clearTimeout(reviewTimer); review.hidden=true; input.value=''; }
        var ended = false, last = [], recent = [], captured = 0, currentRequest = null;
        var picked = {};
        picked[staff[0].id] = true;
        if (staff[1]) picked[staff[1].id] = true;
        var chips = box.querySelector('#hq-live-agents');
        function paintChips() {
            chips.replaceChildren();
            staff.forEach(function (x) {
                var b = document.createElement('button');
                b.type = 'button';
                b.setAttribute('data-pick', x.id);
                b.setAttribute('aria-pressed', picked[x.id] ? 'true' : 'false');
                b.textContent = x.short || x.title;
                b.style.cssText = 'border-radius:999px;padding:5px 9px;font:600 12px Cairo,system-ui;cursor:pointer;' +
                    (picked[x.id] ? 'background:#0b5c3a;color:#fff;border:1px solid #0b5c3a' : 'background:#f3f8f4;color:#2b4a3a;border:1px solid #c9d8cd');
                chips.appendChild(b);
            });
            var n = Object.keys(picked).filter(function (k) { return picked[k]; }).length;
            chips.setAttribute('data-count', String(n));
        }
        paintChips();
        function chosen() {
            return staff.filter(function (x) { return picked[x.id]; }).map(function (x) { return x.id; }).slice(0, 3);
        }
        /* إلا سمّى المدير وكيل بالاسم، كنقدموه ونخليوه هو اللي كيجاوب */
        function targetByName(text) {
            var t = String(text || '');
            var hit = staff.filter(function (x) {
                var words = (x.short || '').replace(/^(مسؤول|مسؤولة)\s+/, '').split(/\s+/).filter(function (w) { return w.length > 2; });
                return words.some(function (w) { return t.indexOf(w) >= 0; });
            });
            if (!hit.length) return false;
            picked = {};
            hit.slice(0, 3).forEach(function (x) { picked[x.id] = true; });
            paintChips();
            return true;
        }
        function status(text) { state.textContent = text; }
        function notice(text) { warn.textContent = text; warn.hidden = !text; }
        function line(who, text) {
            var el = document.createElement('div');
            el.style.cssText = 'border-bottom:1px solid #dfece4;padding:7px 4px;overflow-wrap:anywhere';
            var h = document.createElement('b'); h.textContent = who;
            var t = document.createElement('div'); t.textContent = text;
            el.append(h,t); logPane.appendChild(el);
            while (logPane.children.length > 60) logPane.firstChild.remove();
            logPane.scrollTop = logPane.scrollHeight;
            return el;
        }
        function stop(close) {
            if (ended) return;
            ended = true; phase = 'ended'; ++audioEpoch;
            resetDraft();
            parts=[];
            if (currentRequest) currentRequest.abort();
            if (pcmNode) { pcmNode.onaudioprocess=null; pcmNode.disconnect(); }
            if (muted) muted.disconnect();
            if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
            if (source) source.disconnect();
            if (audio && audio.state !== 'closed') audio.close().catch(function () {});
            cancelLiveVoice();
            window.removeEventListener('pagehide', quit);
            document.removeEventListener('visibilitychange', hidden);
            liveMeeting = null;
            if (close === true) { box.remove(); return; }
            status('الاجتماع تسالى، والميكرو تسد.');
            stopBtn.disabled = replayBtn.disabled = sendAudio.disabled = true;
            box.querySelector('[data-live=end]').textContent = 'سدّ';
        }
        function quit() { stop(true); }
        function hidden() { if (document.hidden) stop(false); }
        liveMeeting = { stop:stop, send:function(){finishAudio(true);} };
        window.addEventListener('pagehide',quit);
        document.addEventListener('visibilitychange',hidden);

        function listen() {
            if (ended) return;
            resetDraft(); parts=[]; sampleCount=0;
            phase='listening'; above=firstSpeech=lastSpeech=0; sentSpeech=false;
            stream.getAudioTracks().forEach(function(t){t.enabled=true;});
            sendAudio.disabled=false;
            status('كنسمع… هضر وسكت، أو دوس «وقف التسجيل وصيفط».');
            replayBtn.disabled=!last.length||!liveSpeakerReady();
        }
        function toWav(blocks, total, rate) {
            var ratio=rate/16000, length=Math.floor(total/ratio);
            var raw=new Float32Array(total), off=0;
            blocks.forEach(function(b){raw.set(b,off);off+=b.length;});
            var buf=new ArrayBuffer(44+2*length), v=new DataView(buf);
            function str(i,s){for(var k=0;k<s.length;k++) v.setUint8(i+k,s.charCodeAt(k));}
            str(0,'RIFF'); v.setUint32(4,36+2*length,true); str(8,'WAVE'); str(12,'fmt ');
            v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,16000,true);
            v.setUint32(28,32000,true); v.setUint16(32,2,true); v.setUint16(34,16,true);
            str(36,'data'); v.setUint32(40,2*length,true);
            for(var i=0;i<length;i++) {
                var start=Math.floor(i*ratio), end=Math.max(start+1,Math.floor((i+1)*ratio)), sum=0;
                for(var j=start;j<end;j++) sum+=raw[j]||0;
                var x=Math.max(-1,Math.min(1,sum/(end-start)));
                v.setInt16(44+2*i,Math.round(x*(x<0?32768:32767)),true);
            }
            return new Blob([buf],{type:'audio/wav'});
        }
        function capture(event) {
            if (phase!=='listening') return;
            var inputBuffer=event.inputBuffer.getChannelData(0), block=new Float32Array(inputBuffer);
            var sum=0, now=performance.now(), rate=audio.sampleRate;
            for(var i=0;i<block.length;i++) sum+=block[i]*block[i];
            parts.push(block); sampleCount+=block.length;
            if(Math.sqrt(sum/block.length)>=0.014) {
                if(++above>=2){if(!sentSpeech){firstSpeech=now;status('كنسجّل… سكت أو دوس «وقف التسجيل وصيفط».');}sentSpeech=true;lastSpeech=now;}
            } else above=0;
            if(!sentSpeech) while(parts.length>1&&sampleCount-parts[0].length>rate*.65){sampleCount-=parts.shift().length;}
            if(sentSpeech&&(now-lastSpeech>=1200||now-firstSpeech>28000)) finishAudio(false);
        }
        function finishAudio(manual) {
            if(ended||phase!=='listening') return;
            if(sampleCount<(audio.sampleRate*.2)) { notice('هضر شوية قبل ما تصيفط.'); return; }
            phase='submitting'; sendAudio.disabled=true; status('كنحوّل كلامك لنص…');
            stream.getAudioTracks().forEach(function(t){t.enabled=false;});
            var wav=toWav(parts,sampleCount,audio.sampleRate); parts=[];sampleCount=0;
            submit(wav,manual);
        }
        function bounded(text, n) { return String(text || '').trim().slice(0,n); }
        function noVoiceNotice() { notice('الصوت العربي غير متوفر في هذا المتصفح، لذلك تبقى الردود مكتوبة. في التطبيق، ثبّت صوتاً عربياً من إعدادات تحويل النص إلى كلام في هاتفك.'); }
        async function play(items) {
            phase='speaking';
            var epoch=++audioEpoch;
            replayBtn.disabled=true; stopBtn.disabled=false;
            var done=true;
            for (var i=0;i<items.length && !ended && epoch===audioEpoch;i++) {
                var x=items[i];
                status('كيهضر دابا: ' + x.who);
                if (x.el && logPane.contains(x.el)) {
                    logPane.scrollTop += x.el.getBoundingClientRect().top - logPane.getBoundingClientRect().top - 8;
                }
                if (!(await liveSay(x.who + '. ' + x.text))) { done=false; break; }
            }
            if (ended || epoch!==audioEpoch) return;
            stopBtn.disabled=true;
            if (!done) notice('تعذّر تشغيل الصوت العربي. الردود باقية فالمحضر، وتقدر تعاود المحاولة.');
            listen();
        }
        async function submit(blob,manual) {
            if (blob.size<800) { listen(); return; }
            var timeout;
            try {
                var request=new AbortController(); currentRequest=request;
                timeout=setTimeout(function () { request.abort(); },60000);
                var rx=await hqFetch(API+'/transcribe?lang=ar&mode=darija',{method:'POST',body:blob,signal:request.signal});
                var tr=await rx.json();
                if (ended) return;
                if (!rx.ok||!tr.ok) throw Error('asr');
                var text=bounded(tr.text,1600);
                if (!text) { notice('ما تفهماتش هاد المداخلة. هضر بشوية وعاود.'); listen(); return; }
                notice(''); showDraft(text,bounded(tr.raw,1600),manual);
            } catch (e) {
                if (!ended) { notice('ما قدرتش نصيفط المداخلة: التفريغ ما خدمش. عاود جرّب.'); listen(); }
            } finally { clearTimeout(timeout); if(currentRequest===request) currentRequest=null; }
        }
        function showDraft(text,raw,manual) {
            phase='preview'; review.hidden=false;
            var rawPane=box.querySelector('#hq-live-raw');rawPane.hidden=true;rawPane.textContent=raw ? 'التفريغ الخام: '+raw : '';
            box.querySelector('[data-live=raw]').hidden=!raw;box.querySelector('[data-live=raw]').textContent='شوف الخام';
            input.hidden=true; input.value=text;
            box.querySelector('[data-live=edit]').hidden=false;
            box.querySelector('[data-live=send]').hidden=true;
            box.querySelector('#hq-live-preview').textContent=text;
            box.querySelector('#hq-live-preview').hidden=false;
            box.querySelector('#hq-live-low').hidden=text.length>=14 && text.split(/\s+/).length>=3;
            replayBtn.disabled=true;
            if(manual){sendDraft();return;}
            status('الإرسال تلقائياً فـ3 ثواني. دوس «صلّح» إلا بغيتي تعدّل النص.');
            reviewTimer=setTimeout(function(){if(phase==='preview')sendDraft();},3000);
        }
        async function sendDraft() {
            if(ended||(phase!=='preview'&&phase!=='editing'))return;
            var text=bounded(input.value,1600);
            if(!text){status('كتب المداخلة، أو دوس «ما تصيفطش».');return;}
            phase='thinking'; resetDraft(); line('مداخلتك',text); status('كنصيفط المداخلة…');
            var request=new AbortController();currentRequest=request;
            var timeout=setTimeout(function(){request.abort();},60000);
            try {
                targetByName(text);
                var ids=chosen();
                if(!ids.length){notice('اختار وكيل واحد على الأقل.');listen();return;}
                ++captured;
                var sending=setTimeout(function(){if(!ended&&phase==='thinking')status('الوكلاء كيفكّرو…');},700);
                var r=await hqFetch(API+'/turn',{method:'POST',headers:{'content-type':'application/json'},signal:request.signal,body:JSON.stringify({
                    agentIds:ids, question:text, history:recent
                })});
                var answer=await r.json();
                if (ended) return;
                if (!r.ok||!answer.ok||!Array.isArray(answer.replies)) {
                    notice((answer&&answer.message)?bounded(answer.message,200):'ما قدرناش نجيبو جواب من الوكلاء دابا. عاود جرّب.');
                    listen(); return;
                }
                last=answer.replies.filter(function(x){return !x.error&&x.text;}).map(function(x){
                    return {who:bounded(x.agentTitle,100)||'وكيل',text:bounded(x.text,600)};
                });
                last.forEach(function(x){x.el=line(x.who,x.text);});
                recent.push('المدير: '+text+'\n'+last.map(function(x){return x.who+': '+x.text.slice(0,90);}).join('\n'));
                recent=recent.slice(-3);
                if (!last.length) { notice('حتى وكيل ما قدر يجاوب هاد المرة. جرّب مرة أخرى.'); listen(); }
                else if (!liveSpeakerReady()) { noVoiceNotice(); listen(); }
                else { play(last); }
            } catch (e) {
                if (!ended) { notice('ما قدرتش نصيفط المداخلة أو نجيب الردود. عاود جرّب.'); listen(); }
            } finally { clearTimeout(timeout); clearTimeout(sending); if(currentRequest===request)currentRequest=null; }
        }
        box.addEventListener('click',function(e){
            var pickEl = e.target.closest && e.target.closest('[data-pick]');
            if (pickEl) {
                var pid = pickEl.getAttribute('data-pick');
                if (picked[pid] && Object.keys(picked).filter(function (k) { return picked[k]; }).length === 1) return;
                picked[pid] = !picked[pid];
                if (Object.keys(picked).filter(function (k) { return picked[k]; }).length > 3) {
                    picked[pid] = false;
                    notice('ثلاثة وكلاء كافيين فالسؤال الواحد. حيّد واحد قبل ما تزيد.');
                } else notice('');
                paintChips();
                return;
            }
            var action=e.target.getAttribute('data-live');
            if ((action==='edit'||action==='raw')&&phase==='preview') {
                clearTimeout(reviewTimer); phase='editing';input.hidden=false;
                box.querySelector('#hq-live-preview').hidden=true;box.querySelector('[data-live=edit]').hidden=true;
                box.querySelector('[data-live=send]').hidden=false;
                status('الإرسال موقوف. صلّح النص ومن بعد دوس «صيفط للوكلاء».');input.focus();
            }
            if (action==='raw'&&phase==='editing') {
                var rawPane=box.querySelector('#hq-live-raw');rawPane.hidden=!rawPane.hidden;
                e.target.textContent=rawPane.hidden?'شوف الخام':'خبّي الخام';
            }
            if (action==='ask') {
                var askEl = box.querySelector('#hq-live-ask');
                var q = bounded(askEl.value, 1600);
                if (!q) { notice('كتب سؤالك الأول.'); return; }
                if (!chosen().length) { notice('اختار وكيل واحد على الأقل من الشرائح.'); return; }
                askEl.value = '';
                phase = 'editing';
                input.value = q;
                sendDraft();
                return;
            }
            if (action==='send-audio') finishAudio(true);
            if (action==='send') sendDraft();
            if (action==='discard'&&(phase==='editing'||phase==='preview')) listen();
            if (action==='end') { if (ended) box.remove(); else stop(false); }
            if (action==='stop' && phase==='speaking') {
                ++audioEpoch; cancelLiveVoice(); stopBtn.disabled=true; listen();
            }
            if (action==='replay' && phase==='listening' && last.length && liveSpeakerReady()) {
                phase='replaying';parts=[];sampleCount=0;sendAudio.disabled=true;
                stream.getAudioTracks().forEach(function(t) { t.enabled=false; });
                play(last);
            }
        });
        try {
            audio=new AudioCtx();
            audio.resume().catch(function(){});
            navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(function(s){
                if (ended||!authed()) { s.getTracks().forEach(function(t){t.stop();}); return; }
                stream=s;
                if (audio.state === 'suspended') audio.resume().catch(function(){});
                source=audio.createMediaStreamSource(s); pcmNode=audio.createScriptProcessor(2048,1,1);
                muted=audio.createGain();muted.gain.value=0;pcmNode.onaudioprocess=capture;
                source.connect(pcmNode);pcmNode.connect(muted);muted.connect(audio.destination);
                s.getAudioTracks().forEach(function(t){t.addEventListener('ended',function(){if(!ended){notice('الميكرو تقطع. عاود حلّ الاجتماع.');stop(false);}});});
                if (!liveSpeakerReady()) noVoiceNotice();
                listen();
            }).catch(function(e){if(!ended){notice(micError(e));stop(false);}});
        } catch (e) { notice(micError(e)); stop(false); }
    }

    function meetingPanel() {
        var old = document.getElementById('hq-meet');
        if (old) { old.parentNode.removeChild(old); return; }
        var HQ = window.HQ;
        var staff = (HQ && HQ.staff) || [];
        var box = document.createElement('div');
        box.id = 'hq-meet';
        box.style.cssText = 'position:fixed;inset-inline:8px;bottom:56px;z-index:9998;max-height:70vh;overflow:auto;' +
            'background:#fff;border:1px solid #d7e3dc;border-radius:14px;box-shadow:0 10px 30px rgba(11,92,58,.18);' +
            'font:14px/1.6 system-ui,sans-serif;color:#1d2b25;padding:12px;direction:rtl';
        var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<strong style="color:#0b5c3a">اجتماع الوكلاء</strong>' +
            '<button type="button" id="hq-meet-x" style="border:0;background:none;font-size:18px;color:#6b7a72">×</button></div>' +
            '<button type="button" id="hq-meet-live" style="width:100%;margin-bottom:10px;padding:10px;border:1px solid #0b5c3a;border-radius:9px;background:#eaf5ee;color:#0b5c3a;font:inherit;font-weight:700">بدا اجتماع مباشر بالصوت</button>' +
            '<p style="margin:0 0 10px;color:#466256;font-size:13px">فالمباشر، الصوت كيمشي لخدمة التفريغ ملي تسكت، ونصّ المداخلات كيدخل فمحضر الاجتماع.</p>' +
            '<input id="hq-meet-title" placeholder="موضوع الاجتماع" style="width:100%;padding:8px;border:1px solid #c9d4ce;border-radius:8px;margin-bottom:8px;font:inherit">' +
            '<textarea id="hq-meet-brief" placeholder="التفاصيل (اختياري)" rows="2" style="width:100%;padding:8px;border:1px solid #c9d4ce;border-radius:8px;margin-bottom:8px;font:inherit"></textarea>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">';
        staff.forEach(function (s) {
            html += '<label style="display:flex;align-items:center;gap:4px;border:1px solid #e6ede9;border-radius:8px;padding:4px 6px;font-size:13px">' +
                '<input type="checkbox" class="hq-meet-agent" value="' + s.id + '" checked>' + (s.short || s.title) + '</label>';
        });
        html += '</div><button type="button" id="hq-meet-go" style="width:100%;padding:10px;border:0;border-radius:8px;background:#0b5c3a;color:#fff;font-weight:700">عيّط للجميع</button>' +
            '<div id="hq-meet-out" style="margin-top:10px"></div>';
        box.innerHTML = html;
        document.body.appendChild(box);

        box.addEventListener('click', function (e) {
            if (e.target.id === 'hq-meet-x') { if (box.parentNode) box.parentNode.removeChild(box); return; }
            if (e.target.id === 'hq-meet-live') {
                var finished = document.getElementById('hq-live-room');
                if (finished && !liveMeeting) finished.remove();
                box.remove();
                beginLiveMeeting();
                return;
            }
            if (e.target.id !== 'hq-meet-go') return;
            var ids = [];
            box.querySelectorAll('.hq-meet-agent').forEach(function (c) { if (c.checked) ids.push(c.value); });
            var title = box.querySelector('#hq-meet-title').value.trim();
            var brief = box.querySelector('#hq-meet-brief').value.trim();
            if (!title) { chip('اكتب موضوع الاجتماع', 'bad'); return; }
            if (!ids.length) { chip('ختار وكيل واحد على الأقل', 'bad'); return; }
            e.target.disabled = true;
            chip('الاجتماع جاري: ' + ids.length + ' وكلاء…', 'busy');
            hqFetch(API + '/meeting', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ agentIds: ids, title: title, brief: brief })
            }).then(function (r) { return r.json(); }).then(function (d) {
                if (!d || !d.ok) throw new Error((d && d.error) || 'failed');
                var out = box.querySelector('#hq-meet-out');
                var m = d.meeting;
                out.innerHTML = '<div style="font-weight:700;color:#0b5c3a;margin-bottom:6px">محضر الاجتماع — ' +
                    m.results.filter(function (x) { return !x.error; }).length + '/' + m.results.length + ' ردّوا</div>' +
                    m.results.map(function (x) {
                        return '<div class="hq-min" style="border:1px solid #e6ede9;border-radius:10px;padding:8px;margin-bottom:6px">' +
                            '<div style="font-weight:700">' + htmlText(x.agentTitle) + '</div>' +
                            '<div>' + htmlText((x.error ? ('خطأ: ' + x.error) : (x.delivery || ''))) + '</div>' +
                            (x.body ? '<details><summary style="cursor:pointer;color:#0b5c3a;font-size:13px">التفصيل</summary>' +
                                '<pre style="white-space:pre-wrap;font:13px/1.6 system-ui;margin:6px 0 0">' + htmlText(x.body) + '</pre></details>' : '') +
                            (x.error || !(x.body || x.delivery) ? '' : '<button type="button" hidden data-speak="' + htmlText(x.agent) + '" style="margin-top:6px;padding:6px 10px;border:1px solid #c9d4ce;border-radius:8px;background:#fff;color:#0b5c3a">🔊 اسمع</button>') +
                            '</div>';
                    }).join('') + '<p data-voice-unavailable>القراءة بالصوت ما متوفراش دابا. المحضر باقي مقروء هنا.</p>';
                refreshVoice();
                out.addEventListener('click', function (ev) {
                    var b2 = ev.target.closest('[data-speak]');
                    if (!b2) return;
                    var id = b2.getAttribute('data-speak');
                    var r = m.results.filter(function (x) { return x.agent === id; })[0];
                    if (r) speak((r.agentTitle || '') + '.\n' + String(r.body || r.delivery || '').slice(0, 1800));
                });
                e.target.disabled = false;
                chip('الاجتماع سالا — ' + m.results.length + ' مداخلة', 'ok');
                if (window.HQ) { window.HQ.record('اجتماع: ' + title + ' (' + m.results.length + ' وكلاء)'); window.HQ.persist(); window.HQ.render(); }
            }).catch(function (err) {
                e.target.disabled = false;
                chip('تعذّر الاجتماع: ' + ((err && err.message) || err), 'bad');
            });
        });
    }

    function meetingButton() {
        if (document.getElementById('hq-meet-btn')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'hq-meet-btn';
        b.title = 'اجتماع الوكلاء';
        b.style.cssText = 'position:fixed;inset-inline-end:12px;bottom:132px;z-index:9999;width:52px;height:52px;' +
            'border-radius:50%;border:1px solid #1f3a5e;background:#0e1c30;color:#cfe0f6;display:grid;place-items:center;' +
            'box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer';
        b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 19.5a4.6 4.6 0 0 1 5-4.3"/></svg>';
        b.addEventListener('click', meetingPanel);
        document.body.appendChild(b);
        /* مدخل للاجتماع من صفحة الاجتماعات (مهم على الهاتف فين كيتخبى الزر العائم) */
        window.HQMeet = { panel: meetingPanel, live: beginLiveMeeting };

    /* ============================ تنفيذ على الكود ============================
       كل شي كيتقرا من KV (/code-tasks). بلا GitHub token الواجهة كتقول «ما قدرتش ننفذ». */
    function codePanel() {
        if (!authed()) return;
        var old = document.getElementById('hq-code');
        if (old) { old.remove(); return; }
        var staff = (window.HQ && window.HQ.staff) || [];
        var box = document.createElement('dialog');
        box.id = 'hq-code';
        box.dir = 'rtl';
        box.style.cssText = 'width:min(94vw,620px);max-height:88dvh;overflow:auto;padding:16px;border:1px solid #1f3a5e;border-radius:16px;background:#0b1424;color:#dbe7f8;font:14px/1.65 Cairo,system-ui;box-sizing:border-box';
        box.innerHTML =
            '<header style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
            '<strong style="font-size:18px;color:#eaf3ff">تنفيذ على الكود</strong>' +
            '<button type="button" class="btn secondary" data-code="close">سدّ</button></header>' +
            '<p class="muted" style="margin:6px 0 10px;color:#9fb6d2">الوكيل كيقرا الملفات من GitHub، كيكتب التعديل على فرع جديد <code dir="ltr">agent/&lt;id&gt;/&lt;taskId&gt;</code>، وكيحل Pull Request. main عمرو ما كيتبدل من هنا. الحد: 3 ملفات و400 سطر.</p>' +
            '<label class="field" style="display:block;margin-bottom:8px"><span style="color:#8ba0bd">الوكيل</span>' +
            '<select data-code="agent" style="width:100%;padding:10px;border-radius:10px;border:1px solid #1f3a5e;background:#0a1322;color:#e8f1ff;font:inherit">' +
            staff.map(function (s) { return '<option value="' + htmlText(s.id) + '">' + htmlText(s.short || s.name || s.id) + '</option>'; }).join('') +
            '</select></label>' +
            '<label class="field" style="display:block;margin-bottom:8px"><span style="color:#8ba0bd">التكليف</span>' +
            '<input data-code="title" maxlength="250" placeholder="مثال: زيد توثيق قصير لمسار التنفيذ" style="width:100%;padding:10px;border-radius:10px;border:1px solid #1f3a5e;background:#0a1322;color:#e8f1ff;font:inherit"></label>' +
            '<label class="field" style="display:block;margin-bottom:10px"><span style="color:#8ba0bd">التفاصيل (اختياري)</span>' +
            '<textarea data-code="brief" rows="3" maxlength="4000" style="width:100%;padding:10px;border-radius:10px;border:1px solid #1f3a5e;background:#0a1322;color:#e8f1ff;font:inherit"></textarea></label>' +
            '<button type="button" class="btn" data-code="go" style="width:100%;min-height:48px">نفّذ على فرع جديد</button>' +
            '<div data-code="status" role="status" style="margin:10px 0;color:#9fb6d2"></div>' +
            '<h4 style="margin:14px 0 8px;color:#eaf3ff;font-size:15px">آخر التكليفات المسجّلة</h4>' +
            '<div data-code="list" style="color:#cfe0f6"></div>';
        document.body.appendChild(box);
        box.showModal();
        var statusEl = box.querySelector('[data-code=status]'), listEl = box.querySelector('[data-code=list]');
        function itemHTML(x) {
            var open = x.status === 'pr_open';
            return '<div class="code-card" style="border:1px solid #1f3a5e;border-radius:12px;padding:10px;margin-bottom:8px;background:#0a1322">' +
                '<b style="color:#eaf3ff;display:block">' + htmlText(x.agentTitle || x.agent) + ' — ' + htmlText(x.title) + '</b>' +
                '<div style="color:#9fb6d2;font-size:12.5px" dir="ltr">' + htmlText(x.branch) + '</div>' +
                '<div style="color:#9fb6d2;font-size:12.5px">' + (x.files || []).map(function (f) { return htmlText(f.path) + ' (+' + f.changed + ')'; }).join('، ') + ' · ' + (x.lines || 0) + ' سطر</div>' +
                (x.prUrl ? '<a href="' + htmlText(x.prUrl) + '" target="_blank" rel="noopener" style="color:#7ee2b0;font-weight:700">PR #' + htmlText(String(x.pr)) + '</a>' : '') +
                '<span style="color:#8ba0bd;font-size:12px"> · ' + htmlText(String(x.at || '').slice(0, 16).replace('T', ' ')) + '</span>' +
                '</div>';
        }
        async function loadList() {
            listEl.innerHTML = '<span class="muted" style="color:#8ba0bd">كنجيب من KV…</span>';
            try {
                var r = await hqFetch(API + '/code-tasks');
                var j = await r.json();
                if (!r.ok || !j.ok) throw new Error('list');
                listEl.innerHTML = (j.items && j.items.length) ? j.items.map(itemHTML).join('') : '<span class="muted" style="color:#8ba0bd">ما كاين حتى تكليف مسجّل حتى دابا.</span>';
            } catch (e) {
                listEl.innerHTML = '<span style="color:#fbbf24">ما قدرتش نجيب السجل من الخادم.</span>';
            }
        }
        box.addEventListener('click', async function (ev) {
            var t = ev.target.closest ? ev.target.closest('[data-code]') : null;
            if (!t) return;
            var act = t.getAttribute('data-code');
            if (act === 'close') { box.close(); box.remove(); return; }
            if (act !== 'go') return;
            var agent = box.querySelector('[data-code=agent]').value;
            var title = box.querySelector('[data-code=title]').value.trim();
            var brief = box.querySelector('[data-code=brief]').value.trim();
            if (title.length < 3) { statusEl.textContent = 'كتب عنوان التكليف (3 حروف على الأقل).'; return; }
            t.disabled = true;
            statusEl.textContent = 'كنصيفط للوكيل… (الموديل، الفرع، والـPR)';
            try {
                var r = await hqFetch(API + '/code-task', {
                    method: 'POST', headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ agent: agent, title: title, brief: brief })
                });
                var j = await r.json();
                if (!r.ok || !j.ok) {
                    statusEl.innerHTML = '<span style="color:#fbbf24">ما قدرتش ننفذ: ' + htmlText(j.message || j.error || 'خطأ') + '</span>';
                } else {
                    statusEl.innerHTML = '<span style="color:#7ee2b0">تحل PR #' + htmlText(String(j.task.pr)) + ' على الفرع <code dir="ltr">' + htmlText(j.task.branch) + '</code> — ' + htmlText(String(j.task.lines)) + ' سطر.</span>';
                    box.querySelector('[data-code=title]').value = '';
                    box.querySelector('[data-code=brief]').value = '';
                    loadList();
                }
            } catch (e) {
                statusEl.innerHTML = '<span style="color:#fbbf24">ما قدرتش ننفذ: الخادم ما تجاوبش.</span>';
            } finally { t.disabled = false; }
        });
        loadList();
    }
    window.HQCode = { open: codePanel };


    }

    /* ------------------------------------------------------------------ تشغيل */

    var uiOn = false;

    function openChat(initialId) {
        if (!authed() || document.getElementById('hq-agent-chat') || liveMeeting) return;
        var staff=window.HQ.staff;
        var box=document.createElement('dialog'); box.id='hq-agent-chat'; box.dir='rtl';
        box.style.cssText='width:min(92vw,540px);max-height:85dvh;padding:16px;border:1px solid #a7c8b4;border-radius:16px;color:#193b2b;background:#fff;font:14px/1.65 Cairo,system-ui;box-sizing:border-box';
        box.innerHTML='<header style="display:flex;align-items:center;justify-content:space-between"><strong style="font-size:19px">حوار مع وكيل</strong><button type="button" class="btn secondary" data-close-chat>سدّ</button></header><label class="field"><span>اختار الوكيل</span><select aria-label="الوكيل"></select></label><div role="log" aria-label="الحوار" style="height:34dvh;overflow:auto;background:#f3f8f4;padding:9px;border-radius:10px"></div><form><label class="field"><span>مداخلتك</span><textarea required rows="2" maxlength="1600" placeholder="ناقش فكرة أو تابع الطلب السابق"></textarea></label><button class="btn" type="submit">صيفط للوكيل</button><p role="status" style="margin:5px 0 0"></p></form>';
        var sel=box.querySelector('select'), log=box.querySelector('[role=log]'), msg=box.querySelector('textarea'), status=box.querySelector('[role=status]'), send=box.querySelector('[type=submit]');
        staff.forEach(function(s){var o=document.createElement('option');o.value=s.id;o.textContent=s.title;sel.appendChild(o);});
        var want=initialId&&staff.some(function(s){return s.id===initialId;})?initialId:'s4';
        sel.value=want;
        var epoch=0, drafts=Object.create(null);
        function paint(thread) {
            log.replaceChildren();
            if(!thread.length){log.textContent='هاد الحوار مازال ما بداش.';return;}
            thread.forEach(function(t){var el=document.createElement('div'), title=document.createElement('strong'),txt=document.createElement('div');
                el.style.cssText='background:#fff;border-radius:9px;margin:0 0 7px;padding:7px 10px;overflow-wrap:anywhere;white-space:pre-wrap';
                title.textContent=t.role==='user'?'نتا':'الوكيل';txt.textContent=t.text;el.append(title,txt);log.appendChild(el);});
            log.scrollTop=log.scrollHeight;
        }
        async function request(method,text) {
            var k=++epoch, id=sel.value;send.disabled=sel.disabled=true;
            status.textContent=method==='POST'?'الوكيل كيفكّر…':'كنحمّل الحوار…';
            try {
                var options=method==='POST'?{method:method,headers:{'content-type':'application/json'},body:JSON.stringify({agent:id,text:text}),signal:AbortSignal.timeout(55000)}:{};
                var res=await hqFetch(API+'/chat?agent='+encodeURIComponent(id),options), data=await res.json();
                if(!res.ok||!data.ok||!Array.isArray(data.thread))throw Error(res.status===401?'login_required':'chat');
                if(k!==epoch||!box.isConnected||!authed())return;
                paint(data.thread);status.textContent='الحوار محفوظ.';
                if(method==='POST'){delete drafts[id];msg.value='';}
            } catch(e){if(k===epoch)status.textContent=e.message==='login_required'?'جلسة الدخول سالات. خرج ودخل من جديد.':'ما قدرناش نكمّلو الحوار دابا. النص بقى فالخانة، عاود جرّب.';}
            finally {if(k===epoch){send.disabled=sel.disabled=false;}}
        }
        msg.addEventListener('input',function(){drafts[sel.value]=msg.value;});
        sel.addEventListener('change',function(){msg.value=drafts[sel.value]||'';paint([]);request('GET');});
        box.querySelector('form').addEventListener('submit',function(e){e.preventDefault();if(!send.disabled&&msg.value.trim())request('POST',msg.value.trim());});
        box.querySelector('[data-close-chat]').addEventListener('click',function(){box.close();});
        box.addEventListener('close',function(){++epoch;box.remove();});
        document.body.appendChild(box);box.showModal();request('GET');
    }

    window.HQChat = { open: function (id) { openChat(id); } };
    document.addEventListener('click',function(e){if(e.target.closest('[data-hq-chat]'))openChat();});

    /* ------------------------------------------------ وكلاء مقترحون ومقبولون */

    var hydrated = false;
    function hydrateAgents() {
        if (hydrated || !authed() || !window.HQ) return;
        hydrated = true;
        hqFetch(API + '/agents').then(function (r) { return r.json(); }).then(function (d) {
            if (!d || !d.ok || !Array.isArray(d.extra)) return;
            var added = false;
            d.extra.forEach(function (x) {
                if (!x || !x.id || !window.HQ.addAgent) return;
                if (window.HQ.staff.some(function (s) { return s.id === x.id; })) return;
                if (window.HQ.addAgent(x)) added = true;
            });
            if (added) chip('تنزاد وكيل جديد للمقر', 'ok');
        }).catch(function () { hydrated = false; });
    }

    function agentPropsPanel() {
        if (!authed()) return;
        var old = document.getElementById('hq-props');
        if (old) { old.remove(); return; }
        var box = document.createElement('dialog');
        box.id = 'hq-props';
        box.dir = 'rtl';
        box.style.cssText = 'width:min(94vw,560px);max-height:86dvh;overflow:auto;padding:16px;border:1px solid #1f3a5e;border-radius:16px;font:14px/1.65 Cairo,system-ui;box-sizing:border-box';
        box.innerHTML = '<header style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
            '<strong style="font-size:18px">اقتراحات وكلاء جديدة</strong>' +
            '<button type="button" class="btn secondary" data-props="close">سدّ</button></header>' +
            '<p class="muted" style="margin:6px 0 10px">وكيل الاقتراحات كيقترح مناصب ناقصة بمهامها. حتى واحد ما كيتزاد للمقر إلا إلا قبلتيه.</p>' +
            '<button type="button" class="btn" data-props="gen">اقترح دابا</button>' +
            '<div role="status" style="margin:8px 0;color:#8ba0bd"></div>' +
            '<div data-props="list"></div>';
        document.body.appendChild(box);
        box.showModal();
        var list = box.querySelector('[data-props=list]'), status = box.querySelector('[role=status]');
        function itemHTML(x) {
            return '<div class="prop-card" style="border:1px solid #1f3a5e;border-radius:12px;padding:10px;margin-bottom:8px;background:#0a1322">' +
                '<b style="color:#eaf3ff;display:block">' + htmlText(x.title) + '</b>' +
                (x.why ? '<div style="color:#9fb6d2;font-size:13px">' + htmlText(x.why) + '</div>' : '') +
                (x.tasks && x.tasks.length ? '<ul style="margin:6px 0;padding-inline-start:18px;color:#cfe0f6">' + x.tasks.map(function (t) { return '<li>' + htmlText(t) + '</li>'; }).join('') + '</ul>' : '') +
                '<div style="display:flex;gap:8px;margin-top:6px">' +
                '<button type="button" class="btn" data-decide="approve" data-id="' + htmlText(x.id) + '">وافق وزيدو</button>' +
                '<button type="button" class="btn secondary" data-decide="reject" data-id="' + htmlText(x.id) + '">رفض</button>' +
                '</div></div>';
        }
        function load(items) {
            list.innerHTML = items.map(itemHTML).join('') || '<p class="muted">ما كاين حتى اقتراح دابا.</p>';
        }
        box.addEventListener('click', function (e) {
            var t = e.target;
            if (t.getAttribute('data-props') === 'close') { box.close(); return; }
            if (t.getAttribute('data-props') === 'gen') {
                t.disabled = true; status.textContent = 'وكيل الاقتراحات كيكتب…';
                hqFetch(API + '/agent-proposals', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
                    .then(function (r) { return r.json(); })
                    .then(function (d) {
                        t.disabled = false;
                        if (!d || !d.ok || !Array.isArray(d.items)) { status.textContent = 'ما قدرش يقترح دابا. عاود جرّب.'; return; }
                        status.textContent = 'ها ' + d.items.length + ' اقتراحات. راجعهم وقرر.';
                        load(d.items);
                    }).catch(function () { t.disabled = false; status.textContent = 'ما وصلش الاقتراح. عاود.'; });
                return;
            }
            var dec = t.getAttribute('data-decide');
            if (!dec) return;
            t.disabled = true;
            hqFetch(API + '/agent-decision', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: t.getAttribute('data-id'), decision: dec }) })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (!d || !d.ok) { status.textContent = 'ما تسجلش القرار. عاود.'; t.disabled = false; return; }
                    status.textContent = dec === 'approve' ? ('تنزاد: ' + d.title + ' — كيبان دابا فالمقر') : ('ترفض: ' + d.title);
                    if (dec === 'approve' && d.added) {
                        hqFetch(API + '/agents').then(function (r) { return r.json(); }).then(function (g) {
                            (g.extra || []).forEach(function (x) {
                                if (window.HQ && window.HQ.addAgent && !window.HQ.staff.some(function (s) { return s.id === x.id; })) window.HQ.addAgent(x);
                            });
                        }).catch(function () {});
                    }
                    var card = t.closest('.prop-card');
                    if (card) card.style.opacity = '.55';
                }).catch(function () { t.disabled = false; status.textContent = 'ما وصلش القرار. عاود.'; });
        });
        box.addEventListener('close', function () { box.remove(); });
    }
    window.HQProps = { open: agentPropsPanel };

    function mountUI() {
        if (uiOn || !authed()) return;
        uiOn = true;
        micButton();
        speakButton();
        setupVoice();
        meetingButton();
        setTimeout(loadProposals, 800);
    }

    function unmountUI() {
        if (!uiOn) return;
        uiOn = false;
        if (liveMeeting) liveMeeting.stop(true);
        ++micRun;
        if (rec && rec.state !== 'inactive') rec.stop();
        if (micStream) micStream.getTracks().forEach(function (t) { t.stop(); });
        rec = micStream = null;
        micPending = false;
        if (window.speechSynthesis) speechSynthesis.cancel();
        if (window.TadabburNative && typeof TadabburNative.postMessage === 'function') TadabburNative.postMessage(JSON.stringify({ action: 'stop' }));
        ['hq-agent-chat', 'hq-live-room', 'hq-mic-help', 'hq-mic', 'hq-speak', 'hq-meet-btn', 'hq-meet', 'hq-recruit', 'hq-ai-chip'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el && el.parentNode) el.parentNode.removeChild(el);
        });
    }

    function apply() {
        if (authed()) mountUI(); else unmountUI();
    }

    function boot() {
        if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', refreshVoice);
        setInterval(tick, TICK);
        apply();
        try {
            new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        } catch (e) {
            setInterval(apply, 1500);
        }
        var tries = 0;
        var t = setInterval(function () { apply(); if (++tries > 40 || uiOn) clearInterval(t); }, 500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();

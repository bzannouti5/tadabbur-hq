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

    function stamp() { return new Date().toISOString(); }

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

    function tick() {
        if (!authed()) return;
        var HQ = window.HQ;
        if (!HQ || busy) return;
        var list = HQ.assignments || [];
        var a = null;
        for (var i = 0; i < list.length; i++) {
            var x = list[i];
            if (x.status !== 'assigned') continue;
            if (x.ai && (x.ai.state === 'running' || x.ai.state === 'done' || x.ai.state === 'error')) continue;
            a = x;
            break;
        }
        if (!a) return;

        busy = true;
        a.ai = { state: 'running', at: stamp() };
        a.status = 'in_progress';
        a.history.push({ at: stamp(), label: 'الوكيل بدأ التنفيذ' });
        HQ.record(a.title + ': الوكيل بدأ التنفيذ');
        HQ.persist();
        HQ.render();
        chip('الوكيل يشتغل على: ' + a.title, 'busy');

        fetch(API + '/task', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                agent: a.staffId,
                title: a.title,
                brief: a.brief || '',
                outputs: a.outputs || '',
                priority: a.priority || '',
                due: a.due || '',
                assignmentId: a.id
            })
        }).then(function (r) {
            return r.json();
        }).then(function (data) {
            if (!data || !data.ok) throw new Error((data && data.error) || 'تعذّر الاتصال بالـbackend');
            var t = tidy(data.task);
            a.status = 'submitted';
            a.delivery = { note: t.delivery, at: t.at, body: t.body, notes: t.notes || [] };
            a.ai = { state: 'done', id: t.id, model: t.model };
            a.history.push({ at: t.at, label: 'تسليم الوكيل: ' + t.delivery });
            HQ.record(a.title + ': سلّم الوكيل النتيجة');
            chip('وصل تسليم جديد من الوكيل', 'ok');
        }).catch(function (err) {
            a.status = 'assigned';
            a.ai = { state: 'error', error: String((err && err.message) || err) };
            HQ.record(a.title + ': تعذّر تنفيذ الوكيل — ' + a.ai.error);
            chip('تعذّر تنفيذ الوكيل — أعد المحاولة', 'bad');
        }).then(function () {
            busy = false;
            HQ.persist();
            HQ.render();
            setTimeout(function () {
                var el = document.getElementById('hq-ai-chip');
                if (el) el.style.opacity = '.35';
            }, 6000);
        });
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
                '<div style="font-weight:700">' + it.name + '</div>' +
                '<div>' + (it.why || '') + '</div>' +
                '<div style="color:#4b5b53;font-size:13px">مجاني: ' + (it.free || '—') + '</div>' +
                '<div style="color:#4b5b53;font-size:13px">العربية: ' + (it.arabic || '—') + '</div>' +
                '<div style="color:#8a6a3c;font-size:12px">الخطر: ' + (it.risk || '—') + '</div>' +
                (it.url ? '<div style="font-size:12px;word-break:break-all;color:#0b5c3a">' + it.url + '</div>' : '') +
                '<div style="font-size:12px;color:#6b7a72">تحقّق: من المصدر الرسمي فقط (ما تجرّبش الـAPI)</div>' +
                '<div style="display:flex;gap:8px;margin-top:6px">' +
                '<button type="button" data-hq-decide="approve" data-id="' + it.id + '" style="flex:1;padding:8px;border:0;border-radius:8px;background:#0b5c3a;color:#fff;font-weight:600">وافق</button>' +
                '<button type="button" data-hq-decide="reject" data-id="' + it.id + '" style="flex:1;padding:8px;border:1px solid #c9d4ce;border-radius:8px;background:#fff;color:#8f2d35;font-weight:600">رفض</button>' +
                '</div></div>';
        });
        box.innerHTML = html;
        document.body.appendChild(box);
        box.addEventListener('click', function (e) {
            if (e.target.id === 'hq-recruit-x') { if (box.parentNode) box.parentNode.removeChild(box); return; }
            var b = e.target.closest('[data-hq-decide]');
            if (!b) return;
            b.disabled = true;
            fetch(API + '/decision', {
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
        fetch(API + '/proposals').then(function (r) { return r.json(); }).then(function (d) {
            if (!d || !d.ok || !d.latest) return;
            var dec = d.decisions || {};
            var pending = (d.latest.items || []).filter(function (it) { return !dec[it.id]; });
            proposalsCard({ items: pending });
        }).catch(function () {});
    }

    /* ============================ الصوت ============================ */

    var rec = null, chunks = [], recording = false;

    function micButton() {
        if (document.getElementById('hq-mic')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'hq-mic';
        b.title = 'تكليف بالصوت (دارجة أو عربية)';
        b.style.cssText = 'position:fixed;inset-inline-end:12px;bottom:12px;z-index:9999;width:52px;height:52px;' +
            'border-radius:50%;border:0;background:#0b5c3a;color:#fff;font-size:22px;line-height:52px;' +
            'box-shadow:0 6px 18px rgba(11,92,58,.35);cursor:pointer';
        b.textContent = '🎤';
        b.addEventListener('click', toggleRecording);
        document.body.appendChild(b);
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
        var b = document.getElementById('hq-mic');
        if (recording) {
            if (rec) rec.stop();
            return;
        }
        if (!navigator.mediaDevices || !window.MediaRecorder) {
            chip('هاد المتصفح ما كيسجلش الصوت', 'bad');
            return;
        }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
            chunks = [];
            rec = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
            rec.onstop = function () {
                recording = false;
                b.textContent = '🎤';
                b.style.background = '#0b5c3a';
                stream.getTracks().forEach(function (t) { t.stop(); });
                var blob = new Blob(chunks, { type: 'audio/webm' });
                if (blob.size < 800) { chip('التسجيل قصير بزاف', 'bad'); return; }
                chip('كنفهم فالتسجيل…', 'busy');
                fetch(API + '/transcribe?lang=ar', {
                    method: 'POST',
                    headers: { 'content-type': 'audio/webm' },
                    body: blob
                }).then(function (r) { return r.json(); }).then(function (d) {
                    if (!d || !d.ok || !d.text) throw new Error((d && (d.error || d.message)) || 'ما سمعتش مزيان');
                    var txt = d.text.trim();
                    var okTitle = setField('title', txt.length > 90 ? txt.slice(0, 90) : txt);
                    if (txt.length > 90) setField('brief', txt);
                    if (!okTitle) {
                        var t = document.querySelector('[data-draft="title"]');
                        if (t) { t.value = txt; t.dispatchEvent(new Event('input', { bubbles: true })); }
                    }
                    chip('تسجل النص — راجعه ومن بعد أسند', 'ok');
                }).catch(function (err) {
                    chip('تعذّر تحويل الصوت: ' + ((err && err.message) || err), 'bad');
                });
            };
            rec.start();
            recording = true;
            b.textContent = '⏹';
            b.style.background = '#8f2d35';
            chip('كنسجل… دوس باش تحبس', 'busy');
        }).catch(function () { chip('ما قدرتش نوصل للميكرو', 'bad'); });
    }

    var speaking = false;
    function speak(text) {
        if (!window.speechSynthesis) { chip('المتصفح ما كيدعمش القراءة الصوتية', 'bad'); return; }
        if (speaking) { window.speechSynthesis.cancel(); speaking = false; chip('توقف', 'ok'); return; }
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar-MA';
        var vs = window.speechSynthesis.getVoices() || [];
        for (var i = 0; i < vs.length; i++) {
            if ((vs[i].lang || '').indexOf('ar') === 0) { u.voice = vs[i]; break; }
        }
        u.rate = 0.98;
        u.onend = function () { speaking = false; };
        speaking = true;
        window.speechSynthesis.speak(u);
        chip('كنقرا التسليم بالصوت', 'ok');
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
        b.style.cssText = 'position:fixed;inset-inline-end:12px;bottom:72px;z-index:9999;width:52px;height:52px;' +
            'border-radius:50%;border:1px solid #c9d4ce;background:#fff;color:#0b5c3a;font-size:22px;line-height:52px;' +
            'box-shadow:0 6px 18px rgba(11,92,58,.18);cursor:pointer';
        b.textContent = '🔊';
        b.addEventListener('click', function () {
            var t = lastDeliveryText();
            if (!t) { chip('ما كاين حتى تسليم نقراه', 'bad'); return; }
            speak(t);
        });
        document.body.appendChild(b);
    }

    /* ============================ اجتماع الوكلاء ============================ */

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
            if (e.target.id !== 'hq-meet-go') return;
            var ids = [];
            box.querySelectorAll('.hq-meet-agent').forEach(function (c) { if (c.checked) ids.push(c.value); });
            var title = box.querySelector('#hq-meet-title').value.trim();
            var brief = box.querySelector('#hq-meet-brief').value.trim();
            if (!title) { chip('اكتب موضوع الاجتماع', 'bad'); return; }
            if (!ids.length) { chip('ختار وكيل واحد على الأقل', 'bad'); return; }
            e.target.disabled = true;
            chip('الاجتماع جاري: ' + ids.length + ' وكلاء…', 'busy');
            fetch(API + '/meeting', {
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
                            '<div style="font-weight:700">' + x.agentTitle + '</div>' +
                            '<div>' + (x.error ? ('خطأ: ' + x.error) : (x.delivery || '')) + '</div>' +
                            (x.body ? '<details><summary style="cursor:pointer;color:#0b5c3a;font-size:13px">التفصيل</summary>' +
                                '<pre style="white-space:pre-wrap;font:13px/1.6 system-ui;margin:6px 0 0">' + x.body + '</pre></details>' : '') +
                            '<button type="button" data-speak="' + x.agent + '" style="margin-top:6px;padding:6px 10px;border:1px solid #c9d4ce;border-radius:8px;background:#fff;color:#0b5c3a">🔊 اسمع</button>' +
                            '</div>';
                    }).join('');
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
            'border-radius:50%;border:1px solid #c9d4ce;background:#fff;color:#0b5c3a;font-size:20px;line-height:52px;' +
            'box-shadow:0 6px 18px rgba(11,92,58,.18);cursor:pointer';
        b.textContent = '👥';
        b.addEventListener('click', meetingPanel);
        document.body.appendChild(b);
    }

    /* ------------------------------------------------------------------ تشغيل */

    var uiOn = false;

    function mountUI() {
        if (uiOn || !authed()) return;
        uiOn = true;
        micButton();
        speakButton();
        meetingButton();
        setTimeout(loadProposals, 800);
    }

    function unmountUI() {
        uiOn = false;
        ['hq-mic', 'hq-speak', 'hq-meet-btn', 'hq-meet', 'hq-recruit', 'hq-ai-chip'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el && el.parentNode) el.parentNode.removeChild(el);
        });
    }

    function apply() {
        if (authed()) mountUI(); else unmountUI();
    }

    function boot() {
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

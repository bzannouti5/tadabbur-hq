/* جسر الوكلاء — يربط مقر تَدَبُّر بالـbackend (tadabbur-hq-api).
   يُحمَّل بعد assets/app.js. يعتمد على window.HQ الذي يوفّره app.js.
   الدور: كل تكليف جديد يُسند → الوكيل يبدأ → النتيجة ترجع وتُسجَّل في السجل. */
(function () {
    'use strict';

    var API = 'https://tadabbur-hq-api.bzannouti5.workers.dev';
    var TICK = 1500;
    var busy = false;

    function chip(text, tone) {
        var el = document.getElementById('hq-ai-chip');
        if (!el) {
            el = document.createElement('div');
            el.id = 'hq-ai-chip';
            el.setAttribute('role', 'status');
            el.style.cssText = 'position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;' +
                'font:600 13px/1.5 system-ui,sans-serif;padding:6px 12px;border-radius:999px;' +
                'background:#0b5c3a;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.18);opacity:.94;' +
                'pointer-events:none;transition:opacity .3s';
            document.body.appendChild(el);
        }
        el.textContent = text;
        el.style.background = tone === 'bad' ? '#8f2d35' : (tone === 'busy' ? '#b98a3c' : '#0b5c3a');
        el.style.opacity = '1';
    }


    /* إصلاح احتياطي: بعض ردود الموديل كترجع JSON فيه أسطر جديدة، فكيتسرّب JSON خام للتسليم. */
    function tidy(t) {
        if (!t) return t;
        var d = String(t.delivery || '');
        if (d.indexOf('{') !== 0 && d.indexOf('"body"') < 0) return t;
        var raw = d;
        var a = raw.indexOf('{'), b = raw.lastIndexOf('}');
        if (a < 0 || b <= a) return t;
        var s2 = raw.slice(a, b + 1);
        var q = null;
        try { q = JSON.parse(s2); } catch (e) {}
        if (!q) {
            try { q = JSON.parse(s2.replace(/[\u0000-\u001f]/g, function (m) {
                return m === '\n' ? '\\n' : m === '\r' ? '\\r' : m === '\t' ? '\\t' : ' ';
            })); } catch (e) {}
        }
        if (q && q.body) {
            t.delivery = q.delivery || t.delivery.slice(0, 120);
            t.body = q.body;
            t.notes = q.notes || t.notes || [];
        }
        return t;
    }

    function stamp() { return new Date().toISOString(); }

    function tick() {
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

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { setInterval(tick, TICK); });
    } else {
        setInterval(tick, TICK);
    }
})();

/* tadabbur-hq-api — وكلاء مقر تَدَبُّر. Cloudflare Worker + Workers AI + KV.
   تعريف الوكلاء (العنوان + الـprompt) في KV تحت المفتاح `agents` (المرجع: agents.json).

   GET  /health              فحص + قائمة الوكلاء
   POST /task                تنفيذ تكليف عند وكيل
   GET  /log                 آخر التسليمات
   GET  /task?id=            تكليف مخزَّن
   GET  /proposals           اقتراحات وكيل التوظيف + قرارات المالك
   POST /decision            {id, decision:'approve'|'reject'}
   POST /recruit             تشغيل وكيل التوظيف الآن (نفس ما كيدير الـcron اليومي)

   v3: تحليل JSON متسامح + وكيل التوظيف اليومي. */

const M = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const H = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'content-type,x-hq-key',
    'Access-Control-Max-Age': '86400'
};

/* المصادر اللي كيقراها وكيل التوظيف كل نهار (صفحات رسمية للمزوّدين). */
const SOURCES = [
    'https://groq.com/pricing',
    'https://cerebras.ai/pricing',
    'https://ai.google.dev/gemini-api/docs/rate-limits',
    'https://console.groq.com/docs/rate-limits'
];

/* الخدمات اللي عندنا دابا — ما خاصش وكيل التوظيف يعاود يقترحها. قابلة للتحديث من KV: known */
const KNOWN = ['Groq', 'Cerebras', 'Google AI Studio (Gemini)', 'OpenRouter', 'Cloudflare Workers AI', 'Mistral', 'Hugging Face Inference'];

const J = (o, s = 200) => new Response(JSON.stringify(o), {
    status: s,
    headers: Object.assign({}, H, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
});

const agents = async (e) => JSON.parse((await e.HQ_KV.get('agents')) || '{}');

function cut(t) {
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b < a) return null;
    const s = t.slice(a, b + 1);
    try { return JSON.parse(s); } catch (x) {}
    try {
        return JSON.parse(s.replace(/[\u0000-\u001f]/g, (m) =>
            m === '\n' ? '\\n' : m === '\r' ? '\\r' : m === '\t' ? '\\t' : ' '));
    } catch (x) {}
    return null;
}

function rawText(o) {
    if (!o) return '';
    if (typeof o === 'string') return o;
    if (typeof o.response === 'string') return o.response;
    if (o.response && typeof o.response === 'object') return JSON.stringify(o.response);
    return JSON.stringify(o);
}


/* تحليل المخرجات: صيغة الأقسام أولاً (===DELIVERY=== …) ثم JSON كاحتياط. */
function sections(t) {
    const parts = String(t || '').split(/===?\s*(DELIVERY|BODY|NOTES)\s*===?/i);
    if (parts.length >= 3) {
        const out = { delivery: '', body: '', notes: [] };
        for (let i = 1; i < parts.length; i += 2) {
            const k = String(parts[i]).toUpperCase();
            const v = (parts[i + 1] || '').trim();
            if (k === 'DELIVERY') out.delivery = v.split('\n')[0].trim().slice(0, 300);
            if (k === 'BODY') out.body = v;
            if (k === 'NOTES') out.notes = v.split('\n').map((x) => x.replace(/^[-*\d.\s]+/, '').trim()).filter(Boolean).slice(0, 6);
        }
        if (out.delivery || out.body) return out;
    }
    const q = cut(t);
    if (q && (q.body || q.delivery)) {
        return {
            delivery: String(q.delivery || '').trim(),
            body: String(q.body || '').trim(),
            notes: Array.isArray(q.notes) ? q.notes : []
        };
    }
    return null;
}

async function runAgent(env, agentId, g, userMsg) {
    const t0 = Date.now();
    const o = await env.AI.run(env.MODEL || M, {
        messages: [{ role: 'system', content: g.prompt }, { role: 'user', content: userMsg }],
        max_tokens: 900,
        temperature: 0.35
    });
    return { raw: rawText(o).trim(), ms: Date.now() - t0 };
}

/* وكيل التوظيف: كيقرا صفحات رسمية، كيستخرج مرشحين، وكيسجلهم في KV. */
async function recruit(env) {
    const rejected = JSON.parse((await env.HQ_KV.get('rejected')) || '[]');
    const known = JSON.parse((await env.HQ_KV.get('known')) || 'null') || KNOWN;
    let corpus = '';
    const read = [];
    for (const u of SOURCES) {
        try {
            const r = await fetch(u, { headers: { 'user-agent': 'tadabbur-hq-recruiter/1.0' } });
            const t = (await r.text())
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ');
            corpus += '\n\n### المصدر: ' + u + '\n' + t.slice(0, 5000);
            read.push(u);
        } catch (e) {}
    }
    const sys = [
        'أنت «مسؤول التوظيف» فمقر تَدَبُّر. مهمتك تقترح على المدير خدمات وموديلات AI مجانية يزيد بها الفريق.',
        'قواعد صارمة، وما خاصكش تخالفها:',
        '1) اقترح فقط ما يظهر فالمصادر المرفقة. ما تخترعش أسعاراً ولا حدوداً ولا أسماء.',
        '2) ما تقترحش شي حاجة كتحتاج كارط بنكية. إلا كان فيها أي شك فهاد النقطة، ما تقترحهاش.',
        '3) ما تعاودش تقترح شي حاجة موجودة عندنا دابا، ولا شي حاجة فقائمة المرفوض.',
        '4) إلا كان المرشح ضعيف، قديم، غير مؤكد، ولا المصدر ما فيهش أرقام واضحة: ما تقترحهش.',
        '5) الخطر خاصو يكون حقيقي ومحدد ماشي «لا يوجد»: حدود المعدل، حدود الاستعمال التجاري، واش كيحتاج كارط، واش كيقدر يحبس الخدمة بلا إشعار، وشنو كيتوقع من البيانات.',
        '6) إلا ما لقيت حتى مرشح يستحق، أعد {"items":[]} — هادا جواب مقبول ومطلوب، ماشي فشل.',
        '7) كل مرشح: علاش كيصلح لمقر تعليمي عربي، شحال مجاني بالأرقام من المصدر، وواش كيدعم العربية.',
        'أعد JSON فقط: {"items":[{"name":"","why":"","free":"","needs_card":false,"arabic":"","url":"","risk":""}]}'
    ].join('\n');
    const user = 'الموجود عندنا دابا (ما تقترحهش): ' + known.join(' | ') +
        '\nالمرفوض سابقاً: ' + (rejected.length ? rejected.join(' | ') : 'لا شيء') +
        '\nالمصادر:' + corpus + '\n\nاقترح من 0 إلى 4 مرشحين. أعد JSON فقط.';

    const { raw, ms } = await runAgent(env, 'recruiter', { prompt: sys }, user);
    const q = cut(raw);
    const items = (q && Array.isArray(q.items) ? q.items : []).slice(0, 4).map((x, i) => ({
        id: 'p-' + Date.now().toString(36) + '-' + i,
        name: String(x.name || '').slice(0, 80),
        why: String(x.why || '').slice(0, 400),
        free: String(x.free || '').slice(0, 200),
        needs_card: !!x.needs_card,
        arabic: String(x.arabic || '').slice(0, 120),
        url: String(x.url || '').slice(0, 200),
        risk: String(x.risk || '').slice(0, 200),
        verified: 'source_only',
        status: 'pending'
    })).filter((x) => {
        if (!x.name || x.needs_card) return false;
        const n = String(x.name).toLowerCase();
        if (known.some((k) => { const kk = String(k).toLowerCase(); return n === kk || n.indexOf(kk.split(' ')[0]) === 0; })) return false;
        if (!x.free || x.free.length < 4) return false;
        if (!x.risk || x.risk === 'لا يوجد' || x.risk.length < 6) return false;
        return true;
    });

    const at = new Date().toISOString();
    const pack = { at, sources: read, items, ms, model: env.MODEL || M };
    await env.HQ_KV.put('proposals:latest', JSON.stringify(pack), { expirationTtl: 10368000 });
    await env.HQ_KV.put('proposal:' + at, JSON.stringify(pack), { expirationTtl: 10368000 });
    return pack;
}

export default {
    async scheduled(event, env, ctx) {
        ctx.waitUntil(recruit(env));
    },

    async fetch(r, e) {
        if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
        const u = new URL(r.url);
        const A = await agents(e);

        if (u.pathname === '/health' || u.pathname === '/') {
            return J({ ok: true, service: 'tadabbur-hq-api', model: e.MODEL || M, storage: 'kv', agents: Object.keys(A) });
        }

        if (r.method === 'POST' && u.pathname === '/task') {
            const b = await r.json();
            const g = A[b.agent];
            if (!g) return J({ ok: false, error: 'unknown_agent', agents: Object.keys(A) }, 400);
            const msg = [
                'التكليف: ' + b.title,
                b.brief ? 'المطلوب: ' + b.brief : '',
                b.outputs ? 'المخرجات: ' + b.outputs : '',
                '',
                'أعد الإجابة بهذا الشكل بالضبط بلا أي نص قبله أو بعده:',
                '===DELIVERY===', '<ملخص التسليم في سطر أو سطرين>', '===BODY===', '<العمل الكامل بصيغة Markdown>', '===NOTES===', '<ملاحظة في كل سطر، أو اتركه فارغاً>'
            ].filter(Boolean).join('\n');

            let out;
            try { out = await runAgent(e, b.agent, g, msg); }
            catch (x) { return J({ ok: false, error: 'ai_failed', message: '' + x }, 502); }

            const q = sections(out.raw);
            const body = (q && q.body) || out.raw;
            const delivery = (q && q.delivery) || out.raw.split('\n')[0].replace(/^#+\s*/, '').slice(0, 200);

            const rec = {
                id: 't-' + Date.now().toString(36),
                at: new Date().toISOString(),
                agent: b.agent,
                agentTitle: g.title,
                title: b.title,
                assignmentId: b.assignmentId || '',
                status: 'submitted',
                delivery,
                body,
                notes: (q && Array.isArray(q.notes)) ? q.notes : [],
                parsed: !!q,
                model: e.MODEL || M,
                ms: out.ms
            };
            try {
                await e.HQ_KV.put('task:' + rec.id, JSON.stringify(rec), { expirationTtl: 10368000 });
                await e.HQ_KV.put('log:' + rec.at + ':' + rec.id, JSON.stringify({
                    id: rec.id, at: rec.at, agent: rec.agent, agentTitle: rec.agentTitle,
                    title: rec.title, delivery: rec.delivery, ms: rec.ms
                }), { expirationTtl: 10368000 });
            } catch (x) {}
            return J({ ok: true, task: rec });
        }

        if (u.pathname === '/log') {
            const l = await e.HQ_KV.list({ prefix: 'log:', limit: 1000 });
            const k = l.keys.map((x) => x.name).sort().reverse().slice(0, 20);
            const items = [];
            for (const x of k) {
                const v = await e.HQ_KV.get(x);
                if (v) items.push(JSON.parse(v));
            }
            return J({ ok: true, count: items.length, items });
        }

        if (u.pathname === '/task') {
            const v = await e.HQ_KV.get('task:' + u.searchParams.get('id'));
            return v ? J({ ok: true, task: JSON.parse(v) }) : J({ ok: false, error: 'not_found' }, 404);
        }

        if (u.pathname === '/proposals') {
            const latest = JSON.parse((await e.HQ_KV.get('proposals:latest')) || 'null');
            const decisions = JSON.parse((await e.HQ_KV.get('decisions')) || '{}');
            return J({ ok: true, latest, decisions });
        }

        if (r.method === 'POST' && u.pathname === '/recruit') {
            try { return J({ ok: true, pack: await recruit(e) }); }
            catch (x) { return J({ ok: false, error: 'recruit_failed', message: '' + x }, 502); }
        }

        if (r.method === 'POST' && u.pathname === '/decision') {
            const b = await r.json();
            const id = String(b.id || '');
            const decision = b.decision === 'approve' ? 'approve' : 'reject';
            const latest = JSON.parse((await e.HQ_KV.get('proposals:latest')) || 'null');
            const item = latest && latest.items ? latest.items.find((x) => x.id === id) : null;
            if (!item) return J({ ok: false, error: 'unknown_proposal' }, 404);
            const decisions = JSON.parse((await e.HQ_KV.get('decisions')) || '{}');
            decisions[id] = { decision, name: item.name, at: new Date().toISOString() };
            await e.HQ_KV.put('decisions', JSON.stringify(decisions), { expirationTtl: 10368000 });
            if (decision === 'reject') {
                const rejected = JSON.parse((await e.HQ_KV.get('rejected')) || '[]');
                if (!rejected.includes(item.name)) rejected.push(item.name);
                await e.HQ_KV.put('rejected', JSON.stringify(rejected.slice(-100)), { expirationTtl: 10368000 });
            }
            return J({ ok: true, id, decision, name: item.name });
        }

        return J({ ok: false, error: 'not_found' }, 404);
    }
};

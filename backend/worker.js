/* tadabbur-hq-api — وكلاء مقر تَدَبُّر. Cloudflare Worker + Workers AI + KV.
   تعريف الوكلاء (العنوان + الـprompt) في KV تحت المفتاح `agents` (المرجع: agents.json).
   GET /health | POST /task | GET /log | GET /task?id=
   v2: تحليل JSON متسامح (أسطر جديدة داخل النصوص) حتى لا يظهر JSON خام في التسليم. */

const M = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const H = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'content-type,x-hq-key',
    'Access-Control-Max-Age': '86400'
};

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

export default {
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
                'أعد JSON فقط: {"delivery":"","body":"","notes":[]}'
            ].filter(Boolean).join('\n');

            const t0 = Date.now();
            let o;
            try {
                o = await e.AI.run(e.MODEL || M, {
                    messages: [{ role: 'system', content: g.prompt }, { role: 'user', content: msg }],
                    max_tokens: 900,
                    temperature: 0.35
                });
            } catch (x) {
                return J({ ok: false, error: 'ai_failed', message: '' + x }, 502);
            }

            const raw = (o.response || '').trim();
            const q = cut(raw);
            const body = (q && typeof q.body === 'string' && q.body.trim()) || raw;
            const delivery = (q && typeof q.delivery === 'string' && q.delivery.trim())
                || raw.split('\n')[0].replace(/^#+\s*/, '').slice(0, 200);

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
                ms: Date.now() - t0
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

        return J({ ok: false, error: 'not_found' }, 404);
    }
};

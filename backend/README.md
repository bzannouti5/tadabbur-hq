# backend — وكلاء مقر تَدَبُّر (Cloudflare Workers + Workers AI + KV)

## الستاك ولِماذا
- **Cloudflare Workers (خطة Free)**: 100,000 طلب/يوم، 10ms CPU للطلب، بلا كارط بنكية.
  https://developers.cloudflare.com/workers/platform/pricing/
- **Workers AI**: 10,000 Neurons/يوم مجاناً على خطة Free، بلا كارط وبلا مفتاح API.
  https://developers.cloudflare.com/workers-ai/platform/pricing/
- **KV**: 100,000 قراءة/يوم، 1,000 كتابة/يوم، 1 GB.
  https://developers.cloudflare.com/kv/platform/limits/

الموديل الافتراضي: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
(26,668 Neurons/M توكن إدخال، 204,805/M إخراج ⇒ ~150 Neurons للتكليف الواحد ⇒ ~60 تكليفاً/يوم داخل المجاني).
يمكن تغييره بمتغيّر بيئة `MODEL` على الـWorker.

## الحالة المنشورة
- Worker: `tadabbur-hq-api` → https://tadabbur-hq-api.bzannouti5.workers.dev/
- Account ID: `29de2b768a80714a179d890480093306`
- KV namespace: `tadabbur-hq-kv` → `5289737ee75841bf97d6da8fa0538aea`
- Bindings على الـWorker: `AI` (Workers AI)، `HQ_KV` (KV)

## المسارات
| المسار | الوظيفة |
| --- | --- |
| `GET /health` | فحص + قائمة الوكلاء المسجّلين في KV |
| `POST /task` | `{agent,title,brief,outputs,priority,due,assignmentId}` → `{ok,task:{delivery,body,notes,id,at,...}}` |
| `GET /task?id=` | تكليف مخزَّن |
| `GET /log` | آخر 20 تسليماً |

## الوكلاء
`agents.json` هو مصدر تعريف الوكلاء (العنوان + system prompt). يُخزَّن في KV تحت المفتاح `agents`
حتى تُعدَّل الأدوار بلا إعادة نشر الـWorker. المفاتيح: `s1 s2 s3 s4 s5 s6 s7 s8 s9 s10 dir`
(نفس معرّفات الموظفين في `assets/app.js`).

لتحديثه: Dashboard → Workers & Pages → KV → `tadabbur-hq-kv` → Add entry →
Key: `agents`، Value: محتوى `agents.json`.

## النشر
1. **من المستودع (المفضّل)**: Cloudflare Workers Builds مربوط بـGitHub، أو
   `npx wrangler deploy --config backend/wrangler.jsonc` (الربط في `wrangler.jsonc`).
2. **من لوحة التحكم**: Workers & Pages → `tadabbur-hq-api` → Edit code → الصق `worker.js` → Deploy.
   (محرر اللوحة لا يقبل اللصق في بعض المتصفحات، والكتابة حرفاً بحرف بطيئة جداً.)

## الربط بالواجهة
انظر `PATCH.md`: سطران في `index.html` + كتلة صغيرة في نهاية `assets/app.js`، مع `assets/ai-bridge.js`.

## ما لم يُنجز بعد
- وكيل «التوظيف» اليومي (cron + اقتراحات + موافقة/رفض) — يحتاج `triggers.crons` في wrangler.jsonc
  وجدول اقتراحات في KV.
- إشعارات Web Push (VAPID): تحتاج توليد مفاتيح VAPID، تخزين الاشتراكات في KV، وservice worker في الـPWA.

<!-- deploy trigger: cloudflare connect-to-git -->

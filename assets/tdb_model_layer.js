/* ============================================================
   TDBModel — طبقة واحدة للموديلات (Tadabbur HQ)
   النسخة: 1.0
   الاستعمال:
     await TDBModel.call({prompt: '...'})                  -> نص
     await TDBModel.call({prompt: '...', system: '...'})    -> نص
     await TDBModel.html({wordHtml, template, instructions}) -> HTML نهائي
     TDBModel.endpoint('https://.../model')                 -> يبدل العنوان
     TDBModel.providers()                                   -> لائحة المزودين المسجلين
   الدوران بين المزودين كيوقع فـالخادم: Cloudflare -> Groq -> Gemini -> OpenRouter
   ============================================================ */
(function (g) {
  'use strict';

  var EP = 'https://tadabbur-hq-api.bzannouti5.workers.dev/model';
  var TIMEOUT_MS = 60000;

  function endpoint(u) { if (u) EP = String(u); return EP; }

  function post(body, timeoutMs) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || TIMEOUT_MS);
    var opt = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    };
    if (ctrl) opt.signal = ctrl.signal;
    return fetch(EP, opt).then(function (r) {
      clearTimeout(t);
      return r.json().catch(function () { return { ok: false, error: 'bad_json_' + r.status }; })
        .then(function (j) {
          if (!j || j.ok !== true) {
            var e = new Error((j && j.error) || ('http_' + r.status));
            e.tried = (j && j.tried) || [];
            throw e;
          }
          return j;
    });
    }, function (e) { clearTimeout(t); throw e; });
  }

  /* نص فقط */
  function call(o) {
    return callFull(o).then(function (r) { return r.text; });
  }

  /* نص + المزود اللي جاوب + الوقت + المحاولات */
  function callFull(o) {
    if (typeof o === 'string') o = { prompt: o };
    o = o || {};
    var body = {
      prompt: String(o.prompt || ''),
      system: String(o.system || ''),
      max_tokens: Math.min(Math.max(parseInt(o.maxTokens || o.max_tokens || 900, 10) || 900, 64), 4000)
    };
    if (!body.prompt.trim()) return Promise.reject(new Error('empty_prompt'));
    return post(body, o.timeoutMs);
  }

  /* HTML محوَّل من Word + قالب المنصة -> HTML نهائي مطابق للقالب */
  function html(o) {
    o = o || {};
    var template = String(o.template || '');
    var wordHtml = String(o.wordHtml || o.html || '');
    if (!wordHtml.trim()) return Promise.reject(new Error('empty_content'));
    var sys = [
      'أنت محوِّل تنسيق داخل منصة «تَدَبُّر».',
      'كيوصلك قالب HTML ديال المنصة، ومحتوى محوَّل من Word (جذاذة ولا فرض).',
      'المطلوب: ترجع HTML نهائي كيحتوي غير المحتوى، بنفس بنية القالب وأصنافه (classes) بلا ما تبدلهم.',
      'قواعد:',
      '1. حافظ على ترتيب العناصر والوسوم اللي فـالقالب (header, sections, footer).',
      '2. عَمَّر بلاصات المحتوى بالنص اللي من Word، ونقّي الوسوم الزايدة اللي كيجيبها Word (o:p, mso-*, style ديال Word).',
      '3. ما تزيدش <html> ولا <head> ولا <body>: غير الجزء الداخلي.',
      '4. ما تكتبش أي شرح ولا ``` ولا نص قبل أو بعد HTML.',
      '5. الأسطر الجديدة داخل الفقرات تبقى <br> إلا كان القالب كيدير هاكذا.',
      '6. إلا كان فـالقالب عناوين بالعربية، حافظ على العربية الفصيحة فالعناوين.'
    ].join('\n');
    var usr = '=== قالب المنصة (HTML) ===\n' + template.slice(0, 12000) +
      '\n\n=== المحتوى المحوَّل من Word (HTML) ===\n' + wordHtml.slice(0, 24000) +
      (o.instructions ? '\n\n=== تعليمات إضافية ===\n' + String(o.instructions).slice(0, 1000) : '') +
      '\n\nرجع HTML النهائي فقط.';
    return callFull({ system: sys, prompt: usr, maxTokens: o.maxTokens || 2600, timeoutMs: o.timeoutMs })
      .then(function (r) { return clean(r.text); });
  }

  function clean(t) {
    t = String(t || '').trim();
    t = t.replace(/^```[a-zA-Z]*\s*/, '').replace(/```\s*$/, '').trim();
    var m = t.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (m) t = m[1].trim();
    return t;
  }

  function providers() {
    return fetch(EP.replace(/\/model\/?$/, '/health'))
      .then(function (r) { return r.json(); })
      .then(function (j) { return (j && j.providers) || []; })
      .catch(function () { return []; });
  }

  var TDBModel = {
    version: '1.0',
    call: call,
    callFull: callFull,
    html: html,
    clean: clean,
    endpoint: endpoint,
    providers: providers
  };
  g.TDBModel = TDBModel;

  /* ربط أوتوماتيكي مع طرف الاقتراحات إلا كان موجود */
  var wired = false;
  function wire() {
    if (wired) return true;
    try {
      if (g.TDBSubmissions && typeof g.TDBSubmissions.setModelCaller === 'function') {
        g.TDBSubmissions.setModelCaller(call);
        wired = true;
        return true;
      }
    } catch (e) {}
    return false;
  }
  if (!wire() && typeof setInterval !== 'undefined') {
    var n = 0;
    var iv = setInterval(function () { n++; if (wire() || n > 20) clearInterval(iv); }, 500);
  }
  TDBModel.wire = wire;
})(typeof window !== 'undefined' ? window : this);

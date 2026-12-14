/* مقر تَدَبُّر الافتراضي — تطبيق صفحة واحدة، JavaScript خالص بلا أي مكتبة.
   الحالة تُحفظ في هذا المتصفح (localStorage). لا اتصال بأي خدمة خارجية. */
(function () {
    'use strict';

    /* ------------------------------------------------------------ البيانات */

    var STAFF = [
        { id: 's1', n: 1, title: 'مسؤول الفروض والاختبارات', short: 'مسؤول الفروض', floor: 1, office: 'مكتب ١', unit: 'المعين (٣ شاشات)', state: 'يعمل', powers: 'يفتح تكليفات على وحدة المعين ويقترح نماذج للمراجعة، ولا ينشر شيئاً بنفسه', tasks: ['تطوير بنك الأسئلة ومراجعة توزيعها', 'مطابقة الفروض للأطر المرجعية', 'اختبار آليات التوليد وأدوات التصحيح'],
          look: { skin: '#c98d63', hair: '#241d1a', shirt: '#3f6b8a', bottom: '#2f3b45', glasses: true, beard: true, h: 1 } },
        { id: 's4', n: 4, title: 'مسؤول الملخصات والدروس', short: 'مسؤولة الملخصات', floor: 1, office: 'مكتب ٢', unit: 'ملخصات القرآن والدروس والبطاقات', state: 'يعمل', powers: 'تقترح تعديلات محتوى، والنشر بعد موافقتك', tasks: ['تنظيم الدروس حسب المستوى والمدخل', 'مراجعة المحتوى وربطه بالأطر المرجعية', 'مراقبة جودة المحتوى'],
          look: { skin: '#e0b48c', hair: '#2a2320', hijab: '#7a5b8f', shirt: '#5c6f9c', bottom: '#3a3550', h: 0.97 } },
        { id: 's5', n: 5, title: 'مسؤول النصوص والمراجع', short: 'مسؤول النصوص', floor: 1, office: 'مكتب ٣', unit: 'دفاتر النصوص وتجاوزات الدروس', state: 'جزئي', powers: 'يجهّز النصوص ومراجعها، ولا تُنشر إلا بمصادقة بشرية', tasks: ['إدارة النصوص القرآنية والحديثية', 'تنظيم المراجع ومراجعة التوثيق', 'سلامة الكتابة والتشكيل'],
          look: { skin: '#a9714b', hair: '#1e1916', shirt: '#6b7f5a', bottom: '#3b3a33', beard: true, h: 1.03 } },
        { id: 's7', n: 7, title: 'مسؤول السيرة والأطلس', short: 'مسؤول السيرة', floor: 1, office: 'مكتب ٤', unit: 'ملخصات السيرة (الأطلس غير موجود)', state: 'جزئي', powers: 'يراجع المعلومات التاريخية ويوثقها؛ الأطلس مشروع لم يبنَ بعد', tasks: ['توثيق المعلومات والتسلسل الزمني', 'مراجعة دقة المواقع والمسافات', 'ضوابط عدم تجسيد الأنبياء والصحابة'],
          look: { skin: '#d9a678', hair: '#8f8f8f', shirt: '#8a6a4a', bottom: '#43413d', beard: true, glasses: true, h: 0.99 } },
        { id: 's2', n: 2, title: 'مسؤول النقط والتلاميذ', short: 'مسؤول النقط', floor: 2, office: 'مكتب ٥', unit: 'دفتر التنقيط وحقن مسار', state: 'يعمل', powers: 'يراجع مسار النقط والحفظ، ولا يكتب في بيانات أستاذ دون طلبه', tasks: ['دفتر التنقيط ولوائح التلاميذ', 'إدخال النقط وحساب المعدلات', 'المسح الذكي للوائح (غير موجود بعد)'],
          look: { skin: '#e0b48c', hair: '#2b2320', shirt: '#2f7f6f', bottom: '#2b3a38', h: 0.95 } },
        { id: 's3', n: 3, title: 'مسؤول التقارير والإحصائيات', short: 'مسؤولة التقارير', floor: 2, office: 'مكتب ٦', unit: 'شاشة التقارير وتقارير مسار', state: 'جزئي', powers: 'تقرأ نتائج الوحدات وتجهّز تقارير للمراجعة', tasks: ['التقارير التربوية وتقارير الأقسام', 'تحليل النتائج ومؤشرات الأداء', 'التصدير والطباعة'],
          look: { skin: '#c98d63', hair: '#241d1a', hijab: '#4d7d92', shirt: '#2f5d73', bottom: '#33414a', glasses: true, h: 0.98 } },
        { id: 's6', n: 6, title: 'مسؤول الجداول والتخطيط', short: 'مسؤولة الجداول', floor: 2, office: 'مكتب ٧', unit: 'التوزيع السنوي واستعمال الزمن', state: 'يعمل', powers: 'تراجع التخطيط مقابل الإنجاز وتقترح تصحيحاً', tasks: ['استعمال الزمن والتوزيع السنوي', 'المذكرة اليومية والجدولة الأسبوعية', 'الحصص المنجزة والمتبقية'],
          look: { skin: '#e8c3a0', hair: '#3b2b22', shirt: '#b98a3c', bottom: '#4a3b2a', h: 0.99 } },
        { id: 's8', n: 8, title: 'مسؤول التطوير والبرمجة', short: 'مسؤول التطوير', floor: 2, office: 'مكتب ٨', unit: 'المستودع نفسه', state: 'جزئي', powers: 'لا يعدّل ملفات الإنتاج مباشرة: كل تغيير في فرع مع مراجعة وموافقتك', tasks: ['تطوير البنية والوحدات الجديدة', 'معالجة الأخطاء وتحسين الأداء', 'الحفاظ على استقرار المشروع'],
          look: { skin: '#d9a678', hair: '#1f1b18', shirt: '#4a4a52', bottom: '#2a2a30', h: 1.01 } },
        { id: 's9', n: 9, title: 'مسؤول الجودة والاختبارات', short: 'مسؤولة الجودة', floor: 2, office: 'مكتب ٩', unit: 'لا شيء قائم اليوم', state: 'غير موجود', powers: 'تسجل الأخطاء وتوثقها؛ لا اختبار آلي في المنصة اليوم', tasks: ['اختبار كل وحدة واكتشاف الأخطاء', 'اختبار الهاتف والحاسوب', 'سلامة حفظ البيانات والصلاحيات'],
          look: { skin: '#c98d63', hair: '#2a2320', hijab: '#8a8f9a', shirt: '#5b6470', bottom: '#3a3f47', glasses: true, h: 0.95 } },
        { id: 's10', n: 10, title: 'مسؤول المستخدمين والدعم', short: 'مسؤول الدعم', floor: 2, office: 'مكتب ١٠', unit: 'لوحة إدارة المستخدمين', state: 'جزئي', powers: 'يقرأ حسابات الأساتذة وحالاتها؛ لا نظام تذاكر بعد', tasks: ['حسابات الأساتذة وطلبات المساعدة', 'تنظيم الملاحظات والاقتراحات', 'إعداد الشروحات'],
          look: { skin: '#8a5a3b', hair: '#141110', shirt: '#b5643c', bottom: '#33302c', beard: true, h: 1 } },
        { id: 's11', n: 11, title: 'مسؤول التصميم والديزاين', short: 'مسؤول التصميم', floor: 2, office: 'مكتب ١١', unit: 'الهوية البصرية والجذاذات', state: 'يعمل', powers: 'يقترح تصاميم ويراجعها؛ النشر بعد موافقتك', tasks: ['هوية الجذاذات والبطاقات', 'مراجعة التباين والقراءة', 'تنظيم الأصول البصرية'],
          look: { skin: '#c98d63', hair: '#2a2320', hijab: '#3f6b8a', shirt: '#7a5b8f', bottom: '#2f3b45', h: 0.96 } },
        { id: 's12', n: 12, title: 'مسؤول التصدير', short: 'مسؤول التصدير', floor: 2, office: 'مكتب ١٢', unit: 'تصدير PDF والطباعة', state: 'يعمل', powers: 'يجهّز ملفات التصدير ويقيسها؛ لا ينشر بنفسه', tasks: ['تصدير الجذاذات والملخصات', 'قياس الهوامش وعدم القطع', 'تسمية الملفات وترتيبها'],
          look: { skin: '#a9714b', hair: '#1e1916', shirt: '#4a6b5a', bottom: '#2f3b33', beard: true, h: 1.02 } },
        { id: 's13', n: 13, title: 'مسؤول أمن المنصة', short: 'مسؤول الأمن', floor: 2, office: 'مكتب ١٣', unit: 'الصلاحيات وسلامة البيانات', state: 'يعمل', powers: 'يفحص الصلاحيات والتسريب والنسخ الاحتياطي؛ ما كيبدلش شي حاجة بلا موافقتك', tasks: ['مراجعة من كيقدر يدخل لواش', 'فحص نقاط التسريب والحماية', 'خطة نسخ احتياطي واسترجاع'],
          look: { skin: '#8a5a3b', hair: '#141110', shirt: '#2f3b45', bottom: '#1f262d', beard: true, h: 1 } },
        { id: 's14', n: 14, title: 'مسؤول إدارة حسابات الزبناء والداخلين', short: 'مسؤول الحسابات', floor: 2, office: 'مكتب ١٤', unit: 'حسابات الأساتذة والمدارس والزوار', state: 'يعمل', powers: 'يقترح أدواراً وصلاحيات لكل حساب؛ التفعيل بموافقتك', tasks: ['تنظيم أنواع الحسابات والأدوار', 'مراجعة طلبات الدخول والتفعيل', 'سجل من دخل ومن غادر'],
          look: { skin: '#e0b48c', hair: '#241d1a', shirt: '#5c6f9c', bottom: '#3a3550', h: 0.98 } },
        { id: 's15', n: 15, title: 'مسؤول الجذاذات', short: 'مسؤول الجذاذات', floor: 2, office: 'مكتب ١٥', unit: 'جذاذات الدروس والبطاقات', state: 'يعمل', powers: 'يبني الجذاذة كاملة ويجهّزها للتصدير؛ النشر بعد موافقتك', tasks: ['جذاذات فقه السيرة والقرآن والدرس', 'الأهداف والوضعية والتقويم', 'مراجعة المراجع قبل التسليم'],
          look: { skin: '#c98d63', hair: '#241d1a', shirt: '#3f6b8a', bottom: '#2f3b45', glasses: true, h: 1.01 } },
        { id: 's16', n: 16, title: 'مسؤول اقتراح الوكلاء', short: 'مسؤول الاقتراحات', floor: 2, office: 'مكتب ١٦', unit: 'توسيع طاقم المقر', state: 'يعمل', powers: 'يقترح مناصب جديدة؛ ما كيزيدش وكيل بلا موافقتك', tasks: ['اقتراح مناصب ناقصة بمهام محددة', 'شرح علاش المنصب ناقص', 'متابعة اللي تنقبل واللي ترفض'],
          look: { skin: '#a9714b', hair: '#1e1916', shirt: '#6b7f5a', bottom: '#3b3a33', beard: true, h: 1 } }
    ];

    /* أدوار تنظيمية ليست من الوكلاء: المدير العام، مدير الفريق، ومكتب شاغر */
    var DIRECTOR = { id: 'dir', title: 'المدير العام', floor: 3, look: { skin: '#d9a678', hair: '#2b2320', shirt: '#2b3440', bottom: '#22282f', tie: true, beard: true, h: 1.02 } };
    var LEAD = { id: 'tm', title: 'مدير الفريق', floor: 1, look: { skin: '#c98d63', hair: '#1e1916', shirt: '#46596e', bottom: '#2d333a', glasses: true, h: 1.01 } };

    var ROOMS = [
        { key: 'r1', label: 'البهو والاستقبال' },
        { key: 'r2', label: 'قاعة الاجتماعات' },
        { key: 'r3', label: 'الأرشيف' },
        { key: 'r4', label: 'غرفة المراجعة' },
        { key: 'brk', label: 'باحة الاستراحة', break: true }
    ];

    var MODULES = [
        { name: 'المعين (الفروض)', state: 'يعمل' },
        { name: 'ملخصات القرآن والدروس', state: 'يعمل' },
        { name: 'دفاتر النصوص', state: 'جزئي' },
        { name: 'دفتر التنقيط ومسار', state: 'يعمل' },
        { name: 'الإدخال الصوتي للنقط', state: 'يعمل' },
        { name: 'الإشعارات', state: 'يعمل' },
        { name: 'لوحة الإدارة', state: 'جزئي' },
        { name: 'أطلس السيرة التفاعلي', state: 'غير موجود' },
        { name: 'المسح الذكي لصور النقط', state: 'غير موجود' },
        { name: 'اختبارات آلية', state: 'غير موجود' }
    ];

    var STATUS = {
        assigned: { label: 'مُسند', cls: 'assigned' },
        in_progress: { label: 'قيد التنفيذ', cls: 'progress' },
        submitted: { label: 'بانتظار المراجعة', cls: 'wait' },
        returned: { label: 'مُرتجع للتصحيح', cls: 'back' },
        approved: { label: 'مقبول', cls: 'done' },
        cancelled: { label: 'ملغى', cls: 'dead' }
    };

    var KEY_A = 'tadabbur.hq.assignments.v2';
    var KEY_L = 'tadabbur.hq.log.v2';

    /* ------------------------------------------------ الحساب (Firebase Auth) */
    /* نفس مشروع Firebase ديال منصة تَدَبُّر، باش نفس حساب Google يخدم فبجوج.
       الكونفيغ عمومي بحال اللي فـ js/firebase_config.js فموقع المنصة. */
    var FIREBASE_CONFIG = {
        apiKey: 'AIzaSyBRLwTqKPK-ce1d6e0Ke_ZURCZoIpN1TkE',
        authDomain: 'tadabbur-platform.firebaseapp.com',
        projectId: 'tadabbur-platform',
        storageBucket: 'tadabbur-platform.firebasestorage.app',
        messagingSenderId: '117460517014',
        appId: '1:117460517014:web:581965beab1b4670df02b7'
    };
    /* قائمة الحسابات المسموح لها كتقررها الخادم وحدو (env.HQ_DIRECTORS).
       الواجهة كتأكد بـGET /whoami، وما كتحملش عندها حتى لائحة. */
    var AUTH = { ready: false, user: null, busy: false, err: '', denied: '', denyWhy: '', ok: '', alt: false, altOpen: false, auth: null, serverOk: null };

    /* --------------------------------------------- قياس الشاشة والكاميرا */
    /* أبعاد الغرفة بعد الإسقاط (نفس زوايا الكاميرا في style.css) */
    var CAM_A = 34 * Math.PI / 180, CAM_C = Math.cos(CAM_A), CAM_S = Math.sin(CAM_A), CAM_K = Math.cos(56 * Math.PI / 180);
    function projected() {
        if (narrow() && window.HQScene.MOB) {
            var M = window.HQScene.MOB;
            var k = Math.cos(M.rx * Math.PI / 180);
            return { w: M.w + 16, h: M.h * k + M.wallH * Math.sin(M.rx * Math.PI / 180) + 30 };
        }
        var R = window.HQScene.ROOM;
        return { w: R.w * CAM_C + R.h * CAM_S + 60, h: (R.w * CAM_S + R.h * CAM_C) * CAM_K + 230 };
    }
    function narrow() { return window.innerWidth <= 820; }
    function autoZoom() {
        var st = document.getElementById('stage');
        var pw = projected();
        if (!narrow()) return 0.68;
        var w = st ? st.clientWidth : window.innerWidth - 30;
        /* نسخة الهاتف تعمر العرض: العرض هو القيد، لا الارتفاع */
        var z = (w - 2) / pw.w;
        return Math.max(0.3, Math.min(1.1, Math.round(z * 100) / 100));
    }
    /* أول ما يفتح المقر على الهاتف: أعلى المقر (الإدارة) وسط الشاشة */
    function startPan() {
        if (!narrow() || !window.HQScene.MOB) return { x: 0, y: 40 };
        var M = window.HQScene.MOB;
        var k = Math.cos(M.rx * Math.PI / 180);
        return clampPan(0, Math.round((M.h / 2 - 300) * k * autoZoom()));
    }
    function effZoom() { return state.auto ? autoZoom() : state.zoom; }
    function panLimits() {
        var st = document.getElementById('stage');
        var pw = projected();
        var w = st ? st.clientWidth : window.innerWidth;
        var h = st ? st.clientHeight : 420;
        var z = effZoom();
        return {
            mx: Math.max(30, Math.min(900, (pw.w * z - w) / 2 + 60)),
            my: Math.max(30, Math.min(700, (pw.h * z - h) / 2 + 60))
        };
    }
    function clampPan(x, y) {
        var L = panLimits();
        return { x: Math.max(-L.mx, Math.min(L.mx, x)), y: Math.max(-L.my, Math.min(L.my, y)) };
    }

    /* -------------------------------------------------------------- أدوات */

    function iso(offset) {
        var d = new Date();
        d.setDate(d.getDate() + (offset || 0));
        return d.toISOString().slice(0, 10);
    }
    function nowISO() { return new Date().toISOString(); }

    function fmt(dateStr) {
        if (!dateStr) return 'بلا موعد';
        var d = new Date(dateStr.length === 10 ? dateStr + 'T12:00:00' : dateStr);
        if (isNaN(d.getTime())) return dateStr;
        try { return d.toLocaleDateString('ar-MA', { day: 'numeric', month: 'long' }); }
        catch (e) { return dateStr; }
    }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function staffById(id) {
        for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i];
        return null;
    }

    function isOverdue(a) {
        return a.due < iso(0) && a.status !== 'approved' && a.status !== 'cancelled';
    }

    function nextStep(a) {
        if (a.status === 'assigned') return { to: 'in_progress', label: 'سجّل بدء التنفيذ' };
        if (a.status === 'in_progress' || a.status === 'returned') return { to: 'submitted', label: 'سجّل تسليماً' };
        return null;
    }

    function activeOf(staffId) {
        for (var i = 0; i < assignments.length; i++) {
            var a = assignments[i];
            if (a.staffId === staffId && (a.status === 'assigned' || a.status === 'in_progress' || a.status === 'returned')) return a;
        }
        return null;
    }
    function waitingOf(staffId) {
        for (var i = 0; i < assignments.length; i++) {
            var a = assignments[i];
            if (a.staffId === staffId && a.status === 'submitted') return a;
        }
        return null;
    }

    /* ------------------------------------------------ الشخصيات (SVG) */

    function avatar(look) {
        var L = look || {};
        var skin = L.skin || '#d9a678';
        var hair = L.hair || '#2b2320';
        var shirt = L.shirt || '#3f6b8a';
        var bottom = L.bottom || '#333a42';
        var p = [];
        p.push('<ellipse cx="32" cy="92.5" rx="15" ry="3.6" fill="rgba(37,31,33,.15)"/>');
        p.push('<rect x="26" y="62" width="7" height="27" rx="3.4" fill="' + bottom + '"/>');
        p.push('<rect x="31" y="62" width="7" height="27" rx="3.4" fill="' + bottom + '"/>');
        p.push('<rect x="23.5" y="86" width="11" height="5.4" rx="2.6" fill="#2a2320"/>');
        p.push('<rect x="29.5" y="86" width="11" height="5.4" rx="2.6" fill="#2a2320"/>');
        p.push('<rect x="14" y="37" width="7.5" height="24" rx="3.6" fill="' + shirt + '" opacity=".88"/>');
        p.push('<rect x="42.5" y="37" width="7.5" height="24" rx="3.6" fill="' + shirt + '" opacity=".88"/>');
        p.push('<rect x="19" y="32" width="26" height="34" rx="9" fill="' + shirt + '"/>');
        if (L.tie) {
            p.push('<path d="M32 32h.1" stroke="#000" stroke-width="0"/>');
            p.push('<path d="M29.5 32l2.5 3 2.5-3z" fill="#f2f0ec"/>');
            p.push('<path d="M32 35l2.6 3.2-2.6 11-2.6-11z" fill="#8f2d35"/>');
        }
        p.push('<rect x="29" y="25" width="6" height="8" rx="2" fill="' + skin + '" opacity=".95"/>');
        if (L.hijab) {
            p.push('<path d="M32 6.5c-8.4 0-14 6.3-14 14.6 0 4.7 1.8 8.7 4.7 11.5L19 48.5h26l-3.7-15.9c2.9-2.8 4.7-6.8 4.7-11.5C46 12.8 40.4 6.5 32 6.5z" fill="' + L.hijab + '"/>');
            p.push('<ellipse cx="32" cy="21" rx="8.2" ry="9.8" fill="' + skin + '"/>');
        } else {
            p.push('<circle cx="32" cy="20.5" r="11" fill="' + skin + '"/>');
            if (L.long) {
                p.push('<path d="M19 20a13 13 0 0 1 26 0v17c0 2.4-2.2 4-4 3.2V21a9 9 0 0 0-18 0v19.2c-1.8.8-4-.8-4-3.2z" fill="' + hair + '"/>');
                p.push('<path d="M21 19.6a11 11 0 0 1 22 0 13 13 0 0 0-22 0z" fill="' + hair + '"/>');
            } else {
                p.push('<path d="M21 19.4a11 11 0 0 1 22 0z" fill="' + hair + '"/>');
            }
            if (L.beard) p.push('<path d="M23.4 22.5c.7 6 4 9.3 8.6 9.3s7.9-3.3 8.6-9.3c-1.6 3.4-4.6 5-8.6 5s-7-1.6-8.6-5z" fill="' + hair + '" opacity=".92"/>');
        }
        if (L.glasses) {
            p.push('<g fill="none" stroke="#2a2320" stroke-width="1.5" opacity=".85"><circle cx="27" cy="20.5" r="3.6"/><circle cx="37" cy="20.5" r="3.6"/><path d="M30.6 20.5h2.8"/></g>');
        } else {
            p.push('<circle cx="27.4" cy="20.4" r="1.15" fill="#2a2320"/><circle cx="36.6" cy="20.4" r="1.15" fill="#2a2320"/>');
        }
        if (!L.beard) p.push('<path d="M29 26.4c1 1 4.9 1 6 0" stroke="#8a5b4a" stroke-width="1.1" fill="none" opacity=".7"/>');
        return '<svg viewBox="0 0 64 96" role="img" aria-hidden="true">' + p.join('') + '</svg>';
    }

    /* ------------------------------------------------------------ التخزين */

    function load(key, fallback) {
        try {
            var raw = window.localStorage.getItem(key);
            if (!raw) return fallback;
            var parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : fallback;
        } catch (e) { return fallback; }
    }

    var storageOK = true;
    function save(key, value) {
        try { window.localStorage.setItem(key, JSON.stringify(value)); storageOK = true; }
        catch (e) { storageOK = false; }
    }

    var assignments = load(KEY_A, null);
    var log = load(KEY_L, null);

    var SEED = [
        {
            id: 'a1', title: 'مراجعة أخطاء التعرف على الأسماء في استيراد مسار',
            brief: 'الأستاذ يشتكي من تبديل حروف في أسماء التلاميذ بعد الحقن. المطلوب جرد الحالات وتحديد سبب الخطأ.',
            outputs: 'قائمة بالحالات المتكررة، وملاحظة تقنية بالسبب المرجّح',
            due: iso(3), priority: 'مهم', staffId: 's2', status: 'in_progress', demo: true,
            history: [{ at: nowISO(), label: 'أُنشئ التكليف وأُسند إلى مسؤول النقط' }, { at: nowISO(), label: 'سجّل المدير بدء التنفيذ' }]
        },
        {
            id: 'a2', title: 'مطابقة بنك أسئلة المعين بالأطر المرجعية',
            brief: 'مراجعة أسئلة الجذع المشترك والأولى باك ومقارنتها بالأطر، مع تحديد الأسئلة الخارجة.',
            outputs: 'جدول بالأسئلة الخارجة واقتراح بدائل', due: iso(-1), priority: 'عاجل', staffId: 's1', status: 'submitted', demo: true,
            delivery: { note: 'أُنجز الجدول في نسخة إكسل: ٤٢ سؤالاً خارج الإطار، مع ١٢ بديلاً مقترحاً.', at: nowISO() },
            history: [{ at: nowISO(), label: 'أُنشئ التكليف وأُسند إلى مسؤول الفروض' }, { at: nowISO(), label: 'سجّل المدير بدء التنفيذ' }, { at: nowISO(), label: 'تسليم: جدول ٤٢ سؤالاً خارج الإطار' }]
        },
        {
            id: 'a3', title: 'فحص حفظ النقط على الهاتف',
            brief: 'التأكد من أن النقط المدخلة على الهاتف تبقى بعد إغلاق المتصفح، وعلى جهازين مختلفين.',
            outputs: 'نتيجة الفحص: يعمل أو لا يعمل، مع الخطوات', due: iso(6), priority: 'عادي', staffId: 's9', status: 'assigned', demo: true,
            history: [{ at: nowISO(), label: 'أُنشئ التكليف وأُسند إلى مسؤولة الجودة' }]
        }
    ];

    var SEED_LOG = [
        { at: nowISO(), text: 'تكليف جديد: مراجعة أخطاء التعرف على الأسماء في استيراد مسار — أُسند إلى النقط' },
        { at: nowISO(), text: 'تكليف جديد: مطابقة بنك أسئلة المعين بالأطر المرجعية — أُسند إلى الفروض' },
        { at: nowISO(), text: 'مطابقة بنك أسئلة المعين بالأطر المرجعية: تسليم' },
        { at: nowISO(), text: 'تكليف جديد: فحص حفظ النقط على الهاتف — أُسند إلى الجودة' }
    ];

    /* بلا ديمو: ما كاين حتى تكليف ولا تسليم مصطنع. كل شي كيجي من الخادم ولا من المدير. */
    SEED.length = 0;
    SEED_LOG.length = 0;

    if (!assignments) assignments = SEED.slice();
    if (!log) log = SEED_LOG.slice();

    function persist() {
        save(KEY_A, assignments);
        save(KEY_L, log);
    }

    function record(text) {
        log.unshift({ at: nowISO(), text: text });
        log = log.slice(0, 200);
    }

    /* -------------------------------------------------------------- الحالة */

    var state = {
        view: 'home',
        focus: 'all',
        pan: { x: 0, y: 40 },
        zoom: 0.68,
        auto: true,
        meetMode: '',
        meetStaff: 's1',
        micTarget: 'title',
        micErr: '',
        micOn: false,
        selected: null,
        open: null,
        filter: 'all',
        away: {},
        draft: { title: '', brief: '', outputs: '', due: iso(7), priority: 'عادي' },
        newTask: { staffId: '', title: '', brief: '', outputs: '', lesson: '', due: iso(7), priority: 'عادي' },
        delivery: '',
        review: '',
        error: '',
        msg: ''
    };

    var TILE_W = 218, TILE_H = 200, GAP_X = 26, GAP_Y = 96;

    /* ------------------------------------------------------- رسم المقر */

    function entity(id) {
        if (id === 'dir') {
            return { id: 'dir', title: DIRECTOR.title, short: 'المدير العام', floor: 3, office: 'الطابق الثالث، مكتب المدير العام',
                unit: 'منصة تَدَبُّر كلها', state: 'يعمل', look: DIRECTOR.look,
                powers: 'يصدر التكليفات ويعتمد النتائج ويقرر ما يُنشر. لا يكتب في المنصة من هنا.',
                tasks: ['إصدار التكليفات ومتابعتها', 'اعتماد ما يُنشر في المنصة', 'مراجعة حالة كل وحدة'] };
        }
        if (id === 'tm') {
            return { id: 'tm', title: LEAD.title, short: 'مدير الفريق', floor: 1, office: 'الطابق الأول، مكتب مدير الفريق',
                unit: 'دور تنسيقي بين الموظفين والمدير العام', state: 'جزئي', look: LEAD.look,
                powers: 'دور معرّف في الهيكل: يستقبل التكليف ويوزّعه على الموظفين ويتابع تقدّمه. لا يشغله أحد اليوم، والتكليفات تُسند مباشرة من المدير العام.',
                tasks: ['توزيع التكليفات على الموظفين (واجهة)', 'متابعة التقدم وتنبيه المتأخر', 'رفع ما يحتاج قراراً إلى المدير العام'] };
        }
        return staffById(id);
    }

    function tag(state_) {
        var cls = state_ === 'يعمل' ? 'ok' : state_ === 'جزئي' ? 'part' : 'none';
        return '<span class="tag ' + cls + '">' + esc(state_) + '</span>';
    }

    function plateFor(s) {
        if (state.away[s.id]) return { cls: 'away', label: 'في باحة الاستراحة', task: '', away: true };
        var a = activeOf(s.id);
        if (a) return { cls: 'busy', label: 'مشغول بتكليف', task: a.title };
        var w = waitingOf(s.id);
        if (w) return { cls: 'wait', label: 'بانتظار المراجعة', task: w.title };
        return { cls: 'free', label: 'متاح الآن', task: '' };
    }

    function plateData(id) {
        if (id === 'dir') return { name: 'المدير العام', state: 'مكتبه في المقر', tone: 'busy', task: 'يصدر التكليفات ويعتمد النتائج' };
        if (id === 'tm') return { name: 'مدير الفريق', state: 'دور تنسيقي (واجهة)', tone: 'wait', task: 'لا يشغله أحد اليوم' };
        var st = staffById(id);
        var p = plateFor(st);
        return { name: st.short, state: p.label, tone: p.cls, task: p.task };
    }

    function plateHTML(id) {
        var d = plateData(id);
        return '<button type="button" class="plate' + (state.selected === id ? ' is-sel' : '') + '" data-act="select" data-id="' + id + '">' +
            '<b>' + esc(d.name) + '</b>' +
            '<span class="st ' + d.tone + '">' + esc(d.state) + '</span>' +
            (d.task ? '<span class="tk">' + esc(d.task) + '</span>' : '') + '</button>';
    }

    function sceneHTML() {
        var ctx = { staff: STAFF, plate: plateHTML, figure: avatar, directorLook: DIRECTOR.look, leadLook: LEAD.look };
        var inner, room;
        if (narrow() && window.HQScene.mobile) {
            var m = window.HQScene.mobile(ctx);
            inner = m.html; room = m.room;
        } else {
            inner = window.HQScene.render(ctx); room = window.HQScene.ROOM;
        }
        return '<div class="camera" style="--panx:' + state.pan.x + 'px;--pany:' + state.pan.y + 'px;--zoom:' + effZoom() + '">' +
            '<div class="room" style="width:' + room.w + 'px;height:' + room.h + 'px">' + inner + '</div></div>';
    }

    function brandHTML() {
        /* الشعار الحقيقي للمنصة (assets/logo_light.png من الموقع المنشور) على لوحة فوق الحائط */
        return '<div class="brand" aria-label="شعار منصة تَدَبُّر">' +
            '<img class="blogo" src="assets/logo.webp" alt="شعار منصة تَدَبُّر"></div>';
    }

    function mobileCards() {
        var groups = [
            { key: 'content', label: 'قسم المحتوى' },
            { key: 'data', label: 'قسم البيانات والبناء' },
            { key: 'office', label: 'مكتب المدير العام ومدير الفريق' }
        ];
        var out = '';
        groups.forEach(function (g) {
            var list;
            if (g.key === 'office') {
                list = [
                    { id: 'dir', look: DIRECTOR.look, name: 'المدير العام', st: 'مكتبه في المقر', tk: 'يصدر التكليفات ويعتمد النتائج' },
                    { id: 'tm', look: LEAD.look, name: 'مدير الفريق', st: 'دور تنسيقي (واجهة)', tk: 'لا يشغله أحد اليوم' }
                ];
            } else {
                list = STAFF.filter(function (x) { return window.HQScene.zoneOf(x.id) === g.key; }).map(function (x) {
                    var pp = plateFor(x);
                    return { id: x.id, look: x.look, name: x.short, st: pp.label, tk: pp.task || 'بلا تكليف مسجّل' };
                });
            }
            out += '<h3 class="sub only-narrow">' + esc(g.label) + '</h3><div class="mcards only-narrow">' + list.map(function (c) {
                return '<button type="button" class="mcard" data-act="select" data-id="' + c.id + '" aria-pressed="' + (state.selected === c.id) + '">' +
                    '<span class="mfig">' + avatar(c.look) + '</span><span class="mtxt">' +
                    '<span class="mname">' + esc(c.name) + '</span>' +
                    '<span class="mstate">' + esc(c.st) + '</span>' +
                    '<span class="mtask">' + esc(c.tk) + '</span></span></button>';
            }).join('') + '</div>';
        });
        out += '<h3 class="sub only-narrow">قاعة الاجتماعات وباحة الاستراحة</h3><div class="mcards only-narrow">' +
            '<div class="mcard" style="cursor:default"><span class="mtxt"><span class="mname">قاعة الاجتماعات</span>' +
            '<span class="mtask">طاولة اجتماعات في قسم منفصل — عرض الحالة من صفحة الاجتماعات</span></span></div>' +
            '<div class="mcard" style="cursor:default"><span class="mtxt"><span class="mname">باحة الاستراحة</span>' +
            '<span class="mtask">أريكتان وطاولة صغيرة في ركن المقر</span></span></div></div>';
        return out;
    }

    /* ------------------------------------------------ مشهد المكتب 3D */

    var OFFICE_POS = {
        s1: [-6.4, -3.1], s4: [-3.2, -3.1], s5: [0, -3.1], s7: [3.2, -3.1], s2: [6.4, -3.1],
        s3: [-6.4, 1.4], s6: [-3.2, 1.4], s8: [0, 1.4], s9: [3.2, 1.4], s10: [6.4, 1.4],
        s11: [-6.4, 4.9], s12: [-3.2, 4.9], s13: [0, 4.9], s14: [3.2, 4.9], s15: [6.4, 4.9],
        s16: [-3.2, -5.8]
    };

    /* مواضع احتياطية للوكلاء اللي كيقترحهم وكيل الاقتراحات وكتقبلهم */
    var EXTRA_POS = [[-0.4, -5.8], [2.4, -5.8], [5.0, -5.8], [-6.4, -5.8]];

    function placeNewAgent(id) {
        for (var i = 0; i < EXTRA_POS.length; i++) {
            var p = EXTRA_POS[i];
            var taken = Object.keys(OFFICE_POS).some(function (k) {
                return OFFICE_POS[k][0] === p[0] && OFFICE_POS[k][1] === p[1];
            });
            if (!taken) { OFFICE_POS[id] = p; return true; }
        }
        return false;
    }

    var SHORT_STATE = { free: 'متاح', busy: 'مشتغل', wait: 'بانتظار', away: 'استراحة' };

    function officeOn() {
        return !!(window.HQOffice && window.HQOffice.available && window.HQOffice.available());
    }

    function shirtHex(c) {
        var n = parseInt(String(c || '').replace('#', ''), 16);
        return isNaN(n) ? 0x3f7f6b : n;
    }

    function officeAgents() {
        return STAFF.map(function (s) {
            var p = plateFor(s);
            var pos = OFFICE_POS[s.id] || [0, 0];
            return {
                id: s.id,
                name: s.short,
                x: pos[0],
                z: pos[1],
                shirt: shirtHex(s.look && s.look.shirt),
                status: { label: SHORT_STATE[p.cls] || p.label, tone: p.cls }
            };
        });
    }

    function officeChat(id) {
        if (window.HQChat && window.HQChat.open) window.HQChat.open(id);
    }

    function officeStageHTML(legacy) {
        var c = counts();
        var rows = STAFF.map(function (s) {
            var p = plateFor(s);
            return '<div class="o3d-row' + (state.selected === s.id ? ' is-sel' : '') + '">' +
                '<button type="button" class="o3d-who" data-act="ofocus" data-id="' + s.id + '">' +
                '<span class="o3d-dot ' + p.cls + '"></span>' +
                '<span class="o3d-nm">' + esc(s.short) + '</span>' +
                '<span class="o3d-st">' + esc(p.label) + '</span></button>' +
                '<button type="button" class="o3d-chat" data-act="ochat" data-id="' + s.id + '" aria-label="حوار مع ' + esc(s.short) + '">حوار</button>' +
                '</div>';
        }).join('');
        return '<div class="o3d">' +
            '<div class="o3d-head"><div><b>مقر تَدَبُّر</b><span>طابق العمل · اضغط على أي وكيل باش تحل الحوار معاه</span></div>' +
            '<span class="o3d-live"><i></i>حي</span></div>' +
            '<div class="o3d-body">' +
            '<div class="o3d-canvas" id="o3d-canvas"></div>' +
            '<aside class="o3d-side" aria-label="وكلاء المقر"><h3>الوكلاء <span>' + STAFF.length + '</span></h3>' +
            '<button type="button" class="o3d-props" data-act="agentprops">اقتراحات وكلاء جديدة</button>' +
            '<button type="button" class="o3d-props" data-act="codetask">تنفيذ على الكود (فرع + PR)</button>' + rows + '</aside>' +
            '</div>' +
            '<div class="o3d-foot">' +
            '<div class="o3d-stats"><span>مفتوح <b>' + c.open + '</b></span><span>متأخر <b>' + c.late + '</b></span>' +
            '<span>بانتظار المراجعة <b>' + c.wait + '</b></span><span>مقبول <b>' + c.done + '</b></span></div>' +
            '<div class="o3d-ctl"><button type="button" data-act="ozoom" data-z="1" aria-label="تكبير">+</button>' +
            '<button type="button" data-act="ozoom" data-z="-1" aria-label="تصغير">−</button>' +
            '<button type="button" data-act="oreset" aria-label="رجّع الكاميرا">⟲</button></div>' +
            '</div>' +
            '<div class="o3d-fallback" id="o3d-fallback" hidden>' + legacy + '</div>' +
            '</div>';
    }

    function mountOffice() {
        var host = document.getElementById('o3d-canvas');
        if (!host || !officeOn()) return;
        /* الهاتف: ما كنحمّلوش WebGL — المقر كيتعرض كقائمة وكلاء كاملة العرض */
        if (narrow()) { host.hidden = true; host.style.display = 'none'; return; }
        var fb = document.getElementById('o3d-fallback');
        var ok = false;
        try {
            ok = window.HQOffice.mount(host, {
                agents: officeAgents(),
                onSelect: function (id) { officeChat(id); }
            });
        } catch (e) { ok = false; }
        if (!ok) {
            /* المشهد ثلاثي الأبعاد ما قدرش يتحمّل: المقر كيرجع للطريق القديم كامل */
            try { window.HQOffice.destroy(); } catch (e) {}
            host.hidden = true;
            host.style.display = 'none';
            if (fb) {
                fb.hidden = false;
                fb.querySelectorAll('.only-narrow').forEach(function (el) { el.classList.remove('only-narrow'); });
                if (window.HQScene) fb.querySelectorAll('.plate').forEach(function () {});
            }
        }
    }

    function legacyStageHTML() {
        return '<h2 class="group">المقر</h2>' +
            '<div class="floors" role="tablist" aria-label="أقسام المقر">' +
            (narrow() ? window.HQScene.mobileZones : window.HQScene.ZONES).map(function (z) {
                return '<button type="button" role="tab" class="floor-tab" aria-selected="' + (state.focus === z.key) + '" data-act="focus" data-f="' + z.key + '">' + esc(z.label) + '</button>';
            }).join('') + '</div>' +

            '<div class="stage' + (narrow() ? ' portrait' : '') + '" id="stage">' + sceneHTML() + brandHTML() +
            '<div class="zoom"><button type="button" data-act="zoom" data-z="1" aria-label="تكبير">+</button>' +
            '<button type="button" data-act="zoom" data-z="-1" aria-label="تصغير">−</button></div>' +
            (narrow() ? '' : '<p class="hint">اسحب لتحريك المقر، واضغط على أي لافتة أو شخصية لتفتح بطاقتها. الاسم والحالة والمهمة فوق كل مكتب قراءة حقيقية من التكليفات المسجلة.</p>') +
            '</div>' +
            (narrow() ? '<p class="hint hint-out">اسحب بإصبعك للتنقل، وكبّر بإصبعين. اضغط على أي لافتة لتفتح بطاقة صاحبها. الاسم والحالة والمهمة فوق كل مكتب قراءة حقيقية من التكليفات المسجلة.</p>' : '');

    }

    function homeHTML() {
        var cards = STAFF.map(function (s) {
            var p = plateFor(s);
            return '<button type="button" class="card-btn" data-act="select" data-id="' + s.id + '" aria-pressed="' + (state.selected === s.id) + '">' +
                '<span class="t">' + esc(s.short) + (p.task ? ' — ' + esc(p.task) : '') + '</span>' + tag(s.state) + '</button>';
        }).join('');

        var callout = '<div class="callout"><strong>الوكلاء كيخدمو فعلاً</strong>' +
            '<p>كل وكيل من الستة عشر عندو دور مكتوب، وكينفّذ التكليف اللي كتعطيه ليه ويرجع تسليم بالنتيجة. القرار الأخير — القبول ولا الإرجاع — كيبقى بيدك، والسجل كيسجّل غير اللي وقع.</p></div>';

        var legacyStage = legacyStageHTML();
        var stageBlock = officeOn() ? officeStageHTML(legacyStage) : legacyStage;

        /* على الهاتف: المشهد أولاً حتى يظهر بلا سكرول، والملاحظة بعده */
        return (narrow() ? stageBlock + callout : callout + stageBlock) +
            mobileCards() +
            '<p class="muted only-narrow">نفس المقر كقائمة: الحالة والمهمة، وكل سطر يفتح بطاقة صاحبها.</p>' +

            '<div class="grid2">' + cards + '</div>' +

            (state.selected === 'vac' ? vacantHTML() : (state.selected ? personHTML(entity(state.selected)) : '')) +

            '<h2 class="group">الوحدات</h2>' +
            '<dl class="kv rows">' + MODULES.map(function (m) {
                return '<div><dt>' + esc(m.name) + '</dt><dd>' + tag(m.state) + '</dd></div>';
            }).join('') + '</dl>' +
            '<p class="muted">حالة الوحدات قراءة من شيفرة المنصة وموقعها المنشور، لا اختبار حي لكل شاشة.</p>';
    }

    function vacantHTML() {
        return '<h2 class="group">مكتب شاغر</h2><div class="panel">' +
            '<p><strong>مكتب بلا موظف.</strong> معروض في المقر ليُرى الفرق بين مكتب عامل ومكتب فارغ. لم يُسند إليه أي عمل، ولا يظهر في التكليفات.</p>' +
            '<p class="muted">يُشغَل عند توسيع الطاقم بموظف جديد (المرحلة التالية).</p>' +
            '<div class="row-btns"><button type="button" class="btn secondary" data-act="close">إغلاق</button></div></div>';
    }

    function personHTML(s) {
        if (!s) return '';
        var isStaff = !!staffById(s.id);
        var p = isStaff ? plateFor(s) : null;
        var floorName = window.HQScene.zoneLabel(window.HQScene.zoneOf(s.id));
        var head =
            '<div class="person-head"><span class="badge">' + (s.n || '★') + '</span>' +
            '<span class="pfig">' + avatar(s.look) + '</span>' +
            '<h3>' + esc(s.title) + '</h3>' + tag(s.state) +
            '<button type="button" class="close" data-act="close" aria-label="إغلاق البطاقة">×</button></div>';

        var statusLine = isStaff
            ? (p.task ? '<div><dt>الحالة الآن</dt><dd>' + esc(p.label) + ' — ' + esc(p.task) + '</dd></div>'
                      : '<div><dt>الحالة الآن</dt><dd>' + esc(p.label) + ' — بلا تكليف مسجّل</dd></div>')
            : '';

        var form = isStaff
            ? '<div class="row-btns" style="margin:4px 0 10px"><button type="button" class="btn secondary" data-act="ochat" data-id="' + s.id + '">حوار مع الوكيل</button></div>' +
              '<h3 class="sub">كلفه بمهمة</h3><div class="form">' +
              '<label class="field"><span>عنوان التكليف</span><input type="text" data-draft="title" value="' + esc(state.draft.title) + '" placeholder="مثال: مراجعة أسماء لوائح القسم الثاني"></label>' +
              '<label class="field"><span>المطلوب</span><textarea rows="3" data-draft="brief" placeholder="ما المطلوب بالضبط؟">' + esc(state.draft.brief) + '</textarea></label>' +
              '<label class="field"><span>المخرجات</span><textarea rows="2" data-draft="outputs" placeholder="ما الذي يجب أن يصل؟">' + esc(state.draft.outputs) + '</textarea></label>' +
              '<div class="inline">' +
              '<label class="field"><span>الموعد النهائي</span><input type="date" data-draft="due" value="' + esc(state.draft.due) + '"></label>' +
              '<label class="field"><span>الأولوية</span><select data-draft="priority">' +
              ['عادي', 'مهم', 'عاجل'].map(function (x) { return '<option' + (state.draft.priority === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') +
              '</select></label></div>' +
              '<div class="row-btns"><button type="button" class="btn" data-act="assign" data-staff="' + s.id + '">أسند التكليف</button></div>' +
              (state.error ? '<p class="error">' + esc(state.error) + '</p>' : '<p class="muted">التكليف يُسجّل في هذا المتصفح ويظهر في صفحة التكليفات.</p>') +
              '</div>'
            : '<div class="callout" style="margin-top:12px"><strong>بطاقة دور، لا وكيل من الفريق</strong><p>هذا الدور لا يستقبل تكليفات في هذه النسخة: التكليفات تُسند إلى الوكلاء الستة عشر من لوحة التكليفات أو من بطاقاتهم.</p></div>';

        return '<h2 class="group">بطاقة الموظف</h2><div class="person">' + head +
            '<dl class="kv">' +
            '<div><dt>المكتب</dt><dd>' + esc(floorName + '، ' + s.office.replace(/^الطابق \S+، /, '')) + '</dd></div>' +
            statusLine +
            '<div><dt>الوحدة التي يديرها</dt><dd>' + esc(s.unit) + '</dd></div>' +
            '<div><dt>الصلاحيات</dt><dd>' + esc(s.powers) + '</dd></div>' +
            '</dl>' +
            '<ul class="tasks">' + s.tasks.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
            form + '</div>';
    }

    /* --------------------------------------------------- صفحات التكليف */

    function staffOptions(selected, includeEmpty) {
        var out = includeEmpty ? '<option value="">— اختر موظفاً —</option>' : '';
        return out + STAFF.map(function (s) {
            return '<option value="' + s.id + '"' + (selected === s.id ? ' selected' : '') + '>' + esc(s.short + ' — ' + s.office) + '</option>';
        }).join('');
    }

    function taskHTML(a) {
        var s = staffById(a.staffId);
        var isOpen = state.open === a.id;
        var late = isOverdue(a);
        var meta = (s ? s.short : '—') + ' · ' + fmt(a.due) + (late ? ' · متأخر' : '') + (a.demo ? ' · تجريبي' : '');
        var body = '';
        if (isOpen) {
            body = '<div class="task-body">' +
                '<dl class="kv">' +
                '<div><dt>الموظف</dt><dd>' + esc((s ? s.title : '—') + (s ? ' (' + s.office + ')' : '')) + '</dd></div>' +
                '<div><dt>الأولوية</dt><dd>' + esc(a.priority) + '</dd></div>' +
                '<div><dt>الموعد</dt><dd>' + esc(fmt(a.due)) + '</dd></div>' +
                '<div><dt>المطلوب</dt><dd>' + esc(a.brief || 'لم يُكتب') + '</dd></div>' +
                '<div><dt>المخرجات</dt><dd>' + esc(a.outputs || 'لم تُكتب') + '</dd></div>' +
                '</dl>' +
                (a.audio ? '<p class="muted">اسم ملف صوتي سجّله المدير (الصوت نفسه غير محفوظ): ' + esc(a.audio) + '</p>' : '') +
                (a.delivery ? '<div class="callout"><strong>تسليم مسجّل</strong><p>' + esc(a.delivery.note) + ' — ' + esc(fmt(a.delivery.at.slice(0, 10))) + '</p>' + (a.delivery.body ? '<div style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(a.delivery.body) + '</div>' : '') + '</div>' : '') +
                (a.review ? '<div class="callout"><strong>' + (a.review.decision === 'accepted' ? 'قرار: قبول' : 'قرار: إرجاع') + '</strong><p>' + esc(a.review.comment || 'بلا تعليق') + '</p></div>' : '') +
                '<ol class="history">' + a.history.map(function (h) {
                    return '<li>' + esc(h.label) + ' <span>' + esc(fmt(h.at.slice(0, 10))) + '</span></li>';
                }).join('') + '</ol>' +
                (a.ai && a.ai.state==='error' ? '<p class="muted">التنفيذ ما تأكّدش.</p><button type="button" class="btn" data-act="retry-ai" data-id="' + esc(a.id) + '">عاود المحاولة</button>' : '') +
                stepHTML(a) +
                transferHTML(a) +
                '</div>';
        }
        return '<div class="task' + (isOpen ? ' open' : '') + '">' +
            '<button type="button" class="task-head" data-act="toggle" data-id="' + a.id + '" aria-expanded="' + isOpen + '">' +
            '<span class="task-title">' + esc(a.title) + '</span>' +
            '<span class="status ' + STATUS[a.status].cls + '">' + STATUS[a.status].label + '</span>' +
            '<span class="task-meta">' + esc(meta) + '</span></button>' + body + '</div>';
    }

    function stepHTML(a) {
        var step = a.ai && ['running','error','retry'].indexOf(a.ai.state)>=0 ? null : nextStep(a);
        var out = '';
        if (step) {
            out += '<div class="form">';
            if (step.to === 'submitted') {
                out += '<label class="field"><span>ما الذي سُلّم فعلاً</span><textarea rows="2" data-note="delivery" placeholder="مثال: جدول الأسئلة الخارجية في ملف إكسل، ٤٢ سؤالاً">' + esc(state.delivery) + '</textarea></label>';
            }
            out += '<div class="row-btns"><button type="button" class="btn" data-act="advance" data-id="' + a.id + '">' + step.label + '</button></div>';
            if (step.to === 'submitted' && !state.delivery.trim()) out += '<p class="muted">لا يُسجّل تسليم بلا وصف لما سُلّم.</p>';
            out += '</div>';
        }
        if (a.status === 'submitted') {
            out += '<div class="form">' +
                '<label class="field"><span>تعليق المراجعة</span><textarea rows="2" data-note="review" placeholder="سبب القبول أو ما يجب تصحيحه">' + esc(state.review) + '</textarea></label>' +
                '<div class="row-btns">' +
                '<button type="button" class="btn" data-act="review" data-id="' + a.id + '" data-decision="accepted">اعتمد</button>' +
                '<button type="button" class="btn secondary" data-act="review" data-id="' + a.id + '" data-decision="returned">أرجع للتصحيح</button>' +
                '</div>' +
                (!state.review.trim() ? '<p class="muted">القرار يحتاج تعليقاً مكتوباً.</p>' : '') +
                '</div>';
        }
        if (a.status !== 'approved' && a.status !== 'cancelled') {
            out += '<div class="form"><div class="row-btns"><button type="button" class="btn ghost" data-act="cancel" data-id="' + a.id + '">إلغاء التكليف</button></div></div>';
        }
        return out;
    }

    function transferHTML(a) {
        if (a.ai) return '';
        if (a.status === 'approved' || a.status === 'cancelled') return '';
        return '<div class="form" style="border-top:1px dashed var(--hair);padding-top:12px;margin-top:14px">' +
            '<label class="field"><span>نقل التكليف إلى موظف آخر</span>' +
            '<select data-transfer="' + a.id + '"><option value="">— اختر الموظف المستقبل —</option>' +
            STAFF.filter(function (s) { return s.id !== a.staffId; }).map(function (s) {
                return '<option value="' + s.id + '">' + esc(s.short + ' — ' + s.office) + '</option>';
            }).join('') + '</select></label>' +
            '<div class="row-btns"><button type="button" class="btn secondary" data-act="transfer" data-id="' + a.id + '">انقل التكليف</button></div>' +
            '</div>';
    }

    function newTaskHTML() {
        var nt = state.newTask;
        return '<div class="panel"><h3>تكليف مباشر</h3>' +
            '<p class="muted">أسند من هنا مباشرة إلى أي وكيل من الستة عشر، بلا حاجة للدخول إلى مكتبه.</p>' +
            '<div class="form">' +
            '<label class="field"><span>الموظف</span><select data-ndraft="staffId">' + staffOptions(nt.staffId, true) + '</select></label>' +
            '<label class="field"><span>عنوان التكليف</span><input type="text" data-ndraft="title" value="' + esc(nt.title) + '" placeholder="مثال: تجهيز تقرير نتائج الدورة الأولى"></label>' +
            '<label class="field"><span>المطلوب</span><textarea rows="2" data-ndraft="brief" placeholder="ما المطلوب بالضبط؟">' + esc(nt.brief) + '</textarea></label>' +
            '<label class="field"><span>المخرجات</span><textarea rows="2" data-ndraft="outputs" placeholder="ما الذي يجب أن يصل؟">' + esc(nt.outputs) + '</textarea></label>' +
            '<label class="field"><span>نص الدرس (اختياري)</span><textarea rows="4" data-ndraft="lesson" placeholder="لصق نص الجذاذة ولا الدرس هنا، باش الوكيل يخدم على المحتوى ماشي على العموميات">' + esc(nt.lesson || '') + '</textarea></label>' +
            '<div class="inline">' +
            '<label class="field"><span>الموعد النهائي</span><input type="date" data-ndraft="due" value="' + esc(nt.due) + '"></label>' +
            '<label class="field"><span>الأولوية</span><select data-ndraft="priority">' +
            ['عادي', 'مهم', 'عاجل'].map(function (x) { return '<option' + (nt.priority === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') +
            '</select></label></div>' +
            micRowHTML() +
            '<div class="row-btns"><button type="button" class="btn" data-act="assign-direct">أسند مباشرة</button></div>' +
            (state.error ? '<p class="error">' + esc(state.error) + '</p>' : '') +
            (state.msg ? '<p class="okmsg">' + esc(state.msg) + '</p>' : '') +
            '</div></div>';
    }

    function swapHTML() {
        var open = assignments.filter(function (a) { return a.status !== 'approved' && a.status !== 'cancelled'; });
        if (open.length < 2) return '';
        var opts = open.map(function (a) {
            var s = staffById(a.staffId);
            return '<option value="' + a.id + '">' + esc((s ? s.short + ': ' : '') + a.title.slice(0, 52)) + '</option>';
        }).join('');
        return '<div class="panel"><h3>تبادل مهمتين بين موظفين</h3>' +
            '<p class="muted">يُبدَّل صاحب المهمتين، ويُسجَّل التبادل في تاريخ كل مهمة وفي سجل النشاط.</p>' +
            '<div class="inline">' +
            '<label class="field"><span>المهمة الأولى</span><select data-swap="a">' + opts + '</select></label>' +
            '<label class="field"><span>المهمة الثانية</span><select data-swap="b">' + opts + '</select></label>' +
            '</div>' +
            '<div class="row-btns"><button type="button" class="btn secondary" data-act="swap">بادل بين المهمتين</button></div>' +
            '</div>';
    }

    function counts() {
        var c = { open: 0, late: 0, wait: 0, done: 0 };
        assignments.forEach(function (a) {
            if (a.status !== 'approved' && a.status !== 'cancelled') c.open++;
            if (isOverdue(a)) c.late++;
            if (a.status === 'submitted') c.wait++;
            if (a.status === 'approved') c.done++;
        });
        return c;
    }

    function tasksHTML() {
        var c = counts();
        var filters = [['all', 'الكل (' + assignments.length + ')'], ['open', 'مفتوحة (' + c.open + ')'], ['late', 'متأخرة (' + c.late + ')'], ['wait', 'بانتظار المراجعة (' + c.wait + ')'], ['done', 'مقبولة (' + c.done + ')']];
        var shown = assignments.filter(function (a) {
            if (state.filter === 'open') return a.status !== 'approved' && a.status !== 'cancelled';
            if (state.filter === 'late') return isOverdue(a);
            if (state.filter === 'wait') return a.status === 'submitted';
            if (state.filter === 'done') return a.status === 'approved';
            return true;
        });
        var demoLeft = assignments.some(function (a) { return a.demo; });

        return '<h2 class="group">التكليفات</h2>' +
            newTaskHTML() +
            '<div class="filters" role="tablist" aria-label="تصفية التكليفات">' + filters.map(function (f) {
                return '<button type="button" role="tab" class="filter" aria-selected="' + (state.filter === f[0]) + '" data-act="filter" data-f="' + f[0] + '">' + f[1] + '</button>';
            }).join('') + '</div>' +
            (shown.length ? shown.map(taskHTML).join('') : '<div class="callout"><strong>لا شيء هنا</strong><p>لا يوجد تكليف في هذا التصنيف. أنشئ واحداً من الأعلى أو من بطاقة موظف.</p></div>') +
            swapHTML() +
            '<div class="form"><div class="row-btns"><button type="button" class="btn ghost" data-act="clear-demo"' + (demoLeft ? '' : ' disabled') + '>احذف البيانات التجريبية</button></div>' +
            '<p class="muted">' + (storageOK ? 'التكليفات محفوظة في هذا المتصفح. الربط بقاعدة بيانات مشتركة هو المرحلة التالية.' : 'تعذّر الحفظ في هذا المتصفح: التغييرات تبقى حتى إغلاق الصفحة فقط.') + '</p></div>';
    }

    function boardHTML() {
        var c = counts();
        var wait = assignments.filter(function (a) { return a.status === 'submitted'; });
        var late = assignments.filter(isOverdue);

        var who = STAFF.map(function (s) {
            var p = plateFor(s);
            return '<div><dt>' + esc(s.short) + '</dt><dd>' + esc(p.label + (p.task ? ': ' + p.task : '')) + '</dd></div>';
        }).join('');

        return '<h2 class="group">لوحة المدير العام</h2>' +
            '<div class="stats">' +
            [['مفتوحة', c.open], ['متأخرة', c.late], ['بانتظار موافقتك', c.wait], ['مقبولة', c.done]].map(function (s) {
                return '<div class="stat"><b>' + s[1] + '</b><span>' + s[0] + '</span></div>';
            }).join('') + '</div>' +

            '<h3 class="sub">ما ينتظر قرارك</h3>' +
            (wait.length ? '<dl class="kv">' + wait.map(function (a) {
                return '<div><dt>' + esc(a.title) + '</dt><dd>' + esc((staffById(a.staffId) || {}).title || '') + ' — بانتظار المراجعة</dd></div>';
            }).join('') + '</dl>' : '<p>لا تسليم ينتظر المراجعة الآن.</p>') +

            '<h3 class="sub">المتأخرة</h3>' +
            (late.length ? '<dl class="kv">' + late.map(function (a) {
                return '<div><dt>' + esc(a.title) + '</dt><dd>' + esc((staffById(a.staffId) || {}).short || '') + ' · ' + esc(fmt(a.due)) + ' — متأخر</dd></div>';
            }).join('') + '</dl>' : '<p>لا تكليف متأخر.</p>') +

            '<h3 class="sub">من يعمل على ماذا</h3>' +
            '<dl class="kv rows">' + who + '</dl>' +

            '<h3 class="sub">حالة كل وحدة</h3>' +
            '<dl class="kv rows">' + MODULES.map(function (m) {
                return '<div><dt>' + esc(m.name) + '</dt><dd>' + tag(m.state) + '</dd></div>';
            }).join('') + '</dl>' +

            '<h3 class="sub">آخر ما جرى</h3>' +
            (log.length ? '<ol class="history">' + log.slice(0, 6).map(function (e) {
                return '<li>' + esc(e.text) + ' <span>' + esc(fmt(e.at.slice(0, 10))) + '</span></li>';
            }).join('') + '</ol>' : '<p>لا نشاط بعد.</p>') +
            '<p><a class="btn secondary" href="#/tasks">إدارة التكليفات</a></p>';
    }

    function logHTML() {
        return '<h2 class="group">سجل النشاط</h2>' +
            '<p class="muted">كل تغيير حالة أو نقل أو تبادل يُسجَّل هنا بالوقت. السجل لا يُحذف من الواجهة.</p>' +
            (log.length ? '<ol class="history">' + log.map(function (e) {
                return '<li>' + esc(e.text) + ' <span>' + esc(fmt(e.at.slice(0, 10))) + '</span></li>';
            }).join('') + '</ol>' : '<div class="callout"><strong>فارغ</strong><p>لم يُسجّل أي نشاط بعد. أنشئ تكليفاً أو حرّك حالة واحدة ليظهر هنا.</p></div>');
    }

    /* -------------------------------------------------------- الاجتماعات */

    function lastActivityOf(st) {
        var best = null;
        assignments.forEach(function (a) {
            if (a.staffId !== st.id) return;
            (a.history || []).forEach(function (h) {
                if (!best || h.at > best.at) best = { at: h.at, label: h.label };
            });
        });
        return best ? best.label + ' — ' + fmt(best.at.slice(0, 10)) : 'لا نشاط مسجّل';
    }

    function meetingHTML() {
        var staff = STAFF.map(function (st) { return { st: st, p: plateFor(st) }; });
        var here = staff.filter(function (x) { return x.p.cls === 'busy' || x.p.cls === 'wait'; }).length;

        var head = '<h2 class="group">الاجتماعات</h2>' +
            '<div class="panel" style="border-top-color:#2b8f66"><strong style="display:block;margin-bottom:6px">اجتماع مباشر بالصوت</strong>' +
            '<p class="muted" style="margin:0 0 10px">سول سؤالك، و2-3 وكلاء كيجاوبو واحد من بعد واحد من زاوية مناصبهم، والردود كتتقرا بالصوت.</p>' +
            '<button type="button" class="btn" data-act="live-meet" style="width:100%;min-height:48px">بدا اجتماع مباشر بالصوت</button></div>' +
            '<div class="callout"><strong>لوحة الحالة</strong>' +
            '<p>هاد اللوحة كتعرض حالة الفريق والتكليفات المسجّلة. للجواب من الوكلاء، استعمل الاجتماع المباشر فوق.</p></div>' +
            '<div class="panel"><div class="row-btns">' +
            '<button type="button" class="btn secondary" data-act="meet-all">جدول الفريق كامل</button>' +
            '<label class="field" style="max-width:280px"><span>استدعاء موظف</span>' +
            '<select data-ndraft="meetStaff">' + staffOptions(state.meetStaff, false) + '</select></label>' +
            '<button type="button" class="btn secondary" data-act="summon">استدعِ الموظف</button>' +
            '</div></div>';

        if (!state.meetMode) {
            return head + '<p class="muted">اختر «اجتماع عام» لجدول الفريق كاملاً، أو «استدعاء موظف» لبطاقة موظف واحد ومهامه.</p>';
        }

        if (state.meetMode === 'one') {
            return head + '<h3 class="sub">الموظف المستدعى</h3>' + personHTML(entity(state.meetStaff));
        }

        var rows = staff.map(function (x) {
            var open = assignments.filter(function (a) {
                return a.staffId === x.st.id && a.status !== 'approved' && a.status !== 'cancelled';
            });
            return '<tr>' +
                '<td><b>' + esc(x.st.short) + '</b><br><span class="muted">' + esc(x.st.office) + '</span></td>' +
                '<td><span class="st ' + x.p.cls + '">' + esc(x.p.label) + '</span></td>' +
                '<td>' + (open.length ? open.map(function (a) {
                    return esc(a.title) + ' <span class="status ' + STATUS[a.status].cls + '">' + STATUS[a.status].label + '</span>';
                }).join('<br>') : '<span class="muted">لا مهمة مفتوحة</span>') + '</td>' +
                '<td class="muted">' + esc(lastActivityOf(x.st)) + '</td>' +
                '</tr>';
        }).join('');

        return head +
            '<h3 class="sub">جدول الاجتماع العام — ' + here + ' من ' + STAFF.length + ' عليهم تكليف</h3>' +
            '<div class="tablewrap"><table class="meet"><thead><tr>' +
            '<th>الموظف</th><th>الحالة</th><th>المهام المفتوحة</th><th>آخر نشاط مسجّل</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
            '<p class="muted">«آخر نشاط» هو آخر سطر مسجّل في تاريخ مهام الموظف. الجدول يُقرأ من البيانات المحفوظة في هذا المتصفح.</p>';
    }

    /* --------------------------------------------------- الإدخال الصوتي */

    var recognition = null, micBase = '';

    function micSupported() {
        return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    }

    function stopMic() {
        try { if (recognition) recognition.stop(); } catch (e) {}
        recognition = null; state.micOn = false; micBase = '';
    }

    function toggleMic() {
        if (state.micOn) { stopMic(); state.micErr = ''; render(); return; }
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { state.micErr = 'الإدخال الصوتي غير مدعوم في هذا المتصفح. اكتب النص أو أرفق تسجيلاً.'; render(); return; }
        var target = state.micTarget || 'title';
        micBase = (state.newTask[target] || '').trim();
        try {
            recognition = new SR();
            recognition.lang = 'ar-MA';
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.onresult = function (e) {
                var all = '';
                for (var i = 0; i < e.results.length; i++) all += e.results[i][0].transcript + ' ';
                var val = (micBase ? micBase + ' ' : '') + all.trim();
                state.newTask[target] = val;
                var el = document.querySelector('[data-ndraft="' + target + '"]');
                if (el) el.value = val;
            };
            recognition.onerror = function (ev) {
                state.micErr = 'توقف التسجيل: ' + (ev.error || 'خطأ في الميكروفون');
                state.micOn = false; recognition = null; render();
            };
            recognition.onend = function () { state.micOn = false; recognition = null; render(); };
            recognition.start();
            state.micOn = true; state.micErr = '';
            render();
        } catch (err) {
            state.micErr = 'تعذّر تشغيل الميكروفون. تحقّق من إذن المتصفح.';
            state.micOn = false; render();
        }
    }

    function micRowHTML() {
        if (!micSupported()) {
            return '<div class="microw"><label class="field"><span>إرفاق تسجيل صوتي (يُسجَّل اسم الملف فقط، ولا يُحفظ الصوت)</span>' +
                '<input type="file" accept="audio/*" data-audio></label>' +
                '<p class="muted">الإدخال الصوتي المباشر غير مدعوم في هذا المتصفح. اكتب النص بنفسك: لا يوجد هنا تفريغ آلي للصوت، والتسجيل لا يُحوَّل إلى نص.</p></div>';
        }
        return '<div class="microw">' +
            '<button type="button" class="btn secondary mic' + (state.micOn ? ' on' : '') + '" data-act="mic">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm7 9a7 7 0 0 1-6 6.9V21h-2v-2.1A7 7 0 0 1 5 12h2a5 5 0 0 0 10 0z" fill="currentColor"/></svg>' +
            (state.micOn ? 'أوقف التسجيل' : 'تكلّم بالميكروفون') + '</button>' +
            '<label class="field micdest"><span>يُكتب في</span><select data-mictarget>' +
            '<option value="title"' + (state.micTarget === 'title' ? ' selected' : '') + '>العنوان</option>' +
            '<option value="brief"' + (state.micTarget === 'brief' ? ' selected' : '') + '>المطلوب</option>' +
            '</select></label>' +
            '<p class="muted">يتعرّف المتصفح على العربية (ar-MA) بلا خدمة مدفوعة. راجع النص بعد الكلام، ثم أسند.</p>' +
            (state.micErr ? '<p class="error">' + esc(state.micErr) + '</p>' : '') +
            '</div>';
    }

    /* ------------------------------------------------------------- العرض */

    /* ------------------------------------------------------ بوابة الحساب */

    function emailOf(u) {
        if (!u) return '';
        var em = u.email || '';
        if (!em && u.providerData && u.providerData[0]) em = u.providerData[0].email || '';
        return String(em).toLowerCase().trim();
    }
    function allowed(u) { return !!u && u.emailVerified === true && AUTH.serverOk !== false; }

    function authMsg(code, err) {
        var m = {
            'auth/unauthorized-domain': 'هاد النطاق ماشي مسموح فمشروع Firebase ديال المنصة. خاص المدير يزيده فـ Firebase Console ← Authentication ← Settings ← Authorized domains.',
            'auth/popup-blocked': 'المتصفح منع نافذة الدخول. عاود جرّب من زر «الدخول بحساب Google».',
            'auth/popup-closed-by-user': 'تسدّت نافذة الدخول قبل ما تكمل.',
            'auth/cancelled-popup-request': 'تسنّى شوية وعاود.',
            'auth/network-request-failed': 'ما كاينش اتصال بالإنترنت دابا.',
            'auth/operation-not-allowed': 'الدخول بـGoogle ماشي مفعّل فهاد المشروع.',
            'auth/internal-error': 'خطأ داخلي من خدمة الدخول. عاود جرّب.',
            'auth/invalid-email': 'الإيميل ماشي صحيح.',
            'auth/missing-password': 'كتب كلمة السر.',
            'auth/user-disabled': 'هاد الحساب موقوف. تواصل مع إدارة المنصة.',
            'auth/too-many-requests': 'محاولات كثيرة. تسنّى شوية وعاود.',
            'auth/user-not-found': 'الإيميل ولا كلمة السر ماشي صحيحين.',
            'auth/wrong-password': 'الإيميل ولا كلمة السر ماشي صحيحين.',
            'auth/invalid-credential': 'الإيميل ولا كلمة السر ماشي صحيحين.',
            'auth/invalid-login-credentials': 'الإيميل ولا كلمة السر ماشي صحيحين.',
            'auth/web-storage-unsupported': 'المتصفح مانع التخزين، والدخول ما يقدرش يتسجل.'
        };
        return m[code] || ('تعذّر الدخول: ' + (code || (err && err.message) || 'خطأ غير معروف'));
    }

    function gateHTML(inner) {
        return '<div class="gate"><div class="gatecard">' +
            '<img class="gatelogo" src="assets/logo.webp" alt="شعار منصة تَدَبُّر">' +
            '<h1>مقر تَدَبُّر الافتراضي</h1>' +
            '<p class="gatesub">منصة تَدَبُّر · نغم القيم واللسان التدبّري</p>' +
            inner + '</div></div>';
    }

    function denyText() {
        if (!AUTH.denied) return '';
        if (AUTH.denyWhy === 'verify') {
            return 'الإيميل <b dir="ltr">' + esc(AUTH.denied) + '</b> مسموح، ولكن ما تأكّدش. حلّ الرسالة اللي وصلاتك من Firebase وفعّل الحساب، ومن بعد عاود الدخول.';
        }
        return 'الحساب <b dir="ltr">' + esc(AUTH.denied) + '</b> ما عندوش صلاحية الدخول للمقر.';
    }

    /* WebView (تطبيق مدمج): Google كيمنع فيه OAuth، والنافذة المنبثقة ما كتخدمش.
       علامة أندرويد: «; wv)» فاليوزر إيجنت. علامة iOS: بلا «Safari». */
    function inWebView() {
        try {
            var ua = navigator.userAgent || '';
            if (/;\s*wv\)/i.test(ua) || /WebView/i.test(ua)) return true;
            if (/(iPhone|iPod|iPad).*AppleWebKit/i.test(ua) && !/Safari\//i.test(ua)) return true;
            return false;
        } catch (e) { return false; }
    }

    function loginHTML() {
        var gicon = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-2.8-.4-4.1H24v8.5h12.7c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.4-4.1 6.4-10.1 6.4-17.6z"/><path fill="#FBBC05" d="M10.4 28.7a14.5 14.5 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.6-5.9c-2 1.4-4.8 2.4-8.2 2.4-6.4 0-11.7-3.7-13.6-8.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
        var msg = AUTH.ok ? '<div class="gateok" id="gate-err">' + esc(AUTH.ok) + '</div>'
            : ((AUTH.denied || AUTH.err)
                ? '<div class="gateerr" id="gate-err">' + (AUTH.denied ? denyText() : esc(AUTH.err)) + '</div>'
                : '<div class="gateerr" id="gate-err" hidden></div>');
        return gateHTML(
            '<p class="gatenote">سجّل بحساب المدير ديال المنصة — نفس حساب Google اللي كتخدم بيه فالمنصة.</p>' +
            msg +
            '<button type="button" class="gbtn" data-act="signin"' + (AUTH.busy ? ' disabled' : '') + '>' +
            gicon + (AUTH.busy ? 'جاري الدخول…' : 'الدخول بحساب Google') +
            '</button>' +
            ((AUTH.busy || AUTH.alt) ? '<button type="button" class="galink" data-act="resume">وقفت النافذة؟ كمّل الدخول</button>' : '') +
            (AUTH.alt ? '<button type="button" class="galink" data-act="alt-toggle" aria-expanded="' + (AUTH.altOpen ? 'true' : 'false') + '">' +
                (AUTH.altOpen ? 'إخفاء الدخول بطريقة أخرى' : 'الدخول بطريقة أخرى') + '</button>' : '') +
            '<div class="galt"' + (AUTH.altOpen ? '' : ' hidden') + ' id="gate-alt">' +
            '<form class="gateform" id="gate-form" novalidate>' +
            '<label class="glabel" for="lg-email">الإيميل</label>' +
            '<input class="gin" id="lg-email" name="email" type="email" dir="ltr" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@gmail.com">' +
            '<label class="glabel" for="lg-pass">كلمة السر</label>' +
            '<input class="gin" id="lg-pass" name="password" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••">' +
            '<button type="submit" class="gbtn primary" id="lg-go">دخول</button>' +
            '</form>' +
            '<button type="button" class="glink" data-act="forgot">نسيت كلمة السر؟</button>' +
            '</div>' +
            '<p class="gatefoot">الدخول محصور على حسابات المدير المسجّلة فالخادم.</p>'
        );
    }

    /* الفضاء خاص بصاحب المنصة: ما كيبان والو غير هاد الشاشة */
    var PLATFORM_URL = 'https://tadabbur-platform.firebaseapp.com/';
    function blockedHTML() {
        var verify = AUTH.denyWhy === 'verify';
        return '<div class="gate"><div class="gatecard">' +
            '<img class="gatelogo" src="assets/logo.webp" alt="شعار منصة تَدَبُّر">' +
            '<h1 class="gatetitle">' + (verify ? 'فعّل حسابك أولاً' : 'هاد الفضاء خاص بصاحب المنصة') + '</h1>' +
            '<p class="gatesub">' + (verify
                ? 'وصلاتك رسالة من Firebase فيها رابط التفعيل. فعّل الحساب ومن بعد عاود الدخول.'
                : 'المقر الإداري الافتراضي ماشي مفتوح للعموم. إلا كنت صاحب المنصة، سجّل بحسابك من المنصة.') + '</p>' +
            '<a class="gbtn" style="display:inline-block;text-decoration:none;color:#0b5c3a;font-weight:700;border:1px solid #0b5c3a" href="' + PLATFORM_URL + '">رجوع للمنصة</a>' +
            (verify ? '' : '<button type="button" class="glink" data-act="signout">دخول بحساب آخر</button>') +
            '</div></div>';
    }

    function gateMsg(text, ok) {
        var el = document.getElementById('gate-err');
        if (!el) return;
        el.hidden = false;
        el.className = ok ? 'gateok' : 'gateerr';
        el.textContent = text;
    }

    function emailSignIn() {
        var auth = AUTH.auth;
        var em = String(((document.getElementById('lg-email') || {}).value) || '').trim();
        var pw = String(((document.getElementById('lg-pass') || {}).value) || '');
        if (!auth) { gateMsg('وحدة الدخول ما تحمّلاتش. عاود حلّ الصفحة.'); return; }
        if (!em) { gateMsg('كتب الإيميل.'); return; }
        if (!pw) { gateMsg('كتب كلمة السر.'); return; }
        var btn = document.getElementById('lg-go');
        if (btn) { btn.disabled = true; btn.textContent = 'جاري الدخول…'; }
        AUTH.ok = ''; AUTH.err = ''; AUTH.denied = '';
        auth.signInWithEmailAndPassword(em, pw).then(function () {
            /* onAuthStateChanged هو اللي كيكمل */
        }).catch(function (err) {
            var code = (err && err.code) || '';
            if (btn) { btn.disabled = false; btn.textContent = 'دخول'; }
            gateMsg(authMsg(code, err));
        });
    }

    function forgotPassword() {
        var auth = AUTH.auth;
        var em = String(((document.getElementById('lg-email') || {}).value) || '').trim();
        if (!auth) { gateMsg('وحدة الدخول ما تحمّلاتش. عاود حلّ الصفحة.'); return; }
        if (!em) { gateMsg('كتب الإيميل الأول، ومن بعد اضغط «نسيت كلمة السر».'); return; }
        auth.sendPasswordResetEmail(em).then(function () {
            gateMsg('صيفطنا ليك رابط فالإيميل، حلّو ودير كلمة سر جديدة.', true);
        }).catch(function (err) {
            var code = (err && err.code) || '';
            if (code === 'auth/user-not-found') {
                gateMsg('إلا كان هاد الإيميل عندو حساب، غادي توصلك رسالة فيها رابط كلمة السر.', true);
                return;
            }
            gateMsg(authMsg(code, err));
        });
    }

    function signIn() {
        var auth = AUTH.auth;
        if (!auth) { AUTH.err = 'وحدة الدخول ما تحمّلاتش. عاود حلّ الصفحة والإنترنت خدام.'; AUTH.alt = true; render(); return; }
        AUTH.busy = true; AUTH.err = ''; AUTH.denied = ''; render();
        var prov;
        try { prov = new window.firebase.auth.GoogleAuthProvider(); }
        catch (e) { AUTH.busy = false; AUTH.err = 'تعذّر تجهيز الدخول: ' + e.message; render(); return; }
        var REDIRECT_CODES = [
            'auth/popup-blocked',
            'auth/popup-closed-by-user',
            'auth/operation-not-supported-in-this-environment',
            'auth/operation-not-allowed',
            'auth/web-storage-unsupported',
            'auth/cancelled-popup-request'
        ];
        function toRedirect() {
            AUTH.busy = true;
            AUTH.err = '';
            render();
            return auth.signInWithRedirect(prov).catch(function (e) {
                AUTH.busy = false;
                AUTH.err = authMsg((e && e.code) || '', e);
                AUTH.alt = true;   /* Google طاح فعلاً: نسجّلو المخرج الاحتياطي */
                render();
            });
        }
        /* داخل WebView (بحال APK) النافذة المنبثقة ما كتخدمش: نمشيو ديريكت للـredirect */
        if (inWebView()) { toRedirect(); return; }
        /* النافذة المنبثقة كتقدر توقف بلا ما ترجع لا نجاح لا خطأ (بحال فبعض المتصفحات
           اللي كتفتح النافذة فسياق آخر). ما نخلّيوش الزر عالق على «جاري الدخول…» للأبد. */
        var settled = false;
        var timer = setTimeout(function () {
            if (settled || !AUTH.busy) return;
            AUTH.busy = false;
            AUTH.err = 'ما وصلناش رد من Google. عاود جرّب، ولا استعمل «كمّل الدخول» تحت.';
            AUTH.alt = true;
            render();
        }, 75000);
        auth.signInWithPopup(prov).then(function () {
            settled = true; clearTimeout(timer);
            /* onAuthStateChanged هو اللي كيكمل */
        }).catch(function (err) {
            settled = true; clearTimeout(timer);
            var code = (err && err.code) || '';
            var msg = String((err && err.message) || '');
            if (REDIRECT_CODES.indexOf(code) >= 0 || /disallowed_useragent|webview/i.test(msg)) {
                toRedirect();
                return;
            }
            AUTH.busy = false;
            AUTH.err = authMsg(code, err);
            AUTH.alt = true;   /* Google طاح فعلاً: نسجّلو المخرج الاحتياطي */
            render();
        });
    }

    /* كملّ الدخول اللي وصل فالخلفية (redirect) ولا اللي تسجّل من نافذة ما رجّعتش الرد. */
    function resumeSignIn() {
        var auth = AUTH.auth;
        if (!auth) { AUTH.err = 'وحدة الدخول ما تحمّلاتش. عاود حلّ الصفحة.'; render(); return; }
        AUTH.busy = true; AUTH.err = ''; render();
        auth.getRedirectResult().then(function (res) {
            if (res && res.user) { AUTH.busy = false; render(); return; }
            if (auth.currentUser) { AUTH.busy = false; render(); return; }
            AUTH.busy = false;
            AUTH.err = 'مازال ما وصلش حساب. عاود جرّب الدخول بحساب Google، ولا استعمل «الدخول بطريقة أخرى».';
            AUTH.alt = true;
            render();
        }).catch(function (e) {
            AUTH.busy = false;
            AUTH.err = authMsg((e && e.code) || '', e);
            AUTH.alt = true;
            render();
        });
    }

    function signOutUser() {
        AUTH.denied = '';
        AUTH.denyWhy = '';
        AUTH.err = '';
        AUTH.ok = '';
        AUTH.alt = false;
        AUTH.altOpen = false;
        try { if (AUTH.auth) AUTH.auth.signOut(); } catch (e) {}
    }

    /* جسر الوكلاء (ai-bridge.js) كيخدم غير على window.HQ — كنعطيوه غير للحساب المسموح */
    function syncHQ() {
        /* بطاقة الاقتراحات وشارة الوكيل كيجيو من ai-bridge.js: كنخفيوهم قبل الدخول */
        try { document.documentElement.classList.toggle('hq-authed', !!(AUTH.user && allowed(AUTH.user))); } catch (e) {}
        if (AUTH.user && allowed(AUTH.user)) {
            window.HQ = {
                addAgent: function (meta) {
                    if (!meta || !meta.id) return false;
                    if (STAFF.some(function (x) { return x.id === meta.id; })) return true;
                    STAFF.push({
                        id: meta.id,
                        n: STAFF.length + 1,
                        title: meta.title,
                        short: meta.title.replace(/^مسؤول\s+/, 'مسؤول '),
                        floor: 2,
                        office: 'مكتب جديد',
                        unit: meta.why || 'منصب مقترح ومقبول من المدير',
                        state: 'يعمل',
                        powers: 'وكيل جديد: كيستقبل التكليفات وكيجاوب من تخصصو',
                        tasks: (meta.tasks && meta.tasks.length) ? meta.tasks : ['مهام المنصب كتتحدد فالتكليف'],
                        look: { skin: '#c98d63', hair: '#241d1a', shirt: '#4a6b8a', bottom: '#2f3b45', h: 1 }
                    });
                    placeNewAgent(meta.id);
                    render();
                    return true;
                },
                sessionId: AUTH.user.uid,
                getToken: AUTH.user.getIdToken.bind(AUTH.user),
                get assignments() { return assignments; },
                persist: persist, record: record, render: render, staff: STAFF, nowISO: nowISO
            };
        } else {
            try { window.HQ = null; } catch (e) {}
        }
    }

    function authBoot() {
        var fb = window.firebase;
        if (!fb || !fb.initializeApp) {
            AUTH.ready = true;
            AUTH.err = 'وحدة الدخول ما تحمّلاتش (غالباً أول زيارة بلا إنترنت). عاود حلّ الصفحة والإنترنت خدام.';
            render();
            return;
        }
        try { if (!fb.apps.length) fb.initializeApp(FIREBASE_CONFIG); } catch (e) {}
        var auth;
        try { auth = fb.auth(); }
        catch (e) { AUTH.ready = true; AUTH.err = 'تعذّر تشغيل الدخول: ' + e.message; render(); return; }
        AUTH.auth = auth;
        /* الجلسة كتبقى محفوظة فهاد الجهاز: ما كيعاودش يسجّل فكل مرة */
        try { auth.setPersistence(fb.auth.Auth.Persistence.LOCAL); } catch (e) {}
        auth.onAuthStateChanged(function (u) {
            AUTH.ready = true;
            AUTH.busy = false;
            AUTH.user = u || null;
            if (u && u.emailVerified !== true) {
                AUTH.denied = emailOf(u);
                AUTH.denyWhy = 'verify';
                AUTH.user = null;
                try { auth.signOut(); } catch (e) {}
            }
            if (u && u.emailVerified === true) {
                AUTH.serverOk = null;
                verifyAccess(u);
            }
            if (u && allowed(u)) { AUTH.denied = ''; AUTH.denyWhy = ''; AUTH.err = ''; AUTH.ok = ''; AUTH.alt = false; AUTH.altOpen = false; }
            syncHQ();
            route();
        });
        try {
            auth.getRedirectResult().catch(function (e) {
                var code = (e && e.code) || '';
                if (!code) return;
                AUTH.busy = false;
                AUTH.err = authMsg(code, e);
                AUTH.alt = true;   /* الرجوع من Google طاح: المخرج الاحتياطي */
                render();
            });
        } catch (e) {}
    }

    /* الخادم هو اللي كيقرر شكون مسموح: GET /whoami بالتوكن ديال الجلسة */
    function verifyAccess(u) {
        var base = 'https://tadabbur-hq-api.bzannouti5.workers.dev';
        var done = function () { AUTH.ready = true; syncHQ(); route(); };
        Promise.resolve().then(function () { return u.getIdToken(); }).then(function (t) {
            return fetch(base + '/whoami', { headers: { authorization: 'Bearer ' + t } });
        }).then(function (r) {
            if (r.ok) { AUTH.serverOk = true; AUTH.denied = ''; AUTH.denyWhy = ''; return; }
            AUTH.serverOk = false;
            AUTH.denied = emailOf(u);
            AUTH.denyWhy = 'nope';
            AUTH.user = null;
            try { if (AUTH.auth) AUTH.auth.signOut(); } catch (e) {}
        }).catch(function () { AUTH.serverOk = null; }).then(done);
    }

    function render() {
        var app = document.getElementById('app');
        /* ما كاين والو قبل ما يتأكد الحساب: لا شاشة، لا قائمة، لا زر */
        if (AUTH.denied || AUTH.serverOk === false) { app.innerHTML = blockedHTML(); return; }
        if (!AUTH.ready) { app.innerHTML = gateHTML('<p class="gatenote">كنشوفو الحساب…</p>'); return; }
        if (!AUTH.user) { app.innerHTML = loginHTML(); return; }
        if (!allowed(AUTH.user)) { app.innerHTML = blockedHTML(); return; }
        var c = counts();
        var view = state.view;
        var body = view === 'tasks' ? tasksHTML() : view === 'board' ? boardHTML() : view === 'log' ? logHTML() : view === 'meeting' ? meetingHTML() : homeHTML();

        var nav = [['home', '#/', 'المقر'], ['tasks', '#/tasks', 'التكليفات'], ['meeting', '#/meeting', 'الاجتماعات'], ['board', '#/board', 'لوحة المدير'], ['log', '#/log', 'سجل النشاط']]
            .map(function (t) {
                return '<a href="' + t[1] + '"' + (view === t[0] ? ' aria-current="page"' : '') + '>' + t[2] + '</a>';
            }).join('');
        /* شريط سفلي للهاتف: نفس الأقسام، أهداف لمس كبيرة، بلا سكرول أفقي */
        var bIcon = {
            home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
            tasks: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="m8 13 2.5 2.5L16 10"/>',
            mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/>',
            meeting: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="17.5" cy="9.5" r="2.5"/>',
            board: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
            log: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>'
        };
        var icon = function (k) {
            return '<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
                'stroke-linecap="round" stroke-linejoin="round">' + bIcon[k] + '</svg></i>';
        };
        var bottomNav = [['home', '#/', 'المقر'], ['tasks', '#/tasks', 'التكليفات'], ['mic', '', 'صوت'],
            ['meeting', '#/meeting', 'الاجتماعات'], ['board', '#/board', 'المدير'], ['log', '#/log', 'السجل']]
            .map(function (t) {
                if (t[0] === 'mic') {
                    return '<button type="button" class="bnav-mic" data-hq-mic aria-label="بدا تسجيل تكليف بالصوت">' +
                        icon('mic') + '<span>' + t[2] + '</span></button>';
                }
                return '<a href="' + t[1] + '"' + (view === t[0] ? ' aria-current="page"' : '') + '>' +
                    icon(t[0]) + '<span>' + t[2] + '</span></a>';
            }).join('');

        document.getElementById('app').innerHTML =
            '<header class="topbar"><div class="tb">' +
            '<div class="brandrow">' +
            '<img class="logoimg" src="assets/logo.webp" alt="شعار منصة تَدَبُّر">' +
            '<div class="titles"><h1>المقر الإداري الافتراضي</h1>' +
            '<p class="sub">منصة تَدَبُّر · نغم القيم واللسان التدبّري</p></div>' +
            '<div class="facts" dir="rtl"><span class="fchip" dir="rtl">مفتوح <b>' + c.open + '</b></span>' +
            '<span class="fchip wait" dir="rtl">بانتظار قرارك <b>' + c.wait + '</b></span>' +
            '<span class="fchip me" dir="ltr" title="الحساب المتصل">' + esc(emailOf(AUTH.user)) + '</span>' +
            '<button type="button" class="fchip out" data-act="signout">خروج</button></div>' +
            '</div>' +
            '<nav class="tabs" aria-label="أقسام المقر">' + '<button type="button" data-hq-chat>حوار مع وكيل</button>' + nav + '</nav>' +
            '</div>' +
            '<nav class="bottomnav" id="hq-bottomnav" aria-label="تنقل سريع">' + bottomNav + '</nav>' +
            '</header>' +
            '<div class="wrap">' +
            (view === 'home' && !narrow() ? '<p class="intro">مقر ثلاثي الأبعاد يتنقل فيه المدير: ستة عشر وكيلاً (رجال ونساء) فوق كل واحد اسمه وحالته ومهمته الحالية، ومكتب المدير العام، ومكتب مدير الفريق، ومكتب شاغر، وباحة استراحة. التكليفات تُسجَّل وتُسند وتُنقل وتُتبادل، ولوحة تعرض ما يجري فعلاً.</p>' : '') +
            body +
            '<footer>الوكلاء كينفّذو التكليفات عبر الـWorker ويرجعو التسليم، والحوار معاهم كيتحفظ. التكليفات وحالاتها محفوظة في هذا المتصفح. لا كتابة على منصة تَدَبُّر من هنا.</footer>' +
            '</div>';

        try { document.body.classList.toggle('hq-dark', view === 'home' && officeOn()); } catch (e) {}
        if (view === 'home') mountOffice();

        /* التبويبات: سطر واحد يتمرّر — نجرّ التبويب الحالي للمرأى */
        (function () {
            var strip = document.querySelector('nav.tabs');
            if (!strip || !narrow()) return;
            var act = strip.querySelector('a[aria-current="page"]');
            if (!act) return;
            var sr = strip.getBoundingClientRect(), ar = act.getBoundingClientRect();
            if (ar.left < sr.left || ar.right > sr.right) {
                strip.scrollLeft += (ar.left - sr.left) - (sr.width - ar.width) / 2;
            }
        })();

        var stage = document.getElementById('stage');
        if (stage) {
            if (state.auto && !state._panned) { state.pan = startPan(); state._panned = true;
                var cm = stage.querySelector('.camera');
                if (cm) { cm.style.setProperty('--panx', state.pan.x + 'px'); cm.style.setProperty('--pany', state.pan.y + 'px'); cm.style.setProperty('--zoom', effZoom()); }
            }
            attachDrag(stage);
        }
    }

    /* ------------------------------------------------------------ التفاعل */

    function attachDrag(stage) {
        var pts = {}, mode = '', start = null;

        function ids() { return Object.keys(pts); }
        function dist() {
            var k = ids(); if (k.length < 2) return 0;
            var a = pts[k[0]], b = pts[k[1]];
            return Math.hypot(a.x - b.x, a.y - b.y);
        }
        function cam() { return stage.querySelector('.camera'); }
        function paint() {
            var c = cam();
            if (!c) return;
            c.style.setProperty('--panx', state.pan.x + 'px');
            c.style.setProperty('--pany', state.pan.y + 'px');
            c.style.setProperty('--zoom', effZoom());
        }

        stage.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button')) return;
            pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var k = ids();
            if (k.length === 1) {
                mode = 'pan';
                start = { x: e.clientX, y: e.clientY, px: state.pan.x, py: state.pan.y };
            } else if (k.length === 2) {
                mode = 'pinch';
                start = { d: dist() || 1, z: effZoom() };
            }
            if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
        });

        stage.addEventListener('pointermove', function (e) {
            if (!pts[e.pointerId]) return;
            pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            if (mode === 'pan' && ids().length === 1) {
                state.pan = clampPan(start.px + (e.clientX - start.x), start.py + (e.clientY - start.y));
                paint();
            } else if (mode === 'pinch' && ids().length >= 2) {
                var z = Math.max(0.18, Math.min(narrow() ? 1.25 : 1.6, Math.round(start.z * (dist() / start.d) * 100) / 100));
                state.auto = false; state.zoom = z;
                state.pan = clampPan(state.pan.x, state.pan.y);
                paint();
            }
        });

        function up(e) {
            delete pts[e.pointerId];
            var k = ids();
            if (k.length === 0) { mode = ''; start = null; }
            else if (k.length === 1) {
                mode = 'pan';
                start = { x: pts[k[0]].x, y: pts[k[0]].y, px: state.pan.x, py: state.pan.y };
            }
        }
        stage.addEventListener('pointerup', up);
        stage.addEventListener('pointercancel', up);
        stage.addEventListener('lostpointercapture', up);

        /* بعد تدوير الهاتف أو تغيير المقاس: أعد حساب الملاءمة إن لم يكبّر المدير بيده */
        var rt = null;
        window.addEventListener('resize', function () {
            clearTimeout(rt);
            rt = setTimeout(function () {
                var s2 = document.getElementById('stage');
                if (!s2) return;
                if (state.auto) { state.pan = clampPan(0, narrow() ? 0 : 40); }
                else { state.pan = clampPan(state.pan.x, state.pan.y); }
                paint();
            }, 220);
        });
    }

    function find(id) {
        for (var i = 0; i < assignments.length; i++) if (assignments[i].id === id) return assignments[i];
        return null;
    }

    function act(name, el) {
        var id = el.getAttribute('data-id');
        if (name === 'signin') { signIn(); return; }
        if (name === 'ofocus') {
            state.selected = id;
            if (window.HQOffice && window.HQOffice.focus) window.HQOffice.focus(id);
            document.querySelectorAll('.o3d-row').forEach(function (row) {
                var b = row.querySelector('[data-act="ofocus"]');
                row.classList.toggle('is-sel', !!(b && b.getAttribute('data-id') === id));
            });
            return;
        }
        if (name === 'ochat') { officeChat(id); return; }
        if (name === 'agentprops') { if (window.HQProps && window.HQProps.open) window.HQProps.open(); return; }
        if (name === 'ozoom') { if (window.HQOffice && window.HQOffice.zoomBy) window.HQOffice.zoomBy(el.getAttribute('data-z') === '1' ? 1 : -1); return; }
        if (name === 'oreset') { if (window.HQOffice && window.HQOffice.reset) window.HQOffice.reset(); return; }
        if (name === 'resume') { resumeSignIn(); return; }
        if (name === 'retry-ai') { var retry=find(id); if(retry && retry.ai && retry.ai.state==='error'){ retry.ai={state:'retry'};persist();render(); } return; }
        if (name === 'signout') { signOutUser(); return; }
        if (name === 'forgot') { forgotPassword(); return; }
        if (name === 'alt-toggle') {
            AUTH.altOpen = !AUTH.altOpen;
            render();
            return;
        }
        if (name !== 'assign' && name !== 'assign-direct') { state.error = ''; }
        if (name !== 'assign-direct') { state.msg = ''; }

        if (name === 'focus') {
            var f = el.getAttribute('data-f');
            state.focus = f;
            if (f === 'all') {
                state.auto = true; state.zoom = 0.68;
                state.pan = startPan();
            } else if (narrow() && window.HQScene.mobileFocus) {
                var om = window.HQScene.mobileFocus(f, Math.max(0.55, autoZoom()));
                state.auto = false; state.pan = clampPan(om.x, om.y); state.zoom = om.zoom;
            } else {
                var off = window.HQScene.focusOffset(f);
                state.auto = false; state.pan = { x: off.x, y: off.y }; state.zoom = off.zoom;
            }
            render();
        }
        else if (name === 'codetask') {
            if (window.HQCode && window.HQCode.open) window.HQCode.open();
        }
        else if (name === 'live-meet') {
            if (window.HQMeet && window.HQMeet.panel) window.HQMeet.panel();
            else if (window.HQMeet && window.HQMeet.live) window.HQMeet.live();
        }
        else if (name === 'meet-all') { state.meetMode = 'all'; state.selected = null; render(); }
        else if (name === 'summon') { state.meetMode = 'one'; state.selected = state.meetStaff; render(); }
        else if (name === 'mic') { toggleMic(); }
        else if (name === 'zoom') {
            var step = narrow() ? 0.14 : 0.08;
            var base = effZoom();
            state.auto = false;
            state.zoom = Math.max(0.18, Math.min(narrow() ? 1.25 : 1.6, Math.round((base + (el.getAttribute('data-z') === '1' ? step : -step)) * 100) / 100));
            var cam = document.querySelector('.camera');
            if (cam) { cam.style.setProperty('--zoom', state.zoom); }
            var p2 = clampPan(state.pan.x, state.pan.y);
            state.pan = p2;
            if (cam) { cam.style.setProperty('--panx', p2.x + 'px'); cam.style.setProperty('--pany', p2.y + 'px'); }
        }
        else if (name === 'select') {
            state.selected = id; state.open = null; render();
            if (narrow()) {
                var card = document.querySelector('.person');
                if (card && card.scrollIntoView) { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            }
        }
        else if (name === 'close') { state.selected = null; render(); }
        else if (name === 'assign') { createAssignment(el.getAttribute('data-staff'), state.draft, 'card'); }
        else if (name === 'assign-direct') { createAssignment(state.newTask.staffId, state.newTask, 'direct'); }
        else if (name === 'transfer') { transferTask(id); }
        else if (name === 'swap') { swapTasks(); }
        else if (name === 'toggle') { state.open = state.open === id ? null : id; state.delivery = ''; state.review = ''; render(); }
        else if (name === 'advance') { advance(id); }
        else if (name === 'review') { decide(id, el.getAttribute('data-decision')); }
        else if (name === 'cancel') { cancel(id); }
        else if (name === 'filter') { state.filter = el.getAttribute('data-f'); render(); }
        else if (name === 'clear-demo') { clearDemo(); }
    }

    function createAssignment(staffId, draft, mode) {
        var title = (draft.title || '').trim();
        if (!staffId) { state.error = 'اختر الموظف أولاً.'; render(); return; }
        if (!title) { state.error = 'اكتب عنوان التكليف أولاً.'; render(); return; }
        if(title.length>250 || (draft.brief||'').length>6000 || (draft.outputs||'').length>1000){state.error='التكليف طويل بزاف. نقص من العنوان أو التفاصيل.';render();return;}
        var s = staffById(staffId);
        if (!s) { state.error='اختار وكيل من الفريق.';render();return; }
        var a = {
            id: 'a-' + crypto.randomUUID(),
            title: title,
            brief: (draft.brief || '').trim(),
            outputs: (draft.outputs || '').trim(),
            due: draft.due || iso(7),
            priority: draft.priority || 'عادي',
            staffId: staffId,
            audio: (draft.audio || ''),
            status: 'assigned',
            history: [{ at: nowISO(), label: 'أُنشئ التكليف وأُسند إلى ' + (s ? s.short : 'موظف') }]
        };
        assignments.unshift(a);
        record('تكليف جديد: ' + a.title + ' — أُسند إلى ' + (s ? s.short : 'موظف'));
        if (mode === 'direct') {
            state.newTask = { staffId: staffId, title: '', brief: '', outputs: '', lesson: '', due: iso(7), priority: 'عادي' };
            state.open = a.id;
            state.msg = 'أُسند التكليف إلى ' + (s ? s.short : 'الموظف') + ' وسُجّل في القائمة.';
        } else {
            state.draft = { title: '', brief: '', outputs: '', due: iso(7), priority: 'عادي' };
            state.open = a.id;
        }
        state.error = '';
        persist(); render();
    }

    function transferTask(id) {
        var a = find(id);
        if (!a) return;
        var sel = document.querySelector('[data-transfer="' + id + '"]');
        var to = sel ? sel.value : '';
        if (!to) { state.error = 'اختر الموظف المستقبل أولاً.'; render(); return; }
        var from = staffById(a.staffId), dest = staffById(to);
        if (!dest) { state.error = 'الموظف المستقبل غير معروف.'; render(); return; }
        a.staffId = dest.id;
        a.history.push({ at: nowISO(), label: 'نُقل التكليف من ' + (from ? from.short : '—') + ' إلى ' + dest.short });
        record(a.title + ': نُقل من ' + (from ? from.short : '—') + ' إلى ' + dest.short);
        state.msg = 'نُقل التكليف إلى ' + dest.short + ' وسُجّل في تاريخه.';
        persist(); render();
    }

    function swapTasks() {
        var sa = document.querySelector('[data-swap="a"]');
        var sb = document.querySelector('[data-swap="b"]');
        var ida = sa ? sa.value : '', idb = sb ? sb.value : '';
        if (!ida || !idb) { state.error = 'اختر المهمتين أولاً.'; render(); return; }
        if (ida === idb) { state.error = 'اختر مهمتين مختلفتين.'; render(); return; }
        var A = find(ida), B = find(idb);
        if (!A || !B) return;
        if(A.ai||B.ai){state.error='ما يمكنش تبدّل الوكيل لتكليف بدا عند الذكاء الاصطناعي. دير تكليف جديد للوكيل الآخر.';render();return;}
        if (A.staffId === B.staffId) { state.error = 'المهمتان عند الموظف نفسه، فلا شيء يُبادل.'; render(); return; }
        var sA = staffById(A.staffId), sB = staffById(B.staffId);
        A.staffId = sB.id; B.staffId = sA.id;
        A.history.push({ at: nowISO(), label: 'تبادل: نُقل إلى ' + sB.short + ' مقابل «' + B.title + '»' });
        B.history.push({ at: nowISO(), label: 'تبادل: نُقل إلى ' + sA.short + ' مقابل «' + A.title + '»' });
        record('تبادل مهمتين: «' + A.title + '» إلى ' + sB.short + '، و«' + B.title + '» إلى ' + sA.short);
        state.msg = 'تم التبادل وسُجّل في تاريخ المهمتين.';
        persist(); render();
    }

    function advance(id) {
        var a = find(id);
        if (!a) return;
        var step = nextStep(a);
        if (!step) return;
        if (step.to === 'submitted') {
            var note = state.delivery.trim();
            if (!note) { render(); return; }
            a.delivery = { note: note, at: nowISO() };
            a.history.push({ at: nowISO(), label: 'تسليم: ' + note });
            state.delivery = '';
        } else {
            a.history.push({ at: nowISO(), label: 'سجّل المدير بدء التنفيذ' });
        }
        a.status = step.to;
        record(a.title + ': ' + step.label);
        persist(); render();
    }

    function decide(id, decision) {
        var a = find(id);
        if (!a) return;
        var note = state.review.trim();
        if (!note) { render(); return; }
        a.review = { decision: decision, comment: note, at: nowISO() };
        a.status = decision === 'accepted' ? 'approved' : 'returned';
        a.history.push({ at: nowISO(), label: decision === 'accepted' ? 'قرار المدير: قبول' : 'قرار المدير: إرجاع — ' + note });
        record(a.title + ': ' + (decision === 'accepted' ? 'قُبل' : 'أُرجع للتصحيح'));
        state.review = '';
        persist(); render();
    }

    function cancel(id) {
        var a = find(id);
        if (!a) return;
        a.status = 'cancelled';
        a.history.push({ at: nowISO(), label: 'أُلغي التكليف' });
        record(a.title + ': أُلغي');
        persist(); render();
    }

    function clearDemo() {
        assignments = assignments.filter(function (a) { return !a.demo; });
        record('حُذفت البيانات التجريبية');
        persist(); render();
    }

    /* ------------------------------------------- حركة تنقل توضيحية فقط */

    var motionTimer = null, motionTick = 0;

    function stepMotion() {
        if (document.hidden) return;
        motionTick++;
        var awayIds = Object.keys(state.away);
        if (awayIds.length && (awayIds.length >= 2 || motionTick % 3 === 0)) {
            delete state.away[awayIds[0]];
        } else {
            var free = STAFF.filter(function (s) { return !state.away[s.id] && !activeOf(s.id) && !waitingOf(s.id); });
            if (free.length) state.away[free[Math.floor(Math.random() * free.length)].id] = true;
        }
        if (state.view !== 'home') return;
        var ae = document.activeElement;
        if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
        render();
    }

    function startMotion() {
        if (motionTimer) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        motionTimer = setInterval(stepMotion, 9000);
    }

    /* ------------------------------------------------------------- التشغيل */

    function route() {
        var h = (location.hash || '#/').replace(/^#/, '');
        if (h.indexOf('/tasks') === 0) state.view = 'tasks';
        else if (h.indexOf('/board') === 0) state.view = 'board';
        else if (h.indexOf('/log') === 0) state.view = 'log';
        else if (h.indexOf('/meeting') === 0) state.view = 'meeting';
        else state.view = 'home';
        state.error = '';
        state.msg = '';
        render();
        window.scrollTo(0, 0);
    }

    /* ملي ترجع للصفحة بعد نافذة Google، جرّب تكمّل الدخول بوحدك. */
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && AUTH.busy && AUTH.auth) {
            AUTH.auth.getRedirectResult().then(function (res) {
                if ((res && res.user) || AUTH.auth.currentUser) { AUTH.busy = false; render(); }
            }).catch(function () {});
        }
    });

    document.addEventListener('submit', function (e) {
        var f = e.target;
        if (f && f.id === 'gate-form') { e.preventDefault(); emailSignIn(); }
    });

    document.addEventListener('click', function (e) {
        var el = e.target.closest('[data-act]');
        if (!el) return;
        if (el.tagName === 'A') return;
        e.preventDefault();
        act(el.getAttribute('data-act'), el);
    });

    document.addEventListener('input', function (e) {
        var el = e.target;
        var d1 = el.getAttribute('data-draft');
        if (d1) { state.draft[d1] = el.value; return; }
        var d2 = el.getAttribute('data-ndraft');
        if (d2) { state.newTask[d2] = el.value; return; }
        var note = el.getAttribute('data-note');
        if (note === 'delivery') state.delivery = el.value;
        if (note === 'review') state.review = el.value;
    });

    document.addEventListener('change', function (e) {
        var el = e.target;
        var d1 = el.getAttribute('data-draft');
        if (d1) { state.draft[d1] = el.value; return; }
        if (el.hasAttribute('data-mictarget')) { state.micTarget = el.value; return; }
        if (el.hasAttribute('data-audio')) {
            var f = el.files && el.files[0];
            state.newTask.audio = f ? f.name : '';
            return;
        }
        var d2 = el.getAttribute('data-ndraft');
        if (d2) {
            if (d2 === 'meetStaff') { state.meetStaff = el.value; return; }
            state.newTask[d2] = el.value;
        }
    });

    window.addEventListener('hashchange', route);
    try {
        var mf = /[?&]f=([0-3])/.exec(location.search);
        if (mf) state.floor = parseInt(mf[1], 10);
    } catch (e) {}
    syncHQ();

    startMotion();
    authBoot();
})();

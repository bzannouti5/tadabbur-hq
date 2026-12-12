/* مقر تَدَبُّر الافتراضي — تطبيق صفحة واحدة، JavaScript خالص بلا أي مكتبة.
   الحالة تُحفظ في هذا المتصفح (localStorage). لا اتصال بأي خدمة خارجية. */
(function () {
    'use strict';

    /* ------------------------------------------------------------ البيانات */

    var STAFF = [
        { id: 's1', n: 1, title: 'مسؤول الفروض والاختبارات', short: 'الفروض', floor: 1, office: 'مكتب ١', unit: 'المعين (٣ شاشات)', state: 'يعمل', powers: 'يفتح تكليفات على وحدة المعين ويقترح نماذج للمراجعة، ولا ينشر شيئاً بنفسه', tasks: ['تطوير بنك الأسئلة ومراجعة توزيعها', 'مطابقة الفروض للأطر المرجعية', 'اختبار آليات التوليد وأدوات التصحيح'] },
        { id: 's4', n: 4, title: 'مسؤول الملخصات والدروس', short: 'الملخصات', floor: 1, office: 'مكتب ٢', unit: 'ملخصات القرآن والدروس والبطاقات', state: 'يعمل', powers: 'يقترح تعديلات محتوى، والنشر بعد موافقتك', tasks: ['تنظيم الدروس حسب المستوى والمدخل', 'مراجعة المحتوى وربطه بالأطر المرجعية', 'مراقبة جودة المحتوى'] },
        { id: 's5', n: 5, title: 'مسؤول النصوص والمراجع', short: 'النصوص', floor: 1, office: 'مكتب ٣', unit: 'دفاتر النصوص وتجاوزات الدروس', state: 'جزئي', powers: 'يجهّز النصوص ومراجعها، ولا تُنشر إلا بمصادقة بشرية', tasks: ['إدارة النصوص القرآنية والحديثية', 'تنظيم المراجع ومراجعة التوثيق', 'سلامة الكتابة والتشكيل'] },
        { id: 's7', n: 7, title: 'مسؤول السيرة والأطلس', short: 'السيرة', floor: 1, office: 'مكتب ٤', unit: 'ملخصات السيرة (الأطلس غير موجود)', state: 'جزئي', powers: 'يراجع المعلومات التاريخية ويوثقها؛ الأطلس مشروع لم يبنَ بعد', tasks: ['توثيق المعلومات والتسلسل الزمني', 'مراجعة دقة المواقع والمسافات', 'ضوابط عدم تجسيد الأنبياء والصحابة'] },
        { id: 's2', n: 2, title: 'مسؤول النقط والتلاميذ', short: 'النقط', floor: 2, office: 'مكتب ٥', unit: 'دفتر التنقيط وحقن مسار', state: 'يعمل', powers: 'يراجع مسار النقط والحفظ، ولا يكتب في بيانات أستاذ دون طلبه', tasks: ['دفتر التنقيط ولوائح التلاميذ', 'إدخال النقط وحساب المعدلات', 'المسح الذكي للوائح (غير موجود بعد)'] },
        { id: 's3', n: 3, title: 'مسؤول التقارير والإحصائيات', short: 'التقارير', floor: 2, office: 'مكتب ٦', unit: 'شاشة التقارير وتقارير مسار', state: 'جزئي', powers: 'يقرأ نتائج الوحدات ويجهّز تقارير للمراجعة', tasks: ['التقارير التربوية وتقارير الأقسام', 'تحليل النتائج ومؤشرات الأداء', 'التصدير والطباعة'] },
        { id: 's6', n: 6, title: 'مسؤول الجداول والتخطيط', short: 'الجداول', floor: 2, office: 'مكتب ٧', unit: 'التوزيع السنوي واستعمال الزمن', state: 'يعمل', powers: 'يراجع التخطيط مقابل الإنجاز ويقترح تصحيحاً', tasks: ['استعمال الزمن والتوزيع السنوي', 'المذكرة اليومية والجدولة الأسبوعية', 'الحصص المنجزة والمتبقية'] },
        { id: 's8', n: 8, title: 'مسؤول التطوير والبرمجة', short: 'التطوير', floor: 2, office: 'مكتب ٨', unit: 'المستودع نفسه', state: 'جزئي', powers: 'لا يعدّل ملفات الإنتاج مباشرة: كل تغيير في فرع مع مراجعة وموافقتك', tasks: ['تطوير البنية والوحدات الجديدة', 'معالجة الأخطاء وتحسين الأداء', 'الحفاظ على استقرار المشروع'] },
        { id: 's9', n: 9, title: 'مسؤول الجودة والاختبارات', short: 'الجودة', floor: 2, office: 'مكتب ٩', unit: 'لا شيء قائم اليوم', state: 'غير موجود', powers: 'يسجل الأخطاء ويوثقها؛ لا اختبار آلي في المنصة اليوم', tasks: ['اختبار كل وحدة واكتشاف الأخطاء', 'اختبار الهاتف والحاسوب', 'سلامة حفظ البيانات والصلاحيات'] },
        { id: 's10', n: 10, title: 'مسؤول المستخدمين والدعم', short: 'الدعم', floor: 2, office: 'مكتب ١٠', unit: 'لوحة إدارة المستخدمين', state: 'جزئي', powers: 'يقرأ حسابات الأساتذة وحالاتها؛ لا نظام تذاكر بعد', tasks: ['حسابات الأساتذة وطلبات المساعدة', 'تنظيم الملاحظات والاقتراحات', 'إعداد الشروحات'] }
    ];

    var GROUND_ROOMS = ['البهو والاستقبال', 'قاعة الاجتماعات', 'الأرشيف', 'غرفة المراجعة'];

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
        try {
            return d.toLocaleDateString('ar-MA', { day: 'numeric', month: 'long' });
        } catch (e) {
            return dateStr;
        }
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
            history: [{ at: nowISO(), label: 'أُنشئ التكليف وأُسند إلى مسؤول الجودة' }]
        }
    ];

    var SEED_LOG = [
        { at: nowISO(), text: 'تكليف جديد: مراجعة أخطاء التعرف على الأسماء في استيراد مسار — أُسند إلى النقط' },
        { at: nowISO(), text: 'تكليف جديد: مطابقة بنك أسئلة المعين بالأطر المرجعية — أُسند إلى الفروض' },
        { at: nowISO(), text: 'مطابقة بنك أسئلة المعين بالأطر المرجعية: تسليم' },
        { at: nowISO(), text: 'تكليف جديد: فحص حفظ النقط على الهاتف — أُسند إلى الجودة' }
    ];

    /* ------------------------------------------------------------ التخزين */

    function load(key, fallback) {
        try {
            var raw = window.localStorage.getItem(key);
            if (!raw) return fallback;
            var parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : fallback;
        } catch (e) {
            return fallback;
        }
    }

    var storageOK = true;
    function save(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
            storageOK = true;
        } catch (e) {
            storageOK = false;
        }
    }

    var assignments = load(KEY_A, SEED);
    var log = load(KEY_L, SEED_LOG);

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
        floor: 2,
        yaw: -14,
        zoom: 1.05,
        selected: null,
        open: null,
        filter: 'all',
        draft: { title: '', brief: '', outputs: '', due: iso(7), priority: 'عادي' },
        delivery: '',
        review: '',
        error: ''
    };

    var TILE_W = 172, TILE_H = 122, GAP_X = 30, GAP_Y = 38;

    function tilesFor(floor) {
        if (floor === 0) return GROUND_ROOMS.map(function (r) { return { key: r, label: r, room: true }; });
        if (floor === 3) return [{ key: 'dir', label: 'مكتب المدير العام', director: true }];
        return STAFF.filter(function (s) { return s.floor === floor; }).map(function (s) {
            return { key: s.id, label: s.office, staff: s };
        });
    }

    function grid(n) {
        var cols = n <= 1 ? 1 : n <= 4 ? 2 : 3;
        return { cols: cols, rows: Math.ceil(n / cols) };
    }

    /* ------------------------------------------------------------- العرض */

    function tag(state_) {
        var cls = state_ === 'يعمل' ? 'ok' : state_ === 'جزئي' ? 'part' : 'none';
        return '<span class="tag ' + cls + '">' + esc(state_) + '</span>';
    }

    function sceneHTML() {
        var tiles = tilesFor(state.floor);
        var g = grid(tiles.length);
        var originX = ((g.cols - 1) * (TILE_W + GAP_X)) / 2;
        var originY = ((g.rows - 1) * (TILE_H + GAP_Y)) / 2;
        var planeW = g.cols * TILE_W + (g.cols - 1) * GAP_X + 60;
        var planeH = g.rows * TILE_H + (g.rows - 1) * GAP_Y + 60;

        var inner = tiles.map(function (t, i) {
            var col = i % g.cols, row = Math.floor(i / g.cols);
            var x = col * (TILE_W + GAP_X) - originX;
            var y = row * (TILE_H + GAP_Y) - originY;
            var cls = 'tile' + (t.director ? ' is-director' : '') + (t.room ? ' is-room' : '') + (state.selected === t.key ? ' is-selected' : '');
            var dot = t.staff ? '<span class="dot ' + (t.staff.state === 'يعمل' ? 'ok' : t.staff.state === 'جزئي' ? 'part' : 'none') + '"></span>' : '';
            var label = t.staff ? esc(t.staff.short) : esc(t.label);
            var act = t.staff ? ' data-act="select" data-id="' + t.staff.id + '"' : ' disabled';
            return '<div class="' + cls + '" style="width:' + TILE_W + 'px;height:' + TILE_H + 'px;transform:translate(-50%,-50%) translate3d(' + x + 'px,' + y + 'px,0)">' +
                '<div class="desk" aria-hidden="true"><i></i><b></b></div>' +
                '<div class="anchor"><button type="button" class="stand"' + act + '>' +
                (t.director ? '<span class="role">المدير العام</span>' : '') +
                '<span class="name">' + label + '</span>' + dot + '</button></div></div>';
        }).join('');

        return '<div class="world" style="--yaw:' + state.yaw + 'deg;--zoom:' + state.zoom + '">' +
            '<div class="plane" style="width:' + planeW + 'px;height:' + planeH + 'px">' + inner + '</div></div>';
    }

    function floorLabel() {
        if (state.floor === 3) return 'مكتب المدير العام';
        if (state.floor === 0) return 'الطابق الأرضي';
        return state.floor === 1 ? 'الطابق الأول — المحتوى التعليمي' : 'الطابق الثاني — البيانات والبناء';
    }

    function homeHTML() {
        var cards = tilesFor(state.floor).filter(function (t) { return t.staff; }).map(function (t) {
            var s = t.staff;
            return '<button type="button" class="card-btn" data-act="select" data-id="' + s.id + '" aria-pressed="' + (state.selected === s.id) + '">' +
                '<span class="t">' + esc(s.title) + '</span>' + tag(s.state) + '</button>';
        }).join('');

        var notes = '';
        if (state.floor === 3) notes = '<p class="muted">مكتب المدير العام: منه تُصدر التكليفات وتُعتمد النتائج. <a href="#/board">افتح لوحة المدير</a>.</p>';
        if (state.floor === 0) notes = '<p class="muted">الطابق الأرضي: البهو وقاعة الاجتماعات والأرشيف وغرفة المراجعة والاعتماد.</p>';

        return '<div class="callout"><strong>الموظفون شخصيات تنظيمية، لا وكلاء</strong>' +
            '<p>كل تغيير في حالة التكليف يسجّله المدير بيده هنا، والمقر لا ينفذ أي عمل في المنصة. ما يظهر في السجل هو ما حدث فقط.</p></div>' +

            '<h2 class="group">المقر</h2>' +
            '<div class="floors" role="tablist" aria-label="الطوابق">' +
            [[3, 'مكتب المدير'], [2, 'الطابق الثاني'], [1, 'الطابق الأول'], [0, 'الأرضي']].map(function (f) {
                return '<button type="button" role="tab" class="floor-tab" aria-selected="' + (state.floor === f[0]) + '" data-act="floor" data-f="' + f[0] + '">' + f[1] + '</button>';
            }).join('') + '</div>' +

            '<div class="stage only-wide" id="stage">' + sceneHTML() +
            '<div class="zoom"><button type="button" data-act="zoom" data-z="1" aria-label="تكبير">+</button>' +
            '<button type="button" data-act="zoom" data-z="-1" aria-label="تصغير">−</button></div>' +
            '<p class="floorlabel">' + esc(floorLabel()) + '</p>' +
            '<p class="hint">اسحب لتدوير المقر، واضغط على أي شخصية لتفتح بطاقتها.</p></div>' +
            '<p class="muted only-narrow">على الهاتف يظهر المقر في نسخته الثنائية الأبعاد: اختر الطابق ثم الموظف.</p>' +

            '<div class="grid2">' + cards + notes + '</div>' +

            (state.selected ? personHTML(staffById(state.selected)) : '') +

            '<h2 class="group">الوحدات</h2>' +
            '<dl class="kv rows">' + MODULES.map(function (m) {
                return '<div><dt>' + esc(m.name) + '</dt><dd>' + tag(m.state) + '</dd></div>';
            }).join('') + '</dl>' +
            '<p class="muted">حالة الوحدات قراءة من شيفرة المنصة وموقعها المنشور، لا اختبار حي لكل شاشة.</p>';
    }

    function personHTML(s) {
        if (!s) return '';
        var floorName = s.floor === 1 ? 'الطابق الأول' : 'الطابق الثاني';
        return '<h2 class="group">بطاقة الموظف</h2><div class="person">' +
            '<div class="person-head"><span class="badge">' + s.n + '</span><h3>' + esc(s.title) + '</h3>' + tag(s.state) +
            '<button type="button" class="close" data-act="close" aria-label="إغلاق البطاقة">×</button></div>' +
            '<dl class="kv">' +
            '<div><dt>المكتب</dt><dd>' + esc(floorName + '، ' + s.office) + '</dd></div>' +
            '<div><dt>الوحدة التي يديرها</dt><dd>' + esc(s.unit) + '</dd></div>' +
            '<div><dt>الصلاحيات</dt><dd>' + esc(s.powers) + '</dd></div>' +
            '</dl>' +
            '<ul class="tasks">' + s.tasks.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
            '<h3 class="sub">كلفه بمهمة</h3>' +
            '<div class="form">' +
            '<label class="field"><span>عنوان التكليف</span><input type="text" data-draft="title" value="' + esc(state.draft.title) + '" placeholder="مثال: مراجعة أسماء لوائح القسم الثاني"></label>' +
            '<label class="field"><span>المطلوب</span><textarea rows="3" data-draft="brief" placeholder="ما المطلوب بالضبط؟">' + esc(state.draft.brief) + '</textarea></label>' +
            '<label class="field"><span>المخرجات</span><textarea rows="2" data-draft="outputs" placeholder="ما الذي يجب أن يصل؟">' + esc(state.draft.outputs) + '</textarea></label>' +
            '<label class="field"><span>الموعد النهائي</span><input type="date" data-draft="due" value="' + esc(state.draft.due) + '"></label>' +
            '<label class="field"><span>الأولوية</span><select data-draft="priority">' +
            ['عادي', 'مهم', 'عاجل'].map(function (p) { return '<option' + (state.draft.priority === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') +
            '</select></label>' +
            '<div class="row-btns"><button type="button" class="btn" data-act="assign" data-staff="' + s.id + '">أسند التكليف</button></div>' +
            (state.error ? '<p class="error">' + esc(state.error) + '</p>' : '<p class="muted">التكليف يُسجّل في هذا المتصفح ويظهر في صفحة التكليفات.</p>') +
            '</div></div>';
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
                (a.delivery ? '<div class="callout"><strong>تسليم مسجّل</strong><p>' + esc(a.delivery.note) + ' — ' + esc(fmt(a.delivery.at.slice(0, 10))) + '</p></div>' : '') +
                (a.review ? '<div class="callout"><strong>' + (a.review.decision === 'accepted' ? 'قرار: قبول' : 'قرار: إرجاع') + '</strong><p>' + esc(a.review.comment || 'بلا تعليق') + '</p></div>' : '') +
                '<ol class="history">' + a.history.map(function (h) {
                    return '<li>' + esc(h.label) + ' <span>' + esc(fmt(h.at.slice(0, 10))) + '</span></li>';
                }).join('') + '</ol>' +
                stepHTML(a) +
                '</div>';
        }
        return '<div class="task' + (isOpen ? ' open' : '') + '">' +
            '<button type="button" class="task-head" data-act="toggle" data-id="' + a.id + '" aria-expanded="' + isOpen + '">' +
            '<span class="task-title">' + esc(a.title) + '</span>' +
            '<span class="status ' + STATUS[a.status].cls + '">' + STATUS[a.status].label + '</span>' +
            '<span class="task-meta">' + esc(meta) + '</span></button>' + body + '</div>';
    }

    function stepHTML(a) {
        var step = nextStep(a);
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
            '<div class="filters" role="tablist" aria-label="تصفية التكليفات">' + filters.map(function (f) {
                return '<button type="button" role="tab" class="filter" aria-selected="' + (state.filter === f[0]) + '" data-act="filter" data-f="' + f[0] + '">' + f[1] + '</button>';
            }).join('') + '</div>' +
            (shown.length ? shown.map(taskHTML).join('') : '<div class="callout"><strong>لا شيء هنا</strong><p>لا يوجد تكليف في هذا التصنيف. أنشئ واحداً من بطاقة موظف في المقر.</p></div>') +
            '<div class="form"><div class="row-btns"><button type="button" class="btn ghost" data-act="clear-demo"' + (demoLeft ? '' : ' disabled') + '>احذف البيانات التجريبية</button></div>' +
            '<p class="muted">' + (storageOK ? 'التكليفات محفوظة في هذا المتصفح. الربط بقاعدة بيانات مشتركة هو المرحلة التالية.' : 'تعذّر الحفظ في هذا المتصفح: التغييرات تبقى حتى إغلاق الصفحة فقط.') + '</p></div>';
    }

    function boardHTML() {
        var c = counts();
        var wait = assignments.filter(function (a) { return a.status === 'submitted'; });
        var late = assignments.filter(isOverdue);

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
            '<p class="muted">كل تغيير حالة يسجّل هنا بالوقت. السجل لا يُحذف من الواجهة.</p>' +
            (log.length ? '<ol class="history">' + log.map(function (e) {
                return '<li>' + esc(e.text) + ' <span>' + esc(fmt(e.at.slice(0, 10))) + '</span></li>';
            }).join('') + '</ol>' : '<div class="callout"><strong>فارغ</strong><p>لم يُسجّل أي نشاط بعد. أنشئ تكليفاً أو حرّك حالة واحدة ليظهر هنا.</p></div>');
    }

    function render() {
        var c = counts();
        var view = state.view;
        var body = view === 'tasks' ? tasksHTML() : view === 'board' ? boardHTML() : view === 'log' ? logHTML() : homeHTML();

        var nav = [['home', '#/', 'المقر'], ['tasks', '#/tasks', 'التكليفات'], ['board', '#/board', 'لوحة المدير'], ['log', '#/log', 'سجل النشاط']]
            .map(function (t) {
                return '<a href="' + t[1] + '"' + (view === t[0] ? ' aria-current="page"' : '') + '>' + t[2] + '</a>';
            }).join('');

        document.getElementById('app').innerHTML =
            '<div class="wrap">' +
            '<header class="head"><h1>مقر تَدَبُّر الافتراضي</h1>' +
            '<p class="fact">مفتوح: ' + c.open + ' · بانتظار قرارك: ' + c.wait + '</p>' +
            '<p class="intro">مقر ثلاثي الأبعاد يتنقل فيه المدير، وعشرة موظفين ببطاقاتهم ومكاتبهم، وتكليفات تُسجّل وتتحرك حالتها، ولوحة تعرض ما يجري فعلاً. البيانات محفوظة في هذا المتصفح حتى يُربط المقر بقاعدة بيانات مشتركة.</p></header>' +
            '<nav class="tabs" aria-label="أقسام المقر">' + nav + '</nav>' +
            body +
            '<footer>النسخة الأولى: التنقل والبطاقات والتكليفات واللوحة تعمل. لا وكيل ذكاء اصطناعي هنا، ولا كتابة على منصة تَدَبُّر. الحفظ في هذا المتصفح فقط.</footer>' +
            '</div>';

        var stage = document.getElementById('stage');
        if (stage) attachDrag(stage);
    }

    /* ------------------------------------------------------------ التفاعل */

    function attachDrag(stage) {
        var dragging = false, startX = 0, startYaw = 0;
        stage.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button')) return;
            dragging = true; startX = e.clientX; startYaw = state.yaw;
            if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
        });
        stage.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            var next = startYaw + (e.clientX - startX) * 0.35;
            state.yaw = Math.max(-70, Math.min(70, Math.round(next)));
            var world = stage.querySelector('.world');
            if (world) world.style.setProperty('--yaw', state.yaw + 'deg');
        });
        function stop() { dragging = false; }
        stage.addEventListener('pointerup', stop);
        stage.addEventListener('pointercancel', stop);
        stage.addEventListener('pointerleave', stop);
    }

    function act(name, el) {
        var id = el.getAttribute('data-id');
        state.error = '';

        if (name === 'floor') { state.floor = parseInt(el.getAttribute('data-f'), 10); state.selected = null; render(); }
        else if (name === 'zoom') {
            state.zoom = Math.max(0.7, Math.min(1.4, Math.round((state.zoom + (el.getAttribute('data-z') === '1' ? 0.1 : -0.1)) * 100) / 100));
            var world = document.querySelector('.world');
            if (world) world.style.setProperty('--zoom', state.zoom); else render();
        }
        else if (name === 'select') { state.selected = id; state.open = null; render(); }
        else if (name === 'close') { state.selected = null; render(); }
        else if (name === 'assign') { createAssignment(el.getAttribute('data-staff')); }
        else if (name === 'toggle') { state.open = state.open === id ? null : id; state.delivery = ''; state.review = ''; render(); }
        else if (name === 'advance') { advance(id); }
        else if (name === 'review') { decide(id, el.getAttribute('data-decision')); }
        else if (name === 'cancel') { cancel(id); }
        else if (name === 'filter') { state.filter = el.getAttribute('data-f'); render(); }
        else if (name === 'clear-demo') { clearDemo(); }
    }

    function createAssignment(staffId) {
        var title = state.draft.title.trim();
        if (!title) { state.error = 'اكتب عنوان التكليف أولاً.'; render(); return; }
        var s = staffById(staffId);
        var a = {
            id: 'a-' + Date.now(),
            title: title,
            brief: state.draft.brief.trim(),
            outputs: state.draft.outputs.trim(),
            due: state.draft.due || iso(7),
            priority: state.draft.priority,
            staffId: staffId,
            status: 'assigned',
            history: [{ at: nowISO(), label: 'أُنشئ التكليف وأُسند إلى ' + (s ? s.title : 'موظف') }]
        };
        assignments.unshift(a);
        record('تكليف جديد: ' + a.title + ' — أُسند إلى ' + (s ? s.short : 'موظف'));
        state.draft = { title: '', brief: '', outputs: '', due: iso(7), priority: 'عادي' };
        state.open = a.id;
        persist(); render();
    }

    function advance(id) {
        var a = assignments.filter(function (x) { return x.id === id; })[0];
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
        var a = assignments.filter(function (x) { return x.id === id; })[0];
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
        var a = assignments.filter(function (x) { return x.id === id; })[0];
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

    /* ------------------------------------------------------------- التشغيل */

    function route() {
        var h = (location.hash || '#/').replace(/^#/, '');
        if (h.indexOf('/tasks') === 0) state.view = 'tasks';
        else if (h.indexOf('/board') === 0) state.view = 'board';
        else if (h.indexOf('/log') === 0) state.view = 'log';
        else state.view = 'home';
        render();
        window.scrollTo(0, 0);
    }

    document.addEventListener('click', function (e) {
        var el = e.target.closest('[data-act]');
        if (!el) return;
        if (el.tagName === 'A') return;
        e.preventDefault();
        act(el.getAttribute('data-act'), el);
    });

    document.addEventListener('input', function (e) {
        var el = e.target;
        var draft = el.getAttribute('data-draft');
        if (draft) { state.draft[draft] = el.value; return; }
        var note = el.getAttribute('data-note');
        if (note === 'delivery') state.delivery = el.value;
        if (note === 'review') state.review = el.value;
    });

    document.addEventListener('change', function (e) {
        var el = e.target;
        var draft = el.getAttribute('data-draft');
        if (draft) state.draft[draft] = el.value;
    });

    window.addEventListener('hashchange', route);
    route();
})();

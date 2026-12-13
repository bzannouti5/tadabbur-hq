/* مقر تَدَبُّر الافتراضي — مشهد ثلاثي الأبعاد بمكعبات CSS 3D.
   لا WebGL ولا مكتبة خارجية: كل جسم صندوق مبني من ثلاثة أوجه مرئية.
   الكاميرا ثابتة (منظور أيزومتريك)، والتنقل بالإزاحة والتكبير. */
window.HQScene = (function () {
    'use strict';

    var ROOM = { w: 1180, h: 880, wallH: 200 };

    var ZONES = [
        { key: 'all', label: 'المقر كامل' },
        { key: 'content', label: 'قسم المحتوى', x: 40, y: 40, w: 560, h: 400, color: '#4f8f6b' },
        { key: 'data', label: 'قسم البيانات والبناء', x: 40, y: 480, w: 560, h: 380, color: '#3f6f9e' },
        { key: 'meeting', label: 'قاعة الاجتماعات', x: 650, y: 40, w: 510, h: 400, color: '#c3ab8a' },
        { key: 'office', label: 'مكتب المدير ومدير الفريق', x: 650, y: 480, w: 250, h: 380, color: '#c9b48f' },
        { key: 'break', label: 'باحة الاستراحة', x: 930, y: 480, w: 230, h: 380, color: '#87a98f' }
    ];

    /* موضع كل مكتب على أرضية المقر */
    var DESKS = {
        s1: { x: 90, y: 110 }, s4: { x: 270, y: 110 }, s5: { x: 450, y: 110 },
        s7: { x: 90, y: 285 }, vac: { x: 270, y: 285 },
        s2: { x: 90, y: 560 }, s3: { x: 270, y: 560 }, s6: { x: 450, y: 560 },
        s8: { x: 90, y: 720 }, s9: { x: 270, y: 720 }, s10: { x: 450, y: 720 },
        dir: { x: 690, y: 560 }, tm: { x: 700, y: 775 },
        s11: { x: 90, y: 700 }, s12: { x: 270, y: 700 }, s13: { x: 450, y: 700 }, s14: { x: 630, y: 700 }
    };

    var DESK_W = 150, DESK_D = 78;

    /* ------------------------------------------------------- أدوات اللون */
    function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
    function rgb(hex) {
        var h = hex.replace('#', '');
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    function shade(hex, f) {
        var c = rgb(hex);
        var t = f < 0 ? 0 : 255;
        var p = Math.abs(f);
        return 'rgb(' + clamp(c[0] + (t - c[0]) * p) + ',' + clamp(c[1] + (t - c[1]) * p) + ',' + clamp(c[2] + (t - c[2]) * p) + ')';
    }

    /* ------------------------------------------------------ صندوق ثلاثي */
    /* x,y موضع الزاوية العليا-اليسرى على الأرضية، w العرض، d العمق، h الارتفاع.
       الأوجه الثلاثة المرئية فقط: السطح، الجنوب (+y)، الشرق (+x). */
    function box(x, y, w, d, h, color, extra) {
        var cls = 'bx' + (extra && extra.cls ? ' ' + extra.cls : '');
        var style = 'transform:translate3d(' + x + 'px,' + y + 'px,0)';
        var top = shade(color, 0.16), south = shade(color, -0.02), east = shade(color, -0.22);
        return '<div class="' + cls + '" style="' + style + '">' +
            '<i class="f t" style="width:' + w + 'px;height:' + d + 'px;background:' + top + ';transform:translate3d(0,0,' + h + 'px)"></i>' +
            '<i class="f s" style="width:' + w + 'px;height:' + h + 'px;background:' + south + ';transform:translate3d(0,' + d + 'px,' + h + 'px) rotateX(-90deg)"></i>' +
            '<i class="f e" style="width:' + h + 'px;height:' + d + 'px;background:' + east + ';transform:translate3d(' + w + 'px,0,' + h + 'px) rotateY(90deg)"></i>' +
            '</div>';
    }

    function shadow(x, y, w, d, extraCls) {
        return '<div class="sh ' + (extraCls || '') + '" style="width:' + w + 'px;height:' + d + 'px;transform:translate3d(' + (x - w / 2) + 'px,' + (y - d / 2) + 'px,0.5px)"></div>';
    }

    /* زوايا الكاميرا الحالية: تُستعمل لعكس دوران اللافتات والشخصيات حتى تواجه الشاشة */
    var RZ = 34, RX = 56;
    function plate(html, x, y, z, cls) {
        return '<div class="bb ' + (cls || '') + '" style="transform:translate3d(' + x + 'px,' + y + 'px,' + z + 'px) rotateZ(' + (-RZ) + 'deg) rotateX(' + (-RX) + 'deg)">' + html + '</div>';
    }

    /* ------------------------------------------------------------ الأثاث */
    function workstation(dk, plateHTML, opts) {
        opts = opts || {};
        var x = dk.x, y = dk.y;
        var out = shadow(x + DESK_W / 2, y + DESK_D / 2 + 10, DESK_W + 40, DESK_D + 30);
        // كرسي خلف المكتب
        out += box(x + 52, y - 54, 46, 44, 6, '#2f3a44');
        out += box(x + 52, y - 58, 46, 8, 44, '#37424d');
        // أرجل المكتب
        out += box(x + 6, y + 6, 10, DESK_D - 12, 42, '#8a7761');
        out += box(x + DESK_W - 16, y + 6, 10, DESK_D - 12, 42, '#8a7761');
        // سطح المكتب
        out += box(x, y, DESK_W, DESK_D, 5, opts.deskColor || '#b99a72');
        // شاشة
        out += box(x + 46, y + 16, 58, 8, 34, '#3a4048');
        out += box(x + 49, y + 12, 52, 6, 26, '#8fc3e0');
        // لوحة مفاتيح وأوراق
        out += box(x + 40, y + 46, 70, 20, 3, '#ded7ce');
        if (!opts.vacant) out += box(x + 12, y + 50, 22, 16, 2, '#f3efe8');
        // الشخص
        if (opts.figure) {
            out += '<div class="bb fig-holder" style="transform:translate3d(' + (x + DESK_W / 2) + 'px,' + (y - 26) + 'px,0) rotateZ(' + (-RZ) + 'deg) rotateX(' + (-RX) + 'deg)">' +
                '<div class="fig">' + opts.figure + '</div></div>';
        }
        if (plateHTML) out += plate(plateHTML, x + DESK_W / 2, y + 4, opts.plateZ || (132 + (Math.round(x / 180) % 2) * 26));
        return out;
    }

    function meetingTable(cx, cy) {
        var w = 280, d = 110;
        var out = shadow(cx, cy, w + 60, d + 60);
        out += box(cx - w / 2 + 16, cy - d / 2 + 14, 14, d - 28, 40, '#6d5237');
        out += box(cx + w / 2 - 30, cy - d / 2 + 14, 14, d - 28, 40, '#6d5237');
        out += box(cx - w / 2, cy - d / 2, w, d, 8, '#7a5a3c');
        out += box(cx - w / 2 + 40, cy - d / 2 + 30, 60, 40, 2, '#f0ece4');
        out += box(cx + 20, cy - d / 2 + 34, 46, 30, 2, '#e9e3d8');
        // كراسي على الجانبين
        var xs = [cx - 90, cx, cx + 90];
        xs.forEach(function (x) {
            out += box(x - 22, cy - d / 2 - 52, 44, 42, 6, '#3b4a55');
            out += box(x - 22, cy - d / 2 - 56, 44, 8, 40, '#44535e');
            out += box(x - 22, cy + d / 2 + 10, 44, 42, 6, '#3b4a55');
            out += box(x - 22, cy + d / 2 + 44, 44, 8, 40, '#44545f');
        });
        return out;
    }

    function sofa(x, y, w, d, color) {
        var out = shadow(x + w / 2, y + d / 2, w + 26, d + 26);
        out += box(x, y, w, d, 26, color);
        out += box(x, y - 12, w, 16, 62, shade(color, -0.1));
        out += box(x - 8, y, 14, d, 38, shade(color, -0.14));
        out += box(x + w - 6, y, 14, d, 38, shade(color, -0.14));
        out += box(x + 14, y + 6, 46, d - 12, 8, shade(color, 0.12));
        out += box(x + w - 62, y + 6, 46, d - 12, 8, shade(color, 0.12));
        return out;
    }

    function plant(x, y) {
        var out = shadow(x + 15, y + 15, 44, 44);
        out += box(x, y, 30, 30, 24, '#b9a892');
        out += box(x + 4, y + 4, 22, 22, 34, '#4b8a5c');
        out += box(x + 8, y + 8, 14, 14, 16, '#5fa06e');
        return out;
    }

    function picture(x, y, w, h, frame, inner) {
        return box(x, y, w, 6, h, frame) + box(x + 5, y - 1, w - 10, 6, h - 10, inner);
    }

    function windowUnit(x, w, h) {
        return box(x, -2, w, 6, h, '#cfd8dd') +
            box(x + 6, -4, w - 12, 6, h - 12, '#3d6a8e') +
            box(x + w / 2 - 2, -4, 4, 6, h - 12, '#e6ebee') +
            box(x - 8, 0, w + 16, 14, 6, '#ded5c9');
    }

    /* ------------------------------------------------------------ المشهد */
    function render(ctx) {
        var out = '';

        /* الأرضية */
        out += '<div class="floorplane" style="width:' + ROOM.w + 'px;height:' + ROOM.h + 'px"></div>';

        /* السجاد الملوّن حسب القسم */
        ZONES.forEach(function (z) {
            if (!z.x) return;
            out += '<div class="rug" style="width:' + z.w + 'px;height:' + z.h + 'px;background:' + z.color + ';transform:translate3d(' + z.x + 'px,' + z.y + 'px,0.6px)"></div>';
        });

        /* الجدران */
        out += box(0, -14, ROOM.w, 14, ROOM.wallH, '#b9b0a4');
        out += box(-14, 0, 14, ROOM.h, ROOM.wallH, '#c2b9ad');
        /* حاجز قاعة الاجتماعات */
        out += box(636, 40, 12, 400, 96, '#cdc4b6');
        out += box(636, 40, 12, 400, 6, '#e8e0d3');

        /* شبابيك وصور على الجدار الشمالي */
        [130, 300, 470, 800].forEach(function (x) { out += windowUnit(x, 120, 78); });
        out += picture(60, -6, 74, 52, '#6d5b45', '#cfdcc9');
        out += picture(640, -6, 60, 44, '#6d5b45', '#d6c8a6');
        /* صور على الجدار الغربي */
        out += '<div class="bb" style="transform:translate3d(-4px,150px,120px) rotateZ(-34deg) rotateX(-56deg)">' +
            '<div class="wallart" style="width:84px;height:58px;background:#bcd6c6;border:5px solid #6d5b45"></div></div>';
        out += '<div class="bb" style="transform:translate3d(-4px,330px,120px) rotateZ(-34deg) rotateX(-56deg)">' +
            '<div class="wallart" style="width:70px;height:50px;background:#d9c9a8;border:5px solid #6d5b45"></div></div>';

        /* مكاتب الموظفين */
        ctx.staff.forEach(function (s) {
            var dk = DESKS[s.id];
            if (!dk) return;
            out += workstation(dk, ctx.plate(s.id), {
                figure: ctx.figure(s.look),
                deskColor: s.zone === 'data' ? '#a9906f' : '#b99a72'
            });
        });

        /* المكتب الشاغر */
        out += workstation(DESKS.vac, '<div class="plate vacant"><b>مكتب شاغر</b><span>بلا موظف</span></div>', { vacant: true, deskColor: '#a89b8a' });

        /* المدير العام ومدير الفريق */
        out += workstation(DESKS.dir, ctx.plate('dir'), { figure: ctx.figure(ctx.directorLook), deskColor: '#8a6b46' });
        out += workstation(DESKS.tm, ctx.plate('tm'), { figure: ctx.figure(ctx.leadLook), deskColor: '#8f7350' });

        /* قاعة الاجتماعات */
        out += meetingTable(830, 210);
        out += plant(690, 80);
        out += plant(1090, 80);

        /* باحة الاستراحة */
        out += sofa(950, 520, 150, 62, '#4a6b96');
        out += sofa(950, 742, 150, 62, '#4a6b96');
        out += box(990, 660, 90, 70, 16, '#8a7761');
        out += box(996, 666, 78, 58, 4, '#c9b9a1');
        out += plant(1090, 620);

        /* نباتات عند الجدران */
        out += plant(40, 430);
        out += plant(560, 40);
        out += plant(40, 800);
        out += plant(600, 470);

        return out;
    }


    /* --------------------------------------------- نسخة الهاتف: مقطع طولي */
    /* نفس الأثاث ونفس المعلومات، لكن المقر يُعرض طولياً (عمودان) حتى يعمر
       عرض الشاشة وتُقرأ اللافتات بلا تكبير. الكاميرا: rotateX(50) rotateZ(0). */
    var MOB = { w: 400, h: 2300, wallH: 150, rx: 50 };
    var MOB_DESKS = {
        dir: { x: 125, y: 150 },
        tm: { x: 25, y: 410 }, vac: { x: 225, y: 410 },
        s1: { x: 25, y: 670 }, s4: { x: 225, y: 670 },
        s5: { x: 25, y: 910 }, s7: { x: 225, y: 910 },
        s2: { x: 25, y: 1170 }, s3: { x: 225, y: 1170 },
        s6: { x: 25, y: 1410 }, s8: { x: 225, y: 1410 },
        s9: { x: 25, y: 1650 }, s10: { x: 225, y: 1650 }
    };
    var MOB_ZONES = [
        { key: 'all', label: 'المقر كامل' },
        { key: 'office', label: 'الإدارة', y: 280 },
        { key: 'content', label: 'قسم المحتوى', y: 790 },
        { key: 'data', label: 'قسم البيانات والبناء', y: 1410 },
        { key: 'meeting', label: 'قاعة الاجتماعات', y: 1880 },
        { key: 'break', label: 'باحة الاستراحة', y: 2100 }
    ];

    function mobile(ctx) {
        RZ = 0; RX = MOB.rx;
        var out = '';
        out += '<div class="floorplane" style="width:' + MOB.w + 'px;height:' + MOB.h + 'px"></div>';

        /* أشرطة أرضية خفيفة تفصل الأقسام */
        [[40, 520, '#cfc0a4'], [570, 500, '#c6cdb6'], [1090, 700, '#c3cbd6'], [1800, 480, '#c9cdb9']].forEach(function (b) {
            out += '<div class="rug" style="width:' + (MOB.w - 40) + 'px;height:' + b[1] + 'px;background:' + b[2] + ';transform:translate3d(20px,' + b[0] + 'px,0.6px)"></div>';
        });

        /* الجدران: خلفي + يسار */
        out += box(0, -14, MOB.w, 14, MOB.wallH, '#b9b0a4');
        out += box(-14, 0, 14, MOB.h, MOB.wallH, '#c2b9ad');

        /* شبابيك على الجدار الخلفي */
        [40, 160, 280].forEach(function (x) { out += windowUnit(x, 80, 60); });
        out += picture(20, -6, 40, 40, '#6d5b45', '#cfdcc9');

        /* المدير العام */
        out += workstation(MOB_DESKS.dir, ctx.plate('dir'), { figure: ctx.figure(ctx.directorLook), deskColor: '#8a6b46', plateZ: 210 });
        /* مدير الفريق + المكتب الشاغر */
        out += workstation(MOB_DESKS.tm, ctx.plate('tm'), { figure: ctx.figure(ctx.leadLook), deskColor: '#8f7350', plateZ: 210 });
        out += workstation(MOB_DESKS.vac, '<div class="plate vacant"><b>مكتب شاغر</b><span>بلا موظف</span></div>', { vacant: true, deskColor: '#a89b8a', plateZ: 210 });

        /* الموظفون العشرة */
        ctx.staff.forEach(function (st) {
            var dk = MOB_DESKS[st.id];
            if (!dk) return;
            out += workstation(dk, ctx.plate(st.id), {
                figure: ctx.figure(st.look),
                deskColor: st.zone === 'data' ? '#a9906f' : '#b99a72',
                plateZ: 210
            });
        });

        /* قاعة الاجتماعات */
        out += meetingTable(200, 1880);
        /* باحة الاستراحة */
        out += sofa(30, 2110, 150, 58, '#4a6b96');
        out += sofa(210, 2110, 150, 58, '#4a6b96');
        out += box(166, 2050, 68, 46, 14, '#8a7761');
        out += plant(350, 1790);
        out += plant(10, 560);

        return {
            html: '<div class="mob">' + out + '</div>',
            room: { w: MOB.w, h: MOB.h },
            zones: MOB_ZONES
        };
    }

    /* موضع القسم في نسخة الهاتف: إزاحة رأسية تجعله وسط الشاشة */
    function mobileFocus(key, zoom) {
        var z = null;
        for (var i = 0; i < MOB_ZONES.length; i++) if (MOB_ZONES[i].key === key) z = MOB_ZONES[i];
        if (!z || !z.y) return { x: 0, y: 0, zoom: zoom || 0.7 };
        var k = Math.cos(MOB.rx * Math.PI / 180);
        return { x: 0, y: -Math.round((z.y - MOB.h / 2) * k * zoom), zoom: zoom || 0.7 };
    }

    /* ------------------------------------------------------ كاميرا ونطاق */
    var A = 34 * Math.PI / 180;
    var C = Math.cos(A), S = Math.sin(A), K = Math.cos(56 * Math.PI / 180);
    function focusOffset(zoneKey) {
        var z = null;
        for (var i = 0; i < ZONES.length; i++) if (ZONES[i].key === zoneKey) z = ZONES[i];
        if (!z || !z.x) return { x: 0, y: 40, zoom: 0.68 };
        var zoom = z.key === 'break' ? 1.0 : 0.86;
        var cx = z.x + z.w / 2 - ROOM.w / 2;
        var cy = z.y + z.h / 2 - ROOM.h / 2;
        var sx = cx * C - cy * S;
        var sy = (cx * S + cy * C) * K;
        return { x: -sx * zoom, y: -sy * zoom, zoom: zoom };
    }

    return {
        ROOM: ROOM,
        ZONES: ZONES,
        DESKS: DESKS,
        render: render,
        box: box,
        mobile: mobile,
        MOB: MOB,
        mobileZones: MOB_ZONES,
        mobileFocus: mobileFocus,
        focusOffset: focusOffset,
        zoneOf: function (id) { var d = DESKS[id]; return d ? (id === 'dir' || id === 'tm' ? 'office' : (d.y < 460 ? 'content' : 'data')) : 'content'; },
        zoneLabel: function (key) {
            for (var i = 0; i < ZONES.length; i++) if (ZONES[i].key === key) return ZONES[i].label;
            return 'المقر';
        }
    };
})();

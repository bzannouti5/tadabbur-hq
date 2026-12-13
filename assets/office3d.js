/* مقر تَدَبُّر — مشهد المكتب ثلاثي الأبعاد (three.js، أيزومتريك).
   كيتحمّل على حساب الحاجة: إلا ما كانش three ولا WebGL، `HQOffice.available()`
   كترجع false والمقر كيرجع للطريق القديم (مشهد CSS) بلا ما يتحبس شي حاجة. */
window.HQOffice = (function () {
    'use strict';

    var T = null;
    var view = {
        ok: false, host: null, canvas: null, renderer: null, scene: null, camera: null,
        raycaster: null, pointer: null, desks: {}, labels: {}, pick: [], agents: [],
        target: null, want: null, zoom: 1, wantZoom: 1, raf: 0, ro: null, hooks: {}, ready: false
    };

    var COLOR = {
        bg: 0x060b14,
        floor: 0x121d2e,
        floorEdge: 0x0a1320,
        grid: 0x24364f,
        wall: 0x16243a,
        wallEdge: 0x2b4463,
        desk: 0xeef3fa,
        deskEdge: 0xc6d0e0,
        metal: 0x2b3a52,
        screen: 0x2f6df6,
        chair: 0x33415c,
        leaf: 0x2f9e6b,
        pot: 0xd9dee8
    };

    var STATUS_TONE = {
        free: '#34d399', busy: '#60a5fa', wait: '#fbbf24', away: '#94a3b8'
    };

    /* ------------------------------------------------------------ تحميل */

    function available() {
        try {
            if (!window.THREE) return false;
            var c = document.createElement('canvas');
            return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
        } catch (e) { return false; }
    }

    /* ------------------------------------------------------- بناء المشهد */

    function box(w, h, d, color, opts) {
        opts = opts || {};
        var mat = new T.MeshLambertMaterial({ color: color });
        var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
        m.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
        if (opts.cast !== false) m.castShadow = false;
        return m;
    }

    function deskAt(g, x, z, agent) {
        var desk = new T.Group();
        desk.position.set(x, 0, z);
        desk.scale.setScalar(1.15);
        var pool = new T.Mesh(new T.CircleGeometry(1.45, 28), new T.MeshBasicMaterial({ color: 0x2a5c8f, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false }));
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(0, 0.03, 0.25);
        desk.add(pool);
        /* سطح المكتب */
        desk.add(box(2.0, 0.09, 1.0, COLOR.desk, { y: 0.74 }));
        /* حافة أفتح تحت السطح */
        desk.add(box(1.92, 0.05, 0.92, COLOR.deskEdge, { y: 0.69 }));
        /* رجلان */
        [-0.85, 0.85].forEach(function (dx) {
            desk.add(box(0.09, 0.72, 0.86, COLOR.metal, { x: dx, y: 0.36 }));
        });
        /* شاشة */
        var stand = box(0.28, 0.06, 0.2, COLOR.metal, { y: 0.79, z: -0.2 });
        var screen = box(0.78, 0.46, 0.05, 0x16233a, { y: 1.06, z: -0.22 });
        var glow = new T.Mesh(new T.PlaneGeometry(0.7, 0.38), new T.MeshBasicMaterial({ color: COLOR.screen }));
        glow.position.set(0, 1.06, -0.19);
        desk.add(stand, screen, glow);
        /* كرسي */
        desk.add(box(0.52, 0.08, 0.52, COLOR.chair, { y: 0.45, z: 0.78 }));
        desk.add(box(0.52, 0.5, 0.08, COLOR.chair, { y: 0.7, z: 1.0 }));
        desk.add(box(0.12, 0.42, 0.12, COLOR.metal, { y: 0.22, z: 0.78 }));
        /* الشخص */
        var shirt = (agent && agent.shirt) || 0x3f7f6b;
        var body = new T.Mesh(new T.CylinderGeometry(0.17, 0.21, 0.52, 12), new T.MeshLambertMaterial({ color: shirt }));
        body.position.set(0, 0.78, 0.86);
        var head = new T.Mesh(new T.SphereGeometry(0.135, 16, 12), new T.MeshLambertMaterial({ color: 0xe8c9a8 }));
        head.position.set(0, 1.12, 0.86);
        var hair = new T.Mesh(new T.SphereGeometry(0.142, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new T.MeshLambertMaterial({ color: 0x241d18 }));
        hair.position.set(0, 1.14, 0.86);
        desk.add(body, head, hair);
        /* لوحة الاسم كسبرايت */
        var label = labelSprite(agent);
        var alt = agent && Math.round(Math.abs(agent.x) * 10) % 2 === 1;
        var base = agent && agent.z > 3 ? 3.55 : (agent && agent.z < -4 ? 3.7 : ((agent && agent.z > 0) ? 2.95 : 2.4));
        label.position.set(0, base + (alt ? 0.32 : 0), 0.1);
        desk.add(label);
        desk.userData = { agent: agent && agent.id, kind: 'desk' };
        desk.traverse(function (o) { if (o.isMesh) { o.userData.agent = agent && agent.id; } });
        g.add(desk);
        if (agent && agent.id) {
            view.desks[agent.id] = { group: desk, label: label, x: x, z: z };
            view.pick.push(desk);
        }
        return desk;
    }

    function labelSprite(agent) {
        var canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 148;
        var sprite = new T.Sprite(new T.SpriteMaterial({ map: canvasTexture(canvas, agent), transparent: true, depthTest: false }));
        sprite.scale.set(1.72, 0.5, 1);
        sprite.userData = { canvas: canvas, agent: agent && agent.id };
        return sprite;
    }

    function canvasTexture(canvas, agent) {
        drawLabel(canvas, agent);
        var tex = new T.CanvasTexture(canvas);
        tex.anisotropy = 4;
        return tex;
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function drawLabel(canvas, agent) {
        var ctx = canvas.getContext('2d');
        var w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(10,18,32,0.93)';
        roundRect(ctx, 8, 8, w - 16, h - 16, 26);
        ctx.fill();
        ctx.strokeStyle = 'rgba(96,165,250,0.35)';
        ctx.lineWidth = 3;
        roundRect(ctx, 8, 8, w - 16, h - 16, 26);
        ctx.stroke();
        var name = (agent && agent.name) || '';
        var status = (agent && agent.status && agent.status.label) || '';
        var tone = STATUS_TONE[(agent && agent.status && agent.status.tone) || 'free'] || STATUS_TONE.free;
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#f3f7ff';
        ctx.font = '700 46px Cairo, "Noto Naskh Arabic", system-ui, sans-serif';
        ctx.fillText(name, w - 34, 66, w - 100);
        /* نقطة الحالة */
        ctx.beginPath();
        ctx.arc(w - 58, 108, 11, 0, Math.PI * 2);
        ctx.fillStyle = tone;
        ctx.fill();
        ctx.fillStyle = tone;
        ctx.font = '600 32px Cairo, "Noto Naskh Arabic", system-ui, sans-serif';
        ctx.fillText(status, w - 82, 120, w - 150);
    }

    function room(g) {
        /* الأرضية */
        var FLOOR_W = 22, FLOOR_D = 14;
        g.add(box(FLOOR_W, 0.5, FLOOR_D, COLOR.floor, { y: -0.25 }));
        g.add(box(FLOOR_W + 0.3, 0.24, FLOOR_D + 0.3, COLOR.floorEdge, { y: -0.56 }));
        /* شبكة محدودة فالأرضية بوحدها */
        var pts = [];
        for (var gx = -FLOOR_W / 2; gx <= FLOOR_W / 2 + 0.01; gx += 2) {
            pts.push(gx, 0.014, -FLOOR_D / 2, gx, 0.014, FLOOR_D / 2);
        }
        for (var gz = -FLOOR_D / 2; gz <= FLOOR_D / 2 + 0.01; gz += 2) {
            pts.push(-FLOOR_W / 2, 0.014, gz, FLOOR_W / 2, 0.014, gz);
        }
        var gridGeo = new T.BufferGeometry();
        gridGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        g.add(new T.LineSegments(gridGeo, new T.LineBasicMaterial({ color: COLOR.grid, transparent: true, opacity: 0.5 })));
        /* حواجز منخفضة على الأطراف */
        var walls = [
            [FLOOR_W, 0.95, 0.16, 0, 0.47, -FLOOR_D / 2], [FLOOR_W, 0.95, 0.16, 0, 0.47, FLOOR_D / 2],
            [0.16, 0.95, FLOOR_D, -FLOOR_W / 2, 0.47, 0], [0.16, 0.95, FLOOR_D, FLOOR_W / 2, 0.47, 0]
        ];
        walls.forEach(function (w) {
            g.add(box(w[0], w[1], w[2], COLOR.wall, { x: w[3], y: w[4], z: w[5] }));
            g.add(box(w[0] + 0.05, 0.07, w[2] + 0.05, COLOR.wallEdge, { x: w[3], y: w[4] + 0.48, z: w[5] }));
        });
        /* طاولة الاجتماعات */
        var table = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 0.12, 28), new T.MeshLambertMaterial({ color: COLOR.desk }));
        table.position.set(-8.0, 0.72, 3.6);
        g.add(table);
        var leg = new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 0.7, 16), new T.MeshLambertMaterial({ color: COLOR.metal }));
        leg.position.set(-8.0, 0.35, 3.6);
        g.add(leg);
        for (var i = 0; i < 6; i++) {
            var a = (Math.PI * 2 / 6) * i;
            var chair = box(0.5, 0.42, 0.5, COLOR.chair, { x: -8.0 + Math.cos(a) * 2.1, y: 0.21, z: 3.6 + Math.sin(a) * 2.1 });
            g.add(chair);
        }
        /* مكتب المدير */
        var dirDesk = new T.Group();
        dirDesk.position.set(8.2, 0, -4.9);
        dirDesk.add(box(2.9, 0.12, 1.4, 0xf6f9ff, { y: 0.76 }));
        dirDesk.add(box(2.8, 0.62, 1.3, 0xdbe3f0, { y: 0.38 }));
        dirDesk.add(box(0.86, 0.5, 0.06, 0x16233a, { y: 1.12, z: -0.4 }));
        var dglow = new T.Mesh(new T.PlaneGeometry(0.78, 0.42), new T.MeshBasicMaterial({ color: COLOR.screen }));
        dglow.position.set(0, 1.12, -0.37);
        dirDesk.add(dglow);
        dirDesk.add(box(0.62, 0.44, 0.62, COLOR.chair, { y: 0.24, z: 1.15 }));
        g.add(dirDesk);
        /* نباتات */
        [[-10.2, -6.2], [10.2, -6.2], [-10.2, 6.2], [10.2, 6.2], [2.4, -6.4]].forEach(function (p) {
            var pot = box(0.6, 0.5, 0.6, COLOR.pot, { x: p[0], y: 0.25, z: p[1] });
            var bush = new T.Mesh(new T.IcosahedronGeometry(0.46, 0), new T.MeshLambertMaterial({ color: COLOR.leaf }));
            bush.position.set(p[0], 0.92, p[1]);
            g.add(pot, bush);
        });
        /* لافتات القاعات */
        g.add(roomSign('قاعة الاجتماعات', -8.0, 3.6));
        g.add(roomSign('مكتب المدير', 8.2, -4.9));
    }

    function roomSign(text, x, z) {
        var canvas = document.createElement('canvas');
        canvas.width = 384; canvas.height = 96;
        var ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 384, 96);
        ctx.fillStyle = 'rgba(10,18,32,0.9)';
        roundRect(ctx, 6, 6, 372, 84, 20);
        ctx.fill();
        ctx.fillStyle = '#dbe7ff';
        ctx.font = '600 38px Cairo, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'rtl';
        ctx.fillText(text, 192, 52);
        var sprite = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthTest: false }));
        sprite.scale.set(2.6, 0.65, 1);
        sprite.position.set(x, 2.35, z);
        return sprite;
    }

    /* ---------------------------------------------------------- التشغيل */

    function mount(host, hooks) {
        if (!available()) return false;
        if (view.ok && view.host === host) { update(hooks.agents || []); return true; }
        destroy();
        T = window.THREE;
        view.hooks = hooks || {};
        view.host = host;
        var rect = host.getBoundingClientRect();
        var w = Math.max(240, Math.round(rect.width));
        var h = Math.max(240, Math.round(rect.height));

        var renderer;
        try {
            renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        } catch (e) { return false; }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        renderer.setClearColor(0x000000, 0);
        renderer.domElement.setAttribute('aria-label', 'مشهد المكتب ثلاثي الأبعاد: اضغط على أي وكيل باش تحل الحوار معاه');
        renderer.domElement.setAttribute('role', 'img');
        host.appendChild(renderer.domElement);
        view.renderer = renderer;
        view.canvas = renderer.domElement;

        var scene = new T.Scene();
        scene.background = null;
        view.scene = scene;

        var aspect = w / h;
        var span = spanFor(aspect);
        var camera = new T.OrthographicCamera(-span * aspect, span * aspect, span, -span, 0.1, 300);
        camera.position.set(20, 20, 20);
        camera.lookAt(0, 0, 0);
        view.camera = camera;

        scene.add(new T.HemisphereLight(0xcfe0ff, 0x111a26, 0.5));
        var key = new T.DirectionalLight(0xffffff, 0.8);
        key.position.set(14, 24, 10);
        scene.add(key);
        var fill = new T.DirectionalLight(0x7ea8e0, 0.3);
        fill.position.set(-16, 12, -14);
        scene.add(fill);

        var g = new T.Group();
        scene.add(g);
        room(g);

        view.desks = {}; view.pick = []; view.labels = {};
        (hooks.agents || []).forEach(function (a) {
            deskAt(g, a.x, a.z, a);
        });

        view.target = new T.Vector3(0, 0, 0);
        view.want = view.target.clone();
        view.zoom = view.wantZoom = fitZoom();

        view.raycaster = new T.Raycaster();
        view.pointer = new T.Vector2();
        bindPointer();

        view.ro = new ResizeObserver(function () { resize(); });
        view.ro.observe(host);
        view.ok = true;
        view.ready = true;
        resize();
        loop();
        return true;
    }

    function fitZoom() { return view.host && view.host.clientWidth < 620 ? 1.02 : 1.12; }

    function spanFor(aspect) { return Math.max(10.4, 13.4 / Math.max(0.45, aspect)); }

    function resize() {
        if (!view.ok) return;
        var host = view.host;
        var w = Math.max(240, host.clientWidth);
        var h = Math.max(200, host.clientHeight);
        var aspect = w / h;
        var span = spanFor(aspect);
        view.camera.left = -span * aspect;
        view.camera.right = span * aspect;
        view.camera.top = span;
        view.camera.bottom = -span;
        view.camera.updateProjectionMatrix();
        view.renderer.setSize(w, h, false);
    }

    function bindPointer() {
        var down = null;
        view.canvas.addEventListener('pointerdown', function (e) {
            down = { x: e.clientX, y: e.clientY, t: Date.now() };
        });
        view.canvas.addEventListener('pointerup', function (e) {
            if (!down) return;
            var moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
            var quick = Date.now() - down.t < 700;
            down = null;
            if (moved > 12 || !quick) return;
            var id = pickAt(e.clientX, e.clientY);
            if (id && view.hooks.onSelect) view.hooks.onSelect(id);
        });
        view.canvas.addEventListener('pointermove', function (e) {
            if (!view.raycaster) return;
            view.canvas.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab';
        });
    }

    function pickAt(clientX, clientY) {
        var rect = view.canvas.getBoundingClientRect();
        view.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        view.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        view.raycaster.setFromCamera(view.pointer, view.camera);
        var hits = view.raycaster.intersectObjects(view.pick, true);
        for (var i = 0; i < hits.length; i++) {
            var a = hits[i].object.userData && hits[i].object.userData.agent;
            if (a) return a;
        }
        return '';
    }

    function loop() {
        view.raf = requestAnimationFrame(loop);
        if (!view.ok) return;
        var t = view.target;
        var w = view.want;
        t.x += (w.x - t.x) * 0.12;
        t.y += (w.y - t.y) * 0.12;
        t.z += (w.z - t.z) * 0.12;
        view.zoom += (view.wantZoom - view.zoom) * 0.14;
        var cam = view.camera;
        cam.zoom = view.zoom;
        cam.updateProjectionMatrix();
        cam.position.set(t.x + 20, 20, t.z + 20);
        cam.lookAt(t.x, -0.45, t.z);
        view.renderer.render(view.scene, cam);
    }

    /* -------------------------------------------------------- التحكم */

    function focus(id) {
        if (!view.ok) return;
        var d = view.desks[id];
        if (!d) { reset(); return; }
        view.want = new T.Vector3(d.x, 0, d.z);
        view.wantZoom = view.host && view.host.clientWidth < 620 ? 1.35 : 1.75;
    }

    function reset() {
        if (!view.ok) return;
        view.want = new T.Vector3(0, 0, 0);
        view.wantZoom = fitZoom();
    }

    function zoomBy(dir) {
        if (!view.ok) return;
        view.wantZoom = Math.max(0.6, Math.min(3, view.wantZoom + (dir > 0 ? 0.25 : -0.25)));
    }

    function update(agents) {
        if (!view.ok) return;
        (agents || []).forEach(function (a) {
            var d = view.desks[a.id];
            if (!d) return;
            var canvas = d.label.userData.canvas;
            drawLabel(canvas, a);
            if (d.label.material.map) d.label.material.map.needsUpdate = true;
        });
    }

    function destroy() {
        if (view.raf) cancelAnimationFrame(view.raf);
        if (view.ro) { try { view.ro.disconnect(); } catch (e) {} }
        if (view.renderer) {
            try {
                view.renderer.dispose();
                if (view.renderer.domElement && view.renderer.domElement.parentNode) {
                    view.renderer.domElement.parentNode.removeChild(view.renderer.domElement);
                }
            } catch (e) {}
        }
        view.ok = false; view.ready = false; view.host = null; view.canvas = null;
        view.renderer = null; view.scene = null; view.camera = null; view.ro = null;
        view.desks = {}; view.pick = []; view.labels = {};
    }

    return {
        available: available,
        mount: mount,
        focus: focus,
        reset: reset,
        zoomBy: zoomBy,
        update: update,
        destroy: destroy,
        isReady: function () { return !!view.ok; }
    };
})();

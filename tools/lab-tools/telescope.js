/* 굴절 망원경(경위대): 3D 모습(Three.js) + 파인더·접안렌즈 시야(Canvas, 뒤집힌 상). 각도 단위 = 도
   az 는 오른쪽이 +, alt 는 위가 + */
(function () {
  'use strict';
  var K = window.LabKit.scope, N = 480, D2R = Math.PI / 180;
  var THREE_URL = '../../vendor/three-0.186.1/build/three.module.js';
  var OBJ = {
    tower: { name: '먼 철탑', az: -20, alt: 6, day: true },
    moon: { name: '달', az: 24, alt: 36 },
    jupiter: { name: '목성', az: -38, alt: 47 },
    saturn: { name: '토성', az: 58, alt: 28 }
  };
  var NIGHT = ['moon', 'jupiter', 'saturn'];
  var STARS = (function () { var r = Lab.seeded(2026), a = []; for (var i = 0; i < 2600; i++) a.push({ az: r() * 360 - 180, alt: r() * 80 - 2, m: r() }); return a; })();
  var CRATERS = (function () { var r = Lab.seeded(99), a = []; for (var i = 0; i < 90; i++) { var q = Math.sqrt(r()) * 0.93, t = r() * 6.283; a.push([q * Math.cos(t), q * Math.sin(t), 0.012 + Math.pow(r(), 3) * 0.12]); } return a; })();

  /* 하늘의 물체를 그린다. (x,y) = 화면 좌표, d = 각지름 1도가 차지하는 픽셀. 바로 선 모습으로 그린다 */
  function body(g, id, x, y, d) {
    var circle = function (cx, cy, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, Math.max(0.6, r), 0, 7); g.fill(); };
    if (id === 'moon') {
      var R = 0.26 * d;
      circle(x, y, R, '#d9d6cc');
      g.save(); g.beginPath(); g.arc(x, y, Math.max(0.6, R), 0, 7); g.clip();
      [[-0.3, -0.35, 0.33], [0.1, -0.2, 0.22], [-0.45, 0.15, 0.27], [0.3, 0.1, 0.18]].forEach(function (m) { circle(x + m[0] * R, y + m[1] * R, m[2] * R, 'rgba(110,110,115,.55)'); });
      CRATERS.forEach(function (c) { if (c[2] * R < 0.8) return; circle(x + c[0] * R, y + c[1] * R, c[2] * R, '#c6c2b7'); circle(x + (c[0] + c[2] * 0.2) * R, y + (c[1] + c[2] * 0.15) * R, c[2] * R * 0.7, '#d4d1c7'); });
      g.fillStyle = 'rgba(8,10,22,.93)'; g.beginPath(); g.arc(x, y, R * 1.02, Math.PI / 2, Math.PI * 1.5); g.ellipse(x, y, R * 0.35, R * 1.02, 0, Math.PI * 1.5, Math.PI / 2, true); g.fill();
      g.restore();
    } else if (id === 'jupiter') {
      var J = 0.0062 * d;
      circle(x, y, J, '#e9d9b6');
      if (J > 2) { g.save(); g.beginPath(); g.arc(x, y, J, 0, 7); g.clip(); g.fillStyle = '#a9784c'; g.fillRect(x - J, y - J * 0.42, 2 * J, J * 0.2); g.fillRect(x - J, y + J * 0.2, 2 * J, J * 0.22); g.restore(); }
      [-0.052, -0.026, 0.017, 0.068].forEach(function (o) { circle(x + o * d, y + o * d * 0.05, Math.max(1.1, 0.0007 * d), '#fff'); });
    } else if (id === 'saturn') {
      var s = 0.0026 * d;
      g.save(); g.translate(x, y); g.rotate(-0.32);
      var ring = function (a, b) { g.strokeStyle = '#d9c797'; g.lineWidth = Math.max(1, s * 0.55); g.beginPath(); g.ellipse(0, 0, s * 2.1, s * 0.75, 0, a, b); g.stroke(); };
      ring(Math.PI, Math.PI * 2); circle(0, 0, s, '#e7cf8f'); ring(0, Math.PI);
      g.restore();
    } else if (id === 'tower') {
      var h = 0.5 * d, w = 0.14 * d;
      g.strokeStyle = '#3a3f46'; g.lineWidth = Math.max(1, d * 0.006); g.beginPath();
      g.moveTo(x - w, y + h); g.lineTo(x, y); g.lineTo(x + w, y + h);
      for (var i = 1; i <= 6; i++) { var yy = y + h * i / 6.4, ww = w * i / 6.4, y2 = y + h * (i + 1) / 6.4, w2 = w * (i + 1) / 6.4; g.moveTo(x - ww, yy); g.lineTo(x + ww, yy); if (i < 6) { g.moveTo(x - ww, yy); g.lineTo(x + w2, y2); } }
      g.moveTo(x - w * 0.45, y + h * 0.2); g.lineTo(x + w * 0.45, y + h * 0.2); g.stroke();
      circle(x, y, Math.max(3.2, d * 0.012), '#d8271c');     // 꼭대기 빨간 항공등 = 정렬 목표점
    }
  }

  function create(stage, env) {
    var high = env.level === 'high';
    var s = { az: 5, alt: 20, eye: 25, focus: 20, err: { x: 1.2, y: -0.9 }, day: false, target: 'moon', drift: 0, locked: false, damaged: false, hl: null, orbit: [0.75, 0.13] };
    var self = { onChange: null }, onState = null, timer = 0, dead = false, gl = null;

    var b1 = Lab.box(stage, '망원경의 모습 — 끌어서 둘러보기');
    var holder = Lab.el('div', { class: 'scope3d', id: 'scope3d' }, b1);
    var pair = Lab.el('div', { class: 'pair views' }, stage);
    var bF = Lab.box(pair, '파인더(6배, 시야 7°)'), bE = Lab.box(pair, '접안렌즈');
    var fw = Lab.el('div', { class: 'eyepiece' }, bF), finder = Lab.el('canvas', { width: N, height: N, id: 'finder' }, fw);
    var ew = Lab.el('div', { class: 'eyepiece' }, bE), main = Lab.el('canvas', { width: N, height: N, id: 'eyecanvas' }, ew);
    var info = Lab.el('p', { class: 'info', id: 'scope-info' }, bE);
    var big = Lab.el('button', { type: 'button', id: 'bigeye', text: '가운데 3배 확대(보기용)', on: function () { var on = big.classList.toggle('on'); main.style.transform = on ? 'scale(3)' : ''; } }, bE);
    var b3 = Lab.box(stage, '조작');
    var mv = function (dx, dy) { return function () { move(dx, dy); }; };
    var rows = [
      Lab.pad(b3, '손으로 크게(5°)', [['←', mv(-5, 0), 'bigL'], ['→', mv(5, 0), 'bigR'], ['↑', mv(0, 5), 'bigU'], ['↓', mv(0, -5), 'bigD']]),
      Lab.pad(b3, '미동 손잡이(0.5°)', [['←', mv(-0.5, 0), 'midL'], ['→', mv(0.5, 0), 'midR'], ['↑', mv(0, 0.5), 'midU'], ['↓', mv(0, -0.5), 'midD']]),
      Lab.pad(b3, '아주 조금(0.05°)', [['←', mv(-0.05, 0), 'finL'], ['→', mv(0.05, 0), 'finR'], ['↑', mv(0, 0.05), 'finU'], ['↓', mv(0, -0.05), 'finD']])
    ];
    var cEye = Lab.el('div', { class: 'row' }, b3);
    Lab.el('span', { class: 'lab', text: '접안렌즈' }, cEye);
    var eb = Lab.buttons(cEye, K.EYE.map(function (f) { return [String(f), f + ' mm']; }), function (k) { if (s.locked) return; s.eye = +k; changed(); }, '25');
    var rf = Lab.pad(b3, '초점 손잡이', [['◀◀', function () { foc(-5); }, 'fo--'], ['◀', function () { foc(-1); }, 'fo-'], ['▶', function () { foc(1); }, 'fo+'], ['▶▶', function () { foc(5); }, 'fo++']]);
    var sc = function (dx, dy) { return function () { screw(dx, dy); }; };
    var rs = Lab.pad(b3, '파인더 나사(십자선 이동)', [['←', sc(-0.5, 0), 'scL'], ['→', sc(0.5, 0), 'scR'], ['↑', sc(0, 0.5), 'scU'], ['↓', sc(0, -0.5), 'scD'], ['← 조금', sc(-0.1, 0), 'scl'], ['→ 조금', sc(0.1, 0), 'scr'], ['↑ 조금', sc(0, 0.1), 'scu'], ['↓ 조금', sc(0, -0.1), 'scd']]);
    var cSky = Lab.el('div', { class: 'row' }, b3);
    Lab.el('span', { class: 'lab', text: '때' }, cSky);
    var tb = Lab.buttons(cSky, [['day', '☀️ 낮(정렬)'], ['night', '🌙 밤(관측)']], function (k) { if (s.locked) return; s.day = k === 'day'; if (s.day) s.target = 'tower'; else if (s.target === 'tower') s.target = 'moon'; changed(); }, 'night');
    var cDr = Lab.el('div', { class: 'row' }, b3);
    Lab.el('span', { class: 'lab', text: '지구 자전' }, cDr);
    var db = Lab.buttons(cDr, [['0', '멈춤'], ['1', '실제 속도'], ['10', '10배 빠르게']], function (k) { s.drift = +k; db.set(k); }, '0');

    function r2(v) { return Math.round(v * 1000) / 1000; }
    function move(dx, dy) { if (s.locked) return; s.az = r2(Math.max(-90, Math.min(90, s.az + dx))); s.alt = r2(Math.max(0, Math.min(75, s.alt + dy))); changed(); }
    function foc(d) { if (s.locked) return; s.focus = Math.max(0, Math.min(100, s.focus + d)); changed(); }
    /* 화살표 = 화면에서 십자선이 풍경에 대해 옮겨 가는 쪽(십자선은 가운데에 그리므로 풍경이 반대로 흐른다) */
    function screw(dx, dy) { if (s.locked) return; s.err.x = r2(s.err.x - dx); s.err.y = r2(s.err.y - dy); changed(); }
    function changed() { draw(); if (self.onChange) self.onChange(); if (onState) onState(); }
    function objects() { return s.day ? ['tower'] : NIGHT; }
    function pos(id) { var o = OBJ[id]; return { az: o.az + (o.day ? 0 : s.sky || 0), alt: o.alt }; }

    /* 시야 하나 그리기: M 배율, afov 겉보기 시야(도), center = 겨누는 방향 */
    function view(cv, center, M, afov, o) {
      var g = cv.getContext('2d'), k = N / afov * M;     // 하늘의 1도가 차지하는 픽셀
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N);
      g.save(); g.translate(N / 2, N / 2); g.rotate(Math.PI);        // 굴절 망원경: 상하좌우가 뒤집힌 상
      var R = N * 0.75, tfov = afov / M, at = function (p) { var q = K.offset(p, center); return [q[0] * k, -q[1] * k]; };
      if (s.day) {
        var hz = at({ az: center.az, alt: 5.5 })[1];
        g.fillStyle = '#a9d3f3'; g.fillRect(-R, -R, 2 * R, 2 * R);
        g.fillStyle = '#6f8f5a'; if (hz < R) g.fillRect(-R, Math.max(-R, hz), 2 * R, R - Math.max(-R, hz));
      } else {
        g.fillStyle = '#080a16'; g.fillRect(-R, -R, 2 * R, 2 * R);
        STARS.forEach(function (st) {
          var q = at({ az: st.az + (s.sky || 0), alt: st.alt });
          if (Math.abs(q[0]) > R || Math.abs(q[1]) > R) return;
          g.fillStyle = 'rgba(255,255,255,' + (0.3 + st.m * 0.65) + ')'; g.beginPath(); g.arc(q[0], q[1], 0.7 + st.m * st.m * 2, 0, 7); g.fill();
        });
      }
      objects().forEach(function (id) {
        var p = pos(id), q = at(p);
        if (K.dist(p, center) > tfov * 0.75 + 0.6) return;
        body(g, id, q[0], q[1], k);
        if (o.finder && id !== 'tower' && id !== 'moon') { g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(q[0], q[1], 4.5, 0, 7); g.fill(); }
      });
      g.restore();
      if (o.finder) {
        g.strokeStyle = s.day ? '#111' : '#ff5b4d'; g.lineWidth = 2; g.beginPath(); g.moveTo(N / 2, 0); g.lineTo(N / 2, N / 2 - 8); g.moveTo(N / 2, N / 2 + 8); g.lineTo(N / 2, N); g.moveTo(0, N / 2); g.lineTo(N / 2 - 8, N / 2); g.moveTo(N / 2 + 8, N / 2); g.lineTo(N, N / 2); g.stroke();
        g.beginPath(); g.arc(N / 2, N / 2, 8, 0, 7); g.stroke();
      }
    }
    function drawViews() {
      view(finder, { az: s.az + s.err.x / Math.cos(s.alt * D2R), alt: s.alt + s.err.y }, 6, 6 * K.FINDER, { finder: true });
      view(main, { az: s.az, alt: s.alt }, K.mag(s.eye), K.AFOV, {});
      fw.style.background = ew.style.background = s.day ? '#a9d3f3' : '#080a16';     // 흐릴 때 가장자리가 검게 번지지 않게
      var err = K.focusErr(s.focus, s.eye), over = K.mag(s.eye) > K.maxUseful, px = Math.min(16, err * 0.55) + (over ? 1.8 : 0);
      main.style.filter = 'blur(' + (px * (ew.clientWidth || 300) / 340).toFixed(2) + 'px)' + (over ? ' brightness(.75)' : '');
      info.innerHTML = '초점 거리 ' + s.eye + ' mm' + (s.locked ? '' : ' → <b>' + +K.mag(s.eye).toFixed(0) + '배</b> · 실제 시야 약 ' + K.tfov(s.eye).toFixed(2) + '°') + ' · 초점 손잡이 ' + s.focus;
    }

    /* ───── 3D ───── */
    function dir(THREE, az, alt) { return new THREE.Vector3(Math.sin(az * D2R) * Math.cos(alt * D2R), Math.sin(alt * D2R), -Math.cos(az * D2R) * Math.cos(alt * D2R)); }
    function build(THREE) {
      var ren;
      try { ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { holder.textContent = '이 기기에서는 3D 화면을 표시할 수 없습니다. 아래 시야와 조작은 그대로 쓸 수 있습니다.'; return; }
      ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); holder.appendChild(ren.domElement);
      var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 2, 0.1, 400);
      scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x404830, 1.7));
      var sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 8, 5); scene.add(sun);
      var parts = {};
      var mat = function (c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.15 }); };
      var cyl = function (name, rt, rb, h, color, parent) { var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 28), mat(color)); parent.add(m); if (name) (parts[name] = parts[name] || []).push(m); return m; };
      var ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), mat(0x55704a)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
      [0, 120, 240].forEach(function (a) {
        var top = new THREE.Vector3(0, 1.5, 0), foot = new THREE.Vector3(0.75 * Math.sin((a + 60) * D2R), 0, 0.75 * Math.cos((a + 60) * D2R)), v = top.clone().sub(foot);
        var leg = cyl('tripod', 0.035, 0.028, v.length(), 0x8a5a33, scene);
        leg.position.copy(foot).add(v.clone().multiplyScalar(0.5)); leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
      });
      cyl('tripod', 0.2, 0.2, 0.05, 0x333a44, scene).position.y = 0.55;
      var head = new THREE.Group(); head.position.y = 1.55; scene.add(head);
      cyl('mount', 0.13, 0.15, 0.16, 0x2f3946, head);
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.16), mat(0x2f3946)); arm.position.set(-0.17, 0.2, 0); head.add(arm); parts.mount.push(arm);
      var tube = new THREE.Group(); tube.position.y = 0.32; head.add(tube);
      var along = function (m, z) { m.rotation.x = -Math.PI / 2; m.position.z = z; return m; };   // 원통 축을 앞(−z)으로
      along(cyl('tube', 0.12, 0.12, 1.3, 0xe9edf2, tube), -0.1);
      along(cyl('hood', 0.15, 0.15, 0.28, 0x2b3440, tube), -0.88);
      along(cyl('objective', 0.125, 0.125, 0.02, 0x6fb7ff, tube), -1.03);
      along(cyl('focuser', 0.07, 0.07, 0.28, 0x333a44, tube), 0.68);
      along(cyl('eyepiece', 0.045, 0.055, 0.14, 0x111418, tube), 0.88);
      var knob = cyl('focuser', 0.055, 0.055, 0.22, 0xc9a23a, tube); knob.rotation.z = Math.PI / 2; knob.position.set(0, -0.08, 0.62);
      var fg = new THREE.Group(); fg.position.set(0.16, 0.17, 0.2); tube.add(fg);
      along(cyl('finder', 0.038, 0.038, 0.46, 0xc8362f, fg), 0);
      along(cyl('finder', 0.022, 0.022, 0.08, 0x111418, fg), 0.27);
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.05), mat(0x333a44)); post.position.set(-0.05, -0.06, 0); post.rotation.z = -0.8; fg.add(post);
      var beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -1.1), new THREE.Vector3(0, 0, -9)]), new THREE.LineDashedMaterial({ color: 0xffd23f, dashSize: 0.18, gapSize: 0.14 }));
      beam.computeLineDistances(); tube.add(beam);
      var sky = new THREE.Group(); scene.add(sky);
      var starGeo = new THREE.BufferGeometry().setFromPoints(STARS.slice(0, 500).map(function (q) { return dir(THREE, q.az, Math.max(1, q.alt)).multiplyScalar(90); }));
      var starPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })); scene.add(starPts);
      var label = function (text, color) {
        var c = document.createElement('canvas'); c.width = 256; c.height = 96; var g = c.getContext('2d');
        g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.fillStyle = color; g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeText(text, 128, 40); g.fillText(text, 128, 40); g.beginPath(); g.arc(128, 74, 13, 0, 7); g.stroke(); g.fill();
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); sp.scale.set(3.4, 1.28, 1); return sp;
      };
      var marks = {};
      Object.keys(OBJ).forEach(function (id) { var m = label(OBJ[id].name, { tower: '#ff8f82', moon: '#fff', jupiter: '#ffe0a8', saturn: '#f4d985' }[id]); marks[id] = m; sky.add(m); });
      var drag = null, el = ren.domElement;
      el.style.touchAction = 'none'; el.classList.add('drag');
      el.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', function (e) { if (!drag) return; s.orbit[0] -= (e.clientX - drag[0]) * 0.008; s.orbit[1] = Math.max(0.02, Math.min(1.3, s.orbit[1] + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; render(); });
      ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { drag = null; }); });
      function render() {
        var w = holder.clientWidth, h = holder.clientHeight; if (!w || !h) return;
        ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
        head.rotation.y = -s.az * D2R; tube.rotation.x = s.alt * D2R;
        scene.background = new THREE.Color(s.day ? 0x9ecbef : 0x0b1022); starPts.visible = !s.day; starPts.rotation.y = -(s.sky || 0) * D2R;
        Object.keys(OBJ).forEach(function (id) { var p = pos(id); marks[id].visible = !!OBJ[id].day === s.day; marks[id].position.copy(dir(THREE, p.az, p.alt).multiplyScalar(14)).add(new THREE.Vector3(0, 1.87, 0)); });
        var t = s.orbit[0], u = s.orbit[1], r = Math.max(4.6, 4.6 * 1.5 / cam.aspect);
        cam.position.set(r * Math.sin(t) * Math.cos(u), 1.7 + r * Math.sin(u), r * Math.cos(t) * Math.cos(u)); cam.lookAt(0, 1.8, -0.5);
        for (var n in parts) parts[n].forEach(function (m) { m.material.emissive.setHex(s.hl === n ? 0xff8800 : 0x000000); });
        ren.render(scene, cam);
      }
      gl = { render: render, dispose: function () { ren.dispose(); ren.forceContextLoss(); } };
      render();
    }
    import(THREE_URL).then(function (THREE) { if (!dead) build(THREE); }).catch(function () { holder.textContent = '3D 라이브러리를 불러오지 못했습니다. 아래 시야와 조작은 그대로 쓸 수 있습니다.'; });

    function draw() {
      drawViews(); if (gl) gl.render();
      eb.set(s.eye); tb.set(s.day ? 'day' : 'night');
      rows.concat([rf, rs]).forEach(function (r) { r.buttons.forEach(function (b) { b.disabled = s.locked; }); });
      for (var k in eb.map) eb.map[k].disabled = s.locked; for (var q in tb.map) tb.map[q].disabled = s.locked;
    }
    var resize = function () { draw(); };
    window.addEventListener('resize', resize);
    timer = setInterval(function () {
      if (!s.drift || s.day) return;
      s.sky = (s.sky || 0) + 0.0042 * s.drift * 0.25;     // 하늘은 1초에 약 0.0042°(15″) 움직인다
      draw(); if (onState) onState();
    }, 250);

    function reset(o) {
      Object.assign(s, { az: 5, alt: 20, eye: 25, focus: 20, err: { x: 0, y: 0 }, day: false, target: 'moon', drift: 0, sky: 0, locked: false, hl: null }, o);
      s.err = { x: s.err.x, y: s.err.y }; db.set(s.drift); draw();
    }
    /* 대상을 파인더·접안렌즈 중앙에 둔 상태 */
    function aimed(id, o) { var p = OBJ[id]; return Object.assign({ az: p.az, alt: p.alt, day: !!p.day, target: id, focus: K.FOCUS[(o && o.eye) || 25][0] }, o); }
    function ui(o) { b1.hidden = !o.d3; pair.hidden = !o.views; b3.hidden = !o.ctrl; var set = o.rows || {}; rows.forEach(function (r) { r.row.hidden = !set.move; }); cEye.hidden = !set.eye; rf.row.hidden = !set.focus; rs.row.hidden = !set.screw; cSky.hidden = !set.sky; cDr.hidden = !set.drift; }
    var ALL = { d3: true, views: true, ctrl: true, rows: { move: true, eye: true, focus: true, screw: true, sky: true, drift: high } };
    function describe() {
      var id = s.target, p = pos(id), name = OBJ[id].name, fd = K.dist(p, { az: s.az + s.err.x / Math.cos(s.alt * D2R), alt: s.alt + s.err.y }), md = K.dist(p, s), f = K.focusErr(s.focus, s.eye);
      var a = fd <= 0.25 ? '파인더 십자선 <b>중앙</b>' : fd <= K.FINDER / 2 ? '파인더에 보임' : '파인더 밖';
      var b = md <= K.tfov(s.eye) * 0.2 ? '접안렌즈 <b>중앙</b>' : md <= K.tfov(s.eye) / 2 ? '접안렌즈에 보임' : '접안렌즈 밖';
      var ok = md <= K.tfov(s.eye) * 0.2 && !f;
      return Lab.msg(ok ? 'ok' : '', name + ': ' + a + ' · ' + b + ' · 초점 ' + (f ? '흐림' : '<b>선명</b>')) + (K.mag(s.eye) > K.maxUseful ? Lab.msg('warn', '구경 80 mm의 알맞은 최대 배율(약 160배)을 넘어 상이 어둡고 흐립니다.') : '');
    }

    /* ───── 배우기 ───── */
    self.lesson = function () {
      function step(o, u) { onState = null; env.status(''); ui(u); reset(o); }
      function live(fn) { onState = function () { env.status(fn ? fn() : describe()); }; onState(); }
      var V = { views: true, ctrl: true };
      var view1 = function (rows) { return Object.assign({ rows: rows }, V); };
      var list = [
        { title: '각 부분의 이름', body: '<p>단추를 눌러 위치를 확인하세요.</p><div class="row" id="parts"></div><div id="part-text"></div>',
          enter: function () {
            step({ az: -25, alt: 25 }, { d3: true });
            var T = { objective: ['대물렌즈', '앞쪽의 큰 렌즈. 빛을 모아 상을 만듭니다. 지름(구경)이 클수록 밝습니다.'], hood: ['후드', '옆에서 들어오는 빛과 이슬을 막습니다.'], tube: ['경통', '렌즈를 일정한 간격으로 잡아 주는 통.'], finder: ['파인더', '배율이 낮고 시야가 넓은 작은 망원경. 대상을 먼저 찾습니다.'], eyepiece: ['접안렌즈', '눈을 대는 렌즈. 바꿔 끼워 배율을 바꿉니다.'], focuser: ['초점 조절부', '손잡이를 돌려 상을 선명하게 합니다.'], mount: ['가대(경위대)', '위아래·좌우로 움직이게 하는 받침.'], tripod: ['삼각대', '평평한 곳에 수평으로 세웁니다.'] };
            var box = document.getElementById('parts'), b = Lab.buttons(box, Object.keys(T).map(function (k) { return [k, T[k][0]]; }), pick);
            function pick(k) { b.set(k); s.hl = k; if (gl) gl.render(); document.getElementById('part-text').innerHTML = Lab.msg('ok', '<b>' + T[k][0] + '</b>: ' + T[k][1]); }
            pick('objective');
          } },
        { title: '안전과 설치', body: '<div class="msg bad"><b>망원경이나 파인더로 태양을 절대 보지 않습니다.</b> 순간에도 눈을 다쳐 실명할 수 있습니다. 태양 관측은 대물렌즈 앞에 씌우는 <b>전용 필터</b>를 갖추고 지도자와 함께합니다. 낮에 정렬할 때도 태양 근처를 향하지 않습니다.</div><ol><li>평평하고 흔들리지 않는 곳, 불빛이 적은 곳</li><li>삼각대를 벌려 <b>수평</b>으로</li><li>가대 → 경통 → 파인더 → 접안렌즈 순서로 설치</li><li>고정 나사를 확인</li></ol>',
          enter: function () { step({ az: 0, alt: 15, day: true }, { d3: true }); } },
        { title: '파인더 정렬 ① 주 망원경', body: '<p>낮에 <b>멀리 있는 고정된 물체</b>(철탑 꼭대기의 빨간 등)를 이용합니다.</p><p>접안렌즈 <b>25 mm(낮은 배율)</b>를 끼우고, 미동 손잡이로 빨간 점을 접안렌즈 <b>중앙</b>에 놓은 뒤 초점을 맞춥니다.</p><p>상이 뒤집혀 있어 철탑이 거꾸로 보입니다.</p>',
          enter: function () { step({ az: -20.9, alt: 5.5, day: true, target: 'tower', err: { x: 1.2, y: 0.9 } }, view1({ move: true, focus: true })); live(function () { var ok = K.centered(pos('tower'), s, 25) && !K.focusErr(s.focus, 25); return Lab.msg(ok ? 'ok' : '', ok ? '중앙에 선명하게 들어왔습니다.' : K.centered(pos('tower'), s, 25) ? '이제 초점을 맞추세요.' : '빨간 점을 중앙으로.'); }); } },
        { title: '파인더 정렬 ② 파인더 나사', body: '<p>주 망원경은 <b>움직이지 않고</b>, <b>파인더 나사</b>만 돌려 파인더의 <b>십자선 중앙</b>에 빨간 점을 맞춥니다.</p><p>이렇게 해 두면 파인더 중앙에 놓은 대상이 접안렌즈에도 들어옵니다. 옮기다 부딪히면 다시 정렬합니다.</p>',
          enter: function () { step(aimed('tower', { err: { x: 1.2, y: 0.9 } }), view1({ screw: true })); live(function () { return K.aligned(s.err) ? Lab.msg('ok', '정렬 완료!') : Lab.msg('', '십자선과 빨간 점의 차이 ' + Math.hypot(s.err.x, s.err.y).toFixed(1) + '°'); }); } },
        { title: '대상 찾기', body: '<p>밤에는 ① 맨눈으로 보며 경통을 <b>대략</b> 겨누고 ② <b>파인더</b> 십자선 중앙에 넣은 다음 ③ 접안렌즈를 봅니다.</p><p><b>달</b>을 파인더 중앙에 넣어 보세요.</p>',
          enter: function () { step({ az: 14, alt: 27 }, { d3: true, views: true, ctrl: true, rows: { move: true } }); live(); } },
        { title: '초점 맞추기', body: '<p>접안렌즈를 보며 <b>초점 손잡이</b>를 천천히 돌려 가장 선명한 곳을 찾습니다. 지나쳤다가 되돌아오면 찾기 쉽습니다. 접안렌즈를 누르거나 경통을 흔들지 않습니다.</p>',
          enter: function () { step(aimed('moon', { focus: 15 }), view1({ focus: true })); live(); } },
        { title: '상의 방향', body: '<p>이 굴절 망원경(천정 프리즘 없음)의 상은 <b>상하좌우가 뒤집혀</b> 있습니다.</p><p>화살표로 망원경을 움직여 보세요. 상은 <b>망원경을 움직인 쪽</b>으로 흘러갑니다. 따라서 오른쪽에 보이는 대상을 가운데로 옮기려면 망원경을 <b>왼쪽</b>으로 움직입니다.</p>',
          enter: function () { step(aimed('moon', { az: 24.3 }), view1({ move: true })); live(); } },
        { title: '배율 높이기', body: '<p>낮은 배율에서 대상을 <b>중앙</b>에 놓은 뒤 짧은 초점 거리의 접안렌즈(10 mm)로 바꿉니다. 시야가 좁아지고, <b>초점을 다시</b> 맞춰야 합니다.</p><p>4 mm(225배)도 끼워 보세요. 배율만 높다고 잘 보이지 않습니다.</p>',
          enter: function () { step(aimed('jupiter'), view1({ move: true, eye: true, focus: true })); live(); } }
      ];
      if (high) list.push(
        { title: '배율·집광력·분해능', body: '<p><b>배율</b> = 대물렌즈 초점 거리 ÷ 접안렌즈 초점 거리<br>900 mm ÷ 10 mm = <b>90배</b></p><p><b>집광력</b> ∝ 구경² : 80 mm는 눈동자(7 mm)의 약 (80/7)² ≈ <b>130배</b>의 빛을 모읍니다.</p><p><b>분해능</b>(구별할 수 있는 최소 각) ≈ 116″ ÷ D(mm) ≈ <b>1.5″</b>. 구경이 클수록 세밀합니다.</p><p>알맞은 최대 배율은 대략 구경(mm)의 2배 → 160배.</p>',
          enter: function () { step(aimed('saturn', { eye: 10 }), view1({ eye: true, focus: true })); live(); } },
        { title: '일주 운동 따라가기', body: '<p>지구가 자전해 천체는 1시간에 약 <b>15°</b> 움직입니다. 배율이 높을수록 시야에서 빨리 벗어납니다. (남쪽 하늘: 동 → 서)</p><p>「10배 빠르게」를 켜고 미동 손잡이로 따라가 보세요. 적도의식 가대는 한 축만 돌려 따라갈 수 있습니다.</p>',
          enter: function () { step(aimed('jupiter', { eye: 10 }), view1({ move: true, drift: true })); live(); } });
      return list;
    };

    /* ───── 해 보기 ───── */
    self.tryit = function () {
      var goal = 'moon';
      return {
        help: '<p>처음에는 파인더가 어긋나 있습니다. <b>낮</b>에 철탑으로 정렬한 뒤, <b>밤</b>으로 바꿔 대상을 고르고 25 mm → 10 mm 순서로 관측하세요.</p><div id="try-goal" class="row"></div>',
        start: function () {
          ui(ALL); reset({ day: true, target: 'tower', az: -18.5, alt: 7, err: { x: 1.1, y: -0.8 } });
          var box = document.getElementById('try-goal');
          var b = Lab.buttons(box, NIGHT.map(function (k) { return [k, OBJ[k].name]; }), function (k) { goal = k; b.set(k); s.target = k; s.day = false; changed(); }, goal);
          tb.map.day.addEventListener('click', function () { s.target = 'tower'; changed(); });
          tb.map.night.addEventListener('click', function () { s.target = goal; changed(); });
          onState = function () { env.status(describe() + (s.day ? Lab.msg(K.aligned(s.err) ? 'ok' : '', K.aligned(s.err) ? '파인더 정렬됨' : '파인더 정렬 전') : '')); }; onState();
        },
        fields: [],
        check: function () {
          if (s.day) return { ok: K.aligned(s.err), msg: K.aligned(s.err) ? '파인더가 정렬되었습니다. 이제 밤으로 바꾸세요.' : '아직 파인더와 주 망원경의 방향이 다릅니다.' };
          var res = judge(goal, s.eye);
          return { ok: res.ok, msg: res.msg + (res.ok && s.eye === 25 ? ' 이제 10 mm로 바꿔 보세요.' : '') };
        },
        solution: function () { return '낮: 25 mm로 빨간 점을 중앙에 → 파인더 나사로 십자선 맞추기. 밤: 파인더 중앙에 대상 → 접안렌즈 확인 → 초점 → 10 mm로 교체 → 초점'; }
      };
    };
    function judge(id, eye) {
      var no = function (m) { return { ok: false, msg: m }; };
      if (s.day) return no('밤에 관측하세요.');
      if (s.eye !== eye) return no('접안렌즈를 ' + eye + ' mm로 바꾸세요.');
      var p = pos(id), d = K.dist(p, s);
      if (d > K.tfov(eye) / 2) return no(OBJ[id].name + '이(가) 접안렌즈 시야에 없습니다. 파인더부터 확인하세요.');
      if (!K.centered(p, s, eye)) return no('시야 <b>가운데</b>로 더 옮기세요.');
      if (K.focusErr(s.focus, eye)) return no('초점이 흐립니다.');
      return { ok: true, msg: OBJ[id].name + ' 관측 성공! ' + K.mag(eye).toFixed(0) + '배' };
    }

    /* ───── 도전하기 ───── */
    var pool = null;
    function easyPool() {
      var fe = Lab.shuffle([25, 10, 20, 15])[0];
      var scene = function (o) { ui({ views: true }); reset(Object.assign(aimed('moon', { locked: true }), o)); };
      var list = [
        function () { scene(); pair.hidden = true; return Lab.numberQ({ prompt: '<p>대물렌즈 초점 거리 <b>900 mm</b>, 접안렌즈 <b>' + fe + ' mm</b>의 배율은?</p>', label: '배율', unit: '배', answer: 900 / fe, tol: 0.5, why: '900 ÷ ' + fe + ' = <b>' + +(900 / fe).toFixed(0) + '배</b>', wrongs: [[900 * fe, '곱하지 않고 나눕니다.']] }); },
        function () { scene(); pair.hidden = true; return Lab.choiceQ({ prompt: '<p>더 <b>높은 배율</b>을 얻으려면 어떤 접안렌즈를 끼울까요?</p>', options: [['4', '초점 거리가 짧은 것'], ['25', '초점 거리가 긴 것'], ['same', '지름이 큰 것']], answer: '4', why: '배율 = 대물 초점 거리 ÷ 접안 초점 거리' }); },
        function () { scene({ az: 24 - 0.4 / Math.cos(36 * D2R) }); return Lab.choiceQ({ prompt: '<p>접안렌즈에서 달이 <b>' + '왼쪽</b>에 치우쳐 보입니다. 가운데로 옮기려면 망원경을 어느 쪽으로?</p>', options: [['r', '오른쪽'], ['l', '왼쪽']], answer: 'r', why: '상이 뒤집혀 있어, 왼쪽에 보이는 대상은 실제로 오른쪽에 있습니다.' }); },
        function () { scene({ day: true, az: -20, alt: 5.8, target: 'tower' }); pair.hidden = true; return Lab.choiceQ({ prompt: '<p>망원경으로 <b>절대</b> 해서는 안 되는 일은?</p>', options: [['sun', '필터 없이 태양 보기'], ['moon', '달 보기'], ['day', '낮에 먼 건물로 파인더 맞추기']], answer: 'sun', why: '모은 태양빛은 눈을 순식간에 다치게 합니다. 파인더도 마찬가지입니다.' }); },
        function () { scene(); pair.hidden = true; return Lab.choiceQ({ prompt: '<p>처음 대상을 찾을 때 올바른 순서는?</p>', options: [['a', '파인더 → 낮은 배율 → 높은 배율'], ['b', '높은 배율 → 파인더'], ['c', '높은 배율 → 낮은 배율 → 파인더']], answer: 'a', why: '시야가 넓은 것부터 좁은 것으로 갑니다.' }); },
        function () { scene(); pair.hidden = true; return Lab.choiceQ({ prompt: '<p>파인더 정렬은 언제, 무엇으로 하는 것이 좋을까요?</p>', options: [['far', '낮에, 멀리 있는 고정된 물체로'], ['near', '실내에서, 가까운 벽으로'], ['jup', '정렬 없이 바로 관측']], answer: 'far', why: '가까운 물체는 파인더와 경통의 위치 차이(시차) 때문에 먼 천체와 어긋납니다.' }); }
      ];
      if (high) {
        var hq = function () { scene(); pair.hidden = true; var D = Lab.shuffle([140, 160, 210])[0]; return Lab.numberQ({ prompt: '<p>구경 <b>' + D + ' mm</b> 망원경의 집광력은 구경 <b>70 mm</b>의 몇 배일까요?</p>', label: '집광력의 비', unit: '배', answer: Math.pow(D / 70, 2), tol: 0.05, why: '(' + D + ' ÷ 70)² = <b>' + +Math.pow(D / 70, 2).toFixed(2) + '배</b>', wrongs: [[D / 70, '집광력은 지름이 아니라 <b>면적(지름²)</b>에 비례합니다.']] }); };
        return [hq].concat(Lab.shuffle(list).slice(0, 4));
      }
      return Lab.shuffle(list).slice(0, 5);
    }
    function offTarget(id, err) { var p = OBJ[id], r = function () { return (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5); }; return { az: p.az + r(), alt: Math.max(2, p.alt + r()), day: !!p.day, target: id, err: err || { x: 0, y: 0 } }; }
    function act(prompt, init, goal, auto, why) {
      ui(ALL); cSky.hidden = true; cDr.hidden = true; rs.row.hidden = !init.screwOn; reset(init); onState = function () { env.status(describe()); }; onState();
      return {
        prompt: prompt, fields: [], answer: {}, check: goal,
        solution: function () { auto(); return why; },
        retry: function () { reset(init); changed(); }
      };
    }
    self.question = function (i) {
      onState = null; env.status('');
      if (env.diff === 'easy') { if (i === 0 || !pool) pool = easyPool(); return pool[i](); }
      var hard = env.diff === 'hard';
      if (hard && i < 2) {
        var err = { x: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.8), y: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7) };
        var init = i === 0 ? Object.assign(offTarget('tower', err), { az: -20 + (Math.random() - 0.5) * 3, alt: 6 + (Math.random() - 0.5) * 1.5, screwOn: true }) : Object.assign(offTarget('tower', err), { screwOn: true });
        return act('<p>낮입니다. <b>파인더를 정렬</b>하세요. ① 25 mm 접안렌즈 중앙에 철탑의 빨간 점을 놓고 ② 파인더 나사로 십자선을 맞춥니다.</p>', init,
          function () { if (!K.centered(pos('tower'), s, s.eye)) return { ok: false, msg: '먼저 빨간 점을 접안렌즈 가운데에 놓으세요.' }; var ok = K.aligned(s.err); return { ok: ok, msg: ok ? '파인더 정렬 성공!' : '십자선이 아직 빨간 점과 어긋나 있습니다.' }; },
          function () { reset(aimed('tower')); }, '접안렌즈 중앙에 놓은 뒤, 파인더 나사로 십자선을 같은 점에 맞춥니다.');
      }
      var id = hard ? NIGHT[(i + 1) % 3] : NIGHT[i % 3], eye = hard ? 10 : i < 2 ? 25 : 10;
      var start = offTarget(id); start.focus = 20; start.eye = 25; if (hard && high && i === 4) start.drift = 1;
      return act('<p>밤입니다. <b>' + OBJ[id].name + '</b>을(를) <b>' + eye + ' mm</b> 접안렌즈(' + K.mag(eye).toFixed(0) + '배)의 가운데에 선명하게 넣으세요.' + (start.drift ? ' 지구 자전으로 대상이 움직입니다.' : '') + '</p>', start,
        function () { return judge(id, eye); },
        function () { reset(aimed(id, { eye: eye })); }, '파인더 중앙 → 25 mm에서 가운데·초점 → ' + eye + ' mm로 교체 후 초점');
    };
    self.destroy = function () { dead = true; clearInterval(timer); window.removeEventListener('resize', resize); if (gl) gl.dispose(); gl = null; };
    ui(ALL); reset({});
    return self;
  }

  Lab.register({
    id: 'telescope', name: '망원경', icon: '🔭',
    spec: function (level) { return '굴절 망원경 · 구경 80 mm, 대물 초점 거리 900 mm · 접안 25·10·4 mm · 경위대 · 파인더 6배' + (level === 'high' ? ' · 집광력·분해능·일주 운동' : '') + ' (천체 위치는 연습용)'; },
    levels: function () { return { easy: '배율·방향·안전 확인', normal: '대상 찾아 초점 맞추기', hard: '파인더 정렬부터 관측까지' }; },
    create: create
  });
})();

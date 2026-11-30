/* 광학 현미경: 옆모습(SVG) + 접안렌즈 시야(Canvas, 상하좌우가 뒤집힌 상). 길이 mm */
(function () {
  'use strict';
  var M = window.LabKit.micro, S = Lab.svg, N = 520, EYE = 10;
  var SPEC = { e: '글자 e', onion: '양파 표피', cheek: '입안 상피' };
  var AP = { 4: 45, 10: 65, 40: 90 };

  /* 입안 상피 세포 위치(한 번 정해 두고 계속 쓴다) */
  var CHEEK = (function () {
    var r = Lab.seeded(7), a = [{ x: 0, y: 0, r: 0.048 }];
    while (a.length < 220) { var x = (r() - 0.5) * 5, y = (r() - 0.5) * 5; if (Math.hypot(x, y) > 0.1) a.push({ x: x, y: y, r: 0.022 + r() * 0.016 }); }
    return a;
  })();
  function hash(i, j) { var v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }

  /* 표본 그리기. 좌표 mm, (cx,cy)·rad = 보이는 범위, px = 화면 1 px 의 길이(mm) */
  function paint(g, s, cx, cy, rad, px) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    var line = function (w) { g.lineWidth = Math.max(w, px * 1.1); };
    if (s.spec === 'e') {
      g.strokeStyle = 'rgba(120,100,70,.35)'; line(0.012);
      var r = Lab.seeded(11);
      for (var i = 0; i < 420; i++) { var x = (r() - 0.5) * 5, y = (r() - 0.5) * 5, a = r() * 6.28; if (Math.hypot(x - cx, y - cy) < rad + 0.3) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.2 * Math.cos(a), y + 0.2 * Math.sin(a)); g.stroke(); } }
      g.strokeStyle = '#17171c'; g.lineWidth = 0.24; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(-0.6, 0); g.lineTo(0.7, 0); g.stroke();
      g.beginPath(); g.arc(0, 0, 0.6, 0.75, Math.PI * 2); g.stroke();      // 오른쪽 아래가 트인 e
    } else if (s.spec === 'onion') {
      var W = 0.3, H = 0.09;
      for (var j = Math.floor((cy - rad) / H) - 1; j <= Math.ceil((cy + rad) / H) + 1; j++) {
        var off = j === 0 ? -0.15 : hash(j, 3) * W;
        for (var k = Math.floor((cx - rad - off) / W) - 1; k <= Math.ceil((cx + rad - off) / W) + 1; k++) {
          var x0 = off + k * W, y0 = j * H - H / 2, mid = j === 0 && k === 0;
          if (Math.hypot(x0 + W / 2, y0 + H / 2) > 2.4) continue;
          g.fillStyle = mid ? 'rgba(150,20,100,.62)' : 'rgba(205,120,170,' + (0.08 + hash(k, j) * 0.1) + ')';
          g.strokeStyle = '#8c3f6e'; line(0.005);
          g.beginPath(); g.moveTo(x0 + 0.012, y0); g.lineTo(x0 + W - 0.012, y0); g.lineTo(x0 + W, y0 + H / 2); g.lineTo(x0 + W - 0.012, y0 + H); g.lineTo(x0 + 0.012, y0 + H); g.lineTo(x0, y0 + H / 2); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = mid ? '#4b1242' : '#7d2d66';
          g.beginPath(); g.ellipse(x0 + W * (mid ? 0.5 : 0.2 + 0.6 * hash(k + 5, j)), y0 + H / 2, Math.max(0.017, px), Math.max(0.013, px), 0, 0, 7); g.fill();
        }
      }
    } else if (s.spec === 'cheek') {
      CHEEK.forEach(function (c, n) {
        if (Math.hypot(c.x - cx, c.y - cy) > rad + 0.1) return;
        g.fillStyle = n ? 'rgba(70,110,190,.2)' : 'rgba(60,60,175,.6)'; g.strokeStyle = '#44639c'; line(0.002);
        g.beginPath();
        for (var q = 0; q <= 12; q++) { var a = q / 12 * 6.2832, rr = c.r * (0.82 + 0.28 * hash(n, q % 12)), x = c.x + rr * Math.cos(a), y = c.y + rr * Math.sin(a); if (q) g.lineTo(x, y); else g.moveTo(x, y); }
        g.fill(); g.stroke();
        g.fillStyle = '#233b74'; g.beginPath(); g.arc(c.x + c.r * 0.1, c.y, Math.max(c.r * 0.22, px), 0, 7); g.fill();
      });
    } else if (s.spec === 'stage') {
      g.strokeStyle = '#111'; g.lineCap = 'butt'; g.lineWidth = Math.max(0.0007, px * 1.1);
      for (var m = -50; m <= 50; m++) { var X = m * 0.01, h = m % 10 === 0 ? 0.07 : m % 5 === 0 ? 0.055 : 0.04; if (Math.abs(X - cx) < rad + 0.02) { g.beginPath(); g.moveTo(X, 0); g.lineTo(X, h); g.stroke(); } }
      g.beginPath(); g.moveTo(-0.5, 0); g.lineTo(0.5, 0); g.stroke();
    } else if (s.spec === 'cell') {
      var Lc = s.len, Hc = Lc * 0.34;
      g.fillStyle = 'rgba(205,120,170,.3)'; g.strokeStyle = '#6d2552'; g.lineWidth = px * 2;
      g.beginPath(); g.rect(-Lc / 2, -Hc / 2, Lc, Hc); g.fill(); g.stroke();
      g.fillStyle = '#4b1242'; g.beginPath(); g.arc(Lc * 0.12, 0, Hc * 0.17, 0, 7); g.fill();
    }
  }

  function create(stage, env) {
    var high = env.level === 'high';
    var s = { obj: 4, z: 12, ap: 45, x: 0, y: 0, spec: 'onion', len: 0.1, ocular: false, big: false, broken: false, coarse: false, locked: false, marks: null };
    var self = { onChange: null }, onState = null;

    var pair = Lab.el('div', { class: 'pair' }, stage);
    var b1 = Lab.box(pair, '접안렌즈로 본 모습 — 끌면 프레파라트가 움직입니다');
    var wrap = Lab.el('div', { class: 'eyepiece', id: 'eyeview' }, b1), zoomer = Lab.el('div', { class: 'zoomer' }, wrap);
    var cv = Lab.el('canvas', { width: N, height: N, id: 'field' }, zoomer), over = Lab.el('canvas', { width: N, height: N, id: 'ocular' }, zoomer);
    var info = Lab.el('p', { class: 'info', id: 'micro-info' }, b1);
    var c0 = Lab.el('div', { class: 'row' }, b1);
    Lab.el('span', { class: 'lab', text: '표본' }, c0);
    var spb = Lab.buttons(c0, (high ? Object.keys(SPEC).concat(['stage']) : Object.keys(SPEC)).map(function (k) { return [k, SPEC[k] || '대물 마이크로미터']; }), function (k) { if (s.locked) return; s.spec = k; s.x = s.y = 0; changed(); }, s.spec);
    var mv = function (dx, dy) { return function () { move(dx * M.fov(s.obj) * 0.12, dy * M.fov(s.obj) * 0.12); }; };
    var c1 = Lab.pad(b1, '프레파라트', [['←', mv(-1, 0), 'mvL'], ['→', mv(1, 0), 'mvR'], ['↑ 뒤로', mv(0, -1), 'mvU'], ['↓ 앞으로', mv(0, 1), 'mvD']]);
    var c2 = Lab.el('div', { class: 'row', id: 'ocrow' }, b1);
    var ocb = Lab.el('button', { type: 'button', id: 'ocb', text: '접안 마이크로미터', on: function () { s.ocular = !s.ocular; changed(); } }, c2);
    var bigb = Lab.el('button', { type: 'button', id: 'bigb', text: '가운데 2배 확대', on: function () { s.big = !s.big; draw(); } }, c2);

    var b2 = Lab.box(pair, '현미경 옆모습 — 나사(원)를 위아래로 끌 수도 있습니다');
    var side = S('svg', { class: 'draw', viewBox: '0 0 360 470', id: 'side', style: 'max-width:400px;margin:0 auto' }, b2);
    var c3 = Lab.el('div', { class: 'row' }, b2);
    Lab.el('span', { class: 'lab', text: '대물렌즈(회전판)' }, c3);
    var obb = Lab.buttons(c3, [['4', '4×'], ['10', '10×'], ['40', '40×']], function (k) { turn(+k); }, '4');
    var c4 = Lab.pad(b2, '조동 나사', [['▲▲ 올리기 1', function () { focus(-1, true); }, 'cUp1'], ['▲ 0.1', function () { focus(-0.1, true); }, 'cUp'], ['▼ 0.1', function () { focus(0.1, true); }, 'cDn'], ['▼▼ 내리기 1', function () { focus(1, true); }, 'cDn1']]);
    var c5 = Lab.pad(b2, '미동 나사', [['▲ 0.01', function () { focus(-0.01); }, 'fUp1'], ['▲ 0.002', function () { focus(-0.002); }, 'fUp'], ['▼ 0.002', function () { focus(0.002); }, 'fDn'], ['▼ 0.01', function () { focus(0.01); }, 'fDn1']]);
    var c6 = Lab.el('div', { class: 'row' }, b2);
    Lab.el('label', { class: 'lab', text: '조리개', for: 'aper' }, c6);
    var aper = Lab.el('input', { type: 'range', id: 'aper', min: 10, max: 100, step: 5, value: 45 }, c6);
    aper.addEventListener('input', function () { if (s.locked) return; s.ap = +aper.value; changed(); });
    var c7 = Lab.pad(b2, '', [['새 프레파라트(재물대 내리고 다시)', function () { s.broken = false; s.coarse = false; s.z = 12; changed(); }, 'newslide']]);

    function changed() { draw(); if (self.onChange) self.onChange(); if (onState) onState(); }
    function turn(o) {
      if (s.locked) return;
      s.obj = o; if (M.crash(s.z, o)) { s.broken = true; s.z = -M.OBJ[o].wd; }
      changed();
    }
    function focus(dz, coarse) {
      if (s.locked || (s.broken && dz < 0)) return;
      if (coarse && s.obj === 40) s.coarse = true;
      s.z = Math.min(M.ZMAX, Math.round((s.z + dz) * 1000) / 1000);
      if (M.crash(s.z, s.obj)) { s.broken = true; s.z = -M.OBJ[s.obj].wd; }
      changed();
    }
    function move(dx, dy) {
      if (s.locked) return;
      s.x = Math.max(-2.5, Math.min(2.5, s.x + dx)); s.y = Math.max(-2.5, Math.min(2.5, s.y + dy)); changed();
    }

    function drawField() {
      var g = cv.getContext('2d'), fov = M.fov(s.obj), k = N / fov, vis = M.visible(s.z, s.obj), lv = M.light(s.ap, s.obj);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N);
      g.fillStyle = '#f7f3e4'; g.fillRect(0, 0, N, N);
      g.save(); g.globalAlpha = vis; g.translate(N / 2, N / 2); g.scale(-k, -k); g.translate(s.x, s.y);
      paint(g, s, -s.x, -s.y, fov * 0.75, 1 / k);
      g.restore();
      if (s.broken) {
        g.strokeStyle = '#33414f'; g.lineWidth = 4; var r = Lab.seeded(3);
        for (var i = 0; i < 9; i++) { g.beginPath(); g.moveTo(N * 0.55, N * 0.45); var a = i * 0.7 + r() * 0.4; for (var q = 1; q <= 4; q++) g.lineTo(N * 0.55 + Math.cos(a) * q * 80 + (r() - 0.5) * 40, N * 0.45 + Math.sin(a) * q * 80 + (r() - 0.5) * 40); g.stroke(); }
      }
      var glare = lv > 0.95;
      cv.style.filter = 'blur(' + (M.blur(s.z, s.obj) * (wrap.clientWidth || 360) / 380).toFixed(2) + 'px) brightness(' + Math.max(0.15, Math.min(1.3, 0.12 + lv * 1.55)).toFixed(2) + ')' + (glare ? ' contrast(0.45) brightness(1.35)' : '');
      var bri = Math.max(0.15, Math.min(1.3, 0.12 + lv * 1.55)) * (glare ? 1.2 : 1);
      wrap.style.background = 'rgb(' + [247, 243, 228].map(function (c) { return Math.min(255, Math.round(c * bri)); }).join(',') + ')';     // 흐릴 때 가장자리 색을 맞춘다
      var o = over.getContext('2d'); o.clearRect(0, 0, N, N);
      if (s.ocular) {
        var d = k * M.ocular[s.obj] / 1000, x0 = N / 2 - 50 * d, y = N / 2 + 1;
        o.strokeStyle = '#b3170f'; o.fillStyle = '#b3170f'; o.lineWidth = 1; o.font = 'bold 13px sans-serif'; o.textAlign = 'center';
        o.beginPath(); o.moveTo(x0, y); o.lineTo(x0 + 100 * d, y);
        for (var n = 0; n <= 100; n++) { var X = x0 + n * d, h = n % 10 === 0 ? 20 : n % 5 === 0 ? 14 : 8; o.moveTo(X, y); o.lineTo(X, y + h); }
        o.stroke();
        for (var m = 0; m <= 100; m += 10) o.fillText(m, x0 + m * d, y + 35);
      }
      zoomer.style.transform = s.big ? 'scale(2)' : '';
      info.innerHTML = '접안 ' + EYE + '× · 대물 ' + s.obj + '× → <b>' + M.mag(EYE, s.obj) + '배</b>' + (s.locked ? '' : ' · 시야 지름 약 ' + fov + ' mm');
    }
    function gapPx(gap) { return 24 * Math.log10(1 + 4 * Math.max(0, gap)); }
    function drawSide() {
      Lab.clear(side);
      var wd = M.OBJ[s.obj].wd, Yf = 292, tip = Yf - gapPx(wd), top = tip + gapPx(M.gap(s.z, s.obj));
      var P = function (d, fill, o) { return S('path', Object.assign({ d: d, fill: fill, stroke: '#26333f', 'stroke-width': 2 }, o || {}), side); };
      S('rect', { x: 0, y: 0, width: 360, height: 470, rx: 12, fill: '#eef2f7' }, side);
      P('M 70 436 H 300 Q 316 436 316 452 H 54 Q 54 436 70 436 Z', '#3c4a59');
      P('M 262 436 C 314 380 320 190 250 108 L 208 108 L 208 142 L 232 142 C 270 200 266 360 226 436 Z', '#52667a');
      // 광원과 조리개
      var lv = s.ap / 100;
      S('ellipse', { cx: 150, cy: 420, rx: 30, ry: 12, fill: '#ffe08a', stroke: '#26333f', 'stroke-width': 2 }, side);
      S('path', { d: 'M ' + (150 - 4 - 18 * lv) + ' 404 L 146 ' + top + ' H 154 L ' + (154 + 18 * lv) + ' 404 Z', fill: '#ffd23f', opacity: 0.18 + 0.3 * lv }, side);
      // 재물대 + 프레파라트
      var st = S('g', { id: 'stagePlate' }, side);
      S('rect', { x: 84, y: top + 6, width: 142, height: 11, fill: '#26333f' }, st);
      S('rect', { x: 112, y: top + 17, width: 78, height: 8, fill: '#7b8a99' }, st);
      S('rect', { x: 206, y: top + 10, width: 56, height: 16, fill: '#52667a' }, st);
      S('rect', { x: 114 + Math.max(-26, Math.min(26, s.x * 14)), y: top, width: 76, height: 6, fill: s.broken ? '#e46a5e' : '#bfe3f2', stroke: '#2b6d8c', id: 'slide' }, st);
      // 경통·접안렌즈·회전판
      P('M 132 62 H 172 V 168 H 132 Z', '#8fa0b2'); P('M 138 28 H 166 V 62 H 138 Z', '#26333f'); P('M 132 24 H 172 V 34 H 132 Z', '#11161d');
      P('M 170 108 H 210 V 142 H 170 Z', '#8fa0b2'); P('M 116 168 H 188 L 178 186 H 126 Z', '#52667a');
      var len = tip - 186, col = { 4: '#d33a30', 10: '#e0b21a', 40: '#1f6fd6' };
      [4, 10, 40].filter(function (o) { return o !== s.obj; }).forEach(function (o, i) { var g = S('g', { transform: 'rotate(' + (i ? -52 : 52) + ' 152 176)' }, side); S('rect', { x: 144, y: 184, width: 16, height: 34, rx: 3, fill: '#b9c4cf', stroke: '#26333f' }, g); S('rect', { x: 144, y: 196, width: 16, height: 5, fill: col[o] }, g); });
      P('M 140 186 H 164 L 160 ' + (tip - 6) + ' L 156 ' + tip + ' H 148 L 144 ' + (tip - 6) + ' Z', '#c9d2dc', { id: 'objective' });
      S('rect', { x: 143, y: 186 + len * 0.35, width: 18, height: 6, fill: col[s.obj] }, side);
      S('text', { x: 100, y: 206, 'font-size': 17, 'font-weight': 800, 'text-anchor': 'end', fill: col[s.obj] === '#e0b21a' ? '#8a6a00' : col[s.obj], text: s.obj + '×' }, side);
      // 나사
      [[270, 262, 28, '조동', true, 'knobC'], [278, 342, 18, '미동', false, 'knobF']].forEach(function (a) {
        var k = S('g', { id: a[5] }, side), ang = a[4] ? s.z * 200 : s.z * 3600;
        S('circle', { cx: a[0], cy: a[1], r: a[2], fill: '#b9c4cf', stroke: '#26333f', 'stroke-width': 2.5 }, k);
        S('line', { x1: a[0], y1: a[1] - a[2] + 3, x2: a[0], y2: a[1] - a[2] + 11, stroke: '#26333f', 'stroke-width': 4, transform: 'rotate(' + (ang % 360) + ' ' + a[0] + ' ' + a[1] + ')' }, k);
        if (!s.marks) S('text', { x: a[0] + a[2] + 6, y: a[1] + 5, 'font-size': 15, 'font-weight': 700, fill: '#26333f', text: a[3] }, side);
        var hit = S('circle', { cx: a[0], cy: a[1], r: a[2] + 8, fill: 'transparent' }, k), last;
        if (!s.locked) Lab.drag(side, hit, { free: true, start: function () { last = 0; }, move: function (dx, dy) { var n = Math.round(dy / 7); while (n !== last) { var d = n > last ? 1 : -1; last += d; focus(d * (a[4] ? 0.1 : 0.002), a[4]); } } });
      });
      var gap = M.gap(s.z, s.obj);
      S('text', { x: 14, y: 20, 'font-size': 14, fill: '#26333f', text: '렌즈–표본 거리' }, side);
      S('text', { x: 14, y: 44, 'font-size': 20, 'font-weight': 800, fill: s.broken ? '#c8261d' : '#16477f', id: 'gaptext', text: s.broken ? '💥 깨짐!' : (gap < 1 ? gap.toFixed(3) : gap.toFixed(1)) + ' mm' }, side);
      if (s.marks) { var layer = S('g', {}, side); s.marks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 13 }, m[5])); }); }
    }
    function draw() {
      drawField(); drawSide(); obb.set(s.obj); spb.set(s.spec); aper.value = s.ap;
      ocb.classList.toggle('on', s.ocular); bigb.classList.toggle('on', s.big);
      [c1, c4, c5].forEach(function (p) { p.buttons.forEach(function (b) { b.disabled = s.locked; }); });
      aper.disabled = s.locked; for (var k in obb.map) obb.map[k].disabled = s.locked; for (var q in spb.map) spb.map[q].disabled = s.locked;
      c7.row.hidden = !s.broken;
    }
    var catcher = over, p0 = null;     // 시야 위에서 끌기 = 손으로 프레파라트 밀기
    catcher.addEventListener('pointerdown', function (e) { if (s.locked) return; e.preventDefault(); p0 = [e.clientX, e.clientY, e.pointerId]; catcher.setPointerCapture(e.pointerId); });
    catcher.addEventListener('pointermove', function (e) {
      if (!p0 || e.pointerId !== p0[2]) return;
      var k = (wrap.clientWidth * (s.big ? 2 : 1)) / M.fov(s.obj), dx = e.clientX - p0[0], dy = e.clientY - p0[1];
      p0 = [e.clientX, e.clientY, e.pointerId]; move(dx / k, dy / k);
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { catcher.addEventListener(n, function () { p0 = null; }); });

    function reset(o) {
      Object.assign(s, { obj: 4, z: 12, ap: 45, x: 0, y: 0, spec: 'onion', len: 0.1, ocular: false, big: false, broken: false, coarse: false, locked: false, marks: null }, o);
      draw();
    }
    function describe() {
      if (s.broken) return Lab.msg('bad', '💥 대물렌즈가 프레파라트를 눌러 <b>깨졌습니다</b>. 「새 프레파라트」를 누르세요.');
      var f = M.sharp(s.z, s.obj) ? ['ok', '초점: <b>선명</b>'] : M.visible(s.z, s.obj) < 0.15 ? ['', '초점: 상이 보이지 않음'] : ['warn', '초점: 흐림'];
      var l = { dark: '어두움', glare: '너무 밝아 흐릿함', good: '알맞음' }[M.lightState(s.ap, s.obj)];
      return Lab.msg(f[0], M.mag(EYE, s.obj) + '배 · ' + f[1] + ' · 밝기 ' + l + ' · ' + (M.centered(s.x, s.y, s.obj) ? '대상이 중앙' : '대상이 중앙에서 벗어남')) + (s.coarse ? Lab.msg('warn', '고배율(40×)에서 조동 나사를 썼습니다. 렌즈가 부딪힐 수 있어 <b>미동 나사만</b> 씁니다.') : '');
    }

    /* ───── 배우기 ───── */
    self.lesson = function () {
      function step(o, hideField) { onState = null; env.status(''); b1.hidden = !!hideField; c0.hidden = true; c2.hidden = true; reset(o); }
      function live(fn) { onState = function () { env.status(fn ? fn() : describe()); }; onState(); }
      var sharp = function (o) { return { obj: o, z: M.OBJ[o].zf, ap: AP[o] }; };
      var list = [
        { title: '각 부분의 이름', body: '<ul><li><b>접안렌즈</b>(눈 쪽), <b>대물렌즈</b>(표본 쪽)</li><li><b>회전판</b>: 대물렌즈 바꾸기</li><li><b>재물대</b>: 프레파라트를 올리는 판</li><li><b>조동 나사</b>: 크게 / <b>미동 나사</b>: 조금</li><li><b>조리개·광원</b>: 밝기</li></ul><p>들고 옮길 때는 한 손으로 <b>손잡이(몸통)</b>, 다른 손으로 <b>받침</b>을 받칩니다. (이 그림은 재물대가 위아래로 움직이는 형태)</p>',
          enter: function () { step({ marks: [[130, 22, 44, 40, '접안렌즈', { tx: 218 }], [112, 166, 82, 22, '회전판', { tx: 62 }], [138, 190, 30, 60, '대물렌즈', { tx: 68 }], [84, 303, 142, 22, '재물대', { tx: 56 }], [240, 232, 62, 60, '조동 나사', { tx: 300 }], [258, 322, 42, 42, '미동 나사', { below: true, tx: 300 }], [116, 404, 68, 30, '광원·조리개', { tx: 78 }]] }, true); } },
        { title: '저배율부터', body: '<p>관찰은 언제나 <b>가장 낮은 배율의 대물렌즈(4×)</b>로 시작합니다. 시야가 넓어 대상을 찾기 쉽고, 렌즈와 프레파라트 사이가 멀어 안전합니다.</p><p>회전판을 돌려 <b>4×</b>를 고르세요.</p>',
          enter: function () { step({ obj: 40, ap: 90 }, true); live(function () { return s.obj === 4 ? Lab.msg('ok', '4× 대물렌즈가 아래를 향합니다.') : Lab.msg('', '지금: ' + s.obj + '×'); }); } },
        { title: '밝기 조절', body: '<p>접안렌즈를 보며 <b>조리개</b>(와 광원)로 시야를 알맞게 밝힙니다. 너무 밝으면 투명한 세포의 윤곽이 잘 안 보입니다. 햇빛이 직접 비치는 곳에서는 쓰지 않습니다.</p><p>조리개를 움직여 알맞게 맞추세요.</p>',
          enter: function () { step(Object.assign(sharp(4), { ap: 10 })); live(function () { var l = M.lightState(s.ap, s.obj); return Lab.msg(l === 'good' ? 'ok' : 'warn', { dark: '어둡습니다.', glare: '너무 밝습니다.', good: '알맞은 밝기입니다.' }[l]); }); } },
        { title: '프레파라트를 가운데에', body: '<p>프레파라트를 재물대에 올려 <b>클립으로 고정</b>하고, 볼 부분이 빛이 지나는 구멍 위에 오게 합니다.</p><p>진하게 보이는 세포를 시야 <b>가운데</b>로 옮기세요.</p>',
          enter: function () { step(Object.assign(sharp(4), { x: 1.4, y: 0.9 })); live(function () { return M.centered(s.x, s.y, s.obj) ? Lab.msg('ok', '가운데에 왔습니다.') : Lab.msg('', '버튼이나 끌기로 옮기세요.'); }); } },
        { title: '옆에서 보며 가깝게', body: '<p><b>옆에서 렌즈를 보면서</b> 조동 나사로 재물대를 올려, 대물렌즈와 프레파라트를 가깝게 합니다. 닿으면 안 됩니다.</p><p>4×에서 사이가 <b>15 mm 이하</b>가 되게 올리세요.</p>',
          enter: function () { step({}, true); live(function () { return s.broken ? describe() : M.gap(s.z, s.obj) <= 15 ? Lab.msg('ok', '충분히 가까워졌습니다.') : Lab.msg('', '사이 거리 ' + M.gap(s.z, s.obj).toFixed(1) + ' mm'); }); } },
        { title: '멀어지게 하며 상 찾기', body: '<p>이제 <b>접안렌즈를 보면서</b> 조동 나사로 재물대를 <b>천천히 내려</b>(멀어지게) 상을 찾습니다. 보이면 <b>미동 나사</b>로 선명하게 맞춥니다.</p><p>가까워지는 방향으로 돌리면서 찾으면 부딪힐 수 있습니다.</p>',
          enter: function () { step({ z: -3 }); live(); } },
        { title: '상의 방향', body: '<p>현미경의 상은 <b>상하좌우가 뒤집혀</b> 보입니다. 프레파라트의 글자는 바르게 놓인 <b>e</b>입니다.</p><p>프레파라트를 오른쪽으로 옮기면 상은 <b>왼쪽</b>으로 움직입니다. 따라서 상이 치우친 <b>쪽으로</b> 프레파라트를 옮기면 가운데로 옵니다.</p>',
          enter: function () { step(Object.assign(sharp(4), { spec: 'e' })); live(); } },
        { title: '고배율로 바꾸기', body: '<ol><li>저배율에서 대상을 <b>가운데</b>에 놓는다.</li><li>회전판을 돌려 <b>10× → 40×</b>.</li><li><b>미동 나사만</b>으로 초점을 맞춘다.</li><li>어두워지면 조리개를 더 연다.</li></ol><p>400배에서 선명하게 만드세요.</p>',
          enter: function () { step(sharp(10)); live(); } },
        { title: '배율·시야·밝기', body: '<p><b>배율 = 접안렌즈 × 대물렌즈</b></p><p>배율이 높아지면: 보이는 범위는 <b>좁아지고</b>, 시야는 <b>어두워지며</b>, 렌즈와 표본 사이는 <b>가까워집니다</b>.</p><p>대물렌즈를 바꿔 비교하세요(초점은 자동으로 맞춰 둡니다).</p>',
          enter: function () { step(sharp(4)); onState = function () { if (s.z !== M.OBJ[s.obj].zf && !s.broken) { s.z = M.OBJ[s.obj].zf; draw(); } env.status(Lab.msg('', M.mag(EYE, s.obj) + '배 · 시야 지름 ' + M.fov(s.obj) + ' mm · 렌즈–표본 약 ' + M.OBJ[s.obj].wd + ' mm')); }; onState(); } }
      ];
      if (high) list.push(
        { title: '접안 마이크로미터 보정', body: '<p><b>접안 마이크로미터</b>(빨간 눈금)는 배율에 따라 한 칸이 뜻하는 길이가 달라집니다. <b>대물 마이크로미터</b>(검은 눈금, 한 칸 10 μm)와 겹쳐 보정합니다.</p><p><b>접안 1칸 = (겹친 대물 칸 수 × 10 μm) ÷ 접안 칸 수</b></p><p>40×: 접안 40칸 = 대물 10칸 → 10×10÷40 = <b>2.5 μm</b>. 10×로 바꿔 다시 구해 보세요. 배율마다 따로 보정합니다.</p>',
          enter: function () { step(Object.assign(sharp(40), { spec: 'stage', ocular: true })); c2.hidden = false; var was = 0; onState = function () { if (!s.broken && was !== s.obj) { was = s.obj; s.z = M.OBJ[s.obj].zf; s.x = s.obj === 40 ? -0.005 : 0; draw(); }     /* 40×는 접안 0 눈금이 대물 눈금에 겹치게 */
 env.status(Lab.msg('', '대물렌즈 ' + s.obj + '×: 접안 1칸이 몇 μm인지 겹침을 보고 구하세요. 「가운데 2배 확대」를 쓰면 세기 쉽습니다.')); }; onState(); } },
        { title: '세포 길이 재기', body: '<p>대물 마이크로미터를 빼고 표본을 올립니다. <b>접안 눈금 칸 수 × 보정값</b>이 실제 길이입니다.</p><p>10×(1칸 10 μm)에서 이 세포는 접안 눈금 약 18칸 → <b>180 μm</b>.</p><p>접안 눈금과 상은 같은 배율로 바꿔야 합니다. 40×에서는 1칸이 2.5 μm가 됩니다.</p>',
          enter: function () { step(Object.assign(sharp(10), { spec: 'cell', len: 0.18, ocular: true, y: 0.036 })); c2.hidden = false; live(function () { return Lab.msg('', '대물 ' + s.obj + '× · 접안 1칸 = ' + M.ocular[s.obj] + ' μm'); }); } });
      return list;
    };

    /* ───── 해 보기 ───── */
    self.tryit = function () {
      var goal = 100;
      return {
        help: '<p>목표 배율을 고르고, <b>저배율에서 시작</b>해 선명하고 알맞게 밝은 상을 가운데에 만드세요.</p><div id="try-goal" class="row"></div>',
        start: function () {
          b1.hidden = false; c0.hidden = false; c2.hidden = !high; reset({ x: 1.1, y: -0.7, ap: 20 });
          var box = document.getElementById('try-goal'), b = Lab.buttons(box, [['40', '40배'], ['100', '100배'], ['400', '400배']], function (k) { goal = +k; b.set(k); if (self.onChange) self.onChange(); }, '100');
          Lab.el('button', { type: 'button', text: '🔄 처음부터', on: function () { reset({ spec: s.spec, x: (Math.random() - 0.5) * 2.4, y: (Math.random() - 0.5) * 2.4, ap: 20 }); changed(); } }, box);
          onState = function () { env.status(describe()); }; onState();
        },
        fields: [],
        check: function () { return judge(goal / EYE, true); },
        solution: function () { return '4×에서 가운데 맞추기 → 옆에서 보며 가깝게 → 접안렌즈를 보며 내려 상 찾기 → 미동 → ' + goal + '배가 될 때까지 대물렌즈를 바꾸고 미동·조리개 조절'; }
      };
    };
    function judge(obj, needCenter) {
      var no = function (m) { return { ok: false, msg: m }; };
      if (s.broken) return no('프레파라트가 깨졌습니다.');
      if (s.coarse) return no('고배율에서 <b>조동 나사</b>를 썼습니다. 「새 프레파라트」나 다시 하기로 처음부터 해 보세요.');
      if (s.obj !== obj) return no('배율이 ' + M.mag(EYE, s.obj) + '배입니다. 목표는 ' + M.mag(EYE, obj) + '배.');
      if (!M.sharp(s.z, s.obj)) return no('초점이 아직 선명하지 않습니다.');
      if (needCenter && !M.centered(s.x, s.y, s.obj)) return no('대상(진한 세포·글자)이 시야 가운데에 있지 않습니다.');
      if (M.lightState(s.ap, s.obj) !== 'good') return no('밝기가 알맞지 않습니다. 조리개를 조절하세요.');
      return { ok: true, msg: '훌륭합니다! ' + M.mag(EYE, obj) + '배의 선명한 상입니다.' };
    }

    /* ───── 도전하기 ───── */
    var pool = null;
    function act(prompt, init, obj, center) {
      reset(init);
      return {
        prompt: prompt, fields: [], answer: {},
        check: function () { return judge(obj, center); },
        solution: function () { reset({ spec: s.spec, obj: obj, z: M.OBJ[obj].zf, ap: AP[obj] }); return '대물 ' + obj + '×, 미동 나사로 초점, 대상은 가운데, 조리개 알맞게 → <b>' + M.mag(EYE, obj) + '배</b>'; },
        retry: function () { reset(init); changed(); }
      };
    }
    function easyPool() {
      var show = function (o) { reset(Object.assign({ locked: true, z: 0, spec: 'e' }, o)); };
      var e = Lab.shuffle([10, 15])[0], o = Lab.shuffle([4, 10, 40])[0];
      return Lab.shuffle([
        function () { show(); b1.hidden = true; return Lab.numberQ({ prompt: '<p>접안렌즈 <b>' + e + '×</b>, 대물렌즈 <b>' + o + '×</b>의 배율은?</p>', label: '배율', unit: '배', answer: e * o, why: e + ' × ' + o + ' = <b>' + e * o + '배</b>', wrongs: [[e + o, '더하지 않고 곱합니다.']] }); },
        function () { show({ x: -1.2, y: 1.2 }); return Lab.choiceQ({ prompt: '<p>접안렌즈로 보니 대상이 <b>오른쪽 위</b>에 있습니다. 가운데로 옮기려면 프레파라트를 어느 쪽으로?</p>', options: [['ru', '오른쪽 위'], ['ld', '왼쪽 아래'], ['lu', '왼쪽 위'], ['rd', '오른쪽 아래']], answer: 'ru', why: '상이 뒤집혀 있어 프레파라트를 옮기는 방향과 상이 움직이는 방향이 반대입니다.' }); },
        function () { show(); b1.hidden = true; return Lab.choiceQ({ prompt: '<p>종이에 쓴 글자 <b>b</b>를 현미경으로 보면 어떻게 보일까요?</p>', options: [['q', 'q'], ['d', 'd'], ['p', 'p'], ['b', 'b']], answer: 'q', why: '상하좌우가 모두 바뀌면(180° 회전) b는 q로 보입니다.' }); },
        function () { show({ spec: 'onion' }); return Lab.choiceQ({ prompt: '<p>대물렌즈를 10×에서 40×로 바꾸면 <b>보이는 범위와 밝기</b>는?</p>', options: [['nd', '좁아지고 어두워진다'], ['wb', '넓어지고 밝아진다'], ['nb', '좁아지고 밝아진다']], answer: 'nd', why: '좁은 부분의 빛을 크게 펼쳐 보므로 시야가 좁고 어두워집니다.' }); },
        function () { show({ obj: 40, z: 0.018, ap: 90 }); return Lab.choiceQ({ prompt: '<p><b>고배율</b>에서 초점을 맞출 때 쓰는 것은?</p>', options: [['f', '미동 나사'], ['c', '조동 나사'], ['r', '회전판']], answer: 'f', why: '렌즈와 표본 사이가 1 mm보다 가까워 조동 나사를 쓰면 부딪힐 수 있습니다.' }); },
        function () { show({ spec: 'cheek' }); b1.hidden = true; return Lab.choiceQ({ prompt: '<p>상을 처음 찾을 때 올바른 방법은?</p>', options: [['a', '옆에서 보며 가깝게 한 뒤, 접안렌즈를 보며 멀어지게 한다'], ['b', '접안렌즈를 보며 가깝게 한다'], ['c', '40× 대물렌즈로 먼저 찾는다']], answer: 'a', why: '보면서 가깝게 하면 렌즈가 프레파라트에 부딪힐 수 있습니다.' }); },
        function () { show({ spec: 'onion' }); b1.hidden = true; return Lab.numberQ({ prompt: '<p>100배에서 시야 지름에 세포가 <b>한 줄로 20개</b> 보였습니다. 400배로 바꾸면 몇 개가 보일까요?</p>', label: '세포 수', unit: '개', answer: 5, why: '배율이 4배가 되면 보이는 지름은 1/4 → 20 ÷ 4 = <b>5개</b>', wrongs: [[80, '배율이 커지면 보이는 범위는 좁아집니다.']] }); }
      ]);
    }
    self.question = function (i) {
      var rnd = function () { return (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 0.6); };
      var pick = ['onion', 'cheek', 'e'][i % 3];
      onState = function () { env.status(env.diff === 'easy' ? '' : describe()); };
      b1.hidden = false; c0.hidden = true; c2.hidden = true; env.status('');
      if (env.diff === 'easy') { if (i === 0 || !pool) pool = easyPool(); return pool[i](); }
      if (env.diff === 'normal') {
        var q = [
          function () { return act('<p>초점이 어긋나 있습니다. <b>100배</b>에서 선명하게 만드세요.</p>', { spec: 'onion', obj: 10, z: 0.5, ap: 65 }, 10, true); },
          function () { return act('<p>대상이 치우쳐 있습니다. <b>40배</b>에서 대상을 시야 <b>가운데</b>로 옮기세요.</p>', { spec: 'e', obj: 4, z: 0, x: rnd(), y: rnd() }, 4, true); },
          function () { return act('<p><b>400배</b>인데 너무 어둡습니다. 선명하고 알맞은 밝기로 만드세요.</p>', { spec: 'cheek', obj: 40, z: 0.026, ap: 20 }, 40, true); },
          function () { return act('<p>지금은 100배입니다. <b>400배</b>의 선명한 상으로 바꾸세요. (대상은 가운데)</p>', { spec: 'onion', obj: 10, z: 0.012, ap: 65, x: 0.28, y: -0.2 }, 40, true); },
          function () { return act('<p>재물대가 내려가 있습니다. 처음부터 <b>100배</b>의 상을 찾으세요.</p>', { spec: 'cheek', z: 12, ap: 45, x: 0.5, y: 0.4 }, 10, true); }
        ];
        return q[i]();
      }
      if (high && i % 2 === 1) {
        var obj = i === 1 ? 10 : 40, div = 14 + Math.floor(Math.random() * 50), um = M.ocular[obj], len = div * um / 1000;
        c2.hidden = false; reset({ spec: 'cell', len: len, obj: obj, z: M.OBJ[obj].zf, ap: AP[obj], ocular: true, y: len * 0.2 });
        onState = null; env.status('');
        // 세포 왼쪽 끝을 눈금의 한 선에 맞춰 둔다
        var left = Math.round((50 - div / 2)); s.x = (50 - left) * um / 1000 - len / 2; draw();
        return Lab.numberQ({ prompt: '<p>대물렌즈 <b>' + obj + '×</b>. 대물 마이크로미터(한 칸 10 μm)와 겹쳐 보니 <b>접안 눈금 ' + (obj === 10 ? '20칸 = 대물 20칸' : '40칸 = 대물 10칸') + '</b>이었습니다. 이 세포의 가로 길이는 몇 μm?</p>', label: '세포의 길이', unit: 'μm', answer: div * um, tol: um * 1.01, why: '접안 1칸 = ' + um + ' μm, 세포 = ' + div + '칸 → <b>' + div * um + ' μm</b>', wrongs: [[um === 10 ? -1 : div * 10, '대물 마이크로미터의 한 칸(10 μm)을 그대로 곱했습니다. <b>접안</b> 눈금 한 칸의 길이를 먼저 구하세요.'], [div, '칸 수에 접안 눈금 한 칸의 길이를 곱하세요.']], hint: '접안 1칸 = 대물 칸 수 × 10 μm ÷ 접안 칸 수' });
      }
      return act('<p>처음 상태에서 시작합니다. <b>' + SPEC[pick] + '</b> 표본의 대상을 <b>400배</b>로 선명하게, 가운데에, 알맞은 밝기로 관찰하세요. 프레파라트를 깨거나 40×에서 조동 나사를 쓰면 안 됩니다.</p>', { spec: pick, obj: [40, 10, 4][i % 3], z: 12, ap: 20, x: rnd(), y: rnd() }, 40, true);
    };
    reset({});
    return self;
  }

  Lab.register({
    id: 'microscope', name: '광학 현미경', icon: '🔬',
    spec: function (level) { return '접안 10× · 대물 4× / 10× / 40× · 재물대 상하 이동형' + (level === 'high' ? ' · 접안·대물 마이크로미터' : '') + ' (초점·밝기·거리는 이해를 돕는 어림값)'; },
    levels: function (level) { return { easy: '배율·상의 방향·조작 원리', normal: '초점·위치·밝기 맞추기', hard: level === 'high' ? '400배 관찰 + 마이크로미터 측정' : '처음부터 400배까지' }; },
    create: create
  });
})();

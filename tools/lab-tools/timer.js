/* 시간기록계: 장치(SVG 애니메이션) + 타점 테이프와 자. 길이 cm */
(function () {
  'use strict';
  var T = window.LabKit.timer, S = Lab.svg, R = 36;     // R = 자·테이프 길이(cm)
  var NAMES = { 'const': '일정한 속력', up: '점점 빨라짐', down: '점점 느려짐' };
  var WHY = {
    countDots: '<b>점의 수</b>로 시간을 구했습니다. 시간은 점과 점 <b>사이의 칸 수</b> × 1/60 s 입니다(점이 7개면 6칸).',
    noTime: '칸 수로 나누었습니다. 먼저 <b>시간(초)</b> = 칸 수 ÷ 60 을 구한 뒤 거리를 시간으로 나눕니다.',
    unit: '<b>단위</b>를 확인하세요. cm/s 로 적습니다.',
    multiplied: '속력은 거리 × 시간이 아니라 <b>거리 ÷ 시간</b>입니다.',
    other: '① 자의 0을 구간의 시작점에 맞추고 길이를 읽기 → ② 칸 수 ÷ 60 으로 시간 → ③ 거리 ÷ 시간'
  };

  function create(stage, env) {
    var high = env.level === 'high';
    var s = { m: T.motion('up'), dots: null, under: true, power: false, run: null, t: 0, pan: -0.6, ruler: -0.4, zoom: 1, marks6: false, seg: [], num: false, hl: null };
    var self = { onChange: null }, onState = null, raf = 0;

    var b1 = Lab.box(stage, '실험 장치 — 시간기록계를 지난 테이프에 점이 찍힙니다');
    var rig = S('svg', { class: 'draw', viewBox: '0 0 640 210', id: 'rig' }, b1);
    var c1 = Lab.el('div', { class: 'row' }, b1);
    Lab.el('span', { class: 'lab', text: '테이프 위치' }, c1);
    var ub = Lab.buttons(c1, [['under', '먹지 아래'], ['over', '먹지 위']], function (k) { if (s.run) return; s.under = k === 'under'; changed(); }, 'under');
    var pw = Lab.el('button', { type: 'button', id: 'power', on: function () { s.power = !s.power; changed(); } }, c1);
    var c2 = Lab.el('div', { class: 'row' }, b1);
    Lab.el('span', { class: 'lab', text: '수레' }, c2);
    var mb = Lab.buttons(c2, Object.keys(NAMES).map(function (k) { return [k, NAMES[k]]; }), function (k) { stop(); s.m = T.motion(k); s.dots = null; s.seg = []; mb.set(k); changed(); }, 'up');
    var go = Lab.el('button', { type: 'button', class: 'primary', id: 'release', text: '▶ 수레 놓기', on: release }, c2);

    var b2 = Lab.box(stage, '기록 테이프와 자 — 테이프나 자를 좌우로 끌어 보세요');
    var tape = S('svg', { class: 'draw', viewBox: '0 0 1000 270', id: 'tape' }, b2);
    var c3 = Lab.el('div', { class: 'row' }, b2);
    Lab.el('span', { class: 'lab', text: '자 이동' }, c3);
    [-1, -0.1, 0.1, 1].forEach(function (d) { Lab.el('button', { type: 'button', text: (d > 0 ? '+' : '−') + Math.abs(d), on: function () { s.ruler = Math.round((s.ruler + d) * 10) / 10; drawTape(); } }, c3); });
    var snap = Lab.el('button', { type: 'button', id: 'snap', text: '자 0을 구간 시작점에', on: function () { align(s.next); s.next = (s.next || 0) + 1; drawTape(); } }, c3);
    var c4 = Lab.el('div', { class: 'row' }, b2);
    Lab.el('span', { class: 'lab', text: '보기' }, c4);
    var zb = Lab.buttons(c4, [['1', '×1'], ['2', '×2']], function (k) { s.zoom = +k; zb.set(k); drawTape(); }, '1');
    Lab.pad(c4, '', [['◀ 앞쪽', function () { s.pan -= 5 / s.zoom; clampPan(); drawTape(); }, 'panL'], ['뒤쪽 ▶', function () { s.pan += 5 / s.zoom; clampPan(); drawTape(); }, 'panR']]);
    var m6 = Lab.el('button', { type: 'button', id: 'mark6', text: '6칸마다 표시', on: function () { s.marks6 = !s.marks6; drawTape(); } }, c4);

    function changed() { drawRig(); drawTape(); if (self.onChange) self.onChange(); if (onState) onState(); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; s.run = null; s.t = 0; }
    function duration() { return T.N / T.HZ; }
    function release() {
      if (s.run) return;
      stop(); s.dots = null; s.seg = [];
      var ok = s.power && s.under, t0 = null;
      s.run = { ok: ok }; changed();
      function frame(now) {
        if (t0 === null) t0 = now;
        s.t = Math.min(duration(), (now - t0) / 1000 * 0.5);       // 절반 속도로 보여 준다
        drawRig();
        if (s.t < duration()) { raf = requestAnimationFrame(frame); return; }
        raf = 0; s.run = null; s.done = true; s.dots = ok ? T.dots(s.m) : []; s.pan = -0.6; s.ruler = -0.4; changed();
      }
      raf = requestAnimationFrame(frame);
    }
    function drawRig() {
      Lab.clear(rig);
      var K = 13.5, t = s.run ? s.t : s.done && s.dots ? duration() : 0, xc = T.pos(s.m, t * T.HZ), cart = 190 + xc * K * 0.85;
      S('rect', { x: 0, y: 150, width: 640, height: 10, fill: '#b98a56' }, rig);
      S('rect', { x: 8, y: 160, width: 12, height: 44, fill: '#8f6a3f' }, rig); S('rect', { x: 618, y: 160, width: 12, height: 44, fill: '#8f6a3f' }, rig);
      // 시간기록계 본체와 고정 클램프
      S('rect', { x: 58, y: 112, width: 122, height: 38, rx: 6, fill: '#34495e' }, rig);
      S('rect', { x: 66, y: 148, width: 24, height: 22, fill: '#6f7d8c' }, rig);
      var ty = 96, cy = s.under ? ty - 5 : ty + 5;
      S('rect', { x: 100, y: cy - 2.5, width: 40, height: 5, rx: 2.5, fill: '#1b1b22', id: 'carbon' }, rig);
      var tapeY = ty + (s.under ? 1 : -1);
      S('line', { x1: 4, y1: tapeY, x2: cart + 4, y2: tapeY, stroke: '#e9dcae', 'stroke-width': 5 }, rig);
      var buzz = s.power ? (s.run ? ((Math.floor(s.t * 60) % 2) * 7) : 3) : 0;
      S('path', { d: 'M 120 ' + (48 + buzz) + ' L 120 ' + (72 + buzz) + ' l -4 6 4 9 4 -9 -4 -6', stroke: '#56626f', 'stroke-width': 3, fill: '#56626f' }, rig);
      S('rect', { x: 96, y: 36, width: 48, height: 16, rx: 4, fill: '#52667a' }, rig);
      S('path', { d: 'M 96 44 H 66 V 112', stroke: '#52667a', 'stroke-width': 8, fill: 'none' }, rig);
      S('circle', { cx: 164, cy: 131, r: 7, fill: s.power ? '#35d07f' : '#7b8794' }, rig);
      // 테이프 위의 점(기록계를 지난 부분)
      if (s.run ? s.run.ok : !!(s.dots && s.dots.length)) {
        for (var k = 0; k <= t * T.HZ; k++) S('circle', { cx: 120 + (xc - T.pos(s.m, k)) * K * 0.85, cy: tapeY, r: 1.5, fill: '#14141c' }, rig);
      }
      var g = S('g', { id: 'cart' }, rig);
      S('rect', { x: cart, y: 88, width: 76, height: 46, rx: 6, fill: '#d9573f' }, g);
      [cart + 16, cart + 60].forEach(function (x) { S('circle', { cx: x, cy: 140, r: 10, fill: '#222' }, g); S('circle', { cx: x, cy: 140, r: 3.5, fill: '#aaa' }, g); });
      S('text', { x: 119, y: 190, 'font-size': 15, 'text-anchor': 'middle', fill: '#26333f', text: '시간기록계 · 60 Hz' }, rig);
      S('text', { x: 400, y: 24, 'font-size': 14, fill: '#52606d', text: '화면은 실제의 절반 속도' }, rig);
      if (s.hl) s.hl.forEach(function (m) { Lab.callout(rig, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 14 }, m[5])); });
      pw.textContent = s.power ? '전원 끄기' : '전원 켜기'; pw.classList.toggle('on', s.power);
      ub.set(s.under ? 'under' : 'over'); go.disabled = !!s.run;
    }
    function pxcm() { return 70 * s.zoom; }
    function clampPan() { s.pan = Math.max(-1.5, Math.min(34, s.pan)); }
    function align(n) { if (s.dots && s.dots.length) { var g = s.seg[(n || 0) % (s.seg.length || 1)], i = g ? g.i : 0; s.ruler = s.dots[i]; s.pan = s.dots[i] - 0.6; clampPan(); } }
    function drawTape() {
      Lab.clear(tape);
      var VW = b2.clientWidth && b2.clientWidth < 560 ? 520 : 1000;
      tape.setAttribute('viewBox', '0 0 ' + VW + ' 270');
      var k = pxcm(), X = function (cm) { return (cm - s.pan) * k; }, w = VW / k;
      var bg = S('rect', { x: 0, y: 0, width: VW, height: 150, fill: '#eef1f5' }, tape);
      S('rect', { x: Math.max(0, X(-1)), y: 52, width: Math.max(0, Math.min(VW, X(36)) - Math.max(0, X(-1))), height: 64, fill: '#fbf3d6', stroke: '#c8b77a' }, tape);
      if (!s.dots) S('text', { x: VW / 2, y: 90, 'font-size': VW < 1000 ? 20 : 26, 'text-anchor': 'middle', fill: '#52606d', text: '「수레 놓기」를 누르면 테이프가 나옵니다' }, tape);
      else if (!s.dots.length) S('text', { x: VW / 2, y: 90, 'font-size': 28, 'font-weight': 700, 'text-anchor': 'middle', fill: '#c8362f', text: '점이 하나도 찍히지 않았습니다' }, tape);
      else {
        if (s.marks6) for (var q = 0; q <= T.N; q += T.SEG) {
          var qx = X(s.dots[q]);
          S('line', { x1: qx, y1: 52, x2: qx, y2: 116, stroke: '#1f6fd6', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, tape);
          S('text', { x: qx, y: 134, 'font-size': 18, 'text-anchor': 'middle', fill: '#1f6fd6', 'font-weight': 700, text: q }, tape);
        }
        s.dots.forEach(function (x, i) { S('circle', { cx: X(x), cy: 84, r: i % T.SEG === 0 && s.marks6 ? 5 : 3.6, fill: '#15151d', class: 'dot' }, tape); });
        s.seg.forEach(function (g, n) {
          var a = X(s.dots[g.i]), b = X(s.dots[g.j]), col = n ? '#7b3fb0' : '#d6231a';
          S('path', { d: 'M ' + a + ' 70 V 34 H ' + b + ' V 70', fill: 'none', stroke: col, 'stroke-width': 3 }, tape);
          S('text', { x: Math.max(30, Math.min(VW - 30, (a + b) / 2)), y: 25, 'font-size': 22, 'font-weight': 800, 'text-anchor': 'middle', fill: col, text: g.label }, tape);
        });
      }
      // 자
      var ry = 160;
      var rl = S('g', { id: 'ruler' }, tape);
      S('rect', { x: X(s.ruler - 0.35), y: ry, width: (R + 0.7) * k, height: 100, rx: 6, fill: '#dbe8f4', stroke: '#46617c', 'stroke-width': 2 }, rl);
      var from = Math.max(0, Math.floor((s.pan - s.ruler) * 10) - 2), to = Math.min(R * 10, Math.ceil((s.pan + w - s.ruler) * 10) + 2);
      for (var mm = from; mm <= to; mm++) {
        var x = X(s.ruler + mm / 10), len = mm % 10 === 0 ? 38 : mm % 5 === 0 ? 29 : 19;
        S('line', { x1: x, y1: ry, x2: x, y2: ry + len, stroke: '#16202b', 'stroke-width': mm % 10 === 0 ? 2.4 : 1.4 }, rl);
        if (mm % 10 === 0) S('text', { x: x, y: ry + 66, 'font-size': 26, 'font-weight': 700, 'text-anchor': 'middle', fill: '#16202b', text: mm / 10 }, rl);
      }
      S('text', { x: VW - 12, y: ry + 92, 'font-size': 18, 'text-anchor': 'end', fill: '#46617c', text: 'cm' }, tape);
      var p0;
      var cTape = S('rect', { x: 0, y: 0, width: VW, height: 150, fill: 'transparent' }, tape);
      Lab.drag(tape, cTape, { start: function () { p0 = s.pan; }, move: function (dx) { s.pan = p0 - dx / k; clampPan(); drawTape(); } });
      var cR = S('rect', { x: 0, y: ry, width: VW, height: 110, fill: 'transparent', id: 'ruler-drag' }, tape);
      Lab.drag(tape, cR, { start: function () { p0 = s.ruler; }, move: function (dx) { s.ruler = Math.round((p0 + dx / k) * 20) / 20; drawTape(); } });
      m6.classList.toggle('on', s.marks6); bg.setAttribute('aria-hidden', 'true');
      snap.textContent = s.seg.length > 1 ? '자 0을 ' + s.seg[(s.next || 0) % 2].label + ' 시작점에' : '자 0을 구간 시작점에';
      snap.disabled = !(s.dots && s.dots.length);
    }
    function record(m) { stop(); s.m = m; s.under = true; s.power = false; s.done = true; s.dots = T.dots(m); s.pan = -0.6; s.ruler = -0.4; mb.set(m.type); }
    function seg(i, j, label) { return { i: i, j: j, label: label || '구간' }; }
    function showSeg(list) { s.next = 0; s.seg = list; s.pan = s.dots[list[0].i] - 0.6; clampPan(); }   // 첫 구간이 보이게
    var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
    var f0 = function (v) { return +v.toFixed(1); };
    function speedText(i, j) {
      var len = Math.round(T.length(s.m, i, j) * 10) / 10, n = j - i;   // 자로 읽는 1 mm 값으로 계산
      return '길이 <b>' + f1(len) + ' cm</b>, 시간 ' + n + '칸 × 1/60 s = <b>' + f0(n / T.HZ * 100) / 100 + ' s</b> → 평균 속력 = ' + f1(len) + ' ÷ ' + +(n / T.HZ).toFixed(3) + ' = <b>' + f0(len / (n / T.HZ)) + ' cm/s</b>';
    }

    /* ───── 배우기 ───── */
    self.lesson = function () {
      function step(o) {
        stop(); onState = null; env.status(''); s.hl = null; s.seg = []; s.marks6 = false; s.zoom = 1; zb.set('1'); s.under = true; s.power = false; s.done = false; s.dots = null; s.pan = -0.6; s.ruler = -0.4;
        s.m = o.m || { type: 'up', v0: 10, a: 60 }; mb.set(s.m.type);
        b1.hidden = !o.rig; b2.hidden = !o.tape; c1.hidden = c2.hidden = !o.ctrl;
        if (o.dots) { s.done = true; s.dots = T.dots(s.m); }
        if (o.seg) showSeg(o.seg);
        s.marks6 = !!o.six; s.hl = o.hl || null;
        drawRig(); drawTape();
      }
      var list = [
        { title: '각 부분의 이름', body: '<p><b>시간기록계</b>는 일정한 시간 간격으로 점을 찍어 물체의 운동을 종이테이프에 남깁니다.</p><ul><li><b>진동판과 타점 바늘</b>: 1초에 60번 두드림</li><li><b>먹지</b>: 바늘에 눌리면 테이프에 점이 남음</li><li><b>종이테이프</b>: 한쪽 끝을 수레에 붙임</li><li><b>고정 장치</b>: 실험대에 단단히 고정</li></ul>',
          enter: function () { step({ rig: true, hl: [[94, 32, 54, 58, '타점 바늘', { tx: 160, anchor: 'start' }], [96, 84, 48, 14, '먹지', { tx: 168, anchor: 'start' }], [62, 146, 32, 28, '고정 장치', { below: true, tx: 34, anchor: 'start' }], [200, 90, 52, 12, '종이테이프', { tx: 262, anchor: 'start' }]] }); } },
        { title: '점 사이의 시간', body: '<p>우리나라의 교류 전원은 <b>60 Hz</b>이므로 점은 <b>1초에 60개</b> 찍힙니다.</p><p>점과 점 사이 한 칸 = <b>1/60 초</b><br>6칸 = 6 × 1/60 = <b>0.1 초</b></p><p>테이프의 표시를 보세요. 6칸마다 걸린 시간은 언제나 0.1초입니다. (학교 기구의 타점 횟수가 다르면 그 값을 씁니다.)</p>',
          enter: function () { step({ tape: true, dots: true, six: true, seg: [seg(12, 18, '6칸 = 0.1 s')] }); } },
        { title: '테이프 끼우기', body: '<p>테이프는 <b>먹지 아래</b>로, 두 안내 고리를 지나도록 끼웁니다. 먹지의 <b>칠해진 면이 테이프를 향해야</b> 점이 남습니다.</p><p>「먹지 위」를 골라 어떻게 달라지는지 확인한 뒤 다시 바르게 놓으세요.</p>',
          enter: function () { step({ rig: true, ctrl: true }); s.under = false; drawRig(); onState = function () { env.status(s.under ? Lab.msg('ok', '바르게 끼웠습니다. 바늘 → 먹지 → 테이프 순서입니다.') : Lab.msg('bad', '테이프가 먹지 위에 있으면 바늘이 테이프를 쳐도 점이 남지 않습니다.')); }; onState(); } },
        { title: '기록하기', body: '<ol><li>테이프 끝을 수레에 붙인다.</li><li><b>전원을 먼저 켠다.</b></li><li>수레를 놓는다.</li><li>기록이 끝나면 <b>바로 전원을 끈다</b>(오래 켜 두면 뜨거워짐).</li></ol><p>순서대로 눌러 보세요.</p>',
          enter: function () { step({ rig: true, tape: true, ctrl: true }); onState = function () { env.status(s.run ? Lab.msg('', '기록 중…') : s.dots ? (s.dots.length ? Lab.msg(s.power ? 'warn' : 'ok', s.power ? '기록했습니다. 이제 전원을 끄세요.' : '기록을 마쳤습니다.') : Lab.msg('bad', '점이 없습니다. 전원이 켜져 있었는지, 테이프 위치가 맞는지 확인하세요.')) : Lab.msg('', s.power ? '수레를 놓으세요.' : '먼저 전원을 켜세요.')); }; onState(); } },
        { title: '타점 간격으로 운동 알기', body: '<p>같은 시간 동안 간격이 넓을수록 <b>빠른</b> 것입니다.</p><ul><li>간격이 일정 → 속력이 일정</li><li>간격이 점점 넓어짐 → 빨라짐</li><li>간격이 점점 좁아짐 → 느려짐</li></ul><p>세 가지를 눌러 비교하세요.</p><div class="row" id="cmp"></div>',
          enter: function () {
            step({ tape: true, dots: true, six: true });
            var box = document.getElementById('cmp'), b = Lab.buttons(box, Object.keys(NAMES).map(function (k) { return [k, NAMES[k]]; }), pick, 'up');
            function pick(k) { b.set(k); record(T.motion(k)); s.marks6 = true; drawTape(); env.status(Lab.msg('ok', NAMES[k])); }
          } },
        { title: '길이 재기', body: '<p>처음의 겹쳐 찍힌 점은 버리고 <b>또렷한 점을 기준점</b>으로 정합니다.</p><p>자의 <b>0을 구간의 시작점</b>에 맞추고, 끝점의 눈금을 <b>mm까지</b> 읽습니다. 자를 끌거나 「자 0을 구간 시작점에」를 누르세요.</p>',
          enter: function () { step({ tape: true, dots: true, six: true, seg: [seg(12, 18)] }); } },
        { title: '평균 속력 구하기', body: '<p><b>평균 속력 = 이동 거리 ÷ 걸린 시간</b></p><p>빨간 구간은 6칸이므로 0.1초, 길이는 ' + f1(T.length({ v0: 10, a: 60 }, 12, 18)) + ' cm 입니다.</p><p>→ ' + f1(T.length({ v0: 10, a: 60 }, 12, 18)) + ' cm ÷ 0.1 s = <b>' + f0(T.speed({ v0: 10, a: 60 }, 12, 18)) + ' cm/s</b></p><p>시간은 <b>점의 수가 아니라 칸의 수</b>로 셉니다.</p>',
          enter: function () { step({ tape: true, dots: true, seg: [seg(12, 18)] }); align(); drawTape(); } }
      ];
      if (high) {
        var m = { v0: 10, a: 60 }, va = T.speed(m, 6, 12), vb = T.speed(m, 24, 30);
        list.push({ title: '속도 변화와 가속도', body: '<p>등가속도 운동에서 한 구간의 평균 속도는 그 구간 <b>가운데 시각의 순간 속도</b>와 같습니다.</p><p>A 구간 ' + f0(va) + ' cm/s (가운데 0.15 s)<br>B 구간 ' + f0(vb) + ' cm/s (가운데 0.45 s)</p><p><b>a = Δv ÷ Δt</b> = (' + f0(vb) + ' − ' + f0(va) + ') ÷ 0.30 = <b>' + f0((vb - va) / 0.3) + ' cm/s²</b></p>',
          enter: function () { step({ tape: true, dots: true, six: true, seg: [seg(6, 12, 'A'), seg(24, 30, 'B')] }); } });
      }
      return list;
    };

    /* ───── 해 보기 ───── */
    self.tryit = function () {
      function pickSeg() {
        if (!s.dots || !s.dots.length) { s.seg = []; return; }
        if (high) { var i = 6 * L(0, 2); s.seg = [seg(i, i + 6, 'A'), seg(i + 18, i + 24, 'B')]; }
        else { var q = 6 * L(1, 6); s.seg = [seg(q, q + 6)]; }
      }
      function L(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
      return {
        help: '<ol><li>테이프를 바르게 끼우고 전원을 켠 뒤 수레를 놓습니다.</li><li>기록 후 전원을 끕니다.</li><li>표시된 구간의 길이를 자로 재고 계산해 적습니다.</li></ol>',
        start: function () {
          b1.hidden = b2.hidden = false; drawRig(); drawTape();
          onState = function () {
            if (s.run) { s.seg = []; env.status(Lab.msg('', '기록 중…')); return; }
            if (s.dots && s.dots.length) { if (!s.seg.length) { pickSeg(); drawTape(); } env.status(s.power ? Lab.msg('warn', '전원을 끄세요. 그다음 구간을 재세요.') : Lab.msg('ok', '표시된 구간을 재세요.')); }
            else env.status(s.dots ? Lab.msg('bad', '점이 찍히지 않았습니다. 전원과 테이프 위치를 확인하고 다시 놓으세요.') : Lab.msg('', '준비한 뒤 수레를 놓으세요.'));
          };
          onState();
        },
        fields: high ? [{ key: 'va', label: 'A 구간 평균 속도', unit: 'cm/s' }, { key: 'vb', label: 'B 구간 평균 속도', unit: 'cm/s' }, { key: 'a', label: '가속도(속력이 일정하면 0, 느려지면 음수)', unit: 'cm/s²' }]
          : [{ key: 'd', label: '구간의 길이', unit: 'cm' }, { key: 'v', label: '구간의 평균 속력', unit: 'cm/s' }],
        check: function (a) {
          if (!s.seg.length) return { pending: true, msg: '먼저 테이프에 점을 기록하세요.' };
          var g = s.seg[0], len = T.length(s.m, g.i, g.j);
          if (!high) {
            var okd = Math.abs(a.d - len) <= 0.15 + 1e-9, r = T.diagnoseSpeed(a.v, { len: len, n: g.j - g.i });
            return { ok: okd && r.ok, marks: { d: okd, v: r.ok }, msg: okd && r.ok ? '잘 구했습니다! ' + speedText(g.i, g.j) : !okd ? '길이를 다시 재세요. 자의 0을 시작점에 맞추었나요?' : WHY[r.code] };
          }
          var h = s.seg[1], r1 = T.diagnoseSpeed(a.va, { len: len, n: 6 }), r2 = T.diagnoseSpeed(a.vb, { len: T.length(s.m, h.i, h.j), n: 6 }), oka = Math.abs(a.a - s.m.a) <= 8;
          var ok = r1.ok && r2.ok && oka;
          return { ok: ok, marks: { va: r1.ok, vb: r2.ok, a: oka }, msg: ok ? '정확합니다! 가속도 약 ' + s.m.a + ' cm/s²' : !r1.ok ? 'A: ' + WHY[r1.code] : !r2.ok ? 'B: ' + WHY[r2.code] : '가속도 = (B 속도 − A 속도) ÷ 0.30 s. 두 구간의 가운데 시각 차이가 0.30초입니다. 부호도 확인하세요.' };
        },
        solution: function () {
          if (!s.seg.length) return '먼저 테이프에 점을 기록하세요.';
          var t = s.seg.map(function (g) { return (high ? g.label + ': ' : '') + speedText(g.i, g.j); }).join('<br>');
          if (high) t += '<br>a = (' + f0(T.speed(s.m, s.seg[1].i, s.seg[1].j)) + ' − ' + f0(T.speed(s.m, s.seg[0].i, s.seg[0].j)) + ') ÷ 0.30 = <b>' + s.m.a + ' cm/s²</b>';
          return t;
        }
      };
    };

    /* ───── 도전하기 ───── */
    var order = Lab.shuffle(['const', 'up', 'down', 'up', 'down']);
    self.question = function (i) {
      var easy = env.diff === 'easy', hard = env.diff === 'hard';
      onState = null; env.status('');
      b1.hidden = true; b2.hidden = false;
      var type = order[i % order.length];
      record(T.motion(type)); s.marks6 = easy;
      var L = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
      if (!hard) {
        if (!easy && i % 2 === 1) {
          s.seg = []; drawTape();
          return Lab.choiceQ({ prompt: '<p>테이프를 끝까지 살펴보세요(왼쪽이 먼저 찍힌 점). 수레는 어떻게 움직였나요?</p>', options: [['const', '속력 일정'], ['up', '점점 빨라짐'], ['down', '점점 느려짐']], answer: type, why: '같은 시간 간격으로 찍히므로 간격의 변화가 곧 속력의 변화입니다.', wrong: '점 사이 간격이 오른쪽으로 갈수록 어떻게 달라지는지 보세요.' });
        }
        var n = easy ? 6 : [3, 4, 5, 8, 9, 10, 12][L(0, 6)], a = easy ? 6 * L(0, 6) : L(2, T.N - n - 2);
        // 칸 수가 6의 배수가 아니면 길이가 mm에 딱 떨어지지 않으므로 가장 가까운 mm를 읽는다
        showSeg([seg(a, a + n)]); if (easy) align(); drawTape();
        var len = Math.round(T.length(s.m, a, a + n) * 10) / 10, t = n / T.HZ, v = len / t;
        var fields = easy ? [{ key: 't', label: '① 걸린 시간', unit: 's' }, { key: 'd', label: '② 이동 거리', unit: 'cm' }, { key: 'v', label: '③ 평균 속력', unit: 'cm/s' }] : [{ key: 'v', label: '구간의 평균 속력(소수 첫째 자리까지)', unit: 'cm/s' }];
        return {
          prompt: '<p>' + (easy ? '빨간 구간(' + n + '칸)을 순서대로 구하세요. 타점은 1초에 60번입니다.' : '빨간 구간의 <b>점 사이 칸 수를 세고</b>, 길이를 재어 평균 속력을 구하세요. (60 Hz)') + '</p>',
          fields: fields, answer: easy ? { t: +t.toFixed(3), d: +f1(len), v: +v.toFixed(1) } : { v: +v.toFixed(1) },
          hint: easy ? function () { return '6칸 × 1/60 s = 0.1 s, 속력 = 거리 ÷ 시간'; } : function () { s.marks6 = true; drawTape(); return '칸 수 = ' + n + ' → 시간 = ' + n + '/60 s'; },
          check: function (q) {
            var r = T.diagnoseSpeed(q.v, { len: len, n: n });
            if (!easy) return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '정답!' : WHY[r.code] };
            var ot = Math.abs(q.t - t) < 0.006, od = Math.abs(q.d - len) <= 0.15 + 1e-9, ok = ot && od && r.ok;
            return { ok: ok, marks: { t: ot, d: od, v: r.ok }, msg: ok ? '정답!' : !ot ? '시간 = 칸 수 × 1/60 s 입니다.' : !od ? '자의 0을 시작점에 맞추고 다시 재세요.' : WHY[r.code] };
          },
          solution: function () { align(); drawTape(); return speedText(a, a + n); }
        };
      }
      // 어려움
      var k = 6 * L(0, 2), A = seg(k, k + 6, 'A'), B = seg(k + 18, k + 24, 'B');
      showSeg([A, B]); drawTape();
      var vA = T.speed(s.m, A.i, A.j), vB = T.speed(s.m, B.i, B.j);
      if (high) return {
        prompt: '<p>A, B는 각각 6칸 구간입니다(60 Hz). <b>가속도</b>를 구하세요. 느려지면 음수, 일정하면 0입니다.</p><p>두 구간의 평균 속도를 먼저 구하세요.</p>',
        fields: [{ key: 'a', label: '가속도', unit: 'cm/s²' }], answer: { a: s.m.a },
        hint: function () { s.marks6 = true; drawTape(); return 'A와 B의 가운데 시각 차이는 18칸 = 0.30 s'; },
        check: function (q) { var ok = Math.abs(q.a - s.m.a) <= 8; return { ok: ok, marks: { a: ok }, msg: ok ? '정답!' : Math.abs(q.a + s.m.a) <= 8 ? '크기는 맞습니다. <b>부호</b>를 확인하세요.' : 'a = (v_B − v_A) ÷ 0.30 s' }; },
        solution: function () { return speedText(A.i, A.j) + '<br>' + speedText(B.i, B.j) + '<br>a = (' + f0(vB) + ' − ' + f0(vA) + ') ÷ 0.30 = <b>' + s.m.a + ' cm/s²</b>'; }
      };
      var ratio = vB / vA;
      return {
        prompt: '<p>A, B는 각각 6칸 구간입니다. 길이를 재어 <b>B의 평균 속력이 A의 몇 배</b>인지 소수 첫째 자리까지 구하세요.</p>',
        fields: [{ key: 'r', label: 'B ÷ A', unit: '배' }], answer: { r: +ratio.toFixed(1) },
        hint: function () { return '걸린 시간이 같으므로 길이의 비가 속력의 비입니다.'; },
        check: function (q) { var tol = Math.max(0.15, ratio * 0.07), ok = Math.abs(q.r - ratio) <= tol; return { ok: ok, marks: { r: ok }, msg: ok ? '정답!' : Math.abs(q.r - 1 / ratio) <= 0.1 ? '거꾸로 나누었습니다. B ÷ A 입니다.' : 'A와 B의 길이를 각각 다시 재세요.' }; },
        solution: function () { return speedText(A.i, A.j) + '<br>' + speedText(B.i, B.j) + '<br>B ÷ A = <b>' + ratio.toFixed(1) + '배</b>'; }
      };
    };
    window.addEventListener('resize', drawTape);
    self.destroy = function () { stop(); window.removeEventListener('resize', drawTape); };
    drawRig(); drawTape();
    return self;
  }

  Lab.register({
    id: 'timer', name: '시간기록계', icon: '⏱️',
    spec: function (level) { return '교류 60 Hz 타점식 · 점 사이 1/60 s · 6칸 = 0.1 s' + (level === 'high' ? ' · 속도와 가속도 분석' : ' · 평균 속력 분석'); },
    levels: function (level) { return { easy: '표시된 6칸 구간을 단계별로', normal: '칸 수를 세어 속력 구하기 · 운동 판별', hard: level === 'high' ? '테이프로 가속도 구하기' : '두 구간의 속력 비교' }; },
    create: create
  });
})();

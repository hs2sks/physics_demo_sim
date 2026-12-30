/* 직류 전원 장치와 미끄럼 가변저항: 전면 패널(손잡이) + 회로판(단자 두 번 눌러 연결, 슬라이더 끌기) */
(function () {
  'use strict';
  var P = window.LabKit.power, S = Lab.svg;
  var W = {
    series: [['p+', 'A'], ['C', 'L1'], ['L2', 'p-']],
    fixed: [['p+', 'A'], ['B', 'L1'], ['L2', 'p-']],
    divider: [['p+', 'A'], ['B', 'p-'], ['C', 'L1'], ['L2', 'B']]
  };
  var POS = { 'p+': [64, 92], 'p-': [64, 222], A: [172, 300], B: [500, 300], C: [500, 190], L1: [396, 112], L2: [270, 112] };
  var TNAME = { 'p+': '전원 +', 'p-': '전원 −', A: 'A (코일 끝)', B: 'B (코일 끝)', C: 'C (슬라이더)', L1: '전구', L2: '전구' };

  function create(stage, env) {
    var high = env.level === 'high';
    var s = { vset: 0, ilim: 1, on: false, x: 1, wires: W.series.slice(), broken: false, sel: null, locked: false, damaged: false, marks: null, pmarks: null, hideR: false };
    var self = { onChange: null }, onState = null, r = null;

    var b1 = Lab.box(stage, '직류 전원 장치 — 손잡이를 위아래로 끌거나 아래 단추로 조절합니다');
    var panel = S('svg', { class: 'draw', viewBox: '0 0 640 250', id: 'psu', style: 'max-width:660px;margin:0 auto' }, b1);
    var c1 = Lab.pad(b1, '전압(V)', [['−1', function () { setV(s.vset - 1); }], ['−0.1', function () { setV(s.vset - 0.1); }], ['+0.1', function () { setV(s.vset + 0.1); }], ['+1', function () { setV(s.vset + 1); }], ['0으로', function () { setV(0); }, 'v0']]);
    var c2 = Lab.pad(b1, '전류 제한(A)', [['−0.5', function () { setI(s.ilim - 0.5); }], ['−0.05', function () { setI(s.ilim - 0.05); }], ['+0.05', function () { setI(s.ilim + 0.05); }], ['+0.5', function () { setI(s.ilim + 0.5); }]]);
    var c3 = Lab.el('div', { class: 'row' }, b1);
    var onBtn = Lab.el('button', { type: 'button', class: 'primary', id: 'output', on: toggle }, c3);

    var b2 = Lab.box(stage, '회로 — 단자 두 개를 차례로 누르면 연결, 도선의 ✕를 누르면 분리. 슬라이더(파랑)는 끌어서 이동');
    var board = S('svg', { class: 'draw', viewBox: '0 0 640 362', id: 'board', style: 'max-width:660px;margin:0 auto' }, b2);
    var c4 = Lab.pad(b2, '슬라이더', [['◀◀', function () { setX(s.x - 0.1); }], ['◀', function () { setX(s.x - 0.01); }], ['▶', function () { setX(s.x + 0.01); }], ['▶▶', function () { setX(s.x + 0.1); }]]);
    var c5 = Lab.pad(b2, '', [['도선 모두 빼기', function () { if (s.locked) return; s.wires = []; s.sel = null; changed(); }, 'clearw'], ['새 전구로 바꾸기', function () { if (s.locked) return; s.broken = false; s.on = false; changed(); }, 'newbulb']]);

    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function setV(v) { if (s.locked) return; s.vset = Math.round(clamp(v, 0, P.VMAX) * 10) / 10; changed(); }
    function setI(v) { if (s.locked) return; s.ilim = Math.round(clamp(v, 0, P.IMAX) * 20) / 20; changed(); }
    function setX(v) { if (s.locked) return; s.x = Math.round(clamp(v, 0, 1) * 100) / 100; changed(); }
    function toggle() { if (s.locked) return; s.on = !s.on; s.sel = null; changed(); }
    function changed() {
      r = P.solve(s);
      if (s.watch && s.prev) {   // 정리 순서(전압 → 전원 → 도선) 확인
        if (s.wires.length < s.prev.n && (s.prev.on || s.prev.v > 0.01)) s.badOrder = '전압을 0으로 낮추고 전원을 끈 <b>뒤에</b> 도선을 뺍니다.';
        if (s.prev.on && !s.on && s.prev.v > 0.01) s.badOrder = '전원을 끄기 <b>전에</b> 전압부터 0으로 낮춥니다.';
      }
      s.prev = { on: s.on, v: s.vset, n: s.wires.length };
      if (s.on) {
        if (r.burn && !s.broken) { s.broken = true; s.damaged = true; s.justBurnt = true; r = P.solve(s); }
        if (r.rhOver || r.short) s.damaged = true;
      }
      draw(); if (self.onChange) self.onChange(); if (onState) onState();
    }
    function term(t) {
      if (s.locked) return;
      if (!s.sel) s.sel = t;
      else if (s.sel === t) s.sel = null;
      else {
        var a = s.sel, dup = s.wires.some(function (w) { return (w[0] === a && w[1] === t) || (w[1] === a && w[0] === t); });
        if (!dup) s.wires.push([a, t]);
        s.sel = null;
      }
      changed();
    }
    function txt(g, x, y, size, t, o) { return S('text', Object.assign({ x: x, y: y, 'font-size': size, 'text-anchor': 'middle', fill: '#26333f', text: t }, o || {}), g); }
    function knob(g, cx, cy, frac, label, id, onDrag) {
      var k = S('g', { id: id }, g);
      for (var i = 0; i <= 10; i++) { var a = (-135 + 27 * i) * Math.PI / 180; S('line', { x1: cx + 45 * Math.sin(a), y1: cy - 45 * Math.cos(a), x2: cx + 52 * Math.sin(a), y2: cy - 52 * Math.cos(a), stroke: '#5b6b7c', 'stroke-width': 2 }, k); }
      S('circle', { cx: cx, cy: cy, r: 39, fill: '#2f3b49', stroke: '#11161d', 'stroke-width': 3 }, k);
      var b = (-135 + 270 * frac) * Math.PI / 180;
      S('line', { x1: cx + 10 * Math.sin(b), y1: cy - 10 * Math.cos(b), x2: cx + 36 * Math.sin(b), y2: cy - 36 * Math.cos(b), stroke: '#ffd76a', 'stroke-width': 6, 'stroke-linecap': 'round' }, k);
      txt(g, cx, cy + 72, 15, label, { 'font-weight': 700 });
      var hit = S('circle', { cx: cx, cy: cy, r: 54, fill: 'transparent' }, k);
      if (!s.locked) onDrag(hit);
    }
    function drawPanel() {
      Lab.clear(panel);
      S('rect', { x: 4, y: 4, width: 632, height: 242, rx: 14, fill: '#d7dde6', stroke: '#66768a', 'stroke-width': 3 }, panel);
      var set = !s.on;
      [[26, 'V', set ? s.vset.toFixed(1) : r.vout.toFixed(1)], [236, 'A', set ? s.ilim.toFixed(2) : r.i.toFixed(2)]].forEach(function (d) {
        S('rect', { x: d[0], y: 22, width: 180, height: 74, rx: 6, fill: '#101820' }, panel);
        txt(panel, d[0] + 144, 78, 48, d[2], { 'text-anchor': 'end', fill: set ? '#ffb84d' : '#5dff9a', 'font-family': 'monospace', 'font-weight': 700, id: 'disp' + d[1] });
        txt(panel, d[0] + 164, 76, 22, d[1], { fill: '#9fb2c6' });
        txt(panel, d[0] + 10, 38, 12, set ? (d[1] === 'V' ? '설정 전압' : '전류 제한') : (d[1] === 'V' ? '출력 전압' : '출력 전류'), { 'text-anchor': 'start', fill: '#9fb2c6' });
      });
      [['CV', r.mode === 'CV', '#35d07f', 452], ['CC', r.mode === 'CC', '#ff5a4d', 520]].forEach(function (l) {
        S('circle', { cx: l[3], cy: 48, r: 11, fill: l[1] ? l[2] : '#8793a1', stroke: '#fff', 'stroke-width': 2, id: 'lamp' + l[0] }, panel);
        txt(panel, l[3], 80, 15, l[0], { 'font-weight': 700 });
      });
      txt(panel, 590, 80, 15, s.on ? 'ON' : 'OFF', { 'font-weight': 800, fill: s.on ? '#13763c' : '#5b6b7c' });
      S('circle', { cx: 590, cy: 48, r: 11, fill: s.on ? '#35d07f' : '#8793a1', stroke: '#fff', 'stroke-width': 2 }, panel);
      var p0;
      knob(panel, 116, 168, s.vset / P.VMAX, '전압 조절 (VOLTAGE)', 'knobV', function (h) { Lab.drag(panel, h, { free: true, start: function () { p0 = s.vset; }, move: function (dx, dy) { var v = Math.round(clamp(p0 + (dx - dy) / 10, 0, P.VMAX) * 10) / 10; if (v !== s.vset) setV(v); } }); });
      knob(panel, 326, 168, s.ilim / P.IMAX, '전류 제한 (CURRENT)', 'knobI', function (h) { Lab.drag(panel, h, { free: true, start: function () { p0 = s.ilim; }, move: function (dx, dy) { var v = Math.round(clamp(p0 + (dx - dy) / 60, 0, P.IMAX) * 20) / 20; if (v !== s.ilim) setI(v); } }); });
      [[470, '#d33a30', '+'], [530, '#2e9e55', 'GND'], [590, '#16202b', '−']].forEach(function (t) {
        S('circle', { cx: t[0], cy: 172, r: 17, fill: t[1], stroke: '#fff', 'stroke-width': 3 }, panel);
        S('circle', { cx: t[0], cy: 172, r: 5, fill: '#c9a23a' }, panel);
        txt(panel, t[0], 214, 17, t[2], { 'font-weight': 800 });
      });
      txt(panel, 530, 132, 13, '직류 출력 0~' + P.VMAX + ' V, ' + P.IMAX + ' A');
      if (s.pmarks) { var g = S('g', {}, panel); s.pmarks.forEach(function (m) { Lab.callout(g, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 14 }, m[5])); }); }
    }
    function wirePath(a, b) {
      var p = POS[a], q = POS[b], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = 320 - mx, dy = 170 - my, len = Math.hypot(dx, dy) || 1, bend = 40;
      var c = [mx + dx / len * bend, my + dy / len * bend];
      if (Math.abs(p[1] - q[1]) < 1 && p[1] > 280) c = [mx, 356];
      return { d: 'M ' + p + ' Q ' + c + ' ' + q, mid: [(p[0] + 2 * c[0] + q[0]) / 4, (p[1] + 2 * c[1] + q[1]) / 4] };
    }
    function drawBoard() {
      Lab.clear(board);
      S('rect', { x: 0, y: 0, width: 640, height: 362, rx: 12, fill: '#eef3ee' }, board);
      S('rect', { x: 14, y: 50, width: 70, height: 218, rx: 8, fill: '#3c4a59' }, board);
      txt(board, 49, 150, 13, '전원 장치', { fill: '#fff' }); txt(board, 49, 170, 13, '출력 단자', { fill: '#fff' });
      txt(board, 30, 98, 22, '+', { fill: '#ff8a80', 'font-weight': 800 }); txt(board, 30, 228, 22, '−', { fill: '#fff', 'font-weight': 800 });
      // 전구
      var glow = s.broken ? 0 : Math.min(1.2, r.vL * r.vL / 36);
      if (glow > 0.01) S('circle', { cx: 333, cy: 62, r: 30 + 30 * glow, fill: '#ffd23f', opacity: Math.min(0.75, 0.15 + glow * 0.55) }, board);
      S('circle', { cx: 333, cy: 62, r: 30, fill: s.broken ? '#9aa3ad' : glow > 0.01 ? '#fff3b0' : '#f7f9fb', stroke: '#6b7785', 'stroke-width': 2.5, id: 'bulb' }, board);
      S('path', { d: s.broken ? 'M 318 72 l 8 -14 M 340 56 l 8 16' : 'M 318 72 l 8 -18 l 7 14 l 7 -14 l 8 18', fill: 'none', stroke: '#8a4b00', 'stroke-width': 2.5 }, board);
      S('rect', { x: 306, y: 90, width: 54, height: 22, rx: 4, fill: '#8f9aa6' }, board);
      S('path', { d: 'M 270 112 H 306 M 360 112 H 396', stroke: '#8f9aa6', 'stroke-width': 6 }, board);
      txt(board, 333, 22, 14, s.broken ? '끊어진 전구' : '전구 6 V (10 Ω)', { 'font-weight': 700, fill: s.broken ? '#c8261d' : '#26333f' });
      // 가변저항
      var x0 = 196, x1 = 470, sx = x0 + (x1 - x0) * s.x;
      S('rect', { x: x0 - 10, y: 244, width: x1 - x0 + 20, height: 40, rx: 12, fill: '#e7dcc6', stroke: '#8a6d3b' }, board);
      for (var i = x0; i <= x1; i += 7) S('line', { x1: i, y1: 244, x2: i + 5, y2: 284, stroke: '#a8672f', 'stroke-width': 3.2 }, board);
      S('line', { x1: x0 - 6, y1: 190, x2: 500, y2: 190, stroke: '#8a96a3', 'stroke-width': 8 }, board);
      S('path', { d: 'M ' + POS.A + ' Q 172 266 ' + (x0 - 8) + ' 264 M ' + POS.B + ' Q 500 266 ' + (x1 + 8) + ' 264', fill: 'none', stroke: '#a8672f', 'stroke-width': 4 }, board);
      var g = S('g', { id: 'slider' }, board);
      S('path', { d: 'M ' + (sx - 6) + ' 244 L ' + sx + ' 252 L ' + (sx + 6) + ' 244 Z', fill: '#16477f' }, g);
      S('rect', { x: sx - 17, y: 170, width: 34, height: 76, rx: 8, fill: '#1f6fd6', stroke: '#0d3d77', 'stroke-width': 2 }, g);
      S('rect', { x: sx - 32, y: 160, width: 64, height: 96, fill: 'transparent' }, g);
      var p0;
      if (!s.locked) Lab.drag(board, g, { start: function () { p0 = s.x; }, move: function (dx) { var v = Math.round(clamp(p0 + dx / (x1 - x0), 0, 1) * 100) / 100; if (v !== s.x) setX(v); } });
      txt(board, 333, 318, 14, '가변저항 0~' + P.RMAX + ' Ω (허용 전류 ' + P.RH_RATED + ' A)', { 'font-weight': 700 });
      if (!s.hideR) txt(board, 333, 340, 14, 'A–C 사이 ' + (s.x * P.RMAX).toFixed(1) + ' Ω · C–B 사이 ' + ((1 - s.x) * P.RMAX).toFixed(1) + ' Ω', { fill: '#16477f' });
      s.wires.forEach(function (w, i) {
        var p = wirePath(w[0], w[1]);
        S('path', { d: p.d, fill: 'none', stroke: w[0] === 'p+' || w[1] === 'p+' ? '#c8362f' : '#2b3a49', 'stroke-width': 5, 'stroke-linecap': 'round', 'pointer-events': 'none' }, board);
      });
      if (!s.locked) s.wires.forEach(function (w, i) {
        var p = wirePath(w[0], w[1]), d = S('g', { class: 'tap del', 'data-w': w.join(' ') }, board);
        S('circle', { cx: p.mid[0], cy: p.mid[1], r: 13, fill: '#fff', stroke: '#8a96a3', 'stroke-width': 1.5 }, d);
        txt(d, p.mid[0], p.mid[1] + 5, 15, '✕', { fill: '#7a2620' });
        d.addEventListener('click', function () { s.wires.splice(i, 1); changed(); });
      });
      P.TERM.forEach(function (t) {
        var p = POS[t], q = S('g', { class: 'tap term', 'data-t': t, tabindex: 0, role: 'button', 'aria-label': TNAME[t] }, board);
        if (s.sel === t) S('circle', { cx: p[0], cy: p[1], r: 21, fill: 'none', stroke: '#ffb300', 'stroke-width': 5 }, q);
        S('circle', { cx: p[0], cy: p[1], r: 12, fill: t === 'p+' ? '#d33a30' : t === 'p-' ? '#222' : '#c9a23a', stroke: '#fff', 'stroke-width': 2.5 }, q);
        S('circle', { cx: p[0], cy: p[1], r: 25, fill: 'transparent' }, q);
        if (t === 'A' || t === 'B' || t === 'C') txt(board, p[0] + (t === 'A' ? -30 : 30), p[1] + 7, 21, t, { 'font-weight': 800 });
        q.addEventListener('click', function () { term(t); });
        q.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); term(t); } });
      });
      if (s.on && r.short) txt(board, 320, 210, 34, '⚠️ 단락(합선)!', { fill: '#c8261d', 'font-weight': 800, stroke: '#fff', 'stroke-width': 8, 'paint-order': 'stroke' });
      if (s.marks) { var layer = S('g', {}, board); s.marks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 15 }, m[5])); }); }
    }
    function draw() {
      if (!r) r = P.solve(s);
      drawPanel(); drawBoard();
      onBtn.textContent = s.on ? '전원 끄기 (OUTPUT OFF)' : '전원 켜기 (OUTPUT ON)';
      [c1, c2, c4, c5].forEach(function (p) { p.buttons.forEach(function (b) { b.disabled = s.locked; }); });
      onBtn.disabled = s.locked;
    }
    function reset(o) {
      Object.assign(s, { vset: 0, ilim: 1, on: false, x: 1, wires: W.series.slice(), broken: false, sel: null, locked: false, damaged: false, marks: null, pmarks: null, hideR: false, justBurnt: false, watch: false, badOrder: '', prev: null }, o);
      s.wires = s.wires.map(function (w) { return w.slice(); });
      s.prev = { on: s.on, v: s.vset, n: s.wires.length };
      r = P.solve(s); draw();
    }
    function ui(o) { b1.hidden = !o.psu; b2.hidden = !o.board; }
    var KIND = { none: '가변저항이 아직 연결되지 않았습니다.', series: '가변저항을 <b>C와 한쪽 끝</b>으로 연결(저항 조절).', fixed: '<b>A와 B</b>에 연결: 저항이 항상 ' + P.RMAX + ' Ω으로, 슬라이더가 소용없습니다.', divider: '<b>분압기</b> 연결(세 단자 사용).', other: '세 단자의 연결을 확인하세요.' };
    function stateText() {
      if (s.on && r.short) return Lab.msg('bad', '⚠️ <b>단락!</b> 저항 없이 두 극이 이어졌습니다. 전류 제한값까지 전류가 흐릅니다. 바로 전원을 끄세요.');
      if (s.broken) return Lab.msg('bad', '전구가 <b>끊어졌습니다</b>. 정격 전압(6 V)을 크게 넘었습니다. 전원을 끄고 새 전구로 바꾸세요.');
      if (s.on && r.rhOver) return Lab.msg('bad', '가변저항에 ' + r.iRh.toFixed(2) + ' A가 흐릅니다. <b>허용 전류 초과</b>로 뜨거워집니다.');
      if (!s.on) return Lab.msg('', '전원 꺼짐 · 설정 ' + s.vset.toFixed(1) + ' V / 제한 ' + s.ilim.toFixed(2) + ' A · ' + KIND[P.kind(s.wires)]);
      if (r.mode === 'CC') return Lab.msg('warn', '<b>CC(정전류) 상태</b>: 전류가 제한값 ' + s.ilim.toFixed(2) + ' A에 걸려 전압이 ' + r.vout.toFixed(1) + ' V로 낮아졌습니다.');
      return Lab.msg('ok', 'CV(정전압) · 출력 ' + r.vout.toFixed(1) + ' V, ' + r.i.toFixed(2) + ' A · 전구 ' + r.vL.toFixed(1) + ' V, ' + r.iL.toFixed(2) + ' A');
    }
    /* 직렬 연결에서 회로에 들어간 가변저항 값 */
    function seriesR() {
      var t = P.solve({ vset: 1, ilim: 99, on: true, x: s.x, wires: s.wires, broken: false });
      return t.iL > 1e-6 ? 1 / t.iL - P.RL : Infinity;
    }
    function maxX() { var a = s.x; s.x = 0; var r0 = seriesR(); s.x = 1; var r1 = seriesR(); s.x = a; return r1 >= r0 ? 1 : 0; }

    /* ───── 배우기 ───── */
    self.lesson = function () {
      function step(o, u) { onState = null; env.status(''); ui(u || { psu: true, board: true }); reset(o); }
      function live(extra) { onState = function () { env.status(extra ? extra() : stateText()); }; onState(); }
      var list = [
        { title: '각 부분의 이름', body: '<p><b>직류 전원 장치</b>는 원하는 크기의 직류 전압을 내 주는 기구입니다.</p><ul><li><b>표시창</b>: 전압(V)·전류(A)</li><li><b>VOLTAGE</b>: 전압 조절</li><li><b>CURRENT</b>: 흐를 수 있는 전류의 <b>최댓값(제한)</b></li><li><b>CV / CC 표시등</b></li><li>단자: <b>+</b>(빨강), <b>−</b>(검정), GND(접지, 보통 쓰지 않음)</li></ul>',
          enter: function () { step({ wires: [], pmarks: [[24, 20, 394, 78, '표시창', { below: true, tx: 222 }], [434, 32, 108, 54, 'CV·CC 표시등', { below: true }], [60, 112, 112, 112, ''], [270, 112, 112, 112, ''], [448, 148, 164, 74, '출력 단자', { tx: 468 }]] }, { psu: true }); } },
        { title: '켜기 전 준비', body: '<ol><li>전원은 <b>끈 상태</b></li><li><b>전압은 0</b>(최소)으로</li><li>전류 제한은 회로에 알맞게</li></ol><p>지금 전압이 8 V로 남아 있습니다. <b>전압을 0.0 V, 전류 제한을 0.80 A</b>로 맞추세요. (전원이 꺼져 있을 때 표시창은 설정값을 보여 줍니다. 기구에 따라 단락해서 맞추는 방식도 있으니 설명서를 따릅니다.)</p>',
          enter: function () { step({ vset: 8, ilim: 2, wires: [] }, { psu: true }); live(function () { return s.vset === 0 && Math.abs(s.ilim - 0.8) < 0.001 ? Lab.msg('ok', '준비 완료!') : Lab.msg('', '설정 ' + s.vset.toFixed(1) + ' V / ' + s.ilim.toFixed(2) + ' A'); }); } },
        { title: '회로 연결', body: '<p>전원을 끈 채 연결합니다.</p><p><b>전원 + → A</b>, <b>C → 전구</b>, <b>전구 → 전원 −</b></p><p>빨간 도선은 +쪽에 씁니다. 단자 두 개를 차례로 누르세요.</p>',
          enter: function () { step({ wires: [], ilim: 0.8 }, { board: true }); live(function () { return P.isSeries(s) && P.kind(s.wires) === 'series' ? Lab.msg('ok', '전원–가변저항–전구가 직렬로 연결되었습니다.') : Lab.msg('', KIND[P.kind(s.wires)]); }); } },
        { title: '저항은 가장 크게', body: '<p>전원을 켜기 전에 가변저항을 <b>저항이 가장 큰 위치</b>에 둡니다. 처음에 전류가 적게 흘러 안전합니다.</p><p>A와 C를 쓰면 A–C 사이 코일만 회로에 들어갑니다. 슬라이더를 알맞은 쪽 끝으로 옮기세요.</p>',
          enter: function () { step({ x: 0.2, ilim: 0.8 }, { board: true }); live(function () { return s.x === maxX() ? Lab.msg('ok', '회로의 저항이 최대(' + P.RMAX + ' Ω)입니다.') : Lab.msg('', '지금 회로에 들어간 저항: ' + (s.x * P.RMAX).toFixed(1) + ' Ω'); }); } },
        { title: '켜고 전압 올리기', body: '<p><b>전원을 켠 다음</b> 전압 손잡이를 <b>천천히</b> 올려 6.0 V로 맞춥니다. 표시창의 전류와 전구의 밝기를 함께 봅니다.</p><p>그다음 슬라이더를 움직여 밝기를 바꿔 보세요.</p>',
          enter: function () { step({ ilim: 0.8 }); live(); } },
        { title: '전류 제한(CC)', body: '<p>전류 제한을 <b>0.30 A</b>로 두었습니다. 슬라이더를 저항이 작은 쪽으로 옮겨 보세요.</p><p>전류가 제한값에 닿으면 <b>CC 표시등</b>이 켜지고 장치가 전압을 스스로 낮춥니다. 회로를 보호하는 기능입니다.</p>',
          enter: function () { step({ vset: 6, ilim: 0.3, on: true, x: 0.8 }); live(); } },
        { title: '가변저항의 단자', body: '<p>가변저항에는 단자가 세 개 있습니다. 어느 두 개를 쓰느냐가 중요합니다.</p><div class="row" id="rhk"></div><p>두 연결에서 슬라이더를 움직여 전구 밝기를 비교하세요.</p>',
          enter: function () {
            step({ vset: 6, on: true, x: 0.5 }); live();
            var box = document.getElementById('rhk'), b = Lab.buttons(box, [['series', 'A–C 연결'], ['fixed', 'A–B 연결']], function (k) { b.set(k); s.wires = W[k].map(function (w) { return w.slice(); }); changed(); }, 'series');
          } },
        { title: '끝낼 때', body: '<ol><li><b>전압 손잡이를 0</b>으로 내린다.</li><li><b>전원을 끈다.</b></li><li>도선을 뺀다(전선을 당기지 말고 <b>플러그 몸통</b>을 잡고).</li></ol><p>순서대로 해 보세요.</p>',
          enter: function () { step({ vset: 6, on: true, x: 0.5 }); live(function () { return s.vset === 0 && !s.on && !s.wires.length ? Lab.msg('ok', '정리를 마쳤습니다.') : Lab.msg('', s.vset > 0 ? '① 전압을 0으로' : s.on ? '② 전원을 끄세요' : '③ 도선을 빼세요'); }); } }
      ];
      if (high) list.splice(7, 0, { title: '분압기로 쓰기', body: '<p>세 단자를 모두 쓰면 <b>분압기</b>가 됩니다. 코일 양 끝(A, B)을 전원에, 전구를 <b>C와 B</b> 사이에 연결합니다.</p><p>슬라이더로 전구 전압을 <b>0 V부터 전원 전압까지</b> 바꿀 수 있습니다. 직렬 연결에서는 전압을 0으로 만들 수 없습니다.</p><p>전구가 코일의 C–B 부분과 병렬이어서 전압이 슬라이더 위치에 정비례하지는 않습니다.</p>',
        enter: function () { step({ vset: 6, on: true, x: 0.5, wires: W.divider }); live(); } });
      return list;
    };

    /* ───── 해 보기 ───── */
    self.tryit = function () {
      var goal = { type: 'series', val: 0.3 };
      var goals = high ? [['series', '직렬: 전구 전류 0.30 A'], ['divider', '분압: 전구 전압 3.0 V']] : [['series', '전구 전류 0.30 A'], ['cc', '전류 제한 0.40 A로 CC 상태 만들기']];
      return {
        help: '<p>목표를 고르고 <b>연결 → 설정 → 전원 켜기 → 조절</b> 순서로 해 보세요. 다 되면 「확인」을 누릅니다.</p><div id="try-goal" class="row"></div>',
        start: function () {
          ui({ psu: true, board: true }); reset({ wires: [], x: 0.4, vset: 3 });
          var box = document.getElementById('try-goal'), b = Lab.buttons(box, goals, function (k) { goal.type = k; b.set(k); if (self.onChange) self.onChange(); }, 'series');
          onState = function () { env.status(stateText()); }; onState();
        },
        fields: [],
        check: function () {
          var res = judge(goal.type === 'series' ? { kind: 'series', i: 0.3 } : goal.type === 'divider' ? { kind: 'divider', v: 3 } : { kind: 'cc', i: 0.4 });
          return { ok: res.ok, msg: res.msg };
        },
        solution: function () {
          return goal.type === 'series' ? 'C와 한쪽 끝을 써서 직렬 연결 → 전압 6.0 V → 슬라이더로 가변저항 10 Ω (6 V ÷ (10 + 10) Ω = 0.30 A)'
            : goal.type === 'divider' ? '분압 연결(A–B를 전원에, 전구를 C–B에) → 전압 6.0 V → 전구 전압이 3.0 V가 되도록 슬라이더 조절'
              : '직렬 연결 → 전류 제한 0.40 A → 전압 6.0 V → 저항을 줄여 CC 표시등 켜기';
        }
      };
    };
    function judge(t) {
      var no = function (m) { return { ok: false, msg: m }; };
      if (s.broken) return no('전구가 끊어졌습니다. 새 전구로 바꾸고 전압을 천천히 올리세요.');
      if (!s.on) return no('전원을 켠 상태에서 확인하세요.');
      if (r.short) return no('단락 상태입니다.');
      var k = P.kind(s.wires);
      if (t.kind === 'divider') {
        if (k !== 'divider') return no('분압 연결이 아닙니다. A·B를 전원에, 전구를 C와 한쪽 끝 사이에 연결하세요.');
        if (Math.abs(r.vL - t.v) > 0.15) return no('전구 전압이 ' + r.vL.toFixed(2) + ' V 입니다. 목표 ' + t.v.toFixed(1) + ' V.');
      } else {
        if (k !== 'series' || !P.isSeries(s)) return no('가변저항의 C와 한쪽 끝을 써서 전구와 직렬로 연결하세요.');
        if (t.kind === 'cc') {
          if (Math.abs(s.ilim - t.i) > 0.001) return no('전류 제한을 ' + t.i.toFixed(2) + ' A로 설정하세요.');
          if (r.mode !== 'CC') return no('아직 CV 상태입니다. 전압을 올리거나 저항을 줄이세요.');
        } else if (Math.abs(r.iL - t.i) > 0.012) return no('전구 전류가 ' + r.iL.toFixed(2) + ' A 입니다. 목표 ' + t.i.toFixed(2) + ' A.');
        if (t.kind === 'series' && t.v6 && (Math.abs(s.vset - 6) > 0.05 || r.mode !== 'CV')) return no('전원은 6.0 V, CV 상태여야 합니다.');
      }
      return { ok: true, msg: '목표를 이뤘습니다! 전구 ' + r.vL.toFixed(2) + ' V, ' + r.iL.toFixed(2) + ' A' };
    }
    function dividerX(v) {
      var lo = 0, hi = 1;
      for (var i = 0; i < 40; i++) { var m = (lo + hi) / 2, t = P.solve({ vset: 6, ilim: 2, on: true, x: m, wires: W.divider, broken: false }); if (t.vL > v) lo = m; else hi = m; }
      return Math.round((lo + hi) / 2 * 100) / 100;
    }

    /* ───── 도전하기 ───── */
    function easyPool() {
      var frac = Lab.shuffle([0.2, 0.3, 0.4, 0.6, 0.7, 0.8])[0];
      var show = function (o) { reset(Object.assign({ locked: true, hideR: true, vset: 6, x: 0.5 }, o)); };
      var pool = [
        function () { show({ x: 0.4 }); return Lab.choiceQ({ prompt: '<p>그림처럼 <b>A와 C</b>로 연결했습니다. 슬라이더를 <b>B쪽으로</b> 옮기면 전구는?</p>', options: [['dim', '어두워진다'], ['bright', '밝아진다'], ['same', '변화 없다']], answer: 'dim', why: 'A–C 사이 코일이 길어져 저항이 커지고 전류가 줄어듭니다.' }); },
        function () { show({ wires: W.fixed }); return Lab.choiceQ({ prompt: '<p>그림처럼 <b>A와 B</b>로 연결했습니다. 슬라이더를 움직이면 전구는?</p>', options: [['dim', '점점 어두워진다'], ['bright', '점점 밝아진다'], ['same', '변화 없다']], answer: 'same', why: '전류가 코일 전체(' + P.RMAX + ' Ω)를 지나므로 슬라이더와 관계없습니다.' }); },
        function () { show({ x: 0.5, vset: 0 }); return Lab.choiceQ({ prompt: '<p>A와 C로 연결한 회로에서 전원을 <b>켜기 전</b> 슬라이더는 어디에 두어야 할까요?</p>', options: [['A', 'A쪽 끝'], ['M', '가운데'], ['B', 'B쪽 끝']], answer: 'B', why: 'B쪽 끝에서 A–C 저항이 최대여서 처음 전류가 가장 작습니다.' }); },
        function () { show({ x: frac }); return Lab.numberQ({ prompt: '<p>전체 ' + P.RMAX + ' Ω 가변저항의 슬라이더가 <b>A에서 ' + frac * 100 + '%</b> 위치에 있습니다. A와 C로 연결하면 회로에 들어가는 저항은?</p>', label: '저항', unit: 'Ω', answer: Math.round(frac * P.RMAX * 10) / 10, why: P.RMAX + ' Ω × ' + frac + ' = <b>' + (frac * P.RMAX).toFixed(0) + ' Ω</b>', wrongs: [[Math.round((1 - frac) * P.RMAX * 10) / 10, '그것은 C–B 사이의 저항입니다.']] }); },
        function () { show({ vset: 6, ilim: 0.2, x: 0, on: true }); return Lab.choiceQ({ prompt: '<p>전원 장치에 <b>CC 표시등</b>이 켜졌습니다. 무슨 뜻일까요?</p>', options: [['limit', '전류가 제한값에 걸려 전압이 낮아졌다'], ['over', '전압이 최댓값이 되었다'], ['off', '출력이 끊어졌다']], answer: 'limit', why: 'CC(Constant Current)는 전류를 제한값으로 유지하는 상태입니다.' }); },
        function () { show({ vset: 0 }); return Lab.choiceQ({ prompt: '<p>실험을 끝낼 때 <b>가장 먼저</b> 할 일은?</p>', options: [['v0', '전압을 0으로 내린다'], ['pull', '도선을 먼저 뺀다'], ['plug', '콘센트를 먼저 뽑는다']], answer: 'v0', why: '전압을 0으로 → 전원 끄기 → 도선 분리 순서입니다.' }); },
        function () { show({ vset: 6, ilim: 2, x: 0.4 }); return Lab.numberQ({ prompt: '<p>전원 6 V, 가변저항 20 Ω, 전구 10 Ω이 직렬입니다. 전류는?</p>', label: '전류', unit: 'A', answer: 0.2, tol: 0.005, why: 'I = 6 V ÷ (20 + 10) Ω = <b>0.20 A</b>', wrongs: [[0.3, '가변저항만 넣었습니다. 전구의 저항도 더하세요.'], [0.6, '전구의 저항만 넣었습니다.']] }); }
      ];
      return high ? [pool[6]].concat(Lab.shuffle(pool.slice(0, 6))) : Lab.shuffle(pool.slice(0, 6));
    }
    var pool = null;
    /* 조작형 문제: goal() → {ok,msg}, auto() 가 정답 상태를 만든다 */
    function act(prompt, init, goal, auto, why) {
      reset(init);
      return {
        prompt: prompt, fields: [], answer: {},
        check: function () {
          var g = goal();
          if (g.ok && s.damaged) return { ok: false, msg: '목표는 이뤘지만 도중에 <b>전구가 끊어지거나 과전류·단락</b>이 있었습니다.' };
          return g;
        },
        solution: function () { auto(); return why; },
        retry: function () { reset(init); changed(); }
      };
    }
    function setState(o) { Object.assign(s, o, { damaged: false, broken: false, sel: null, watch: false }); if (o.wires) s.wires = o.wires.map(function (w) { return w.slice(); }); changed(); s.damaged = false; }
    self.question = function (i) {
      var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
      onState = function () { env.status(env.diff === 'easy' ? '' : stateText()); };
      ui({ psu: true, board: true });
      var q;
      if (env.diff === 'easy') { if (i === 0 || !pool) pool = easyPool(); q = pool[i](); env.status(''); return q; }
      if (env.diff === 'normal') {
        if (i === 0) q = act('<p>실험 전입니다. 전원을 켜기 전의 <b>안전한 상태</b>를 만드세요. (가변저항 포함)</p>', { vset: 11, x: 0 },
          function () { var bad = s.on ? '전원은 꺼 둡니다.' : s.vset > 0.01 ? '전압 설정을 확인하세요.' : s.x !== 1 ? '가변저항의 저항이 가장 큰 위치인지 확인하세요.' : ''; return { ok: !bad, msg: bad || '정답! 전원 OFF · 전압 0 · 저항 최대' }; },
          function () { setState({ on: false, vset: 0, x: 1 }); }, '전원 <b>OFF</b>, 전압 <b>0 V</b>, 슬라이더는 <b>B쪽 끝</b>(저항 최대)');
        else if (i === 1) {
          var lim = pick([0.5, 0.7, 0.9, 1.2]);
          q = act('<p>회로를 보호하도록 <b>전류 제한을 ' + lim.toFixed(2) + ' A</b>로 설정하세요. 전원은 끈 상태로 둡니다.</p>', { ilim: 2 },
            function () { var ok = !s.on && Math.abs(s.ilim - lim) < 0.001; return { ok: ok, msg: ok ? '정답!' : s.on ? '전원을 끈 상태에서 설정하세요.' : 'CURRENT 손잡이를 확인하세요.' }; },
            function () { setState({ on: false, ilim: lim }); }, 'CURRENT 손잡이로 <b>' + lim.toFixed(2) + ' A</b>');
        } else if (i === 2) {
          var cur = pick([0.15, 0.2, 0.25, 0.4]), rr = Math.round((6 / cur - P.RL) * 10) / 10;
          q = act('<p><b>전원 6.0 V</b>로 켜고, 가변저항을 조절해 전구 전류를 <b>' + cur.toFixed(2) + ' A</b>로 맞추세요.</p>', { ilim: 1, x: 1 },
            function () { return judge({ kind: 'series', i: cur, v6: true }); },
            function () { setState({ on: true, vset: 6, ilim: 1, x: rr / P.RMAX, wires: W.series }); }, '가변저항 = 6 V ÷ ' + cur.toFixed(2) + ' A − 10 Ω = <b>' + rr + ' Ω</b>');
        } else if (i === 3) {
          var V = pick([9, 12]), I = pick([0.2, 0.3]), R = pick([5, 10]), real = Math.min(I, V / (R + P.RL));
          reset({ locked: true, hideR: true, vset: V, ilim: I, x: R / P.RMAX });
          q = Lab.numberQ({ prompt: '<p>설정 ' + V + ' V, 전류 제한 ' + I.toFixed(2) + ' A. 가변저항 ' + R + ' Ω과 전구 10 Ω이 직렬입니다. 전원을 켜면 <b>전원의 출력 전압</b>은 몇 V일까요?</p>', label: '출력 전압', unit: 'V', answer: Math.round(real * (R + P.RL) * 10) / 10, tol: 0.05, why: '제한이 없다면 ' + (V / (R + P.RL)).toFixed(2) + ' A → 제한 ' + I + ' A에 걸립니다(CC). 출력 전압 = ' + I + ' A × ' + (R + P.RL) + ' Ω = <b>' + (real * (R + P.RL)).toFixed(1) + ' V</b>', wrongs: [[V, '전류가 제한값을 넘는지 먼저 확인하세요.']], hint: '먼저 V ÷ R(전체)로 전류를 구해 제한값과 비교하세요.' });
        } else q = act('<p>실험이 끝났습니다. <b>올바른 순서</b>로 정리하세요. (전압 → 전원 → 도선)</p>', { vset: 6, on: true, x: 0.5, watch: true },
          function () { var bad = s.badOrder ? s.badOrder : s.vset > 0.01 ? '전압 손잡이를 확인하세요.' : s.on ? '전원이 켜져 있습니다.' : s.wires.length ? '도선이 남아 있습니다.' : ''; return { ok: !bad, msg: bad || '깔끔하게 정리했습니다!' }; },
          function () { setState({ vset: 0, on: false, wires: [] }); }, '전압 0 → 전원 끄기 → 도선 분리');
        return q;
      }
      // 어려움: 도선 없이 시작
      var empty = { wires: [], vset: 0, ilim: 2, x: 0.5 };
      if (high && i % 2 === 1) {
        var tv = [2, 3, 4][(i - 1) / 2 % 3 | 0];
        return act('<p>도선을 직접 연결해 <b>분압기</b>를 만들고, 전원 6.0 V에서 전구 전압을 <b>' + tv.toFixed(1) + ' V</b>로 맞추세요.</p>', empty,
          function () { var g = judge({ kind: 'divider', v: tv }); if (g.ok && Math.abs(s.vset - 6) > 0.05) return { ok: false, msg: '전원은 6.0 V 입니다.' }; return g; },
          function () { setState({ wires: W.divider, vset: 6, on: true, x: dividerX(tv) }); }, 'A–B를 전원에, 전구를 C–B에 연결하고 슬라이더를 조절합니다.');
      }
      if (i === 4 || (!high && i === 2)) {
        var lm = pick([0.2, 0.3, 0.4]);
        return act('<p>직렬 회로를 연결하고, 전류 제한 <b>' + lm.toFixed(2) + ' A</b>에서 <b>CC 상태</b>가 되게 하세요.</p>', empty,
          function () { return judge({ kind: 'cc', i: lm }); },
          function () { setState({ wires: W.series, ilim: lm, vset: 6, x: 0, on: true }); }, '전류 제한 ' + lm.toFixed(2) + ' A → 전압 6 V → 저항을 줄이면 CC');
      }
      var c = pick([0.15, 0.2, 0.25, 0.3, 0.4]), rv = Math.round((6 / c - P.RL) * 10) / 10;
      return act('<p>도선을 직접 연결해 가변저항과 전구를 직렬로 만들고, 전원 6.0 V에서 전구 전류를 <b>' + c.toFixed(2) + ' A</b>로 맞추세요. 전구가 끊어지거나 단락되면 안 됩니다.</p>', empty,
        function () { return judge({ kind: 'series', i: c, v6: true }); },
        function () { setState({ wires: W.series, vset: 6, ilim: 1, x: rv / P.RMAX, on: true }); }, '전원+ → A, C → 전구 → 전원−. 가변저항 <b>' + rv + ' Ω</b>');
    };
    r = P.solve(s); draw();
    return self;
  }

  Lab.register({
    id: 'power', name: '직류 전원 장치·가변저항', icon: '🔌',
    spec: function () { return '직류 0~' + P.VMAX + ' V, 전류 제한 0~' + P.IMAX + ' A · 미끄럼 가변저항 ' + P.RMAX + ' Ω · 전구 6 V(10 Ω으로 가정) (학교 기구의 규격은 다를 수 있음)'; },
    levels: function (level) { return { easy: '연결과 조작 원리 확인', normal: '설정·조절·정리하기', hard: level === 'high' ? '직접 연결(직렬·분압·CC)' : '직접 연결해서 목표 맞추기' }; },
    create: create
  });
})();

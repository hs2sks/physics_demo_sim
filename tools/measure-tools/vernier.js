/* 버니어 캘리퍼스. 좌표 단위 = mm. 고정 턱 안쪽 면·어미자 0 = x 0, 아들자 0 = x (간격 + 영점 오차) */
(function () {
  'use strict';
  var L = window.LabLogic, S = Lab.svg, END = 135, MAX = 100;
  var TYPES = { outer: '바깥지름', inner: '안지름', depth: '깊이' };
  function divOf(level) { return level === 'mid' ? 10 : 20; }

  function create(stage, env) {
    var n = divOf(env.level), sp = L.vernier.spec(n), lc = sp.lc, D = sp.digits;
    var s = { d: 12, zero: 0, obj: null, lock: false, zoom: 1, pan: 0, mark: false, canDrag: true, marks: null, showObj: true };
    var self = { onChange: null }, onState = null;
    var fmt = function (v) { return L.fix(v, D); };

    var b1 = Lab.el('div', { class: 'box' }, stage);
    Lab.el('h3', { text: '전체 모습 — 아들자(움직이는 부분)를 좌우로 끌어 보세요' }, b1);
    var over = S('svg', { class: 'draw', viewBox: '-20 -44 218 104', id: 'overview' }, b1);
    var ctrl = Lab.el('div', { class: 'row' }, b1);
    var b2 = Lab.el('div', { class: 'box' }, stage);
    Lab.el('h3', { text: '눈금 확대 — 옆으로 끌면 다른 눈금이 보입니다' }, b2);
    var lens = S('svg', { class: 'draw', viewBox: '0 0 1000 440', id: 'lens' }, b2);
    var zr = Lab.el('div', { class: 'row' }, b2);

    var step = function (dv) { return Lab.el('button', { type: 'button', text: (dv > 0 ? '+' : '−') + L.fix(Math.abs(dv), Math.abs(dv) < 1 ? D : 0), 'data-step': dv, on: function () { move(s.d + dv); } }, ctrl); };
    Lab.el('span', { class: 'lab', text: '미세 이동(mm)' }, ctrl);
    var nudges = [step(-1), step(-lc), step(lc), step(1)];
    var lockBtn = Lab.el('button', { type: 'button', id: 'lock', text: '🔓 고정 나사', on: function () { s.lock = !s.lock; draw(); } }, ctrl);
    var zeroBtn = Lab.el('button', { type: 'button', id: 'zero', text: '영점 확인(물체 빼고 닫기)', on: function () { s.showObj = !s.showObj; s.lock = false; if (!s.showObj) { s.saved = s.d; s.d = 0; } else s.d = s.saved; s.pan = 0; changed(); } }, ctrl);

    Lab.el('span', { class: 'lab', text: '확대' }, zr);
    var zb = Lab.buttons(zr, [['1', '×1'], ['2', '×2'], ['4', '×4']], function (k) { s.zoom = +k; s.pan = 0; zb.set(k); draw(); }, '1');
    Lab.el('button', { type: 'button', text: '아들자 0 보기', id: 'to0', on: function () { s.pan = -(sp.len / 2) + 9.5 / s.zoom; draw(); } }, zr);
    var markBtn = Lab.el('button', { type: 'button', id: 'mark', text: '일치 눈금 표시', on: function () { s.mark = !s.mark; draw(); } }, zr);

    function range() {
      if (!s.showObj) return [0, 0];          // 영점 확인: 닫은 상태로 둔다
      if (!s.obj) return [0, MAX];
      return s.obj.type === 'outer' ? [s.obj.size, MAX] : [s.obj.type === 'inner' ? 6 : 0, s.obj.size];
    }
    function move(v) {
      if (s.lock || !s.canDrag) return;
      var r = range(), nv = Math.min(r[1], Math.max(r[0], L.round(v, lc)));
      if (Math.abs(nv - s.d) < 1e-9) return;
      s.d = nv; s.pan = 0; changed();
    }
    function changed() { draw(); if (self.onChange) self.onChange(); if (onState) onState(); }
    function touching() { return !!s.obj && s.showObj && Math.abs(s.d - s.obj.size) < 1e-6; }

    function line(g, x1, y1, x2, y2, w, c) { return S('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: c || '#16202b', 'stroke-width': w }, g); }
    function scales(g) {
      for (var m = 0; m <= END - 3; m++) {
        line(g, m, 16, m, 16 - (m % 10 === 0 ? 6.4 : m % 5 === 0 ? 5 : 3.4), 0.18);
        if (m % 10 === 0) S('text', { x: m, y: 7.6, 'font-size': 3.2, 'text-anchor': 'middle', fill: '#16202b', 'font-weight': 700, text: m }, g);
      }
    }
    function vernierTicks(g) {
      var v = s.d + s.zero;
      for (var i = 0; i <= n; i++) {
        var x = L.vernier.tick(v, n, i), per = n / 10;
        line(g, x, 16, x, 16 + (i % (5 * per) === 0 ? 5.4 : i % per === 0 ? 4.4 : 3), 0.18);
      }
    }
    /* 확대경: 가로 1000 × 세로 440 고정, 가로 배율만 확대에 따라 바뀐다 */
    function drawLens() {
      Lab.clear(lens);
      var v = s.d + s.zero, w = (sp.len + 8) / s.zoom, x0 = v + sp.len / 2 + s.pan - w / 2, k = 1000 / w, Y = 240;
      var X = function (mm) { return (mm - x0) * k; };
      var near = L.vernier.readFromTicks(v, n).index, per = n / 10;
      S('rect', { x: 0, y: 0, width: 1000, height: Y, fill: '#e8edf3' }, lens);
      if (X(-14) > 0) S('rect', { x: 0, y: 0, width: X(-14), height: Y, fill: '#fff' }, lens);
      S('rect', { x: 0, y: Y, width: 1000, height: 200, fill: '#fff' }, lens);
      S('rect', { x: X(v - 1.5), y: Y, width: (sp.len + 6) * k, height: 200, fill: '#cbd9ea' }, lens);
      line(lens, 0, Y, 1000, Y, 2.5, '#45566a');
      for (var m = Math.max(0, Math.floor(x0) - 1); m <= Math.min(END - 3, Math.ceil(x0 + w) + 1); m++) {
        var h = m % 10 === 0 ? 150 : m % 5 === 0 ? 120 : 90;
        line(lens, X(m), Y, X(m), Y - h, 2.4);
        if (m % 10 === 0) S('text', { x: X(m), y: 70, 'font-size': 52, 'text-anchor': 'middle', fill: '#16202b', 'font-weight': 700, text: m }, lens);
        else if (m % 5 === 0 || s.zoom >= 4) S('text', { x: X(m), y: Y - h - 14, 'font-size': 30, 'text-anchor': 'middle', fill: '#6b7785', text: m }, lens);
      }
      for (var i = 0; i <= n; i++) {
        var x = L.vernier.tick(v, n, i), major = i % per === 0, hv = major ? (i % (5 * per) === 0 ? 125 : 105) : 70;
        var hit = s.mark && (i === near || (near === 0 && i === n)), col = hit ? '#d6231a' : '#16202b';
        line(lens, X(x), Y, X(x), Y + hv, hit ? 4.5 : 2.4, col).setAttribute('class', 'vt');
        if (hit) line(lens, X(Math.round(x)), Y, X(Math.round(x)), Y - 90, 4.5, col);
        if (major) S('text', { x: X(x), y: Y + 158, 'font-size': 30, 'text-anchor': 'middle', fill: col, text: i / per }, lens);
      }
      S('text', { x: Math.min(990, X(v + sp.len) + 28), y: Y + 190, 'font-size': 24, fill: '#52606d', text: '(×' + fmt(lc) + ' mm)' }, lens);
      var catcher = S('rect', { x: 0, y: 0, width: 1000, height: 440, fill: 'transparent' }, lens);
      Lab.drag(lens, catcher, { start: function () { s.p0 = s.pan; s.k0 = k; }, move: function (dx) { s.pan = Math.max(-sp.len, Math.min(sp.len, s.p0 - dx / s.k0)); drawLens(); } });
    }
    function poly(g, pts, fill, stroke) { return S('polygon', { points: pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' '), fill: fill, stroke: stroke || '#56626f', 'stroke-width': 0.4 }, g); }

    function draw() {
      Lab.clear(over);
      var d = s.d, v = d + s.zero, o = s.showObj ? s.obj : null;
      // 물체(턱 뒤)
      if (o && o.type === 'depth') {
        S('rect', { x: END, y: -8, width: o.size + 9, height: 34, rx: 2, fill: '#e8b562', stroke: '#9a6a1f', 'stroke-width': 0.5, id: 'object' }, over);
        S('rect', { x: END, y: 4.5, width: o.size, height: 7, fill: '#fff', stroke: '#9a6a1f', 'stroke-width': 0.4 }, over);
      }
      // 어미자 몸체와 고정 턱
      S('rect', { x: -14, y: 0, width: END + 14, height: 16, fill: '#dde3ea', stroke: '#56626f', 'stroke-width': 0.5 }, over);
      poly(over, [[-14, 16], [0, 16], [0, 46], [-5, 46], [-14, 30]], '#c5ced9');
      poly(over, [[0, 0], [0, -30], [1, -30], [4, -6], [4, 0]], '#c5ced9');
      // 깊이 막대
      if (d > 0) S('rect', { x: END, y: 6.8, width: d, height: 2.4, fill: '#9aa8b6', stroke: '#56626f', 'stroke-width': 0.25 }, over);
      scales(over);
      // 움직이는 부분
      var g = S('g', { id: 'slider' }, over);
      S('rect', { x: d - 3, y: -4, width: sp.len + 12, height: 4, fill: '#8fa6c0', stroke: '#45566a', 'stroke-width': 0.4 }, g);
      S('rect', { x: d - 1.5, y: 16, width: sp.len + 10.5, height: 12, fill: '#b9cbe0', 'fill-opacity': 0.96, stroke: '#45566a', 'stroke-width': 0.4 }, g);
      poly(g, [[d, 28], [d + 12, 28], [d + 12, 30], [d + 5, 46], [d, 46]], '#8fa6c0', '#45566a');
      poly(g, [[d, -4], [d, -30], [d - 1, -30], [d - 4, -9], [d - 4, -4]], '#8fa6c0', '#45566a');
      S('circle', { cx: d + sp.len / 2 + 4, cy: -7, r: 3.2, fill: s.lock ? '#c8362f' : '#6f8197' }, g);
      S('circle', { cx: d + sp.len + 3, cy: 30, r: 3.5, fill: '#6f8197' }, g);
      vernierTicks(g);
      S('rect', { x: d - 6, y: -12, width: sp.len + 18, height: 60, fill: 'transparent' }, g);
      Lab.drag(over, g, { start: function () { s.d0 = s.d; }, move: function (dx) { move(s.d0 + dx); } });
      if (o && o.type === 'outer') {
        S('rect', { x: 0, y: 32, width: o.size, height: 12, rx: 1.2, fill: '#e8b562', stroke: '#9a6a1f', 'stroke-width': 0.5, id: 'object', 'pointer-events': 'none' }, over);
      }
      if (o && o.type === 'inner') {
        S('rect', { x: -3.5, y: -27, width: 3.5, height: 15, fill: '#e8b562', stroke: '#9a6a1f', 'stroke-width': 0.5, id: 'object' }, over);
        S('rect', { x: o.size, y: -27, width: 3.5, height: 15, fill: '#e8b562', stroke: '#9a6a1f', 'stroke-width': 0.5 }, over);
        line(over, 0, -27, o.size, -27, 0.4, '#9a6a1f'); line(over, 0, -12, o.size, -12, 0.4, '#9a6a1f');
      }
      drawLens();
      if (s.marks) { var layer = S('g', {}, over); s.marks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], m[5]); }); }
      lockBtn.textContent = s.lock ? '🔒 고정됨' : '🔓 고정 나사'; lockBtn.classList.toggle('on', s.lock);
      markBtn.classList.toggle('on', s.mark);
      nudges.forEach(function (b) { b.disabled = s.lock || !s.canDrag; });
      zeroBtn.textContent = s.showObj ? '영점 확인(물체 빼고 닫기)' : '물체 다시 끼우기';
    }
    function randomObj(type) {
      var lo = { outer: 6, inner: 10, depth: 6 }[type], hi = { outer: 58, inner: 48, depth: 44 }[type];
      return { type: type, size: L.round(lo + L.randInt(0, Math.round((hi - lo) * n)) * lc, lc) };
    }
    function readSolution(zero) {
      var v = s.d + zero, r = L.vernier.readFromTicks(v, n);
      var txt = '어미자 <b>' + r.main + ' mm</b> + 아들자 <b>' + fmt(r.index * lc) + ' mm</b> = <b>' + fmt(r.value) + ' mm</b>';
      if (Math.abs(zero) > 1e-9) txt += '<br>영점 오차 <b>' + (zero > 0 ? '+' : '') + fmt(zero) + ' mm</b> → 참값 = ' + fmt(r.value) + ' − (' + fmt(zero) + ') = <b>' + fmt(r.value - zero) + ' mm</b>';
      return txt;
    }
    var WHY = {
      zeroMissed: '눈금에 보이는 값을 그대로 적었습니다. <b>영점 오차를 빼야</b> 합니다. 「영점 확인」으로 닫았을 때의 눈금을 보세요.',
      zeroSign: '영점 오차의 <b>부호가 반대</b>입니다. 참값 = 읽은 값 − 영점 오차 (아들자 0이 오른쪽이면 +, 왼쪽이면 −).',
      unitCm: '<b>단위</b>를 확인하세요. cm가 아니라 mm로 적습니다.',
      mainOff: '<b>어미자</b>를 다시 보세요. 아들자의 0 눈금 <b>바로 왼쪽</b>에 있는 어미자 눈금을 읽습니다.',
      lcWrong: '아들자 <b>한 칸의 값</b>을 확인하세요. 이 기구는 한 칸이 ' + fmt(lc) + ' mm이고, 아들자에 적힌 숫자 1은 0.1 mm입니다.',
      lineOff: '<b>일치하는 아들자 눈금</b>을 다시 찾으세요. 확대(×2, ×4)해서 위아래 선이 한 줄로 이어지는 곳을 고릅니다.',
      other: '① 아들자 0의 왼쪽 어미자 눈금 → ② 일치하는 아들자 눈금 → ③ 더하기 순서로 다시 읽어 보세요.'
    };

    /* ───── 배우기 ───── */
    self.lesson = function () {
      function set(o) {
        s.obj = o.obj || null; s.showObj = true; s.zero = o.zero || 0; s.d = o.d; s.marks = o.marks || null; s.mark = !!o.mark; s.lock = false; s.pan = o.pan || 0; s.zoom = o.zoom || 1; s.canDrag = true; zb.set(s.zoom); zeroBtn.hidden = !o.zeroBtn; env.status(''); onState = null; draw();
      }
      var ex = env.level === 'mid' ? 23.6 : 23.65, exInfo = L.vernier.readFromTicks(ex, n);
      var steps = [
        { title: '각 부분의 이름', body: '<p><b>어미자</b>는 고정된 긴 자, <b>아들자</b>는 그 위를 움직이는 짧은 자입니다.</p><ul><li>아래 큰 턱: <b>바깥지름</b></li><li>위의 작은 턱: <b>안지름</b></li><li>오른쪽 끝의 가는 막대: <b>깊이</b></li><li>고정 나사: 아들자가 움직이지 않게 고정</li></ul><p>아들자를 끌어 세 부분이 함께 움직이는 것을 확인하세요.</p>',
          enter: function () { set({ d: 30, marks: [[2, 0.5, 26, 8, '어미자'], [29, 16.5, sp.len + 4, 9, '아들자', { below: true, tx: 46, anchor: 'start' }], [-15, 31, 13, 16, '바깥지름 턱', { below: true, tx: -18, anchor: 'start' }], [-2, -32, 9, 24, '안지름 턱'], [END - 2, 3, 36, 10, '깊이 막대'], [29.5 + sp.len / 2, -11.5, 9, 9, '고정 나사', { tx: 40 + sp.len / 2, anchor: 'start' }]] }); } },
        { title: '영점 확인', body: '<p>재기 전에 턱을 완전히 닫고, <b>어미자의 0</b>과 <b>아들자의 0</b>이 일직선인지 확인합니다.</p>' + (env.level === 'high' ? '<p>어긋나 있으면 그만큼이 <b>영점 오차</b>입니다. 지금은 아들자 0이 0.15 mm 오른쪽에 있습니다(+0.15 mm).<br><b>참값 = 읽은 값 − 영점 오차</b></p>' : '<p>지금은 두 0이 잘 맞습니다.</p>'),
          enter: function () { set({ d: 0, zero: env.level === 'high' ? 0.15 : 0, zoom: 2, pan: -sp.len / 2 + 3, mark: env.level === 'high' }); } },
        { title: '바깥지름 재기', body: '<p>물체를 아래 턱 사이에 넣고 아들자를 <b>왼쪽으로 밀어</b> 가볍게 닿게 합니다. 세게 누르지 않습니다.</p><p>닿은 뒤 고정 나사를 조이면 값이 바뀌지 않습니다.</p>',
          enter: function () { set({ d: 45, obj: { type: 'outer', size: 28.4 } }); onState = function () { env.status(touching() ? Lab.msg('ok', '턱이 물체에 닿았습니다. 이제 고정 나사를 눌러 보세요.') : Lab.msg('', '아들자를 왼쪽으로 끌어 보세요.')); }; onState(); } },
        { title: '안지름 재기', body: '<p>위의 작은 턱을 관 <b>안쪽</b>에 넣고, 아들자를 <b>오른쪽으로 벌려</b> 안쪽 벽에 닿게 합니다.</p>',
          enter: function () { set({ d: 12, obj: { type: 'inner', size: 31.2 } }); onState = function () { env.status(touching() ? Lab.msg('ok', '두 턱이 안쪽 벽에 닿았습니다.') : Lab.msg('', '아들자를 오른쪽으로 끌어 보세요.')); }; onState(); } },
        { title: '깊이 재기', body: '<p>어미자의 끝을 구멍 입구에 대고, 아들자를 밀어 <b>깊이 막대</b>가 바닥에 닿게 합니다. 기구는 기울이지 않고 똑바로 세웁니다.</p>',
          enter: function () { set({ d: 5, obj: { type: 'depth', size: 33.6 } }); onState = function () { env.status(touching() ? Lab.msg('ok', '깊이 막대가 바닥에 닿았습니다.') : Lab.msg('', '아들자를 오른쪽으로 끌어 보세요.')); }; onState(); } },
        { title: '눈금 읽기 ① 어미자', body: '<p><b>아들자의 0 눈금 바로 왼쪽</b>에 있는 어미자 눈금을 읽습니다.</p><p>여기서는 <b>' + exInfo.main + ' mm</b>입니다. (0에 가장 가까운 눈금이 아니라 <b>왼쪽</b> 눈금!)</p>',
          enter: function () { set({ d: ex, zoom: 2, pan: -sp.len / 2 + 3.5, marks: null }); } },
        { title: '눈금 읽기 ② 아들자', body: '<p>어미자 눈금과 <b>한 줄로 일치하는</b> 아들자 눈금(빨간색)을 찾습니다.</p><p>아들자 한 칸 = <b>' + fmt(lc) + ' mm</b> (아들자 ' + n + '칸 = 어미자 ' + sp.len + ' mm). 일치한 곳은 <b>' + fmt(exInfo.index * lc) + ' mm</b>입니다.</p>',
          enter: function () { set({ d: ex, mark: true }); } },
        { title: '두 값을 더하기', body: '<p>' + exInfo.main + ' mm + ' + fmt(exInfo.index * lc) + ' mm = <b>' + fmt(ex) + ' mm</b></p><p>단위(mm)까지 적습니다.</p>' + (env.level === 'high' ? '<p>이 기구로는 ' + fmt(lc) + ' mm 간격까지 잴 수 있으므로 소수 둘째 자리까지 적습니다. 영점 오차가 있으면 마지막에 뺍니다.</p>' : ''),
          enter: function () { set({ d: ex, mark: true }); } }
      ];
      return steps;
    };

    /* ───── 해 보기 ───── */
    self.tryit = function () {
      var kind = 'outer', box = null;
      function fresh() {
        s.obj = randomObj(kind); s.showObj = true; s.d = kind === 'outer' ? Math.min(MAX, s.obj.size + 12) : 7; s.lock = false; s.pan = 0; s.marks = null; s.canDrag = true; zeroBtn.hidden = false; changed();
      }
      return {
        help: '<p>① 잴 것을 고르고 ② 아들자를 끌어 물체에 닿게 한 뒤 ③ 눈금을 읽어 아래에 적으세요.</p><div id="try-kind" class="row"></div>',
        start: function () {
          box = document.getElementById('try-kind');
          var b = Lab.buttons(box, Object.keys(TYPES).map(function (k) { return [k, TYPES[k]]; }), function (k) { kind = k; b.set(k); fresh(); }, kind);
          Lab.el('button', { type: 'button', text: '🔄 다른 물체', on: fresh }, box);
          if (env.level === 'high') {
            var z = Lab.el('button', { type: 'button', id: 'zerr', text: '영점 오차 넣기', on: function () { s.zero = s.zero ? 0 : L.pick([-1, 1]) * L.randInt(1, 6) * lc; z.classList.toggle('on', !!s.zero); changed(); } }, box);
            z.classList.toggle('on', false);
          }
          onState = function () {
            if (!s.showObj) env.status(Lab.msg('warn', '영점 확인 중: 닫았을 때 아들자 0의 위치를 보세요.'));
            else env.status(touching() ? Lab.msg('ok', '물체에 닿았습니다. 눈금을 읽어 보세요.') : Lab.msg('', '아직 닿지 않았습니다. ' + (kind === 'outer' ? '왼쪽' : '오른쪽') + '으로 움직이세요.'));
          };
          fresh();
        },
        fields: [{ key: 'v', label: '내가 잰 길이', unit: 'mm' }],
        check: function (a) {
          if (!s.showObj) return { pending: true, msg: '물체를 다시 끼우고 확인하세요.' };
          if (!touching()) return { pending: true, msg: '아직 턱(막대)이 물체에 닿지 않았습니다. 먼저 닿게 하세요.' };
          var r = L.vernier.diagnose(a.v, { value: s.d, shown: s.d + s.zero, n: n });
          return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '정확합니다! ' + readSolution(s.zero) : WHY[r.code] };
        },
        solution: function () { return touching() ? readSolution(s.zero) : '먼저 물체에 닿게 하세요.'; }
      };
    };

    /* ───── 도전하기 ───── */
    self.question = function (i) {
      var hard = env.diff === 'hard', easy = env.diff === 'easy';
      var type = env.diff === 'easy' ? 'outer' : ['outer', 'inner', 'depth'][(i + L.randInt(0, 2)) % 3];
      if (env.diff === 'normal' && env.level === 'mid') type = i < 3 ? 'outer' : type;
      s.obj = randomObj(type); s.showObj = true; s.lock = false; s.pan = 0; s.marks = null; s.mark = false; s.zoom = 1; zb.set(1);
      s.zero = hard && env.level === 'high' ? L.pick([-1, 1]) * L.randInt(1, 8) * lc : 0;
      s.canDrag = !easy;
      s.d = easy ? s.obj.size : type === 'outer' ? Math.min(MAX, s.obj.size + L.randInt(8, 25)) : 7;
      zeroBtn.hidden = !s.zero; markBtn.hidden = true; onState = null;
      draw();
      var name = TYPES[type], target = s.obj.size, zero = s.zero;
      var fields = easy ? [{ key: 'a', label: '① 어미자에서 읽는 값', unit: 'mm' }, { key: 'b', label: '② 아들자에서 읽는 값', unit: 'mm' }, { key: 'v', label: '③ 측정값(①+②)', unit: 'mm' }]
        : [{ key: 'v', label: '물체의 ' + name, unit: 'mm' }];
      return {
        prompt: easy ? '<p>턱이 물체에 닿아 있습니다. 순서대로 읽어 보세요.</p>'
          : '<p>아들자를 움직여 물체에 <b>닿게 한 뒤</b> <b>' + name + '</b>' + (type === 'depth' ? '를' : '을') + ' 읽으세요.</p>' + (zero ? '<p>⚠️ 이 기구는 영점이 맞지 않을 수 있습니다.</p>' : ''),
        fields: fields,
        hint: easy ? function () { s.mark = true; draw(); return '빨간 선이 어미자와 일치하는 아들자 눈금입니다.'; } : null,
        check: function (a) {
          if (Math.abs(s.d - target) > 1e-6 || !s.showObj) return { pending: true, msg: '먼저 ' + (s.showObj ? '턱(막대)을 물체에 닿게 하세요.' : '물체를 다시 끼우세요.') };
          var r = L.vernier.diagnose(a.v, { value: target, shown: target + zero, n: n });
          if (!easy) return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '정답!' : WHY[r.code] };
          var t = L.vernier.readFromTicks(target, n), ma = Math.abs(a.a - t.main) < 0.001, mb = Math.abs(a.b - t.index * lc) < 0.001, ok = ma && mb && r.ok;
          var why = !ma ? WHY.mainOff : !mb ? (Math.abs(a.b - t.index) < 0.001 ? '눈금 번호가 아니라 <b>mm 값</b>을 적습니다.' : WHY.lineOff) : '①과 ②의 합을 다시 계산하세요.';
          return { ok: ok, marks: { a: ma, b: mb, v: r.ok }, msg: ok ? '정답!' : why };
        },
        solution: function () { if (easy) { s.mark = true; } s.d = target; s.showObj = true; draw(); return readSolution(zero); }
      };
    };
    zeroBtn.hidden = true;
    draw();
    return self;
  }

  Lab.register({
    id: 'vernier', name: '버니어 캘리퍼스', icon: '📏',
    spec: function (level) { var n = divOf(level); return '아들자 ' + n + '칸 = 어미자 ' + (n - 1) + ' mm → 최소 측정 단위 ' + (1 / n) + ' mm'; },
    levels: function (level) {
      return { easy: '바깥지름, 단계별로 읽기', normal: '직접 물려서 읽기(바깥·안·깊이)', hard: level === 'high' ? '영점 오차 보정까지' : '바깥·안·깊이 섞어 직접 재기' };
    },
    create: create
  });
})();

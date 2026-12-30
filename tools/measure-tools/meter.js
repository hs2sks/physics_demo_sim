/* 아날로그 전류계·전압계: 눈금판 + 회로 연결(단자를 두 번 눌러 도선 연결) */
(function () {
  'use strict';
  var L = window.LabLogic, S = Lab.svg;
  var LOOP = [['s+', 'k1'], ['k2', 'r1'], ['r2', 's-']];

  function make(kind) {
    var M = L.meter[kind], isA = kind === 'A', NAME = isA ? '전류계' : '전압계', Q = isA ? '전류' : '전압', Qo = isA ? '전류를' : '전압을', Qs = isA ? '전류는' : '전압은';
    var fmtVal = function (rg, v, est) { var d = L.meter.perDiv(kind, rg) / (est ? 10 : 1); var dec = Math.max(0, Math.ceil(-Math.log10(d) - 1e-9)); return L.fix(v, dec); };

    function create(stage, env) {
      var est = env.level === 'high';
      var s = { V: 6, R: 30, closed: false, wires: LOOP.slice(), sel: null, showCircuit: true, hideVals: false, fixed: null, eye: 0, hl: false, marks: null, locked: false, damaged: false, zeroOff: 0, dmarks: null };
      var self = {}, onState = null, result = null;

      var b1 = Lab.el('div', { class: 'box' }, stage);
      Lab.el('h3', { text: NAME + ' 눈금판' }, b1);
      var dial = S('svg', { class: 'draw', viewBox: '0 0 640 372', id: 'dial', style: 'max-width:680px;margin:0 auto' }, b1);
      var eyeRow = Lab.el('div', { class: 'row' }, b1);
      var b2 = Lab.el('div', { class: 'box' }, stage);
      Lab.el('h3', { text: '회로 — 단자 두 개를 차례로 누르면 도선이 연결되고, 도선의 ✕를 누르면 빠집니다' }, b2);
      var board = S('svg', { class: 'draw', viewBox: '0 0 560 400', id: 'board', style: 'max-width:680px;margin:0 auto' }, b2);
      var ctrl = Lab.el('div', { class: 'row' }, b2);

      Lab.el('label', { class: 'lab', text: '눈의 위치(왼쪽 ↔ 정면 ↔ 오른쪽)', for: 'eye' }, eyeRow);
      var eye = Lab.el('input', { type: 'range', id: 'eye', min: -1, max: 1, step: 0.1, value: 0 }, eyeRow);
      eye.addEventListener('input', function () { s.eye = +eye.value; drawDial(); if (onState) onState(); });

      var swBtn = Lab.el('button', { type: 'button', class: 'primary', id: 'switch', on: toggle }, ctrl);
      var resetBtn = Lab.el('button', { type: 'button', id: 'reset', text: '도선 처음으로', on: function () { if (s.locked) return; s.wires = LOOP.slice(); s.closed = false; s.sel = null; changed(); } }, ctrl);
      var clearBtn = Lab.el('button', { type: 'button', id: 'clearw', text: '도선 모두 빼기', on: function () { if (s.locked) return; s.wires = []; s.closed = false; s.sel = null; changed(); } }, ctrl);
      var srcBox = Lab.el('div', { class: 'row' }, b2);

      function analyze() { return L.circuit.analyze({ V: s.V, R: s.R, closed: s.closed, wires: s.wires, kind: kind }); }
      function changed() {
        result = analyze();
        if (result.short || result.over || result.reversed) s.damaged = true;   // 스위치를 우회한 배선도 판정
        draw(); if (self.onChange) self.onChange(); if (onState) onState();
      }
      function toggle() { s.closed = !s.closed; s.sel = null; changed(); }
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

      /* ───── 눈금판 ───── */
      var CX = 320, CY = 350, R = 300;
      function pt(frac, r) { var a = (-50 + 100 * frac) * Math.PI / 180; return [CX + r * Math.sin(a), CY - r * Math.cos(a)]; }
      function line(g, a, b, w, c) { return S('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: c || '#16202b', 'stroke-width': w }, g); }
      function shownFrac() {
        if (s.fixed !== null) return s.fixed;
        var f = result && result.connected ? result.frac : 0;
        return Math.max(-0.045, Math.min(1.045, f + s.zeroOff));
      }
      function activeRange() { return s.fixed !== null ? s.fixedRange : result && result.range; }
      function drawDial() {
        Lab.clear(dial);
        S('rect', { x: 2, y: 2, width: 636, height: 368, rx: 18, fill: '#fffdf6', stroke: '#8a7f66', 'stroke-width': 3 }, dial);
        var N = M.div, a = pt(0, R), b = pt(1, R);
        S('path', { d: 'M ' + a + ' A ' + R + ' ' + R + ' 0 0 1 ' + b, fill: 'none', stroke: '#16202b', 'stroke-width': 1.6 }, dial);
        for (var i = 0; i <= N; i++) line(dial, pt(i / N, R), pt(i / N, R + (i % 10 === 0 ? 24 : i % 5 === 0 ? 18 : 11)), i % 10 === 0 ? 2.6 : i % 5 === 0 ? 1.8 : 1.1);
        var act = activeRange();
        M.ranges.forEach(function (rg, k) {
          var r = R - 22 - k * 30, on = s.hl && act && act.id === rg.id, col = on ? '#d6231a' : ['#16202b', '#1459a8', '#6a2c8f'][k];
          for (var j = 0; j <= N / 10; j++) {
            var p = pt(j * 10 / N, r);
            S('text', { x: p[0], y: p[1] + 7, 'font-size': on ? 24 : 20, 'font-weight': on ? 800 : 600, 'text-anchor': 'middle', fill: col, text: +(rg.fs * rg.k * j * 10 / N).toFixed(2) }, dial);
          }
          S('text', { x: 24, y: 292 + k * 26, 'font-size': on ? 20 : 17, fill: col, 'font-weight': on ? 800 : 700, text: ['위', '가운데', '아래'][k] + ' 숫자 : ' + rg.label }, dial);
        });
        S('text', { x: CX, y: 252, 'font-size': 54, 'font-weight': 800, 'text-anchor': 'middle', fill: '#16202b', text: kind }, dial);
        S('line', { x1: CX - 24, y1: 264, x2: CX + 24, y2: 264, stroke: '#16202b', 'stroke-width': 3 }, dial);
        // 눈이 비스듬하면 바늘이 눈금판에서 어긋나 보인다(시차)
        var f = shownFrac() - s.eye * 0.025;
        line(dial, [CX, CY], pt(f, R + 20), 2.6, '#c8261d').id = 'needle';
        S('circle', { cx: CX, cy: CY, r: 14, fill: '#333' }, dial);
        S('rect', { x: CX - 9, y: CY - 2.5, width: 18, height: 5, fill: '#bbb', transform: 'rotate(' + (s.zeroOff * 900) + ' ' + CX + ' ' + CY + ')' }, dial);
        var layer = S('g', {}, dial);
        if (s.dmarks) s.dmarks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 18 }, m[5])); });
      }

      /* ───── 회로판 ───── */
      var POS = { 's+': [92, 130], 's-': [92, 215], k1: [190, 52], k2: [300, 52], r1: [440, 130], r2: [440, 215], 'm+': [128, 345] };
      M.ranges.forEach(function (rg, i) { POS['m:' + rg.id] = [250 + i * 92, 345]; });
      var TNAME = { 's+': '전원 +', 's-': '전원 −', k1: '스위치', k2: '스위치', r1: '저항', r2: '저항', 'm+': '(+)' };
      function wirePath(a, b) {
        var p = POS[a], q = POS[b], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        var dx = 280 - mx, dy = 190 - my, len = Math.hypot(dx, dy) || 1, bend = 46;
        var c = [mx + dx / len * bend, my + dy / len * bend];
        if (a.indexOf('m:') === 0 && b.indexOf('m:') === 0) c = [mx, 270];
        return { d: 'M ' + p + ' Q ' + c + ' ' + q, mid: [(p[0] + 2 * c[0] + q[0]) / 4, (p[1] + 2 * c[1] + q[1]) / 4] };
      }
      function drawBoard() {
        Lab.clear(board);
        S('rect', { x: 0, y: 0, width: 560, height: 400, rx: 12, fill: '#eef3ee' }, board);
        S('rect', { x: 18, y: 95, width: 74, height: 155, rx: 8, fill: '#3c4a59' }, board);
        S('text', { x: 52, y: 150, 'font-size': 15, fill: '#fff', 'text-anchor': 'middle', text: '직류 전원' }, board);
        S('text', { x: 52, y: 183, 'font-size': 22, 'font-weight': 800, fill: '#ffd76a', 'text-anchor': 'middle', text: s.hideVals ? '? V' : s.V + ' V' }, board);
        var sw = S('g', { class: 'tap', id: 'sw' }, board);
        S('rect', { x: 188, y: 20, width: 114, height: 54, rx: 8, fill: '#fff', stroke: '#7b8a99' }, sw);
        S('line', { x1: 212, y1: 52, x2: s.closed ? 278 : 268, y2: s.closed ? 52 : 28, stroke: s.closed ? '#1e8f4e' : '#444', 'stroke-width': 6, 'stroke-linecap': 'round' }, sw);
        S('text', { x: 245, y: 90, 'font-size': 15, 'text-anchor': 'middle', fill: '#26333f', text: s.closed ? '스위치 닫힘(ON)' : '스위치 열림(OFF)' }, board);
        sw.addEventListener('click', toggle);
        S('rect', { x: 440, y: 108, width: 56, height: 130, rx: 8, fill: '#d9c39a', stroke: '#8a6d3b' }, board);
        S('text', { x: 528, y: 165, 'font-size': 15, 'text-anchor': 'middle', fill: '#26333f', text: '저항' }, board);
        S('text', { x: 528, y: 190, 'font-size': 17, 'font-weight': 800, 'text-anchor': 'middle', fill: '#26333f', text: s.hideVals ? '? Ω' : s.R + ' Ω' }, board);
        S('rect', { x: 78, y: 308, width: 400, height: 84, rx: 12, fill: '#cfd8e3', stroke: '#5b6b7c' }, board);
        S('text', { x: 500, y: 358, 'font-size': 26, 'font-weight': 800, 'text-anchor': 'middle', fill: '#26333f', text: kind }, board);
        s.wires.forEach(function (w, i) {
          var p = wirePath(w[0], w[1]);
          S('path', { d: p.d, fill: 'none', stroke: w[0] === 's+' || w[1] === 's+' || w[0] === 'm+' || w[1] === 'm+' ? '#c8362f' : '#2b3a49', 'stroke-width': 5, 'stroke-linecap': 'round' }, board);
          if (s.locked) return;
          var g = S('g', { class: 'tap del', 'data-w': w.join(' ') }, board);
          S('circle', { cx: p.mid[0], cy: p.mid[1], r: 13, fill: '#fff', stroke: '#8a96a3', 'stroke-width': 1.5 }, g);
          S('text', { x: p.mid[0], y: p.mid[1] + 5, 'font-size': 15, 'text-anchor': 'middle', fill: '#7a2620', text: '✕' }, g);
          g.addEventListener('click', function () { s.wires.splice(i, 1); changed(); });
        });
        Object.keys(POS).forEach(function (t) {
          var p = POS[t], red = t === 's+' || t === 'm+', black = t === 's-' || t.indexOf('m:') === 0;
          var g = S('g', { class: 'tap term', 'data-t': t, tabindex: 0, role: 'button' }, board);
          if (s.sel === t) S('circle', { cx: p[0], cy: p[1], r: 21, fill: 'none', stroke: '#ffb300', 'stroke-width': 5 }, g);
          S('circle', { cx: p[0], cy: p[1], r: 12, fill: red ? '#d33a30' : black ? '#222' : '#c9a23a', stroke: '#fff', 'stroke-width': 2.5 }, g);
          S('circle', { cx: p[0], cy: p[1], r: 27, fill: 'transparent' }, g);
          var lab = t.indexOf('m:') === 0 ? '(−) ' + M.ranges.filter(function (r) { return 'm:' + r.id === t; })[0].label : TNAME[t];
          if (t[0] === 'm') S('text', { x: p[0], y: p[1] + 34, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle', fill: '#16202b', text: lab }, board);
          if (t === 's+' || t === 's-') S('text', { x: p[0] - 20, y: p[1] + (t === 's+' ? -14 : 28), 'font-size': 20, 'font-weight': 800, 'text-anchor': 'middle', fill: red ? '#c8362f' : '#222', text: t === 's+' ? '+' : '−' }, board);
          g.setAttribute('aria-label', lab);
          g.addEventListener('click', function () { term(t); });
          g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); term(t); } });
        });
        if (result && result.short) S('text', { x: 280, y: 200, 'font-size': 44, 'font-weight': 800, 'text-anchor': 'middle', fill: '#c8261d', stroke: '#fff', 'stroke-width': 8, 'paint-order': 'stroke', text: '💥 단락!' }, board);
        if (s.marks) { var layer = S('g', {}, board); s.marks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 16 }, m[5])); }); }
      }
      function draw() {
        if (!result) result = analyze();
        drawDial(); drawBoard();
        swBtn.textContent = s.closed ? '스위치 열기' : '스위치 닫기';
        resetBtn.disabled = clearBtn.disabled = s.locked;
      }

      /* 지금 회로 상태의 설명 */
      function diagnoseState() {
        var r = result;
        if (!r.connected) return { k: 'none', kind: '', msg: NAME + '가 아직 연결되지 않았습니다. (+) 단자와 (−) 단자 하나를 회로에 연결하세요.' };
        if (r.multi) return { k: 'multi', kind: 'warn', msg: '(−) 단자는 <b>하나만</b> 사용합니다.' };
        if (r.place === 'short') return { k: 'short', kind: 'bad', msg: isA ? '<b>단락!</b> 전류계는 저항이 매우 작아, 저항에 <b>병렬</b>로 대거나 전원에 바로 연결하면 큰 전류가 흘러 망가집니다.' : '<b>단락!</b> 도선이 전원의 두 극을 바로 잇고 있습니다.' };
        if (r.place === 'parallel' && isA) return { k: 'place', kind: 'bad', msg: '전류계를 <b>병렬</b>로 연결했습니다. 전류계는 회로를 끊고 그 사이에 <b>직렬</b>로 넣습니다.' };
        if (r.place === 'series' && !isA) return { k: 'place', kind: 'bad', msg: '전압계를 <b>직렬</b>로 연결했습니다. 전압계는 저항이 매우 커서 전류가 거의 흐르지 않습니다. 재려는 저항의 양 끝에 <b>병렬</b>로 연결하세요.' };
        if (r.place === 'open') return { k: 'open', kind: 'warn', msg: '회로가 끊어져 있습니다. 전원–스위치–저항의 고리를 먼저 완성하세요.' };
        if (r.place === 'wrong') return { k: 'place', kind: 'warn', msg: isA ? '저항에 흐르는 전류가 모두 전류계를 지나도록 연결해야 합니다(회로가 끊어졌거나 우회로가 있습니다).' : '전압계의 두 선을 <b>저항의 양 끝</b>에 연결하세요.' };
        if (!s.closed) return { k: 'ready', kind: '', msg: '연결 위치가 알맞습니다. (+)(−) 방향과 단자를 확인하고 스위치를 닫으세요.' };
        if (r.reversed) return { k: 'reversed', kind: 'bad', msg: '바늘이 <b>왼쪽</b>으로 밀립니다. (+) 단자는 전원의 (+)극 쪽, (−) 단자는 (−)극 쪽에 연결합니다.' };
        if (r.over) return { k: 'over', kind: 'bad', msg: '바늘이 <b>최대 눈금을 넘었습니다.</b> 바로 스위치를 열고 더 큰 (−) 단자로 옮기세요.' };
        var best = L.meter.best(kind, Math.abs(r.value));
        if (best && best.id !== r.range.id) return { k: 'small', kind: 'warn', msg: '바늘이 조금만 움직입니다. 값이 ' + best.label + ' 이하이므로, 스위치를 열고 <b>' + best.label + ' 단자</b>로 옮기면 더 정밀합니다.' };
        return { k: 'good', kind: 'ok', msg: '알맞게 연결했습니다. 눈금판에서 <b>' + r.range.label + '</b> 눈금을 읽으세요.' };
      }

      function shownValue() { var rg = result.range; return Math.abs(result.value) * rg.k; }
      function roundRead(rg, v) { var d = L.meter.perDiv(kind, rg) / (est ? 10 : 1); return L.round(v, d); }
      function readText(rg, v) { return rg.label + ' 단자: 작은 눈금 한 칸 = ' + +L.meter.perDiv(kind, rg).toFixed(3) + ' ' + rg.unit + ' → <b>' + fmtVal(rg, roundRead(rg, v), est) + ' ' + rg.unit + '</b>' + (est ? ' (마지막 자리는 어림한 값)' : ''); }
      function whyRead(code) {
        return { wrongRow: '<b>다른 단자의 눈금</b>을 읽었습니다. 연결한 (−) 단자와 같은 숫자 줄을 읽으세요.', unit: '<b>단위</b>를 확인하세요(mA와 A는 1000배 차이).',
          estimate: '거의 맞았습니다. 작은 눈금 사이를 <b>10등분하여 어림</b>해 보세요.', divOff: '작은 눈금 <b>한 칸의 크기</b>와 바늘 위치를 다시 확인하세요.', other: '① 연결한 단자의 숫자 줄 → ② 작은 눈금 한 칸의 크기 → ③ 바늘 위치 순서로 다시 읽으세요.' }[code];
      }

      function setUI(o) {
        eyeRow.hidden = !o.eye; b2.hidden = !o.board; ctrl.hidden = !o.ctrl; srcBox.hidden = !o.src;
      }
      function reset(o) {
        Object.assign(s, { V: 6, R: 30, closed: false, wires: LOOP.slice(), sel: null, hideVals: false, fixed: null, fixedRange: null, eye: 0, hl: false, marks: null, dmarks: null, locked: false, damaged: false, zeroOff: 0 }, o);
        eye.value = s.eye; result = analyze(); draw();
      }
      function wired(term) { return isA ? [['s+', 'k1'], ['k2', 'm+'], ['m:' + term, 'r1'], ['r2', 's-']] : LOOP.concat([['m+', 'r1'], ['m:' + term, 'r2']]); }

      /* ───── 배우기 ───── */
      self.lesson = function () {
        var good = isA ? '500m' : '15', exR = isA ? 30 : 300, exV = 6;
        function step(o, ui) { onState = null; env.status(''); setUI(ui); reset(o); }
        function live() { onState = function () { var d = diagnoseState(); env.status(Lab.msg(d.kind, d.msg)); }; onState(); }
        var biggest = M.ranges[M.ranges.length - 1];
        return [
          { title: NAME + '의 각 부분', body: '<ul><li><b>(+) 단자</b>(빨강) 1개</li><li><b>(−) 단자</b>(검정) 3개: ' + M.ranges.map(function (r) { return r.label; }).join(', ') + ' — 숫자는 <b>그 단자로 잴 수 있는 최댓값</b></li><li><b>영점 조절 나사</b></li><li>눈금판의 <b>' + kind + '</b> 표시</li></ul>',
            enter: function () { step({ wires: [], marks: [[110, 325, 36, 40, '(+) 단자', { tx: 108 }], [228, 325, 230, 40, '(−) 단자']], dmarks: [[296, 332, 48, 36, '영점 조절 나사', { tx: 356, anchor: 'start' }], [286, 200, 68, 70, Q + ' 표시']] }, { board: true }); } },
          { title: '영점 맞추기', body: '<p>연결하기 전에 바늘이 <b>0</b>을 가리키는지 보고, 어긋나 있으면 <b>영점 조절 나사</b>를 돌려 맞춥니다.</p><div class="row" id="zadj"></div>',
            enter: function () {
              step({ wires: [], zeroOff: 0.04 }, {});
              var box = document.getElementById('zadj');
              [['◀ 나사 돌리기', -0.01], ['나사 돌리기 ▶', 0.01]].forEach(function (x) { Lab.el('button', { type: 'button', text: x[0], on: function () { s.zeroOff = Math.max(-0.04, Math.min(0.04, L.round(s.zeroOff + x[1], 0.01))); drawDial(); env.status(Math.abs(s.zeroOff) < 1e-9 ? Lab.msg('ok', '영점이 맞았습니다.') : ''); } }, box); });
            } },
          { title: isA ? '직렬로 연결' : '병렬로 연결', body: isA ? '<p>전류계는 회로의 <b>한 곳을 끊고 그 사이에 직렬</b>로 넣습니다. 저항에 흐르는 전류가 전류계를 그대로 지나야 합니다.</p><p>① 스위치–저항 사이의 도선 ✕ ② 스위치 → (+) 단자 ③ (−) 단자 → 저항</p><p><b>병렬 연결·전원에 직접 연결은 금지</b>(계기 손상)</p>' : '<p>전압계는 재려는 부분의 <b>양 끝에 병렬</b>로 연결합니다. 원래 회로의 도선은 빼지 않습니다.</p><p>(+) 단자 → 저항의 한쪽, (−) 단자 → 저항의 다른 쪽</p>',
            enter: function () { step({ R: exR, V: exV }, { board: true, ctrl: true }); live(); } },
          { title: '(+)와 (−) 방향', body: '<p>(+) 단자는 <b>전원의 (+)극 쪽</b>, (−) 단자는 <b>(−)극 쪽</b>에 연결합니다.</p><p>지금은 거꾸로 연결해 스위치를 닫은 상태입니다. 바늘을 보세요. 도선을 바로잡아 보세요.</p>',
            enter: function () { step({ R: exR, V: exV, closed: true, wires: isA ? [['s+', 'k1'], ['k2', 'm:' + biggest.id], ['m+', 'r1'], ['r2', 's-']] : LOOP.concat([['m+', 'r2'], ['m:' + biggest.id, 'r1']]) }, { board: true, ctrl: true }); live(); } },
          { title: '가장 큰 단자부터', body: '<p>' + Q + '의 크기를 모를 때는 <b>가장 큰 (−) 단자(' + biggest.label + ')</b>에 먼저 연결합니다.</p><p>바늘이 너무 조금 움직이면 <b>스위치를 열고</b> 한 단계 작은 단자로 옮깁니다. 단자를 바꿔 연결해 보세요.</p>',
            enter: function () { step({ R: exR, V: exV, closed: true, wires: wired(biggest.id) }, { board: true, ctrl: true }); live(); } },
          { title: '눈금 읽기', body: '<p>① 연결한 단자와 같은 <b>숫자 줄</b>(빨간색)을 고릅니다. ② 작은 눈금 한 칸의 크기를 구합니다. ③ 바늘 위치를 읽습니다.' + (est ? ' 작은 눈금 사이는 <b>1/10까지 어림</b>합니다.' : '') + '</p><div id="readex"></div><p>(−) 단자를 바꾸면 같은 바늘 위치도 다른 값이 됩니다.</p><div class="row" id="rsel"></div>',
            enter: function () {
              step({ hl: true, fixed: est ? 0.468 : 14 / M.div, fixedRange: M.ranges[1] }, {});
              var box = document.getElementById('rsel'), b = Lab.buttons(box, M.ranges.map(function (r) { return [r.id, r.label]; }), pick, M.ranges[1].id);
              function pick(id) { b.set(id); s.fixedRange = L.meter.range(kind, id); document.getElementById('readex').innerHTML = Lab.msg('ok', readText(s.fixedRange, s.fixed * s.fixedRange.fs * s.fixedRange.k)); drawDial(); }
              pick(M.ranges[1].id);
            } },
          { title: '정면에서 읽기', body: '<p>눈은 바늘의 <b>바로 정면</b>에 둡니다. 비스듬히 보면 값이 다르게 보입니다(시차).</p><p>아래의 눈 위치를 움직여 보세요. 거울이 있는 눈금판은 바늘과 거울에 비친 상이 겹쳐 보일 때 읽습니다.</p>',
            enter: function () { step({ fixed: 0.5, fixedRange: M.ranges[1], eye: 0.8 }, { eye: true }); onState = function () { env.status(Math.abs(s.eye) < 0.05 ? Lab.msg('ok', '정면: 바늘은 정확히 가운데 눈금입니다.') : Lab.msg('warn', '비스듬해서 바늘이 어긋나 보입니다.')); }; onState(); } }
        ];
      };

      /* ───── 해 보기 ───── */
      self.tryit = function () {
        var closedWith = {};
        return {
          help: '<p>전원과 저항을 고르고 ' + NAME + '를 연결한 뒤 스위치를 닫아 ' + Qo + ' 읽으세요.</p>',
          start: function () {
            setUI({ eye: true, board: true, ctrl: true, src: true }); reset({ R: isA ? 30 : 100 });
            Lab.clear(srcBox);
            Lab.el('span', { class: 'lab', text: '전원' }, srcBox);
            var vb = Lab.buttons(srcBox, [1.5, 3, 6, 9, 12].map(function (v) { return [String(v), v + ' V']; }), function (k) { s.V = +k; vb.set(k); s.closed = false; changed(); }, '6');
            Lab.el('span', { class: 'lab', text: '저항' }, srcBox);
            var rb = Lab.buttons(srcBox, [10, 30, 100, 300].map(function (v) { return [String(v), v + ' Ω']; }), function (k) { s.R = +k; rb.set(k); s.closed = false; changed(); }, String(s.R));
            onState = function () {
              var d = diagnoseState(), extra = '';
              if (s.closed && result.connected && !result.multi) {
                var big = M.ranges[M.ranges.length - 1];
                if (!closedWith.any && result.range.id !== big.id) extra = Lab.msg('warn', '참고: 값을 모를 때는 <b>' + big.label + ' 단자부터</b> 연결하는 것이 안전합니다.');
                closedWith.any = true;
              }
              if (Math.abs(s.eye) >= 0.05) extra += Lab.msg('warn', '눈이 정면이 아닙니다.');
              env.status(Lab.msg(d.kind, d.msg) + extra);
            };
            changed();
          },
          fields: [{ key: 'v', label: '내가 읽은 ' + Q + ' (연결한 단자의 단위: ' + (isA ? 'mA 또는 A' : 'V') + ')', unit: '' }],
          check: function (a) {
            var d = diagnoseState();
            if (!s.closed || (d.k !== 'good' && d.k !== 'small')) return { pending: true, msg: '먼저 알맞게 연결하고 스위치를 닫으세요.' };
            var rg = result.range, r = L.meter.diagnose(a.v, { value: roundRead(rg, shownValue()), kind: kind, range: rg, estimate: est });
            return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '잘 읽었습니다! ' + readText(rg, shownValue()) : whyRead(r.code) };
          },
          solution: function () { return s.closed && result.range && !result.over && !result.reversed ? readText(result.range, shownValue()) : '먼저 알맞게 연결하고 스위치를 닫으세요.'; }
        };
      };

      /* ───── 도전하기 ───── */
      self.question = function (i) {
        var hard = env.diff === 'hard', easy = env.diff === 'easy';
        onState = null;
        var rg = M.ranges[(i + L.randInt(0, 2)) % 3];
        if (!hard) {
          var div;
          if (!est) div = easy ? L.randInt(1, M.div / 5 - 1) * 5 : L.randInt(3, M.div - 2);
          else div = L.randInt(5, M.div - 2) + (easy ? 0.5 : L.randInt(1, 9) / 10);
          var target = L.round(div * L.meter.perDiv(kind, rg), L.meter.perDiv(kind, rg) / 10);
          setUI({}); reset({ fixed: div / M.div, fixedRange: rg, hl: easy });
          return {
            prompt: '<p>' + NAME + '의 <b>(−) ' + rg.label + ' 단자</b>에 연결했습니다. 바늘이 가리키는 ' + Qs + '?' + (est ? ' (눈금 사이는 1/10까지 어림)' : '') + '</p>',
            fields: [{ key: 'v', label: Q, unit: rg.unit }],
            hint: easy ? function () { return '작은 눈금 한 칸 = ' + +L.meter.perDiv(kind, rg).toFixed(3) + ' ' + rg.unit; } : null,
            check: function (a) { var r = L.meter.diagnose(a.v, { value: target, kind: kind, range: rg, estimate: est }); return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '정답!' : whyRead(r.code) }; },
            solution: function () { s.hl = true; drawDial(); return readText(rg, target); }
          };
        }
        // 어려움: 값을 모르는 회로에 직접 연결해 재기
        var V, R;
        if (isA) { V = L.pick([3, 6, 9]); var want = rg.fs * (0.3 + Math.random() * 0.6); R = Math.ceil(V / want); }
        else { V = L.round(rg.fs * (0.4 + Math.random() * 0.52), rg.fs / 100); V = +V.toFixed(2); R = L.pick([100, 200, 300]); }
        setUI({ board: true, ctrl: true }); reset({ V: V, R: R, hideVals: true });
        onState = function () {
          var d = s.closed ? diagnoseState() : null;
          env.status((s.damaged ? Lab.msg('bad', '⚠️ 계기에 무리가 가는 연결이 있었습니다.') : '') + (d && (d.k === 'short' || d.k === 'over' || d.k === 'reversed') ? Lab.msg('bad', d.k === 'short' ? '💥 단락! 스위치를 여세요.' : d.k === 'over' ? '바늘이 끝을 넘었습니다!' : '바늘이 왼쪽으로 밀립니다!') : ''));
        };
        return {
          prompt: '<p>전원과 저항값을 모릅니다. ' + NAME + '를 알맞게 연결하고 <b>저항' + (isA ? '에 흐르는 전류</b>를' : ' 양 끝의 전압</b>을') + ' 재세요.</p><p>가장 알맞은 단자를 써야 하고, 계기에 무리를 주면 점수가 없습니다.</p>',
          fields: [{ key: 'v', label: Q + ' (사용한 단자의 단위)', unit: '' }],
          check: function (a) {
            var d = diagnoseState();
            if (!result.connected || !s.closed) return { pending: true, msg: '계기를 연결하고 스위치를 닫은 상태에서 채점하세요.' };
            if (d.k !== 'good') return { ok: false, msg: d.msg };
            var rr = result.range, r = L.meter.diagnose(a.v, { value: roundRead(rr, shownValue()), kind: kind, range: rr, estimate: est });
            if (!r.ok) return { ok: false, marks: { v: false }, msg: whyRead(r.code) };
            if (s.damaged) return { ok: false, marks: { v: true }, msg: '값은 맞게 읽었지만, 도중에 <b>계기에 무리가 가는 연결</b>(단락·초과·반대 방향)이 있었습니다. 큰 단자부터, 방향을 확인한 뒤 스위치를 닫으세요.' };
            return { ok: true, marks: { v: true }, msg: '정답! 연결·단자·읽기 모두 맞았습니다.' };
          },
          solution: function () {
            var full = isA ? V / R : V * R / (R + 0.05), best = L.meter.best(kind, full) || M.ranges[2];
            s.wires = wired(best.id); s.closed = true; s.damaged = false; changed();
            return '예시 연결을 회로에 표시했습니다. ' + readText(result.range, shownValue());
          },
          retry: function () { s.closed = false; s.wires = LOOP.slice(); s.sel = null; s.damaged = false; changed(); }
        };
      };
      result = analyze(); draw();
      return self;
    }

    Lab.register({
      id: isA ? 'ammeter' : 'voltmeter', name: NAME, icon: isA ? '🅰️' : '🆅',
      spec: function (level) { return '직류 ' + NAME + ' · (−) 단자 ' + M.ranges.map(function (r) { return r.label; }).join(' / ') + (level === 'high' ? ' · 최소 눈금의 1/10까지 어림' : ' · 가까운 눈금까지 읽기') + ' (학교 계기의 단자 구성은 다를 수 있음)'; },
      levels: function (level) { return { easy: level === 'high' ? '눈금 읽기(눈금 중간값, 숫자 줄 표시)' : '눈금 읽기(큰 눈금, 숫자 줄 표시)', normal: level === 'high' ? '눈금 읽기(1/10 어림)' : '눈금 읽기(작은 눈금)', hard: '직접 연결해서 재기' }; },
      create: create
    });
  }
  make('A'); make('V');
})();

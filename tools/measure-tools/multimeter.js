/* 디지털 멀티미터: 다이얼 → 빨간 리드 단자 → 대는 방법을 고르고 표시창 읽기 */
(function () {
  'use strict';
  var L = window.LabLogic, D = L.dmm, S = Lab.svg;
  var FCOL = { off: '#444', vdc: '#1459a8', vac: '#6a2c8f', adc: '#b4531a', ohm: '#1e7a46', cont: '#1e7a46' };
  var FNAME = { vdc: '직류 전압(V⎓)', vac: '교류 전압(V~)', adc: '직류 전류(A⎓)', ohm: '저항(Ω)', cont: '통전 검사(•)))' };
  var PRE = { vdc: '⎓', vac: '~', adc: '', ohm: '', cont: '', off: '' };

  function posName(p) {
    var q = D.pos[p];
    if (q.f === 'off') return 'OFF';
    if (q.f === 'cont') return '통전(•)))';
    return FNAME[q.f].replace(/\(.*\)/, '') + ' ' + q.label + (q.f === 'ohm' ? 'Ω' : q.f === 'adc' ? '' : ' V').replace('200m V', '200mV');
  }
  function ohmText(r) { return r >= 1000 ? +(r / 1000).toPrecision(3) + ' kΩ' : r + ' Ω'; }

  function create(stage, env) {
    var high = env.level === 'high', dial = D.dial[env.level];
    var s = { dial: 'off', red: 'VΩ', place: 'none', reverse: false, fuse: {}, target: { type: 'dc', E: 1.52, name: '1.5 V 건전지' }, marks: null, tmarks: null, damaged: false, blownMsg: '', lockTarget: true };
    var self = {}, onState = null, res = null;

    var wrap = Lab.el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:10px;align-items:start' }, stage);
    var b1 = Lab.el('div', { class: 'box' }, wrap);
    Lab.el('h3', { text: '멀티미터 — 다이얼 글자를 눌러 돌리고, 아래 단자를 눌러 빨간 리드를 옮깁니다' }, b1);
    var meter = S('svg', { class: 'draw', viewBox: '0 0 360 500', id: 'dmm', style: 'max-width:440px;margin:0 auto' }, b1);
    var b2 = Lab.el('div', { class: 'box' }, wrap);
    Lab.el('h3', { text: '측정 대상' }, b2);
    var tsel = Lab.el('div', { class: 'row', id: 'targets' }, b2);
    var tsvg = S('svg', { class: 'draw', viewBox: '0 0 360 300', id: 'target', style: 'max-width:440px;margin:8px auto 0' }, b2);
    var prow = Lab.el('div', { class: 'row', id: 'places' }, b2);
    var orow = Lab.el('div', { class: 'row' }, b2);
    var pb = Lab.buttons(prow, [['none', '리드 떼기'], ['across', '양 끝에 대기(병렬)'], ['series', '회로를 끊고 사이에 넣기(직렬)']], function (k) { s.place = k; changed(); });
    var revBtn = Lab.el('button', { type: 'button', id: 'reverse', text: '⇄ 빨강·검정 바꿔 대기', on: function () { s.reverse = !s.reverse; changed(); } }, orow);
    var swBtn = Lab.el('button', { type: 'button', id: 'switch', on: function () { s.target.on = !s.target.on; changed(); } }, orow);
    var fuseBtn = Lab.el('button', { type: 'button', id: 'fuse', text: '🔧 퓨즈 교체', on: function () { s.fuse = {}; s.blownMsg = ''; changed(); } }, orow);

    function compute() {
      res = D.measure(s);
      if (res.blow) {
        s.fuse[res.blow] = true; s.damaged = true;
        s.blownMsg = (res.warn.indexOf('short') >= 0 ? '💥 <b>단락!</b> 전류 단자·전류 범위는 저항이 거의 0입니다. 전원 양 끝에 대면 큰 전류가 흐릅니다. ' : '💥 <b>허용 전류를 넘었습니다.</b> ') + (res.blow === '10A' ? '10A 단자의 퓨즈(또는 계기)가 손상되었습니다.' : 'VΩmA 단자의 퓨즈가 끊어졌습니다.');
        res = D.measure(s); if (res.blow) res.blow = null;
      }
    }
    function changed() { compute(); draw(); if (self.onChange) self.onChange(); if (onState) onState(); }

    function line(g, x1, y1, x2, y2, w, c) { return S('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' }, g); }
    function text(g, x, y, t, fs, c, extra) { return S('text', Object.assign({ x: x, y: y, 'font-size': fs, fill: c || '#16202b', 'text-anchor': 'middle', text: t }, extra || {}), g); }
    function tappable(g, label, fn) {
      g.setAttribute('class', 'tap'); g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', label);
      g.addEventListener('click', fn); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
    }
    var DX = 180, DY = 262, RL = 122;
    function angle(i) { return (-150 + 300 * i / (dial.length - 1)) * Math.PI / 180; }
    function drawMeter() {
      Lab.clear(meter);
      S('rect', { x: 4, y: 2, width: 352, height: 496, rx: 28, fill: '#f2c230', stroke: '#8f6d0e', 'stroke-width': 3 }, meter);
      S('rect', { x: 20, y: 14, width: 320, height: 480, rx: 18, fill: '#3b424a' }, meter);
      S('rect', { x: 55, y: 28, width: 250, height: 76, rx: 6, fill: s.dial === 'off' ? '#7d8a7a' : '#b9d6b0', stroke: '#222', 'stroke-width': 3 }, meter);
      text(meter, 268, 87, res.text, 52, '#16251a', { 'text-anchor': 'end', 'font-family': 'monospace', id: 'lcd', 'font-weight': 700 }).style.fontFamily = 'monospace';
      if (s.dial !== 'off') text(meter, 286, 52, res.unit, 17, '#16251a', { 'font-weight': 700 });
      if (res.beep) text(meter, 90, 52, '♪ 삐—', 17, '#16251a', { 'font-weight': 700 });
      S('circle', { cx: DX, cy: DY, r: 66, fill: '#1d2227', stroke: '#888', 'stroke-width': 3 }, meter);
      var cur = dial.indexOf(s.dial), a = angle(cur);
      line(meter, DX - 24 * Math.sin(a), DY + 24 * Math.cos(a), DX + 58 * Math.sin(a), DY - 58 * Math.cos(a), 14, '#d9dee3');
      line(meter, DX + 36 * Math.sin(a), DY - 36 * Math.cos(a), DX + 57 * Math.sin(a), DY - 57 * Math.cos(a), 5, '#d6231a');
      dial.forEach(function (p, i) {
        var q = D.pos[p], an = angle(i), x = DX + RL * Math.sin(an), y = DY - (RL - 16) * Math.cos(an), on = p === s.dial;
        var g = S('g', { 'data-p': p }, meter);
        S('rect', { x: x - 21, y: y - 11, width: 42, height: 22, rx: 6, fill: on ? '#fff' : FCOL[q.f], stroke: on ? '#d6231a' : '#fff', 'stroke-width': on ? 2.5 : 0.6 }, g);
        text(g, x, y + 5, PRE[q.f] + q.label, 12.5, on ? '#111' : '#fff', { 'font-weight': 700 });
        tappable(g, posName(p), function () { s.dial = p; changed(); });
      });
      var legend = high ? [['vdc', 'V⎓ 직류 전압'], ['vac', 'V~ 교류 전압'], ['adc', 'A⎓ 직류 전류'], ['ohm', 'Ω 저항·•)))']] : [['vdc', 'V⎓ 직류 전압'], ['ohm', 'Ω 저항·•))) 통전']];
      legend.forEach(function (x, i) {
        var lx = 40 + (i % 2) * 150, ly = 391 + Math.floor(i / 2) * 18;
        S('rect', { x: lx, y: ly - 11, width: 12, height: 12, rx: 2, fill: FCOL[x[0]], stroke: '#fff', 'stroke-width': 0.8 }, meter); text(meter, lx + 18, ly, x[1], 12.5, '#fff', { 'text-anchor': 'start' });
      });
      var jacks = high ? [['10A', 72, '10A'], ['COM', 180, 'COM'], ['VΩ', 288, 'VΩmA']] : [['COM', 120, 'COM'], ['VΩ', 240, 'VΩmA']];
      jacks.forEach(function (j) {
        var g = S('g', { 'data-j': j[0] }, meter), has = j[0] === 'COM' ? '#111' : s.red === j[0] ? '#d6231a' : null;
        S('circle', { cx: j[1], cy: 455, r: 19, fill: '#111', stroke: j[0] === 'COM' ? '#999' : '#d6231a', 'stroke-width': 3 }, g);
        if (has) S('circle', { cx: j[1], cy: 455, r: 12, fill: has, stroke: '#fff', 'stroke-width': 2 }, g);
        text(g, j[1], 488, j[2] + (s.fuse[j[0]] ? ' ✖퓨즈' : ''), 13, s.fuse[j[0]] ? '#ff9a8f' : '#fff', { 'font-weight': 700 });
        if (j[0] !== 'COM') tappable(g, j[2] + ' 단자에 빨간 리드', function () { s.red = j[0]; changed(); });
      });
      if (s.marks) { var layer = S('g', {}, meter); s.marks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 15 }, m[5])); }); }
    }
    function drawTarget() {
      Lab.clear(tsvg);
      var t = s.target;
      S('rect', { x: 0, y: 0, width: 360, height: 300, rx: 12, fill: '#eef3ee' }, tsvg);
      var A = [70, 150], B = [290, 150];   // 두 측정점
      if (t.type === 'dc') {
        S('rect', { x: 100, y: 115, width: 150, height: 70, rx: 10, fill: '#3f6fb0', stroke: '#22406b', 'stroke-width': 2 }, tsvg);
        S('rect', { x: 250, y: 136, width: 14, height: 28, fill: '#bbb', stroke: '#555' }, tsvg);
        line(tsvg, 70, 150, 100, 150, 5, '#777'); line(tsvg, 264, 150, 290, 150, 5, '#777');
        text(tsvg, 175, 157, t.name, 19, '#fff', { 'font-weight': 700 }); text(tsvg, 278, 128, '+', 26, '#b3261d', { 'font-weight': 800 }); text(tsvg, 82, 128, '−', 26, '#111', { 'font-weight': 800 });
      } else if (t.type === 'ac') {
        S('rect', { x: 110, y: 95, width: 140, height: 110, rx: 12, fill: '#555f6b' }, tsvg);
        text(tsvg, 180, 140, '교류 전원 장치', 17, '#fff', { 'font-weight': 700 }); text(tsvg, 180, 175, '~ 낮은 전압', 17, '#ffd76a');
        line(tsvg, 70, 150, 110, 150, 5, '#777'); line(tsvg, 250, 150, 290, 150, 5, '#777');
      } else if (t.type === 'res') {
        line(tsvg, 70, 150, 290, 150, 5, '#999'); S('rect', { x: 120, y: 130, width: 120, height: 40, rx: 16, fill: '#d9c39a', stroke: '#8a6d3b', 'stroke-width': 2 }, tsvg);
        text(tsvg, 180, 112, t.name, 17, '#16202b', { 'font-weight': 700 });
      } else if (t.type === 'wire') {
        S('path', { d: 'M 70 150 C 120 60 240 240 290 150', fill: 'none', stroke: '#2f7d4f', 'stroke-width': 9, 'stroke-linecap': 'round' }, tsvg);
        text(tsvg, 180, 90, t.name, 17, '#16202b', { 'font-weight': 700 });
      } else {
        A = [120, 175]; B = [240, 175];
        var cut = s.place === 'series';
        S('path', { d: 'M 60 175 L 60 60 L 150 60 M 210 60 L 300 60 L 300 175 L ' + (cut ? '262 175' : '240 175') + ' M 120 175 L 60 175', fill: 'none', stroke: '#2b3a49', 'stroke-width': 4 }, tsvg);
        if (cut) { B = [262, 175]; A = [210, 175]; line(tsvg, 120, 175, 210, 175, 4, '#2b3a49'); }
        S('rect', { x: cut ? 105 : 128, y: 158, width: cut ? 80 : 104, height: 34, rx: 12, fill: '#d9c39a', stroke: '#8a6d3b', 'stroke-width': 2 }, tsvg);
        if (!cut) { line(tsvg, 120, 175, 128, 175, 4, '#2b3a49'); line(tsvg, 232, 175, 240, 175, 4, '#2b3a49'); }
        text(tsvg, cut ? 145 : 180, 214, '저항 ' + (t.hideR ? '?' : ohmText(t.R)), 16, '#16202b', { 'font-weight': 700 });
        if (cut) text(tsvg, 236, 150, '끊음', 15, '#b3261d', { 'font-weight': 700 });
        S('rect', { x: 42, y: 90, width: 36, height: 56, rx: 6, fill: '#3f6fb0' }, tsvg); text(tsvg, 98, 100, '+', 22, '#b3261d'); text(tsvg, 100, 125, (t.hideE ? '?' : t.E) + ' V', 15, '#16202b', { 'text-anchor': 'start' });
        line(tsvg, 150, 60, t.on ? 210 : 200, t.on ? 60 : 32, 6, t.on ? '#1e8f4e' : '#444');
        text(tsvg, 180, 22, t.on ? '스위치 닫힘(ON)' : '스위치 열림(OFF)', 14);
      }
      if (s.place !== 'none') {
        var r = s.reverse ? A : B, k = s.reverse ? B : A;   // B(오른쪽)가 전위가 높은 쪽
        [[r, '#d6231a', 330, '빨강'], [k, '#111', 30, '검정']].forEach(function (x) {
          var p = x[0], sx = x[2];
          S('path', { d: 'M ' + sx + ' 298 Q ' + sx + ' 235 ' + p[0] + ' ' + (p[1] + 40), fill: 'none', stroke: x[1], 'stroke-width': 6 }, tsvg);
          line(tsvg, p[0], p[1] + 40, p[0], p[1] + 4, 4, x[1]); S('circle', { cx: p[0], cy: p[1], r: 5, fill: x[1], stroke: '#fff', 'stroke-width': 1.5 }, tsvg);
          text(tsvg, p[0], p[1] + 62, x[3], 13, x[1], { 'font-weight': 700, stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke' });
        });
      }
      if (s.tmarks) { var layer = S('g', {}, tsvg); s.tmarks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 15 }, m[5])); }); }
    }
    function draw() {
      if (!res) compute();
      drawMeter(); drawTarget();
      pb.set(s.place); pb.map.series.hidden = s.target.type !== 'circuit';
      revBtn.classList.toggle('on', s.reverse);
      swBtn.hidden = s.target.type !== 'circuit'; swBtn.textContent = s.target.on ? '스위치 열기' : '스위치 닫기';
      fuseBtn.hidden = !(s.fuse['10A'] || s.fuse['VΩ']);
    }
    function reset(o) {
      Object.assign(s, { dial: 'off', red: 'VΩ', place: 'none', reverse: false, fuse: {}, marks: null, tmarks: null, damaged: false, blownMsg: '' }, o);
      compute(); draw();
    }

    var WARN = {
      jack: '빨간 리드의 <b>단자</b>가 지금 다이얼과 맞지 않습니다.', blown: '<b>퓨즈가 끊어져</b> 전류가 흐르지 않습니다. 퓨즈를 교체하세요.', noload: '전류는 <b>전류가 흐르는 회로를 끊고</b> 그 사이에 넣어야 잴 수 있습니다.',
      acOnDc: '<b>교류</b> 전압은 V~ 범위로 잽니다.', dcOnAc: '<b>직류</b> 전압은 V⎓ 범위로 잽니다.', vSeries: '전압 범위로 <b>직렬</b> 연결하면 전류가 거의 흐르지 않습니다. 전압은 병렬로 잽니다.',
      live: '<b>전원이 연결된 상태에서 저항을 재면 안 됩니다.</b> 전원을 끄거나 부품을 떼어 내고 재세요.'
    };
    function stateMsg() {
      var h = s.blownMsg ? Lab.msg('bad', s.blownMsg) : '';
      if (s.dial === 'off') return h + Lab.msg('', '다이얼이 OFF입니다.');
      (res.warn || []).forEach(function (w) { if (WARN[w]) h += Lab.msg(w === 'live' ? 'bad' : 'warn', WARN[w]); });
      if (res.over) h += Lab.msg('warn', s.place === 'none' || s.target.broken ? 'OL: 두 리드 사이가 이어져 있지 않습니다.' : (D.pos[s.dial].f === 'cont' ? 'OL: 저항이 매우 크거나 끊어져 있습니다.' : '<b>OL</b>(범위 초과): 더 큰 범위로 바꾸세요. (계기에 따라 왼쪽에 1만 표시)'));
      else if (res.num < 0) h += Lab.msg('warn', '<b>− 부호</b>: 빨간 리드가 (−)쪽에 닿아 있습니다.');
      return h;
    }

    /* ───── 배우기 ───── */
    self.lesson = function () {
      function step(o) { onState = null; env.status(''); tsel.hidden = true; reset(o); }
      function live(extra) { onState = function () { env.status(stateMsg() + (extra ? extra() : '')); }; onState(); }
      var bat = function () { return { type: 'dc', E: 1.52, name: '1.5 V 건전지' }; };
      var list = [
        { title: '각 부분의 이름', body: '<ul><li><b>표시창</b>: 값과 부호가 나옵니다.</li><li><b>다이얼</b>: 잴 것과 범위를 고릅니다.</li><li><b>COM</b>: 검은 리드(항상)</li><li><b>VΩmA</b>: 전압·저항·작은 전류를 잴 때 빨간 리드</li>' + (high ? '<li><b>10A</b>: 큰 전류를 잴 때만 빨간 리드</li>' : '') + '</ul>',
          enter: function () { step({ target: bat(), marks: [[55, 28, 250, 76, ''], [108, 190, 144, 144, '다이얼', { tx: 180, below: true }], [high ? 156 : 96, 432, 48, 62, '검은 리드', { tx: high ? 180 : 116 }], [high ? 264 : 216, 432, 48, 62, '빨간 리드', { tx: high ? 282 : 244 }]].concat(high ? [[48, 432, 48, 62, '큰 전류', { tx: 72 }]] : []) }); } },
        { title: '전압 재기', body: '<p>① 다이얼 <b>V⎓</b> ② 빨간 리드 <b>VΩmA</b> ③ 재려는 곳의 <b>양 끝에 병렬</b></p><p>값을 모르면 <b>큰 범위부터</b> 시작해 OL이 되지 않는 가장 작은 범위로 내립니다. 건전지에서 20 → 2 → 200m로 바꿔 보세요.</p>',
          enter: function () { step({ target: bat(), dial: 'v20', place: 'across' }); live(); } },
        { title: '(+)(−) 방향', body: '<p>빨간 리드는 (+)쪽, 검은 리드는 (−)쪽에 댑니다. 디지털 계기는 거꾸로 대면 <b>− 부호</b>가 표시됩니다.</p><p>「빨강·검정 바꿔 대기」를 눌러 보세요.</p>',
          enter: function () { step({ target: bat(), dial: 'v2', place: 'across', reverse: true }); live(); } },
        { title: '저항 재기', body: '<p>① 다이얼 <b>Ω</b> ② <b>전원을 끊은</b> 부품의 양 끝에 댑니다.</p><p>범위의 숫자(200, 2k, 20k…)는 잴 수 있는 최댓값입니다. 표시창 오른쪽의 <b>단위(Ω, kΩ)</b>를 꼭 확인하세요. 범위를 바꿔 보세요.</p>',
          enter: function () { step({ target: { type: 'res', R: 470, name: '저항' }, dial: 'r2k', place: 'across' }); live(); } },
        { title: '통전 검사', body: '<p>다이얼을 <b>•)))</b>에 놓고 도선 양 끝에 댑니다. <b>이어져 있으면 “삐” 소리</b>, 끊어져 있으면 OL이 표시됩니다.</p><div class="row" id="wsel"></div>',
          enter: function () {
            step({ target: { type: 'wire', name: '도선 A' }, dial: 'beep', place: 'across' }); live();
            var b = Lab.buttons(document.getElementById('wsel'), [['a', '도선 A'], ['b', '도선 B']], function (k) { b.set(k); s.target = { type: 'wire', broken: k === 'b', name: '도선 ' + k.toUpperCase() }; changed(); }, 'a');
          } }
      ];
      if (high) list.push(
        { title: '교류 전압', body: '<p>교류 전원은 <b>V~</b> 범위로 잽니다. 표시값은 <b>실효값</b>입니다. 극성 구분이 없습니다.</p><p>⚠️ 가정용 콘센트(220 V)는 실습에서 직접 재지 않습니다.</p>', enter: function () { step({ target: { type: 'ac', E: 6.3 }, dial: 'ac200', place: 'across' }); live(); } },
        { title: '전류 재기 — 직렬', body: '<p>① 다이얼 <b>A⎓</b>(모르면 큰 범위부터) ② 빨간 리드를 범위에 맞는 단자로(200mA 이하 <b>VΩmA</b>, 큰 전류 <b>10A</b>) ③ <b>회로를 끊고 사이에 직렬</b>로 넣고 스위치를 닫습니다.</p>',
          enter: function () { step({ target: { type: 'circuit', E: 6, R: 330, on: true }, dial: 'a0.2', place: 'series' }); live(); } },
        { title: '⚠️ 가장 위험한 실수', body: '<p><b>전류 범위(또는 10A 단자)에 둔 채 전압을 재듯 양 끝에 대면 단락</b>됩니다.</p><p>「양 끝에 대기」를 눌러 어떻게 되는지 보고, 「퓨즈 교체」를 하세요(가상 실험에서만!).</p><p>전류를 잰 뒤에는 빨간 리드를 <b>VΩmA 단자로 되돌려</b> 놓습니다.</p>',
          enter: function () { step({ target: { type: 'circuit', E: 6, R: 330, on: true }, dial: 'a0.2', place: 'none' }); live(); } });
      list.push({ title: '마무리', body: '<ul><li>다이얼을 <b>OFF</b>로 돌립니다.</li><li>' + (high ? '빨간 리드는 VΩmA 단자에 둡니다.' : '리드를 정리합니다.') + '</li><li>범위를 바꿀 때는 리드를 먼저 뗍니다.</li></ul><p>다이얼을 OFF로 돌려 보세요.</p>', enter: function () { step({ target: bat(), dial: 'v20' }); live(); } });
      return list;
    };

    var RES_MID = [47, 100, 150, 220, 330, 470, 680, 1000, 2200, 4700, 10000], RES_HIGH = RES_MID.concat([22000, 47000, 100000]);
    function jitter(r) { var v = r * (0.96 + Math.random() * 0.08); return +v.toPrecision(3); }
    function makeTarget(kind) {
      if (kind === 'bat') { var big = Math.random() < 0.5; return { type: 'dc', E: big ? L.randInt(810, 945) / 100 : L.randInt(118, 164) / 100, name: big ? '9 V 전지' : '1.5 V 건전지' }; }
      if (kind === 'res') { var r = L.pick(high ? RES_HIGH : RES_MID); return { type: 'res', R: jitter(r), name: '저항(값을 모름)' }; }
      if (kind === 'wire') return { type: 'wire', broken: Math.random() < 0.5, name: '도선' };
      if (kind === 'ac') return { type: 'ac', E: L.randInt(40, 150) / 10 };
      if (kind === 'cv') return { type: 'circuit', E: L.pick([3, 6, 9, 12]), R: L.pick([100, 220, 330]), on: false, hideE: true };
      var E = L.pick([3, 6, 9]); return { type: 'circuit', E: E, R: Math.random() < 0.3 ? L.pick([10, 15, 22]) : L.pick([68, 100, 220, 470, 1000]), on: false, hideR: true };
    }

    /* ───── 해 보기 ───── */
    self.tryit = function () {
      var kinds = [['bat', '건전지'], ['res', '저항'], ['wire', '도선'], ['cv', '회로(전압)']].concat(high ? [['ci', '회로(전류)'], ['ac', '교류 전원']] : []);
      function fresh(k) { var f = s.fuse, m = s.blownMsg; reset({ target: makeTarget(k), dial: s.dial, red: s.red, fuse: f, blownMsg: m }); changed(); }
      return {
        help: '<p>측정 대상을 고르고 ① 다이얼 ② 빨간 리드 단자 ③ 대는 방법 순서로 해 보세요. <b>실수해도 되는 가상 실험</b>입니다. 결과를 관찰하세요.</p>',
        start: function () {
          tsel.hidden = false; Lab.clear(tsel);
          var kind = 'bat', b = Lab.buttons(tsel, kinds, function (k) { kind = k; b.set(k); fresh(k); }, kind);
          Lab.el('button', { type: 'button', text: '🔄 다른 값', on: function () { fresh(kind); } }, tsel);
          onState = function () { env.status(stateMsg()); };
          reset({ target: makeTarget(kind) }); changed();
        }
      };
    };

    /* ───── 도전하기 ───── */
    self.question = function (i) {
      var hard = env.diff === 'hard', easy = env.diff === 'easy';
      var order = high ? ['bat', 'res', 'ci', hard ? 'ac' : 'cv', 'wire'] : ['bat', 'res', 'wire', 'cv', 'res'];
      var kind = order[i % order.length], t = makeTarget(kind);
      if (high && hard && kind === 'ci' && Math.random() < 0.5) t = { type: 'circuit', E: L.pick([6, 9]), R: L.pick([10, 12, 15, 18]), on: false, hideR: true };
      tsel.hidden = true; onState = null;
      reset({ target: t });
      var f = kind === 'bat' || kind === 'cv' ? 'vdc' : kind === 'res' ? 'ohm' : kind === 'ci' ? 'adc' : kind === 'ac' ? 'vac' : 'cont';
      var si = kind === 'res' ? t.R : kind === 'ci' ? t.E / t.R : t.E;
      var best = kind === 'wire' ? 'beep' : D.bestPos(env.level, f, si);
      var unit = f === 'ohm' ? (si >= 1000 ? 'kΩ' : 'Ω') : f === 'adc' ? (si > 0.2 ? 'A' : 'mA') : 'V';
      var factor = unit === 'kΩ' ? 0.001 : unit === 'mA' ? 1000 : 1;
      var what = { bat: '이 <b>전지의 전압</b>을', res: '이 <b>저항의 저항값</b>을', wire: '이 <b>도선이 이어져 있는지</b>', cv: '회로에서 <b>저항 양 끝의 전압</b>을', ci: '회로에 <b>흐르는 전류</b>를', ac: '<b>교류 전원의 전압</b>을' }[kind];
      var wantRed = best === 'a10' ? '10A' : 'VΩ', wantPlace = kind === 'ci' ? 'series' : 'across';
      onState = function () { env.status((s.blownMsg ? Lab.msg('bad', s.blownMsg) : '') + (easy && !s.blownMsg ? stateMsg() : '')); };
      onState();
      return {
        prompt: '<p>' + what + ' 확인하세요.' + (hard ? ' 값은 모릅니다. <b>가장 알맞은 범위</b>를 고르고, 부호가 (+)로 나오게 대세요.' : '') + '</p><p style="color:var(--sub);font-size:.88rem">측정한 상태 그대로 「채점」을 누르세요.</p>',
        fields: kind === 'wire' ? [{ key: 'c', label: '도선의 상태', options: [['on', '이어짐'], ['off', '끊어짐']] }] : [{ key: 'v', label: '측정값', unit: unit }],
        hint: easy ? function () { return '다이얼: <b>' + FNAME[D.pos[best].f] + '</b> · 대는 방법: <b>' + (wantPlace === 'series' ? '직렬' : '양 끝(병렬)') + '</b>' + (wantPlace === 'series' ? ' · 스위치를 닫아야 전류가 흐릅니다.' : ''); } : null,
        retry: function () { s.damaged = false; s.fuse = {}; s.blownMsg = ''; changed(); },
        check: function (a) {
          if (s.damaged) return { ok: false, msg: '측정 중 <b>퓨즈가 끊어졌습니다</b>. 안전 실수가 있어 점수가 없습니다. 전류 범위·전류 단자는 직렬로만 연결합니다.' };
          if (s.dial === 'off' || s.place === 'none') return { pending: true, msg: '다이얼을 맞추고 리드를 댄 상태에서 채점하세요.' };
          var q = D.pos[s.dial], w = D.pos[best];
          function no(m) { return { ok: false, msg: m }; }
          if (res.warn.indexOf('jack') >= 0 || res.warn.indexOf('blown') >= 0) return no('빨간 리드의 <b>단자</b>와 퓨즈를 확인하세요. 지금 표시는 측정값이 아닙니다.');
          if (kind === 'wire') { if (q.f !== 'cont' && q.f !== 'ohm') return no('이어짐은 <b>통전(•)))</b> 또는 저항 범위로 확인합니다.'); }
          else if (q.f !== w.f) return no('<b>다이얼의 종류</b>가 다릅니다. 필요한 것: ' + FNAME[w.f]);
          if (s.red !== wantRed) return no('빨간 리드의 <b>단자</b>를 확인하세요. 이 측정에는 ' + (wantRed === '10A' ? '10A' : 'VΩmA') + ' 단자를 씁니다.');
          if (s.place !== wantPlace) return no(kind === 'ci' ? '전류는 <b>회로를 끊고 직렬</b>로 넣어 잽니다.' : '<b>양 끝에 병렬</b>로 대야 합니다.');
          if (t.type === 'circuit' && f !== 'ohm' && !t.on) return { pending: true, msg: '회로의 스위치를 닫아야 값이 나옵니다.' };
          if (kind === 'wire') { var okc = (a.c === 'on') === !t.broken; return { ok: okc, marks: { c: okc }, msg: okc ? '정답!' : '“삐” 소리(또는 0에 가까운 값)면 이어짐, OL이면 끊어짐입니다.' }; }
          if (res.over) return no('<b>OL</b>은 범위를 넘었다는 뜻입니다. 더 큰 범위를 고르세요.');
          if (!easy && s.dial !== best) return no('값은 나오지만 <b>더 알맞은 범위</b>가 있습니다. OL이 되지 않는 <b>가장 작은 범위</b>가 가장 자세합니다.');
          if (hard && res.num < 0) return no('<b>− 부호</b>가 나옵니다. 빨간 리드를 (+)쪽에 대세요.');
          var shown = res.num / q.k * factor, step = Math.max(Math.abs(shown) * 0.0005, 1e-9);
          var okv = Math.abs(a.v - shown) <= step;
          if (!okv && Math.abs(a.v + shown) <= step) return { ok: false, marks: { v: false }, msg: '<b>부호</b>를 확인하세요. 표시창에 나온 부호 그대로 적습니다.' };
          var why = Math.abs(Math.abs(a.v) - Math.abs(shown) * 1000) <= step * 1000 || Math.abs(Math.abs(a.v) - Math.abs(shown) / 1000) <= step / 1000 ? '<b>단위 환산</b>을 확인하세요. 표시창 단위는 ' + res.unit + ', 답의 단위는 ' + unit + '입니다.' : '표시창의 숫자를 <b>그대로</b> 읽고 단위를 ' + unit + '(으)로 맞추세요.';
          return { ok: okv, marks: { v: okv }, msg: okv ? '정답!' : why };
        },
        solution: function () {
          s.fuse = {}; s.blownMsg = ''; s.damaged = false; s.dial = best; s.red = wantRed; s.place = wantPlace; s.reverse = false;
          if (t.type === 'circuit') t.on = true;
          changed(); s.damaged = false;
          return '다이얼 <b>' + posName(best) + '</b> · 빨간 리드 <b>' + (wantRed === '10A' ? '10A' : 'VΩmA') + '</b> · <b>' + (wantPlace === 'series' ? '직렬' : '병렬') + '</b>' +
            (kind === 'wire' ? '<br>이 도선은 <b>' + (t.broken ? '끊어져' : '이어져') + '</b> 있습니다.' : '<br>표시 <b>' + res.text + ' ' + res.unit + '</b> = <b>' + +(res.num / D.pos[best].k * factor).toPrecision(4) + ' ' + unit + '</b>');
        }
      };
    };

    compute(); draw();
    return self;
  }

  Lab.register({
    id: 'multimeter', name: '멀티미터', icon: '📟',
    spec: function (level) { return '디지털 멀티미터(3½자리, 수동 범위) · ' + (level === 'high' ? '직류·교류 전압, 직류 전류, 저항, 통전' : '직류 전압, 저항, 통전') + ' (실제 계기의 단자·범위는 기종마다 다름)'; },
    levels: function (level) { return { easy: '상태 안내·힌트 있음', normal: '알맞은 범위까지 고르기', hard: level === 'high' ? '교류·10A 포함, 안내 없음' : '안내 없음, 극성까지' }; },
    create: create
  });
})();

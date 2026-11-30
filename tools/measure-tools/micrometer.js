/* 마이크로미터(0~25 mm, 피치 0.5 mm, 심블 50칸). s.d = 앤빌–스핀들 실제 간격(mm), 눈금에 보이는 값 = d + 영점 오차 */
(function () {
  'use strict';
  var L = window.LabLogic, S = Lab.svg, PRESS = 0.15, K = 80, EDGE = 560, MID = 220, DY = 30;
  var f2 = function (v) { return L.fix(v, 2); };

  function create(stage, env) {
    var s = { d: 12, zero: 0, obj: null, lock: false, showObj: true, canMove: true, marks: null, anim: 0 };
    var self = {}, onState = null;

    var b1 = Lab.el('div', { class: 'box' }, stage);
    Lab.el('h3', { text: '전체 모습 — 심블(회전하는 통)을 좌우로 끌면 돌아갑니다' }, b1);
    var over = S('svg', { class: 'draw', viewBox: '-22 -24 118 58', id: 'overview' }, b1);
    var r1 = Lab.el('div', { class: 'row' }, b1);
    var b2 = Lab.el('div', { class: 'box' }, stage);
    Lab.el('h3', { text: '눈금 확대 — 오른쪽 심블을 위아래로 끌어 돌릴 수 있습니다' }, b2);
    var lens = S('svg', { class: 'draw', viewBox: '0 0 1000 440', id: 'lens' }, b2);

    Lab.el('span', { class: 'lab', text: '심블 돌리기(mm)' }, r1);
    var nudges = [-0.5, -0.01, 0.01, 0.5].map(function (dv) {
      return Lab.el('button', { type: 'button', 'data-step': dv, text: (dv > 0 ? '+' : '−') + Math.abs(dv), on: function () { stop(); move(s.d + dv); } }, r1);
    });
    var ratBtn = Lab.el('button', { type: 'button', class: 'primary', id: 'ratchet', text: '🔧 래칫 돌려 조이기', on: ratchet }, r1);
    var lockBtn = Lab.el('button', { type: 'button', id: 'lock', text: '🔓 클램프', on: function () { stop(); s.lock = !s.lock; changed(); } }, r1);
    var zeroBtn = Lab.el('button', { type: 'button', id: 'zero', text: '영점 확인(물체 빼기)', on: function () { stop(); s.showObj = !s.showObj; s.lock = false; if (!s.showObj) { s.saved = s.d; s.d = 1.5; } else s.d = s.saved; changed(); } }, r1);

    function size() { return s.obj && s.showObj ? s.obj.size : 0; }
    function contact() { return Math.abs(s.d - size()) < 0.005; }
    function pressed() { return s.d < size() - 0.005; }
    function stop() { if (s.anim) { cancelAnimationFrame(s.anim); s.anim = 0; } }
    function changed(click) {
      draw(click);
      if (self.onChange) self.onChange();
      if (onState) onState();
    }
    function move(v) {
      if (s.lock || !s.canMove) return;
      var min = Math.max(size() ? size() - PRESS : 0, 0), nv = Math.min(25, Math.max(min, L.round(v, 0.01)));
      if (Math.abs(nv - s.d) < 1e-9) return;
      s.d = nv; changed();
    }
    /* 래칫: 닿으면 헛돌아 더 조여지지 않는다 */
    function ratchet() {
      if (s.lock || !s.canMove || s.anim) return;
      if (pressed()) { env.status(Lab.msg('warn', '이미 눌려 있습니다. 심블을 <b>반대로 돌려 푼 다음</b> 래칫으로 다시 조이세요.')); return; }
      var from = s.d, to = size(), dur = Math.min(1100, 250 + (from - to) * 60), t0 = null;
      function tick(t) {
        if (t0 === null) t0 = t;
        var u = Math.min(1, (t - t0) / dur), e = 1 - (1 - u) * (1 - u);
        s.d = u === 1 ? to : L.round(from + (to - from) * e, 0.01);
        if (u < 1) { s.anim = requestAnimationFrame(tick); changed(); }
        else { s.anim = 0; changed(true); }
      }
      s.anim = requestAnimationFrame(tick);
    }

    function line(g, x1, y1, x2, y2, w, c) { return S('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: c || '#16202b', 'stroke-width': w }, g); }

    function draw(click) {
      var v = s.d + s.zero;
      Lab.clear(over);
      S('path', { d: 'M -14 -7 L -5 -7 L -5 8 Q -5 16 4 16 L 20 16 Q 28 16 28 6 L 28 -7 L 34 -7 L 34 8 Q 34 28 16 28 L 4 28 Q -14 28 -14 10 Z', fill: '#38495c', stroke: '#1f2a36', 'stroke-width': 0.4 }, over);
      S('rect', { x: -5, y: -3, width: 5, height: 6, fill: '#c9d2dc', stroke: '#45566a', 'stroke-width': 0.35, id: 'anvil' }, over);
      if (s.obj && s.showObj) S('rect', { x: 0, y: -7, width: s.obj.size, height: 14, rx: Math.min(2, s.obj.size / 3), fill: pressed() ? '#e08a62' : '#e8b562', stroke: '#9a6a1f', 'stroke-width': 0.35, id: 'object' }, over);
      S('rect', { x: s.d, y: -2.6, width: 34 - s.d, height: 5.2, fill: '#c9d2dc', stroke: '#45566a', 'stroke-width': 0.35 }, over);
      S('rect', { x: 34, y: -5, width: Math.max(0.1, v) + 1, height: 10, fill: '#e8edf3', stroke: '#45566a', 'stroke-width': 0.35 }, over);
      line(over, 34, 0, 34 + Math.max(0, v), 0, 0.18);
      for (var u = 0; u <= v + 1e-9; u += 0.5) {
        var whole = Math.abs(u - Math.round(u)) < 1e-9;
        line(over, 34 + u, 0, 34 + u, whole ? (u % 5 === 0 ? -3.6 : -2.4) : 2.2, 0.12);
      }
      var g = S('g', { id: 'thimble' }, over), x = 34 + v;
      S('polygon', { points: [[x, -6], [x + 5, -9], [x + 22, -9], [x + 22, 9], [x + 5, 9], [x, 6]].join(' '), fill: '#aebccc', stroke: '#45566a', 'stroke-width': 0.4 }, g);
      var t = ((v * 100) % 50 + 50) % 50;
      for (var j = Math.floor(t) - 8; j <= t + 8; j++) { var y = -(j - t) * 0.9; if (Math.abs(y) < 6.5) line(g, x + 0.3, y, x + (j % 5 === 0 ? 3.8 : 2.4), y, 0.14); }
      for (var q = 8; q < 21; q += 1.6) line(g, x + q, -8.6, x + q, 8.6, 0.18, '#6f8197');
      S('rect', { x: x + 22, y: -4.5, width: 8, height: 9, rx: 1, fill: click ? '#ffb300' : '#7f93a8', stroke: '#45566a', 'stroke-width': 0.35, id: 'ratchet-part' }, g);
      S('rect', { x: x - 2, y: -14, width: 34, height: 28, fill: 'transparent' }, g);
      Lab.drag(over, g, { start: function () { stop(); s.d0 = s.d; }, move: function (dx) { move(s.d0 + dx); } });
      S('circle', { cx: 31, cy: 8.5, r: 2.4, fill: s.lock ? '#c8362f' : '#c9d2dc', stroke: '#45566a', 'stroke-width': 0.35 }, over);
      if (click) S('text', { x: x + 26, y: -12, 'font-size': 4.5, 'font-weight': 700, 'text-anchor': 'middle', fill: '#a86200', text: '딸깍, 딸깍!' }, over);
      if (s.marks) { var layer = S('g', {}, over); s.marks.forEach(function (m) { Lab.callout(layer, m[0], m[1], m[2], m[3], m[4], Object.assign({ fs: 4 }, m[5])); }); }
      drawLens();
      lockBtn.textContent = s.lock ? '🔒 클램프 잠김' : '🔓 클램프'; lockBtn.classList.toggle('on', s.lock);
      nudges.forEach(function (b) { b.disabled = s.lock || !s.canMove; });
      ratBtn.disabled = s.lock || !s.canMove;
      zeroBtn.textContent = s.showObj ? '영점 확인(물체 빼기)' : '물체 다시 끼우기';
    }

    function drawLens() {
      Lab.clear(lens);
      var v = s.d + s.zero, X = function (u) { return EDGE - 10 - (v - u) * K; }, edge = EDGE;
      S('rect', { x: 0, y: 0, width: 1000, height: 440, fill: '#fff' }, lens);
      S('rect', { x: Math.max(0, X(-0.6)), y: 70, width: edge - Math.max(0, X(-0.6)), height: 300, fill: '#e8edf3' }, lens);
      line(lens, Math.max(0, X(-0.6)), MID, edge, MID, 3);
      for (var c = Math.max(0, Math.ceil((v - 8) * 2)); c / 2 <= v + 1e-9; c++) {
        var u = c / 2, x = X(u), whole = c % 2 === 0;
        var ln = line(lens, x, MID, x, whole ? MID - (u % 5 === 0 ? 110 : 75) : MID + 70, 3);
        ln.setAttribute('class', 'st');
        if (whole && u % 5 === 0) S('text', { x: x, y: MID - 125, 'font-size': 46, 'font-weight': 700, 'text-anchor': 'middle', fill: '#16202b', text: u }, lens);
      }
      var g = S('g', { id: 'lens-thimble' }, lens);
      S('polygon', { points: [[edge, 44], [edge + 190, 0], [1000, 0], [1000, 440], [edge + 190, 440], [edge, 396]].join(' '), fill: '#dbe4ee', stroke: '#45566a', 'stroke-width': 3 }, g);
      var t = ((v * 100) % 50 + 50) % 50;
      for (var j = Math.floor(t) - 7; j <= t + 7; j++) {
        var y = MID - (j - t) * DY; if (y < 46 || y > 394) continue;
        var five = ((j % 5) + 5) % 5 === 0;
        line(g, edge, y, edge + (five ? 100 : 65), y, 3);
        if (five) S('text', { x: edge + 118, y: y + 14, 'font-size': 40, 'font-weight': 700, fill: '#16202b', text: ((j % 50) + 50) % 50 }, g);
      }
      S('rect', { x: edge - 20, y: 0, width: 460, height: 440, fill: 'transparent' }, g);
      Lab.drag(lens, g, { free: true, start: function () { stop(); s.d1 = s.d; }, move: function (dx, dy) { move(s.d1 + dy / DY * 0.01); } });
      S('text', { x: 14, y: 420, 'font-size': 28, fill: '#52606d', text: '슬리브: 위 1 mm, 아래 0.5 mm 눈금' }, lens);
      S('text', { x: 986, y: 428, 'font-size': 28, 'text-anchor': 'end', fill: '#52606d', text: '심블 1칸 = 0.01 mm' }, lens);
    }

    function readSolution(zero) {
      var p = L.micro.parts(s.d + zero);
      var txt = '슬리브 <b>' + f2(p.sleeve) + ' mm</b>' + (p.half ? '(0.5 mm 눈금이 보임)' : '') + ' + 심블 ' + p.thimble + '칸 <b>' + f2(p.thimble / 100) + ' mm</b> = <b>' + f2(p.value) + ' mm</b>';
      if (Math.abs(zero) > 1e-9) txt += '<br>영점 오차 <b>' + (zero > 0 ? '+' : '') + f2(zero) + ' mm</b> → 참값 = ' + f2(p.value) + ' − (' + f2(zero) + ') = <b>' + f2(p.value - zero) + ' mm</b>';
      return txt;
    }
    var WHY = {
      zeroMissed: '눈금에 보이는 값을 그대로 적었습니다. <b>영점 오차를 빼야</b> 합니다. 「영점 확인」 후 래칫으로 닫아 보세요.',
      zeroSign: '영점 오차의 <b>부호가 반대</b>입니다. 참값 = 읽은 값 − 영점 오차.',
      halfMissed: '<b>0.5 mm 눈금</b>을 놓쳤습니다. 기준선 아래쪽 눈금이 심블 앞에 나와 있는지 확인하세요.',
      halfExtra: '<b>0.5 mm를 더 더했습니다.</b> 아래쪽 눈금이 마지막 1 mm 눈금보다 오른쪽에 보일 때만 0.5를 더합니다.',
      sleeveOff: '<b>슬리브의 1 mm 눈금</b>을 다시 세어 보세요.',
      lcWrong: '<b>심블 한 칸은 0.01 mm</b>입니다. 예: 23칸 = 0.23 mm.',
      lineOff: '<b>기준선과 만나는 심블 눈금</b>을 다시 보세요.',
      other: '① 슬리브(1 mm와 0.5 mm 눈금) → ② 기준선과 만나는 심블 눈금 × 0.01 → ③ 더하기 순서로 다시 읽어 보세요.'
    };

    self.lesson = function () {
      function set(o) {
        stop(); s.obj = o.obj || null; s.showObj = true; s.zero = o.zero || 0; s.d = o.d; s.marks = o.marks || null; s.lock = false; s.canMove = true; zeroBtn.hidden = true; env.status(''); onState = null; draw();
      }
      function live() {
        onState = function () {
          env.status(pressed() ? Lab.msg('bad', '심블을 너무 세게 돌렸습니다. 물체가 눌려 값이 작게 나옵니다. 푼 뒤 래칫으로 조이세요.')
            : contact() ? Lab.msg('ok', '알맞게 닿았습니다. 클램프로 고정하고 눈금을 읽습니다.') : Lab.msg('', '래칫 버튼을 눌러 닿게 해 보세요.'));
        }; onState();
      }
      var ex = env.level === 'mid' ? 6.28 : 7.83, p = L.micro.parts(ex);
      return [
        { title: '각 부분의 이름', body: '<ul><li><b>앤빌</b>(고정면)과 <b>스핀들</b>(움직이는 면) 사이에 물체를 끼웁니다.</li><li><b>슬리브</b>: 고정 눈금</li><li><b>심블</b>: 돌리는 눈금</li><li><b>래칫</b>: 마지막에 조이는 손잡이</li><li><b>클램프</b>: 스핀들 고정</li></ul><p>손은 <b>프레임</b>을 잡습니다.</p>',
          enter: function () { set({ d: 8, marks: [[-7, -5, 9, 10, '앤빌'], [12, -5, 12, 10, '스핀들'], [33, -7, 10, 14, '슬리브'], [42, -11, 22, 22, '심블'], [63.5, -6, 10, 12, '래칫', { below: true }], [27, 5, 8, 8, '클램프', { below: true }], [-13, 17, 22, 11, '프레임', { below: true }]] }); } },
        { title: '한 바퀴와 눈금', body: '<p>심블을 <b>한 바퀴</b> 돌리면 스핀들이 <b>0.5 mm</b> 움직입니다.</p><p>심블 둘레는 <b>50칸</b>이므로 한 칸은 0.5 ÷ 50 = <b>0.01 mm</b>입니다.</p><p>+0.5 버튼과 +0.01 버튼을 눌러 눈금의 변화를 보세요.</p>', enter: function () { set({ d: 5 }); } },
        { title: '영점 확인', body: '<p>앤빌과 스핀들 면을 닦고, <b>래칫으로</b> 닫아 심블의 0이 기준선에 오는지 확인합니다.</p>' + (env.level === 'high' ? '<p>어긋난 만큼이 <b>영점 오차</b>입니다. 이 기구는 닫으면 <b>+0.03 mm</b>를 가리킵니다. 참값 = 읽은 값 − 영점 오차.</p><p>심블 0이 기준선 <b>아래</b>면 +, <b>위</b>면 −입니다.</p>' : '<p>래칫 버튼을 눌러 닫아 보세요.</p>'),
          enter: function () { set({ d: 1.2, zero: env.level === 'high' ? 0.03 : 0 }); } },
        { title: '물체 끼우고 조이기', body: '<p>① 심블을 돌려 닿기 직전까지 좁힌 뒤 ② <b>래칫</b>을 돌려 \'딸깍\' 소리가 2~3번 나면 멈춥니다.</p><p>심블을 끝까지 세게 돌리면 안 됩니다. 시험 삼아 +·− 버튼과 래칫을 비교해 보세요.</p>', enter: function () { set({ d: 14, obj: { size: ex } }); live(); } },
        { title: '눈금 읽기 ① 슬리브', body: '<p>심블 앞에 <b>드러난 마지막 눈금</b>까지 읽습니다. 위쪽은 1 mm, 아래쪽은 0.5 mm 눈금입니다.</p><p>여기서는 <b>' + f2(p.sleeve) + ' mm</b>입니다.</p>', enter: function () { set({ d: ex, obj: { size: ex } }); } },
        { title: '눈금 읽기 ② 심블', body: '<p>슬리브의 <b>기준선</b>(가로선)과 만나는 심블 눈금을 읽습니다.</p><p><b>' + p.thimble + '칸 × 0.01 mm = ' + f2(p.thimble / 100) + ' mm</b></p>', enter: function () { set({ d: ex, obj: { size: ex } }); } },
        { title: '두 값을 더하기', body: '<p>' + f2(p.sleeve) + ' mm + ' + f2(p.thimble / 100) + ' mm = <b>' + f2(ex) + ' mm</b></p>', enter: function () { set({ d: ex, obj: { size: ex } }); } },
        { title: '자주 하는 실수: 0.5 mm', body: '<p>심블 값이 같아도 <b>아래쪽 0.5 mm 눈금</b>이 보이는지에 따라 0.5 mm가 달라집니다.</p><div class="row" id="half"></div>',
          enter: function () {
            set({ d: 4.23 });
            var box = document.getElementById('half'), b = Lab.buttons(box, [['4.23', '4.23 mm'], ['4.73', '4.73 mm']], function (k) { s.d = +k; b.set(k); draw(); }, '4.23');
          } }
      ];
    };

    function randomSize() { return L.randInt(150, env.level === 'mid' ? 1200 : 1900) / 100; }

    self.tryit = function () {
      function fresh() { stop(); s.obj = { size: randomSize() }; s.showObj = true; s.d = Math.min(25, L.round(s.obj.size + 3 + Math.random() * 2, 0.01)); s.lock = false; s.canMove = true; s.marks = null; zeroBtn.hidden = false; changed(); }
      return {
        help: '<p>① 심블로 좁히고 ② <b>래칫</b>으로 조인 뒤 ③ 눈금을 읽어 아래에 적으세요.</p><div id="try-opt" class="row"></div>',
        start: function () {
          var box = document.getElementById('try-opt');
          Lab.el('button', { type: 'button', text: '🔄 다른 물체', on: fresh }, box);
          if (env.level === 'high') {
            var z = Lab.el('button', { type: 'button', id: 'zerr', text: '영점 오차 넣기', on: function () { s.zero = s.zero ? 0 : L.pick([-1, 1]) * L.randInt(1, 6) / 100; z.classList.toggle('on', !!s.zero); changed(); } }, box);
          }
          onState = function () {
            if (!s.showObj) env.status(Lab.msg('warn', contact() ? '닫힌 상태입니다. 기준선과 심블 0의 위치를 보세요.' : '영점 확인: 래칫으로 닫으세요.'));
            else env.status(pressed() ? Lab.msg('bad', '물체가 눌렸습니다! 푼 다음 래칫으로 조이세요.') : contact() ? Lab.msg('ok', '알맞게 닿았습니다. 눈금을 읽어 보세요.') : Lab.msg('', '아직 틈이 있습니다.'));
          };
          fresh();
        },
        fields: [{ key: 'v', label: '내가 잰 두께', unit: 'mm' }],
        check: function (a) {
          if (!s.showObj) return { pending: true, msg: '물체를 다시 끼우고 확인하세요.' };
          if (!contact()) return { pending: true, msg: pressed() ? '물체가 눌려 있습니다. 풀고 래칫으로 다시 조이세요.' : '스핀들이 아직 닿지 않았습니다.' };
          var r = L.micro.diagnose(a.v, { value: s.d, shown: s.d + s.zero });
          return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '정확합니다! ' + readSolution(s.zero) : WHY[r.code] };
        },
        solution: function () { return s.showObj && contact() ? readSolution(s.zero) : '먼저 래칫으로 알맞게 닿게 하세요.'; }
      };
    };

    self.question = function () {
      var hard = env.diff === 'hard', easy = env.diff === 'easy';
      stop();
      var target = randomSize();
      if (hard) { /* 0.5 mm 눈금 근처의 헷갈리는 값 */
        var half = L.randInt(4, env.level === 'mid' ? 23 : 37) * 50;
        target = (half + L.pick([-4, -3, -2, 2, 3, 4, 50 - 3, 50 - 2])) / 100;
      }
      s.obj = { size: target }; s.showObj = true; s.lock = false; s.marks = null; onState = null;
      s.zero = hard && env.level === 'high' ? L.pick([-1, 1]) * L.randInt(1, 6) / 100 : 0;
      s.canMove = !easy; s.d = easy ? target : Math.min(25, L.round(target + 2 + Math.random() * 3, 0.01));
      zeroBtn.hidden = !s.zero; draw();
      if (!easy) { onState = function () { env.status(pressed() && s.showObj ? Lab.msg('bad', '물체가 눌렸습니다.') : ''); }; }
      var zero = s.zero;
      return {
        prompt: easy ? '<p>래칫으로 알맞게 조인 상태입니다. 순서대로 읽어 보세요.</p>' : '<p><b>래칫</b>으로 물체를 알맞게 문 뒤 두께를 읽으세요.</p>' + (zero ? '<p>⚠️ 이 기구는 영점이 맞지 않을 수 있습니다.</p>' : ''),
        fields: easy ? [{ key: 'a', label: '① 슬리브에서 읽는 값', unit: 'mm' }, { key: 'b', label: '② 심블에서 읽는 값', unit: 'mm' }, { key: 'v', label: '③ 측정값(①+②)', unit: 'mm' }]
          : [{ key: 'v', label: '물체의 두께', unit: 'mm' }],
        check: function (a) {
          if (!s.showObj) return { pending: true, msg: '물체를 다시 끼우세요.' };
          if (!contact()) return { pending: true, msg: pressed() ? '물체가 눌려 있습니다. 풀고 래칫으로 다시 조이세요.' : '먼저 래칫으로 닿게 하세요.' };
          var r = L.micro.diagnose(a.v, { value: target, shown: target + zero });
          if (!easy) return { ok: r.ok, marks: { v: r.ok }, msg: r.ok ? '정답!' : WHY[r.code] };
          var p = L.micro.parts(target), ma = Math.abs(a.a - p.sleeve) < 0.001, mb = Math.abs(a.b - p.thimble / 100) < 0.001, ok = ma && mb && r.ok;
          var why = !ma ? (Math.abs(a.a - p.sleeve + 0.5) < 0.001 ? WHY.halfMissed : Math.abs(a.a - p.sleeve - 0.5) < 0.001 ? WHY.halfExtra : WHY.sleeveOff) : !mb ? (Math.abs(a.b - p.thimble) < 0.001 ? '칸 수가 아니라 <b>mm 값</b>(칸 수 × 0.01)을 적습니다.' : WHY.lineOff) : '①과 ②의 합을 다시 계산하세요.';
          return { ok: ok, marks: { a: ma, b: mb, v: r.ok }, msg: ok ? '정답!' : why };
        },
        solution: function () { stop(); s.showObj = true; s.d = target; draw(); return readSolution(zero); }
      };
    };
    self.destroy = stop;
    zeroBtn.hidden = true;
    draw();
    return self;
  }

  Lab.register({
    id: 'micrometer', name: '마이크로미터', icon: '🔩',
    spec: function () { return '측정 범위 0~25 mm · 심블 1바퀴 = 0.5 mm, 50칸 → 최소 측정 단위 0.01 mm'; },
    levels: function (level) {
      return { easy: '단계별로 읽기', normal: '래칫으로 물려 읽기', hard: level === 'high' ? '0.5 mm 함정 + 영점 오차' : '0.5 mm 눈금 근처의 함정 값' };
    },
    create: create
  });
})();

/* 공통 틀: 기구 선택, 중/고, 배우기·해 보기·도전하기, 채점. 기구는 Lab.register 로 끼운다.
   tool = { id, name, icon, spec(level, diff, mode), levels:{easy,normal,hard}(level), create(stage, env) → view }
   view = { lesson() → [{title, body, enter()}], tryit() → {help, fields?, check?(vals), solution?()},
            question(i) → {prompt, fields, check(vals) → {ok, msg, pending, marks}, solution() → html, hint?()}, destroy?() } */
(function () {
  'use strict';
  var Lab = window.Lab = { tools: [], N: 5 };
  var NS = 'http://www.w3.org/2000/svg';
  Lab.register = function (t) { Lab.tools.push(t); };

  Lab.svg = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(e);
    return e;
  };
  Lab.el = function (tag, attrs, parent) {
    var e = document.createElement(tag);
    for (var k in attrs) {
      if (k === 'html') e.innerHTML = attrs[k]; else if (k === 'text') e.textContent = attrs[k];
      else if (k === 'on') e.addEventListener('click', attrs[k]); else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  };
  Lab.clear = function (e) { while (e.firstChild) e.removeChild(e.firstChild); };
  /* 버튼 묶음. items: [[key, label]] */
  Lab.buttons = function (parent, items, onPick, current) {
    var map = {};
    items.forEach(function (it) {
      map[it[0]] = Lab.el('button', { type: 'button', text: it[1], 'data-k': it[0], on: function () { onPick(it[0]); } }, parent);
    });
    var api = { map: map, set: function (k) { for (var q in map) { map[q].classList.toggle('on', q === String(k)); map[q].setAttribute('aria-pressed', q === String(k)); } } };
    if (current !== undefined) api.set(current);
    return api;
  };
  /* SVG 끌기: move(dx, dy) 는 SVG 좌표 단위의 처음부터의 이동량 */
  Lab.drag = function (svg, target, h) {
    target.classList.add('drag'); svg.classList.add(h.free ? 'dragfree' : 'dragx');
    target.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      var m = svg.getScreenCTM(); if (!m) return;
      var x0 = ev.clientX, y0 = ev.clientY, sx = m.a, sy = m.d;
      if (h.start) h.start();
      function mv(e) { if (e.pointerId === ev.pointerId) h.move((e.clientX - x0) / sx, (e.clientY - y0) / sy); }
      function up(e) {
        if (e.pointerId !== ev.pointerId) return;
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (h.end) h.end();
      }
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  };
  /* 배우기에서 부위를 가리키는 표시 */
  Lab.callout = function (layer, x, y, w, h, label, o) {
    o = o || {};
    var fs = o.fs || 6, sw = fs / 6;
    Lab.svg('rect', { x: x, y: y, width: w, height: h, rx: fs / 2, fill: 'rgba(255,179,0,.14)', stroke: '#e08600', 'stroke-width': sw, 'stroke-dasharray': (3 * sw) + ' ' + (2 * sw), 'pointer-events': 'none' }, layer);
    if (!label) return;
    var ty = o.below ? y + h + fs * 1.25 : y - fs * 0.45, tx = o.tx !== undefined ? o.tx : x + w / 2;
    Lab.svg('text', { x: tx, y: ty, 'text-anchor': o.anchor || 'middle', 'font-size': fs, 'font-weight': 700, fill: '#8a4b00', stroke: '#fff', 'stroke-width': fs / 4, 'paint-order': 'stroke', text: label }, layer);
  };
  Lab.msg = function (kind, html) { return '<div class="msg ' + kind + '">' + html + '</div>'; };
  Lab.num = function (s) { s = String(s).trim().replace(/,/g, '.').replace(/−/g, '-'); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN; };

  var st = { tool: 'vernier', level: 'mid', mode: 'learn', diff: 'easy' };
  var view = null, quiz = null, $ = function (id) { return document.getElementById(id); };
  var MODES = [['learn', '① 배우기'], ['try', '② 해 보기'], ['challenge', '③ 도전하기']];
  var DIFFS = [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']];
  var LEVELS = [['mid', '중학생'], ['high', '고등학생']];

  function tool() { return Lab.tools.filter(function (t) { return t.id === st.tool; })[0] || Lab.tools[0]; }
  function readHash() {
    var p = location.hash.replace(/^#/, '').split('/');
    if (Lab.tools.some(function (t) { return t.id === p[0]; })) st.tool = p[0];
    if (p[1] === 'mid' || p[1] === 'high') st.level = p[1];
    if (MODES.some(function (m) { return m[0] === p[2]; })) st.mode = p[2];
    if (DIFFS.some(function (m) { return m[0] === p[3]; })) st.diff = p[3];
  }
  function go(patch) {
    for (var k in patch) st[k] = patch[k];
    var h = '#' + st.tool + '/' + st.level + '/' + st.mode + (st.mode === 'challenge' ? '/' + st.diff : '');
    if (location.hash !== h) history.replaceState(null, '', h);
    render();
  }
  function bar(id, items, key) {
    var box = $(id); Lab.clear(box);
    if (items) Lab.buttons(box, items, function (k) { var p = {}; p[key] = k; go(p); }, st[key]);
  }
  /* status: 기구가 지금 상태를 알려 주는 곳 */
  function setStatus(html) { var s = $('status'); if (s && s.innerHTML !== html) s.innerHTML = html; }

  function render() {
    if (view && view.destroy) view.destroy();
    var t = tool();
    document.body.setAttribute('data-mode', st.mode);
    bar('tools', Lab.tools.map(function (x) { return [x.id, x.icon + ' ' + x.name]; }), 'tool');
    bar('level', LEVELS, 'level'); bar('mode', MODES, 'mode');
    bar('diff', st.mode === 'challenge' ? DIFFS : null, 'diff');
    $('spec').textContent = t.spec(st.level, st.diff, st.mode) + (st.mode === 'challenge' ? ' · ' + t.levels(st.level)[st.diff] : '');
    Lab.clear($('stage')); Lab.clear($('panel'));
    view = t.create($('stage'), { level: st.level, diff: st.diff, mode: st.mode, status: setStatus });
    ({ learn: learnPanel, try: tryPanel, challenge: challengePanel })[st.mode]();
  }

  function learnPanel() {
    var steps = view.lesson(), i = 0, p = $('panel');
    function show() {
      Lab.clear(p);
      var c = Lab.el('div', { class: 'card' }, p), d = Lab.el('div', { class: 'dots' }, c);
      steps.forEach(function (_, k) { Lab.el('i', k <= i ? { class: 'on' } : {}, d); });
      Lab.el('h2', { text: (i + 1) + '. ' + steps[i].title }, c);
      Lab.el('div', { html: steps[i].body }, c);
      Lab.el('div', { id: 'status' }, c);
      var r = Lab.el('div', { class: 'row' }, c);
      var b = Lab.el('button', { text: '◀ 이전', id: 'prev', on: function () { i--; show(); } }, r); b.disabled = i === 0;
      if (i < steps.length - 1) Lab.el('button', { class: 'primary', id: 'next', text: '다음 ▶', on: function () { i++; show(); } }, r);
      else Lab.el('button', { class: 'primary', id: 'next', text: '해 보기로 ▶', on: function () { go({ mode: 'try' }); } }, r);
      steps[i].enter();
    }
    show();
  }

  function fieldsUI(parent, fields) {
    var inputs = {};
    fields.forEach(function (f) {
      var w = Lab.el('div', { class: 'field' }, parent);
      Lab.el('label', { text: f.label, for: 'f-' + f.key }, w);
      if (f.options) {
        var box = Lab.el('div', { class: 'seg', id: 'f-' + f.key }, w), val = { v: null };
        var b = Lab.buttons(box, f.options, function (k) { if (val.lock) return; val.v = k; b.set(k); });
        inputs[f.key] = { get: function () { return val.v; }, el: box, lock: function (x) { val.lock = x; } };
      } else {
        var inp = Lab.el('input', { id: 'f-' + f.key, type: 'text', inputmode: 'decimal', autocomplete: 'off' }, w);
        Lab.el('span', { text: f.unit || '' }, w);
        inputs[f.key] = { get: function () { return inp.value.trim() === '' ? null : Lab.num(inp.value); }, el: inp, lock: function (x) { inp.disabled = x; } };
      }
    });
    return inputs;
  }
  function values(inputs) {
    var v = {};
    for (var k in inputs) { var x = inputs[k].get(); if (x === null || (typeof x === 'number' && isNaN(x))) return null; v[k] = x; }
    return v;
  }
  function mark(inputs, marks) { for (var k in inputs) { inputs[k].el.classList.remove('ok', 'bad'); if (marks && k in marks) inputs[k].el.classList.add(marks[k] ? 'ok' : 'bad'); } }
  function onEnter(inputs, fn) { for (var k in inputs) inputs[k].el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fn(); } }); }

  function tryPanel() {
    var p = $('panel');
    var info = Lab.el('div', { class: 'card' }, p);
    var cfg = view.tryit();
    Lab.el('h2', { text: '직접 해 보기' }, info);
    Lab.el('div', { html: cfg.help }, info);
    Lab.el('div', { id: 'status' }, info);
    if (cfg.start) cfg.start();
    if (!cfg.fields) return;
    var c = Lab.el('div', { class: 'card' }, p);
    var inputs = fieldsUI(c, cfg.fields), r = Lab.el('div', { class: 'row' }, c), out = Lab.el('div', { id: 'result' }, c);
    function check() {
      var v = values(inputs);
      if (!v) { out.innerHTML = Lab.msg('warn', '읽은 값을 숫자로 적어 주세요.'); return; }
      var res = cfg.check(v);
      mark(inputs, res.pending ? null : res.marks);
      out.innerHTML = Lab.msg(res.pending ? 'warn' : res.ok ? 'ok' : 'bad', res.msg);
    }
    Lab.el('button', { class: 'primary', id: 'check', text: '확인', on: check }, r);
    Lab.el('button', { id: 'reveal', text: '정답 보기', on: function () { out.innerHTML = Lab.msg('', cfg.solution()); } }, r);
    onEnter(inputs, check);
    view.onChange = function () { out.innerHTML = ''; mark(inputs, null); };
  }

  function bestKey() { return 'mtools-best-' + st.tool + '-' + st.level + '-' + st.diff; }
  function challengePanel() { quiz = { i: 0, score: 0, log: [] }; ask(); }
  function ask() {
    var p = $('panel'); Lab.clear(p);
    var q = view.question(quiz.i), graded = false;
    Lab.q = q;
    var c = Lab.el('div', { class: 'card' }, p);
    var d = Lab.el('div', { class: 'dots' }, c);
    for (var k = 0; k < Lab.N; k++) Lab.el('i', k <= quiz.i ? { class: 'on' } : {}, d);
    Lab.el('h2', { text: '문제 ' + (quiz.i + 1) + ' / ' + Lab.N + ' · 점수 ' + quiz.score }, c);
    Lab.el('div', { html: q.prompt, id: 'prompt' }, c);
    Lab.el('div', { id: 'status' }, c);
    var inputs = fieldsUI(c, q.fields), r = Lab.el('div', { class: 'row' }, c), out = Lab.el('div', { id: 'result' }, c);
    var bCheck = Lab.el('button', { class: 'primary', id: 'check', text: '채점', on: check }, r);
    if (q.hint) Lab.el('button', { id: 'hint', text: '💡 힌트', on: function () { out.innerHTML = Lab.msg('warn', q.hint()); } }, r);
    var after = Lab.el('div', { class: 'row' }, c);
    function check() {
      if (bCheck.disabled) return;
      var v = values(inputs);
      if (!v) { out.innerHTML = Lab.msg('warn', '빈칸을 모두 채워 주세요(숫자).'); return; }
      var res = q.check(v);
      if (res.pending) { out.innerHTML = Lab.msg('warn', res.msg); return; }
      mark(inputs, res.marks);
      var first = !graded; graded = true;
      if (first) { if (res.ok) quiz.score++; quiz.log.push(res.ok); c.querySelector('h2').textContent = '문제 ' + (quiz.i + 1) + ' / ' + Lab.N + ' · 점수 ' + quiz.score; }
      out.innerHTML = Lab.msg(res.ok ? 'ok' : 'bad', res.msg + (!first && res.ok ? ' (다시 풀기는 점수에 들어가지 않습니다)' : ''));
      bCheck.disabled = true; for (var k in inputs) inputs[k].lock(true);
      Lab.clear(after);
      if (!res.ok) {
        Lab.el('button', { id: 'retry', text: '다시 해 보기', on: function () { bCheck.disabled = false; for (var k in inputs) inputs[k].lock(false); mark(inputs, null); out.innerHTML = ''; Lab.clear(after); if (q.retry) q.retry(); } }, after);
        Lab.el('button', { id: 'reveal', text: '정답 보기', on: function () { out.innerHTML = Lab.msg('', q.solution()); bCheck.disabled = true; Lab.clear(after); nextBtn(); } }, after);
      } else out.innerHTML += Lab.msg('', q.solution());
      nextBtn();
    }
    function nextBtn() {
      Lab.el('button', { class: 'primary', id: 'nextq', text: quiz.i < Lab.N - 1 ? '다음 문제 ▶' : '결과 보기', on: function () { quiz.i++; if (quiz.i < Lab.N) ask(); else done(); } }, after);
    }
    onEnter(inputs, check);
  }
  function done() {
    var p = $('panel'); Lab.clear(p);
    var best = 0; try { best = +localStorage.getItem(bestKey()) || 0; localStorage.setItem(bestKey(), Math.max(best, quiz.score)); } catch (e) { /* 저장 불가 환경 */ }
    var c = Lab.el('div', { class: 'card' }, p);
    Lab.el('h2', { text: '도전 결과' }, c);
    Lab.el('div', { class: 'score', id: 'score', text: quiz.score + ' / ' + Lab.N }, c);
    Lab.el('p', { text: quiz.log.map(function (x, i) { return (i + 1) + (x ? '⭕' : '❌'); }).join('  ') }, c);
    Lab.el('p', { text: '이 기기의 이전 최고 점수: ' + best + ' / ' + Lab.N }, c);
    var r = Lab.el('div', { class: 'row' }, c);
    Lab.el('button', { class: 'primary', text: '다시 도전', on: function () { go({}); } }, r);
    if (st.diff !== 'hard') Lab.el('button', { text: '더 어려운 단계', on: function () { go({ diff: st.diff === 'easy' ? 'normal' : 'hard' }); } }, r);
    Lab.el('button', { text: '해 보기로', on: function () { go({ mode: 'try' }); } }, r);
  }

  Lab.start = function () {
    if (!Lab.tools.some(function (t) { return t.id === st.tool; })) st.tool = Lab.tools[0].id;   // 다른 페이지(lab-tools)도 이 틀을 쓴다
    readHash();
    window.addEventListener('hashchange', function () { readHash(); render(); });
    render();
  };
})();

/* 수업 덱의 발문(Q)을 학생 폰 클리커로 받는 버튼 + 결과 패널 (교사 기기 전용).
 * - 이 브라우저에서 clicker-on.html 로 한 번 켜 두면(localStorage pi_teacher=1) 발문 오버레이의 각 질문 아래와
 *   위쪽 바에 '📱 클리커로 받기'·'📊 결과' 버튼이 생긴다. 학생 기기에서는 켜지 않으므로 보이지 않는다.
 * - 누르면 board.crazyray.uk/admin/pi/launch 가 팝업으로 열리고(관리자 로그인 필요), 질문을 postMessage 로 넘긴다.
 *   팝업이 'ready' 를 보내면 덱이 payload 를 board 출처로만 보낸다. 질문 글만 오가며 학생 정보는 없다.
 * - 보내기에 성공하면 팝업이 'launched' 로 읽기 전용 결과 주소(수업별 토큰)를 돌려주고, 덱은 그 주소를
 *   덱 안 패널(iframe)로 띄운다. 패널은 끌어서 옮기고 모서리로 크기를 바꾸며, '새 창'으로 따로 뗄 수 있다.
 * - 덱의 DECK·slides·cur·#ask·#b-ask 구조(html-slides 레시피)에 기대므로, 없으면 아무 것도 하지 않는다.
 */
(function () {
  'use strict';
  // 2026-11-23: 덱 발문 → 클리커 버튼은 잠시 끈다(수업 덱 질문은 클리커 문항 붙여넣기로 쓰고, 수업 자료 연동 분할뷰로 함께 본다). 다시 켜려면 이 줄을 지운다.
  return;
  var BOARD = 'https://board.crazyray.uk';
  var VKEY = 'pi_view';
  try { if (localStorage.getItem('pi_teacher') !== '1') return; } catch (e) { return; }
  var ask = document.getElementById('ask');
  if (!ask) return;

  var st = document.createElement('style');
  st.textContent = '.pi-row{margin:2px 0 14px}' +
    '.pi-btn{font:inherit;font-size:22px;padding:6px 18px;border-radius:999px;border:2px solid var(--blue,#2563eb);background:transparent;color:var(--blue,#2563eb);cursor:pointer;font-weight:700}' +
    '.pi-btn:hover{background:var(--blue,#2563eb);color:#fff}' +
    'html.rf .pi-btn{font-size:15px;padding:5px 14px}' +
    '#pi-panel{position:fixed;right:14px;bottom:14px;width:min(46vw,760px);height:min(74vh,720px);min-width:280px;min-height:220px;background:#fff;color:#1c2430;border-radius:14px;box-shadow:0 12px 50px rgba(0,0,0,.45);z-index:60;display:flex;flex-direction:column;overflow:hidden;resize:both;font:14px/1.4 system-ui,"Noto Sans KR",sans-serif}' +
    '#pi-panel[hidden]{display:none}' +
    '#pi-panel .ph{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 12px;background:#1c2430;color:#fff;cursor:move;user-select:none;touch-action:none}' +
    '#pi-panel .ph b{flex:1;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#pi-panel .ph button{font:inherit;font-size:12px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:8px;padding:3px 9px;cursor:pointer}' +
    '#pi-panel iframe{flex:1;width:100%;border:0;background:#fff}';
  document.head.appendChild(st);

  var pending = null, panel = null;

  function okView(u) {
    return typeof u === 'string' && u.indexOf(BOARD + '/pi/view/') === 0 && /\/pi\/view\/\d{4}\/[0-9a-f]{24}$/.test(u);
  }
  function viewUrl() {
    try {
      var o = JSON.parse(localStorage.getItem(VKEY) || 'null');
      if (o && Date.now() - o.t < 12 * 3600 * 1000 && okView(o.u)) return o.u;
    } catch (e) { /* 무시 */ }
    return '';
  }
  function saveView(u) { try { localStorage.setItem(VKEY, JSON.stringify({ u: u, t: Date.now() })); } catch (e) { /* 무시 */ } }

  window.addEventListener('message', function (e) {
    if (e.origin !== BOARD || !e.data) return;
    if (e.data.pi === 'ready' && pending && e.source) {
      e.source.postMessage({ pi: 'payload', text: pending.text, src: pending.src, deckTitle: pending.deckTitle, slideLabel: pending.slideLabel }, BOARD);
    } else if (e.data.pi === 'launched' && okView(e.data.view)) {
      saveView(e.data.view);
      showPanel(e.data.view);
    }
  });

  // ── 결과 패널
  function buildPanel() {
    var p = document.createElement('div');
    p.id = 'pi-panel'; p.hidden = true;
    var h = document.createElement('div'); h.className = 'ph';
    var t = document.createElement('b'); t.textContent = '📊 클리커 결과 (학생 이름 없음)';
    var nw = document.createElement('button'); nw.type = 'button'; nw.textContent = '↗ 새 창';
    var cl = document.createElement('button'); cl.type = 'button'; cl.textContent = '✕ 닫기';
    h.appendChild(t); h.appendChild(nw); h.appendChild(cl);
    var f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.title = '클리커 결과';
    p.appendChild(h); p.appendChild(f);
    document.body.appendChild(p);
    cl.addEventListener('click', function () { p.hidden = true; });
    nw.addEventListener('click', function () {
      var u = viewUrl();
      if (u) { window.open(u, 'pi-view-deck', 'width=1280,height=800'); p.hidden = true; }   // 진행 창의 'pi-view' 와 이름을 나눈다(다른 출처 창끼리는 서로 조작할 수 없다)
    });
    // 머리글을 잡고 끌어 옮기기
    var drag = null;
    h.addEventListener('pointerdown', function (ev) {
      if (ev.target.tagName === 'BUTTON') return;
      var r = p.getBoundingClientRect();
      drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
      p.style.left = r.left + 'px'; p.style.top = r.top + 'px'; p.style.right = 'auto'; p.style.bottom = 'auto';
      try { h.setPointerCapture(ev.pointerId); } catch (e) { /* 무시 */ }
      f.style.pointerEvents = 'none';
    });
    h.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      p.style.left = Math.max(0, Math.min(window.innerWidth - 80, ev.clientX - drag.dx)) + 'px';
      p.style.top = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - drag.dy)) + 'px';
    });
    function end() { drag = null; f.style.pointerEvents = ''; }
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    return p;
  }
  function showPanel(u) {
    if (!panel) panel = buildPanel();
    var f = panel.querySelector('iframe');
    if (f.getAttribute('data-u') !== u) { f.setAttribute('data-u', u); f.src = u; }
    panel.hidden = false;
  }
  function togglePanel() {
    var u = viewUrl();
    if (!u) { alert('아직 클리커로 보낸 질문이 없어요. 먼저 “📱 클리커로 받기”를 눌러 주세요.'); return; }
    if (panel && !panel.hidden) { panel.hidden = true; return; }
    showPanel(u);
  }

  // ── 발문 → 클리커
  function where() {
    var ok = typeof slides !== 'undefined' && typeof cur !== 'undefined' && slides[cur];
    return { id: ok ? slides[cur].id : '', label: ok ? (cur + 1) + ' / ' + slides.length + ' 슬라이드' : '' };
  }
  function deckTitle() {
    return (typeof DECK !== 'undefined' && DECK && DECK.title) || document.title || '';
  }
  function launch(text, idx) {
    var w = where();
    pending = { text: text || '', src: location.pathname + '#' + w.id + '#' + idx, deckTitle: deckTitle(), slideLabel: w.label };
    var pop = window.open(BOARD + '/admin/pi/launch', 'pi-clicker', 'width=540,height=780');
    if (!pop) { alert('팝업이 막혔어요. 주소창 오른쪽의 팝업 허용을 눌러 주세요.'); return; }
    try { pop.focus(); } catch (e) { /* 무시 */ }
  }
  function qText(aq) {
    var c = aq.cloneNode(true), sp = c.querySelector('span');
    if (sp) sp.remove();
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function decorate() {
    var list = ask.querySelectorAll('.aq');
    Array.prototype.forEach.call(list, function (aq, i) {
      if (aq.nextElementSibling && aq.nextElementSibling.classList.contains('pi-row')) return;
      var t = qText(aq);
      if (!t) return;
      var row = document.createElement('div'), b = document.createElement('button'), b2 = document.createElement('button');
      row.className = 'pi-row'; b.className = 'pi-btn'; b.type = 'button'; b.textContent = '📱 클리커로 받기';
      b2.className = 'pi-btn pi-view-btn'; b2.type = 'button'; b2.textContent = '📊 결과'; b2.style.marginLeft = '10px';
      b.addEventListener('click', function (ev) { ev.stopPropagation(); launch(t, i); });
      b2.addEventListener('click', function (ev) { ev.stopPropagation(); togglePanel(); });
      row.appendChild(b); row.appendChild(b2);
      aq.insertAdjacentElement('afterend', row);
    });
  }
  new MutationObserver(decorate).observe(ask, { childList: true });
  decorate();

  // 위쪽 바: 즉석 질문 / 결과 패널
  var bAsk = document.getElementById('b-ask');
  if (bAsk && bAsk.parentNode) {
    var base = bAsk.className.replace(/\bon\b/, '').trim() || 'tb';
    var tb = document.createElement('button');
    tb.className = base; tb.id = 'b-pi'; tb.type = 'button'; tb.textContent = '📱 클리커';
    tb.addEventListener('click', function () { launch('', 'free'); });
    var tr = document.createElement('button');
    tr.className = base; tr.id = 'b-pi-view'; tr.type = 'button'; tr.textContent = '📊 결과';
    tr.addEventListener('click', togglePanel);
    bAsk.parentNode.insertBefore(tb, bAsk.nextSibling);
    bAsk.parentNode.insertBefore(tr, tb.nextSibling);
  }
})();

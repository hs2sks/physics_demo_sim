/* 수업 덱의 발문(Q)을 학생 폰 클리커로 받는 버튼 (교사 기기 전용).
 * - 이 브라우저에서 clicker-on.html 로 한 번 켜 두면(localStorage pi_teacher=1) 발문 오버레이의 각 질문 아래와
 *   위쪽 바에 '📱 클리커로 받기' 버튼이 생긴다. 학생 기기에서는 켜지 않으므로 보이지 않는다.
 * - 누르면 board.crazyray.uk/admin/pi/launch 가 팝업으로 열리고(관리자 로그인 필요), 질문을 postMessage 로 넘긴다.
 *   팝업이 'ready' 를 보내면 덱이 payload 를 board 출처로만 보낸다. 질문 글만 오가며 학생 정보는 없다.
 * - 덱의 DECK·slides·cur·#ask·#b-ask 구조(html-slides 레시피)에 기대므로, 없으면 아무 것도 하지 않는다.
 */
(function () {
  'use strict';
  var BOARD = 'https://board.crazyray.uk';
  try { if (localStorage.getItem('pi_teacher') !== '1') return; } catch (e) { return; }
  var ask = document.getElementById('ask');
  if (!ask) return;

  var st = document.createElement('style');
  st.textContent = '.pi-row{margin:2px 0 14px}' +
    '.pi-btn{font:inherit;font-size:22px;padding:6px 18px;border-radius:999px;border:2px solid var(--blue,#2563eb);background:transparent;color:var(--blue,#2563eb);cursor:pointer;font-weight:700}' +
    '.pi-btn:hover{background:var(--blue,#2563eb);color:#fff}' +
    'html.rf .pi-btn{font-size:15px;padding:5px 14px}';
  document.head.appendChild(st);

  var pending = null;
  window.addEventListener('message', function (e) {
    if (e.origin !== BOARD || !e.data || e.data.pi !== 'ready' || !pending || !e.source) return;
    e.source.postMessage({ pi: 'payload', text: pending.text, src: pending.src, deckTitle: pending.deckTitle, slideLabel: pending.slideLabel }, BOARD);
  });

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
      var row = document.createElement('div'), b = document.createElement('button');
      row.className = 'pi-row'; b.className = 'pi-btn'; b.type = 'button'; b.textContent = '📱 클리커로 받기';
      b.addEventListener('click', function (ev) { ev.stopPropagation(); launch(t, i); });
      row.appendChild(b);
      aq.insertAdjacentElement('afterend', row);
    });
  }
  new MutationObserver(decorate).observe(ask, { childList: true });
  decorate();

  // 위쪽 바: 질문 없이 열어 즉석 질문을 직접 쓸 때
  var bAsk = document.getElementById('b-ask');
  if (bAsk && bAsk.parentNode) {
    var tb = document.createElement('button');
    tb.className = bAsk.className.replace(/\bon\b/, '').trim() || 'tb';
    tb.id = 'b-pi'; tb.type = 'button'; tb.textContent = '📱 클리커';
    tb.addEventListener('click', function () { launch('', 'free'); });
    bAsk.parentNode.insertBefore(tb, bAsk.nextSibling);
  }
})();

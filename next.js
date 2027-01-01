/* CrazyRay 새 셸. 주소의 #/ 뒤를 보고 가운데 영역(#view)만 다시 그린다. 자료는 catalog.json 한 파일에서 읽는다.
   catalog.json 은 ~/_build/next/build_catalog.py 가 만든다. 글은 모두 textContent 로 넣는다(innerHTML 사용 안 함). */
(function () {
  'use strict';
  var BASE = (document.querySelector('meta[name=base]') || {}).content || './';
  var BOARD = 'https://board.crazyray.uk';
  var SUBJ = ['물리학', '역학과 에너지', '전자 과학', '과학책(고전)', '실험 활동지'];
  var ROMAN = 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ';
  var C = null;
  var view = document.getElementById('view');
  /* 영어 보기: i18n/core.js 의 사전으로 글자를 바꾼다. 한국어면 T 는 아무것도 하지 않는다. */
  var EN = !!(window.CRI && CRI.en), L = EN ? 'en' : 'ko';
  function T(s) { return EN ? CRI.t(s) : s; }
  function withLang(u) {          // 주소 끝(#…) 앞에 ?lang=en 을 붙인다
    var i = u.indexOf('#'), hash = i < 0 ? '' : u.slice(i), base = i < 0 ? u : u.slice(0, i);
    return base.replace(/([?&])lang=(en|ko)&?/, '$1').replace(/[?&]$/, '') + (base.indexOf('?') < 0 ? '?' : '&') + 'lang=' + L + hash;
  }

  var MENU = [
    { k: 'lectures', t: '수업 자료', i: '📚', h: '#/lectures' },
    { k: 'sims', t: '시뮬레이션', i: '🧪', h: '#/sims' },
    { k: 'motion', t: '모션그래픽', i: '🎬', h: '#/motion' },
    { k: 'games', t: '물리 게임', i: '🎮', h: '#/games' },   // 만든 게임과 만드는 중인 게임을 모았다(마루 연대기는 12/20부터 여기. 셸 밖 전체 화면으로 연다)
    { k: 'make', t: '실험·코딩', i: '🛠', h: '#/make' },
    { k: 'posts', t: '읽을거리', i: '📰', h: '#/posts' },
    { k: 'assign', t: '과제 제출방', i: '📝', h: '#/assign', sep: 1 },
    { k: 'essay', t: '논술 연습방', i: '✍️', h: '#/essay' },
    { k: 'students', t: '메타버스 체험관', i: '🏛', h: '#/students/museum%2Findex.html' },   // 메뉴를 누르면 '물리 시뮬레이션 3D 전시관'이 바로 열린다. 학생 작품 갤러리 목록은 왼쪽 '전체'
    { k: 'library', t: '교사 자료실', i: '🧰', h: '#/library', need: 'library' }   // need: board /api/me 가 알려 주는 기능이 있을 때만 보인다
  ];   // 홈은 메뉴 항목 없이 왼쪽 위 로고로 간다. 클리커는 교사 전용이라 로그인 후 '교사 센터'에 모았다(#/clicker 주소는 그대로 열린다)
  var CIRCUIT = 'electromagnetism/circuit-lab/index.html', ARDUINO = 'electromagnetism/arduino-lab/index.html', MICROBIT = 'tools/microbit-lab/index.html', PHYPHOX = 'tools/phyphox-lab/index.html', TRACKER = 'tools/tracker-guide/index.html';
  var LABPAGES = {}; LABPAGES[CIRCUIT] = 'circuit'; LABPAGES[ARDUINO] = 'arduino'; LABPAGES[MICROBIT] = 'microbit'; LABPAGES[PHYPHOX] = 'phyphox'; LABPAGES[TRACKER] = 'tracker';   // 시뮬레이션 목록 대신 '실험·코딩'에서 연다
  // '실험·코딩' 왼쪽 목록. local: 이 사이트의 자료, board: 과제방 화면, 둘 다 없으면 셸이 그린다
  var MAKE = [
    { id: 'circuit', ic: '🔌', t: '회로 가상 실험실', local: CIRCUIT },
    { id: 'arduino', ic: '🤖', t: '아두이노 가상 실험실', local: ARDUINO },
    { id: 'microbit', ic: '📟', t: '마이크로비트 실험실', local: MICROBIT },
    { id: 'phyphox', ic: '📲', t: 'phyphox 실험실', local: PHYPHOX },
    { id: 'tracker', ic: '🎥', t: 'Tracker 영상 분석', local: TRACKER },
    { id: 'scraper', hide: true, ic: '🐯', t: '긁는 소리(어) 탐구', local: 'labs/scraper-sound/sheet.html' },
    { id: 'grating', hide: true, ic: '🌈', t: '회절격자 각도 스캔', local: 'labs/grating-scan/index.html' },
    { id: 'leap', hide: true, ic: '🔴', t: '손바닥 간섭계', local: 'labs/leap-interferometer/index.html' },
    { id: 'code', ic: '💻', t: '코드 작성방', board: '/code' },
    { id: 'labs', ic: '🔬', t: '실험 · 동아리' }
  ];
  // 내용 영역에 board 화면을 띄우는 메뉴: 좌측 항목 = [아이콘, 이름, 주소(board 경로 또는 이 사이트 경로)]
  var BOARDNAV = {
    assign: { title: '과제 제출방', items: [['📝', '과제 목록', '/assign'], ['＋', '새 과제 만들기 (교사)', '/assign/new'], ['📋', '전체 제출 갤러리', '/gallery']] },
    teacher: { title: '교사 센터', items: [] },   // 실제 항목은 teacherCfg() — 로그인 여부에 따라 바뀐다
    clicker: { title: '클리커', items: [['📱', '수업 목록·새 수업 (교사)', '/admin/pi']] }
  };

  /* ── 작은 DOM 도우미 ── */
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = T(v);
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : (k === 'title' || k === 'aria-label' || k === 'placeholder') ? T(v) : v);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(T(c)) : c); });
    return e;
  }
  function enc(parts) { return '#/' + parts.map(encodeURIComponent).join('/'); }
  function rank(u) { var m = /^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ])/.exec(u || ''); return m ? ROMAN.indexOf(m[1]) : 99; }
  function subjRank(s) { var i = SUBJ.indexOf(s); return i < 0 ? 50 : i; }
  function dateOf(x) { return x.date || ''; }

  /* 교과 → 단원 → 차시 트리 */
  function tree(items) {
    var subs = {};
    items.forEach(function (it, idx) {
      var s = subs[it.subject] || (subs[it.subject] = { name: it.subject, units: {} });
      var u = s.units[it.unit] || (s.units[it.unit] = { name: it.unit, series: it.series || '', items: [], first: idx });
      u.items.push(it);
    });
    return Object.keys(subs).map(function (k) { return subs[k]; })
      .sort(function (a, b) { return subjRank(a.name) - subjRank(b.name) || a.name.localeCompare(b.name); })
      .map(function (s) {
        s.units = Object.keys(s.units).map(function (k) { return s.units[k]; })
          .sort(function (a, b) { return rank(a.name) - rank(b.name) || a.first - b.first; });
        s.count = s.units.reduce(function (n, u) { return n + u.items.length; }, 0);
        return s;
      });
  }

  /* ── 교사 로그인 상태: 로그인 버튼이 같은 자리에서 로그아웃으로 바뀌고, 메인 메뉴에 교사 센터가 생긴다 ── */
  var ME = { in: false }, menuActive = '';
  /* 교사 센터 본문 카드와 같은 항목을 왼쪽 메뉴에도 둔다(교사 센터 본문 카드는 board /manage 의 teacher_hub.manage 가 그린다 — 바꾸면 함께 고친다) */
  function teacherItems() {
    var it = [['🏠', '교사 센터', '/manage'], ['📥', '과제 제출', '/assign/submissions'], ['📝', '수행평가', '/admin/perf'], ['📱', '클리커', '/admin/pi'], ['✍️', '논술 시행', '/admin/essay'],
              ['📚', '논문 검색', '/admin/papers'], ['🧮', '울프람 알파', '/admin/wolfram']];
    if ((ME.kind === 'admin' || ME.legacy) && !ME.ds_merged) it.push(['🌊', '도플러 활동지', '/admin/doppler']);   // board 가 새 버전이면 '과제 제출'에 합쳐져 있다
    if (ME.kind === 'admin' || ME.legacy) it.push(['🔌', '회로·아두이노 실험', '/admin/circuits']);
    if (ME.kind === 'admin' || ME.legacy) it.push(['📝', '실험 활동지 제출', '/admin/sheets']);
    if (ME.library && ME.kind === 'teacher') it.splice(1, 0, ['👤', '내 정보', '/teacher/profile']);
    if (ME.library) it.push(ME.kind === 'admin' ? ['🧰', '자료실 관리', '/admin/library'] : ['🧰', '교사 자료실', '/library']);
    if (ME.kind === 'admin') it.push(['🗂', '과제 제출방 관리', '/assign'], ['💻', '코드 작성방', '/code'], ['✅', '제출물 승인', '/admin/submissions'], ['⭐', '상호 평가 결과', '/admin/reviews'],
      ['↕️', '카드 순서', '/admin/order'], ['👁', '수업 자료 공개/숨김', '/admin/lectures'], ['🎬', '모션그래픽 공개/숨김', '/admin/motion'], ['📊', '조회수', '/admin/clicks'],
      ['👥', '교사 계정', '/admin/teachers'], ['🛠', '관리자 홈', '/admin']);
    return it;
  }
  function teacherCfg() {
    return ME.in
      ? { title: '교사 센터', items: teacherItems() }
      : { title: '교사 로그인', items: [['🔐', '로그인', '/login?next=/manage'], ['🧑‍🏫', '교사 가입 신청 (처음 한 번)', '/teacher/register']] };
  }
  function drawAuth() {
    var b = document.getElementById('lbtn');
    if (ME.in) { b.innerHTML = '🚪 <span class="tx">' + T('로그아웃') + '</span>'; b.title = ME.name + ' · ' + T('로그아웃'); b.setAttribute('aria-label', T('로그아웃')); }
    else { b.innerHTML = '🔑 <span class="tx">' + T('교사 로그인') + '</span>'; b.title = ''; b.setAttribute('aria-label', T('교사·관리자 로그인')); }
    drawMenu(menuActive);
  }
  function loadMe() {
    return fetch(BOARD + '/api/me', { credentials: 'include' }).then(function (r) { return r.json(); }).then(function (j) {
      var was = ME.in; ME = j; drawAuth();
      if (was !== ME.in && /^#\/(teacher|clicker)/.test(location.hash)) route();   // 로그인·로그아웃 직후 왼쪽 메뉴를 새 상태로
    }).catch(function () { /* board가 안 열려도 셸은 그대로 */ });
  }

  /* ── 메뉴·푸터 ── */
  function drawMenu(active) {
    var m = document.getElementById('menu');
    m.textContent = '';
    menuActive = active;
    var menu = MENU.filter(function (x) { return !x.need || ME[x.need]; });
    (ME.in ? menu.concat([{ k: 'teacher', t: '교사 센터', i: '🏠', h: '#/teacher' }]) : menu).forEach(function (x) {
      m.appendChild(h('a', { href: x.h, class: (x.sep ? 'sep ' : '') + (x.ext ? 'ext' : ''), 'aria-current': x.k === active ? 'page' : null, text: x.i + ' ' + T(x.t) }));
    });
    var logo = document.querySelector('#top .logo');
    if (active === 'home') logo.setAttribute('aria-current', 'page'); else logo.removeAttribute('aria-current');
    var on = m.querySelector('[aria-current]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  (function visits() {
    var key = 'visit-day', d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), first = true;
    try { first = localStorage.getItem(key) !== d; } catch (e) { /* 무시 */ }
    fetch(BOARD + '/api/visit' + (first ? '?count=1' : ''), { method: first ? 'POST' : 'GET' })
      .then(function (r) { return r.json(); }).then(function (j) {
        document.getElementById('v-today').textContent = j.today.toLocaleString();
        document.getElementById('v-total').textContent = j.total.toLocaleString();
        document.getElementById('v-since').textContent = j.since || '–';
        document.getElementById('visits').hidden = false;
        if (first) { try { localStorage.setItem(key, d); } catch (e) { /* 무시 */ } }
      }).catch(function () { /* 방문자 수는 없어도 된다 */ });
  })();
  document.getElementById('tbtn').addEventListener('click', function () {
    var r = document.documentElement, dark = r.getAttribute('data-theme') === 'dark';
    r.setAttribute('data-theme', dark ? 'light' : 'dark');
    try { localStorage.setItem('cr-theme', dark ? 'light' : 'dark'); } catch (e) { /* 무시 */ }
  });

  /* ── 공용 조각 ── */
  function pill(t, cls) { return h('span', { class: 'pill' + (cls ? ' ' + cls : ''), text: t }); }
  function hashOf(parts) { var p = parts.slice(); while (p.length > 1 && !p[p.length - 1]) p.pop(); return enc(p); }
  var FOLDER = { lectures: 'lectures/', motion: 'motion-graphic/' };
  // 자료 하나를 "내용 영역에서 실행"하는 주소(좌측 트리는 그 자료의 교과·단원을 가리킨다)
  function openHash(it) {
    if (LABPAGES[it.href]) return '#/make/' + LABPAGES[it.href];
    if (gameOf(it.href)) return hashOf(['games', gameOf(it.href).id]);
    if (it.field) return hashOf(['sims', it.group, '', it.href]);
    return hashOf([it.kind === 'motion' ? 'motion' : 'lectures', it.subject, it.unit, it.path]);
  }
  function newTabUrl(it) { return it.field ? BASE + it.href : BASE + FOLDER[it.kind === 'motion' ? 'motion' : 'lectures'] + it.path; }
  function card(o) {
    var th = h('div', { class: 'th' }, [o.icon || '📄']);
    th.style.position = 'relative';
    if (o.thumb) {
      var img = h('img', { src: o.thumb, alt: '', loading: 'lazy' });
      img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
      img.onerror = function () { img.remove(); };
      th.appendChild(img);
    }
    return h('a', { class: 'card', href: o.href }, [th, h('div', { class: 'bd' }, [
      h('div', { class: 'meta' }, (o.pills || []).map(function (p) { return pill(p[0], p[1]); })),
      h('h4', { text: o.title }), o.desc ? h('p', { text: o.desc }) : null])]);
  }
  function lessonRow(it, n) {
    var pic = it.kind === 'motion' && it.thumb ? h('img', { class: 'lth', src: BASE + FOLDER.motion + it.thumb, alt: '', loading: 'lazy', width: '144', height: '81' }) : null;
    return h('div', { class: 'lw' }, [h('a', { class: 'lesson' + (pic ? ' pic' : ''), href: openHash(it) }, [
      h('div', { class: 'no', text: String(n) }),
      pic,
      h('div', null, [h('h4', { text: it.title }),
        h('div', { class: 'meta' }, [pill(it.date)].concat((it.tags || []).slice(0, 3).map(function (t) { return pill(t); }))),
        it.desc ? h('p', { text: it.desc, title: it.desc }) : null]),
      h('span', { class: 'go', text: '열기 →' })]),
      h('a', { class: 'nt', href: newTabUrl(it), target: '_blank', rel: 'noopener', title: '새 탭에서 열기', 'aria-label': '새 탭에서 열기', text: '↗' })]);
  }
  function setView(nodes, active, title) {
    view.textContent = '';
    view.style.overflow = '';
    nodes.forEach(function (n) { view.appendChild(n); });
    view.scrollTop = 0;
    drawMenu(active);
    document.title = (title ? T(title) + ' · ' : '') + 'CrazyRay';
  }

  /* 좌측 네비게이션(전체 모드·소형화 모드)과 내용 영역. 내용 영역에는 목록 또는 실행 중인 자료(iframe)가 들어간다. */
  function navLink(o) {
    return h('a', { href: o.href, class: o.cls || '', 'aria-current': o.cur ? 'page' : null, title: o.label }, [
      h('span', { class: 'ic' + (o.roman ? ' r' : ''), text: o.ic || '·' }), h('span', { class: 'lb', text: o.label }), o.n != null ? h('span', { class: 'n', text: String(o.n) }) : null]);
  }
  function layout(o) {
    var pref = null; try { pref = localStorage.getItem('cr-side'); } catch (e) { /* 무시 */ }
    var compact = pref === 'c' || (pref === null && !!o.frame && !o.full);   // 자료를 실행 중이면, 직접 정한 적 없을 때 자동으로 소형화(full: 형제 항목 이름이 보여야 하는 화면)
    var sp = h('div', { class: 'split' + (compact ? ' compact' : '') });
    var tog = h('button', { class: 'sidetog', type: 'button', 'aria-label': '좌측 메뉴 전체/소형 전환', 'aria-pressed': String(compact) });
    function paint() { tog.textContent = compact ? '»' : '«'; tog.title = T(compact ? '좌측 메뉴 펼치기' : '좌측 메뉴 줄이기'); tog.setAttribute('aria-pressed', String(compact)); sp.classList.toggle('compact', compact); }
    tog.addEventListener('click', function () { compact = !compact; paint(); try { localStorage.setItem('cr-side', compact ? 'c' : 'f'); } catch (e) { /* 무시 */ } });
    paint();
    var side = h('nav', { class: 'side', 'aria-label': o.sideTitle }, [h('div', { class: 'sh' }, [h('h5', { text: o.sideTitle }), tog])].concat(o.side));
    sp.appendChild(side);
    sp.appendChild(h('div', { class: 'main' + (o.frame ? ' frm' : '') }, [o.main]));
    var btn = h('button', { class: 'chip sidebtn', type: 'button', text: '☰ ' + o.sideTitle + ' 메뉴', onclick: function () { sp.classList.toggle('open'); } });
    setView([h('div', { class: 'lay' }, [btn, h('div', { class: 'lwrap' }, [sp])])], o.active, o.title);
    view.style.overflow = 'hidden';
  }
  // 내용 영역에서 자료를 실행하는 틀: 위에 제목·새 탭·닫기, 아래에 iframe
  function frameNode(src, title, backHash) {
    try {   // 자료를 열면 어떤 자료인지 경로만 세어 관리자 통계에 쓴다(개인 정보 없음, 옛 홈의 클릭 기록과 같은 방식)
      var u = new URL(src, location.href);
      if (u.origin === location.origin) navigator.sendBeacon(BOARD + '/api/click', u.pathname);
    } catch (e) { /* 실패해도 열기에는 영향 없음 */ }
    var shown = (EN || src.indexOf(BOARD) === 0) ? withLang(src) : src;   // board 는 언어 설정이 따로라 항상 알려 준다
    var ifr = h('iframe', { class: 'ifr', src: shown, title: title, allow: 'fullscreen; autoplay; camera; microphone; clipboard-write' + (src.indexOf(MICROBIT) >= 0 ? '; usb' : ''), allowfullscreen: true });
    // 셸 안에서는 위쪽 로고가 홈이므로 자료 자체의 🏠 홈 버튼은 숨긴다(링크를 누르면 셸이 iframe 안에 또 열리는 문제도 막는다)
    function hideOwnHome() {
      try {
        var d = ifr.contentDocument; if (!d) return;
        [].forEach.call(d.querySelectorAll('a'), function (a) { if (/^\s*🏠\s*(홈|Home)\s*$/i.test(a.textContent)) a.style.setProperty('display', 'none', 'important'); });
      } catch (e) { /* board 등 다른 출처는 건드리지 않는다 */ }
    }
    ifr.addEventListener('load', function () { hideOwnHome(); setTimeout(hideOwnHome, 1200); });
    // 전체 화면: 브라우저 전체 화면을 쓰고, 안 되는 기기(아이폰 등)는 셸 화면을 덮는 확대 보기로 대신한다
    var wrap = h('div', { class: 'fwrap' });
    var fsBtn = h('button', { class: 'btn', type: 'button', title: '전체 화면 (Esc로 나가기)', text: '⛶ 전체 화면' });
    var exitBtn = h('button', { class: 'btn fsx', type: 'button', text: '✕ 전체 화면 나가기' });
    function pseudoFs(on) { wrap.classList.toggle('fs', on); document.body.classList.toggle('fs-lock', on); }
    fsBtn.addEventListener('click', function () {
      if (ifr.requestFullscreen) { ifr.requestFullscreen().catch(function () { pseudoFs(true); }); } else { pseudoFs(true); }
    });
    exitBtn.addEventListener('click', function () { pseudoFs(false); });
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape') pseudoFs(false); });
    [h('div', { class: 'fbar' }, [h('b', { text: title }), fsBtn,
      h('a', { class: 'btn', href: shown, target: '_blank', rel: 'noopener', text: '↗ 새 탭' }),
      backHash ? h('a', { class: 'btn', href: backHash, text: '✕ 닫기' }) : null]), ifr, exitBtn].forEach(function (n) { wrap.appendChild(n); });
    return wrap;
  }
  function notFound(back) { return h('div', { class: 'wrap' }, [h('div', { class: 'empty' }, ['찾을 수 없는 자료예요. ', h('a', { href: back, text: '목록으로' })])]); }

  function tile(ic, t, d, href, em) { return h('a', { class: 'tile', href: href }, [h('div', { class: 'ic', text: ic }), h('b', { text: t }), h('span', { text: d }), h('em', { text: em + ' →' })]); }

  /* ── 실험 · 동아리: 홈의 묶음과 '실험·코딩' 화면이 같은 목록을 쓴다. 실험 카드를 추가하면 여기에 적는다 ── */
  function labTiles() {
    function lab(ic, t, d, slug) { return tile(ic, t, d, BOARD + '/lab/' + slug, '열기'); }
    return h('div', { class: 'tiles' }, [
      tile('🐯', '긁는 소리의 과학 · 빨래판에서 어(敔)까지', '빨래판·귀로·귀뚜라미·종묘제례악의 어를 소리 시뮬레이션으로 비교 · 톱니 간격·높이·재질·속도 탐구 활동지', hashOf(['make', 'scraper']), '열기'),
      tile('🌈', '회절격자 실험 · 각도 스캔 장치 만들기', '격자 실험 A~D, 설계도·배선도, 아두이노·마이크로비트 코드, 센서 4종 비교와 국내 구매처, 측정값 분석', 'labs/grating-scan/index.html', '열기'),
      tile('🔴', '손바닥 간섭계 · 레이저 마이컬슨 실험', '3D 조립 안내·도면·가상실험·실측 비교 · 파장, 선팽창 계수, 선명도 분석 · 참고문헌 수록 · 실물 시험 전 설계', hashOf(['make', 'leap']), '열기'),
      tile('🧬', '머리카락 회절 · 레이저로 굵기 재기', '진행 가이드와 보고서를 한 화면에서 · 영상 따라 하기 → 우리 반 머리카락 데이터로 가설 세우기 · 폰·Tracker·phyphox·아두이노로 확장', 'labs/hair-diffraction/index.html', '열기'),
      lab('☀️', '태양전지 효율 측정', '멀티미터·아두이노로 I–V 곡선과 효율 측정 · 광원·날씨 기록 안내', 'solar-cell'),
      lab('💡', 'LED로 알아보는 광자 에너지', 'LED 문턱 전압과 색(파장)으로 플랑크 상수 추정 · 정의에 따른 오차 비교 · 확장: LED를 빛 센서로 쓰는 광발전', 'led-planck')]);
  }
  /* ── NIMS(일본 물질·재료연구기구) 영상 기반 동아리 실험 후보: 아직 만드는 중이라 링크 없음 ── */
  function nimsTiles(list) {
    return h('div', { class: 'tiles' }, list.map(function (x) {
      return h('div', { class: 'tile off' }, [h('div', { class: 'ic', text: x[0] }), h('b', { text: x[1] }), h('span', { text: x[2] }), h('em', null, [h('span', { class: 'pill w', text: '준비 중' })])]);
    }));
  }
  var NIMS_FIRST = [
    ['🔋', '호일과 랩으로 만드는 축전기', '랩 겹수·호일 면적에 따른 전기용량, 충전 시간 · 마이크로비트·아두이노 · 전기'],
    ['🧭', '편광 태양 나침반', '편광판 한 장으로 하늘의 편광 방향을 보고 태양 위치 찾기 · 시간·구름에 따른 오차 · 빛'],
    ['🫧', '비눗방울 간섭', '글리세린 농도에 따라 막이 얇아져 사라지는 빠르기 · 폰 슬로모션+Tracker · 빛'],
    ['🔊', '병과 철사의 공명', '병 속 공기 부피·철사 길이에 따른 고유 진동수 재기 · phyphox · 파동'],
    ['🧲', '구리관 속 자석 낙하', '관의 재질·두께와 자석 수에 따른 낙하 시간, 코일 유도 펄스 · 전자기 유도'],
    ['⚖️', '로드셀로 만드는 전자저울', '주방 저울 속 스트레인 게이지를 HX711·아두이노로 읽어 하중 보정 · 철사만으로는 저항 변화가 너무 작아요']];
  var NIMS_NEXT = [
    ['🧂', '철 수세미 녹 방지', '알루미늄을 연결해 철의 부식을 막기 · 금속 종류·소금 농도에 따른 전압 · 전기'],
    ['🔦', '광 아이솔레이터', '편광판과 투명 필름 각도에 따라 거울에 반사된 빛이 되돌아오는 양 · 빛'],
    ['🎶', '압전 소자 낙하', '구슬을 떨어뜨린 높이와 발생 전압의 관계 · 아두이노 · 전기'],
    ['🌟', '단색광과 형광', '노란 빛 아래에서만 빨갛게 빛나는 물질 · 광원 색과 발광 · 빛과 물질'],
    ['🧲', '할바흐 배열', '자석 배열에 따른 앞뒤 자기장과 붙는 힘 비교'],
    ['📶', '무선 충전', '두 코일의 거리·각도·진동수에 따른 유도 전압'],
    ['🌡️', '네오디뮴 자석의 약점', '온도에 따른 자석의 세기 변화'],
    ['🔥', '퀴리 엔진', '온도에 따라 자석에 붙는 성질이 달라지는 엔진, 주기 재기'],
    ['♨️', '펠티어 발전', '온도 차와 발생 전압의 관계'],
    ['📏', '열팽창', '지렛대로 확대해 선팽창 계수 재기'],
    ['🌀', '형상 기억 합금', '모양이 돌아오는 온도와 들어 올리는 일'],
    ['🌈', '적외선 발견', '프리즘 스펙트럼 위치에 따른 온도'],
    ['🫥', '투명해지는 유리', '액체의 굴절률을 유리에 맞추기'],
    ['💡', '빛 가두기', '한천 광섬유의 휨과 주변 액체에 따른 빛 전달']];

  /* ── 물리 게임: 만든 게임과 만드는 중인 게임을 한 곳에 ── */
  // local = 이 사이트 안의 게임(오른쪽 내용 영역에서 실행), full = 셸 밖 전체 화면으로 연다
  var GAMES = [
    { id: 'volleyball3', ic: '🏐', t: '스파이크 식스 (Spike Six)', d: '6인제 남자 배구. 스토리 모드 〈마지막 여섯〉 10장과 선수 레벨, 만화풍 타격 장면, 긋기 길이로 고르는 토스(속공·시간차·후위).', full: 'interdisciplinary/volleyball-match-3/index.html' },
    // 숨김(2026-12-28) 2탄: { id: 'volleyball2', ic: '🏐', t: '스파이크 식스 2 (Spike Six 2)', d: '6인제 배구의 빠른 버전. 토스·공격 전개가 빨라졌고, 토스 칸을 제때 고르지 않으면 실점.', full: 'interdisciplinary/volleyball-match-2/index.html' },
    { id: 'sunset-duo', ic: '🏖', t: '선셋 듀오', d: '2대2 모래 배구. 내 선수를 직접 움직여 받고 토스하고 공격한다. 리그·컵·이야기·친구 대전. 폰은 세로로.', full: 'interdisciplinary/sunset-duo/index.html' },
    { id: 'curling', ic: '🥌', t: '얼음길 여덟 돌 (컬링)', d: '실제 경기 규칙의 4인제 컬링. 규칙 튜토리얼, 컴퓨터 3단계, 1:1 대전(한 폰 번갈아·서로의 폰). 마찰·휨·충돌을 던지며 익혀요.', full: 'mechanics/curling-game/index.html' },
    { id: 'stick-five', ic: '🏑', t: '스틱 파이브', d: '5:5 필드 하키. 공을 몰고 패스·슛·태클. 컴퓨터 난이도 3단계, 폰은 가로로.', full: 'interdisciplinary/stick-five/index.html' },
    // 숨김(2026-12-23) 1탄: { id: 'volleyball', ic: '🏐', t: '스파이크 식스 (Spike Six)', d: '컴퓨터·친구와 겨루는 6인제 배구. 서브·리시브·토스·스파이크·블로킹에 포물선·충격량·마그누스 효과, 작전과 로테이션까지.', local: 'interdisciplinary/volleyball-match/index.html' },
    { id: 'platformer', ic: '🪐', t: '행성 지오메트릭', d: '행성 이름의 스테이지를 이어 달리는 점프 러너. 산과 계곡·절벽 계단을 넘고 별을 모으며, 스테이지마다 공중 링·트램펄린 같은 새 장치를 하나씩 만난다.', local: 'mechanics/physics-platformer/index.html' },
    { id: 'defense', ic: '🛡', t: '물리 타워디펜스', d: '벽과 포탑으로 길을 만들어 막는 디펜스. 시대가 바뀌며 새 포탑과 적이 나온다.', local: 'interdisciplinary/village-defense/index.html' },
    { id: 'energy-city', ic: '🏙', t: '에너지 도시 건설 (3D)', d: '발전 방식과 에너지 효율을 고르며 도시를 키운다.', local: 'interdisciplinary/energy-city/index.html' },
    { id: 'light-workshop', ic: '💡', t: '빛 공방 · 협력 보드게임', d: '빛의 간섭·얇은 막을 다루는 사건 파일을 모둠이 함께 푼다.', local: 'optics/light-workshop/index.html' },
    { id: 'escape-lab', ic: '🔐', t: '정전된 산속 연구소 (방탈출)', d: '힘과 운동 방탈출. 돌림힘·등가속도·운동량 보존 문제를 풀고 암호를 모아 탈출한다. 접속할 때마다 다른 문제.', full: 'https://crazyray.uk/escape/' },
    { id: 'maru', ic: '🗺', t: '마루 연대기', d: '이야기 속에서 과학을 만나는 장편 게임(0~3장). 전체 화면으로 열려요.', full: 'interdisciplinary/first-question/index.html' }
  ];
  var GAMES_WIP = [
    ['🪐', '행성 지오메트릭 · 월드 2~', '탄성 충돌을 다루는 바운스볼 월드, 아이템, 효과음·음악'],
    ['🗺', '마루 연대기 · 4장 「떨림」', '갯마을 이야기와 소리·진동 실험. 3장까지 플레이 가능'],
    ['🕹', '학생 오락실 갤러리', '학생이 만든 게임을 반별로 모아 좋아요·한줄평을 남기는 곳']];
  // 게임이기도 한 시뮬은 물리 게임에만 둔다(01-01 사용자 지시): 시뮬 목록·개수에서 빼고 검색에는 남긴다
  function gameOf(href) { return GAMES.filter(function (g) { return g.local && g.local === href; })[0]; }
  function gameTiles(list) {
    return h('div', { class: 'tiles' }, list.map(function (g) { var el = tile(g.ic, g.t, g.d, g.full || hashOf(['games', g.id]), g.full ? '전체 화면으로 열기' : '플레이');
      el.insertBefore(h('img', { class: 'gthumb', src: BASE + 'games-thumbs/' + g.id + '.jpg', alt: '', width: '640', height: '400', loading: 'lazy' }), el.firstChild);   // 게임을 새로 넣으면 games-thumbs/<id>.jpg(640x400)도 함께
      return el; }));
  }
  function gamesView(id) {
    var cur = GAMES.filter(function (x) { return x.id === id && x.local; })[0] || null;
    var side = [navLink({ href: hashOf(['games']), ic: '🎮', label: '전체 보기', cur: !cur })].concat(GAMES.map(function (x) {
      return navLink({ href: x.full || hashOf(['games', x.id]), ic: x.ic, label: x.t, cur: x === cur });
    }));
    var main = cur ? frameNode(cur.local, cur.t, '')
      : h('div', { class: 'wrap' }, [h('h1', { class: 'pt', text: '🎮 물리 게임' }), h('p', { class: 'lead', text: '놀면서 물리 법칙을 몸으로 익혀요. 아래 게임을 눌러 바로 시작하세요. 폰은 가로로 돌리면 더 잘 보여요.' }), gameTiles(GAMES),
        h('h2', { class: 'st', text: '🛠 만들고 있는 게임 〈준비 중〉' }),
        h('p', { class: 'lead', text: '아직 열리지 않는 것들이에요. 만들어지면 위에 올라와요.' }),
        h('div', { class: 'tiles' }, GAMES_WIP.map(function (x) {
          return h('div', { class: 'tile off' }, [h('div', { class: 'ic', text: x[0] }), h('b', { text: x[1] }), h('span', { text: x[2] }), h('em', null, [h('span', { class: 'pill w', text: '준비 중' })])]);
        }))]);
    layout({ side: side, sideTitle: '물리 게임', main: main, frame: !!cur, full: true, active: 'games', title: cur ? cur.t : '물리 게임' });
  }

  /* ── 읽을거리(게시글): 목록은 posts/posts.json, 글은 posts/<slug>/index.html ── */
  function postsView(slug) {
    var cur = /^[a-z0-9-]+$/.test(slug || '') ? slug : '';
    var side = [navLink({ href: hashOf(['posts']), ic: '📰', label: '전체 글', cur: !cur })];
    layout({ side: side, sideTitle: '읽을거리', main: frameNode(cur ? 'posts/' + cur + '/index.html' : 'posts/index.html', '읽을거리', ''), frame: true, active: 'posts', title: '읽을거리' });
  }

  /* ── 실험·코딩: 가상 실험실·코드 작성방·실험 안내를 한 메뉴에 ── */
  function makeView(id) {
    var cur = MAKE.filter(function (x) { return x.id === id; })[0] || MAKE[0];
    var side = MAKE.filter(function (x) { return !x.hide; }).map(function (x) { return navLink({ href: hashOf(['make', x.id]), ic: x.ic, label: x.t, cur: x === cur || (cur.hide && x.id === 'labs') }); });   // hide: 왼쪽 목록에는 빼고 '실험 · 동아리' 카드로만 연다
    var frame = !!(cur.local || cur.board);
    var main = frame ? frameNode(cur.local ? BASE + cur.local : BOARD + cur.board, cur.t, '')
      : h('div', { class: 'wrap' }, [h('h1', { class: 'pt', text: '🔬 실험 · 동아리' }), h('p', { class: 'lead', text: '수업·동아리 실험 안내' }), labTiles(),
        h('h2', { class: 'st', text: '🎬 NIMS 영상 기반 동아리 실험 〈준비 중〉' }),
        h('p', { class: 'lead', text: '일본 물질·재료연구기구(NIMS)의 실험 영상에서 고른 후보예요. 실험 안내를 만드는 중이라 아직 열리지 않아요. 영상을 보고 재현 난이도와 재는 양을 정리한 것이에요.' }),
        h('h3', { text: '먼저 만들 실험' }), nimsTiles(NIMS_FIRST),
        h('h3', { text: '다음 후보' }), nimsTiles(NIMS_NEXT)]);
    layout({ side: side, sideTitle: '실험·코딩', main: main, frame: frame, full: true, active: 'make', title: cur.t });
  }

  /* ── 홈: 사용 안내 ── */
  function home(focusJoin) {
    var st = C.stats;
    var canvas = h('canvas', { 'aria-hidden': 'true' });
    var input = h('input', { id: 'jc', inputmode: 'numeric', pattern: '[0-9]{4}', maxlength: '4', placeholder: '0000', 'aria-label': '투표 코드 4자리', autocomplete: 'off' });
    var form = h('form', { onsubmit: function (e) {
      e.preventDefault();
      var c = input.value.replace(/\D/g, '');
      if (c.length === 4) location.href = BOARD + '/pi/' + c; else { input.focus(); }
    } }, [input, h('button', { type: 'submit', text: '참여' })]);
    var hero = h('section', { class: 'hero' }, [canvas,
      h('div', { class: 'lead-row' }, [h('img', { class: 'badge', src: 'crazyray-badge.svg', alt: 'CrazyRay', width: '150', height: '150' }), h('div', null, [
        h('h1', null, [h('b', { text: 'Crazy' }), h('i', { text: 'R' }), 'ay 물리 수업 아카이브']),
        h('p', { text: '수업 자료 · 인터랙티브 시뮬레이션 · 모션그래픽 · 학생 작품을 한곳에서. 복습하고, 직접 실험하고, 서로의 작품을 둘러보세요.' }),
        h('div', { class: 'stats' }, [
          h('div', null, [h('b', { text: String(st.lectures) }), h('span', { text: '수업 자료' })]),
          h('div', null, [h('b', { text: String(st.sims) }), h('span', { text: '시뮬레이션' })]),
          h('div', null, [h('b', { text: String(st.motion) }), h('span', { text: '모션그래픽' })])])])]),
      h('div', { class: 'join' }, [h('h3', { text: '📱 수업 중 투표에 참여하기' }),
        h('p', { text: '선생님이 화면에 보여 준 4자리 코드를 넣으세요. 폰 브라우저에서 바로 열려요.' }), form])]);
    paintRays(canvas);

    var steps = h('div', { class: 'panel' }, [h('h3', { text: '🎒 학생은 이렇게' }), h('ol', { class: 'steps' }, [
      h('li', null, [h('div', null, [h('b', { text: '오늘 수업 찾기' }), h('span', { text: '수업 자료에서 교과 → 단원 → 차시 순으로 찾아 열어요. 왼쪽 메뉴는 그대로 있고 오른쪽에서 실행돼요.' })])]),
      h('li', null, [h('div', null, [h('b', { text: '시뮬레이션 직접 만져 보기' }), h('span', { text: '슬라이드 안 시뮬레이션이나 시뮬레이션 메뉴에서 값을 바꿔 보며 확인해요.' })])]),
      h('li', null, [h('div', null, [h('b', { text: '수업 중 투표 참여' }), h('span', { text: '위 상자에 코드를 넣고 별명만 정하면 돼요. 이름·학번은 필요 없어요.' })])]),
      h('li', null, [h('div', null, [h('b', { text: '과제 확인하고 제출' }), h('span', { text: '과제 제출방에서 안내된 과제를 보고, 코드 작성방에서 작성·미리보기 후 제출해요.' })])])])]);
    var teach = h('div', { class: 'panel' }, [h('h3', { text: '🧑‍🏫 선생님은 이렇게' }), h('ol', { class: 'steps' }, [
      h('li', null, [h('div', null, [h('b', { text: '과제 만들기' }), h('span', { text: '과제 제출방의 “새 과제 만들기”에서 제목·과목·안내를 적으면 학생에게 보여요. (교사·관리자 로그인)' }), h('a', { href: '#/assign', text: ' 과제 제출방 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '교사 가입 신청 (처음 한 번)' }), h('span', { text: '위쪽 “🔑 교사 로그인”을 눌러 “교사 가입 신청”에서 아이디·이름·비밀번호를 적고(학교·담당 과목은 선택) 신청하세요. 관리자가 승인하면 같은 자리에서 로그인할 수 있어요. 학생 정보·이메일은 받지 않고, 내 수업과 학생 응답은 나만 볼 수 있어요.' }), h('a', { href: '#/teacher', text: ' 교사 로그인 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '수업 중 클리커 만들기' }), h('span', { text: '승인된 계정으로 로그인한 뒤, “교사 센터”의 “클리커”에서 수업을 열고 문항을 붙여 넣어요. 수업 자료를 연동하면 투영 창이 수업 자료와 클리커 화면의 분할뷰로 열려요.' }), h('a', { href: '#/clicker', text: ' 클리커 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '자료 관리' }), h('span', { text: '카드 순서·공개/숨김·조회수는 관리자로 로그인해 교사 센터에서 바꿔요.' }), h('a', { href: '#/teacher', text: ' 교사 센터 →' })])])])]);
    var guide = h('div', { class: 'panel' }, [h('h3', { text: '🧭 메뉴별 활용법' }), h('ol', { class: 'steps' }, [
      h('li', null, [h('div', null, [h('b', { text: '📚 수업 자료' }), h('span', { text: '교과 → 단원 → 차시 순으로 수업 슬라이드를 찾아요. 오른쪽에서 바로 열리고 “⛶ 전체 화면”으로 크게 볼 수 있어요. 복습할 때는 발문에 먼저 답해 본 뒤 넘겨 보세요.' }), h('a', { href: '#/lectures', text: ' 수업 자료 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '🧪 시뮬레이션' }), h('span', { text: '교과(물리·화학·생명과학 등) → 분야(역학·전자기·광학 등) 순으로 골라요. 조건을 하나만 바꿔 결과를 예상한 뒤 확인하면 좋아요. 카메라·소리 측정 도구는 “기타”와 물리의 “분석 도구”에 있어요.' }), h('a', { href: '#/sims', text: ' 시뮬레이션 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '🎬 모션그래픽' }), h('span', { text: '한 개념을 짧은 영상으로 정리했어요. 수업 전에 미리 보거나 시험 전에 복습할 때 쓰세요. 아래 재생 바로 원하는 장면을 다시 볼 수 있어요.' }), h('a', { href: '#/motion', text: ' 모션그래픽 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '🎮 물리 게임' }), h('span', { text: '배구·행성 러너·디펜스·도시 건설·보드게임·이야기 게임을 한곳에 모았어요. 놀다 보면 포물선·중력·충격량 같은 법칙이 몸에 익어요. 만들고 있는 게임도 미리 볼 수 있어요.' }), h('a', { href: '#/games', text: ' 물리 게임 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '🛠 실험·코딩' }), h('span', { text: '회로 가상 실험실은 부품을 끌어다 이어 전압·전류를 재고, 아두이노 가상 실험실은 센서를 연결해 코드를 실행해요. 마이크로비트 실험실은 파이썬이나 블록으로 센서 실험을 해요. 모두 예제부터 시작하세요. 코드 작성방에서는 HTML·CSS·JS를 바로 미리 볼 수 있어요.' }), h('a', { href: '#/make', text: ' 실험·코딩 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '🏛 메타버스 체험관' }), h('span', { text: '학교를 본뜬 3D 전시관의 교실과 과학실을 걸어 다니며 학생 작품, 실험 기구, 시뮬레이션을 직접 실행해 보세요.' }), h('a', { href: '#/students/museum%2Findex.html', text: ' 메타버스 체험관 →' })])])])]);

    var tips = h('div', { class: 'panel' }, [h('h3', { text: '💡 알아 두면 좋아요' }), h('ul', { style: 'margin:0;padding-left:1.2em;color:var(--sub)' }, [
      h('li', { text: '맨 위 메뉴와 왼쪽 메뉴는 그대로 있고, 오른쪽 내용만 바뀌어요. 왼쪽 위 « 버튼으로 왼쪽 메뉴를 줄이거나 펼 수 있어요.' }),
      h('li', { text: '길을 잃으면 왼쪽 위 로고(홈)나 🔎 검색(/ 키)을 쓰세요. 자료 위의 ↗ 는 새 탭으로 열어요.' }),
      h('li', { text: '모든 자료는 설치 없이 브라우저에서 열려요. 폰·태블릿도 괜찮아요.' }),
      h('li', { text: '오른쪽 위 🌓 로 밝은 화면과 어두운 화면을 바꿀 수 있어요.' })])]);

    setView([h('div', { class: 'wrap' }, [hero,
      h('h2', { class: 'st', text: '이 사이트, 이렇게 쓰세요' }), h('div', { class: 'how' }, [guide, steps, teach]),
      h('h2', { class: 'st' }), tips])], 'home', '');
    if (focusJoin) setTimeout(function () { input.focus(); }, 50);
  }

  /* 히어로 배경: 굴절하는 빛살(움직임 줄이기 설정이면 한 번만 그린다) */
  function paintRays(cv) {
    var ctx = cv.getContext('2d'), t = 0, raf = 0;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function size() { var r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
    function draw() {
      if (!cv.isConnected) { cancelAnimationFrame(raf); return; }
      var w = cv.clientWidth, hh = cv.clientHeight; ctx.clearRect(0, 0, w, hh);
      var y0 = hh * .62, x0 = w * .42;
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(w, y0); ctx.stroke();
      for (var i = 0; i < 7; i++) {
        var a = -0.55 + i * .14 + Math.sin(t / 90 + i) * .02, b = a * .62;
        ctx.strokeStyle = 'hsla(' + (28 + i * 6) + ',100%,62%,' + (.5 - i * .04) + ')'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x0 - Math.cos(a) * w, y0 - Math.sin(a) * w * .9); ctx.lineTo(x0, y0); ctx.lineTo(x0 + Math.cos(b) * w, y0 + Math.sin(b) * w * .9); ctx.stroke();
      }
      t++; if (!still) raf = requestAnimationFrame(draw);
    }
    size(); draw(); addEventListener('resize', function () { size(); if (still) draw(); });
  }

  /* 모션그래픽 '과학책(고전)' 책별 안내. 열쇠는 motion-graphic/index.json 의 unit */
  var BOOKS = {
    '『별의 전령』(1610)': [
      ['책 소개', 'Sidereus Nuncius. 갈릴레오가 1610년 3월 베네치아에서 펴낸 짧은 라틴어 책이에요. 직접 만든 망원경으로 본 달의 울퉁불퉁한 표면, 맨눈에 안 보이던 수많은 별, 목성 둘레를 도는 별 네 개를 그림과 관측 기록으로 알렸어요.'],
      ['왜 중요한가', '망원경 관측을 처음 책으로 알린 저작이에요. 하늘의 천체는 흠 없이 완전하다는 생각이 흔들렸고, 모든 것이 지구 둘레를 돌지는 않는다는 증거가 나왔어요. 이 발견만으로 지동설이 증명된 것은 아니지만, 하늘에 관한 주장을 관측으로 따지는 길을 넓혔어요.'],
      ['참고 문헌', ['Galileo Galilei, Sidereus Nuncius, 베네치아 초판(1610): Smithsonian Libraries 스캔(Internet Archive), Houghton Library(Harvard) 소장본 도판', '프랑크푸르트판(1610): Wellcome Collection, CC BY 4.0', 'E. S. Carlos 영어 번역(1880)', '7편의 책이 나온 뒤 이야기는 책 밖의 일반적인 과학사 지식을 간추린 것이에요']],
      ['만든 방법', ['갈릴레오가 1인칭으로 들려주는 각색 해설', '초판 도판을 그대로 보여 주고, 산 높이 계산 같은 내용은 도해를 새로 그려 움직임으로 설명', '해설 음성은 AI 합성 음성(Supertonic)']]
    ],
    '『새로운 두 과학』(1638)': [
      ['책 소개', '갈릴레오가 종교재판 뒤 가택 연금 중에 써서 1638년 네덜란드 레이던에서 펴낸 책이에요. 살비아티·사그레도·심플리치오가 나흘 동안 대화하며 두 가지를 다뤄요. 물체가 부러지지 않고 버티는 힘(재료의 세기)과 운동(등속·가속·포물선)이에요.'],
      ['왜 중요한가', '낙하와 포물선 운동을 수학으로 나타내고 실험과 연결해, 뒤에 뉴턴 역학이 서는 바탕이 됐어요. 크기가 커지면 같은 모양이라도 약해진다는 규모의 법칙은 지금도 공학과 생물을 설명할 때 써요.'],
      ['참고 문헌', ['H. Crew · A. de Salvio 영어 번역 Dialogues Concerning Two New Sciences(1914, Internet Archive)', '대사는 번역본을 줄여 우리말로 옮긴 것이에요', '뒤에 밝혀진 과학과 역사는 \'책 밖 이야기\'로 표시했어요']],
      ['만든 방법', ['코드로 그린 인물이 마주 보고 말하는 대화 애니메이션. 인물의 모습은 상상 재현', '도해와 시연 장면은 코드로 그려 움직임으로 설명', '해설 음성은 AI 합성 음성(Supertonic)', '배경 음악은 바흐 작품, Kimiko Ishizaka 연주(CC0 공개)']]
    ],
    '『촛불의 과학』(1861)': [
      ['책 소개', 'The Chemical History of a Candle. 마이클 패러데이(1791~1867)가 런던 왕립연구소에서 어린이와 청소년에게 한 여섯 번의 강연을 1861년에 책으로 펴냈어요. 촛불 하나에서 시작해 연소, 물, 공기, 호흡까지 이어져요.'],
      ['왜 중요한가', '가까운 물건을 직접 관찰하고 실험하며 "왜?"를 묻는 방법을 보여 주는 과학 대중 강연의 고전이에요.'],
      ['참고 문헌', ['Michael Faraday, The Chemical History of a Candle, W. Crookes 편집 (Project Gutenberg #14474)', 'NASA, Why NASA is studying flames in space', 'WHO, Household air pollution (2025-12-16)', 'CCAC·US EPA, 블랙카본 자료', 'Zemansky, Heat and Thermodynamics 4.14절(열복사)', 'Wikipedia, Hydrogen production', 'US DOE, Hydrogen Production: Electrolysis', 'NOAA, How much oxygen comes from the ocean?', 'NOAA, Ocean acidification', 'Climate.us, Atmospheric carbon dioxide (2025)', 'Wikipedia, Atmosphere of Earth · John Tyndall', 'Wikipedia, Breathing · Cellular respiration', '대사는 각색이고, 『패러데이 ○강을 줄여 옮김』 표시가 있는 말만 원문의 뜻을 옮긴 것이에요']],
      ['함께 읽을 책', ['Oliver Sacks, Uncle Tungsten (2001)', '샘 킨 『사라진 스푼』, 이충호 옮김, 해나무', '패러데이 『촛불 하나의 과학』, 인간희극']],
      ['만든 방법', ['19세기 삽화풍 패러데이 그림은 AI 생성(Higgsfield), 모습은 상상 재현', '촛불과 실험 장면은 코드로 그린 단순화 그림', '해설 음성은 AI 합성 음성(Supertonic)', '배경 음악은 바흐 작품, Kimiko Ishizaka 연주(CC0 공개)']]
    ],
    '『종의 기원』(1859)': [
      ['책 소개', 'On the Origin of Species. 찰스 다윈(1809~1882)이 1859년 런던에서 펴낸 책이에요. 생물의 종은 따로따로 만들어진 것이 아니라 공통 조상에서 갈라져 왔고, 그 주된 길이 자연선택이라고 여러 사실을 모아 논증했어요. 다윈은 이 책을 "하나의 긴 논증"이라고 불렀어요.'],
      ['왜 중요한가', '생물이 왜 이렇게 다양하고 또 서로 닮았는지를 하나의 원리로 설명해 지금의 생물학을 잇는 뼈대가 됐어요. 초판에는 유전의 원리가 없었고, 뒤에 멘델의 유전 법칙과 DNA 연구가 더해졌어요. 자연에서 일어나는 일이 곧 옳은 일이라는 뜻은 아니에요.'],
      ['참고 문헌', ['Charles Darwin, On the Origin of Species, 1859 초판 (Project Gutenberg #1228)', 'Mendel, 식물 잡종 실험, 1865 발표·1866 출판', 'Watson·Crick, DNA 이중나선, Nature, 1953', '유전자 편집 토마토, Nature Biotechnology 소식, 2021', 'FAO, 바나나 시듦병(TR4) 대응 계획', 'Darwin, 앵초류의 종 구분 논문, 1868', 'Grant·Grant, 다윈 핀치의 형질 치환, Science, 2006', '블루길·큰입배스의 국내 도입을 다룬 논문 (koreascience JAKO202123258355418)', 'Mills 외, 눈덧신토끼의 위장 불일치, PNAS, 2013', 'Zimova 외, 위장 불일치의 적응도 비용, Ecology Letters, 2016', 'Baym 외, 거대 접시 위의 항생제 내성 진화, Science, 2016', 'Olsen 외, 북대서양 대구의 성숙 변화, Nature, 2004 (해석에 반론)', 'Nilsson·Pelger, 눈이 진화하는 데 걸리는 시간의 비관적 추정, 1994', 'Hales, 벌집 추측의 증명', 'Karihaloo 외, 벌집 육각형의 형성, J. R. Soc. Interface, 2013', 'Hecht, Optics 5판 (바늘구멍과 렌즈)', 'Daeschler·Shubin·Jenkins, 틱타알릭, Nature, 2006', 'England·Molnar·Richter, 켈빈에 대한 페리의 비판, GSA Today, 2007', 'USGS, 지구의 나이', 'IPBES, 생물다양성과 생태계 서비스 국제 평가, 2019', 'Darwin, 씨앗의 바닷물 저항 실험, 1857', 'Surtsey 섬 식물 정착 연구, Biogeosciences, 2014', 'Measey 외, 상투메 섬 개구리의 분산, J. Biogeography, 2007', 'Lenoir 외, 바다와 육지 생물의 분포 이동, Nature Ecology & Evolution, 2020', 'Barnosky 외, 여섯 번째 대멸종은 왔는가, Nature, 2011', '사람과 침팬지 유전체 비교, Nature, 2005', 'Darwin, Notebook B (1837~1838)', '대사는 각색이고, 『초판을 줄여 옮김』 표시가 있는 말만 원문의 뜻을 옮긴 것이에요']],
      ['함께 읽을 책', ['다윈 지음, 장대익 옮김 『종의 기원』, 사이언스북스 (초판 번역)', '조너선 와이너, 양병찬 옮김 『핀치의 부리』, 동아시아', '마크 쿨란스키, 박중서 옮김 『대구』, 알에이치코리아', '리처드 도킨스, 이용철 옮김 『눈먼 시계공』, 사이언스북스', '도널드 프로세로, 김정은 옮김 『진화의 산증인, 화석 25』, 뿌리와이파리', '소어 핸슨, 하윤숙 옮김 『씨앗의 승리』, 에이도스', '닐 슈빈, 김명남 옮김 『내 안의 물고기』, 김영사', '엘리자베스 콜버트 『여섯 번째 대멸종』, 쌤앤파커스', '스티븐 제이 굴드, 김동광 옮김 『인간에 대한 오해』, 사회평론']],
      ['만든 방법', ['19세기 도감풍 인물 그림은 AI 생성(Higgsfield), 옛 인물의 모습은 상상 재현', '비둘기와 지도, 그래프는 코드로 그린 단순화 그림', '해설 음성은 AI 합성 음성(Supertonic)', '배경 음악은 바흐 작품, Kimiko Ishizaka 연주(CC0 공개)']]
    ],
    '『자산어보』': [
      ['책 소개', '玆山魚譜. 정약전(1758~1816)이 흑산도 유배 중에 지은 바다 생물 책이에요. 섬에 사는 창대(장덕순)와 함께 살피고 따졌고, 1814년에 서문을 썼어요. 생물을 비늘이 있는 것, 없는 것, 껍데기가 있는 것, 그 밖의 것으로 나눠 이름과 생김새, 습성, 쓰임을 적었어요.'],
      ['왜 중요한가', '직접 본 것과 바닷가 사람의 지식을 모아, 이름조차 정해지지 않았던 생물을 적어 남긴 기록이에요. 옛 책의 설명과 관찰이 다를 때를 살필 수 있고, 지금의 바다와 견주는 출발점이 돼요.'],
      ['참고 문헌', ['『자산어보』 필사본, 서울대학교 규장각한국학연구원 가람古639.2-J466j (한문 원문 대조)', '김진구 외, 『자산어보』 어류 이름 고증, 한국어류학회지 36(4), 2024', 'Oeffner·Lauder, 상어 가죽의 유체역학 실험, J. Exp. Biol., 2012', 'Pacoureau 외, 먼바다 상어·가오리 감소, Nature, 2021', '한국민족문화대백과사전 「청어」(박구병)', 'Hempel·Blaxter, 청어의 부화 온도와 등뼈 수 실험, J. du Conseil, 1961', '청어 어획량(뉴스1 2026-12-05)·노무라입깃해파리(경향신문 2026-07-24) 보도', 'Darwin, On the Origin of Species, 1859', '상괭이 폐사·혼획 보도(해양수산부 자료 인용)와 탈출장치 시험(국립수산과학원, 아시아투데이 2024-02-07)', '우리말은 풀어 쓴 것이고 대사는 각색이에요', '수온·어획량 같은 지금의 자료는 원문에 없는 덧붙임이에요 (국립수산과학원 자료를 인용한 보도, 서울신문 2026-12-11)']],
      ['만든 방법', ['수묵화풍 인물 그림은 AI 생성(Higgsfield), 옛 인물의 모습은 상상 재현', '물고기와 지도, 그래프는 코드로 그린 단순화 그림', '해설 음성은 AI 합성 음성(Supertonic)', '배경 음악은 바흐 작품, Kimiko Ishizaka 연주(CC0 공개)']]
    ],
    '『의산문답』': [
      ['책 소개', '조선 학자 홍대용(1731~1783)이 1765~1766년 베이징 여행 뒤에 지은 문답 형식의 글이에요. 학문을 오래 닦은 허자(虛子)가 의무려산에서 실옹(實翁)을 만나, 사람과 사물, 땅과 하늘, 중화와 오랑캐를 두고 묻고 답해요.'],
      ['왜 중요한가', '둥근 땅이 하루에 한 번 돈다는 생각, 끝없는 우주에는 정해진 가운데가 없다는 생각을 펼쳤어요. 사람만 귀하다거나 중국만 중심이라는 생각도 되물었어요. 설명 가운데 지금 과학과 다른 것도 많아서, 무엇이 맞고 어떻게 따졌는지 견주어 보기에 좋아요.'],
      ['참고 문헌', ['홍대용, 『담헌서』 내집 보유 「의산문답」 한문 원문(위키문헌 판)', '우리말은 원문을 바탕으로 풀어 쓴 것이고 대사 일부는 각색이에요', '아리스토텔레스·갈릴레오·코페르니쿠스 등 견주는 내용과 현대 과학은 원문에 없는 덧붙임이에요']],
      ['만든 방법', ['수묵화풍 인물·배경 그림은 AI 생성(Higgsfield), 옛 인물의 모습은 상상 재현', '월식 그림자, 행성의 뒷걸음 같은 장면은 코드로 계산해 그린 단순화 모형', '해설 음성은 AI 합성 음성(Supertonic)', '배경 음악은 바흐 작품, Kimiko Ishizaka 연주(CC0 공개)']]
    ]
  };
  function bookInfo(unit) {
    return h('div', { class: 'panel bookinfo' }, BOOKS[unit].map(function (r) {
      return h('div', null, [h('h3', { text: r[0] }), Array.isArray(r[1]) ? h('ul', null, r[1].map(function (t) { return h('li', { text: t }); })) : h('p', { text: r[1] })]);
    }));
  }

  /* ── 수업 자료 / 모션그래픽: 좌측 트리 + (단원별 차시 목록 | 실행 중인 자료) ── */
  var SUBJ_IC = { '물리학': '⚛️', '역학과 에너지': '⚙️', '전자 과학': '🔌', '과학책(고전)': '📜', '전자기와 양자': '🧲', '실험 활동지': '🧪' };
  function romanIc(u) { var m = /^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ])/.exec(u || ''); return m ? m[1] : '·'; }
  function lecturesView(parts, kind) {
    var items = kind === 'motion' ? C.motion : C.lectures, trees = tree(items);
    var base = kind, title = kind === 'motion' ? '모션그래픽' : '수업 자료';
    var sSub = parts[1] || '', sUnit = parts[2] || '', open = parts[3] || '', frag = /^[gpe]$/.test(parts[4] || '') ? '#' + parts[4] : '';
    
    var side = [navLink({ href: hashOf([base]), ic: '☰', label: '전체', n: items.length, cur: !sSub && !open })];
    trees.forEach(function (s) {
      var d = h('details', { open: sSub === s.name }, [h('summary', { title: s.name }, [h('span', { class: 'ic', text: SUBJ_IC[s.name] || '📘' }), h('span', { class: 'lb', text: s.name }), h('span', { class: 'n', text: String(s.count) })])]);
      d.appendChild(navLink({ href: hashOf([base, s.name]), ic: '≡', label: '이 교과 전체', cls: 'u', cur: sSub === s.name && !sUnit && !open }));
      var series = {};   // series(예: 갈릴레오 저서)가 있는 단원은 그 이름의 접이 묶음 안에 둔다
      s.units.forEach(function (u) {
        var box = d, cls = 'u';
        if (u.series) {
          cls = 'u s';
          if (!series[u.series]) d.appendChild(series[u.series] = h('details', { class: 'course', open: true }, [h('summary', { title: u.series }, [h('span', { class: 'lb', text: u.series })])]));
          box = series[u.series];
        }
        box.appendChild(navLink({ href: hashOf([base, s.name, u.name]), ic: romanIc(u.name), roman: true, label: u.name, n: u.items.length, cls: cls, cur: sSub === s.name && sUnit === u.name && !open }));
      });
      side.push(d);
    });

    var main, frame = false;
    if (open) {
      var it = items.filter(function (x) { return x.path === open; })[0];
      frame = true;
      main = it ? frameNode(BASE + FOLDER[kind] + it.path + frag, it.title, hashOf([base, sSub, sUnit])) : notFound(hashOf([base, sSub, sUnit]));
    } else {
      var wrap = h('div', { class: 'wrap' });
      var crumb = [h('a', { href: hashOf([base]), text: title })];
      if (sSub) { crumb.push(' › '); crumb.push(h('a', { href: hashOf([base, sSub]), text: sSub })); }
      if (sUnit) { crumb.push(' › '); crumb.push(sUnit); }
      wrap.appendChild(h('div', { class: 'crumb' }, crumb));
      wrap.appendChild(h('h1', { class: 'pt', text: sUnit || sSub || (kind === 'motion' ? '모션그래픽 전체' : '수업 자료 전체') }));
      var books = kind === 'motion' && sSub === '과학책(고전)';
      if (books && BOOKS[sUnit]) wrap.appendChild(bookInfo(sUnit));
      else if (books) wrap.appendChild(h('p', { class: 'lead', text: '고전 과학책을 영상으로 풀어 봐요. 책마다 \'이 책 소개\'에서 내용과 의미, 참고 문헌, 만든 방법을 볼 수 있어요.' }));
      else wrap.appendChild(h('p', { class: 'lead', text: kind === 'motion' ? '개념을 짧은 영상으로 정리했어요. 단원 순서대로 보면 수업 흐름과 맞아요. 누르면 오른쪽에서 바로 재생돼요.' : '교과 → 단원 → 차시 순서예요. 누르면 이 화면 안에서 열려요(↗ 는 새 탭).' }));
      var shown = 0;
      trees.forEach(function (s) {
        if (sSub && sSub !== s.name) return;
        var to = wrap;
        if (!sSub) {
          var st = h('h2', { class: 'st', text: s.name }, [h('small', { text: s.count + '개' })]);
          wrap.appendChild(to = h('details', { class: 'subj' }, [h('summary', null, [st])]));
        }
        var last = '';
        s.units.forEach(function (u) {
          if (sUnit && sUnit !== u.name) return;
          shown++;
          if (u.series && u.series !== last) to.appendChild(h('h3', { class: 'series', text: last = u.series }));
          var box = h('section', { class: 'unit' });
          box.appendChild(h('h2', null, [u.name, h('small', { text: u.items.length + (kind === 'motion' ? '편' : '차시') })]));
          if (kind === 'motion' && BOOKS[u.name] && !sUnit) box.appendChild(h('details', { class: 'bookmore' }, [h('summary', { text: '📖 이 책 소개' }), bookInfo(u.name)]));
          var list = h('div', { class: 'lessons' });
          u.items.forEach(function (x, i) { list.appendChild(lessonRow(x, i + 1)); });
          box.appendChild(list);
          to.appendChild(box);
        });
      });
      if (!shown) wrap.appendChild(h('div', { class: 'empty', text: '해당 분류의 자료가 없어요.' }));
      main = wrap;
    }
    layout({ side: side, sideTitle: title, main: main, frame: frame, active: base, title: sUnit || sSub || title });
  }

  /* ── 시뮬레이션: 분야 사이드 + 단원 칩 | 실행 중인 시뮬 ── */
  function simsView(parts) {
    var gk = parts[1] || '', uf = parts[2] || '', open = parts[3] || '';
    var grp = C.groups.filter(function (g) { return g.key === gk; })[0];
    var fld = !grp && C.fields.filter(function (f) { return f.key === gk; })[0];   // 옛 분야 주소(#/sims/optics)도 연다
    var s0 = open && C.sims.filter(function (x) { return x.href === open; })[0];
    var cur = s0 ? s0.group : gk;
    // 시뮬레이션 메뉴: 교과 → 분야(역학·전자기·광학 …). 과목·단원은 카드 안 표시로만 남긴다.
    function unitsOf(s) { return [s.unit].concat(s.also || []).filter(Boolean); }
    function inGroup(g) { return C.sims.filter(function (s) { return s.group === g.key; }); }
    function fieldsOf(items) { return C.fields.filter(function (f) { return items.some(function (s) { return s.field === f.key; }); }); }   // 분야 순서는 catalog 의 fields 순서
    if (grp && uf && !fieldsOf(inGroup(grp)).some(function (f) { return f.key === uf; })) uf = '';   // 옛 단원 주소는 교과 전체로 연다

    var list = grp ? inGroup(grp) : fld ? C.sims.filter(function (s) { return s.field === fld.key; }) : C.sims;
    var shown = uf ? list.filter(function (s) { return s.field === uf; }) : list;

    var side = [navLink({ href: hashOf(['sims']), ic: '☰', label: '전체', n: C.sims.length, cur: !gk && !open })];
    // 아코디언(같은 name 의 details 는 하나만 열린다): 지금 보는 교과만 펼친다
    var openG = fld ? (list[0] || {}).group : cur;
    function fold(o, ic, label, n) { return h('details', o, [h('summary', { title: label }, [h('span', { class: 'ic', text: ic }), h('span', { class: 'lb', text: label }), h('span', { class: 'n', text: String(n) })])]); }
    C.groups.forEach(function (g) {
      var items = inGroup(g);
      if (!items.length) { side.push(navLink({ href: hashOf(['sims', g.key]), ic: g.icon, label: g.key, n: 0, cur: cur === g.key })); return; }
      var fl = fieldsOf(items);
      if (fl.length === 1 && fl[0].title === g.key) { side.push(navLink({ href: hashOf(['sims', g.key]), ic: g.icon, label: g.key, n: items.length, cur: cur === g.key && !open })); return; }   // 분야가 자기 하나뿐(스포츠·복원과학): 접지 않는다
      var d = fold({ name: 'simg', open: openG === g.key }, g.icon, g.key, items.length);
      function link(u, o) { o.href = hashOf(['sims', g.key, u]); o.cur = gk === g.key && uf === u && !open; d.appendChild(navLink(o)); }
      link('', { ic: '≡', label: '이 교과 전체', cls: 'u', n: items.length });
      fieldsOf(items).forEach(function (f) { link(f.key, { ic: f.icon, label: f.title, cls: 'u', n: items.filter(function (s) { return s.field === f.key; }).length }); });
      side.push(d);
    });

    var main, frame = false;
    if (open) {
      frame = true;
      main = s0 ? frameNode(BASE + s0.href, s0.title, hashOf(['sims', gk, uf])) : notFound(hashOf(['sims', gk, uf]));
    } else {
      var wrap = h('div', { class: 'wrap' });
      var top = grp || fld, topName = grp ? grp.key : fld ? fld.title : '';
      var crumb = [h('a', { href: hashOf(['sims']), text: '시뮬레이션' })];
      if (top) { crumb.push(' › '); crumb.push(h('a', { href: hashOf(['sims', gk]), text: topName })); }
      var ufF = uf && C.fields.filter(function (f) { return f.key === uf; })[0];
      if (ufF) { crumb.push(' › '); crumb.push(T(ufF.title)); }
      wrap.appendChild(h('div', { class: 'crumb' }, crumb));
      wrap.appendChild(h('h1', { class: 'pt', text: ufF ? ufF.icon + ' ' + T(ufF.title) : top ? top.icon + ' ' + T(topName) : '🧪 시뮬레이션 전체' }));
      wrap.appendChild(h('p', { class: 'lead', text: '설치 없이 브라우저에서 실행돼요. 왼쪽에서 교과 → 분야를 고르고, 카드를 누르면 오른쪽에서 바로 열려요.' }));
      var fs = fieldsOf(list);
      if (fs.length > 1) {
        var chips = h('div', { class: 'filters' }, [h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!uf), text: '모든 분야', onclick: function () { location.hash = hashOf(['sims', gk]); } })]);
        fs.forEach(function (f) { chips.appendChild(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(uf === f.key), text: f.title, onclick: function () { location.hash = hashOf(['sims', gk, f.key]); } })); });
        wrap.appendChild(chips);
      }
      wrap.appendChild(h('div', { class: 'grid' }, shown.map(function (s) {
        var at1 = s.unit, p = at1 ? at1.split(' · ') : [];
        var more = unitsOf(s).filter(function (u) { return u !== at1; }).map(function (u) { return ['+ ' + T(u.split(' · ')[0]), 'a']; });
        return card({ href: hashOf(['sims', gk, uf, s.href]), title: s.title, desc: s.desc, icon: s.icon, thumb: s.thumb ? BASE + s.thumb : '', pills: [p[0] ? [p[0], 'a'] : null, s.wip ? ['준비 중', 'w'] : null, p[1] ? [p[1]] : null].filter(Boolean).concat(more) });
      })));
      if (!shown.length) wrap.appendChild(h('div', { class: 'empty', text: '여기에 넣을 시뮬레이션은 준비 중이에요.' }));
      main = wrap;
    }
    layout({ side: side, sideTitle: '시뮬레이션', main: main, frame: frame, active: 'sims', title: grp ? grp.key : fld ? fld.title : '시뮬레이션' });
  }

  /* ── 학생 작품 ── */
  function studentsView(parts) {
    var open = parts[1] || '';
    var side = [navLink({ href: hashOf(['students']), ic: '☰', label: '전체', n: C.students.length, cur: !open })];
    C.students.forEach(function (s) {
      side.push(navLink({ href: hashOf(['students', s.path]), ic: s.title ? '🏛' : '🎓', label: (s.title && s.title.replace(/^🏛\s*/, '')) || (s.year + '-' + s.semester + ' ' + s.subject + (s.unit ? ' · ' + s.unit : '')), n: s.count, cur: open === s.path }));
    });
    var main, frame = false;
    if (open) {
      var s0 = C.students.filter(function (x) { return x.path === open; })[0];
      frame = true;
      main = s0 ? frameNode(BASE + 'students/' + s0.path, s0.title || (s0.year + '학년도 ' + s0.semester + '학기 ' + s0.subject), hashOf(['students'])) : notFound(hashOf(['students']));
    } else {
      var wrap = h('div', { class: 'wrap' }, [h('h1', { class: 'pt', text: '🏛 메타버스 체험관' }),
        h('p', { class: 'lead', text: '학교를 본뜬 3D 전시관에서 학생 작품과 시뮬레이션을 걸으며 볼 수 있어요. 학생 작품은 선생님이 확인한 작품만 올라와요.' })]);
      var g = h('div', { class: 'grid' });
      C.students.forEach(function (s) {
        g.appendChild(card({ href: hashOf(['students', s.path]), icon: s.title ? '🏛' : '🎓', thumb: s.thumb ? BASE + 'students/' + s.thumb : '', title: s.title || (s.year + '학년도 ' + s.semester + '학기 · ' + s.subject + (s.unit ? ' · ' + s.unit : '')), desc: s.desc, pills: [['작품 ' + s.count, 'a']] }));
      });
      wrap.appendChild(g);
      wrap.appendChild(h('h2', { class: 'st', text: '과제 제출방' }));
      wrap.appendChild(h('div', { class: 'tiles' }, [h('a', { class: 'tile', href: '#/assign' }, [h('div', { class: 'ic', text: '📝' }), h('b', { text: '제출된 과제 보기' }), h('span', { text: '이번 과제와 제출 현황을 모아 봐요.' }), h('em', { text: '열기 →' })])]));
      main = wrap;
    }
    layout({ side: side, sideTitle: '메타버스 체험관', main: main, frame: frame, active: 'students', title: '메타버스 체험관' });
  }

  /* ── 과제 제출방·코드 작성방·클리커: board 화면을 내용 영역에 띄운다(같은 사이트 계열이라 관리자 로그인이 그대로 유지된다) ── */
  function libraryCfg() {
    var it = [['🧰', '프로그램 내려받기', '/library']];
    if (ME.kind === 'admin') it.push(['⚙', '자료실 관리', '/admin/library']);
    return { title: '교사 자료실', items: it };
  }
  function boardView(key, parts) {
    var cfg = key === 'teacher' ? teacherCfg() : key === 'library' ? libraryCfg() : BOARDNAV[key], want = parts[1] || cfg.items[0][2];
    if (!cfg.items.some(function (x) { return x[2] === want; })) want = cfg.items[0][2];
    var side = cfg.items.map(function (x) { return navLink({ href: hashOf([key, x[2]]), ic: x[0], label: x[1], cur: x[2] === want }); });
    var cur = cfg.items.filter(function (x) { return x[2] === want; })[0];
    var src = want.indexOf('local:') === 0 ? BASE + want.slice(6) : BOARD + want;
    layout({ side: side, sideTitle: cfg.title, main: frameNode(src, cur[1], ''), frame: true, active: key, title: cfg.title });
  }

  /* ── 논술 시험: 학생은 6자리 코드로 board 의 시험 화면을 '새 탭'에서 연다(셸 메뉴·iframe 안에서는 전체화면·이탈 감지가 어긋난다) ── */
  function essayView() {
    var input = h('input', { id: 'ec', maxlength: '6', placeholder: 'ABC234', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': '논술 시험 코드 6자리' });
    var msg = h('div', { class: 'essay-msg', role: 'status' });
    var form = h('form', { class: 'essay-form', onsubmit: function (e) {
      e.preventDefault();
      var c = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length !== 6) { msg.textContent = T('시험 코드는 영문·숫자 6자리예요.'); return; }
      msg.textContent = '';
      window.open(BOARD + '/essay/' + c, '_blank', 'noopener');
    } }, [input, h('button', { type: 'submit', class: 'essay-go', text: '시험 화면 열기' })]);
    /* 상시 개방 연습: board 가 알려 주는 목록을 읽어 버튼으로 보인다. 실패(board 재시작 전·오프라인)하면 조용히 숨긴다. */
    var pr = h('div', { class: 'panel essay-prac', hidden: '' });
    fetch(BOARD + '/essay/api/open', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var ex = (j && j.exams) || [];
      if (!ex.length) return;
      pr.textContent = '';
      pr.appendChild(h('h3', { text: '🏠 연습 바로 시작' }));
      pr.appendChild(h('p', { class: 'essay-t', text: '코드 없이 들어가요. 제출하면 예시 답안이 바로 나오고, 다시 풀 수도 있어요. 연습 답안은 선생님이 볼 수 있어요.' }));
      var box = h('div', { class: 'essay-pbtns' }), lastTopic = null;
      ex.forEach(function (x) {
        if (x.topic && x.topic !== lastTopic) { box.appendChild(h('h4', { class: 'essay-topic', text: T(x.topic) })); }
        lastTopic = x.topic || null;
        var d = x.open_until ? new Date((x.open_until + 32400) * 1000) : null;
        var until = d ? (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') : '';
        box.appendChild(h('a', { class: 'essay-go essay-pb', href: BOARD + '/essay/' + x.code, target: '_blank', rel: 'noopener' }, [
          h('span', { text: T(x.label) }), h('small', { text: (until ? T('마감') + ' ' + until + ' · ' : '') + (x.limit_min ? x.limit_min + T('분') : T('시간 제한 없음')) })]));
      });
      pr.appendChild(box); pr.hidden = false;
    }).catch(function () {});
    var nodes = [h('h1', { class: 'pt', text: '✍️ 논술 연습방' }),
      h('p', { class: 'lead', text: '선생님이 화면에 보여 준 6자리 코드를 넣으면 시험 화면이 새 탭에서 열려요. (QR을 찍어도 같은 화면이 열려요.)' }),
      h('div', { class: 'essay-cols' }, [h('div', { class: 'essay-col' }, [pr]), h('div', { class: 'essay-col' }, [
      h('div', { class: 'panel essay-box' }, [h('h3', { text: '시험 코드' }), form, msg]),
      h('div', { class: 'panel' }, [h('h3', { text: '시험 전에 알아 두세요' }), h('ol', { class: 'steps' }, [
        h('li', null, [h('div', null, [h('b', { text: '분반·학번·이름을 입력해요' }), h('span', { text: '같은 학번으로 다시 들어오면 쓰던 답이 그대로 이어져요.' })])]),
        h('li', null, [h('div', null, [h('b', { text: '시험 화면은 전체화면으로 열려요' }), h('span', { text: '시험 중 다른 탭·창·앱으로 가면 횟수와 시간이 선생님 화면에 기록돼요.' })])]),
        h('li', null, [h('div', null, [h('b', { text: '답은 직접 입력해요' }), h('span', { text: '붙여넣기는 막혀 있어요. 수식은 답안칸 위의 입력판에서 넣을 수 있어요.' })])]),
        h('li', null, [h('div', null, [h('b', { text: '연습 문항으로 먼저 해 봐요' }), h('span', { text: '연습 시험은 제출 뒤에 내 답과 예시 답안을 비교할 수 있어요. 코드는 선생님이 알려 줘요.' })])])])])])])];
    if (ME.in) nodes.push(h('div', { class: 'panel' }, [h('h3', { text: '🧑‍🏫 선생님' }), h('p', { class: 'essay-t', text: '시험을 만들고 투영 창(새 창)을 여는 곳이에요.' }), h('a', { class: 'essay-go', href: enc(['teacher', '/admin/essay']), text: '논술 시행 관리 →' })]));
    setView([h('div', { class: 'wrap essay' }, nodes)], 'essay', '논술 연습방');
  }

  /* ── 검색 ── */
  var idx = null, sel = 0, hits = [];
  function buildIdx() {
    idx = [];
    function both(a) { return a.concat(EN ? a.map(T) : []).join(' ').toLowerCase(); }   // 영어 보기에서는 한국어·영어 둘 다 검색된다
    C.lectures.forEach(function (x) { idx.push({ t: '수업', title: x.title, sub: T(x.subject) + ' · ' + T(x.unit), href: openHash(x), q: both([x.title, x.desc, x.unit, x.subject].concat(x.tags || [])) }); });
    C.motion.forEach(function (x) { idx.push({ t: '영상', title: x.title, sub: T(x.subject) + ' · ' + T(x.unit), href: openHash(x), q: both([x.title, x.desc, x.unit, x.subject].concat(x.tags || [])) }); });
    C.sims.concat(C.moved || []).forEach(function (x) { idx.push({ t: '시뮬', title: T(x.title), sub: T(x.desc), href: openHash(x), q: both([x.title, x.desc, x.unit, x.try].concat(x.also || [], x.kw || [])) }); });
  }
  function runSearch() {
    var q = document.getElementById('sq').value.trim().toLowerCase(), box = document.getElementById('sres');
    box.textContent = ''; sel = 0;
    if (!idx) return;
    var toks = q.split(/\s+/).filter(Boolean);
    hits = toks.length ? idx.filter(function (x) { return toks.every(function (t) { return x.q.indexOf(t) >= 0; }); }) : [];
    if (!toks.length) { box.appendChild(h('div', { class: 'empty', text: '찾을 낱말을 입력하세요.' })); return; }
    if (!hits.length) { box.appendChild(h('div', { class: 'empty', text: '“' + q + '” 결과가 없어요.' })); return; }
    hits.slice(0, 14).forEach(function (x, i) {
      box.appendChild(h('a', { href: x.href, class: i === 0 ? 'on' : '' }, [h('span', { class: 't', text: x.t }), h('div', null, [x.title, h('small', { text: x.sub })])]));
    });
  }
  function openSearch(on) {
    var b = document.getElementById('sbox'); b.classList.toggle('on', on);
    if (on) { if (!idx && C) buildIdx(); var i = document.getElementById('sq'); i.value = ''; runSearch(); setTimeout(function () { i.focus(); }, 30); }
  }
  document.getElementById('sbtn').addEventListener('click', function () { openSearch(true); });
  document.getElementById('sbox').addEventListener('click', function (e) { if (e.target.id === 'sbox') openSearch(false); });
  document.getElementById('sq').addEventListener('input', runSearch);
  document.getElementById('sq').addEventListener('keydown', function (e) {
    var els = document.querySelectorAll('#sres a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!els.length) return;
      els[sel] && els[sel].classList.remove('on'); sel = (sel + (e.key === 'ArrowDown' ? 1 : els.length - 1)) % els.length;
      els[sel].classList.add('on'); els[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && els[sel]) { location.href = els[sel].href; openSearch(false); }
  });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape') openSearch(false);
    else if ((e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) && tag !== 'input' && tag !== 'textarea') { e.preventDefault(); openSearch(true); }
  });
  document.getElementById('sres').addEventListener('click', function () { openSearch(false); });

  /* ── 라우터 ── */
  function route() {
    if (!C) return;
    view.style.overflow = '';
    var parts = (location.hash || '#/').replace(/^#\/?/, '').split('/').filter(function (x, i) { return x !== '' || i > 0; }).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var k = parts[0] || 'home';
    if (k === 'lectures' || k === 'motion') lecturesView(parts, k);
    else if (k === 'sims' && LABPAGES[parts[3]]) location.replace('#/make/' + LABPAGES[parts[3]]);   // 옛 즐겨찾기
    else if (k === 'sims' && gameOf(parts[3])) location.replace(hashOf(['games', gameOf(parts[3]).id]));
    else if (k === 'sims') simsView(parts);
    else if (k === 'students') studentsView(parts);
    else if (k === 'make') makeView(parts[1]);
    else if (k === 'games') gamesView(parts[1]);
    else if (k === 'posts') postsView(parts[1]);
    else if (k === 'code' || k === 'labs') makeView(k);   // 옛 주소
    else if (k === 'library') boardView(k, parts);
    else if (BOARDNAV[k]) boardView(k, parts);
    else if (k === 'essay') essayView();
    else if (k === 'join') home(true);
    else home(false);
  }
  window.addEventListener('hashchange', route);
  document.getElementById('lbtn').addEventListener('click', function (e) {
    if (!ME.in) return;                       // 로그아웃 상태: 링크(#/teacher)가 로그인 화면을 연다
    e.preventDefault();
    fetch(BOARD + '/logout', { credentials: 'include', mode: 'no-cors' }).catch(function () {}).then(loadMe);
  });
  window.addEventListener('message', function (e) {       // board 의 교사 센터가 열렸다 = 방금 로그인했을 수 있다
    if (e.origin === BOARD && e.data && e.data.crAuth) loadMe();
  });
  window.addEventListener('message', function (e) {       // 과제 제출방의 “활동지 열기”: 이 셸의 내용 영역에서 연다
    if (e.origin !== BOARD || !e.data || typeof e.data.crOpen !== 'string') return;
    var m = /^lectures\/([\w./-]+\.html)(#([gpe]))?$/.exec(e.data.crOpen);
    var it = m && C.lectures.filter(function (x) { return x.path === m[1]; })[0];
    if (it) location.hash = hashOf(['lectures', it.subject, it.unit, it.path, m[3] || '']);
  });
  loadMe();
  /* 언어 전환 버튼과 정적 글자(메뉴·푸터·검색창) */
  (function () {
    var b = document.getElementById('langbtn');
    if (b) {
      b.querySelector('.tx').textContent = EN ? '한국어' : 'EN';
      b.setAttribute('aria-label', EN ? '한국어로 보기 (Switch to Korean)' : 'View in English');
      b.addEventListener('click', function () {
        try { localStorage.setItem('cr-lang', EN ? 'ko' : 'en'); } catch (e) { /* 무시 */ }
        var u = location.pathname + location.search.replace(/([?&])lang=(en|ko)&?/, '$1').replace(/[?&]$/, '') + location.hash;
        if (u === location.pathname + location.search + location.hash) location.reload(); else location.replace(u);
      });
    }
    if (EN) { ['top', 'foot', 'sbox'].forEach(function (id) { CRI.dom(document.getElementById(id)); }); document.querySelector('.skip') && CRI.dom(document.querySelector('.skip')); }
  })();
  fetch('catalog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    var moved = function (x) { return LABPAGES[x.href] || gameOf(x.href); };
    j.moved = j.sims.filter(moved);   // 시뮬레이션 목록·개수에서 빼고 검색에는 남긴다
    j.sims = j.sims.filter(function (x) { return !moved(x); });
    j.moved.forEach(function (m) { j.stats.sims -= 1; j.fields.forEach(function (f) { if (f.key === m.field) f.count -= 1; }); });
    C = j; route(); })
    .catch(function () { view.textContent = ''; view.appendChild(h('div', { class: 'wrap' }, [h('p', { class: 'lead', text: '자료 목록을 불러오지 못했어요. 새로고침하거나 잠시 뒤에 다시 시도하세요.' })])); });
})();

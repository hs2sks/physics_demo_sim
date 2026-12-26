// 상단 고정 공통 바: 홈·허브 페이지 끝에 <script src="(상대경로)/site-nav.js"></script> 한 줄을 넣으면 붙는다.
// 메뉴를 바꾸려면 아래 ITEMS만 고친다.
(function () {
  var root = new URL('.', document.currentScript.src).pathname;
  var path = location.pathname;
  var rel = path.indexOf(root) === 0 ? path.slice(root.length) : path;
  var SIM = ['mechanics', 'electromagnetism', 'optics', 'modern-physics', 'thermodynamics', 'semiconductor', 'interdisciplinary', 'tools',
    'integrated-science', 'chemistry', 'biology', 'earth-science', 'math'];
  var top = rel.split('/')[0];
  var ITEMS = [
    { label: '수업 자료', href: 'index.html#/lectures', on: top === 'lectures' },
    { label: '모션그래픽', href: 'index.html#/motion', on: top === 'motion-graphic' },
    { label: '시뮬레이션', href: 'index.html#/sims', on: SIM.indexOf(top) >= 0 },
    { label: '물리 게임', href: 'index.html#/games', on: false },
    { label: '실험·코딩', href: 'index.html#/make', on: false },
    { label: '읽을거리', href: 'index.html#/posts', on: top === 'posts' },
    { label: '메타버스 체험관', href: 'index.html#/students/museum%2Findex.html', on: top === 'students' }
  ];
  var css = document.createElement('style');
  css.textContent =
    '#site-nav{position:fixed;top:0;left:0;right:0;z-index:50;height:48px;background:var(--nav-bg,rgba(255,255,255,.96));border-bottom:1px solid var(--border,#d7dee8);font-family:"Segoe UI","Malgun Gothic",sans-serif;font-size:15px;line-height:1.2}' +
    '#site-nav .in{max-width:1040px;height:100%;margin:0 auto;padding:0 12px;display:flex;align-items:center;gap:4px}' +
    '#site-nav .logo{display:flex;align-items:center;padding:4px 8px 4px 2px;flex:none}#site-nav .logo img{height:26px;width:auto;display:block}' +
    '#site-nav .menu{display:flex;gap:2px;overflow-x:auto;flex:1;scrollbar-width:none;height:100%;align-items:center}' +
    '#site-nav .menu::-webkit-scrollbar{display:none}' +
    '#site-nav a{white-space:nowrap;text-decoration:none;color:var(--sub,#5a6b7d);padding:7px 12px;border-radius:8px}' +
    '#site-nav a:hover{color:var(--accent,#1f6fd6);background:var(--nav-hover,#eef4fd)}' +
    '#site-nav a.on{color:var(--accent,#1f6fd6);font-weight:700;background:var(--nav-hover,#eef4fd)}' +
    '#site-nav a:focus-visible{outline:2px solid #1f6fd6;outline-offset:1px}' +
    '#site-nav a.cta{background:#1f6fd6;color:#fff;font-weight:600;flex:none}' +
    '#site-nav a.cta:hover{background:#143f82;color:#fff}' +
    'section[id]{scroll-margin-top:64px}';
  document.head.appendChild(css);
  var nav = document.createElement('nav');
  nav.id = 'site-nav';
  nav.setAttribute('aria-label', '사이트 메뉴');
  nav.innerHTML = '<div class="in"><a class="logo" href="' + root + 'index.html" aria-label="CrazyRay 홈" title="홈"><img src="' + root + 'logo.svg" alt="CrazyRay"></a><div class="menu">' + ITEMS.map(function (i) {
    return '<a href="' + root + i.href + '"' + (i.on ? ' class="on" aria-current="page"' : '') + '>' + i.label + '</a>';
  }).join('') + '</div><a class="cta" href="https://board.crazyray.uk/assign">과제 제출</a></div>';
  // 홈은 히어로 안에, 다른 페이지는 같은 모양의 축소 띠(.hero-fixed)를 만들어 그 안에 메뉴를 넣는다.
  var hero = document.getElementById('hero'), bar = null;
  if (!hero) {
    bar = hero = document.createElement('header');
    hero.className = 'hero compact hero-fixed';
    hero.innerHTML = '<div class="brand"><a href="' + root + 'index.html" aria-label="CrazyRay 홈"><img src="' + root + 'logo.svg" alt=""></a><p class="wm"><span class="c">C</span>razy<span class="r">R</span>ay</p></div>';
    document.body.insertBefore(hero, document.body.firstChild);
  }
  hero.appendChild(nav);
  if (!document.querySelector('.site-foot') && !document.querySelector('footer[data-legal]')) {
    var f = document.createElement('div');
    f.className = 'site-foot';
    f.innerHTML = '© 2026 CrazyRay · 직접 만든 자료는 <a href="' + root + 'legal.html">CC BY-NC-SA 4.0</a> · 외부 자료(기출·교과서·영상)의 권리는 각 권리자에게 있습니다 · <a href="' + root + 'sources.html">출처 목록</a> · <a href="' + root + 'legal.html#takedown">삭제·정정 요청</a>';
    document.body.appendChild(f);
  }
  if (bar) {
    var base = parseFloat(getComputedStyle(document.body).paddingTop);
    var fit = function () { document.body.style.paddingTop = (base + bar.offsetHeight + 8) + 'px'; };
    fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  }
  // 카드 순서(관리자가 board.crazyray.uk/admin/order 에서 저장한 order.json)를 같은 묶음 안에서 적용한다.
  var pageKey = rel === '' || rel === 'index.html' ? 'home' : rel.split('/')[0];
  fetch(root + 'order.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (all) {
    var saved = all[pageKey]; if (!saved || !saved.length) return;
    var rank = {}; saved.forEach(function (h, i) { rank[h] = i; });
    [].forEach.call(document.querySelectorAll('.grid'), function (g) {
      var kids = [].slice.call(g.children), idx = [], cards = [];
      kids.forEach(function (k, i) { if (k.matches('a.card[href]')) { idx.push(i); cards.push(k); } });
      if (cards.length < 2) return;
      var sorted = cards.map(function (c, i) { return { c: c, i: i }; }).sort(function (a, b) {
        var ra = rank[a.c.getAttribute('href')], rb = rank[b.c.getAttribute('href')];
        ra = ra === undefined ? 1e6 : ra; rb = rb === undefined ? 1e6 : rb;
        return ra - rb || a.i - b.i;
      });
      idx.forEach(function (pos, n) { kids[pos] = sorted[n].c; });
      kids.forEach(function (k) { g.appendChild(k); });
    });
  }).catch(function () { });
  // 카드·목록 링크를 누르면 어떤 자료인지 경로만 세어 관리자 통계에 쓴다(개인 정보 없음, 실패해도 이동에는 영향 없음).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.closest('#site-nav')) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !a.closest('.card, .grid, .row, .item, .list, li')) return;
    try { navigator.sendBeacon('https://board.crazyray.uk/api/click', u.pathname); } catch (x) { }
  }, true);
})();

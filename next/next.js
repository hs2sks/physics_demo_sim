/* CrazyRay 새 셸. 주소의 #/ 뒤를 보고 가운데 영역(#view)만 다시 그린다. 자료는 catalog.json 한 파일에서 읽는다.
   catalog.json 은 ~/_build/next/build_catalog.py 가 만든다. 글은 모두 textContent 로 넣는다(innerHTML 사용 안 함). */
(function () {
  'use strict';
  var BASE = (document.querySelector('meta[name=base]') || {}).content || './';
  var BOARD = 'https://board.crazyray.uk';
  var SUBJ = ['물리학', '역학과 에너지', '전자 과학', '과학사'];
  var ROMAN = 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ';
  var C = null;
  var view = document.getElementById('view');

  var MENU = [
    { k: 'home', t: '홈', i: '🏠', h: '#/' },
    { k: 'lectures', t: '수업 자료', i: '📚', h: '#/lectures' },
    { k: 'sims', t: '시뮬레이션', i: '🧪', h: '#/sims' },
    { k: 'motion', t: '모션그래픽', i: '🎬', h: '#/motion' },
    { k: 'students', t: '학생 작품', i: '🎓', h: '#/students' },
    { k: 'assign', t: '과제 제출방', i: '📝', h: BOARD + '/assign', ext: 1, sep: 1 },
    { k: 'code', t: '코드 제출방', i: '💻', h: BOARD + '/code', ext: 1 }
  ];

  /* ── 작은 DOM 도우미 ── */
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function enc(parts) { return '#/' + parts.map(encodeURIComponent).join('/'); }
  function rank(u) { var m = /^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ])/.exec(u || ''); return m ? ROMAN.indexOf(m[1]) : 99; }
  function relKey(subject, unit) { var r = rank(unit); return subject + '|' + (r < 99 ? 'R' + r : unit); }
  function simKey(s) { var p = (s.unit || '').split(' · '); return p.length > 1 ? relKey(p[0], p[1]) : ''; }
  function subjRank(s) { var i = SUBJ.indexOf(s); return i < 0 ? 50 : i; }
  function dateOf(x) { return x.date || ''; }

  /* 교과 → 단원 → 차시 트리 */
  function tree(items) {
    var subs = {};
    items.forEach(function (it, idx) {
      var s = subs[it.subject] || (subs[it.subject] = { name: it.subject, units: {} });
      var u = s.units[it.unit] || (s.units[it.unit] = { name: it.unit, items: [], first: idx });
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

  /* ── 메뉴·푸터 ── */
  function drawMenu(active) {
    var m = document.getElementById('menu');
    m.textContent = '';
    MENU.forEach(function (x) {
      m.appendChild(h('a', { href: x.h, class: (x.sep ? 'sep ' : '') + (x.ext ? 'ext' : ''), 'aria-current': x.k === active ? 'page' : null, text: x.i + ' ' + x.t }));
    });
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
  function hrefOf(it) { return BASE + (it.kind === 'motion' ? 'motion-graphic/' : it.kind === 'lecture' ? 'lectures/' : '') + it.path; }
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
    return h('a', { class: 'lesson', href: hrefOf(it) }, [
      h('div', { class: 'no', text: String(n) }),
      h('div', null, [h('h4', { text: it.title }),
        h('div', { class: 'meta' }, [pill(it.date)].concat((it.tags || []).slice(0, 4).map(function (t) { return pill(t); }))),
        it.desc ? h('p', { text: it.desc }) : null]),
      h('span', { class: 'go', text: '열기 →' })]);
  }
  function setView(nodes, active, title) {
    view.textContent = '';
    nodes.forEach(function (n) { view.appendChild(n); });
    view.scrollTop = 0;
    drawMenu(active);
    document.title = (title ? title + ' · ' : '') + 'CrazyRay';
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
      h('div', null, [
        h('h1', null, [h('b', { text: 'Crazy' }), h('i', { text: 'R' }), 'ay 물리 수업 아카이브']),
        h('p', { text: '수업 자료 · 인터랙티브 시뮬레이션 · 모션그래픽 · 학생 작품을 한곳에서. 복습하고, 직접 실험하고, 서로의 작품을 둘러보세요.' }),
        h('div', { class: 'stats' }, [
          h('div', null, [h('b', { text: String(st.lectures) }), h('span', { text: '수업 자료' })]),
          h('div', null, [h('b', { text: String(st.sims) }), h('span', { text: '시뮬레이션' })]),
          h('div', null, [h('b', { text: String(st.motion) }), h('span', { text: '모션그래픽' })])])]),
      h('div', { class: 'join' }, [h('h3', { text: '📱 수업 중 투표에 참여하기' }),
        h('p', { text: '선생님이 화면에 보여 준 4자리 코드를 넣으세요. 폰 브라우저에서 바로 열려요.' }), form])]);
    paintRays(canvas);

    var steps = h('div', { class: 'panel' }, [h('h3', { text: '🎒 학생은 이렇게' }), h('ol', { class: 'steps' }, [
      h('li', null, [h('div', null, [h('b', { text: '오늘 수업 찾기' }), h('span', { text: '수업 자료에서 교과 → 단원 → 차시 순으로 찾아 열어요.' })])]),
      h('li', null, [h('div', null, [h('b', { text: '시뮬레이션 직접 만져 보기' }), h('span', { text: '슬라이드 안 시뮬레이션이나 시뮬레이션 메뉴에서 값을 바꿔 보며 확인해요.' })])]),
      h('li', null, [h('div', null, [h('b', { text: '수업 중 투표 참여' }), h('span', { text: '위 상자에 코드를 넣고 별명만 정하면 돼요. 이름·학번은 필요 없어요.' })])]),
      h('li', null, [h('div', null, [h('b', { text: '과제 확인하고 제출' }), h('span', { text: '과제 제출방에서 안내된 과제를 보고, 코드 제출방에서 작성·미리보기 후 제출해요.' })])])])]);
    var teach = h('div', { class: 'panel' }, [h('h3', { text: '🧑‍🏫 선생님은 이렇게' }), h('ol', { class: 'steps' }, [
      h('li', null, [h('div', null, [h('b', { text: '과제 만들기' }), h('span', { text: '과제 제출방의 “새 과제”에서 제목·교과·안내를 적으면 학생에게 보여요. (관리자 로그인)' })])]),
      h('li', null, [h('div', null, [h('b', { text: '수업 중 클리커' }), h('span', { text: '수업 덱의 발문에서 “📱 클리커로 받기”를 누르면 투표가 열려요. 이 기기에서 한 번 켜 두어야 해요.' }), h('a', { href: BASE + 'clicker-on.html', text: ' 클리커 켜기/끄기 →' })])]),
      h('li', null, [h('div', null, [h('b', { text: '자료 관리' }), h('span', { text: '카드 순서·공개/숨김·조회수는 관리자 화면에서 바꿔요.' }), h('a', { href: BOARD + '/admin', text: ' 관리자 →' })])])])]);
    var keys = h('div', { class: 'panel' }, [h('h3', { text: '⌨️ 수업 슬라이드 조작법' }), h('dl', { class: 'keys' }, [
      h('dt', null, [h('kbd', { text: '→' }), ' ', h('kbd', { text: 'Space' })]), h('dd', { text: '다음 (단계가 있으면 단계부터)' }),
      h('dt', null, [h('kbd', { text: '←' })]), h('dd', { text: '이전' }),
      h('dt', null, [h('kbd', { text: 'Q' })]), h('dd', { text: '이 슬라이드의 발문(질문) 크게 보기' }),
      h('dt', null, [h('kbd', { text: 'F' })]), h('dd', { text: '전체 화면' }),
      h('dt', null, [h('kbd', { text: 'T' })]), h('dd', { text: '다크 / 라이트' }),
      h('dt', null, [h('kbd', { text: '?' })]), h('dd', { text: '조작법 전체 보기' })]),
      h('p', { class: 'lead', text: '폰·태블릿에서는 세로로 스크롤하며 보고, 하단 버튼으로 넘겨요.' })]);

    function tile(ic, t, d, href, ext, em) { return h('a', { class: 'tile', href: href }, [h('div', { class: 'ic', text: ic }), h('b', { text: t }), h('span', { text: d }), h('em', { text: em + (ext ? ' ↗' : ' →') })]); }
    var tiles = h('div', { class: 'tiles' }, [
      tile('📚', '수업 자료', '교과 → 단원 → 차시 순서로 정리한 수업 슬라이드', '#/lectures', 0, st.lectures + '개'),
      tile('🧪', '시뮬레이션', '분야별 인터랙티브 시뮬레이션과 분석 도구', '#/sims', 0, st.sims + '개'),
      tile('🎬', '모션그래픽', '개념을 짧은 영상으로 복습', '#/motion', 0, st.motion + '개'),
      tile('🎓', '학생 작품', '학생이 직접 만든 시뮬레이션 갤러리', '#/students', 0, '둘러보기'),
      tile('📝', '과제 제출방', '안내된 과제 모아 보기 · 제출 현황', BOARD + '/assign', 1, '열기'),
      tile('💻', '코드 제출방', 'HTML·CSS·JS 작성하고 바로 미리보기', BOARD + '/code', 1, '열기')]);

    var recent = C.lectures.concat(C.motion).sort(function (a, b) { return dateOf(b).localeCompare(dateOf(a)); }).slice(0, 8);
    var rgrid = h('div', { class: 'grid' }, recent.map(function (it) {
      return card({ href: hrefOf(it), title: it.title, desc: it.subject + ' · ' + it.unit, icon: it.kind === 'motion' ? '🎬' : '📚', pills: [[it.kind === 'motion' ? '모션그래픽' : '수업 자료', 'a'], [it.date]] });
    }));

    var tips = h('div', { class: 'panel' }, [h('h3', { text: '💡 알아 두면 좋아요' }), h('ul', { style: 'margin:0;padding-left:1.2em;color:var(--sub)' }, [
      h('li', { text: '맨 위 메뉴는 어디서든 그대로 있고, 아래 내용만 바뀌어요. 길을 잃으면 홈이나 🔎 검색(/ 키)을 쓰세요.' }),
      h('li', { text: '모든 자료는 설치 없이 브라우저에서 열려요. 폰·태블릿도 괜찮아요.' }),
      h('li', { text: '오른쪽 위 🌓 로 밝은 화면과 어두운 화면을 바꿀 수 있어요.' }),
      h('li', { text: '사이트가 열리지 않을 때는 맨 아래 “백업 주소”를 쓰세요.' })])]);

    setView([h('div', { class: 'wrap' }, [hero,
      h('h2', { class: 'st', text: '이 사이트, 이렇게 쓰세요' }), h('div', { class: 'how' }, [steps, teach, keys]),
      h('h2', { class: 'st' }, ['메뉴 한눈에', h('small', { text: '위 메뉴와 같은 순서예요' })]), tiles,
      h('h2', { class: 'st' }, ['🆕 최근 올라온 자료', h('small', { text: '수업 자료 · 모션그래픽' })]), rgrid,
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

  /* ── 수업 자료 / 모션그래픽: 좌측 트리 + 단원별 차시 ── */
  function lecturesView(parts, kind) {
    var items = kind === 'motion' ? C.motion : C.lectures, trees = tree(items);
    var other = kind === 'motion' ? C.lectures : C.motion;
    var base = kind === 'motion' ? 'motion' : 'lectures', title = kind === 'motion' ? '모션그래픽' : '수업 자료';
    var sSub = parts[1] || '', sUnit = parts[2] || '';
    var simsByKey = {}, otherByKey = {};
    C.sims.forEach(function (s) { var k = simKey(s); if (k) (simsByKey[k] = simsByKey[k] || []).push(s); });
    other.forEach(function (o) { var k = relKey(o.subject, o.unit); (otherByKey[k] = otherByKey[k] || []).push(o); });

    var side = h('nav', { class: 'side', 'aria-label': title + ' 분류' }, [h('h5', { text: title })]);
    side.appendChild(h('a', { href: enc([base]), 'aria-current': !sSub ? 'page' : null }, ['전체', h('span', { class: 'n', text: String(items.length) })]));
    trees.forEach(function (s) {
      var d = h('details', { open: !sSub || sSub === s.name }, [h('summary', null, [s.name, h('span', { class: 'n', text: String(s.count) })])]);
      d.appendChild(h('a', { class: 'u', href: enc([base, s.name]), 'aria-current': sSub === s.name && !sUnit ? 'page' : null }, ['이 교과 전체']));
      s.units.forEach(function (u) {
        d.appendChild(h('a', { class: 'u', href: enc([base, s.name, u.name]), 'aria-current': sSub === s.name && sUnit === u.name ? 'page' : null }, [u.name, h('span', { class: 'n', text: String(u.items.length) })]));
      });
      side.appendChild(d);
    });

    var main = h('div', { class: 'main' }), wrap = h('div', { class: 'wrap' });
    var crumb = [h('a', { href: enc([base]), text: title })];
    if (sSub) { crumb.push(' › '); crumb.push(h('a', { href: enc([base, sSub]), text: sSub })); }
    if (sUnit) { crumb.push(' › '); crumb.push(sUnit); }
    wrap.appendChild(h('div', { class: 'crumb' }, crumb));
    wrap.appendChild(h('h1', { class: 'pt', text: sUnit || sSub || (kind === 'motion' ? '모션그래픽 전체' : '수업 자료 전체') }));
    wrap.appendChild(h('p', { class: 'lead', text: kind === 'motion' ? '개념을 짧은 영상으로 정리했어요. 단원 순서대로 보면 수업 흐름과 맞아요.' : '교과 → 단원 → 차시 순서예요. 각 단원 아래에서 함께 보면 좋은 모션그래픽과 시뮬레이션도 찾을 수 있어요.' }));

    var shown = 0;
    trees.forEach(function (s) {
      if (sSub && sSub !== s.name) return;
      if (!sSub) wrap.appendChild(h('h2', { class: 'st', text: s.name }, [h('small', { text: s.count + '개' })]));
      s.units.forEach(function (u) {
        if (sUnit && sUnit !== u.name) return;
        shown++;
        var box = h('section', { class: 'unit' }), k = relKey(s.name, u.name);
        box.appendChild(h('h2', null, [u.name, h('small', { text: u.items.length + (kind === 'motion' ? '편' : '차시') })]));
        var list = h('div', { class: 'lessons' });
        u.items.forEach(function (it, i) { list.appendChild(lessonRow(it, i + 1)); });
        box.appendChild(list);
        [[otherByKey[k], kind === 'motion' ? '📚 같은 단원 수업 자료' : '🎬 같은 단원 모션그래픽', hrefOf], [simsByKey[k], '🧪 관련 시뮬레이션', function (x) { return BASE + x.href; }]].forEach(function (g) {
          if (!g[0] || !g[0].length) return;
          box.appendChild(h('div', { class: 'rel' }, [h('b', { text: g[1] }), ].concat(g[0].slice(0, 8).map(function (x) { return h('a', { href: g[2](x), text: x.title.length > 26 ? x.title.slice(0, 25) + '…' : x.title }); }))));
        });
        wrap.appendChild(box);
      });
    });
    if (!shown) wrap.appendChild(h('div', { class: 'empty', text: '해당 분류의 자료가 없어요.' }));
    main.appendChild(wrap);
    var btn = h('button', { class: 'chip sidebtn', type: 'button', text: '☰ 교과·단원 보기', onclick: function () { sp.classList.toggle('open'); } });
    var sp = h('div', { class: 'split' }, [side, main]);
    var shell = h('div', { style: 'height:100%;display:flex;flex-direction:column' }, [btn, h('div', { style: 'flex:1;min-height:0' }, [sp])]);
    if (matchMedia('(min-width: 901px)').matches) btn.style.display = 'none';
    setView([shell], base, sUnit || sSub || title);
    view.style.overflow = 'hidden';
  }

  /* ── 시뮬레이션: 분야 사이드 + 단원 칩 ── */
  function simsView(parts) {
    var fk = parts[1] || '', uf = parts[2] || '';
    var fields = C.fields, list = C.sims.filter(function (s) { return !fk || s.field === fk; });
    var units = [];
    list.forEach(function (s) { if (s.unit && units.indexOf(s.unit) < 0) units.push(s.unit); });
    units.sort(function (a, b) { var pa = a.split(' · '), pb = b.split(' · '); return subjRank(pa[0]) - subjRank(pb[0]) || rank(pa[1]) - rank(pb[1]); });
    var shown = uf ? list.filter(function (s) { return s.unit === uf; }) : list;

    var side = h('nav', { class: 'side', 'aria-label': '시뮬레이션 분야' }, [h('h5', { text: '분야' }),
      h('a', { href: enc(['sims']), 'aria-current': !fk ? 'page' : null }, ['전체', h('span', { class: 'n', text: String(C.sims.length) })])]);
    fields.forEach(function (f) {
      side.appendChild(h('a', { href: enc(['sims', f.key]), 'aria-current': fk === f.key ? 'page' : null }, [f.icon + ' ' + f.title, h('span', { class: 'n', text: String(f.count) })]));
    });
    var wrap = h('div', { class: 'wrap' });
    var fld = fields.filter(function (f) { return f.key === fk; })[0];
    wrap.appendChild(h('div', { class: 'crumb' }, [h('a', { href: enc(['sims']), text: '시뮬레이션' }), fld ? ' › ' + fld.title : '']));
    wrap.appendChild(h('h1', { class: 'pt', text: fld ? fld.icon + ' ' + fld.title : '🧪 시뮬레이션 전체' }));
    wrap.appendChild(h('p', { class: 'lead', text: '설치 없이 브라우저에서 실행돼요. 카드를 열고 값을 바꿔 가며 관찰해 보세요. 단원 칩으로 수업 단원에 맞는 것만 볼 수 있어요.' }));
    if (units.length > 1) {
      var chips = h('div', { class: 'filters' }, [h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!uf), text: '모든 단원', onclick: function () { location.hash = enc(fk ? ['sims', fk] : ['sims']); } })]);
      units.forEach(function (u) { chips.appendChild(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(uf === u), text: u.replace(' · ', ' ').replace('역학과 에너지', '역에').replace('물리학', '물리'), title: u, onclick: function () { location.hash = enc(fk ? ['sims', fk, u] : ['sims', '', u]); } })); });
      wrap.appendChild(chips);
    }
    var g = h('div', { class: 'grid' }, shown.map(function (s) {
      var f = fields.filter(function (x) { return x.key === s.field; })[0];
      return card({ href: BASE + s.href, title: s.title, desc: s.desc, icon: s.icon, thumb: s.thumb ? BASE + s.thumb : '', pills: [[f ? f.title : '', 'a'], s.wip ? ['준비 중', 'w'] : null].filter(Boolean).concat(s.unit ? [[s.unit.split(' · ')[1] || s.unit]] : []) });
    }));
    wrap.appendChild(g);
    if (!shown.length) wrap.appendChild(h('div', { class: 'empty', text: '조건에 맞는 시뮬레이션이 없어요.' }));
    var sp = h('div', { class: 'split' }, [side, h('div', { class: 'main' }, [wrap])]);
    var btn = h('button', { class: 'chip sidebtn', type: 'button', text: '☰ 분야 보기', onclick: function () { sp.classList.toggle('open'); } });
    if (matchMedia('(min-width: 901px)').matches) btn.style.display = 'none';
    setView([h('div', { style: 'height:100%;display:flex;flex-direction:column' }, [btn, h('div', { style: 'flex:1;min-height:0' }, [sp])])], 'sims', fld ? fld.title : '시뮬레이션');
    view.style.overflow = 'hidden';
  }

  /* ── 학생 작품 ── */
  function studentsView() {
    var wrap = h('div', { class: 'wrap' }, [h('h1', { class: 'pt', text: '🎓 학생 작품' }),
      h('p', { class: 'lead', text: '학생들이 직접 만든 시뮬레이션이에요. 선생님이 확인한 작품만 올라와요.' })]);
    var g = h('div', { class: 'grid' });
    C.students.forEach(function (s) {
      g.appendChild(card({ href: BASE + 'students/' + s.path, icon: '🎓', title: s.year + '학년도 ' + s.semester + '학기 · ' + s.subject + (s.unit ? ' · ' + s.unit : ''), desc: s.desc, pills: [['작품 ' + s.count, 'a']] }));
    });
    wrap.appendChild(g);
    wrap.appendChild(h('h2', { class: 'st', text: '과제 제출방' }));
    wrap.appendChild(h('div', { class: 'tiles' }, [h('a', { class: 'tile', href: BOARD + '/assign' }, [h('div', { class: 'ic', text: '📝' }), h('b', { text: '제출된 과제 보기' }), h('span', { text: '이번 과제와 제출 현황을 모아 봐요.' }), h('em', { text: '열기 ↗' })])]));
    setView([wrap], 'students', '학생 작품');
  }

  /* ── 검색 ── */
  var idx = null, sel = 0, hits = [];
  function buildIdx() {
    idx = [];
    C.lectures.forEach(function (x) { idx.push({ t: '수업', title: x.title, sub: x.subject + ' · ' + x.unit, href: hrefOf(x), q: [x.title, x.desc, x.unit, x.subject].concat(x.tags || []).join(' ').toLowerCase() }); });
    C.motion.forEach(function (x) { idx.push({ t: '영상', title: x.title, sub: x.subject + ' · ' + x.unit, href: hrefOf(x), q: [x.title, x.desc, x.unit, x.subject].concat(x.tags || []).join(' ').toLowerCase() }); });
    C.sims.forEach(function (x) { idx.push({ t: '시뮬', title: x.title, sub: x.desc, href: BASE + x.href, q: [x.title, x.desc, x.unit, x.try].concat(x.kw || []).join(' ').toLowerCase() }); });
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
    else if (k === 'sims') simsView(parts);
    else if (k === 'students') studentsView();
    else if (k === 'join') home(true);
    else home(false);
  }
  window.addEventListener('hashchange', route);
  fetch('catalog.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { C = j; route(); })
    .catch(function () { view.textContent = ''; view.appendChild(h('div', { class: 'wrap' }, [h('p', { class: 'lead', text: '자료 목록을 불러오지 못했어요. 새로고침하거나 잠시 뒤에 다시 시도하세요.' })])); });
})();

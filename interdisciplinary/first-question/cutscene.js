/* 중요한 장면: 그림 + 큰 초상 + 대사. Story.cutscene(steps, done)
   step = { who, mood, text, bg }  who 없으면 해설. bg 없으면 지금 화면을 어둡게 하고 그 위에. */
(() => {
  const S = window.Story, LEFT = ['해온', '나', '북쪽', '서린', '미르', '단비'];
  /* ----- 배경 그림 192×108 ----- */
  function backdrop(kind) {
    const cv = document.createElement('canvas'); cv.width = 192; cv.height = 108; const g = cv.getContext('2d');
    const { r, box, disc, C } = PX;
    const sky = cols => cols.forEach((c, i) => r(g, 0, i * 108 / cols.length, 192, 108 / cols.length + 1, c));
    const ridge = (base, amp, per, off, c) => { for (let x = 0; x < 192; x++) { const y = base + Math.abs(((x + off) % per) - per / 2) * amp; r(g, x, y, 1, 108 - y, c); } };
    const stars = n => { for (let i = 0; i < n; i++) r(g, (i * 53) % 192, (i * 29) % 56, 1, 1, i % 4 ? '#6a7498' : C.white); };
    const hut = (x, y) => { for (let k = 0; k < 9; k++) r(g, x + 11 - k * 1.4, y - 9 + k, 2 + k * 2.8, 1, C.beam); box(g, x, y, 24, 14, C.woodD); r(g, x + 5, y + 4, 5, 5, C.flame); r(g, x + 15, y + 5, 5, 9, C.beam); };
    if (kind === 'heat') {
      sky(['#3a1410', '#5c1e14', '#8a3018', '#b85020', '#d87a2c', '#e8a040']); disc(g, 138, 40, 22, '#ffd36a'); disc(g, 138, 40, 16, '#fff0b0');
      [[8, 58, 16], [28, 44, 14], [46, 66, 18], [70, 52, 12], [96, 70, 20], [150, 62, 16], [170, 50, 14]].forEach(([x, y, w]) => { r(g, x, y, w, 108 - y, '#1c0c0a'); r(g, x + 3, y - 4, 3, 4, '#1c0c0a'); for (let j = y + 6; j < 90; j += 9) r(g, x + 3, j, 2, 3, '#5c1e14'); });
      r(g, 0, 92, 192, 16, '#2a100c'); for (let i = 0; i < 30; i++) r(g, (i * 41) % 192, 94 + (i * 7) % 12, 6, 1, '#5c2a18');
    } else if (kind === 'flood') {
      sky(['#1a2230', '#2a3444', '#3c4858', '#56606c']); for (let i = 0; i < 70; i++) r(g, (i * 37) % 192, (i * 19) % 60, 1, 5, '#8a98ac');
      [[14, 40, 18], [44, 52, 14], [78, 34, 16], [120, 56, 22], [158, 44, 16]].forEach(([x, y, w]) => { r(g, x, y, w, 30, '#141a24'); for (let j = y + 5; j < 62; j += 8) r(g, x + 4, j, 3, 3, '#3c4858'); });
      r(g, 0, 66, 192, 42, '#24485c'); for (let i = 0; i < 46; i++) r(g, (i * 43) % 188, 69 + (i * 11) % 38, 8, 1, '#3d7fa0');
    } else if (kind === 'climb') {
      sky(['#24304e', '#3c4466', '#6a5a70', '#b07a64', '#e0a878']); ridge(30, 0.55, 130, 10, '#3a3a58'); ridge(56, 0.4, 90, 50, '#2a2638');
      for (let x = 0; x < 192; x++) r(g, x, 100 - x * 0.28, 1, 108, '#1c1410');
      for (let i = 0; i < 6; i++) { const x = 40 + i * 18, y = 100 - x * 0.28; r(g, x, y - 9, 4, 9, '#0c0806'); disc(g, x + 2, y - 12, 2, '#0c0806'); r(g, x - 3, y - 8, 3, 6, '#0c0806'); }
    } else {
      sky(['#0e1430', '#16203c', '#1a2440']); stars(46); disc(g, 160, 20, 9, C.paper); disc(g, 155, 16, 8, '#0e1430'); ridge(40, 0.6, 96, 0, '#26304e'); ridge(62, 0.5, 70, 40, '#2a2320');
      r(g, 0, 90, 192, 18, C.floor);
      if (kind === 'maru') { [[18, 74], [52, 66], [86, 78], [122, 68], [158, 76]].forEach(([x, y]) => hut(x, y)); }
      if (kind === 'archive') {
        r(g, 0, 0, 192, 108, C.wall); for (let x = 0; x < 192; x += 16) r(g, x, 0, 1, 92, C.wall2);
        [18, 44, 70].forEach(y => { r(g, 14, y + 18, 164, 3, C.woodD); for (let x = 18; x < 172; x += 6) { const h = 10 + (x * 7 + y) % 8; if ((x + y) % 11) box(g, x, y + 18 - h, 4, h, ['#8a4a34', '#4f6478', '#7a6a34', '#4f7a5c', C.paper][(x / 6 + y) % 5 | 0]); } });
        r(g, 0, 92, 192, 16, C.floor); PX.lantern(g, 96, 8, 0);
      }
      if (kind === 'warehouse') { r(g, 0, 0, 192, 108, C.wall); for (let x = 0; x < 192; x += 16) r(g, x, 0, 1, 80, C.wall2); r(g, 0, 80, 192, 28, C.floor); box(g, 78, 24, 36, 56, C.wood); [30, 50, 70].forEach(y => r(g, 78, y, 36, 3, C.ironD)); PX.lantern(g, 40, 24, 0); PX.lantern(g, 152, 24, 0); PX.sack(g, 20, 96); PX.sack(g, 40, 92); PX.sack(g, 170, 94); }
    }
    return cv.toDataURL();
  }
  let open = false;
  function cutscene(steps, done) {
    let el = document.getElementById('cut');
    if (!el) { el = document.createElement('div'); el.id = 'cut'; document.body.appendChild(el); }
    let i = 0, timer = 0, full = '', bg = null;
    open = true;
    el.innerHTML = '<img class="cbg" alt=""><button class="cskip" data-c="skip">건너뛰기 ⏭</button><div class="cbox" role="dialog" aria-modal="true" aria-live="polite"><img class="cface" alt=""><div class="cbody"><div class="cname"></div><p class="ctext"></p><button class="cnext primary" data-c="next">▶</button></div></div>';
    el.className = 'show';
    const q = s => el.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const end = () => { clearInterval(timer); removeEventListener('keydown', key, true); open = false; el.className = ''; el.innerHTML = ''; if (done) done(); };
    const show = () => {
      const st = steps[i], p = st.who && Portrait.P[st.who];
      if (st.bg !== undefined) bg = st.bg;
      const im = q('.cbg'); if (bg) { im.src = backdrop(bg); im.hidden = false; el.classList.add('scene'); } else { im.hidden = true; el.classList.remove('scene'); }
      const face = q('.cface'); face.hidden = !p; if (p) face.src = Portrait.url(st.who, st.mood || '');
      q('.cbox').className = 'cbox ' + (!p ? 'narr' : LEFT.includes(st.who) ? 'left' : 'right');
      q('.cname').innerHTML = p ? `${p.name} <small>${p.role}</small>` : '';
      full = st.text; const t = q('.ctext'); clearInterval(timer); timer = 0;
      if (still) t.textContent = full;
      else { let n = 0; t.textContent = ''; timer = setInterval(() => { t.textContent = full.slice(0, ++n); if (n >= full.length) { clearInterval(timer); timer = 0; } }, 28); }
      q('.cnext').textContent = i < steps.length - 1 ? '다음 ▶' : '확인';
    };
    const next = () => { if (timer) { clearInterval(timer); timer = 0; q('.ctext').textContent = full; return; } if (++i < steps.length) show(); else end(); };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); next(); } else if (e.key === 'Escape') end(); else if (/^Arrow|^[wasd]$/.test(e.key)) e.stopPropagation(); };
    addEventListener('keydown', key, true);
    el.onclick = e => { if (e.target.closest('[data-c="skip"]')) return end(); next(); };
    show(); q('.cnext').focus();
  }
  S.cutscene = cutscene;
  S.busy = () => open || !!document.getElementById('modal')?.classList.contains('show');
  /* 게임을 처음 시작할 때의 이야기 */
  S.INTRO = [
    { bg: 'heat', text: '[공상] 2100년대. 지구는 식지 않았다. 여름은 해마다 길어졌고, 사람이 견딜 수 없는 날이 이어졌다.' },
    { bg: 'flood', text: '바다가 차오르고 곡식이 말랐다. 불이 꺼진 도시들과 함께 도서관도, 학교도, 계산하는 법을 아는 사람들도 사라졌다.' },
    { bg: 'climb', text: '살아남은 이들은 더 서늘한 곳을 찾아 산을 올랐다. 가져갈 수 있는 책은 많지 않았다.' },
    { bg: 'maru', text: '그리고 2180년 무렵. 산지의 작은 마을 ‘마루’. 몇백 명이 모여 산다. 말은 남았지만, 왜 그런지를 아는 사람은 드물다.' },
    { bg: 'archive', who: '해온', text: '책은 반이 젖고 반이 탔네. 남은 것을 외우기만 해서는 안 돼. 왜 그런지를 다시 물어야 하네.' },
    { who: '해온', mood: 'smile', text: '마루야. 마을 이름을 받은 아이에게 첫 기록을 맡기게 되었구나.' },
    { who: '나', text: '제가 무엇을 하면 됩니까?' },
    { who: '해온', mood: 'smile', text: '적게. 재고, 세고, 틀린 것도 적게. 다음 사람이 확인할 수 있게 말일세.' },
    { who: '해온', text: '옛사람들이 했던 실수를 되풀이하지 않으려면, 첫 번째 질문부터 다시 해야 하네. “그것을 어떻게 아는가?”' },
    { bg: 'warehouse', text: '그날 밤, 식량 창고 앞에서 고함 소리가 들렸다.' }
  ];
})();

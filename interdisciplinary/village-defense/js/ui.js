/* ui.js — 스테이지 선택·브리핑·플레이 화면·결과. 판정은 core.js, 데이터는 data.js */
(function () {
  'use strict';
  const C = TD.CELL, $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  let g = null, stageNo = 0, diff = 'easy', speed = 1, auto = false, autoT = 0, paused = false;
  let build = null, ghost = null, sel = null, acc = 0, last = performance.now(), msg = '', prepT = 0;
  const A = TD.audio, PREP = { easy: 30, normal: 22, hard: 15 };

  const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); window.scrollTo(0, 0); A.music(id === 'scr-select' ? 'menu' : 'battle'); };
  document.addEventListener('pointerdown', () => A.init(), { once: true });
  const closeModal = () => { $('modal').hidden = true; };
  const openModal = html => { $('modal-card').innerHTML = html; $('modal').hidden = false; };
  const released = n => n <= TD.RELEASE.stages;

  /* ================= 스테이지 선택 ================= */
  function renderSelect() {
    const w = TD.save.get().wallet; $('w-gold').textContent = w.gold; $('w-gem').textContent = w.gem; $('w-dia').textContent = w.dia;
    $('era-sum').textContent = `★ ${TD.save.totalStars()} / ${TD.RELEASE.stages * 3 * TD.RELEASE.diffs.length}`;
    const grid = $('grid'); grid.innerHTML = '';
    TD.STAGES.forEach(st => {
      const ok = released(st.n), open = ok && TD.save.unlocked(st.n), stars = TD.save.bestStars(st.n);
      const b = document.createElement('button'); b.className = 'card' + (open ? '' : ' lock') + (st.boss ? ' boss' : '');
      b.innerHTML = `<div class="no">${st.boss ? '👑 ' : ''}${st.n}</div><div class="nm">${st.name}</div><div class="cn">${st.concept}</div>` +
        `<div class="stars">${open ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : (ok ? '🔒 앞 스테이지를 깨요' : '🛠 준비 중')}</div>`;
      if (open) b.onclick = () => brief(st.n);
      grid.appendChild(b);
    });
  }

  /* ================= 브리핑(스토리·오늘의 물리·난이도) ================= */
  function brief(n) {
    const st = TD.stage(n); stageNo = n;
    const goals = [`① 20웨이브를 끝까지 지키기`, `② 목숨을 60% 이상 남기기`, `③ ${st.goal.txt}`];
    const dialog = st.intro.map(([who, t]) => `<div class="bub"><b>${who}</b> ${t}</div>`).join('');
    const dbtn = ['easy', 'normal', 'hard'].map(k => {
      const D = TD.DIFF[k], ok = TD.RELEASE.diffs.includes(k), r = TD.save.rec(n, k);
      return `<button class="dif${k === diff && ok ? ' sel' : ''}" data-d="${k}" ${ok ? '' : 'disabled'} style="--c:${D.color}"><b>${D.name}</b><small>${ok ? (r ? '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) : D.ko) : '준비 중'}</small></button>`;
    }).join('');
    openModal(`<h3>${st.boss ? '👑 ' : ''}${n}. ${st.name}</h3>${dialog}
      <div class="phys"><b>📘 오늘의 물리 — ${st.concept}</b><br>${st.card}</div>
      <div class="goals">${goals.join('<br>')}</div>
      <div class="difrow">${dbtn}</div>
      <div class="row"><button class="btn" id="b-cancel">닫기</button><button class="btn go" id="b-start">⚔ 시작</button></div>`);
    $('modal-card').querySelectorAll('.dif').forEach(b => b.onclick = () => { diff = b.dataset.d; $('modal-card').querySelectorAll('.dif').forEach(x => x.classList.toggle('sel', x === b)); });
    $('b-cancel').onclick = closeModal; $('b-start').onclick = () => { closeModal(); start(n, diff); };
  }

  /* ================= 플레이 ================= */
  const shop = $('shop');
  function buildShop() {
    shop.innerHTML = '';
    ['wall', ...TD.TKEYS.filter(k => k !== 'wall')].filter(k => g.avail.includes(k)).forEach(k => {
      const d = TD.TOWER[k], b = document.createElement('button');
      b.dataset.k = k; b.innerHTML = `<span class="ic">${d.icon}</span>${d.name}<br>🪙${d.cost}`;
      b.onclick = () => { A.sfx('click'); build = build === k ? null : k; sel = null; ghost = null; msg = ''; refresh(); };
      shop.appendChild(b);
    });
    shop.style.gridTemplateColumns = `repeat(${Math.min(5, g.avail.length)},1fr)`;
  }
  function start(n, d) {
    g = TD.create(n, d); g.record = true; stageNo = n; diff = d; prepT = 45; wasRunning = false; build = sel = ghost = null; msg = ''; speed = 1; paused = false; setPause(false); acc = 0;
    cv.width = g.COLS * C; cv.height = g.ROWS * C; cv.style.aspectRatio = g.COLS + '/' + g.ROWS;
    $('hud-name').innerHTML = `${n}. ${g.stage.name} <small>${TD.DIFF[d].name}</small>`;
    $('btn-speed').textContent = '⏩ ×1'; $('stagebox').classList.remove('zoom'); $('btn-zoom').textContent = '🔍 확대';
    buildShop(); show('scr-play'); refresh(); last = performance.now();
  }

  function cellOf(ev) {
    const r = cv.getBoundingClientRect();
    return [Math.floor((ev.clientX - r.left) / r.width * g.COLS), Math.floor((ev.clientY - r.top) / r.height * g.ROWS)];
  }
  cv.addEventListener('pointerdown', ev => {
    if (!g || g.over) return;
    const [cx, cy] = cellOf(ev), t = g.towerAt(cx, cy);
    if (build) {
      if (t) { build = null; sel = t; ghost = null; }
      else if (ghost && ghost[0] === cx && ghost[1] === cy) {
        const why = g.canPlace(build, cx, cy);
        if (why) { msg = why; A.sfx('error'); } else { A.sfx('place'); sel = g.place(build, cx, cy); ghost = null; if (build !== 'wall' && g.gold < TD.TOWER[build].cost) build = null; msg = ''; }
      } else { ghost = [cx, cy]; msg = g.canPlace(build, cx, cy); }
    } else sel = t || null;
    refresh();
  });
  cv.addEventListener('pointermove', ev => {            // PC: 마우스를 올리면 미리보기
    if (!g || ev.pointerType !== 'mouse' || !build || g.over) return;
    const [cx, cy] = cellOf(ev); if (!ghost || ghost[0] !== cx || ghost[1] !== cy) { ghost = [cx, cy]; msg = g.canPlace(build, cx, cy); info(); }
  });

  function btn(html, fn, dis) { const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = html; b.disabled = !!dis; b.onclick = fn; return b; }
  function waveText(n) {
    const w = g.waveInfo(n), tot = {}; w.forEach(([t, c]) => { tot[t] = (tot[t] || 0) + c; });
    return Object.keys(tot).map(t => `${TD.ENEMY[t].icon}×${tot[t]}`).join(' ');
  }
  function info() {
    const el = $('info'), acts = $('acts'); acts.innerHTML = '';
    if (sel && g.towers.includes(sel)) {
      const d = TD.TOWER[sel.type], lvName = sel.lv === 3 ? ' · ' + d[sel.branch].label.split(' (')[0] : '';
      el.innerHTML = `<b>${d.icon} ${d.name}</b> ${d.up2 ? sel.lv + '단계' + lvName : ''} <span class="c">[${d.concept}]</span><br>${d.desc}`;
      if (d.up2 && sel.lv < 3) {
        const c = TD.upCost(sel), no = g.gold < c;
        if (sel.lv === 1) acts.append(btn(`⬆ 강화 🪙${c}<br><small>${d.up2.label}</small>`, () => { A.sfx('upgrade'); g.upgrade(sel); refresh(); }, no));
        else ['a', 'b'].forEach(k => acts.append(btn(`⬆ ${d[k].label.split(' (')[0]} 🪙${c}<br><small>${d[k].label.replace(/^.*?\(/, '(')}</small>`, () => { A.sfx('upgrade'); g.upgrade(sel, k); refresh(); }, no)));
      }
      acts.append(btn(`💰 팔기 🪙${Math.round(sel.spent * 0.7)}`, () => { A.sfx('sell'); g.sell(sel); sel = null; refresh(); }));
    } else if (build) {
      const d = TD.TOWER[build];
      el.innerHTML = `<b>${d.icon} ${d.name}</b> 🪙${d.cost} <span class="c">[${d.concept}]</span><br>${d.desc}<br>` +
        (ghost ? (msg ? `<b style="color:#ff9a8a">${msg}</b>` : '같은 칸을 한 번 더 누르면 설치해요.') : '빈 칸을 눌러 위치를 보세요. 점선이 지금 적이 가는 길이에요.');
    } else {
      const nx = Math.min(g.wave + 1, TD.WAVE_N), types = [...new Set(g.waveInfo(nx).map(x => x[0]))];
      el.innerHTML = `<b>길 길이 ${g.routeLen()}칸</b> <span class="c">(길수록 오래 쏠 수 있어요)</span><br><b>${g.running ? '지금' : '다음'} 웨이브 ${g.running ? g.wave : nx}</b> ${waveText(g.running ? g.wave : nx)}<br>` +
        (g.running ? '' : '<span class="c">🧹 정리 시간: 지금 설치·강화·팔기를 해 두세요. 일찍 시작하면 보너스 🪙가 있어요.</span><br>') + types.slice(0, 3).map(t => `${TD.ENEMY[t].icon} <b>${TD.ENEMY[t].name}</b> — ${TD.ENEMY[t].note}`).join('<br>');
    }
  }
  function waveLabel() {
    if (g.running) return `🌊 웨이브 ${g.wave} 진행 중`;
    if (g.wave >= TD.WAVE_N) return '마지막 웨이브';
    return `▶ 웨이브 ${g.wave + 1} 시작` + (prepT > 0 ? ` ⏱${Math.ceil(prepT)}` : '');
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, 3200); }
  function setPause(p) { paused = p; $('pausemask').hidden = !p; $('btn-pause').textContent = p ? '▶ 계속하기' : '⏸ 일시정지'; if (!p) last = performance.now(); }
  function startWaveNow() {
    if (!g || g.running || g.over || g.wave >= TD.WAVE_N) return;
    if (g.wave > 0 && prepT > 3) { const b = Math.min(10, Math.floor(prepT * 0.4)); if (b > 0) { g.gold += b; toast(`일찍 시작! 보너스 +🪙${b}`); } }
    if (g.startWave()) { build = null; ghost = null; setPause(false); refresh(); }
  }
  let wasRunning = false;
  function refresh() {
    if (!g) return;
    $('s-life').textContent = g.lives; $('s-gold').textContent = g.gold; $('s-wave').textContent = g.wave; $('s-max').textContent = TD.WAVE_N;
    shop.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', b.dataset.k === build); b.classList.toggle('no', g.gold < TD.TOWER[b.dataset.k].cost); });
    const bw = $('btn-wave'); bw.disabled = g.running || !!g.over || g.wave >= TD.WAVE_N;
    bw.textContent = waveLabel();
    $('btn-auto').textContent = auto ? '🔁 자동 켜짐' : '🔁 자동 꺼짐';
    info(); if (g.over && !$('modal').dataset.done) result();
  }

  /* ================= 결과 ================= */
  function result() {
    $('modal').dataset.done = '1';
    const win = g.over === 'win', st = g.stage;
    if (win) {
      const r = TD.save.win(stageNo, diff, g), outro = st.outro.map(([who, t]) => `<div class="bub"><b>${who}</b> ${t}</div>`).join('');
      const next = stageNo < TD.RELEASE.stages && TD.stage(stageNo + 1);
      openModal(`<h3>🎉 마을을 지켰어요!</h3><div class="big">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
        <div class="goals">① 클리어 ✔<br>${g.lives >= Math.ceil(g.maxLives * 0.6) ? '② 목숨 60% 이상 ✔' : '② 목숨 60% 이상 ✘'}<br>${g.goalMet() ? '③ ' + st.goal.txt + ' ✔' : '③ ' + st.goal.txt + ' ✘'}</div>
        <div class="rew">보상 🪙 ${r.gold} · 💎 ${r.gem}${r.dia ? ' · 💠 ' + r.dia : ''}${r.first ? ' <small>(첫 클리어 보너스 포함)</small>' : ''}</div>${outro}
        <div class="row"><button class="btn" id="r-again">다시 하기</button><button class="btn" id="r-menu">스테이지 선택</button>${next ? '<button class="btn go" id="r-next">다음 스테이지 ▶</button>' : ''}</div>`);
      if (next) $('r-next').onclick = () => { closeModal(); delete $('modal').dataset.done; renderSelect(); show('scr-select'); brief(stageNo + 1); };
    } else {
      openModal(`<h3>💥 마을이 무너졌어요</h3><p>${g.wave}웨이브에서 막혔어요. 적 설명을 읽고 약점에 맞는 포탑을 섞어 보세요. 벽으로 길을 더 길게 꼬는 것도 좋아요.</p>
        <div class="row"><button class="btn go" id="r-again">다시 하기</button><button class="btn" id="r-menu">스테이지 선택</button></div>`);
    }
    $('r-again').onclick = () => { closeModal(); delete $('modal').dataset.done; start(stageNo, diff); };
    $('r-menu').onclick = () => { closeModal(); delete $('modal').dataset.done; renderSelect(); show('scr-select'); };
  }

  /* ================= 단추 ================= */
  $('btn-wave').onclick = startWaveNow;
  $('btn-auto').onclick = () => { auto = !auto; A.sfx('click'); refresh(); };
  $('btn-speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; $('btn-speed').textContent = '⏩ ×' + speed; };
  $('btn-pause').onclick = () => setPause(!paused);
  $('btn-resume').onclick = () => setPause(false);
  $('btn-zoom').onclick = () => { const z = $('stagebox').classList.toggle('zoom'); $('btn-zoom').textContent = z ? '🔍 축소' : '🔍 확대'; };
  $('btn-quit').onclick = () => { if (g && !g.over && g.wave > 0 && !confirm('나가면 이번 판 진행이 사라져요. 나갈까요?')) return; g = null; renderSelect(); show('scr-select'); };
  const audioBtns = () => { ['bgm', 'sfx'].forEach(k => document.querySelectorAll('.a-' + k).forEach(b => { b.textContent = (k === 'bgm' ? '🎵' : '🔊') + (A.set[k] ? '' : '✕'); b.classList.toggle('off', !A.set[k]); })); };
  document.querySelectorAll('.a-bgm').forEach(b => b.onclick = () => { A.init(); A.toggle('bgm'); audioBtns(); });
  document.querySelectorAll('.a-sfx').forEach(b => b.onclick = () => { A.init(); A.toggle('sfx'); A.sfx('click'); audioBtns(); });
  audioBtns();
  $('btn-help').onclick = () => openModal(`<h3>📖 이렇게 해요</h3>
    <p>짐승들은 <b>출발 칸(🕳️)에서 도착 칸(🏕️)</b>까지 막히지 않은 가장 짧은 길로 와요. 도착하면 ❤️가 줄어요.</p>
    <p><b>🧱 돌무더기</b>와 포탑은 모두 벽이에요. 벽으로 길을 꼬불꼬불 만들면 적이 오래 걸어서 포탑이 더 오래 쏴요. 길을 완전히 막는 곳에는 지을 수 없어요. 점선이 지금 가는 길이에요.</p>
    <p>포탑을 고르고 칸을 누르면 사거리가 보여요. <b>같은 칸을 한 번 더</b> 누르면 설치돼요. 설치한 포탑을 누르면 강화·팔기를 해요(3단계는 두 갈래).</p>
    <p>적마다 <b>무게·갑옷·열·날개</b>가 달라요. 설명을 읽고 약점에 맞는 포탑을 섞어요. 🔁 자동은 다음 웨이브를 알아서 시작해요.</p>
    <div class="row"><button class="btn go" id="h-ok">알겠어요</button></div>`);
  document.addEventListener('click', e => { if (e.target.id === 'h-ok') closeModal(); });
  $('modal').onclick = e => { if (e.target.id === 'modal' && !g?.over) closeModal(); };

  /* ================= 그리기 ================= */
  function draw() {
    const W = g.COLS * C, H = g.ROWS * C; ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let y = 0; y < g.ROWS; y++) for (let x = 0; x < g.COLS; x++) {
      const ch = g.rows[y][x];
      ctx.fillStyle = ch === 'W' ? '#3f7fb5' : ch === 'm' ? '#8a6a3c' : (x + y) & 1 ? '#6f9a52' : '#76a259'; ctx.fillRect(x * C, y * C, C, C);
      if (ch === '#') { ctx.fillStyle = '#7b7b78'; ctx.fillRect(x * C + 2, y * C + 2, C - 4, C - 4); ctx.font = '24px serif'; ctx.fillText('⛰️', x * C + 20, y * C + 21); }
      else if (ch === 'W') { ctx.fillStyle = '#ffffff55'; ctx.fillRect(x * C + 6, y * C + 14, 14, 3); ctx.fillRect(x * C + 18, y * C + 26, 14, 3); }
      else if (ch === 'm') { ctx.fillStyle = '#6b4f2a'; ctx.fillRect(x * C + 8, y * C + 10, 8, 5); ctx.fillRect(x * C + 22, y * C + 24, 9, 5); }
    }
    ctx.strokeStyle = '#f3e6a8aa'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]);
    for (const rt of g.routes()) { ctx.beginPath(); rt.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
    ctx.setLineDash([]); ctx.font = '22px serif';
    g.spawns.forEach(s => ctx.fillText('🕳️', s[0] * C + 20, s[1] * C + 20)); g.exits.forEach(s => ctx.fillText('🏕️', s[0] * C + 20, s[1] * C + 20));
    if (ghost && build) range(ghost[0] * C + 20, ghost[1] * C + 20, TD.TOWER[build].base.range, !!g.canPlace(build, ghost[0], ghost[1]));
    if (sel && g.towers.includes(sel)) range(sel.x, sel.y, TD.stat(sel).range);
    for (const t of g.towers) {
      ctx.font = '26px serif'; ctx.fillStyle = '#000'; ctx.fillText(TD.TOWER[t.type].icon, t.x, t.y + 1);
      if (TD.TOWER[t.type].up2) { ctx.fillStyle = '#ffd54a'; for (let i = 0; i < t.lv; i++) ctx.fillRect(t.cx * C + 4 + i * 6, t.cy * C + C - 7, 5, 5); }
      if (t === sel) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; ctx.strokeRect(t.cx * C + 1, t.cy * C + 1, C - 2, C - 2); }
    }
    if (ghost && build) { ctx.globalAlpha = g.canPlace(build, ghost[0], ghost[1]) ? .35 : .6; ctx.font = '26px serif'; ctx.fillStyle = '#000'; ctx.fillText(TD.TOWER[build].icon, ghost[0] * C + 20, ghost[1] * C + 21); ctx.globalAlpha = 1; }
    for (const e of g.enemies) {
      const big = e.def.boss, fs = big ? 40 : 26, oy = e.def.fly ? -8 : 0;
      if (e.def.fly) { ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 11, 4, 0, 0, 7); ctx.fill(); }
      ctx.font = fs + 'px serif'; ctx.globalAlpha = e.hit > 0 ? .5 : 1; ctx.fillStyle = '#000'; ctx.fillText(e.def.icon, e.x, e.y + oy); ctx.globalAlpha = 1;
      if (e.burn > 0) { ctx.font = '14px serif'; ctx.fillText('🔥', e.x + 10, e.y + oy - 10); }
      if (e.slow < 1) { ctx.font = '12px serif'; ctx.fillText('🐌', e.x - 11, e.y + oy - 10); }
      const bw = big ? 44 : 28, by = e.y - (big ? 30 : 22);
      ctx.fillStyle = '#300'; ctx.fillRect(e.x - bw / 2, by, bw, 4); ctx.fillStyle = big ? '#ffb347' : '#5f5'; ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.maxhp), 4);
    }
    for (const p of g.projs) {
      const f = p.t / p.T;
      if (p.k === 'rock') { const x = p.x0 + (p.tx - p.x0) * f, y = p.y0 + (p.ty - p.y0) * f - Math.sin(Math.PI * f) * 46; ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
      else { const x = p.x0 + (p.e.x - p.x0) * f, y = p.y0 + (p.e.y - p.y0) * f; ctx.fillStyle = p.k === 'spear' ? '#e8e0c8' : '#ff8a2a'; ctx.fillRect(x - 3, y - 3, p.k === 'spear' ? 8 : 6, p.k === 'spear' ? 3 : 6); }
    }
    for (const f of g.fx) {
      const k = f.t / .7; ctx.globalAlpha = 1 - k;
      if (f.k === 'boom') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * Math.min(1, k * 3), 0, 7); ctx.stroke(); }
      else if (f.k === 'log') { const q = Math.min(1, f.t / .25); ctx.font = '22px serif'; ctx.fillText('🪵', f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - f.y0) * q); }
      else if (f.k === 'pop') { ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 14px sans-serif'; ctx.fillText(f.txt, f.x, f.y - 18 - k * 14); }
      else if (f.k === 'leak') { ctx.font = 'bold 16px sans-serif'; ctx.fillText('💔', f.x, f.y - k * 20); }
      ctx.globalAlpha = 1;
    }
  }
  function range(x, y, r, bad) {
    if (!r) return;
    ctx.fillStyle = bad ? '#f444' : '#fff3'; ctx.strokeStyle = bad ? '#f66' : '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden && g && !g.over && $('scr-play').classList.contains('active')) setPause(true); });
  document.addEventListener('keydown', e => {                         // PC 단축키
    if (!g || !$('scr-play').classList.contains('active') || e.target.tagName === 'INPUT') return;
    if (e.key === ' ' || e.key === 'p' || e.key === 'P') { e.preventDefault(); setPause(!paused); }
    else if (e.key === 'n' || e.key === 'N') startWaveNow();
    else if (e.key === 'a' || e.key === 'A') $('btn-auto').click();
    else if (e.key === 'Escape') { build = sel = ghost = null; refresh(); }
    else if (/^[1-6]$/.test(e.key)) { const b = shop.querySelectorAll('button')[+e.key - 1]; if (b) b.click(); }
  });

  let lG = -1, lL = -1, lR = null, lO = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!g || !$('scr-play').classList.contains('active')) { last = now; return; }
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!paused) {
      acc += dt * speed; while (acc >= 1 / 60) { g.step(1 / 60); acc -= 1 / 60; }
      if (!g.running && !g.over && g.wave < TD.WAVE_N) {
        const before = Math.ceil(prepT); prepT = Math.max(0, prepT - dt);
        if (Math.ceil(prepT) !== before) $('btn-wave').textContent = waveLabel();
        if (auto && prepT <= 0) startWaveNow();
      }
    }
    if (wasRunning && !g.running && !g.over) { prepT = PREP[diff]; toast(`🌊 웨이브 ${g.wave} 클리어! 정리 시간 ${prepT}초 · 보너스 🪙`); }
    wasRunning = g.running;
    for (const k of g.ev.splice(0)) A.sfx(k);
    if (g.over) A.stopMusic(); else A.music(g.stage.boss && g.wave >= TD.WAVE_N ? 'boss' : 'battle');
    if (g.gold !== lG || g.lives !== lL || g.running !== lR || g.over !== lO) { lG = g.gold; lL = g.lives; lR = g.running; lO = g.over; refresh(); }
    draw();
  }
  window.__td = { get g() { return g; }, start, brief };         // 시험용
  renderSelect(); requestAnimationFrame(frame);
})();

/* ui.js — 그리기·터치 입력·설명. 판정은 core.js */
(function () {
  'use strict';
  const C = TD.CELL, $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  let g = TD.create(), speed = 1, build = null, ghost = null, sel = null, acc = 0, last = performance.now(), msg = '';
  const BEST = 'vd.td.best';

  /* ---- 상점 ---- */
  const shop = $('shop');
  ['wall', ...TD.TKEYS.filter(k => k !== 'wall')].forEach(k => {
    const d = TD.TOWER[k], b = document.createElement('button');
    b.dataset.k = k; b.innerHTML = `<span class="ic">${d.icon}</span>${d.name}<br>🪙${d.cost}`;
    b.onclick = () => { build = build === k ? null : k; sel = null; ghost = null; msg = ''; refresh(); };
    shop.appendChild(b);
  });

  /* ---- 입력: 첫 탭=미리보기(사거리), 같은 칸 다시 탭=설치 ---- */
  function cellOf(ev) {
    const r = cv.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width * cv.width, y = (ev.clientY - r.top) / r.height * cv.height;
    return [Math.floor(x / C), Math.floor(y / C)];
  }
  cv.addEventListener('pointerdown', ev => {
    if (g.over) return;
    const [cx, cy] = cellOf(ev), t = g.towerAt(cx, cy);
    if (build) {
      if (t) { build = null; sel = t; ghost = null; }
      else if (ghost && ghost[0] === cx && ghost[1] === cy) {
        const why = g.canPlace(build, cx, cy);
        if (why) msg = why; else { sel = g.place(build, cx, cy); ghost = null; if (build !== 'wall' && g.gold < TD.TOWER[build].cost) build = null; msg = ''; }
      } else { ghost = [cx, cy]; msg = g.canPlace(build, cx, cy); }
    } else { sel = t || null; }
    refresh();
  });

  cv.addEventListener('pointermove', ev => {            // PC: 마우스를 올리면 미리보기
    if (ev.pointerType !== 'mouse' || !build || g.over) return;
    const [cx, cy] = cellOf(ev); if (!ghost || ghost[0] !== cx || ghost[1] !== cy) { ghost = [cx, cy]; msg = g.canPlace(build, cx, cy); info(); }
  });

  /* ---- 정보·단추 ---- */
  function info() {
    const el = $('info'), acts = $('acts'); acts.innerHTML = '';
    if (sel && g.towers.includes(sel)) {
      const d = TD.TOWER[sel.type];
      const lvName = sel.lv === 3 ? ' · ' + d[sel.branch].label.split(' (')[0] : '';
      el.innerHTML = `<b>${d.icon} ${d.name}</b> ${sel.lv}단계${lvName} <span class="c">[${d.concept}]</span><br>${d.desc}`;
      if (sel.lv < 3 && !d.block) {
        const c = TD.upCost(sel), no = g.gold < c;
        if (sel.lv === 1) acts.append(btn(`⬆ 강화 🪙${c}<br><small>${d.up2.label}</small>`, () => { g.upgrade(sel); refresh(); }, no));
        else ['a', 'b'].forEach(k => acts.append(btn(`⬆ ${d[k].label.split(' (')[0]} 🪙${c}<br><small>${d[k].label.replace(/^.*?\(/, '(')}</small>`, () => { g.upgrade(sel, k); refresh(); }, no)));
      }
      acts.append(btn(`💰 팔기 🪙${Math.round(sel.spent * 0.7)}`, () => { g.sell(sel); sel = null; refresh(); }));
    } else if (build) {
      const d = TD.TOWER[build];
      el.innerHTML = `<b>${d.icon} ${d.name}</b> 🪙${d.cost} <span class="c">[${d.concept}]</span><br>${d.desc}<br>` +
        (ghost ? (msg ? `<b style="color:#ff9a8a">${msg}</b>` : '같은 칸을 한 번 더 누르면 설치해요.') : '빈 칸을 눌러 위치를 보세요. 점선이 지금 적이 가는 길이에요.');
    } else {
      const w = TD.WAVES[Math.min(g.wave, TD.WAVES.length - 1)], names = [...new Set(w.map(x => TD.ENEMY[x[0]]))];
      el.innerHTML = `<b>길 길이 ${g.routeLen()}칸</b> <span class="c">(길수록 오래 쏠 수 있어요)</span><br><b>다음 웨이브 적</b><br>` + names.map(e => `${e.icon} <b>${e.name}</b> — ${e.note}`).join('<br>') +
        '<br><span class="c">🧱로 벽을 쌓아 길을 꼬불꼬불 만들고, 길 옆에 포탑을 세워요.</span>';
    }
  }
  function btn(html, fn, dis) { const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = html; b.disabled = !!dis; b.onclick = fn; return b; }
  function refresh() {
    $('s-life').textContent = g.lives; $('s-gold').textContent = g.gold; $('s-wave').textContent = g.wave; $('s-max').textContent = TD.WAVES.length;
    shop.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', b.dataset.k === build); b.classList.toggle('no', g.gold < TD.TOWER[b.dataset.k].cost); });
    const bw = $('btn-wave'); bw.disabled = g.running || !!g.over; bw.textContent = g.running ? `🌊 웨이브 ${g.wave} 진행 중` : `▶ 웨이브 ${g.wave + 1} 시작`;
    info(); showEnd();
  }
  function showEnd() {
    const e = $('end'); if (!g.over) { e.hidden = true; return; }
    const win = g.over === 'win', best = JSON.parse(localStorage.getItem(BEST) || '0'), sc = g.score();
    if (win && sc > best) try { localStorage.setItem(BEST, sc); } catch (x) {}
    e.hidden = false;
    e.innerHTML = `<h2>${win ? '🎉 마을을 지켰어요!' : '💥 마을이 무너졌어요'}</h2>` +
      (win ? `<div>${'★'.repeat(g.stars())}${'☆'.repeat(3 - g.stars())} · 점수 ${sc} (최고 ${Math.max(best, sc)})</div>` : `<div>${g.wave}웨이브에서 막혔어요. 적의 성질에 맞는 포탑을 섞어 보세요.</div>`) +
      `<button class="btn go" id="btn-again">다시 하기</button>`;
    $('btn-again').onclick = () => { g = TD.create(); build = sel = ghost = null; refresh(); };
  }
  $('btn-wave').onclick = () => { g.startWave(); build = null; ghost = null; refresh(); };
  $('btn-speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; $('btn-speed').textContent = '⏩ ×' + speed; };
  $('btn-help').onclick = () => {
    $('modal').hidden = false;
    $('modal-card').innerHTML = `<h3>📖 마을 수비대 — 신석기 마을</h3>
      <p>짐승들은 갈색 <b>길</b>로만 움직여요. 길 끝(오른쪽 아래)까지 가면 ❤️가 줄어요.</p>
      <p>포탑을 고르고 <b>칸을 누르면 사거리</b>가 보여요. <b>같은 칸을 한 번 더</b> 누르면 설치돼요. 설치한 포탑을 누르면 강화·팔기를 해요(3단계는 두 갈래 중 선택).</p>
      <p>적마다 <b>무게·갑옷·열·날개</b>가 달라요. 적 설명을 읽고 약점에 맞는 포탑을 섞어야 이겨요.</p>
      <button class="btn go" onclick="document.getElementById('modal').hidden=true">알겠어요</button>`;
  };
  $('modal').onclick = e => { if (e.target.id === 'modal') $('modal').hidden = true; };

  /* ---- 그리기 ---- */
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < TD.ROWS; y++) for (let x = 0; x < TD.COLS; x++) { ctx.fillStyle = (x + y) & 1 ? '#6f9a52' : '#76a259'; ctx.fillRect(x * C, y * C, C, C); }
    const rt = g.route(); ctx.strokeStyle = '#f3e6a8aa'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath();
    rt.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🕳️', TD.SPAWN[0] * C + 20, TD.SPAWN[1] * C + 20); ctx.fillText('🏕️', TD.EXIT[0] * C + 20, TD.EXIT[1] * C + 20);
    const hi = build || sel;
    if (ghost && build) range(ghost[0] * C + 20, ghost[1] * C + 20, TD.TOWER[build].base.range, !!g.canPlace(build, ghost[0], ghost[1]));
    if (sel && g.towers.includes(sel)) range(sel.x, sel.y, TD.stat(sel).range);
    for (const t of g.towers) {
      ctx.font = '26px serif'; ctx.fillText(TD.TOWER[t.type].icon, t.x, t.y + 1);
      ctx.fillStyle = '#ffd54a'; for (let i = 0; i < t.lv; i++) ctx.fillRect(t.cx * C + 4 + i * 6, t.cy * C + C - 7, 5, 5);
      if (t === sel) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; ctx.strokeRect(t.cx * C + 1, t.cy * C + 1, C - 2, C - 2); }
    }
    if (ghost && build) { ctx.globalAlpha = g.canPlace(build, ghost[0], ghost[1]) ? .35 : .6; ctx.font = '26px serif'; ctx.fillText(TD.TOWER[build].icon, ghost[0] * C + 20, ghost[1] * C + 21); ctx.globalAlpha = 1; }
    for (const e of g.enemies) {
      ctx.font = '26px serif'; if (e.def.fly) { ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 11, 4, 0, 0, 7); ctx.fill(); }
      const oy = e.def.fly ? -8 : 0;
      ctx.globalAlpha = e.hit > 0 ? .5 : 1; ctx.fillText(e.def.icon, e.x, e.y + oy); ctx.globalAlpha = 1;
      if (e.burn > 0) { ctx.font = '14px serif'; ctx.fillText('🔥', e.x + 10, e.y + oy - 10); }
      if (e.slow < 1) { ctx.font = '12px serif'; ctx.fillText('🐌', e.x - 11, e.y + oy - 10); }
      ctx.fillStyle = '#300'; ctx.fillRect(e.x - 14, e.y - 22, 28, 4); ctx.fillStyle = '#5f5'; ctx.fillRect(e.x - 14, e.y - 22, 28 * Math.max(0, e.hp / e.maxhp), 4);
    }
    for (const p of g.projs) {
      const f = p.t / p.T;
      if (p.k === 'rock') { const x = p.x0 + (p.tx - p.x0) * f, y = p.y0 + (p.ty - p.y0) * f - Math.sin(Math.PI * f) * 46;
        ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
      else { const x = p.x0 + (p.e.x - p.x0) * f, y = p.y0 + (p.e.y - p.y0) * f; ctx.fillStyle = '#ff8a2a'; ctx.fillRect(x - 3, y - 3, 6, 6); }
    }
    for (const f of g.fx) {
      const k = f.t / .7; ctx.globalAlpha = 1 - k;
      if (f.k === 'boom') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * Math.min(1, k * 3), 0, 7); ctx.stroke(); }
      else if (f.k === 'log') { const q = Math.min(1, f.t / .25); ctx.font = '22px serif'; ctx.fillText('🪵', f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - f.y0) * q); }
      else if (f.k === 'pop') { ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 14px sans-serif'; ctx.fillText(f.txt, f.x, f.y - 18 - k * 14); }
      else if (f.k === 'leak') { ctx.fillStyle = '#f66'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('💔', f.x, f.y - k * 20); }
      ctx.globalAlpha = 1;
    }
  }
  function range(x, y, r, bad) {
    if (!r) return;
    ctx.fillStyle = bad ? '#f444' : '#fff3'; ctx.strokeStyle = bad ? '#f66' : '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  }

  let lastGold = -1, lastLives = -1, lastRun = null, lastOver = null;
  function frame(now) {
    acc += Math.min(.1, (now - last) / 1000) * speed; last = now;
    while (acc >= 1 / 60) { g.step(1 / 60); acc -= 1 / 60; }
    if (g.gold !== lastGold || g.lives !== lastLives || g.running !== lastRun || g.over !== lastOver) { lastGold = g.gold; lastLives = g.lives; lastRun = g.running; lastOver = g.over; refresh(); }
    draw(); requestAnimationFrame(frame);
  }
  window.__td = { get g() { return g; }, set g(v) { g = v; } };      // 시험용
  refresh(); requestAnimationFrame(frame);
})();

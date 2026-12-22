/* ui.js — 스테이지 선택·브리핑·플레이 화면·결과. 판정은 core.js, 데이터는 data.js */
(function () {
  'use strict';
  const C = TD.CELL, $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  let g = null, stageNo = 0, diff = 'easy', speed = 1, auto = false, autoT = 0, paused = false;
  let coachCells = null, maze = null, tipQ = null, tipWave = 0;
  let helperOn = localStorage.getItem('vd.td.helper') !== '0', hf = null, hUntil = 0, hLastAuto = 0, hSeen = {}, hLives = 0;
  let heroId = null, used = {}, snap = null, extraLife = 0, aim = null, build = null, ghost = null, sel = null, selE = null, sellAsk = 0, undoUntil = 0, coachI = -1, lastSave = 0, acc = 0, last = performance.now(), msg = '', prepT = 0;
  const RUN = 'vd.td.run', A = TD.audio, PREP = { easy: 30, normal: 22, hard: 15 };

  const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); window.scrollTo(0, 0); A.music(id === 'scr-play' ? 'battle' : 'menu'); };
  document.addEventListener('pointerdown', () => A.init(), { once: true });
  // 지도를 남는 칸 안에 비율을 지켜 맞춘다(스크롤 없는 한 화면 구성)
  function fit() {
    if (!g) return; const b = $('stagebox'), z = b.classList.contains('zoom'); if (z) { cv.style.width = ''; cv.style.height = ''; return; }
    const w = b.clientWidth, h = b.clientHeight; if (!w || !h) return; const r = g.COLS / g.ROWS, cw = Math.floor(Math.min(w, h * r));
    cv.style.width = cw + 'px'; cv.style.height = Math.floor(cw / r) + 'px';
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.getElementById('stagebox')); window.addEventListener('resize', fit);
  const closeModal = () => { $('modal').hidden = true; };
  const openModal = html => { $('modal-card').innerHTML = html; $('modal').hidden = false; };
  const released = n => n <= TD.RELEASE.stages;

  /* ================= 이어하기(판 중간 저장) ================= */
  const getRun = () => { try { const r = JSON.parse(localStorage.getItem(RUN)); return r && r.core && TD.stage(r.core.stage) ? r : null; } catch (e) { return null; } };
  const clearRun = () => { try { localStorage.removeItem(RUN); } catch (e) {} };
  function saveRun() { if (!g || g.over || !$('scr-play').classList.contains('active')) return; try { localStorage.setItem(RUN, JSON.stringify({ core: g.serialize(), ui: { prepT, auto, coachI, used, snap, extraLife, hero: heroId, load: g.avail } })); } catch (e) {} }
  window.addEventListener('pagehide', saveRun);

  /* ================= 스테이지 선택 ================= */
  let curEra = 0;
  function renderSelect() {
    const w = TD.save.get().wallet; $('w-gold').textContent = w.gold; $('w-gem').textContent = w.gem; $('w-dia').textContent = w.dia;
    $('era-sum').textContent = `★ ${TD.save.totalStars()} / ${TD.RELEASE.stages * 3 * TD.RELEASE.diffs.length}`;
    const eras = TD.ERAS.filter(e => e.from <= TD.RELEASE.stages);
    if (!curEra) curEra = eras.filter(e => TD.save.unlocked(e.from)).pop().id;
    $('era-tabs').innerHTML = eras.map(e => `<button class="btn sm${e.id === curEra ? ' sel' : ''}" data-era="${e.id}">${e.name}</button>`).join('');
    $('era-tabs').querySelectorAll('button').forEach(b => b.onclick = () => { curEra = +b.dataset.era; renderSelect(); });
    const era = TD.ERAS.find(e => e.id === curEra);
    const P = TD.save.get().player; $('grow-sum').textContent = `Lv ${P.lv} · 스킬 포인트 ${P.sp}`; $('btn-grow').onclick = growModal; $('btn-shop').onclick = shopModal;
    const run = getRun(), rb = $('resume'); rb.hidden = !run;
    if (run) { const c = run.core; rb.innerHTML = `▶ 이어하기 — <b>${c.stage}. ${TD.stage(c.stage).name}</b> (${TD.DIFF[c.diff].name}) 웨이브 ${c.wave}/${TD.WAVE_N} · 에너지 ${c.lives}`; rb.onclick = () => resume(run); }
    const grid = $('grid'); grid.innerHTML = '';
    TD.STAGES.filter(st => st.n >= era.from && st.n <= era.to).forEach(st => {
      const ok = released(st.n), open = ok && TD.save.unlocked(st.n), stars = TD.save.bestStars(st.n);
      const b = document.createElement('button'); b.className = 'card' + (open ? '' : ' lock') + (st.boss ? ' boss' : '');
      b.innerHTML = `<div class="no">${st.boss ? '👑 ' : ''}${st.n}</div><div class="nm">${st.name}</div><div class="cn">${st.concept}</div>` +
        `<div class="stars">${open ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : (ok ? '🔒 앞 스테이지를 깨요' : '🛠 준비 중')}</div>`;
      if (open) b.onclick = () => brief(st.n);
      grid.appendChild(b);
    });
  }

  /* ================= 브리핑(스토리·오늘의 물리·난이도) ================= */
  /* 새 장비 소개: 이 장비는 어떤 새 적을 없애려고 쓰는지 */
  function newGear(st) {
    const ne = TD.newEnemies(st.n).filter(t => !TD.ENEMY[t].boss).concat(TD.newEnemies(st.n).filter(t => TD.ENEMY[t].boss)), en = ne.map(t => `${TD.ENEMY[t].icon} ${TD.ENEMY[t].name}`).join(', ');
    const g = st.towers.filter(k => k !== 'wall').map(k => { const d = TD.TOWER[k], vs = d.vs.slice(0, 3).map(t => `${TD.ENEMY[t].icon}${TD.ENEMY[t].name}`).join(' · ');
      return `<div class="gear"><b>${d.icon} 새 장비: ${d.name}</b> <span class="c">[${d.concept}]</span><br>${d.why}${vs ? `<br><small>🎯 특히 효과적: ${vs}</small>` : ''}<br><small>📍 배치 요령: ${d.tip}</small></div>`; }).join('');
    const only = st.n === 1 ? '<div class="gear"><b>🧱 돌무더기</b><br>' + TD.TOWER.wall.why + '<br><small>📍 ' + TD.TOWER.wall.tip + '</small></div>' : '';
    return (en ? `<div class="newen"><b>🆕 이번에 처음 만나는 적</b>: ${en}</div>` : '') + only + g;
  }
  function heroRow(n) {
    const own = TD.save.heroes(), cur = TD.save.heroPicked(); if (n < 6 || own.length < 2) return '';
    return `<div class="grp">🧙 함께 갈 영웅 <small>(1명)</small></div><div class="difrow">${own.map(k => { const d = TD.TOWER[k]; return `<button class="dif hpick${k === cur ? ' sel' : ''}" data-h="${k}" style="--c:#ffd54a"><b>${d.icon}</b><small>${d.name}<br>${d.concept}</small></button>`; }).join('')}</div>`;
  }
  /* 장비 칸 고르기: 벽·영웅 포함 8칸을 넘는 스테이지에서만 */
  const heroFor = n => (n >= 6 ? TD.save.heroPicked() : null);
  function loadRow(n) {
    const hero = heroFor(n), all = TD.towersFor(n), max = TD.SLOTS - (hero ? 1 : 0); if (all.length <= max) return '';
    const on = TD.loadout(n, !!hero, TD.save.loadFor(n)), st = TD.stage(n);
    const fly = st.pool.some(p => TD.ENEMY[p[0]].fly) && !on.some(k => ['fire', 'spear', 'crossbow'].includes(k));
    return `<div class="grp">🎒 장비 칸 <b>${on.length + (hero ? 1 : 0)}/${TD.SLOTS}</b> <small>(눌러서 넣고 빼요${hero ? `, ${TD.TOWER[hero].icon}영웅 1칸` : ''})</small></div>
      <div class="loadgrid">${all.map(k => { const d = TD.TOWER[k]; return `<button class="lpick${on.includes(k) ? ' sel' : ''}" data-l="${k}" ${k === 'wall' ? 'disabled' : ''}><b>${d.icon}</b><small>${d.name}</small></button>`; }).join('')}</div>
      <div class="row"><button class="btn sm" id="l-rec">추천 조합으로</button></div><div id="l-msg" class="newen-msg"></div>${fly ? '<div class="newen">⚠ 하늘을 나는 적이 와요. 불화살·투창·석궁 중 하나를 넣으세요.</div>' : ''}`;
  }
  function bindLoad(n) {
    const box = $('loadbox'), redraw = () => { box.innerHTML = loadRow(n); bindLoad(n); };
    box.querySelectorAll('.lpick').forEach(b => b.onclick = () => {
      const hero = heroFor(n), k = b.dataset.l; let on = TD.loadout(n, !!hero, TD.save.loadFor(n));
      if (on.includes(k)) on = on.filter(x => x !== k);
      else if (on.length + (hero ? 1 : 0) >= TD.SLOTS) { $('l-msg').textContent = '칸이 가득 찼어요. 먼저 하나를 빼세요.'; A.sfx('error'); return; }
      else on = on.concat(k);
      TD.save.setLoad(n, on); redraw();
    });
    if ($('l-rec')) $('l-rec').onclick = () => { TD.save.setLoad(n, null); redraw(); };
  }
  function brief(n) {
    const st = TD.stage(n); stageNo = n;
    const leaks = [...new Set(st.pool.map(p => p[0]).concat(st.boss ? [st.boss] : []))].filter(t => TD.ENEMY[t].leak > 1).map(t => `${TD.ENEMY[t].icon}${TD.ENEMY[t].name} −${TD.ENEMY[t].leak}`).join(', ');
    const goals = [`① 20웨이브를 끝까지 지키기`, `② 마을 에너지를 60% 이상 남기기`, `③ ${st.goal.txt}`];
    const dialog = st.intro.map(([who, t]) => `<div class="bub"><b>${who}</b> ${t}</div>`).join('');
    const dbtn = ['easy', 'normal', 'hard'].map(k => {
      const D = TD.DIFF[k], ok = TD.RELEASE.diffs.includes(k), r = TD.save.rec(n, k);
      return `<button class="dif${k === diff && ok ? ' sel' : ''}" data-d="${k}" ${ok ? '' : 'disabled'} style="--c:${D.color}"><b>${D.name}</b><small>${ok ? (r ? '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) : D.ko) : '준비 중'}</small></button>`;
    }).join('');
    openModal(`<h3>${st.boss ? '👑 ' : ''}${n}. ${st.name}</h3>${dialog}
      ${newGear(st)}
      ${n >= TD.ADAPT.stage ? '<div class="newen">🧠 <b>적은 적응해요</b> — 🔥열·🪨충격·🔱압력 중 한 가지만 쓰면, 6웨이브부터 땅 위 적이 그 공격을 거의 안 받아요. 두 가지 이상을 섞으세요.</div>' : ''}
      ${st.startHint ? `<div class="newen">💡 <b>시작 힌트</b> ${st.startHint}</div>` : ''}
      <div class="phys"><b>📘 오늘의 물리 — ${st.concept}</b><br>${st.card}</div>
      <div class="goals">${goals.join('<br>')}</div>
      <div class="energy">🏕️ <b>마을 에너지</b>: 적이 도착하면 줄어요(일반 적 1마리 −1${leaks ? ', ' + leaks : ''}). 0이 되면 패배!<br>도착해도 되는 일반 적 수: <b>Easy ${st.lives.easy}마리 · Normal ${st.lives.normal}마리 · Hard ${st.lives.hard}마리</b></div>
      ${heroRow(n)}<div id="loadbox">${loadRow(n)}</div><div class="difrow">${dbtn}</div>
      <div class="row"><button class="btn" id="b-cancel">닫기</button><button class="btn go" id="b-start">⚔ 시작</button></div>`);
    $('modal-card').querySelectorAll('.dif:not(.hpick)').forEach(b => b.onclick = () => { diff = b.dataset.d; $('modal-card').querySelectorAll('.dif:not(.hpick)').forEach(x => x.classList.toggle('sel', x === b)); });
    $('modal-card').querySelectorAll('.hpick').forEach(b => b.onclick = () => { TD.save.heroPick(b.dataset.h); $('loadbox').innerHTML = loadRow(n); bindLoad(n); $('modal-card').querySelectorAll('.hpick').forEach(x => x.classList.toggle('sel', x === b)); });
    bindLoad(n);
    $('b-cancel').onclick = closeModal; $('b-start').onclick = () => { if (getRun() && !confirm('이어하기 기록이 있어요. 새로 시작하면 그 기록이 사라져요. 시작할까요?')) return; closeModal(); start(n, diff); };
  }

  function resume(run) {
    const c = run.core; const placed = c.towers.find(t => TD.TOWER[t.type].hero); start(c.stage, c.diff, true, (placed && placed.type) || run.ui.hero || TD.save.heroPicked()); if (run.ui.load) { g.avail = run.ui.load; buildShop(); } used = run.ui.used || {}; snap = run.ui.snap || null; extraLife = run.ui.extraLife || 0; g.maxLives += extraLife; g.restore(c);
    prepT = run.ui.prepT || 0; auto = !!run.ui.auto; coachI = run.ui.coachI == null ? -1 : run.ui.coachI; wasRunning = g.running;
    coach(); setPause(true); refresh(); toast('이어하기: 일시정지 상태예요. 준비되면 계속하기를 누르세요.');
  }

  /* ================= 플레이 ================= */
  const shop = $('shop');
  /* 전투 스킬 단추(장착한 것만) */
  function buildSkills() {
    const el = $('skills'), eq = TD.save.battle().equip.filter(k => TD.BSKILL[k]); aim = null; el.innerHTML = ''; el.hidden = !eq.length && !TD.save.dia();
    eq.forEach(k => { const d = TD.BSKILL[k], b = document.createElement('button'); b.className = 'btn sk'; b.dataset.s = k; b.title = d.name + ' — ' + d.desc;
      b.onclick = () => { if (!g || g.over) return;
        if (d.target) { aim = aim === k ? null : k; if (aim) toast(`${d.icon} ${d.name}: 떨어뜨릴 곳을 눌러요 (다시 누르면 취소)`); updSkills(); return; }
        const m = g.useSkill(k); if (m) { toast(m); A.sfx('error'); } else A.sfx('upgrade'); updSkills(); };
      el.appendChild(b); });
    if (TD.save.dia()) { const b = document.createElement('button'); b.className = 'btn dia'; b.id = 'btn-dia'; b.title = '다이아로 쓰는 특수 기능'; b.textContent = '💠'; b.onclick = diaModal; el.appendChild(b); }
    updSkills();
  }
  /* ================= 다이아 특수 기능(한 판에 한 번씩) ================= */
  function diaModal() {
    if (!g || g.over) return; const was = paused, n = TD.save.dia(), cool = TD.save.battle().equip.some(k => g.cdSkill[k] > 0); setPause(true);
    openModal(`<h3>💠 특수 기능</h3><p>다이아 1개씩, 한 판에 한 번씩 써요. 가진 다이아: ${n}</p>
      <div class="row"><button class="btn" id="d-charge" ${used.recharge || !cool || !n ? 'disabled' : ''}>🔋 스킬 재장전${used.recharge ? ' (씀)' : ''}</button></div>
      <div class="row"><button class="btn" id="d-rewind" ${used.rewind || !snap || !n ? 'disabled' : ''}>⏪ 이번 웨이브 처음으로${used.rewind ? ' (씀)' : ''}</button></div>
      <div class="row"><button class="btn go" id="d-close">닫기</button></div>`);
    $('d-close').onclick = () => { closeModal(); setPause(was); };
    $('d-charge').onclick = () => { if (!TD.save.spendDia()) return; used.recharge = true; for (const k in g.cdSkill) g.cdSkill[k] = 0; A.sfx('upgrade'); closeModal(); setPause(was); updSkills(); saveRun(); };
    $('d-rewind').onclick = () => { closeModal(); rewind(); };
  }
  function rewind() {
    if (!snap || used.rewind || !TD.save.spendDia()) return;
    g.restore(JSON.parse(snap)); g.over = null; used.rewind = true; snap = null; prepT = PREP[diff] + TD.save.growth().prep; wasRunning = false; sel = null; selE = null; build = null; ghost = null; aim = null; undoUntil = 0; $('undo').disabled = true;
    setPause(true); $('btn-wave').textContent = waveLabel(); refresh(); updSkills(); saveRun(); A.sfx('upgrade'); toast('⏪ 웨이브 시작 전으로 돌아왔어요. 배치를 고친 뒤 계속하기를 누르세요.');
  }
  let skTxt = '';
  function updSkills() {
    if (!g) return; let key = ''; $('skills').querySelectorAll('.sk').forEach(b => { const k = b.dataset.s, d = TD.BSKILL[k], cd = Math.ceil(g.cdSkill[k] || 0), left = k === 'heal' ? d.uses - g.healUses : null;
      const t = `${d.icon} ${cd > 0 ? cd + '초' : d.name}${left != null ? ` ×${left}` : ''}`; key += t; if (b.textContent !== t) b.textContent = t; b.disabled = cd > 0 || left === 0; b.classList.toggle('sel', aim === k); });
  }
  function buildShop() {
    shop.innerHTML = '';
    ['wall', ...TD.TKEYS.filter(k => k !== 'wall')].filter(k => g.avail.includes(k)).forEach(k => {
      const d = TD.TOWER[k], b = document.createElement('button');
      b.dataset.k = k; b.innerHTML = `<span class="ic">${d.icon}</span>${d.name}<br>🪙${g.cost(k)}`;
      b.onclick = () => { A.sfx('click'); build = build === k ? null : k; sel = null; ghost = null; msg = ''; refresh(); };
      shop.appendChild(b);
    });
    shop.style.gridTemplateColumns = `repeat(${Math.min(8, g.avail.length)},1fr)`;
  }
  function start(n, d, resuming, hero) {
    heroId = resuming ? hero : TD.save.heroPicked();
    g = TD.create(n, d, TD.save.growth()); g.avail = TD.loadout(n, n >= 6 && !!heroId, TD.save.loadFor(n)); if (n >= 6 && heroId) g.avail.push(heroId); g.record = true; stageNo = n; diff = d; prepT = 45; wasRunning = false; selE = null; sellAsk = 0; undoUntil = 0; coachI = (!resuming && n === 1 && !TD.save.get().tutorial) ? 0 : -1; if (!resuming) clearRun(); build = sel = ghost = null; msg = ''; speed = 1; paused = false; setPause(false); acc = 0;
    used = {}; snap = null; extraLife = 0; let boost = null;
    if (!resuming) { boost = TD.save.useBoosts(); g.gold += boost.gold; extraLife = boost.life; g.maxLives += boost.life; g.lives += boost.life; }
    cv.width = g.COLS * C; cv.height = g.ROWS * C; cv.style.setProperty('--ar', g.COLS + '/' + g.ROWS);
    $('hud-name').innerHTML = `${n}. ${g.stage.name} <small>${TD.DIFF[d].name}</small>`;
    $('btn-speed').textContent = '⏩ ×1'; $('stagebox').classList.remove('zoom'); $('btn-zoom').textContent = '🔍';
    hLives = g.lives; hf = null; maze = null; tipQ = null; coachCells = null; tipWave = 0; $('helper').hidden = true; hLastAuto = performance.now(); buildShop(); buildSkills(); show('scr-play'); fit(); coach(); if (boost && boost.names.length) toast(`🛒 ${boost.names.join(' · ')} 사용!`); if (g.stage.startHint && !resuming) helperShow({ id: 'start' + n, text: g.stage.startHint, focus: { shop: g.avail.includes('spear') ? 'spear' : null } }, true); refresh(); last = performance.now();
  }

  function cellOf(ev) {
    const r = cv.getBoundingClientRect();
    return [Math.floor((ev.clientX - r.left) / r.width * g.COLS), Math.floor((ev.clientY - r.top) / r.height * g.ROWS)];
  }
  cv.addEventListener('pointerdown', ev => {
    if (!g || g.over) return;
    if (aim) { const r0 = cv.getBoundingClientRect(), k = aim; const m = g.useSkill(k, (ev.clientX - r0.left) / r0.width * cv.width, (ev.clientY - r0.top) / r0.height * cv.height); if (m) { toast(m); A.sfx('error'); } else { A.sfx('upgrade'); aim = null; } updSkills(); return; }
    const [cx, cy] = cellOf(ev), t = g.towerAt(cx, cy);
    sellAsk = 0;
    if (!build && !t) {                                   // 적을 눌러 정보 보기
      const r = cv.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * cv.width, py = (ev.clientY - r.top) / r.height * cv.height;
      let best = null, bd = 28; for (const e of g.enemies) { const d = Math.hypot(e.x - px, e.y - py - (e.def.fly ? -8 : 0)); if (d < bd) { bd = d; best = e; } }
      if (best) { selE = best; sel = null; A.sfx('click'); refresh(); return; }
    }
    selE = null;
    if (build) {
      if (t) { build = null; sel = t; ghost = null; }
      else if (ghost && ghost[0] === cx && ghost[1] === cy) {
        const why = g.canPlace(build, cx, cy);
        if (why) { msg = why; A.sfx('error'); } else { A.sfx('place'); sel = g.place(build, cx, cy); offerUndo('설치'); ghost = null; if (build !== 'wall' && g.gold < TD.TOWER[build].cost) build = null; msg = ''; }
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
    if (selE && selE.alive && g.enemies.includes(selE)) {
      const d = selE.def, pct = Math.max(0, Math.round(selE.hp / selE.maxhp * 100));
      const tips = [d.fly && '✈ 공중: 땅 함정·투석기·통나무 안 통함, 불화살·투창은 통함', d.armor < 1 && `🛡 갑옷: 직접 피해 ${Math.round(d.armor * 100)}%만 통과(투창은 더 잘 뚫음)`, d.heat > 1 && '🔥 열에 약함', d.heat < 0.5 && '🧊 열 거의 면역', d.mass >= 6 && '⚖ 매우 무거워 밀기 어려움', d.mass <= 1 && !d.fly && '🪶 가벼워 잘 밀림'].filter(Boolean);
      el.innerHTML = `<b>${d.icon} ${d.name}</b> ${d.boss ? '<span class="c">【보스】</span>' : ''} 체력 ${pct}% · 속도 ${d.speed} · 질량 ${d.mass}<br><b style="color:#ff9a8a">도착하면 마을 에너지 −${d.leak}</b><br>${d.note}<br>${tips.map(x => '• ' + x).join('<br>')}`;
      acts.append(btn('닫기', () => { selE = null; refresh(); }));
    } else if (sel && g.towers.includes(sel)) {
      const d = TD.TOWER[sel.type], lvName = sel.lv === 3 ? ' · ' + d[sel.branch].label.split(' (')[0] : '';
      el.innerHTML = `<b>${d.icon} ${d.name}</b> ${d.up2 ? sel.lv + '단계' + lvName : ''} <span class="c">[${d.concept}]</span>${kindTag(sel.type)}<br>${d.desc}<br><span class="c">🎯 ${d.vs.length ? d.vs.map(t => TD.ENEMY[t].icon + TD.ENEMY[t].name).join(' · ') : sel.type === 'forge' ? '옆 포탑 강화' : '길 만들기'}</span> <span class="c">📍 ${d.tip}</span>`;
      if (d.up2 && sel.lv < 3) {
        const c = TD.upCost(sel), why = g.canUpgrade(sel), no = !!why;
        if (why && why.startsWith('🔒')) acts.append(btn(why, () => {}, true));
        else if (sel.lv === 1) acts.append(btn(`⬆ 강화 🪙${c}<br><small>${d.up2.label}</small>`, () => { A.sfx('upgrade'); g.upgrade(sel); offerUndo('강화'); refresh(); }, no));
        else ['a', 'b'].forEach(k => acts.append(btn(`⬆ ${d[k].label.split(' (')[0]} 🪙${c}<br><small>${d[k].label.replace(/^.*?\(/, '(')}</small>`, () => { A.sfx('upgrade'); g.upgrade(sel, k); offerUndo('강화'); refresh(); }, no)));
      }
      const rf = Math.round(sel.spent * 0.7);
      acts.append(btn(sellAsk ? `⚠ 정말 팔까요? 🪙${rf} (한 번 더)` : `💰 팔기 🪙${rf}`, () => {
        if (!sellAsk) { sellAsk = 1; clearTimeout(info.h); info.h = setTimeout(() => { sellAsk = 0; if (g) info(); }, 3500); info(); return; }
        sellAsk = 0; A.sfx('sell'); g.sell(sel); sel = null; offerUndo('팔기'); refresh();
      }));
    } else if (build) {
      const d = TD.TOWER[build];
      el.innerHTML = `<b>${d.icon} ${d.name}</b> 🪙${g.cost(build)} <span class="c">[${d.concept}]</span>${kindTag(build)}<br>${d.desc}<br>` +
        `<span class="c">📍 ${d.tip}</span><br>` +
        (ghost ? (msg ? `<b style="color:#ff9a8a">${msg}</b>` : '같은 칸을 한 번 더 누르면 설치해요.') : '빈 칸을 눌러 위치를 보세요. 점선이 지금 적이 가는 길이에요.');
    } else {
      const nx = Math.min(g.wave + 1, TD.WAVE_N), types = [...new Set(g.waveInfo(nx).map(x => x[0]))];
      el.innerHTML = adaptLine() + `<b>길 길이 ${g.routeLen()}칸</b> <span class="c">(길수록 오래 쏠 수 있어요)</span><br><b>${g.running ? '지금' : '다음'} 웨이브 ${g.running ? g.wave : nx}</b> ${waveText(g.running ? g.wave : nx)}<br>` +
        (g.running ? '' : '<span class="c">🧹 정리 시간: 지금 설치·강화·팔기를 해 두세요. 일찍 시작하면 보너스 🪙가 있어요.</span><br>') + types.slice(0, 3).map(t => `${TD.ENEMY[t].icon} <b>${TD.ENEMY[t].name}</b> — ${TD.ENEMY[t].note}`).join('<br>');
    }
  }
  /* 적응: 알림 문구와 지금 상태 */
  function adaptNote() {
    const n = g.notice; if (!n) return ''; const k = TD.ADAPT.kind[n.kind];
    if (n.level === 0) return `⚠ 적이 ${k.name} 공격에 익숙해지고 있어요. 다른 종류를 섞지 않으면 6웨이브부터 ${k.gear}을(를) 써요!`;
    if (n.level < 0) return `✅ ${k.name} 공격에 대한 적응이 풀렸어요.`;
    return `${k.icon} 적이 ${k.gear}(으)로 적응! ${k.name} 피해가 ${Math.round(TD.ADAPT.levels[n.level] * 100)}%만 들어가요. ${k.why}. 다른 종류를 섞으세요.`;
  }
  const adapted = () => Object.keys(TD.ADAPT.kind).filter(k => g.res[k]);
  function adaptLine() {
    const on = adapted();
    if (on.length) return on.map(k => { const d = TD.ADAPT.kind[k]; return `<b style="color:#ff9a8a">${d.icon} 적 적응: ${d.gear} — ${d.name} 피해 ${Math.round(TD.ADAPT.levels[g.res[k]] * 100)}%</b> <span class="c">(하늘 적 제외)</span><br>`; }).join('');
    if (stageNo >= TD.ADAPT.stage && g.wave >= TD.ADAPT.warn && g.share > TD.ADAPT.share) return `<b style="color:#ff9a8a">⚠ ${TD.ADAPT.kind[g.topKind].name} 공격에 치우쳤어요. 섞지 않으면 적이 적응해요.</b><br>`;
    return '';
  }
  const kindTag = t => (TD.KIND[t] ? ` <span class="c">공격: ${TD.KNAME[TD.KIND[t]]}</span>` : '');
  function waveLabel() {
    if (g.running) return `🌊 웨이브 ${g.wave} 진행 중`;
    if (g.wave >= TD.WAVE_N) return '마지막 웨이브';
    return `▶ 웨이브 ${g.wave + 1} 시작` + adapted().map(k => ' ' + TD.ADAPT.kind[k].icon).join('') + (prepT > 0 ? ` ⏱${Math.ceil(prepT)}` : '');
  }
  /* ----- 도우미 불쇠 ----- */
  function helperShow(a, manual) {
    const el = $('helper'); hf = a.focus || null; hUntil = performance.now() + (manual ? 14000 : 10000); hSeen[a.id] = performance.now();
    el.innerHTML = `<span class="av">🧙</span><span class="tx"><b>불쇠</b> ${a.text}</span><button class="x" aria-label="닫기">✕</button>`; el.hidden = false;
    el.querySelector('.x').onclick = helperHide; A.sfx('click');
    shop.querySelectorAll('button').forEach(b => b.classList.toggle('pulse', !!(hf && hf.shop && b.dataset.k === hf.shop)));
  }
  function helperHide() { $('helper').hidden = true; hf = null; shop.querySelectorAll('.pulse').forEach(b => { if (coachI < 0 || coachI >= COACH.length) b.classList.remove('pulse'); }); }
  function hint() {
    if (!g || g.over) return; const list = TD.advice(g);
    if (list.length) { const a = list[0]; helperShow(Object.assign({}, a), true); }
    else helperShow({ id: 'tip', text: '💡 ' + TD.TIPS[Math.floor(Math.random() * TD.TIPS.length)] }, true);
  }
  function helperTick(now) {
    if (!$('helper').hidden && now > hUntil) helperHide();
    if (!helperOn || TD.save.get().tutorial || coachI >= 0 && coachI < COACH.length) return;   // 처음 가이드를 마친 뒤에는 도우미가 먼저 말하지 않고, 💡을 눌렀을 때만 알려 줘요
    if (g.lives < hLives && !g.over) { hLives = g.lives; if (now - hLastAuto > 6000 && g.running) { hLastAuto = now; helperShow({ id: 'leak', text: '🏕️ 적이 도착했어요! 도착한 길목(🏕️ 근처)에 포탑이나 🛝함정을 더하면 막을 수 있어요.', focus: { cell: null } }); } }
    hLives = g.lives;
    if (!$('helper').hidden || paused || now - hLastAuto < 25000) return;
    const cand = TD.advice(g).filter(a => (!hSeen[a.id] || now - hSeen[a.id] > 120000) && (!g.running || a.prio >= 80));
    if (cand.length) { hLastAuto = now; helperShow(cand[0], false); }
  }
  function offerUndo(what) { undoUntil = performance.now() + 8000; const b = $('undo'); b.title = `${what} 되돌리기`; b.disabled = false; }
  $('undo').onclick = () => { if (!g || performance.now() > undoUntil) return; const m = g.undo(); $('undo').disabled = true; sel = null; ghost = null; if (m) { A.sfx('click'); toast(m); } refresh(); };
  const wallCells = () => { const m = TD.mazeExample(stageNo, 'wide'), first = m.cells.filter(c => c[0] === m.cells[0][0]); return first.slice(0, 5); };
  const fireCell = () => { const sp = TD.bestSpot(g, 'fire'); return sp ? [sp] : null; };
  const COACH = [
    { t: '🕳️(출발)에서 🏕️(마을)까지 짐승이 걸어와요. 점선이 지금 가는 길이에요. 적이 도착하면 마을 에너지(위쪽 🏕️ 바)가 줄고, 0이 되면 져요.', ok: true },
    { t: '🧱 돌무더기를 고르고, 반짝이는 칸을 하나씩 두 번 눌러 쌓아 보세요(첫 줄 4칸). 이렇게 한 줄로 쌓으면 적이 빙 돌아서 길이 길어져요. 길이 길수록 포탑이 오래 쏴요!', until: () => g.stats.walls >= 4, pulse: 'wall', cells: wallCells },
    { t: '🔥 불화살을 골라 반짝이는 칸에 설치해요. 길이 사거리 원 안에 가장 길게 들어오는 자리예요. 사거리 안을 지나는 적만 맞아요.', until: () => (g.stats.built.fire || 0) >= 1, pulse: 'fire', cells: fireCell },
    { t: '▶ 이제 첫 웨이브를 시작해요! 아래 주황 단추를 눌러요.', until: () => g.wave >= 1, pulse: 'wave' },
    { t: '웨이브가 진행 중이에요. 적을 직접 눌러 보세요. 약점과 도착했을 때 에너지 피해가 보여요.', until: () => !!selE || !g.running, ok: true },
    { t: '웨이브가 끝나면 정리 시간이에요! 모은 🪙로 새 포탑을 더 세우거나 벽으로 길을 더 꼬아 보세요. 앞으로 웨이브가 지날 때마다 새 기능을 하나씩 알려 드릴게요.', ok: true, last: true },
  ];
  /* 웨이브가 지나가며 하나씩 알려 주는 기능 소개 */
  const FEATURES = [
    { id: 'speed', cond: (c, p) => c >= 1, pulse: ['btn-speed', 'btn-auto'], t: '⏩ <b>배속</b>: 누를 때마다 ×1 → ×2 → ×3. 적이 오기까지 기다릴 때 빠르게 돌려요. 🔁 <b>자동</b>: 켜면 준비 시간이 끝나면 다음 웨이브를 알아서 시작해요(꺼 두면 직접 눌러요).' },
    { id: 'upgrade', cond: (c, p) => p >= 2, t: '🔓 <b>강화가 열렸어요!</b> 설치한 포탑을 눌러 ⬆ 강화해요. 지금은 2단계까지예요. 초록 ⬆ 표시가 뜨는 포탑이 강화할 수 있는 포탑이에요. 어떤 포탑을 강화할지는 <b>많이 쏜 포탑</b>(도우미가 알려 줘요)이나 <b>적이 가장 많이 지나가는 길목</b>의 포탑이 좋아요. 팔면 70%를 돌려받아요.' },
    { id: 'undo', cond: (c, p) => c >= 3, pulse: ['btn-pause'], t: '↩ <b>되돌리기</b>: 설치·강화·팔기를 하면 8초 동안 ↩ 단추가 노랗게 켜져요. ⏸ <b>일시정지</b> 중에도 설치와 강화를 할 수 있어서, 천천히 생각하며 배치해도 돼요.' },
    { id: 'helper', cond: (c, p) => c >= 4, pulse: ['btn-hint'], t: '💡 <b>도우미</b>: 막히면 💡 단추를 눌러요. 다음 웨이브에 맞는 포탑, 강화할 포탑, 설치하기 좋은 칸을 알려 드려요.' },
    { id: 'maze', cond: (c, p) => c >= 5, pulse: ['btn-maze'], t: '🌀 <b>빙글빙글 미로</b>: 벽 기둥을 번갈아 위·아래를 비워 두면 적이 S자로 빙글빙글 돌아가서 길이 훨씬 길어져요. 📐 <b>미로</b> 단추를 눌러 예시를 지도 위에서 보세요.', action: () => showMaze('wide') },
    { id: 'branch', cond: (c, p) => p >= 25, t: '🔓 <b>3단계 강화(갈림길)가 열렸어요!</b> 2단계 포탑을 눌러 강화하면 <b>두 갈래 중 하나</b>를 골라요. 예: 투석기는 "확산탄(범위)"과 "정밀 투석(사거리·피해)". 다음 웨이브의 적에 맞는 쪽을 고르세요. 한 번 고르면 되돌리기 8초 안에만 취소할 수 있어요.' },
  ];
  function nextFeature() {
    const seen = TD.save.get().tips || {}, c = g.cleared(), p = g.progress(), f = FEATURES.find(x => !seen[x.id] && x.cond(c, p));
    return f || null;
  }
  function coach() {
    const el = $('coach'); coachCells = null;
    shop.querySelectorAll('.pulse').forEach(x => x.classList.remove('pulse')); document.querySelectorAll('#scr-play .btn.pulse').forEach(x => x.classList.remove('pulse'));
    if (tipQ) {                                                      // 기능 소개 한 장
      el.hidden = false; el.innerHTML = `<span>${tipQ.t}</span> <button class="btn sm go" id="coach-ok">알겠어요</button> <button class="btn sm" id="coach-skip">소개 끄기</button>`;
      (tipQ.pulse || []).forEach(id => $(id).classList.add('pulse'));
      $('coach-ok').onclick = () => { const t = tipQ; tipQ = null; const s = TD.save.get(); (s.tips = s.tips || {})[t.id] = true; TD.save.flush(); coach(); if (t.action) t.action(); };
      $('coach-skip').onclick = () => { const s = TD.save.get(); s.tips = {}; FEATURES.forEach(f => { s.tips[f.id] = true; }); TD.save.flush(); tipQ = null; coach(); };
      return;
    }
    if (coachI < 0 || coachI >= COACH.length) { el.hidden = true; return; }
    const s = COACH[coachI]; el.hidden = false;
    el.innerHTML = `<span>${s.t}</span> ${s.ok ? '<button class="btn sm go" id="coach-ok">확인</button>' : ''} <button class="btn sm" id="coach-skip">가이드 건너뛰기</button>`;
    shop.querySelectorAll('button').forEach(b => b.classList.toggle('pulse', b.dataset.k === s.pulse)); $('btn-wave').classList.toggle('pulse', s.pulse === 'wave');
    if (s.cells) coachCells = s.cells();
    if ($('coach-ok')) $('coach-ok').onclick = () => coachNext();
    $('coach-skip').onclick = () => { coachI = COACH.length; TD.save.get().tutorial = true; TD.save.flush(); coach(); };
  }
  function coachNext() { coachI++; if (coachI >= COACH.length) { TD.save.get().tutorial = true; TD.save.flush(); } coach(); }
  function coachTick() {
    if (tipQ) return;
    if (coachI >= 0 && coachI < COACH.length) { const s = COACH[coachI]; if (s.until && s.until()) coachNext(); return; }
    if (!g.running && !g.over && g.wave >= 1 && !paused && tipWave !== g.wave) { tipWave = g.wave; const f = nextFeature(); if (f) { tipQ = f; coach(); } }
  }
  /* 미로 예시 보기 */
  function showMaze(kind) {
    maze = TD.mazeExample(stageNo, kind); hf = null; build = sel = selE = ghost = null;
    const el = $('info'), acts = $('acts'); acts.innerHTML = '';
    el.innerHTML = `<b>🌀 빙글빙글 미로 예시 (${kind === 'tight' ? '촘촘한' : '넓은'} S자)</b><br>반투명 벽이 예시 위치예요. 벽 기둥마다 <b>위·아래를 번갈아 비워</b> 두면 적이 지그재그로 돌아가요. 지금 길 <b>${g.routeLen()}칸</b> → 예시대로면 <b>${maze.len}칸</b>.<br><span class="c">${kind === 'tight' ? '기둥 간격이 2칸이라 길이 가장 길지만 포탑은 벽 기둥 사이에 끼워 넣어야 해요.' : '기둥 간격이 3칸이라 두 줄 사이 빈 칸에 포탑을 놓을 수 있어요.'} 포탑도 벽이니 기둥 자리에 섞어 놓아도 돼요. 단, 길을 완전히 막으면 안 돼요!</span>`;
    acts.append(btn(kind === 'tight' ? '넓은 S자 보기' : '촘촘한 S자 보기', () => showMaze(kind === 'tight' ? 'wide' : 'tight')), btn('닫기', () => { maze = null; refresh(); }));
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, Math.max(3200, t.length * 100)); }
  function setPause(p) { paused = p; $('pausemask').hidden = !p; $('btn-pause').textContent = p ? '▶' : '⏸'; if (!p) last = performance.now(); }
  function startWaveNow() {
    if (!g || g.running || g.over || g.wave >= TD.WAVE_N) return;
    const before = JSON.stringify(g.serialize());
    if (g.wave > 0 && prepT > 3) { const b = Math.min(10, Math.floor(prepT * 0.4)); if (b > 0) { g.gold += b; toast(`일찍 시작! 보너스 +🪙${b}`); } }
    if (g.startWave()) { snap = before; wasRunning = true; build = null; ghost = null; setPause(false); refresh(); }
  }
  let wasRunning = false;
  function refresh() {
    if (!g) return;
    $('s-life').textContent = g.lives + '/' + g.maxLives; $('life-bar').style.width = Math.max(0, g.lives / g.maxLives * 100) + '%'; $('s-gold').textContent = g.gold; $('s-wave').textContent = g.wave; $('s-max').textContent = TD.WAVE_N;
    shop.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', b.dataset.k === build); b.classList.toggle('no', g.gold < g.cost(b.dataset.k)); });
    const bw = $('btn-wave'); bw.disabled = g.running || !!g.over || g.wave >= TD.WAVE_N;
    bw.textContent = waveLabel();
    $('btn-auto').textContent = auto ? '🔁 자동 켜짐' : '🔁 자동 꺼짐';
    info(); if (g.over && !$('modal').dataset.done) result();
  }

  /* ================= 상점 ================= */
  function shopModal() {
    const w = TD.save.get().wallet, B = TD.save.shop(), ic = { gold: '🪙', gem: '💎' }; let use = '', gear = '';
    TD.SKEYS.forEach(k => { const d = TD.SHOP[k], own = !!B.gear[k], on = B.on.includes(k), poor = w[d.cur] < d.cost;
      const row = `<div class="grow"><div><b>${d.icon} ${d.name}</b>${d.kind === 'use' ? ` <small>보유 ${B.stock[k] || 0}</small>` : ''}<br><small>${d.desc}</small></div>` +
        (own ? `<button class="btn sm" data-gear="${k}">${on ? '장착 ✔' : '장착'}</button>` : `<button class="btn sm" data-buy="${k}" ${poor ? 'disabled' : ''}>${ic[d.cur]}${d.cost}</button>`) + '</div>';
      if (d.kind === 'use') use += row; else gear += row; });
    openModal(`<h3>🛒 상점</h3><div class="xpbar">🪙 <b>${w.gold}</b> · 💎 <b>${w.gem}</b> · 💠 <b>${w.dia}</b></div>
      <div class="grp">🎒 소모품 <small>(다음 판을 시작할 때 종류마다 1개씩 자동 사용)</small></div>${use}
      <div class="grp">🛠 장비 <small>(${TD.GSLOTS}칸까지 장착)</small></div>${gear}
      <div class="phys">💠 다이아는 별 3개를 처음 받거나 보스를 처음 깨면 얻어요. 전투 중 💠 단추에서 <b>스킬 재장전</b>·<b>웨이브 되돌리기</b>에 써요.</div>
      <div class="row"><button class="btn go" id="s-close">닫기</button></div>`);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-buy],[data-gear],#s-close'); if (!t) return;
    if (t.id === 's-close') { closeModal(); renderSelect(); return; }
    if (t.dataset.buy) { if (!TD.save.buy(t.dataset.buy)) return; } else TD.save.gearToggle(t.dataset.gear);
    A.sfx('upgrade'); shopModal();
  });
  /* ================= 마을 성장(스킬 트리·포탑 숙련) ================= */
  function growModal() {
    const v = TD.save.get(), P = v.player, need = TD.xpNeed(P.lv), pct = Math.round(P.xp / need * 100);
    let br = '', rows = '';
    TD.SKILLS.forEach(s => { const k = P.sk[s.id] || 0;
      if (s.br !== br) { br = s.br; rows += `<div class="grp">${br}</div>`; }
      rows += `<div class="grow"><div><b>${s.name}</b> <span class="pips">${'●'.repeat(k)}${'○'.repeat(TD.SKILL_MAX - k)}</span><br><small>${s.desc}</small></div><button class="btn sm" data-sk="${s.id}" ${P.sp < 1 || k >= TD.SKILL_MAX ? 'disabled' : ''}>＋</button></div>`; });
    let hs = ''; TD.HEROES.forEach(k => { const d = TD.TOWER[k], own = TD.save.hero(k), on = TD.save.heroPicked() === k, c = TD.HERO_GEM[k];
      hs += `<div class="grow"><div><b>${d.icon} ${d.name}</b> <small>[${d.concept}] · 설치 🪙${d.cost}</small><br><small>${TD.TOWER[k].why.replace(/^영웅 \S+?(은|는|의) /, '')}</small></div><button class="btn sm" data-hero="${k}" ${!own && (!c || v.wallet.gem < c) ? 'disabled' : ''}>${own ? (on ? '동행 ✔' : '동행') : c ? '💎' + c : 'S5 클리어'}</button></div>`; });
    const B = TD.save.battle(); let bs = '';
    TD.BKEYS.forEach(k => { const d = TD.BSKILL[k], own = !!B.owned[k], on = B.equip.includes(k);
      bs += `<div class="grow"><div><b>${d.icon} ${d.name}</b> <small>[${d.concept}] · 쿨 ${d.cd}초</small><br><small>${d.desc}</small></div><button class="btn sm" data-bk="${k}" ${!own && v.wallet.gem < d.cost ? 'disabled' : ''}>${own ? (on ? '장착 ✔' : '장착') : '💎' + d.cost}</button></div>`; });
    let ms = '';
    TD.MASTERY.forEach(t => { const d = TD.TOWER[t], l = v.mastery[t] || 0, c = TD.masteryCost(l);
      ms += `<div class="grow"><div><b>${d.icon} ${d.name}</b> <span class="pips">${'●'.repeat(l)}${'○'.repeat(TD.MASTERY_MAX - l)}</span><br><small>숙련 ${l}단계 · 피해 +${l * 3}%</small></div><button class="btn sm" data-ms="${t}" ${l >= TD.MASTERY_MAX || v.wallet.gold < c ? 'disabled' : ''}>${l >= TD.MASTERY_MAX ? '최대' : '🪙' + c}</button></div>`; });
    openModal(`<h3>🏛 마을 성장</h3>
      <div class="xpbar"><b>레벨 ${P.lv}</b> <span class="ebar" style="width:120px"><i style="width:${pct}%"></i></span> <small>${P.xp}/${need}</small> · 스킬 포인트 <b>${P.sp}</b> · 🪙 ${v.wallet.gold}</div>
      <div class="phys">스테이지를 깰 때마다 경험치가 쌓여요. 레벨이 오르면 스킬 포인트 1개! 성장은 <b>조금 편하게</b> 해 주는 덤이에요(성장 없이도 깰 수 있게 맞춰져 있어요).</div>
      ${rows}<div class="grp">🧙 영웅 <small>(스테이지 6부터, 한 판에 1명 · 💎 ${v.wallet.gem})</small></div>${hs}<div class="grp">🎓 학자의 기술 <small>(전투 중 쓰는 스킬 · 💎로 얻고 ${TD.BSLOTS}칸에 장착 · 💎 ${v.wallet.gem})</small></div>${bs}<div class="grp">⚒ 포탑 숙련 <small>(금화로 올려요)</small></div>${ms}
      <div class="row"><button class="btn" id="g-reset">스킬 초기화(무료)</button><button class="btn go" id="g-close">닫기</button></div>`);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-sk],[data-ms],[data-bk],[data-hero],#g-reset,#g-close'); if (!t) return;
    if (t.id === 'g-close') { closeModal(); renderSelect(); return; }
    if (t.id === 'g-reset') TD.save.skillReset();
    else if (t.dataset.sk) { if (!TD.save.skillUp(t.dataset.sk)) return; A.sfx('upgrade'); }
    else if (t.dataset.hero) { const k = t.dataset.hero; if (TD.save.hero(k)) TD.save.heroPick(k); else if (!TD.save.heroBuy(k)) return; A.sfx('upgrade'); }
    else if (t.dataset.bk) { const k = t.dataset.bk; if (TD.save.battle().owned[k]) TD.save.skillEquip(k); else if (!TD.save.skillBuy(k)) return; A.sfx('upgrade'); }
    else if (t.dataset.ms) { if (!TD.save.masteryUp(t.dataset.ms)) return; A.sfx('upgrade'); }
    growModal();
  });
  /* ================= 결과 ================= */
  function result() {
    $('modal').dataset.done = '1';
    const win = g.over === 'win', st = g.stage;
    if (win) {
      const r = TD.save.win(stageNo, diff, g), outro = st.outro.map(([who, t]) => `<div class="bub"><b>${who}</b> ${t}</div>`).join('');
      const next = stageNo < TD.RELEASE.stages && TD.stage(stageNo + 1);
      openModal(`<h3>🎉 마을을 지켰어요!</h3><div class="big">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
        <div class="goals">① 클리어 ✔<br>${g.lives >= Math.ceil(g.maxLives * 0.6) ? '② 목숨 60% 이상 ✔' : '② 목숨 60% 이상 ✘'}<br>${g.goalMet() ? '③ ' + st.goal.txt + ' ✔' : '③ ' + st.goal.txt + ' ✘'}</div>
        <div class="rew">✨ 경험치 +${r.xp}${r.lvUp ? ` · <b>레벨 업!</b> 스킬 포인트 +${r.lvUp} (🏛 마을 성장에서 써요)` : ''}</div>${r.newHero ? '<div class="newen">🪞 <b>영웅 합류!</b> 아르키메데스가 문 너머에서 건너왔어요. 스테이지 6부터 지도에 세울 수 있어요(영웅은 맵에 1명, 🪙160).</div>' : ''}<div class="rew">보상 🪙 ${r.gold} · 💎 ${r.gem}${r.dia ? ' · 💠 ' + r.dia : ''}${r.first ? ' <small>(첫 클리어 보너스 포함)</small>' : ''}</div>${outro}
        <div class="row"><button class="btn" id="r-again">다시 하기</button><button class="btn" id="r-menu">스테이지 선택</button>${next ? '<button class="btn go" id="r-next">다음 스테이지 ▶</button>' : ''}</div>`);
      if (next) $('r-next').onclick = () => { closeModal(); delete $('modal').dataset.done; curEra = TD.ERAS.find(e => stageNo + 1 >= e.from && stageNo + 1 <= e.to).id; renderSelect(); show('scr-select'); brief(stageNo + 1); };
    } else {
      openModal(`<h3>💥 마을이 무너졌어요</h3><p>${g.wave}웨이브에서 막혔어요. 적 설명을 읽고 약점에 맞는 포탑을 섞어 보세요. 벽으로 길을 더 길게 꼬는 것도 좋아요.</p>
        ${snap && !used.rewind && TD.save.dia() ? '<div class="row"><button class="btn go" id="r-rewind">💠 1 — 마지막 웨이브 다시 하기</button></div>' : ''}<div class="row"><button class="btn go" id="r-again">다시 하기</button><button class="btn" id="r-menu">스테이지 선택</button></div>`);
      if ($('r-rewind')) $('r-rewind').onclick = () => { closeModal(); delete $('modal').dataset.done; rewind(); };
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
  $('btn-zoom').onclick = () => { const z = $('stagebox').classList.toggle('zoom'); $('btn-zoom').textContent = z ? '🔎' : '🔍'; fit(); };
  $('btn-quit').onclick = () => { if (g && !g.over) saveRun(); g = null; renderSelect(); show('scr-select'); };
  const audioBtns = () => { ['bgm', 'sfx'].forEach(k => document.querySelectorAll('.a-' + k).forEach(b => { b.textContent = (k === 'bgm' ? '🎵' : '🔊') + (A.set[k] ? '' : '✕'); b.classList.toggle('off', !A.set[k]); })); };
  document.querySelectorAll('.a-bgm').forEach(b => b.onclick = () => { A.init(); A.toggle('bgm'); audioBtns(); });
  document.querySelectorAll('.a-sfx').forEach(b => b.onclick = () => { A.init(); A.toggle('sfx'); A.sfx('click'); audioBtns(); });
  audioBtns();
  $('btn-hint').onclick = hint;
  $('btn-maze').onclick = () => { if (maze) { maze = null; refresh(); } else showMaze('wide'); };
  $('btn-help').onclick = () => openModal(`<h3>📖 이렇게 해요</h3>
    <p>짐승들은 <b>출발 칸(🕳️)에서 도착 칸(🏕️)</b>까지 막히지 않은 가장 짧은 길로 와요. 도착하면 ❤️가 줄어요.</p>
    <p><b>🧱 돌무더기</b>와 포탑은 모두 벽이에요. 벽으로 길을 꼬불꼬불 만들면 적이 오래 걸어서 포탑이 더 오래 쏴요. 길을 완전히 막는 곳에는 지을 수 없어요. 점선이 지금 가는 길이에요.</p>
    <p>포탑을 고르고 칸을 누르면 사거리가 보여요. <b>같은 칸을 한 번 더</b> 누르면 설치돼요. 설치한 포탑을 누르면 강화·팔기를 해요. 강화는 게임이 진행되면 열려요(2단계는 첫 스테이지 2웨이브 뒤, 3단계 갈림길은 스테이지 2의 5웨이브 뒤).</p>
    <p>적마다 <b>무게·갑옷·열·날개</b>가 달라요. 설명을 읽고 약점에 맞는 포탑을 섞어요. 🔁 자동은 다음 웨이브를 알아서 시작해요.</p>
    <p>🧙 <b>도우미 불쇠</b>가 상황을 보고 힌트를 줘요. 💡 단추를 누르면 지금 가장 좋은 조언을 바로 들을 수 있어요.</p>
    <div class="row"><button class="btn" id="h-toggle">🧙 도우미 ${helperOn ? '끄기' : '켜기'}</button><button class="btn go" id="h-ok">알겠어요</button></div>`);
  document.addEventListener('click', e => { if (e.target.id === 'h-ok') closeModal(); if (e.target.id === 'h-toggle') { helperOn = !helperOn; try { localStorage.setItem('vd.td.helper', helperOn ? '1' : '0'); } catch (x) {} if (!helperOn) helperHide(); e.target.textContent = '🧙 도우미 ' + (helperOn ? '끄기' : '켜기'); } });
  $('modal').onclick = e => { if (e.target.id === 'modal' && !g?.over) closeModal(); };

  /* ================= 그리기 ================= */
  function draw() {
    const W = g.COLS * C, H = g.ROWS * C; ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let y = 0; y < g.ROWS; y++) for (let x = 0; x < g.COLS; x++) {
      const ch = g.rows[y][x];
      ctx.fillStyle = ch === 'W' ? '#3f7fb5' : ch === 'm' ? (g.stage.sand ? '#d9bd74' : '#8a6a3c') : g.stage.sand ? ((x + y) & 1 ? '#a99a5e' : '#b2a266') : (x + y) & 1 ? '#6f9a52' : '#76a259'; ctx.fillRect(x * C, y * C, C, C);
      if (ch === '#') { ctx.fillStyle = '#7b7b78'; ctx.fillRect(x * C + 2, y * C + 2, C - 4, C - 4); ctx.font = '24px serif'; ctx.fillText('⛰️', x * C + 20, y * C + 21); }
      else if (ch === 'W') { ctx.fillStyle = '#ffffff55'; ctx.fillRect(x * C + 6, y * C + 14, 14, 3); ctx.fillRect(x * C + 18, y * C + 26, 14, 3); }
      else if (ch === 'm') { ctx.fillStyle = g.stage.sand ? '#b8964e' : '#6b4f2a'; ctx.fillRect(x * C + 8, y * C + 10, 8, 5); ctx.fillRect(x * C + 22, y * C + 24, 9, 5); }
    }
    ctx.strokeStyle = '#f3e6a8aa'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]);
    for (const rt of g.routes()) { ctx.beginPath(); rt.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
    const hurtT = g.fx.some(f => f.k === 'leak' && f.t < 0.35);
    g.exits.forEach(s => { if (hurtT) { ctx.fillStyle = '#ff3a2a66'; ctx.fillRect(s[0] * C, s[1] * C, C, C); } const w = 36, r = Math.max(0, g.lives / g.maxLives);
      ctx.fillStyle = '#000a'; ctx.fillRect(s[0] * C + 2, s[1] * C + C - 6, w, 5); ctx.fillStyle = r > .5 ? '#6ccf6c' : r > .25 ? '#ffd54a' : '#ff5a4a'; ctx.fillRect(s[0] * C + 2, s[1] * C + C - 6, w * r, 5); });
    ctx.setLineDash([]); ctx.font = '22px serif';
    g.spawns.forEach(s => ctx.fillText('🕳️', s[0] * C + 20, s[1] * C + 20)); g.exits.forEach(s => ctx.fillText('🏕️', s[0] * C + 20, s[1] * C + 20));
    if (ghost && build) range(ghost[0] * C + 20, ghost[1] * C + 20, TD.TOWER[build].base.range, !!g.canPlace(build, ghost[0], ghost[1]));
    if (sel && g.towers.includes(sel)) range(sel.x, sel.y, TD.stat(sel).range);
    for (const t of g.towers) {
      ctx.font = '26px serif'; ctx.fillStyle = '#000'; ctx.fillText(TD.TOWER[t.type].icon, t.x, t.y + 1);
      if (TD.TOWER[t.type].up2) { ctx.fillStyle = '#ffd54a'; for (let i = 0; i < t.lv; i++) ctx.fillRect(t.cx * C + 4 + i * 6, t.cy * C + C - 7, 5, 5); }
      if (helperOn && !g.running && TD.TOWER[t.type].up2 && !g.canUpgrade(t)) { ctx.fillStyle = '#6ccf6c'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('⬆', t.cx * C + 31, t.cy * C + 9); }
      if (t.buff > 1 && (TD.TOWER[t.type].base.range || t.type === 'slide')) { ctx.fillStyle = '#fff'; ctx.font = '12px serif'; ctx.fillText('✨', t.cx * C + 8, t.cy * C + 9); }
      if (t === sel) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; ctx.strokeRect(t.cx * C + 1, t.cy * C + 1, C - 2, C - 2); }
    }
    for (const t of g.towers) if (t.beam) { const s = TD.stat(t); ctx.save(); ctx.lineCap = 'round';
      for (const ang of t.beam.angs) { const x1 = t.x + Math.cos(ang) * s.range, y1 = t.y + Math.sin(ang) * s.range;
        ctx.strokeStyle = '#fff3a0aa'; ctx.lineWidth = s.width * 1.6; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = '#ffffffee'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(x1, y1); ctx.stroke(); } ctx.restore(); }
    if (ghost && build) { ctx.globalAlpha = g.canPlace(build, ghost[0], ghost[1]) ? .35 : .6; ctx.font = '26px serif'; ctx.fillStyle = '#000'; ctx.fillText(TD.TOWER[build].icon, ghost[0] * C + 20, ghost[1] * C + 21); ctx.globalAlpha = 1; }
    for (const e of g.enemies) {
      const big = e.def.boss, fs = big ? 40 : 26, oy = e.def.fly ? -8 : 0;
      if (e.def.fly) { ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 11, 4, 0, 0, 7); ctx.fill(); }
      ctx.font = fs + 'px serif'; ctx.globalAlpha = e.hit > 0 ? .5 : 1; ctx.fillStyle = '#000'; ctx.fillText(e.def.icon, e.x, e.y + oy); ctx.globalAlpha = 1;
      if (e.def.shield) { const a = Math.atan2(e.hy, e.hx); ctx.strokeStyle = e.blk > 0 ? '#fff' : '#7ec8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, 15, a - 0.9, a + 0.9); ctx.stroke(); }
      if (e.def.riddle) { const ic = { heat: '🔥', direct: '🪨', pierce: '🔱' }, w = e.def.weak; ctx.font = '18px serif'; ctx.fillStyle = '#000';
        ctx.fillText(ic[w[e.ph]] + (e.pt < 2 ? '→' + ic[w[(e.ph + 1) % w.length]] : ''), e.x, e.y < 60 ? e.y + 34 : e.y - 40); }
      if (!e.def.fly) { const on = adapted(); if (on.length) { ctx.font = '11px serif'; ctx.fillStyle = '#000'; ctx.fillText(on.map(k => TD.ADAPT.kind[k].icon).join(''), e.x, e.y + 15); } }
      if (e.burn > 0) { ctx.font = '14px serif'; ctx.fillText('🔥', e.x + 10, e.y + oy - 10); }
      if (e.slow < 1) { ctx.font = '12px serif'; ctx.fillText('🐌', e.x - 11, e.y + oy - 10); }
      const bw = big ? 44 : 28, by = e.y - (big ? 30 : 22);
      ctx.fillStyle = '#300'; ctx.fillRect(e.x - bw / 2, by, bw, 4); ctx.fillStyle = big ? '#ffb347' : '#5f5'; ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.maxhp), 4);
    }
    if (coachCells) { const k = (performance.now() % 900) / 900; coachCells.forEach((c, i) => { ctx.fillStyle = '#ffd54a' + (k < .5 ? '55' : '33'); ctx.fillRect(c[0] * C, c[1] * C, C, C); ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; ctx.strokeRect(c[0] * C + 1, c[1] * C + 1, C - 2, C - 2); });
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; if (coachCells.length > 1) coachCells.forEach((c, i) => ctx.fillText(i + 1, c[0] * C + 20, c[1] * C + 20)); }
    if (maze) { ctx.globalAlpha = .55; maze.cells.forEach(c => { ctx.fillStyle = '#c47a3a'; ctx.fillRect(c[0] * C + 3, c[1] * C + 3, C - 6, C - 6); ctx.fillStyle = '#000'; ctx.font = '20px serif'; ctx.fillText('🧱', c[0] * C + 20, c[1] * C + 21); }); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 3; ctx.setLineDash([4, 6]); ctx.beginPath(); maze.route.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]); }
    if (hf && hf.cell) { const k = (performance.now() % 1000) / 1000; ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 3; ctx.globalAlpha = 1 - k * 0.6; ctx.strokeRect(hf.cell[0] * C - k * 5, hf.cell[1] * C - k * 5, C + k * 10, C + k * 10); ctx.globalAlpha = 1; }
    if (selE && selE.alive) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(selE.x, selE.y, 20, 0, 7); ctx.stroke(); }
    for (const p of g.projs) {
      const f = p.t / p.T;
      if (p.k === 'rock') { const x = p.x0 + (p.tx - p.x0) * f, y = p.y0 + (p.ty - p.y0) * f - Math.sin(Math.PI * f) * 46; ctx.fillStyle = p.ball ? '#c9a24a' : '#555'; if (p.ball) { ctx.strokeStyle = '#ffd54a88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.tx, p.ty, p.splash * f, 0, 7); ctx.stroke(); }
        ctx.beginPath(); if (p.ball) ctx.arc(p.tx, p.y0 + (p.ty - p.y0) * f * f, 8, 0, 7); else ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
      else { const x = p.x0 + (p.e.x - p.x0) * f, y = p.y0 + (p.e.y - p.y0) * f, long = p.k !== 'arrow'; ctx.fillStyle = p.k === 'bolt' ? '#d8d8ff' : long ? '#e8e0c8' : '#ff8a2a'; ctx.fillRect(x - 3, y - 3, long ? 8 : 6, long ? 3 : 6); }
    }
    for (const t of g.towers) if (t.field) { const s = TD.stat(t); ctx.fillStyle = '#7a5cff33'; ctx.strokeStyle = '#b9a6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(t.field.x, t.field.y, s.rad, 0, 7); ctx.fill(); ctx.stroke(); }
    if (g.freeze > 0) { ctx.globalAlpha = .16; ctx.fillStyle = '#9fd8ff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
    for (const m of g.sk) { const q = 1 - m.t / .9; ctx.strokeStyle = '#ff6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, 64 * q, 0, 7); ctx.stroke(); ctx.font = '26px serif'; ctx.fillText('☄', m.x, m.y - (1 - q) * 160); }
    for (const f of g.fx) {
      const k = f.t / .7; ctx.globalAlpha = 1 - k;
      if (f.k === 'bolt') { ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x + 6, 0); ctx.lineTo(f.x - 5, f.y * .5); ctx.lineTo(f.x + 4, f.y * .5 + 4); ctx.lineTo(f.x, f.y); ctx.stroke(); }
      else if (f.k === 'boom') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * Math.min(1, k * 3), 0, 7); ctx.stroke(); }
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
    else if (e.key === 'Escape') { build = sel = selE = ghost = null; refresh(); }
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
    if (wasRunning && !g.running && !g.over) { prepT = PREP[diff] + TD.save.growth().prep; toast(adaptNote() || `🌊 웨이브 ${g.wave} 클리어! 정리 시간 ${prepT}초 · 보너스 🪙`); if (g.notice) A.sfx('error'); refresh(); }
    wasRunning = g.running;
    if (now - lastSave > 4000 && !g.over) { lastSave = now; saveRun(); }
    if (g.over) { clearRun(); helperHide(); } else { coachTick(); if (now - (frame.h || 0) > 1000) { frame.h = now; helperTick(now); } }
    if (!$('undo').disabled && performance.now() > undoUntil) $('undo').disabled = true;
    updSkills();
    for (const k of g.ev.splice(0)) A.sfx(k);
    if (g.over) A.stopMusic(); else A.music(g.stage.boss && g.wave >= TD.WAVE_N ? 'boss' : 'battle');
    if (g.gold !== lG || g.lives !== lL || g.running !== lR || g.over !== lO) { lG = g.gold; lL = g.lives; lR = g.running; lO = g.over; refresh(); }
    draw();
  }
  window.__td = { get g() { return g; }, start, brief };         // 시험용
  renderSelect(); requestAnimationFrame(frame);
  $('btn-go').onclick = () => { A.init(); show('scr-select'); firstVisit(); };
  function firstVisit() {
    if (TD.save.get().tutorial || getRun()) return;                  // 처음 오면 가이드와 함께 바로 시작
    openModal(`<h3>🧙 처음 오셨군요!</h3><p>저는 도우미 <b>불쇠</b>예요. 벽으로 길을 꼬아 짐승을 막는 게임이에요.</p>
      <p>첫 판은 제가 <b>어디에 무엇을 놓을지</b> 칸을 짚어 드리면서 같이 해요. 배속·자동 같은 기능도 웨이브가 지나가며 하나씩 알려 드릴게요.</p>
      <div class="row"><button class="btn" id="w-skip">나중에 할게요</button><button class="btn go" id="w-go">가이드와 시작</button></div>`);
    $('w-go').onclick = () => { closeModal(); start(1, 'easy'); };
    $('w-skip').onclick = () => { closeModal(); };
  }
})();

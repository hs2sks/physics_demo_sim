/* core.js — 판정 엔진(화면 없음, node에서도 시험). 데이터는 data.js. 좌표 px, 칸 40px. */
(function (root) {
  'use strict';
  const TD = root.TD = root.TD || (root.TD = {});
  const CELL = 40;

  function stat(t) {                               // 포탑의 현재 능력치(단계·갈림길 반영)
    const def = TD.TOWER[t.type], s = Object.assign({}, def.base);
    const apply = u => { if (!u) return; if (u.mod) for (const k in u.mod) s[k] *= u.mod[k]; if (u.set) Object.assign(s, u.set); };
    if (t.lv >= 2) apply(def.up2);
    if (t.lv >= 3) apply(def[t.branch]);
    if (t.buff > 1) for (const k of ['dmg', 'dps', 'J']) if (s[k]) s[k] *= t.buff;                        // 옆 대장간
    if (t.gm) { for (const k of ['dmg', 'dps', 'J']) if (s[k]) s[k] *= t.gm.dmg; if (s.range) s.range *= t.gm.range; if (s.J) s.J *= t.gm.J || 1; }   // 성장(스킬·숙련) 반영
    return s;
  }
  const upCost = t => Math.round((t.c0 || TD.TOWER[t.type].cost) * (t.lv === 1 ? 0.7 : 1.0));
  TD.stat = stat; TD.upCost = upCost;

  TD.create = function (stageNo, diffKey, grow) {
    const st = TD.stage(stageNo), D = TD.DIFF[diffKey || 'normal'];
    const GR = Object.assign({ startGold: 1, cost: 1, dmg: 1, range: 1, reward: 1, mast: {} }, grow || {});   // 영구 성장(없으면 1배)
    const costOf = type => Math.max(1, Math.round(TD.TOWER[type].cost * GR.cost));
    const gmOf = type => { const q = (GR.gear || {})[type] || {};   // q: 장착 장비 배율
      return { dmg: GR.dmg * (1 + 0.03 * ((GR.mast || {})[type] || 0)) * (q.dmg || 1), range: GR.range * (q.range || 1), J: q.J || 1 }; };
    const rows = st.map, COLS = rows[0].length, ROWS = rows.length;
    const cc = (cx, cy) => [cx * CELL + CELL / 2, cy * CELL + CELL / 2];
    const key = (x, y) => y * COLS + x;
    const spawns = [], exits = [], stat0 = new Set(), mud = new Set();
    rows.forEach((r, y) => { for (let x = 0; x < COLS; x++) { const ch = r[x];
      if (ch === 'S') spawns.push([x, y]); else if (ch === 'E') exits.push([x, y]);
      else if (ch === '#' || ch === 'W') stat0.add(key(x, y)); else if (ch === 'm') mud.add(key(x, y)); } });
    const exitSet = new Set(exits.map(e => key(e[0], e[1])));
    const g = { stage: st, diff: diffKey || 'normal', D, COLS, ROWS, spawns, exits, rows, mud, staticBlocked: stat0,
      gold: Math.round(st.startGold * D.gold * GR.startGold), grow: GR, cost: costOf, maxLives: (st.lives && st.lives[diffKey || 'normal']) || D.lives, lives: (st.lives && st.lives[diffKey || 'normal']) || D.lives, wave: 0, running: false, over: null, kills: 0, time: 0,
      towers: [], enemies: [], projs: [], fx: [], ev: [], record: false, queue: [], wt: 0, nextId: 1, spawnIdx: 0, stats: { walls: 0, built: {} }, avail: TD.towersFor(stageNo) };

    const E = k => { if (g.record) g.ev.push(k); };          // 소리 이벤트(화면이 읽어 감)
    const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const blockedSet = extra => {
      const s = new Set(stat0); for (const t of g.towers) if (TD.TOWER[t.type].block) s.add(key(t.cx, t.cy));
      if (extra) s.add(key(extra[0], extra[1])); return s;
    };
    function bfs(blocked, from = exits) {                         // 도착 칸들에서 거꾸로 퍼지는 거리장(칸 수)
      const f = new Array(COLS * ROWS).fill(Infinity), q = from.slice(); q.forEach(e => { f[key(e[0], e[1])] = 0; });
      for (let i = 0; i < q.length; i++) {
        const [x, y] = q[i];
        for (const [dx, dy] of DIRS) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || blocked.has(key(nx, ny)) || f[key(nx, ny)] !== Infinity) continue;
          f[key(nx, ny)] = f[key(x, y)] + 1; q.push([nx, ny]);
        }
      }
      return f;
    }
    const buffs = () => { const forges = g.towers.filter(t => t.type === 'forge'), m = TD.TOWER.forge.base.boost;
      for (const t of g.towers) t.buff = t.type !== 'forge' && forges.some(f => Math.abs(f.cx - t.cx) <= 1 && Math.abs(f.cy - t.cy) <= 1) ? m : 1; };
    const recompute = () => { buffs(); g.blocked = blockedSet(); g.field = bfs(g.blocked); };
    recompute();
    const cellOf = (x, y) => [Math.floor(x / CELL), Math.floor(y / CELL)];
    function nextCell(cx, cy, field) {
      let best = null, bv = field[key(cx, cy)];
      for (const [dx, dy] of DIRS) { const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const v = field[key(nx, ny)]; if (v < bv) { bv = v; best = [nx, ny]; } }
      return best;
    }
    g.routeLen = () => Math.min(...spawns.map(s => g.field[key(s[0], s[1])]));
    g.routes = () => spawns.map(s => { const r = [cc(s[0], s[1])]; let c = s.slice(), n, k = 0; while ((n = nextCell(c[0], c[1], g.field)) && k++ < 999) { r.push(cc(n[0], n[1])); c = n; } return r; });

    function walk(st2, dist, field) {
      while (dist > 0 && st2.tx != null) {
        const [px, py] = cc(st2.tx, st2.ty), d = Math.hypot(px - st2.x, py - st2.y);
        if (d <= dist) { st2.x = px; st2.y = py; dist -= d; st2.cx = st2.tx; st2.cy = st2.ty; const n = nextCell(st2.cx, st2.cy, field); if (n) { st2.tx = n[0]; st2.ty = n[1]; } else st2.tx = null; }
        else { st2.hx = (px - st2.x) / d; st2.hy = (py - st2.y) / d; st2.x += st2.hx * dist; st2.y += st2.hy * dist; dist = 0; }
      }
      return st2;
    }
    const predict = (e, d) => {
      if (e.def.fly) { const L = Math.hypot(e.fx - e.x, e.fy - e.y) || 1, k = Math.min(1, d / L); return [e.x + (e.fx - e.x) * k, e.y + (e.fy - e.y) * k]; }
      const s2 = walk({ x: e.x, y: e.y, cx: e.cx, cy: e.cy, tx: e.tx, ty: e.ty }, d, g.field); return [s2.x, s2.y];
    };

    g.towerAt = (cx, cy) => g.towers.find(t => t.cx === cx && t.cy === cy);
    g.canPlace = (type, cx, cy) => {
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return '맵 밖이에요';
      if (stat0.has(key(cx, cy))) return '바위나 연못 위에는 지을 수 없어요';
      if (g.towerAt(cx, cy)) return '이미 무언가 있어요';
      if (spawns.some(s => s[0] === cx && s[1] === cy) || exitSet.has(key(cx, cy))) return '출발·도착 칸은 비워 둬요';
      if (!g.avail.includes(type)) return '아직 열리지 않았어요';
      const def = TD.TOWER[type];
      if (type === 'forge' && g.towers.filter(t => t.type === 'forge').length >= 2) return '대장간은 2개까지 지을 수 있어요';
      if (def.hero && g.towers.some(t => TD.TOWER[t.type].hero)) return '영웅은 한 명만 둘 수 있어요';
      if (g.gold < costOf(type)) return '자원이 부족해요';
      if (def.block) return blockMsg(cx, cy);
      return '';
    };
    function blockMsg(cx, cy) {
      for (const e of g.enemies) if (!e.def.fly) { const [x, y] = cellOf(e.x, e.y); if (x === cx && y === cy) return '적이 서 있어요'; }
      const f = bfs(blockedSet([cx, cy]));
      if (spawns.some(s => f[key(s[0], s[1])] === Infinity)) return '길을 완전히 막을 수는 없어요';
      if (exits.length > 1) for (const ex of exits) { const one = bfs(blockedSet([cx, cy]), [ex]); if (spawns.every(s => one[key(s[0], s[1])] === Infinity)) return '도착지를 막아 버릴 수는 없어요'; }
      for (const e of g.enemies) if (!e.def.fly) { const [x, y] = cellOf(e.x, e.y); if (f[key(x, y)] === Infinity) return '적이 갇혀서 설치할 수 없어요'; }
      return '';
    }
    g.place = (type, cx, cy) => {
      if (g.canPlace(type, cx, cy)) return null;
      const pay = costOf(type); g.gold -= pay;
      const [x, y] = cc(cx, cy);
      const t = { id: g.nextId++, type, cx, cy, x, y, lv: 1, branch: null, cd: 0.3, spent: pay, c0: pay, gm: gmOf(type), shots: 0, born: g.wave };
      g.towers.push(t); recompute(); g.last = { k: 'place', t };
      if (type === 'wall') g.stats.walls++; g.stats.built[type] = (g.stats.built[type] || 0) + 1;
      return t;
    };
    /* 강화는 진행에 따라 열린다: 2단계=스테이지1의 2웨이브를 끝낸 뒤, 3단계(갈림길)=스테이지2의 5웨이브를 끝낸 뒤 */
    g.cleared = () => g.wave - (g.running ? 1 : 0);
    g.progress = () => (st.n - 1) * TD.WAVE_N + g.cleared();
    g.upgradeTier = () => { const p = g.progress(); return p >= 25 ? 3 : p >= 2 ? 2 : 1; };
    g.canUpgrade = t => {
      if (!TD.TOWER[t.type].up2) return '강화할 수 없어요';
      if (t.lv >= 3) return '최고 단계예요';
      if (t.lv >= g.upgradeTier()) return t.lv === 1 ? '🔒 첫 스테이지 2웨이브를 끝내면 강화가 열려요' : '🔒 스테이지 2의 5웨이브를 끝내면 3단계(갈림길)가 열려요';
      return g.gold < upCost(t) ? '자원이 부족해요' : '';
    };
    g.upgrade = (t, branch) => {
      if (g.canUpgrade(t)) return false;
      if (t.lv === 2 && branch !== 'a' && branch !== 'b') return false;
      const c = upCost(t); g.last = { k: 'up', t, cost: c, fromLv: t.lv }; g.gold -= c; t.spent += c; t.lv++; if (t.lv === 3) t.branch = branch; return true;
    };
    g.sell = t => { const refund = Math.round(t.spent * 0.7); g.gold += refund; g.towers.splice(g.towers.indexOf(t), 1); recompute(); g.last = { k: 'sell', t, refund }; };
    g.undo = () => {                                  // 직전 행동 한 번 되돌리기(설치·강화·팔기)
      const a = g.last; if (!a) return ''; g.last = null;
      if (a.k === 'place') { const i = g.towers.indexOf(a.t); if (i < 0) return ''; g.towers.splice(i, 1); g.gold += a.t.spent; if (a.t.type === 'wall') g.stats.walls--; g.stats.built[a.t.type]--; recompute(); return '설치를 취소했어요'; }
      if (a.k === 'up') { if (!g.towers.includes(a.t)) return ''; a.t.lv = a.fromLv; if (a.fromLv < 3) a.t.branch = null; a.t.spent -= a.cost; g.gold += a.cost; return '강화를 취소했어요'; }
      if (g.gold < a.refund) return '자원이 부족해서 되돌릴 수 없어요';
      if (g.towerAt(a.t.cx, a.t.cy)) return '';
      if (TD.TOWER[a.t.type].block) { const m = blockMsg(a.t.cx, a.t.cy); if (m) return '되돌릴 수 없어요: ' + m; }
      g.gold -= a.refund; g.towers.push(a.t); recompute(); return '팔기를 취소했어요';
    };
    /* 판 저장·복원(이어하기). 날아가는 중인 투사체·효과는 저장하지 않는다 */
    g.serialize = () => ({ v: 1, ad: { t: g.tally, h: g.hist, r: g.res, l: g.alv, s: g.share, k: g.topKind }, bs: { cd: g.cdSkill, fr: g.freeze, hu: g.healUses }, stage: st.n, diff: g.diff, gold: g.gold, lives: g.lives, wave: g.wave, kills: g.kills, time: g.time, wt: g.wt, running: g.running, spawnIdx: g.spawnIdx, nextId: g.nextId, stats: g.stats, queue: g.queue,
      towers: g.towers.map(t => ({ id: t.id, type: t.type, cx: t.cx, cy: t.cy, lv: t.lv, branch: t.branch, cd: t.cd, spent: t.spent, c0: t.c0, shots: t.shots, born: t.born })),
      enemies: g.enemies.map(e => ({ id: e.id, type: e.type, hm: e.hm, hp: e.hp, maxhp: e.maxhp, burn: e.burn, burnDps: e.burnDps, x: e.x, y: e.y, cx: e.cx, cy: e.cy, tx: e.tx, ty: e.ty, hx: e.hx, hy: e.hy, rem: e.rem, fx: e.fx, fy: e.fy, sm: e.sm, ph: e.ph, pt: e.pt })) });
    g.restore = s => {
      const ad = JSON.parse(JSON.stringify(s.ad || {})); g.tally = ad.t || {}; g.hist = ad.h || []; g.res = ad.l == null ? {} : (ad.r || {}); g.alv = ad.l || 0; g.share = ad.s || 0; g.topKind = ad.k; g.notice = null;
      if (s.bs) { g.cdSkill = s.bs.cd || {}; g.freeze = s.bs.fr || 0; g.healUses = s.bs.hu || 0; }
      Object.assign(g, { gold: s.gold, lives: s.lives, wave: s.wave, kills: s.kills, time: s.time, wt: s.wt, running: s.running, spawnIdx: s.spawnIdx, nextId: s.nextId, stats: s.stats, queue: s.queue });
      g.towers = s.towers.map(t => Object.assign({}, t, { x: cc(t.cx, t.cy)[0], y: cc(t.cx, t.cy)[1], gm: gmOf(t.type) }));
      recompute();
      g.enemies = s.enemies.map(e => Object.assign({ def: TD.ENEMY[e.type], alive: true, slow: 1, hit: 0 }, e));
      g.projs = []; g.fx = []; g.ev = []; g.sk = []; g.last = null;
    };

    g.startWave = () => {
      if (g.running || g.over || g.wave >= TD.WAVE_N) return false;
      const w = TD.genWave(st, g.wave + 1); g.queue = []; let t0 = 0;
      for (const [type, n, gap] of w) { for (let i = 0; i < n; i++) g.queue.push({ t: t0 + i * gap, type }); t0 += (n - 1) * gap + 1.5; }
      g.queue.sort((a, b) => a.t - b.t);
      g.wave++; g.running = true; g.wt = 0; E('wave'); return true;
    };
    g.waveInfo = n => TD.genWave(st, n);          // 다음 웨이브 미리보기

    /* 방패: 공격이 온 곳(from)이 적의 앞쪽이면 배율, 옆·뒤면 1 */
    const front = (e, from) => { const dx = from.x - e.x, dy = from.y - e.y, L = Math.hypot(dx, dy) || 1; return (dx * e.hx + dy * e.hy) / L > 0.5; };
    const guard = (e, from) => (e.def.shield && from && front(e, from) ? e.def.shield : 1);
    function hurt(e, d, kind, from, cat) {
      if (!e.alive) return;
      const gd = guard(e, from); if (gd < 1) { d *= gd; if (!(e.blk > 0)) { e.blk = 0.8; g.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, txt: '막음' }); } }
      if (e.def.riddle) { const c = cat || kind; if (e.def.weak.includes(c)) d *= c === e.def.weak[e.ph] ? 1.3 : 0.35; }
      if (kind === 'direct') d *= e.def.armor;
      else if (kind === 'pierce') { const a = e.def.armor; d *= a + (1 - a) * 0.6; }
      else if (kind === 'heat') d *= e.def.heat;
      const ak = cat || kind;
      if (!e.def.fly && TD.ADAPT.kind[ak]) { g.tally[ak] = (g.tally[ak] || 0) + Math.min(d, e.hp); d *= g.res[ak] == null ? 1 : g.res[ak]; }
      e.hp -= d; e.hit = 0.12;
      if (kind === 'direct' || kind === 'pierce') E('hit');
      if (e.hp <= 0) { E('kill'); e.alive = false; const r = Math.max(1, Math.round(e.def.reward * D.reward * TD.TUNE.reward * GR.reward)); g.gold += r; g.kills++; g.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, txt: '+' + r }); }
    }
    function mk(type, sx, sy, hm) {
      const def = TD.ENEMY[type], [x, y] = cc(sx, sy);
      const n = nextCell(sx, sy, g.field) || [sx, sy];
      let fx = x, fy = y;
      if (def.fly) { let bd = 1e9; for (const ex of exits) { const [px, py] = cc(ex[0], ex[1]), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; fx = px; fy = py; } } }
      return { id: g.nextId++, type, def, hm, hp: def.hp * hm, maxhp: def.hp * hm, alive: true, burn: 0, burnDps: 0, slow: 1, hit: 0, x, y, cx: sx, cy: sy, tx: n[0], ty: n[1], hx: 1, hy: 0, rem: 0, fx, fy, sm: def.summon ? def.summon.every : 0, ph: 0, pt: def.riddle || 0 };
    }

    /* ===== 전투 스킬(학자의 기술): 쿨다운, 장착한 것만 화면에서 부른다 ===== */
    g.cdSkill = {}; g.freeze = 0; g.sk = []; g.healUses = 0;
    g.useSkill = (id, px, py) => {
      const d = TD.BSKILL[id]; if (!d || g.over) return '';
      if ((g.cdSkill[id] || 0) > 0) return `재사용까지 ${Math.ceil(g.cdSkill[id])}초`;
      const alive = g.enemies.filter(e => e.alive), pc = e => e.def.boss ? 0.08 : 0.5;
      if (id === 'bolt') {
        if (!alive.length) return '적이 없어요';
        alive.sort((a, b) => a.rem - b.rem).slice(0, 5).forEach(e => { hurt(e, e.maxhp * pc(e), 'bolt'); g.fx.push({ k: 'bolt', x: e.x, y: e.y, t: 0 }); }); E('boom');
      } else if (id === 'meteor') {
        if (px == null) return '떨어뜨릴 곳을 골라요'; g.sk.push({ t: 0.9, x: px, y: py });
      } else if (id === 'freeze') {
        if (!alive.length) return '적이 없어요'; g.freeze = 5; E('upgrade');
      } else if (id === 'heal') {
        if (g.healUses >= d.uses) return '이번 스테이지에서는 다 썼어요'; if (g.lives >= g.maxLives) return '에너지가 가득해요';
        g.lives = Math.min(g.maxLives, g.lives + 2); g.healUses++; E('upgrade');
      }
      g.cdSkill[id] = d.cd; return '';
    };
    g.tally = {}; g.hist = []; g.res = {}; g.alv = 0; g.notice = null;
    function adapt() {
      const A = TD.ADAPT; g.hist = g.hist.concat([g.tally]).slice(-(A.window || 3)); g.tally = {}; g.notice = null;
      const sum = {}; let total = 0; for (const h of g.hist) for (const k in h) { sum[k] = (sum[k] || 0) + h[k]; total += h[k]; }
      const top = Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0]; g.share = total ? sum[top] / total : 0; g.topKind = top;
      if (st.n < A.stage || g.wave < A.warn) return;
      const s = total ? Math.max(0, Math.min(1, (g.share - A.share) / (A.full - A.share))) : 0;
      if (g.wave < A.from - 1) { if (s > 0) g.notice = { kind: top, state: 'warn' }; return; }
      const was = g.res, lvl = was[top] != null ? g.alv : 0; g.alv = s > 0 ? Math.min(A.ramp.length - 1, lvl + 1) : 0;
      g.res = {}; if (s > 0) g.res[top] = 1 - s * (1 - A.ramp[g.alv - 1]);
      if (g.res[top] < 0.95 && g.res[top] < (was[top] == null ? 1 : was[top])) g.notice = { kind: top, state: 'on' };
      else for (const k in was) if (was[k] < 0.95 && g.res[k] == null) g.notice = { kind: k, state: 'off' };
    }
    g.step = dt => {
      if (g.over) return;
      g.time += dt;
      for (const k in g.cdSkill) if (g.cdSkill[k] > 0) g.cdSkill[k] = Math.max(0, g.cdSkill[k] - dt);
      if (g.freeze > 0) g.freeze -= dt;
      for (const m of g.sk) { m.t -= dt; if (m.t <= 0) { m.done = true; E('boom'); g.fx.push({ k: 'boom', x: m.x, y: m.y, t: 0, r: 64 });
        for (const e of g.enemies) if (e.alive && Math.hypot(e.x - m.x, e.y - m.y) <= 64) hurt(e, e.maxhp * (e.def.boss ? 0.08 : 0.4), 'bolt'); } }
      g.sk = g.sk.filter(m => !m.done);
      if (g.running) {
        g.wt += dt;
        while (g.queue.length && g.queue[0].t <= g.wt) {
          const q = g.queue.shift(), hm = D.hp * TD.TUNE.hp * (TD.ENEMY[q.type].boss ? 1 : 1 + TD.TUNE.grow * (g.wave - 1)) * (1 + 0.1 * (st.n - 1)) * (TD.ENEMY[q.type].boss ? 1 : st.hpK || 1);   // 보스는 웨이브 성장 없이 기본 체력
          const sp = spawns[g.spawnIdx++ % spawns.length];
          g.enemies.push(mk(q.type, sp[0], sp[1], hm)); if (TD.ENEMY[q.type].boss) E('boss');
        }
      }
      for (const e of g.enemies) e.slow = 1;
      for (const t of g.towers) if (t.type === 'slide') {
        const s = stat(t);
        for (const e of g.enemies) if (e.alive && !e.def.fly && Math.floor(e.x / CELL) === t.cx && Math.floor(e.y / CELL) === t.cy) {
          e.slow = Math.min(e.slow, s.slow);
          if (s.dps) hurt(e, s.dps * dt, 'plain');
        }
      }
      for (const e of g.enemies) if (e.alive && !e.def.fly && mud.has(key(Math.floor(e.x / CELL), Math.floor(e.y / CELL)))) e.slow = Math.min(e.slow, 0.6);
      if (g.freeze > 0) for (const e of g.enemies) e.slow = Math.min(e.slow, 0.3);
      for (const t of g.towers) if (t.field) { const s = stat(t); for (const e of g.enemies) if (e.alive && Math.hypot(e.x - t.field.x, e.y - t.field.y) <= s.rad) e.slow = Math.min(e.slow, e.def.boss ? Math.max(s.slow, 0.8) : s.slow); }
      const spawnedNow = [];
      for (const e of g.enemies) {
        if (!e.alive) continue;
        if (e.blk > 0) e.blk -= dt;
        if (e.def.riddle) { e.pt -= dt; if (e.pt <= 0) { e.pt += e.def.riddle; e.ph = (e.ph + 1) % e.def.weak.length; } }
        if (e.burn > 0) { e.burn -= dt; hurt(e, e.burnDps * dt, 'heat'); if (!e.alive) continue; }
        if (e.hit > 0) e.hit -= dt;
        if (e.def.summon) { e.sm -= dt; if (e.sm <= 0) { e.sm = e.def.summon.every;
          for (let i = 0; i < e.def.summon.n; i++) { const c = cellOf(e.x, e.y), m = mk(e.def.summon.type, c[0], c[1], e.hm * 0.8); m.x = e.x + (i ? 10 : -10); m.y = e.y; spawnedNow.push(m); }
          E('summon'); g.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, txt: '소환!' }); } }
        const step = e.def.speed * e.slow * dt;
        if (e.def.fly) {
          const dx = e.fx - e.x, dy = e.fy - e.y, d = Math.hypot(dx, dy);
          if (d <= step) { e.x = e.fx; e.y = e.fy; } else { e.x += dx / d * step; e.y += dy / d * step; e.hx = dx / d; e.hy = dy / d; }
          e.rem = Math.hypot(e.fx - e.x, e.fy - e.y);
          if (e.rem < 2) { e.alive = false; g.lives -= e.def.leak; E('leak'); g.fx.push({ k: 'leak', x: e.x - 20, y: e.y, t: 0 }); }
        } else {
          if (e.tx != null && g.blocked.has(key(e.tx, e.ty))) { e.tx = e.cx; e.ty = e.cy; }
          if (e.tx == null || (e.tx === e.cx && e.ty === e.cy && Math.hypot(cc(e.cx, e.cy)[0] - e.x, cc(e.cx, e.cy)[1] - e.y) < 0.5)) {
            const n = nextCell(e.cx, e.cy, g.field); if (n) { e.tx = n[0]; e.ty = n[1]; }
          }
          walk(e, step, g.field);
          if (exitSet.has(key(e.cx, e.cy))) { e.alive = false; g.lives -= e.def.leak; E('leak'); g.fx.push({ k: 'leak', x: e.x - 20, y: e.y, t: 0 }); }
          else { const tx = e.tx != null ? e.tx : e.cx, ty = e.ty != null ? e.ty : e.cy, c = cc(tx, ty); e.rem = (g.field[key(tx, ty)] || 0) * CELL + Math.hypot(c[0] - e.x, c[1] - e.y); }
        }
      }
      g.enemies.push(...spawnedNow);
      for (const t of g.towers) {
        if (!t.type || !TD.TOWER[t.type].base.range) continue;
        const s = stat(t); t.cd -= dt;
        if (t.cd > 0) continue;
        let best = null;
        for (const e of g.enemies) {
          if (!e.alive || Math.hypot(e.x - t.x, e.y - t.y) > s.range) continue;
          if ((t.type === 'catapult' || t.type === 'lever' || t.type === 'log' || t.type === 'galileo') && e.def.fly) continue;
          if (t.type === 'crossbow') { const a = guard(e, t) < 1, b = best && guard(best, t) < 1; if (!best || (b && !a) || (a === b && e.rem < best.rem)) best = e; }
          else if (!best || e.rem < best.rem) best = e;
        }
        if (!best) continue;
        t.cd = s.cd; t.shots = (t.shots || 0) + 1; t.aim = Math.atan2(best.y - t.y, best.x - t.x);
        if (t.type === 'catapult' || t.type === 'lever') {
          const d0 = Math.hypot(best.x - t.x, best.y - t.y), T = Math.max(0.35, d0 / s.vh);
          const pr = predict(best, best.def.speed * best.slow * T);
          const T2 = Math.max(0.35, Math.hypot(pr[0] - t.x, pr[1] - t.y) / s.vh);
          const pr2 = predict(best, best.def.speed * best.slow * T2);
          E('rock'); g.projs.push({ k: 'rock', x0: t.x, y0: t.y, tx: pr2[0], ty: pr2[1], t: 0, T: T2, dmg: s.dmg, splash: s.splash });
        } else if (t.type === 'log') {
          const px = best.x, py = best.y;
          E('log'); g.fx.push({ k: 'log', x0: t.x, y0: t.y, x1: px, y1: py, t: 0 });
          for (const e of g.enemies) if (e.alive && !e.def.fly && Math.hypot(e.x - px, e.y - py) <= s.rad) {
            hurt(e, s.dmg, 'direct', t);
            if (e.alive) {
              let back = s.J / e.def.mass;           // 게임에서 속도 변화에 비례하도록 정한 이동 거리(벽에 닿으면 멈춤)
              while (back > 0) { const k = Math.min(4, back), nx = e.x - e.hx * k, ny = e.y - e.hy * k, [qx, qy] = cellOf(nx, ny);
                if (qx < 0 || qy < 0 || qx >= COLS || qy >= ROWS || g.blocked.has(key(qx, qy))) break; e.x = nx; e.y = ny; back -= k; }
              const [qx, qy] = cellOf(e.x, e.y); e.cx = qx; e.cy = qy; const n = nextCell(qx, qy, g.field); if (n) { e.tx = n[0]; e.ty = n[1]; } else e.tx = null;
            }
          }
        } else if (t.type === 'fire') {
          E('fire'); g.projs.push({ k: 'arrow', x0: t.x, y0: t.y, e: best, t: 0, T: Math.max(0.08, Math.hypot(best.x - t.x, best.y - t.y) / 320), dmg: s.dmg, burn: s.burn, burnT: s.burnT });
        } else if (t.type === 'archi') {            // 영웅: 거울 빛줄기(지속 열 피해, 선 위 모두)
          const near = g.enemies.filter(e => e.alive && Math.hypot(e.x - t.x, e.y - t.y) <= s.range).sort((p, q) => p.rem - q.rem);
          E('fire'); t.beam = { left: s.dur, tg: near.slice(0, s.beams), angs: [] };
        } else if (t.type === 'galileo') {        // 영웅: 가장 뭉친 곳(들)에 공을 떨어뜨린다
          const near = g.enemies.filter(e => e.alive && !e.def.fly && Math.hypot(e.x - t.x, e.y - t.y) <= s.range);
          const crowd = e => near.filter(o => Math.hypot(o.x - e.x, o.y - e.y) <= s.splash).length;
          const picked = [];
          for (const e of near.map(e => [e, crowd(e)]).sort((p, q) => q[1] - p[1] || p[0].rem - q[0].rem).map(p => p[0])) {
            if (picked.length >= s.balls) break; if (picked.every(o => Math.hypot(o.x - e.x, o.y - e.y) > s.splash)) picked.push(e);
          }
          E('rock'); picked.forEach(e => { const pr = predict(e, e.def.speed * e.slow * s.fall); g.projs.push({ k: 'rock', ball: true, x0: pr[0], y0: pr[1] - 140, tx: pr[0], ty: pr[1], t: 0, T: s.fall, dmg: s.dmg, splash: s.splash }); });
        } else if (t.type === 'newton') {         // 영웅: 중력장(느리게+지속 피해, 하늘 포함)
          E('upgrade'); t.field = { left: s.dur, x: best.x, y: best.y };
        } else if (t.type === 'spear' || t.type === 'crossbow') {
          E('spear'); g.projs.push({ k: t.type === 'spear' ? 'spear' : 'bolt', x0: t.x, y0: t.y, x0: t.x, y0: t.y, e: best, t: 0, T: Math.max(0.08, Math.hypot(best.x - t.x, best.y - t.y) / 420), dmg: s.dmg });
        }
      }
      for (const t of g.towers) if (t.field) {
        const s = stat(t); t.field.left -= dt; if (t.field.left <= 0) { t.field = null; continue; }
        for (const e of g.enemies) if (e.alive && Math.hypot(e.x - t.field.x, e.y - t.field.y) <= s.rad) hurt(e, s.dps * dt, 'bolt');
      }
      for (const t of g.towers) if (t.beam) {
        const s = stat(t); t.beam.left -= dt; if (t.beam.left <= 0) { t.beam = null; continue; }
        t.beam.tg.forEach((e, i) => { if (e.alive) t.beam.angs[i] = Math.atan2(e.y - t.y, e.x - t.x); });
        for (const ang of t.beam.angs) { const dx = Math.cos(ang), dy = Math.sin(ang);
          for (const e of g.enemies) { if (!e.alive) continue; const rx = e.x - t.x, ry = e.y - t.y, along = rx * dx + ry * dy;
            if (along >= 0 && along <= s.range && Math.abs(-rx * dy + ry * dx) <= s.width) hurt(e, s.dps * dt, 'heat', t); } }
      }
      for (const p of g.projs) {
        p.t += dt;
        if (p.t < p.T) continue;
        p.done = true;
        if (p.k === 'rock') {
          E('boom'); g.fx.push({ k: 'boom', x: p.tx, y: p.ty, t: 0, r: p.splash });
          for (const e of g.enemies) if (e.alive && !e.def.fly && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash) hurt(e, p.dmg, 'direct', p.ball ? null : { x: p.x0, y: p.y0 });
        } else if (p.e.alive) {
          const from = { x: p.x0, y: p.y0 }, gd = guard(p.e, from);
          hurt(p.e, p.dmg, p.k === 'arrow' ? 'direct' : 'pierce', from, p.k === 'arrow' ? 'heat' : 'pierce');
          if (p.k === 'arrow' && p.e.alive && (gd === 1 || !(p.e.burn > 0))) { p.e.burn = p.burnT; p.e.burnDps = gd === 1 ? Math.max(p.e.burnDps, p.burn) : p.burn * gd; }
        }
      }
      g.projs = g.projs.filter(p => !p.done);
      g.enemies = g.enemies.filter(e => e.alive);
      for (const f of g.fx) f.t += dt;
      g.fx = g.fx.filter(f => f.t < 0.7);
      if (g.lives <= 0) { g.lives = 0; g.over = 'lose'; g.running = false; E('lose'); return; }
      if (g.running && !g.queue.length && !g.enemies.length) {
        g.running = false; g.gold += Math.round((10 + g.wave * 2) * D.reward * TD.TUNE.reward);
        E('clear');
        adapt();
        if (g.wave >= TD.WAVE_N) { g.over = 'win'; E('win'); }
      }
    };

    /* 별: ① 클리어 ② 목숨 60% 이상 ③ 스테이지 특수 목표 */
    g.goalMet = () => { const go = st.goal; if (!go) return false;
      if (go.t === 'walls') return g.stats.walls <= go.max;
      if (go.t === 'noType') return !g.stats.built[go.type];
      if (go.t === 'noLeak') return g.lives === g.maxLives && !g.healUses;
      return false; };
    g.stars = () => (g.over !== 'win' ? 0 : 1 + (g.lives >= Math.ceil(g.maxLives * 0.6) ? 1 : 0) + (g.goalMet() ? 1 : 0));
    g.score = () => g.lives * 100 + g.gold + g.kills * 5;
    return g;
  };
  if (typeof module !== 'undefined') { if (!root.TD || !root.TD.DIFF) { require('./data.js'); } module.exports = TD; }
})(typeof window !== 'undefined' ? window : globalThis);

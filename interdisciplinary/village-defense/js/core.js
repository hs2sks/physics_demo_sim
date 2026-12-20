/* core.js — 마을 수비대 TD 판정 로직(화면 없음, node에서도 시험). 좌표는 px, 칸 40px, 맵 16×9칸. */
(function (root) {
  'use strict';
  const TD = root.TD = root.TD || {};
  const CELL = 40, COLS = 16, ROWS = 10;
  TD.CELL = CELL; TD.COLS = COLS; TD.ROWS = ROWS;
  const SP = [0, 2], EX = [15, 7];                 // 출발·도착 칸(데스크탑 타워 디펜스식: 열린 격자, 포탑이 곧 벽)
  TD.SPAWN = SP; TD.EXIT = EX;
  const cc = (cx, cy) => [cx * CELL + CELL / 2, cy * CELL + CELL / 2];

  /* 적: speed px/s, mass(상대 질량), fly=공중, armor=직접 피해 배율, heat=불 피해 배율 */
  TD.ENEMY = {
    boar:    { name: '멧돼지',     icon: '🐗', hp: 14,  speed: 62, mass: 1, fly: false, armor: 1,   heat: 1,   reward: 4,  leak: 1, note: '빠르고 가벼워요. 가벼울수록 충격을 받으면 멀리 밀려요.' },
    rhino:   { name: '갑옷 코뿔소', icon: '🦏', hp: 48,  speed: 32, mass: 3, fly: false, armor: 0.5, heat: 1,   reward: 9, leak: 2, note: '두꺼운 갑옷이라 화살·돌이 반만 들어가요. 질량이 커서 잘 안 밀려요.' },
    eagle:   { name: '독수리',     icon: '🦅', hp: 12,  speed: 70, mass: 1, fly: true,  armor: 1,   heat: 1,   reward: 5,  leak: 1, note: '하늘을 날아서 땅의 함정과 포물선 포탄이 안 닿아요.' },
    ice:     { name: '얼음 정령',  icon: '🥶', hp: 28,  speed: 42, mass: 2, fly: false, armor: 1,   heat: 2,   reward: 7, leak: 1, note: '열에 약해요. 불 피해를 두 배로 받아요.' },
    mammoth: { name: '털매머드',   icon: '🦣', hp: 260, speed: 22, mass: 8, fly: false, armor: 0.6, heat: 1,   reward: 50, leak: 5, note: '아주 무거워요. 밀어내기는 거의 안 통하고 느려지게 하는 게 좋아요.' },
  };

  /* 포탑. place: 'side'=경로 옆 칸, 'path'=경로 위 칸. up2=2단계, a/b=3단계 갈림길 */
  TD.TOWER = {
    catapult: { name: '투석기', icon: '🪨', cost: 60, place: 'side', concept: '포물선 운동',
      base: { range: 140, cd: 1.7, dmg: 13, splash: 50, vh: 150 },
      desc: '포물선으로 돌을 던져 땅 위 적을 범위로 맞혀요. 적의 속도를 계산해 앞 지점을 겨냥하지만, 날아가는 동안 적이 느려지거나 꺾이면 빗나가요. 공중 적은 못 맞혀요.',
      up2: { label: '큰 돌 (피해 +60%, 범위 +15%)', mod: { dmg: 1.6, splash: 1.15 } },
      a: { label: '확산탄 (범위 ×1.6)', mod: { splash: 1.6 } },
      b: { label: '정밀 투석 (사거리 +30%, 피해 +40%)', mod: { range: 1.3, dmg: 1.4 } } },
    slide: { name: '미끄럼 함정', icon: '🛝', cost: 30, place: 'any', concept: '마찰·빗면',
      base: { slow: 0.55, dps: 0 },
      desc: '바닥에 깔아요(길을 막지 않아요). 밟고 지나는 땅 위 적이 마찰을 받아 느려져요. 공중 적에게는 소용없어요.',
      up2: { label: '거친 자갈 (속력 배율 0.42)', set: { slow: 0.42 } },
      a: { label: '가시 자갈 (느려짐 + 초당 4 피해)', set: { slow: 0.42, dps: 4 } },
      b: { label: '찐득한 송진 (속력 배율 0.2)', set: { slow: 0.2 } } },
    log: { name: '통나무 굴림', icon: '🪵', cost: 50, place: 'side', concept: '충격량과 운동량',
      base: { range: 105, cd: 4.5, dmg: 5, J: 110, rad: 34 },
      desc: '통나무를 굴려 적을 뒤로 밀어요. 같은 충격량이면 질량이 작은 적일수록 멀리 밀려나요(밀린 거리 = 충격량 ÷ 질량). 공중 적은 못 밀어요.',
      up2: { label: '굵은 통나무 (충격량 +40%)', mod: { J: 1.4, dmg: 1.4 } },
      a: { label: '바위 굴림 (충격량 ×1.8)', mod: { J: 1.8, dmg: 1.6 } },
      b: { label: '연속 굴림 (재사용 시간 ÷2)', mod: { cd: 0.5 } } },
    fire: { name: '불화살', icon: '🔥', cost: 45, place: 'side', concept: '열과 에너지',
      base: { range: 125, cd: 0.75, dmg: 2.2, burn: 1.6, burnT: 3 },
      desc: '화살에 불을 붙여 쏘면 맞은 적이 3초 동안 불타요. 공중 적도 맞혀요. 얼음 정령은 불 피해를 두 배로 받고, 갑옷은 화살 직접 피해를 반만 통과시켜요.',
      up2: { label: '송진 화살 (피해 +50%, 화상 +40%)', mod: { dmg: 1.5, burn: 1.4 } },
      a: { label: '기름 화살 (화상 ×2.2)', mod: { burn: 2.2 } },
      b: { label: '연발 활 (재사용 시간 ×0.5)', mod: { cd: 0.5 } } },
  };
  TD.TOWER.wall = { name: '돌무더기', icon: '🧱', cost: 5, place: 'any', concept: '길 만들기', base: {}, block: true,
    desc: '싸게 쌓는 벽이에요. 적은 벽을 돌아 가므로, 벽으로 길을 꼬불꼬불 길게 만들수록 포탑이 오래 쏠 수 있어요. 길을 완전히 막으면 설치할 수 없어요.' };
  const TKEYS = Object.keys(TD.TOWER);
  TD.TKEYS = TKEYS;

  function stat(t) {                               // 포탑의 현재 능력치(단계·갈림길 반영)
    const def = TD.TOWER[t.type], s = Object.assign({}, def.base);
    const apply = u => { if (!u) return; if (u.mod) for (const k in u.mod) s[k] *= u.mod[k]; if (u.set) Object.assign(s, u.set); };
    if (t.lv >= 2) apply(def.up2);
    if (t.lv >= 3) apply(def[t.branch]);
    return s;
  }
  TD.stat = stat;
  const upCost = t => Math.round(TD.TOWER[t.type].cost * (t.lv === 1 ? 0.7 : 1.0));
  TD.upCost = upCost;

  /* 웨이브(월드 1: 신석기) */
  TD.WAVES = [
    [['boar', 6, 1.3]],
    [['boar', 9, 1.0]],
    [['boar', 6, 1.0], ['eagle', 3, 1.5]],
    [['rhino', 3, 3.0], ['boar', 6, 1.0]],
    [['ice', 5, 2.0], ['boar', 8, 0.9]],
    [['eagle', 6, 1.2], ['rhino', 4, 2.5]],
    [['rhino', 6, 2.0], ['ice', 6, 1.6], ['boar', 10, 0.7]],
    [['mammoth', 1, 1], ['rhino', 4, 2.2], ['eagle', 5, 1.1], ['ice', 4, 1.6]],
  ];

  TD.create = function () {
    const g = { gold: 250, lives: 12, wave: 0, running: false, over: null, kills: 0, time: 0,
      towers: [], enemies: [], projs: [], fx: [], queue: [], wt: 0, nextId: 1, field: null };
    const key = (x, y) => y * COLS + x;
    const blockedSet = extra => {
      const s = new Set(); for (const t of g.towers) if (TD.TOWER[t.type].block) s.add(key(t.cx, t.cy));
      if (extra) s.add(key(extra[0], extra[1])); return s;
    };
    const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    function bfs(blocked) {                         // 도착 칸에서 거꾸로 퍼지는 거리장(칸 수)
      const f = new Array(COLS * ROWS).fill(Infinity), q = [EX]; f[key(EX[0], EX[1])] = 0;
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
    g.blocked = blockedSet(); g.field = bfs(g.blocked);
    const recompute = () => { g.blocked = blockedSet(); g.field = bfs(g.blocked); };
    const cellOf = (x, y) => [Math.floor(x / CELL), Math.floor(y / CELL)];
    function nextCell(cx, cy, field) {              // 이웃 중 거리장이 가장 작은 칸
      let best = null, bv = field[key(cx, cy)];
      for (const [dx, dy] of DIRS) { const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const v = field[key(nx, ny)]; if (v < bv) { bv = v; best = [nx, ny]; } }
      return best;
    }
    g.routeLen = () => g.field[key(SP[0], SP[1])];
    g.route = () => { const r = [cc(SP[0], SP[1])]; let c = SP.slice(), n; while ((n = nextCell(c[0], c[1], g.field))) { r.push(cc(n[0], n[1])); c = n; } return r; };

    /* 이동 시뮬(예측용 공용): 상태 {x,y,cx,cy,tx,ty}를 dist px 만큼 앞으로 */
    function walk(st, dist, field) {
      while (dist > 0 && st.tx != null) {
        const [px, py] = cc(st.tx, st.ty), d = Math.hypot(px - st.x, py - st.y);
        if (d <= dist) { st.x = px; st.y = py; dist -= d; st.cx = st.tx; st.cy = st.ty; const n = nextCell(st.cx, st.cy, field); if (n) { st.tx = n[0]; st.ty = n[1]; } else { st.tx = null; } }
        else { st.hx = (px - st.x) / d; st.hy = (py - st.y) / d; st.x += st.hx * dist; st.y += st.hy * dist; dist = 0; }
      }
      return st;
    }
    const predict = (e, d) => {
      if (e.def.fly) { const [ex, ey] = cc(EX[0], EX[1]), L = Math.hypot(ex - e.x, ey - e.y) || 1, k = Math.min(1, d / L); return [e.x + (ex - e.x) * k, e.y + (ey - e.y) * k]; }
      const st = walk({ x: e.x, y: e.y, cx: e.cx, cy: e.cy, tx: e.tx, ty: e.ty }, d, g.field); return [st.x, st.y];
    };

    g.towerAt = (cx, cy) => g.towers.find(t => t.cx === cx && t.cy === cy);
    g.canPlace = (type, cx, cy) => {
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return '맵 밖이에요';
      if (g.towerAt(cx, cy)) return '이미 무언가 있어요';
      if ((cx === SP[0] && cy === SP[1]) || (cx === EX[0] && cy === EX[1])) return '출발·도착 칸은 비워 둬요';
      const def = TD.TOWER[type];
      if (g.gold < def.cost) return '자원이 부족해요';
      if (def.block) {
        for (const e of g.enemies) if (!e.def.fly) { const [x, y] = cellOf(e.x, e.y); if (x === cx && y === cy) return '적이 서 있어요'; }
        const f = bfs(blockedSet([cx, cy]));
        if (f[key(SP[0], SP[1])] === Infinity) return '길을 완전히 막을 수는 없어요';
        for (const e of g.enemies) if (!e.def.fly) { const [x, y] = cellOf(e.x, e.y); if (f[key(x, y)] === Infinity) return '적이 갇혀서 설치할 수 없어요'; }
      }
      return '';
    };
    g.place = (type, cx, cy) => {
      if (g.canPlace(type, cx, cy)) return null;
      g.gold -= TD.TOWER[type].cost;
      const [x, y] = cc(cx, cy);
      const t = { id: g.nextId++, type, cx, cy, x, y, lv: 1, branch: null, cd: 0.3, spent: TD.TOWER[type].cost };
      g.towers.push(t); recompute(); return t;
    };
    g.canUpgrade = t => (TD.TOWER[t.type].block ? '강화할 수 없어요' : t.lv >= 3 ? '최고 단계예요' : g.gold < upCost(t) ? '자원이 부족해요' : '');
    g.upgrade = (t, branch) => {
      if (g.canUpgrade(t)) return false;
      if (t.lv === 2 && branch !== 'a' && branch !== 'b') return false;
      const c = upCost(t); g.gold -= c; t.spent += c; t.lv++; if (t.lv === 3) t.branch = branch; return true;
    };
    g.sell = t => { g.gold += Math.round(t.spent * 0.7); g.towers.splice(g.towers.indexOf(t), 1); recompute(); };

    g.startWave = () => {
      if (g.running || g.over || g.wave >= TD.WAVES.length) return false;
      const w = TD.WAVES[g.wave]; g.queue = []; let t0 = 0;
      for (const [type, n, gap] of w) { for (let i = 0; i < n; i++) g.queue.push({ t: t0 + i * gap, type }); t0 += (n - 1) * gap + 1.5; }
      g.queue.sort((a, b) => a.t - b.t);
      g.wave++; g.running = true; g.wt = 0; return true;
    };

    function hurt(e, d, kind) {
      if (!e.alive) return;
      if (kind === 'direct') d *= e.def.armor;
      if (kind === 'heat') d *= e.def.heat;
      e.hp -= d; e.hit = 0.12;
      if (e.hp <= 0) { e.alive = false; g.gold += e.def.reward; g.kills++; g.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, txt: '+' + e.def.reward }); }
    }
    const exitC = cc(EX[0], EX[1]);

    g.step = dt => {
      if (g.over) return;
      g.time += dt;
      if (g.running) {
        g.wt += dt;
        while (g.queue.length && g.queue[0].t <= g.wt) {
          const q = g.queue.shift(), def = TD.ENEMY[q.type], hm = 1.3 + 0.12 * g.wave;   // 웨이브가 갈수록 튼튼해짐
          const [x, y] = cc(SP[0], SP[1]), n = nextCell(SP[0], SP[1], g.field) || EX;
          g.enemies.push({ id: g.nextId++, type: q.type, def, hp: def.hp * hm, maxhp: def.hp * hm, alive: true, burn: 0, burnDps: 0, slow: 1, hit: 0,
            x, y, cx: SP[0], cy: SP[1], tx: n[0], ty: n[1], hx: 1, hy: 0, rem: 0 });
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
      for (const e of g.enemies) {
        if (!e.alive) continue;
        if (e.burn > 0) { e.burn -= dt; hurt(e, e.burnDps * dt, 'heat'); if (!e.alive) continue; }
        if (e.hit > 0) e.hit -= dt;
        const step = e.def.speed * e.slow * dt;
        if (e.def.fly) {
          const dx = exitC[0] - e.x, dy = exitC[1] - e.y, d = Math.hypot(dx, dy);
          if (d <= step) { e.x = exitC[0]; e.y = exitC[1]; } else { e.x += dx / d * step; e.y += dy / d * step; e.hx = dx / d; e.hy = dy / d; }
          e.rem = Math.hypot(exitC[0] - e.x, exitC[1] - e.y);
          if (e.rem < 2) { e.alive = false; g.lives -= e.def.leak; g.fx.push({ k: 'leak', x: e.x - 20, y: e.y, t: 0 }); }
        } else {
          if (e.tx != null && g.blocked.has(key(e.tx, e.ty))) { e.tx = e.cx; e.ty = e.cy; }     // 앞에 벽이 생기면 되돌아가 길을 다시 찾음
          if (e.tx == null || (e.tx === e.cx && e.ty === e.cy && Math.hypot(cc(e.cx, e.cy)[0] - e.x, cc(e.cx, e.cy)[1] - e.y) < 0.5)) {
            const n = nextCell(e.cx, e.cy, g.field); if (n) { e.tx = n[0]; e.ty = n[1]; }
          }
          walk(e, step, g.field); if (e.hx == null) e.hx = 1;
          if (e.cx === EX[0] && e.cy === EX[1]) { e.alive = false; g.lives -= e.def.leak; g.fx.push({ k: 'leak', x: e.x - 20, y: e.y, t: 0 }); }
          else { const c = e.tx != null ? cc(e.tx, e.ty) : cc(e.cx, e.cy); e.rem = (g.field[key(e.tx != null ? e.tx : e.cx, e.ty != null ? e.ty : e.cy)] || 0) * CELL + Math.hypot(c[0] - e.x, c[1] - e.y); }
        }
      }
      for (const t of g.towers) {
        if (t.type === 'slide' || t.type === 'wall') continue;
        const s = stat(t); t.cd -= dt;
        if (t.cd > 0) continue;
        let best = null;
        for (const e of g.enemies) {
          if (!e.alive || Math.hypot(e.x - t.x, e.y - t.y) > s.range) continue;
          if (t.type !== 'fire' && e.def.fly) continue;
          if (!best || e.rem < best.rem) best = e;
        }
        if (!best) continue;
        t.cd = s.cd; t.aim = Math.atan2(best.y - t.y, best.x - t.x);
        if (t.type === 'catapult') {
          const d0 = Math.hypot(best.x - t.x, best.y - t.y), T = Math.max(0.35, d0 / s.vh);
          const pr = predict(best, best.def.speed * best.slow * T);
          const T2 = Math.max(0.35, Math.hypot(pr[0] - t.x, pr[1] - t.y) / s.vh);
          const pr2 = predict(best, best.def.speed * best.slow * T2);
          g.projs.push({ k: 'rock', x0: t.x, y0: t.y, tx: pr2[0], ty: pr2[1], t: 0, T: T2, dmg: s.dmg, splash: s.splash });
        } else if (t.type === 'log') {
          const px = best.x, py = best.y;
          g.fx.push({ k: 'log', x0: t.x, y0: t.y, x1: px, y1: py, t: 0 });
          for (const e of g.enemies) if (e.alive && !e.def.fly && Math.hypot(e.x - px, e.y - py) <= s.rad) {
            hurt(e, s.dmg, 'direct');
            if (e.alive) {                           // 충격량 J → 밀린 거리 = J/질량(벽에 닿으면 멈춤)
              let back = s.J / e.def.mass;
              while (back > 0) { const k = Math.min(4, back), nx = e.x - e.hx * k, ny = e.y - e.hy * k, [qx, qy] = cellOf(nx, ny);
                if (qx < 0 || qy < 0 || qx >= COLS || qy >= ROWS || g.blocked.has(key(qx, qy))) break; e.x = nx; e.y = ny; back -= k; }
              const [qx, qy] = cellOf(e.x, e.y); e.cx = qx; e.cy = qy; const n = nextCell(qx, qy, g.field); if (n) { e.tx = n[0]; e.ty = n[1]; } else { e.tx = null; }
            }
          }
        } else if (t.type === 'fire') {
          const d0 = Math.hypot(best.x - t.x, best.y - t.y);
          g.projs.push({ k: 'arrow', x0: t.x, y0: t.y, e: best, t: 0, T: Math.max(0.08, d0 / 320), dmg: s.dmg, burn: s.burn, burnT: s.burnT });
        }
      }
      for (const p of g.projs) {
        p.t += dt;
        if (p.t < p.T) continue;
        p.done = true;
        if (p.k === 'rock') {
          g.fx.push({ k: 'boom', x: p.tx, y: p.ty, t: 0, r: p.splash });
          for (const e of g.enemies) if (e.alive && !e.def.fly && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash) hurt(e, p.dmg, 'direct');
        } else if (p.e.alive) {
          hurt(p.e, p.dmg, 'direct');
          if (p.e.alive) { p.e.burn = p.burnT; p.e.burnDps = Math.max(p.e.burnDps, p.burn); }
        }
      }
      g.projs = g.projs.filter(p => !p.done);
      g.enemies = g.enemies.filter(e => e.alive);
      for (const f of g.fx) f.t += dt;
      g.fx = g.fx.filter(f => f.t < 0.7);
      if (g.lives <= 0) { g.lives = 0; g.over = 'lose'; g.running = false; return; }
      if (g.running && !g.queue.length && !g.enemies.length) {
        g.running = false; g.gold += 10 + g.wave * 2;
        if (g.wave >= TD.WAVES.length) g.over = 'win';
      }
    };
    g.score = () => g.lives * 100 + g.gold + g.kills * 5;
    g.stars = () => (g.over !== 'win' ? 0 : g.lives >= 11 ? 3 : g.lives >= 7 ? 2 : 1);
    return g;
  };
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);

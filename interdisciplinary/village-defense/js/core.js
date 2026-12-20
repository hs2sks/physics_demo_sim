/* core.js — 마을 수비대 TD 판정 로직(화면 없음, node에서도 시험). 좌표는 px, 칸 40px, 맵 16×9칸. */
(function (root) {
  'use strict';
  const TD = root.TD = root.TD || {};
  const CELL = 40, COLS = 16, ROWS = 9;
  TD.CELL = CELL; TD.COLS = COLS; TD.ROWS = ROWS;

  /* 경로(칸 좌표 꼭짓점). 적은 이 선 위로만 움직인다. */
  const WAY = [[-1, 1], [12, 1], [12, 4], [3, 4], [3, 7], [16, 7]];
  const pts = WAY.map(p => [p[0] * CELL + CELL / 2, p[1] * CELL + CELL / 2]);
  const segLen = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segLen.push(l); total += l; }
  TD.PATH_LEN = total; TD.WAY_PTS = pts;
  function posAt(d) {
    d = Math.max(0, Math.min(total, d));
    for (let i = 0; i < segLen.length; i++) {
      if (d <= segLen[i] || i === segLen.length - 1) {
        const f = segLen[i] ? d / segLen[i] : 0, a = pts[i], b = pts[i + 1];
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      }
      d -= segLen[i];
    }
    return pts[pts.length - 1];
  }
  TD.posAt = posAt;
  const pathCells = new Set();                     // 경로가 지나는 칸 "cx,cy"
  for (let i = 1; i < WAY.length; i++) {
    const a = WAY[i - 1], b = WAY[i], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let k = 0; k <= n; k++) pathCells.add(Math.round(a[0] + (b[0] - a[0]) * k / n) + ',' + Math.round(a[1] + (b[1] - a[1]) * k / n));
  }
  TD.isPath = (cx, cy) => pathCells.has(cx + ',' + cy);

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
      base: { range: 140, cd: 1.9, dmg: 7, splash: 46, vh: 150 },
      desc: '포물선으로 돌을 던져 땅 위 적을 범위로 맞혀요. 적의 속도를 계산해 앞 지점을 겨냥하지만, 날아가는 동안 적이 느려지거나 꺾이면 빗나가요. 공중 적은 못 맞혀요.',
      up2: { label: '큰 돌 (피해 +60%, 범위 +15%)', mod: { dmg: 1.6, splash: 1.15 } },
      a: { label: '확산탄 (범위 ×1.6)', mod: { splash: 1.6 } },
      b: { label: '정밀 투석 (사거리 +30%, 피해 +40%)', mod: { range: 1.3, dmg: 1.4 } } },
    slide: { name: '미끄럼 함정', icon: '🛝', cost: 30, place: 'path', concept: '마찰·빗면',
      base: { slow: 0.55, dps: 0 },
      desc: '경로 위에 설치해요. 지나는 땅 위 적이 거친 바닥에 마찰을 받아 느려져요. 공중 적에게는 소용없어요.',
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
      base: { range: 125, cd: 0.75, dmg: 2.2, burn: 2.5, burnT: 3 },
      desc: '화살에 불을 붙여 쏘면 맞은 적이 3초 동안 불타요. 공중 적도 맞혀요. 얼음 정령은 불 피해를 두 배로 받고, 갑옷은 화살 직접 피해를 반만 통과시켜요.',
      up2: { label: '송진 화살 (피해 +50%, 화상 +40%)', mod: { dmg: 1.5, burn: 1.4 } },
      a: { label: '기름 화살 (화상 ×2.2)', mod: { burn: 2.2 } },
      b: { label: '연발 활 (재사용 시간 ×0.5)', mod: { cd: 0.5 } } },
  };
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
    const g = { gold: 130, lives: 12, wave: 0, running: false, over: null, kills: 0, time: 0,
      towers: [], enemies: [], projs: [], fx: [], queue: [], wt: 0, nextId: 1, log: [] };

    g.towerAt = (cx, cy) => g.towers.find(t => t.cx === cx && t.cy === cy);
    g.canPlace = (type, cx, cy) => {
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return '맵 밖이에요';
      if (g.towerAt(cx, cy)) return '이미 무언가 있어요';
      const def = TD.TOWER[type], onPath = TD.isPath(cx, cy);
      if (def.place === 'path' && !onPath) return '이 포탑은 경로 위에만 설치해요';
      if (def.place === 'side' && onPath) return '경로 옆 칸에 설치해요';
      if (g.gold < def.cost) return '자원이 부족해요';
      return '';
    };
    g.place = (type, cx, cy) => {
      if (g.canPlace(type, cx, cy)) return null;
      g.gold -= TD.TOWER[type].cost;
      const t = { id: g.nextId++, type, cx, cy, x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2, lv: 1, branch: null, cd: 0.3, spent: TD.TOWER[type].cost };
      g.towers.push(t); return t;
    };
    g.canUpgrade = t => (t.lv >= 3 ? '최고 단계예요' : g.gold < upCost(t) ? '자원이 부족해요' : '');
    g.upgrade = (t, branch) => {
      if (g.canUpgrade(t)) return false;
      if (t.lv === 2 && branch !== 'a' && branch !== 'b') return false;
      const c = upCost(t); g.gold -= c; t.spent += c; t.lv++; if (t.lv === 3) t.branch = branch; return true;
    };
    g.sell = t => { g.gold += Math.round(t.spent * 0.7); g.towers.splice(g.towers.indexOf(t), 1); };

    g.startWave = () => {
      if (g.running || g.over || g.wave >= TD.WAVES.length) return false;
      const w = TD.WAVES[g.wave]; g.queue = []; let t0 = 0;
      for (const [type, n, gap] of w) { for (let i = 0; i < n; i++) g.queue.push({ t: t0 + i * gap, type }); t0 += (n - 1) * gap + 1.5; }
      g.queue.sort((a, b) => a.t - b.t);
      g.wave++; g.running = true; g.wt = 0; return true;
    };

    const pos = e => posAt(e.dist);
    function hurt(e, d, kind) {                    // kind: 'direct'|'heat'|'plain'
      if (!e.alive) return;
      if (kind === 'direct') d *= e.def.armor;
      if (kind === 'heat') d *= e.def.heat;
      e.hp -= d; e.hit = 0.12;
      if (e.hp <= 0) { e.alive = false; g.gold += e.def.reward; g.kills++; g.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, txt: '+' + e.def.reward }); }
    }

    g.step = dt => {
      if (g.over) return;
      g.time += dt;
      if (g.running) {
        g.wt += dt;
        while (g.queue.length && g.queue[0].t <= g.wt) {
          const q = g.queue.shift(), def = TD.ENEMY[q.type], hm = 1.3 + 0.12 * g.wave;   // 웨이브가 갈수록 튼튼해짐
          const e = { id: g.nextId++, type: q.type, def, hp: def.hp * hm, maxhp: def.hp * hm, dist: 0, alive: true, burn: 0, burnDps: 0, slow: 1, hit: 0, x: pts[0][0], y: pts[0][1] };
          g.enemies.push(e);
        }
      }
      /* 미끄럼 함정 → 느려짐 */
      for (const e of g.enemies) e.slow = 1;
      for (const t of g.towers) if (t.type === 'slide') {
        const s = stat(t);
        for (const e of g.enemies) if (e.alive && !e.def.fly && Math.abs(e.x - t.x) < 20 && Math.abs(e.y - t.y) < 20) {
          e.slow = Math.min(e.slow, s.slow);
          if (s.dps) hurt(e, s.dps * dt, 'plain');
        }
      }
      for (const e of g.enemies) {
        if (!e.alive) continue;
        if (e.burn > 0) { e.burn -= dt; hurt(e, e.burnDps * dt, 'heat'); if (!e.alive) continue; }
        e.dist += e.def.speed * e.slow * dt;
        if (e.hit > 0) e.hit -= dt;
        const p = pos(e); e.x = p[0]; e.y = p[1];
        if (e.dist >= total) { e.alive = false; g.lives -= e.def.leak; g.fx.push({ k: 'leak', x: e.x - 20, y: e.y, t: 0 }); }
      }
      /* 포탑 발사 */
      for (const t of g.towers) {
        if (t.type === 'slide') continue;
        const s = stat(t); t.cd -= dt;
        if (t.cd > 0) continue;
        let best = null;
        for (const e of g.enemies) {
          if (!e.alive || Math.hypot(e.x - t.x, e.y - t.y) > s.range) continue;
          if (t.type !== 'fire' && e.def.fly) continue;          // 돌·통나무는 공중 적에게 안 닿음
          if (!best || e.dist > best.dist) best = e;
        }
        if (!best) continue;
        t.cd = s.cd; t.aim = Math.atan2(best.y - t.y, best.x - t.x);
        if (t.type === 'catapult') {
          const d0 = Math.hypot(best.x - t.x, best.y - t.y), T = Math.max(0.35, d0 / s.vh);
          const pr = posAt(best.dist + best.def.speed * best.slow * T);   // 앞 지점 겨냥(속도 예측)
          const dd = Math.hypot(pr[0] - t.x, pr[1] - t.y), T2 = Math.max(0.35, dd / s.vh);
          const pr2 = posAt(best.dist + best.def.speed * best.slow * T2);
          g.projs.push({ k: 'rock', x0: t.x, y0: t.y, tx: pr2[0], ty: pr2[1], t: 0, T: T2, dmg: s.dmg, splash: s.splash });
        } else if (t.type === 'log') {
          const px = best.x, py = best.y;
          g.fx.push({ k: 'log', x0: t.x, y0: t.y, x1: px, y1: py, t: 0 });
          for (const e of g.enemies) if (e.alive && !e.def.fly && Math.hypot(e.x - px, e.y - py) <= s.rad) {
            hurt(e, s.dmg, 'direct');
            if (e.alive) { e.dist = Math.max(0, e.dist - s.J / e.def.mass); const p = pos(e); e.x = p[0]; e.y = p[1]; }
          }
        } else if (t.type === 'fire') {
          const d0 = Math.hypot(best.x - t.x, best.y - t.y);
          g.projs.push({ k: 'arrow', x0: t.x, y0: t.y, e: best, t: 0, T: Math.max(0.08, d0 / 320), dmg: s.dmg, burn: s.burn, burnT: s.burnT });
        }
      }
      /* 투사체 */
      for (const p of g.projs) {
        p.t += dt;
        if (p.t < p.T) continue;
        p.done = true;
        if (p.k === 'rock') {
          g.fx.push({ k: 'boom', x: p.tx, y: p.ty, t: 0, r: p.splash });
          for (const e of g.enemies) if (e.alive && !e.def.fly && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash) hurt(e, p.dmg, 'direct');
        } else if (p.e.alive) {
          hurt(p.e, p.dmg, 'direct');
          if (p.e.alive) { p.e.burn = p.burnT; p.e.burnDps = Math.max(p.e.burnDps * (p.e.burn > 0 ? 1 : 0), p.burn); }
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

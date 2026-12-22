/* helper.js — 도우미(불쇠): 지금 상황을 보고 힌트·강화·설치 위치를 추천한다. 판정 코어와 같이 node에서 시험 가능. */
(function (root) {
  'use strict';
  const TD = root.TD || (root.TD = {});
  const AA = ['fire', 'spear', 'crossbow', 'archi', 'newton'];                        // 공중 적을 맞히는 포탑
  const eul = w => { const ch = w.charCodeAt(w.length - 1) - 0xAC00; return w + ((ch >= 0 && ch <= 11171 && ch % 28) ? '을' : '를'); };   // 받침에 따라 을/를
  const nextTypes = g => [...new Set((g.running ? g.waveInfo(g.wave) : g.waveInfo(Math.min(g.wave + 1, TD.WAVE_N))).map(x => x[0]))];

  /* 길 위 칸을 사거리 안에 가장 많이 담는 빈 칸(설치 추천) */
  TD.bestSpot = function (g, type) {
    if (type === 'forge') {                       // 대장간: 옆에 공격 장비가 가장 많은 칸
      let best = null, bs = 0; const near = g.towers.filter(t => TD.TOWER[t.type].base.range || t.type === 'slide');
      for (let y = 0; y < g.ROWS; y++) for (let x = 0; x < g.COLS; x++) { if (g.canPlace(type, x, y)) continue;
        const sc = near.filter(t => t.buff <= 1 && Math.abs(t.cx - x) <= 1 && Math.abs(t.cy - y) <= 1).length; if (sc > bs) { bs = sc; best = [x, y]; } }
      return best;
    }
    const rc = g.routes().flat(), rng = TD.TOWER[type].base.range || 0; let best = null, bs = -1;
    /* 이 스테이지에 날아오는 적이 나오면, 출발~출구 직선도 지킬 곳으로 센다(공중을 맞히는 포탑만) */
    if (AA.includes(type) && g.stage.pool.some(p => TD.ENEMY[p[0]].fly)) for (const s of g.spawns) {
      const ex = g.exits.reduce((m, e) => Math.hypot(e[0] - s[0], e[1] - s[1]) < Math.hypot(m[0] - s[0], m[1] - s[1]) ? e : m);
      const n = Math.ceil(Math.hypot(ex[0] - s[0], ex[1] - s[1]) * 2);
      for (let i = 0; i <= n; i++) rc.push([(s[0] + (ex[0] - s[0]) * i / n) * TD.CELL + 20, (s[1] + (ex[1] - s[1]) * i / n) * TD.CELL + 20]);
    }
    for (let y = 0; y < g.ROWS; y++) for (let x = 0; x < g.COLS; x++) {
      if (g.canPlace(type, x, y)) continue;
      const px = x * TD.CELL + 20, py = y * TD.CELL + 20; let sc = 0;
      if (type === 'slide') { sc = rc.some(p => Math.abs(p[0] - px) < 1 && Math.abs(p[1] - py) < 1) ? 1 : 0; }
      else for (const p of rc) if (Math.hypot(p[0] - px, p[1] - py) <= rng) sc++;
      if (sc > bs) { bs = sc; best = [x, y]; }
    }
    return best;
  };

  /* 조언 목록: [{id, prio(클수록 먼저), text, focus:{cell:[x,y]}|{shop:type}|{wave:true}}] */
  TD.advice = function (g) {
    const out = [], E = TD.ENEMY, T = TD.TOWER, built = g.stats.built, tw = g.towers.filter(t => T[t.type].base.range || t.type === 'slide');
    const has = ty => tw.some(t => t.type === ty), types = nextTypes(g), prep = !g.running;
    const add = (id, prio, text, focus) => out.push({ id, prio, text, focus });

    if (g.lives <= g.maxLives * 0.4) add('low', 90, '🏕️ 마을 에너지가 위험해요! 출구 가까운 길목에 포탑이나 함정을 더해 보세요.', { cell: null });
    /* 다음 웨이브 상성 */
    for (const ty of types) {
      const d = E[ty];
      if (d.fly && !AA.some(has)) add('fly' + ty, 85, `${d.icon} ${d.name}는 하늘을 날아요. 땅 함정·투석기·통나무는 안 닿아요. 🔥불화살이나 🔱투창이 필요해요!`, { shop: g.avail.includes('fire') ? 'fire' : null });
      else if (d.heat < 0.5 && !tw.some(t => ['catapult', 'log', 'spear', 'lever', 'crossbow'].includes(t.type))) add('heat' + ty, 80, `${d.icon} ${d.name}는 열에 거의 면역이에요. 불화살 대신 🪨투석기·🪵통나무·🔱투창을 쓰세요.`, { shop: ['catapult', 'spear', 'log'].find(k => g.avail.includes(k)) || null });
      else if (d.shield) add('shield' + ty, 75, `${d.icon} ${d.name}는 앞의 방패로 막아요. 길을 꺾어 옆이나 뒤를 때리는 자리에 포탑을 두세요.${g.avail.includes('crossbow') ? ' 🏹석궁은 빈틈이 보이는 놈을 골라 쏴요.' : ''}`, {});
      else if (d.armor < 1 && g.avail.includes('spear') && !has('spear')) add('arm' + ty, 70, `${d.icon} ${d.name}는 갑옷이 두꺼워요. 뾰족한 🔱투창은 압력(힘÷면적)이 커서 갑옷을 더 잘 뚫어요.`, { shop: 'spear' });
      else if (d.heat > 1 && g.avail.includes('fire') && !has('fire')) add('ice' + ty, 70, `${d.icon} ${d.name}는 열에 약해요. 🔥불화살이 효과적이에요(불 피해 ×2).`, { shop: 'fire' });
      else if (d.speed >= 85 && (g.avail.includes('slide') || g.avail.includes('log')) && !has('slide') && !has('log')) add('fast' + ty, 60, `${d.icon} ${d.name}는 아주 빨라요. 🛝미끄럼 함정으로 느리게 하거나 🪵통나무로 밀어내요.`, { shop: g.avail.includes('slide') ? 'slide' : 'log' });
      else if ((d.mass >= 6) && g.avail.includes('slide') && !has('slide')) add('heavy' + ty, 60, `${d.icon} ${d.name}는 너무 무거워 밀리지 않아요. 🛝미끄럼으로 느리게 하고 오래 때려요.`, { shop: 'slide' });
    }
    /* 길 길이 */
    const base = TD.baseLen ? TD.baseLen(g) : null;
    if (prep && g.avail.includes('wall') && g.stats.walls < 4 && g.routeLen() < 24 && g.wave >= 1) add('maze', 55, '🧱 벽으로 길을 더 꼬불꼬불 만들어 보세요. 길이 길수록 포탑이 더 오래 쏴요. (지금 길 ' + g.routeLen() + '칸)', { shop: 'wall' });
    /* 아직 안 쓴 새 포탑 */
    for (const ty of g.avail) if (ty !== 'wall' && !built[ty] && g.wave >= 2 && g.stage.towers.includes(ty)) add('new' + ty, 65, `${T[ty].icon} ${eul(T[ty].name)} 아직 안 썼어요! [${T[ty].concept}] 이 스테이지의 새 포탑이에요.`, { shop: ty });
    /* 자원 → 강화 / 신규 설치 */
    if (prep) {
      const ups = g.towers.filter(t => T[t.type].up2 && !g.canUpgrade(t)).sort((a, b) => (b.shots || 0) - (a.shots || 0) || a.lv - b.lv);
      if (ups.length) { const t = ups[0]; add('up' + t.id + '_' + t.lv, 75, t.lv === 2 ? `⬆ ${T[t.type].icon} ${eul(T[t.type].name)} 3단계로! 두 갈래 중 하나를 고를 수 있어요.` : `⬆ ${T[t.type].icon} ${T[t.type].name}(이)가 ${t.shots || 0}번 쐈어요. 강화하면 더 강해져요.`, { cell: [t.cx, t.cy] }); }
      else {
        const attack = g.avail.filter(k => !['wall', 'slide', 'forge'].includes(k) && g.gold >= g.cost(k)).sort((a, b) => (built[a] || 0) - (built[b] || 0));
        if (attack.length && g.gold >= 90) { const sp = TD.bestSpot(g, attack[0]); if (sp) add('buy' + attack[0], 50, `🪙 자원이 모였어요! ${T[attack[0]].icon} ${eul(T[attack[0]].name)} 반짝이는 칸에 세워 보세요(길이 사거리에 많이 들어와요).`, { cell: sp, shop: attack[0] }); }
      }
      /* 놀고 있는 포탑 */
      const idle = tw.filter(t => T[t.type].base.range && g.wave >= 3 && g.wave - t.born >= 2 && !t.shots);
      if (idle.length) add('idle' + idle[0].id, 58, `${T[idle[0].type].icon} 이 포탑은 한 번도 못 쐈어요. 적이 사거리 안으로 안 지나가나 봐요. 팔고(70% 환급) 길 가까이에 다시 세워 보세요.`, { cell: [idle[0].cx, idle[0].cy] });
    }
    out.sort((a, b) => b.prio - a.prio);
    return out;
  };
  /* 일반 팁(조언이 없을 때 💡을 눌렀을 때) */
  TD.TIPS = ['적을 직접 눌러 약점을 확인해 보세요.', '길이 길수록 오래 맞아요. 길을 막지 않는 선에서 벽으로 꼬아 보세요.', '준비 시간에 일찍 시작하면 보너스 🪙가 붙어요.', '같은 포탑만 쓰기보다 적 성질에 맞게 섞어요.', '3단계 강화는 두 갈래 중 하나를 골라요. 다음 웨이브에 맞는 쪽을 고르세요.'];
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);

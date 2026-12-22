/* save.js — 이 기기의 진행 저장(스테이지별 난이도 별·최고점, 재화). 서버 백업은 M6. */
(function (root) {
  'use strict';
  const TD = root.TD, K = 'vd.td.save2', mem = { v: null };
  function load() { if (mem.v) return mem.v; let v = null; try { v = JSON.parse(localStorage.getItem(K)); } catch (e) {} mem.v = v && v.stages ? v : { stages: {}, wallet: { gold: 0, gem: 0, dia: 0 } };
    const P = mem.v.player = mem.v.player || { xp: 0, lv: 1, sp: 0 }; P.sk = P.sk || {}; mem.v.mastery = mem.v.mastery || {};   // 옛 저장에도 성장 칸을 채움
    return mem.v; }
  function put() { try { localStorage.setItem(K, JSON.stringify(mem.v)); } catch (e) { /* 저장 불가면 이번 접속만 유지 */ } }
  const S = TD.save = {
    get: load,
    flush: put,
    rec(n, d) { const s = load().stages[n]; return (s && s[d]) || null; },
    bestStars(n) { const s = load().stages[n]; return s ? Math.max(0, ...Object.values(s).map(x => x.stars)) : 0; },
    cleared(n) { const s = load().stages[n]; return !!s && Object.keys(s).length > 0; },
    battle() {                                   // 전투 스킬: 가진 것·장착한 것(?open=1 시험이면 모두 가진 것으로)
      const v = load(); v.battle = v.battle || { owned: {}, equip: [] }; const B = v.battle;
      if (/[?&]open=1/.test(location.search)) { const owned = {}; TD.BKEYS.forEach(k => { owned[k] = true; }); return { owned, equip: B.equip.length ? B.equip : TD.BKEYS.slice(0, TD.BSLOTS) }; }
      B.equip = B.equip.filter(k => B.owned[k]);    // 시험 모드에서 장착만 해 둔 것은 일반 모드에서 뺀다
      return B;
    },
    skillBuy(id) { const v = load(), B = S.battle(), c = TD.BSKILL[id].cost; if (B.owned[id] || v.wallet.gem < c) return false; v.wallet.gem -= c; B.owned[id] = true; if (B.equip.length < TD.BSLOTS) B.equip.push(id); put(); return true; },
    skillEquip(id) { const cur = S.battle(); if (!cur.owned[id]) return; const eq = cur.equip.slice(), i = eq.indexOf(id); if (i >= 0) eq.splice(i, 1); else if (eq.length < TD.BSLOTS) eq.push(id); load().battle.equip = eq; put(); },   // 시험 모드의 '전부 보유'는 저장하지 않는다
    shop() { const v = load(); v.shop = v.shop || { stock: {}, gear: {}, on: [] }; return v.shop; },
    buy(id) { const v = load(), B = S.shop(), d = TD.SHOP[id]; if (v.wallet[d.cur] < d.cost || (d.kind === 'gear' && B.gear[id])) return false; v.wallet[d.cur] -= d.cost;
      if (d.kind === 'use') B.stock[id] = (B.stock[id] || 0) + 1; else { B.gear[id] = true; if (B.on.length < TD.GSLOTS) B.on.push(id); } put(); return true; },
    gearToggle(id) { const B = S.shop(); if (!B.gear[id]) return; const i = B.on.indexOf(id); if (i >= 0) B.on.splice(i, 1); else if (B.on.length < TD.GSLOTS) B.on.push(id); put(); },
    useBoosts() { const B = S.shop(), r = { gold: 0, life: 0, names: [] }; TD.SKEYS.forEach(k => { const d = TD.SHOP[k]; if (d.kind === 'use' && B.stock[k] > 0) { B.stock[k]--; r.gold += d.gold || 0; r.life += d.life || 0; r.names.push(d.name); } }); if (r.names.length) put(); return r; },
    dia() { return /[?&]open=1/.test(location.search) ? 99 : load().wallet.dia; },                 // ?open=1 시험에서는 다이아를 쓰지 않는다
    spendDia() { if (/[?&]open=1/.test(location.search)) return true; const w = load().wallet; if (w.dia < 1) return false; w.dia--; put(); return true; },
    growth() {                                   // 스킬·숙련을 전투 배율로
      const v = load(), k = id => v.player.sk[id] || 0, per = id => TD.SKILLS.find(x => x.id === id).per;
      const gear = {}; S.shop().on.forEach(id => { const m = TD.SHOP[id].mod; for (const t in m) { gear[t] = gear[t] || {}; for (const key in m[t]) gear[t][key] = (gear[t][key] || 1) * m[t][key]; } });
      return { gear, startGold: 1 + per('b1') * k('b1'), cost: 1 - per('b2') * k('b2'), dmg: 1 + per('c1') * k('c1'), range: 1 + per('c2') * k('c2'), reward: 1 + per('w1') * k('w1'), prep: per('w2') * k('w2'), mast: Object.assign({}, v.mastery) };
    },
    addXP(x) { const P = load().player; let up = 0; P.xp += x; while (P.xp >= TD.xpNeed(P.lv)) { P.xp -= TD.xpNeed(P.lv); P.lv++; P.sp++; up++; } put(); return up; },
    skillUp(id) { const P = load().player; if (P.sp < 1 || (P.sk[id] || 0) >= TD.SKILL_MAX) return false; P.sk[id] = (P.sk[id] || 0) + 1; P.sp--; put(); return true; },
    skillReset() { const P = load().player; let n = 0; for (const k in P.sk) n += P.sk[k]; P.sk = {}; P.sp += n; put(); },
    masteryUp(t) { const v = load(), l = v.mastery[t] || 0, c = TD.masteryCost(l); if (l >= TD.MASTERY_MAX || v.wallet.gold < c) return false; v.wallet.gold -= c; v.mastery[t] = l + 1; put(); return true; },
    hero(k) { return /[?&]open=1/.test(location.search) || !!((load().heroes || {})[k]); },
    loadFor(n) { return (load().loadout || {})[n] || null; },
    setLoad(n, list) { const v = load(); v.loadout = v.loadout || {}; if (list) v.loadout[n] = list; else delete v.loadout[n]; put(); },
    heroes() { return TD.HEROES.filter(k => S.hero(k)); },
    heroPicked() { const own = S.heroes(), p = load().heroPick; return own.includes(p) ? p : own[0] || null; },
    heroPick(k) { if (!S.hero(k)) return; load().heroPick = k; put(); },
    heroBuy(k) { const v = load(), c = TD.HERO_GEM[k]; if (!c || S.hero(k) || v.wallet.gem < c) return false; v.wallet.gem -= c; v.heroes = v.heroes || {}; v.heroes[k] = true; v.heroPick = k; put(); return true; },
    unlocked(n) { return n === 1 || /[?&]open=1/.test(location.search) || S.cleared(n - 1); },
    totalStars() { let t = 0; for (const k in load().stages) for (const d in load().stages[k]) t += load().stages[k][d].stars; return t; },
    /* 승리 기록 → 보상 반환 */
    win(n, d, g) {
      const v = load(), st = TD.stage(n), D = TD.DIFF[d], stars = g.stars(), old = (v.stages[n] || {})[d];
      const prev = old ? old.stars : 0, gainStars = Math.max(0, stars - prev);
      const gold = Math.round((60 + n * 15) * D.reward) + (old ? 0 : 40);
      const gem = gainStars * (d === 'hard' ? 2 : 1);
      const dia = ((!old && st.boss) ? (d === 'hard' ? 2 : 1) : 0) + (stars === 3 && prev < 3 ? 1 : 0);   // 별 3개를 처음 받으면 +1
      v.stages[n] = v.stages[n] || {};
      v.stages[n][d] = { stars: Math.max(prev, stars), best: Math.max(old ? old.best : 0, g.score()) };
      const xp = 30 + n * 8 + stars * 12 + (old ? 0 : 20) + ((!old && st.boss) ? 30 : 0); const lvUp = S.addXP(xp);
      v.heroes = v.heroes || {}; const newHero = (n === 5 && !v.heroes.archi) ? 'archi' : null; if (newHero) v.heroes.archi = true;
      v.wallet.gold += gold; v.wallet.gem += gem; v.wallet.dia += dia; put();
      return { gold, gem, dia, stars, gainStars, first: !old, newHero, xp, lvUp };
    },
  };
})(window);

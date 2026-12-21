/* save.js — 이 기기의 진행 저장(스테이지별 난이도 별·최고점, 재화). 서버 백업은 M6. */
(function (root) {
  'use strict';
  const TD = root.TD, K = 'vd.td.save2', mem = { v: null };
  function load() { if (mem.v) return mem.v; let v = null; try { v = JSON.parse(localStorage.getItem(K)); } catch (e) {} mem.v = v && v.stages ? v : { stages: {}, wallet: { gold: 0, gem: 0, dia: 0 } }; return mem.v; }
  function put() { try { localStorage.setItem(K, JSON.stringify(mem.v)); } catch (e) { /* 저장 불가면 이번 접속만 유지 */ } }
  const S = TD.save = {
    get: load,
    flush: put,
    rec(n, d) { const s = load().stages[n]; return (s && s[d]) || null; },
    bestStars(n) { const s = load().stages[n]; return s ? Math.max(0, ...Object.values(s).map(x => x.stars)) : 0; },
    cleared(n) { const s = load().stages[n]; return !!s && Object.keys(s).length > 0; },
    hero(k) { return /[?&]open=1/.test(location.search) || !!((load().heroes || {})[k]); },
    unlocked(n) { return n === 1 || /[?&]open=1/.test(location.search) || S.cleared(n - 1); },
    totalStars() { let t = 0; for (const k in load().stages) for (const d in load().stages[k]) t += load().stages[k][d].stars; return t; },
    /* 승리 기록 → 보상 반환 */
    win(n, d, g) {
      const v = load(), st = TD.stage(n), D = TD.DIFF[d], stars = g.stars(), old = (v.stages[n] || {})[d];
      const prev = old ? old.stars : 0, gainStars = Math.max(0, stars - prev);
      const gold = Math.round((60 + n * 15) * D.reward) + (old ? 0 : 40);
      const gem = gainStars * (d === 'hard' ? 2 : 1);
      const dia = (!old && st.boss) ? (d === 'hard' ? 2 : 1) : 0;
      v.stages[n] = v.stages[n] || {};
      v.stages[n][d] = { stars: Math.max(prev, stars), best: Math.max(old ? old.best : 0, g.score()) };
      v.heroes = v.heroes || {}; const newHero = (n === 5 && !v.heroes.archi) ? 'archi' : null; if (newHero) v.heroes.archi = true;
      v.wallet.gold += gold; v.wallet.gem += gem; v.wallet.dia += dia; put();
      return { gold, gem, dia, stars, gainStars, first: !old, newHero };
    },
  };
})(window);

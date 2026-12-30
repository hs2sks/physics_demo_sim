/* 측정 도구 계산 로직(화면과 분리 — 시험은 웹 루트 밖) */
(function (root) {
  'use strict';
  var L = {};
  var EPS = 1e-9;
  L.round = function (v, step) { return Math.round(v / step) * step; };
  L.fix = function (v, d) { var s = v.toFixed(d); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; };
  L.randInt = function (a, b, rnd) { return a + Math.floor((rnd || Math.random)() * (b - a + 1)); };
  L.pick = function (arr, rnd) { return arr[Math.floor((rnd || Math.random)() * arr.length)]; };

  /* ───── 버니어 캘리퍼스: 아들자 n칸 = 어미자 (n−1) mm ───── */
  L.vernier = {
    spec: function (n) { return { n: n, lc: 1 / n, len: n - 1, pitch: (n - 1) / n, digits: n === 10 ? 1 : 2 }; },
    /* 아들자 i번 눈금의 위치(mm) */
    tick: function (v, n, i) { return v + i * (n - 1) / n; },
    /* 눈금 위치만 보고 읽기: 어미자 = 아들자 0의 왼쪽 눈금, 아들자 = 어미자 눈금과 가장 가까운 번호 */
    readFromTicks: function (v, n) {
      var main = Math.floor(v + EPS), best = 0, bd = 9;
      for (var i = 0; i < n; i++) {
        var x = L.vernier.tick(v, n, i), d = Math.abs(x - Math.round(x));
        if (d < bd - EPS) { bd = d; best = i; }
      }
      return { main: main, index: best, gap: bd, value: main + best / n };
    },
    diagnose: function (ans, o) {   // o = {value(참값), shown(눈금에 보이는 값), n}
      var lc = 1 / o.n, tol = lc * 0.4, near = function (a, b) { return Math.abs(a - b) < tol; };
      var s = L.vernier.readFromTicks(o.shown, o.n), zero = o.shown - o.value;
      if (near(ans, o.value)) return { ok: true, code: 'ok' };
      if (Math.abs(zero) > EPS && near(ans, o.shown)) return { ok: false, code: 'zeroMissed' };
      if (Math.abs(zero) > EPS && near(ans, o.shown + zero)) return { ok: false, code: 'zeroSign' };
      if (near(ans * 10, o.value)) return { ok: false, code: 'unitCm' };
      if (near(ans, o.value + 1) || near(ans, o.value - 1)) return { ok: false, code: 'mainOff' };
      if (o.n === 20 && s.index > 0 && (Math.abs(ans - (s.main + s.index * 0.1 - zero)) < 0.004 || Math.abs(ans - (s.main + s.index * 0.01 - zero)) < 0.004))
        return { ok: false, code: 'lcWrong' };
      if (Math.abs(ans - o.value) <= 2 * lc + tol) return { ok: false, code: 'lineOff' };
      if (Math.abs((ans - Math.floor(ans)) - (o.value - Math.floor(o.value))) < tol) return { ok: false, code: 'mainOff' };
      return { ok: false, code: 'other' };
    }
  };

  /* ───── 마이크로미터: 피치 0.5 mm, 심블 50칸 → 0.01 mm ───── */
  L.micro = {
    pitch: 0.5, div: 50, lc: 0.01,
    /* 슬리브에서 심블 앞쪽에 드러난 마지막 눈금(0.5 mm 단위) + 기준선의 심블 눈금 */
    parts: function (v) {
      var c = Math.round(v * 100);                  // 0.01 mm 정수
      var sleeveC = Math.floor(c / 50) * 50;
      return { sleeve: sleeveC / 100, thimble: c - sleeveC, value: c / 100, half: (sleeveC % 100) === 50 };
    },
    diagnose: function (ans, o) {   // o = {value, shown}
      var tol = 0.004, near = function (a, b) { return Math.abs(a - b) < tol; }, zero = o.shown - o.value;
      if (near(ans, o.value)) return { ok: true, code: 'ok' };
      if (Math.abs(zero) > EPS && near(ans, o.shown)) return { ok: false, code: 'zeroMissed' };
      if (Math.abs(zero) > EPS && near(ans, o.shown + zero)) return { ok: false, code: 'zeroSign' };
      if (near(ans, o.value - 0.5)) return { ok: false, code: 'halfMissed' };
      if (near(ans, o.value + 0.5)) return { ok: false, code: 'halfExtra' };
      if (near(ans, o.value + 1) || near(ans, o.value - 1)) return { ok: false, code: 'sleeveOff' };
      var p = L.micro.parts(o.shown);
      if (near(ans, p.sleeve + p.thimble * 0.001 - zero) || near(ans, p.sleeve + p.thimble * 0.1 - zero)) return { ok: false, code: 'lcWrong' };
      if (Math.abs(ans - o.value) <= 0.02 + tol) return { ok: false, code: 'lineOff' };
      return { ok: false, code: 'other' };
    }
  };

  /* ───── 학교용 아날로그 전류계·전압계 ───── */
  L.meter = {
    /* 단자 구성은 설정값 — 실제 계기와 다르면 여기만 고친다 */
    A: { kind: 'A', ranges: [{ id: '50m', fs: 0.05, label: '50 mA', unit: 'mA', k: 1000, r: 2 }, { id: '500m', fs: 0.5, label: '500 mA', unit: 'mA', k: 1000, r: 0.2 }, { id: '5', fs: 5, label: '5 A', unit: 'A', k: 1, r: 0.02 }], div: 50 },
    V: { kind: 'V', ranges: [{ id: '3', fs: 3, label: '3 V', unit: 'V', k: 1, r: 3000 }, { id: '15', fs: 15, label: '15 V', unit: 'V', k: 1, r: 15000 }, { id: '30', fs: 30, label: '30 V', unit: 'V', k: 1, r: 30000 }], div: 30 },
    range: function (kind, id) { return L.meter[kind].ranges.filter(function (r) { return r.id === id; })[0]; },
    /* 측정값을 넘지 않는 가장 작은 단자 */
    best: function (kind, value) { return L.meter[kind].ranges.filter(function (r) { return Math.abs(value) <= r.fs * (1 + 1e-9); })[0] || null; },
    /* 한 눈금의 크기(표시 단위) */
    perDiv: function (kind, rg) { return rg.fs * rg.k / L.meter[kind].div; },
    /* o = {value(표시 단위), kind, range, estimate(1/10 어림 여부)} */
    diagnose: function (ans, o) {
      var d = L.meter.perDiv(o.kind, o.range), tol = (o.estimate ? 0.16 : 0.5) * d - (o.estimate ? 0 : 1e-6);
      var near = function (a, b, t) { return Math.abs(a - b) <= (t === undefined ? tol : t) + 1e-9; };
      if (near(ans, o.value)) return { ok: true, code: 'ok' };
      var frac = o.value / (o.range.fs * o.range.k);
      var others = L.meter[o.kind].ranges;
      for (var i = 0; i < others.length; i++) {
        var q = others[i];
        if (q.id !== o.range.id && near(ans, frac * q.fs * q.k, 0.5 * L.meter.perDiv(o.kind, q))) return { ok: false, code: 'wrongRow' };
      }
      if (near(ans * 1000, o.value) || near(ans / 1000, o.value)) return { ok: false, code: 'unit' };
      if (near(ans, o.value, 0.6 * d) && o.estimate) return { ok: false, code: 'estimate' };
      if (near(ans, o.value, 2 * d)) return { ok: false, code: 'divOff' };
      return { ok: false, code: 'other' };
    }
  };

  /* ───── 직류 회로 해석(절점 해석) ─────
     c = {V, R, closed, wires:[[t1,t2],…], kind:'A'|'V'}
     단자: s+ s- k1 k2 r1 r2 m+ m:<range id> */
  L.circuit = {
    terminals: function (kind) { return ['s+', 's-', 'k1', 'k2', 'r1', 'r2', 'm+'].concat(L.meter[kind].ranges.map(function (r) { return 'm:' + r.id; })); },
    solve: function (c) {
      var T = L.circuit.terminals(c.kind), idx = {}, n = T.length, i, j;
      T.forEach(function (t, k) { idx[t] = k; });
      var G = [], I = [];
      for (i = 0; i < n; i++) { G.push(new Array(n).fill(0)); I.push(0); G[i][i] = 1e-9; }
      function res(a, b, r) { var p = idx[a], q = idx[b], g = 1 / r; G[p][p] += g; G[q][q] += g; G[p][q] -= g; G[q][p] -= g; }
      var rs = 0.05;
      res('s+', 's-', rs); I[idx['s+']] += c.V / rs; I[idx['s-']] -= c.V / rs;
      if (c.closed) res('k1', 'k2', 0.001);
      res('r1', 'r2', c.R);
      L.meter[c.kind].ranges.forEach(function (r) { res('m+', 'm:' + r.id, r.r); });
      c.wires.forEach(function (w) { res(w[0], w[1], 0.001); });
      var g = idx['s-']; for (j = 0; j < n; j++) { G[g][j] = 0; } G[g][g] = 1; I[g] = 0;
      // 가우스 소거(부분 피벗)
      for (i = 0; i < n; i++) {
        var piv = i; for (j = i + 1; j < n; j++) if (Math.abs(G[j][i]) > Math.abs(G[piv][i])) piv = j;
        var tr = G[i]; G[i] = G[piv]; G[piv] = tr; var ti = I[i]; I[i] = I[piv]; I[piv] = ti;
        for (j = i + 1; j < n; j++) {
          var f = G[j][i] / G[i][i]; if (!f) continue;
          for (var k = i; k < n; k++) G[j][k] -= f * G[i][k];
          I[j] -= f * I[i];
        }
      }
      var v = new Array(n).fill(0);
      for (i = n - 1; i >= 0; i--) { var s = I[i]; for (j = i + 1; j < n; j++) s -= G[i][j] * v[j]; v[i] = s / G[i][i]; }
      var V = {}; T.forEach(function (t, k) { V[t] = v[k]; });
      return V;
    },
    analyze: function (c) {
      var V = L.circuit.solve(c), M = L.meter[c.kind];
      var used = M.ranges.filter(function (r) { return c.wires.some(function (w) { return w[0] === 'm:' + r.id || w[1] === 'm:' + r.id; }); });
      var plus = c.wires.some(function (w) { return w[0] === 'm+' || w[1] === 'm+'; });
      var out = { V: V, used: used, connected: plus && used.length > 0, multi: used.length > 1 };
      out.iR = (V.r1 - V.r2) / c.R;
      out.vR = Math.abs(V.r1 - V.r2);
      out.iS = (c.V - (V['s+'] - V['s-'])) / 0.05;
      out.short = Math.abs(out.iS) > 8;
      // 바늘: 연결된 (−)단자들의 움직임(전류의 합 / 전압)
      var frac = 0, reading = 0, rg = used[0] || null;
      if (out.connected) {
        used.forEach(function (r) {
          var dv = V['m+'] - V['m:' + r.id];
          var q = c.kind === 'A' ? dv / r.r : dv;
          frac += q / r.fs;
          if (r === rg) reading = q;
        });
        if (c.kind === 'V') frac = (V['m+'] - V['m:' + rg.id]) / rg.fs;
      }
      out.range = rg; out.frac = frac; out.value = reading;
      out.reversed = frac < -1e-4; out.over = frac > 1.0001;
      // 위상: 도선만으로 이어진 점을 한 마디로 묶는다
      var par = {}; L.circuit.terminals(c.kind).forEach(function (t) { par[t] = t; });
      var find = function (x) { while (par[x] !== x) x = par[x]; return x; };
      c.wires.forEach(function (w) { par[find(w[0])] = find(w[1]); });
      var same = function (a, b) { return find(a) === find(b); };
      var m1 = rg ? 'm:' + rg.id : null;
      var acrossR = !!m1 && ((same('m+', 'r1') && same(m1, 'r2')) || (same('m+', 'r2') && same(m1, 'r1')));
      if (!out.connected) { out.place = 'none'; return out; }
      // 스위치를 닫았다고 가정하고 연결 위치를 판단한다
      var W = L.circuit.solve({ V: c.V, R: c.R, closed: true, wires: c.wires, kind: c.kind });
      var iR = (W.r1 - W.r2) / c.R, iS = (c.V - (W['s+'] - W['s-'])) / 0.05, vm = W['m+'] - W[m1], full = c.V / c.R;
      if (Math.abs(iS) > 8) out.place = 'short';
      else if (c.kind === 'A') {
        if (Math.abs(Math.abs(vm / rg.r) - Math.abs(iR)) < 1e-3 * full && Math.abs(iR) > 0.8 * c.V / (c.R + rg.r)) out.place = 'series';
        else if (acrossR) out.place = 'parallel';
        else out.place = 'wrong';
      } else {
        var works = Math.abs(W.r1 - W.r2) > 0.8 * c.V;
        if (acrossR) out.place = works ? 'parallel' : 'open';
        else if (!works) out.place = Math.abs(vm) > 0.8 * c.V ? 'series' : 'open';
        else out.place = 'wrong';
      }
      return out;
    }
  };

  /* ───── 디지털 멀티미터(3½자리, 수동 범위) ───── */
  var D = L.dmm = {};
  D.pos = {
    off: { f: 'off', label: 'OFF' },
    'v0.2': { f: 'vdc', fs: 0.2, label: '200m', unit: 'mV', k: 1000 },
    v2: { f: 'vdc', fs: 2, label: '2', unit: 'V', k: 1 }, v20: { f: 'vdc', fs: 20, label: '20', unit: 'V', k: 1 }, v200: { f: 'vdc', fs: 200, label: '200', unit: 'V', k: 1 },
    ac200: { f: 'vac', fs: 200, label: '200', unit: 'V', k: 1 },
    r200: { f: 'ohm', fs: 200, label: '200', unit: 'Ω', k: 1 }, r2k: { f: 'ohm', fs: 2000, label: '2k', unit: 'kΩ', k: 0.001 },
    r20k: { f: 'ohm', fs: 20000, label: '20k', unit: 'kΩ', k: 0.001 }, r200k: { f: 'ohm', fs: 200000, label: '200k', unit: 'kΩ', k: 0.001 },
    beep: { f: 'cont', fs: 200, label: '•)))', unit: 'Ω', k: 1 },
    'a0.02': { f: 'adc', fs: 0.02, label: '20m', unit: 'mA', k: 1000 }, 'a0.2': { f: 'adc', fs: 0.2, label: '200m', unit: 'mA', k: 1000 },
    a10: { f: 'adc', fs: 10, label: '10A', unit: 'A', k: 1, jack: '10A' }
  };
  D.dial = {
    mid: ['off', 'v2', 'v20', 'v200', 'beep', 'r200', 'r2k', 'r20k'],
    high: ['off', 'v0.2', 'v2', 'v20', 'v200', 'ac200', 'a10', 'a0.2', 'a0.02', 'beep', 'r200', 'r2k', 'r20k', 'r200k']
  };
  /* 최대 1999 표시 */
  D.format = function (si, p) {
    var q = D.pos[p], full = q.fs * q.k, dec = full <= 2 ? 3 : full <= 20 ? 2 : full <= 200 ? 1 : 0;
    if (p === 'a10') dec = 2;
    var shown = si * q.k, s = L.fix(shown, dec);
    if (Math.abs(+s) * Math.pow(10, dec) > 1999.5 || (p === 'a10' && Math.abs(shown) > 10)) return { text: 'OL', over: true, unit: q.unit, num: null };
    return { text: s, over: false, unit: q.unit, num: +s };
  };
  /* target: {type:'dc'|'ac'|'res'|'wire'|'circuit', E, R, broken, on(회로 스위치)} ; place: 'none'|'across'|'series' */
  D.measure = function (st) {
    var q = D.pos[st.dial], t = st.target, out = { text: '', unit: '', num: null, over: false, warn: [], blow: null, beep: false };
    if (q.f === 'off') return out;
    out.unit = q.unit;
    var jack = st.red, probing = st.place !== 'none';
    var emf = 0, isAC = t.type === 'ac';
    if (t.type === 'dc' || t.type === 'ac') emf = t.E;
    var across = 0;       // 두 리드 사이의 전압(계기가 전류를 흘리지 않을 때)
    if (probing) {
      if (t.type === 'dc' || t.type === 'ac') across = emf;
      if (t.type === 'circuit') across = t.on ? t.E : 0;
    }
    var shortPath = jack === '10A' || q.f === 'adc';
    if (probing && shortPath) {
      // 전류 단자(또는 전류 모드)는 저항이 거의 0
      var I = 0;
      if (t.type === 'circuit') I = !t.on ? 0 : (st.place === 'series' ? t.E / t.R : 999);
      else if (t.type === 'dc' || t.type === 'ac') I = st.place === 'series' ? 0 : 999;
      var viaA = q.f === 'adc' && ((q.jack === '10A') === (jack === '10A'));
      var conducts = !st.fuse[jack] && (jack === '10A' || (q.f === 'adc' && st.dial !== 'a10'));
      if (conducts && I >= 999) {
        out.blow = jack; out.warn.push('short');
        out.text = D.format(0, st.dial).text; out.num = 0; return out;
      }
      if (conducts && jack === 'VΩ' && Math.abs(I) > 0.2) { out.blow = 'VΩ'; out.warn.push('fuse'); out.text = D.format(0, st.dial).text; out.num = 0; return out; }
      if (q.f === 'adc') {
        if (st.fuse[jack]) { out.warn.push('blown'); I = 0; }
        else if (!viaA) { out.warn.push('jack'); I = 0; }
        if (t.type !== 'circuit') out.warn.push('noload');
        if (st.place === 'across' && t.type === 'res') out.warn.push('noload');
        var a = D.format(st.reverse ? -I : I, st.dial); a.warn = out.warn; a.blow = null; a.beep = false; return a;
      }
    }
    if (q.f === 'adc') { var z = D.format(0, st.dial); z.warn = out.warn; z.blow = null; z.beep = false; return z; }
    if (jack === '10A') { out.warn.push('jack'); across = 0; }
    var fused = jack === 'VΩ' && st.fuse['VΩ'];
    if (q.f === 'vdc' || q.f === 'vac') {
      var val = 0;
      if (jack !== '10A') {
        if (q.f === 'vdc' && !isAC) val = st.reverse ? -across : across;
        if (q.f === 'vac' && isAC) val = across;
        if (probing && q.f === 'vdc' && isAC) out.warn.push('acOnDc');
        if (probing && q.f === 'vac' && !isAC && across) out.warn.push('dcOnAc');
        if (st.place === 'series' && t.type === 'circuit') out.warn.push('vSeries');
      }
      var f = D.format(val, st.dial); f.warn = out.warn; f.blow = null; f.beep = false; return f;
    }
    // 저항·통전
    var R = Infinity;
    if (jack !== '10A' && probing && !fused) {
      if (t.type === 'res') R = t.R;
      else if (t.type === 'wire') R = t.broken ? Infinity : 0.3;
      else if (t.type === 'circuit') {
        if (t.on) { out.warn.push('live'); out.text = 'Err'; return out; }
        R = st.place === 'across' ? t.R : Infinity;
      } else { out.warn.push('live'); out.text = 'Err'; return out; }
    }
    var g = D.format(R === Infinity ? 1e12 : R, st.dial); g.warn = out.warn; g.blow = null;
    g.beep = q.f === 'cont' && R < 30; return g;
  };
  /* 이 값을 재기에 가장 알맞은(넘치지 않는 가장 작은) 다이얼 */
  D.bestPos = function (level, f, si) {
    var list = D.dial[level].filter(function (p) { return D.pos[p].f === f; }).sort(function (a, b) { return D.pos[a].fs - D.pos[b].fs; });
    for (var i = 0; i < list.length; i++) if (!D.format(si, list[i]).over) return list[i];
    return null;
  };

  root.LabLogic = L;
  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);

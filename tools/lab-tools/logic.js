/* 실험 기구 계산 로직(화면과 분리 — 시험은 웹 루트 밖 ~/_build/lab-tools) */
(function (root) {
  'use strict';
  var K = {};

  /* ───── 시간기록계: 교류 60 Hz → 타점 간격 1/60 s. 길이 cm, 시간 s ───── */
  var T = K.timer = { HZ: 60, N: 48, SEG: 6 };
  T.pos = function (m, k) { var t = k / T.HZ; return m.v0 * t + 0.5 * m.a * t * t; };
  T.dots = function (m) { var d = []; for (var k = 0; k <= T.N; k++) d.push(T.pos(m, k)); return d; };
  /* 0.1 s(6타점 간격) 구간 길이가 mm 단위로 딱 떨어지는 값만 고른다 */
  T.motion = function (type, rnd) {
    var r = rnd || Math.random, pick = function (a) { return a[Math.floor(r() * a.length)]; };
    if (type === 'const') return { type: type, v0: pick([20, 25, 30, 35, 40]), a: 0 };
    if (type === 'up') return { type: type, v0: pick([6, 8, 10, 12]), a: pick([40, 60, 80]) };
    return { type: 'down', v0: pick([50, 54, 58]), a: -40 };
  };
  T.length = function (m, i, j) { return T.pos(m, j) - T.pos(m, i); };
  T.speed = function (m, i, j) { return T.length(m, i, j) / ((j - i) / T.HZ); };
  /* o = {len(참 길이 cm), n(타점 간격 수)} */
  T.diagnoseSpeed = function (ans, o) {
    var t = o.n / T.HZ, v = o.len / t, tol = 0.16 / t, near = function (a, b) { return Math.abs(a - b) <= tol + 1e-9; };
    var dots = o.len / ((o.n + 1) / T.HZ), asDots = Math.abs(ans - dots) <= 0.051 && Math.abs(ans - dots) < Math.abs(ans - v);
    if (near(ans, v) && !asDots) return { ok: true, code: 'ok' };
    if (asDots || Math.abs(ans - dots) <= tol * 0.6 && !near(ans, v)) return { ok: false, code: 'countDots' };
    if (Math.abs(ans - o.len / o.n) <= 0.05) return { ok: false, code: 'noTime' };
    if (Math.abs(ans * 100 - v) <= tol) return { ok: false, code: 'unit' };
    if (Math.abs(ans - o.len * t) <= 0.05) return { ok: false, code: 'multiplied' };
    return { ok: false, code: 'other' };
  };

  /* ───── 직류 전원 장치 + 미끄럼 가변저항 + 전구 ─────
     단자: p+ p- A B C L1 L2. x = 슬라이더 위치(A 끝 0 → B 끝 1), R(A–C) = x·RMAX */
  var P = K.power = { RMAX: 50, RL: 10, VMAX: 15, IMAX: 2, RH_RATED: 1.5, BULB_V: 6, BURN_V: 7.5, TERM: ['p+', 'p-', 'A', 'B', 'C', 'L1', 'L2'] };
  /* p+ = 1 V, p- = 0 V 일 때의 각 점 전위와 전원에서 나가는 전류(= 합성 컨덕턴스) */
  P.network = function (s) {
    var T0 = P.TERM, n = T0.length, G = [], i, j, k, idx = {};
    T0.forEach(function (t, q) { idx[t] = q; });
    for (i = 0; i < n; i++) { G.push(new Array(n).fill(0)); G[i][i] = 1e-9; }
    var list = [];
    function res(a, b, r) { var p = idx[a], q = idx[b], g = 1 / Math.max(r, 0.001); G[p][p] += g; G[q][q] += g; G[p][q] -= g; G[q][p] -= g; list.push([p, q, g]); }
    res('A', 'C', s.x * P.RMAX); res('C', 'B', (1 - s.x) * P.RMAX);
    if (!s.broken) res('L1', 'L2', P.RL);
    s.wires.forEach(function (w) { if (w[0] !== w[1]) res(w[0], w[1], 0.001); });
    var A = G.map(function (r) { return r.slice(); }), b = new Array(n).fill(0);
    [['p+', 1], ['p-', 0]].forEach(function (f) { var q = idx[f[0]]; A[q] = new Array(n).fill(0); A[q][q] = 1; b[q] = f[1]; });
    for (i = 0; i < n; i++) {
      var piv = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[piv][i])) piv = j;
      var tr = A[i]; A[i] = A[piv]; A[piv] = tr; var tb = b[i]; b[i] = b[piv]; b[piv] = tb;
      for (j = i + 1; j < n; j++) { var f = A[j][i] / A[i][i]; if (!f) continue; for (k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; }
    }
    var v = new Array(n).fill(0);
    for (i = n - 1; i >= 0; i--) { var sum = b[i]; for (j = i + 1; j < n; j++) sum -= A[i][j] * v[j]; v[i] = sum / A[i][i]; }
    var out = 0, p0 = idx['p+'];
    list.forEach(function (e) { if (e[0] === p0) out += e[2] * (v[p0] - v[e[1]]); else if (e[1] === p0) out += e[2] * (v[p0] - v[e[0]]); });
    var V = {}; T0.forEach(function (t, q) { V[t] = v[q]; });
    return { V: V, G: Math.max(0, out) };
  };
  /* s = {vset, ilim, on, x, wires, broken} */
  P.solve = function (s) {
    var nw = P.network(s), G = nw.G, cc = s.on && G > 1e-6 && s.vset * G > s.ilim + 1e-9;
    var vout = !s.on ? 0 : cc ? s.ilim / G : s.vset, V = nw.V;
    var o = { vout: vout, i: vout * G, mode: !s.on ? 'off' : cc ? 'CC' : 'CV', short: G > 5 };
    o.vL = Math.abs(V.L1 - V.L2) * vout; o.iL = s.broken ? 0 : o.vL / P.RL;
    var iAC = Math.abs(V.A - V.C) * vout / Math.max(s.x * P.RMAX, 0.001), iCB = Math.abs(V.C - V.B) * vout / Math.max((1 - s.x) * P.RMAX, 0.001);
    o.iRh = Math.max(iAC, iCB); o.rhOver = o.iRh > P.RH_RATED + 1e-6;
    o.burn = o.vL > P.BURN_V;
    return o;
  };
  /* 가변저항을 어떻게 썼는가: none | fixed(A·B) | series(C와 한 끝) | divider | other */
  P.kind = function (wires) {
    var par = {}; P.TERM.forEach(function (t) { par[t] = t; });
    var find = function (q) { while (par[q] !== q) q = par[q]; return q; };
    wires.forEach(function (w) { par[find(w[0])] = find(w[1]); });
    var used = {}; wires.forEach(function (w) { used[w[0]] = true; used[w[1]] = true; });
    var same = function (a, b) { return find(a) === find(b); };
    var n = ['A', 'B', 'C'].filter(function (t) { return used[t]; }).length;
    if (n < 2) return 'none';
    if (n === 2) return used.C ? 'series' : 'fixed';
    var across = (same('A', 'p+') && same('B', 'p-')) || (same('A', 'p-') && same('B', 'p+'));
    var load = ['A', 'B'].some(function (e) { return (same('L1', 'C') && same('L2', e)) || (same('L2', 'C') && same('L1', e)); });
    return across && load ? 'divider' : 'other';
  };
  /* 전원–가변저항–전구가 한 줄(직렬)인가: 가변저항과 전구에 같은 전류가 흐른다 */
  P.isSeries = function (s) {
    var k = P.kind(s.wires); if (k !== 'series' && k !== 'fixed') return false;
    var t = { vset: 1, ilim: 99, on: true, x: 0.5, wires: s.wires, broken: false }, o = P.solve(t);
    return !o.short && o.iL > 0.005 && Math.abs(o.iL - o.i) < 1e-4 && Math.abs(o.iRh - o.i) < 1e-4;
  };

  /* ───── 광학 현미경: z = 초점이 맞는 기준 위치에서 재물대가 내려간 거리(mm) ───── */
  var M = K.micro = {
    OBJ: {
      4: { wd: 17, dof: 0.06, zf: 0, light: 1.5 },
      10: { wd: 7, dof: 0.015, zf: 0.012, light: 1.0 },
      40: { wd: 0.6, dof: 0.002, zf: 0.018, light: 0.55 }
    },
    FN: 18, ZMAX: 20
  };
  M.mag = function (eye, obj) { return eye * obj; };
  M.fov = function (obj) { return M.FN / obj; };                 // 시야 지름(mm)
  M.gap = function (z, obj) { return M.OBJ[obj].wd + z; };       // 대물렌즈 끝 ~ 덮개유리
  M.crash = function (z, obj) { return M.gap(z, obj) <= 1e-9; };
  M.defocus = function (z, obj) { return Math.abs(z - M.OBJ[obj].zf); };
  M.sharp = function (z, obj) { return M.defocus(z, obj) <= M.OBJ[obj].dof + 1e-9; };
  M.visible = function (z, obj) { return Math.max(0, Math.min(1, 1.15 - M.defocus(z, obj) / (M.OBJ[obj].dof * 60))); };
  M.blur = function (z, obj) { return Math.min(14, Math.max(0, M.defocus(z, obj) / M.OBJ[obj].dof - 1) * 1.6); };
  M.light = function (aperture, obj) { return aperture / 100 * M.OBJ[obj].light; };
  M.lightState = function (aperture, obj) { var v = M.light(aperture, obj); return v < 0.35 ? 'dark' : v > 0.95 ? 'glare' : 'good'; };
  M.centered = function (x, y, obj) { return Math.hypot(x, y) <= M.fov(obj) * 0.2; };
  /* 접안 마이크로미터 1눈금의 길이(μm). 대물 마이크로미터 1눈금 = 10 μm */
  M.ocular = { 4: 25, 10: 10, 40: 2.5 };

  /* ───── 굴절 망원경: 구경 80 mm, 대물 초점 거리 900 mm ───── */
  var S = K.scope = { D: 80, F: 900, AFOV: 50, EYE: [25, 10, 4], FINDER: 7, FOCUS: { 25: [40, 3], 10: [55, 2], 4: [63, 1.5] } };
  S.mag = function (fe) { return S.F / fe; };
  S.tfov = function (fe) { return S.AFOV / S.mag(fe); };         // 실제 시야(도)
  S.maxUseful = 2 * S.D;
  S.focusErr = function (focus, fe) { return Math.max(0, Math.abs(focus - S.FOCUS[fe][0]) - S.FOCUS[fe][1]); };
  /* 하늘에서의 각거리(도). 작은 각 근사 */
  S.offset = function (obj, tel) { return [(obj.az - tel.az) * Math.cos(obj.alt * Math.PI / 180), obj.alt - tel.alt]; };
  S.dist = function (obj, tel) { var o = S.offset(obj, tel); return Math.hypot(o[0], o[1]); };
  S.centered = function (obj, tel, fe) { return S.dist(obj, tel) <= S.tfov(fe) * 0.2; };
  S.aligned = function (err) { return Math.hypot(err.x, err.y) <= 0.12; };

  root.LabKit = K;
  if (typeof module !== 'undefined') module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);

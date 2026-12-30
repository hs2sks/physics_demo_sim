// 1차원 충돌·분리 계산 (SI 단위). 화면·AR과 분리해 두어 Node에서도 검증할 수 있다.
// 좌표: X = 트랙 방향(오른쪽 +). 수레 A는 항상 B의 왼쪽에서 시작한다.
export const G = 9.8;          // m/s²
export const L = 0.12;         // 수레 길이 (m)
export const DT = 0.001;       // 계산 간격 (s)
export const TICK_N = 20;      // 기록 타이머 한 점 = 20스텝 = 0.02 s (50 Hz)
export const END = 0.45;       // 트랙 끝(수레 멈춤 블록) 위치 (m)
export const REL_N = 120;      // 분리 실험에서 용수철을 놓는 시각(스텝) = 0.12 s (직전 5점 간격을 재기 위해)
export const BRICK = 1.0;      // 벽돌 질량 (kg)
export const RULER = 0.1;      // 줄자 눈금 읽기 단위 (cm)

export const massOf = (base, brick) => base + (brick ? BRICK : 0);

// 일정한 마찰 감속(a)을 받으며 시간 T 동안 움직인 거리(부호 포함, 멈추면 거기서 정지)
function travel(v, T, a) {
  if (a <= 0) return v * T;
  const ts = Math.abs(v) / a;
  return T < ts ? v * T - Math.sign(v) * 0.5 * a * T * T : Math.sign(v) * v * v / (2 * a);
}

export function initSim(P) {
  const mA = massOf(P.mA, P.brickA), mB = massOf(P.mB, P.brickB);
  let vA = 0, vB = 0, e = 0, xA, xB;
  if (P.mode === 'couple') { vA = P.vA; vB = 0; e = 0; }
  else if (P.mode === 'hit') { vA = P.vA; vB = P.vB; e = P.e; }
  if (P.mode === 'sep') { xA = -L / 2; xB = L / 2; }
  else {
    // 충돌이 트랙 가운데(X=0) 근처에서 일어나도록 거꾸로 계산한 출발 위치(마찰로 줄어드는 속력 반영)
    const a = P.mu * G;
    let Tc = 0.8;
    if (vA > 0) Tc = Math.min(Tc, 0.30 / vA);
    if (vB < 0) Tc = Math.min(Tc, 0.30 / -vB);
    if (a > 0 && vA > 0) Tc = Math.min(Tc, 0.6 * vA / a);
    Tc = Math.max(Tc, 0.2);
    xA = -L / 2 - travel(vA, Tc, a); xB = L / 2 - travel(vB, Tc, a);
  }
  const pre = { vA, vB };
  return {
    n: 0, A: { x: xA, v: vA, m: mA }, B: { x: xB, v: vB, m: mB }, e,
    coupled: false, collided: false, released: false,
    evN: null, pre, post: null,
    tickA: [xA], tickB: [xB], done: false, reason: ''
  };
}

const lim = END - L / 2;

function resolve(s) {
  const { A, B } = s, e = s.e;
  const vA = A.v, vB = B.v, m = A.m + B.m;
  if (!s.collided) s.pre = { vA, vB };
  A.v = ((A.m - e * B.m) * vA + (1 + e) * B.m * vB) / m;
  B.v = ((B.m - e * A.m) * vB + (1 + e) * A.m * vA) / m;
  if (!s.collided) { s.post = { vA: A.v, vB: B.v }; s.evN = s.n; }
}

export function step(s, P) {
  if (s.done) return;
  const { A, B } = s;
  s.n++;
  // 분리 실험: 정해 둔 시각에 용수철이 풀린다(순간 충격량으로 단순화)
  if (P.mode === 'sep' && !s.released && s.n === REL_N) {
    const p = Math.sqrt(2 * P.E / (1 / A.m + 1 / B.m));
    s.pre = { vA: 0, vB: 0 };
    A.v = -p / A.m; B.v = p / B.m;
    s.post = { vA: A.v, vB: B.v };
    s.released = true; s.evN = s.n;
  }
  // 마찰: 속력을 줄이되 0을 넘어 반대로 가지는 않는다
  if (P.mu > 0) {
    const dv = P.mu * G * DT;
    for (const c of [A, B]) c.v = Math.abs(c.v) <= dv ? 0 : c.v - Math.sign(c.v) * dv;
  }
  A.x += A.v * DT; B.x += B.v * DT;
  // 충돌
  if (!s.coupled && P.mode !== 'sep') {
    if (B.x - A.x - L <= 0 && A.v > B.v) {
      resolve(s);
      A.x = B.x - L;                 // 겹친 만큼 되돌려 맞닿게 한다
      s.collided = true;
      if (P.mode === 'couple') s.coupled = true;
    }
  }
  // 트랙 끝 블록
  for (const c of [A, B]) {
    if (c.x >= lim) { c.x = lim; c.v = 0; }
    if (c.x <= -lim) { c.x = -lim; c.v = 0; }
  }
  if (s.coupled || B.x - A.x <= L) {
    if (B.x === lim) { A.x = lim - L; if (s.coupled || A.v > 0) A.v = 0; }
    if (A.x === -lim) { B.x = -lim + L; if (s.coupled || B.v < 0) B.v = 0; }
  }
  if (s.n % TICK_N === 0) { s.tickA.push(A.x); s.tickB.push(B.x); }
  const ka = s.evN == null ? null : Math.floor((s.evN - 1) / TICK_N);
  if (ka != null && s.n >= s.evN + 600 && s.tickA.length - 1 >= ka + 6) s.done = true;
  else if (s.n >= 4000) { s.done = true; if (s.evN == null) s.reason = 'nocollision'; }
}

// 종이테이프 측정: 충돌 직전 5점 간격, 직후 5점 간격(눈금 0.1 cm로 읽음)
export function measure(s, P) {
  if (s.evN == null) return null;
  const ka = Math.floor((s.evN - 1) / TICK_N), kb = ka + 1;
  if (ka < 5 || s.tickA.length - 1 < kb + 5) return null;
  const rd = cm => Math.round(cm / RULER) * RULER;
  const ds = (t, k0, k1) => rd((t[k1] - t[k0]) * 100);
  const r = {
    ka, kb,
    bA: ds(s.tickA, ka - 5, ka), bB: ds(s.tickB, ka - 5, ka),
    aA: ds(s.tickA, kb, kb + 5), aB: ds(s.tickB, kb, kb + 5),
    mA: s.A.m, mB: s.B.m
  };
  r.before = r.mA * r.bA + r.mB * r.bB;
  r.after = r.mA * r.aA + r.mB * r.aB;
  const D = Math.max(Math.abs(r.mA * r.bA) + Math.abs(r.mB * r.bB), Math.abs(r.mA * r.aA) + Math.abs(r.mB * r.aB));
  r.err = D > 0 ? Math.abs(r.after - r.before) / D * 100 : 0;
  return r;
}

export function runExperiment(P) {
  const s = initSim(P);
  let guard = 0;
  while (!s.done && guard++ < 10000) step(s, P);
  return { s, meas: measure(s, P) };
}

// 정확값(내부 계산) 요약
export function exact(s) {
  const m = { A: s.A.m, B: s.B.m };
  const sum = v => ({
    p: m.A * v.vA + m.B * v.vB,
    ke: 0.5 * m.A * v.vA ** 2 + 0.5 * m.B * v.vB ** 2,
    pA: m.A * v.vA, pB: m.B * v.vB
  });
  return { pre: sum(s.pre), post: s.post ? sum(s.post) : null };
}

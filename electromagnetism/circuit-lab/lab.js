/* 회로·아두이노 실험실 (자유 조립 실험실에서 독립) — 원본: series-parallel/free-lab.js
 * 추가: 아두이노 UNO·센서 부품, 스케치 번역·실행기(arduino.js)와 연결.
 * (이전 설명) 자유 조립 실험실 (저항의 직렬·병렬) — 건전지·스위치·저항·전류계·전압계를 끌어다 놓고 도선으로 직접 연결한다.
 * 1) 엔진(FreeLabEngine): 도선으로 묶인 단자 → 마디, 마디 전압법으로 회로 전체를 한 번에 푼다. DOM 없음(node로 시험 가능).
 * 2) 화면: SVG 보드, 부품 끌기, 단자→단자 도선(끌기 또는 두 번 탭), 아날로그·디지털 계기, 기록표.
 * index.html의 #freeLab 컨테이너와 #tabs 탭 줄에 붙는다. 다른 탭의 코드는 건드리지 않는다. */
(function (root) {
  'use strict';

  /* ================= 부품 정의 ================= */
  const T2 = { a: { x: -70, y: 0, d: [-1, 0] }, b: { x: 70, y: 0, d: [1, 0] } };
  const TD = { a: { x: -70, y: 0, d: [-1, 0] }, k: { x: 70, y: 0, d: [1, 0] } };
  const TOP2 = { '+': { x: -40, y: -58, d: [0, -1] }, '-': { x: 40, y: -58, d: [0, -1] } };
  const TERMS = {
    res: T2, cap: T2, coil: T2, bulb: T2, diode: TD, led: TD,
    sw: { a: { x: -60, y: 0, d: [-1, 0] }, b: { x: 60, y: 0, d: [1, 0] } },
    sw2: { c: { x: -60, y: 0, d: [-1, 0] }, t1: { x: 60, y: -26, d: [1, 0] }, t2: { x: 60, y: 26, d: [1, 0] } },
    pot: { a: { x: -70, y: 0, d: [-1, 0] }, w: { x: 0, y: -56, d: [0, -1] }, b: { x: 70, y: 0, d: [1, 0] } },
    bat: TOP2, acv: TOP2, solar: TOP2,
    mtr: { '+': { x: -35, y: 100, d: [0, 1] }, '-': { x: 35, y: 100, d: [0, 1] } }
  };
  /* 보드 치수(mm)와 핀 자리: 아두이노 공식 핀아웃 문서. USB 를 왼쪽에 두고 보드 가운데가 원점, 1 mm = K px (핀 간격 2.54 mm = 20 px) */
  const K_MM = 20 / 2.54;
  const UNO_T = {};
  const pinRow = (t, names, x0, y, d) => names.forEach((n, i) => { if (n) t[n] = { x: x0 + 20 * i, y, d: d || [0, y < 0 ? -1 : 1] }; });
  pinRow(UNO_T, ['GN2'], -62, -190);
  pinRow(UNO_T, ['D13', 'D12', 'D11', 'D10', 'D9', 'D8'], -42, -190);
  pinRow(UNO_T, ['D7', 'D6', 'D5', 'D4', 'D3', 'D2'], 90, -190);
  pinRow(UNO_T, ['V5', 'GN'], 30, 190);
  pinRow(UNO_T, ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 130, 190);
  Object.assign(TERMS, {
    xfmr: { a1: { x: -70, y: -30, d: [-1, 0] }, b1: { x: -70, y: 30, d: [-1, 0] }, a2: { x: 70, y: -30, d: [1, 0] }, b2: { x: 70, y: 30, d: [1, 0] } },
    uno: UNO_T, node: { j: { x: 0, y: 0, d: [0, 0] } }, btn: T2, vcap: T2, ldr: T2, ntc: T2, buzz: T2,
    lcd: { '-': { x: -54, y: 70, d: [0, 1] }, '+': { x: -18, y: 70, d: [0, 1] }, sda: { x: 18, y: 70, d: [0, 1] }, scl: { x: 54, y: 70, d: [0, 1] } },
    dht: { '+': { x: -70, y: -40, d: [-1, 0] }, dt: { x: -70, y: 0, d: [-1, 0] }, '-': { x: -70, y: 40, d: [-1, 0] } },
    servo: { sg: { x: -70, y: -40, d: [-1, 0] }, '+': { x: -70, y: 0, d: [-1, 0] }, '-': { x: -70, y: 40, d: [-1, 0] } },
    sonar: { '+': { x: -54, y: -58, d: [0, -1] }, tr: { x: -18, y: -58, d: [0, -1] }, ec: { x: 18, y: -58, d: [0, -1] }, '-': { x: 54, y: -58, d: [0, -1] } }
  });
  /* 보드 종류. 부품 type 은 모두 'uno', p.board 로 구분한다(없으면 UNO). 핀 번호·PWM·I2C 는 arduino:avr 코어의 pins_arduino.h 기준 */
  const NANO_T = {};
  pinRow(NANO_T, ['', 'GN2', '', 'V5', 'A7', 'A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', '', '', 'D13'], -140, -60);
  pinRow(NANO_T, ['', '', '', 'GN', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12'], -140, 60);
  const MEGA_T = {};
  pinRow(MEGA_T, ['GN2'], -192, -190);
  pinRow(MEGA_T, ['D13', 'D12', 'D11', 'D10', 'D9', 'D8'], -172, -190);
  pinRow(MEGA_T, ['D7', 'D6', 'D5', 'D4', 'D3', 'D2'], -40, -190);
  pinRow(MEGA_T, ['D20', 'D21'], 260, -190);
  pinRow(MEGA_T, ['V5', 'GN'], -100, 190);
  pinRow(MEGA_T, ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'], 0, 190);
  pinRow(MEGA_T, ['A8', 'A9', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15'], 180, 190);
  for (let i = 0; i < 8; i++) MEGA_T['D' + (22 + i)] = { x: i % 2 ? 360 : 340, y: -170 + 20 * Math.floor(i / 2), d: [i % 2 ? 1 : -1, 0] };
  const BOARDS = {
    uno: { name: 'UNO R3', short: 'UNO', terms: UNO_T, pwm: [3, 5, 6, 9, 10, 11], fast: [5, 6], a0: 14, na: 6, sda: 'A4', scl: 'A5', bb: [-292, -214, 566, 428] },
    nano: { name: 'Nano', short: 'Nano', terms: NANO_T, analogOnly: [20, 21], pwm: [3, 5, 6, 9, 10, 11], fast: [5, 6], a0: 14, na: 8, sda: 'A4', scl: 'A5', bb: [-180, -76, 380, 152] },
    mega: { name: 'Mega 2560', short: 'Mega', terms: MEGA_T, pwm: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], fast: [4, 13], a0: 54, na: 16, sda: 'D20', scl: 'D21', bb: [-424, -214, 828, 428] },
    leonardo: { name: 'Leonardo', short: 'Leonardo', terms: UNO_T, pwm: [3, 5, 6, 9, 10, 11, 13], fast: [3, 11], a0: 18, na: 6, sda: 'D2', scl: 'D3', bb: [-292, -214, 566, 428] }
  };
  const boardOf = p => BOARDS[p && p.board] || BOARDS.uno;
  /* 브레드보드(30열). 구멍 이름 'a12'·'tp3'. 가운데 5구멍(a~e, f~j)은 세로로, 전원 레일은 가로로 이어진다 */
  const BREAD_Y = { tp: -170, tn: -150, a: -110, b: -90, c: -70, d: -50, e: -30, f: 30, g: 50, h: 70, i: 90, j: 110, bp: 150, bn: 170 };
  const BREAD_COLS = 30, breadX = c => -290 + 20 * (c - 1);
  TERMS.bread = {};
  Object.keys(BREAD_Y).forEach(r => { for (let c = 1; c <= BREAD_COLS; c++) TERMS.bread[r + c] = { x: breadX(c), y: BREAD_Y[r], d: [0, 0] }; });
  const stripOf = h => { const r = h.replace(/\d+$/, ''), c = h.slice(r.length); return r.length === 2 ? r : ('abcde'.includes(r) ? 'U' : 'L') + c; };
  const turned = (x, y, rot) => { switch (((rot || 0) % 360 + 360) % 360) { case 90: return [-y, x]; case 180: return [-x, -y]; case 270: return [y, -x]; default: return [x, y]; } };
  function legHole(bd, x, y) {      // (x, y)에 있는 구멍 이름
    const c = Math.round((x - bd.x + 290) / 20) + 1; if (c < 1 || c > BREAD_COLS || Math.abs(x - bd.x - breadX(c)) > 5) return null;
    const r = Object.keys(BREAD_Y).find(k => Math.abs(y - bd.y - BREAD_Y[k]) <= 5); return r ? r + c : null;
  }
  /* 판에 꽂힌 다리와 같은 묶음의 구멍끼리 보이지 않는 도선으로 잇는다. terms: termsOf */
  function breadLinks(parts, wires, terms) {
    const boards = parts.filter(p => p.type === 'bread'), links = [], holes = new Set();
    if (!boards.length) return { links, holes, legs: {} };
    const legs = {};
    wires.forEach(w => [w.a, w.b].forEach(k => { const [id, h] = k.split('.'); if (boards.some(b => b.id === id) && TERMS.bread[h]) holes.add(k); }));
    const full = new Set();
    parts.forEach(p => {
      if (p.type === 'bread' || p.type === 'uno' || p.type === 'node') return;
      Object.keys(terms(p)).forEach(t => {
        const q = terms(p)[t], o = turned(q.x, q.y, p.rot);
        for (const b of boards) { const h = legHole(b, p.x + o[0], p.y + o[1]); if (h) { const k = b.id + '.' + h; if (full.has(k)) break; full.add(k); holes.add(k); legs[p.id + '.' + t] = k; links.push({ a: p.id + '.' + t, b: k }); break; } }
      });
    });
    const first = {};
    holes.forEach(k => { const [id, h] = k.split('.'), st = id + '.' + stripOf(h); if (first[st]) links.push({ a: first[st], b: k }); else first[st] = k; });
    return { links, holes, legs };
  }
  const R_UNO_OUT = 25, R_PULLUP = 30000, R_BUZZ = 150, R_SERVO = 150, R_SONAR = 330, PIN_MAX_A = 0.04;
  const ldrR = p => 1000 * Math.pow(100, 1 - (p.lux == null ? 0.6 : p.lux));                        // 밝을수록 작아진다: 1 kΩ(밝음) ~ 100 kΩ(어둠)
  const ntcR = p => 10000 * Math.exp(3950 * (1 / (273.15 + (p.temp == null ? 25 : p.temp)) - 1 / 298.15));   // 10 kΩ(25 °C), B=3950
  const pwmHz = (n, b) => n[0] === 'D' && b.fast.includes(+n.slice(1)) ? 980 : 490;
  function pinVout(q, name, t, b) {          // 출력 핀이 내보내는 전압 (0 또는 5 V), tone·PWM은 시간에 따라 켜졌다 꺼진다
    if (q.tone && t < q.tone.until) return ((t * q.tone.f) % 1) < 0.5 ? 5 : 0;
    if (q.pwm !== undefined) return ((t * pwmHz(name, b)) % 1) < q.pwm ? 5 : 0;
    return q.v ? 5 : 0;
  }
  /* 변압기: 두 코일이 자속으로 묶인 결합 인덕터. L = AL·N², 상호 인덕턴스 M = k√(L1·L2), 권선 저항 = RW·N */
  const XF_AL = 1e-4, XF_RW = 0.05;
  const xfP = p => { const n1 = p.n1 || 200, n2 = p.n2 || 100, k = p.k || 0.99, L1 = XF_AL * n1 * n1, L2 = XF_AL * n2 * n2; return { n1, n2, k, L1, L2, M: k * Math.sqrt(L1 * L2), R1: XF_RW * n1, R2: XF_RW * n2 }; };
  const NEWTYPES = new Set(['bread', 'xfmr', 'uno', 'btn', 'ldr', 'ntc', 'buzz', 'servo', 'sonar', 'lcd', 'dht', 'solar', 'vcap']);
  const ARDTYPES = new Set(['bread', 'uno', 'btn', 'ldr', 'ntc', 'buzz', 'servo', 'sonar', 'lcd', 'dht', 'vcap']);   // 아두이노 실험실에서만 쓰는 부품
  /* 태양전지(작은 패널, 셀 6개 직렬을 가정한 모형): I = Iph − I0(e^(V/a) − 1). 빛 100 %에서 단락 전류 30 mA, 개방 전압 3.0 V */
  const SOL_ISC = 0.03, SOL_A = 0.233, SOL_I0 = SOL_ISC / (Math.exp(3.0 / SOL_A) - 1);
  const solIph = p => SOL_ISC * (p.light == null ? 1 : p.light);
  const legs = (...list) => Object.fromEntries(list.map(([n, x]) => [n, { x, y: 0, d: [0, 1] }]));
  const TERMS_FIT = { pot: legs(['a', -40], ['w', 0], ['b', 40]), cap: legs(['a', -20], ['b', 20]), vcap: legs(['a', -20], ['b', 20]),
    ldr: legs(['a', -20], ['b', 20]), ntc: legs(['a', -20], ['b', 20]),
    sonar: legs(['+', -30], ['tr', -10], ['ec', 10], ['-', 30]), dht: legs(['+', -20], ['dt', 0], ['-', 20]) };
  const CV_MIN = 5, CV_MAX = 60, cvPF = p => CV_MIN + (CV_MAX - CV_MIN) * Math.min(1, Math.max(0, p.pos == null ? 0.5 : p.pos));      // 가변 콘덴서 용량(pF)
  const capF = p => p.type === 'vcap' ? cvPF(p) * 1e-12 : p.c * 1e-6;
  const termsOf = p => p.type === 'uno' ? boardOf(p).terms : p.fit && TERMS_FIT[p.type] ? TERMS_FIT[p.type] : TERMS[p.type.startsWith('amm') || p.type.startsWith('vm') ? 'mtr' : p.type];
  const isA = p => p.type === 'ammA' || p.type === 'ammD';
  const isV = p => p.type === 'vmA' || p.type === 'vmD';
  const isAnalog = p => p.type === 'ammA' || p.type === 'vmA';
  const RANGES = { A: [0.03, 0.3, 3], V: [3, 15] };
  const CELL_E = 1.5, CELL_R = 0.3, R_SW = 0.005, R_RATED_W = 0.25, R_AC = 1;
  const E_NOMINAL = [10, 20, 30, 47, 68, 100, 150, 200, 330, 470, 680, 1000, 2200];
  const CAP_UF = [10, 47, 100, 220, 470, 1000, 4700], COIL_MH = [10, 50, 100, 500, 1000];
  const POT_R = [47, 100, 470, 1000, 10000], FREQS = [10, 50, 100, 500, 1000];
  const R_COIL_DCR = 10, COIL_MAX_A = 0.5;   // 코일 권선 저항 10 Ω, 허용 전류 0.5 A
  const coilR = p => p.ideal ? 0.01 : R_COIL_DCR;   // 이상적 코일 옵션이면 권선 저항을 거의 0으로
  const wave = (k, x) => { const s = Math.sin(x); return k === 1 ? (s >= 0 ? 1 : -1) : k === 2 ? 2 / Math.PI * Math.asin(s) : s; };   // 0 사인파, 1 사각파, 2 삼각파
  const BULBS = [{ n: '2.5 V 0.3 A', v: 2.5, i: 0.3 }, { n: '3.8 V 0.3 A', v: 3.8, i: 0.3 }, { n: '6 V 0.5 A', v: 6, i: 0.5 }];
  const LEDS = [{ n: '빨강', vf: 1.9, c: '#ff3b30' }, { n: '노랑', vf: 2.0, c: '#ffd400' }, { n: '초록', vf: 2.1, c: '#2ecc71' }, { n: '파랑', vf: 3.0, c: '#4aa3ff' }];
  const LED_MAX_A = 0.05, DIODE_MAX_A = 1.5;
  const diodeSpec = p => p.type === 'led' ? { vf: LEDS[p.col || 0].vf, rd: 10 } : { vf: 0.7, rd: 1 };

  function rangeOf(p) { return (isA(p) ? RANGES.A : RANGES.V)[p.range || 0]; }
  function meterR(p) {            // 전류계: 풀스케일에서 0.1 V 강하, 전압계: 아날로그 1 kΩ/V, 디지털 1 MΩ
    const r = rangeOf(p);
    if (isA(p)) return 0.1 / r;
    return isAnalog(p) ? 1000 * r : 1e6;
  }
  function resActual(p) { return p.nom * (1 + (p.tol || 0)); }
  const rd = r => (r.disp !== undefined ? r.disp : r.reading);   // 계기가 보여 주는 값(교류에서는 평균·실효값)

  /* ================= 엔진 ================= */
  function solveOnce(parts, wires, c) {
    const idx = new Map(), names = [];
    const br = breadLinks(parts, wires, termsOf);
    const addKey = k => { if (!idx.has(k)) { idx.set(k, names.length); names.push(k); } };
    parts.forEach(p => { if (p.type !== 'bread') Object.keys(termsOf(p)).forEach(t => addKey(p.id + '.' + t)); });
    br.holes.forEach(addKey);
    wires = br.links.length ? wires.concat(br.links) : wires;
    const uf = names.map((_, i) => i);
    const find = i => { while (uf[i] !== i) { uf[i] = uf[uf[i]]; i = uf[i]; } return i; };
    wires.forEach(w => { const a = idx.get(w.a), b = idx.get(w.b); if (a !== undefined && b !== undefined) uf[find(a)] = find(b); });
    const nodeId = new Map(); let n = 0;
    const node = key => { const r = find(idx.get(key)); if (!nodeId.has(r)) nodeId.set(r, n++); return nodeId.get(r); };
    names.forEach(k => node(k));

    const dt = c.dt, dyn = c.dyn, tr = dt && c.m === 'tr', els = [], src = new Array(n).fill(0);
    const st = p => (dyn && dyn[p.id]) || { v: 0, i: 0 };
    const add = (p, a, b, g, extra) => els.push(Object.assign({ p, a, b, g }, extra));
    parts.forEach(p => {
      const nd = t => node(p.id + '.' + t);
      switch (p.type) {
        case 'res': add(p, nd('a'), nd('b'), 1 / (c.ideal ? p.nom : resActual(p))); break;
        case 'bulb': { const B = BULBS[p.bt || 0]; add(p, nd('a'), nd('b'), p.blown ? 0 : B.i / B.v); break; }
        case 'pot': {
          const R = Math.max(1, p.nom), x = Math.min(1, Math.max(0, p.pos == null ? 0.5 : p.pos));
          add(p, nd('a'), nd('w'), 1 / Math.max(0.01, R * x), { seg: 'aw' }); add(p, nd('w'), nd('b'), 1 / Math.max(0.01, R * (1 - x)), { seg: 'wb' }); break;
        }
        case 'sw': add(p, nd('a'), nd('b'), p.closed ? 1 / (c.ideal ? 1e-6 : R_SW) : 0); break;
        case 'sw2': add(p, nd('c'), nd(p.pos === 2 ? 't2' : 't1'), 1 / (c.ideal ? 1e-6 : R_SW)); break;
        case 'bat': {
          const a = nd('+'), b = nd('-'), e = CELL_E * p.cells, r = c.ideal ? 1e-4 : CELL_R * p.cells;
          add(p, a, b, 1 / r, { e, r }); src[a] += e / r; src[b] -= e / r; break;
        }
        case 'acv': {
          const a = nd('+'), b = nd('-'), e = p.amp * wave(p.wave, 2 * Math.PI * p.f * (c.t || 0)), r = c.ideal ? 1e-4 : R_AC;
          add(p, a, b, 1 / r, { e, r }); src[a] += e / r; src[b] -= e / r; break;
        }
        case 'xfmr': {   // i = G·v + ieq (G = (R + c·Lm)⁻¹, 후진 오일러 c=1/dt, 사다리꼴 c=2/dt)
          const a1 = nd('a1'), b1 = nd('b1'), a2 = nd('a2'), b2 = nd('b2'), q = (dyn && dyn[p.id]) || {}, X = xfP(p), s0 = { v1: q.v1 || 0, v2: q.v2 || 0, i1: q.i1 || 0, i2: q.i2 || 0 };
          const cc = dt ? (tr ? 2 : 1) / dt : 0, z11 = X.R1 + cc * X.L1, z12 = cc * X.M, z22 = X.R2 + cc * X.L2, det = z11 * z22 - z12 * z12, g11 = z22 / det, g12 = -z12 / det, g22 = z11 / det;
          let h1 = 0, h2 = 0;
          if (dt) { const u = 1 / dt, l1 = X.L1 * s0.i1 + X.M * s0.i2, l2 = X.M * s0.i1 + X.L2 * s0.i2; if (tr) { h1 = s0.v1 + 2 * u * l1 - X.R1 * s0.i1; h2 = s0.v2 + 2 * u * l2 - X.R2 * s0.i2; } else { h1 = u * l1; h2 = u * l2; } }
          const ie1 = g11 * h1 + g12 * h2, ie2 = g12 * h1 + g22 * h2;
          els.push({ p, a: a1, b: b1, g: g11, seg: 'p', ieq: ie1, x: { a: a2, b: b2, g: g12 } }); els.push({ p, a: a2, b: b2, g: g22, seg: 's', ieq: ie2, x: { a: a1, b: b1, g: g12 } });
          src[a1] -= ie1; src[b1] += ie1; src[a2] -= ie2; src[b2] += ie2; break;
        }
        case 'cap': case 'vcap': {
          const a = nd('a'), b = nd('b'), s = st(p);
          if (dt) { const g = (tr ? 2 : 1) * capF(p) / dt, j = g * s.v + (tr ? s.i : 0); add(p, a, b, g, { vp: s.v, ip: s.i }); src[a] += j; src[b] -= j; }
          else add(p, a, b, 0, { vp: s.v, ip: 0 });
          break;
        }
        case 'coil': {
          const a = nd('a'), b = nd('b'), s = st(p);
          if (dt) {
            const Ls = p.l * 1e-3 / dt;
            if (tr) { const g = 1 / (2 * Ls + coilR(p)), ieq = g * (s.v + (2 * Ls - coilR(p)) * s.i); add(p, a, b, g, { ieq }); src[a] -= ieq; src[b] += ieq; }
            else { const g = 1 / (coilR(p) + Ls), ieq = g * Ls * s.i; add(p, a, b, g, { ieq }); src[a] -= ieq; src[b] += ieq; }
          } else add(p, a, b, 1 / coilR(p), { ieq: 0 });
          break;
        }
        case 'diode': case 'led': {
          const a = nd('a'), b = nd('k'), D = diodeSpec(p), on = !p.blown && c.ds && c.ds[p.id];
          if (on) { const g = 1 / D.rd; add(p, a, b, g, { D, on: true }); src[a] += g * D.vf; src[b] -= g * D.vf; }
          else add(p, a, b, 0, { D, on: false });
          break;
        }
        case 'uno': {
          const v5 = nd('V5'), gn = nd('GN'), r5 = 0.5;
          add(p, v5, gn, 1 / r5, { usb: true, e: 5, r: r5 }); src[v5] += 5 / r5; src[gn] -= 5 / r5;   // USB 5 V
          add(p, nd('GN2'), gn, 1e6);                                                                    // GND 단자는 모두 같은 선
          const pins = p.pins || {}, B = boardOf(p);
          Object.keys(pins).forEach(name => {
            if (!B.terms[name]) return; const q = pins[name], a = nd(name);
            if (q.m === 1) { const vo = pinVout(q, name, c.t || 0, B), g = 1 / R_UNO_OUT; add(p, a, gn, g, { pin: name, vout: vo }); src[a] += g * vo; src[gn] -= g * vo; }
            else if (q.m === 2) add(p, v5, a, 1 / R_PULLUP, { pull: name });
          });
          break;
        }
        case 'solar': {      // 지수 곡선을 지금 추정 전압 c.sv 에서 접선(전류원 + 컨덕턴스)으로 바꿔 넣는다
          const a = nd('+'), b = nd('-'), v0 = (c.sv && c.sv[p.id]) || 0, ex = Math.exp(Math.min(v0, 4) / SOL_A);
          const g = SOL_I0 / SOL_A * ex + 1e-9, j = solIph(p) - SOL_I0 * (ex - 1) + (g - 1e-9) * v0;
          add(p, a, b, g, { j }); src[a] += j; src[b] -= j; break;
        }
        case 'node': case 'bread': break;      // 분기점·브레드보드: 소자가 아니라 도선이 모이는 곳
        case 'btn': add(p, nd('a'), nd('b'), p.down ? 1 / (c.ideal ? 1e-6 : R_SW) : 0); break;
        case 'ldr': add(p, nd('a'), nd('b'), 1 / ldrR(p)); break;
        case 'ntc': add(p, nd('a'), nd('b'), 1 / ntcR(p)); break;
        case 'buzz': add(p, nd('a'), nd('b'), 1 / R_BUZZ); break;
        case 'servo': add(p, nd('+'), nd('-'), 1 / R_SERVO); break;
        case 'sonar': add(p, nd('+'), nd('-'), 1 / R_SONAR); break;
        case 'lcd': add(p, nd('+'), nd('-'), 1 / 250); break;
        case 'dht': add(p, nd('+'), nd('-'), 1 / 2000); break;
        default: add(p, nd('+'), nd('-'), c.ideal ? (isA(p) ? 1e6 : 1e-12) : 1 / meterR(p));
      }
    });

    // 연결된 덩어리마다 기준 마디(0 V) 하나를 정해 나머지를 푼다
    const adj = Array.from({ length: n }, () => []);
    els.forEach(e => { if (e.g > 0 && e.a !== e.b) { adj[e.a].push(e.b); adj[e.b].push(e.a); } });
    const comp = new Array(n).fill(-1), refs = [];
    for (let s = 0; s < n; s++) {
      if (comp[s] >= 0) continue;
      const k = refs.length; refs.push(s); comp[s] = k; const stk = [s];
      while (stk.length) { const u = stk.pop(); adj[u].forEach(v => { if (comp[v] < 0) { comp[v] = k; stk.push(v); } }); }
    }
    const fixed = new Set();   // 전원 (−) 마디를 기준으로 삼으면 전위가 읽기 쉽다
    parts.filter(p => p.type === 'bat' || p.type === 'acv').forEach(p => { const nb = node(p.id + '.-'), k = comp[nb]; if (!fixed.has(k)) { refs[k] = nb; fixed.add(k); } });
    parts.filter(p => p.type === 'uno').forEach(p => { const nb = node(p.id + '.GN'), k = comp[nb]; if (!fixed.has(k)) { refs[k] = nb; fixed.add(k); } });
    const isRef = new Array(n).fill(false); refs.forEach(r => { isRef[r] = true; });
    const unk = [], pos = new Array(n).fill(-1);
    for (let i = 0; i < n; i++) if (!isRef[i]) { pos[i] = unk.length; unk.push(i); }
    const m = unk.length, A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
    els.forEach(e => {
      if (e.x) {   // 상호 결합: 이 권한의 전류가 다른 권선의 전압에도 비례한다
        const ja = pos[e.x.a], jb = pos[e.x.b], ia0 = pos[e.a], ib0 = pos[e.b], gx = e.x.g;
        if (ia0 >= 0) { if (ja >= 0) A[ia0][ja] += gx; if (jb >= 0) A[ia0][jb] -= gx; }
        if (ib0 >= 0) { if (ja >= 0) A[ib0][ja] -= gx; if (jb >= 0) A[ib0][jb] += gx; }
      }
      if (e.g <= 0 || e.a === e.b) return;
      const ia = pos[e.a], ib = pos[e.b];
      if (ia >= 0) { A[ia][ia] += e.g; if (ib >= 0) A[ia][ib] -= e.g; }
      if (ib >= 0) { A[ib][ib] += e.g; if (ia >= 0) A[ib][ia] -= e.g; }
    });
    for (let i = 0; i < n; i++) if (pos[i] >= 0) A[pos[i]][m] += src[i];
    for (let i = 0; i < m; i++) {      // 가우스 소거(부분 피벗)
      let mx = i; for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[mx][i])) mx = r;
      [A[i], A[mx]] = [A[mx], A[i]];
      const d = A[i][i] || 1e-30;
      for (let r = i + 1; r < m; r++) { const f = A[r][i] / d; if (f) for (let k = i; k <= m; k++) A[r][k] -= f * A[i][k]; }
    }
    const x = new Array(m).fill(0);
    for (let i = m - 1; i >= 0; i--) { let s = A[i][m]; for (let k = i + 1; k < m; k++) s -= A[i][k] * x[k]; x[i] = s / (A[i][i] || 1e-30); }
    const v = new Array(n).fill(0); for (let i = 0; i < n; i++) if (pos[i] >= 0) v[i] = x[pos[i]];

    const res = {}, diodes = [], solars = [];
    els.forEach(e => {
      const p = e.p, dv = v[e.a] - v[e.b];
      if (p.type === 'res') { const I = dv * e.g; res[p.id] = { V: dv, I, P: dv * I }; }
      else if (p.type === 'bulb') { const I = dv * e.g, B = BULBS[p.bt || 0], P = dv * I; res[p.id] = { V: dv, I, P, bright: Math.min(1.6, P / (B.v * B.i)), blow: P > 2 * B.v * B.i }; }
      else if (p.type === 'pot') {
        const I = dv * e.g, r = res[p.id] || (res[p.id] = { P: 0 });
        if (e.seg === 'aw') { r.Vaw = dv; r.Iaw = I; } else { r.Vwb = dv; r.Iwb = I; } r.P += dv * I;
      }
      else if (p.type === 'sw' || p.type === 'sw2') res[p.id] = { V: dv, I: dv * e.g };
      else if (p.type === 'cap' || p.type === 'vcap') { const I = dt ? e.g * (dv - e.vp) - (tr ? e.ip : 0) : 0; res[p.id] = { V: dv, I }; }
      else if (p.type === 'coil') { const I = e.g * dv + e.ieq; res[p.id] = { V: dv, I }; }
      else if (p.type === 'xfmr') { const o = res[p.id] || (res[p.id] = {}), I = e.g * dv + e.x.g * (v[e.x.a] - v[e.x.b]) + e.ieq; if (e.seg === 'p') { o.V1 = dv; o.I1 = I; o.V = dv; o.I = I; } else { o.V2 = dv; o.I2 = I; } }
      else if (p.type === 'diode' || p.type === 'led') {
        const I = e.on ? e.g * (dv - e.D.vf) : 0, lim = p.type === 'led' ? LED_MAX_A : DIODE_MAX_A;
        res[p.id] = { V: dv, I, on: !!e.on, blow: I > lim }; diodes.push({ id: p.id, V: dv, I, vf: e.D.vf, on: !!e.on });
      }
      else if (p.type === 'solar') { const I = e.j - e.g * dv; res[p.id] = { V: dv, I, P: dv * I }; solars.push({ id: p.id, V: dv }); }
      else if (p.type === 'bat' || p.type === 'acv') { const I = (e.e - dv) / e.r; res[p.id] = { I, Vt: dv, e: e.e }; }
      else if (p.type === 'uno') {
        const o = res[p.id] || (res[p.id] = { pins: {}, I5: 0 });
        if (e.usb) o.I5 = (e.e - dv) / e.r;                                        // 5 V 단자에서 나가는 전체 전류
        else if (e.pin) o.pins[e.pin] = { I: (e.vout - dv) * e.g, V: dv, vout: e.vout };   // 핀에서 회로로 나가는 전류(+)
        else if (e.pull) o.pins[e.pull] = { I: dv * e.g, pull: true };
      }
      else if (NEWTYPES.has(p.type)) res[p.id] = { V: dv, I: dv * e.g };
      else if (isA(p)) res[p.id] = { reading: dv * e.g, V: dv };
      else res[p.id] = { reading: dv, V: dv };
    });
    return { res, diodes, solars, node: key => v[node(key)], nid: key => node(key) };
  }

  /* dt가 있으면 축전기·코일을 그 시간 간격의 등가회로로 푼다(m: 'be' 후진 오일러, 'tr' 사다리꼴). 다이오드는 켜짐/꺼짐을 반복해서 맞춘다 */
  function analyze(parts, wires, dyn, dt, commit, t, opt) {
    opt = opt || {};
    const ds = {}; parts.forEach(p => { if (p.type === 'diode' || p.type === 'led') ds[p.id] = !!(dyn && dyn[p.id] && dyn[p.id].on); });
    const sv = {}; let hasSolar = false;
    parts.forEach(p => { if (p.type === 'solar') { hasSolar = true; sv[p.id] = (dyn && dyn[p.id] && dyn[p.id].v) || 0; } });
    let out;
    for (let it = 0; it < (hasSolar ? 80 : 14); it++) {
      out = solveOnce(parts, wires, { dyn, dt, t, ds, sv, ideal: opt.ideal, m: opt.m || 'be' });
      let ch = false;
      out.diodes.forEach(d => { if (ds[d.id] && d.I < -1e-9) { ds[d.id] = false; ch = true; } else if (!ds[d.id] && d.V > d.vf + 1e-9) { ds[d.id] = true; ch = true; } });
      out.solars.forEach(x => {        // 전압이 크게 오를 때는 로그로 줄여야 지수 곡선에서 발산하지 않는다
        const d = x.V - sv[x.id]; if (Math.abs(d) <= 1e-6) return; ch = true;
        sv[x.id] = d > 2 * SOL_A ? sv[x.id] + SOL_A * Math.log(1 + d / SOL_A) : x.V;
      });
      if (!ch) break;
    }
    if (commit && dt && dyn) parts.forEach(p => {
      const r = out.res[p.id];
      if (p.type === 'cap' || p.type === 'vcap' || p.type === 'coil') dyn[p.id] = { v: r.V, i: r.I };
      else if (p.type === 'xfmr') dyn[p.id] = { v1: r.V1, i1: r.I1, v2: r.V2, i2: r.I2 };
      else if (p.type === 'diode' || p.type === 'led') dyn[p.id] = { on: ds[p.id] };
      else if (p.type === 'solar') dyn[p.id] = { v: r.V };
    });
    out.issues = [];
    return out;
  }

  /* 경고 문장 만들기 */
  function diagnose(parts, R) {
    const out = [];
    const nm = p => p.name;
    parts.forEach(p => {
      const r = R.res[p.id]; if (!r) return;
      if (p.type === 'uno') {
        Object.keys(r.pins).forEach(k => {
          const q = r.pins[k], a = Math.abs(q.I);
          if (q.pull) return;
          if (a > PIN_MAX_A) out.push(['bad', `⚠ 아두이노 ${k} 핀에 ${(a * 1000).toFixed(0)} mA가 흘러요! 핀 하나는 최대 40 mA(권장 20 mA)입니다. 저항을 직렬로 넣거나 합선을 확인하세요.`]);
          else if (a > 0.02) out.push(['warn', `아두이노 ${k} 핀에 ${(a * 1000).toFixed(0)} mA — 권장(20 mA)을 넘었어요.`]);
        });
        if (r.I5 > 0.5) out.push(['bad', `⚠ 아두이노 5 V 단자에서 ${(r.I5 * 1000).toFixed(0)} mA가 나가요. USB 전원은 약 500 mA까지입니다.`]);
        return;
      }
      if ((p.type === 'bat' || p.type === 'acv') && (Math.abs(r.I) > 1.5 || (p.type === 'bat' && (r.e - r.Vt) > 0.4 * r.e && r.I > 0.5))) out.push(['bad', `⚠ 합선에 가까워요! ${nm(p)}에서 ${Math.abs(r.I).toFixed(1)} A가 흘러요. 스위치를 열고 도선·전류계 연결을 확인하세요. (전류계는 재려는 곳과 직렬)`]);
      if (p.type === 'res' && r.P > R_RATED_W) out.push(['warn', `🔥 ${nm(p)}(${p.nom} Ω)이 뜨거워요: ${r.P.toFixed(2)} W (정격 ${R_RATED_W} W). 큰 저항으로 바꾸거나 전압을 낮추세요.`]);
      if (p.type === 'pot' && r.P > 1) out.push(['warn', `🔥 ${nm(p)}이 뜨거워요: ${r.P.toFixed(2)} W (정격 1 W).`]);
      if (p.type === 'xfmr' && (Math.abs(r.I1) > COIL_MAX_A || Math.abs(r.I2) > COIL_MAX_A)) out.push(['warn', `🔥 ${nm(p)}의 코일에 ${Math.max(Math.abs(r.I1), Math.abs(r.I2)).toFixed(2)} A가 흘러 뜨거워요 (허용 ${COIL_MAX_A} A). 부하 저항을 크게 하세요.`]);
      if (p.type === 'coil' && Math.abs(r.I) > COIL_MAX_A) out.push(['warn', `🔥 ${nm(p)}에 ${Math.abs(r.I).toFixed(2)} A가 흘러 뜨거워요 (허용 ${COIL_MAX_A} A). 저항을 직렬로 넣어 전류를 줄이세요.`]);
      if ((p.type === 'bulb' || p.type === 'led' || p.type === 'diode') && p.blown) out.push(['bad', `💥 ${nm(p)}이(가) 타 버렸어요. 부품을 눌러 '새 부품으로 교체'를 하고, 저항을 직렬로 넣거나 전압을 낮춰 다시 해 보세요.`]);
      else if (p.type === 'bulb' && r.bright > 1.3) out.push(['warn', `💡 ${nm(p)}에 정격(${BULBS[p.bt || 0].n})보다 센 전력이 걸려요. 곧 끊어질 수 있어요.`]);
      else if (p.type === 'led' && r.I > 0.03) out.push(['warn', `💡 ${nm(p)}에 ${(r.I * 1000).toFixed(0)} mA! LED는 보호 저항 없이 쓰면 타요.`]);
      if (isA(p) && Math.abs(rd(r)) > 1.15 * rangeOf(p)) out.push(['warn', `${nm(p)} 범위 초과: 더 큰 범위로 바꾸세요.`]);
      if (isV(p) && Math.abs(rd(r)) > 1.15 * rangeOf(p)) out.push(['warn', `${nm(p)} 범위 초과: 더 큰 범위로 바꾸세요.`]);
      if ((isA(p) || isV(p)) && !p.acOnly && rd(r) < -1e-6 * rangeOf(p) * 10 && Math.abs(rd(r)) > 0.02 * rangeOf(p)) out.push(['warn', `${nm(p)}: 바늘이 거꾸로 가요. (+)(−) 단자 연결이 반대예요.`]);
      if ((isA(p) || isV(p)) && !p.acOnly && p.mode !== 'AC' && parts.some(q => q.type === 'acv') && Math.abs(rd(r)) < 0.03 * rangeOf(p)) out.push(['info', `${nm(p)}는 직류(=DC) 모드라서 교류의 평균값(거의 0)을 보여 줘요. 계기의 =DC 단추를 눌러 ~AC로 바꾸거나 부품 상자의 '교류 전용 계기'를 쓰면 실효값을 읽어요.`]);
    });
    return out;
  }

  const engine = { BOARDS, boardOf, analyze, diagnose, rangeOf, meterR, resActual, TERMS, termsOf, isA, isV, isAnalog, RANGES, CELL_E, CELL_R, E_NOMINAL, CAP_UF, COIL_MH, POT_R, FREQS, BULBS, LEDS, R_COIL_DCR, R_AC, diodeSpec, rd };
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  root.FreeLabEngine = engine;
  root.FreeLabEngineReady = true;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI); else initUI();
  }

  /* ================= 화면 ================= */
  function initUI() {
    const host = document.getElementById('freeLab'), tabs = document.getElementById('tabs');
    if (!host || !tabs) return;
    const layout = document.querySelector('.layout');
    const NS = 'http://www.w3.org/2000/svg', BW = 1200, BH = document.body.dataset.lab === 'arduino' ? 1000 : 720;
    const AM = document.body.dataset.lab === 'arduino';          // 같은 코드를 두 페이지가 쓴다: 회로 실험실 / 아두이노 실험실
    const KEY = AM ? 'arduinoLab-v1' : 'circuitLab-v1';
    const ARDPAGE = '../arduino-lab/index.html';
    const hasArd = list => Array.isArray(list) && list.some(p => p && ARDTYPES.has(p.type));
    let movedArd = false;
    const S = { parts: [], wires: [], nid: 1, sel: null, pending: null, theory: false, schem: false, dyn: {}, macc: {}, win: 0, beLeft: 3, t: 0, run: true, speed: 1, hist: [], hideVal: false, rows: [], cnt: { R: 0, A: 0, V: 0, B: 0 }, sketch: '', snd: false, board: 'uno', ortho: true };
    const WCOL = { red: '#d64545', black: '#26303c', blue: '#1f6fd6', green: '#1e8f4e', orange: '#e08a00' };
    const BANDS = ['#111', '#7a4a1c', '#d64545', '#f08a1c', '#f2d21b', '#2e9b45', '#2f6fd6', '#8a4fc7', '#888', '#fff'];
    const AR = ['30 mA', '300 mA', '3 A'], VR = ['3 V', '15 V'];
    let R = null, msgs = [], rafPending = false, needles = {}, drag = null;

    /* ---------- 저장 ---------- */
    /* 12/26 보드를 실물 비율로 키우기 전의 배치를 새 배치로 옮긴다: 보드는 아래로 140, 보드 밑의 부품은 280 */
    const LAYOUT = 2;
    function relayout(parts) {
      const u = parts.find(p => p.type === 'uno'); if (!AM || !u) return;
      const y0 = u.y, flat = (u.rot || 0) % 180 === 0;
      parts.forEach(p => { p.y = Math.min(BH - 60, p === u ? p.y + 140 : flat && p.y > y0 + 40 ? p.y + 280 : p.y); });
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ layout: LAYOUT, parts: S.parts, wires: S.wires, nid: S.nid, rows: S.rows, cnt: S.cnt, hideVal: S.hideVal, sketch: S.sketch, board: S.board, ortho: S.ortho, ov: 1 })); } catch (e) { } }
    function load() {   // 예전에는 한 보드에 함께 저장했다: 아두이노가 든 작업은 아두이노 실험실 자리로 옮긴다
      try {
        let raw = localStorage.getItem(KEY);
        const old = localStorage.getItem('circuitLab-v1'), oj = old && JSON.parse(old);
        if (oj && hasArd(oj.parts)) {
          if (!localStorage.getItem('arduinoLab-v1')) localStorage.setItem('arduinoLab-v1', old);
          localStorage.removeItem('circuitLab-v1'); movedArd = true; raw = AM ? localStorage.getItem(KEY) : null;
        }
        const j = JSON.parse(raw || 'null'); if (j && Array.isArray(j.parts)) { Object.assign(S, { parts: j.parts, wires: j.wires || [], nid: j.nid || 1, rows: j.rows || [], cnt: j.cnt || S.cnt, hideVal: !!j.hideVal, sketch: j.sketch || '', board: BOARDS[j.board] ? j.board : 'uno', ortho: j.ortho === undefined || (!AM && !j.ov) ? true : !!j.ortho }); /* ov: 회로 실험실도 직각 배선을 기본으로 바꾼 뒤 저장한 것 */ if (j.layout !== LAYOUT) relayout(S.parts); S.parts.forEach(p => { delete p.down; if (p.type === 'uno') p.pins = {}; }); }
      } catch (e) { } }

    /* ---------- 화면 틀 ---------- */
    const css = document.createElement('style');
    css.textContent = `
    #freeLab{margin-top:4px}
    .fl-wrap{display:grid;grid-template-columns:224px minmax(0,1fr) 300px;gap:12px;align-items:start}
    .fl-tray,.fl-side>*{background:#fff;border:1px solid var(--border);border-radius:var(--radius);padding:10px}
    .fl-tray b{display:block;margin-bottom:4px}.fl-tray .fl-hint{font-size:.78em;color:var(--sub);margin-bottom:8px;line-height:1.4}
    .fl-items{display:flex;flex-direction:column;gap:6px}
    .fl-item{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;background:#fafcff;cursor:grab;touch-action:none;user-select:none;font-size:.9em}
    .fl-item:hover{border-color:var(--accent);background:#eef5ff}.fl-item svg{flex:0 0 auto}
    .fl-item select{margin-left:auto;max-width:78px;flex:0 0 auto;font:inherit;font-size:.9em}.fl-pop{position:absolute;z-index:5;background:#fff;border:2px solid var(--accent);border-radius:10px;padding:6px 8px;display:flex;gap:6px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.2);font-size:.88em;transform:translateX(-50%);white-space:nowrap}
    .fl-pop input{width:84px;font:inherit;padding:2px 4px}.fl-pop select{font:inherit}
    .fl-sim{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:.9em}.fl-sim button,.fl-sim select{font:inherit;padding:4px 8px}#fl-t{font-variant-numeric:tabular-nums;min-width:70px}
    #fl-xf{margin-top:10px;padding:10px;border:1px solid var(--border);border-radius:10px;background:#fffaf3}#fl-xf table{margin-bottom:8px}
    #fl-phase{margin-top:10px;padding:10px;border:1px solid var(--border);border-radius:10px;background:#fbfcfe}.fl-phh{margin-bottom:6px}#fl-phn{color:#5b6877;font-size:.88em}
    .fl-pht{width:100%;border-collapse:collapse;font-size:.88em}.fl-pht th,.fl-pht td{border:1px solid #dde4ee;padding:4px 6px;text-align:left;vertical-align:top}.fl-pht th{background:#eef3fa}.fl-pht tr.fl-phsrc td{background:#f3f0fb}.fl-pht small{color:#5b6877}
    .fl-phs{margin:8px 0 4px}.fl-phs select{font:inherit;padding:3px 6px}.fl-phd{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}.fl-phd>div{flex:1 1 280px;min-width:0}.fl-ph-d{width:100%;max-width:380px;height:auto;background:#fff;border:1px solid var(--border);border-radius:8px}.fl-phc{font-size:.85em;color:#44505f;margin-top:4px}
    #fl-phw{margin-top:8px;font-size:.9em}#fl-phw ul{margin:6px 0 0 1.1em;padding:0}#fl-phw li{margin:4px 0}
    .fl-ch{width:100%;height:auto;background:#fff;border:1px solid var(--border);border-radius:8px;margin-top:8px}
    .fl-bar select#fl-axsel{font:inherit;padding:5px 8px;border:2px solid var(--accent);border-radius:8px;font-weight:700;max-width:100%}#fl-tip{margin-bottom:8px}.fl-side .errc{font-weight:700}.fl-gd{position:fixed;inset:0;background:rgba(15,25,40,.55);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px}
    .fl-gd[hidden]{display:none}.fl-gb{background:#fff;border-radius:14px;max-width:860px;width:100%;max-height:92vh;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.35)}
    .fl-gh{display:flex;gap:8px;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border)}.fl-gh b{flex:1;font-size:1.05em}.fl-gh button{padding:6px 12px}.fl-gh button.on{background:var(--accent);color:#fff;border-color:var(--accent)}
    .fl-gc{overflow:auto;padding:6px 20px 18px;line-height:1.65;font-size:.93em}.fl-gc h3{margin:16px 0 4px;font-size:1.02em;color:#1d4a85}.fl-gc table{border-collapse:collapse;width:100%;margin:6px 0;font-size:.95em}.fl-gc th,.fl-gc td{border:1px solid var(--border);padding:4px 8px;text-align:left;vertical-align:top}.fl-gc th{background:#f2f5fa}.fl-gc ul,.fl-gc ol{margin:4px 0 4px 20px;padding:0}.fl-gc kbd{border:1px solid #bbb;border-bottom-width:2px;border-radius:4px;padding:0 5px;background:#f7f7f7;font-size:.9em}
    .fl-sep{font-size:.75em;color:var(--sub);margin:6px 0 0}
    .fl-trash{margin-top:10px;border:2px dashed #c9d3e0;border-radius:8px;padding:10px 6px;text-align:center;font-size:.8em;color:var(--sub)}
    .fl-trash.hot{border-color:#d64545;color:#d64545;background:#fff1f1}
    .fl-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:.88em}
    .fl-bar button{padding:6px 10px;font-size:.95em}.fl-bar label{display:inline-flex;gap:4px;align-items:center;cursor:pointer}
    .fl-board{position:relative;overflow:auto;border:1px solid var(--border);border-radius:var(--radius);background:#fff}
    .fl-board svg{display:block;width:100%;min-width:720px;height:auto;touch-action:none;user-select:none;-webkit-user-select:none}
    .fl-msgs{margin-top:8px;display:flex;flex-direction:column;gap:6px;min-height:20px}
    .fl-msg{padding:7px 10px;border-radius:8px;font-size:.9em;line-height:1.45;border:1px solid}
    .fl-msg.bad{background:#fff0f0;border-color:#e59a9a;color:#9a1f1f}.fl-msg.warn{background:#fff8e6;border-color:#e8c76f;color:#6b4e00}.fl-msg.info{background:#eef5ff;border-color:#b9d3f5;color:#1d4a85}
    .fl-side{display:flex;flex-direction:column;gap:10px}
    .fl-side table{width:100%;border-collapse:collapse;font-size:.86em}.fl-side th,.fl-side td{border:1px solid var(--border);padding:4px 6px;text-align:center}
    .fl-side th{background:#f2f5fa}.fl-side input[type=text]{width:100%;border:1px solid #cfd8e3;border-radius:5px;padding:3px 5px;font:inherit}
    .fl-side .fl-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.fl-side .fl-btns button{padding:6px 10px;font-size:.88em}
    .fl-side summary{cursor:pointer;font-weight:700}.fl-side ol{margin:8px 0 0 18px;font-size:.86em;line-height:1.6}
    .fl-sub .fl-gb{max-width:560px}.fl-sub label{display:block;margin:8px 0 2px;font-size:.9em;font-weight:700}
    .fl-sub input[type=text],.fl-sub textarea{width:100%;font:inherit;padding:6px 8px;border:1px solid #cfd8e3;border-radius:6px}.fl-sub .row{display:flex;gap:10px}.fl-sub .row>div{flex:1}
    .fl-sub .opt{font-weight:400;display:inline-flex;gap:4px;margin-right:12px;align-items:center}.fl-sub .st{margin-top:8px;min-height:1.4em;font-size:.92em}.fl-sub .st.bad{color:#b3261e}.fl-sub .st.ok{color:#1e8f4e;font-weight:700}
    .fl-code{background:#fff;border:1px solid var(--border);border-radius:var(--radius);padding:10px;margin-top:8px}
    .fl-codebar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px;font-size:.9em}.fl-codebar button{padding:5px 10px}
    .fl-ed{display:flex;border:1px solid #cfd8e3;border-radius:6px;overflow:hidden;background:#1e2430}
    .fl-ln{margin:0;padding:8px 6px;text-align:right;color:#6b7a8c;background:#171c26;font:13px/1.5 ui-monospace,Consolas,monospace;user-select:none;min-width:34px;overflow:hidden;white-space:pre}
    .fl-src{flex:1;min-width:0;min-height:260px;height:300px;max-height:520px;border:0;outline:0;resize:vertical;padding:8px;background:#1e2430;color:#e6edf6;font:13px/1.5 ui-monospace,Consolas,monospace;tab-size:2;white-space:pre;overflow:auto}
    .fl-sin{display:flex;gap:6px;margin-top:6px}.fl-sin input{flex:1;font:13px ui-monospace,Consolas,monospace;padding:5px 8px;border:1px solid #cfd8e3;border-radius:6px}.fl-sin button{padding:5px 12px}
    .fl-skst{font-size:.88em}.fl-skst.bad{color:#b3261e;font-weight:700}.fl-skst.ok{color:#1e8f4e;font-weight:700}
    .fl-ser{margin-top:8px}.fl-ser pre{margin:4px 0 0;background:#0f141c;color:#9be39b;border-radius:6px;padding:8px;height:130px;overflow:auto;font:13px/1.45 ui-monospace,Consolas,monospace;white-space:pre-wrap}
    .fl-pend{animation:flpulse 1s infinite}@keyframes flpulse{0%,100%{stroke-opacity:1}50%{stroke-opacity:.2}}
    @media(max-width:1100px){.fl-wrap{grid-template-columns:minmax(0,1fr)}.fl-tray .fl-items{flex-direction:row;flex-wrap:wrap}.fl-item{flex:0 0 auto}}
    `;
    document.head.appendChild(css);

    host.innerHTML = `<div class="fl-wrap">
      <div class="fl-tray"><b>🧰 부품 상자</b><div class="fl-hint">끌어서 보드에 놓거나, 눌러서 추가하세요.</div><div class="fl-items" id="fl-items"></div>
        <div class="fl-trash" id="fl-trash">🗑 부품을 여기로 끌면 삭제</div></div>
      <div class="fl-mid"><div class="fl-bar"><button id="fl-guide" class="primary">📖 사용 안내 · Guide</button>
          <button id="fl-rot" title="선택한 부품 회전 (R 키)">⟳ 회전</button><button id="fl-del">선택 삭제</button><button id="fl-clear">모두 지우기</button>
          <button id="fl-schem" class="primary">🔌 회로도 보기</button><label><input type="checkbox" id="fl-hide"> 저항 값 가리기(색띠로 읽기)</label>
          <label><input type="checkbox" id="fl-theory"> 이론값 보기(교사용)</label><label><input type="checkbox" id="fl-snd"> 🔊 부저 소리</label><button id="fl-submit" class="primary" title="내 회로(와 코드)를 선생님께 제출">📤 교사에게 제출</button>
          <select id="fl-axsel" title="예제 불러오기"></select>
          <label id="fl-boardlb">보드 <select id="fl-boardsel">${Object.keys(BOARDS).map(k => `<option value="${k}">${BOARDS[k].name}</option>`).join('')}</select></label>
          <button id="fl-tidy" title="한 단자에 몰린 도선을 분기점으로 모아 정리합니다">✨ 선 정리</button><label><input type="checkbox" id="fl-ortho"> 직각 배선</label></div>
        <div class="fl-msg warn" id="fl-assign" hidden></div>
        <div class="fl-msg info" id="fl-tip" hidden></div>
        <div class="fl-board" id="fl-board"></div><div class="fl-sim" id="fl-sim" hidden><b>⏱ 시간</b> <span id="fl-t">0.000 s</span>
          <button id="fl-run">⏸ 멈춤</button><button id="fl-reset">↺ 방전·처음으로</button>
          <label>화면 시간 <select id="fl-win"><option value="-2">교류 2주기(자동)</option><option value="-3">교류 3주기(자동)</option><option value="-5">교류 5주기(자동)</option><option value="-10">교류 10주기(자동)</option><option value="0">전체</option><option value="0.005">5 ms</option><option value="0.02">20 ms</option><option value="0.06">60 ms</option><option value="0.2">200 ms</option><option value="1">1 s</option><option value="5">5 s</option></select></label>
          <label>속도 <select id="fl-speed"><option value="0.01">1/100배 (아주 느리게)</option><option value="0.1">1/10배 (느리게)</option><option value="1">실제 속도</option><option value="10">10배 빠르게</option><option value="100">100배 빠르게</option></select></label></div>
        <div id="fl-chart"></div><div id="fl-phase" hidden></div><div id="fl-xf" hidden></div>
        <div class="fl-code" id="fl-code" hidden>
          <div class="fl-codebar"><b>💻 아두이노 코드</b><button id="fl-up" class="primary">▶ 업로드·실행</button><button id="fl-stop">■ 정지</button><span id="fl-skst" class="fl-skst"></span></div>
          <div class="fl-ed"><pre class="fl-ln" id="fl-ln">1</pre><textarea class="fl-src" id="fl-src" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea></div>
          <div class="fl-ser"><b>🖥 시리얼 모니터</b> <button id="fl-sclr">지우기</button><pre id="fl-sout"></pre>
            <div class="fl-sin"><input type="text" id="fl-sin" placeholder="시리얼 입력 (예: 25, on) — Enter로 보내기" autocomplete="off" maxlength="80"><button id="fl-ssend">보내기</button></div></div></div>
        <div class="fl-msgs" id="fl-msgs" aria-live="polite"></div></div>
      <div class="fl-side">
        <div><b>📟 계기</b><table id="fl-meters"></table></div>
        <div><b>📝 측정 기록</b><table id="fl-rec"></table><div class="fl-btns"><button id="fl-addrow" class="primary">지금 값 기록</button><button id="fl-copy">📋 보고서 복사</button><button id="fl-clrrows">표 지우기</button><button id="fl-link">🔗 회로 링크 복사</button><button id="fl-load">📥 링크로 불러오기</button></div></div>
        <details ${AM ? '' : 'open'}><summary>❓ 사용법 · Quick start (<a href="#" id="fl-guide2">전체 안내 / full guide</a>)</summary><ol>
          <li>부품 상자에서 <b>건전지·스위치·저항·계기</b>를 보드로 끌어다 놓습니다.</li>
          <li>부품 끝의 <b>동그란 단자</b>를 끌어 다른 단자에 놓으면 도선이 이어집니다. (또는 두 단자를 차례로 탭)</li>
          <li><b>전류계</b>는 재려는 곳과 <b>직렬</b>, <b>전압계</b>는 재려는 곳과 <b>병렬</b>. 계기의 <b>(+)는 전지 (+)쪽</b>에 이어요.</li>
          <li><b>스위치를 닫고</b>(레버 클릭) 값을 읽습니다. 계기 아래 <b>범위</b> 단추로 눈금을 바꿔요.</li>
          <li>도선은 클릭해서 <b>선택 삭제</b>. 부품을 눌러 끌면 옮겨요. 값은 위 표에 기록하세요.</li></ol></details>
        ${AM ? `<details open><summary>🤖 아두이노 빠른 시작</summary><ol>
          <li>위의 예제 목록에서 고르면 회로와 코드가 함께 올라와요.</li>
          <li>직접 만들 때는 아두이노 보드부터 놓으세요. 위의 <b>보드</b> 목록에서 종류를 바꿀 수 있어요.</li>
          <li>핀(D2~D13, A0~A5, 5V, GND 등)의 동그란 단자에 <b>도선</b>으로 LED·센서를 이어요. <b>GND</b>도 꼭요.</li>
          <li>도선이 엉키면 도선을 <b>두 번 눌러 분기점</b>을 만들고 끌어 옮기거나, <b>✨ 선 정리</b>를 누르세요.</li>
          <li><b>▶ 업로드·실행</b>을 누르면 코드가 돌아가요. 버튼은 <b>누르고 있는 동안</b>, 센서 값은 부품을 눌러 <b>슬라이더</b>로 바꿔요.</li></ol></details>` : ''}
      </div></div>`;
    const $ = id => host.querySelector('#' + id);
    if (!AM) { $('fl-snd').parentElement.hidden = true; $('fl-boardlb').hidden = true; } else $('fl-schem').hidden = true;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${BW} ${BH}`);
    $('fl-board').appendChild(svg);

    /* ---------- SVG 도우미 ---------- */
    function h(tag, attrs, ...kids) {
      const e = document.createElementNS(NS, tag);
      if (attrs) for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
      kids.forEach(k => { if (k === undefined || k === null) return; e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
      return e;
    }
    const T = (txt, x, y, size, fill, anchor, weight) => h('text', { x, y, 'font-size': size, fill: fill || '#1c2733', 'text-anchor': anchor || 'middle', 'font-weight': weight || 400, 'font-family': '"Malgun Gothic","Segoe UI",sans-serif', 'pointer-events': 'none' }, txt);
    function toBoard(e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const q = pt.matrixTransform(m.inverse()); return { x: q.x, y: q.y }; }
    const snap = v => Math.round(v / 10) * 10;
    const partById = id => S.parts.find(p => p.id === id);
    const tdef = (p, t) => termsOf(p)[t];
    function rotv(x, y, rot) { switch (((rot || 0) % 360 + 360) % 360) { case 90: return [-y, x]; case 180: return [-x, -y]; case 270: return [y, -x]; default: return [x, y]; } }
    function tpos(key) { const [id, t] = key.split('.'); const p = partById(id); if (!p) return null; const d = tdef(p, t); if (!d) return null; const o = rotv(d.x, d.y, p.rot); return { x: p.x + o[0], y: p.y + o[1], d: rotv(d.d[0], d.d[1], p.rot), p, t }; }

    /* ---------- 부품 만들기 ---------- */
    function bandColors(v) {
      v = Math.max(0.1, v); let e = Math.floor(Math.log10(v)) - 1, d = Math.round(v / Math.pow(10, e));
      if (d >= 100) { d = Math.round(d / 10); e++; }
      return [BANDS[Math.floor(d / 10)], BANDS[d % 10], e >= 0 ? BANDS[Math.min(9, e)] : (e === -1 ? '#d4a82a' : '#c0c0c0')];
    }
    function fmtOhm(v) { return v >= 1e6 ? (v / 1e6) + ' MΩ' : v >= 1000 ? (v / 1000) + ' kΩ' : v + ' Ω'; }
    const fmtC = v => v < 0.001 ? +(v * 1e6).toFixed(1) + ' pF' : v + ' µF', fmtL = v => v >= 1000 ? (v / 1000) + ' H' : v + ' mH';
    const valTxt = p => p.type === 'res' ? fmtOhm(p.nom) : p.type === 'cap' ? fmtC(p.c) : p.type === 'coil' ? fmtL(p.l) : '';
    const isRCL = p => p.type === 'res' || p.type === 'cap' || p.type === 'coil';
    const hasDyn = () => S.parts.some(p => p.type === 'cap' || p.type === 'vcap' || p.type === 'coil' || p.type === 'xfmr' || p.type === 'acv' || p.type === 'uno');
    function freeSpot(type) {
      const big = type !== 'res' && type !== 'sw';
      for (let k = 0; k < 40; k++) {
        const x = 170 + (k % 5) * 165 + (big ? 0 : 0), y = (big ? 170 : 130) + Math.floor(k / 5) * 170;
        if (y > BH - 90) break;
        if (S.parts.some(q => q.type === 'bread' && Math.abs(x - q.x) < 390 && Math.abs(y - q.y) < 240)) continue;
        const u = S.parts.find(q => q.type === 'uno'), vert = u && (u.rot || 0) % 180 !== 0, ub = u && boardOf(u).bb;
        if (u && Math.abs(x - u.x) < (vert ? ub[3] / 2 + 55 : ub[2] / 2 + 32) && Math.abs(y - u.y) < (vert ? ub[2] / 2 + 32 : ub[3] / 2 + 65)) continue;
        if (!S.parts.some(q => Math.abs(q.x - x) < 120 && Math.abs(q.y - y) < 110)) return { x, y };
      }
      return { x: 120 + Math.random() * 600, y: 120 + Math.random() * 300 };
    }
    function plug(p) {      // 다리가 구멍 가까이에 있으면 구멍에 맞춘다. 다른 다리·선이 꽂힌 구멍에는 붙이지 않는다
      const rest = S.parts.filter(q => q !== p), used = new Set(Object.values(breadLinks(rest, S.wires, termsOf).legs));
      S.wires.forEach(w => { used.add(w.a); used.add(w.b); });
      const at = () => Object.keys(termsOf(p)).map(t => { const q = termsOf(p)[t], o = rotv(q.x, q.y, p.rot); return { x: p.x + o[0], y: p.y + o[1] }; });
      for (const b of S.parts.filter(q => q.type === 'bread')) for (const l of at()) {
        const c = Math.round((l.x - b.x + 290) / 20) + 1, ry = Object.values(BREAD_Y).map(v => b.y + v).find(v => Math.abs(l.y - v) <= 11);
        if (c < 1 || c > BREAD_COLS || ry === undefined || Math.abs(l.x - b.x - breadX(c)) > 11) continue;
        const dx = b.x + breadX(c) - l.x, dy = ry - l.y; p.x += dx; p.y += dy;
        if (at().some(m => { const h = legHole(b, m.x, m.y); return h && used.has(b.id + '.' + h); })) { p.x -= dx; p.y -= dy; say2($('fl-tip'), '⛔ 이미 꽂힌 구멍', '그 구멍에는 다른 다리나 선이 있어요. 옆의 빈 구멍에 꽂아 주세요.'); $('fl-tip').hidden = false; return false; }
        return true;
      }
      return false;
    }
    const nx = k => (S.cnt[k] = (S.cnt[k] || 0) + 1);
    function addPart(type, opt, x, y) {
      if (type === 'uno') { const old = S.parts.find(q => q.type === 'uno'); if (old) { S.sel = { k: 'part', id: old.id }; update(); return old; } }
      const p = { id: 'p' + (S.nid++), type, x: 0, y: 0 };
      if (type === 'res') { p.nom = opt.nom || 100; p.tol = (Math.random() * 2 - 1) * 0.05; p.name = 'R' + (++S.cnt.R); }
      else if (type === 'sw') { p.closed = false; p.name = '스위치'; }
      else if (type === 'vcap') { p.pos = 0.5; p.name = 'VC' + nx('VC'); }
      else if (type === 'cap') { p.c = opt.val || 100; p.name = 'C' + (S.cnt.C = (S.cnt.C || 0) + 1); }
      else if (type === 'coil') { p.l = opt.val || 100; p.name = 'L' + (S.cnt.L = (S.cnt.L || 0) + 1); }
      else if (type === 'acv') { p.amp = 6; p.f = opt.val || 50; p.name = '교류전원' + nx('N'); if (!S.parts.some(q => q.type === 'acv')) { if (S.win === 0) S.win = -3; if (S.speed > 0.1) S.speed = 0.1; } }
      else if (type === 'xfmr') { p.n1 = 200; p.n2 = 100; p.k = 0.99; p.name = '변압기' + nx('X'); }
      else if (type === 'bulb') { p.bt = opt.val || 0; p.name = '전구' + nx('G'); }
      else if (type === 'pot') { p.nom = opt.val || 470; p.pos = 0.5; p.name = 'RV' + nx('P'); }
      else if (type === 'diode') { p.name = 'D' + nx('D'); }
      else if (type === 'led') { p.col = opt.val || 0; p.name = 'LED' + nx('E'); }
      else if (type === 'sw2') { p.pos = 1; p.name = '스위치(쌍투)'; }
      else if (type === 'uno') { if (S.board !== 'uno') p.board = S.board; p.name = boardOf(p).short; p.pins = {}; if (!S.sketch) S.sketch = DEFAULT_SKETCH; }
      else if (type === 'node') { p.name = '분기점'; }
      else if (type === 'bread') { p.name = '브레드보드'; }
      else if (type === 'btn') { p.down = false; p.name = '버튼' + nx('U'); }
      else if (type === 'ldr') { p.lux = 0.6; p.name = 'LDR' + nx('Q'); }
      else if (type === 'ntc') { p.temp = 25; p.name = '서미스터' + nx('H'); }
      else if (type === 'sonar') { p.dist = 50; p.name = '초음파' + nx('W'); }
      else if (type === 'servo') { p.name = '서보' + nx('M'); p._a = 90; }
      else if (type === 'buzz') { p.name = '부저' + nx('Z'); }
      else if (type === 'dht') { p.temp = 24; p.hum = 55; p.name = 'DHT' + nx('T'); }
      else if (type === 'lcd') { p.name = 'LCD'; }
      else if (type === 'solar') { p.light = 1; p.name = '태양전지' + nx('S'); }
      else if (type === 'bat') { p.cells = 4; p.name = '건전지' + (++S.cnt.B > 1 ? S.cnt.B : ''); }
      else { p.range = 0; if (opt.ac) { p.mode = 'AC'; p.acOnly = true; } p.name = (isA(p) ? 'A' : 'V') + (opt.ac ? '~' : '') + (isA(p) ? ++S.cnt.A : ++S.cnt.V); }
      if (AM && type !== 'cap' && TERMS_FIT[type]) p.fit = 1;      // 판에 바로 꽂는 실물 다리 간격
      const s0 = (x === undefined) ? (type === 'uno' ? { x: 600, y: AM ? 730 : 330 } : type === 'bread' ? { x: 560, y: 230 } : freeSpot(type)) : { x: snap(x), y: snap(y) };
      p.x = Math.max(80, Math.min(BW - 80, s0.x)); p.y = Math.max(80, Math.min(BH - 90, s0.y));
      if (type !== 'bread' && type !== 'uno') plug(p);
      S.parts.push(p); S.sel = { k: 'part', id: p.id };
      if (type === 'uno' && x === undefined && !S.parts.some(q => q.type === 'bread') && S.parts.length === 1) S.parts.unshift({ id: 'p' + (S.nid++), type: 'bread', name: '브레드보드', x: 560, y: 230 });
      update(); return p;
    }
    function removePart(id) {
      const gone = partById(id);
      if (gone && gone.type === 'node') {     // 분기점만 없애고 연결은 그대로 둔다
        const key = id + '.j', nb = S.wires.filter(w => w.a === key || w.b === key).map(w => ({ k: w.a === key ? w.b : w.a, c: w.c }));
        nb.slice(1).forEach(x => { if (x.k !== nb[0].k && !S.wires.some(w => (w.a === x.k && w.b === nb[0].k) || (w.b === x.k && w.a === nb[0].k))) S.wires.push({ id: 'w' + (S.nid++), a: nb[0].k, b: x.k, c: x.c }); });
      }
      S.parts = S.parts.filter(p => p.id !== id); S.wires = S.wires.filter(w => !w.a.startsWith(id + '.') && !w.b.startsWith(id + '.'));
      if (S.sel && S.sel.id === id) S.sel = null; update();
    }
    function wireColor(a, b) {
      const pa = tpos(a), pb = tpos(b);
      for (const [q, k] of [[pa, a], [pb, b]]) if (q && q.p.type === 'node') { const w = S.wires.find(v => v.a === k || v.b === k); if (w) return w.c; }
      if (pa && pb) { if (pa.t === 'V5' || pb.t === 'V5') return 'red'; if (/^GN/.test(pa.t) || /^GN/.test(pb.t)) return 'black'; }
      const sym = [pa, pb].map(q => q && (q.p.type === 'bat' || q.p.type === 'acv' || q.p.type === 'mtr' || isA(q.p) || isV(q.p)) ? q.t : null);
      if (sym.includes('+')) return 'red'; if (sym.includes('-')) return 'black';
      return ['blue', 'green', 'orange'][S.wires.length % 3];
    }
    function addWire(a, b) {
      if (a === b || !tpos(a) || !tpos(b)) return;
      if (S.wires.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return;
      S.wires.push({ id: 'w' + (S.nid++), a, b, c: wireColor(a, b) }); S.sel = null; update();
    }

    /* ---------- 분기점·선 정리·보드 바꾸기 ---------- */
    function newNode(x, y) { const p = { id: 'p' + (S.nid++), type: 'node', name: '분기점', x: Math.max(20, Math.min(BW - 20, x)), y: Math.max(20, Math.min(BH - 20, y)) }; S.parts.push(p); return p; }
    function splitWire(wid, pt) {
      const i = S.wires.findIndex(w => w.id === wid); if (i < 0) return null;
      const w = S.wires[i], n = newNode(snap(pt.x), snap(pt.y)), k = n.id + '.j';
      S.wires.splice(i, 1, { id: w.id, a: w.a, b: k, c: w.c }, { id: 'w' + (S.nid++), a: k, b: w.b, c: w.c });
      return k;
    }
    function netKeys(start) {      // 도선으로만 이어진 단자들
      const set = new Set([start]); let ch = true;
      const all = S.wires.concat(breadLinks(S.parts, S.wires, termsOf).links);
      while (ch) { ch = false; all.forEach(w => { const a = set.has(w.a), b = set.has(w.b); if (a !== b) { set.add(a ? w.b : w.a); ch = true; } }); }
      return set;
    }
    function tidyWires() {         // 한 단자에 몰린 도선(보드 핀은 2개, 그 밖은 3개부터)을 분기점으로 모은다
      const cnt = {}, side = {}; let made = 0;
      S.wires.forEach(w => { [w.a, w.b].forEach(k => { (cnt[k] = cnt[k] || []).push(w); }); });
      Object.keys(cnt).forEach(key => {
        const q = tpos(key); if (!q || q.p.type === 'node') return;
        const list = S.wires.filter(w => w.a === key || w.b === key), pin = q.p.type === 'uno';
        if (list.length < (pin ? 2 : 3) || list.some(w => (tpos(w.a === key ? w.b : w.a) || {}).p.type === 'node' && list.length < 3)) return;
        const xs = list.map(w => tpos(w.a === key ? w.b : w.a)), avg = f => xs.reduce((a, o) => a + f(o), 0) / xs.length;
        const sk = q.d[0] + ',' + q.d[1], lv = side[sk] = (side[sk] || 0) + 1, out = 34 + 22 * ((lv - 1) % 3), cl = v => Math.max(-110, Math.min(110, v));
        const free = (x, y) => S.parts.every(p => {
          if (p.type === 'bread') return true;
        if (p.type === 'node') return Math.hypot(p.x - x, p.y - y) >= 26;
          const bb = bbOf(p), r = p.type === 'uno' ? boardRect(p) : rectOf(p, bb[0], bb[1], bb[0] + bb[2], bb[1] + bb[3]);
          if (x > r[0] - 14 && x < r[2] + 14 && y > r[1] - 14 && y < r[3] + 14) return false;
          return Object.keys(termsOf(p)).every(t => { const o = tpos(p.id + '.' + t); return Math.hypot(o.x - x, o.y - y) >= 24; });
        });
        const vert = !!q.d[1], want = cl(avg(o => vert ? o.x : o.y) - (vert ? q.x : q.y));
        let at = null;
        for (const dist of [out, out + 26, out + 52, out + 78]) {
          for (const off of [want, 0, want + 30, want - 30, 60, -60, 100, -100, 140, -140]) {
            const x = snap(vert ? q.x + off : q.x + q.d[0] * dist), y = snap(vert ? q.y + q.d[1] * dist : q.y + off);
            if (x > 20 && x < BW - 20 && y > 20 && y < BH - 20 && free(x, y)) { at = { x, y }; break; }
          }
          if (at) break;
        }
        if (!at) return;
        const n = newNode(at.x, at.y);
        const nk = n.id + '.j';
        list.forEach(w => { if (w.a === key) w.a = nk; else w.b = nk; });
        S.wires.push({ id: 'w' + (S.nid++), a: key, b: nk, c: list[0].c }); made++;
      });
      return made;
    }
    function changeBoard(id) {
      if (!BOARDS[id]) return; S.board = id;
      const u = S.parts.find(q => q.type === 'uno'), tip = $('fl-tip');
      if (!u || boardOf(u) === BOARDS[id]) { update(); return; }
      const was = ardOn(), oldB = boardOf(u);
      if (id === 'uno') delete u.board; else u.board = id;
      u.name = BOARDS[id].short; u.pins = {}; ARD.run = null; ARD.prog = null; ARD.lcd = null; ARD.servo = {};
      const before = S.wires.length;
      S.wires = S.wires.filter(w => tpos(w.a) && tpos(w.b));
      const lost = before - S.wires.length, lcd = S.parts.some(q => q.type === 'lcd') && oldB.sda !== BOARDS[id].sda;
      resetSim(); if (was) ardUpload(); else setSk('', ''); update();
      say2(tip, '🔁 ' + BOARDS[id].name, (lost ? `이 보드에 없는 핀의 도선 ${lost}개를 지웠어요. ` : '같은 이름의 핀에 그대로 연결했어요. ') + (lcd ? `LCD는 SDA→${BOARDS[id].sda}, SCL→${BOARDS[id].scl}로 다시 이어 주세요.` : ''));
      tip.hidden = false;
    }

    /* ---------- 부품 그림 ---------- */
    function drawResistor(p, r) {
      const g = h('g'), bands = bandColors(p.nom), hot = r && r.P > R_RATED_W;
      g.appendChild(h('line', { x1: -70, y1: 0, x2: -40, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: 40, y1: 0, x2: 70, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('rect', { x: -42, y: -15, width: 84, height: 30, rx: 12, fill: hot ? '#ffb3a0' : '#ecd5a6', stroke: hot ? '#d64545' : '#a58650', 'stroke-width': 2.5 }));
      [[-27, bands[0]], [-14, bands[1]], [-1, bands[2]], [24, '#d4a82a']].forEach(([x, c]) => g.appendChild(h('rect', { x, y: -15, width: 7, height: 30, fill: c, stroke: c === '#fff' ? '#bbb' : 'none' })));
      g.appendChild(T(p.name + (S.hideVal ? '' : ' · ' + fmtOhm(p.nom)), 0, -26, 15, '#6b4e17', 'middle', 700));
      if (hot) g.appendChild(T('🔥', 0, 5, 22, '#000', 'middle'));
      if (S.theory && r) g.appendChild(T(`V=${r.V.toFixed(2)} V · I=${(r.I * 1000).toFixed(1)} mA`, 0, 36, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawCap(p, r) {
      const g = h('g'), vc = r ? Math.abs(r.V) : 0;
      g.appendChild(h('line', { x1: -70, y1: 0, x2: -36, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: 36, y1: 0, x2: 70, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('rect', { x: -36, y: -20, width: 72, height: 40, rx: 8, fill: '#2f62b5', stroke: '#1d3f7a', 'stroke-width': 2.5 }));
      g.appendChild(h('rect', { x: -26, y: -11, width: 52, height: 22, rx: 4, fill: '#ffd166', 'fill-opacity': Math.min(1, vc / 6) * 0.95 + 0.05 }));
      g.appendChild(T('C', 0, 6, 17, '#1d3f7a', 'middle', 700));
      g.appendChild(T(p.name + ' · ' + fmtC(p.c), 0, -30, 15, '#1d3f7a', 'middle', 700));
      if (S.theory && r) g.appendChild(T(`Vc=${r.V.toFixed(2)} V · I=${(r.I * 1000).toFixed(1)} mA`, 0, 40, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawCoil(p, r) {
      const g = h('g'); let d = 'M-45 0';
      for (let i = 0; i < 6; i++) d += ' a7.5 20 0 0 1 15 0';
      g.appendChild(h('line', { x1: -70, y1: 0, x2: -45, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: 45, y1: 0, x2: 70, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('path', { d, fill: 'none', stroke: '#b8651b', 'stroke-width': 7, 'stroke-linecap': 'round' }));
      g.appendChild(T(p.name + ' · ' + fmtL(p.l), 0, -32, 15, '#8a4a10', 'middle', 700));
      g.appendChild(T(p.ideal ? '(이상적 코일)' : '(권선 저항 ' + R_COIL_DCR + ' Ω)', 0, 24, 12, '#8a96a6', 'middle'));
      if (S.theory && r) g.appendChild(T(`V=${r.V.toFixed(2)} V · I=${(r.I * 1000).toFixed(1)} mA`, 0, 42, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawXfmr(p, r) {
      const g = h('g'), X = xfP(p), W = '#9aa5b3';
      [[-70, -30, -18, -30], [-70, 30, -18, 30], [18, -30, 70, -30], [18, 30, 70, 30]].forEach(([x1, y1, x2, y2]) => g.appendChild(h('line', { x1, y1, x2, y2, stroke: W, 'stroke-width': 5, 'stroke-linecap': 'round' })));
      let d1 = 'M-18 -30', d2 = 'M18 -30'; for (let i = 0; i < 4; i++) { d1 += ' a9 7.5 0 0 0 0 15'; d2 += ' a9 7.5 0 0 1 0 15'; }
      g.appendChild(h('path', { d: d1, fill: 'none', stroke: '#b8651b', 'stroke-width': 6, 'stroke-linecap': 'round' })); g.appendChild(h('path', { d: d2, fill: 'none', stroke: '#b8651b', 'stroke-width': 6, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: -4, y1: -36, x2: -4, y2: 36, stroke: '#4a5666', 'stroke-width': 4 })); g.appendChild(h('line', { x1: 4, y1: -36, x2: 4, y2: 36, stroke: '#4a5666', 'stroke-width': 4 }));
      g.appendChild(h('circle', { cx: -34, cy: -40, r: 4, fill: '#111' })); g.appendChild(h('circle', { cx: 34, cy: -40, r: 4, fill: '#111' }));
      g.appendChild(T(p.name + ' · ' + X.n1 + ' : ' + X.n2 + ' 회', 0, -52, 14, '#8a4a10', 'middle', 700));
      g.appendChild(T('결합 계수 ' + X.k, 0, 52, 12, '#8a96a6', 'middle'));
      if (S.theory && r && r.V1 !== undefined) g.appendChild(T(`V₁=${r.V1.toFixed(2)} V · V₂=${r.V2.toFixed(2)} V`, 0, 68, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawSwitch(p, r) {
      const g = h('g');
      g.appendChild(h('rect', { x: -78, y: 10, width: 156, height: 20, rx: 5, fill: '#4a5666' }));
      g.appendChild(h('rect', { x: -66, y: -6, width: 12, height: 20, rx: 3, fill: '#8a96a6' }));
      g.appendChild(h('rect', { x: 54, y: -6, width: 12, height: 20, rx: 3, fill: '#8a96a6' }));
      const ang = p.closed ? 0 : -38, lev = h('g', { transform: `translate(-60 0) rotate(${ang})`, style: 'cursor:pointer' },
        h('line', { x1: 0, y1: 0, x2: 118, y2: 0, stroke: p.closed ? '#1e8f4e' : '#c0861a', 'stroke-width': 7, 'stroke-linecap': 'round' }),
        h('circle', { cx: 118, cy: 0, r: 11, fill: p.closed ? '#1e8f4e' : '#c0861a' }),
        h('line', { x1: 8, y1: 0, x2: 112, y2: 0, stroke: 'transparent', 'stroke-width': 30 }));
      lev.setAttribute('data-act', 'sw'); g.appendChild(lev);
      g.appendChild(T('스위치 ' + (p.closed ? '닫힘' : '열림'), 0, 52, 14, p.closed ? '#1e8f4e' : '#8a5a00', 'middle', 700));
      return g;
    }
    function drawBattery(p, r) {
      const g = h('g'), e = CELL_E * p.cells;
      g.appendChild(h('rect', { x: -82, y: -50, width: 164, height: 100, rx: 10, fill: '#2d3b52', stroke: '#18212f', 'stroke-width': 2 }));
      for (let i = 0; i < 6; i++) g.appendChild(h('rect', { x: -70 + i * 24, y: -34, width: 18, height: 34, rx: 3, fill: i < p.cells ? '#ffd166' : '#46556e' }));
      g.appendChild(T(p.name + ' ' + e.toFixed(1) + ' V', 0, 24, 17, '#fff', 'middle', 700));
      g.appendChild(T('(1.5 V × ' + p.cells + ')', 0, 42, 12, '#b9c6da', 'middle'));
      [[-62, 36, '−', -1], [62, 36, '+', 1]].forEach(([x, y, c, d]) => { });
      const mk = (x, c, d) => { const b = h('g', { 'data-act': 'cell', 'data-d': d, style: 'cursor:pointer', transform: `translate(${x} 40)` }, h('circle', { r: 10, fill: '#eef2f8', stroke: '#9aa5b3' }), T(c, 0, 5, 15, '#1c2733', 'middle', 700)); return b; };
      g.appendChild(mk(-66, '−', -1)); g.appendChild(mk(66, '+', 1));
      if (S.theory && r) g.appendChild(T(`I=${(r.I * 1000).toFixed(1)} mA · 단자 ${r.Vt.toFixed(2)} V`, 0, 72, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawSolar(p, r) {
      const g = h('g'), L = p.light == null ? 1 : p.light;
      g.appendChild(h('rect', { x: -82, y: -50, width: 164, height: 100, rx: 8, fill: '#1c2a4a', stroke: '#aeb8c8', 'stroke-width': 3 }));
      for (let i = 0; i < 6; i++) g.appendChild(h('rect', { x: -72 + i * 25, y: -38, width: 20, height: 40, rx: 2, fill: '#2f62b5', 'fill-opacity': 0.35 + 0.65 * L }));
      g.appendChild(T(p.name + ' · 빛 ' + Math.round(L * 100) + '%', 0, 24, 15, '#fff', 'middle', 700));
      g.appendChild(T('눌러서 빛 세기 조절', 0, 42, 11, '#b9c6da', 'middle'));
      if (S.theory && r) g.appendChild(T(`I=${(r.I * 1000).toFixed(1)} mA · ${r.V.toFixed(2)} V`, 0, 72, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawBulb(p, r) {
      const g = h('g'), B = BULBS[p.bt || 0], br = p.blown ? 0 : Math.min(1, (r ? r.bright : 0)), over = r && r.bright > 1.3;
      g.appendChild(h('line', { x1: -70, y1: 0, x2: -24, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: 24, y1: 0, x2: 70, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      if (br > 0.02) g.appendChild(h('circle', { r: 26 + 20 * br, fill: '#ffe066', 'fill-opacity': 0.18 + 0.35 * br }));
      g.appendChild(h('circle', { r: 24, fill: br > 0.02 ? `rgba(255,${230 - 40 * (1 - br)},${150 - 110 * br},${0.35 + 0.65 * br})` : '#eef3f8', stroke: over ? '#d64545' : '#6b7a8c', 'stroke-width': 3 }));
      if (p.blown) g.appendChild(h('path', { d: 'M-12 -10 L-4 0 L-12 10 M12 -10 L4 0 L12 10', fill: 'none', stroke: '#444', 'stroke-width': 2.5 }));
      else g.appendChild(h('path', { d: 'M-12 8 L-8 -6 L-3 8 L2 -6 L7 8 L12 -6', fill: 'none', stroke: br > 0.02 ? '#ff8a00' : '#6b7a8c', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      g.appendChild(T(p.name + ' · ' + B.n, 0, -38, 15, '#6b5600', 'middle', 700));
      if (p.blown) g.appendChild(T('💥 끊어짐', 0, 48, 14, '#9a1f1f', 'middle', 700));
      else if (S.theory && r) g.appendChild(T(`V=${r.V.toFixed(2)} V · I=${(r.I * 1000).toFixed(0)} mA · 밝기 ${Math.round(r.bright * 100)}%`, 0, 46, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawPot(p, r) {
      const g = h('g'), x = Math.min(1, Math.max(0, p.pos == null ? 0.5 : p.pos)), kx = -48 + 96 * x;
      g.appendChild(h('line', { x1: -70, y1: 0, x2: -52, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: 52, y1: 0, x2: 70, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('rect', { x: -54, y: -13, width: 108, height: 26, rx: 5, fill: '#2f7d5b', stroke: '#1b4d37', 'stroke-width': 2.5 }));
      g.appendChild(h('rect', { x: -48, y: -4, width: 96, height: 8, rx: 3, fill: '#c9b27a' }));
      g.appendChild(h('line', { x1: kx, y1: -56, x2: kx, y2: -4, stroke: '#3a4658', 'stroke-width': 3 }));
      g.appendChild(h('circle', { cx: kx, cy: -4, r: 6, fill: '#3a4658' }));
      g.appendChild(h('line', { x1: 0, y1: -56, x2: kx, y2: -56, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(T(p.name + ' · ' + fmtOhm(p.nom) + ' · ' + Math.round(x * 100) + '%', 0, 34, 14, '#1b4d37', 'middle', 700));
      if (S.theory && r) g.appendChild(T(`위 ${(r.Vaw || 0).toFixed(2)} V · 아래 ${(r.Vwb || 0).toFixed(2)} V`, 0, 50, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawDiode(p, r) {
      const g = h('g'), isL = p.type === 'led', D = isL ? LEDS[p.col || 0] : null, on = r && r.on, br = isL && !p.blown ? Math.min(1, (r ? (r.Iavg !== undefined ? r.Iavg : r.I) : 0) / 0.02) : 0;
      g.appendChild(h('line', { x1: -70, y1: 0, x2: -26, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      g.appendChild(h('line', { x1: 26, y1: 0, x2: 70, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      if (isL) {
        if (br > 0.03) g.appendChild(h('circle', { cx: 0, cy: 0, r: 30 + 18 * br, fill: D.c, 'fill-opacity': 0.12 + 0.35 * br }));
        g.appendChild(h('rect', { x: -26, y: -20, width: 52, height: 40, rx: 20, fill: br > 0.03 ? D.c : '#e6ebf1', 'fill-opacity': br > 0.03 ? 0.35 + 0.65 * br : 1, stroke: '#6b7a8c', 'stroke-width': 2.5 }));
      } else g.appendChild(h('rect', { x: -26, y: -11, width: 52, height: 22, rx: 3, fill: '#2b2b2b' }));
      g.appendChild(h('polygon', { points: '-12,-12 -12,12 10,0', fill: isL ? '#444' : '#ddd', stroke: '#222', 'stroke-width': 1.5 }));
      g.appendChild(h('line', { x1: 12, y1: -13, x2: 12, y2: 13, stroke: isL ? '#222' : '#e8e8e8', 'stroke-width': 3 }));
      g.appendChild(T(p.name + (isL ? ' · ' + D.n : ''), 0, -34, 15, '#333', 'middle', 700));
      g.appendChild(T('A', -48, 22, 12, '#8a96a6', 'middle', 700)); g.appendChild(T('K', 48, 22, 12, '#8a96a6', 'middle', 700));
      if (p.blown) g.appendChild(T('💥 타 버림', 0, 44, 14, '#9a1f1f', 'middle', 700));
      else if (S.theory && r) g.appendChild(T(`${r.on ? '켜짐' : '꺼짐'} · V=${r.V.toFixed(2)} V · I=${(r.I * 1000).toFixed(1)} mA`, 0, 44, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function drawSw2(p, r) {
      const g = h('g'), up = p.pos !== 2, ty = up ? -26 : 26;
      g.appendChild(h('rect', { x: -78, y: 38, width: 156, height: 16, rx: 5, fill: '#4a5666' }));
      [[-60, 0], [60, -26], [60, 26]].forEach(([x, y]) => g.appendChild(h('circle', { cx: x, cy: y, r: 9, fill: '#8a96a6' })));
      const ang = Math.atan2(ty, 120) * 180 / Math.PI, lev = h('g', { transform: `translate(-60 0) rotate(${ang})`, style: 'cursor:pointer' },
        h('line', { x1: 0, y1: 0, x2: Math.hypot(120, ty), y2: 0, stroke: '#1e8f4e', 'stroke-width': 7, 'stroke-linecap': 'round' }),
        h('line', { x1: 8, y1: 0, x2: 112, y2: 0, stroke: 'transparent', 'stroke-width': 34 }));
      lev.setAttribute('data-act', 'sw2'); g.appendChild(lev);
      g.appendChild(T('①', 78, -22, 14, '#555', 'start', 700)); g.appendChild(T('②', 78, 32, 14, '#555', 'start', 700));
      g.appendChild(T('쌍투 스위치 → ' + (up ? '①' : '②'), 0, 72, 14, '#1e8f4e', 'middle', 700));
      return g;
    }
    function drawAcv(p, r) {
      const g = h('g');
      g.appendChild(h('rect', { x: -82, y: -50, width: 164, height: 100, rx: 10, fill: '#3b3358', stroke: '#1d1830', 'stroke-width': 2 }));
      g.appendChild(h('circle', { cx: 0, cy: -8, r: 26, fill: '#fff' }));
      g.appendChild(h('path', { d: 'M-16 -8 q8 -22 16 0 t16 0', fill: 'none', stroke: '#3b3358', 'stroke-width': 3 }));
      g.appendChild(T(p.name, 0, 28, 15, '#fff', 'middle', 700));
      g.appendChild(T(`${p.amp} V(최대) · ${p.f} Hz`, 0, 44, 12, '#cfc9e6', 'middle'));
      if (S.theory && r) g.appendChild(T(`실효값 ${(p.amp / Math.SQRT2).toFixed(2)} V`, 0, 72, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    const fmtR = v => v >= 1e6 ? (v / 1e6).toFixed(2) + ' MΩ' : v >= 1000 ? (v / 1000).toFixed(v >= 1e4 ? 1 : 2) + ' kΩ' : v.toFixed(0) + ' Ω';
    const lead = (g, x1, x2) => g.appendChild(h('line', { x1, y1: 0, x2, y2: 0, stroke: '#9aa5b3', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    const R_ = (g, x, y, w, ht, fill, rx, stroke) => g.appendChild(h('rect', { x, y, width: w, height: ht, rx: rx || 0, fill, stroke: stroke || 'none', 'stroke-width': 1.5 }));
    const C_ = (g, cx, cy, r, fill, stroke, sw) => g.appendChild(h('circle', { cx, cy, r, fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }));
    const K = t => { t.setAttribute('data-keep', '1'); return t; };      // 보드와 같이 도는 글자
    function pinHeader(g, x1, x2, y) {      // 검은 핀 소켓 띠와 구멍
      R_(g, x1 - 10, y - 10, x2 - x1 + 20, 20, '#17191e', 2);
      for (let x = x1; x <= x2 + 1; x += 20) R_(g, x - 4, y - 4, 8, 8, '#4a505c', 1);
    }
    function chipDIP(g, x, y, w, ht, n, label) {      // 다리 달린 긴 칩
      for (let i = 0; i < n; i++) { const px = x + 8 + i * 20; R_(g, px, y - 9, 7, 11, '#c9ced6'); R_(g, px, y + ht - 2, 7, 11, '#c9ced6'); }
      R_(g, x, y, w, ht, '#1c1f26', 3); C_(g, x, y + ht / 2, 7, '#00868b'); g.appendChild(K(T(label, x + w / 2 + 4, y + ht / 2 + 5, 15, '#aab4c3', 'middle', 700)));
    }
    function chipQFP(g, cx, cy, sz, label, tilt) {          // 네 면에 다리가 있는 칩
      const c = h('g', { transform: `translate(${cx} ${cy}) rotate(${tilt || 0})` }), n = Math.max(6, Math.round(sz / 7));
      for (let i = 0; i < n; i++) { const o = -sz / 2 + 4 + i * (sz - 10) / (n - 1); R_(c, o, -sz / 2 - 6, 2.5, sz + 12, '#c9ced6'); R_(c, -sz / 2 - 6, o, sz + 12, 2.5, '#c9ced6'); }
      R_(c, -sz / 2, -sz / 2, sz, sz, '#1c1f26', 3); C_(c, -sz / 2 + 7, -sz / 2 + 7, 2.5, '#6b7280'); g.appendChild(c);
      g.appendChild(K(T(label, cx, cy + 4, sz > 80 ? 14 : sz > 40 ? 10 : 8, '#aab4c3', 'middle', 700)));
    }
    const hole = (g, x, y) => C_(g, x, y, 10, '#f7f9fc', '#c9a227', 4);
    const cap = (g, x, y, r) => { R_(g, x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4, '#2a2f3a', 3); C_(g, x, y, r, '#d7dbe2', '#7d8592', 2); g.appendChild(h('path', { d: `M${x - r + 4} ${y - r / 2} A${r - 2} ${r - 2} 0 0 1 ${x + r - 4} ${y - r / 2}`, fill: 'none', stroke: '#2a2f3a', 'stroke-width': 4 })); };
    const header6 = (g, x, y) => { R_(g, x - 5, y - 5, 60, 40, '#16181d', 3); for (let i = 0; i < 6; i++) R_(g, x + (i % 3) * 20, y + Math.floor(i / 3) * 20, 10, 10, '#d9b44a'); };
    const txt = (g, t, x, y, size, fill, weight) => g.appendChild(K(T(t, x, y, size, fill || '#dff3f6', 'middle', weight || 700)));
    const vtxt = (g, t, x, y, fill, anchor) => { const e = T(t, x, y, 10, fill || '#dff3f6', anchor || 'middle', 700); e.setAttribute('transform', `rotate(-90 ${x} ${y})`); g.appendChild(K(e)); };
    const usbB = (g, x, y) => { R_(g, x, y, 126, 95, '#cfd3da', 3, '#8d96a3'); R_(g, x + 8, y + 12, 70, 71, '#b9bfc8', 2, '#8d96a3'); txt(g, 'USB', x + 100, y + 52, 13, '#4a5666'); };
    const dcJack = (g, x, y) => { R_(g, x, y, 112, 71, '#1b1e25', 4, '#0c0e12'); R_(g, x, y + 8, 30, 55, '#0c0e12', 3); C_(g, x + 72, y + 35, 14, '#0c0e12', '#4a5666', 3); };
    const crystal = (g, x, y) => { R_(g, x, y, 90, 36, '#cfd6df', 17, '#8d96a3'); txt(g, '16.000', x + 45, y + 23, 10, '#4a5666'); };
    const logo = (g, x, y, name, sz) => { g.appendChild(h('path', { d: `M${x - 6} ${y - 34} c-14 -16 -40 -10 -40 6 s26 22 40 6 l12 -12 c14 -16 40 -10 40 6 s-26 22 -40 6 z`, fill: 'none', stroke: '#fff', 'stroke-width': 4 })); txt(g, 'ARDUINO', x, y, 22, '#fff'); txt(g, name, x, y + sz + 4, sz, '#fff'); };
    const qfpPads = (g, x, y, n) => { for (let i = 0; i < n; i++) C_(g, x + 12 * (i % 4), y + 12 * Math.floor(i / 4), 2, '#d9b44a'); };
    const DECO = {
      uno(g, mcu) {      // UNO R3 / Leonardo: 68.6 × 53.4 mm. 오른쪽 가장자리의 꺾인 외곽선
        const leo = mcu === 'leonardo';
        g.appendChild(h('path', { d: 'M-260 -210 H230 L246 -194 V-150 L270 -126 V150 L246 174 V210 H-260 Q-270 210 -270 200 V-200 Q-270 -210 -260 -210 Z', fill: leo ? '#00656f' : '#00868b', stroke: '#04565c', 'stroke-width': 3 }));
        [[-157, -190], [-150, 190], [250, -65], [250, 155]].forEach(([x, y]) => hole(g, x, y));
        if (leo) { R_(g, -288, -138, 56, 66, '#cfd3da', 4, '#8d96a3'); txt(g, 'micro', -260, -100, 10, '#4a5666'); } else usbB(g, -292, -158);
        dcJack(g, -288, 82);
        pinHeader(g, -122, 58, -190); pinHeader(g, 90, 230, -190); pinHeader(g, -50, 90, 190); pinHeader(g, 130, 230, 190);
        ['SCL', 'SDA', 'AREF'].forEach((t, i) => vtxt(g, t, -122 + 20 * i + 4, -163, '#9fd8dd'));
        ['TX►1', 'RX◄0'].forEach((t, i) => vtxt(g, t, 214 + 20 * i, -160, '#9fd8dd'));
        ['', 'IOREF', 'RESET', '3V3', '', '', 'GND', 'VIN'].forEach((t, i) => { if (t) vtxt(g, t, -46 + 20 * i, 158, '#9fd8dd'); });
        txt(g, 'DIGITAL (PWM ~)', 62, -130, 12, '#dff3f6'); txt(g, 'POWER', 20, 133, 12); txt(g, 'ANALOG IN', 180, 133, 12);
        logo(g, 120, -62, leo ? 'LEONARDO' : 'UNO  R3', 26);
        if (leo) { chipQFP(g, 90, 55, 80, '32U4', 45); crystal(g, -110, 20); }
        else { chipDIP(g, -30, 37, 280, 58, 14, 'ATmega328P'); chipQFP(g, -112, -92, 42, '16U2'); crystal(g, -135, -28); }
        cap(g, -130, 118, 20); cap(g, -82, 118, 20);
        R_(g, -205, 35, 44, 36, '#3a3f4a', 2); R_(g, -200, 22, 34, 14, '#c9ced6');
        header6(g, 215, -22); if (!leo) header6(g, -82, -150);
        qfpPads(g, -200, -40, 12);
      },
      nano(g) {      // 45 × 18 mm. USB 는 D13·D12 쪽 끝, ICSP 는 VIN·TX1 쪽 끝
        R_(g, -177, -71, 354, 142, '#14508c', 6, '#0d3a66');
        [[-165, -58], [-165, 58], [165, -58], [165, 58]].forEach(([x, y]) => hole(g, x, y));
        R_(g, 138, -30, 62, 60, '#cfd3da', 4, '#8d96a3'); txt(g, 'mini', 170, 5, 11, '#4a5666');
        pinHeader(g, -140, 140, -60); pinHeader(g, -140, 140, 60);
        ['VIN', '', 'RST', '', '', '', '', '', '', '', '', '', 'AREF', '3V3'].forEach((t, i) => { if (t) vtxt(g, t, -136 + 20 * i, -36, '#a9c8ea'); });
        ['TX1', 'RX0', 'RST'].forEach((t, i) => vtxt(g, t, -136 + 20 * i, 34, '#a9c8ea'));
        chipQFP(g, 62, 0, 46, '328P', 45);
        txt(g, 'NANO', -20, -6, 16, '#fff'); R_(g, 98, -13, 26, 26, '#cfd6df', 4, '#8d96a3');
        for (let i = 0; i < 6; i++) R_(g, -152 + Math.floor(i / 2) * 20, -16 + (i % 2) * 22, 10, 10, '#d9b44a');
      },
      mega(g) {      // 101.6 × 53.4 mm
        g.appendChild(h('path', { d: 'M-390 -210 H378 L394 -194 V-190 L400 -184 V196 L386 210 H-390 Q-400 210 -400 200 V-200 Q-400 -210 -390 -210 Z', fill: '#00757c', stroke: '#04565c', 'stroke-width': 3 }));
        [[-287, -190], [-280, 190], [-28, 170], [320, -190], [352, 190], [186, -34]].forEach(([x, y]) => hole(g, x, y));
        usbB(g, -424, -158); dcJack(g, -418, 82);
        pinHeader(g, -252, -72, -190); pinHeader(g, -40, 100, -190); pinHeader(g, 140, 280, -190);
        pinHeader(g, -180, -40, 190); pinHeader(g, 0, 140, 190); pinHeader(g, 180, 320, 190);
        R_(g, 330, -200, 40, 360, '#17191e', 2); for (let i = 0; i < 18; i++) for (const x of [340, 360]) R_(g, x - 4, -194 + 20 * i, 8, 8, i && i < 17 ? '#4a505c' : '#7a3030', 1);
        ['SCL', 'SDA', 'AREF'].forEach((t, i) => vtxt(g, t, -252 + 20 * i + 4, -163, '#9fd8dd'));
        ['14', '15', '16', '17', '18', '19'].forEach((t, i) => txt(g, t, 140 + 20 * i, -166, 10, '#9fd8dd'));
        ['TX►1', 'RX◄0'].forEach((t, i) => vtxt(g, t, 84 + 20 * i, -160, '#9fd8dd'));
        ['', 'IOREF', 'RESET', '3V3', '', '', 'GND', 'VIN'].forEach((t, i) => { if (t) vtxt(g, t, -176 + 20 * i, 158, '#9fd8dd'); });
        txt(g, 'PWM (~)', 0, -130, 12); txt(g, 'COMMUNICATION', 200, -130, 12); txt(g, 'POWER', -110, 133, 12); txt(g, 'ANALOG IN', 160, 133, 12); txt(g, 'DIGITAL', 300, 130, 12);
        logo(g, -110, -40, 'MEGA 2560', 28);
        chipQFP(g, 95, 30, 112, 'ATmega2560', 45);
        chipQFP(g, -248, -92, 42, '16U2'); crystal(g, -110, 50);
        cap(g, -258, 118, 20); cap(g, -210, 118, 20);
        R_(g, -335, 35, 44, 36, '#3a3f4a', 2); header6(g, 225, -10); header6(g, -215, -150);
      }
    };
    const decoCache = {};
    function drawUno(p, r) {
      const g = h('g'), run = ardOn(), B = boardOf(p), id = BOARDS[p.board] ? p.board : 'uno', T_ = B.terms;
      if (!decoCache[id]) { const d = h('g'); if (id === 'leonardo') DECO.uno(d, id); else DECO[id](d); decoCache[id] = d; }
      g.appendChild(decoCache[id].cloneNode(true));
      /* 상태 표시·LED·RESET 은 보드마다 자리만 다르다 */
      const at = { uno: { run: [-20, -44], on: [206, -90], l: [-56, -122], rst: [-228, -188] }, leonardo: { run: [-20, -44], on: [206, -90], l: [-56, -122], rst: [-228, -188] }, nano: { run: [-30, 18], on: [-92, -18], l: [-92, 6], rst: [20, 0] }, mega: { run: [-110, 16], on: [30, -100], l: [-22, -122], rst: [-360, -186] } }[id];
      g.appendChild(K(T(run ? '● 실행 중' : '○ 대기', at.run[0], at.run[1] + 4, 12, run ? '#9bf0b4' : '#bfe3ea', 'middle', 700)));
      R_(g, at.on[0], at.on[1], 12, 6, '#3fe07a'); txt(g, 'ON', at.on[0] + 6, at.on[1] + 17, 9, '#cfeef3');
      const st13 = p.pins && p.pins.D13, lit = st13 && st13.m === 1 ? (st13.pwm !== undefined ? st13.pwm : st13.v ? 1 : 0) : 0;
      g.appendChild(h('rect', { x: at.l[0], y: at.l[1], width: 12, height: 6, fill: lit > 0.05 ? '#ffb02e' : '#7a5a1a', 'fill-opacity': lit > 0.05 ? 0.5 + 0.5 * lit : 1 })); txt(g, 'L', at.l[0] + 6, at.l[1] + 17, 9, '#cfeef3');
      R_(g, at.rst[0] - 13, at.rst[1] - 13, 26, 26, '#c9ced6', 3, '#8d96a3');
      g.appendChild(h('g', { 'data-act': 'ureset', style: 'cursor:pointer' }, h('circle', { cx: at.rst[0], cy: at.rst[1], r: 9, fill: '#d64545', stroke: '#7a1f1f', 'stroke-width': 2 })));
      txt(g, 'RESET', at.rst[0], at.rst[1] + 24, 9, '#cfeef3');
      Object.keys(T_).forEach(n => {
        const q = T_[n], top = q.d[1] < 0, side = q.d[1] === 0, st = p.pins && p.pins[n], nm = n === 'GN' || n === 'GN2' ? 'GND' : n === 'V5' ? '5V' : n.replace(/^D/, '');
        const pw = n[0] === 'D' && B.pwm.includes(+n.slice(1));
        if (side) { if (q.d[0] < 0) g.appendChild(T(n.slice(1) + '·' + (+n.slice(1) + 1), 312, q.y + 4, 9, '#e6f7fa', 'middle', 700)); }
        else vtxt(g, (pw ? '~' : '') + nm, q.x + 4, q.y + (top ? 14 : -14), '#fff', top ? 'end' : 'start');
        const sx = side ? q.x : q.x, sy = side ? q.y : q.y + (top ? 46 : -46) * (id === 'nano' ? 0.6 : 1);
        if (st && st.m === 1) {
          const tone = st.tone && S.t < st.tone.until, pwm = st.pwm !== undefined;
          C_(g, sx, side ? q.y - 9 : sy, side ? 3 : 4.5, tone ? '#ffb02e' : pwm ? '#ff9f43' : st.v ? '#ff5a4d' : '#14181f', '#fff', 1);
          if ((pwm || tone) && !side) g.appendChild(T(tone ? '♪' : Math.round(st.pwm * 100) + '%', q.x, sy + (top ? 15 : -8), 9, '#ffe2b8', 'middle', 700));
        } else if (st && st.m === 2 && !side) C_(g, sx, sy, 4, 'none', '#9bd');
        if (S.theory && R && R.node && !/^GN/.test(n) && n !== 'V5' && !side) g.appendChild(T(R.node(p.id + '.' + n).toFixed(1), q.x, sy + (top ? 28 : -20), 9, '#fff2a8', 'middle', 700));
      });
      if (S.theory && r) g.appendChild(K(T(`5V 전류 ${(r.I5 * 1000).toFixed(0)} mA`, at.run[0], at.run[1] + 18, 11, '#fff2a8', 'middle', 700)));
      return g;
    }
    let breadCache = null;
    function drawBread() {
      if (!breadCache) {
        const g = h('g');
        R_(g, -322, -192, 644, 384, '#f4f1e8', 10, '#c9c3b2'); R_(g, -310, -12, 620, 24, '#ddd8c8', 4);
        [['tp', '#d64545', -11], ['tn', '#1f6fd6', 11], ['bp', '#d64545', -11], ['bn', '#1f6fd6', 11]].forEach(([r, c, off]) => { g.appendChild(h('line', { x1: -296, y1: BREAD_Y[r] + off, x2: 296, y2: BREAD_Y[r] + off, stroke: c, 'stroke-width': 2 })); g.appendChild(T(r[1] === 'p' ? '+' : '−', -308, BREAD_Y[r] + 5, 17, c, 'middle', 700)); });
        'abcdefghij'.split('').forEach(r => g.appendChild(T(r, -308, BREAD_Y[r] + 4, 11, '#8a8474', 'middle', 700)));
        for (let c = 1; c <= BREAD_COLS; c++) if (c === 1 || c % 5 === 0) [-126, 132].forEach(y => g.appendChild(T(String(c), breadX(c), y, 10, '#8a8474', 'middle', 700)));
        Object.values(BREAD_Y).forEach(y => { for (let c = 1; c <= BREAD_COLS; c++) R_(g, breadX(c) - 4, y - 4, 8, 8, '#47453f', 1.5); });
        breadCache = g;
      }
      return breadCache.cloneNode(true);
    }
    function drawNode(p) {
      const g = h('g'), key = p.id + '.j', w = S.wires.find(v => v.a === key || v.b === key), pend = S.pending === key;
      g.appendChild(h('circle', { r: 15, fill: 'rgba(255,255,255,.01)', stroke: pend ? '#1f6fd6' : '#aab6c6', 'stroke-width': pend ? 3 : 1.2, 'stroke-dasharray': '3 4', class: pend ? 'fl-pend' : '' }));
      g.appendChild(h('circle', { r: 7.5, fill: w ? (WCOL[w.c] || '#444') : '#8a96a6', stroke: '#fff', 'stroke-width': 2 }));
      return g;
    }
    function drawBtn(p) {
      const g = h('g'), on = !!p.down;
      lead(g, -70, -28); lead(g, 28, 70);
      g.appendChild(h('rect', { x: -28, y: -28, width: 56, height: 56, rx: 6, fill: '#2f3644', stroke: '#1b2029', 'stroke-width': 2 }));
      g.appendChild(h('g', { 'data-act': 'btn', style: 'cursor:pointer' }, h('circle', { r: on ? 15 : 17, fill: on ? '#a52a2a' : '#e04545', stroke: '#6b1c1c', 'stroke-width': 2 })));
      g.appendChild(T(p.name + (on ? ' · 눌림' : ''), 0, -40, 14, '#333', 'middle', 700));
      g.appendChild(T('누르고 있는 동안 연결', 0, 46, 11, '#6b7a8c', 'middle', 400));
      return g;
    }
    function drawLdr(p) {
      const g = h('g'), lux = p.lux == null ? 0.6 : p.lux;
      lead(g, -70, -26); lead(g, 26, 70);
      g.appendChild(h('circle', { r: 26, fill: '#e8d9a8', stroke: '#8a7a4a', 'stroke-width': 3 }));
      g.appendChild(h('path', { d: 'M-16 -8 L-8 6 L0 -8 L8 6 L16 -8', fill: 'none', stroke: '#8a5a2a', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
      for (let i = 0; i < 3; i++) g.appendChild(h('line', { x1: -44 + i * 6, y1: -50 + i * 6, x2: -30 + i * 6, y2: -34 + i * 6, stroke: '#f0b400', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-opacity': 0.15 + 0.85 * lux }));
      g.appendChild(T(p.name + ' · ' + Math.round(lux * 100) + '% 밝기', 0, -40, 14, '#333', 'middle', 700));
      g.appendChild(T('저항 ' + fmtR(ldrR(p)), 0, 48, 13, '#8a5a2a', 'middle', 700));
      return g;
    }
    function drawNtc(p) {
      const g = h('g'), T0 = p.temp == null ? 25 : p.temp;
      lead(g, -70, -16); lead(g, 16, 70);
      g.appendChild(h('ellipse', { rx: 18, ry: 22, fill: '#2a5db0', stroke: '#16365a', 'stroke-width': 2.5 }));
      g.appendChild(T('NTC', 0, 5, 12, '#fff', 'middle', 700));
      g.appendChild(T(p.name + ' · ' + T0 + ' °C', 0, -34, 14, '#333', 'middle', 700));
      g.appendChild(T('저항 ' + fmtR(ntcR(p)), 0, 46, 13, '#2a5db0', 'middle', 700));
      return g;
    }
    function drawBuzz(p, r) {
      const g = h('g'), f = p.snd || 0;
      lead(g, -70, -30); lead(g, 30, 70);
      if (f) for (let i = 1; i <= 2; i++) g.appendChild(h('path', { d: `M${28 + i * 9} ${-12 - i * 4} q ${8} ${12 + i * 4} 0 ${24 + i * 8}`, fill: 'none', stroke: '#e08a00', 'stroke-width': 3, 'stroke-linecap': 'round' }));
      g.appendChild(h('circle', { r: 30, fill: '#222', stroke: '#000', 'stroke-width': 2 })); g.appendChild(h('circle', { r: 7, fill: '#666' }));
      g.appendChild(T(p.name + (f ? ' · ♪ ' + Math.round(f) + ' Hz' : ''), 0, -42, 14, '#333', 'middle', 700));
      return g;
    }
    function drawServo(p, r) {
      const g = h('g'), a = p._a === undefined ? 90 : p._a, pw = !r || r.V > 3.5;
      g.appendChild(h('rect', { x: -54, y: -50, width: 108, height: 100, rx: 6, fill: pw ? '#2b6cb0' : '#5b6b80', stroke: '#16365a', 'stroke-width': 2.5 }));
      g.appendChild(T('신호', -40, -36, 11, '#fff', 'start', 700)); g.appendChild(T('+', -40, 4, 13, '#ffd0d0', 'start', 700)); g.appendChild(T('−', -40, 44, 13, '#fff', 'start', 700));
      g.appendChild(h('g', { transform: `rotate(${-a} 14 0)` }, h('rect', { x: 14, y: -6, width: 56, height: 12, rx: 6, fill: '#eee', stroke: '#777', 'stroke-width': 2 })));
      g.appendChild(h('circle', { cx: 14, cy: 0, r: 9, fill: '#444' }));
      g.appendChild(T(p.name + ' · ' + Math.round(a) + '°' + (pw ? '' : ' (전원 없음)'), 0, -62, 14, '#333', 'middle', 700));
      return g;
    }
    function drawSonar(p, r) {
      const g = h('g'), pw = !r || r.V > 4;
      g.appendChild(h('rect', { x: -70, y: -40, width: 140, height: 84, rx: 6, fill: pw ? '#2d7fb8' : '#5b6b80', stroke: '#16365a', 'stroke-width': 2.5 }));
      [['VCC', -54], ['TRIG', -18], ['ECHO', 18], ['GND', 54]].forEach(([t, x]) => g.appendChild(T(t, x, -26, 10, '#fff', 'middle', 700)));
      [-34, 34].forEach(x => { g.appendChild(h('circle', { cx: x, cy: 12, r: 24, fill: '#cfd6df', stroke: '#5b6b80', 'stroke-width': 2.5 })); g.appendChild(h('circle', { cx: x, cy: 12, r: 15, fill: '#8d99a8' })); });
      g.appendChild(T('HC-SR04', 0, 16, 11, '#fff', 'middle', 700));
      g.appendChild(T(p.name + ' · ' + p.dist + ' cm' + (pw ? '' : ' (전원 없음)'), 0, 62, 14, '#333', 'middle', 700));
      return g;
    }
    function drawDht(p, r) {
      const g = h('g'), pw = !r || r.V > 3;
      g.appendChild(h('rect', { x: -54, y: -52, width: 100, height: 104, rx: 6, fill: pw ? '#3b8fd0' : '#5b6b80', stroke: '#16365a', 'stroke-width': 2.5 }));
      for (let i = 0; i < 6; i++) g.appendChild(h('line', { x1: -30, y1: -34 + i * 11, x2: 26, y2: -34 + i * 11, stroke: '#16365a', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-opacity': .6 }));
      g.appendChild(T('+', -44, -34, 12, '#ffd0d0', 'start', 700)); g.appendChild(T('DATA', -46, 4, 10, '#fff', 'start', 700)); g.appendChild(T('−', -44, 46, 13, '#fff', 'start', 700));
      g.appendChild(T(`${p.name} · ${p.temp} °C · ${p.hum} %`, -4, -62, 13, '#333', 'middle', 700));
      return g;
    }
    function drawLcd(p, r) {
      const g = h('g'), pw = !r || r.V > 4, L = lcdView(p), on = pw && L && L.disp !== false;
      g.appendChild(h('rect', { x: -124, y: -52, width: 248, height: 104, rx: 8, fill: '#1f6b43', stroke: '#0f3d26', 'stroke-width': 3 }));
      g.appendChild(h('rect', { x: -108, y: -40, width: 216, height: 62, rx: 4, fill: on && L.bl ? '#9be39b' : '#4f6a58', stroke: '#0f3d26', 'stroke-width': 2 }));
      const flip = (p.rot || 0) % 360 === 180;          // 180° 돌려도 글자 순서는 바르게 읽히도록 칸 위치를 맞바꾼다
      for (let row = 0; row < 2; row++) for (let c0 = 0; c0 < 16; c0++) {
        const ch = on && L.buf[row] ? (L.buf[row][c0] || ' ') : ' ', c = flip ? 15 - c0 : c0, rw = flip ? 1 - row : row;
        g.appendChild(h('rect', { x: -104 + c * 13.3, y: -36 + rw * 29, width: 11.4, height: 25, rx: 1, fill: on && L.bl ? '#7fcf7f' : '#566f60', 'fill-opacity': .55 }));
        if (ch !== ' ') g.appendChild(h('text', { x: -98.3 + c * 13.3, y: -16 + rw * 29, 'font-size': 20, 'text-anchor': 'middle', fill: '#0b2a14', 'font-family': 'ui-monospace,Consolas,monospace', 'font-weight': 700 }, ch));
      }
      [['GND', -54], ['VCC', -18], ['SDA', 18], ['SCL', 54]].forEach(([t, x]) => g.appendChild(T(t, x, 40, 10, '#e6f7ec', 'middle', 700)));
      g.appendChild(T(p.name + (pw ? '' : ' (전원 없음)'), 0, -62, 13, '#333', 'middle', 700));
      return g;
    }
    /* 브레드보드에 꽂힌 부품은 실제 크기로 그린다 (20 px = 2.54 mm): 1/4 W 저항 6.3×2.4 mm, LED·LDR 지름 5 mm, 택트 버튼 6 mm */
    function mini(p, r) {
      const g = h('g'), label = (t, y, fill, weight) => g.appendChild(T(t, 0, y, 11, fill || '#333', 'middle', weight || 700));
      [[-70, -20], [20, 70]].forEach(([x1, x2]) => g.appendChild(h('line', { x1, y1: 0, x2, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3, 'stroke-linecap': 'round' })));
      if (p.type === 'res') {
        const bands = bandColors(p.nom), hot = r && r.P > R_RATED_W;
        g.appendChild(h('rect', { x: -25, y: -9, width: 50, height: 18, rx: 8, fill: hot ? '#ffb3a0' : '#ecd5a6', stroke: hot ? '#d64545' : '#a58650', 'stroke-width': 1.5 }));
        [[-16, bands[0]], [-8, bands[1]], [0, bands[2]], [13, '#d4a82a']].forEach(([x, c]) => g.appendChild(h('rect', { x, y: -9, width: 4, height: 18, fill: c, stroke: c === '#fff' ? '#bbb' : 'none' })));
        label(p.name + (S.hideVal ? '' : ' · ' + fmtOhm(p.nom)), p.rot % 180 ? -21 : -13, '#6b4e17');
        if (hot) g.appendChild(T('🔥', 0, 5, 14, '#000', 'middle'));
      } else if (p.type === 'led' || p.type === 'diode') {
        const isL = p.type === 'led', D = isL ? LEDS[p.col || 0] : null, br = isL && !p.blown ? Math.min(1, (r ? (r.Iavg !== undefined ? r.Iavg : r.I) : 0) / 0.02) : 0;
        if (br > 0.03) g.appendChild(h('circle', { r: 22 + 14 * br, fill: D.c, 'fill-opacity': 0.12 + 0.35 * br }));
        if (isL) g.appendChild(h('circle', { r: 19, fill: br > 0.03 ? D.c : '#e6ebf1', 'fill-opacity': br > 0.03 ? 0.35 + 0.65 * br : 1, stroke: '#6b7a8c', 'stroke-width': 2 }));
        else g.appendChild(h('rect', { x: -18, y: -8, width: 36, height: 16, rx: 3, fill: '#2b2b2b' }));
        g.appendChild(h('polygon', { points: '-8,-8 -8,8 7,0', fill: isL ? '#444' : '#ddd' })); g.appendChild(h('line', { x1: 9, y1: -9, x2: 9, y2: 9, stroke: isL ? '#222' : '#e8e8e8', 'stroke-width': 2.5 }));
        label(p.name + (isL ? ' · ' + D.n : ''), -23);
        g.appendChild(T('A', -33, 14, 10, '#7d8898', 'middle', 700)); g.appendChild(T('K', 33, 14, 10, '#7d8898', 'middle', 700));
        if (p.blown) label('💥 타 버림', 33, '#9a1f1f');
      } else if (p.type === 'ldr') {
        g.appendChild(h('circle', { r: 19, fill: '#e8d9a8', stroke: '#8a7a4a', 'stroke-width': 2 }));
        g.appendChild(h('path', { d: 'M-11 -6 L-6 5 L0 -6 L6 5 L11 -6', fill: 'none', stroke: '#8a5a2a', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
        label(p.name + ' · ' + Math.round((p.lux == null ? 0.6 : p.lux) * 100) + '% 밝기', -23); label(fmtR(ldrR(p)), 32, '#8a5a2a');
      } else if (p.type === 'cap') {
        g.appendChild(h('circle', { r: 24, fill: '#26406e', stroke: '#14264a', 'stroke-width': 2 })); g.appendChild(h('circle', { r: 15, fill: '#cfd6df' }));
        label(p.name + ' · ' + p.c + ' µF', -29);
      } else if (p.type === 'ntc') {
        g.appendChild(h('ellipse', { rx: 14, ry: 17, fill: '#2a5db0', stroke: '#16365a', 'stroke-width': 2 }));
        g.appendChild(T('NTC', 0, 4, 9, '#fff', 'middle', 700));
        label(p.name + ' · ' + (p.temp == null ? 25 : p.temp) + ' °C', -22); label(fmtR(ntcR(p)), 31, '#2a5db0');
      } else {
        g.appendChild(h('rect', { x: -23, y: -23, width: 46, height: 46, rx: 5, fill: '#2f3644', stroke: '#1b2029', 'stroke-width': 2 }));
        g.appendChild(h('g', { 'data-act': 'btn', style: 'cursor:pointer' }, h('circle', { r: p.down ? 11 : 13, fill: p.down ? '#a52a2a' : '#e04545', stroke: '#6b1c1c', 'stroke-width': 2 })));
        label(p.name + (p.down ? ' · 눌림' : ''), -28);
      }
      if (S.theory && r && r.I !== undefined) label(`${r.V.toFixed(2)} V · ${(r.I * 1000).toFixed(1)} mA`, p.type === 'ldr' || p.type === 'ntc' ? 44 : 32, '#1d4a85');
      return g;
    }
    /* 판에 꽂는 센서·가변 부품: 원점이 다리 줄, 몸체는 위쪽. 1 mm ≈ 7.9 px */
    const FIT = (() => {
      const leads = (g, xs, y) => xs.forEach(x => g.appendChild(h('line', { x1: x, y1: y, x2: x, y2: 0, stroke: '#9aa5b3', 'stroke-width': 4, 'stroke-linecap': 'round' })));
      const txt = (g, t, x, y, size, fill) => g.appendChild(T(t, x, y, size, fill || '#333', 'middle', 700));
      const vtxt = (g, t, x, y) => { const e = T(t, x, y, 9, '#fff', 'start', 700); e.setAttribute('transform', `rotate(-90 ${x} ${y})`); e.setAttribute('data-keep', ''); g.appendChild(e); };
      const knob = (g, cy, r, pos, fill) => { const a = (-135 + 270 * pos) * Math.PI / 180; g.appendChild(h('circle', { cy, r, fill, stroke: '#20262f', 'stroke-width': 2 })); g.appendChild(h('line', { x1: 0, y1: cy, x2: r * Math.sin(a), y2: cy - r * Math.cos(a), stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round' })); };
      return {
        pot(p, r) {
          const g = h('g'), x = Math.min(1, Math.max(0, p.pos == null ? 0.5 : p.pos));
          leads(g, [-40, 0, 40], -30);
          g.appendChild(h('circle', { cy: -76, r: 62, fill: '#2f7d5b', stroke: '#1b4d37', 'stroke-width': 2.5 }));
          knob(g, -76, 34, x, '#c9ced6');
          [['①', -40], ['②', 0], ['③', 40]].forEach(([t, px]) => txt(g, t, px, -18, 12, '#fff'));
          txt(g, p.name + ' · ' + fmtOhm(p.nom) + ' · ' + Math.round(x * 100) + '%', 0, -144, 13);
          if (S.theory && r) txt(g, `①② ${(r.Vaw || 0).toFixed(2)} V · ②③ ${(r.Vwb || 0).toFixed(2)} V`, 0, -158, 12, '#1d4a85');
          return g;
        },
        vcap(p) {
          const g = h('g');
          leads(g, [-20, 20], -12);
          g.appendChild(h('rect', { x: -26, y: -58, width: 52, height: 48, rx: 9, fill: '#e3b341', stroke: '#8a6a1c', 'stroke-width': 2 }));
          const a = (-90 + 180 * Math.min(1, Math.max(0, p.pos == null ? 0.5 : p.pos))) * Math.PI / 180;
          g.appendChild(h('circle', { cy: -34, r: 18, fill: '#cfd6df', stroke: '#6b7686', 'stroke-width': 2 }));
          g.appendChild(h('line', { x1: -14 * Math.cos(a), y1: -34 - 14 * Math.sin(a), x2: 14 * Math.cos(a), y2: -34 + 14 * Math.sin(a), stroke: '#2f3644', 'stroke-width': 6, 'stroke-linecap': 'round' }));
          txt(g, p.name + ' · ' + cvPF(p).toFixed(0) + ' pF', 0, -65, 13);
          return g;
        },
        cap(p) {      // 작은 세라믹 콘덴서
          const g = h('g');
          leads(g, [-20, 20], -12);
          g.appendChild(h('ellipse', { cy: -18, rx: 24, ry: 15, fill: '#e59a3a', stroke: '#9a5a12', 'stroke-width': 2 }));
          txt(g, fmtC(p.c), 0, -14, 11, '#3a2205'); return g;
        },
        ldr(p, r) {
          const g = h('g'), lux = p.lux == null ? 0.6 : p.lux;
          leads(g, [-20, 20], -26);
          g.appendChild(h('circle', { cy: -36, r: 20, fill: '#e8d9a8', stroke: '#8a7a4a', 'stroke-width': 2 }));
          g.appendChild(h('path', { d: 'M-12 -42 L-6 -30 L0 -42 L6 -30 L12 -42', fill: 'none', stroke: '#8a5a2a', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
          txt(g, p.name + ' · ' + Math.round(lux * 100) + '% 밝기', 0, -62, 12); txt(g, fmtR(ldrR(p)), 0, -76, 11, '#8a5a2a');
          if (S.theory && r) txt(g, `${r.V.toFixed(2)} V`, 0, -90, 11, '#1d4a85');
          return g;
        },
        ntc(p, r) {
          const g = h('g');
          leads(g, [-20, 20], -26);
          g.appendChild(h('ellipse', { cy: -36, rx: 18, ry: 20, fill: '#2a5db0', stroke: '#16365a', 'stroke-width': 2 }));
          txt(g, 'NTC', 0, -32, 10, '#fff');
          txt(g, p.name + ' · ' + (p.temp == null ? 25 : p.temp) + ' °C', 0, -62, 12); txt(g, fmtR(ntcR(p)), 0, -76, 11, '#2a5db0');
          if (S.theory && r) txt(g, `${r.V.toFixed(2)} V`, 0, -90, 11, '#1d4a85');
          return g;
        },
        sonar(p, r) {
          const g = h('g'), pw = !r || r.V > 4;
          leads(g, [-30, -10, 10, 30], -14);
          g.appendChild(h('rect', { x: -177, y: -168, width: 354, height: 156, rx: 8, fill: pw ? '#2d7fb8' : '#5b6b80', stroke: '#16365a', 'stroke-width': 2.5 }));
          [-106, 106].forEach(x => { g.appendChild(h('circle', { cx: x, cy: -90, r: 62, fill: '#cfd6df', stroke: '#5b6b80', 'stroke-width': 3 })); g.appendChild(h('circle', { cx: x, cy: -90, r: 46, fill: '#8d99a8' })); });
          [['VCC', -30], ['TRIG', -10], ['ECHO', 10], ['GND', 30]].forEach(([t, x]) => vtxt(g, t, x + 3, -18));
          txt(g, 'HC-SR04', 0, -130, 13, '#fff'); txt(g, p.name + (pw ? '' : ' (전원 없음)'), 0, -108, 11, '#fff'); txt(g, p.dist + ' cm', 0, -84, 15, '#fff');
          return g;
        },
        dht(p, r) {
          const g = h('g'), pw = !r || r.V > 3;
          leads(g, [-20, 0, 20], -14);
          g.appendChild(h('rect', { x: -59, y: -196, width: 118, height: 184, rx: 6, fill: '#1f2630', stroke: '#0c0f14', 'stroke-width': 2 }));
          g.appendChild(h('rect', { x: -48, y: -186, width: 96, height: 122, rx: 7, fill: pw ? '#3b8fd0' : '#5b6b80', stroke: '#16365a', 'stroke-width': 2 }));
          for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) g.appendChild(h('rect', { x: -36 + j * 20, y: -174 + i * 17, width: 12, height: 9, rx: 2, fill: '#16365a', 'fill-opacity': .6 }));
          [['+', -20], ['S', 0], ['−', 20]].forEach(([t, x]) => txt(g, t, x, -20, 14, '#fff'));
          txt(g, p.name + ' · DHT11', 0, -48, 11, '#fff'); txt(g, `${p.temp} °C · ${p.hum} %`, 0, -203, 13);
          return g;
        }
      };
    })();
    const FITBB = { ldr: [-44, -94, 88, 98], ntc: [-44, -94, 88, 98], pot: [-66, -164, 132, 168], vcap: [-30, -80, 60, 84], cap: [-28, -36, 56, 40], sonar: [-180, -172, 360, 176], dht: [-62, -218, 124, 222] };
    const MINI = new Set(['res', 'led', 'diode', 'ldr', 'ntc', 'btn', 'cap']);
    const DRAW = { bread: drawBread, node: drawNode, dht: drawDht, lcd: drawLcd, uno: drawUno, btn: drawBtn, ldr: drawLdr, ntc: drawNtc, buzz: drawBuzz, servo: drawServo, sonar: drawSonar, res: drawResistor, cap: drawCap, coil: drawCoil, xfmr: drawXfmr, sw: drawSwitch, bat: drawBattery, solar: drawSolar, bulb: drawBulb, pot: drawPot, diode: drawDiode, led: drawDiode, sw2: drawSw2, acv: drawAcv };
    const BB = { xfmr: [-78, -66, 156, 134], res: [-78, -34, 156, 68], cap: [-78, -40, 156, 90], coil: [-78, -42, 156, 90], sw: [-84, -30, 168, 70], bat: [-90, -72, 180, 150], solar: [-90, -72, 180, 165], acv: [-90, -72, 180, 160], bulb: [-78, -48, 156, 108], pot: [-78, -66, 156, 130], diode: [-78, -44, 156, 100], led: [-78, -44, 156, 100], sw2: [-84, -40, 168, 120], mtr: [-92, -86, 184, 214], node: [-18, -18, 36, 36], bread: [-326, -196, 652, 392], btn: [-78, -48, 156, 108], ldr: [-78, -60, 156, 124], ntc: [-78, -44, 156, 104], buzz: [-78, -52, 156, 108], servo: [-80, -72, 156, 132], sonar: [-80, -78, 160, 160], dht: [-80, -74, 132, 134], lcd: [-130, -72, 260, 156] };
    const bbOf = p => p.type === 'uno' ? boardOf(p).bb : p.fit && FITBB[p.type] ? FITBB[p.type] : p._mini ? [-44, -34, 88, 68] : BB[p.type.startsWith('amm') || p.type.startsWith('vm') ? 'mtr' : p.type];
    function dialGeom(frac) { const a = (-50 + 100 * frac) * Math.PI / 180; return { x: 56 * Math.sin(a), y: 30 - 56 * Math.cos(a) }; }
    function drawMeter(p, r) {
      const g = h('g'), A = isA(p), col = A ? '#1b8fb8' : '#7a4fd1', range = rangeOf(p), analog = isAnalog(p);
      g.appendChild(h('rect', { x: -85, y: -78, width: 170, height: 176, rx: 12, fill: analog ? '#f8f7f1' : '#dfe4ea', stroke: '#222c38', 'stroke-width': 2.5 }));
      g.appendChild(h('rect', { x: -85, y: -78, width: 170, height: 24, rx: 12, fill: col }));
      g.appendChild(h('rect', { x: -85, y: -66, width: 170, height: 12, fill: col }));
      g.appendChild(T(p.name + (p.acOnly ? (A ? ' 교류전류계' : ' 교류전압계') : (A ? ' 전류계' : ' 전압계')), -14, -60, 14, '#fff', 'middle', 700));
      const unit = A ? (range >= 1 ? 'A' : 'mA') : 'V', sc = A && range < 1 ? 1000 : 1;
      if (analog) {
        const cx = 0, cy = 30;
        const arc = (f0, f1, rr) => { const a0 = (-50 + 100 * f0) * Math.PI / 180, a1 = (-50 + 100 * f1) * Math.PI / 180; return `M${cx + rr * Math.sin(a0)} ${cy - rr * Math.cos(a0)} A${rr} ${rr} 0 0 1 ${cx + rr * Math.sin(a1)} ${cy - rr * Math.cos(a1)}`; };
        g.appendChild(h('path', { d: arc(0, 1, 62), fill: 'none', stroke: '#333', 'stroke-width': 1.5 }));
        for (let i = 0; i <= 30; i++) {
          const f = i / 30, a = (-50 + 100 * f) * Math.PI / 180, major = i % 10 === 0, r0 = major ? 50 : 56;
          g.appendChild(h('line', { x1: Math.sin(a) * r0, y1: cy - Math.cos(a) * r0, x2: Math.sin(a) * 62, y2: cy - Math.cos(a) * 62, stroke: '#333', 'stroke-width': major ? 2.2 : 1 }));
          if (major) { const lab = ((range * sc) * i / 30); g.appendChild(T(String(Math.round(lab * 100) / 100), Math.sin(a) * 40, cy - Math.cos(a) * 40 + 4, 12, '#222', 'middle', 700)); }
        }
        g.appendChild(T(unit, 0, cy + 22, 15, col, 'middle', 700));
        const needle = h('line', { x1: 0, y1: cy, x2: 0, y2: cy - 58, stroke: '#c0392b', 'stroke-width': 2.4, 'stroke-linecap': 'round' });
        const ng = h('g', { transform: `rotate(${-50} ${cx} ${cy})` }, needle);
        g.appendChild(ng); g.appendChild(h('circle', { cx, cy, r: 5, fill: '#333' }));
        needles[p.id] = { el: ng, cy, ang: needles[p.id] ? needles[p.id].ang : -50 };
        const target = r ? Math.max(-6, Math.min(106, 100 * rd(r) / range)) - 50 : -50;
        needles[p.id].target = target;
        if (needles[p.id].ang === undefined) needles[p.id].ang = -50;
        ng.setAttribute('transform', `rotate(${needles[p.id].ang} ${cx} ${cy})`);
      } else {
        g.appendChild(h('rect', { x: -70, y: -42, width: 140, height: 62, rx: 6, fill: '#b9d1a0', stroke: '#6d7f5a', 'stroke-width': 2 }));
        let txt = '0.00'; if (r) { const v = rd(r); txt = fmtDigital(p, v); }
        g.appendChild(h('text', { x: 62, y: 8, 'text-anchor': 'end', 'font-size': 30, 'font-family': 'Consolas,"Courier New",monospace', 'font-weight': 700, fill: '#1f2a14', 'pointer-events': 'none' }, txt));
      }
      g.appendChild(h('g', p.acOnly ? { transform: 'translate(66 -66)' } : { 'data-act': 'mode', style: 'cursor:pointer', transform: 'translate(66 -66)' }, h('rect', { x: -19, y: -9, width: 38, height: 18, rx: 9, fill: p.acOnly ? '#fff3c4' : '#fff' }), T(p.mode === 'AC' ? '~AC' : '=DC', 0, 4, 12, col, 'middle', 700)));
      const rg = h('g', { 'data-act': 'range', style: 'cursor:pointer', transform: 'translate(0 70)' },
        h('rect', { x: -52, y: -13, width: 104, height: 26, rx: 13, fill: '#fff', stroke: col, 'stroke-width': 2 }),
        T('범위 ' + (A ? AR : VR)[p.range] + ' ▸', 0, 5, 13, col, 'middle', 700));
      g.appendChild(rg);
      if (S.theory && r) g.appendChild(T(`이론값 ${A ? (rd(r) * 1000).toFixed(2) + ' mA' : rd(r).toFixed(3) + ' V'}`, 0, 118, 13, '#1d4a85', 'middle', 700));
      return g;
    }
    function fmtDigital(p, v) {
      const r = rangeOf(p); if (Math.abs(v) > 1.1 * r) return 'OL'; if (Math.abs(v) < 5e-7 * Math.max(1, r)) v = 0;
      if (isA(p)) { if (r >= 1) return v.toFixed(3) + ' A'; if (r >= 0.3) return (v * 1000).toFixed(1) + ' mA'; return (v * 1000).toFixed(2) + ' mA'; }
      return r >= 10 ? v.toFixed(2) + ' V' : v.toFixed(3) + ' V';
    }

    /* ---------- 그리기 ---------- */
    function orthoPts(a, b, lane) {      // 직각 배선: 단자에서 곧게 나온 뒤 가로·세로로만 간다
      const isN = q => !q.d[0] && !q.d[1];
      if (isN(a) && isN(b)) return Math.abs(a.x - b.x) < 3 || Math.abs(a.y - b.y) < 3 ? [a, b] : [a, { x: b.x, y: a.y }, b];
      if (isN(a)) return orthoPts(b, a, lane).reverse();
      const A = { x: a.x + a.d[0] * 24, y: a.y + a.d[1] * 24 };
      if (isN(b)) {      // 분기점으로: 단자가 향하는 쪽에 있으면 꺾임 한 번
        if (a.d[1]) return (b.y - A.y) * a.d[1] >= -2 ? [a, { x: a.x, y: b.y }, b] : [a, A, { x: b.x, y: A.y }, b];
        return (b.x - A.x) * a.d[0] >= -2 ? [a, { x: b.x, y: a.y }, b] : [a, A, { x: A.x, y: b.y }, b];
      }
      const B = { x: b.x + b.d[0] * 24, y: b.y + b.d[1] * 24 }, va = !!a.d[1], vb = !!b.d[1];
      if (va && vb) { const my = a.d[1] === b.d[1] ? (a.d[1] < 0 ? Math.min(A.y, B.y) : Math.max(A.y, B.y)) + a.d[1] * Math.abs(lane) : (A.y + B.y) / 2 + lane; return [a, A, { x: A.x, y: my }, { x: B.x, y: my }, B, b]; }
      if (!va && !vb) { const mx = a.d[0] === b.d[0] ? (a.d[0] < 0 ? Math.min(A.x, B.x) : Math.max(A.x, B.x)) + a.d[0] * Math.abs(lane) : (A.x + B.x) / 2 + lane; return [a, A, { x: mx, y: A.y }, { x: mx, y: B.y }, B, b]; }
      return [a, A, va ? { x: A.x, y: B.y } : { x: B.x, y: A.y }, B, b];
    }
    function roundPath(pts) {
      const p = pts.filter((q, i) => !i || Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) > 0.5);
      let d = `M${p[0].x} ${p[0].y}`;
      for (let i = 1; i < p.length - 1; i++) {
        const o = p[i - 1], c = p[i], n = p[i + 1], l1 = Math.hypot(c.x - o.x, c.y - o.y), l2 = Math.hypot(n.x - c.x, n.y - c.y), r = Math.min(9, l1 / 2, l2 / 2);
        d += ` L${c.x + (o.x - c.x) / l1 * r} ${c.y + (o.y - c.y) / l1 * r} Q${c.x} ${c.y} ${c.x + (n.x - c.x) / l2 * r} ${c.y + (n.y - c.y) / l2 * r}`;
      }
      return d + ` L${p[p.length - 1].x} ${p[p.length - 1].y}`;
    }
    /* 완성된 도선의 경로: 여러 직각 후보 중 보드·부품·다른 줄의 선과 단자를 가장 덜 건드리는 것을 고른다. 배치가 그대로면 다시 계산하지 않는다 */
    let routeSig = '', routes = {};
    function rectOf(p, x0, y0, x1, y1) { const u = rotv(x0, y0, p.rot), v = rotv(x1, y1, p.rot); return [p.x + Math.min(u[0], v[0]), p.y + Math.min(u[1], v[1]), p.x + Math.max(u[0], v[0]), p.y + Math.max(u[1], v[1])]; }
    function boardRect(u) { const B = boardOf(u), H = Math.max(...Object.values(B.terms).filter(q => q.d[1]).map(q => Math.abs(q.y))) - 3; return rectOf(u, B.bb[0] + 6, -H, B.bb[0] + B.bb[2] - 14, H); }
    function inLen(p, q, r) {      // 가로·세로 선분이 사각형 안을 지나는 길이
      if (p.y === q.y) return p.y > r[1] && p.y < r[3] ? Math.max(0, Math.min(Math.max(p.x, q.x), r[2]) - Math.max(Math.min(p.x, q.x), r[0])) : 0;
      return p.x > r[0] && p.x < r[2] ? Math.max(0, Math.min(Math.max(p.y, q.y), r[3]) - Math.max(Math.min(p.y, q.y), r[1])) : 0;
    }
    function routeAll() {
      const sig = JSON.stringify([S.parts.map(p => [p.id, p.type, p.x, p.y, p.rot || 0, p.board || '']), S.wires.map(w => [w.id, w.a, w.b])]);
      if (sig === routeSig) return routes;
      routeSig = sig; routes = {};
      const u = S.parts.find(p => p.type === 'uno'), br = u && boardRect(u), bodies = [], terms = [], done = [], netId = {};
      S.parts.forEach(p => {
        if (p.type === 'bread') return;
        if (p.type !== 'uno' && p.type !== 'node') { const bb = bbOf(p); bodies.push(rectOf(p, bb[0] + 14, bb[1] + 14, bb[0] + bb[2] - 14, bb[1] + bb[3] - 14)); }
        Object.keys(termsOf(p)).forEach(t => { const k = p.id + '.' + t; terms.push({ k, q: tpos(k) }); });
      });
      const breads = S.parts.filter(p => p.type === 'bread');
      if (breads.length) takenHoles().forEach(k => { const q = tpos(k); if (q && q.p.type === 'bread') terms.push({ k, q }); });      // 쓰인 구멍 위로는 지나지 않는다
      S.wires.forEach((w, i) => { if (netId[w.a] === undefined) netKeys(w.a).forEach(k => { netId[k] = i; }); });
      const stub = q => {
        if (!q.d[0] && !q.d[1]) return q.p.type === 'bread' ? { x: q.x + 10, y: q.y } : { x: q.x, y: q.y };
        let L = 24;
        if (br && q.p === u && q.d[0]) L = Math.max(L, (q.d[0] > 0 ? br[2] - q.x : q.x - br[0]) + 8);   // 옆줄 핀은 보드 밖까지 곧게
        return { x: q.x + q.d[0] * L, y: q.y + q.d[1] * L };
      };
      S.wires.forEach(w => {      // 모든 선의 단자 앞 곧은 구간을 먼저 적어 둔다(뒤에 고를 선과도 겹치지 않게)
        const a = tpos(w.a), b = tpos(w.b); if (!a || !b) return;
        [[a, stub(a)], [b, stub(b)]].forEach(([q, o]) => { if (q.x !== o.x || q.y !== o.y) done.push({ p: { x: q.x, y: q.y }, q: o, net: netId[w.a] }); });
      });
      const mids = {};
      for (let pass = 0; pass < 2; pass++) S.wires.forEach(w => {      // 두 번째 바퀴에서는 다른 선 전부를 알고 다시 고른다
        const a = tpos(w.a), b = tpos(w.b); if (!a || !b) return;
        const A = stub(a), B = stub(b), net = netId[w.a], others = done.concat(...Object.keys(mids).filter(id => id !== w.id).map(id => mids[id]));
        const axis = (k, lo, hi) => {
          const m = (A[k] + B[k]) / 2, set = [A[k], B[k]];
          [0, 12, -12, 26, -26, 40, -40].forEach(o => set.push(m + o));
          [16, -16, 34, -34, 56, -56].forEach(o => set.push(A[k] + o, B[k] + o));
          breads.forEach(b => { if (k === 'x') [-10, 10, 30].forEach(o => set.push(Math.round((A.x - b.x + 290) / 20) * 20 + b.x - 290 + o, Math.round((B.x - b.x + 290) / 20) * 20 + b.x - 290 + o)); else [-10, 10].forEach(o => set.push(A.y + o, B.y + o)); });
          if (br) [10, 24, 38, 52].forEach(o => set.push(br[lo] - o, br[hi] + o));
          return [...new Set(set)].filter(v => v > 6 && v < (k === 'x' ? BW : BH) - 6);
        };
        const xs = axis('x', 0, 2), ys = axis('y', 1, 3);
        let best = null, bc = Infinity;
        const tryPath = mid => {
          const m = [A, ...mid, B].filter((q, i, l) => !i || q.x !== l[i - 1].x || q.y !== l[i - 1].y);
          let c = 0;
          for (let i = 1; i < m.length; i++) c += Math.abs(m[i].x - m[i - 1].x) + Math.abs(m[i].y - m[i - 1].y) + 14;
          if (c >= bc) return;
          for (const [q, o, n] of [[a, A, m[1]], [b, B, m[m.length - 2]]]) if (n && (n.x - o.x) * q.d[0] + (n.y - o.y) * q.d[1] < 0) c += 400;   // 나온 방향으로 되돌아가지 않기
          for (let i = 1; i < m.length && c < bc; i++) {
            const p = m[i - 1], q = m[i], h_ = p.y === q.y;
            if (br) c += 40 * inLen(p, q, br);
            for (const r of bodies) c += 4 * inLen(p, q, r);
            for (const t of terms) if (netId[t.k] !== net && t.k !== w.a && t.k !== w.b) { const r = [t.q.x - 11, t.q.y - 11, t.q.x + 11, t.q.y + 11]; if (inLen(p, q, r) > 0) c += 700; }
            for (const b of breads) {      // 판 위에서는 구멍 줄을 따라 달리지 않는다
              const on = h_ ? Object.values(BREAD_Y).some(v => Math.abs(p.y - b.y - v) < 6) : Math.abs(((p.x - b.x + 290) % 20 + 20) % 20 - 10) > 4;
              if (on) c += 3 * inLen(p, q, [b.x - 296, b.y - 176, b.x + 296, b.y + 176]);
            }
            for (const g of others) {
              if (g.net === net) continue;
              const gh = g.p.y === g.q.y;
              if (h_ === gh) {
                const k = h_ ? 'x' : 'y', o = h_ ? 'y' : 'x';
                if (Math.abs(p[o] - g.p[o]) < 8) c += 30 * Math.max(0, Math.min(Math.max(p[k], q[k]), Math.max(g.p[k], g.q[k])) - Math.max(Math.min(p[k], q[k]), Math.min(g.p[k], g.q[k])));
              } else {
                const hz = h_ ? [p, q] : [g.p, g.q], vt = h_ ? [g.p, g.q] : [p, q];
                if (vt[0].x > Math.min(hz[0].x, hz[1].x) && vt[0].x < Math.max(hz[0].x, hz[1].x) && hz[0].y > Math.min(vt[0].y, vt[1].y) && hz[0].y < Math.max(vt[0].y, vt[1].y)) c += 18;
              }
            }
          }
          if (c < bc) { bc = c; best = m; }
        };
        if (A.x === B.x || A.y === B.y) tryPath([]);
        tryPath([{ x: A.x, y: B.y }]); tryPath([{ x: B.x, y: A.y }]);
        ys.forEach(y => tryPath([{ x: A.x, y }, { x: B.x, y }])); xs.forEach(x => tryPath([{ x, y: A.y }, { x, y: B.y }]));
        xs.forEach(x => ys.forEach(y => { tryPath([{ x: A.x, y }, { x, y }, { x, y: B.y }]); tryPath([{ x, y: A.y }, { x, y }, { x: B.x, y }]); }));
        mids[w.id] = best.slice(1).map((q, i) => ({ p: best[i], q, net }));
        const all = [{ x: a.x, y: a.y }, ...best, { x: b.x, y: b.y }];      // 곧게 이어지는 중간점은 없앤다
        routes[w.id] = all.filter((q, i) => !i || i === all.length - 1 || !((all[i - 1].x === q.x && q.x === all[i + 1].x && (q.y - all[i - 1].y) * (all[i + 1].y - q.y) >= 0) || (all[i - 1].y === q.y && q.y === all[i + 1].y && (q.x - all[i - 1].x) * (all[i + 1].x - q.x) >= 0)));
      });
      return routes;
    }
    function wirePath(a, b, lane) {
      if (S.ortho) return roundPath(orthoPts({ x: a.x, y: a.y, d: a.d || [0, 0] }, { x: b.x, y: b.y, d: b.d || [0, 0] }, lane || 0));
      const ds = Math.hypot(b.x - a.x, b.y - a.y), k = Math.max(40, Math.min(150, ds * 0.45)), da = a.d || [0, 0], db = b.d || [0, 0];
      const c1 = { x: a.x + da[0] * k, y: a.y + da[1] * k }, c2 = { x: b.x + db[0] * k, y: b.y + db[1] * k };
      return `M${a.x} ${a.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`;
    }

    /* ---------- 회로도 ---------- */
    function symbol(p) {
      if (p.type === 'node') return h('g');
      const g = h('g', { stroke: '#111', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const L = (x1, y1, x2, y2, w) => g.appendChild(h('line', { x1, y1, x2, y2, 'stroke-width': w || 3 }));
      if (p.type === 'res') {
        g.appendChild(h('polyline', { points: '-70,0 -34,0 -28,-14 -16,14 -4,-14 8,14 20,-14 28,0 34,0 70,0' }));
      } else if (p.type === 'cap' || p.type === 'vcap') {
        L(-70, 0, -8, 0); L(8, 0, 70, 0); L(-8, -20, -8, 20, 5); L(8, -20, 8, 20, 5);
      } else if (p.type === 'coil') {
        L(-70, 0, -45, 0); L(45, 0, 70, 0); let d = 'M-45 0'; for (let i = 0; i < 6; i++) d += ' a7.5 18 0 0 1 15 0'; g.appendChild(h('path', { d }));
      } else if (p.type === 'sw') {
        L(-60, 0, -30, 0); L(30, 0, 60, 0);
        g.appendChild(h('circle', { cx: -30, cy: 0, r: 4, fill: '#111' })); g.appendChild(h('circle', { cx: 30, cy: 0, r: 4, fill: '#111' }));
        if (p.closed) L(-30, 0, 30, 0); else L(-30, 0, 24, -26);
      } else if (p.type === 'bat') {
        L(-40, -58, -40, -20); L(40, -58, 40, -20); L(-40, -20, -8, -20); L(8, -20, 40, -20);
        L(-8, -38, -8, -2, 5); L(8, -30, 8, -10, 5);
        g.appendChild(T('+', -52, -38, 20, '#111', 'middle', 700)); g.appendChild(T('−', 52, -38, 20, '#111', 'middle', 700));
        g.appendChild(h('g', { fill: '#111', stroke: 'none' }));
      } else if (!isA(p) && !isV(p)) {
        Object.keys(termsOf(p)).forEach(k => { const q = termsOf(p)[k]; L(q.x, q.y, Math.max(-24, Math.min(24, q.x)), Math.max(-14, Math.min(14, q.y))); });
        g.appendChild(h('rect', { x: -24, y: -14, width: 48, height: 28, fill: '#fff' }));
      } else {
        const A = isA(p);
        g.appendChild(h('circle', { cx: 0, cy: 40, r: 28, fill: '#fff' }));
        L(-35, 100, -35, 40); L(-35, 40, -28, 40); L(35, 100, 35, 40); L(35, 40, 28, 40);
        g.appendChild(T(A ? 'A' : 'V', 0, 50, 30, '#111', 'middle', 700));
        g.appendChild(T('+', -46, 84, 18, '#111', 'middle', 700)); g.appendChild(T('−', 46, 84, 18, '#111', 'middle', 700));
      }
      return g;
    }
    function symLabel(p, r) {
      if (p.type === 'node') return h('g');
      const base = ['bulb', 'pot', 'diode', 'led', 'sw2', 'acv'].includes(p.type) ? [0, 38] : isRCL(p) ? [0, -26] : p.type === 'sw' ? [0, 28] : p.type === 'bat' ? [0, 10] : [0, 4];
      let t = p.name;
      if (isRCL(p)) t += ' ' + valTxt(p); else if (p.type === 'bat') t += ' ' + (CELL_E * p.cells).toFixed(1) + ' V';
      if (S.theory && r) { if (isRCL(p)) t += ` (${r.V.toFixed(2)} V, ${(r.I * 1000).toFixed(1)} mA)`; else if (isA(p) || isV(p)) t += ' ' + (isA(p) ? (rd(r) * 1000).toFixed(2) + ' mA' : rd(r).toFixed(3) + ' V'); }
      return T(t, base[0], base[1], 15, '#1c2733', 'middle', 700);
    }
    function schemPath(a, b) {
      const S0 = 26, a1 = { x: a.x + a.d[0] * S0, y: a.y + a.d[1] * S0 }, b1 = { x: b.x + b.d[0] * S0, y: b.y + b.d[1] * S0 };
      const pts = [a, a1];
      if (a.d[1] === 0 && a1.x !== b1.x) { const mx = (a1.x + b1.x) / 2; pts.push({ x: mx, y: a1.y }, { x: mx, y: b1.y }); }
      else if (a.d[0] === 0 && a1.y !== b1.y) { const my = (a1.y + b1.y) / 2; pts.push({ x: a1.x, y: my }, { x: b1.x, y: my }); }
      pts.push(b1, b);
      return pts.map(q => q.x + ',' + q.y).join(' ');
    }
    function renderSchemFree(note) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.appendChild(h('rect', { x: 0, y: 0, width: BW, height: BH, fill: '#fff' }));
      const cnt = {};
      S.wires.forEach(w => { cnt[w.a] = (cnt[w.a] || 0) + 1; cnt[w.b] = (cnt[w.b] || 0) + 1; });
      S.wires.forEach(w => { const a = tpos(w.a), b = tpos(w.b); if (a && b) svg.appendChild(h('polyline', { points: schemPath(a, b), fill: 'none', stroke: '#111', 'stroke-width': 3, 'stroke-linejoin': 'round' })); });
      S.parts.forEach(p => {
        const r = R && R.res[p.id], sy = symbol(p), lab = symLabel(p, r);
        const grp = h('g', { transform: `translate(${p.x} ${p.y}) rotate(${p.rot || 0})` }, sy, lab);
        if (p.rot) grp.querySelectorAll('text').forEach(t => t.setAttribute('transform', `rotate(${-p.rot} ${t.getAttribute('x')} ${t.getAttribute('y')})`));
        svg.appendChild(grp);
        if (p.type === 'node' && (cnt[p.id + '.j'] || 0) < 3) return;
        Object.keys(termsOf(p)).forEach(t => { const q = tpos(p.id + '.' + t); svg.appendChild(h('circle', { cx: q.x, cy: q.y, r: (cnt[p.id + '.' + t] || 0) > 1 ? 6 : 4, fill: (cnt[p.id + '.' + t] || 0) ? '#111' : '#fff', stroke: '#111', 'stroke-width': 2 })); });
      });
      if (!S.parts.length) svg.appendChild(T('보드에 부품을 놓고 도선을 이으면 회로도가 그려져요', BW / 2, BH / 2, 24, '#9aa8b8', 'middle', 700));
      svg.appendChild(T(note || '', 14, BH - 12, 14, '#9a6a00', 'start', 700));
      renderPanels();
    }
    /* 표준 회로도: 직·병렬로 줄여서 전지 왼쪽, 부품은 위쪽 가로줄에 배치 */
    function spLayout() {
      const par = {}; const find = k => { if (par[k] === undefined) par[k] = k; return par[k] === k ? k : (par[k] = find(par[k])); };
      S.wires.forEach(w => { const ra = find(w.a), rb = find(w.b); par[ra] = rb; });
      const bats = S.parts.filter(p => p.type === 'bat' || p.type === 'acv');
      if (bats.length !== 1) return { err: bats.length ? '전원이 둘 이상이라' : '전원이 없어서' };
      const bat = bats[0], P = find(bat.id + '.+'), N = find(bat.id + '.-');
      if (P === N) return { err: '건전지 양쪽이 바로 이어져 있어서' };
      let edges = [];
      for (const p of S.parts) {
        if (p === bat || p.type === 'node') continue;
        if (p.type === 'pot') {
          const a = find(p.id + '.a'), w = find(p.id + '.w'), b = find(p.id + '.b'), used = S.wires.some(wi => wi.a === p.id + '.w' || wi.b === p.id + '.w');
          if (!used || w === a || w === b) { if (a === b) continue; edges.push({ u: a, v: b, tree: { k: 'leaf', p, rev: false, seg: !used ? 'all' : (w === a ? 'wb' : 'aw') } }); }
          else { edges.push({ u: a, v: w, tree: { k: 'leaf', p, rev: false, seg: 'aw' } }); edges.push({ u: w, v: b, tree: { k: 'leaf', p, rev: false, seg: 'wb' } }); }
          continue;
        }
        const ts = (isA(p) || isV(p)) ? ['+', '-'] : p.type === 'sw2' ? ['c', p.pos === 2 ? 't2' : 't1'] : (p.type === 'diode' || p.type === 'led') ? ['a', 'k'] : ['a', 'b'], u = find(p.id + '.' + ts[0]), v = find(p.id + '.' + ts[1]);
        if (u === v) return { err: '양쪽 단자가 같은 점에 이어진(합선) 부품이 있어서' };
        edges.push({ u, v, tree: { k: 'leaf', p, rev: false } });
      }
      const flip = t => t.k === 'leaf' ? { k: 'leaf', p: t.p, rev: !t.rev, seg: t.seg } : t.k === 'ser' ? { k: 'ser', kids: t.kids.slice().reverse().map(flip) } : { k: 'par', kids: t.kids.map(flip) };
      const orient = (e, from) => e.u === from ? e : { u: e.v, v: e.u, tree: flip(e.tree) };
      const kidsOf = (t, k) => t.k === k ? t.kids : [t];
      let dropped = 0, ch = true;
      while (ch) {
        ch = false;
        for (let i = 0; i < edges.length && !ch; i++) for (let j = i + 1; j < edges.length && !ch; j++) {
          const a = edges[i], b = edges[j];
          if ((a.u === b.u && a.v === b.v) || (a.u === b.v && a.v === b.u)) {
            const bb = orient(b, a.u); edges.splice(j, 1);
            edges[i] = { u: a.u, v: a.v, tree: { k: 'par', kids: kidsOf(a.tree, 'par').concat(kidsOf(bb.tree, 'par')) } }; ch = true;
          }
        }
        if (ch) continue;
        const deg = {}; edges.forEach(e => { deg[e.u] = (deg[e.u] || 0) + 1; deg[e.v] = (deg[e.v] || 0) + 1; });
        for (const n in deg) {
          if (n === P || n === N) continue;
          if (deg[n] === 1) { edges = edges.filter(e => e.u !== n && e.v !== n); dropped++; ch = true; break; }
          if (deg[n] === 2) {
            const es = edges.filter(e => e.u === n || e.v === n), e1 = es[0], e2 = es[1];
            const x = e1.u === n ? e1.v : e1.u, a1 = orient(e1, x), a2 = orient(e2, n);
            edges = edges.filter(e => e !== e1 && e !== e2);
            edges.push({ u: x, v: a2.v, tree: { k: 'ser', kids: kidsOf(a1.tree, 'ser').concat(kidsOf(a2.tree, 'ser')) } }); ch = true; break;
          }
        }
      }
      if (edges.length !== 1 || !((edges[0].u === P && edges[0].v === N) || (edges[0].u === N && edges[0].v === P))) return { err: edges.length ? '브리지처럼 직렬·병렬로 나눌 수 없는 연결이라' : '전지에서 이어진 부품이 없어서' };
      return { bat, tree: orient(edges[0], P).tree, dropped };
    }
    function renderSchem() {
      const SP = spLayout();
      if (SP.err) return renderSchemFree('※ ' + SP.err + ' 표준 모양으로 정리하지 못하고 보드 배치 그대로 그렸어요.');
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.appendChild(h('rect', { x: 0, y: 0, width: BW, height: BH, fill: '#fff' }));
      const RAIL = 34, ST = { stroke: '#111', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      const g = h('g', ST);
      const ln = (x1, y1, x2, y2) => { if (x1 !== x2 || y1 !== y2) g.appendChild(h('line', { x1, y1, x2, y2 })); };
      const dot = (x, y) => g.appendChild(h('circle', { cx: x, cy: y, r: 5.5, fill: '#111', stroke: 'none' }));
      const tx = (t, x, y, sz, col, anc) => g.appendChild(h('text', { x, y, 'font-size': sz, fill: col || '#1c2733', 'text-anchor': anc || 'middle', 'font-weight': 700, stroke: 'none', 'font-family': '"Malgun Gothic","Segoe UI",sans-serif' }, t));
      const lay = t => {
        if (t.k === 'leaf') t.L = { w: (isA(t.p) || isV(t.p)) ? 110 : t.p.type === 'sw' ? 130 : ['bulb', 'led', 'sw2', 'pot'].includes(t.p.type) ? 170 : 140, h: 90, y: 45 };
        else {
          t.kids.forEach(lay);
          if (t.k === 'ser') { const top = Math.max(...t.kids.map(c => c.L.y)), bot = Math.max(...t.kids.map(c => c.L.h - c.L.y)); t.L = { w: t.kids.reduce((a, c) => a + c.L.w, 0), h: top + bot, y: top }; }
          else t.L = { w: Math.max(...t.kids.map(c => c.L.w)) + 2 * RAIL, h: t.kids.reduce((a, c) => a + c.L.h, 0), y: t.kids[0].L.y };
        }
      };
      function leaf(t, x, y) {
        const p = t.p, hw = t.L.w / 2, cx = x + hw, cy = y + t.L.y, r = R && R.res[p.id];
        const gg = h('g', { transform: `translate(${cx} ${cy})` }); const add = e => gg.appendChild(e);
        const L = (x1, y1, x2, y2) => add(h('line', { x1, y1, x2, y2 }));
        let name = p.name;
        if (p.type === 'res') {
          L(-hw, 0, -34, 0); L(34, 0, hw, 0); add(h('polyline', { points: '-34,0 -28,-14 -16,14 -4,-14 8,14 20,-14 28,0 34,0' }));
          name += ' ' + fmtOhm(p.nom);
        } else if (p.type === 'cap') {
          L(-hw, 0, -8, 0); L(8, 0, hw, 0); add(h('line', { x1: -8, y1: -22, x2: -8, y2: 22, 'stroke-width': 5 })); add(h('line', { x1: 8, y1: -22, x2: 8, y2: 22, 'stroke-width': 5 }));
          name += ' ' + fmtC(p.c);
        } else if (p.type === 'coil') {
          L(-hw, 0, -45, 0); L(45, 0, hw, 0); let d = 'M-45 0'; for (let i = 0; i < 6; i++) d += ' a7.5 18 0 0 1 15 0'; add(h('path', { d }));
          name += ' ' + fmtL(p.l);
        } else if (p.type === 'bulb') {
          L(-hw, 0, -24, 0); L(24, 0, hw, 0); add(h('circle', { cx: 0, cy: 0, r: 24, fill: '#fff' })); L(-17, -17, 17, 17); L(-17, 17, 17, -17);
          name += ' ' + BULBS[p.bt || 0].n;
        } else if (p.type === 'diode' || p.type === 'led') {
          L(-hw, 0, -16, 0); L(16, 0, hw, 0);
          const dg = h('g', t.rev ? { transform: 'scale(-1 1)' } : {});
          dg.appendChild(h('polygon', { points: '-16,-20 -16,20 14,0', fill: '#fff' })); dg.appendChild(h('line', { x1: 16, y1: -20, x2: 16, y2: 20 }));
          if (p.type === 'led') { dg.appendChild(h('line', { x1: -2, y1: -26, x2: 10, y2: -40 })); dg.appendChild(h('line', { x1: 10, y1: -26, x2: 22, y2: -40 })); dg.appendChild(h('polyline', { points: '4,-40 10,-41 9,-35', 'stroke-width': 2 })); dg.appendChild(h('polyline', { points: '16,-40 22,-41 21,-35', 'stroke-width': 2 })); name += ' ' + LEDS[p.col || 0].n; }
          add(dg);
        } else if (p.type === 'pot') {
          L(-hw, 0, -34, 0); L(34, 0, hw, 0); add(h('polyline', { points: '-34,0 -28,-14 -16,14 -4,-14 8,14 20,-14 28,0 34,0' }));
          const R0 = p.nom, x0 = p.pos == null ? 0.5 : p.pos, sg = t.seg;
          name += ' ' + fmtOhm(Math.round(sg === 'aw' ? R0 * x0 : sg === 'wb' ? R0 * (1 - x0) : sg === 'all' ? R0 : R0));
          if (sg === 'all' || sg === 'wb' || sg === 'aw') { add(h('line', { x1: -22, y1: 30, x2: 22, y2: -30, 'stroke-width': 2.5 })); add(h('polygon', { points: '22,-30 12,-24 16,-18', fill: '#111' })); }
        } else if (p.type === 'sw' || p.type === 'sw2') {
          L(-hw, 0, -30, 0); L(30, 0, hw, 0); add(h('circle', { cx: -30, cy: 0, r: 4.5, fill: '#111' })); add(h('circle', { cx: 30, cy: 0, r: 4.5, fill: '#111' }));
          if (p.type === 'sw2') name = '쌍투 ' + (p.pos === 2 ? '②' : '①');
          if (p.closed || p.type === 'sw2') L(-30, 0, 30, 0); else L(-30, 0, 24, -28);
        } else {
          const A = isA(p), lp = t.rev ? -1 : 1;
          L(-hw, 0, -26, 0); L(26, 0, hw, 0); add(h('circle', { cx: 0, cy: 0, r: 26, fill: '#fff' }));
          const q = h('text', { x: 0, y: 10, 'font-size': 28, 'text-anchor': 'middle', 'font-weight': 700, fill: '#111', stroke: 'none' }, A ? 'A' : 'V'); add(q);
          [[-1, lp === 1 ? '+' : '−'], [1, lp === 1 ? '−' : '+']].forEach(([sd, c]) => add(h('text', { x: sd * 38, y: -8, 'font-size': 18, 'text-anchor': 'middle', 'font-weight': 700, fill: '#111', stroke: 'none' }, c)));
        }
        g.appendChild(gg);
        tx(name, cx, cy - 38, 15);
        if (S.theory && r) tx(p.type === 'pot' ? `${(t.seg === 'wb' ? r.Vwb : t.seg === 'aw' ? r.Vaw : r.Vaw + r.Vwb).toFixed(2)} V · ${((t.seg === 'wb' ? r.Iwb : r.Iaw) * 1000).toFixed(1)} mA` : (r.V !== undefined && !isA(p) && !isV(p)) ? `${r.V.toFixed(2)} V · ${(r.I * 1000).toFixed(1)} mA` : (isA(p) ? (rd(r) * 1000).toFixed(2) + ' mA' : isV(p) ? rd(r).toFixed(3) + ' V' : ''), cx, cy + 44, 13, '#1d4a85');
      }
      function draw(t, x, y) {
        if (t.k === 'leaf') return leaf(t, x, y);
        if (t.k === 'ser') { let cx = x; t.kids.forEach(c => { draw(c, cx, y + t.L.y - c.L.y); cx += c.L.w; }); return; }
        const mw = t.L.w - 2 * RAIL; let cy = y; const ys = [];
        t.kids.forEach(c => {
          const off = (mw - c.L.w) / 2, py = cy + c.L.y; ys.push(py);
          draw(c, x + RAIL + off, cy);
          ln(x + RAIL, py, x + RAIL + off, py); ln(x + RAIL + off + c.L.w, py, x + t.L.w - RAIL, py);
          cy += c.L.h;
        });
        ln(x, ys[0], x + RAIL, ys[0]); ln(x + t.L.w - RAIL, ys[0], x + t.L.w, ys[0]);
        ln(x + RAIL, ys[0], x + RAIL, ys[ys.length - 1]); ln(x + t.L.w - RAIL, ys[0], x + t.L.w - RAIL, ys[ys.length - 1]);
        ys.forEach((py, i) => { if (i < ys.length - 1) { dot(x + RAIL, py); dot(x + t.L.w - RAIL, py); } });
      }
      const tree = SP.tree; lay(tree);
      const BX = 150, X0 = BX + 90, ym = tree.L.y, yb = Math.max(tree.L.h + 30, ym + 150);
      draw(tree, X0, 0);
      const cyb = (ym + yb) / 2, bat = SP.bat;
      if (bat.type === 'acv') {
        ln(BX, ym, X0, ym); ln(BX, ym, BX, cyb - 26); ln(BX, cyb + 26, BX, yb);
        g.appendChild(h('circle', { cx: BX, cy: cyb, r: 26, fill: '#fff' })); g.appendChild(h('path', { d: `M${BX - 16} ${cyb} q8 -22 16 0 t16 0` }));
        tx(bat.name, BX - 36, cyb - 2, 15, '#1c2733', 'end'); tx(`${bat.amp} V · ${bat.f} Hz`, BX - 36, cyb + 18, 14, '#1c2733', 'end');
      } else {
        ln(BX, ym, X0, ym); ln(BX, ym, BX, cyb - 9); ln(BX, cyb + 9, BX, yb);
        ln(BX - 20, cyb - 9, BX + 20, cyb - 9); g.appendChild(h('line', { x1: BX - 11, y1: cyb + 9, x2: BX + 11, y2: cyb + 9, 'stroke-width': 6 }));
        tx('+', BX + 30, cyb - 12, 20); tx('−', BX + 30, cyb + 22, 20);
        tx(bat.name, BX - 30, cyb - 2, 15, '#1c2733', 'end'); tx((CELL_E * bat.cells).toFixed(1) + ' V', BX - 30, cyb + 18, 15, '#1c2733', 'end');
      }
      const XR = X0 + tree.L.w; ln(XR, ym, XR, yb); ln(XR, yb, BX, yb);
      const W = XR + 24, H = yb + 24, sc = Math.min(1.25, (BW - 40) / W, (BH - 60) / H);
      g.setAttribute('transform', `translate(${(BW - W * sc) / 2 + 8 * sc} ${(BH - H * sc) / 2 + 16 * sc}) scale(${sc})`);
      svg.appendChild(g);
      svg.appendChild(T('회로도 · 도선 연결 점 ●' + (SP.dropped ? ' · 연결이 끊긴 부품은 뺐어요' : ''), 14, BH - 12, 14, '#6b7a8c', 'start', 700));
      renderPanels();
    }
    function render() {
      if (S.schem) { rafPending = false; return renderSchem(); }
      rafPending = false; needles = Object.assign({}, needles);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.appendChild(h('defs', null, h('pattern', { id: 'flgrid', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, h('circle', { cx: 1, cy: 1, r: 1, fill: '#d2dae6' }))));
      svg.appendChild(h('rect', { x: 0, y: 0, width: BW, height: BH, fill: '#f7f9fc' }));
      svg.appendChild(h('rect', { x: 0, y: 0, width: BW, height: BH, fill: 'url(#flgrid)' }));
      const gB = h('g'), gP = h('g'), gW = h('g'), gT = h('g'), gX = h('g');
      const bl = breadLinks(S.parts, S.wires, termsOf);
      S.parts.forEach(p => {
        const r = R && R.res[p.id];
        p._mini = !p.fit && MINI.has(p.type) && Object.keys(termsOf(p)).some(t => bl.legs[p.id + '.' + t]) || undefined;
        const body = p.fit && FIT[p.type] ? FIT[p.type](p, r) : p._mini ? mini(p, r) : (DRAW[p.type] || drawMeter)(p, r);
        if (p.rot) body.querySelectorAll('text:not([data-keep])').forEach(t => {
          t.setAttribute('transform', `rotate(${-p.rot} ${t.getAttribute('x')} ${t.getAttribute('y')})`);
          if (p.rot % 180 && +t.getAttribute('x') === 0) { const gx = rotv(0, +t.getAttribute('y'), p.rot)[0]; if (Math.abs(gx) >= 20) t.setAttribute('text-anchor', gx < 0 ? 'end' : 'start'); }   // 세운 부품의 이름은 옆으로 비켜 쓴다
        });
        const grp = h('g', { transform: `translate(${p.x} ${p.y}) rotate(${p.rot || 0})`, 'data-id': p.id, style: 'cursor:move' }, body);
        if (S.sel && S.sel.k === 'part' && S.sel.id === p.id) {
          const bb = bbOf(p);
          grp.insertBefore(h('rect', { x: bb[0], y: bb[1], width: bb[2], height: bb[3], rx: 12, fill: 'rgba(31,111,214,.06)', stroke: '#1f6fd6', 'stroke-dasharray': '6 5', 'stroke-width': 2 }), grp.firstChild);
        }
        grp.addEventListener('pointerdown', e => p.type === 'bread' ? breadDown(e, p) : partDown(e, p));
        (p.type === 'bread' || p.type === 'uno' ? gB : gP).appendChild(grp);      // 도선은 판·보드 위, 부품 아래
        if (p.type !== 'node' && p.type !== 'bread') Object.keys(termsOf(p)).forEach(t => {
          const q = tpos(p.id + '.' + t), d = { d: q.d }, key = p.id + '.' + t, pend = S.pending === key;
          const plugged = bl.legs[key], plus = t === '+', minus = t === '-', dense = p.type === 'uno' || p.type === 'servo' || p.type === 'sonar', col = plus ? '#d64545' : (minus ? '#26303c' : (t === 'V5' ? '#d64545' : (/^GN/.test(t) ? '#26303c' : (p.type === 'uno' ? '#d9b44a' : '#8a96a6'))));
          const tg = h('g', { transform: `translate(${q.x} ${q.y})`, style: 'cursor:crosshair' },
            h('circle', { r: plugged || p.type === 'uno' ? 6 : dense ? 9 : 12, fill: plugged ? '#3b3f48' : col, stroke: pend ? '#1f6fd6' : '#fff', 'stroke-width': pend ? 4 : 2.5, class: pend ? 'fl-pend' : '' }),
            h('circle', { r: plugged || p.type === 'uno' ? 2.5 : dense ? 3.5 : 4.5, fill: '#e9edf3' }),
            h('circle', { r: plugged ? 9 : p.type === 'uno' ? 10 : (dense ? 19 : 32), fill: 'transparent' }));
          if ((plus || minus) && !p.acOnly) tg.appendChild(T(plus ? '+' : '−', d.d[0] * 22 + (d.d[0] === 0 ? (plus ? -14 : 14) : 0), d.d[1] * 20 + (d.d[1] === 0 ? -16 : (d.d[1] > 0 ? 8 : -2)), 18, plus ? '#d64545' : '#26303c', 'middle', 700));
          tg.addEventListener('pointerdown', e => termDown(e, key));
          gT.appendChild(tg);
        });
      });
      const selW = S.sel && S.sel.k === 'wire' && S.wires.find(w => w.id === S.sel.id), selP = S.sel && S.sel.k === 'part' && partById(S.sel.id);
      const net = selW ? netKeys(selW.a) : selP && selP.type === 'node' ? netKeys(selP.id + '.j') : null;      // 고른 도선과 이어진 줄 전체를 밝혀 준다
      wireEls = {};
      const rt = S.ortho && !moving ? routeAll() : null;      // 끄는 동안은 간단한 모양, 놓으면 다시 고른다
      S.wires.forEach(w => {
        const a = tpos(w.a), b = tpos(w.b); if (!a || !b) return;
        const d = rt ? roundPath(rt[w.id]) : wirePath(a, b), sel = selW === w;
        if (net && net.has(w.a)) gW.appendChild(h('path', { d, fill: 'none', stroke: '#ffd400', 'stroke-width': 12, 'stroke-opacity': .75, 'stroke-linecap': 'round' }));
        if (sel) gW.appendChild(h('path', { d, fill: 'none', stroke: '#1f6fd6', 'stroke-width': 11, 'stroke-opacity': .35, 'stroke-linecap': 'round' }));
        wireEls[w.id] = gW.appendChild(h('path', { d, fill: 'none', stroke: WCOL[w.c] || '#444', 'stroke-width': 5, 'stroke-linecap': 'round' }));
        const hit = h('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 20, style: 'cursor:pointer' });
        hit.addEventListener('pointerdown', e => {
          e.stopPropagation(); e.preventDefault();
          const pt = toBoard(e), now = Date.now(), twice = lastTap.id === w.id && now - lastTap.t < 450;
          lastTap = { id: w.id, t: now }; S.pending = null;
          if (twice) { const k = splitWire(w.id, pt); S.sel = { k: 'part', id: k.split('.')[0] }; update(); return; }
          S.sel = { k: 'wire', id: w.id, x: pt.x, y: pt.y }; schedule(); updatePop();
        });
        gW.appendChild(hit);
      });
      if (S.pending && partById(S.pending.split('.')[0]) && partById(S.pending.split('.')[0]).type === 'bread') { const q = tpos(S.pending); gX.appendChild(h('circle', { cx: q.x, cy: q.y, r: 9, fill: 'none', stroke: '#1f6fd6', 'stroke-width': 3, class: 'fl-pend' })); }
      svg.appendChild(gB); svg.appendChild(gW); svg.appendChild(gP); svg.appendChild(gT); svg.appendChild(gX);
      svg._gX = gX;
      if (!S.parts.length) svg.appendChild(T('왼쪽 부품 상자에서 부품을 끌어다 놓아 실험을 꾸며 보세요', BW / 2, BH / 2, 24, '#9aa8b8', 'middle', 700));
      renderPanels();
    }
    let wireEls = {}, lastTap = {}, moving = false;
    function nearestWire(pt, excl) {      // 도선 위의 가장 가까운 점
      let best = null, bd = 14;
      S.wires.forEach(w => {
        const el = wireEls[w.id]; if (!el || w.a === excl || w.b === excl) return;
        const L = el.getTotalLength();
        for (let l = 12; l < L - 12; l += 5) { const q = el.getPointAtLength(l), d = Math.hypot(q.x - pt.x, q.y - pt.y); if (d < bd) { bd = d; best = { id: w.id, x: q.x, y: q.y }; } }
      });
      return best;
    }
    const schedule = () => { if (!rafPending) { rafPending = true; requestAnimationFrame(render); } };

    /* ---------- 계산·패널 ---------- */
    function update() {
      if (!uno() && (ARD.run || ARD.prog)) { ARD.run = null; }
      S.beLeft = 3; S.lcRest = 0; solveNow();
      msgs = diagMsgs();
      if (S.parts.length && !msgs.length && !hasDyn()) {
        const bat = S.parts.filter(p => p.type === 'bat'), sw = S.parts.filter(p => p.type === 'sw');
        if (bat.length && S.wires.length && sw.some(s => !s.closed) && bat.every(b => Math.abs(R.res[b.id].I) < 1e-4)) msgs.push(['info', '스위치가 열려 있어서 전류가 흐르지 않아요. 레버를 눌러 닫아 보세요.']);
        else if (bat.length && S.wires.length >= 2 && bat.every(b => Math.abs(R.res[b.id].I) < 1e-4)) msgs.push(['info', '전류가 흐르지 않아요. 전지에서 나간 도선이 다시 전지로 돌아오는 닫힌 회로인지 확인하세요.']);
        if (!bat.length) msgs.push(['info', '건전지를 가져다 놓으면 회로에 전류가 흘러요.']);
      }
      save(); schedule(); drawChart();
    }
    function renderPanels() {
      const mt = $('fl-meters'), ms = S.parts.filter(p => isA(p) || isV(p));
      mt.innerHTML = ms.length ? '<tr><th>계기</th><th>범위</th><th>눈금/값</th></tr>' + ms.map(p => {
        const r = R && R.res[p.id], an = isAnalog(p), A = isA(p);
        let val = an ? (S.theory && r ? (A ? (rd(r) * 1000).toFixed(2) + ' mA' : rd(r).toFixed(3) + ' V') : '눈금을 읽으세요') : (r ? fmtDigital(p, rd(r)) : '-');
        return `<tr><td>${p.name}<br><small>${an ? '아날로그' : '디지털'}·${p.mode === 'AC' ? 'AC' : 'DC'}</small></td><td>${(A ? AR : VR)[p.range]}</td><td>${val}</td></tr>`;
      }).join('') : '<tr><td>전류계·전압계를 놓으면 여기에 표시돼요</td></tr>';
      const mb = $('fl-msgs'); mb.innerHTML = msgs.map(m => `<div class="fl-msg ${m[0]}">${m[1]}</div>`).join('');
      renderRec();
      updatePop(); $('fl-sim').hidden = !hasDyn(); $('fl-run').textContent = S.run ? '⏸ 멈춤' : '▶ 계속'; $('fl-t').textContent = fmtT(S.t);
      if ($('fl-speed').value !== String(S.speed)) $('fl-speed').value = String(S.speed);
      if ($('fl-win').value !== String(S.win)) $('fl-win').value = String(S.win);
      $('fl-schem').textContent = S.schem ? '🔧 보드로 돌아가기' : '🔌 회로도 보기'; $('fl-rot').disabled = S.schem;
      $('fl-boardsel').value = S.board; $('fl-ortho').checked = S.ortho; $('fl-tidy').disabled = S.schem;
      $('fl-hide').checked = S.hideVal; $('fl-theory').checked = S.theory; $('fl-snd').checked = !!S.snd; renderCode();
    }
    const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

    /* ---------- 상호작용 ---------- */
    function moved(e0, e) { return Math.hypot(e.clientX - e0.clientX, e.clientY - e0.clientY); }
    function takenHoles() {      // 다리나 선이 이미 꽂힌 구멍
      const set = new Set(Object.values(breadLinks(S.parts, S.wires, termsOf).legs));
      S.wires.forEach(w => { set.add(w.a); set.add(w.b); });
      return set;
    }
    function nearestTerm(pt, excl) {      // 가장 가까운 단자. 브레드보드는 빈 구멍만
      let best = null, bd = 36; const used = takenHoles();
      S.parts.forEach(p => Object.keys(termsOf(p)).forEach(t => {
        const k = p.id + '.' + t; if (k === excl || (p.type === 'bread' && used.has(k))) return;
        const q = tpos(k), d = Math.hypot(q.x - pt.x, q.y - pt.y) + (p.type === 'bread' ? 0.5 : 0); if (d < bd) { bd = d; best = k; }
      }));
      return best;
    }
    function breadDown(e, p) {      // 구멍 위를 누르면 도선, 나머지 자리는 판 옮기기
      if (e.button !== undefined && e.button !== 0) return;
      const pt = toBoard(e), k = nearestTerm(pt, null), q = k && k.split('.')[0] === p.id && tpos(k);
      if (q && Math.hypot(q.x - pt.x, q.y - pt.y) <= 10) termDown(e, k); else partDown(e, p);
    }
    function track(onMove, onUp) {
      const mv = e => onMove(e), up = e => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); onUp(e); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    }
    function partDown(e, p) {
      if (e.button !== undefined && e.button !== 0) return;
      const act = e.target.closest && e.target.closest('[data-act]');
      e.preventDefault(); e.stopPropagation();
      S.sel = { k: 'part', id: p.id }; S.pending = null;
      if (act && act.getAttribute('data-act') === 'btn') { p.down = true; update(); }
      const e0 = e, pt0 = toBoard(e), ox = pt0.x - p.x, oy = pt0.y - p.y; let dragged = false;
      let riders = [];      // 판을 옮기면 꽂힌 부품과 분기점도 함께
      if (p.type === 'bread') { const on = new Set(Object.keys(breadLinks(S.parts, S.wires, termsOf).legs).map(k => k.split('.')[0])); riders = S.parts.filter(q => on.has(q.id)).map(q => ({ q, dx: q.x - p.x, dy: q.y - p.y })); }
      track(ev => {
        if (!dragged && moved(e0, ev) < 6) return; dragged = true; moving = true;
        const pt = toBoard(ev), m = p.type === 'node' ? 20 : 60; p.x = Math.max(m, Math.min(BW - m, snap(pt.x - ox))); p.y = Math.max(m, Math.min(BH - m, snap(pt.y - oy)));
        riders.forEach(r => { r.q.x = p.x + r.dx; r.q.y = p.y + r.dy; });
        if (p.type !== 'bread' && p.type !== 'uno' && p.type !== 'node') plug(p);
        if (p.type === 'node') S.wires.forEach(w => { const k = p.id + '.j', o = w.a === k ? tpos(w.b) : w.b === k ? tpos(w.a) : null; if (o) { if (Math.abs(o.x - p.x) < 9) p.x = o.x; if (Math.abs(o.y - p.y) < 9) p.y = o.y; } });      // 곧은 선이 되게 붙인다
        const tr = $('fl-trash'), rr = $('fl-board').getBoundingClientRect(); tr.classList.toggle('hot', ev.clientX < rr.left || ev.clientX > rr.right || ev.clientY < rr.top - 30 || ev.clientY > rr.bottom + 30);
        schedule();
      }, ev => {
        $('fl-trash').classList.remove('hot'); moving = false;
        if (p.down) p.down = false;
        if (dragged) { const rr = $('fl-board').getBoundingClientRect(); if (ev.clientX < rr.left || ev.clientX > rr.right || ev.clientY < rr.top - 30 || ev.clientY > rr.bottom + 30) { removePart(p.id); return; } save(); schedule(); return; }
        if (p.type === 'node') {
          const key = p.id + '.j', from = S.pending; S.pending = null;
          if (from && from !== key) addWire(from, key); else S.pending = from === key ? null : key;
          schedule(); return;
        }
        if (act) {
          const a = act.getAttribute('data-act');
          if (a === 'sw') p.closed = !p.closed; else if (a === 'sw2') p.pos = p.pos === 2 ? 1 : 2; else if (a === 'mode') p.mode = p.mode === 'AC' ? 'DC' : 'AC'; else if (a === 'ureset') ardRestart();
          else if (a === 'range') p.range = (p.range + 1) % (isA(p) ? 3 : 2);
          else if (a === 'cell') p.cells = Math.max(1, Math.min(6, p.cells + (+act.getAttribute('data-d'))));
          update();
        } else schedule();
      });
    }
    function termDown(e, key) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const e0 = e, a = tpos(key); let isDrag = false;
      track(ev => {
        if (!isDrag && moved(e0, ev) < 8) return; isDrag = true;
        const pt = toBoard(ev), near = nearestTerm(pt, key), tgt = near ? tpos(near) : null;
        const g = svg._gX; while (g.firstChild) g.removeChild(g.firstChild);
        g.appendChild(h('path', { d: wirePath(a, { x: tgt ? tgt.x : pt.x, y: tgt ? tgt.y : pt.y, d: tgt ? tgt.d : [0, 0] }), fill: 'none', stroke: '#1f6fd6', 'stroke-width': 4, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round' }));
        if (tgt) g.appendChild(h('circle', { cx: tgt.x, cy: tgt.y, r: 20, fill: 'none', stroke: '#1e8f4e', 'stroke-width': 3 }));
      }, ev => {
        const g = svg._gX; if (g) while (g.firstChild) g.removeChild(g.firstChild);
        if (isDrag) {
          const pt = toBoard(ev), near = nearestTerm(pt, key); S.pending = null;
          if (near) { addWire(key, near); return; }
          const hit = nearestWire(pt, key);      // 도선 위에 놓으면 분기점을 만들어 잇는다
          if (hit) addWire(key, splitWire(hit.id, hit)); else schedule(); return;
        }
        if (S.pending && S.pending !== key) { const from = S.pending; S.pending = null; addWire(from, key); }
        else S.pending = (S.pending === key) ? null : key;
        schedule();
      });
    }
    svg.addEventListener('pointerdown', e => { if (e.target === svg || e.target.tagName === 'rect') { S.sel = null; S.pending = null; schedule(); } });

    /* 부품 상자: 끌어 놓기 또는 눌러서 추가 */
    function itemIcon(type, nom) {
      const s = h('svg', { width: 46, height: 30, viewBox: '-24 -15 48 30' });
      if (type === 'res') { const b = bandColors(nom); s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('rect', { x: -15, y: -8, width: 30, height: 16, rx: 6, fill: '#ecd5a6', stroke: '#a58650' })); [[-9, b[0]], [-3, b[1]], [3, b[2]], [10, '#d4a82a']].forEach(([x, c]) => s.appendChild(h('rect', { x, y: -8, width: 3.5, height: 16, fill: c }))); }
      else if (type === 'acv') { s.appendChild(h('rect', { x: -20, y: -12, width: 40, height: 24, rx: 4, fill: '#3b3358' })); s.appendChild(h('circle', { r: 9, fill: '#fff' })); s.appendChild(h('path', { d: 'M-6 0 q3 -8 6 0 t6 0', fill: 'none', stroke: '#3b3358', 'stroke-width': 1.6 })); }
      else if (type === 'bulb') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('circle', { r: 10, fill: '#fff6c8', stroke: '#6b7a8c', 'stroke-width': 1.8 })); s.appendChild(h('path', { d: 'M-5 4 L-3 -3 L0 4 L3 -3 L5 4', fill: 'none', stroke: '#ff8a00', 'stroke-width': 1.4 })); }
      else if (type === 'pot') { s.appendChild(h('rect', { x: -18, y: -6, width: 36, height: 12, rx: 3, fill: '#2f7d5b' })); s.appendChild(h('line', { x1: 2, y1: -14, x2: 2, y2: -3, stroke: '#3a4658', 'stroke-width': 2.5 })); }
      else if (type === 'diode' || type === 'led') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('rect', { x: -14, y: -8, width: 28, height: 16, rx: type === 'led' ? 8 : 2, fill: type === 'led' ? '#ffd2cf' : '#2b2b2b', stroke: '#6b7a8c' })); s.appendChild(h('polygon', { points: '-6,-6 -6,6 5,0', fill: '#444' })); s.appendChild(h('line', { x1: 6, y1: -7, x2: 6, y2: 7, stroke: '#222', 'stroke-width': 2 })); }
      else if (type === 'sw2') { s.appendChild(h('rect', { x: -20, y: 6, width: 40, height: 5, fill: '#4a5666' })); s.appendChild(h('line', { x1: -16, y1: 2, x2: 14, y2: -10, stroke: '#1e8f4e', 'stroke-width': 3, 'stroke-linecap': 'round' })); s.appendChild(h('circle', { cx: 16, cy: -10, r: 2.5, fill: '#888' })); s.appendChild(h('circle', { cx: 16, cy: 6, r: 2.5, fill: '#888' })); }
      else if (type === 'vcap') { s.appendChild(h('rect', { x: -12, y: -12, width: 24, height: 24, rx: 5, fill: '#e3b341', stroke: '#8a6a1c', 'stroke-width': 1.5 })); s.appendChild(h('circle', { r: 8, fill: '#cfd6df' })); s.appendChild(h('line', { x1: -6, y1: 4, x2: 6, y2: -4, stroke: '#2f3644', 'stroke-width': 3 })); }
      else if (type === 'cap') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('rect', { x: -14, y: -11, width: 28, height: 22, rx: 5, fill: '#2f62b5', stroke: '#1d3f7a', 'stroke-width': 1.5 })); s.appendChild(h('rect', { x: -8, y: -5, width: 16, height: 10, fill: '#ffd166' })); }
      else if (type === 'xfmr') { let d1 = 'M-10 -10', d2 = 'M10 -10'; for (let i = 0; i < 4; i++) { d1 += ' a4 5 0 0 0 0 5'; d2 += ' a4 5 0 0 1 0 5'; } s.appendChild(h('path', { d: d1, fill: 'none', stroke: '#b8651b', 'stroke-width': 2.5 })); s.appendChild(h('path', { d: d2, fill: 'none', stroke: '#b8651b', 'stroke-width': 2.5 })); s.appendChild(h('line', { x1: -2, y1: -12, x2: -2, y2: 12, stroke: '#4a5666', 'stroke-width': 2 })); s.appendChild(h('line', { x1: 2, y1: -12, x2: 2, y2: 12, stroke: '#4a5666', 'stroke-width': 2 })); }
      else if (type === 'coil') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); let d = 'M-16 0'; for (let i = 0; i < 4; i++) d += ' a4 10 0 0 1 8 0'; s.appendChild(h('path', { d, fill: 'none', stroke: '#b8651b', 'stroke-width': 4, 'stroke-linecap': 'round' })); }
      else if (type === 'solar') { s.appendChild(h('rect', { x: -20, y: -12, width: 40, height: 24, rx: 3, fill: '#1c2a4a', stroke: '#aeb8c8' })); for (let i = 0; i < 4; i++) s.appendChild(h('rect', { x: -17 + i * 9, y: -9, width: 7, height: 18, fill: '#2f62b5' })); }
      else if (type === 'bat') { s.appendChild(h('rect', { x: -20, y: -11, width: 40, height: 22, rx: 4, fill: '#2d3b52' })); s.appendChild(h('rect', { x: -15, y: -6, width: 6, height: 10, fill: '#ffd166' })); s.appendChild(h('rect', { x: -5, y: -6, width: 6, height: 10, fill: '#ffd166' })); s.appendChild(h('rect', { x: 5, y: -6, width: 6, height: 10, fill: '#ffd166' })); }
      else if (type === 'uno') { s.appendChild(h('rect', { x: -22, y: -12, width: 44, height: 24, rx: 3, fill: '#0b7a8e' })); s.appendChild(h('rect', { x: -4, y: -4, width: 18, height: 8, fill: '#222' })); for (let i = 0; i < 7; i++) s.appendChild(h('rect', { x: -18 + i * 5, y: -14, width: 2.5, height: 3, fill: '#d9b44a' })); }
      else if (type === 'btn') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('rect', { x: -10, y: -10, width: 20, height: 20, rx: 3, fill: '#2f3644' })); s.appendChild(h('circle', { r: 6, fill: '#e04545' })); }
      else if (type === 'ldr') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('circle', { r: 10, fill: '#e8d9a8', stroke: '#8a7a4a', 'stroke-width': 1.5 })); s.appendChild(h('path', { d: 'M-6 -3 L-3 3 L0 -3 L3 3 L6 -3', fill: 'none', stroke: '#8a5a2a', 'stroke-width': 1.5 })); }
      else if (type === 'ntc') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('circle', { r: 8, fill: '#2a5db0', stroke: '#16365a', 'stroke-width': 1.5 })); }
      else if (type === 'sonar') { s.appendChild(h('rect', { x: -20, y: -11, width: 40, height: 22, rx: 3, fill: '#2d7fb8' })); s.appendChild(h('circle', { cx: -8, cy: 2, r: 6, fill: '#cfd6df', stroke: '#5b6b80' })); s.appendChild(h('circle', { cx: 8, cy: 2, r: 6, fill: '#cfd6df', stroke: '#5b6b80' })); }
      else if (type === 'servo') { s.appendChild(h('rect', { x: -16, y: -9, width: 28, height: 18, rx: 2, fill: '#2b6cb0' })); s.appendChild(h('line', { x1: 2, y1: 0, x2: 20, y2: -9, stroke: '#ddd', 'stroke-width': 3, 'stroke-linecap': 'round' })); }
      else if (type === 'dht') { s.appendChild(h('rect', { x: -12, y: -13, width: 24, height: 26, rx: 2, fill: '#3b8fd0' })); for (let i = 0; i < 3; i++) s.appendChild(h('line', { x1: -7, y1: -7 + i * 6, x2: 7, y2: -7 + i * 6, stroke: '#16365a', 'stroke-width': 1.5 })); }
      else if (type === 'lcd') { s.appendChild(h('rect', { x: -21, y: -12, width: 42, height: 24, rx: 3, fill: '#2f7f4f' })); s.appendChild(h('rect', { x: -17, y: -8, width: 34, height: 14, fill: '#9be39b' })); }
      else if (type === 'buzz') { s.appendChild(h('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#9aa5b3', 'stroke-width': 3 })); s.appendChild(h('circle', { r: 11, fill: '#222' })); s.appendChild(h('circle', { r: 3, fill: '#777' })); }
      else if (type === 'sw') { s.appendChild(h('rect', { x: -20, y: 4, width: 40, height: 6, fill: '#4a5666' })); s.appendChild(h('line', { x1: -16, y1: 3, x2: 14, y2: -9, stroke: '#c0861a', 'stroke-width': 3, 'stroke-linecap': 'round' })); }
      else if (type === 'bread') { s.appendChild(h('rect', { x: -22, y: -13, width: 44, height: 26, rx: 3, fill: '#f4f1e8', stroke: '#a9a28e', 'stroke-width': 1.5 })); for (let i = 0; i < 6; i++) for (const y of [-7, -2, 4, 9]) s.appendChild(h('rect', { x: -18 + 7 * i, y: y - 1.5, width: 3, height: 3, fill: '#47453f' })); }
      else if (type === 'node') { [[-20, 0], [20, 0], [0, 13]].forEach(([x, y]) => s.appendChild(h('line', { x1: 0, y1: 0, x2: x, y2: y, stroke: '#1f6fd6', 'stroke-width': 3, 'stroke-linecap': 'round' }))); s.appendChild(h('circle', { r: 6, fill: '#1f6fd6', stroke: '#fff', 'stroke-width': 1.5 })); }
      else { const A = type.startsWith('amm'), c = A ? '#1b8fb8' : '#7a4fd1'; s.appendChild(h('rect', { x: -15, y: -13, width: 30, height: 26, rx: 4, fill: type.endsWith('A') ? '#f8f7f1' : '#b9d1a0', stroke: c, 'stroke-width': 2 })); s.appendChild(T(A ? 'A' : 'V', 0, 5, 14, c, 'middle', 700)); }
      return s;
    }
    const fmtF = v => v + ' Hz';
    const PARTS_C = ['전원', ['bat', '건전지'], ['acv', '교류전원'], ['solar', '태양전지'], '스위치', ['sw', '스위치 (단투)'], ['sw2', '스위치 (쌍투)'], ['node', '분기점 (선 정리)'],
      '값을 고른 뒤 놓기 (놓은 뒤에도 바꿀 수 있어요)', ['res', '저항'], ['pot', '가변저항'], ['bulb', '전구'], ['cap', '축전기'], ['coil', '코일'], ['xfmr', '변압기'], ['diode', '다이오드'], ['led', 'LED'],
      '계기', ['ammA', '전류계 (아날로그)'], ['ammD', '전류계 (디지털)'], ['vmA', '전압계 (아날로그)'], ['vmD', '전압계 (디지털)'],
      '교류 전용 계기 (실효값, 극성 없음)', ['ammA~', '교류 전류계 (아날로그)'], ['ammD~', '교류 전류계 (디지털)'], ['vmA~', '교류 전압계 (아날로그)'], ['vmD~', '교류 전압계 (디지털)']];
    const PARTS_A = ['아두이노 · 센서 · 출력', ['uno', '아두이노 보드'], ['bread', '브레드보드'], ['btn', '푸시버튼'], ['ldr', '조도센서 (LDR)'], ['ntc', '온도센서 (서미스터)'], ['sonar', '초음파센서'], ['servo', '서보모터'], ['buzz', '부저'], ['dht', '온습도센서 (DHT)'], ['lcd', 'LCD 16×2 (I2C)'],
      '값을 고른 뒤 놓기 (놓은 뒤에도 바꿀 수 있어요)', ['res', '저항'], ['pot', '가변저항'], ['vcap', '가변 콘덴서'], ['led', 'LED'], ['cap', '축전기'], ['diode', '다이오드'],
      '전원 · 스위치 · 배선', ['node', '분기점 (선 정리)'], ['solar', '태양전지'], ['bat', '건전지'], ['sw', '스위치 (단투)'],
      '계기', ['ammD', '전류계 (디지털)'], ['vmD', '전압계 (디지털)']];
    const ITEMS = AM ? PARTS_A : PARTS_C;
    const OPTS = { res: [E_NOMINAL, fmtOhm, 100], pot: [POT_R, fmtOhm, 470], bulb: [[0, 1, 2], i => BULBS[i].n, 0], cap: [CAP_UF, fmtC, 100], coil: [COIL_MH, fmtL, 100], led: [[0, 1, 2, 3], i => LEDS[i].n, 0], acv: [FREQS, fmtF, 50] };
    const itemsBox = $('fl-items');
    const fillOpts = (sel, list, fmt, cur) => { const L = list.indexOf(cur) < 0 && cur ? list.concat([cur]).sort((a, b) => a - b) : list; sel.innerHTML = L.map(n => `<option value="${n}"${n === cur ? ' selected' : ''}>${fmt(n)}</option>`).join(''); };
    ITEMS.forEach(it => {
      if (typeof it === 'string') { itemsBox.appendChild(Object.assign(document.createElement('div'), { className: 'fl-sep', textContent: it })); return; }
      const [key, label] = it, acM = key.endsWith('~'), type = acM ? key.slice(0, -1) : key;
      const d = document.createElement('div'); d.className = 'fl-item'; d.setAttribute('role', 'button'); d.title = label;
      let icon = itemIcon(type, 100), sel = null; const op = OPTS[type];
      d.appendChild(icon); d.appendChild(Object.assign(document.createElement('span'), { textContent: label }));
      if (op) {
        sel = document.createElement('select'); sel.title = '값 고르기'; fillOpts(sel, op[0], op[1], op[2]); d.appendChild(sel);
        sel.addEventListener('change', () => { if (type === 'res') { const n = itemIcon('res', +sel.value); d.replaceChild(n, icon); icon = n; } });
      }
      d.addEventListener('pointerdown', e => {
        if (e.target.tagName === 'SELECT') return;
        if (e.button !== undefined && e.button !== 0) return; e.preventDefault(); const e0 = e, val = sel ? +sel.value : null; let dragged = false;
        const ghost = d.cloneNode(true); ghost.style.cssText = 'position:fixed;pointer-events:none;opacity:.85;z-index:9999;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25);width:150px'; document.body.appendChild(ghost);
        const place = ev => { ghost.style.left = (ev.clientX - 75) + 'px'; ghost.style.top = (ev.clientY - 16) + 'px'; };
        place(e);
        track(ev => { if (moved(e0, ev) > 6) dragged = true; place(ev); }, ev => {
          ghost.remove(); const rr = $('fl-board').getBoundingClientRect();
          if (dragged) { if (ev.clientX >= rr.left && ev.clientX <= rr.right && ev.clientY >= rr.top && ev.clientY <= rr.bottom) { const pt = toBoard(ev); addPart(type, { nom: val, val, ac: acM }, pt.x, pt.y); } }
          else addPart(type, { nom: val, val, ac: acM });
        });
      });
      itemsBox.appendChild(d);
    });

    /* 놓은 부품의 값 바꾸기: 부품 옆에 뜨는 작은 편집 창 */
    const pop = document.createElement('div'); pop.className = 'fl-pop'; pop.hidden = true;
    $('fl-board').appendChild(pop);
    const nF = (key, unit, min, max, list, fmt) => ({ key, unit, min, max, list, fmt });
    const repl = (p, what) => ({ btn: '🔧 새 ' + what + '로 교체', show: !!p.blown, fn: () => { p.blown = false; } });
    const POPD = {
      node: p => [{ btn: '분기점 없애기', show: true, fn: () => removePart(p.id) }],
      xfmr: () => [nF('n1', '회 (1차 코일)', 10, 2000, [100, 200, 400, 800], v => v + ' 회'), nF('n2', '회 (2차 코일)', 10, 2000, [100, 200, 400, 800], v => v + ' 회'), { key: 'k', choice: [0.6, 0.9, 0.99], fmt: v => v >= 0.99 ? '철심 (결합 계수 0.99)' : v >= 0.9 ? '철심이 짧음 (결합 계수 0.9)' : '철심 없음 (결합 계수 0.6)' }],
      solar: () => [{ key: 'light', range: true, label: '빛 세기', min: 0, max: 1, step: 0.01 }],
      ldr: () => [{ key: 'lux', range: true, label: '밝기', min: 0, max: 1, step: 0.01 }],
      ntc: () => [{ key: 'temp', range: true, label: '온도', min: -10, max: 100, step: 1, fmt: v => v + ' °C' }],
      dht: () => [{ key: 'temp', range: true, label: '온도', min: 0, max: 50, step: 0.5, fmt: v => v + ' °C' }, { key: 'hum', range: true, label: '습도', min: 20, max: 95, step: 1, fmt: v => v + ' %' }],
      sonar: () => [{ key: 'dist', range: true, label: '물체까지', min: 2, max: 400, step: 1, fmt: v => v + ' cm' }],
      res: () => [nF('nom', 'Ω', 1, 1e6, E_NOMINAL, fmtOhm)], cap: () => [nF('c', 'µF', 1, 100000, CAP_UF, fmtC)], coil: () => [nF('l', 'mH', 1, 5000, COIL_MH, fmtL), { key: 'ideal', choice: [0, 1], fmt: v => v ? '이상적 코일 (권선 저항 0)' : '실제 코일 (권선 저항 10 Ω)' }],
      pot: () => [nF('nom', 'Ω', 10, 1e5, POT_R, fmtOhm), { key: 'pos', range: true, label: '손잡이' }],
      vcap: () => [{ key: 'pos', range: true, label: '조절 나사', fmt: v => cvPF({ pos: v }).toFixed(0) + ' pF' }],
      acv: () => [nF('amp', 'V(최대)', 0.5, 12, [3, 6, 9, 12], v => v + ' V'), nF('f', 'Hz', 1, 2000, FREQS, fmtF), { key: 'wave', choice: [0, 1, 2], fmt: v => ['사인파', '사각파', '삼각파'][v] }],
      bulb: p => [{ key: 'bt', choice: [0, 1, 2], fmt: i => BULBS[i].n }, repl(p, '전구')], led: p => [{ key: 'col', choice: [0, 1, 2, 3], fmt: i => LEDS[i].n }, repl(p, 'LED')], diode: p => [repl(p, '다이오드')]
    };
    function buildPop(p, fs) {
      pop.innerHTML = ''; const t = document.createElement('b'); t.textContent = p.name; pop.appendChild(t);
      fs.forEach(f => {
        if (f.btn) { if (!f.show) return; const b = document.createElement('button'); b.textContent = f.btn; b.addEventListener('click', () => { f.fn(); update(); }); pop.appendChild(b); return; }
        if (f.range) {
          const lb = document.createElement('span'); lb.textContent = f.label; const r = document.createElement('input'); r.type = 'range'; r.min = f.min !== undefined ? f.min : 0; r.max = f.max !== undefined ? f.max : 1; r.step = f.step || 0.01; r.className = 'fl-rng'; r.dataset.k = f.key; r.value = p[f.key];
          const pc = document.createElement('span'); pc.className = 'fl-pc'; const pct = v => f.fmt ? f.fmt(v) : Math.round(v * 100) + '%'; pc.textContent = pct(p[f.key]);
          r.addEventListener('input', () => { p[f.key] = +r.value; pc.textContent = pct(p[f.key]); update(); }); pop.append(lb, r, pc); return;
        }
        if (f.choice) { const se = document.createElement('select'); se.innerHTML = f.choice.map(c => `<option value="${c}"${c === p[f.key] ? ' selected' : ''}>${f.fmt(c)}</option>`).join(''); se.addEventListener('change', () => { p[f.key] = +se.value; update(); }); pop.appendChild(se); return; }
        const se = document.createElement('select'), inp = document.createElement('input'), u = document.createElement('span'); fillOpts(se, f.list, f.fmt, p[f.key]);
        inp.type = 'number'; inp.step = 'any'; inp.min = 0; inp.value = p[f.key]; u.textContent = f.unit;
        const ap = v => { if (!isFinite(v) || v <= 0) return; p[f.key] = Math.max(f.min, Math.min(f.max, v)); update(); };
        se.addEventListener('change', () => ap(+se.value)); inp.addEventListener('change', () => ap(+inp.value)); pop.append(se, inp, u);
      });
    }
    pop.addEventListener('pointerdown', e => e.stopPropagation());
    function updatePop() {
      const w = S.sel && S.sel.k === 'wire' && S.wires.find(v => v.id === S.sel.id);
      if (w && !S.schem) {      // 도선을 고르면: 색 바꾸기·분기점 추가·삭제
        const sig = 'w|' + w.id + '|' + w.c + '|' + Math.round(S.sel.x || 0);
        pop.hidden = false;
        if (pop._sig !== sig) {
          pop._sig = sig; pop.innerHTML = '';
          const btn = (label, fn, title, style) => { const b = document.createElement('button'); b.textContent = label; if (title) b.title = title; if (style) b.style.cssText = style; b.addEventListener('click', fn); pop.appendChild(b); };
          Object.keys(WCOL).forEach(c => btn(' ', () => { const n = netKeys(w.a); S.wires.forEach(v => { if (n.has(v.a)) v.c = c; }); update(); }, '이 줄의 색 바꾸기', `width:22px;height:22px;border-radius:50%;background:${WCOL[c]};border:2px solid ${w.c === c ? '#ffd400' : '#fff'}`));
          if (S.sel.x !== undefined) btn('● 분기점 추가', () => { const k = splitWire(w.id, S.sel); S.sel = { k: 'part', id: k.split('.')[0] }; update(); });
          btn('✕ 도선 삭제', delSel);
        }
        const el = wireEls[w.id], at = S.sel.x !== undefined ? S.sel : el ? el.getPointAtLength(el.getTotalLength() / 2) : null, sc = svg.clientWidth / BW;
        if (at) { pop.style.left = (at.x * sc) + 'px'; pop.style.top = ((at.y + 16) * sc) + 'px'; }
        return;
      }
      const p = S.sel && S.sel.k === 'part' && partById(S.sel.id), mk = p && POPD[p.type], fs = mk && mk(p);
      if (!fs || S.schem) { pop.hidden = true; pop._sig = ''; return; }
      const sig = p.id + '|' + JSON.stringify(fs.filter(f => !f.range && !f.btn).map(f => p[f.key])) + '|' + !!p.blown; pop.hidden = false;
      if (pop._sig !== sig) { pop._sig = sig; buildPop(p, fs); }
      else { const r = pop.querySelector('.fl-rng'); if (r && document.activeElement !== r) r.value = p[r.dataset.k || 'pos']; }
      const sc = svg.clientWidth / BW, vert = (p.rot || 0) % 180 !== 0, bb = bbOf(p);
      pop.style.left = (p.x * sc) + 'px'; pop.style.top = ((p.y + (vert ? bb[2] / 2 : bb[1] + bb[3]) + 8) * sc) + 'px';
    }

    /* 시간에 따른 변화(축전기·코일·교류) */
    const fmtT = t => t < 1 ? (t * 1000).toFixed(t < 0.01 ? 1 : 0) + ' ms' : t.toFixed(2) + ' s';
    let frameN = 0;
    function checkBlow() { let ch = false; S.parts.forEach(p => { const r = R && R.res[p.id]; if (r && r.blow && !p.blown) { p.blown = true; ch = true; } }); return ch; }
    function setDisp() {
      const ac = S.parts.some(p => p.type === 'acv' || p.type === 'uno');
      S.parts.forEach(p => { if (p.type === 'led' && R.res[p.id] && S.macc['L' + p.id]) R.res[p.id].Iavg = S.macc['L' + p.id].m; });
      S.parts.forEach(p => { if (!(isA(p) || isV(p))) return; const r = R.res[p.id], a = S.macc[p.id]; if (r) r.disp = p.acOnly ? (a ? Math.sqrt(Math.max(0, a.q)) : Math.abs(r.reading)) : (ac && a ? (p.mode === 'AC' ? Math.sqrt(Math.max(0, a.q)) : a.m) : r.reading); });
      if (ac) S.parts.forEach(p => { const a = p.type === 'res' && S.macc['P' + p.id]; if (a) R.res[p.id].P = a.m; });
    }
    function solveNow() {
      for (let k = 0; k < 2; k++) { R = hasDyn() ? analyze(S.parts, S.wires, S.dyn, 1e-6, false, S.t) : analyze(S.parts, S.wires, S.dyn, 0, false, S.t); if (!checkBlow()) break; }
      setDisp();
    }
    function resetSim() { S.dyn = {}; S.macc = {}; S.t = 0; S.lcRest = 0; S.hist = []; S.beLeft = 3; if (ARD.prog && ARD.run) ardStart(); solveNow(); record(); drawChart(); }
    function record() {
      const m = {}; S.parts.forEach(p => { const r = R && R.res[p.id]; if (isA(p) || isV(p)) m[p.id] = r ? r.reading : 0; else if (p.type === 'acv') { m[p.id] = r ? r.Vt : 0; m['I' + p.id] = r ? r.I : 0; } else if (p.type === 'res' || p.type === 'cap' || p.type === 'coil') { m['V' + p.id] = r ? r.V : 0; m['I' + p.id] = r ? r.I : 0; } else if (p.type === 'xfmr') { m['xv1' + p.id] = r ? r.V1 : 0; m['xi1' + p.id] = r ? r.I1 : 0; m['xv2' + p.id] = r ? r.V2 : 0; m['xi2' + p.id] = r ? r.I2 : 0; } });
      S.hist.push({ t: S.t, m }); if (S.hist.length > 40000) S.hist.splice(0, 8000);
    }
    function simStep(wall) {
      const acs = S.parts.filter(p => p.type === 'acv'); const rc = S.parts.some(p => p.type === 'cap' || p.type === 'vcap' || p.type === 'coil' || p.type === 'xfmr'); let dtmax = (ardOn() && !rc && !acs.length) ? 4e-4 : 2e-4;
      if (acs.length) dtmax = Math.min(dtmax, 1 / (Math.max(...acs.map(p => p.f)) * 100));
      let adv = wall * S.speed; if (adv <= 0) return;
      const lc = !acs.length && S.parts.some(p => p.type === 'coil') && S.parts.some(p => p.type === 'cap' || p.type === 'vcap');
      let n = Math.ceil(adv / dtmax);
      if (lc) {
        adv += S.lcRest || 0;
        n = Math.floor(adv / dtmax);
        S.lcRest = adv - n * dtmax;
        if (!n) return;
        // 고배속에서 한 프레임의 계산량이 커져도 적분 간격은 유지한다.
        n = Math.min(n, 1000);
        adv = n * dtmax;
      } else if (n > 150) { n = 150; if (acs.length) adv = n * dtmax; }
      const dt = adv / n, tauM = Math.max(0.05, 5 / (acs.length ? Math.min(...acs.map(p => p.f)) : 1e9)), al = 1 - Math.exp(-dt / tauM), meters = S.parts.filter(p => isA(p) || isV(p));
      for (let i = 0; i < n; i++) {
        S.t += dt; ardAdvance(dt); const m = (S.beLeft > 0 || (!acs.length && !lc)) ? 'be' : 'tr'; if (S.beLeft > 0) S.beLeft--;
        R = analyze(S.parts, S.wires, S.dyn, dt, true, S.t, { m });
        S.parts.forEach(p => { if (p.type === 'res') { const r = R.res[p.id], a = S.macc['P' + p.id] || (S.macc['P' + p.id] = { m: r.P }); a.m += al * (r.P - a.m); } });
        meters.forEach(p => { const x = R.res[p.id].reading, a = S.macc[p.id] || (S.macc[p.id] = { m: x, q: x * x }); a.m += al * (x - a.m); a.q += al * (x * x - a.q); });
        S.parts.forEach(p => { if (p.type === 'led') { const x = R.res[p.id] ? R.res[p.id].I : 0, a = S.macc['L' + p.id] || (S.macc['L' + p.id] = { m: x }); a.m += (1 - Math.exp(-dt / 0.03)) * (x - a.m); } });
        checkBlow(); record();
      }
      ardPost(adv); setDisp(); msgs = diagMsgs(); schedule(); if (frameN++ % 3 === 0) drawChart();
    }
    function drawChart() {
      drawPhase(); drawXf();
      const box = $('fl-chart'), src = S.parts.filter(p => p.type === 'acv'), vs = S.parts.filter(isV), as = S.parts.filter(isA);
      if (!hasDyn() || !(src.length + vs.length + as.length) || S.hist.length < 2) { box.innerHTML = ''; return; }
      const tEnd = Math.max(S.t, 1e-3), fA = src.length ? Math.min(...src.map(p => p.f)) : 0, TA = fA ? 1 / fA : 0;   // 교류전원이 있으면 주기 T
      let span = S.win > 0 ? S.win : tEnd, t0 = S.win > 0 ? Math.max(0, tEnd - S.win) : 0;
      if (S.win < 0 && TA) { span = -S.win * TA; t0 = Math.max(0, (Math.floor(tEnd * fA + 1e-9) - (-S.win)) * TA); }   // 전원이 0을 지나는 순간부터 그린다(스코프의 트리거처럼 그림이 멈춰 보인다)
      let lo = 0, hi = S.hist.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (S.hist[mid].t < t0) lo = mid + 1; else hi = mid; }
      const seg = S.win < 0 && TA ? S.hist.slice(lo).filter(sm => sm.t <= t0 + span + 1e-12) : S.hist.slice(lo); if (seg.length < 2) { box.innerHTML = ''; return; }
      const stp = Math.max(1, Math.floor(seg.length / 1200)), pts = seg.filter((_, i) => i % stp === 0);
      const groups = [[src.concat(vs), 1, 'V'], [as, 1000, 'mA']].filter(g => g[0].length);
      const W = 900, H = 160, pl = 58, pr = 12, pt = 12, pb = 26, COL = ['#7a4fd1', '#1b8fb8', '#d64545', '#1e8f4e', '#e08a00'];
      let out = '';
      groups.forEach(([list, sc, unit]) => {
        let ylo = 0, yhi = 0; pts.forEach(sm => list.forEach(p => { const v = (sm.m[p.id] || 0) * sc; ylo = Math.min(ylo, v); yhi = Math.max(yhi, v); }));
        if (yhi - ylo < 1e-9) yhi = ylo + 1; const pad = (yhi - ylo) * 0.1; yhi += pad; if (ylo < 0) ylo -= pad;
        const X = t => pl + (W - pl - pr) * (t - t0) / span, Y = v => pt + (H - pt - pb) * (1 - (v - ylo) / (yhi - ylo));
        let g = `<rect width="${W}" height="${H}" fill="#fff"/>`;
        if (S.win < 0 && TA) {   // 주기 T마다 시각 눈금, T/4마다 보조선(위상 0°·90°·180°·270°)
          for (let k = 0; k <= -S.win * 4; k++) { const tt = t0 + TA * k / 4, q = k % 4; g += `<line x1="${X(tt)}" x2="${X(tt)}" y1="${pt}" y2="${H - pb}" stroke="${q ? '#f0f3f8' : '#d3dbe6'}"${q ? ' stroke-dasharray="3 3"' : ''}/>`; if (q === 0) g += `<text x="${X(tt)}" y="${H - 8}" font-size="12" text-anchor="${k === 0 ? 'start' : 'middle'}" fill="#5b6877">${fmtT(tt)}</text>`; }
          g += `<text x="${W - pr - 4}" y="${pt + 12}" font-size="12" text-anchor="end" fill="#5b6877">주기 T = ${fmtT(TA)} (${fA} Hz) · 점선 = T/4</text>`;
        } else for (let k = 0; k <= 4; k++) { const tt = t0 + span * k / 4; g +=`<line x1="${X(tt)}" x2="${X(tt)}" y1="${pt}" y2="${H - pb}" stroke="#eef2f7"/><text x="${X(tt)}" y="${H - 8}" font-size="12" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}" fill="#5b6877">${fmtT(tt)}</text>`; }
        [ylo, (ylo + yhi) / 2, yhi].forEach(v => { g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e1e7ef"/><text x="${pl - 6}" y="${Y(v) + 4}" font-size="12" text-anchor="end" fill="#5b6877">${v.toFixed(Math.abs(yhi) < 10 ? 2 : 0)}</text>`; });
        g += `<line x1="${pl}" x2="${pl}" y1="${pt}" y2="${H - pb}" stroke="#8a96a6"/><line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#8a96a6"/><text x="12" y="${pt + 10}" font-size="12" fill="#5b6877">${unit}</text>`;
        let k = 0; list.forEach(p => { const isSrc = p.type === 'acv', c = isSrc ? '#444' : COL[k++ % COL.length]; g += `<polyline fill="none" stroke="${c}" stroke-width="${isSrc ? 1.8 : 2.4}"${isSrc ? ' stroke-dasharray="6 4"' : ''} points="${pts.map(sm => X(sm.t).toFixed(1) + ',' + Y((sm.m[p.id] || 0) * sc).toFixed(1)).join(' ')}"/>`; });
        let lx = pl + 10;
        let kk = 0; list.forEach(p => { const isSrc = p.type === 'acv', c = isSrc ? '#444' : COL[kk++ % COL.length]; g += `<text x="${lx}" y="${pt + 12}" font-size="13" font-weight="700" fill="${c}">${isSrc ? '┅' : '━'} ${p.name}</text>`; lx += 20 + p.name.length * 12; });
        out += `<svg viewBox="0 0 ${W} ${H}" class="fl-ch">${g}</svg>`;
      });
      box.innerHTML = out;
    }
    /* ---------- 교류 위상 분석 ----------
       기록(S.hist)에서 전원 진동수 성분을 푸리에 투영으로 뽑아 소자마다 전압·전류의 진폭과 위상을 구한다.
       x(t) ≈ Re[X·e^{jωt}] 로 놓고 X = (2/Tw)∫x e^{-jωt}dt. 위상차 φ = arg(I) − arg(V) (+이면 전류가 앞선다). 한 소자의 V·I는 같은 a→b 방향이라 도선을 거꾸로 이어도 φ는 같다. */
    const ph = { sig: '', sel: '', mode: 't', rot: true, cur: [] };
    const KIND = { res: '저항', cap: '축전기', coil: '코일' };
    const normDeg = d => { d = ((d + 180) % 360 + 360) % 360 - 180; return d === -180 ? 180 : d; };
    function phasors(keys, f, tA, tB) {
      const h = S.hist, w = 2 * Math.PI * f, acc = keys.map(() => [0, 0]);
      let lo = 0, hi = h.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (h[mid].t < tA) lo = mid + 1; else hi = mid; }
      for (let i = lo; i < h.length && h[i].t <= tB; i++) {
        const t = h[i].t, dt = (i + 1 < h.length && h[i + 1].t <= tB ? h[i + 1].t : tB) - t, c = Math.cos(w * t) * dt, s = Math.sin(w * t) * dt;
        keys.forEach((k, j) => { const x = h[i].m[k] || 0; acc[j][0] += x * c; acc[j][1] += x * s; });
      }
      return acc.map(([c, s]) => { const re = 2 * c / (tB - tA), im = -2 * s / (tB - tA); return { re, im, a: Math.hypot(re, im), ang: Math.atan2(im, re) }; });
    }
    function phaseData() {
      const src = S.parts.find(p => p.type === 'acv'), els = S.parts.filter(p => p.type === 'res' || p.type === 'cap' || p.type === 'coil');
      if (!src || src.wave || !els.length || !hasDyn() || S.hist.length < 4 || S.parts.some(p => p.type === 'diode' || p.type === 'led' || p.type === 'bulb' || p.type === 'uno')) return null;   // 선형 회로(R·L·C)만: 다이오드·전구가 있으면 전류가 사인파가 아니라 위상이 뜻이 없다
      const f = src.f, T = 1 / f, tB = Math.floor(S.t * f + 1e-9) * T, tA = tB - 2 * T;
      if (tA < 0 || S.hist[0].t > tA) return null;
      const keys = [src.id, 'I' + src.id]; els.forEach(p => { keys.push('V' + p.id, 'I' + p.id); });
      const P = phasors(keys, f, tA, tB), w = 2 * Math.PI * f, D = { src, f, T, tA, tB, w, settled: S.t >= 6 * T };
      D.vs = P[0]; D.is = P[1]; D.phi = normDeg((D.is.ang - D.vs.ang) * 180 / Math.PI);
      D.rows = els.map((p, j) => {
        const v = P[2 + 2 * j], i = P[3 + 2 * j], phi = normDeg((i.ang - v.ang) * 180 / Math.PI);
        let X, th, phT;
        if (p.type === 'res') { th = resActual(p); phT = 0; X = th; }
        else if (p.type === 'cap') { th = 1 / (w * p.c * 1e-6); phT = 90; }
        else { const xl = w * p.l * 1e-3; th = Math.hypot(xl, coilR(p)); phT = -Math.atan2(xl, coilR(p)) * 180 / Math.PI; }
        return { p, v, i, phi, phT, th, X: i.a > 1e-9 ? v.a / i.a : Infinity, sig: Math.sign(i.re * D.is.re + i.im * D.is.im) || 1 };
      });
      D.series = D.is.a > 1e-9 && D.rows.every(r => Math.abs(r.i.a - D.is.a) < 0.03 * D.is.a);
      if (D.series) {   // 이론: 직렬 합성 임피던스 Z (전원 내부 저항 포함, 계기 저항은 무시)
        let zr = 0, zi = 0; D.rows.forEach(r => { const p = r.p; if (p.type === 'res') zr += resActual(p); else if (p.type === 'coil') { zr += coilR(p); zi += w * p.l * 1e-3; } else zi -= 1 / (w * p.c * 1e-6); });
        D.Z = Math.hypot(zr, zi); D.phT = -Math.atan2(zi, zr) * 180 / Math.PI;
      }
      return D;
    }
    const phTxt = (phi, T) => Math.abs(phi) < 3 ? '동위상 (전압과 전류가 같은 순간에 최대·0)' : (phi > 0 ? `전류가 전압보다 ${phi.toFixed(0)}° 앞서요 (${fmtT(Math.abs(phi) / 360 * T)} 먼저 최대)` : `전류가 전압보다 ${(-phi).toFixed(0)}° 뒤져요 (${fmtT(Math.abs(phi) / 360 * T)} 늦게 최대)`);
    const ARR = (x1, y1, x2, y2, c, w = 2.6, dash = '') => { const a = Math.atan2(y2 - y1, x2 - x1), L = 9; return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/><path d="M${x2.toFixed(1)} ${y2.toFixed(1)} l${(-L * Math.cos(a - 0.4)).toFixed(1)} ${(-L * Math.sin(a - 0.4)).toFixed(1)} M${x2.toFixed(1)} ${y2.toFixed(1)} l${(-L * Math.cos(a + 0.4)).toFixed(1)} ${(-L * Math.sin(a + 0.4)).toFixed(1)}" stroke="${c}" stroke-width="${w}" fill="none"/>`; };
    function phaseOverlay(D, V, I, Vk, Ik, name) {   // 선택한 소자의 전압·전류를 크기로 나눠(±1) 겹쳐 그린다
      const W = 900, H = 190, pl = 40, pr = 12, pt = 24, pb = 26, X = t => pl + (W - pl - pr) * (t - D.tA) / (2 * D.T), Y = v => pt + (H - pt - pb) * (1 - (v + 1.15) / 2.3);
      const seg = S.hist.filter(sm => sm.t >= D.tA && sm.t <= D.tB), stp = Math.max(1, Math.floor(seg.length / 700)), pts = seg.filter((_, i) => i % stp === 0);
      let g = `<rect width="${W}" height="${H}" fill="#fff"/>`;
      for (let k = 0; k <= 8; k++) { const t = D.tA + D.T * k / 4, q = k % 4; g += `<line x1="${X(t)}" x2="${X(t)}" y1="${pt}" y2="${H - pb}" stroke="${q ? '#f0f3f8' : '#d3dbe6'}"${q ? ' stroke-dasharray="3 3"' : ''}/><text x="${X(t)}" y="${H - 8}" font-size="12" text-anchor="${k === 0 ? 'start' : k === 8 ? 'end' : 'middle'}" fill="#5b6877">${k * 90}°</text>`; }
      g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#8a96a6"/><text x="${pl - 6}" y="${Y(1) + 4}" font-size="12" text-anchor="end" fill="#5b6877">+1</text><text x="${pl - 6}" y="${Y(-1) + 4}" font-size="12" text-anchor="end" fill="#5b6877">−1</text>`;
      const tr = (key, a, c, wd) => `<polyline fill="none" stroke="${c}" stroke-width="${wd}" points="${pts.map(sm => X(sm.t).toFixed(1) + ',' + Y((sm.m[key] || 0) / (a || 1)).toFixed(1)).join(' ')}"/>`;
      g += tr(Vk, V.a, '#d64545', 2.6) + tr(Ik, I.a, '#1b8fb8', 2.6);
      const pk = (ph0, from) => { let t = (-ph0 / D.w) + Math.ceil((from - (-ph0 / D.w)) * D.f - 1e-9) / D.f; return t; }, tv = pk(V.ang, D.tA), ti = pk(I.ang, D.tA);   // 처음 나타나는 (+) 최댓값의 시각
      g += `<line x1="${X(tv)}" x2="${X(tv)}" y1="${pt - 4}" y2="${H - pb}" stroke="#d64545" stroke-dasharray="5 4"/><line x1="${X(ti)}" x2="${X(ti)}" y1="${pt - 4}" y2="${H - pb}" stroke="#1b8fb8" stroke-dasharray="5 4"/>`;
      const phi = normDeg((I.ang - V.ang) * 180 / Math.PI);
      if (Math.abs(phi) >= 3) { const d = ti - tv, x1 = X(tv), x2 = X(ti), mid = (x1 + x2) / 2; g += ARR(x1, pt + 2, x2, pt + 2, '#444', 1.6) + `<text x="${Math.max(pl + 4, Math.min(W - pr - 4, mid)) }" y="${pt - 8}" font-size="13" font-weight="700" text-anchor="middle" fill="#333">${fmtT(Math.abs(phi) / 360 * D.T)} = ${Math.abs(phi).toFixed(0)}°</text>`; }
      if (ph.cur.length) {
        ph.cur.forEach(o => { g += `<line x1="${X(D.tA + o)}" x2="${X(D.tA + o)}" y1="${pt}" y2="${H - pb}" stroke="#222" stroke-width="1.6"/>`; });
        if (ph.cur.length === 2) { const dt = Math.abs(ph.cur[1] - ph.cur[0]), x1 = X(D.tA + Math.min(...ph.cur)), x2 = X(D.tA + Math.max(...ph.cur)); g += ARR(x1, H - pb - 14, x2, H - pb - 14, '#222', 1.6) + `<text x="${(x1 + x2) / 2}" y="${H - pb - 20}" font-size="13" font-weight="700" text-anchor="middle" fill="#111">Δt = ${fmtT(dt)} → ${(dt / D.T * 360).toFixed(0)}° (1/Δt = ${dt > 1e-9 ? (1 / dt).toFixed(0) : '-'} Hz)</text>`; }
        else g += `<text x="${W - pr - 4}" y="${H - pb - 6}" font-size="12" text-anchor="end" fill="#5b6877">두 번째 지점을 눌러 보세요</text>`;
      }
      let lx = pl + 8; [['#d64545', `${name} 전압 (최대 ${V.a.toFixed(2)} V)`], ['#1b8fb8', `${name} 전류 (최대 ${(I.a * 1000).toFixed(1)} mA)`]].forEach(([c, t]) => { g += `<text x="${lx}" y="14" font-size="13" font-weight="700" fill="${c}">━ ${t}</text>`; lx += 250; });
      return `<svg viewBox="0 0 ${W} ${H}" class="fl-ch">${g}</svg>`;
    }
    function phaseXY(D, V, I, Vk, Ik, name) {   // 전압을 가로, 전류를 세로로 놓으면 위상차가 타원 모양으로 나타난다
      const W = 900, H = 300, cx = W / 2, cy = H / 2, R = 120, seg = S.hist.filter(sm => sm.t >= D.tA && sm.t <= D.tB), stp = Math.max(1, Math.floor(seg.length / 500)), pts = seg.filter((_, i) => i % stp === 0);
      const phi = normDeg((I.ang - V.ang) * 180 / Math.PI), sn = Math.abs(Math.sin(phi * Math.PI / 180));
      let g = `<rect width="${W}" height="${H}" fill="#fff"/><line x1="${cx - 150}" x2="${cx + 150}" y1="${cy}" y2="${cy}" stroke="#8a96a6"/><line x1="${cx}" x2="${cx}" y1="${cy - 135}" y2="${cy + 135}" stroke="#8a96a6"/>`;
      g += `<polyline fill="none" stroke="#7a4fd1" stroke-width="2.6" points="${pts.map(sm => (cx + R * (sm.m[Vk] || 0) / (V.a || 1)).toFixed(1) + ',' + (cy - R * (sm.m[Ik] || 0) / (I.a || 1)).toFixed(1)).join(' ')}"/>`;
      g += `<text x="${cx + 150}" y="${cy - 6}" text-anchor="end" font-size="13" fill="#d64545" font-weight="700">전압 →</text><text x="${cx + 6}" y="${cy - 124}" font-size="13" fill="#1b8fb8" font-weight="700">↑ 전류</text>`;
      g += `<text x="${cx + 190}" y="${cy - 30}" font-size="14" font-weight="700" fill="#333">${name}</text><text x="${cx + 190}" y="${cy - 8}" font-size="13" fill="#44505f">위상차 ${Math.abs(phi) < 3 ? '0° → 기울어진 직선' : Math.abs(Math.abs(phi) - 90) < 3 ? '90° → 바른 타원(축이 가로·세로)' : Math.abs(phi).toFixed(0) + '° → 기울어진 타원'}</text><text x="${cx + 190}" y="${cy + 14}" font-size="13" fill="#44505f">세로축과 만나는 높이 = sin φ = ${sn.toFixed(2)}</text><text x="${cx + 190}" y="${cy + 36}" font-size="13" fill="#44505f">${phi > 0 ? '전류가 앞서면 시계 반대 방향' : phi < 0 ? '전류가 뒤지면 시계 방향' : ''}</text>`;
      return `<svg viewBox="0 0 ${W} ${H}" class="fl-ch" style="max-height:300px">${g}</svg>`;
    }
    function phaseSweep(D) {   // 직렬 회로의 이론 곡선: 진동수에 따른 전류와 위상차(점은 지금 측정값)
      let Rs = R_AC, L = 0, C = 0, hasL = false, hasC = false;
      D.rows.forEach(r => { const q = r.p; if (q.type === 'res') Rs += resActual(q); else if (q.type === 'coil') { Rs += coilR(q); L += q.l * 1e-3; hasL = true; } else { C += 1 / (q.c * 1e-6); hasC = true; } });   // C는 1/C의 합(직렬)
      const Z = f => { const w = 2 * Math.PI * f, zi = (hasL ? w * L : 0) - (hasC ? C / w : 0); return [Math.hypot(Rs, zi), -Math.atan2(zi, Rs) * 180 / Math.PI]; };
      const fs = []; for (let i = 0; i <= 80; i++) fs.push(Math.pow(10, Math.log10(2) + i / 80 * (Math.log10(2000) - Math.log10(2))));
      const W = 900, H = 150, pl = 58, pr = 12, pt = 14, pb = 26, X = f => pl + (W - pl - pr) * (Math.log10(f) - Math.log10(2)) / (Math.log10(2000) - Math.log10(2));
      const Ia = fs.map(f => D.src.amp / Z(f)[0] / Math.SQRT2 * 1000), Imax = Math.max(...Ia) * 1.1, Ph = fs.map(f => Z(f)[1]);
      const f0 = hasL && hasC ? 1 / (2 * Math.PI * Math.sqrt(L / C)) : 0, mk = (arr, lo, hi, col) => `<polyline fill="none" stroke="${col}" stroke-width="2.4" points="${fs.map((f, i) => X(f).toFixed(1) + ',' + (pt + (H - pt - pb) * (1 - (arr[i] - lo) / (hi - lo))).toFixed(1)).join(' ')}"/>`;
      const frame = (lo, hi, unit, ticks) => { let g = `<rect width="${W}" height="${H}" fill="#fff"/>`; [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].forEach(f => { g += `<line x1="${X(f)}" x2="${X(f)}" y1="${pt}" y2="${H - pb}" stroke="#eef2f7"/><text x="${X(f)}" y="${H - 8}" font-size="12" text-anchor="middle" fill="#5b6877">${f}</text>`; }); ticks.forEach(v => { const y = pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo)); g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="#e1e7ef"/><text x="${pl - 6}" y="${y + 4}" font-size="12" text-anchor="end" fill="#5b6877">${v}</text>`; }); g += `<text x="${pl - 8}" y="${H - 8}" font-size="12" text-anchor="end" fill="#5b6877">Hz</text><text x="6" y="${pt + 10}" font-size="12" fill="#5b6877">${unit}</text>`; if (f0 > 2 && f0 < 2000) g += `<line x1="${X(f0)}" x2="${X(f0)}" y1="${pt}" y2="${H - pb}" stroke="#d64545" stroke-dasharray="5 4"/><text x="${X(f0) + 4}" y="${pt + 12}" font-size="12" font-weight="700" fill="#d64545">공진 f₀ = ${f0.toFixed(0)} Hz</text>`; return g; };
      const dot = (y, lo, hi, col) => `<circle cx="${X(D.f)}" cy="${pt + (H - pt - pb) * (1 - (y - lo) / (hi - lo))}" r="6" fill="${col}" stroke="#fff" stroke-width="2"/>`;
      const g1 = frame(0, Imax, '전류 mA', [0, Math.round(Imax / 2), Math.round(Imax)]) + mk(Ia, 0, Imax, '#1b8fb8') + dot(D.is.a * 1000 / Math.SQRT2, 0, Imax, '#222');
      const g2 = frame(-90, 90, '위상차 °', [-90, 0, 90]) + mk(Ph, -90, 90, '#7a4fd1') + dot(D.phi, -90, 90, '#222');
      return `<div class="fl-phc"><b>진동수에 따른 이론 곡선</b> (직렬 회로, 점 = 지금 진동수 ${D.f} Hz): 위 = 전류의 실효값, 아래 = 전류−전압 위상차(+ 앞섬, − 뒤짐)</div><svg viewBox="0 0 ${W} ${H}" class="fl-ch">${g1}</svg><svg viewBox="0 0 ${W} ${H}" class="fl-ch">${g2}</svg>`;
    }
    function phasorDiagram(phi, V, I) {   // 전압을 기준(→)으로 전류 화살표가 몇 도 앞(반시계)·뒤(시계)에 있는지
      const cx = 140, cy = 100, LV = 110, LI = 80, a = phi * Math.PI / 180, th = ph.rot && ph.D ? ((S.t * ph.D.f) % 1) * 2 * Math.PI : 0, aV = th, aI = th + a;
      let g = `<rect width="300" height="200" fill="#fff"/><line x1="${cx}" y1="${cy}" x2="290" y2="${cy}" stroke="#e1e7ef"/><line x1="${cx}" y1="14" x2="${cx}" y2="186" stroke="#e1e7ef"/>`;
      if (ph.rot) { g += `<line x1="285" y1="14" x2="285" y2="186" stroke="#c9d2de"/>`; [[aV, LV, '#d64545'], [aI, LI, '#1b8fb8']].forEach(([an, L, c]) => { const y = cy - L * Math.sin(an); g += `<line x1="${cx + L * Math.cos(an)}" y1="${y}" x2="285" y2="${y}" stroke="${c}" stroke-dasharray="3 3" stroke-width="1"/><circle cx="285" cy="${y}" r="5" fill="${c}"/>`; }); }
      if (Math.abs(phi) >= 1) { const r = 36, x1 = cx + r * Math.cos(aV), y1 = cy - r * Math.sin(aV), x2 = cx + r * Math.cos(aI), y2 = cy - r * Math.sin(aI); g += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 ${phi > 0 ? 0 : 1} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#888" stroke-width="1.6"/><text x="${cx + 44}" y="${ph.rot ? 26 : cy + (phi > 0 ? -12 : 20)}" font-size="13" font-weight="700" fill="#444">φ=${Math.abs(phi).toFixed(0)}°</text>`; }
      g += ARR(cx, cy, cx + LI * Math.cos(aI), cy - LI * Math.sin(aI), '#1b8fb8') + ARR(cx, cy, cx + LV * Math.cos(aV), cy - LV * Math.sin(aV), '#d64545');
      g += `<text x="${cx + LV * Math.cos(aV) + 4}" y="${cy - LV * Math.sin(aV) + 16}" font-size="13" font-weight="700" fill="#d64545">전압 V</text><text x="${cx + LI * Math.cos(aI) + 6}" y="${cy - LI * Math.sin(aI) - 6}" font-size="13" font-weight="700" fill="#1b8fb8">전류 I</text>`;
      return `<svg viewBox="0 0 300 200" class="fl-ph-d">${g}</svg>`;
    }
    function seriesDiagram(D) {   // 직렬 회로: 전류를 기준(→)으로 R·L·C 전압을 이어 붙이면 전원 전압이 된다 (그림 크기에 맞게 자동 축소)
      const ref = D.is.ang, COLS = { res: '#1e8f4e', coil: '#e08a00', cap: '#7a4fd1' }, ORD = { res: 0, coil: 1, cap: 2 };
      let x = 0, y = 0; const segs = [...D.rows].sort((p, q) => ORD[p.p.type] - ORD[q.p.type]).map(r => {
        const a = Math.atan2(r.v.im, r.v.re) - ref + (r.sig < 0 ? Math.PI : 0), nx2 = x + r.v.a * Math.cos(a), ny2 = y + r.v.a * Math.sin(a), s = { x1: x, y1: y, x2: nx2, y2: ny2, c: COLS[r.p.type], t: r.p.name }; x = nx2; y = ny2; return s;
      });
      const as = Math.atan2(D.vs.im, D.vs.re) - ref, ex = D.vs.a * Math.cos(as), ey = D.vs.a * Math.sin(as), xs = [0, ex, ...segs.map(s => s.x2)], ys = [0, ey, ...segs.map(s => s.y2)];
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sc = Math.min(250 / Math.max(x1 - x0, 1e-9), 130 / Math.max(y1 - y0, 1e-9)), ox = 40 - Math.min(x0, 0) * sc, oy = 100 + (y1 + y0) / 2 * sc;
      const PX = v => ox + v * sc, PY = v => oy - v * sc;
      let g = `<rect width="360" height="200" fill="#fff"/><line x1="${PX(0)}" y1="${PY(0)}" x2="350" y2="${PY(0)}" stroke="#e1e7ef"/>`;
      segs.forEach(s => { g += ARR(PX(s.x1), PY(s.y1), PX(s.x2), PY(s.y2), s.c, 2.4) + `<text x="${(PX(s.x1) + PX(s.x2)) / 2 + 7}" y="${(PY(s.y1) + PY(s.y2)) / 2 + 4}" font-size="12" font-weight="700" fill="${s.c}">${s.t}</text>`; });
      g += ARR(PX(0), PY(0), PX(ex), PY(ey), '#222', 2.8, '6 4') + `<text x="${PX(ex) + 6}" y="${PY(ey) + 4}" font-size="13" font-weight="700" fill="#222">전원 V</text><text x="6" y="192" font-size="12" fill="#5b6877">기준: 전류 I(→)</text>`;
      return `<svg viewBox="0 0 360 200" class="fl-ph-d">${g}</svg>`;
    }
    function drawPhase() {
      const box = $('fl-phase'), D = phaseData();
      if (!D) { box.hidden = true; return; }
      const sig = D.src.id + '|' + D.rows.map(r => r.p.id).join(',');
      if (ph.sig !== sig) { ph.sig = sig; if (ph.sel && !D.rows.some(r => r.p.id === ph.sel)) ph.sel = ''; box.innerHTML = '<div class="fl-phh"><b>📐 위상차 분석</b> <span id="fl-phn"></span></div><div id="fl-pht"></div><div class="fl-phs"><label>그래프로 볼 대상 <select id="fl-phsel"></select></label> <label>그래프 모양 <select id="fl-phmode"><option value="t">시간 그래프 (전압·전류 겹침)</option><option value="xy">X–Y 그래프 (전압–전류 타원)</option></select></label> <label><input type="checkbox" id="fl-phrot" checked> 벡터 회전</label></div><div id="fl-phv"></div><div class="fl-phd"><div id="fl-php"></div><div id="fl-phq"></div></div><div id="fl-phf"></div><div id="fl-phw"></div>'; const se = $('fl-phsel'); se.innerHTML = '<option value="">전원 전체 (전압과 전류)</option>' + D.rows.map(r => `<option value="${r.p.id}">${r.p.name} (${KIND[r.p.type]})</option>`).join(''); se.value = ph.sel; se.addEventListener('change', () => { ph.sel = se.value; ph.cur = []; drawPhase(); });
        $('fl-phmode').value = ph.mode; $('fl-phmode').addEventListener('change', e => { ph.mode = e.target.value; drawPhase(); });
        $('fl-phrot').checked = ph.rot; $('fl-phrot').addEventListener('change', e => { ph.rot = e.target.checked; drawPhase(); });
        $('fl-phv').addEventListener('click', e => {   // 그래프를 눌러 커서를 놓는다(두 곳을 누르면 시간차·진동수·위상을 읽는다)
          const sv = $('fl-phv').querySelector('svg'); if (!sv || ph.mode !== 't' || !ph.D) return; const r = sv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width * 900, D = ph.D;
          const off = Math.max(0, Math.min(2 * D.T, (fx - 40) / (900 - 40 - 12) * 2 * D.T)); ph.cur = ph.cur.length >= 2 ? [off] : ph.cur.concat([off]); drawPhase();
        });
      }
      box.hidden = false;
      $('fl-phn').textContent = D.settled ? '— 정상 상태에서 최근 2주기를 분석한 값이에요.' : '— 아직 회로가 안정되는 중이에요(처음 몇 주기). 잠시 뒤 값이 고정돼요.';
      const rows = D.rows.map(r => {
        const th = r.p.type === 'res' ? fmtOhm(Math.round(r.th * 10) / 10) : r.th.toFixed(1) + ' Ω';
        return `<tr><td>${r.p.name}<br><small>${KIND[r.p.type]}</small></td><td>${(r.v.a / Math.SQRT2).toFixed(3)} V</td><td>${(r.i.a * 1000 / Math.SQRT2).toFixed(2)} mA</td><td>${r.X.toFixed(1)} Ω<br><small>이론 ${th}</small></td><td><b>${r.phi > 0 ? '+' : ''}${r.phi.toFixed(0)}°</b><br><small>이론 ${r.phT > 0 ? '+' : ''}${r.phT.toFixed(0)}°</small></td><td>${phTxt(r.phi, D.T)}</td></tr>`;
      }).join('');
      const Vr = D.vs.a / Math.SQRT2, Ir = D.is.a / Math.SQRT2, cs = Math.cos(D.phi * Math.PI / 180);
      const srow = `<tr class="fl-phsrc"><td>${D.src.name}<br><small>전원 전체</small></td><td>${Vr.toFixed(3)} V</td><td>${(Ir * 1000).toFixed(2)} mA</td><td>${Ir > 1e-9 ? (Vr / Ir).toFixed(1) + ' Ω' : '-'}<br><small>${D.series ? '합성 임피던스 Z, 이론 ' + D.Z.toFixed(1) + ' Ω' : '(직렬이 아니면 이론값 생략)'}</small></td><td><b>${D.phi > 0 ? '+' : ''}${D.phi.toFixed(0)}°</b><br><small>${D.series ? '이론 ' + (D.phT > 0 ? '+' : '') + D.phT.toFixed(0) + '°' : ''}</small></td><td>${phTxt(D.phi, D.T)}<br><small>역률 cosφ = ${cs.toFixed(2)}, 평균 전력 P = V·I·cosφ = ${(Vr * Ir * cs * 1000).toFixed(1)} mW</small></td></tr>`;
      $('fl-pht').innerHTML = `<table class="fl-pht"><tr><th>대상</th><th>전압 (실효)</th><th>전류 (실효)</th><th>V/I</th><th>위상차 φ (전류−전압)</th><th>해석</th></tr>${rows}${srow}</table>`;
      const sel = D.rows.find(r => r.p.id === ph.sel);
      const V = sel ? sel.v : D.vs, I = sel ? sel.i : D.is, nm = sel ? sel.p.name : '전원', phi = sel ? sel.phi : D.phi;
      ph.D = D; const vk = sel ? 'V' + sel.p.id : D.src.id, ik = sel ? 'I' + sel.p.id : 'I' + D.src.id;
      $('fl-phv').innerHTML = ph.mode === 'xy' ? phaseXY(D, V, I, vk, ik, nm) : phaseOverlay(D, V, I, vk, ik, nm) + '<div class="fl-phc">그래프를 두 번 누르면 두 지점의 시간차(Δt)·위상·진동수를 재어 줘요.</div>';
      $('fl-phf').innerHTML = D.series ? phaseSweep(D) : '';
      $('fl-php').innerHTML = phasorDiagram(phi, V, I) + `<div class="fl-phc">${nm}: 전압(빨강)을 기준 화살표로 두고 전류(파랑)가 ${Math.abs(phi) < 3 ? '같은 방향' : phi > 0 ? '반시계 방향(앞)' : '시계 방향(뒤)'}에 있어요.</div>`;
      $('fl-phq').innerHTML = D.series ? seriesDiagram(D) + '<div class="fl-phc">직렬 회로의 전압 벡터: 저항(초록)·코일(주황)·축전기(보라)의 전압을 이어 붙인 합이 전원 전압(점선)이에요.</div>' : '<div class="fl-phc">직렬 회로(전류가 모두 같은 회로)에서는 R·L·C 전압을 더하는 벡터도가 여기에 나와요.</div>';
      if (!$('fl-phw').firstChild) $('fl-phw').innerHTML = '<details><summary>❓ 왜 위상차가 생길까? (저항·코일·축전기)</summary><ul><li>저항: v = iR 이라 전압과 전류가 동위상이에요(동시에 최대·0).</li><li>코일: v = L·Δi/Δt. 전류가 0이어서 막 바뀌기 시작하는 순간 전압이 최대가 돼요. 그래서 전류는 전압보다 T/4(90°) 뒤져요. 코일이 전류의 변화를 방해하기 때문이에요. 유도 리액턴스 XL = 2πfL 은 진동수에 비례해요.</li><li>이 실험실의 코일은 권선 저항 10 Ω이 있어서 위상차가 이상적인 코일(90°)보다 조금 작게 나와요.</li><li>축전기: i = C·Δv/Δt. 전압이 0을 지나는 순간 전압이 가장 빨리 변해서 전류가 최대가 돼요. 그래서 전류는 전압보다 T/4(90°) 앞서요. 용량 리액턴스 XC = 1/(2πfC) 는 진동수에 반비례해요.</li><li>직렬 RLC: 임피던스 Z = √(R² + (XL − XC)²), tanφ = (XL − XC)/R (전압이 전류보다 앞서는 각). XL = XC 인 공진 진동수 f₀ = 1/(2π√(LC)) 에서 위상차가 0이고 전류가 가장 커요.</li></ul></details>';
    }
    function drawXf() {   // 변압기: 1차·2차 전압·전류·전력과 권선 수 비를 비교한다
      const box = $('fl-xf'), src = S.parts.find(q => q.type === 'acv'), XS = S.parts.filter(q => q.type === 'xfmr');
      if (!src || src.wave || !XS.length || S.hist.length < 4) { box.hidden = true; return; }
      const f = src.f, T = 1 / f, tB = Math.floor(S.t * f + 1e-9) * T, tA = tB - 2 * T;
      if (tA < 0 || S.hist[0].t > tA) { box.hidden = true; return; }
      let html = `<div class="fl-phh"><b>🔌 변압기 분석</b> <span>${S.t >= 6 * T ? '— 정상 상태에서 최근 2주기를 분석한 값이에요.' : '— 아직 회로가 안정되는 중이에요(처음 몇 주기). 잠시 뒤 값이 고정돼요.'}</span></div>`;
      XS.forEach(q => {
        const X = xfP(q), [v1, i1, v2, i2] = phasors(['xv1' + q.id, 'xi1' + q.id, 'xv2' + q.id, 'xi2' + q.id], f, tA, tB);
        const P1 = v1.a * i1.a / 2 * Math.cos(i1.ang - v1.ang), P2 = -v2.a * i2.a / 2 * Math.cos(i2.ang - v2.ang), rN = X.n2 / X.n1, dp = normDeg((v2.ang - v1.ang) * 180 / Math.PI), noLoad = i2.a < 1e-4;
        const ms = a => (a * 1000 / Math.SQRT2).toFixed(2) + ' mA', ew = x => (x * 1000).toFixed(1) + ' mW';
        html += `<table class="fl-pht"><tr><th>${q.name}</th><th>1차 코일 (권선 ${X.n1}회)</th><th>2차 코일 (권선 ${X.n2}회)</th><th>비교</th></tr>
<tr><td>전압 (실효)</td><td>${(v1.a / Math.SQRT2).toFixed(3)} V</td><td>${(v2.a / Math.SQRT2).toFixed(3)} V</td><td>V₂/V₁ = ${(v1.a > 1e-9 ? v2.a / v1.a : 0).toFixed(2)} (권선 수 비 N₂/N₁ = ${rN.toFixed(2)})</td></tr>
<tr><td>전류 (실효)</td><td>${ms(i1.a)}</td><td>${ms(i2.a)}</td><td>${noLoad ? '2차 코일에 부하가 없어요: 2차 전류는 0이고 1차에는 작은 여자 전류만 흘러요.' : 'I₁/I₂ = ' + (i2.a > 1e-9 ? (i1.a / i2.a).toFixed(2) : '-') + ' (이상적인 변압기: N₂/N₁ = ' + rN.toFixed(2) + ')'}</td></tr>
<tr><td>평균 전력</td><td>${ew(P1)} (입력)</td><td>${ew(P2)} (출력)</td><td>${P1 > 1e-9 && !noLoad ? '효율 = P₂/P₁ = ' + (100 * P2 / P1).toFixed(0) + ' %' : '-'}</td></tr>
<tr><td>전압의 위상</td><td colspan="3">${Math.abs(dp) < 90 ? '2차 전압은 1차 전압과 같은 위상이에요(점 찍힌 단자 기준).' : '2차 전압은 1차 전압과 반대 위상이에요(점 찍힌 단자 기준).'}</td></tr></table>`;
        const W = 900, H = 170, pl = 52, pr = 12, pt = 22, pb = 26, seg = S.hist.filter(sm => sm.t >= tA && sm.t <= tB), stp = Math.max(1, Math.floor(seg.length / 700)), pts = seg.filter((_, i) => i % stp === 0), ym = Math.max(v1.a, v2.a, 1e-6) * 1.12, XX = t => pl + (W - pl - pr) * (t - tA) / (2 * T), YY = v => pt + (H - pt - pb) * (1 - (v + ym) / (2 * ym));
        let g = `<rect width="${W}" height="${H}" fill="#fff"/>`;
        for (let k = 0; k <= 8; k++) { const t = tA + T * k / 4; g += `<line x1="${XX(t)}" x2="${XX(t)}" y1="${pt}" y2="${H - pb}" stroke="${k % 4 ? '#f0f3f8' : '#d3dbe6'}"/><text x="${XX(t)}" y="${H - 8}" font-size="12" text-anchor="${k === 0 ? 'start' : k === 8 ? 'end' : 'middle'}" fill="#5b6877">${k * 90}°</text>`; }
        g += `<line x1="${pl}" x2="${W - pr}" y1="${YY(0)}" y2="${YY(0)}" stroke="#8a96a6"/><text x="${pl - 6}" y="${YY(ym) + 12}" font-size="12" text-anchor="end" fill="#5b6877">${ym.toFixed(1)} V</text><text x="${pl - 6}" y="${YY(-ym) - 2}" font-size="12" text-anchor="end" fill="#5b6877">−${ym.toFixed(1)}</text>`;
        [['xv1', '#d64545'], ['xv2', '#1b8fb8']].forEach(([k, c]) => { g += `<polyline fill="none" stroke="${c}" stroke-width="2.6" points="${pts.map(sm => XX(sm.t).toFixed(1) + ',' + YY(sm.m[k + q.id] || 0).toFixed(1)).join(' ')}"/>`; });
        g += `<text x="${pl + 8}" y="14" font-size="13" font-weight="700" fill="#d64545">━ 1차 전압 (최대 ${v1.a.toFixed(2)} V)</text><text x="${pl + 280}" y="14" font-size="13" font-weight="700" fill="#1b8fb8">━ 2차 전압 (최대 ${v2.a.toFixed(2)} V)</text>`;
        html += `<svg viewBox="0 0 ${W} ${H}" class="fl-ch">${g}</svg>`;
      });
      html += '<div class="fl-phc">이상적인 변압기에서는 V₂/V₁ = N₂/N₁, I₁/I₂ = N₂/N₁, P₁ = P₂예요. 이 변압기는 권선 저항과 자속 누설(결합 계수 k)이 있어서 조금씩 달라요. 변압기를 눌러 권선 수와 철심(결합 계수)을 바꿔 보세요.</div>';
      if (box._h !== html) { box._h = html; box.innerHTML = html; } box.hidden = false;
    }
    $('fl-run').addEventListener('click', () => { S.run = !S.run; schedule(); });
    $('fl-reset').addEventListener('click', () => { resetSim(); update(); });
    $('fl-speed').addEventListener('change', e => { S.speed = +e.target.value; });
    $('fl-win').addEventListener('change', e => { S.win = +e.target.value; drawChart(); });

    /* 막대 단추와 기록 */
    function delSel() { if (!S.sel) return; if (S.sel.k === 'part') removePart(S.sel.id); else { S.wires = S.wires.filter(w => w.id !== S.sel.id); S.sel = null; update(); } }
    $('fl-del').addEventListener('click', delSel);
    function rotSel() { const p = S.sel && S.sel.k === 'part' && partById(S.sel.id); if (!p || S.schem || p.type === 'bread') return; p.rot = ((p.rot || 0) + 90) % 360; update(); }
    $('fl-rot').addEventListener('click', rotSel);
    $('fl-schem').addEventListener('click', () => {
      if (!S.schem && S.parts.some(p => NEWTYPES.has(p.type))) { msgs = diagMsgs(); msgs.push(['info', '아두이노·센서·태양전지·변압기가 들어간 회로는 교과서 모양 회로도로 자동 정리하지 않아요. 보드에서 도선을 확인하세요.']); $('fl-msgs').innerHTML = msgs.map(m => `<div class="fl-msg ${m[0]}">${m[1]}</div>`).join(''); return; }
      S.schem = !S.schem; S.pending = null; schedule();
    });
    $('fl-clear').addEventListener('click', () => { if (!S.parts.length || confirm('보드의 부품과 도선을 모두 지울까요?')) { S.parts = []; S.wires = []; S.sel = null; S.pending = null; S.cnt = { R: 0, A: 0, V: 0, B: 0 }; needles = {}; S.dyn = {}; S.t = 0; S.lcRest = 0; S.hist = []; update(); } });
    $('fl-hide').addEventListener('change', e => { S.hideVal = e.target.checked; save(); schedule(); });
    $('fl-theory').addEventListener('change', e => { S.theory = e.target.checked; schedule(); });
    /* 측정 기록표: 읽은 값, (교사용) 이론값과 오차 */
    function parseVal(row) {
      const m = String(row.val || '').replace(',', '.').match(/^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(mA|A|mV|V)?\s*$/i); if (!m) return null;
      const u = (m[2] || row.du || row.u || '').toLowerCase();
      if (!Number.isFinite(+m[1]) || (row.u && !u.endsWith(row.u.toLowerCase()))) return null;
      return +m[1] * (u === 'ma' || u === 'mv' ? 1e-3 : 1);
    }
    const thTxt = r => r.th == null ? '-' : (r.u === 'A' ? (r.th * 1000).toFixed(2) + ' mA' : r.th.toFixed(3) + ' V');
    function errTxt(r) { const m = parseVal(r); if (r.th == null || m == null || Math.abs(r.th) < 1e-9) return '-'; return (Math.abs(Math.abs(m) - Math.abs(r.th)) / Math.abs(r.th) * 100).toFixed(1) + ' %'; }
    function renderRec() {
      const rt = $('fl-rec'), sig = S.rows.length + '|' + S.theory; if (rt._sig === sig) return; rt._sig = sig;
      rt.innerHTML = '<tr><th>#</th><th>무엇을 쟀나요?</th><th>읽은 값</th>' + (S.theory ? '<th>이론값</th><th>오차</th>' : '') + '</tr>' +
        (S.rows.length ? S.rows.map((r, i) => `<tr><td>${i + 1}</td><td><input type="text" data-r="${i}" data-f="label" value="${esc(r.label)}" placeholder="예: R₁ 양단"></td><td><input type="text" data-r="${i}" data-f="val" value="${esc(r.val)}" placeholder="예: 2.0 V, 0.06 A"></td>${S.theory ? `<td>${thTxt(r)}</td><td class="errc">${errTxt(r)}</td>` : ''}</tr>`).join('') : '<tr><td colspan="5">아직 기록이 없어요</td></tr>');
      rt.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
        const r = S.rows[+inp.dataset.r]; r[inp.dataset.f] = inp.value; save();
        const e = inp.closest('tr').querySelector('.errc'); if (e) e.textContent = errTxt(r);
      }));
    }
    $('fl-addrow').addEventListener('click', () => {
      const ms = S.parts.filter(p => isA(p) || isV(p)), th = hasDyn() ? null : analyze(S.parts, S.wires, S.dyn, 0, false, S.t, { ideal: true });
      if (!ms.length) S.rows.push({ label: '', val: '', th: null, u: '' });
      else ms.forEach(p => {
        const r = R && R.res[p.id], A = isA(p);
        S.rows.push({ label: p.name + (A ? ' 전류' : ' 전압'), val: (!isAnalog(p) && r) ? fmtDigital(p, rd(r)) : '', th: th ? Math.abs(th.res[p.id].reading) : null, u: A ? 'A' : 'V', du: A ? (rangeOf(p) < 1 ? 'mA' : 'A') : 'V' });
      });
      $('fl-rec')._sig = ''; save(); schedule();
    });
    $('fl-clrrows').addEventListener('click', () => { S.rows = []; $('fl-rec')._sig = ''; save(); schedule(); });
    const flash = (b, t0, t1) => { b.textContent = t1; setTimeout(() => { b.textContent = t0; }, 1400); };
    const shareURL = () => location.href.split('#')[0] + '#lab=' + encCircuit();
    $('fl-copy').addEventListener('click', () => {
      const t = '[회로] ' + shareURL() + '\n#\t무엇을 쟀나요\t읽은 값' + (S.theory ? '\t이론값\t오차' : '') + '\n' + S.rows.map((r, i) => (i + 1) + '\t' + r.label + '\t' + r.val + (S.theory ? '\t' + thTxt(r) + '\t' + errTxt(r) : '')).join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => flash($('fl-copy'), '📋 보고서 복사', '복사됨 ✓'), () => { });
    });
    $('fl-link').addEventListener('click', () => { if (navigator.clipboard) navigator.clipboard.writeText(shareURL()).then(() => flash($('fl-link'), '🔗 회로 링크 복사', '복사됨 ✓'), () => { }); });
    $('fl-load').addEventListener('click', () => {
      const t = prompt('복사해 둔 회로 링크(또는 코드)를 붙여넣으세요'); if (!t) return;
      const m = t.match(/(?:free|lab)=([A-Za-z0-9_-]+)/), code = m ? m[1] : t.trim();
      try { loadCircuit(decCircuit(code)); } catch (e) { alert('회로를 읽지 못했어요. 링크가 잘렸는지 확인하세요.'); }
    });
    /* 회로 저장·공유: 부품과 도선을 압축해 링크 뒤(#free=…)에 담는다 */
    const encCircuit = () => btoa(unescape(encodeURIComponent(JSON.stringify({ v: 3, p: S.parts.map(p => Object.assign({}, p, { pins: undefined, _a: undefined, _mini: undefined, snd: undefined, down: undefined })), w: S.wires, k: S.sketch })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const decCircuit = c => JSON.parse(decodeURIComponent(escape(atob(c.replace(/-/g, '+').replace(/_/g, '/')))));
    const CNTKEY = { xfmr: 'X', res: 'R', cap: 'C', coil: 'L', bat: 'B', acv: 'N', bulb: 'G', pot: 'P', diode: 'D', led: 'E', solar: 'S', ammA: 'A', ammD: 'A', vmA: 'V', vmD: 'V' };
    function loadCircuit(o) {
      if (!o || !Array.isArray(o.p) || !Array.isArray(o.w)) throw new Error('bad');
      if (!AM && hasArd(o.p)) { location.href = ARDPAGE + location.search + '#lab=' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return; }
      $('fl-tip').hidden = true;
      const ok = p => p && typeof p.id === 'string' && /^p\d+$/.test(p.id) && (TERMS[p.type] || p.type.startsWith('amm') || p.type.startsWith('vm')) && isFinite(p.x) && isFinite(p.y);
      S.parts = o.p.filter(ok); if (!(o.v >= 3)) relayout(S.parts); S.parts.forEach(p => { if (p.type === 'uno') { if (!BOARDS[p.board] || p.board === 'uno') delete p.board; S.board = p.board || 'uno'; } }); ARD.run = null; ARD.prog = null; ARD.servo = {}; S.sketch = typeof o.k === 'string' ? o.k.slice(0, 20000) : ''; S.parts.forEach(p => { delete p.down; if (p.type === 'uno') p.pins = {}; }); syncEd(); const keys = new Set(); S.parts.forEach(p => termsOf(p) && Object.keys(termsOf(p)).forEach(t => keys.add(p.id + '.' + t)));
      S.wires = o.w.filter(w => w && keys.has(w.a) && keys.has(w.b)).map((w, i) => ({ id: w.id || 'w' + i, a: w.a, b: w.b, c: WCOL[w.c] ? w.c : 'blue' }));
      S.nid = 1 + Math.max(0, ...S.parts.map(p => +p.id.slice(1)), ...S.wires.map(w => +String(w.id).slice(1) || 0)); S.cnt = { R: 0, A: 0, V: 0, B: 0 };
      S.parts.forEach(p => { const k = CNTKEY[p.type], m = /(\d+)$/.exec(p.name || ''); if (k && m) S.cnt[k] = Math.max(S.cnt[k] || 0, +m[1]); });
      if (S.parts.some(q => q.type === 'acv')) { if (S.win === 0) S.win = -3; if (S.speed > 0.1) S.speed = 0.1; }
      S.sel = null; S.pending = null; needles = {}; S.run = true; resetSim(); update();
    }
    document.addEventListener('keydown', e => { if (host.hidden) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return; if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(); } else if (e.key === 'r' || e.key === 'R') rotSel(); });

    /* 예시 회로: [키, 종류, x, y, 속성], 도선은 ['키.단자', '키.단자'] */
    const EX = {
      series: { parts: [['b', 'bat', 130, 380], ['s', 'sw', 340, 110, { closed: true }], ['r1', 'res', 560, 110, { nom: 100, tol: 0.02 }], ['r2', 'res', 450, 240, { nom: 200, tol: -0.03 }], ['a', 'ammD', 760, 330, { range: 1 }], ['v', 'vmA', 430, 420, { range: 1 }]],
        wires: [['b.+', 's.a'], ['s.b', 'r1.a'], ['r1.b', 'r2.a'], ['r2.b', 'a.+'], ['a.-', 'b.-'], ['v.+', 'r2.a'], ['v.-', 'r2.b']] },
      parallel: { parts: [['b', 'bat', 130, 380, { cells: 3 }], ['s', 'sw', 340, 110, { closed: true }], ['r1', 'res', 560, 110, { nom: 100, tol: 0.02 }], ['r2', 'res', 560, 250, { nom: 200, tol: -0.03 }], ['a', 'ammD', 760, 330, { range: 1 }], ['v', 'vmA', 330, 420, { range: 1 }]],
        wires: [['b.+', 's.a'], ['s.b', 'a.+'], ['a.-', 'r1.a'], ['a.-', 'r2.a'], ['r1.b', 'b.-'], ['r2.b', 'b.-'], ['v.+', 'r1.a'], ['v.-', 'r1.b']] },
      pot: { parts: [['b', 'bat', 130, 380], ['s', 'sw', 340, 110, { closed: true }], ['p', 'pot', 560, 230, { nom: 1000, pos: 0.3 }], ['v', 'vmD', 780, 380, { range: 1 }]],
        wires: [['b.+', 's.a'], ['s.b', 'p.a'], ['p.b', 'b.-'], ['p.w', 'v.+'], ['v.-', 'b.-']] },
      'bulbs-series': { parts: [['b', 'bat', 130, 380, { cells: 2 }], ['s', 'sw', 340, 110, { closed: true }], ['x1', 'bulb', 580, 110], ['x2', 'bulb', 580, 270]],
        wires: [['b.+', 's.a'], ['s.b', 'x1.a'], ['x1.b', 'x2.a'], ['x2.b', 'b.-']] },
      'bulbs-parallel': { parts: [['b', 'bat', 130, 380, { cells: 2 }], ['s', 'sw', 340, 110, { closed: true }], ['x1', 'bulb', 580, 170], ['x2', 'bulb', 580, 330]],
        wires: [['b.+', 's.a'], ['s.b', 'x1.a'], ['s.b', 'x2.a'], ['x1.b', 'b.-'], ['x2.b', 'b.-']] },
      led: { parts: [['b', 'bat', 130, 380], ['s', 'sw', 340, 110, { closed: true }], ['r', 'res', 560, 110, { nom: 200, tol: 0.02 }], ['d', 'led', 760, 240, { col: 0 }], ['a', 'ammD', 600, 380, { range: 0 }]],
        wires: [['b.+', 's.a'], ['s.b', 'r.a'], ['r.b', 'd.a'], ['d.k', 'a.+'], ['a.-', 'b.-']] },
      twoway: { parts: [['b', 'bat', 130, 380, { cells: 2 }], ['s1', 'sw2', 330, 150], ['s2', 'sw2', 640, 150, { rot: 180 }], ['x', 'bulb', 780, 330]],
        wires: [['b.+', 's1.c'], ['s1.t1', 's2.t1'], ['s1.t2', 's2.t2'], ['s2.c', 'x.b'], ['x.a', 'b.-']] },
      rc: { speed: 1, parts: [['b', 'bat', 130, 380], ['s', 'sw', 340, 110], ['r1', 'res', 560, 110, { nom: 100, tol: 0.02 }], ['a', 'ammD', 760, 330, { range: 1 }], ['c', 'cap', 560, 260, { c: 1000 }], ['v', 'vmD', 330, 420, { range: 1 }]],
        wires: [['b.+', 's.a'], ['s.b', 'r1.a'], ['r1.b', 'a.+'], ['a.-', 'c.a'], ['c.b', 'b.-'], ['v.+', 'c.a'], ['v.-', 'c.b']] },
      rl: { speed: 0.1, parts: [['b', 'bat', 130, 380], ['s', 'sw', 340, 110], ['r1', 'res', 560, 110, { nom: 100, tol: 0.02 }], ['a', 'ammD', 760, 330, { range: 1 }], ['c', 'coil', 560, 260, { l: 1000 }], ['v', 'vmD', 330, 420, { range: 1 }]],
        wires: [['b.+', 's.a'], ['s.b', 'r1.a'], ['r1.b', 'a.+'], ['a.-', 'c.a'], ['c.b', 'b.-'], ['v.+', 'c.a'], ['v.-', 'c.b']] },
      'ac-rc': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['r', 'res', 450, 110, { nom: 100, tol: 0.02 }], ['c', 'cap', 700, 250, { c: 100 }], ['v1', 'vmD', 380, 420, { range: 1, mode: 'AC', acOnly: true, name: 'V~1' }], ['v2', 'vmD', 640, 420, { range: 1, mode: 'AC', acOnly: true, name: 'V~2' }]],
        wires: [['s.+', 'r.a'], ['r.b', 'c.a'], ['c.b', 's.-'], ['v1.+', 'r.a'], ['v1.-', 'r.b'], ['v2.+', 'c.a'], ['v2.-', 'c.b']] },
      'ac-rlc': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 3, f: 50 }], ['r', 'res', 330, 110, { nom: 10, tol: 0 }], ['l', 'coil', 530, 110, { l: 100 }], ['a', 'ammD', 780, 250, { range: 1, mode: 'AC', acOnly: true, name: 'A~1' }], ['c', 'cap', 600, 330, { c: 100 }]],
        wires: [['s.+', 'r.a'], ['r.b', 'l.a'], ['l.b', 'a.+'], ['a.-', 'c.a'], ['c.b', 's.-']] },
      rectifier: { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['d', 'diode', 400, 110], ['r', 'res', 640, 250, { nom: 100, tol: 0.02 }], ['v', 'vmD', 420, 420, { range: 1, mode: 'DC' }]],
        wires: [['s.+', 'd.a'], ['d.k', 'r.a'], ['r.b', 's.-'], ['v.+', 'r.a'], ['v.-', 'r.b']] },
      mixed: { parts: [['b', 'bat', 130, 380], ['s', 'sw', 320, 110, { closed: true }], ['r1', 'res', 540, 110, { nom: 100, tol: 0.02 }], ['r2', 'res', 800, 170, { nom: 200, tol: -0.02 }], ['r3', 'res', 800, 320, { nom: 200, tol: 0.03 }], ['a', 'ammD', 560, 350, { range: 1 }], ['v', 'vmD', 1030, 450, { range: 1 }]],
        wires: [['b.+', 's.a'], ['s.b', 'r1.a'], ['r1.b', 'r2.a'], ['r1.b', 'r3.a'], ['r2.b', 'a.+'], ['r3.b', 'a.+'], ['a.-', 'b.-'], ['v.+', 'r2.a'], ['v.-', 'r2.b']] },
      ohm: { parts: [['b', 'bat', 130, 420], ['p', 'pot', 360, 180, { nom: 47, pos: 0.5 }], ['r', 'res', 650, 180, { nom: 200, tol: 0.02 }], ['a', 'ammD', 920, 330, { range: 1 }], ['v', 'vmD', 640, 430, { range: 1 }]],
        wires: [['b.-', 'p.a'], ['p.b', 'b.+'], ['p.w', 'r.a'], ['r.b', 'a.+'], ['a.-', 'b.-'], ['v.+', 'r.a'], ['v.-', 'r.b']] },
      internal: { parts: [['b', 'bat', 170, 400, { cells: 2 }], ['s1', 'sw', 430, 130], ['x1', 'bulb', 700, 130], ['s2', 'sw', 430, 300], ['x2', 'bulb', 700, 300], ['v', 'vmD', 450, 480, { range: 0 }]],
        wires: [['b.+', 's1.a'], ['s1.b', 'x1.a'], ['x1.b', 'b.-'], ['b.+', 's2.a'], ['s2.b', 'x2.a'], ['x2.b', 'b.-'], ['v.+', 'b.+'], ['v.-', 'b.-']] },
      wheatstone: { parts: [['b', 'bat', 110, 360], ['s', 'sw', 270, 110, { closed: true }], ['r1', 'res', 500, 110, { nom: 100, tol: 0 }], ['r2', 'res', 850, 110, { nom: 200, tol: 0 }], ['a', 'ammD', 680, 310, { range: 0 }], ['r3', 'res', 500, 560, { nom: 100, tol: 0 }], ['p', 'pot', 850, 560, { nom: 470, pos: 0.2 }]],
        wires: [['b.+', 's.a'], ['s.b', 'r1.a'], ['s.b', 'r3.a'], ['r1.b', 'r2.a'], ['r3.b', 'p.a'], ['r2.b', 'b.-'], ['p.w', 'b.-'], ['a.+', 'r1.b'], ['a.-', 'r3.b']] },
      kirchhoff: { parts: [['b1', 'bat', 150, 180, { cells: 4 }], ['b2', 'bat', 150, 520, { cells: 2 }], ['r1', 'res', 430, 120, { nom: 100, tol: 0 }], ['r2', 'res', 430, 570, { nom: 200, tol: 0 }], ['a1', 'ammD', 690, 160, { range: 1 }], ['a2', 'ammD', 690, 530, { range: 1 }], ['r3', 'res', 930, 340, { nom: 150, tol: 0, rot: 90 }], ['v', 'vmD', 1080, 520, { range: 1 }]],
        wires: [['b1.+', 'r1.a'], ['r1.b', 'a1.+'], ['a1.-', 'r3.a'], ['b2.+', 'r2.a'], ['r2.b', 'a2.+'], ['a2.-', 'r3.a'], ['r3.b', 'b1.-'], ['r3.b', 'b2.-'], ['v.+', 'r3.a'], ['v.-', 'r3.b']] },
      'led-vf': { parts: [['b', 'bat', 130, 420], ['p', 'pot', 340, 180, { nom: 47, pos: 0.7 }], ['r', 'res', 590, 180, { nom: 100, tol: 0 }], ['d', 'led', 850, 180, { col: 0 }], ['a', 'ammD', 960, 420, { range: 1 }], ['v', 'vmD', 620, 430, { range: 1 }]],
        wires: [['b.-', 'p.a'], ['p.b', 'b.+'], ['p.w', 'r.a'], ['r.b', 'd.a'], ['d.k', 'a.+'], ['a.-', 'b.-'], ['v.+', 'd.a'], ['v.-', 'd.k']] },
      'cap-led': { parts: [['b', 'bat', 140, 420], ['s', 'sw2', 400, 150], ['c', 'cap', 400, 380, { c: 4700 }], ['r', 'res', 660, 220, { nom: 1000, tol: 0 }], ['d', 'led', 920, 220, { col: 0 }], ['v', 'vmD', 680, 450, { range: 1 }]],
        wires: [['b.+', 's.t1'], ['s.c', 'c.a'], ['c.b', 'b.-'], ['s.t2', 'r.a'], ['r.b', 'd.a'], ['d.k', 'b.-'], ['v.+', 'c.a'], ['v.-', 'c.b']] },
      lc: { speed: 0.1, win: 1, parts: [['b', 'bat', 140, 420], ['s', 'sw2', 400, 150], ['c', 'cap', 400, 380, { c: 100 }], ['l', 'coil', 760, 250, { l: 1000 }], ['v', 'vmD', 720, 450, { range: 1 }]],
        wires: [['b.+', 's.t1'], ['s.c', 'c.a'], ['c.b', 'b.-'], ['s.t2', 'l.a'], ['l.b', 'b.-'], ['v.+', 'c.a'], ['v.-', 'c.b']] },
      'ac-r': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['r', 'res', 450, 110, { nom: 100, tol: 0 }], ['a', 'ammD', 760, 250, { range: 1, mode: 'AC', acOnly: true, name: 'A~1' }]],
        wires: [['s.+', 'r.a'], ['r.b', 'a.+'], ['a.-', 's.-']] },
      'ac-c': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['c', 'cap', 450, 110, { c: 100 }], ['a', 'ammD', 760, 250, { range: 1, mode: 'AC', acOnly: true, name: 'A~1' }]],
        wires: [['s.+', 'c.a'], ['c.b', 'a.+'], ['a.-', 's.-']] },
      'ac-l': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['l', 'coil', 450, 110, { l: 1000 }], ['a', 'ammD', 760, 250, { range: 0, mode: 'AC', acOnly: true, name: 'A~1' }]],
        wires: [['s.+', 'l.a'], ['l.b', 'a.+'], ['a.-', 's.-']] },
      'xf-down': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['t', 'xfmr', 450, 200, { n1: 200, n2: 100, k: 0.99 }], ['r', 'res', 800, 200, { nom: 100, tol: 0 }], ['v1', 'vmD', 330, 450, { range: 1, mode: 'AC', acOnly: true, name: 'V~1' }], ['v2', 'vmD', 740, 450, { range: 1, mode: 'AC', acOnly: true, name: 'V~2' }]],
        wires: [['s.+', 't.a1'], ['t.b1', 's.-'], ['t.a2', 'r.a'], ['r.b', 't.b2'], ['v1.+', 't.a1'], ['v1.-', 't.b1'], ['v2.+', 't.a2'], ['v2.-', 't.b2']] },
      'xf-up': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['t', 'xfmr', 450, 200, { n1: 100, n2: 200, k: 0.99 }], ['r', 'res', 800, 200, { nom: 1000, tol: 0 }], ['v1', 'vmD', 330, 450, { range: 1, mode: 'AC', acOnly: true, name: 'V~1' }], ['v2', 'vmD', 740, 450, { range: 1, mode: 'AC', acOnly: true, name: 'V~2' }]],
        wires: [['s.+', 't.a1'], ['t.b1', 's.-'], ['t.a2', 'r.a'], ['r.b', 't.b2'], ['v1.+', 't.a1'], ['v1.-', 't.b1'], ['v2.+', 't.a2'], ['v2.-', 't.b2']] },
      'xf-open': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['t', 'xfmr', 450, 200, { n1: 200, n2: 100, k: 0.99 }], ['v1', 'vmD', 330, 450, { range: 1, mode: 'AC', acOnly: true, name: 'V~1' }], ['v2', 'vmD', 740, 450, { range: 1, mode: 'AC', acOnly: true, name: 'V~2' }]],
        wires: [['s.+', 't.a1'], ['t.b1', 's.-'], ['v1.+', 't.a1'], ['v1.-', 't.b1'], ['v2.+', 't.a2'], ['v2.-', 't.b2']] },
      'ac-l0': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['l', 'coil', 450, 110, { l: 100, ideal: 1 }], ['a', 'ammD', 760, 250, { range: 1, mode: 'AC', acOnly: true, name: 'A~1' }]],
        wires: [['s.+', 'l.a'], ['l.b', 'a.+'], ['a.-', 's.-']] },
      'ac-par': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['r', 'res', 450, 90, { nom: 100, tol: 0 }], ['l', 'coil', 450, 230, { l: 500, ideal: 1 }], ['c', 'cap', 450, 370, { c: 100 }]],
        wires: [['s.+', 'r.a'], ['s.+', 'l.a'], ['s.+', 'c.a'], ['r.b', 's.-'], ['l.b', 's.-'], ['c.b', 's.-']] },
      'ac-rl': { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['r', 'res', 450, 110, { nom: 100, tol: 0.02 }], ['l', 'coil', 700, 250, { l: 500 }], ['v1', 'vmD', 380, 420, { range: 1, mode: 'AC', acOnly: true, name: 'V~1' }], ['v2', 'vmD', 640, 420, { range: 1, mode: 'AC', acOnly: true, name: 'V~2' }]],
        wires: [['s.+', 'r.a'], ['r.b', 'l.a'], ['l.b', 's.-'], ['v1.+', 'r.a'], ['v1.-', 'r.b'], ['v2.+', 'l.a'], ['v2.-', 'l.b']] },
      'led-ac': { speed: 1, win: -2, parts: [['s', 'acv', 160, 380, { amp: 6, f: 2 }], ['r', 'res', 430, 130, { nom: 200, tol: 0 }], ['d1', 'led', 720, 180, { col: 0 }], ['d2', 'led', 720, 360, { col: 2, rot: 180 }], ['v', 'vmD', 440, 450, { range: 1 }]],
        wires: [['s.+', 'r.a'], ['r.b', 'd1.a'], ['r.b', 'd2.k'], ['d1.k', 's.-'], ['d2.a', 's.-'], ['v.+', 's.+'], ['v.-', 's.-']] },
      smooth: { speed: 0.1, win: -10, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['d', 'diode', 340, 110], ['sw', 'sw', 600, 110], ['c', 'cap', 860, 230, { c: 100 }], ['r', 'res', 500, 300, { nom: 1000, tol: 0 }], ['v', 'vmD', 720, 450, { range: 1, mode: 'DC' }]],
        wires: [['s.+', 'd.a'], ['d.k', 'sw.a'], ['sw.b', 'c.a'], ['d.k', 'r.a'], ['r.b', 's.-'], ['c.b', 's.-'], ['v.+', 'r.a'], ['v.-', 'r.b']] },
      bridge: { speed: 0.1, win: -3, parts: [['s', 'acv', 130, 380, { amp: 6, f: 50 }], ['d1', 'diode', 420, 130], ['d2', 'diode', 700, 130, { rot: 180 }], ['d3', 'diode', 420, 300, { rot: 180 }], ['d4', 'diode', 700, 300], ['r', 'res', 560, 480, { nom: 200, tol: 0 }], ['v', 'vmD', 900, 470, { range: 1, mode: 'DC' }]],
        wires: [['s.+', 'd1.a'], ['s.+', 'd3.k'], ['s.-', 'd2.a'], ['s.-', 'd4.k'], ['d1.k', 'd2.k'], ['d3.a', 'd4.a'], ['d1.k', 'r.a'], ['d3.a', 'r.b'], ['v.+', 'r.a'], ['v.-', 'r.b']] },
      'solar-iv': { parts: [['s', 'solar', 170, 360], ['p', 'pot', 540, 190, { nom: 470, pos: 0.4 }], ['a', 'ammD', 860, 330, { range: 0 }], ['v', 'vmD', 450, 470, { range: 0 }]],
        wires: [['s.+', 'p.a'], ['p.w', 'a.+'], ['a.-', 's.-'], ['v.+', 's.+'], ['v.-', 's.-']] }
    };

    const CIRCUIT_GROUPS = [
      ['저항의 연결', [['series', '저항 직렬연결', '두 저항의 전압을 각각 재어 합이 전지 전압과 같은지 비교해요.'], ['parallel', '저항 병렬연결', '전류계를 각 가지로 옮겨 전류의 합을 확인해요.'], ['mixed', '직렬·병렬 혼합연결', '전압계를 R1에도 옮겨 대어 보고, 전체 저항을 계산해 전류계 값과 비교해요.'], ['pot', '가변저항으로 전압 나누기', '손잡이를 움직이며 가운데 단자의 전압이 어떻게 변하는지 봐요.']]],
      ['법칙과 측정', [['ohm', '옴의 법칙', '가변저항 손잡이를 5번 바꾸며 전압과 전류를 기록하고 V/I를 구해요.'], ['internal', '전지의 내부 저항', '스위치를 하나씩 닫을 때 전지의 단자 전압이 왜 내려가는지 생각해요.'], ['wheatstone', '휘트스톤 브리지', '가변저항을 조절해 가운데 전류계가 0이 되게 한 뒤 저항의 비를 비교해요.'], ['kirchhoff', '전지 두 개와 키르히호프 법칙', '두 전류계의 값과 R3의 전류(V ÷ 150 Ω)를 비교하고, A2가 음(−)으로 나오는 까닭도 생각해요.']]],
      ['전구·LED·스위치', [['bulbs-series', '전구 직렬연결', '전구 하나의 밝기를 병렬연결 예제와 비교해요.'], ['bulbs-parallel', '전구 병렬연결', '전구 하나를 지워도 다른 전구가 켜져 있는지 봐요.'], ['led', 'LED와 보호 저항', '저항 값을 바꾸며 LED 전류를 봐요. 저항을 빼면 어떻게 될까요?'], ['led-vf', 'LED가 켜지기 시작하는 전압', '손잡이를 천천히 올려 전류가 흐르기 시작하는 전압을 찾고, LED 색을 바꿔 비교해요.'], ['twoway', '계단 스위치(쌍투 2개)', '두 스위치를 번갈아 눌러 전구가 켜지는 조합을 표로 만들어요.']]],
      ['축전기와 코일', [['rc', 'RC 충전', '스위치를 닫고 전압이 서서히 오르는 그래프를 봐요.'], ['cap-led', '축전기에 저장한 에너지로 LED 켜기', '충전한 뒤 쌍투 스위치를 눌러 바꾸면 LED가 서서히 어두워져요.'], ['rl', 'RL 전류 증가', '스위치를 닫을 때 전류가 바로 커지지 않는 모습을 봐요.'], ['lc', '축전기와 코일의 전기 진동', '충전한 뒤 쌍투 스위치를 눌러 바꾸고 전압이 진동하며 줄어드는 것을 봐요.']]],
      ['교류와 정류', [['ac-r', '교류 저항만 (동위상)', '아래 「위상차 분석」에서 전압(빨강)과 전류(파랑)가 같은 순간에 최대가 되는지 봐요.'], ['ac-c', '교류 축전기만 (전류가 앞서요)', '전압이 0을 지날 때 전류가 최대인지, 전류가 몇 도 앞서는지 봐요. 진동수를 바꾸면 전류의 크기는 어떻게 될까요?'], ['ac-l', '교류 코일만 (전류가 뒤져요)', '전류가 전압보다 몇 도 뒤지는지 봐요. 코일의 권선 저항 때문에 90°보다 조금 작아요. 진동수를 올리면 전류는 어떻게 될까요?'], ['ac-l0', '이상적인 코일 (정확히 90°)', '권선 저항이 0인 이상적인 코일로 바꾸면 위상차가 90°에 가까워져요. 코일을 눌러 "실제 코일"로 바꿔 비교해 봐요.'], ['ac-par', '병렬 RLC (전류의 위상)', '표에서 R·L·C 각 가지의 전류 위상을 비교해요. 코일 전류와 축전기 전류의 위상은 서로 어떤 관계일까요?'], ['ac-rc', '교류 RC (위상차)', '위상차 분석 표에서 저항·축전기의 위상차와 두 전압계 값의 관계를 비교해요(저항 전압과 축전기 전압의 합이 전원 전압보다 큰 까닭은?).'], ['ac-rl', '교류 RL (위상차)', '진동수를 바꾸면 코일의 전압과 위상차가 어떻게 변하는지 봐요.'], ['ac-rlc', 'RLC 공진', '진동수를 바꿔 전류가 가장 큰 진동수를 찾고, 그때 위상차가 0°에 가까워지는지 확인해요.'], ['led-ac', '교류에서 번갈아 켜지는 LED', '두 LED가 왜 번갈아 켜지는지 방향을 살펴봐요.'], ['rectifier', '반파 정류', '저항의 전압 그래프가 어느 쪽만 남는지 봐요.'], ['smooth', '정류한 전압 평평하게 만들기', '스위치를 닫아 축전기를 연결하기 전과 후의 그래프를 비교해요.'], ['bridge', '다리 모양 전파 정류', '반파 정류와 달리 두 방향이 모두 사용되는지 비교해요.']]],
      ['변압기', [['xf-down', '변압기: 강압 (권선 수 2 : 1)', '1차와 2차 전압의 비가 권선 수의 비와 같은지, 입력 전력과 출력 전력은 어떻게 다른지 봐요.'], ['xf-up', '변압기: 승압 (권선 수 1 : 2)', '전압이 커지면 전류는 어떻게 될까요? 분석 표에서 전류의 비와 전력을 비교해 봐요.'], ['xf-open', '변압기: 2차 코일에 부하가 없을 때', '2차 코일에 유도 기전력은 생기지만 전류는 0이에요. 1차 전류는 왜 아주 작을까요?']]],
      ['에너지 변환', [['solar-iv', '태양전지의 전압–전류 곡선', '손잡이를 바꾸며 전압·전류를 기록하고, 전력 P = VI가 가장 큰 곳을 찾아요. 태양전지를 눌러 빛 세기도 바꿔요.']]]
    ];
    const say2 = (el, head, text) => el.replaceChildren(Object.assign(document.createElement('b'), { textContent: head }), ' ', Object.assign(document.createElement('span'), { textContent: text }));   // 머리말과 내용을 따로 번역한다
    const EXORDER = ['series', 'parallel', 'rc', 'rl'];
    function loadExample(key) {
      const E = EX[key]; if (!E) return;
      S.parts = []; S.wires = []; S.cnt = { R: 0, A: 0, V: 0, B: 0 }; S.nid = 1; needles = {}; S.sel = null; S.pending = null; const ids = {};
      const uy = (E.parts.find(q => q[1] === 'uno') || [])[3], onBread = E.parts.some(q => q[1] === 'bread');
      E.parts.forEach(([k, type, x, y, props]) => {
        const p = addPart(type, {}, x, y); Object.assign(p, props || {}); ids[k] = p.id;
        if (AM) { p.x = x; p.y = y; if (!onBread) p.y = type === 'uno' ? (y > 450 ? 760 : 470) : y > uy + 40 ? Math.min(940, y + 280) : y; }
      });
      const B = BOARDS[S.board] || BOARDS.uno, lc = E.parts.filter(q => q[1] === 'lcd').map(q => q[0]);      // LCD 의 I2C 핀은 보드마다 다르다
      const fix = (end, other) => { const [k, t] = end.split('.'); return k === 'u' && lc.includes(other.split('.')[0]) ? k + '.' + (t === 'A4' ? B.sda : t === 'A5' ? B.scl : t) : end; };
      E.wires.forEach(([a0, b0]) => { const a = fix(a0, b0), b = fix(b0, a0), [ka, ta] = a.split('.'), [kb, tb] = b.split('.'), A = ids[ka] + '.' + ta, B = ids[kb] + '.' + tb; S.wires.push({ id: 'w' + (S.nid++), a: A, b: B, c: wireColor(A, B) }); });
      if (E.sketch !== undefined) S.sketch = E.sketch; else { ARD.prog = null; ARD.run = null; }
      if (AM && !onBread) tidyWires();
      S.speed = E.speed || 1; S.win = E.win || 0; S.run = true; S.sel = null; ARD.servo = {}; syncEd(); resetSim(); update(); if (E.sketch) ardUpload();
      const tip = $('fl-tip'); say2(tip, '🔍 해 보기', E.tip || ''); tip.hidden = !E.tip;
    }
    const example = k => loadExample(typeof k === 'number' ? EXORDER[k - 1] : k);

    /* ---------- 아두이노 연결 (arduino.js의 실행기 ↔ 회로 엔진) ---------- */
    const DEFAULT_SKETCH = `// 8번 핀 → 저항(220 Ω) → LED → GND 로 연결한 뒤 [업로드·실행]을 누르세요.
const int LED = 8;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);   // 5 V 출력
  delay(500);                // 0.5초 기다림
  digitalWrite(LED, LOW);    // 0 V 출력
  delay(500);
}
`;
    const ARD = { inbuf: '', lcd: null, lcdDirty: false, dirty: false, dt: 1e-6, prog: null, run: null, ser: '', serDirty: false, warns: [], servo: {}, errShown: false };
    const uno = () => S.parts.find(p => p.type === 'uno');
    const ardOn = () => !!(ARD.run && !ARD.run.dead);
    const curBoard = () => boardOf(uno() || { board: S.board });
    const warnOnce = m => { if (!ARD.warns.includes(m)) { ARD.warns.push(m); if (ARD.warns.length > 6) ARD.warns.shift(); } };
    function pinOf(n) {
      const u = uno(), B = curBoard(), t = n >= B.a0 && n < B.a0 + B.na ? 'A' + (n - B.a0) : 'D' + n;
      if (!u) return null;
      if (!B.terms[t] || (B.analogOnly && B.analogOnly.includes(n))) {
        if (n === 0 || n === 1) warnOnce(n + '번 핀(D' + n + ')은 시리얼 통신용이라 이 실험실에서는 쓰지 않아요. 2~13번이나 A0~A5를 쓰세요.');
        else warnOnce(B.analogOnly && B.analogOnly.includes(n) ? `Nano의 A${n - 14}는 아날로그 입력 전용이라 디지털 핀으로 쓸 수 없어요.` : `${B.short} 가상 보드에는 ${n}번 핀의 연결 단자가 없어요.`);
        return null;
      }
      return { u, t, st: u.pins[t] };
    }
    function fresh() { if (ARD.dirty) { ARD.dirty = false; R = analyze(S.parts, S.wires, S.dyn, ARD.dt, false, S.t, { m: 'be' }); } }
    function ardIO() {
      return {
        pinMode(n, m) { const q = pinOf(n); if (!q) return; ARD.dirty = true; q.u.pins[q.t] = { m: m === 1 ? 1 : m === 2 ? 2 : 0, v: 0, cfg: true }; },
        digitalWrite(n, v, now) {
          const q = pinOf(n); if (!q) return; ARD.dirty = true; const s = q.st || (q.u.pins[q.t] = { m: 0, v: 0 });
          if (s.m === 1) {
            if (v && !s.v) { s.rise = now; delete s.trigger; }
            if (!v && s.v && now - s.rise >= 10) s.trigger = now;
            s.v = v; delete s.pwm; delete s.tone;
          }
          else { if (!s.cfg) warnOnce(`digitalWrite(${n}, …) 전에 pinMode(${n}, OUTPUT);이 필요해요. 지금은 INPUT 상태라 핀이 5 V를 제대로 내보내지 못해요.`); s.m = v ? 2 : 0; }
        },
        digitalRead(n) { fresh(); const q = pinOf(n); if (!q || !R) return 0; return R.node(q.u.id + '.' + q.t) > 2.5 ? 1 : 0; },
        analogRead(ch) { fresh(); const u = uno(), B = curBoard(); if (!u || !R || !B.terms['A' + ch]) return 0; return Math.max(0, R.node(u.id + '.A' + ch)) / 5 * 1023; },
        analogWrite(n, v) {
          const q = pinOf(n); if (!q) return; ARD.dirty = true; const s = q.u.pins[q.t] = { m: 1, v: 0, cfg: true };
          const pw = curBoard().pwm;
          if (!pw.includes(n)) { warnOnce(`${n}번 핀은 PWM(~) 핀이 아니라서 analogWrite가 0 또는 5 V만 내보내요. ~ 표시가 있는 ${pw.join('·')}번 핀을 쓰세요.`); s.v = v >= 128 ? 1 : 0; return; }
          if (v <= 0) s.v = 0; else if (v >= 255) s.v = 1; else s.pwm = v / 255;
        },
        tone(n, f, durUs) { const q = pinOf(n); if (!q || !(f > 0)) return; ARD.dirty = true; q.u.pins[q.t] = { m: 1, v: 0, cfg: true, tone: { f, until: durUs ? S.t + durUs / 1e6 : Infinity } }; },
        noTone(n) { const q = pinOf(n); if (q && q.st) { ARD.dirty = true; delete q.st.tone; q.st.v = 0; } },
        pulseIn(n, lvl, now) {
          const q = pinOf(n); if (!q || !R || !R.nid) return 0; const net = R.nid(q.u.id + '.' + q.t);
          const so = S.parts.find(s => s.type === 'sonar' && R.nid(s.id + '.ec') === net);
          if (!so) { warnOnce(`pulseIn(${n}, …): ${n}번 핀에 초음파센서의 ECHO 단자가 연결되어 있지 않아요.`); return 0; }
          const rr = R.res[so.id]; if (!rr || rr.V < 4) { warnOnce('초음파센서에 5 V 전원(VCC·GND)이 연결되지 않아 반응이 없어요.'); return 0; }
          const tn = R.nid(so.id + '.tr');
          const pin = Object.keys(q.u.pins).find(t => q.u.pins[t].m === 1 && R.nid(q.u.id + '.' + t) === tn);
          if (!pin) { warnOnce('초음파센서의 TRIG 단자가 아두이노의 출력(OUTPUT) 핀에 연결되어 있지 않아요.'); return 0; }
          const tr = q.u.pins[pin];
          if (tr.trigger == null || now - tr.trigger > 200) return 0;
          delete tr.trigger;
          return lvl ? 2 * so.dist / 0.0343 : 0;          // 왕복 시간(µs): 소리 속력 343 m/s = 0.0343 cm/µs
        },
        servoAttach() { }, servoDetach(n) { delete ARD.servo[n]; }, servoWrite(n, a) { if (pinOf(n)) ARD.servo[n] = a; },
        lcd(op, a, b) {
          const L = ARD.lcd || (ARD.lcd = { buf: ['', ''], cx: 0, cy: 0, bl: false, disp: true, cols: 16, rows: 2 });
          if (op === 'init') { L.cols = a || 16; L.rows = b || 2; L.buf = ['', '']; L.cx = L.cy = 0; }
          else if (op === 'bl') L.bl = !!a; else if (op === 'disp') L.disp = !!a;
          else if (op === 'clear') { L.buf = ['', '']; L.cx = L.cy = 0; }
          else if (op === 'cur') { L.cx = Math.max(0, a | 0); L.cy = Math.max(0, Math.min(1, b | 0)); }
          else if (op === 'print') {
            if (!lcdWired()) { warnOnce('LCD가 연결되지 않았어요: VCC·GND와 SDA·SCL(' + curBoard().sda + '·' + curBoard().scl + ')을 도선으로 이어야 글자가 나와요.'); return; }
            for (const ch of String(a)) { if (L.cx < L.cols) { const r = (L.buf[L.cy] || '').padEnd(L.cx, ' '); L.buf[L.cy] = r.slice(0, L.cx) + ch + r.slice(L.cx + 1); } L.cx++; }
          }
          ARD.lcdDirty = true;
        },
        dht(n) {
          const q = pinOf(n); if (!q || !R || !R.nid) return null; const net = R.nid(q.u.id + '.' + q.t);
          const d = S.parts.find(x => x.type === 'dht' && R.nid(x.id + '.dt') === net);
          if (!d) { warnOnce(`DHT의 DATA 단자가 ${n}번 핀에 연결되어 있지 않아 NaN(값 없음)이 읽혀요.`); return null; }
          if (!R.res[d.id] || R.res[d.id].V < 3) { warnOnce('DHT에 전원(VCC·GND)이 연결되지 않아 NaN이 읽혀요.'); return null; }
          return { t: d.temp, h: d.hum };
        },
        serialAvail() { return ARD.inbuf.length; },
        serialRead() { if (!ARD.inbuf) return -1; const c = ARD.inbuf.charCodeAt(0); ARD.inbuf = ARD.inbuf.slice(1); ARD.sinDirty = true; return c; },
        serialPeek() { return ARD.inbuf ? ARD.inbuf.charCodeAt(0) : -1; },
        serialNum(fl) { const m = (fl ? /-?\d+(?:\.\d+)?/ : /-?\d+/).exec(ARD.inbuf); if (!m) return 0; ARD.inbuf = ARD.inbuf.slice(m.index + m[0].length); ARD.sinDirty = true; return +m[0]; },
        serialLine(u) { const i = u < 0 ? -1 : ARD.inbuf.indexOf(String.fromCharCode(u)); const r = i < 0 ? ARD.inbuf : ARD.inbuf.slice(0, i); ARD.inbuf = i < 0 ? '' : ARD.inbuf.slice(i + 1); ARD.sinDirty = true; return r; },
        serial(t) { ARD.ser += t; if (ARD.ser.length > 6000) ARD.ser = ARD.ser.slice(-4000); ARD.serDirty = true; },
        warn: warnOnce
      };
    }
    const ed = $('fl-src'), lnb = $('fl-ln');
    function lineNums() { const n = ed.value.split('\n').length; if (lnb._n !== n) { lnb._n = n; lnb.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); } lnb.scrollTop = ed.scrollTop; }
    function syncEd() { if (ed.value !== (S.sketch || '')) ed.value = S.sketch || ''; lineNums(); }
    ed.addEventListener('input', () => { S.sketch = ed.value; lineNums(); save(); });
    ed.addEventListener('scroll', () => { lnb.scrollTop = ed.scrollTop; });
    ed.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input')); } });
    const setSk = (m, c) => { const e = $('fl-skst'); e.textContent = m; e.className = 'fl-skst ' + (c || ''); };
    function ardStart() {
      const u = uno(); if (!u || !ARD.prog) return;
      u.pins = {}; ARD.servo = {}; ARD.warns = []; ARD.ser = ''; ARD.lcd = null; ARD.inbuf = ''; ARD.serDirty = true; ARD.errShown = false;
      ARD.run = ARD.prog.create(ardIO()); ARD.run.clock = S.t * 1e6;
    }
    function ardUpload() {
      const u = uno(); S.sketch = ed.value; save();
      if (!u) { setSk('아두이노 UNO를 보드에 먼저 놓으세요.', 'bad'); return; }
      if (!window.ArduinoSketch) { setSk('arduino.js를 불러오지 못했어요.', 'bad'); return; }
      const c = ArduinoSketch.compile(S.sketch, curBoard());
      if (!c.ok) { ARD.prog = null; ARD.run = null; setSk('✖ ' + c.error, 'bad'); schedule(); return; }
      ARD.prog = c; S.run = true; resetSim(); ardStart(); setSk('✔ 업로드 완료 — 실행 중', 'ok'); update();
    }
    function ardStop() { ARD.run = null; ARD.lcd = null; const u = uno(); if (u) u.pins = {}; ARD.servo = {}; setSk('■ 정지됨', ''); update(); }
    function ardRestart() { if (ARD.prog) { S.run = true; resetSim(); setSk('↺ 처음부터 다시 실행', 'ok'); update(); } else setSk('먼저 코드를 업로드하세요.', 'bad'); }
    $('fl-up').addEventListener('click', ardUpload);
    $('fl-stop').addEventListener('click', ardStop);
    function sendSerial() {
      const i = $('fl-sin'); if (!i.value && !ardOn()) return;
      if (!ardOn()) { setSk('먼저 코드를 업로드·실행하세요.', 'bad'); return; }
      ARD.inbuf += i.value + '\n'; if (ARD.inbuf.length > 400) ARD.inbuf = ARD.inbuf.slice(-400); i.value = '';
    }
    $('fl-ssend').addEventListener('click', sendSerial);
    $('fl-sin').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendSerial(); } });
    $('fl-sclr').addEventListener('click', () => { ARD.ser = ''; ARD.serDirty = true; schedule(); });
    function ardAdvance(dt) {
      if (!ardOn()) return; ARD.dt = dt || 1e-6;
      ARD.run.advance(S.t * 1e6);
      if (ARD.run.error && !ARD.errShown) { ARD.errShown = true; setSk('✖ 실행 오류: ' + ARD.run.error, 'bad'); }
    }
    function lcdWired() {           // VCC·GND 전원과 SDA·SCL 연결(보드마다 핀이 다름)을 확인한다
      const u = uno(), l = S.parts.find(x => x.type === 'lcd'); if (!u || !l || !R || !R.nid) return false;
      const r = R.res[l.id]; if (!r || r.V < 4) return false;
      return R.nid(l.id + '.sda') === R.nid(u.id + '.' + boardOf(u).sda) && R.nid(l.id + '.scl') === R.nid(u.id + '.' + boardOf(u).scl);
    }
    function lcdView(p) { return lcdWired() ? ARD.lcd : null; }
    function netOf(key) { return R && R.nid ? R.nid(key) : -1; }
    function servoTarget(sv) {
      const u = uno(); if (!u) return null; const net = netOf(sv.id + '.sg');
      for (const k in ARD.servo) { const B = curBoard(), n = +k, t = n >= B.a0 && n < B.a0 + B.na ? 'A' + (n - B.a0) : 'D' + n; if (B.terms[t] && netOf(u.id + '.' + t) === net) return ARD.servo[k]; }
      return null;
    }
    let AU = null;
    function sound(f) {
      if (!S.snd || !S.run || !f) { if (AU) AU.g.gain.setTargetAtTime(0, AU.c.currentTime, 0.02); return; }
      if (!AU) { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.type = 'square'; g.gain.value = 0; o.connect(g); g.connect(c.destination); o.start(); AU = { c, o, g }; } catch (e) { S.snd = false; return; } }
      if (AU.c.state === 'suspended') AU.c.resume();
      AU.o.frequency.setTargetAtTime(Math.min(8000, Math.max(50, f)), AU.c.currentTime, 0.005); AU.g.gain.setTargetAtTime(0.04, AU.c.currentTime, 0.01);
    }
    function ardPost(adv) {                 // 서보 각도, 부저 소리 같은 "화면 쪽" 상태를 갱신한다
      if (!R || !R.nid) return; const u = uno(); let fmax = 0;
      S.parts.forEach(p => {
        if (p.type === 'servo') {
          const r = R.res[p.id], pw = r && r.V > 3.5, tg = servoTarget(p); if (p._a === undefined) p._a = 90;
          if (tg !== null && pw) { const d = tg - p._a, mx = adv * 600; p._a += Math.abs(d) <= mx ? d : Math.sign(d) * mx; }
        } else if (p.type === 'buzz') {
          let f = 0; const r = R.res[p.id];
          if (u) { const na = netOf(p.id + '.a'), nb = netOf(p.id + '.b'); Object.keys(u.pins).forEach(t => { const q = u.pins[t]; if (q.tone && S.t < q.tone.until) { const nt = netOf(u.id + '.' + t); if (nt === na || nt === nb) f = q.tone.f; } }); }
          if (!f && r && Math.abs(r.V) > 2.5) f = 2300;          // 능동 부저: 전압만 걸면 소리가 난다
          p.snd = f; fmax = Math.max(fmax, f);
        }
      });
      sound(fmax);
    }
    function diagMsgs() {
      const m = diagnose(S.parts, R);
      ARD.warns.forEach(w => m.push(['warn', '💻 ' + w]));
      if (uno() && !ardOn() && !(ARD.run && ARD.run.dead)) m.push(['info', '💻 아래 코드 창에 스케치를 쓰고 [▶ 업로드·실행]을 누르면 아두이노가 움직여요.']);
      return m;
    }
    function renderCode() {
      const has = !!uno(); $('fl-code').hidden = !has; if (!has) return;
      if (ed._init !== true) { ed._init = true; syncEd(); }
      if (ARD.serDirty) { ARD.serDirty = false; const o = $('fl-sout'), at = o.scrollTop + o.clientHeight >= o.scrollHeight - 6; o.textContent = ARD.ser; if (at) o.scrollTop = o.scrollHeight; }
    }
    /* ---------- 교사에게 제출 ---------- */
    const SUBMIT_URL = 'https://board.crazyray.uk/api/cl/submit';
    const AID = (/[?&]a=(\d{1,8})(?!\d)/.exec(location.search) || [])[1]; let ATITLE = '';        // 과제 제출방에서 열면 ?a=과제번호
    const sub = document.createElement('div'); sub.className = 'fl-gd fl-sub'; sub.hidden = true;
    sub.innerHTML = `<div class="fl-gb" role="dialog" aria-modal="true"><div class="fl-gh"><b>📤 교사에게 제출하기</b><button id="fs-x">✕</button></div>
      <div class="fl-gc"><p style="margin:8px 0">지금 보드의 <b>회로</b>와 <b id="fs-what"></b>를 선생님께 보냅니다. 이름·반은 선생님만 볼 수 있어요. 비밀번호 같은 개인정보는 적지 마세요.</p>
      <p id="fs-assign" hidden style="margin:8px 0;font-weight:700"></p>
      <div class="row"><div><label>이름</label><input type="text" id="fs-name" maxlength="20" autocomplete="off"></div><div><label>반 (예: 2-3)</label><input type="text" id="fs-cls" maxlength="14" autocomplete="off"></div></div>
      <label>제목</label><input type="text" id="fs-title" maxlength="60" placeholder="예: 어두우면 켜지는 전등">
      <label>설명 (무엇을 만들었고, 어떻게 동작하나요?)</label><textarea id="fs-note" rows="4" maxlength="1500"></textarea>
      <label>함께 보낼 그림</label><div><label class="opt"><input type="radio" name="fs-pic" value="board" checked> 보드 그림</label><label class="opt" id="fs-schemopt"><input type="radio" name="fs-pic" value="schem"> 교과서식 회로도</label><label class="opt"><input type="radio" name="fs-pic" value="none"> 그림 없이</label></div>
      <div class="st" id="fs-st"></div><div class="fl-btns" style="margin-top:8px;display:flex;gap:8px"><button id="fs-go" class="primary">제출하기</button><button id="fs-cancel">닫기</button></div></div></div>`;
    host.appendChild(sub);
    const sq = id => sub.querySelector('#' + id);
    function snapshot(mode) {
      const keep = { schem: S.schem, sel: S.sel, pend: S.pending }; S.schem = mode === 'schem'; S.sel = null; S.pending = null; render();
      let out = '';
      try { const c = svg.cloneNode(true); c.setAttribute('xmlns', NS); c.setAttribute('width', BW); c.setAttribute('height', BH); out = new XMLSerializer().serializeToString(c); } catch (e) { }
      S.schem = keep.schem; S.sel = keep.sel; S.pending = keep.pend; render(); return out;
    }
    function openSubmit() {
      if (!S.parts.length) { alert('보드에 부품을 놓아 회로를 만든 뒤에 제출하세요.'); return; }
      const ar = !!uno(), noSchem = S.parts.some(p => NEWTYPES.has(p.type));
      sq('fs-what').textContent = ar ? '아두이노 코드' : '전기 회로도';
      sq('fs-schemopt').hidden = noSchem; sub.querySelector('input[value="' + (ar || noSchem ? 'board' : 'schem') + '"]').checked = true;
      try { sq('fs-name').value = localStorage.getItem('circuitLab-name') || ''; sq('fs-cls').value = localStorage.getItem('circuitLab-cls') || ''; } catch (e) { }
      if (AID) { const a = sq('fs-assign'); a.hidden = false; say2(a, '📝 이 과제에 제출해요', ATITLE); if (!sq('fs-title').value) sq('fs-title').value = ATITLE.slice(0, 60); }
      sq('fs-st').textContent = ''; sq('fs-st').className = 'st'; sq('fs-go').disabled = false; sub.hidden = false;
    }
    async function doSubmit() {
      const st = sq('fs-st'), say = (m, c) => { st.textContent = m; st.className = 'st ' + (c || ''); };
      const name = sq('fs-name').value.trim(), cls = sq('fs-cls').value.trim(), title = sq('fs-title').value.trim();
      if (name.length < 2) return say('이름을 써 주세요.', 'bad'); if (!cls) return say('반을 써 주세요. (예: 2-3)', 'bad'); if (title.length < 2) return say('제목을 써 주세요.', 'bad');
      const pic = sub.querySelector('input[name="fs-pic"]:checked').value, ar = !!uno();
      const body = { name, cls, title, note: sq('fs-note').value.trim(), kind: ar ? 'arduino' : 'circuit', circuit: encCircuit(), sketch: ar ? S.sketch : '', svg: pic === 'none' ? '' : snapshot(pic) };
      if (AID) body.assign = AID;
      try { localStorage.setItem('circuitLab-name', name); localStorage.setItem('circuitLab-cls', cls); } catch (e) { }
      sq('fs-go').disabled = true; say('보내는 중…');
      try {
        const r = await fetch(SUBMIT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) { say('✔ 제출했어요! (접수 번호 ' + j.id + ') 같은 제목으로 다시 내면 새 제출로 따로 저장돼요.', 'ok'); }
        else { say('✖ ' + (j.msg || '제출하지 못했어요.'), 'bad'); sq('fs-go').disabled = false; }
      } catch (e) { say('✖ 제출 서버에 연결하지 못했어요. 인터넷을 확인하고, 계속 안 되면 [회로 링크 복사]를 선생님께 보내세요.', 'bad'); sq('fs-go').disabled = false; }
    }
    $('fl-submit').addEventListener('click', openSubmit);
    sq('fs-go').addEventListener('click', doSubmit);
    sub.addEventListener('click', e => { if (e.target === sub || e.target.id === 'fs-x' || e.target.id === 'fs-cancel') sub.hidden = true; });
    $('fl-snd').addEventListener('change', e => { S.snd = e.target.checked; if (S.snd && !AU) sound(1); if (!S.snd) sound(0); });
    $('fl-boardsel').addEventListener('change', e => changeBoard(e.target.value));
    $('fl-ortho').addEventListener('change', e => { S.ortho = e.target.checked; save(); schedule(); });
    $('fl-tidy').addEventListener('click', () => { const n = tidyWires(), tip = $('fl-tip'); update(); say2(tip, '✨ 선 정리', n ? `분기점 ${n}개를 만들었어요. 분기점을 끌어 옮기면 선의 길이 바뀌어요.` : '모을 도선이 없어요. 도선을 두 번 누르면 분기점이 생겨요.'); tip.hidden = false; });
    $('fl-axsel').addEventListener('change', e => { const k = e.target.value; e.target.value = ''; if (!k) return; if (S.parts.length && !confirm('지금 보드를 지우고 예제를 불러올까요?')) return; loadExample(k); });

    const SK_BUTTON = `// 버튼을 누를 때마다 LED가 켜졌다 꺼졌다 합니다.
const int BTN = 12;
const int LED = 8;
bool on = false;

void setup() {
  pinMode(BTN, INPUT_PULLUP);   // 안 누르면 HIGH, 누르면 LOW (내부 풀업 저항 사용)
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(BTN) == LOW) {          // 눌림
    on = !on;
    digitalWrite(LED, on);
    Serial.println(on ? "ON" : "OFF");
    while (digitalRead(BTN) == LOW) { }   // 손을 뗄 때까지 기다림
    delay(30);
  }
}
`;
    const SK_LDR = `// 밝을수록 LED를 어둡게 (어두워지면 켜지는 전등)
const int SENSOR = A0;
const int LED = 9;        // ~ 표시가 있는 PWM 핀

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(SENSOR);              // 0 ~ 1023
  float volt = raw * 5.0 / 1023;
  int bright = map(raw, 0, 1023, 255, 0);    // 밝으면 0, 어두우면 255
  analogWrite(LED, bright);
  Serial.print("raw=");  Serial.print(raw);
  Serial.print("  V=");  Serial.println(volt);
  delay(200);
}
`;
    const SK_SERVO = `// 가변저항 손잡이 위치를 서보 각도로 바꿉니다.
#include <Servo.h>
Servo arm;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(A0);
  int angle = map(raw, 0, 1023, 0, 180);
  arm.write(angle);
  Serial.println(angle);
  delay(100);
}
`;
    const SK_SONAR = `// 초음파로 거리를 재고, 30 cm보다 가까우면 부저가 울립니다.
const int TRIG = 7;
const int ECHO = 6;
const int BUZZER = 8;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);              // 10 µs 짧은 신호로 초음파를 쏜다
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long us = pulseIn(ECHO, HIGH);         // 되돌아오는 데 걸린 시간(µs)
  float cm = us * 0.0343 / 2;            // 소리 속력 343 m/s, 왕복이라 2로 나눈다
  Serial.print(cm);
  Serial.println(" cm");

  if (cm > 0 && cm < 30) {
    tone(BUZZER, 1000, 100);             // 가까우면 삐 소리
  }
  delay(200);
}
`;
    const SK_NTC = `// 서미스터(온도에 따라 저항이 변함)와 분압 회로로 온도를 계산합니다.
const int SENSOR = A0;
const int LED = 8;
const float BETA = 3950;      // 서미스터 상수
const float R0 = 10000;       // 25 °C일 때 저항(Ω)

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(SENSOR);
  float rNtc = 10000.0 * (1023 - raw) / raw;                 // 분압 식에서 서미스터 저항 구하기
  float tempK = 1.0 / (1.0 / 298.15 + log(rNtc / R0) / BETA);
  float tempC = tempK - 273.15;
  Serial.print("온도 = ");
  Serial.print(tempC);
  Serial.println(" C");
  digitalWrite(LED, tempC > 30);                             // 30 °C를 넘으면 경고등
  delay(500);
}
`;
    const SK_DHT = `// 온습도센서(DHT11) 값을 LCD에 표시합니다.
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

DHT dht(4, DHT11);                       // DATA 단자를 4번 핀에
LiquidCrystal_I2C lcd(0x27, 16, 2);      // I2C 주소 0x27, 16칸 × 2줄

void setup() {
  lcd.init();
  lcd.backlight();
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();       // 섭씨 온도
  float h = dht.readHumidity();          // 상대 습도(%)

  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(t, 1);
  lcd.print((char)223);                  // 도(°) 기호
  lcd.print("C ");
  lcd.setCursor(0, 1);
  lcd.print("Humi: ");
  lcd.print(h, 0);
  lcd.print(" %  ");
  delay(1000);
}
`;
    const SK_SERIAL = `// 시리얼 모니터 아래 입력창에 0~255 숫자를 보내 LED 밝기를 조절합니다.
const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
  Serial.println("0~255 숫자를 입력하세요");
}

void loop() {
  if (Serial.available() > 0) {
    int v = Serial.parseInt();           // 입력한 숫자 읽기
    v = constrain(v, 0, 255);
    analogWrite(LED, v);
    Serial.print("밝기 = ");
    Serial.println(v);
    while (Serial.available() > 0) Serial.read();   // 남은 줄바꿈 비우기
  }
}
`;
    const SK_FADE = `// LED가 서서히 밝아졌다가 어두워집니다. (~ 표시가 있는 PWM 핀을 써요)
const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int v = 0; v <= 255; v += 5) {    // 밝아지기
    analogWrite(LED, v);
    delay(20);
  }
  for (int v = 255; v >= 0; v -= 5) {    // 어두워지기
    analogWrite(LED, v);
    delay(20);
  }
}
`;
    const SK_TRAFFIC = `// 신호등: 초록 → 노랑 → 빨강
const int RED = 10;
const int YELLOW = 9;
const int GREEN = 8;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
}

void light(int pin, int ms) {     // 한 색을 정해진 시간 동안 켜기
  digitalWrite(pin, HIGH);
  delay(ms);
  digitalWrite(pin, LOW);
}

void loop() {
  light(GREEN, 3000);
  light(YELLOW, 1000);
  light(RED, 3000);
}
`;
    const SK_SOS = `// 모스 부호 SOS (짧게 3번, 길게 3번, 짧게 3번)
const int LED = 8;
const int UNIT = 200;            // 기본 시간(ms)

void setup() {
  pinMode(LED, OUTPUT);
}

void flash(int len) {
  for (int i = 0; i < 3; i++) {
    digitalWrite(LED, HIGH);
    delay(len * UNIT);
    digitalWrite(LED, LOW);
    delay(UNIT);
  }
  delay(2 * UNIT);               // 글자 사이 간격
}

void loop() {
  flash(1);                      // S
  flash(3);                      // O
  flash(1);                      // S
  delay(4 * UNIT);               // 낱말 사이 간격
}
`;
    const SK_MELODY = `// 버튼을 누르면 도레미파솔라시도를 연주합니다.
const int BTN = 12;
const int BUZZER = 8;
const int NOTES[8] = {262, 294, 330, 349, 392, 440, 494, 523};   // 진동수(Hz)

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(BTN) == LOW) {
    for (int i = 0; i < 8; i++) {
      Serial.print(NOTES[i]);
      Serial.println(" Hz");
      tone(BUZZER, NOTES[i]);
      delay(300);
    }
    noTone(BUZZER);
  }
}
`;
    const SK_REACTION = `// LED가 켜지면 버튼을 빨리 누르세요. 반응 시간을 잽니다.
const int BTN = 12;
const int LED = 8;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
  Serial.println("LED가 켜지면 버튼을 누르세요");
}

void loop() {
  delay(random(1500, 4000));                 // 언제 켜질지 모르게 기다림
  if (digitalRead(BTN) == LOW) {
    Serial.println("너무 일찍 눌렀어요");
  } else {
    digitalWrite(LED, HIGH);
    unsigned long start = millis();
    while (digitalRead(BTN) == HIGH) { }     // 누를 때까지 기다림
    Serial.print("반응 시간 = ");
    Serial.print(millis() - start);
    Serial.println(" ms");
    digitalWrite(LED, LOW);
  }
  while (digitalRead(BTN) == LOW) { }        // 손을 뗄 때까지
}
`;
    const SK_BAR = `// 가변저항 값에 따라 LED 0~5개를 켭니다.
const int LEDS[5] = {8, 9, 10, 11, 12};

void setup() {
  for (int i = 0; i < 5; i++) pinMode(LEDS[i], OUTPUT);
}

void loop() {
  int raw = analogRead(A0);                  // 0 ~ 1023
  int count = map(raw, 0, 1023, 0, 5);
  for (int i = 0; i < 5; i++) {
    digitalWrite(LEDS[i], i < count);
  }
  delay(50);
}
`;
    const SK_PARK = `// 가까워질수록 초록 → 빨강 → 경고음
const int TRIG = 7;
const int ECHO = 6;
const int BUZZER = 8;
const int GREEN = 10;
const int RED = 9;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(RED, OUTPUT);
}

float distanceCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) * 0.0343 / 2;
}

void loop() {
  float cm = distanceCm();
  digitalWrite(GREEN, cm >= 50);
  digitalWrite(RED, cm < 50);
  if (cm < 20) tone(BUZZER, 1500, 100);      // 아주 가까우면 삐
  delay(200);
}
`;
    const SK_GATE = `// 물체가 30 cm 안으로 오면 차단기(서보)를 엽니다.
#include <Servo.h>
Servo gate;
const int TRIG = 7;
const int ECHO = 6;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  gate.attach(9);
  gate.write(0);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  float cm = pulseIn(ECHO, HIGH) * 0.0343 / 2;

  if (cm > 0 && cm < 30) {
    gate.write(90);                          // 열기
    delay(2000);
  } else {
    gate.write(0);                           // 닫기
  }
  delay(100);
}
`;
    const SK_OHM = `// 옴의 법칙: 470 Ω 저항의 전압과 전류를 재어 V/I를 구합니다.
// A0 = 저항 위쪽 전압, A1 = 저항 아래쪽(100 Ω 위) 전압
const float RS = 100.0;          // 전류를 재는 저항(Ω)

void setup() {
  Serial.begin(9600);
  Serial.println("V(V)\\tI(mA)\\tV/I(ohm)");
}

void loop() {
  float v0 = analogRead(A0) * 5.0 / 1023;
  float v1 = analogRead(A1) * 5.0 / 1023;
  float v = v0 - v1;                         // 저항에 걸린 전압
  float i = v1 / RS;                         // 전류(A) = 100 Ω의 전압 / 100
  Serial.print(v, 3);
  Serial.print("\\t");
  Serial.print(i * 1000, 2);
  Serial.print("\\t");
  if (i > 0.0005) Serial.println(v / i, 0);
  else Serial.println("-");
  delay(1000);
}
`;
    const SK_RC = `// 10 kΩ과 100 µF: 충전할 때 63 %가 되는 시간이 시간 상수(R × C = 1초)입니다.
const int DRIVE = A2;            // 아날로그 핀 A2를 5 V 출력 핀으로 써요

void setup() {
  pinMode(DRIVE, OUTPUT);
  Serial.begin(9600);
}

void run(int level) {                        // 5초 동안 0.25초마다 전압을 출력
  digitalWrite(DRIVE, level);
  unsigned long start = millis();
  bool found = false;
  for (int i = 0; i <= 20; i++) {
    while (millis() - start < i * 250) {
      if (level == HIGH && !found && analogRead(A0) >= 647) {   // 1023의 63.2 %
        Serial.print("63 % 도달 시간 = ");
        Serial.print(millis() - start);
        Serial.println(" ms");
        found = true;
      }
    }
    Serial.print(i * 0.25);
    Serial.print(" s\\t");
    Serial.print(analogRead(A0) * 5.0 / 1023);
    Serial.println(" V");
  }
  delay(3000);
}

void loop() {
  Serial.println("--- 충전 ---");
  run(HIGH);
  Serial.println("--- 방전 ---");
  run(LOW);
}
`;
    const SK_LEDVF = `// LED에 걸리는 전압과 전류를 재어 문턱 전압을 찾습니다.
// A1 = 220 Ω 앞 전압, A0 = LED 전압
void setup() {
  Serial.begin(9600);
  Serial.println("LED V(V)\\tI(mA)");
}

void loop() {
  float vLed = analogRead(A0) * 5.0 / 1023;
  float vIn = analogRead(A1) * 5.0 / 1023;
  float mA = (vIn - vLed) / 220.0 * 1000;
  Serial.print(vLed);
  Serial.print("\\t");
  Serial.println(mA, 1);
  delay(500);
}
`;
    const SK_SOLAR = `// 태양전지의 전압·전류·전력. A0 = 태양전지 전압, A1 = 47 Ω의 전압
const float RS = 47.0;

void setup() {
  Serial.begin(9600);
  Serial.println("V(V)\\tI(mA)\\tP(mW)");
}

void loop() {
  float v = analogRead(A0) * 5.0 / 1023;
  float mA = analogRead(A1) * 5.0 / 1023 / RS * 1000;
  Serial.print(v);
  Serial.print("\\t");
  Serial.print(mA, 1);
  Serial.print("\\t");
  Serial.println(v * mA, 1);
  delay(1000);
}
`;
    const SK_SOUND = `// 거리를 아는 벽까지 초음파가 갔다 오는 시간으로 소리의 속력을 구합니다.
const int TRIG = 7;
const int ECHO = 6;
const float DIST_CM = 100;       // 센서의 '물체까지' 거리와 같게 적으세요

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH);                      // 왕복 시간(µs)
  if (us == 0) {
    Serial.println("측정 실패: 초음파센서의 배선을 확인하세요.");
    delay(1000);
    return;
  }
  float speed = 2 * (DIST_CM / 100.0) / (us / 1000000.0);   // 왕복 거리 / 시간
  Serial.print("시간 = ");
  Serial.print(us);
  Serial.print(" us,  속력 = ");
  Serial.print(speed, 1);
  Serial.println(" m/s");
  delay(1000);
}
`;
    const ledOut = (pin, px) => ({ parts: [['r', 'res', px + 60, 130, { nom: 220, tol: 0 }], ['d', 'led', px + 280, 130, { col: 0 }]], wires: [['u.' + pin, 'r.a'], ['r.b', 'd.a'], ['d.k', 'u.GN2']] });
    const UNO = ['u', 'uno', 600, 330];
    const divider = (kind, props) => ({ parts: [['q', kind, 480, 570, props], ['rr', 'res', 680, 570, { nom: 10000, tol: 0 }]], wires: [['u.V5', 'q.a'], ['q.b', 'rr.a'], ['rr.a', 'u.A0'], ['rr.b', 'u.GN']] });
    const L8 = ledOut('D8', 584), L9 = ledOut('D9', 550);
    Object.assign(EX, {
      'ard-blink': { speed: 1, sketch: DEFAULT_SKETCH, parts: [UNO, ...L8.parts], wires: L8.wires },
      'ard-button': { speed: 1, sketch: SK_BUTTON, parts: [UNO, ...L8.parts, ['b', 'btn', 290, 150]], wires: [...L8.wires, ['u.D12', 'b.b'], ['b.a', 'u.GN2']] },
      'ard-ldr': { speed: 1, sketch: SK_LDR, parts: [UNO, ...L9.parts, ...divider('ldr', { lux: 0.7 }).parts], wires: [...L9.wires, ...divider('ldr').wires] },
      'ard-servo': { speed: 1, sketch: SK_SERVO, parts: [UNO, ['pt', 'pot', 560, 570, { nom: 10000, pos: 0.5 }], ['sv', 'servo', 1000, 570]],
        wires: [['u.V5', 'pt.a'], ['u.GN', 'pt.b'], ['pt.w', 'u.A0'], ['u.D9', 'sv.sg'], ['u.V5', 'sv.+'], ['u.GN', 'sv.-']] },
      'ard-sonar': { speed: 1, sketch: SK_SONAR, parts: [UNO, ['so', 'sonar', 1050, 130, { dist: 60 }], ['bz', 'buzz', 800, 130]],
        wires: [['u.V5', 'so.+'], ['u.GN2', 'so.-'], ['u.D7', 'so.tr'], ['u.D6', 'so.ec'], ['u.D8', 'bz.a'], ['bz.b', 'u.GN2']] },
      'ard-ntc': { speed: 1, sketch: SK_NTC, parts: [UNO, ...L8.parts, ...divider('ntc', { temp: 25 }).parts], wires: [...L8.wires, ...divider('ntc').wires] },
      'ard-dht': { speed: 1, sketch: SK_DHT, parts: [UNO, ['dh', 'dht', 1000, 130], ['lc', 'lcd', 800, 580, { rot: 180 }]],
        wires: [['u.V5', 'dh.+'], ['u.GN2', 'dh.-'], ['u.D4', 'dh.dt'], ['u.V5', 'lc.+'], ['u.GN', 'lc.-'], ['u.A4', 'lc.sda'], ['u.A5', 'lc.scl']] },
      'ard-serial': { speed: 1, sketch: SK_SERIAL, parts: [UNO, ...L9.parts], wires: L9.wires }
    });
    /* 위쪽에 'R → LED'를 세로로 늘어놓는 배치(UNO는 아래쪽): [핀, x, LED 색] */
    const LOWUNO = ['u', 'uno', 600, 540];
    const columns = list => ({
      parts: [].concat(...list.map(([pin, x, col], i) => [['r' + i, 'res', x, 340, { nom: 220, tol: 0, rot: 90 }], ['d' + i, 'led', x, 180, { col, rot: 270 }]])),
      wires: [].concat(...list.map(([pin], i) => [['u.' + pin, 'r' + i + '.b'], ['r' + i + '.a', 'd' + i + '.a'], ['d' + i + '.k', 'u.GN2']]))
    });
    const TRAFFIC = columns([['D10', 360, 0], ['D9', 560, 1], ['D8', 760, 2]]);
    const BARS = columns([['D8', 230, 2], ['D9', 410, 2], ['D10', 590, 1], ['D11', 770, 1], ['D12', 950, 0]]);
    const PARK = columns([['D10', 330, 2], ['D9', 500, 0]]);
    Object.assign(EX, {
      'ard-fade': { sketch: SK_FADE, parts: [UNO, ...L9.parts], wires: L9.wires },
      'ard-traffic': { sketch: SK_TRAFFIC, parts: [LOWUNO, ...TRAFFIC.parts], wires: TRAFFIC.wires },
      'ard-sos': { sketch: SK_SOS, parts: [UNO, ...L8.parts], wires: L8.wires },
      'ard-melody': { sketch: SK_MELODY, parts: [UNO, ['b', 'btn', 290, 150], ['bz', 'buzz', 800, 130]], wires: [['u.D12', 'b.b'], ['b.a', 'u.GN2'], ['u.D8', 'bz.a'], ['bz.b', 'u.GN2']] },
      'ard-reaction': { sketch: SK_REACTION, parts: [UNO, ...L8.parts, ['b', 'btn', 290, 150]], wires: [...L8.wires, ['u.D12', 'b.b'], ['b.a', 'u.GN2']] },
      'ard-bar': { sketch: SK_BAR, parts: [['u', 'uno', 520, 540], ...BARS.parts, ['pt', 'pot', 1050, 560, { nom: 10000, pos: 0.4 }]], wires: [...BARS.wires, ['u.V5', 'pt.a'], ['u.GN', 'pt.b'], ['pt.w', 'u.A0']] },
      'ard-park': { sketch: SK_PARK, parts: [LOWUNO, ...PARK.parts, ['bz', 'buzz', 720, 200], ['so', 'sonar', 1030, 200, { dist: 80 }]],
        wires: [...PARK.wires, ['u.D8', 'bz.a'], ['bz.b', 'u.GN2'], ['u.V5', 'so.+'], ['u.GN', 'so.-'], ['u.D7', 'so.tr'], ['u.D6', 'so.ec']] },
      'ard-gate': { sketch: SK_GATE, parts: [UNO, ['so', 'sonar', 1050, 130, { dist: 80 }], ['sv', 'servo', 1000, 570]],
        wires: [['u.V5', 'so.+'], ['u.GN2', 'so.-'], ['u.D7', 'so.tr'], ['u.D6', 'so.ec'], ['u.D9', 'sv.sg'], ['u.V5', 'sv.+'], ['u.GN', 'sv.-']] },
      'phy-ohm': { sketch: SK_OHM, parts: [UNO, ['pt', 'pot', 330, 580, { nom: 1000, pos: 0.5 }], ['rx', 'res', 590, 580, { nom: 470, tol: 0.03 }], ['rs', 'res', 850, 580, { nom: 100, tol: 0 }]],
        wires: [['u.GN', 'pt.a'], ['u.V5', 'pt.b'], ['pt.w', 'rx.a'], ['rx.a', 'u.A0'], ['rx.b', 'rs.a'], ['rs.a', 'u.A1'], ['rs.b', 'u.GN']] },
      'phy-rc': { sketch: SK_RC, parts: [UNO, ['r', 'res', 560, 580, { nom: 10000, tol: 0 }], ['c', 'cap', 820, 580, { c: 100 }]],
        wires: [['u.A2', 'r.a'], ['r.b', 'c.a'], ['c.a', 'u.A0'], ['c.b', 'u.GN']] },
      'phy-led': { sketch: SK_LEDVF, parts: [UNO, ['pt', 'pot', 330, 580, { nom: 1000, pos: 0.3 }], ['r', 'res', 590, 580, { nom: 220, tol: 0 }], ['d', 'led', 850, 580, { col: 0 }]],
        wires: [['u.GN', 'pt.a'], ['u.V5', 'pt.b'], ['pt.w', 'r.a'], ['r.a', 'u.A1'], ['r.b', 'd.a'], ['d.a', 'u.A0'], ['d.k', 'u.GN']] },
      'phy-solar': { sketch: SK_SOLAR, parts: [UNO, ['s', 'solar', 260, 570], ['pt', 'pot', 560, 590, { nom: 470, pos: 0.4 }], ['rs', 'res', 840, 590, { nom: 47, tol: 0 }]],
        wires: [['s.-', 'u.GN'], ['s.+', 'u.A0'], ['s.+', 'pt.a'], ['pt.w', 'rs.a'], ['rs.a', 'u.A1'], ['rs.b', 'u.GN']] },
      'phy-sound': { sketch: SK_SOUND, parts: [UNO, ['so', 'sonar', 1050, 130, { dist: 100 }]],
        wires: [['u.V5', 'so.+'], ['u.GN2', 'so.-'], ['u.D7', 'so.tr'], ['u.D6', 'so.ec']] }
    });
    const SK_POT = `// 가변저항의 가운데 다리 전압을 읽어 손잡이 위치를 구합니다.
void setup() {
  Serial.begin(9600);
}
void loop() {
  int raw = analogRead(A0);                  // 0 ~ 1023
  Serial.print("A0 = ");
  Serial.print(raw);
  Serial.print("   ");
  Serial.print(raw * 5.0 / 1023);
  Serial.println(" V");
  delay(500);
}
`;
    const SK_VCAP = `// 가변 콘덴서의 용량 재기: 22 pF 기준 콘덴서와 5 V를 나눠 갖는 방법
const int SEND = 7;
const float CREF = 22.0;                     // 기준 콘덴서(pF)

void setup() {
  Serial.begin(9600);
}
void loop() {
  pinMode(A0, OUTPUT);  digitalWrite(A0, LOW);     // 두 콘덴서를 모두 방전
  pinMode(SEND, OUTPUT); digitalWrite(SEND, LOW);
  delay(10);
  pinMode(A0, INPUT);
  digitalWrite(SEND, HIGH);                          // 직렬로 이은 두 콘덴서에 5 V
  int raw = analogRead(A0);                          // 가변 콘덴서에 걸린 전압
  float cv = CREF * (1023 - raw) / raw;
  Serial.print("A0 = ");
  Serial.print(raw);
  Serial.print("   용량 = ");
  Serial.print(cv);
  Serial.println(" pF");
  delay(500);
}
`;
    EX['ard-pot'] = { speed: 1, sketch: SK_POT }; EX['ard-vcap'] = { speed: 1, sketch: SK_VCAP };
    const ARD_GROUPS = [
      ['기초', [['ard-blink', 'LED 깜빡이기 (Blink)', 'delay 값을 바꿔 깜빡이는 빠르기를 바꿔 보세요.'], ['ard-fade', 'LED 서서히 밝아지기 (PWM)', 'analogWrite 값이 0에서 255까지 변해요. 변하는 폭을 바꿔 보세요.'], ['ard-traffic', '신호등', '초록·노랑·빨강이 켜지는 시간을 바꿔 보세요.'], ['ard-sos', '모스 부호 SOS', '함수를 이용해 다른 글자의 신호도 만들어 보세요.'], ['ard-button', '버튼으로 LED 켜고 끄기', '버튼을 눌렀다 떼며 켜짐 상태가 바뀌는지 봐요.'], ['ard-serial', '시리얼로 LED 밝기 조절', '아래 입력창에 0~255 숫자를 보내요.']]],
      ['센서와 출력', [['ard-pot', '가변저항 값 읽기', '① → + 레일(5 V), ② → A0, ③ → − 레일(GND). 손잡이를 돌리며 시리얼 모니터를 봐요.'], ['ard-vcap', '가변 콘덴서 용량 재기', 'D7 → 22 pF → A0 → 가변 콘덴서 → GND. 조절 나사를 돌려 용량을 읽어요. 실제 판은 구멍과 핀의 용량(수~수십 pF)이 더해져요.'], ['ard-ldr', '조도센서로 LED 밝기 조절', '조도센서를 눌러 밝기를 바꿔요.'], ['ard-bar', '가변저항 막대 표시기', '가변저항 손잡이를 움직여 켜지는 LED 수를 바꿔요.'], ['ard-melody', '버튼 누르면 연주하기', '🔊 부저 소리를 켜고 버튼을 길게 눌러요.'], ['ard-reaction', '반응 속도 재기', 'LED가 켜지면 재빨리 버튼을 누르고 시리얼 모니터를 봐요.'], ['ard-servo', '가변저항으로 서보 돌리기', '손잡이 위치와 서보 각도를 비교해요.'], ['ard-sonar', '초음파 거리계 + 부저', '초음파센서를 눌러 거리를 바꿔요.'], ['ard-park', '주차 거리 알림', '거리를 줄이며 초록 → 빨강 → 경고음 순서를 확인해요.'], ['ard-gate', '자동 차단기(초음파 + 서보)', '물체가 가까워지면 차단기가 열려요.'], ['ard-ntc', '서미스터 온도계', '온도 슬라이더를 30 °C 위로 올려요.'], ['ard-dht', '온습도센서 + LCD', '센서를 눌러 온도와 습도를 바꿔요.']]],
      ['물리 실험', [['phy-ohm', '옴의 법칙 자동 측정', '가변저항 손잡이를 바꾸며 시리얼 모니터의 V/I가 일정한지 확인해요.'], ['phy-rc', '축전기 충전·방전과 시간 상수', '63 %가 되는 시간을 R × C와 비교하고 R이나 C를 바꿔요.'], ['phy-led', 'LED 문턱 전압', '손잡이를 천천히 돌려 전류가 흐르기 시작하는 전압을 찾고 LED 색을 바꿔요.'], ['phy-solar', '태양전지 전압–전류–전력', '손잡이를 바꾸며 전력이 가장 큰 곳을 찾고, 빛 세기를 바꿔 비교해요.'], ['phy-sound', '초음파로 소리의 속력 구하기', '센서의 거리를 코드의 DIST_CM과 같게 맞추고 속력을 읽어요. 이 가상 센서는 소리의 속력을 343 m/s로 정해 두었어요.']]]
    ];
    /* 브레드보드 배선. 판 가운데 (560, 230), 열 c 의 x = 270 + 20(c−1), 행 c=160 · e=200 · h=300 · j=340 */
    const BREAD = ['bd', 'bread', 560, 230], BUNO = ['u', 'uno', 560, 730];
    const out = (pin) => ({ parts: [['r', 'res', 340, 280, { nom: 220, tol: 0 }], ['d', 'led', 480, 300, { col: 0 }]], wires: [['u.' + pin, 'bd.j1'], ['bd.j15', 'bd.bn15'], ['bd.bn3', 'u.GN2']] });
    /* 판에 꽂는 소자(가로): 다리 간격 7열. 왼쪽 다리의 열 c, 행 g(y 280) 또는 h(y 300) */
    const at = (key, type, c, row, props) => [key, type, 270 + 20 * (c - 1) + 70, row === 'g' ? 280 : 300, props || {}];
    const RS = (key, c, row, nom) => at(key, 'res', c, row, { nom, tol: 0 });
    const onBread = (name, parts, wires) => Object.assign(EX[name], { parts: [BREAD, BUNO, ...parts], wires });
    const GND = ['bd.bn3', 'u.GN2'], V5 = ['u.V5', 'bd.bp2'];
    const chain = pin => ({ parts: [RS('r', 1, 'g', 220), at('d', 'led', 8, 'h', { col: 0 })], wires: [['u.' + pin, 'bd.j1'], ['bd.j15', 'bd.bn15'], GND] });
    const L8b = chain('D8'), L9b = chain('D9');
    ['ard-blink', 'ard-sos'].forEach(k => onBread(k, L8b.parts, L8b.wires));
    ['ard-fade', 'ard-serial'].forEach(k => onBread(k, L9b.parts, L9b.wires));
    ['ard-button', 'ard-reaction'].forEach(k => onBread(k, [...L8b.parts, at('b', 'btn', 17, 'g')], [...L8b.wires, ['u.D12', 'bd.j17'], ['bd.j24', 'bd.bn24']]));
    /* 분압 회로: 5 V → 센서 → A0 → 10 kΩ → GND */
    /* 판에 바로 꽂는 배치: 다리는 f 행(y 260), 첫 다리의 열 c, 몸체 가운데까지 half */
    const fit = (key, type, c, half, props) => [key, type, 270 + 20 * (c - 1) + half, 260, props || {}];
    const div = (kind, props) => ({ parts: [fit('q', kind, 18, 20, props), RS('rr', 20, 'h', 10000)], wires: [V5, ['bd.g18', 'bd.bp18'], ['bd.j20', 'u.A0'], ['bd.j27', 'bd.bn27'], ['bd.bn28', 'u.GN']] });
    const LDR = div('ldr', { lux: 0.7 }), NTC = div('ntc', { temp: 25 });
    onBread('ard-ldr', [...L9b.parts, ...LDR.parts], [...L9b.wires, ...LDR.wires]);
    onBread('ard-ntc', [...L8b.parts, ...NTC.parts], [...L8b.wires, ...NTC.wires]);
    onBread('ard-melody', [at('b', 'btn', 1, 'g'), at('bz', 'buzz', 16, 'h')], [['u.D12', 'bd.j1'], ['bd.j8', 'bd.bn8'], ['u.D8', 'bd.i16'], ['bd.j23', 'bd.bn23'], GND]);
    /* LED 여러 개: 열마다 LED 를 홈에 걸쳐 세우고(b → g), 그 아래 220 Ω 을 GND 레일까지(f → −) 세운다 */
    const cols = list => ({
      parts: [].concat(...list.map(([, c, col], i) => [['d' + i, 'led', 270 + 20 * (c - 1), 210, { col, rot: 90 }], ['r' + i, 'res', 270 + 20 * (c - 1), 330, { nom: 220, tol: 0, rot: 90 }]])),
      wires: list.map(([pin, c], i) => ['u.' + pin, 'bd.' + ['e', 'c', 'a', 'c', 'e'][i] + c])
    });
    const traffic = cols([['D10', 5, 0], ['D9', 15, 1], ['D8', 25, 2]]);
    onBread('ard-traffic', traffic.parts, [...traffic.wires, GND]);
    const bars = cols([['D8', 2, 2], ['D9', 6, 2], ['D10', 10, 1], ['D11', 14, 1], ['D12', 18, 0]]);
    const pot = (c, nom, pos) => fit('pt', 'pot', c, 40, { nom, pos });
    onBread('ard-bar', [...bars.parts, pot(23, 10000, 0.4)], [...bars.wires, ['bd.bn1', 'u.GN2'], V5, ['bd.g23', 'bd.bp23'], ['bd.j25', 'u.A0'], ['bd.g27', 'bd.bn27']]);
    /* 모듈(서보·초음파·LCD 등)은 판 오른쪽에 두고 전원은 레일에서 가져온다 */
    const power = [V5, ['u.GN', 'bd.bn5']];
    const sonar = (c, dist) => fit('so', 'sonar', c, 30, { dist });
    const sonarWires = c => [['bd.g' + c, 'bd.bp' + c], ['bd.j' + (c + 1), 'u.D7'], ['bd.j' + (c + 2), 'u.D6'], ['bd.g' + (c + 3), 'bd.bn' + (c + 3)]];
    const park = cols([['D10', 2, 2], ['D9', 6, 0]]);
    onBread('ard-park', [...park.parts, at('bz', 'buzz', 7, 'h'), sonar(20, 80)], [...park.wires, ['u.D8', 'bd.j7'], ['bd.j14', 'bd.bn14'], ...power, ...sonarWires(20)]);
    onBread('ard-sonar', [at('bz', 'buzz', 1, 'h'), sonar(13, 60)], [['u.D8', 'bd.j1'], ['bd.j8', 'bd.bn8'], ...power, ...sonarWires(13)]);
    onBread('phy-sound', [sonar(13, 100)], [...power, ...sonarWires(13)]);
    const servo = y => ['sv', 'servo', 1040, y, {}], servoWires = [['u.D9', 'sv.sg'], ['sv.+', 'bd.bp30'], ['sv.-', 'bd.bn26']];
    onBread('ard-gate', [sonar(13, 80), servo(150)], [...power, ...sonarWires(13), ...servoWires]);
    onBread('ard-servo', [pot(8, 10000, 0.5), servo(250)], [...power, ['bd.g8', 'bd.bp8'], ['bd.j10', 'u.A0'], ['bd.g12', 'bd.bn12'], ...servoWires]);
    onBread('ard-pot', [pot(12, 10000, 0.5)], [...power, ['bd.g12', 'bd.bp12'], ['bd.j14', 'u.A0'], ['bd.g16', 'bd.bn16']]);
    onBread('ard-vcap', [fit('vc', 'vcap', 12, 20, { pos: 0.5 }), ['cr', 'cap', 270 + 20 * 13 + 20, 300, { c: 22e-6, fit: 1 }]],
      [['u.GN', 'bd.bn5'], ['bd.g12', 'bd.bn12'], ['bd.j14', 'u.A0'], ['bd.j16', 'u.D7']]);
    onBread('ard-dht', [fit('dh', 'dht', 12, 20), ['lc', 'lcd', 1040, 320, {}]],
      [...power, ['bd.g12', 'bd.bp12'], ['bd.j13', 'u.D4'], ['bd.g14', 'bd.bn14'], ['lc.+', 'bd.bp30'], ['lc.-', 'bd.bn30'], ['u.A4', 'lc.sda'], ['u.A5', 'lc.scl']]);
    /* 가변저항 실험: ① → GND, ③ → 5 V (손잡이 방향 그대로), 저항·LED 는 가운데 다리 줄에서 이어 간다 */
    const potLow = [V5, ['u.GN', 'bd.bn5'], ['bd.g3', 'bd.bn3'], ['bd.g7', 'bd.bp7']];
    onBread('phy-ohm', [pot(3, 1000, 0.5), at('rx', 'res', 5, 'h', { nom: 470, tol: 0.03 }), RS('rs', 12, 'g', 100)], [...potLow, ['bd.j5', 'u.A0'], ['bd.i12', 'u.A1'], ['bd.j19', 'bd.bn19']]);
    onBread('phy-led', [pot(3, 1000, 0.3), RS('r', 5, 'h', 220), at('d', 'led', 12, 'g', { col: 0 })], [...potLow, ['bd.j5', 'u.A1'], ['bd.i12', 'u.A0'], ['bd.j19', 'bd.bn19']]);
    onBread('phy-solar', [['s', 'solar', 120, 270, {}], pot(8, 470, 0.4), RS('rs', 10, 'h', 47)],
      [['s.-', 'bd.bn2'], ['s.+', 'bd.i8'], ['bd.j8', 'u.A0'], ['bd.j10', 'u.A1'], ['bd.j17', 'bd.bn17'], ['bd.bn5', 'u.GN']]);
    onBread('phy-rc', [RS('r', 5, 'g', 10000), at('c', 'cap', 12, 'h', { c: 100 })], [['u.A2', 'bd.j5'], ['bd.j12', 'u.A0'], ['bd.j19', 'bd.bn19'], ['bd.bn5', 'u.GN']]);
    const GROUPS = AM ? ARD_GROUPS : CIRCUIT_GROUPS;
    ARD_GROUPS.concat(CIRCUIT_GROUPS).forEach(g => g[1].forEach(([k, , tip]) => { if (EX[k]) EX[k].tip = tip; }));
    { const sel = $('fl-axsel'), head = new Option(AM ? '🧪 아두이노 예제…' : '🧪 예제 회로…', ''); sel.appendChild(head);
      GROUPS.forEach(([name, list]) => { const g = document.createElement('optgroup'); g.label = window.CRI ? CRI.t(name) : name; list.forEach(([k, t]) => g.appendChild(new Option(t, k))); sel.appendChild(g); }); }

    /* 바늘 애니메이션 */
    let last = performance.now();
    (function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!host.hidden && S.run && hasDyn()) simStep(dt);
      if (!host.hidden) for (const id in needles) {
        const n = needles[id]; if (!n || !n.el || !n.el.isConnected) continue;
        const k = Math.min(1, dt * 9); n.ang += (n.target - n.ang) * k;
        n.el.setAttribute('transform', `rotate(${n.ang} 0 ${n.cy})`);
      }
      requestAnimationFrame(loop);
    })(last);


    /* ---------- 사용 안내 (한국어 / English) ---------- */
    const GUIDE = {
      ko: `<h3>1. 시작하기</h3><ol><li>왼쪽 <b>부품 상자</b>에서 부품을 보드로 끌어다 놓습니다(누르면 자동 배치). 저항·축전기·코일 등은 <b>값을 먼저 고른 뒤</b> 놓습니다.</li>
<li>부품 끝의 <b>동그란 단자</b>를 끌어 다른 단자에 놓으면 <b>도선</b>이 이어집니다(두 단자를 차례로 탭해도 됩니다). 전지(+)는 빨강, (−)는 검정으로 칠해집니다.</li>
<li><b>스위치를 닫으면</b>(레버 클릭) 전류가 흐릅니다. 전류계는 재려는 곳과 <b>직렬</b>, 전압계는 <b>병렬</b>로 연결하고, 계기의 (+)는 전지 (+)쪽에 둡니다.</li>
<li>값은 계기에서 읽고, 오른쪽 <b>측정 기록</b> 표에 적습니다. </li>
<li>막막하면 예제 목록에서 하나를 불러 보세요.</li></ol>
<h3>2. 부품 조작</h3><ul><li><b>이동</b>: 부품 끌기 · <b>회전</b>: 선택 후 <kbd>R</kbd> 또는 ⟳ 회전 · <b>삭제</b>: 선택 후 <kbd>Delete</kbd>, 선택 삭제 단추, 또는 부품 상자 쪽으로 끌어 놓기 · 도선은 눌러서 선택 후 삭제.</li>
<li><b>값 바꾸기</b>: 부품을 누르면 옆에 편집 창이 뜹니다. 목록에서 고르거나 숫자를 직접 입력합니다(저항 1 Ω~1 MΩ, 축전기, 코일, 교류전원, 전구·LED 종류, 가변저항 손잡이).</li></ul>
<h3>3. 부품 설명</h3><table><tr><th>부품</th><th>설명</th></tr>
<tr><td>건전지</td><td>1.5 V 건전지를 1~6개(− / + 단추). 내부 저항이 있어 전류가 클수록 단자 전압이 내려갑니다.</td></tr>
<tr><td>교류전원</td><td>최댓값(V)과 진동수(Hz) 설정. 실효값 = 최댓값/√2.</td></tr>
<tr><td>태양전지</td><td>빛을 받으면 전압이 생깁니다(개방 전압 약 3 V, 단락 전류 약 30 mA). 부품을 눌러 빛 세기를 바꿉니다.</td></tr>
<tr><td>스위치</td><td>단투(열림/닫힘), 쌍투(레버로 ①↔② 전환).</td></tr>
<tr><td>저항</td><td>색띠로 값을 읽을 수 있습니다(위 막대의 "저항 값 가리기"). 오차 ±5 %, 정격 ¼ W — 넘으면 🔥 경고.</td></tr>
<tr><td>가변저항</td><td>손잡이 슬라이더로 위치 조절. 가운데 단자까지 쓰면 분압, 한쪽 끝에 이으면 가변저항.</td></tr>
<tr><td>전구</td><td>정격(예: 2.5 V 0.3 A) 안에서 밝기가 전력에 비례합니다. 정격의 2배 전력이면 끊어집니다(눌러서 교체).</td></tr>
<tr><td>축전기·코일</td><td>직류에서는 충전·전류 증가가 서서히 일어납니다(시간 변화). 코일에는 권선 저항 10 Ω가 있고 0.5 A를 넘으면 경고.</td></tr>
<tr><td>다이오드·LED</td><td>A(+)에서 K(−) 방향으로만 전류가 흐릅니다. LED는 보호 저항 없이 쓰면 타 버립니다.</td></tr></table>
<h3>4. 계기 읽기</h3><ul><li><b>범위</b> 단추로 눈금을 바꿉니다(전류계 30 mA / 300 mA / 3 A, 전압계 3 V / 15 V). 범위를 넘으면 경고가 뜨고, 바늘이 반대로 가면 (+)(−)를 바꿔 연결하세요.</li>
<li><b>DC / AC</b>: 교류 회로에서 DC는 평균값(거의 0), AC는 실효값을 보여 줍니다.</li>
<li><b>교류 전용 계기</b>: 부품 상자 맨 아래의 '교류 전류계·교류 전압계'는 항상 실효값(~AC)을 읽고 (+)(−) 극성이 없어서 바늘이 거꾸로 가지 않습니다.</li>
<li>계기도 회로에 영향을 줍니다(전류계 내부 저항, 전압계 입력 저항).</li></ul>
<h3>5. 시간 변화와 스코프</h3><ul><li>축전기·코일·교류전원이 있으면 시간이 흐르고, 아래에 <b>시간 그래프</b>(전압계·전류계·교류전원 파형)가 나옵니다.</li>
<li><b>속도</b>(1/100배~100배), <b>화면 시간</b>(5 ms~5 s), ⏸ 멈춤, ↺ 방전·처음으로(축전기 방전, 시간 0)를 사용합니다.</li>
<li>교류전원을 놓으면 화면 시간이 <b>교류 3주기(자동)</b>로 맞춰져서 파형이 멈춘 듯 또렷하게 보입니다. 세로 점선은 T/4(위상 90°)마다 있고, 2·3·5·10주기로 바꿀 수 있습니다.</li>
<li><b>📐 위상차 분석</b>: 교류전원과 저항·코일·축전기가 있으면 그래프 아래에 전압과 전류의 위상차 φ(+이면 전류가 앞섬), 리액턴스(V/I), 역률이 표로 나오고, 전압·전류를 겹친 그래프와 벡터도로 확인합니다. 값은 안정된 뒤 최근 2주기를 분석한 것입니다.</li>
<li>위상 패널의 더 많은 기능: <b>그래프 모양</b>에서 X–Y(전압–전류 타원) 보기, <b>벡터 회전</b>으로 돌아가는 화살표와 사인파의 관계 보기, 그래프를 두 번 눌러 Δt·위상·진동수 재기, 직렬 회로의 <b>진동수–전류·위상차 이론 곡선</b>(공진). 코일을 눌러 <b>이상적 코일</b>(권선 저항 0)로, 교류전원을 눌러 <b>사각파·삼각파</b>로 바꿀 수 있습니다(사각파·삼각파에서는 위상 패널이 숨겨집니다).</li>
<li><b>변압기</b>: 부품 상자의 '변압기'는 1차·2차 코일이 철심으로 묶인 부품입니다(점 찍힌 단자끼리 같은 극성). 변압기를 눌러 권선 수(100~800회)와 철심(결합 계수)을 바꿉니다. 교류전원에 연결하면 그래프 아래에 <b>🔌 변압기 분석</b>이 나와 1차·2차 전압·전류·전력, 전압비와 권선 수 비, 효율을 비교합니다. 2차 코일을 열어 두면(부하 없음) 유도 기전력만 생기고 전류는 흐르지 않습니다. 직류에서는 변압기가 작동하지 않습니다.</li></ul>
<h3>6. 회로도 보기</h3><p>"🔌 회로도 보기"는 연결된 회로를 교과서 모양(전지 왼쪽, 부품 위쪽 가로줄, 병렬은 사다리)으로 자동 정리합니다. 브리지 회로처럼 직·병렬로 나눌 수 없으면 보드 배치 그대로 그리고 이유를 알려 줍니다.</p>
<h3>7. 기록과 제출</h3><ul><li><b>지금 값 기록</b>: 계기마다 한 줄씩 추가됩니다. 아날로그 계기는 눈금을 읽어 직접 적으세요(단위를 생략하면 계기 단위로 봅니다).</li>
<li>교사용 <b>이론값 보기</b>를 켜면 이론값과 오차(%)가 나옵니다(이상적인 계기·공칭 저항 기준, 시간 변화 회로는 제외).</li>
<li><b>회로 링크 복사</b>: 내 회로가 담긴 링크를 만들어 제출·공유합니다. <b>링크로 불러오기</b>로 열 수 있고, <b>보고서 복사</b>는 링크와 표를 함께 복사합니다.</li></ul>
<h3>8. 아두이노와 센서</h3><ol><li>부품 상자의 <b>아두이노 보드</b>(UNO R3·Nano·Mega 2560·Leonardo, 위의 [보드] 목록에서 선택)를 놓으면 아래에 <b>코드 창</b>이 나타납니다(또는 예제 목록에서 고릅니다). 핀(D2~D13, A0~A5, 5V, GND)의 동그란 단자에 도선을 이어 회로를 꾸밉니다.</li>
<li>코드 창에 스케치(setup/loop)를 쓰고 <b>▶ 업로드·실행</b>을 누르면 가상 아두이노가 코드를 실행합니다. 오류가 있으면 이유가 코드 창 위에 나옵니다. 보드의 빨간 <b>RESET</b> 단추 또는 ↺로 처음부터 다시 실행합니다.</li>
<li><b>센서·출력 부품</b>: 푸시버튼(<b>누르고 있는 동안</b> 연결), 조도센서 LDR(밝기 슬라이더), 서미스터(온도 슬라이더), 가변저항(분압 → analogRead), 초음파센서 HC-SR04(거리 슬라이더, VCC·GND·TRIG·ECHO 모두 연결), 서보모터(신호·+·−), 부저(🔊를 켜면 소리), LED(보호 저항 필수). 부품을 누르면 슬라이더가 떠요.</li>
<li>핀 하나는 최대 40 mA(권장 20 mA), 5 V 단자는 약 500 mA까지입니다. 넘으면 경고가 나옵니다. <b>GND를 꼭 이어야</b> 전류가 돌아옵니다. 센서 값은 <b>분압</b>으로 바뀐다는 점(5 V × R₂/(R₁+R₂))을 계기로 확인해 보세요.</li></ol>
<p><b>제출</b>: 위쪽 <b>📤 교사에게 제출</b>을 누르면 이름·반·제목·설명과 함께 회로(와 아두이노 코드), 회로 그림이 선생님께 전달됩니다. 다른 학생에게는 보이지 않아요.</p>
<p>추가 부품: <b>LCD 16×2(I2C)</b>는 VCC·GND에 이어 <b>SDA·SCL</b>(UNO·Nano는 A4·A5, Mega는 20·21, Leonardo는 2·3), <b>온습도센서 DHT</b>는 VCC·GND와 DATA를 디지털 핀에 이어요. 시리얼 모니터 아래 입력창으로 <b>Serial.parseInt()·readString()</b>에 값을 보낼 수 있어요.</p>
<p>지원하는 코드: 변수·배열·함수·if/for/while/do/switch, pinMode, digitalWrite/Read, analogRead/Write(PWM은 보드에서 ~ 표시가 있는 핀), delay, millis, map, constrain, random, tone/noTone, pulseIn, Servo(attach/write), Serial(print·println·available·read·parseInt·readString), LiquidCrystal_I2C, DHT(readTemperature·readHumidity). 지원하지 않는 것: 클래스·포인터·구조체·2차원 배열·String 메서드·그 밖의 라이브러리(병렬 LiquidCrystal 등). 두 정수를 나누면 몫의 소수 부분을 버립니다. 실수는 소수 둘째 자리까지 출력합니다.</p>
<h3>9. 문제가 생기면</h3><ul><li><b>선이 엉킬 때</b>: 도선을 <b>두 번 누르거나</b> 도선을 고른 뒤 [● 분기점 추가]. 분기점은 <b>끌면 옮겨지고, 누른 뒤 다른 단자를 누르면</b> 도선이 더 이어져요. 다른 단자에서 끌어 도선 위에 놓아도 생깁니다. [✨ 선 정리]는 한 단자에 몰린 선을 자동으로 모읍니다.</li><li>전류가 0: 스위치가 열렸거나 전지에서 나간 도선이 전지로 돌아오지 않은 것입니다.</li><li>"합선" 경고: 전류계를 병렬로 이었거나 도선이 전지 양쪽을 바로 이은 경우입니다. 스위치를 열고 확인하세요.</li><li>작업은 브라우저에 자동 저장됩니다. "모두 지우기"로 초기화.</li></ul>`,
      en: `<h3>1. Getting started</h3><ol><li>Drag parts from the <b>parts box</b> (left) onto the board (or tap one to auto-place it). For resistors, capacitors, coils etc., <b>pick the value first</b>, then place.</li>
<li>Drag a part's <b>round terminal</b> onto another terminal to make a <b>wire</b> (or tap two terminals in turn). Battery (+) wires are red, (−) wires are black.</li>
<li><b>Close the switch</b> (click the lever) and current flows. Connect an ammeter <b>in series</b> and a voltmeter <b>in parallel</b> with what you measure; connect each meter's (+) toward the battery (+).</li>
<li>Read the meters and write values in the <b>Measurement record</b> table. Stuck? Load an <b>example</b> from the list above the board.</li></ol>
<h3>2. Handling parts</h3><ul><li><b>Move</b>: drag · <b>Rotate</b>: select, then <kbd>R</kbd> or ⟳ · <b>Delete</b>: select then <kbd>Delete</kbd>, the delete button, or drag the part back out of the board. Click a wire to select and delete it.</li>
<li><b>Change a value</b>: click a part and an editor pops up next to it. Choose from the list or type a number (resistor 1 Ω–1 MΩ, capacitor, coil, AC source, bulb/LED type, rheostat knob).</li></ul>
<h3>3. Parts</h3><table><tr><th>Part</th><th>Notes</th></tr>
<tr><td>Battery</td><td>1–6 cells of 1.5 V (− / + buttons). It has internal resistance, so terminal voltage drops at high current.</td></tr>
<tr><td>AC source</td><td>Set peak voltage (V) and frequency (Hz). RMS = peak/√2.</td></tr>
<tr><td>Solar cell</td><td>Produces a voltage under light (open-circuit about 3 V, short-circuit about 30 mA). Click it to change the light level.</td></tr>
<tr><td>Switch</td><td>SPST (open/closed) or SPDT (click the lever to toggle ①↔②).</td></tr>
<tr><td>Resistor</td><td>Read the value from the colour bands (tick "hide resistor values" above). ±5 % tolerance, ¼ W rating — beyond that you get a 🔥 warning.</td></tr>
<tr><td>Rheostat / potentiometer</td><td>Move the knob slider. Using the middle terminal makes a voltage divider; wiring only one end makes a variable resistor.</td></tr>
<tr><td>Bulb</td><td>Brightness follows power within its rating (e.g. 2.5 V 0.3 A). At twice the rated power it burns out (click it to replace).</td></tr>
<tr><td>Capacitor, coil</td><td>With DC, charging and current growth happen gradually over time. The coil has 10 Ω winding resistance and warns above 0.5 A.</td></tr>
<tr><td>Diode, LED</td><td>Current flows only from A (anode) to K (cathode). An LED without a series resistor burns out.</td></tr></table>
<h3>4. Reading meters</h3><ul><li>Use the <b>range</b> button (ammeter 30 mA / 300 mA / 3 A, voltmeter 3 V / 15 V). Over-range gives a warning; if the needle goes backwards, swap the (+)/(−) connections.</li>
<li><b>DC / AC</b>: in an AC circuit, DC shows the average (≈0) and AC shows the RMS value.</li>
<li><b>AC-only meters</b>: the "AC ammeter / AC voltmeter" at the bottom of the parts box always read the RMS value (~AC) and have no (+)(−) polarity, so the needle never goes backwards.</li>
<li>Meters affect the circuit too (ammeter resistance, voltmeter input resistance).</li></ul>
<h3>5. Time behaviour and the scope</h3><ul><li>With a capacitor, coil or AC source, time runs and a <b>time graph</b> (voltmeters, ammeters, AC source waveform) appears below the board.</li>
<li>Use <b>speed</b> (1/100× – 100×), <b>time window</b> (5 ms – 5 s), ⏸ pause, and ↺ discharge/restart (discharges capacitors, resets time to 0).</li>
<li>When you add an AC source the time window is set to <b>3 AC cycles (auto)</b>, so the waveform looks steady and clear. Dotted lines mark every T/4 (90° of phase); you can switch to 2, 3, 5 or 10 cycles.</li>
<li><b>📐 Phase analysis</b>: with an AC source and a resistor, coil or capacitor, a table below the graph shows the phase difference φ (positive = current leads), reactance (V/I) and power factor, plus an overlay graph and a phasor diagram. Values come from the last 2 cycles after the circuit settles.</li>
<li>More in the phase panel: an X–Y (voltage–current ellipse) view under <b>Graph type</b>, <b>Rotate phasors</b> to relate the turning arrows to the sine wave, click the graph twice to measure Δt, phase and frequency, and theoretical <b>current / phase versus frequency</b> curves for series circuits (resonance). Click a coil to make it an <b>ideal coil</b> (zero winding resistance) and the AC source to use a <b>square or triangle wave</b> (the phase panel is hidden for those).</li>
<li><b>Transformer</b>: the "Transformer" in the parts box has primary and secondary coils linked by an iron core (dotted terminals have the same polarity). Click it to change the number of turns (100–800) and the core (coupling coefficient). With an AC source, <b>🔌 Transformer analysis</b> appears below the graph and compares primary/secondary voltage, current and power, the voltage ratio versus the turns ratio, and the efficiency. With the secondary open (no load) only an induced EMF appears and no current flows. A transformer does not work with DC.</li></ul>
<h3>6. Circuit diagram</h3><p>"🔌 Circuit diagram" redraws your circuit in textbook style (source at left, parts along the top, parallel branches as a ladder). If it cannot be reduced to series/parallel (e.g. a bridge) it keeps your board layout and says why.</p>
<h3>7. Recording and submitting</h3><ul><li><b>Record values</b> adds one row per meter. For analogue meters, read the scale and type the value (if you omit the unit, the meter's unit is assumed).</li>
<li>With the teacher option <b>show theory</b>, you also get the theoretical value and the % error (ideal meters and nominal resistances; not for time-varying circuits).</li>
<li><b>Copy circuit link</b> creates a link that contains your circuit, for submitting or sharing; <b>load from link</b> opens it again. <b>Copy report</b> copies the link plus the table.</li></ul>
<h3>8. Arduino and sensors</h3><ol><li>Drag the <b>Arduino board</b> (UNO R3, Nano, Mega 2560 or Leonardo; pick it in the board list) onto the board and a <b>code panel</b> appears below (or load a <b>🧪 example circuit</b> above). Wire LEDs and sensors to the pin terminals (D2–D13, A0–A5, 5V, GND).</li>
<li>Write a sketch (setup/loop) and press <b>▶ Upload &amp; run</b>. Errors are explained above the editor. The red <b>RESET</b> button (or ↺) restarts the sketch.</li>
<li><b>Parts</b>: push button (connected <b>while held</b>), LDR (brightness slider), thermistor (temperature slider), potentiometer, HC-SR04 ultrasonic sensor (distance slider; connect VCC, GND, TRIG and ECHO), servo, buzzer (tick 🔊 for sound), LED (needs a series resistor).</li>
<li>One pin supplies at most 40 mA (20 mA recommended); the 5 V pin about 500 mA. Always connect <b>GND</b>.</li></ol>
<p>Supported code: variables, arrays, functions, if/for/while/switch, pinMode, digitalWrite/Read, analogRead/Write (PWM on 3, 5, 6, 9, 10, 11), delay, millis, map, constrain, random, tone, pulseIn, Servo, Serial.print/println. Not supported: classes, pointers, structs, 2-D arrays, String methods, external libraries.</p>
<h3>9. Troubleshooting</h3><ul><li>Zero current: the switch is open, or the wire leaving the battery never returns to it.</li><li>"Short circuit" warning: an ammeter is connected in parallel, or a wire joins both battery terminals. Open the switch and check.</li><li>Your work is saved automatically in the browser. "Clear all" resets it.</li></ul>
<p style="color:#6b7a8c;font-size:.9em">Note: the lab's buttons and labels are in Korean; this guide explains each of them.</p>`
    };
    const gd = document.createElement('div'); gd.className = 'fl-gd'; gd.hidden = true;
    gd.innerHTML = '<div class="fl-gb" role="dialog" aria-modal="true"><div class="fl-gh"><b id="fl-gt"></b><button data-l="ko">한국어</button><button data-l="en">English</button><button id="fl-gx">✕</button></div><div class="fl-gc" id="fl-gc"></div></div>';
    host.appendChild(gd);
    let glang = 'ko'; try { glang = localStorage.getItem('circuitLab-lang') || (window.CRI && CRI.en ? 'en' : 'ko'); } catch (e) { }
    function showGuide(l) {
      if (l) { glang = l; try { localStorage.setItem('circuitLab-lang', l); } catch (e) { } }
      gd.hidden = false; $('fl-gc').innerHTML = GUIDE[glang]; $('fl-gc').scrollTop = 0;
      $('fl-gt').textContent = glang === 'ko' ? (AM ? '📖 아두이노 가상 실험실 사용 안내' : '📖 회로 가상 실험실 사용 안내') : (AM ? '📖 Arduino lab: user guide' : '📖 Circuit lab: user guide');
      if (!AM) $('fl-gc').innerHTML = GUIDE[glang].replace(/<h3>8\.[\s\S]*?(?=<h3>9\.)/, '').replace('<h3>9.', '<h3>8.');
      gd.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', b.dataset.l === glang));
    }
    gd.addEventListener('click', e => { if (e.target === gd || e.target.id === 'fl-gx') gd.hidden = true; else if (e.target.dataset && e.target.dataset.l) showGuide(e.target.dataset.l); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !gd.hidden) gd.hidden = true; });
    $('fl-guide').addEventListener('click', () => showGuide());
    host.querySelector('#fl-guide2').addEventListener('click', e => { e.preventDefault(); showGuide(); });

    /* ---------- 단독 실행: 항상 열려 있다 ---------- */
    host.hidden = false;
    if (AID) {
      const bar = $('fl-assign'); bar.hidden = false; bar.textContent = '📝 과제 제출용으로 열었어요. 다 만든 뒤 [📤 교사에게 제출]을 누르세요.';
      fetch(SUBMIT_URL.replace('submit', 'assign/' + AID)).then(r => r.json()).then(j => {
        if (!j.ok) { bar.textContent = '⚠ ' + j.msg; return; }
        ATITLE = j.title; say2(bar, j.open ? '📝 과제' : '⚠ 마감된 과제예요', j.title);
        if (j.open) bar.append(' ', Object.assign(document.createElement('span'), { textContent: '— 다 만든 뒤 [📤 교사에게 제출]을 누르세요.' }));
      }).catch(() => { });
    }
    load();
    if (S.parts.some(q => q.type === 'acv')) { if (S.win === 0) S.win = -3; if (S.speed > 0.1) S.speed = 0.1; }   // 저장분을 불러와도 교류는 주기 단위로 보여 준다
    if (!AM && movedArd) { const tip = $('fl-tip'); tip.hidden = false; tip.innerHTML = '🤖 아두이노로 만들던 작업은 <a href="' + ARDPAGE + '">아두이노 가상 실험실</a>로 옮겨 두었어요.'; } if (S.parts.length) { S.parts.forEach(p => { if (p.range === undefined && (isA(p) || isV(p))) p.range = 0; }); }
    root.CircuitLab = { example, loadExample, ardUpload, loadCircuit, encCircuit, state: S, analyze: () => analyze(S.parts, S.wires) };
    { const hm = location.hash.match(/(?:free|lab)=([A-Za-z0-9_-]+)/); if (hm) { try { loadCircuit(decCircuit(hm[1])); } catch (e) { } } }
    syncEd(); update(); if (S.sketch && uno() && /[?&]run\b/.test(location.search)) ardUpload();
  }
})(typeof window !== 'undefined' ? window : globalThis);

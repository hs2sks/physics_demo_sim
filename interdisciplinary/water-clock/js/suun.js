// 수운의상대: 모든 움직임을 '몇 번째 칸의 어디(u)' 하나에서 계산한다
export function suun(kit) {
  const { THREE, scene, parts, part, add, box, cyl, rod, mat, glass, V, clamp, seg, WOOD, BRONZE, COPPER, IRON, setT } = kit;
  const PERIOD = 4, N = 6, END = PERIOD * N, D = Math.PI / 180;
  const CX = 0.4, CY = 3, R = 2.2, FILL = 40 * D;                       // 바퀴 중심·반지름·물 받는 각
  const S = V(CX + R * Math.cos(FILL), CY + R * Math.sin(FILL));        // 물 받는 물받이 자리
  const line = (g, color = 0x222222) => { const geo = new THREE.BufferGeometry(); g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color }))); return geo; };
  const bar = (g, c, len, w = 0.09) => box(g, len, w, 0.12, c, 0, 0);
  const span = (o, a, b) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.x = a.distanceTo(b) / o.geometry.parameters.width; o.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); };

  let g = part("천지·평수호(물 공급)", "위의 큰 물통(천지)에서 일정 수위 통(평수호)으로 물을 보냅니다. 평수호의 수위가 일정하므로 물받이로 떨어지는 유량도 일정합니다.", "a", [2.6, 1, 0], [4, 7, 0.5]);
  box(g, 1, 0.8, 0.8, BRONZE, 4.1, 6.7).name = "tank-big"; box(g, 0.8, 0.7, 0.7, 0x5b6b7a, 3.2, 5.6).name = "tank-small";
  rod(g, V(3.8, 6.4), V(3.4, 5.95), 0.07, mat(BRONZE)); rod(g, V(2.9, 5.35), V(S.x + 0.08, 5.05), 0.07, mat(BRONZE));
  for (const [x, y] of [[4.1, 6.3], [3.2, 5.25]]) rod(g, V(x, 0, -0.55), V(x, y, -0.55), 0.08, mat(WOOD)).userData.nopick = true;
  const stream = cyl(g, 0.045, 1, mat(0x3b82f6), S.x + 0.08, 4.8); stream.userData.nopick = true;

  g = part("추륜(樞輪, 구동 바퀴)", "둘레에 물받이를 단 큰 바퀴입니다. 물받이 하나가 찰 때마다 한 칸(10°)씩만 돕니다. 자료는 지름 약 3.4 m, 물받이 36개로 적었습니다.", "a", [-1.6, -1, 1.6], [CX - 1.2, CY - 1.2, 0.4]);
  const wheel = new THREE.Group(); wheel.position.set(CX, CY, 0); g.add(wheel);
  for (const r of [R - 0.45, 0.35]) add(wheel, new THREE.TorusGeometry(r, 0.07, 8, 72), mat(WOOD)).name = "wheel-part";
  for (let i = 0; i < 12; i++) rod(wheel, V(0, 0, 0), V((R - 0.45) * Math.cos(i * 30 * D), (R - 0.45) * Math.sin(i * 30 * D)), 0.05, mat(WOOD)).name = "wheel-part";
  wheel.name = "wheel";
  for (let k = 0; k < 36; k++) for (const [deg, r] of [[40, R - 0.05], [52.5, R + 0.3]]) { const a = (deg + 10 * k) * D; rod(wheel, V((R - 0.45) * Math.cos(a), (R - 0.45) * Math.sin(a), -0.22), V(r * Math.cos(a), r * Math.sin(a), -0.22), 0.025, mat(WOOD)); }
  rod(wheel, V(0, 0, -1), V(0, 0, 0.2), 0.12, mat(IRON));

  g = part("물받이(受水壺) 36개", "평수호의 물을 받습니다. 가득 차면 무게로 아래 저울대를 누릅니다. 물받이가 따로 기우는지는 복원안이 갈리며, 이 그림은 ‘기우는’ 안을 골랐습니다.", "b", [1.8, -2, 1.6], [CX + R + 0.3, CY - 0.5, 0.3]);
  const scoops = Array.from({ length: 36 }, (_, k) => { const s = new THREE.Group(); g.add(s);
    s.scale.setScalar(0.68);
    box(s, 0.3, 0.06, 0.34, BRONZE, 0, -0.15).name = "scoop-part"; for (const x of [-0.15, 0.15]) box(s, 0.05, 0.3, 0.34, BRONZE, x, 0).name = "scoop-part"; box(s, 0.3, 0.3, 0.04, BRONZE, 0, 0, -0.17).name = "scoop-part"; s.name = "scoop";
    const w = box(s, 0.24, 0.24, 0.3, 0x3b82f6, 0, 0); w.userData.nopick = true; s.userData.water = w; return s; });
  const pin = new THREE.Group(); g.add(pin);
  const arm45 = new THREE.Group(); pin.add(arm45);
  box(arm45, 0.45, 0.04, 0.04, IRON, 0.225, -0.1, 0.36); const peg = cyl(arm45, 0.05, 0.19, mat(IRON), 0.45, -0.1, 0.36); peg.rotation.x = Math.PI / 2;

  g = part("쇠 발톱(撥牙)", "바퀴 둘레의 쇠못입니다. 위의 걸쇠가 이 못에 걸려 바퀴를 세워 둡니다.", "c", [-2.4, 0.6, 1.6], [CX - 1.9, CY + 1.9, 0.3]);
  const pinRing = new THREE.Group(); pinRing.position.set(CX, CY, 0); g.add(pinRing);
  const pins = Array.from({ length: 36 }, (_, k) => { const a = (52.5 + 10 * k) * D; return cyl(pinRing, 0.05, 0.4, mat(IRON), 0, 0, 0); });
  pins.forEach((o, k) => { const a = (52.5 + 10 * k) * D; o.position.set((R + 0.3) * Math.cos(a), (R + 0.3) * Math.sin(a), -0.06); o.rotation.x = Math.PI / 2; });

  g = part("격차(格叉)와 아래 저울대", "반대쪽에 추를 단 저울입니다. 물받이의 물 무게가 추를 이기는 순간 내려가, 정해진 양이 찼는지를 잽니다.", "a", [2.4, -0.4, 2], [S.x + 1.9, S.y - 0.2, 0.6]);
  const low = new THREE.Group(); low.position.set(S.x + 1.15, S.y - 0.18, 0.24); g.add(low);
  bar(low, WOOD, 1.6); box(low, 0.1, 0.06, 0.1, WOOD, -0.75, 0, 0.07); box(low, 0.3, 0.3, 0.2, IRON, 0.8, -0.1);

  g = part("관설(關舌, 멈춤 혀)", "물받이의 못이 이 혀를 칩니다. 바퀴를 풀어 주는 신호의 시작입니다.", "a", [2.4, -1.6, 2.4], [S.x + 0.4, S.y - 0.6, 0.6]);
  const tongue = new THREE.Group(); tongue.position.set(S.x + 1.3, S.y - 0.265, 0.45); g.add(tongue);
  bar(tongue, COPPER, 1.05).position.x = -0.525;

  g = part("연결대(天條)", "멈춤 혀의 움직임을 위의 저울대(천형)로 전합니다.", "a", [3.2, 0.6, 2.4], [S.x + 0.55, 5.4, 0.6]);
  const link = bar(g, IRON, 1, 0.05); link.position.z = 0.62;

  g = part("천형(天衡, 위 저울대)", "연결대가 한쪽을 당기면 반대쪽이 올라가 걸쇠를 들어 올립니다. 추가 있어 작은 힘으로 움직입니다.", "a", [0, 2.6, 2], [CX + 1.5, 6.6, 0.6]);
  const up = new THREE.Group(); up.position.set(CX + 1.5, 6.3, 0.45); g.add(up);
  const rodX = S.x + 0.3, armL = 1.5, armR = rodX - (CX + armL);
  bar(up, WOOD, armL + armR).position.x = (armR - armL) / 2; box(up, 0.26, 0.26, 0.18, IRON, armR, 0.18);
  rod(g, V(CX + 1.5, 0, -0.7), V(CX + 1.5, 6.3, -0.7), 0.09, mat(WOOD)).userData.nopick = true; rod(g, V(CX + 1.5, 6.3, -0.7), V(CX + 1.5, 6.3, 0.45), 0.05, mat(IRON)).userData.nopick = true;

  g = part("천관(天關, 위 걸쇠)", "바퀴 꼭대기의 못을 막아 바퀴를 세웁니다. 천형이 들어 올리면 못 하나가 지나가고, 다시 내려와 다음 못을 막습니다.", "a", [-1.2, 2.6, 1.6], [CX - 0.3, 6, 0.5]);
  const latch = box(g, 0.08, 0.6, 0.2, COPPER, CX, CY + 2.75);
  const latchLink = line(g);

  g = part("좌·우 천쇄(天鎖)", "바퀴가 거꾸로 돌지 않게 하는 걸쇠입니다. 못이 지나갈 때 들렸다가 다시 내려앉습니다. 위치는 모식입니다.", "c", [-3, 1.6, 1], [CX - 1.6, CY + 2.4, 0.4]);
  const pawls = [125, 65].map((a) => { const p = new THREE.Group(); p.position.set(CX + 2.67 * Math.cos(a * D), CY + 2.67 * Math.sin(a * D), 0); p.rotation.z = a * D; g.add(p); box(p, 0.34, 0.1, 0.1, COPPER, 0, 0); return p; });

  g = part("퇴수 수조(물 받아 모으기)", "내려온 물받이가 비운 물을 모읍니다. 모은 물은 다시 위로 올려 씁니다(올리는 바퀴는 생략).", "a", [0, -3, 0], [CX + 1.6, 0.5, 0.8]);
  box(g, 4.6, 0.15, 1.4, 0x5b6b7a, CX, 0.1); for (const z of [-0.7, 0.7]) box(g, 4.6, 0.45, 0.08, 0x5b6b7a, CX, 0.3, z); add(g, new THREE.BoxGeometry(4.4, 0.1, 1.2), glass(), CX, 0.3);

  g = part("천주(天柱)·천제(天梯)", "바퀴의 회전을 위층으로 전하는 세로축과 사슬입니다. 천제는 끝이 이어진 사슬로, 가장 이른 사슬 전동 그림으로 알려져 있습니다.", "a", [-3.2, 0, -1], [-2.9, 7.9, -0.6]);
  rod(g, V(CX, CY, -0.9), V(-3, CY, -0.9), 0.09, mat(IRON)); rod(g, V(-3, 0.3, -0.9), V(-3, 8, -0.9), 0.12, mat(WOOD));
  rod(g, V(-3, 8, -0.9), V(0, 8, -0.9), 0.07, mat(IRON));
  const loop = [V(-3.25, 8, -0.9), V(-1.25, 10.7, -0.9), V(-0.75, 10.7, -0.9), V(-2.75, 8, -0.9)];
  { const geo = line(g); geo.setFromPoints([...loop, loop[0]]); }
  const beads = Array.from({ length: 24 }, () => add(g, new THREE.SphereGeometry(0.07, 10, 8), mat(IRON)));

  g = part("혼상(渾象, 천구의)", "하늘의 별자리를 새긴 공입니다. 바퀴에 맞춰 돌아 지금 하늘의 모습을 보여 줍니다. 이 그림은 실제보다 훨씬 빠르게 그렸습니다.", "a", [0, 2.4, 2.6], [0.9, 8.4, 1]);
  const globe = new THREE.Group(); globe.position.set(0, 8, 0); g.add(globe);
  g.name = "globe-part"; add(globe, new THREE.SphereGeometry(0.9, 32, 20), mat(0x23395d));
  for (let i = 0; i < 40; i++) { const y = 1 - (i + 0.5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.4; add(globe, new THREE.SphereGeometry(0.035, 6, 5), mat(0xfff2a8), 0.92 * r * Math.cos(a), 0.92 * y, 0.92 * r * Math.sin(a)); }
  rod(g, V(0, 8, -0.9), V(0, 8, 0), 0.07, mat(IRON));

  g = part("혼의(渾儀, 관측 기구)", "꼭대기에서 고리와 관으로 천체를 관측합니다. 바퀴에 맞춰 돌아 별을 따라갑니다. 이 그림은 실제보다 훨씬 빠르게 그렸습니다.", "a", [0, 3.4, 0], [1.2, 11.6, 0.4]);
  const sphere = new THREE.Group(); sphere.position.set(-1, 10.9, 0); g.add(sphere);
  for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [1, 0.6]]) { const o = add(sphere, new THREE.TorusGeometry(0.95, 0.05, 8, 64), mat(BRONZE)); o.rotation.set(x, y, 0); o.name = "ring-part"; }
  rod(sphere, V(-0.7, -0.5, 0), V(0.7, 0.5, 0), 0.07, mat(BRONZE)).name = "ring-part";
  rod(g, V(-1, 9.5, 0), V(-1, 9.95, 0), 0.2, mat(BRONZE)).name = "ring-part"; sphere.name = "sphere"; g.name = "sphere-part";

  g = part("시보 인형 바퀴(사신)", "세로축에 층층이 달린 바퀴의 인형들이 문 앞에 차례로 나타나 종·북·징을 치거나 팻말을 보여 시각을 알립니다. 여기서는 3층만 모식으로 그렸습니다.", "a", [-1, -1, 3.4], [-3, 3.6, 1.2]);
  const jacks = [1.3, 2.7, 4.1].map((y) => { const j = new THREE.Group(); j.position.set(-3, y, 0.25); g.add(j);
    cyl(j, 0.7, 0.1, mat(WOOD), 0, 0);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = 0.55 * Math.sin(a), z = 0.55 * Math.cos(a);
      cyl(j, 0.14, 0.5, mat([0x8a2f2f, 0x2f5d8a, 0x2f6b5a][i % 3]), x, 0.32, z).name = "puppet"; add(j, new THREE.SphereGeometry(0.11, 12, 8), mat(0xf0c9a0), x, 0.7, z).name = "puppet"; }
    j.name = "jack";
    return j; });
  rod(g, V(-3, 0.3, -0.9), V(-3, 0.3, 0.25), 0.08, mat(IRON)); const axle = rod(g, V(-3, 0.3, 0.25), V(-3, 4.8, 0.25), 0.07, mat(IRON));

  g = part("목탑 겉틀", "높이 약 12 m의 3층 집입니다. 밖에서는 꼭대기의 혼의, 가운데층의 혼상, 아래층 문의 인형만 보이고 물바퀴는 숨어 있습니다. 모양은 모식입니다.", "c", [0, 0, -5], [3.5, 9.9, 1.5]);
  const shell = g, skin = [];
  const panel = (x0, x1, y0, y1, z, c, d = 0.08) => { const o = box(g, x1 - x0, y1 - y0, d, c, (x0 + x1) / 2, (y0 + y1) / 2, z); o.material.transparent = true; o.name = "panel"; skin.push(o); return o; };
  for (const [x0, x1, y0, y1] of [[-4.5, -3.9, 0, 9.4], [-3.9, -2.1, 0, 1.1], [-3.9, -2.1, 5.2, 9.4], [-2.1, -1.3, 0, 9.4], [-1.3, 1.3, 0, 6.9], [-1.3, 1.3, 9.1, 9.4], [1.3, 4.9, 0, 9.4]]) panel(x0, x1, y0, y1, 1.35, 0xa8703f);
  panel(-4.5, 4.9, 0, 9.4, -1.35, 0x8f5d33);
  for (const x of [-4.5, 4.9]) panel(x - 0.04, x + 0.04, 0, 9.4, 0, 0x96632f, 2.7);
  for (const x of [-4.5, -2.1, -1.3, 1.3, 4.9]) panel(x - 0.09, x + 0.09, 0, 9.4, 1.42, 0x8a2f2f).name = "pillar94";
  for (const y of [0.1, 5.3, 6.8, 9.4]) panel(-4.7, 5.1, y - 0.09, y + 0.09, y > 5 && y < 7 ? -1.42 : 1.44, 0x2f6b5a);
  panel(-4.9, 5.3, 9.42, 9.52, 0, 0x3d434c, 3.2);
  for (const p of parts) if (/樞輪|受水壺|撥牙|格叉|關舌|天條|天鎖|天柱/.test(p.name)) p.role += " (역할은 자료 확인, 한자 표기는 확인 전)";
  for (const p of parts) p.out = /혼상|혼의|시보 인형|겉틀/.test(p.name);

  const STEPS = [], text = ["① 평수호의 물이 일정하게 물받이에 떨어집니다. 바퀴는 걸쇠에 걸려 멈춰 있습니다.", "② 물이 차서 추를 이기면 격차가 내려가고, 못이 멈춤 혀를 칩니다.", "③ 연결대가 천형을 당겨 천관(걸쇠)을 들어 올립니다.", "④ 바퀴가 한 칸(10°) 돌고, 혼상·혼의·인형도 함께 움직입니다.", "⑤ 걸쇠가 내려와 다음 못을 막습니다. 다음 물받이에 물이 차기 시작합니다."];
  for (let n = 0; n < N; n++) [0, 2, 2.4, 2.8, 3.4].forEach((a, i) => STEPS.push([n * PERIOD + a, `[${n + 1}번째 칸] ${text[i]}`]));
  const ease = (x) => x * x * (3 - 2 * x);

  let turn = 0;
  function apply(t) {
    const n = Math.min(N - 1, Math.floor(t / PERIOD)), u = clamp(t / PERIOD - n);
    const rot = ease(seg(u, 0.7, 0.85));
    turn = n + rot;                                              // 지금까지 돈 칸 수
    const tip = seg(u, 0.5, 0.6) * (1 - seg(u, 0.7, 0.85));      // 저울대 기울기
    const pull = seg(u, 0.6, 0.7) * (1 - seg(u, 0.85, 0.95));    // 걸쇠 들림(0~1)
    const push = 0.9 * armR * (0.2 / armL) / 1.0 * seg(u, 0.6, 0.7) * (1 - seg(u, 0.7, 0.85));   // 못이 혀를 더 누르는 양
    const drop = 0.07 * tip + push, theta = Math.asin(drop / 0.45);
    wheel.rotation.z = pinRing.rotation.z = -turn * 10 * D;
    scoops.forEach((s, k) => {
      // k = 0 이 처음 물 받는 물받이. 바퀴가 시계 방향으로 돌면 각이 줄고 k 는 위에서 차례로 내려온다
      const a = ((40 + 10 * k - 10 * turn + 180) % 360 + 360) % 360 - 180;
      const atFill = k === n;
      s.position.set(CX + R * Math.cos(a * D), CY + R * Math.sin(a * D), 0);
      s.rotation.z = (a - 40) * D - (atFill ? theta : 0);
      const m = ((n - k) % 36 + 36) % 36;
      const level = m === 0 ? clamp(u / 0.5) : (m <= 13 ? clamp((a + 90) / 90) : 0);
      const w = s.userData.water; w.visible = level > 0.02; w.scale.y = Math.max(level, 0.02); w.position.y = -0.12 + 0.12 * level;
    });
    // 못 막대는 지금 물 받는 물받이에. 돌기 시작하면 접어 저울대·혀를 비켜 지나간다(겹침을 피한 모식 표현)
    pin.position.copy(scoops[n].position); pin.rotation.z = scoops[n].rotation.z;
    arm45.scale.x = 1 - 0.9 * seg(u, 0.7, 0.72) * (1 - seg(u, 0.97, 1));
    const full = u < 0.5;
    stream.visible = full; const top = 5.02, bottom = S.y - 0.1 + 0.2 * clamp(u / 0.5);
    stream.scale.y = top - bottom; stream.position.y = (top + bottom) / 2;
    low.rotation.z = Math.asin(drop / 0.75);
    const lift = 0.2 * pull, ang = Math.asin(lift / armL);
    up.rotation.z = -ang;
    latch.position.y = CY + 2.75 + lift;
    const L = V(CX + armL - armL * Math.cos(ang), 6.3 + armL * Math.sin(ang), 0.45), Rr = V(CX + armL + armR * Math.cos(ang), 6.3 - armR * Math.sin(ang), 0.62);
    latchLink.setFromPoints([L, V(CX, latch.position.y + 0.3, 0)]);
    const th = Math.asin(Math.min(0.99, armR * Math.sin(ang) / 1.0));
    tongue.rotation.z = th;
    span(link, V(tongue.position.x - 1.0 * Math.cos(th), tongue.position.y - 1.0 * Math.sin(th), 0.62), Rr);
    pawls.forEach((p, i) => { const a = [125, 65][i], h = 2.67 + 0.18 * Math.sin(Math.PI * rot); p.position.set(CX + h * Math.cos(a * D), CY + h * Math.sin(a * D), 0); });
    beads.forEach((b, i) => { const f = ((i / beads.length + turn * 0.04) % 1) * 4, j = Math.floor(f); b.position.copy(loop[j]).lerp(loop[(j + 1) % 4], f - j); });
    globe.rotation.y = sphere.rotation.y = turn * 60 * D;
    jacks.forEach((j) => j.rotation.y = turn * Math.PI / 4);
  }

  return {
    STEPS, apply, end: END, skin, shell,
    cam: { c: [0.1, 6, 0], halfW: 6.4, halfH: 6.6, grow: [3.6, 3] },
    hint: (t, mode) => mode === "out" ? " — 물바퀴 장치는 ‘반투명’이나 ‘속 보기’에서 보입니다." : "",
    sound: Array.from({ length: N }, (_, n) => ({ at: n * PERIOD + 3.4, f: 392 })),
    tests: {
      // 전 구간: 잠긴 동안 바퀴 고정, 한 칸 10°, 걸쇠-못 겹침 없음, 연결대 길이, 물은 멈춘 바퀴에만
      check: () => { let crowd = 0, gap = 0, inAxle = 0, moved = 0, hit = 0, len = [9e9, 0], wet = 0, prev = null, per = [];
        for (let x = 0; x <= END + 1e-6; x += 0.02) { setT(x); scene.updateMatrixWorld(true);
          const u = x / PERIOD % 1, a = -wheel.rotation.z / D;
          if (prev !== null && (u < 0.69 || u > 0.87)) moved = Math.max(moved, Math.abs(a - prev));
          if (stream.visible && prev !== null && Math.abs(a - prev) > 1e-6 && u > 0.01) wet++;
          prev = u > 0.99 ? null : a;
          const lb = new THREE.Box3().setFromObject(latch);
          for (const p of pins) { const c = p.getWorldPosition(V(0, 0, 0)); if (lb.distanceToPoint(V(c.x, c.y, lb.max.z)) < 0.045) hit++; }
          if (u >= 0.6 && u < 0.7) { const q = peg.getWorldPosition(V(0, 0, 0)), th = tongue.rotation.z;
            gap = Math.max(gap, Math.abs((q.y - 0.05) - (tongue.position.y - (tongue.position.x - q.x) * Math.tan(th) + 0.045 / Math.cos(th)))); }
          const sh = new THREE.Box3().setFromObject(axle); for (const j of jacks) for (const o of j.children.slice(1)) { const c = o.getWorldPosition(V(0, 0, 0)); if (Math.hypot(c.x + 3, c.z + 0.9) < 0.23) inAxle++; }
          for (let k = 0; k < 36; k++) { const a = scoops[k], b = scoops[(k + 1) % 36]; if (!a.userData.water.visible && !b.userData.water.visible) continue;
            const rect = (s) => [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]].map(([i, j]) => { const c = Math.cos(s.rotation.z), sn = Math.sin(s.rotation.z), K = 0.68; return [s.position.x + K * (i * c - j * sn), s.position.y + K * (i * sn + j * c)]; });
            const A = rect(a), B = rect(b); const apart = [A, B].some((poly) => poly.some((p0, i) => { const p1 = poly[(i + 1) % 4], nx = p1[1] - p0[1], ny = p0[0] - p1[0], pr = (P) => P.map(([x, y]) => x * nx + y * ny), pa = pr(A), pb = pr(B); return Math.max(...pa) <= Math.min(...pb) + 1e-6 || Math.max(...pb) <= Math.min(...pa) + 1e-6; }));
            if (!apart) crowd++; }
          const l = link.scale.x; len = [Math.min(len[0], l), Math.max(len[1], l)]; }
        for (let n = 0; n <= N; n++) { setT(n * PERIOD - 0.001 > 0 ? n * PERIOD - 0.001 : 0); per.push(+(-wheel.rotation.z / D).toFixed(2)); }
        return { "이웃 물받이 겹침": crowd, "못-혀 최대 간격": +gap.toFixed(3), "인형-세로축 겹침": inAxle, "잠긴 동안 회전": +moved.toFixed(3), "칸별 각도": per.join(","), "걸쇠-못 겹침": hit, "연결대 길이 변화": +(len[1] - len[0]).toFixed(3), "도는 중 물줄기": wet }; },
    },
  };
}

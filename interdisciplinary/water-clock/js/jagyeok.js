// 자격루: 3D 시안(../src.html)의 부품·시간표를 옮긴 것
export function jagyeok(kit) {
  const { THREE, scene, parts, part, add, box, cyl, ball, rod, mat, glass, V, clamp, seg, path, fall, WOOD, BRONZE, COPPER, IRON, setT } = kit;
let g = part("파수호에서 오는 물", "위쪽 물통(파수호)에서 일정하게 물을 보냅니다. 시안에는 항아리 두 개만 모식으로 그렸습니다.", "a", [-2, 1.5, 0], [-6.6, 5.2, 0]);
rod(g, V(-6.4, 5.05), V(-5.5, 4.6), 0.12, mat(BRONZE));
for (const [x, y, rr] of [[-6.6, 5.45, 0.5], [-7.0, 6.45, 0.4]]) { add(g, new THREE.SphereGeometry(rr, 24, 16), mat(BRONZE), x, y).name = rr > 0.45 ? "jar-big" : "jar-small"; cyl(g, rr * 0.6, 0.15, mat(BRONZE), x, y + rr); box(g, rr * 2, 0.1, rr * 1.6, WOOD, x, y - rr); rod(g, V(x, 0, -0.3), V(x, y - rr, -0.3), 0.08, mat(WOOD)).userData.nopick = true; }
const stream = cyl(g, 0.05, 1, mat(0x3b82f6), -5.45, 3); stream.userData.nopick = true;

g = part("수수호", "물을 받는 통입니다. 물이 차오르면서 흐른 시간이 높이로 쌓입니다.", "a", [-1.8, -0.8, 0], [-5.8, 0.6, 0.9]);
cyl(g, 0.8, 4.2, glass(), -5, 2.1, 0, true); cyl(g, 0.82, 0.12, mat(BRONZE), -5, 0.06).name = "susuho-base";
const water = cyl(g, 0.76, 1, mat(0x3b82f6, { transparent: true, opacity: 0.6 }), -5, 0);

g = part("부전(살대)", "물에 뜬 막대입니다. 수위와 함께 올라가 정해진 높이에서 구슬 걸쇠를 건드립니다.", "a", [-1.8, 1.2, 1.2], [-5.3, 3.9, 0.3]);
const floatG = new THREE.Group(); g.add(floatG); cyl(floatG, 0.5, 0.18, mat(WOOD), -5, 0); const tip = cyl(floatG, 0.07, 2.3, mat(WOOD), -5, 1.15);

g = part("동판과 걸쇠", "살대가 지나는 길에 구슬을 얹어 둔 구리판입니다. 살대가 걸쇠를 밀면 작은 구슬이 떨어집니다. 위키백과는 12시용 구멍 12개, 경·점용 25개로 적었습니다.", "b", [-0.8, 2, 0], [-4.4, 6.3, 0]);
box(g, 0.12, 1.9, 0.5, BRONZE, -4.35, 5.25);
for (let i = 0; i < 4; i++) box(g, 0.14, 0.1, 0.52, 0x4a3f28, -4.35, 4.6 + i * 0.45);
const latch = new THREE.Group(); latch.position.set(-4.42, 5.5, 0); g.add(latch); box(latch, 0.62, 0.08, 0.3, COPPER, -0.3, 0);

g = part("작은 구슬", "살대의 약한 힘으로도 떨어뜨릴 수 있는 신호용 구슬입니다. 혼자서는 인형을 움직이지 않고 큰 구슬을 풀어 줍니다.", "b", [0, 2.6, 1.6], [-4.1, 6, 0.4]);
const small = ball(g, 0.15, COPPER);

g = part("동통(구리 통)", "작은 구슬을 큰 구슬이 기다리는 곳까지 굴려 보냅니다.", "a", [0, 2.2, -1.2], [-3.5, 5.7, 0]);
rod(g, V(-4.25, 5.35), V(-2.8, 5.15), 0.24, glass());

g = part("큰 구슬", "미리 올려 둔 무거운 구슬입니다. 풀려 떨어지며 큰 힘을 냅니다. 작은 신호를 큰 힘으로 키우는 부분입니다.", "b", [0.3, 1.4, 1.6], [-1.34, 4.34, 0.5]);
const big = ball(g, 0.34, IRON);
g = part("시소와 막이(우리가 그린 구조)", "작은 구슬이 왼쪽 받침을 누르면 오른쪽 막이가 들려 큰 구슬이 풀립니다. 자료는 ‘작은 구슬이 큰 구슬을 떨어뜨린다’고만 하며, 푸는 구조는 이 시안에서 정한 것입니다.", "c", [0, 2.6, -0.6], [-1.9, 5.3, 0]);
box(g, 0.8, 0.1, 0.6, WOOD, -1.5, 3.95);
rod(g, V(-1.9, 4.0, -0.45), V(-1.9, 4.85, -0.45), 0.06, mat(WOOD)); rod(g, V(-1.9, 4.85, -0.45), V(-1.9, 4.85, 0), 0.05, mat(IRON));
const seesaw = new THREE.Group(); seesaw.position.set(-1.9, 4.85, 0); g.add(seesaw);
box(seesaw, 1.6, 0.08, 0.18, WOOD, 0.15, 0); box(seesaw, 0.36, 0.06, 0.3, BRONZE, -0.65, 0.02);
const stopper = box(g, 0.1, 0.8, 0.5, BRONZE, -0.95, 4.4);
const linkGeo = new THREE.BufferGeometry(); g.add(new THREE.Line(linkGeo, new THREE.LineBasicMaterial({ color: 0x222222 })));

g = part("단통", "큰 구슬이 떨어지는 짧은 통입니다. 구슬이 기시의 숟가락 위로 정확히 떨어지게 합니다.", "a", [-0.3, 0.8, -1.8], [-1.15, 3, 0]);
cyl(g, 0.45, 1.9, glass(), -0.45, 2.85, 0, true);

g = part("기시(숟가락 모양 걸이)", "지렛대입니다. 큰 구슬이 한쪽을 누르면 반대쪽이 올라가고, 동시에 쇠줄을 당깁니다.", "a", [0, -1.6, 1], [0.2, 0.5, 0.4]);
const lever = new THREE.Group(); lever.position.set(0.45, 1.3, 0); g.add(lever);
box(lever, 3.05, 0.14, 0.4, WOOD, 0.575, 0); rod(lever, V(2.1, 0, 0), V(2.1, 0, -0.45), 0.04, mat(IRON)); cyl(lever, 0.42, 0.12, mat(BRONZE), -0.9, 0.08).name = "spoon";
rod(g, V(0.45, 0), V(0.45, 1.2), 0.12, mat(WOOD));

g = part("올림대", "원문의 ‘기구의 한쪽 끝’이 올라와 인형의 팔을 움직이는 부분입니다. ‘올림대’는 이 시안에서 붙인 이름입니다.", "c", [1, -0.8, 1.6], [1.9, 2.2, 0.2]);
const push = cyl(g, 0.06, 1.95, mat(IRON), 1.55, 2.38);

g = part("종 치는 인형(사진목인)", "팔이 올림대에 맞아 올라가며 종을 칩니다. 12시의 ‘시’를 소리로 알립니다.", "a", [0.6, 2.2, 1.6], [1.7, 4.4, 0.3]);
box(g, 1, 0.14, 1.25, WOOD, 2.25, 2.55, -0.175); cyl(g, 0.28, 1, mat(0x8a2f2f), 2.25, 3.12, -0.3).name = "striker-body";
add(g, new THREE.SphereGeometry(0.24, 20, 14), mat(0xf0c9a0), 2.25, 3.85, -0.3).name = "striker-head"; g.name = "striker";
const arm = new THREE.Group(); arm.name = "arm"; arm.position.set(2.15, 3.45, 0); g.add(arm);
box(arm, 0.75, 0.12, 0.12, WOOD, -0.3, 0); const mallet = box(arm, 0.14, 0.5, 0.14, WOOD, -0.66, 0.18); mallet.name = "mallet";

g = part("종", "인형의 채에 맞아 울립니다. 밤 시각의 북과 징은 다른 갈래인데 이 시안에는 없습니다.", "a", [0, 3, 0], [1.5, 5.45, 0]);
const bell = new THREE.Group(); bell.position.set(1.52, 5.06, 0); g.add(bell);
add(bell, new THREE.CylinderGeometry(0.24, 0.42, 0.7, 28, 1, true), mat(BRONZE, { metalness: 0.7, side: THREE.DoubleSide }), 0, -0.45).name = "bell";
cyl(bell, 0.25, 0.08, mat(BRONZE), 0, -0.1).name = "bell-cap"; box(g, 0.9, 0.1, 0.2, WOOD, 1.52, 5.11);

g = part("쇠줄", "기시의 움직임을 옆 갈래로 전해 통의 작은 문짝을 위로 당깁니다. 도르래 위치는 이 시안에서 정했습니다.", "a", [0, -2, -1.4], [2.7, 1.9, -0.6]);
const wireGeo = new THREE.BufferGeometry(); g.add(new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: 0x222222 })));
const P1 = V(2.55, 0.5, -0.45), P2 = V(3.45, 5.2, -0.45);
for (const q of [P1, P2]) add(g, new THREE.TorusGeometry(0.09, 0.035, 10, 24), mat(IRON), q.x, q.y, q.z);
rod(g, V(3.45, 5.2, -0.6), V(3.7, 4.3, -0.6), 0.05, mat(WOOD));

g = part("통과 작은 문짝", "원기둥에 붙은 통입니다. 문짝이 열리면 안에 있던 쇠공이 빠져나갈 길이 생깁니다.", "a", [1.4, 1.8, -1.4], [3.7, 4.6, 0]);
rod(g, V(3.7, 0, -0.6), V(3.7, 4.3, -0.6), 0.14, mat(WOOD)); const plates = [box(g, 0.9, 0.08, 0.7, WOOD, 3.9, 4.32), add(g, new THREE.BoxGeometry(0.9, 0.75, 0.05), glass(), 3.9, 3.92, -0.36)];
const door = box(g, 0.07, 0.62, 0.64, BRONZE, 3.45, 3.92);

g = part("쇠공", "횡목의 한쪽 끝을 누르고 있던 공입니다. 빠져나가면 횡목의 균형이 깨집니다.", "b", [0.4, 2.8, 1.4], [4, 3.79, 0.5]);
const iron = ball(g, 0.27, IRON); box(g, 1.1, 0.1, 0.8, WOOD, 3, 0.05);

g = part("횡목", "가운데를 받친 가로 막대입니다. 누르던 쇠공이 없어지면 반대쪽(남단)이 내려갑니다.", "a", [2, -0.6, 0.6], [5.1, 2.9, 0.4]);
const beam = new THREE.Group(); beam.position.set(5.05, 3.45, 0); g.add(beam); const plank = box(beam, 2.5, 0.14, 0.35, WOOD, 0, 0);
rod(g, V(5.05, 0), V(5.05, 3.35), 0.12, mat(WOOD));

g = part("팻말 인형", "횡목 남단과 함께 내려오며 몇 시인지 적힌 팻말을 보여 줍니다. 소리와 함께 눈으로도 알리는 부분입니다.", "a", [2.6, 1, 1.6], [6.7, 3.6, 0]);
const doll = new THREE.Group(); g.add(doll);
cyl(doll, 0.24, 0.8, mat(0x2f5d8a), 0, -0.75).name = "doll-body"; add(doll, new THREE.SphereGeometry(0.2, 20, 14), mat(0xf0c9a0), 0, -0.15).name = "doll-head"; doll.name = "doll";
const card = document.createElement("canvas"); card.width = card.height = 128;
const cx = card.getContext("2d"); cx.fillStyle = "#fff7e0"; cx.fillRect(0, 0, 128, 128); cx.fillStyle = "#222"; cx.font = "bold 84px serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("子時", 64, 68, 116);
add(doll, new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(card), side: THREE.DoubleSide }), 0, -0.7, 0.3).name = "card";

g = part("시보 장치 겉틀", "구슬과 지렛대를 담은 상자형 누각입니다. 밖에서는 인형이 종을 치고 팻말이 바뀌는 것만 보입니다. 지붕·기둥·창의 모양은 모식입니다.", "c", [0, 0, -4], [-1.5, 6.6, 1.2]);
const shell = g, skin = [];
const panel = (x0, x1, y0, y1, z, c, d = 0.08) => { const o = box(g, x1 - x0, y1 - y0, d, c, (x0 + x1) / 2, (y0 + y1) / 2, z); o.material.transparent = true; o.name = "panel"; skin.push(o); return o; };
for (const [x0, x1, y0, y1] of [[-3.6, 0.8, 0, 6], [0.8, 2.9, 0, 2.6], [0.8, 2.9, 5.4, 6], [2.9, 5.55, 0, 6], [5.55, 6.85, 0, 1.4], [5.55, 6.85, 3.2, 6], [6.85, 7, 0, 6]]) panel(x0, x1, y0, y1, 1.15, 0xa8703f);
panel(-3.6, 7, 0, 6, -1.15, 0x8f5d33);
for (const x of [-3.6, 7]) panel(x - 0.04, x + 0.04, 0, 6, 0, 0x96632f, 2.3);
for (const x of [-3.6, 0.8, 2.9, 5.55, 6.85]) panel(x - 0.09, x + 0.09, 0, 6, 1.22, 0x8a2f2f).name = "pillar6";
for (const y of [0.12, 6]) panel(-3.7, 7.1, y - 0.1, y + 0.1, 1.23, 0x2f6b5a);
for (const side of [1, -1]) { const o = panel(-4, 7.4, -0.06, 0.06, 0, 0x3d434c, 1.65); o.position.set(1.7, 6.5, side * 0.72); o.rotation.x = side * 0.5; o.name = "slab"; }
panel(-4, 7.4, 6.82, 6.98, 0, 0x2b3038, 0.2).name = "slab";
for (const p of parts) p.out = /파수호|수수호|부전|동판|작은 구슬|종 치는|^종$|팻말|겉틀/.test(p.name);

// 시간표(초): 순서만 자료를 따르고 길이는 보기 좋게 정한 값
const STEPS = [
  [0, "① 물이 수수호에 차오르며 살대가 천천히 올라갑니다. (실제로는 몇 시간이 걸리는 과정을 줄였습니다)"],
  [4, "② 살대가 걸쇠를 밀어 작은 구슬이 떨어집니다."],
  [4.6, "③ 작은 구슬이 동통을 따라 굴러갑니다."],
  [6.2, "④ 작은 구슬이 빗장을 풀어 큰 구슬이 단통으로 떨어집니다. 큰 구슬은 떨어지면서 중력 위치 에너지를 잃고 운동 에너지를 얻습니다."],
  [7.4, "⑤ 큰 구슬이 기시를 눌러 올림대가 오르고, 동시에 쇠줄이 당겨집니다."],
  [8, "⑥ 인형의 팔이 움직여 종을 칩니다. 통의 문짝이 열립니다."],
  [9, "⑦ 쇠공이 빠져나가 횡목이 기울고, 팻말 인형이 내려옵니다."],
];
const REST = V(-4.55, 5.68), IN = V(-4.25, 5.35), OUT = V(-2.8, 5.15), CUP = V(-2.55, 5.05), LATCHED = V(-1.34, 4.34), LIP = V(-0.62, 4.34), HIT = V(-0.45, 1.72);
function apply(t) {
  const level = 1.2 + 1.8 * seg(t, 0, 4);
  water.scale.y = level; water.position.y = 0.12 + level / 2;
  floatG.position.y = level + 0.2;
  stream.visible = t < 4;
  const top = 4.6 - level; stream.scale.y = top; stream.position.y = level + top / 2;
  latch.rotation.z = -1.1 * seg(t, 3.9, 4.15);
  const tip2 = 0.9 * seg(t, 6.2, 6.45), c = Math.cos(tip2), sn = Math.sin(tip2);
  seesaw.rotation.z = tip2;
  stopper.position.y = 4.4 + 0.95 * sn;
  linkGeo.setFromPoints([V(-1.9 + 0.95 * c, 4.85 + 0.95 * sn), V(-0.95, stopper.position.y + 0.4)]);
  if (t < 4) small.position.copy(REST); else if (t < 4.6) small.position.copy(fall(REST, IN, seg(t, 4, 4.6)));
  else if (t < 5.9) small.position.copy(path([IN, OUT], seg(t, 4.6, 5.9) ** 2)); else if (t < 6.2) small.position.copy(fall(OUT, CUP, seg(t, 5.9, 6.2)));
  else small.position.set(-1.9 - 0.65 * c - 0.2 * sn, 4.85 - 0.65 * sn + 0.2 * c, 0);
  big.position.copy(t < 6.45 ? LATCHED : t < 6.8 ? LATCHED.clone().lerp(LIP, seg(t, 6.45, 6.8)) : fall(LIP, HIT, seg(t, 6.8, 7.4)));
  const k = seg(t, 7.4, 7.9);
  lever.rotation.z = 0.28 * k;
  if (t >= 7.4) big.position.set(HIT.x, HIT.y - 0.26 * k, 0);
  push.position.y = 2.38 + 0.32 * k;
  arm.rotation.z = -0.75 * seg(t, 7.5, 8.2) + 0.25 * seg(t, 8.2, 8.45);
  bell.rotation.z = t > 8.2 ? 0.16 * Math.sin((t - 8.2) * 14) * Math.exp(-(t - 8.2) * 1.6) : 0;
  const M = V(3.95, 3.79), edge = V(3.45, 3.74), tray = V(3, 0.37);
  iron.position.copy(t < 8.4 ? M : t < 8.9 ? M.clone().lerp(edge, seg(t, 8.4, 8.9)) : fall(edge, tray, seg(t, 8.9, 9.7)));
  const tilt = -0.36 * seg(t, 9, 10.4);
  beam.rotation.z = tilt;
  doll.position.set(5.05 + 1.2 * Math.cos(tilt), 3.45 + 1.2 * Math.sin(tilt), 0);
  // 문짝 높이 = 기시 끝이 올라가며 당긴 줄 길이
  const E = V(0.45 + 2.1 * Math.cos(0.28 * k), 1.3 + 2.1 * Math.sin(0.28 * k), -0.45), pull = E.distanceTo(P1) - 0.8;
  door.position.y = 3.92 + pull;
  const top2 = door.position.y + 0.31;
  wireGeo.setFromPoints([E, P1, P2, V(3.45, top2, -0.45), V(3.45, top2, 0)]);
}


  return {
    STEPS, apply, end: 12, skin, shell,
    cam: { c: [-0.1, 3.1, 0], halfW: 7.6, halfH: 4.5, grow: [2.6, 1.8] },
    hint: (t, mode) => mode === "out" && t >= 4.6 && t < 7.4 ? " — ‘반투명’이나 ‘속 보기’로 바꾸면 보입니다." : "",
    sound: [{ at: 8.2, f: 523 }],
    tests: {
  touch: () => { const at = (x, o) => { setT(x); scene.updateMatrixWorld(); return new THREE.Box3().setFromObject(o); };
    const tipY = at(4, tip).max.y, early = at(3.5, tip).max.y, m = at(8.2, mallet), bm = at(8.2, bell.children[0]), rodTop = at(0, push).max.y, armLow = at(0, arm.children[0]).min.y;
    return { "살대끝-걸쇠": +(tipY - 5.46).toFixed(2), "3.5초": +(early - 5.46).toFixed(2), "채-종 겹침": m.intersectsBox(bm), "올림대-팔 틈": +(armLow - rodTop).toFixed(2) }; },
  clash: () => { let gap = 9, stop = 9, len = [9e9, 0], door2 = 9, hit = [];
    const near = (o, q) => new THREE.Box3().setFromObject(o).distanceToPoint(q);
    for (let x = 0; x <= 12.001; x += 0.02) { setT(x); scene.updateMatrixWorld(true);
      gap = Math.min(gap, small.position.distanceTo(big.position) - 0.49); stop = Math.min(stop, near(stopper, big.position) - 0.34); door2 = Math.min(door2, near(door, iron.position) - 0.27);
      const a = wireGeo.attributes.position; let l = 0; for (let i = 1; i < a.count; i++) l += V(a.getX(i), a.getY(i), a.getZ(i)).distanceTo(V(a.getX(i - 1), a.getY(i - 1), a.getZ(i - 1))); len = [Math.min(len[0], l), Math.max(len[1], l)];
      for (let u = -1.25; u <= 1.25; u += 0.05) { const q = plank.localToWorld(V(u, 0.07, 0)); for (const o of [...plates, door]) if (new THREE.Box3().setFromObject(o).containsPoint(q)) hit.push(x.toFixed(2)); } }
    return { "작은-큰 구슬": +gap.toFixed(2), "막이-큰 구슬": +stop.toFixed(2), "문짝-쇠공": +door2.toFixed(2), "줄 길이 변화": +(len[1] - len[0]).toFixed(3), "횡목-통 겹침": hit.length }; },
      solid: () => { let bellDepth = 0, palm = 0, head = 9, strike = 9; const bm = bell.children[0], q = V(0, 0, 0), p = V(0, 0, 0);
    const depth = (w) => { bm.worldToLocal(q.copy(w)); const y = q.y, r = Math.hypot(q.x, q.z); if (y < -0.35 || y > 0.35) return 0; const R = y < -0.31 ? 0.4 + (y + 0.35) * 0.5 : 0.42 - (y + 0.31) * 0.28; return r < R ? Math.min(R - r, y + 0.35) : 0; };
    for (let x = 0; x <= 12.001; x += 0.02) { setT(x); scene.updateMatrixWorld(true);
      for (let i = -1; i <= 1; i += 0.5) for (let j = -1; j <= 1; j += 0.5) { mallet.localToWorld(p.set(i * 0.07, j * 0.25, 0)); bellDepth = Math.max(bellDepth, depth(p));
        if (Math.abs(x - 8.2) < 0.011 && j === 1) strike = Math.min(strike, Math.max(0, 0.35 * 0 + bm.localToWorld(V(0, -0.35, 0)).y - p.y)); }
      const h = scene.getObjectByName("palm-mark"); if (h) palm = Math.max(palm, depth(h.getWorldPosition(p)));
      const hd = scene.getObjectByName("doll-face"); if (hd) { hd.getWorldPosition(p); plank.worldToLocal(q.copy(p)); head = Math.min(head, Math.hypot(Math.max(0, Math.abs(q.x) - 1.25), Math.max(0, Math.abs(q.y) - 0.07), Math.max(0, Math.abs(q.z) - 0.175)) - 0.07); } }
    return { "채-종 파묻힘": +bellDepth.toFixed(3), "손-종 파묻힘": +palm.toFixed(3), "타격 때 종까지": +strike.toFixed(3), "팻말 인형 머리-횡목 틈": head === 9 ? null : +head.toFixed(3) }; },
  pos: () => [small, big, iron, doll].map((o) => o.position.toArray()),
    },
  };
}

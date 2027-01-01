/* 관절 나무로 만든 생물 모형 (figure3d v2). 일반 스크립트. THREE 를 인자로 받는다.
   좌표: x 앞, y 위, z 오른쪽. 각도는 도(°). 모든 회전은 rig.rot() 를 거치며 관절 한계에서 잘린다.
   구성: ① r3dRig 관절·모양 ② r3dIK(두 마디)·r3dCCD(여러 마디) ③ 몸 설계도 r3dHuman·r3dInsect ④ 손·표정 모음 */
const R3D_D = Math.PI / 180;
const r3dClamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 손 모양: 손가락 굽힘 0(폄)~1(쥠) [엄지, 검지, 중지, 약지, 새끼], 벌림 0~1 */
const R3D_HANDS = {
  open: { curl: [0, 0, 0, 0, 0], spread: 0.35 }, relaxed: { curl: [0.2, 0.2, 0.25, 0.3, 0.35], spread: 0.1 }, fist: { curl: [0.8, 1, 1, 1, 1], spread: 0 },
  point: { curl: [0.7, 0, 1, 1, 1], spread: 0 }, platform: { curl: [0.25, 0.6, 0.65, 0.7, 0.7], spread: 0 }, setting: { curl: [0.1, 0.3, 0.3, 0.3, 0.35], spread: 1 }, block: { curl: [0, 0, 0, 0, 0], spread: 1 },
};
/* 표정: blink 눈 감음, brow 눈썹 올림, frown 찌푸림, smile 입꼬리(-1~1), open 입 벌림 */
const R3D_FACES = {
  neutral: {}, focus: { frown: 0.6, brow: -0.2 }, effort: { frown: 1, open: 0.6, blink: 0.35 }, smile: { smile: 1, brow: 0.2 }, surprise: { brow: 1, open: 1 }, blink: { blink: 1 },
};
const r3dLerp = (a, b, t) => a + (b - a) * t;
const r3dHand = h => typeof h === 'string' ? R3D_HANDS[h] : h;
/* 두 손 모양·표정 사이 (t = 0~1) */
function r3dMixHand(a, b, t) { const p = r3dHand(a), q = r3dHand(b); return { curl: p.curl.map((v, i) => r3dLerp(v, q.curl[i], t)), spread: r3dLerp(p.spread, q.spread, t) }; }
function r3dMixFace(a, b, t) { const p = typeof a === 'string' ? R3D_FACES[a] : a, q = typeof b === 'string' ? R3D_FACES[b] : b, o = {}; ['blink', 'brow', 'frown', 'smile', 'open'].forEach(k => { o[k] = r3dLerp(p[k] || 0, q[k] || 0, t); }); return o; }

/* 관절 나무. add(이름, 부모, [x,y,z], 한계{x:[a,b],y,z}) — 한계를 안 적은 축은 고정(0) */
function r3dRig(THREE) {
  const group = new THREE.Group(), joints = {}, limits = {}, parents = {}, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sphere = new THREE.SphereGeometry(1, 18, 14), tubes = new Map(), mats = new Map();
  const mat = (color, rough = 0.6) => { const k = color + ':' + rough; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough })); return mats.get(k); };
  const rig = {
    THREE, group, joints, limits, parents, mat, V, clamps: [],
    /* 한계에서 자른다. 1° 넘게 잘리면 rig.clamps 에 남긴다 */
    lim(v, a, b, label) { const r = r3dClamp(v || 0, a, b); if (Math.abs(r - (v || 0)) > 1) rig.clamps.push(label + ' ' + Math.round(v) + '→' + r); return r; },
    add(name, parent, at, lim = {}) { const o = new THREE.Object3D(); o.name = name; o.position.set(...at); (parent ? joints[parent] : group).add(o); joints[name] = o; limits[name] = lim; parents[name] = parent; return o; },
    rot(name, x = 0, y = 0, z = 0, order = 'XZY') { const l = limits[name], c = (v, k) => l[k] ? rig.lim(v, l[k][0], l[k][1], name + '.' + k) : 0; joints[name].rotation.set(c(x, 'x') * R3D_D, c(y, 'y') * R3D_D, c(z, 'z') * R3D_D, order); },
    mesh(to, geo, m, pos = [0, 0, 0], scale) { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.position.set(...pos); if (scale) o.scale.set(...scale); (typeof to === 'string' ? joints[to] : to).add(o); return o; },
    ball(to, m, pos, scale) { return rig.mesh(to, sphere, m, pos, typeof scale === 'number' ? [scale, scale, scale] : scale); },
    /* a → b 로 가늘어지는 마디 (관절 기준 좌표) */
    seg(to, m, a, b, r0, r1, caps = true) {
      const d = V(...b).sub(V(...a)), len = d.length(), key = r0 + ',' + r1; if (!tubes.has(key)) tubes.set(key, new THREE.CylinderGeometry(r1, r0, 1, 14, 1));
      const o = rig.mesh(to, tubes.get(key), m, [0, 0, 0], [1, len, 1]); o.position.copy(V(...a)).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      if (caps) { rig.ball(to, m, a, r0); rig.ball(to, m, b, r1); } return o;
    },
    /* 타원 고리를 아래에서 위로 이은 겉면. rings = [{y, rx, rz, x, m(위 띠의 재질), w([[뼈번호, 비중]…], 스키닝일 때)}] */
    loft(rings, n = 18) {
      const g = new THREE.BufferGeometry(), pos = [], idx = [], si = [], sw = [], mats = [];
      for (const r of rings) for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2; pos.push((r.x || 0) + r.rx * Math.cos(a), r.y, r.rz * Math.sin(a));
        if (r.w) for (let j = 0; j < 4; j++) { si.push(r.w[j]?.[0] || 0); sw.push(r.w[j]?.[1] || 0); }
      }
      let last = null;
      for (let i = 0; i < rings.length - 1; i++) {
        const m = rings[i].m; if (m !== last) { mats.push(m); g.addGroup(idx.length, 0, mats.length - 1); last = m; }
        for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
        g.groups[g.groups.length - 1].count = idx.length - g.groups[g.groups.length - 1].start;
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      if (si.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
      g.computeVertexNormals(); return { geo: g, mats };
    },
    /* 관절에서 -y 로 뻗는 팔다리 마디(양 끝 둥글게). profile = [[관절에서의 거리, 반지름, 아래쪽 띠의 재질, x 치우침]…] */
    limb(to, profile) {
      const first = profile[0], end = profile[profile.length - 1], cap = [88, 60, 30].map(a => [Math.cos(a * R3D_D), Math.sin(a * R3D_D)]), rings = [];
      const ring = (y, r, m, x = 0) => rings.push({ y, rx: r, rz: r, x, m });
      cap.forEach(([c, sn]) => ring(-end[0] - end[1] * sn, end[1] * c, profile[profile.length - 2][2], end[3]));
      for (let i = profile.length - 1; i >= 0; i--) { const [t, r, m, x] = profile[i]; ring(-t, r, i ? profile[i - 1][2] : m, x); }
      cap.slice().reverse().forEach(([c, sn]) => ring(-first[0] + first[1] * sn, first[1] * c, first[2], first[3]));
      const { geo, mats } = rig.loft(rings, 14); return rig.mesh(to, geo, mats);
    },
    world(name, offset = [0, 0, 0]) { group.updateWorldMatrix(true, true); return joints[name].localToWorld(V(...offset)); },
  };
  return rig;
}
/* 두 마디 역운동학. upper → lower → end 관절, 마디는 쉴 때 -y 방향. sign: 팔꿈치 +1, 무릎 -1.
   target(월드)에 end 를 보낸다. 마디를 늘이지 않으며, 못 닿은 거리를 돌려준다. */
function r3dIK(rig, upper, lower, end, target, pole, sign, maxBend = 155) {
  const T = rig.THREE, U = rig.joints[upper], L = rig.joints[lower]; rig.group.updateWorldMatrix(true, true);
  const S = U.getWorldPosition(new T.Vector3()), s = rig.group.getWorldScale(new T.Vector3()).x, l1 = L.position.length() * s, l2 = rig.joints[end].position.length() * s;
  const d = target.clone().sub(S), D0 = d.length(), minD = Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos((180 - maxBend) * R3D_D)), D = r3dClamp(D0, minD, l1 + l2); if (D0 < 1e-6) d.set(0, -1, 0); d.normalize();
  const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-8) { p.set(0, 0, 1).addScaledVector(d, -d.z); if (p.lengthSq() < 1e-8) p.set(1, 0, 0).addScaledVector(d, -d.x); } p.normalize();
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E = S.clone().addScaledVector(d, x).addScaledVector(p, h), Q = S.clone().addScaledVector(d, D);
  const u = E.clone().sub(S).normalize(), v = Q.clone().sub(E).normalize(), Y = u.clone().negate(), Z = p.clone().cross(u).normalize().multiplyScalar(sign), X = Y.clone().cross(Z);
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)), pq = U.parent.getWorldQuaternion(new T.Quaternion()).invert();
  U.quaternion.copy(pq.multiply(q)); L.rotation.set(0, 0, sign * Math.acos(r3dClamp(u.dot(v), -1, 1)));
  rig.group.updateWorldMatrix(true, true); return rig.joints[end].getWorldPosition(new T.Vector3()).distanceTo(target);
}
/* 여러 마디(꼬리·줄기·더듬이) 역운동학 CCD. chain = 관절 이름(뿌리부터), offset = 마지막 관절에서 끝점까지 */
function r3dCCD(rig, chain, offset, target, iters = 12) {
  const T = rig.THREE, end = () => rig.world(chain[chain.length - 1], offset);
  for (let n = 0; n < iters; n++) for (let i = chain.length - 1; i >= 0; i--) {
    const J = rig.joints[chain[i]], P = J.getWorldPosition(new T.Vector3()), a = end().sub(P).normalize(), b = target.clone().sub(P).normalize(), turn = new T.Quaternion().setFromUnitVectors(a, b);
    const wq = J.getWorldQuaternion(new T.Quaternion()), pq = J.parent.getWorldQuaternion(new T.Quaternion()).invert(); J.quaternion.copy(pq.multiply(turn.multiply(wq)));
    const l = rig.limits[chain[i]], e = new T.Euler().setFromQuaternion(J.quaternion, 'XZY'); ['x', 'y', 'z'].forEach(k => { e[k] = l[k] ? r3dClamp(e[k], l[k][0] * R3D_D, l[k][1] * R3D_D) : 0; }); J.rotation.copy(e); rig.group.updateWorldMatrix(true, true);
  }
  return end().distanceTo(target);
}

/* 전신 거울상(왼손잡이): 좌우 항목을 맞바꾸고, 좌우 방향 값의 부호를 뒤집는다. 안 적은 값은 그대로 기본값 */
function r3dMirrorPose(q = {}) {
  const o = {}, neg = v => -v, z3 = v => [v[0], v[1], -v[2]], swap = k => k.replace(/^(arm|hand|wrist|leg)([RL])$/, (_, p, s) => p + (s === 'R' ? 'L' : 'R'));
  for (const [k, v] of Object.entries(q)) {
    let w = v;
    if (['heading', 'hips', 'twist', 'side', 'headYaw', 'hipSide'].includes(k)) w = neg(v);
    else if (k === 'at') w = [v[0], -v[1]]; else if (k === 'look') w = z3(v); else if (k === 'gaze') w = [-v[0], v[1]];
    else if (/^(arm|leg)[RL]$/.test(k) && v) w = { ...v, ...(v.to && { to: z3(v.to) }), ...(v.pole && { pole: z3(v.pole) }), ...(v.flat && { flat: [v.flat[0], -v.flat[1]] }), ...(v.forearm && { forearm: [v.forearm[0], -v.forearm[1]] }), ...(v.swing && { swing: [v.swing[0], -v.swing[1]] }) };
    o[swap(k)] = w;
  }
  return o;
}

/* ---------- 사람 ---------- */
/* 옷: sport 반팔·반바지(기본), long 긴팔·긴바지, hanbok 저고리·바지. 머리: short(기본), pony 묶은 머리, bun 상투 */
const R3D_OUTFITS = ['sport', 'long', 'hanbok'], R3D_HAIR = ['short', 'pony', 'bun'];
const R3D_HUMAN = { hipY: 0.95, thigh: 0.46, shin: 0.46, upper: 0.33, fore: 0.36, ankleY: 0.07 };
const R3D_FINGERS = [[0.03, [0.038, 0.025, 0.021]], [0.01, [0.043, 0.028, 0.022]], [-0.01, [0.04, 0.026, 0.022]], [-0.029, [0.031, 0.021, 0.019]]];   // [x 위치, 마디 길이]: 검지~새끼
function r3dHuman(THREE, opt = {}) {
  const rig = r3dRig(THREE), H = R3D_HUMAN, V = rig.V, m = rig.mat;
  const outfit = opt.outfit || 'sport', hairStyle = opt.hairStyle || 'short';
  if (!R3D_OUTFITS.includes(outfit) || !R3D_HAIR.includes(hairStyle)) throw new Error('r3dHuman: 모르는 outfit·hairStyle ' + outfit + ' ' + hairStyle);
  const hanbok = outfit === 'hanbok', covered = outfit !== 'sport';
  const skin = m(opt.skin || 0xeab58c, 0.65), shirt = m(opt.shirt || (hanbok ? 0x3f6f8f : 0xff7a3d), 0.55), short = m(opt.shorts || (hanbok ? 0xe9e4d6 : 0x24345c), 0.7), hair = m(0x2c2118, 0.8), dark = m(0x1b1f2a, 0.5), white = m(0xf6f7fa, 0.35), shoe = m(0xf3f5f8, 0.35), sole = m(0x30384a), lip = m(0x8a3f3a, 0.5), tieBand = m(0x2c3550, 0.6);
  const all = { x: [-180, 180], y: [-180, 180], z: [-180, 180] }, detail = [], coarse = [];
  rig.add('pelvis', null, [0, H.hipY, 0], all);
  rig.add('spine1', 'pelvis', [0, 0.12, 0], { x: [-12, 12], y: [-15, 15], z: [-30, 20] });
  rig.add('spine2', 'spine1', [0, 0.12, 0], { x: [-12, 12], y: [-20, 20], z: [-30, 20] });
  rig.add('chest', 'spine2', [0, 0.14, 0], { x: [-12, 12], y: [-15, 15], z: [-25, 20] });
  rig.add('neck', 'chest', [0, 0.18, 0], { x: [-25, 25], y: [-40, 40], z: [-55, 55] });
  rig.add('head', 'neck', [0, 0.1, 0], { x: [-20, 20], y: [-45, 45], z: [-55, 55] });
  /* 몸통: 골반~어깨를 한 겉면으로 만들고 척추 관절 4개에 나눠 붙인다(굽히고 비틀어도 이음새가 없다). 아직 쉬는 자세일 때 묶어야 한다 */
  const spine = ['pelvis', 'spine1', 'spine2', 'chest'], joint = [0, 0.12, 0.24, 0.38], waist = hanbok ? 0.15 : 0.12;
  const weight = y => { for (let i = 1; i < 4; i++) { const u = (y - joint[i] + 0.05) / 0.1; if (u < 1) return u <= 0 ? [[i - 1, 1]] : [[i - 1, 1 - u], [i, u]]; } return [[3, 1]]; };
  const trunk = [[-0.095, 0.012, 0.03], [-0.075, 0.062, 0.095], [-0.045, 0.088, 0.128], [0, 0.095, 0.142], [0.06, 0.086, 0.137], [0.12, 0.082, 0.13], [0.15, 0.082, 0.13], [0.19, 0.083, 0.132], [0.24, 0.082, 0.13], [0.29, 0.09, 0.143], [0.33, 0.094, 0.149], [0.385, 0.1, 0.159], [0.44, 0.108, 0.172], [0.49, 0.111, 0.177], [0.525, 0.095, 0.158], [0.548, 0.058, 0.105], [0.558, 0.012, 0.03]];
  const body = rig.loft(trunk.map(([y, rx, rz]) => ({ y: H.hipY + y, rx, rz, m: y < waist ? short : shirt, w: weight(y) })), 24);
  const torso = new THREE.SkinnedMesh(body.geo, body.mats); torso.castShadow = true; torso.frustumCulled = false; rig.group.add(torso);
  rig.group.updateMatrixWorld(true); torso.bind(new THREE.Skeleton(spine.map(n => rig.joints[n])), new THREE.Matrix4());
  if (hanbok) {   // 동정(흰 깃)과 고름
    const trim = m(0xf6f7fa, 0.6), tie = m(opt.tie || 0x9c2f3b, 0.6);
    [-1, 1].forEach(s => [[0.062, 0.17, 0.05], [0.092, 0.14, 0.041], [0.109, 0.11, 0.032], [0.113, 0.07, 0.014], [0.104, 0.03, -0.006]].reduce((a, b) => { rig.seg('chest', trim, [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], 0.009, 0.009, false); return b; }));   // 가슴 겉면을 따라 꺾는다
    rig.ball('chest', tie, [0.113, 0.025, 0.02], [0.012, 0.018, 0.022]);
    [0.012, 0.034].forEach((z, i) => rig.seg('spine2', tie, [0.108, 0.155, z], [0.104, 0.01 + i * 0.035, z + 0.012], 0.01, 0.014, false));
  }
  if (outfit === 'long') rig.seg('neck', shirt, [0, -0.03, 0], [0, 0.05, 0], 0.064, 0.056, false);
  rig.seg('neck', skin, [0, -0.02, 0], [0, 0.1, 0], 0.048, 0.043, false);
  /* 머리와 얼굴 (머리 관절에서 0.11 위가 머리 중심) */
  const face = new THREE.Group(); face.position.set(0, 0.11, 0); rig.joints.head.add(face);
  rig.ball(face, skin, [0, 0, 0], [0.098, 0.12, 0.094]);
  const cap = rig.mesh(face, new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, [-0.008, 0.008, 0], [0.108, 0.128, 0.105]); cap.rotation.z = 0.45;
  [-1, 1].forEach(s => rig.ball(face, skin, [-0.005, -0.005, s * 0.095], [0.018, 0.028, 0.012]));
  rig.ball(face, skin, [0.03, -0.083, 0], [0.052, 0.034, 0.056]);   // 턱
  if (hairStyle === 'pony') { rig.ball(face, hair, [-0.105, 0.035, 0], 0.035); rig.seg(face, hair, [-0.115, 0.03, 0], [-0.15, -0.12, 0], 0.036, 0.012); }
  if (hairStyle === 'bun') { rig.ball(face, hair, [-0.015, 0.138, 0], [0.042, 0.038, 0.042]); }
  [-1, 1].forEach(s => coarse.push(rig.ball(face, dark, [0.092, 0.014, s * 0.033], [0.005, 0.009, 0.008])));   // 작게 볼 때의 눈
  rig.seg(face, skin, [0.092, 0.008, 0], [0.108, -0.022, 0], 0.008, 0.011, false); rig.ball(face, skin, [0.104, -0.023, 0], 0.011);
  const eyes = [-1, 1].map(s => {
    const c = new THREE.Group(); c.position.set(0.078, 0.014, s * 0.033); face.add(c);
    detail.push(rig.ball(c, white, [0, 0, 0], 0.017));
    const iris = new THREE.Group(); c.add(iris); detail.push(rig.ball(iris, dark, [0.0152, 0, 0], [0.004, 0.0075, 0.0075]));
    const lid = rig.mesh(c, new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin, [0, 0, 0], [0.0195, 0.0195, 0.0195]); detail.push(lid);
    const brow = rig.mesh(c, new THREE.BoxGeometry(0.006, 0.006, 0.03), hair, [0.022, 0.026, 0]);
    return { s, iris, lid, brow };
  });
  const lips = rig.mesh(face, new THREE.TorusGeometry(0.022, 0.0035, 8, 20, Math.PI), lip, [0.091, -0.052, 0]); lips.rotation.order = 'YXZ'; lips.rotation.y = Math.PI / 2;
  const mouth = rig.ball(face, dark, [0.084, -0.056, 0], [0.01, 0.001, 0.018]);
  /* 팔·손·다리 */
  [['R', 1], ['L', -1]].forEach(([S, s]) => {
    rig.add('clav' + S, 'chest', [0, 0.11, s * 0.035], { x: [-35, 35], y: [-30, 30] });
    rig.add('shoulder' + S, 'clav' + S, [0.02, 0, s * 0.165], all);
    rig.add('elbow' + S, 'shoulder' + S, [0, -H.upper, 0], { z: [0, 155] });
    rig.add('wrist' + S, 'elbow' + S, [0, -H.fore, 0], { x: [-90, 90], y: [-90, 90], z: [-30, 30] });
    rig.seg('clav' + S, shirt, [0, 0, 0], [0.02, 0, s * 0.165], 0.045, 0.062);
    const U = H.upper, F = H.fore, A = 'shoulder' + S, B = 'elbow' + S;
    if (hanbok) {   // 배래: 팔꿈치 아래가 둥글게 넓고 손목에서 좁다
      rig.limb(A, [[0, 0.064, shirt], [U, 0.058, shirt]]);
      rig.limb(B, [[0, 0.058, shirt], [0.14, 0.072, shirt, 0.0], [0.26, 0.062, shirt], [F - 0.04, 0.036, shirt]]);
      rig.limb(B, [[F - 0.07, 0.03, skin], [F, 0.024, skin]]);
    } else if (covered) {
      rig.limb(A, [[0, 0.062, shirt], [0.12, 0.057, shirt], [U, 0.046, shirt]]);
      rig.limb(B, [[0, 0.046, shirt], [0.09, 0.047, shirt], [F - 0.05, 0.036, short], [F - 0.015, 0.033, short]]);
      rig.limb(B, [[F - 0.04, 0.027, skin], [F, 0.024, skin]]);
    } else {
      rig.limb(A, [[0, 0.064, shirt], [0.16, 0.05, shirt], [0.16, 0.044, skin], [U, 0.036, skin]]);
      rig.limb(B, [[0, 0.037, skin], [0.09, 0.04, skin], [F, 0.024, skin]]);
    }
    const digits = new THREE.Group(); rig.joints['wrist' + S].add(digits); detail.push(digits);
    rig.ball('wrist' + S, skin, [0, -0.047, 0], [0.042, 0.05, 0.016]);
    const mitt = rig.ball('wrist' + S, skin, [0, -0.11, -s * 0.006], [0.038, 0.048, 0.014]); coarse.push(mitt);
    R3D_FINGERS.forEach(([x, len], i) => {
      let parent = 'wrist' + S, at = [x, -0.09, 0];
      len.forEach((l, k) => { const n = `f${S}${i + 1}_${k}`; rig.add(n, parent, at, { x: [-100, 100], z: k ? [0, 0] : [-20, 20] }); if (!k) { digits.add(rig.joints[n]); } rig.seg(n, skin, [0, 0, 0], [0, -l, 0], 0.0095 - k * 0.0011, 0.0085 - k * 0.0011); parent = n; at = [0, -l, 0]; });
    });
    let parent = 'wrist' + S, at = [0.028, -0.022, -s * 0.004];
    [0.038, 0.03, 0.025].forEach((l, k) => { const n = `f${S}0_${k}`; rig.add(n, parent, at, { x: [-80, 80], z: [-60, 70] }); if (!k) digits.add(rig.joints[n]); rig.seg(n, skin, [0, 0, 0], [0, -l, 0], 0.0125 - k * 0.0017, 0.0108 - k * 0.0017); parent = n; at = [0, -l, 0]; });
    rig.add('hip' + S, 'pelvis', [0, 0, s * 0.095], all);
    rig.add('knee' + S, 'hip' + S, [0, -H.thigh, 0], { z: [-162, 0] });
    rig.add('ankle' + S, 'knee' + S, [0, -H.shin, 0], all);
    rig.add('toe' + S, 'ankle' + S, [0.11, -0.045, 0], { z: [-10, 70] });
    const T = H.thigh, N = H.shin, C = 'hip' + S, D = 'knee' + S;
    if (hanbok) {   // 바지통이 넓고 발목에서 대님으로 묶는다
      rig.limb(C, [[0, 0.1, short], [0.16, 0.108, short], [T, 0.085, short]]);
      rig.limb(D, [[0, 0.085, short], [0.2, 0.094, short], [N - 0.09, 0.05, tieBand], [N - 0.06, 0.042, short], [N - 0.01, 0.046, short]]);
    } else if (covered) {
      rig.limb(C, [[0, 0.092, short], [0.14, 0.086, short], [T, 0.062, short]]);
      rig.limb(D, [[0, 0.062, short], [0.13, 0.062, short, -0.004], [N - 0.02, 0.046, short]]);
    } else {
      rig.limb(C, [[0, 0.092, short], [0.26, 0.074, short], [0.26, 0.066, skin], [T, 0.052, skin]]);
      rig.limb(D, [[0, 0.052, skin], [0.13, 0.055, skin, -0.006], [N, 0.033, skin]]);
    }
    rig.seg('ankle' + S, shoe, [-0.025, -0.028, 0], [0.105, -0.04, 0], 0.043, 0.038); rig.seg('toe' + S, shoe, [0, 0.005, 0], [0.055, 0.002, 0], 0.036, 0.028);
    rig.ball('ankle' + S, sole, [0.045, -0.062, 0], [0.11, 0.012, 0.046]);
  });

  function setHand(S, s, h) {
    const q = r3dHand(h), c = q.curl.map(v => r3dClamp(v, 0, 1)), sp = r3dClamp(q.spread || 0, 0, 1);
    for (let i = 1; i <= 4; i++) [80, 95, 70].forEach((a, k) => rig.rot(`f${S}${i}_${k}`, s * a * c[i], 0, k ? 0 : [13, 4, -5, -15][i - 1] * sp));
    [[18, 40 - 35 * c[0] + 12 * sp], [45, 0], [55, 0]].forEach(([x, z], k) => rig.rot(`f${S}0_${k}`, s * x * c[0] + (k ? 0 : s * 12), 0, k ? -c[0] * 12 : z));
  }
  function setFace(f, gaze) {
    const q = typeof f === 'string' ? R3D_FACES[f] : f || {}, blink = r3dClamp(q.blink || 0, 0, 1), frown = r3dClamp(q.frown || 0, 0, 1), up = r3dClamp(q.brow || 0, -1, 1), smile = r3dClamp(q.smile || 0, -1, 1), open = r3dClamp(q.open || 0, 0, 1), [gy, gp] = gaze || [0, 0];
    eyes.forEach(e => { e.lid.rotation.z = -r3dLerp(-32, 92, blink) * R3D_D; e.iris.rotation.set(0, r3dClamp(gy, -28, 28) * R3D_D, r3dClamp(gp, -20, 20) * R3D_D); e.brow.position.y = 0.026 + 0.009 * up - 0.004 * frown; e.brow.rotation.x = -e.s * 0.45 * frown; });
    lips.scale.y = Math.abs(smile) < 0.05 ? 0.08 : Math.abs(smile) * 0.7; lips.rotation.x = smile >= 0 ? Math.PI : 0; lips.position.y = -0.052 + (smile >= 0 ? 0.006 * smile : 0) - 0.008 * open;
    mouth.scale.set(0.01, 0.001 + 0.017 * open, 0.018 - 0.004 * open);
  }
  /* 팔: {to:[월드], at:'wrist'|'palm', pole:[x,y,z]} 또는 {raise 드는 각(0 내림~180 위), plane 드는 방향(0 앞, 90 옆, 120 뒤쪽 옆), turn 바깥 돌림, elbow} */
  function setArm(S, s, a, yawQ) {
    rig.rot('clav' + S, -s * (a.shrug || 0), s * -(a.reach || 0), 0);
    if (a.forearm) {   // 아래팔을 바닥에: forearm = 팔꿈치→손 방향 [x,z], swing = 어깨에서 팔꿈치가 벗어나는 방향 [x,z]
      rig.group.updateWorldMatrix(true, true);
      const Sh = rig.world('shoulder' + S), drop = r3dClamp(Sh.y - 0.04, -H.upper, H.upper), sw = V(...[a.swing?.[0] ?? 1, 0, a.swing?.[1] ?? 0]).normalize(), E = Sh.clone().addScaledVector(sw, Math.sqrt(H.upper * H.upper - drop * drop)); E.y -= drop;
      const f = V(a.forearm[0], 0, a.forearm[1]).normalize(), Wr = E.clone().addScaledVector(f, H.fore); Wr.y = 0.025;
      r3dIK(rig, 'shoulder' + S, 'elbow' + S, 'wrist' + S, Wr, E.clone().sub(Sh), 1);
      const Y = f.clone().negate(), Z = V(0, s, 0), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z));
      rig.joints['wrist' + S].quaternion.copy(rig.joints['elbow' + S].getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq)); return 0;
    }
    if (a.to && a.flat) {   // flat = 손끝 방향 [x,z]: 손바닥을 바닥과 나란히, to 는 손바닥 가운데
      const f = V(a.flat[0], 0, a.flat[1]).normalize(), Y = f.clone().negate(), Z = V(0, s, 0), X = Y.clone().cross(Z), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      const want = V(...a.to), miss = r3dIK(rig, 'shoulder' + S, 'elbow' + S, 'wrist' + S, want.clone().addScaledVector(f, -0.06), V(...(a.pole || [-0.6, -0.5, s * 0.6])).applyQuaternion(yawQ), 1);
      rig.joints['wrist' + S].quaternion.copy(rig.joints['elbow' + S].getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq)); return miss;
    }
    if (a.to) {
      const want = V(...a.to), pole = V(...(a.pole || [-0.6, -0.5, s * 0.6])).applyQuaternion(yawQ); let goal = want.clone();
      for (let n = 0; n < 4; n++) { const miss = r3dIK(rig, 'shoulder' + S, 'elbow' + S, 'wrist' + S, goal, pole, 1); if (a.at !== 'palm') return miss; goal = want.clone().sub(rig.world('wrist' + S, [0, -0.06, 0]).sub(rig.world('wrist' + S))); }
      return rig.world('wrist' + S, [0, -0.06, 0]).distanceTo(want);
    }
    const e = rig.lim(a.raise, 0, 180, S + '.raise') * R3D_D, p = rig.lim(a.plane, -100, 150, S + '.plane') * R3D_D, t = rig.lim(a.turn, -90, 110, S + '.armTurn') * R3D_D, Y = V(0, 1, 0), Q = (axis, ang) => new THREE.Quaternion().setFromAxisAngle(axis, ang);
    rig.joints['shoulder' + S].quaternion.copy(Q(Y, -s * p).multiply(Q(V(0, 0, 1), e)).multiply(Q(Y, s * (p - t)))); rig.rot('elbow' + S, 0, 0, a.elbow || 0); return 0;
  }
  /* 다리: {to:[발목 월드], pole, toe, pitch} 또는 {flex, abduct, knee} */
  function setLeg(S, s, a, yawQ, yaw) {
    let miss = 0;
    if (a.to) miss = r3dIK(rig, 'hip' + S, 'knee' + S, 'ankle' + S, V(...a.to), V(...(a.pole || [1, 0, s * 0.12])).applyQuaternion(yawQ), -1, 162);
    else { rig.joints['hip' + S].rotation.set(-s * rig.lim(a.abduct, -30, 90, S + '.abduct') * R3D_D, -s * rig.lim(a.turn, -60, 90, S + '.legTurn') * R3D_D, rig.lim(a.flex, -40, 150, S + '.flex') * R3D_D, 'XZY'); rig.rot('knee' + S, 0, 0, -(a.knee || 0)); }
    rig.group.updateWorldMatrix(true, true);
    if (a.point === undefined) {   // 발바닥을 바닥에 나란히 (out = 발끝을 밖으로)
      const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw - s * (a.out ?? 6) * R3D_D, (a.pitch || 0) * R3D_D, 'YZX'));
      rig.joints['ankle' + S].quaternion.copy(rig.joints['knee' + S].getWorldQuaternion(new THREE.Quaternion()).invert().multiply(flat));
    } else rig.joints['ankle' + S].rotation.set(0, 0, -rig.lim(a.point, -30, 90, S + '.point') * R3D_D);   // 정강이에 대한 발목 각(발끝 뻗기 +)
    rig.rot('toe' + S, 0, 0, a.toe || 0);
    return miss;
  }
  /* 전체 자세. 안 적은 것은 서 있는 자세.
     at [x,z], hipY, heading(오른쪽 +), hips(골반 돌림), twist(골반에 대해 가슴을 오른쪽으로), lean(앞으로), side(오른쪽으로),
     look [월드점] 또는 headYaw·headPitch, face, gaze, armR/armL, handR/handL, wristR/wristL {flex, turn, dev}, legR/legL */
  function pose(q = {}) {
    const [x, z] = q.at || [0, 0], heading = q.heading || 0, yaw = -heading * R3D_D, miss = {}; rig.clamps.length = 0;
    rig.joints.pelvis.position.set(x, q.hipY ?? H.hipY, z); rig.rot('pelvis', q.hipSide || 0, -(heading + (q.hips || 0)), -(q.hipLean || 0), 'YZX');
    const tw = q.twist || 0, ln = q.lean || 0, sd = q.side || 0;
    [['spine1', 0.3, 0.35], ['spine2', 0.4, 0.4], ['chest', 0.3, 0.25]].forEach(([n, a, b]) => rig.rot(n, sd * b, -tw * a, -ln * b));
    rig.rot('neck'); rig.rot('head'); rig.group.updateWorldMatrix(true, true);   // look 계산이 직전 고개 각도에 끌려가지 않게
    const yawQ = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), chestQ = rig.joints.chest.getWorldQuaternion(new THREE.Quaternion());
    let hy = q.headYaw || 0, hp = q.headPitch || 0, gaze = q.gaze || [0, 0];
    if (q.look) { const d = V(...q.look).sub(rig.world('head', [0, 0.11, 0])).applyQuaternion(chestQ.clone().invert()); hy = -Math.atan2(-d.z, d.x) / R3D_D; hp = Math.atan2(d.y, Math.hypot(d.x, d.z)) / R3D_D; gaze = [-(hy - r3dClamp(hy, -75, 75)), hp - r3dClamp(hp, -45, 45)]; }
    rig.rot('neck', 0, -hy * 0.4, hp * 0.4); rig.rot('head', 0, -hy * 0.6, hp * 0.6);
    const chestYaw = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw - ((q.hips || 0) + tw) * R3D_D);
    [['R', 1], ['L', -1]].forEach(([S, s]) => {
      miss['arm' + S] = setArm(S, s, q['arm' + S] || { raise: 9, plane: 65, elbow: 14 }, chestYaw);
      const w = q['wrist' + S] || {}; rig.rot('wrist' + S, s * (w.flex || 0), -s * (w.turn || 0), w.dev || 0); setHand(S, s, q['hand' + S] || 'relaxed');
      if (a_palm(q['arm' + S]) || q['arm' + S]?.forearm) miss['arm' + S] = setArm(S, s, q['arm' + S], chestYaw);   // 손목을 돌린 뒤 손바닥 위치를 다시 맞춘다
      const foot = V(0.02, H.ankleY, s * 0.13).applyQuaternion(yawQ);
      miss['leg' + S] = setLeg(S, s, q['leg' + S] || { to: [x + foot.x, H.ankleY, z + foot.z] }, yawQ, yaw);
    });
    torso.boundingBox = torso.boundingSphere = null;   // 자세가 바뀌면 다시 계산하게
    setFace(q.face, gaze); miss.clamped = rig.clamps.slice(); return miss;
  }
  const a_palm = a => a && a.to && a.at === 'palm';
  /* 작게 보일 때는 손가락·눈을 빼고 벙어리장갑으로. 손이 화면에서 60px(T.s ≈ 330) 넘게 보일 때만 켜면 된다 */
  const setDetail = on => { detail.forEach(o => { o.visible = on; }); coarse.forEach(o => { o.visible = !on; }); };
  [...detail, face].forEach(o => o.traverse(c => { c.castShadow = false; }));
  cap.castShadow = true;
  setDetail(true); pose();
  return { rig, group: rig.group, pose, detail: setDetail, at: (name, off) => { const p = rig.world(name, off); return [p.x, p.y, p.z]; }, color: c => shirt.color.set(c),
    outfit, face: setFace, moved: () => { torso.boundingBox = torso.boundingSphere = null; } };   // 관절을 직접 돌린 뒤(motion.js) 표정·겉면 갱신용
}

/* ---------- 무게중심·바닥 접촉 (사람) ---------- */
/* 분절 질량비와 질량중심 위치(몸쪽 끝에서의 비율): de Leva(1996) 남성 값, BMClab/BMC 의 BSPmale_ZdeLeva.txt. 끝점은 이 모형의 관절로 근사 */
function r3dCom(h) {
  const r = h.rig, W = (n, o) => r.world(n, o), sum = r.V(0, 0, 0); let total = 0;
  const seg = (m, a, b, f) => { sum.addScaledVector(a.lerp(b, f), m); total += m; };
  seg(0.0694, W('head', [0, 0.23, 0]), W('head', [0.03, 0.045, 0]), 0.5976);
  seg(0.4346, W('neck'), W('hipR').add(W('hipL')).multiplyScalar(0.5), 0.4486);
  for (const S of ['R', 'L']) {
    seg(0.0271, W('shoulder' + S), W('elbow' + S), 0.5772); seg(0.0162, W('elbow' + S), W('wrist' + S), 0.4574); seg(0.0061, W('wrist' + S), W('wrist' + S, [0, -0.09, 0]), 0.79);
    seg(0.1416, W('hip' + S), W('knee' + S), 0.4095); seg(0.0433, W('knee' + S), W('ankle' + S), 0.4395); seg(0.0137, W('ankle' + S, [-0.065, -0.055, 0]), W('toe' + S, [0.08, 0, 0]), 0.4415);
  }
  const p = sum.multiplyScalar(1 / total); return [p.x, p.y, p.z];
}
/* 겉면 꼭짓점을 관절별로 모은다(보이는 것만). 바닥에 닿은 곳·뚫고 들어간 곳 계산용 */
function r3dSurface(h) {
  const r = h.rig, T = r.THREE, names = new Map(Object.entries(r.joints).map(([n, o]) => [o, n])), out = {}; r.group.updateWorldMatrix(true, true); r.group.updateMatrixWorld(true);
  r.group.traverseVisible(o => {
    if (!o.isMesh) return; let j = o; while (j && !names.has(j)) j = j.parent; const n = names.get(j), a = o.geometry.attributes.position, v = new T.Vector3();
    const si = o.isSkinnedMesh && o.geometry.attributes.skinIndex, sw = si && o.geometry.attributes.skinWeight;
    for (let i = 0; i < a.count; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld);   // 스키닝 겉면은 뼈를 따라간 위치, 비중이 큰 관절에 넣는다
      let key = n; if (si) { let k = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; key = names.get(o.skeleton.bones[si.getComponent(i, k)]); }
      (out[key] ||= []).push(v.x, v.y, v.z);
    }
  });
  return out;
}
/* 바닥에서 tol 안에 있는 점들의 볼록 껍질(받침면)과 무게중심. inside = 받침면 밖으로 벗어난 거리(안이면 0) */
function r3dBalance(h, tol = 0.015) {
  const pts = []; for (const a of Object.values(r3dSurface(h))) for (let i = 0; i < a.length; i += 3) if (a[i + 1] < tol) pts.push([a[i], a[i + 2]]);
  const com = r3dCom(h), c = [com[0], com[2]]; if (pts.length < 3) return { com, hull: pts, outside: Infinity };
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = list => { const s = []; for (const p of list) { while (s.length > 1 && cross(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
  const hull = half(pts).concat(half(pts.slice().reverse())); let outside = 0, inside = true;
  hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length], dx = b[0] - a[0], dz = b[1] - a[1], t = r3dClamp(((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (cross(a, b, c) < 0) inside = false; const d = Math.hypot(c[0] - a[0] - t * dx, c[1] - a[1] - t * dz); if (i === 0 || d < outside) outside = d; });
  return { com, hull, outside: inside ? 0 : outside };
}

/* ---------- 곤충 (구조 확인용 시험작. 생물학적 정확도는 따지지 않았다) ---------- */
function r3dInsect(THREE, opt = {}) {
  const rig = r3dRig(THREE), V = rig.V, body = rig.mat(opt.color || 0x6b3f1d, 0.35), leg = rig.mat(0x2a1a10, 0.5), eye = rig.mat(0x111111, 0.2), all = { x: [-180, 180], y: [-180, 180], z: [-180, 180] };
  rig.add('thorax', null, [0, 0.28, 0], all); rig.ball('thorax', body, [0, 0, 0], [0.18, 0.12, 0.13]);
  rig.add('head', 'thorax', [0.2, 0.02, 0], all); rig.ball('head', body, [0.06, 0, 0], [0.1, 0.085, 0.095]); [-1, 1].forEach(s => rig.ball('head', eye, [0.1, 0.03, s * 0.065], 0.035));
  rig.add('abdomen', 'thorax', [-0.16, 0, 0], all); rig.ball('abdomen', body, [-0.2, 0.01, 0], [0.24, 0.13, 0.15]);
  const legs = [];
  [['F', 0.11, 0.34], ['M', 0, 0.02], ['B', -0.11, -0.32]].forEach(([p, x, fx]) => [['R', 1], ['L', -1]].forEach(([S, s]) => {
    const n = p + S; rig.add('c' + n, 'thorax', [x, -0.04, s * 0.11], all); rig.add('t' + n, 'c' + n, [0, -0.26, 0], { z: [-170, 170] }); rig.add('e' + n, 't' + n, [0, -0.34, 0]);
    rig.seg('c' + n, leg, [0, 0, 0], [0, -0.26, 0], 0.028, 0.02); rig.seg('t' + n, leg, [0, 0, 0], [0, -0.34, 0], 0.02, 0.008);
    legs.push({ n, s, rest: [fx, s * 0.4], group: (p === 'M') === (s > 0) ? 1 : 0 });   // 세 다리씩 두 조(앞R·가운데L·뒤R)
  }));
  const ant = [-1, 1].map(s => { let parent = 'head', at = [0.14, 0.06, s * 0.035]; return [0, 1, 2, 3].map(k => { const n = `a${s > 0 ? 'R' : 'L'}${k}`; rig.add(n, parent, at, all); rig.seg(n, leg, [0, 0, 0], [0.09, 0.02, s * 0.012], 0.008, 0.006, false); parent = n; at = [0.09, 0.02, s * 0.012]; return n; }); });
  /* phase: 걸음 주기(0~1 이 한 바퀴), stride: 보폭, wave: 더듬이 흔들림 */
  function pose(q = {}) {
    const ph = q.phase || 0, stride = q.stride ?? 0.16, miss = {}, feet = {};
    ant.forEach(ch => ch.forEach(n => rig.joints[n].rotation.set(0, 0, 0)));
    legs.forEach(l => {
      const u = ((ph + l.group * 0.5) % 1 + 1) % 1, swing = u < 0.5, k = swing ? u * 2 : (u - 0.5) * 2, fx = l.rest[0] + stride * (swing ? k - 0.5 : 0.5 - k), y = 0.01 + (swing ? 0.09 * Math.sin(Math.PI * k) : 0);
      const target = V(fx, y, l.rest[1]); miss[l.n] = r3dIK(rig, 'c' + l.n, 't' + l.n, 'e' + l.n, target, V(0, 1, l.s * 0.7), 1, 170); feet[l.n] = [fx, y, l.rest[1]];
    });
    const w = q.wave ?? Math.sin(ph * Math.PI * 2);
    ant.forEach((ch, i) => { const s = i ? 1 : -1; r3dCCD(rig, ch, [0.09, 0.02, s * 0.012], rig.world('head', [0.4, 0.2 + 0.07 * w * s, s * 0.14]), 4); });
    return { miss, feet };
  }
  pose(); return { rig, group: rig.group, pose, detail: () => {}, at: (name, off) => { const p = rig.world(name, off); return [p.x, p.y, p.z]; } };
}

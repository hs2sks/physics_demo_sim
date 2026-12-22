// 겉모양 바꾸기: Blender 모형 + figure3d(r3dHuman) 인물. 움직임·부품 구성은 장치 코드 그대로
import * as THREE from "three";
import { mergeGeometries } from "../../../vendor/three-0.186.1/examples/jsm/utils/BufferGeometryUtils.js";
const WOOD = 0x8b5a2b, BRONZE = 0x7d6a43, ROOF = 0x3a4048, STONE = 0xa8a29a;
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...o });
const all = (parts, name) => parts.flatMap((p) => p.group.getObjectsByProperty("name", name));
const byName = (parts, name) => all(parts, name)[0];
const hide = (parts, ...names) => names.forEach((n) => all(parts, n).forEach((o) => { o.visible = false; o.userData.nopick = true; }));
const put = (parent, geo, material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); parent.add(o); return o; };
const swap = (parts, name, geo) => all(parts, name).forEach((o) => { o.geometry = geo; if (o.material.side !== THREE.DoubleSide && !o.material.transparent) o.material.side = THREE.DoubleSide; });

// 관복 입은 사람(키 약 1.75 m). 손가락·눈을 빼서 가볍게
function official(M, shirt) {
  const h = r3dHuman(THREE, { shirt, shorts: shirt }); h.detail(false);
  put(h.rig.joints.pelvis, M.robe, mat(shirt, { side: THREE.DoubleSide }));
  put(h.rig.joints.head, M.hat, mat(0x1b1b1f));
  return h;
}
// 움직이지 않는 인형은 재질별로 합쳐 그리기 횟수를 줄인다
function bake(h) {
  h.group.updateWorldMatrix(true, true);
  const by = new Map();
  h.group.traverseVisible((o) => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push(g); });
  return [...by].map(([m, gs]) => [mergeGeometries(gs), m]);
}
function shellExtras(parts, skin, M, extras) {
  const shell = parts.find((p) => p.name.includes("겉틀")).group;
  for (const [geo, color, x, y, z] of extras) { const o = put(shell, M[geo], mat(color, { transparent: true, side: THREE.DoubleSide }), x, y, z); skin.push(o); }
}

export const dressJagyeok = (M) => ({ parts, skin }) => {
  for (const n of ["jar-big", "jar-small", "spoon", "bell", "pillar6"]) swap(parts, n, M[n]);
  hide(parts, "bell-cap", "slab", "striker-body", "striker-head", "doll-body", "doll-head");
  const susu = parts.find((p) => p.name === "수수호").group; put(susu, M["susuho-bands"], mat(BRONZE, { metalness: 0.6 }), -5, 2.1, 0);
  shellExtras(parts, skin, M, [["roof", ROOF, 1.7, 6.06, 0], ["plinth-j", STONE, 1.7, 0, 0]]);

  // 종 치는 인형: 오른손이 채를 따라간다
  const striker = byName(parts, "striker"), mallet = byName(parts, "mallet"), h = official(M, 0x8a2f2f), S = 0.8, AT = new THREE.Vector3(1.9, 2.62, 0.3);
  striker.add(h.group); let miss = 0;
  const palm = new THREE.Object3D(); palm.name = "palm-mark"; palm.position.set(0, -0.06, 0); h.rig.joints.wristR.add(palm);
  const q = new THREE.Vector3();
  function update() {
    const off = striker.position;                       // 분해 보기에서 부품이 옮겨진 만큼
    mallet.updateWorldMatrix(true, false); mallet.localToWorld(q.set(0, -0.13, 0)).sub(off);
    // figure3d 는 원점에 선 상태로 자세를 계산하므로, 잠시 떼어 계산한 뒤 제자리에 놓는다(왼쪽을 보게 180° 돌림)
    striker.remove(h.group); h.group.position.set(0, 0, 0); h.group.rotation.set(0, 0, 0); h.group.scale.setScalar(1);
    const to = [-(q.x - AT.x) / S, (q.y - AT.y) / S, -(q.z - AT.z) / S];
    const r = h.pose({ armR: { to, at: "palm" }, armL: { raise: 12, plane: 30, elbow: 25 }, look: [to[0] + 0.5, to[1] + 0.2, to[2]], face: "focus" });
    miss = Math.max(miss, r.armR * S);
    h.group.position.copy(AT); h.group.rotation.y = Math.PI; h.group.scale.setScalar(S); striker.add(h.group);
  }
  // 팻말 인형: 두 손으로 팻말을 든다
  const doll = byName(parts, "doll"), d = official(M, 0x2f5d8a);
  d.pose({ armR: { to: [0.34, 0.8, 0.26], at: "palm" }, armL: { to: [0.34, 0.8, -0.26], at: "palm" }, face: "smile" });
  d.group.scale.setScalar(0.66); d.group.position.set(0, -1.4, 0); d.group.rotation.y = -Math.PI / 2; doll.add(d.group);
  byName(parts, "card").position.y = -0.88;
  const faceMark = new THREE.Object3D(); faceMark.name = "doll-face"; faceMark.position.set(0, 0.11, 0); d.rig.joints.head.add(faceMark);
  put(doll, new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), mat(0x3b2f22), 0, -0.14, 0);     // 횡목에 매단 끈
  update();
  // 채 자루(z ≤ 0.06)와 몸통이 겹치지 않는지
  const torso = () => { h.group.updateWorldMatrix(true, true); let z = 9; for (const n of ["pelvis", "spine1", "spine2", "chest"]) for (const o of h.rig.joints[n].children) { if (o.isObject3D && o.type !== "Object3D") z = Math.min(z, new THREE.Box3().setFromObject(o).min.z - off().z); } return z; };
  const off = () => striker.position;
  return { pad: 1.1, update, report: () => ({ "손-채 최대 거리": +miss.toFixed(3), "몸통-채 자루 틈": +(torso() - 0.06).toFixed(3) }) };
};

export const dressSuun = (M) => ({ parts, skin }) => {
  for (const n of ["tank-big", "tank-small", "pillar94"]) swap(parts, n, M[n]);
  hide(parts, "wheel-part", "scoop-part", "ring-part", "puppet");
  const wheel = byName(parts, "wheel"); put(wheel, M.wheel, mat(WOOD));
  for (const s of all(parts, "scoop")) put(s, M.scoop, mat(BRONZE));
  put(byName(parts, "sphere"), M.armillary, mat(BRONZE, { metalness: 0.6 }));
  put(byName(parts, "sphere-part"), M["armillary-base"], mat(BRONZE), -1, 10.9, 0);
  put(byName(parts, "globe-part"), M["globe-frame"], mat(BRONZE), 0, 8, 0);
  shellExtras(parts, skin, M, [["rail", 0x8a2f2f, 0.2, 9.52, 0], ["eave", ROOF, 0.2, 5.6, 1.75], ["plinth-s", STONE, 0.2, 0, 0]]);
  const kinds = [0x8a2f2f, 0x2f5d8a, 0x2f6b5a].map((c, i) => { const h = official(M, c);
    h.pose(i === 0 ? { armR: { raise: 80, plane: 10, elbow: 70 } } : i === 1 ? { armR: { raise: 45, plane: 20, elbow: 90 }, armL: { raise: 45, plane: 20, elbow: 90 } } : {}); return bake(h); });
  let n = 0;
  for (const j of all(parts, "jack")) for (let i = 0; i < 8; i++, n++) {
    const a = i * Math.PI / 4, g = new THREE.Group(); g.position.set(0.55 * Math.sin(a), 0.05, 0.55 * Math.cos(a)); g.rotation.y = a - Math.PI / 2; g.scale.setScalar(0.42);
    for (const [geo, m] of kinds[i % 3]) put(g, geo, m.clone());
    j.add(g);
  }
  return { pad: 1.07, update() {}, report: () => ({ "시보 인형": n }) };
};

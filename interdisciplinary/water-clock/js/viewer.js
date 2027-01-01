import * as THREE from "three";
import { OrbitControls } from "orbit";
const $ = (s) => document.querySelector(s);
// 두 장치가 함께 쓰는 3D 뷰어: 선택·색·설명 카드·보기 3종·단계·분해
const WOOD = 0x8b5a2b, BRONZE = 0x7d6a43, COPPER = 0xc8702f, IRON = 0x3d434c;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...o });
const glass = () => mat(0x9fb4c8, { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
const clamp = (x) => Math.min(1, Math.max(0, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const path = (pts, u) => { if (u >= 1) return pts.at(-1).clone(); const i = Math.floor(u * (pts.length - 1)); return pts[i].clone().lerp(pts[i + 1], u * (pts.length - 1) - i); };
const fall = (a, b, u) => V(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u * u, a.z + (b.z - a.z) * u);
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
const box = (g, w, h, d, c, x, y, z = 0) => add(g, new THREE.BoxGeometry(w, h, d), mat(c), x, y, z);
const cyl = (g, r, h, m, x, y, z = 0, open = false) => add(g, new THREE.CylinderGeometry(r, r, h, 28, 1, open), m, x, y, z);
const ball = (g, r, c) => add(g, new THREE.SphereGeometry(r, 28, 18), mat(c, { metalness: 0.6, roughness: 0.35 }));
function rod(g, a, b, r, m) { const d = b.clone().sub(a), o = add(g, new THREE.CylinderGeometry(r, r, d.length(), 20, 1, r > 0.15), m);
  o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; }
const EV = { a: "자료에서 확인", b: "자료마다 다름", c: "모식" };
let audio = null;

function makeViewer(root, device, dress) {
  root.append($("#tpl").content.cloneNode(true));
  const q = (s) => root.querySelector(s), view = q(".view");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); view.append(renderer.domElement); renderer.domElement.setAttribute("aria-label", "3D 모형. 부품은 옆 목록에서도 고를 수 있습니다.");
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777060, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 10, 8); scene.add(sun);
  const controls = new OrbitControls(camera, renderer.domElement);
  const parts = [];
  const part = (name, role, ev, off, tag) => { const group = new THREE.Group(); scene.add(group); const p = { name, role, ev, off: V(...off), tag: V(...tag), group }; parts.push(p); return group; };
  let mode = "out", t = 0, playing = false, speed = 1, selected = -1;
  const dev = device({ THREE, scene, parts, part, add, box, cyl, ball, rod, mat, glass, V, clamp, seg, path, fall, WOOD, BRONZE, COPPER, IRON, setT: (x) => setT(x) });
  const { STEPS, skin, shell, end } = dev, P = new THREE.Vector3();
  const decor = dress?.({ parts, skin, scene });          // 여러 파일 버전: Blender 모형·figure3d 인물
  q(".time").max = end;
  q(".notes").innerHTML = $(`#notes-${root.id}`).innerHTML;
  const tags = parts.map((p, i) => { const b = document.createElement("button"); b.className = "tag"; b.textContent = i + 1; b.title = p.name; b.onclick = () => pick(i); view.append(b);
    const li = document.createElement("li"), c = document.createElement("button"); c.textContent = `${i + 1}. ${p.name}`; c.onclick = () => pick(i); li.append(c); q(".list").append(li); return b; });
  const items = [...q(".list").querySelectorAll("button")];
  function pick(i) {
    if (i === selected) i = -1;
    selected = i; const p = parts[i];
    if (p && mode === "out" && !p.out) setMode("ghost");
    q(".card").hidden = !p;
    if (p) { q(".info").innerHTML = `<h2>${i + 1}. ${p.name}</h2><p>${p.role}</p><span class="ev ${p.ev}">${EV[p.ev]}</span>`; P.copy(p.tag).add(p.group.position).project(camera); q(".card").classList.toggle("top", P.y < -0.05); }
    parts.forEach((r, j) => { const on = j === i; r.group.traverse((o) => { if (o.material?.emissive) { o.material.emissive.setHex(on ? 0xc2410c : 0); o.material.emissiveIntensity = 0.8; if (o.material.transparent && !skin.includes(o)) { o.userData.base ??= o.material.opacity; o.material.opacity = on ? 0.65 : o.userData.base; } } else if (o.isLine) o.material.color.setHex(on ? 0xea580c : 0x222222); }); tags[j].classList.toggle("on", on); items[j].classList.toggle("on", on); });
    if (p) { const a = q("aside"), li = items[i]; if (a.scrollHeight > a.clientHeight) a.scrollTop += li.getBoundingClientRect().top - a.getBoundingClientRect().top - a.clientHeight / 2; }
  }
  const stepAt = (x) => STEPS.findLastIndex((s) => x >= s[0]);
  const cap = () => { const text = STEPS[stepAt(t)][1] + dev.hint(t, mode); if (q(".cap").textContent !== text) q(".cap").textContent = text; };
  function setMode(m) {
    mode = m;
    for (const o of skin) { o.material.opacity = m === "ghost" ? 0.13 : 1; o.material.depthWrite = m !== "ghost"; }
    shell.visible = m !== "in";
    root.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
    if (m === "out" && selected >= 0 && !parts[selected].out) pick(-1);
    if (m === "in" && parts[selected]?.group === shell) pick(-1);
    cap();
  }
  function setT(x) {
    const was = t; t = Math.min(end, Math.max(0, x)); dev.apply(t); decor?.update(t); q(".time").value = t; cap();
    if (audio && playing) for (const s of dev.sound) if (was < s.at && t >= s.at) ding(s.f);
  }
  const ding = (f) => { const o = audio.createOscillator(), a = audio.createGain(); o.frequency.value = f; a.gain.setValueAtTime(0.25, audio.currentTime); a.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 1.2); o.connect(a).connect(audio.destination); o.start(); o.stop(audio.currentTime + 1.2); };
  const explode = (u) => parts.forEach((p) => p.group.position.copy(p.off).multiplyScalar(u));
  function home() {
    const u = +q(".explode").value, { c, halfW, halfH, grow } = dev.cam, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max((halfW + grow[0] * u) / (half * camera.aspect), (halfH + grow[1] * u) / half) * (decor?.pad ?? 1) + 1;
    controls.target.set(...c); camera.position.set(c[0] + d * 0.16, c[1] + d * 0.2, c[2] + d * 0.97); controls.update();
  }
  const setPlay = (on) => { playing = on; q(".play").textContent = on ? "⏸ 멈춤" : "▶ 작동"; };
  q(".play").onclick = () => { if (!playing && t >= end) setT(0); setPlay(!playing); };
  q(".time").oninput = (e) => { setPlay(false); setT(+e.target.value); };
  const stops = [...STEPS.map((s) => s[0]), end];
  q(".next").onclick = () => { setPlay(false); setT(stops.find((e) => e > t) ?? end); };
  q(".prev").onclick = () => { setPlay(false); setT(stops.findLast((e) => e < t) ?? 0); };
  root.querySelectorAll("[data-speed]").forEach((b) => b.onclick = () => { speed = +b.dataset.speed; root.querySelectorAll("[data-speed]").forEach((x) => x.classList.toggle("on", x === b)); });
  if (audio) q(".sound").textContent = "🔊 소리";
  q(".sound").onclick = () => { if (audio) { audio.close(); audio = null; } else audio = new AudioContext(); document.querySelectorAll(".sound").forEach((b) => b.textContent = audio ? "🔊 소리" : "🔇 소리"); };
  root.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { if (b.dataset.mode !== "in") { q(".explode").value = 0; explode(0); home(); } setMode(b.dataset.mode); });
  q(".close").onclick = () => pick(-1);
  q(".explode").oninput = (e) => { if (+e.target.value > 0) setMode("in"); explode(+e.target.value); };
  q(".home").onclick = home; q(".explode").onchange = home;
  // 그림에서 바로 고르기: 끌기와 구분하고, 유리 통 안의 물체는 안쪽 것을 고른다
  const ray = new THREE.Raycaster(); let down;
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  renderer.domElement.addEventListener("pointerdown", (e) => down = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    const hits = ray.intersectObjects(parts.map((p) => p.group)).filter((h) => h.object.isMesh && !h.object.userData.nopick && shown(h.object) && !(skin.includes(h.object) && mode === "ghost"));
    const h = hits.find((x) => x.object.material.opacity > 0.9 && x.distance - hits[0].distance < 1) ?? hits[0];
    let o = h?.object; while (o && !parts.some((p) => p.group === o)) o = o.parent;
    const i = parts.findIndex((p) => p.group === o);
    pick(i);
  });
  const place = () => parts.forEach((p, i) => { P.copy(p.tag).add(p.group.position).project(camera); tags[i].style.left = (P.x + 1) / 2 * view.clientWidth + "px"; tags[i].style.top = (1 - P.y) / 2 * view.clientHeight + "px"; tags[i].hidden = (mode === "out" && !p.out) || (p.group === shell && mode === "in"); });
  new ResizeObserver(() => { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); home(); }).observe(view);
  setMode("out"); setT(0);
  window.__test ??= {};
  window.__test[root.id] = {
    ...dev.tests, decor: () => decor?.report() ?? null,
    set: (x, u = 0) => { setT(x); q(".explode").value = u; explode(u); home(); camera.updateMatrixWorld(); scene.updateMatrixWorld(); place(); },
    mode: setMode, selected: () => parts[selected]?.name ?? "없음",
    at: (name) => { const p = parts.find((r) => r.name === name); scene.updateMatrixWorld(true); camera.updateMatrixWorld(); let m; p.group.traverse((o) => { if (!m && o.isMesh) m = o; }); new THREE.Box3().setFromObject(m).getCenter(P).project(camera); const b = renderer.domElement.getBoundingClientRect(); return [b.left + (P.x + 1) / 2 * b.width, b.top + (1 - P.y) / 2 * b.height]; },
    outside: () => parts.map((p) => { const b = new THREE.Box3().setFromObject(p.group); let out = 0; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { P.set(x, y, z).project(camera); out = Math.max(out, Math.abs(P.x), Math.abs(P.y)); } return out > 1.02 ? `${p.name} ${out.toFixed(2)}` : null; }).filter(Boolean),
  };
  let last = 0;
  return { // 보이는 탭만 그린다
    start: () => renderer.setAnimationLoop((now) => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (playing) { setT(t + dt * speed); if (t >= end) setPlay(false); } controls.update(); place(); renderer.render(scene, camera); }),
    stop: () => { setPlay(false); renderer.setAnimationLoop(null); },
  };
}
export { makeViewer };

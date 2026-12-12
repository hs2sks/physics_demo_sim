/* 0장 「첫 번째 눈금」 */
import * as THREE from 'three';
const S = window.Story, $ = id => document.getElementById(id), esc = S.esc;

const first = S.read(S.AUTO);
if (!first.ok) { location.replace('index.html'); await new Promise(() => {}); } // 첫 화면으로 넘어가는 동안 멈춤
let G = first.data;
const save = () => S.put(S.AUTO, G);
addEventListener('pagehide', () => { if (!G._drop) save(); });

const has = id => !!G.solved['ch00.' + id];
const flag = id => !!G.flags[id];
const note = (id, text) => { if (!G.notes[id]) { G.notes[id] = text; save(); } };
const give = id => { if (!G.inv.includes(id)) { G.inv.push(id); save(); } };
const ITEMS = { bottle: '🍶 1 L 병', tape: '📏 접자', string: '🪨 줄과 돌', clock: '🕰️ 진자 시계' };

/* ===== 자물쇠 ===== */
const LOCKS = {
  lock1: { name: '자물쇠 1 · 통 하나는 얼마인가', ans: ['360'], unit: 'kg',
    q: '북쪽 마을이 낸 <b>40통</b>의 곡식은 몇 kg인가?',
    wrong: { 480: '물과 곡식이 같은 무게일까? 직접 달아 본 값을 떠올려 보자.', 40: '40은 개수야. 개수에 무엇을 곱해야 질량이 될까?', 12: '12는 통 하나의 부피(L)야. 40통의 질량을 물었어.', 9: '통 하나의 값이네. 40통이야.' },
    hints: [['해온', '“통”이라는 말을 남쪽 사람도 알까? 누구나 아는 것으로 바꿔 보게.'], ['서린의일지', '통의 부피를 알고 곡식 1 L의 질량을 알면, 부피 × (1 L의 질량) = 질량.'], ['해온', '통 하나는 12 L, 곡식 10 L는 7.5 kg이었지. 통 하나는 몇 kg인가? 그것이 40개일세.']],
    echo: '곡식도 1 L는 1 kg이지. 40 × 12 = 480. 내가 알아. 확실해.',
    done: [['해설', '철컥. 상자가 열리고 남쪽 장부가 나왔다.'], ['서린의일지', '“모두가 같은 눈금을 쓰지 않으면, 큰 숫자가 이긴 것처럼 보인다.”'], ['해온', '[역사] 옛날에는 화성으로 보낸 탐사선도 서로 다른 단위를 쓰는 바람에 잃었다더군.']] },
  lock2: { name: '자물쇠 2 · 다섯 번 잰 자루', ans: ['24.9', '249'], unit: 'kg',
    q: '남쪽의 <b>자루 하나</b>는 몇 kg인가? (소수 첫째 자리까지)',
    wrong: { '25.5': '넷째 값은 왜 혼자 클까? 그때 저울에 무엇이 올라갔지?', 2546: '넷째 값은 왜 혼자 클까? 그때 저울에 무엇이 올라갔지?', '24.85': '저울 눈금은 0.1 kg이야. 소수 둘째 자리까지 말할 수 있을까?', 2485: '저울 눈금은 0.1 kg이야. 소수 둘째 자리까지 말할 수 있을까?', 747: '30자루 전체야. 자루 하나를 물었어.', '27.9': '그건 무언가 함께 올라간 값이야.' },
    hints: [['해온', '넷째만 왜 다를까? 버리기 전에 까닭을 찾아보게.'], ['서린의일지', '까닭을 알면 그 몫을 빼서 고친다. 그다음 평균 = 합 ÷ 잰 횟수.'], ['해온', '27.9에서 밧줄 3.0을 빼고, 다섯 값을 더해 5로 나누게. 눈금만큼만 말하고.']],
    echo: '튀는 값은 지워! 남은 넷의 평균은 24.85. 자리가 많을수록 정확해.',
    done: [['해설', '24.9 kg × 30자루 = 747 kg.'], ['남쪽', '747이면… 40통(360 kg)보다 두 배가 넘잖아!'], ['북쪽', '우린 40이었는데…'], ['해온', '숫자가 크다고 양이 많은 건 아니었군. 그런데 자루 하나로 서른을 말해도 되는지는 기억해 두게.']] },
  lock3: { name: '자물쇠 3 · 셀 수 없는 것 세기', ans: ['10.6', '106'], unit: 't',
    q: '저장통의 곡식은 몇 <b>t</b>인가? (1 t = 1000 kg, 소수 첫째 자리)<br><span class="small">이 저장통은 북쪽 40통·남쪽 30자루와 <b>따로</b> 보관한 곡식입니다.</span>',
    wrong: { '42.4': '접자를 어디에서 어디까지 댔지? 지름과 반지름을 살펴봐.', 424: '접자를 어디에서 어디까지 댔지? 지름과 반지름을 살펴봐.', '14.1': '그건 부피(m³)야. 1 m³의 곡식은 몇 kg일까?', 141: '그건 부피(m³)야. 1 m³의 곡식은 몇 kg일까?', 10600: '값은 맞아 가. 단위를 t으로!' },
    hints: [['해온', '낟알을 셀 수 없으면, 셀 수 있는 무엇을 잴까?'], ['서린의일지', '원기둥의 부피 V = π × 반지름² × 높이. 1 m³ = 1000 L.'], ['해온', '반지름 1.5 m, 높이 2.0 m. 곡식 1 L는 0.75 kg이었네.']],
    echo: '원기둥은 3.14 × 1.5 × 1.5 × 2.0. 그다음 750을 곱해. 이번 건 내 말이 맞을걸?',
    done: [['해설', '약 10.6 t. 낟알을 하나도 세지 않고 알아냈다.'], ['서린의일지', '“어림은 대충이 아니다. 무엇을 알고 무엇을 모르는지 아는 셈이다.”']] },
  lock4: { name: '자물쇠 4 · 며칠을 버티나', ans: ['73'], unit: '일',
    q: '지금처럼 먹으면 마루의 곡식(<b>저장통 + 북쪽 + 남쪽</b>)은 며칠을 버티나? (소수점 아래는 버림)',
    wrong: { 66: '저장통만 셌군. 방금 되찾은 북쪽과 남쪽 곡식은?', 74: '74일째에는 모자라. 꽉 채운 날만 세자.', 160: '160은 하루에 먹는 kg이야.' },
    hints: [['해온', '마을 전체가 하루에 얼마를 먹는가부터.'], ['서린의일지', '버티는 날 = 전체 양 ÷ 하루에 먹는 양.'], ['해온', '320 × 0.5 = 160 kg. 전체는 10.6 t + 360 kg + 747 kg.']],
    echo: '11700 ÷ 160. 계산은 네 손으로 해.',
    done: [] },
  lock5: { name: '선택 과제 · 시계 없는 1분', ans: ['30'], unit: '번',
    q: '길이 <b>1 m</b> 진자가 몇 번 왕복하면 <b>1분</b>인가?',
    wrong: { 60: '한 번 왕복에 몇 초가 걸리지?', 20: '한 번 왕복에 몇 초인지 일지를 다시 보게.' },
    hints: [['해온', '무엇을 바꾸면 박자가 달라지고, 무엇은 바꿔도 그대로인지 보게.'], ['서린의일지', '1 m 진자는 한 번 갔다 오는 데 약 2초. 무게를 바꿔도 거의 같다.'], ['해온', '60초를 2초씩 나누면?']],
    echo: '내 소리로 60번 세면 돼. 하나… 두… 셋넷… 다서…엇.',
    done: [['해설', '줄과 돌이 누구나 다시 만들 수 있는 시계가 되었다. 🕰️ 진자 시계를 얻었다.'], ['해온', '믿을 수 있는 시계란, 언제 누가 만들어도 같은 시계라네.']] }
};
const DIARY = [
  { id: 'd1', need: 'd.bottle', title: '첫째 쪽 — 병', text: '[사실] 이 병에 물을 가득 채우면 1 L, 그 물의 질량은 거의 1 kg이다. 병은 누구나 같은 것을 알아볼 수 있다.' },
  { id: 'd2', need: 'd.rope', title: '여백의 낙서', text: '남쪽 자루를 다섯 번 달았다. 넷째는 젖은 밧줄째 달았다. 밧줄은 3.0 kg.' },
  { id: 'd3', need: 'd.scale', title: '크기의 눈금', text: '[사실] 길이를 10의 거듭제곱으로 늘어놓아 본다.\n낟알 약 10⁻³~10⁻² m · 자루 약 1 m · 저장통 몇 m · 마을 약 10³ m · 지구 약 10⁷ m · 태양계 10¹³ m 안팎\n아래로는 원자 약 10⁻¹⁰ m, 위로는 관측 가능한 우주 약 10²⁷ m.' },
  { id: 'd4', need: 'd.pend', title: '옛 시계', text: '[역사] 옛사람은 길이 약 1 m의 진자를 누구나 다시 만들 수 있는 시계로 썼다. 한 번 갔다 오면 약 2초.' },
  { id: 'd5', need: 'd.end', title: '마지막 쪽', text: '“숫자는 누가 가져갈지 정해 주지 않는다. 다만 거짓말을 어렵게 만든다.”' }
];

/* ===== 3D 창고 ===== */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x120e0b); scene.fog = new THREE.Fog(0x120e0b, 14, 30);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
scene.add(new THREE.HemisphereLight(0xffe7c4, 0x1a1410, 1.15));
const sun = new THREE.DirectionalLight(0xbcd0ff, 0.5); sun.position.set(-4, 6, 5); scene.add(sun);
const lamp = (x, y, z, i = 14) => { const l = new THREE.PointLight(0xffb45e, i, 12, 1.8); l.position.set(x, y, z); scene.add(l); const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd08a })); b.position.copy(l.position); scene.add(b); };
lamp(-3.4, 2.7, -2.4); lamp(3.2, 2.7, -2.2); lamp(0, 3.2, 1.5, 9);
const M = (color, rough = 0.85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const WOOD = M(0x6b4a2c), DARK = M(0x3a2a1c), IRON = M(0x6d6a66, 0.5, 0.6), SACK = M(0xb39462), GRAIN = M(0xd9b45a), STONE = M(0x5b534a);
function add(geo, mat, x, y, z, parent = scene) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
const box = (w, h, d, mat, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
const cyl = (r1, r2, h, mat, x, y, z, p, seg = 24, open = false) => add(new THREE.CylinderGeometry(r1, r2, h, seg, 1, open), mat, x, y, z, p);
box(12, 0.2, 9, M(0x2c241c), 0, -0.1, 0);
box(12, 4.4, 0.2, M(0x43362a), 0, 2.2, -4.4);
box(0.2, 4.4, 9, M(0x3a2f25), -6, 2.2, 0); box(0.2, 4.4, 9, M(0x3a2f25), 6, 2.2, 0);
for (let x = -5.4; x <= 5.4; x += 1.2) box(0.08, 4.4, 0.08, DARK, x, 2.2, -4.26);
box(12, 0.18, 0.3, DARK, 0, 3.7, -4.2);
// 문
const door = new THREE.Group(); door.position.set(-0.3, 0, -4.2); scene.add(door);
box(1.8, 2.7, 0.12, WOOD, 0, 1.35, 0, door); [0.5, 1.4, 2.3].forEach(y => box(1.8, 0.1, 0.05, IRON, 0, y, 0.09, door)); cyl(0.09, 0.09, 0.05, IRON, 0.6, 1.35, 0.12, door).rotation.x = Math.PI / 2;
// 메아리 단말
box(0.9, 0.7, 0.3, DARK, -2.2, 1.7, -4.15); const screen = box(0.7, 0.48, 0.02, new THREE.MeshBasicMaterial({ color: 0x3f8f7a }), -2.2, 1.7, -3.98);
// 사람
function person(x, z, robe) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); cyl(0.16, 0.34, 1.15, M(robe), 0, 0.6, 0, g, 12); add(new THREE.SphereGeometry(0.19, 16, 12), M(0xd7b08a), 0, 1.36, 0, g); add(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9a9489), 0, 1.4, -0.02, g); return g; }
person(1.3, -2.6, 0x4a5a6a);
// 저울대
box(2.6, 0.1, 1.2, WOOD, -3.6, 0.8, -1.2); [[-4.8, -1.7], [-2.4, -1.7], [-4.8, -0.7], [-2.4, -0.7]].forEach(p => box(0.1, 0.8, 0.1, DARK, p[0], 0.4, p[1]));
cyl(0.05, 0.08, 0.7, IRON, -3.6, 1.2, -1.5); box(1.3, 0.05, 0.05, IRON, -3.6, 1.55, -1.5);
[-0.6, 0.6].forEach(dx => { cyl(0.01, 0.01, 0.4, IRON, -3.6 + dx, 1.34, -1.5); cyl(0.28, 0.24, 0.05, IRON, -3.6 + dx, 1.13, -1.5); });
cyl(0.09, 0.09, 0.3, M(0x8fb8c8, 0.2), -2.75, 1.0, -0.9); cyl(0.04, 0.04, 0.1, M(0x8fb8c8, 0.2), -2.75, 1.2, -0.9);
cyl(0.34, 0.3, 0.62, M(0x7a5330), -4.5, 1.17, -0.95); [0.95, 1.38].forEach(y => cyl(0.345, 0.345, 0.05, IRON, -4.5, y, -0.95, scene, 24, true));
cyl(0.22, 0.17, 0.3, IRON, -3.7, 1.0, -0.8); cyl(0.2, 0.2, 0.04, GRAIN, -3.7, 1.15, -0.8);
function sack(x, y, z, s = 1) { const m = add(new THREE.SphereGeometry(0.34 * s, 12, 10), SACK, x, y + 0.34 * s, z); m.scale.set(1, 1.15, 0.85); cyl(0.07 * s, 0.11 * s, 0.14 * s, SACK, x, y + 0.76 * s, z); }
sack(-5.2, 0, -2.7); sack(-4.6, 0, -2.9); sack(-4.0, 0, -2.75); sack(-4.9, 0.55, -2.9, 0.9); sack(-2.6, 0, 0.1);
// 저장통 (앞을 잘라 곡식 높이가 보인다)
const silo = new THREE.Group(); silo.position.set(3.5, 0, -2.0); scene.add(silo);
add(new THREE.CylinderGeometry(1.32, 1.32, 2.9, 32, 1, true, Math.PI / 4, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0x7d7468, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }), 0, 1.45, 0, silo);
cyl(1.28, 1.28, 2.0, GRAIN, 0, 1.0, 0, silo, 32); [0.05, 1.0, 1.95, 2.88].forEach(y => { const t = add(new THREE.TorusGeometry(1.33, 0.035, 8, 48), IRON, 0, y, 0, silo); t.rotation.x = Math.PI / 2; });
box(0.06, 2.6, 0.06, M(0xe0c067), 5.0, 1.3, -1.2);
// 진자 기둥
box(0.22, 3.0, 0.22, STONE, 5.2, 1.5, 1.8); box(1.1, 0.12, 0.16, STONE, 4.75, 2.95, 1.8);
const bob = new THREE.Group(); bob.position.set(4.4, 2.9, 1.8); scene.add(bob);
cyl(0.008, 0.008, 1.7, M(0xd9cfb6), 0, -0.85, 0, bob, 6); add(new THREE.SphereGeometry(0.14, 16, 12), STONE, 0, -1.75, 0, bob);
// 바닥 소품
for (let i = 0; i < 26; i++) { const a = i * 2.4; cyl(0.03, 0.03, 0.02, GRAIN, -1 + Math.cos(a) * (0.3 + i * 0.05), 0.02, 0.6 + Math.sin(a) * (0.2 + i * 0.03), scene, 6); }

const VIEWS = [
  { id: 'door', name: '🚪 문 앞', pos: [0, 2.3, 3.6], at: [-0.3, 1.4, -3] },
  { id: 'scale', name: '⚖️ 저울대', pos: [-3.2, 2.5, 2.1], at: [-3.6, 1.0, -1.3] },
  { id: 'silo', name: '🛢️ 저장통', pos: [2.0, 2.8, 3.0], at: [3.6, 1.2, -1.9] },
  { id: 'pillar', name: '🪨 진자 기둥', pos: [3.0, 2.2, 5.2], at: [4.6, 1.6, 1.8] }
];
const SPOTS = {
  door: [['haeon', '🧓 해온', [1.3, 1.75, -2.6]], ['echo', '📟 메아리', [-2.2, 2.25, -4.0]], ['door', '🚪 문', [-0.3, 1.5, -4.0]]],
  scale: [['ledger', '📒 북쪽 장부', [-4.6, 2.05, -1.6]], ['bottle', '🍶 1 L 병', [-2.6, 1.45, -0.9]], ['tub', '🛢 ‘통’', [-4.6, 1.6, -0.9]], ['bucket', '🪣 양동이', [-3.6, 0.7, -0.6]], ['sacks', '⚖️ 남쪽 자루', [-2.6, 0.75, 0.1]], ['lock', '🔒 자물쇠', [-2.6, 2.1, -1.4]]],
  silo: [['silo', '📏 저장통 재기', [3.0, 1.3, -0.7]], ['tape', '📐 접자', [5.0, 2.0, -1.2]], ['card', '🗂 크기 카드', [2.0, 2.6, -2.6]], ['people', '📋 주민 기록', [4.7, 0.7, -0.6]], ['lock', '🔒 자물쇠', [3.5, 3.2, -2.0]]],
  pillar: [['pend', '🪨 진자', [4.4, 1.1, 1.8]], ['lock', '🔒 선택 과제', [5.0, 3.0, 1.8]]]
};
let view = 0, yaw = 0, spotEls = [], need = true;
const target = new THREE.Vector3(), camPos = new THREE.Vector3(), curAt = new THREE.Vector3(...VIEWS[0].at);
camera.position.set(...VIEWS[0].pos);
const goalOf = () => { const v = VIEWS[view]; target.set(...v.at); camPos.set(...v.pos).sub(target).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(target); };
const lockHere = () => view === 1 ? (!has('lock1') ? 'lock1' : !has('lock2') ? 'lock2' : null) : view === 2 ? (!has('lock3') ? 'lock3' : !has('lock4') && has('lock1') && has('lock2') ? 'lock4' : null) : view === 3 ? (!has('lock5') ? 'lock5' : null) : null;
function setSpots() {
  const host = $('spots'); host.innerHTML = '';
  spotEls = SPOTS[VIEWS[view].id].filter(s => s[0] !== 'lock' || lockHere()).map(([id, text, p]) => {
    const b = document.createElement('button'); b.className = 'hs' + (id === 'lock' ? ' lockbtn' : ''); b.textContent = text; b.dataset.spot = id;
    b.onclick = () => act(id); host.appendChild(b); return { b, p: new THREE.Vector3(...p) };
  });
  need = true;
}
function placeSpots() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight, v = new THREE.Vector3(), used = [];
  spotEls.forEach(s => {
    v.copy(s.p).project(camera);
    const hw = s.b.offsetWidth / 2 + 4, x = Math.min(w - hw, Math.max(hw, (v.x + 1) / 2 * w)); let y = Math.min(h - 26, Math.max(26, (1 - v.y) / 2 * h));
    for (let k = 0; k < 8 && used.some(u => Math.abs(u.x - x) < u.hw + hw && Math.abs(u.y - y) < 44); k++) y = y + 46 > h - 26 ? y - 46 * (k + 1) : y + 46;
    used.push({ x, y, hw }); s.b.style.left = x + 'px'; s.b.style.top = y + 'px';
  });
}
function setView(i) { view = i; yaw = 0; [...$('views').children].forEach((b, k) => b.classList.toggle('on', k === i)); setSpots(); refreshGoal(); }
$('views').innerHTML = VIEWS.map(v => `<button>${v.name}</button>`).join('');
[...$('views').children].forEach((b, i) => { b.onclick = () => setView(i); });
function resize() { const w = $('stage').clientWidth, h = $('stage').clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 68 : 50; camera.updateProjectionMatrix(); need = true; }
new ResizeObserver(resize).observe($('stage'));
let drag = null;
$('stage').addEventListener('pointerdown', e => { if (e.target.id === 'c') drag = { x: e.clientX, yaw }; });
addEventListener('pointermove', e => { if (drag) { yaw = Math.max(-0.6, Math.min(0.6, drag.yaw - (e.clientX - drag.x) * 0.004)); need = true; } });
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
let prev = 0, last = 0;
function frame(t) {
  goalOf();
  const k = 1 - Math.exp(-Math.min(400, t - last) / 110); last = t;
  const moving = camera.position.distanceTo(camPos) > 0.005 || curAt.distanceTo(target) > 0.005, swing = VIEWS[view].id === 'pillar';
  const covered = document.getElementById('modal')?.classList.contains('show');
  if (!covered && (need || moving || (swing && t - prev > 33))) {
    camera.position.lerp(camPos, moving ? k : 1); curAt.lerp(target, moving ? k : 1); camera.lookAt(curAt);
    bob.rotation.z = 0.28 * Math.sin(t / 1000 * Math.sqrt(9.8 / 1.75));
    camera.updateMatrixWorld(); renderer.render(scene, camera); placeSpots(); need = false; prev = t;
  }
  requestAnimationFrame(frame);
}

/* ===== 진행 ===== */
function refreshGoal() {
  const step = !has('lock1') ? '⚖️ 저울대: 북쪽의 40통이 몇 kg인지 알아내자.' : !has('lock2') ? '⚖️ 저울대: 남쪽 자루 하나의 질량을 알아내자.' : !has('lock3') ? '🛢️ 저장통: 곡식이 몇 t인지 알아내자.' : !has('lock4') ? '🛢️ 저장통: 며칠을 버틸 수 있을까?' : !flag('end') ? '🚪 문 앞: 배급 회의를 열자.' : '0장을 마쳤습니다.';
  $('goal').textContent = '목표 — ' + step + (has('lock5') ? '' : '  (선택: 🪨 시계 없는 1분)');
  door.rotation.y = flag('end') ? -0.9 : 0; need = true;
}

function codePanel(id) {
  const L = LOCKS[id];
  S.modal('🔒 ' + L.name, `<p>${L.q}</p><div class="code"><input id="code" type="text" inputmode="decimal" autocomplete="off" aria-label="암호"><span style="align-self:center">${L.unit}</span><button class="primary" data-act="ok">열기</button></div><div class="react" id="react"></div><div class="btns"><button data-act="hint">💬 힌트</button></div>`, {
    ok: () => {
      const v = $('code').value.trim().replace(/,/g, '').replace(/(kg|t|일|번)$/i, '').trim(); if (!v) return;
      const n = String(parseFloat(v));
      if (L.ans.includes(n)) return solve(id);
      $('react').textContent = L.wrong[n] || '철컥… 열리지 않는다. 단서를 다시 살펴보자.';
    },
    hint: () => hintPanel(id)
  });
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') document.querySelector('#modal [data-act="ok"]').click(); });
}
function solve(id) {
  G.solved['ch00.' + id] = true;
  const card = { lock1: '북쪽 40통 = 360 kg', lock2: '남쪽 30자루 = 747 kg', lock3: '저장통 = 10.6 t', lock4: '지금대로면 73일' }[id];
  if (card && !G.cards.includes(card)) G.cards.push(card);
  if (id === 'lock5') give('clock');
  save(); setSpots(); refreshGoal(); S.close();
  if (id === 'lock4') return rationStep();
  S.talk(LOCKS[id].done, () => S.toast('자동 저장했습니다.'));
}
function rationStep() {
  S.talk([['해설', '73일. 다음 수확까지는 120일. 47일이 모자란다.'], ['도윤', '그럼 하루에 한 사람이 얼마를 먹으면 120일을 버티지?']], () => {
    S.modal('✏️ 배급량 계산', `<p>320명이 <b>120일</b>을 버티려면 한 사람이 하루에 몇 kg을 먹어야 하나? (소수 둘째 자리)</p><div class="code"><input id="code" type="text" inputmode="decimal" aria-label="배급량"><span style="align-self:center">kg</span><button class="primary" data-act="ok">계산 확인</button></div><div class="react" id="react"></div>`, {
      ok: () => {
        const x = parseFloat($('code').value);
        if (x >= 0.3 && x <= 0.31) {
          const c = '120일 버티려면 하루 0.30 kg'; if (!G.cards.includes(c)) G.cards.push(c); G.flags.ration = true; save();
          S.talk([['미르', '0.30 kg이면 하루 1000 kcal 안팎이야. 아이들과 일하는 사람은 버티기 어려워.'], ['해온', '숫자는 나왔네. 정하는 일은 이제부터야. 문 앞으로 가세.']], () => setView(0));
        } else $('react').textContent = '전체 곡식 ÷ (사람 수 × 날 수). 다시 해 보자.';
      }
    }, { noClose: false });
  });
}

/* ----- 저울대 ----- */
function tubPanel() {
  if (!G.inv.includes('bottle')) return S.talk([['해온', '‘통’ 하나가 얼마만 한지, 모두가 아는 것으로 재야 하네. 쓸 만한 병이 없나 보게.']]);
  let n = flag('poured') ? 12 : 0;
  S.modal('🛢 ‘통’ 채우기', `<p>1 L 병으로 물을 떠서 빈 통에 부어 보자. 몇 번이면 가득 찰까?</p><canvas class="mini" id="mc" width="600" height="260"></canvas><div class="btns"><button class="primary" data-act="pour">🍶 한 병 붓기</button></div><div class="react ok" id="react"></div>`, {
    pour: () => { if (n >= 12) return; n++; anim = 1; draw(); if (n === 12) { G.flags.poured = true; note('tub', '북쪽의 ‘통’ 하나 = 1 L 병 12번 = 12 L'); save(); } }
  });
  let shown = n, anim = 0;
  const cv = $('mc'), g = cv.getContext('2d');
  function draw() {
    if (!cv.isConnected) return;
    shown += (n - shown) * 0.15; anim = Math.max(0, anim - 0.04);
    g.clearRect(0, 0, 600, 260);
    const h = 180 * shown / 12; g.fillStyle = '#4f8fb0'; g.fillRect(232, 236 - h, 136, h);
    g.strokeStyle = '#c99a5b'; g.lineWidth = 8; g.beginPath(); g.moveTo(228, 50); g.lineTo(228, 240); g.lineTo(372, 240); g.lineTo(372, 50); g.stroke();
    g.save(); g.translate(440, 60); g.rotate(-1.9 * anim); g.fillStyle = 'rgba(160,210,230,.8)'; g.fillRect(-18, -10, 36, 70); g.fillRect(-7, -28, 14, 20); g.restore();
    if (anim > 0.2) { g.strokeStyle = '#7fc4e6'; g.lineWidth = 6; g.beginPath(); g.moveTo(420, 52); g.quadraticCurveTo(360, 30, 320, 236 - h); g.stroke(); }
    g.fillStyle = '#efe7da'; g.font = 'bold 30px sans-serif'; g.textAlign = 'left'; g.fillText(n + ' 병', 40, 60);
    $('react').textContent = n === 12 ? '가득 찼다! 통 하나 = 12 L. (노트에 적었다)' : '';
    if (Math.abs(n - shown) > 0.01 || anim > 0) requestAnimationFrame(draw);
  }
  draw();
}
function bucketPanel() {
  let zero = false;
  const show = (kg, msg) => { $('disp').textContent = kg.toFixed(1) + ' kg'; $('react').textContent = msg; };
  S.modal('🪣 곡식 10 L 달기', `<p>10 L 양동이에 곡식을 담아 달면 곡식 1 L의 질량을 알 수 있다.</p><p style="font-size:2.2em;text-align:center" id="disp">0.8 kg</p><p class="small">지금 저울에는 빈 양동이가 올라가 있다.</p><div class="btns"><button data-act="zero">영점 맞추기</button><button class="primary" data-act="fill">곡식 10 L 담기</button></div><div class="react ok" id="react"></div>`, {
    zero: () => { zero = true; show(0, '양동이 무게를 0으로 맞췄다.'); },
    fill: () => {
      if (!zero) return show(8.3, '8.3 kg? 이 값에는 양동이 무게도 들어 있다. 영점을 맞추고 다시 담자.');
      show(7.5, '곡식 10 L = 7.5 kg → 1 L에 0.75 kg. (노트에 적었다)'); note('density', '빈 양동이로 영점을 맞추고 단 곡식 10 L = 7.5 kg → 1 L에 0.75 kg');
    }
  });
}
function sackPanel() {
  if (!has('lock1')) return S.talk([['해온', '남쪽 장부가 아직 잠긴 상자에 있네. 북쪽의 통부터 셈해 보게.']]);
  G.flags['d.rope'] = true; save();
  const got = [];
  S.modal('⚖️ 남쪽 자루', `<div class="clue"><b>남쪽 장부</b><br>같은 자루를 다섯 번 단 기록: 24.6, 25.1, 24.9, <b>27.9</b>, 24.8 kg · 30자루를 냄</div><div class="clue">📖 일지 여백에 낙서가 있다. (📖 일지에서 확인)</div><p>직접 다시 달아 보자. 저울은 0.1 kg까지 읽는다.</p><p style="font-size:2.2em;text-align:center" id="disp">0.0 kg</p><p id="list" class="small"></p><div class="btns"><button data-act="w">자루 올려 달기</button></div>`, {
    w: () => { const x = [24.8, 24.9, 25.0, 24.9, 24.7, 25.1][(Math.random() * 6) | 0]; got.push(x); $('disp').textContent = x.toFixed(1) + ' kg'; $('list').textContent = '내가 잰 값: ' + got.slice(-8).map(v => v.toFixed(1)).join(', ') + (got.length >= 3 ? ' — 잴 때마다 조금씩 흔들린다.' : ''); if (got.length >= 3) note('noise', '같은 자루도 잴 때마다 0.1~0.2 kg씩 흔들린다.'); }
  });
}
/* ----- 저장통 ----- */
function siloPanel() {
  if (!G.inv.includes('tape')) return S.talk([['해온', '눈짐작으로는 안 되지. 잴 것을 찾아오게.']]);
  S.modal('📏 저장통 재기', `<canvas class="mini" id="mc" width="600" height="300"></canvas><label class="sl">접자 가로 길이 <input type="range" id="w" min="0" max="3" step="0.1" value="0.5" aria-label="가로"></label><label class="sl">접자 세로 길이 <input type="range" id="h" min="0" max="2.6" step="0.1" value="0.4" aria-label="세로"></label><div class="react ok" id="react"></div><p class="small">접자를 곡식의 끝에서 끝까지 펴 보자.</p>`);
  const g = $('mc').getContext('2d');
  const draw = () => {
    const w = +$('w').value, h = +$('h').value;
    g.clearRect(0, 0, 600, 300); g.fillStyle = '#d9b45a'; g.fillRect(150, 70, 300, 200); g.strokeStyle = '#8c8478'; g.lineWidth = 6; g.strokeRect(147, 20, 306, 253);
    g.strokeStyle = '#fff4c2'; g.lineWidth = 4; g.beginPath(); g.moveTo(150, 60); g.lineTo(150 + w * 100, 60); g.stroke(); g.beginPath(); g.moveTo(130, 270); g.lineTo(130, 270 - h * 100); g.stroke();
    g.fillStyle = '#fff4df'; g.font = '24px sans-serif'; g.textAlign = 'center'; g.fillText(w.toFixed(1) + ' m', 150 + w * 50, 48); g.textAlign = 'right'; g.fillText(h.toFixed(1) + ' m', 118, 270 - h * 50);
    g.textAlign = 'center'; g.fillStyle = '#3a2a10'; g.fillText('둥근 저장통을 앞에서 본 모습', 300, 180);
    const okW = w === 3, okH = h === 2;
    $('react').textContent = (okW ? '가로: 끝에서 끝까지 3.0 m (원의 지름). ' : '') + (okH ? '곡식 높이 2.0 m.' : '');
    if (okW) note('dia', '저장통의 지름 = 3.0 m'); if (okH) note('height', '곡식 높이 = 2.0 m');
  };
  $('w').oninput = draw; $('h').oninput = draw; draw();
}
/* ----- 진자 ----- */
const gAcc = 9.8;
function step(p, dt) { // RK4, p = {th, om, L}
  const f = (th, om) => [om, -gAcc / p.L * Math.sin(th)];
  const a = f(p.th, p.om), b = f(p.th + a[0] * dt / 2, p.om + a[1] * dt / 2), c = f(p.th + b[0] * dt / 2, p.om + b[1] * dt / 2), d = f(p.th + c[0] * dt, p.om + c[1] * dt);
  p.th += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]); p.om += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
}
function period(L, amp) { const p = { th: amp, om: 0, L }; const dt = 0.001; let t = 0, prevOm = 0; while (t < 30) { prevOm = p.om; step(p, dt); t += dt; if (t > 0.1 && prevOm > 0 && p.om <= 0) return t - dt + dt * prevOm / (prevOm - p.om); } return NaN; }
function pendPanel() {
  G.flags['d.pend'] = true; give('string');
  S.modal('🪨 줄과 돌', `<canvas class="mini" id="mc" width="600" height="300"></canvas><label class="sl">내 진자의 줄 길이 <b id="Lt"></b><input type="range" id="L" min="0.25" max="1.75" step="0.05" value="0.5" aria-label="줄 길이"></label><label class="sl">돌의 무게 <b id="mt"></b><input type="range" id="m" min="0.2" max="2" step="0.2" value="1" aria-label="돌 무게"></label><label class="sl">흔드는 폭 <b id="at"></b><input type="range" id="a" min="5" max="90" step="5" value="15" aria-label="폭"></label><div class="btns"><button class="primary" data-act="go">함께 놓기</button></div><p id="count" class="react ok"></p><p class="small">왼쪽은 일지에 적힌 ‘1 m 진자’, 오른쪽은 내 진자. 메아리는 옆에서 ‘초’를 센다.</p>`, { go: () => reset() }, { wide: true });
  const cv = $('mc'), g = cv.getContext('2d'); let A, B, last = null, tA, nA, nB, prevA, prevB, echo = 0, nextEcho = 0.8;
  function reset() {
    const amp = +$('a').value * Math.PI / 180; A = { th: 15 * Math.PI / 180, om: 0, L: 1 }; B = { th: amp, om: 0, L: +$('L').value };
    tA = 0; nA = nB = 0; prevA = prevB = 0; echo = 0; nextEcho = 0.8;
  }
  const labels = () => { $('Lt').textContent = (+$('L').value).toFixed(2) + ' m'; $('mt').textContent = (+$('m').value).toFixed(1) + ' kg'; $('at').textContent = $('a').value + '°'; };
  ['L', 'm', 'a'].forEach(k => { $(k).oninput = () => { labels(); reset(); }; }); labels(); reset();
  function loop(t) {
    if (!cv.isConnected) return;
    let dt = last == null ? 0 : Math.min(0.05, (t - last) / 1000); last = t;
    for (; dt > 1e-6; dt -= 0.004) { const h = Math.min(0.004, dt); prevA = A.om; prevB = B.om; step(A, h); step(B, h); tA += h; if (prevA > 0 && A.om <= 0) nA++; if (prevB > 0 && B.om <= 0) nB++; if (tA > nextEcho) { echo++; nextEcho += 0.55 + Math.random() * 0.95; } }
    g.clearRect(0, 0, 600, 300);
    const pend = (x, p, m, col, name) => { const px = x + Math.sin(p.th) * p.L * 140, py = 30 + Math.cos(p.th) * p.L * 140; g.strokeStyle = '#d9cfb6'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 30); g.lineTo(px, py); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(px, py, 9 + m * 7, 0, 7); g.fill(); g.fillStyle = '#efe7da'; g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText(name, x, 22); };
    pend(170, A, 1, '#8a8074', '일지의 1 m'); pend(430, B, +$('m').value, '#c9842b', '내 진자');
    $('count').textContent = `왕복 — 1 m: ${nA}번 · 내 것: ${nB}번 ｜ 📟 메아리: “${echo}초!”`;
    if (nA >= 10) { note('pend', '1 m 진자가 10번 왕복할 때마다 메아리의 ‘초’는 다르게 나온다. 진자는 무게를 바꿔도 박자가 같고, 길이를 바꾸면 달라진다.'); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

/* ----- 회의 ----- */
const PLANS = [['equal', '모두 똑같이 0.30 kg', '다툼이 적다', '아이와 일하는 사람이 약해진다'], ['need', '필요에 따라 다르게', '일손과 아이를 지킨다', '기준을 두고 다툰다'], ['search', '지금처럼 먹고 식량 탐사', '당장 덜 굶는다', '73일 안에 못 찾으면 위험하다'], ['own', '직접 만든 안', '', '']];
function council() {
  if (flag('end')) return S.talk([['도윤', `우리가 고른 것: ${esc(G.meeting?.title || '')}`], ['서린의일지', '“숫자는 누가 가져갈지 정해 주지 않는다. 다만 거짓말을 어렵게 만든다.”']]);
  if (!flag('ration')) return has('lock4') ? rationStep() : S.talk([['해온', '근거 없이 회의를 열면 목소리 큰 쪽이 이기네. 창고부터 다 알아보게.']]);
  const picked = new Set(); let plan = null;
  S.modal('🔥 배급 회의', `<p>① 근거 카드를 <b>두 장 이상</b> 내야 발언할 수 있다.</p><div class="cards">${G.cards.map((c, i) => `<button data-act="c" data-i="${i}">${esc(c)}</button>`).join('')}</div><p>② 어떤 안을 내겠는가? 정답은 없다.</p><div class="cards">${PLANS.map(p => `<button data-act="p" data-k="${p[0]}">${p[1]}</button>`).join('')}</div><div id="pinfo" class="clue" hidden></div><textarea id="own" rows="3" maxlength="300" placeholder="직접 만든 안과 계산 근거를 적어 보세요" hidden></textarea><div class="react" id="react"></div><div class="btns"><button class="primary" data-act="say">발언하기</button></div>`, {
    c: b => { const i = +b.dataset.i; if (picked.has(i)) picked.delete(i); else picked.add(i); b.classList.toggle('on'); },
    p: b => { plan = PLANS.find(p => p[0] === b.dataset.k); document.querySelectorAll('[data-act="p"]').forEach(x => x.classList.toggle('on', x === b)); $('own').hidden = plan[0] !== 'own'; $('pinfo').hidden = plan[0] === 'own'; $('pinfo').innerHTML = `얻는 것: ${plan[2]}<br>잃는 것: ${plan[3]}`; },
    say: () => {
      if (picked.size < 2) return $('react').textContent = '근거 카드를 두 장 이상 골라야 한다.';
      if (!plan) return $('react').textContent = '안을 하나 고르자.';
      const own = $('own').value.trim(); if (plan[0] === 'own' && own.length < 10) return $('react').textContent = '어떤 안인지, 근거가 무엇인지 조금 더 적어 보자.';
      G.meeting = { plan: plan[0], title: plan[1], own: plan[0] === 'own' ? own : '', cards: [...picked].map(i => G.cards[i]) }; G.flags.end = true; G.flags['d.end'] = true; save(); S.close(); refreshGoal();
      S.talk([['도윤', `‘${esc(plan[1])}’. 근거까지 들었으니 그렇게 해 보지.`], ['미르', '봄에 사람들이 얼마나 버티는지는 내가 적어 둘게.'], ['해설', '창고 문이 열렸다. 바깥에서 누군가 외친다. “우물가에 쓰러진 사람이 있어!”'], ['해설', `0장 끝 — ${esc(G.name)}의 첫 기록이 남았습니다. 1장 「물」은 준비 중입니다.`]], () => S.toast('자동 저장했습니다.'));
    }
  }, { wide: true });
}

/* ----- 살펴보기 ----- */
function act(id) {
  if (id === 'lock') return codePanel(lockHere());
  if (id === 'haeon') return S.talk([['해온', !has('lock2') ? '저울대부터 가 보게. 말이 다를 때는 먼저 같은 눈금을 찾아야 하네.' : !has('lock4') ? '이제 저장통일세. 다 셀 수 없는 것은 재어서 셈하지.' : '근거를 들고 문 앞에서 회의를 열게.']]);
  if (id === 'echo') return S.talk([['메아리', '나는 옛 기록을 기억해. 물어보면 바로 대답해 줄게.'], ['해온', '[공상 속의 조언] 빠른 대답이 맞는 대답은 아니네. 확인할 수 있는지부터 보게.']]);
  if (id === 'door') return council();
  if (id === 'ledger') { note('north', '북쪽 장부: ‘통’으로 40통을 냈다.'); return S.talk([['해설', '📒 북쪽 장부: “곡식 40통.” 통이 얼마만 한지는 어디에도 없다.']]); }
  if (id === 'bottle') { const had = G.inv.includes('bottle'); give('bottle'); G.flags['d.bottle'] = true; save(); return S.talk([['해설', had ? '1 L 병은 이미 가방에 있다.' : '🍶 1 L 병을 가방에 넣었다. 일지의 첫째 쪽이 읽힌다.']]); }
  if (id === 'tub') return tubPanel();
  if (id === 'bucket') return bucketPanel();
  if (id === 'sacks') return sackPanel();
  if (id === 'tape') { const had = G.inv.includes('tape'); give('tape'); return S.talk([['해설', had ? '접자는 이미 가방에 있다.' : '📏 접자를 가방에 넣었다.']]); }
  if (id === 'silo') return siloPanel();
  if (id === 'card') { G.flags['d.scale'] = true; save(); return S.modal('🗂 크기 카드', `<p>${DIARY[2].text.replace(/\n/g, '<br>')}</p><p class="small">📖 일지에도 적어 두었다.</p>`); }
  if (id === 'people') { note('people', '주민 320명 · 한 사람이 하루 0.5 kg을 먹는다 (미르의 기록) · 다음 수확까지 120일'); return S.talk([['미르', '마루에는 320명. 지금은 한 사람이 하루에 0.5 kg을 먹어.'], ['서린의일지', '“다음 수확까지 120일.”']]); }
  if (id === 'pend') return pendPanel();
}

/* ----- 아래 막대 ----- */
function hintPanel(id) {
  const lid = id || lockHere() || ['lock1', 'lock2', 'lock3', 'lock4'].find(k => !has(k));
  if (!lid) return S.talk([['해온', '창고의 자물쇠는 다 풀렸네.']]);
  const L = LOCKS[lid], key = 'ch00.' + lid, n = G.hints[key] || 0;
  const shown = L.hints.slice(0, n).map(([who, text]) => `<div class="clue"><b>${who === '서린의일지' ? '📖 서린의 일지' : '🧓 해온'}</b><br>${text}</div>`).join('');
  const echo = G.flags['echo.' + lid] ? `<div class="clue"><b>📟 메아리</b><br>${L.echo}</div>` : '';
  S.modal('💬 힌트 · ' + L.name, `${shown || '<p>어떤 도움을 청할까? 힌트를 봐도 잃는 것은 없다.</p>'}${echo}<div class="btns">${n < L.hints.length ? `<button class="primary" data-act="more">힌트 ${n + 1} 보기</button>` : ''}<button data-act="echo">📟 메아리에게 묻기</button><button data-act="back">🔒 암호 입력</button></div>`, {
    more: () => { G.hints[key] = n + 1; save(); hintPanel(lid); },
    echo: () => { G.flags['echo.' + lid] = true; save(); hintPanel(lid); },
    back: () => codePanel(lid)
  });
}
const PANELS = {
  inv: () => S.modal('🎒 가방', G.inv.length ? G.inv.map(i => `<div class="clue">${ITEMS[i] || esc(i)}</div>`).join('') : '<p>아직 비어 있다.</p>'),
  diary: () => { const open = DIARY.filter(d => flag(d.need)); S.modal('📖 서린의 일지', open.length ? open.map(d => `<div class="clue"><b>${d.title}</b><br>${d.text.replace(/\n/g, '<br>')}</div>`).join('') : '<p>20년 전 견습생의 일지. 아직 읽을 수 있는 쪽이 없다.</p>'); },
  hint: () => hintPanel(),
  note: () => S.modal('📝 연구 노트 · ' + esc(G.name), (Object.values(G.notes).map(t => `<div class="clue">${esc(t)}</div>`).join('') || '<p>살펴본 것이 여기에 적힌다.</p>') + (G.cards.length ? `<p><b>근거 카드</b></p><div class="cards">${G.cards.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>` : ''))
};
document.querySelectorAll('#bar button').forEach(b => { b.onclick = () => PANELS[b.dataset.p](); });

/* ----- 메뉴 ----- */
function reload(data) { G._drop = true; if (data) S.put(S.AUTO, data); location.reload(); }
$('menu').onclick = () => S.modal('☰ 메뉴', '<div class="btns" style="flex-direction:column"><button data-act="save">💾 저장 · 📂 불러오기</button><button data-act="new">✨ 새로 시작</button><button data-act="title">🏷 첫 화면으로</button></div>', {
  save: () => S.saveMenu(G, d => reload(d)),
  new: () => S.ask('지금의 진행을 지우고 처음부터 시작할까요? (칸에 저장한 것은 남습니다)', () => reload(S.blank(G.name))),
  title: () => { save(); location.href = 'index.html'; }
});

/* ----- 시작 ----- */
window.__game = { get state() { return G; }, act, setView, solve, period, LOCKS, tests() {
  const T = L => 2 * Math.PI * Math.sqrt(L / gAcc), a = period(1, 0.09), b = period(1, Math.PI / 2);
  return [['작은 폭 주기 1% 이내', Math.abs(a / T(1) - 1) < 0.01, a.toFixed(3)], ['길이 4배면 주기 2배', Math.abs(period(2, 0.09) / period(0.5, 0.09) - 2) < 0.01, ''], ['큰 폭은 더 느림', b > a * 1.15, b.toFixed(3)]];
} };
setView(0); resize(); requestAnimationFrame(frame);
if (!flag('intro')) {
  S.talk([['해설', '[공상] 밤. 마루의 식량 창고 앞에서 북쪽 마을과 남쪽 마을 사람들이 다툰다.'], ['북쪽', '우리는 40통이나 냈어!'], ['남쪽', '우리는 30자루야. 그게 어디가 적어?'], ['도윤', '아침까지 겨울 배급량을 정해야 해. 못 정하면 힘센 쪽이 다 가져갈 거다.'], ['해온', `${esc(G.name)}, 40이 30보다 크다는 건 알지. 40통이 30자루보다 많은지도 아는가?`], ['해설', '등 뒤에서 창고 문이 닫혔다. 아침까지, 이 안에서 근거를 찾아야 한다.']], () => { G.flags.intro = true; save(); setView(1); });
}

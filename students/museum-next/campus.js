// 3D 전시관: 외관·운동장 + 1~4층. 작품 목록·썸네일·기구 모형은 ../museum/ 것을 그대로 읽는다.
// 공개 화면에는 학교 이름·호실 번호·반 표시를 쓰지 않는다. 전시에 쓰는 방만 이름을 붙인다.
import * as T from 'three';
import { startLive, EMOJIS, ACTIONS, ACTION_NAMES } from '../museum/live.js?v=20261220b';
import { makeInstrument } from '../museum/lab.js?v=20261220b';
import { initBgm } from '../museum/bgm.js?v=20261228a';

const $ = id => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EYE = 1.6, H = 4.4, R = .4;                       // 눈높이, 실내 높이, 몸 반지름
const MUSEUM = new URL('../museum/', location.href).href;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
if (window.top !== window) $('home').style.display = 'none';

/* ---------- 방 배치 ---------- */
const SPORTS = [
  { id: 'sp-volleyball', t: '배구 속 물리학', u: '../../mechanics/volleyball-impulse/index.html', thumb: '../../mechanics/volleyball-impulse/thumb.jpg' },
  { id: 'sp-hockey', t: '필드 하키 속 물리학', u: '../../mechanics/field-hockey/index.html', thumb: '../../mechanics/field-hockey/thumb.jpg' },
  { id: 'sp-volleyball3', t: '스파이크 식스 3 (6인제 배구 게임)', u: '../../interdisciplinary/volleyball-match-3/index.html', thumb: '../../interdisciplinary/volleyball-match-3/thumb.jpg' },
  { id: 'sp-stickfive', t: '스틱 파이브 (5:5 필드 하키 게임)', u: '../../interdisciplinary/stick-five/index.html', thumb: '../../interdisciplinary/stick-five/thumb.jpg' },
];
const isSport = w => /volleyball|field-hockey|stick-five/.test(w.u);
const inGym = w => /curling/.test(w.u);                  // 운동장 대신 체육관 안에 거는 종목(2026-12-29 사용자 지시)
// 사이트 시뮬 목록(catalog.json)에 없지만 전시하기로 한 실험 페이지(2026-12-28 사용자 지시). id가 'g-'면 썸네일 없이 제목판으로 건다.
const EXTRA = [
  ['prep', 'leap-interferometer', '손바닥 간섭계 — 3D 조립·도면·가상실험'],
  ['prep', 'scraper-sound', '긁는 소리의 과학 — 빨래판에서 어까지'],
  ['prep', 'grating-scan', '회절격자 실험 · 각도 스캔 장치 만들기'],
].map(([room, dir, t]) => ({ room, w: { id: 'g-' + dir, t, u: `../../labs/${dir}/index.html`, k: 't' } }));
// 1~4층 방: 복도를 따라 걷는 순서. 시뮬레이션은 catalog.json의 field로, 학생 작품은 works.json의 묶음으로 나눈다.
const room = (key, name, sub, color, fields = []) => ({ key, name, sub, color, fields });
const FLOORS = [
  { name: '1층 · 도서관', short: '1층', rooms: [room('library', '도서관', '융합', '#c9a227', ['interdisciplinary'])] },
  { name: '2층 · 3학년 교실과 수학실', short: '2층', rooms: [
    room('g3', '3학년 교실', '학생 작품 · 물리학Ⅱ', '#b77be8'), room('math', '수학실', '수학', '#5fc48a', ['math']), room('computer', '컴퓨터실', '분석 도구', '#3fa7d6', ['tools'])] },
  { name: '3층 · 2학년 교실과 미술실', short: '3층', rooms: [
    room('g2a', '2학년 교실', '학생 작품 · 물리학', '#f29e4c'), room('g2b', '2학년 교실', '학생 작품 · 역학과 에너지', '#5fc48a'), room('art', '미술실', '복원과학 · 예술', '#ef6f6f', ['conservation'])] },
  { name: '4층 · 과학실', short: '4층', rooms: [
    room('phys', '물리실', '역학', '#f29e4c', ['mechanics']), room('bio', '생명과학실', '생명과학', '#5fc48a', ['biology']), room('chem', '화학실', '화학', '#ee6fb0', ['chemistry']),
    room('prep', '실험준비실', '빛 · 파동 · 도플러', '#3fa7d6', ['optics']), room('research', '과학연구실', '전자기 · 반도체 · 열 · 현대물리', '#b77be8', ['electromagnetism', 'semiconductor', 'thermodynamics', 'modern-physics']),
    room('earth', '지구과학실', '지구과학', '#d4b035', ['earth-science'])] },
];
const ROOMS = FLOORS.flatMap(f => f.rooms);

const [works, catalog] = await Promise.all([MUSEUM + 'works.json', '../../catalog.json'].map(u => fetch(u).then(r => r.json()).catch(() => null)));

// 시뮬레이션 목록은 catalog.json에서 바로 만든다(새로 올린 시뮬도 저절로 전시). works.json에서는 학생 작품·기구·예술·도플러 자료만 가져온다.
function assign() {
  const rooms = Object.fromEntries(ROOMS.map(r => [r.key, []])), sports = [];
  const all = works.floors.flatMap(f => f.works), teacher = all.filter(w => w.k !== 's');
  for (const w of all) if (w.k === 's') rooms[w.id.startsWith('physics2-') ? 'g3' : w.id.startsWith('mechanics-energy-') ? 'g2b' : 'g2a'].push(w);
  const lab = new Map(teacher.filter(w => w.model).map(w => [w.u, w])), seen = new Set();
  for (const x of catalog.sims) {
    const u = '../../' + x.href; seen.add(u);
    if (x.wip) continue;
    const w = lab.get(u) || { id: 'g-' + x.href.replace(/\/index\.html$/, '').replaceAll('/', '-'), t: x.title, d: x.desc || '', u, k: 't', thumb: x.thumb ? '../../' + x.thumb : undefined };
    if (x.field === 'sports' || isSport(w)) { sports.push(w); continue; }
    const r = ROOMS.find(r => r.fields.includes(x.field));
    if (r) rooms[r.key].push(w); else console.warn('갈 곳 없는 분야', x.field, x.href);
  }
  for (const s of SPORTS) if (!sports.some(w => w.u === s.u)) sports.push({ ...s, k: 't' });   // 목록에 없는 스포츠 게임
  for (const e of EXTRA) if (!seen.has(e.w.u)) rooms[e.room].push(e.w);       // 나중에 목록에 올라가면 위에서 한 번만 걸린다
  for (const w of teacher) if (!seen.has(w.u)) rooms[/doppler/.test(w.u) ? 'prep' : 'art'].push(w);   // 목록에 없는 교사 자료
  return { rooms, sports };
}

/* ---------- 상태 ---------- */
let ren, scene, cam, live = null, ready = false, paused = true, cur = -1, viewIdx = null, glide = null;
const pos = { x: 0, z: 0, yaw: 0, pitch: 0 };
const LV = [];          // {name, short, spawn, walk[], block[], works[], hits[], zones[], map[], group}
const rect = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const inside = (r, x, z, m = 0) => x >= r.x0 + m && x <= r.x1 - m && z >= r.z0 + m && z <= r.z1 - m;
// 걸을 수 있는 곳: walk 사각형(문은 벽을 가로지르는 사각형) 안이고 block 밖
const free = (L, x, z) => L.walk.some(r => inside(r, x, z, R)) && !L.block.some(r => inside(r, x, z, -R));

/* ---------- 그리기 도구 ---------- */
const std = c => new T.MeshLambertMaterial({ color: c });
const flat = c => new T.MeshBasicMaterial({ color: c });
const mk = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const box = (w, h, d, m, x, y, z, p) => mk(new T.BoxGeometry(w, h, d), m, x, y, z, p);
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return tex(c); }
const FONT = '"Noto Sans KR","Malgun Gothic",sans-serif';
function wrap(g, text, maxW, maxLines) {
  const out = []; let line = '';
  for (const ch of String(text)) { if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; if (out.length === maxLines) break; } else line += ch; }
  if (out.length < maxLines && line) out.push(line); else if (out.length === maxLines && line) out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…';
  return out;
}
function sign(lines, w, h, bg, parent, x, y, z, ry = 0) {
  const map = canvas(Math.round(w * 160), Math.round(h * 160), (g, W, Hh) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, Hh); g.textAlign = 'center'; g.textBaseline = 'middle';
    const total = lines.reduce((s, l) => s + l[1] * 1.3, 0); let yy = (Hh - total) / 2;
    for (const [t, sz, col] of lines) { g.fillStyle = col || '#fff'; g.font = `700 ${sz}px ${FONT}`; g.fillText(t, W / 2, yy + sz * .65, W - 16); yy += sz * 1.3; }
  });
  const o = mk(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }), x, y, z, parent); o.rotation.y = ry; return o;
}
const loader = new T.TextureLoader();
// 작품 액자. (x,y,z)는 벽면 위 점, (nx,nz)는 벽에서 방 안으로 향하는 방향
function frame(L, zone, w, color, x, y, z, nx, nz) {
  const g = new T.Group(); g.position.set(x + nx * .03, y, z + nz * .03); g.rotation.y = Math.atan2(nx, nz); zone.group.add(g);
  box(2.24, 1.3, .06, std(0x15181c), 0, 0, 0, g);
  // 액자 그림·이름판은 그 방에 처음 가까워질 때 그린다(첫 화면을 빠르게)
  const pic = mk(new T.PlaneGeometry(2.1, 1.18), new T.MeshBasicMaterial({ color, toneMapped: false }), 0, 0, .04, g);
  const cap = mk(new T.PlaneGeometry(2.24, .34), new T.MeshBasicMaterial({ color: 0xf7f4ec, toneMapped: false }), 0, -.86, .04, g);
  const paint = (o, map) => { o.material.color.set(0xffffff); o.material.map = map; o.material.needsUpdate = true; };
  zone.load.push(() => {
    if (!pic.material.map) paint(pic, canvas(480, 270, c => {
      const gr = c.createLinearGradient(0, 0, 480, 270); gr.addColorStop(0, color); gr.addColorStop(1, '#16202b'); c.fillStyle = gr; c.fillRect(0, 0, 480, 270);
      c.fillStyle = '#fff'; c.font = `700 30px ${FONT}`; wrap(c, w.t, 430, 4).forEach((l, i) => c.fillText(l, 24, 80 + i * 40));
    }));
    paint(cap, canvas(640, 100, c => { c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, 640, 100); c.fillStyle = color; c.fillRect(0, 0, 10, 100); c.fillStyle = '#14181d'; c.font = `700 28px ${FONT}`; wrap(c, w.t, 600, 2).forEach((l, i) => c.fillText(l, 24, 40 + i * 36)); }));
  });
  const meta = register(L, w, { x: x + nx * 3.1, z: z + nz * 3.1 }, Math.atan2(nx, nz));
  pic.userData = cap.userData = meta; L.hits.push(pic, cap);
  const th = w.thumb || (w.id.startsWith('g-') ? null : 'thumbs/' + w.id + '.jpg');
  if (th) zone.load.push(() => loader.load(new URL(th, MUSEUM).href, t => { t.colorSpace = T.SRGBColorSpace; paint(pic, t); }, undefined, () => { }));
}
function register(L, w, stand, yaw) { const i = L.works.push({ w, stand, yaw }) - 1; return { li: LV.indexOf(L), i }; }
function zone(L, area, always) { const z = { area, always, group: new T.Group(), load: [], loaded: false, anims: [] }; L.group.add(z.group); L.zones.push(z); return z; }
function level(name, short, spawn) { const L = { name, short, spawn, walk: [], block: [], works: [], hits: [], zones: [], map: [], group: new T.Group() }; LV.push(L); return L; }
// 벽: 보이는 판 + 클릭을 막는 가림막
function wall(L, p, x0, z0, x1, z1, mat, h = H) {
  const len = Math.hypot(x1 - x0, z1 - z0); const o = box(x0 === x1 ? .16 : len, h, x0 === x1 ? len : .16, mat, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, p); L.hits.push(o); return o;
}
function door(L, meta, x, y, z, w, h, p, ry) { const o = mk(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }), x, y, z, p); o.rotation.y = ry; o.userData = meta; L.hits.push(o); }

/* ---------- 1~4층 ---------- */
// n: 층 번호(= LV 순서, 0은 야외)
function buildFloor(data, n) {
  const F = FLOORS[n - 1], L = level(F.name, F.short, { x: 3.2, z: 2, yaw: 0 }), base = zone(L, null, true), g = base.group;
  const CX0 = 1, CX1 = 5.5, RX = -13, D = CX0 - RX, wm = std(0xf1eee7), floorM = std(0xc9b28c);
  // 방 크기: 작품 수에 맞춘다(옆벽 4+4칸, 안쪽 벽 b칸, 많으면 위아래 두 줄)
  let z = 3.5;
  const specs = F.rooms.map(r => {
    const all = data.rooms[r.key], inst = all.filter(w => w.model), pics = all.filter(w => !w.model);
    const two = pics.length > 10, b = Math.max(2, two ? Math.ceil(pics.length / 2) - 8 : pics.length - 8);
    const W = Math.max(inst.length ? 9 : 7, b * 2.5 + 1.2); // 탁자가 있는 방은 넓게
    const s = { r, inst, pics, two, W, z1: z, z0: z - W }; z -= W + .2; return s;
  });
  const zEnd = z - 1.5, zStart = 4.5, len = zStart - zEnd;
  L.walk.push(rect(CX0, CX1, zEnd, zStart));
  mk(new T.PlaneGeometry(CX1 - RX, len), floorM, (CX1 + RX) / 2, 0, (zStart + zEnd) / 2, g).rotation.x = -Math.PI / 2;
  mk(new T.PlaneGeometry(CX1 - RX, len), std(0xfafaf7), (CX1 + RX) / 2, H, (zStart + zEnd) / 2, g).rotation.x = Math.PI / 2;
  for (let k = zStart - 3; k > zEnd; k -= 4) box(1.6, .05, .4, flat(0xfff8e6), (CX0 + CX1) / 2, H - .03, k, g);
  // 복도 바깥벽(창)
  wall(L, g, CX1, zStart, CX1, zEnd, wm);
  for (let k = zStart - 3; k > zEnd + 2; k -= 3.4) { const win = mk(new T.PlaneGeometry(2.2, 1.7), flat(0x9fd4f5), CX1 - .09, 2.3, k, g); win.rotation.y = -Math.PI / 2; box(.04, 1.7, .08, std(0x8b8f94), CX1 - .11, 2.3, k, g); }
  wall(L, g, CX0, zStart, CX1, zStart, wm); wall(L, g, CX0, zEnd, CX1, zEnd, wm);
  // 계단: 들어온 쪽은 아래로, 복도 끝은 위로(4층 끝은 운동장)
  const out = { go: 0, at: { x: 0, z: -46.5, yaw: Math.PI } };
  const down = n === 1 ? out : { go: n - 1 }, up = n === FLOORS.length ? out : { go: n + 1 };
  for (const [sz, ry, m] of [[zStart - .1, Math.PI, down], [zEnd + .1, 0, up]]) {
    sign([[m.go === 0 ? '밖으로 ▼' : m.go > n ? '계단 ▲' : '계단 ▼', 64], [m.go === 0 ? '누르면 운동장으로 나가요' : `누르면 ${m.go}층으로 가요`, 26, '#cfe3f5']], 3, 2.6, '#38424d', g, 3.25, 1.3, sz, ry);
    door(L, m, 3.25, 1.3, sz + (ry ? -.02 : .02), 3, 2.6, g, ry);
  }
  let prevZ = zStart;
  for (const s of specs) {
    const { r, z0, z1, W } = s, mid = (z0 + z1) / 2, DW = 2.6;
    const zn = zone(L, rect(RX, CX0, z0, z1), false), q = zn.group, acc = flat(r.color);
    wall(L, g, CX0, prevZ, CX0, mid + DW / 2, wm); prevZ = mid - DW / 2;          // 복도 쪽 벽(문 자리를 비움)
    box(.18, H - 3, DW, wm, CX0, 3 + (H - 3) / 2, mid, g);
    sign([[r.name, 60], [`${r.sub} · ${s.pics.length + s.inst.length}점`, 30, '#eef4fa']], 2.6, .9, '#1c2833', g, CX0 + .1, 3.55, mid, Math.PI / 2);
    for (const dz of [-DW / 2, DW / 2]) box(.24, 3, .12, acc, CX0, 1.5, mid + dz, g);
    wall(L, g, RX, z1, CX0, z1, wm); wall(L, g, RX, z0, CX0, z0, wm); wall(L, g, RX, z1, RX, z0, wm);
    box(.06, .14, W, acc, RX + .1, .07, mid, q);
    L.walk.push(rect(RX + .1, CX0 - .1, z0 + .1, z1 - .1), rect(CX0 - 1, CX0 + 1, mid - DW / 2, mid + DW / 2));
    L.map.push({ name: r.name, color: r.color, r: rect(RX, CX0, z0, z1), go: { x: CX0 - 1.2, z: mid, yaw: Math.PI / 2 } });
    // 액자: 안쪽 벽 → 양 옆벽 순서, 두 줄이면 위 줄 먼저 채우고 아래 줄
    const slots = [], nb = Math.floor((W - 1.2) / 2.5);
    for (let k = 0; k < nb; k++) slots.push([RX + .08, mid + (nb - 1) * 1.25 - k * 2.5, 1, 0]);
    for (let k = 0; k < 4; k++) { const x = RX + 2.3 + k * 2.9; slots.push([x, z0 + .08, 0, 1], [x, z1 - .08, 0, -1]); }
    s.pics.forEach((w, i) => {
      const [x, zz, nx, nz] = slots[i % slots.length], y = s.two ? (i < slots.length ? 3.1 : 1.32) : 1.9;
      frame(L, zn, w, r.color, x, y, zz, nx, nz);
    });
    if (s.pics.length > slots.length * (s.two ? 2 : 1)) console.warn('자리 부족', r.key, s.pics.length);
    // 기구 탁자
    s.inst.forEach((w, i) => {
      const x = RX + 4.5 + i * Math.min(2.4, 7 / Math.max(1, s.inst.length - 1)), tz = mid;   // 안쪽 벽·문 앞 관람 자리를 비운다
      const meta = register(L, w, { x, z: tz + 2 }, 0);
      const t1 = box(1.4, .84, .8, std(0x5b4636), x, .42, tz, q), t2 = box(1.46, .04, .86, std(0xd9c7a8), x, .86, tz, q);
      const inst = makeInstrument(T, w.model); inst.g.position.set(x, .88, tz); q.add(inst.g); zn.anims.push(inst.tick);
      const tag = sign([[w.t, 30]], 1.4, .26, '#1c2833', q, x, .6, tz + .41);
      t1.userData = t2.userData = tag.userData = meta; L.hits.push(t1, t2, tag);
      inst.g.traverse(o => { if (o.isMesh) { o.userData = meta; L.hits.push(o); } });
      L.block.push(rect(x - .73, x + .73, tz - .43, tz + .43));
    });
  }
  wall(L, g, CX0, prevZ, CX0, zEnd, wm);
  L.map.push({ name: '복도', color: '#8b8f94', r: rect(CX0, CX1, zEnd, zStart), go: L.spawn });
}

/* ---------- 외관·운동장 ---------- */
function buildYard(data) {
  const L = level('야외 (외관·운동장)', '야외', { x: 0, z: -15.5, yaw: 0 }), base = zone(L, null, true), g = base.group;
  L.walk.push(rect(-14.8, 14.8, -48.8, 5.8));
  const plane = (w, d, c, x, y, z) => { const o = mk(new T.PlaneGeometry(w, d), std(c), x, y, z, g); o.rotation.x = -Math.PI / 2; return o; };
  const area = (name, color, r, go) => L.map.push({ name, color, r, go });
  const solid = (name, w, h, d, c, x, z) => { L.hits.push(box(w, h, d, std(c), x, h / 2, z, g)); L.block.push(rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2)); if (name) sign([[name, 56]], Math.min(4, w - .4), .8, '#1c2833', g, x, h - .7, z - d / 2 - .03, Math.PI); };
  plane(120, 140, 0x8fae6b, 0, -.02, -25); plane(30, 56, 0xd8c49a, 0, 0, -21);
  // 본관: 4층 창, 중앙 현관
  solid('', 30, 13, 4, 0xe9dfc9, 0, -52);
  for (let f = 0; f < 4; f++) for (let x = -13.4; x <= 13.5; x += 2.23) if (!(f === 0 && Math.abs(x) < 2.5)) { mk(new T.PlaneGeometry(1.6, 1.5), flat(0x7fb6dc), x, 1.9 + f * 3, -49.98, g); box(.07, 1.5, .03, std(0xffffff), x, 1.9 + f * 3, -49.96, g); }
  box(30.4, .35, 4.4, std(0xa8483a), 0, 13.15, -52, g);
  box(5, .25, 1.6, std(0xa8483a), 0, 3.2, -49.3, g);
  sign([['중앙 현관', 60], ['누르면 건물 안으로 들어가요', 28, '#cfe3f5']], 4, 2.8, '#2d3b49', g, 0, 1.45, -49.95);
  door(L, { go: 1 }, 0, 1.45, -49.9, 4, 2.8, g, 0);
  area('본관', '#c9a227', rect(-15, 15, -54, -49), { x: 0, z: -44.5, yaw: 0 });
  // 화단·조회대
  for (const x of [-11, -5, 6, 11.5]) { box(4, .35, 1.2, std(0x7a5a3a), x, .17, -44.5, g); for (let k = 0; k < 14; k++) mk(new T.SphereGeometry(.16, 8, 6), std([0xe5484d, 0xf2cf3f, 0xee6fb0, 0xffffff][k % 4]), x - 1.8 + k * .27, .48, -44.5 + ((k % 3) - 1) * .3, g); L.block.push(rect(x - 2, x + 2, -45.1, -43.9)); }
  solid('', 3.6, .7, 1.8, 0xb9bfc6, 1, -40);
  // 운동장: 타원 트랙
  const oval = (rx, rz, c, y) => { const o = mk(new T.CircleGeometry(1, 64), std(c), 0, y, -28, g); o.rotation.x = -Math.PI / 2; o.scale.set(rx, rz, 1); };
  oval(11.5, 8, 0xb5523d, .01); oval(9, 5.8, 0x6fae55, .02);
  area('운동장', '#4cc38a', rect(-11.5, 11.5, -36, -20), { x: 0, z: -22, yaw: 0 });
  // 학교 숲, 농구장
  for (let x = -9; x <= 4.5; x += 2.25) if (x !== -2.25) { box(.3, 1.4, .3, std(0x6b4a2f), x, .7, -13, g); mk(new T.ConeGeometry(.9, 2, 10), std(0x3f7d46), x, 2.3, -13, g); L.block.push(rect(x - .2, x + .2, -13.2, -12.8)); }
  plane(5, 3.4, 0xc77b4a, 9.5, .02, -14); box(.12, 3, .12, std(0x555b63), 11.8, 1.5, -14, g); box(.08, .9, 1.4, std(0xffffff), 11.7, 3, -14, g); mk(new T.TorusGeometry(.28, .03, 6, 20), flat(0xe5722f), 11.4, 2.7, -14, g).rotation.x = Math.PI / 2;
  L.block.push(rect(11.6, 12, -14.2, -13.8)); area('농구장', '#c77b4a', rect(7, 12, -15.7, -12.3), { x: 8, z: -16.5, yaw: -Math.PI / 4 });
  // 체육관·준비실·기숙사·텃밭·공연장·주차장
  // 체육관(x -9~5, z -10~-3): 앞문으로 걸어 들어가는 실내, 컬링 시트를 깐다
  const gm = std(0xcfd6dd), gymWall = (x0, z0, x1, z1) => { wall(L, g, x0, z0, x1, z1, gm, 6); L.block.push(rect(Math.min(x0, x1) - .1, Math.max(x0, x1) + .1, Math.min(z0, z1) - .1, Math.max(z0, z1) + .1)); };
  gymWall(-9, -10, -3.5, -10); gymWall(-.5, -10, 5, -10); gymWall(-9, -3, 5, -3); gymWall(-9, -10, -9, -3); gymWall(5, -10, 5, -3);
  L.hits.push(box(3, 3, .16, gm, -2, 4.5, -10, g), box(14.2, .16, 7.2, std(0x8d99a6), -2, 6.05, -6.5, g));
  sign([['체육관 · 컬링', 56]], 4, .8, '#1c2833', g, -2, 4, -10.1, Math.PI);
  plane(13.8, 6.8, 0xc99a64, -2, .005, -6.5); plane(12, 2.6, 0xeaf6fc, -2, .015, -6.5);
  for (const hx of [-6.6, 2.6]) [[1.15, 0x2f6fd0], [.78, 0xffffff], [.42, 0xd9363e], [.13, 0xffffff]].forEach(([r, c], i) => { mk(new T.CircleGeometry(r, 40), std(c), hx, .02 + i * .004, -6.5, g).rotation.x = -Math.PI / 2; });
  for (const [sx, sz, c] of [[2.2, -6.9, 0xd9363e], [3.1, -6.2, 0xf2cf3f], [2.9, -7.3, 0xf2cf3f], [-4.5, -6.3, 0xd9363e]]) { mk(new T.CylinderGeometry(.16, .16, .13, 20), std(0x8b9096), sx, .1, sz, g); box(.2, .07, .07, std(c), sx, .2, sz, g); }
  for (const w of data.sports.filter(inGym)) frame(L, base, w, '#4cc38a', -2, 1.9, -3.08, 0, -1);
  area('체육관', '#9fb0c2', rect(-9, 5, -10, -3), { x: -2, z: -11.3, yaw: Math.PI });
  solid('', 4, 3.4, 7, 0xdcd6c8, 9, -6.5); area('준비실', '#9fb0c2', rect(7, 11, -10, -3), { x: 9, z: -11.3, yaw: Math.PI });
  solid('기숙사', 21, 4, 3, 0xb98a85, 1, .8); area('기숙사', '#b98a85', rect(-9.5, 11.5, -.7, 2.3), { x: 1, z: -2, yaw: Math.PI });
  plane(24, 2.2, 0x6a4c33, 0, .02, 4.4); for (let x = -11; x <= 11; x += .9) mk(new T.SphereGeometry(.2, 8, 6), std(0x4f9a45), x, .2, 4.4, g);
  area('텃밭', '#6a8f3c', rect(-12, 12, 3.3, 5.5), { x: -12, z: 3, yaw: -Math.PI / 2 });
  const stage = mk(new T.CylinderGeometry(2.2, 2.4, .35, 24), std(0x9a7b5a), -12.4, .17, -38, g); L.hits.push(stage); L.block.push(rect(-14.6, -10.2, -40.2, -35.8));
  sign([['야외 공연장', 44]], 2.8, .7, '#4a3b2c', g, -12.4, 2.2, -40, 0);
  area('공연장', '#9a7b5a', rect(-14.8, -10, -40.4, -35.6), { x: -11, z: -33.5, yaw: .35 });
  plane(2.6, 30, 0x70757c, -13.6, .03, -17); for (let z = -30; z <= -4; z += 3) plane(2.4, .08, 0xffffff, -13.6, .04, z);
  area('주차장', '#70757c', rect(-14.9, -12.3, -32, -2), { x: -12, z: -17, yaw: Math.PI / 2 });
  // 전시판: 양면 기둥 없이 세운 판. 걷는 사람 쪽(+z)을 본다.
  const board = (w, color, x, z) => { for (const dx of [-.9, .9]) box(.1, 1.2, .1, std(0x3a3028), x + dx, .6, z - .08, g); box(2.4, 1.85, .08, std(0x3a3028), x, 1.6, z - .1, g); frame(L, base, w, color, x, 1.95, z - .06, 0, 1); L.block.push(rect(x - 1.2, x + 1.2, z - .2, z + .1)); };
  data.sports.filter(w => !inGym(w)).forEach((w, i, a) => board(w, '#4cc38a', (i - (a.length - 1) / 2) * 3.6, -29));
  sign([['운동장 · 스포츠 속 물리', 56]], 5, .8, '#2f6b45', g, 0, 3.5, -29);
}

/* ---------- 목록·창 ---------- */
function buildList(q = '') {
  q = q.trim().toLowerCase(); let h = '';
  LV.forEach((L, li) => {
    const ws = L.works.map((e, i) => [e.w, i]).filter(([w]) => !q || (w.t + ' ' + (w.d || '')).toLowerCase().includes(q)); if (!ws.length) return;
    h += `<h3 style="--c:#3fa7d6">${L.name}</h3>` + ws.map(([w, i]) => `<button type="button" data-f="${li}" data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span>${esc(w.t)}</span></button>`).join('');
  });
  $('lbody').innerHTML = h || '<p style="opacity:.7;padding:14px">찾는 작품이 없어요.</p>';
}
const bgm = initBgm($('bgm'), $('bgmvol'));
function closePanels() { bgm.duck(false); for (const id of ['list', 'view', 'welcome']) $(id).classList.remove('on'); $('fr').src = 'about:blank'; viewIdx = null; paused = !ready; }
function showWork(li, i, teleport) {
  const L = LV[li], e = L.works[i]; if (!e) return; const w = e.w;
  if (ready && teleport) { if (cur !== li) goLevel(li, true); Object.assign(pos, { x: e.stand.x, z: e.stand.z, yaw: e.yaw, pitch: 0 }); }
  viewIdx = [li, i]; paused = true;
  $('vt').textContent = w.t; $('vm').textContent = `${L.name} · ${i + 1} / ${L.works.length}`; $('vd').textContent = w.d || '';
  const url = new URL(w.u, MUSEUM).href;
  $('vb').innerHTML = `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">새 탭에서 열기 ↗</a>`;
  $('fr').setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals'); $('fr').src = url;
  for (const id of ['welcome', 'list']) $(id).classList.remove('on'); $('view').classList.add('on'); bgm.duck(true); $('vn').focus();
}
function step(d) { if (!viewIdx) return; const [li, i] = viewIdx, n = LV[li].works.length; showWork(li, (i + d + n) % n, ready); }

/* ---------- 이동·지도 ---------- */
function goLevel(i, instant, at) {
  if (!ready || !LV[i]) return;
  const apply = () => {
    LV.forEach((L, k) => L.group.visible = k === i); cur = i; glide = null;
    Object.assign(pos, { pitch: 0, ...(at || LV[i].spawn) });
    scene.background.set(i === 0 ? 0xbfe0f7 : 0x0d1117);
    document.querySelectorAll('#fl button').forEach(b => b.classList.toggle('on', +b.dataset.f === i));
    history.replaceState(null, '', i ? '#f' + i : '#yard'); drawMap();
  };
  if (instant || RM || cur < 0) { apply(); return; }
  $('fade').classList.add('on'); setTimeout(() => { apply(); $('fade').classList.remove('on'); }, 260);
}
let mapT = null;       // 지도 좌표 변환
function drawMap() {
  const c = $('map'); if (c.hidden || cur < 0) return;
  c.style.top = document.querySelector('.hud').offsetHeight + 4 + 'px'; // 단추 줄이 접혀도 겹치지 않게
  const L = LV[cur], g = c.getContext('2d');
  const all = L.map.map(m => m.r), x0 = Math.min(...all.map(r => r.x0)), x1 = Math.max(...all.map(r => r.x1)), z0 = Math.min(...all.map(r => r.z0)), z1 = Math.max(...all.map(r => r.z1));
  // 4층은 배치도처럼 가로로(걷는 방향 -z 가 오른쪽), 야외는 본관이 위
  const rot = cur > 0, uw = rot ? z1 - z0 : x1 - x0, vh = rot ? x1 - x0 : z1 - z0;
  const s = Math.min((innerWidth < 600 ? innerWidth - 24 : 340) / uw, (innerHeight * .46) / vh);
  c.width = Math.ceil(uw * s); c.height = Math.ceil(vh * s);
  const P = rot ? (x, z) => [(z1 - z) * s, (x - x0) * s] : (x, z) => [(x - x0) * s, (z - z0) * s];
  mapT = { P };
  g.clearRect(0, 0, c.width, c.height);
  for (const m of L.map) {
    const [a, b] = P(m.r.x0, m.r.z0), [d, e] = P(m.r.x1, m.r.z1), X = Math.min(a, d), Y = Math.min(b, e), W = Math.abs(d - a), Hh = Math.abs(e - b);
    g.fillStyle = m.color + 'cc'; g.fillRect(X, Y, W, Hh); g.strokeStyle = '#0d1117'; g.strokeRect(X, Y, W, Hh);
    g.fillStyle = '#0d1117'; g.font = `700 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (W > 22) g.fillText(m.name, X + W / 2, Y + Hh / 2, W - 2); else { g.save(); g.translate(X + W / 2, Y + Hh / 2); g.rotate(-Math.PI / 2); g.fillText(m.name, 0, 0, Hh - 2); g.restore(); }
    m.box = [X, Y, W, Hh];
  }
  const [px, py] = P(pos.x, pos.z); g.fillStyle = '#e5484d'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 5, 0, 7); g.fill(); g.stroke(); g.lineWidth = 1;
}
function mapClick(e) {
  const b = $('map').getBoundingClientRect(), x = (e.clientX - b.left) * $('map').width / b.width, y = (e.clientY - b.top) * $('map').height / b.height;
  const hit = LV[cur].map.filter(m => m.box && x >= m.box[0] && x <= m.box[0] + m.box[2] && y >= m.box[1] && y <= m.box[1] + m.box[3]).sort((a, b) => a.box[2] * a.box[3] - b.box[2] * b.box[3])[0];
  if (hit) goLevel(cur, false, hit.go);
}

/* ---------- 시작 ---------- */
function init() {
  ren.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1.5 : 2)); ren.outputColorSpace = T.SRGBColorSpace;
  scene = new T.Scene(); scene.background = new T.Color(0x0d1117);
  cam = new T.PerspectiveCamera(68, 1, .1, 160); cam.rotation.order = 'YXZ';
  scene.add(new T.HemisphereLight(0xfff6e8, 0x7a6a58, 2.1)); const dl = new T.DirectionalLight(0xffffff, .8); dl.position.set(3, 8, 6); scene.add(dl);
  const data = assign(); buildYard(data); FLOORS.forEach((f, i) => buildFloor(data, i + 1));
  LV.forEach(L => { L.group.visible = false; scene.add(L.group); });
  const onsize = () => { ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); drawMap(); };
  addEventListener('resize', onsize);
  // 좁은 화면·터치 기기는 지도를 접어 둔다(🗺 단추로 연다)
  if (matchMedia('(pointer:coarse),(max-width:760px)').matches) { $('map').hidden = true; $('bmap').setAttribute('aria-pressed', 'false'); }
  ready = true; onsize();
  $('fl').innerHTML = LV.map((L, i) => `<button type="button" data-f="${i}" style="--ac:#3fa7d6">${L.short}</button>`).join('');
  $('wcount').textContent = `작품 ${LV.reduce((a, L) => a + L.works.length, 0)}점 · 운동장과 1~4층`;
  buildList();
  // 함께 보기: 야외 0, 1~4층 1~4
  live = startLive({ T, scene, pos, getFloor: () => cur, ui: { status: liveStatus } });
  $('emobar').innerHTML = '<div class="r">' + EMOJIS.map((e, k) => `<button type="button" data-k="${k}" aria-label="이모티콘 ${e}">${e}</button>`).join('') + '</div><div class="r">' + ACTIONS.map((e, k) => `<button type="button" class="a" data-a="${k}" aria-label="동작: ${ACTION_NAMES[k]}">${e}<small>${ACTION_NAMES[k]}</small></button>`).join('') + '</div>';
  goLevel(+(location.hash.match(/^#f([1-4])$/) || [])[1] || 0, true);
  requestAnimationFrame(loop);
}
function liveStatus(st) {
  const el = $('live'), emo = $('emo');
  if (!st.connected) { el.hidden = true; emo.hidden = true; emo.classList.remove('open'); return; }
  el.hidden = false; emo.hidden = false;
  el.innerHTML = (st.me ? `<i style="background:${st.me.color}"></i>나는 ${esc(st.me.name)} · ` : '') + `👥 ${st.online}명 관람 중`;
}

const keys = {}; let joy = { x: 0, y: 0 }, tipT = 0, drag = null, mapAt = 0;
const cv = $('c'), ray = new T.Raycaster(), v2 = new T.Vector2();
function hint(t, ms) { const h = $('hint'); h.textContent = t; h.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => h.classList.remove('on'), ms || 1800); }
function pickAt(cx, cy) {
  if (!ready || cur < 0) return null; v2.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam);
  const L = LV[cur], h = ray.intersectObjects(L.hits.filter(o => !o.parent || o.parent.visible), false)[0];
  return h && (h.object.userData.i !== undefined || h.object.userData.go !== undefined) ? h.object.userData : null;
}
// 걸어가듯 다가가기. 가는 길이 벽으로 막혀 있으면 화면을 어둡게 했다가 옮긴다.
function approach(m) {
  if (m.go !== undefined) { goLevel(m.go, false, m.at); return; }
  const e = LV[m.li].works[m.i], L = LV[cur], d = Math.hypot(e.stand.x - pos.x, e.stand.z - pos.z);
  let clear = true; for (let k = 1; k <= 20; k++) if (!free(L, pos.x + (e.stand.x - pos.x) * k / 20, pos.z + (e.stand.z - pos.z) * k / 20)) { clear = false; break; }
  if (d < 1.2 || RM || !clear) { Object.assign(pos, { x: e.stand.x, z: e.stand.z, yaw: e.yaw }); showWork(m.li, m.i, false); return; }
  glide = { t: 0, dur: Math.min(1.1, .3 + d * .06), fx: pos.x, fz: pos.z, fy: pos.yaw, tx: e.stand.x, tz: e.stand.z, ty: e.yaw, then: () => showWork(m.li, m.i, false) };
}
function move(dx, dz) {
  const L = LV[cur];
  if (free(L, pos.x + dx, pos.z + dz)) { pos.x += dx; pos.z += dz; }
  else if (free(L, pos.x + dx, pos.z)) pos.x += dx;
  else if (free(L, pos.x, pos.z + dz)) pos.z += dz;
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (paused || cur < 0) return;
  if (glide) {
    glide.t += dt; const k = Math.min(1, glide.t / glide.dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    pos.x = glide.fx + (glide.tx - glide.fx) * e; pos.z = glide.fz + (glide.tz - glide.fz) * e;
    let dy = glide.ty - glide.fy; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); pos.yaw = glide.fy + dy * e; pos.pitch *= .9;
    if (k >= 1) { const th = glide.then; glide = null; th(); }
  } else {
    const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, st = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    pos.yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * 1.9 * dt;
    if (fw || st) { const sp = (keys.ShiftLeft ? 6.5 : 3.6) * dt, sy = Math.sin(pos.yaw), cy = Math.cos(pos.yaw); move((-sy * fw + cy * st) * sp, (-cy * fw - sy * st) * sp); }
  }
  cam.position.set(pos.x, EYE, pos.z); cam.rotation.set(pos.pitch, pos.yaw, 0);
  if (live) live.tick(dt);
  // 가까운 방의 작품만 그리고, 처음 가까워질 때 그림을 불러온다
  const tt = now / 1000;
  for (const z of LV[cur].zones) {
    const a = z.area; z.group.visible = z.always || Math.hypot(Math.max(a.x0 - pos.x, 0, pos.x - a.x1), Math.max(a.z0 - pos.z, 0, pos.z - a.z1)) < 7;
    if (!z.group.visible) continue;
    if (!z.loaded) { z.loaded = true; z.load.forEach(f => f()); }
    for (const f of z.anims) f(tt);
  }
  if (now - mapAt > 200) { mapAt = now; drawMap(); }
  ren.render(scene, cam);
}

/* ---------- 입력 ---------- */
$('fl').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goLevel(+b.dataset.f); });
$('q').addEventListener('input', e => buildList(e.target.value));
$('lbody').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closePanels(); showWork(+b.dataset.f, +b.dataset.i, true); });
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closePanels));
$('blist').onclick = () => { $('list').classList.add('on'); paused = true; $('q').focus(); };
$('wlist').onclick = () => { bgm.start(); $('welcome').classList.remove('on'); $('list').classList.add('on'); };
$('bhelp').onclick = () => { $('welcome').classList.add('on'); paused = true; };
$('bmap').onclick = () => { const c = $('map'); c.hidden = !c.hidden; $('bmap').setAttribute('aria-pressed', String(!c.hidden)); drawMap(); };
$('map').addEventListener('click', mapClick);
$('enter').onclick = () => { bgm.start(); closePanels(); paused = false; cv.focus(); hint('드래그로 둘러보고, 작품이나 문을 눌러 보세요', 2600); };
$('vp').onclick = () => step(-1); $('vn').onclick = () => step(1);
$('emobtn').onclick = () => { const o = $('emo').classList.toggle('open'); $('emobtn').setAttribute('aria-expanded', o); };
$('emobar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !live) return; const isA = b.dataset.a !== undefined, k = +(isA ? b.dataset.a : b.dataset.k);
  if (!(isA ? live.sendAction(k) : live.sendEmoji(k))) return;
  const p = $('pop'); p.textContent = (isA ? ACTIONS : EMOJIS)[k]; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go');
  $('emo').classList.remove('open'); $('emobtn').setAttribute('aria-expanded', 'false');
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('view').classList.contains('on') || $('list').classList.contains('on') || $('welcome').classList.contains('on') && ready) closePanels(); return; }
  if (paused || e.target.id === 'bgmvol') return; keys[e.code] = 1; if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = 0; });
cv.addEventListener('pointerdown', e => { if (paused) return; cv.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; });
cv.addEventListener('pointermove', e => {
  if (drag && drag.id === e.pointerId) { pos.yaw += (e.clientX - drag.x) * .0048; pos.pitch = Math.max(-.7, Math.min(.7, pos.pitch + (e.clientY - drag.y) * .0042)); drag.x = e.clientX; drag.y = e.clientY; }
  else if (e.pointerType === 'mouse' && !paused) { const m = pickAt(e.clientX, e.clientY); cv.classList.toggle('pt', !!m); if (m && m.i !== undefined) hint(LV[m.li].works[m.i].w.t, 300); }
});
cv.addEventListener('pointerup', e => { if (!drag || drag.id !== e.pointerId) return; const d = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), dt = performance.now() - drag.t; drag = null; if (d < 8 && dt < 600) { const m = pickAt(e.clientX, e.clientY); if (m) approach(m); } });
cv.addEventListener('pointercancel', () => { drag = null; });
const jel = $('joy'), jk = jel.firstElementChild; let jid = null;
function jmove(e) { const r = jel.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.min(1, Math.hypot(dx, dy) / (r.width / 2)), a = Math.atan2(dy, dx); joy.x = Math.cos(a) * m; joy.y = Math.sin(a) * m; jk.style.transform = `translate(${joy.x * 38}px,${joy.y * 38}px)`; }
jel.addEventListener('pointerdown', e => { jid = e.pointerId; jel.setPointerCapture(jid); jmove(e); e.preventDefault(); });
jel.addEventListener('pointermove', e => { if (e.pointerId === jid) jmove(e); });
const jend = e => { if (e.pointerId !== jid) return; jid = null; joy = { x: 0, y: 0 }; jk.style.transform = ''; };
jel.addEventListener('pointerup', jend); jel.addEventListener('pointercancel', jend);

try { ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { ren = null; }
if (ren && works && catalog) init();
else { $('welcome').querySelector('.card').insertAdjacentHTML('beforeend', '<p style="color:#ffd9a0;margin-top:10px">화면을 열지 못했어요. 새로 고쳐 보거나 「글 목록으로 보기」를 이용해 주세요.</p>'); $('enter').disabled = true; }
window.__museum = { LV, free, pickAt, pos, goLevel, showWork, approach, cam, get cur() { return cur }, get ready() { return ready }, get paused() { return paused }, set paused(v) { paused = v } };

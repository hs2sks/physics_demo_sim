/* 솔재 마을 걷기(1·2장 공용): 16px 타일 지도, 길찾기, 그리기, 가상 패드·키보드.
   cfg = { npcs:[{id,who,x,y}], spots:[{id,text,o:{x,y,top,door,act}}], pos, decor(g,camX,camY,t) } */
window.Town = cfg => {
const PX = window.PX, S = window.Story, $ = id => document.getElementById(id), T = 16, MW = 32, MH = 24;
/* 지도: . 풀  , 길  w 물  b 다리  f 밭  t 나무  # 울타리  H 집  O 우물 */
const map = Array.from({ length: MH }, () => Array(MW).fill('.'));
const fill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map[j][i] = c; };
/* door: 문 앞 칸. home: 조사할 골목(쓰는 사람 n, 환자 s, 걸어서 가장 가까운 우물 w) */
const HOUSES = [
  { x: 3, y: 2, w: 5, h: 4, roof: '#8a4a34' }, { x: 12, y: 3, w: 4, h: 3, roof: '#4f6478' }, { x: 22, y: 2, w: 4, h: 3, roof: '#4f7a5c' },
  { x: 16, y: 2, w: 3, h: 3, roof: '#9a6a3a', home: { id: 'h1', n: 60, s: 7, w: 'w1' } },
  { x: 2, y: 11, w: 4, h: 3, roof: '#7a5a5a', home: { id: 'h2', n: 50, s: 6, w: 'w1' } },
  { x: 13, y: 11, w: 4, h: 3, roof: '#5a6a4a', home: { id: 'h3', n: 40, s: 5, w: 'w1' } },
  { x: 26, y: 10, w: 4, h: 3, roof: '#4a6a7a', home: { id: 'h4', n: 45, s: 3, w: 'w2' } },
  { x: 26, y: 16, w: 4, h: 3, roof: '#8a4a34', home: { id: 'h5', n: 35, s: 1, w: 'w2' } },
  { x: 3, y: 15, w: 4, h: 3, roof: '#7a6a34', home: { id: 'h6', n: 50, s: 8, w: 'w3' } },
  { x: 11, y: 17, w: 4, h: 3, roof: '#6a4a6a', home: { id: 'h7', n: 40, s: 6, w: 'w3' } }
];
const door = h => [h.x + Math.floor(h.w / 2), h.y + h.h];
const HOMES = HOUSES.filter(h => h.home);
HOMES.forEach((h, i) => { h.home.name = '골목 ' + (i + 1); });
fill(0, 0, MW, 1, 't'); fill(0, MH - 1, MW, 1, 't'); fill(0, 0, 1, MH, 't'); fill(MW - 1, 0, 1, MH, 't');
fill(19, 1, 2, MH - 2, 'w');                       // 개울
fill(1, 8, MW - 2, 2, ','); fill(19, 8, 2, 2, 'b'); // 큰길과 다리
fill(9, 6, 2, 16, ','); fill(23, 5, 2, 16, ',');    // 샛길
fill(5, 6, 1, 2, ','); fill(13, 6, 1, 2, ',');
fill(9, 4, 2, 2, ',');                             // 언덕 위 물탱크 가는 길
fill(2, 18, 6, 2, 'f'); fill(12, 14, 5, 2, 'f'); fill(12, 21, 6, 2, 'f');
[[2, 7], [27, 4], [29, 6], [16, 20], [17, 17], [22, 21], [28, 21], [2, 21], [17, 11], [26, 7]].forEach(([x, y]) => { map[y][x] = 't'; });
HOUSES.forEach(h => fill(h.x, h.y, h.w, h.h, 'H'));
fill(9, 2, 2, 2, 'H');                             // 물탱크(지나갈 수 없음)
const WELLS = [{ id: 'w1', x: 8, y: 11, name: '광장 우물' }, { id: 'w2', x: 25, y: 14, name: '동쪽 우물' }, { id: 'w3', x: 8, y: 20, name: '아랫마을 우물' }];
WELLS.forEach(w => { map[w.y][w.x] = 'O'; });
const solid = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || 'wtHO#'.includes(map[y][x]) || cfg.npcs.some(n => n.x === x && n.y === y);

/* ----- 길찾기 ----- */
function path(from, goals) {
  const key = (x, y) => y * MW + x, want = new Set(goals.map(g => key(g[0], g[1]))), prev = new Map([[key(...from), null]]), q = [from];
  while (q.length) {
    const [x, y] = q.shift();
    if (want.has(key(x, y))) { const out = []; let k = key(x, y); while (prev.get(k) !== null) { out.unshift([k % MW, Math.floor(k / MW)]); k = prev.get(k); } return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (solid(nx, ny) || prev.has(key(nx, ny))) continue; prev.set(key(nx, ny), key(x, y)); q.push([nx, ny]); }
  }
  return null;
}
const around = (x, y) => [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].filter(p => !solid(...p));

let target = null;
const at = Array.isArray(cfg.pos) ? cfg.pos : [10, 8];
const me = { x: at[0], y: at[1], px: at[0] * T, py: at[1] * T, dir: 'down', route: [], then: null, walked: 0 };
function goTo(goals, then) { const from = target || [me.x, me.y], r = path(from, goals); if (!r) return; me.route = target ? [target, ...r] : r; me.then = then || null; }
/* o: {x, y} 옆(집 문이면 그 칸)까지 걸어간 뒤 do() */
function visit(o) { goTo(o.door ? [[o.x, o.y]] : around(o.x, o.y), () => { me.dir = o.x > me.x ? 'right' : o.x < me.x ? 'left' : o.door || o.y < me.y ? 'up' : 'down'; keys.clear(); o.act(); }); }
const stepsTo = (from, w) => { const p = path(from, around(w.x, w.y)); return p ? p.length : Infinity; };

/* ----- 화면 ----- */
const stage = $('stage'), cv = $('c'), ctx = cv.getContext('2d'), buf = document.createElement('canvas'), bg = buf.getContext('2d');
let sc = 2, cam = { x: 0, y: 0 };
const dpr = () => window.devicePixelRatio || 1, css = v => v * sc / dpr();
function resize() {
  const W = stage.clientWidth * dpr(), H = stage.clientHeight * dpr(); if (!W || !H) return;
  sc = Math.max(1, Math.floor(Math.min(W, H) / (11 * T)));
  buf.width = Math.ceil(W / sc); buf.height = Math.ceil(H / sc); cv.width = buf.width * sc; cv.height = buf.height * sc;
  cv.style.width = css(buf.width) + 'px'; cv.style.height = css(buf.height) + 'px';
}
new ResizeObserver(resize).observe(stage);

const C = PX.C, { r, box, disc } = PX;
function tile(g, c, x, y, i, j, t) {
  r(g, x, y, T, T, (i + j) % 2 ? '#3f6a32' : '#437036');
  if ((i * 7 + j * 13) % 5 === 0) { r(g, x + 4, y + 9, 1, 3, '#5d8f45'); r(g, x + 6, y + 10, 1, 2, '#5d8f45'); }
  if (c === ',') { r(g, x, y, T, T, '#a98a5c'); r(g, x + (i * 5 % 11) + 2, y + (j * 7 % 11) + 2, 2, 1, '#8c7048'); }
  if (c === 'w') { r(g, x, y, T, T, '#3d7fa0'); const o = Math.floor(t / 300 + j) % 4 * 3; r(g, x + 2 + o % 9, y + 4, 5, 1, '#7fc0d8'); r(g, x + 6 - o % 5, y + 11, 4, 1, '#7fc0d8'); }
  if (c === 'b') { r(g, x, y, T, T, C.wood); for (let k = 0; k < T; k += 4) r(g, x + k, y, 1, T, C.woodD); }
  if (c === 'f') { r(g, x, y, T, T, '#6a4a2c'); for (let k = 2; k < T; k += 5) { r(g, x, y + k + 2, T, 1, '#553a22'); r(g, x + 3, y + k, 2, 2, C.grain); r(g, x + 10, y + k, 2, 2, C.grain); } }
  if (c === 't') { r(g, x + 6, y + 10, 4, 5, C.woodD); disc(g, x + 8, y + 7, 7, C.k); disc(g, x + 8, y + 7, 6, '#2f5a2a'); disc(g, x + 6, y + 5, 2, '#4a7d38'); }
  if (c === 'O') { box(g, x + 2, y + 6, 12, 8, C.stone); r(g, x + 4, y + 8, 8, 3, C.water); r(g, x + 2, y + 1, 1, 6, C.woodD); r(g, x + 13, y + 1, 1, 6, C.woodD); r(g, x + 1, y, 14, 2, C.wood); }
}
function house(g, h, ox, oy) {
  const x = h.x * T - ox, y = h.y * T - oy, w = h.w * T, hh = h.h * T;
  box(g, x + 1, y + hh / 2, w - 2, hh / 2 - 1, '#8a6a48');
  for (let k = 0; k < hh / 2 + 4; k++) { const inset = Math.max(0, 8 - k); r(g, x + inset - 1, y + k, w - inset * 2 + 2, 1, k % 6 === 5 ? C.k : h.roof); }
  r(g, x, y + hh / 2 + 4, w, 1, C.k);
  box(g, x + w / 2 - 6, y + hh - 14, 12, 13, C.woodD); r(g, x + w / 2 + 2, y + hh - 8, 2, 2, C.flame);
  box(g, x + 8, y + hh - 14, 7, 6, C.flame); box(g, x + w - 15, y + hh - 14, 7, 6, C.flame);
}
/* 작은 사람(12×18). (x,y)는 타일 왼쪽 위 */
function mini(g, x, y, who, dir, step, bob = 0, blink = false) {
  const p = { 해온: ['#c9c4b8', '#4f6478'], 도윤: ['#2e2018', '#7a4a34'], 진: ['#1c140e', '#3f6f8a'], 단비: ['#5a3a20', '#9a8a3a'], 미르: ['#4a2e1c', '#4f7a5c'], 나: ['#3a2414', '#8a4a5a'] }[who];
  r(g, x + 3, y + 14, 10, 2, 'rgba(0,0,0,.3)');
  box(g, x + 4, y + 6, 8, 7, p[1]); r(g, x + 4 + (step === 1 ? -1 : 0), y + 13, 3, 2, C.k); r(g, x + 9 + (step === 2 ? 1 : 0), y + 13, 3, 2, C.k);
  y += bob; // 윗몸만 1px 오르내린다
  box(g, x + 4, y - 3, 8, 8, C.skin); r(g, x + 4, y - 3, 8, 3, p[0]);
  if (dir === 'up') r(g, x + 4, y - 3, 8, 7, p[0]);
  else if (dir === 'left') { r(g, x + 9, y - 3, 3, 6, p[0]); r(g, x + 5, y + 1, 2, 2, C.k); }
  else if (dir === 'right') { r(g, x + 4, y - 3, 3, 6, p[0]); r(g, x + 9, y + 1, 2, 2, C.k); }
  else { r(g, x + 5, y + 1, 2, 2, C.k); r(g, x + 9, y + 1, 2, 2, C.k); }
  if (blink && dir !== 'up') { r(g, x + 5, y + 1, 2, 1, C.skin); if (dir !== 'left') r(g, x + 9, y + 1, 2, 1, C.skin); if (dir === 'left') r(g, x + 5, y + 1, 2, 1, C.skin); }
}
/* 서 있는 사람: 자리는 그대로, 숨쉬기·눈 깜빡임·두리번. 마루가 가까이 오면 돌아본다 */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function idle(n, i, t) {
  const dx = me.x - n.x, dy = me.y - n.y, near = Math.abs(dx) + Math.abs(dy) <= 3;
  const dir = near ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down') : still ? 'down' : ['down', 'down', 'left', 'down', 'down', 'right'][Math.floor(t / 1700 + i * 2.3) % 6];
  return { dir, bob: still ? 0 : Math.floor(t / 620 + i * 0.7) % 2, blink: !still && (t + i * 977) % 3100 < 130 };
}
/* ----- 오른쪽 위 전체 지도(반투명). 누르는 것은 아래로 통과한다 ----- */
const K = 4, mapCv = document.createElement('canvas'), mc = mapCv.getContext('2d'), base = document.createElement('canvas');
mapCv.id = 'minimap'; mapCv.width = base.width = MW * K; mapCv.height = base.height = MH * K; mapCv.setAttribute('role', 'img'); mapCv.setAttribute('aria-label', '마을 전체 지도'); stage.appendChild(mapCv);
{ const g = base.getContext('2d'), COLOR = { '.': '#437036', ',': '#b89a68', w: '#3d7fa0', b: C.wood, f: '#6a4a2c', t: '#244a20', H: '#8a6a48', O: '#cfe8f2' };
  map.forEach((row, j) => row.forEach((c, i) => r(g, i * K, j * K, K, K, COLOR[c] || COLOR['.'])));
  HOUSES.forEach(h => r(g, h.x * K, h.y * K, h.w * K, h.h * K, h.roof)); r(g, 9 * K, 2 * K, 2 * K, 2 * K, C.iron); }
function minimap(t) {
  mc.drawImage(base, 0, 0);
  const dot = (x, y, col, s = 4) => { r(mc, x * K + 2 - s / 2 - 1, y * K + 2 - s / 2 - 1, s + 2, s + 2, C.k); r(mc, x * K + 2 - s / 2, y * K + 2 - s / 2, s, s, col); };
  spots.forEach(s => { if (!s.o.door && !cfg.npcs.some(n => n.x === s.o.x && n.y === s.o.y)) dot(s.o.x, s.o.y, C.paper); });
  cfg.npcs.forEach(n => dot(n.x, n.y, '#8fd0ff'));
  spots.forEach(s => { if (s.b.classList.contains('todo') && Math.floor(t / 450) % 2) dot(s.o.x, s.o.y, '#ff9a2e', 6); });
  dot(me.px / T, me.py / T, '#ff4d5e', 5);
}
function render(t) {
  const bw = buf.width, bh = buf.height;
  const clamp = (v, view, full) => full <= view ? Math.floor((full - view) / 2) : Math.round(Math.max(0, Math.min(full - view, v)));
  cam.x = clamp(me.px + 8 - bw / 2, bw, MW * T); cam.y = clamp(me.py + 8 - bh / 2, bh, MH * T);
  r(bg, 0, 0, bw, bh, '#14210f');
  for (let j = Math.max(0, Math.floor(cam.y / T)); j < Math.min(MH, Math.ceil((cam.y + bh) / T)); j++)
    for (let i = Math.max(0, Math.floor(cam.x / T)); i < Math.min(MW, Math.ceil((cam.x + bw) / T)); i++) tile(bg, map[j][i], i * T - cam.x, j * T - cam.y, i, j, t);
  HOUSES.forEach(h => house(bg, h, cam.x, cam.y));
  { const x = 9 * T - cam.x, y = 2 * T - cam.y; PX.disc(bg, x + 16, y + 26, 13, '#6f6a55'); PX.box(bg, x + 3, y + 2, 26, 22, C.iron); PX.r(bg, x + 5, y + 4, 22, 5, C.water); for (let k = 12; k < 22; k += 5) PX.r(bg, x + 3, y + k, 26, 1, C.k); PX.r(bg, x + 7, y + 24, 3, 7, C.woodD); PX.r(bg, x + 22, y + 24, 3, 7, C.woodD); }
  if (cfg.decor) cfg.decor(bg, cam.x, cam.y, t);
  const actors = [...cfg.npcs.map((n, i) => ({ y: n.y * T, f: () => { const a = idle(n, i, t); mini(bg, n.x * T - cam.x, n.y * T - cam.y, n.who, a.dir, 0, a.bob, a.blink); } })),
    { y: me.py, f: () => mini(bg, Math.round(me.px) - cam.x, Math.round(me.py) - cam.y, '나', me.dir, me.route.length ? 1 + Math.floor(me.walked / 6) % 2 : 0) }];
  actors.sort((a, b) => a.y - b.y).forEach(a => a.f());
  ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, cv.width, cv.height);
  minimap(t);
  const W = stage.clientWidth, H = stage.clientHeight, used = [];
  spots.forEach(s => {
    const x = css(s.o.x * T + 8 - cam.x), y = css((s.o.door ? s.o.y * T - 14 : (s.o.top ?? s.o.y) * T - 7) - cam.y), under = !pad.hidden && y > H - 165 && (x < 200 || x > W - 125), // 패드에 가리는 이름표는 숨긴다
      on = x > 0 && x < W && y > 40 && y < H && !under;
    s.b.hidden = !on; if (on) { s.b.style.left = x + 'px'; s.b.style.top = y + 'px'; }
  });
}

/* ----- 조작 ----- */
const keys = new Set(), DIRS = { ArrowUp: [0, -1, 'up'], ArrowDown: [0, 1, 'down'], ArrowLeft: [-1, 0, 'left'], ArrowRight: [1, 0, 'right'], w: [0, -1, 'up'], s: [0, 1, 'down'], a: [-1, 0, 'left'], d: [1, 0, 'right'] };
const talking = () => S.busy();
const steer = k => { keys.add(k); me.then = null; me.route = me.route.slice(0, 1); };
/* 바로 옆(집은 문 앞)에 있는 대상 */
const nearby = () => spots.find(s => s.o.door ? me.x === s.o.x && me.y === s.o.y : Math.abs(me.x - s.o.x) + Math.abs(me.y - s.o.y) === 1);
function interact() { const s = nearby(); if (s) visit(s.o); else S.toast('가까이에 살펴볼 것이 없어요.'); }
addEventListener('keydown', e => {
  const enter = e.key === 'Enter' || e.key === ' ';
  if (talking()) { if (enter && !e.repeat) { const n = document.querySelector('#modal.show [data-act="next"]'); if (n) { e.preventDefault(); n.click(); } } return; }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; // 대문자 잠금이어도 WASD
  if (DIRS[k]) { e.preventDefault(); steer(k); }
  else if (enter && !e.repeat && !e.target.closest?.('button, a, input, textarea')) { e.preventDefault(); interact(); }
});
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => keys.clear());
/* 가상 패드(터치 기기): 손가락을 떼지 않고 방향을 바꿀 수 있다 */
const pad = $('pad'), dpad = $('dpad'), actBtn = $('act'), ARROWS = { ArrowUp: '.u', ArrowDown: '.d', ArrowLeft: '.l', ArrowRight: '.r' };
let held = null, finger = null;
function hold(k) { if (k === held) return; if (held) { keys.delete(held); dpad.querySelector(ARROWS[held]).classList.remove('on'); } held = k; if (k) { steer(k); dpad.querySelector(ARROWS[k]).classList.add('on'); } }
function aim(e) { const b = dpad.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; if (Math.hypot(x, y) < 10) return; hold(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'ArrowRight' : 'ArrowLeft') : (y > 0 ? 'ArrowDown' : 'ArrowUp')); }
dpad.addEventListener('pointerdown', e => { e.preventDefault(); finger = e.pointerId; dpad.setPointerCapture(finger); aim(e); });
dpad.addEventListener('pointermove', e => { if (e.pointerId === finger) aim(e); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => dpad.addEventListener(n, e => { if (e.pointerId === finger) { finger = null; hold(null); } }));
pad.addEventListener('contextmenu', e => e.preventDefault());
actBtn.onclick = interact;
if (matchMedia('(pointer: coarse)').matches) pad.hidden = false;
addEventListener('touchstart', () => { pad.hidden = false; }, { once: true, passive: true });
cv.addEventListener('pointerdown', e => {
  const b = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) * dpr() / sc + cam.x) / T), y = Math.floor(((e.clientY - b.top) * dpr() / sc + cam.y) / T);
  const hit = spots.find(s => s.o.x === x && (s.o.door ? y === s.o.y - 1 : s.o.y === y || s.o.y === y + 1));
  if (hit) return visit(hit.o);
  if (!solid(x, y)) goTo([[x, y]]);
});
let last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  if (!talking()) {
    if (!target) {
      if (!me.route.length && keys.size) { const [dx, dy, d] = DIRS[[...keys].pop()]; me.dir = d; if (!solid(me.x + dx, me.y + dy)) me.route = [[me.x + dx, me.y + dy]]; }
      if (me.route.length) { target = me.route[0]; me.dir = target[0] > me.x ? 'right' : target[0] < me.x ? 'left' : target[1] > me.y ? 'down' : 'up'; }
      else if (me.then) { const f = me.then; me.then = null; f(); }
    }
    if (target) {
      const tx = target[0] * T, ty = target[1] * T, v = 72 * dt, dx = tx - me.px, dy = ty - me.py, d = Math.hypot(dx, dy);
      if (d <= v) { me.px = tx; me.py = ty; me.x = target[0]; me.y = target[1]; target = null; if (me.route.length) me.route.shift(); SFX.play('step'); }
      else { me.px += dx / d * v; me.py += dy / d * v; me.walked += v; }
    }
  }
  render(t);
  if (!pad.hidden) { const s = nearby(), label = s ? '조사\n' + s.text : '조사'; if (actBtn.innerText !== label) { actBtn.innerText = label; actBtn.classList.toggle('ready', !!s); } }
  requestAnimationFrame(frame);
}
const spots = cfg.spots;
spots.forEach(s => { const b = document.createElement('button'); b.dataset.spot = s.id; b.onclick = () => visit(s.o); $('spots').appendChild(b); s.b = b; });
if (solid(me.x, me.y)) { me.x = 10; me.y = 8; me.px = 160; me.py = 128; }
return { me, solid, path, stepsTo, around, visit, spots, HOUSES, HOMES, WELLS, door,
  start: () => { resize(); requestAnimationFrame(frame); }, stopKeys: () => keys.clear() };
};

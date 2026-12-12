/* 마을 걷기 시험판: 16px 타일 지도, 눌러서 걷기(길찾기)·방향키, 따라오는 화면. 저장은 아직 없다. */
(() => {
const PX = window.PX, S = window.Story, $ = id => document.getElementById(id), T = 16, MW = 32, MH = 24;
/* 지도: . 풀  , 길  w 물  b 다리  f 밭  t 나무  # 울타리  H 집  O 우물 */
const map = Array.from({ length: MH }, () => Array(MW).fill('.'));
const fill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map[j][i] = c; };
const HOUSES = [{ x: 3, y: 2, w: 5, h: 4, roof: '#8a4a34', name: '식량 창고' }, { x: 12, y: 3, w: 4, h: 3, roof: '#4f6478', name: '기록관' }, { x: 22, y: 2, w: 4, h: 3, roof: '#4f7a5c', name: '치료소' }, { x: 4, y: 15, w: 4, h: 3, roof: '#7a6a34', name: '' }, { x: 11, y: 17, w: 4, h: 3, roof: '#6a4a6a', name: '' }, { x: 26, y: 16, w: 4, h: 3, roof: '#8a4a34', name: '' }];
fill(0, 0, MW, 1, 't'); fill(0, MH - 1, MW, 1, 't'); fill(0, 0, 1, MH, 't'); fill(MW - 1, 0, 1, MH, 't');
fill(19, 1, 2, MH - 2, 'w');                       // 개울
fill(1, 8, MW - 2, 2, ','); fill(19, 8, 2, 2, 'b'); // 큰길과 다리
fill(9, 6, 2, 16, ','); fill(23, 5, 2, 16, ',');    // 샛길
fill(5, 6, 1, 2, ','); fill(13, 6, 1, 2, ',');
fill(2, 12, 6, 2, 'f'); fill(12, 12, 6, 3, 'f'); fill(26, 11, 4, 3, 'f');
[[2, 7], [17, 2], [17, 5], [27, 4], [29, 6], [7, 20], [16, 20], [17, 17], [22, 21], [28, 21], [2, 21], [15, 11], [26, 7]].forEach(([x, y]) => { map[y][x] = 't'; });
HOUSES.forEach(h => fill(h.x, h.y, h.w, h.h, 'H'));
const WELLS = [{ id: 'w1', x: 8, y: 11, name: '광장 우물' }, { id: 'w2', x: 25, y: 14, name: '동쪽 우물' }, { id: 'w3', x: 8, y: 20, name: '아랫마을 우물' }];
WELLS.forEach(w => { map[w.y][w.x] = 'O'; });
const NPCS = [
  { id: 'haeon', who: '해온', x: 13, y: 7, lines: [['해온', '창고 일이 끝나니 이번엔 물일세. 쓰러진 사람이 셋이나 나왔네.'], ['해온', '어느 우물 곁에서 아픈 사람이 많은지, 걸어 다니며 적어 보게 될 걸세. 1장에서 말이야.']] },
  { id: 'mir', who: '미르', x: 23, y: 6, lines: [['미르', '아픈 사람이 계속 늘어. 무슨 병인지보다 어디서 오는지를 먼저 알아야 해.']] },
  { id: 'doyun', who: '도윤', x: 10, y: 9, lines: [['도윤', '우물을 다 막으면 마실 물이 없어. 막으려면 근거를 가져와.']] }
];
const wellText = { w1: '광장 우물. 물은 맑아 보인다. 맑다고 안전한 걸까?', w2: '동쪽 우물. 개울 건너라 사람들이 덜 온다.', w3: '아랫마을 우물. 바로 위에 밭이 있다.' };
const solid = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || 'wtHO#'.includes(map[y][x]) || NPCS.some(n => n.x === x && n.y === y);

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
const me = { x: 10, y: 8, px: 10 * T, py: 8 * T, dir: 'down', route: [], then: null, walked: 0 };
function goTo(goals, then) { const from = target || [me.x, me.y], r = path(from, goals); if (!r) return; me.route = target ? [target, ...r] : r; me.then = then || null; }
function visit(o, lines) { goTo(around(o.x, o.y), () => { me.dir = o.x > me.x ? 'right' : o.x < me.x ? 'left' : o.y < me.y ? 'up' : 'down'; keys.clear(); S.talk(lines); }); }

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
function mini(g, x, y, who, dir, step) {
  const p = { 해온: ['#c9c4b8', '#4f6478'], 도윤: ['#2e2018', '#7a4a34'], 미르: ['#4a2e1c', '#4f7a5c'], 나: ['#3a2414', '#8a4a5a'] }[who];
  r(g, x + 3, y + 14, 10, 2, 'rgba(0,0,0,.3)');
  box(g, x + 4, y + 6, 8, 7, p[1]); r(g, x + 4 + (step === 1 ? -1 : 0), y + 13, 3, 2, C.k); r(g, x + 9 + (step === 2 ? 1 : 0), y + 13, 3, 2, C.k);
  box(g, x + 4, y - 3, 8, 8, C.skin); r(g, x + 4, y - 3, 8, 3, p[0]);
  if (dir === 'up') r(g, x + 4, y - 3, 8, 7, p[0]);
  else if (dir === 'left') { r(g, x + 9, y - 3, 3, 6, p[0]); r(g, x + 5, y + 1, 2, 2, C.k); }
  else if (dir === 'right') { r(g, x + 4, y - 3, 3, 6, p[0]); r(g, x + 9, y + 1, 2, 2, C.k); }
  else { r(g, x + 5, y + 1, 2, 2, C.k); r(g, x + 9, y + 1, 2, 2, C.k); }
}
const spots = [...NPCS.map(n => ({ id: n.id, text: n.who, o: n, lines: n.lines })), ...WELLS.map(w => ({ id: w.id, text: w.name, o: w, lines: [['해설', wellText[w.id]]] }))];
spots.forEach(s => { const b = document.createElement('button'); b.className = 'hs'; b.textContent = s.text; b.dataset.spot = s.id; b.onclick = () => visit(s.o, s.lines); $('spots').appendChild(b); s.b = b; });

function render(t) {
  const bw = buf.width, bh = buf.height;
  const clamp = (v, view, full) => full <= view ? Math.floor((full - view) / 2) : Math.round(Math.max(0, Math.min(full - view, v)));
  cam.x = clamp(me.px + 8 - bw / 2, bw, MW * T); cam.y = clamp(me.py + 8 - bh / 2, bh, MH * T);
  r(bg, 0, 0, bw, bh, '#14210f');
  for (let j = Math.max(0, Math.floor(cam.y / T)); j < Math.min(MH, Math.ceil((cam.y + bh) / T)); j++)
    for (let i = Math.max(0, Math.floor(cam.x / T)); i < Math.min(MW, Math.ceil((cam.x + bw) / T)); i++) tile(bg, map[j][i], i * T - cam.x, j * T - cam.y, i, j, t);
  HOUSES.forEach(h => house(bg, h, cam.x, cam.y));
  const actors = [...NPCS.map(n => ({ y: n.y * T, f: () => mini(bg, n.x * T - cam.x, n.y * T - cam.y, n.who, 'down', 0) })),
    { y: me.py, f: () => mini(bg, Math.round(me.px) - cam.x, Math.round(me.py) - cam.y, '나', me.dir, me.route.length ? 1 + Math.floor(me.walked / 6) % 2 : 0) }];
  actors.sort((a, b) => a.y - b.y).forEach(a => a.f());
  ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, cv.width, cv.height);
  const W = stage.clientWidth, H = stage.clientHeight, used = [];
  spots.forEach(s => {
    const x = css(s.o.x * T + 8 - cam.x), y = css(s.o.y * T - 4 - cam.y), on = x > 0 && x < W && y > 40 && y < H;
    s.b.hidden = !on; if (on) { s.b.style.left = x + 'px'; s.b.style.top = y + 'px'; }
  });
}

/* ----- 조작 ----- */
const keys = new Set(), DIRS = { ArrowUp: [0, -1, 'up'], ArrowDown: [0, 1, 'down'], ArrowLeft: [-1, 0, 'left'], ArrowRight: [1, 0, 'right'], w: [0, -1, 'up'], s: [0, 1, 'down'], a: [-1, 0, 'left'], d: [1, 0, 'right'] };
const talking = () => document.getElementById('modal')?.classList.contains('show');
addEventListener('keydown', e => { if (DIRS[e.key] && !talking()) { e.preventDefault(); keys.add(e.key); me.then = null; me.route = me.route.slice(0, 1); } });
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => keys.clear());
cv.addEventListener('pointerdown', e => {
  const b = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) * dpr() / sc + cam.x) / T), y = Math.floor(((e.clientY - b.top) * dpr() / sc + cam.y) / T);
  const hit = spots.find(s => s.o.x === x && (s.o.y === y || s.o.y === y + 1));
  if (hit) return visit(hit.o, hit.lines);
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
  render(t); requestAnimationFrame(frame);
}
$('menu').onclick = () => S.modal('☰ 메뉴', `<div class="btns" style="flex-direction:column">${SFX.buttons()}<button data-act="title">🏷 첫 화면으로</button></div>`, {
  bgm: b => { b.textContent = '🎵 배경음 ' + (SFX.toggle('bgm') ? '켬' : '끔'); }, sfx: b => { b.textContent = '🔔 효과음 ' + (SFX.toggle('sfx') ? '켬' : '끔'); }, title: () => { location.href = 'index.html'; }
});
window.__village = { me, solid, path, spots };
resize(); requestAnimationFrame(frame);
})();

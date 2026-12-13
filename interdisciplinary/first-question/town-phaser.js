/* 솔재 마을 걷기(1·2장 공용, Phaser): 16px 타일 지도, 길찾기, 그리기, 가상 패드·키보드.
   cfg = { npcs:[{id,who,x,y}], spots:[{id,text,o:{x,y,top,door,act}}], pos, decor(g,0,0) — 장소 그림, 켤 때 한 번 그린다 } */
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

/* ----- 그림 만들기: 켤 때 한 번 캔버스에 그려 Phaser 텍스처로 쓴다 ----- */
const stage = $('stage'), C = PX.C, { r, box, disc } = PX;
$('c').style.display = 'none';
let sc = 2, cam = { x: 0, y: 0 }, game = null, scene = null;
const dpr = () => window.devicePixelRatio || 1, css = v => v * sc / dpr();
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
const rnd = (i, j, n) => ((i * 73 + j * 151 + i * j * 17) % n + n) % n;

function ground(g) {
  map.forEach((row, j) => row.forEach((c, i) => {
    const x = i * T, y = j * T;
    r(g, x, y, T, T, ['#3f6a32', '#437036', '#47753a'][rnd(i, j, 3)]);
    for (let k = 0; k < 5; k++) r(g, x + rnd(i + k, j, 15), y + rnd(j + k, i, 13), 1, 3, k % 2 ? '#5d8f45' : '#356029');
    if (c === '.' && rnd(i, j, 11) === 3) { const fx = x + 3 + rnd(i, j, 9), fy = y + 3 + rnd(j, i, 9); r(g, fx, fy, 2, 2, rnd(i, j, 2) ? '#f2e27a' : '#e9a0b8'); r(g, fx, fy + 2, 1, 2, '#2f5a2a'); }
    if (c === ',') {
      r(g, x, y, T, T, '#a98a5c'); for (let k = 0; k < 7; k++) r(g, x + rnd(i + k, j + k, 14), y + rnd(j + 2 * k, i, 14), 2, 1, k % 2 ? '#8c7048' : '#bfa072');
      const grass = (a, b) => !',b'.includes(map[b]?.[a] ?? ',');
      for (let k = 0; k < T; k += 2) { if (grass(i, j - 1)) r(g, x + k, y, 2, 1 + rnd(k, i, 3), '#437036'); if (grass(i, j + 1)) { const h = 1 + rnd(k, j, 3); r(g, x + k, y + T - h, 2, h, '#437036'); } if (grass(i - 1, j)) r(g, x, y + k, 1 + rnd(k, j, 3), 2, '#437036'); if (grass(i + 1, j)) { const w = 1 + rnd(k, i, 3); r(g, x + T - w, y + k, w, 2, '#437036'); } }
    }
    if (c === 'f') { r(g, x, y, T, T, '#6a4a2c'); for (let k = 1; k < T; k += 5) r(g, x, y + k + 3, T, 2, '#553a22'); }
    if (c === 'b') { r(g, x, y, T, T, C.wood); for (let k = 0; k < T; k += 4) r(g, x + k, y, 1, T, C.woodD); r(g, x, y, T, 2, C.woodD); r(g, x, y + T - 2, T, 2, C.beam); }
  }));
}
const water = f => canvas(T, T, g => { r(g, 0, 0, T, T, '#3a7896'); r(g, 0, 0, T, T, 'rgba(20,40,70,.12)'); [[1, 3, 5], [8, 7, 6], [3, 12, 4]].forEach(([x, y, w], k) => { const o = (x + f * (k + 2)) % T; r(g, o, y, w, 1, '#8fd0e6'); r(g, o - T, y, w, 1, '#8fd0e6'); }); });
const treeArt = canvas(24, 30, g => { r(g, 10, 20, 4, 9, C.woodD); disc(g, 12, 12, 11, C.k); disc(g, 12, 12, 10, '#2f5a2a'); disc(g, 10, 10, 7, '#3d6e33'); disc(g, 8, 8, 3, '#5a8c42'); [[15, 15], [7, 16], [17, 9]].forEach(([x, y]) => r(g, x, y, 2, 2, '#4a7d38')); });
const houseArt = h => canvas(h.w * T + 4, h.h * T + 8, g => {
  const x = 2, y = 8, w = h.w * T, hh = h.h * T, wall = y + hh / 2;
  r(g, x + w - 14, y - 7, 7, 12, C.stoneD); r(g, x + w - 15, y - 8, 9, 3, C.stone);
  box(g, x + 1, wall, w - 2, hh / 2 - 1, '#8a6a48'); for (let k = 4; k < hh / 2; k += 6) r(g, x + 1, wall + k, w - 2, 1, '#775839');
  for (let k = 0; k < hh / 2 + 4; k++) { const inset = Math.max(0, 8 - k); r(g, x + inset - 1, y + k, w - inset * 2 + 2, 1, k % 6 === 5 ? C.beam : h.roof); if (k % 6 === 2) for (let a = inset + 3; a < w - inset - 3; a += 7) r(g, x + a + (k % 12 ? 3 : 0), y + k, 1, 3, 'rgba(0,0,0,.28)'); }
  r(g, x, y, w, 1, 'rgba(255,255,255,.18)'); r(g, x, wall + 4, w, 2, C.k); r(g, x + 1, wall + 6, w - 2, 2, 'rgba(0,0,0,.25)');
  box(g, x + w / 2 - 6, y + hh - 14, 12, 13, C.woodD); r(g, x + w / 2, y + hh - 14, 1, 13, C.beam); r(g, x + w / 2 + 2, y + hh - 8, 2, 2, C.flame);
  [x + 8, x + w - 15].forEach(a => { box(g, a, y + hh - 14, 7, 6, C.flame); r(g, a + 3, y + hh - 14, 1, 6, C.woodD); r(g, a, y + hh - 11, 7, 1, C.woodD); r(g, a - 1, y + hh - 7, 9, 2, C.wood); });
});
const tankArt = canvas(34, 34, g => { disc(g, 17, 27, 13, '#6f6a55'); box(g, 4, 3, 26, 22, C.iron); r(g, 6, 5, 22, 5, C.water); r(g, 6, 5, 22, 1, C.glass); for (let k = 13; k < 23; k += 5) r(g, 4, k, 26, 1, C.k); r(g, 7, 4, 2, 20, 'rgba(255,255,255,.18)'); r(g, 8, 25, 3, 8, C.woodD); r(g, 23, 25, 3, 8, C.woodD); });
const wellArt = canvas(18, 22, g => { r(g, 3, 5, 2, 12, C.woodD); r(g, 13, 5, 2, 12, C.woodD); for (let k = 0; k < 5; k++) r(g, 5 - k, 1 + k, 8 + k * 2, 1, k === 4 ? C.beam : C.wood); box(g, 3, 13, 12, 7, C.stone); r(g, 5, 14, 8, 2, C.water); r(g, 3, 17, 12, 1, C.stoneD); r(g, 7, 18, 1, 2, C.stoneD); });
const cropArt = canvas(T, T, g => { [[3, 6], [10, 4], [6, 11], [12, 12]].forEach(([x, y]) => { r(g, x, y, 1, 5, '#7a9a3a'); r(g, x - 1, y - 2, 3, 3, C.grain); r(g, x, y - 3, 1, 1, '#ffe08a'); }); });
/* 사람: 방향 4 × 동작 3 (서기, 왼발, 오른발). 그림 18×22, 발이 아래 */
const LOOK = { 해온: ['#c9c4b8', '#4f6478'], 도윤: ['#2e2018', '#7a4a34'], 진: ['#1c140e', '#3f6f8a'], 단비: ['#5a3a20', '#9a8a3a'], 미르: ['#4a2e1c', '#4f7a5c'], 나: ['#3a2414', '#8a4a5a'] };
const DIR4 = ['down', 'up', 'left', 'right'];
const personArt = (who, dir, step) => canvas(18, 22, g => {
  const p = LOOK[who], x = 1, y = 5, b = step ? -1 : 0;
  box(g, x + 4, y + 6 + b, 8, 7, p[1]); r(g, x + 10, y + 7 + b, 2, 6, 'rgba(0,0,0,.22)');
  const armL = step === 1 ? 2 : 0, armR = step === 2 ? 2 : 0;
  if (dir === 'down' || dir === 'up') { r(g, x + 2, y + 7 + armL + b, 2, 4, p[1]); r(g, x + 2, y + 11 + armL + b, 2, 1, C.skin); r(g, x + 12, y + 7 + armR + b, 2, 4, p[1]); r(g, x + 12, y + 11 + armR + b, 2, 1, C.skin); }
  r(g, x + 4 - (step === 1 ? 1 : 0), y + 13 + b, 3, step === 2 ? 2 : 3, C.k); r(g, x + 9 + (step === 2 ? 1 : 0), y + 13 + b, 3, step === 1 ? 2 : 3, C.k);
  box(g, x + 4, y - 3 + b, 8, 8, C.skin); r(g, x + 4, y - 3 + b, 8, 3, p[0]); r(g, x + 5, y - 4 + b, 6, 1, p[0]);
  if (dir === 'up') r(g, x + 4, y - 3 + b, 8, 7, p[0]);
  else if (dir === 'left') { r(g, x + 9, y - 3 + b, 3, 6, p[0]); r(g, x + 5, y + 1 + b, 2, 2, C.k); }
  else if (dir === 'right') { r(g, x + 4, y - 3 + b, 3, 6, p[0]); r(g, x + 9, y + 1 + b, 2, 2, C.k); }
  else { r(g, x + 5, y + 1 + b, 2, 2, C.k); r(g, x + 9, y + 1 + b, 2, 2, C.k); }
});
const soft = (size, rgb) => canvas(size, size, g => { const h = size / 2, gr = g.createRadialGradient(h, h, 0, h, h, h); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.45, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, size, size); });

/* ----- 낮과 밤: 6분에 하루. 늦은 오후에서 시작한다 ----- */
const DAY = 360000, KEYS = [[0, 0xffffff, 0], [.28, 0xffffff, 0], [.42, 0xffc58f, .25], [.55, 0x6b7cc0, 1], [.78, 0x6b7cc0, 1], [.9, 0xf2c4b4, .25], [1, 0xffffff, 0]];
function sky(t) {
  const p = (t / DAY + .3) % 1, k = KEYS.findIndex(a => a[0] >= p), a = KEYS[k - 1] || KEYS[0], b = KEYS[k] || KEYS[0], f = b[0] === a[0] ? 0 : (p - a[0]) / (b[0] - a[0]);
  const ch = s => Math.round(((a[1] >> s) & 255) * (1 - f) + ((b[1] >> s) & 255) * f);
  return { color: (ch(16) << 16) | (ch(8) << 8) | ch(0), night: a[2] + (b[2] - a[2]) * f };
}

/* ----- Phaser 장면 ----- */
const P = window.Phaser, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let waters = [], trees = [], crops = [], glows = [], flies = [], clouds = [], smoke = [], leaves = [], shade, hero, heroShadow, npcs = [];
function create() {
  scene = this;
  const tex = (key, c) => scene.textures.addCanvas(key, c);
  tex('ground', canvas(MW * T, MH * T, ground)); [0, 1, 2, 3].forEach(f => tex('water' + f, water(f)));
  tex('tree', treeArt); tex('tank', tankArt); tex('well', wellArt); tex('crop', cropArt); HOUSES.forEach((h, i) => tex('house' + i, houseArt(h)));
  Object.keys(LOOK).forEach(who => DIR4.forEach(d => [0, 1, 2].forEach(f => tex(`p_${who}_${d}_${f}`, personArt(who, d, f)))));
  tex('glow', soft(64, '255,196,110')); tex('fly', soft(8, '214,255,140')); tex('puff', soft(16, '220,220,215')); tex('cloud', soft(128, '10,18,30')); tex('shadow', soft(20, '0,0,0'));
  tex('leaf', canvas(3, 2, g => { r(g, 0, 0, 2, 2, '#c99a4a'); r(g, 2, 1, 1, 1, '#a86a30'); }));
  const img = (x, y, key, depth, ox = 0, oy = 0) => scene.add.image(x, y, key).setOrigin(ox, oy).setDepth(depth);
  img(0, 0, 'ground', 0);
  map.forEach((row, j) => row.forEach((c, i) => {
    if (c === 'w') waters.push({ s: img(i * T, j * T, 'water0', 1), p: j });
    if (c === 't') { img(i * T + 8, j * T + 15, 'shadow', 2, .5, .5).setAlpha(.55).setScale(1.3, .6); trees.push({ s: img(i * T + 8, j * T + 16, 'tree', j * T + 16, .5, 1), p: i * 1.7 + j }); }
    if (c === 'f') crops.push({ s: img(i * T + 8, j * T + 16, 'crop', j * T + 8, .5, 1), p: i * .8 + j * .5 });
  }));
  HOUSES.forEach((h, i) => {
    img(h.x * T - 2, h.y * T - 8, 'house' + i, (h.y + h.h) * T - 1);
    [8 + 3, h.w * T - 12].forEach(dx => glows.push(img(h.x * T + dx, (h.y + h.h) * T - 11, 'glow', 10001, .5, .5).setBlendMode(P.BlendModes.ADD).setScale(.75)));
    if (i % 2 === 0) for (let k = 0; k < 3; k++) smoke.push({ s: img(0, 0, 'puff', 9000, .5, .5), x: h.x * T + h.w * T - 10, y: h.y * T - 6, p: k / 3 + i * .13 });
  });
  if (cfg.decor) { tex('decor', canvas(MW * T, MH * T, g => cfg.decor(g, 0, 0, 0))); img(0, 0, 'decor', 5); }
  img(9 * T - 1, 2 * T - 1, 'tank', 4 * T);
  WELLS.forEach(w => { img(w.x * T - 1, w.y * T - 6, 'well', (w.y + 1) * T); glows.push(img(w.x * T + 8, w.y * T + 4, 'glow', 10001, .5, .5).setBlendMode(P.BlendModes.ADD).setScale(1.1)); });
  const actor = (x, y, who) => ({ shadow: img(x + 8, y + 15, 'shadow', 3, .5, .5).setScale(.8, .45).setAlpha(.6), s: img(x + 8, y + 16, `p_${who}_down_0`, y + 16, .5, 1), who, x, y });
  npcs = cfg.npcs.map((n, i) => ({ ...actor(n.x * T, n.y * T, n.who), p: i * 2.1 }));
  const h = actor(me.px, me.py, '나'); hero = h.s; heroShadow = h.shadow;
  for (let k = 0; k < 4; k++) clouds.push({ s: img(0, 0, 'cloud', 9500, .5, .5).setScale(2 + k % 2, 1.1 + (k % 3) * .3).setAlpha(.2), x: k * 150, y: 40 + (k * 97) % (MH * T), v: 5 + k });
  for (let k = 0; k < 14; k++) leaves.push({ s: img(0, 0, 'leaf', 9600), x: (k * 131) % (MW * T), y: (k * 89) % (MH * T), p: k });
  shade = scene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(10000).setBlendMode(P.BlendModes.MULTIPLY);
  for (let k = 0; k < 40; k++) flies.push({ s: img(0, 0, 'fly', 10002, .5, .5).setBlendMode(P.BlendModes.ADD), x: (k * 167 + 40) % (MW * T), y: (k * 113 + 30) % (MH * T), p: k * .9 });
  scene.cameras.main.setRoundPixels(true);
  resize();
}
function render(t) {
  const bw = scene.scale.width, bh = scene.scale.height, W = MW * T, H = MH * T;
  const clamp = (v, view, full) => full <= view ? Math.floor((full - view) / 2) : Math.round(Math.max(0, Math.min(full - view, v)));
  cam.x = clamp(me.px + 8 - bw / 2, bw, W); cam.y = clamp(me.py + 8 - bh / 2, bh, H);
  scene.cameras.main.setScroll(cam.x, cam.y);
  const a = still ? 0 : t, { color, night } = sky(t);
  shade.setSize(bw, bh).setFillStyle(color);
  waters.forEach(w => w.s.setTexture('water' + (Math.floor(a / 280 + w.p) % 4)));
  trees.forEach(o => o.s.setAngle(Math.sin(a / 900 + o.p) * 2));
  crops.forEach(o => o.s.setAngle(Math.sin(a / 600 + o.p) * 6));
  npcs.forEach(n => {
    const dx = me.px - n.x, dy = me.py - n.y, dir = Math.abs(dx) + Math.abs(dy) <= 3 * T ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down') : ['down', 'down', 'left', 'down', 'down', 'right'][Math.floor(a / 1700 + n.p) % 6];
    n.s.setTexture(`p_${n.who}_${dir}_0`).setScale(1, 1 + Math.max(0, Math.sin(a / 500 + n.p)) * .05);
  });
  const step = me.route.length ? [1, 0, 2, 0][Math.floor(me.walked / 5) % 4] : 0, hx = Math.round(me.px) + 8, hy = Math.round(me.py) + 16;
  hero.setTexture(`p_나_${me.dir}_${step}`).setPosition(hx, hy).setDepth(hy); heroShadow.setPosition(hx, hy - 1);
  smoke.forEach(o => { const f = (a / 4200 + o.p) % 1; o.s.setPosition(o.x + Math.sin(f * 5 + o.p * 9) * 3 + f * 8, o.y - f * 22).setScale(.35 + f * .6).setAlpha(.5 * (1 - f)); });
  clouds.forEach(o => o.s.setPosition((o.x + a / 1000 * o.v) % (W + 300) - 150, o.y));
  leaves.forEach(o => o.s.setPosition((o.x + a / 90 + Math.sin(a / 700 + o.p) * 8) % W, (o.y + a / 140) % H).setVisible(night < .6));
  glows.forEach((g, i) => g.setAlpha(night * (.8 + .2 * Math.sin(a / 230 + i * 3))));
  flies.forEach(o => o.s.setPosition(o.x + Math.sin(a / 1300 + o.p) * 14, o.y + Math.cos(a / 1700 + o.p * 2) * 10).setAlpha(Math.max(0, night - .4) * 1.4 * (.5 + .5 * Math.sin(a / 300 + o.p * 5))));
  minimap(t);
  const cw = stage.clientWidth, chh = stage.clientHeight;
  spots.forEach(s => {
    const x = css(s.o.x * T + 8 - cam.x), y = css((s.o.door ? s.o.y * T - 14 : (s.o.top ?? s.o.y) * T - 7) - cam.y), under = !pad.hidden && y > chh - 165 && (x < 200 || x > cw - 125), // 패드에 가리는 이름표는 숨긴다
      on = x > 0 && x < cw && y > 40 && y < chh && !under;
    s.b.hidden = !on; if (on) { s.b.style.left = x + 'px'; s.b.style.top = y + 'px'; }
  });
}
function size() {
  const W = stage.clientWidth * dpr(), H = stage.clientHeight * dpr();
  sc = Math.max(1, Math.floor(Math.min(W, H) / (11 * T)));
  return [Math.ceil(W / sc) || 176, Math.ceil(H / sc) || 176];
}
function resize() {
  if (!scene || !stage.clientWidth || !stage.clientHeight) return; // 켜지기 전에는 건드리지 않는다
  const [w, h] = size(); game.scale.resize(w, h);
  const s = game.canvas.style; s.width = css(w) + 'px'; s.height = css(h) + 'px'; s.position = 'absolute'; s.left = '0'; s.top = '0'; s.imageRendering = 'pixelated';
}
new ResizeObserver(resize).observe(stage);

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
function tap(e) {
  const b = game.canvas.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) * dpr() / sc + cam.x) / T), y = Math.floor(((e.clientY - b.top) * dpr() / sc + cam.y) / T);
  const hit = spots.find(s => s.o.x === x && (s.o.door ? y === s.o.y - 1 : s.o.y === y || s.o.y === y + 1));
  if (hit) return visit(hit.o);
  if (!solid(x, y)) goTo([[x, y]]);
}
function update(t, delta) {
  const dt = Math.min(0.05, delta / 1000);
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
}
const spots = cfg.spots;
spots.forEach(s => { const b = document.createElement('button'); b.dataset.spot = s.id; b.onclick = () => visit(s.o); $('spots').appendChild(b); s.b = b; });
if (solid(me.x, me.y)) { me.x = 10; me.y = 8; me.px = 160; me.py = 128; }
return { me, solid, path, stepsTo, around, visit, spots, HOUSES, HOMES, WELLS, door,
  start: () => {
    const [w, h] = size();
    game = new P.Game({ type: P.AUTO, parent: stage, width: w, height: h, pixelArt: true, banner: false, backgroundColor: '#14210f',
      input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true }, scale: { mode: P.Scale.NONE }, scene: { create, update } });
    game.events.once('ready', () => { game.canvas.setAttribute('role', 'img'); game.canvas.setAttribute('aria-label', '위에서 본 마을 지도'); game.canvas.addEventListener('pointerdown', tap); stage.prepend(game.canvas); });
  }, stopKeys: () => keys.clear() };
};

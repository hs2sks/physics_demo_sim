/* 첫 화면의 전체 지도: 진행할수록 밤에서 새벽으로 밝아지고, 안개가 걷히며 길과 장소가 드러난다 */
window.WorldMap = (() => {
const PX = window.PX, C = PX.C, { r, box, disc } = PX, W = 192, H = 112;
/* 장마다 (푼 자물쇠 수 + 마무리 1). 끝낸 장은 모두 센다 */
const CHAPTERS = [{ id: 'ch00', n: 4, end: 'end' }, { id: 'ch01', n: 5, end: 'c1.end' }, { id: 'ch02', n: 5, end: 'c2.end' }];
const TOTAL = CHAPTERS.reduce((a, c) => a + c.n + 1, 0); // 17: 밤 → 새벽
/* 새벽 뒤의 '낮' 단계. 장을 더해도 새벽까지의 밝기는 그대로 두고 여기에 이어 붙인다 */
const DAY = [{ id: 'ch03', n: 5, end: 'c3.end' }];
const DAY_TOTAL = DAY.reduce((a, c) => a + c.n + 1, 0); // 6
function progress(d) {
  if (!d) return { steps: 0, day: 0, done: [false, false, false, false] };
  const count = list => list.reduce((a, c) => a + (d.flags[c.end] ? c.n + 1 : Math.min(c.n, Object.keys(d.solved).filter(k => k.startsWith(c.id + '.') && d.solved[k]).length)), 0);
  return { steps: Math.min(count(CHAPTERS), TOTAL), day: count(DAY), done: [...CHAPTERS, ...DAY].map(c => !!d.flags[c.end]) };
}
/* 장소: at = 지도 위치, ch = 처음 가는 장 */
const PLACES = [
  { name: '솔재', at: [88, 62], ch: 0 }, { name: '갯마을', at: [30, 82], ch: 4 }, { name: '고원마을', at: [150, 34], ch: 5 },
  { name: '유리별', at: [160, 90], ch: 6 }, { name: '은빛시', at: [94, 98], ch: 7 }, { name: '풀빛시', at: [34, 30], ch: 10 }
];
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
function land(g, s) { // s = steps
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const sea = x + Math.sin(y / 9) * 6 < 20 + Math.max(0, y - 50) * 0.35, sand = x > 122 && y > 66 - (x - 122) * 0.25, high = x > 118 && y < 52;
    const k = hash(x, y) % 7, green = Math.hypot(x - 88, y - 62) < 10 + s * 1.2; // 장을 풀수록 솔재 둘레가 푸르게 돌아온다
    r(g, x, y, 2, 2, sea ? (k ? '#2f5f7c' : '#3d7391') : sand ? (k ? '#b79a62' : '#c6aa72') : high ? (k ? '#7a705c' : '#877c66') : green ? (k > 1 ? '#3f6a32' : '#4a7a38') : (k ? '#5c5a3a' : '#66633f'));
    if (green && !sea && !sand && !high && hash(x + 1, y) % 41 === 0 && s >= 6) r(g, x, y, 1, 1, k % 2 ? '#f2e27a' : '#e9a0b8');
  }
  [[60, 40], [72, 36], [106, 44], [116, 56], [60, 66], [112, 72], [70, 76], [48, 50]].forEach(([x, y]) => { for (let k = 0; k < 7; k++) r(g, x - k, y - 6 + k, 1 + k * 2, 1, k < 2 ? '#c9c4b8' : '#4a4538'); });
}
const roofs = (g, x, y) => [[-9, 0], [2, -3], [5, 5]].forEach(([dx, dy]) => { r(g, x + dx + 1, y + dy - 3, 5, 1, C.beam); r(g, x + dx, y + dy - 2, 7, 2, '#8a4a34'); box(g, x + dx + 1, y + dy, 5, 4, C.woodD); });
function place(g, i, [x, y], s, t) {
  if (i === 0) { roofs(g, x, y); [[-5, 1], [7, 6]].forEach(([dx, dy], k) => r(g, x + dx, y + dy, 2, 2, s > k * 4 ? C.flame : C.beam)); if (s >= 6) r(g, x - 16, y - 12, 3, 30, '#5fa4c4'); }
  if (i === 1) { box(g, x - 8, y - 2, 6, 5, C.woodD); r(g, x - 9, y - 4, 8, 2, C.wood); r(g, x + 1, y + 4, 12, 3, C.wood); r(g, x + 6, y - 6, 1, 10, C.woodD); r(g, x + 7, y - 5, 4, 5, C.paper); }
  if (i === 2) { roofs(g, x, y); r(g, x + 12, y - 14, 1, 18, C.iron); const a = t / 500; for (let k = 0; k < 3; k++) PX.line(g, x + 12, y - 14, Math.round(x + 12 + Math.cos(a + k * 2.09) * 7), Math.round(y - 14 + Math.sin(a + k * 2.09) * 7), C.white); }
  if (i === 3) { for (let k = 0; k <= 10; k++) { const w = Math.round(Math.sqrt(100 - k * k) * 1.2); r(g, x - w, y + 4 - k, w * 2 + 1, 1, k % 3 ? '#7fb8c8' : C.glass); } r(g, x - 12, y + 5, 25, 2, C.iron); r(g, x - 4, y - 3, 3, 3, C.white); }
  if (i === 4) { [[-12, 10], [-5, 16], [2, 8], [8, 13]].forEach(([dx, h]) => { box(g, x + dx, y + 6 - h, 5, h, '#6c6a72'); for (let k = 2; k < h - 1; k += 4) r(g, x + dx + 1, y + 6 - h + k, 3, 1, '#a8d4e0'); }); }
  if (i === 5) { [[-10, 12], [0, 17], [8, 10]].forEach(([dx, h]) => box(g, x + dx, y + 6 - h, 6, h, '#77706a')); [[-9, -4], [-2, 2], [4, -9], [10, 0], [-13, 4], [2, 6]].forEach(([dx, dy]) => { disc(g, x + dx, y + dy, 4, '#2f5a2a'); disc(g, x + dx - 1, y + dy - 1, 2, '#5a8c42'); }); }
}
/* 안개: 드러난 장소 둘레만 걷는다 (2px 디더) */
function fog(g, lit) {
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const d = Math.min(...lit.map(([px, py, rad]) => Math.hypot(x - px, (y - py) * 1.15) - rad));
    if (d > 8) r(g, x, y, 2, 2, 'rgba(8,8,16,.86)'); else if (d > 0) r(g, x, y, 2, 2, (x + y) % 4 ? 'rgba(8,8,16,.78)' : 'rgba(8,8,16,.45)');
  }
}
function draw(g, s, done, t, day = 0) {
  const coast = done[3], lit = [[...PLACES[0].at, 16 + s * 0.75]];
  if (coast) lit.push([...PLACES[1].at, 20], [58, 74, 9]); // 갯마을과 그리로 가는 길
  land(g, s + day); PLACES.forEach((p, i) => place(g, i, p.at, s, t));
  if (coast) for (let k = 1; k < 14; k++) r(g, Math.round(78 - k * 3), Math.round(66 + k * 1.15 + Math.sin(k) * 1.5), 2, 1, '#e8dcc0');
  fog(g, lit);
  /* 하늘빛: 밤 → 새벽. 뒤의 장을 위해 낮은 남겨 둔다 */
  const k = s / TOTAL;
  r(g, 0, 0, W, H, `rgba(16,22,58,${(0.52 * (1 - k)).toFixed(3)})`);
  if (k > 0.3) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(255,170,100,${(0.3 * (k - 0.3)).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  if (day) r(g, 0, 0, W, H, `rgba(255,240,200,${(0.16 * day / DAY_TOTAL).toFixed(3)})`); // 낮
  for (let i = 0; i < 30 * (1 - k); i++) r(g, (i * 67 + 11) % W, (i * 31) % 34, 1, 1, i % 4 ? '#8a94b8' : C.white);
  if (done[2]) disc(g, 180, 12, 6, '#ffd36a'); else { disc(g, 178, 13, 6, C.paper); disc(g, 175, 11, 5, '#10163a'); }
  place(g, 0, PLACES[0].at, s, t); // 창의 불빛은 어둠에 묻히지 않게 다시
  [[101, 66, '#c9c4b8', '#4f6478'], [108, 68, '#3a2414', '#8a4a5a']].forEach(([x, y, hair, robe], i) => { const b = Math.floor(t / 700 + i * 0.5) % 2; box(g, x, y + 4, 4, 4, robe); box(g, x, y + b, 4, 3, C.skin); r(g, x, y + b, 4, 1, hair); });
}
/* canvas 와 이름표를 붙인 상자 el 에 그린다. from → to 로 서서히 밝아진다 */
let raf = 0;
function show(el, d, fromSteps) {
  const { steps, done, day } = progress(d), cv = el.querySelector('canvas'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cv.width = W; cv.height = H; cancelAnimationFrame(raf);
  el.querySelectorAll('.pl').forEach(n => n.remove());
  PLACES.forEach((p, i) => {
    const known = i === 0 || (i === 1 && done[3]), n = document.createElement('span');
    n.className = 'pl' + (known ? '' : ' unknown'); n.textContent = known ? p.name : '?';
    n.style.left = p.at[0] / W * 100 + '%'; n.style.top = Math.min(p.at[1] + 9, H - 10) / H * 100 + '%'; el.appendChild(n);
  });
  cv.setAttribute('aria-label', `전체 지도. 진행 ${steps}/${TOTAL}. 드러난 곳: 솔재${done[3] ? ', 갯마을' : ''}`);
  const start = performance.now(); let last = 0;
  const loop = now => {
    const k = still ? 1 : Math.min(1, (now - start) / 1800);
    if (now - last > 120 || k < 1) { last = now; draw(g, fromSteps + (steps - fromSteps) * k, done, still ? 0 : now, day); }
    if (!still) raf = requestAnimationFrame(loop);
  };
  draw(g, still ? steps : fromSteps, done, 0, day); if (!still) raf = requestAnimationFrame(loop);
  return steps;
}
return { show, progress, TOTAL, DAY_TOTAL, PLACES };
})();

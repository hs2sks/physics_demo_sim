/* 1장 「물」: 16px 타일 마을, 눌러서 걷기(길찾기)·방향키, 조사·자물쇠·우물 회의 */
(() => {
const PX = window.PX, S = window.Story, $ = id => document.getElementById(id), T = 16, MW = 32, MH = 24, esc = S.esc;
const first = S.read(S.AUTO);
if (!first.ok || S.chapterOf(first.data) !== 'ch01') { location.replace('index.html'); return; }
let G = first.data; G.chapter = 'ch01';
G.pos = G.pos || {}; G.cards1 = G.cards1 || [];
const save = () => S.put(S.AUTO, G);
const has = id => !!G.solved['ch01.' + id], flag = id => !!G.flags['c1.' + id], setFlag = id => { G.flags['c1.' + id] = true; };
const note = (id, text) => { if (G.notes['c1.' + id] !== text) { G.notes['c1.' + id] = text; save(); } };
addEventListener('pagehide', () => { if (!G._drop) { G.pos.ch01 = [me.x, me.y]; save(); } });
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
const wellName = id => WELLS.find(w => w.id === id).name;
const NPCS = [
  { id: 'haeon', who: '해온', x: 13, y: 7 },
  { id: 'mir', who: '미르', x: 23, y: 6 },
  { id: 'doyun', who: '도윤', x: 16, y: 9 }
];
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
const at = Array.isArray(G.pos.ch01) ? G.pos.ch01 : [10, 8];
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
/* ===== 조사와 자물쇠 ===== */
const surveyed = () => HOMES.filter(h => flag(h.home.id)).length;
function survey(h) {
  const m = h.home;
  if (flag(m.id)) return S.talk([['해설', `${m.name}: ${wellName(m.w)} · ${m.n}명 · 환자 ${m.s}명. 노트에 적어 두었다.`]]);
  const d = WELLS.map(w => [w, stepsTo(door(h), w)]), best = Math.min(...d.map(x => x[1]));
  S.modal('🚪 ' + m.name, `<div class="clue">“우리 골목엔 <b>${m.n}명</b>이 살아. 그중 <b>${m.s}명</b>이 배앓이를 해. 물은 <b>걸어서 가장 가까운</b> 우물에서 길어.”</div><p>문 앞에서 우물까지 걸음을 세어 보았다. 이 골목은 어느 우물을 쓸까?</p><div class="cards">${d.map(([w, n]) => `<button data-act="w" data-w="${w.id}">${w.name} · ${n}걸음</button>`).join('')}</div><div class="react" id="react"></div>`, {
    w: b => {
      const picked = d.find(x => x[0].id === b.dataset.w);
      if (picked[1] !== best) { $('react').textContent = '걸음 수를 다시 비교해 보자.'; SFX.play('wrong'); return; }
      setFlag(m.id); note(m.id, `${m.name}: ${wellName(m.w)} · ${m.n}명 · 환자 ${m.s}명`); save(); S.close(); SFX.play('item'); refresh();
      S.toast(`노트에 적었습니다. (${surveyed()}/${HOMES.length})`);
      if (surveyed() === HOMES.length) S.talk([['해설', '일곱 골목을 모두 돌았다. 기록관 앞의 해온에게 가 보자.']]);
    }
  });
}
const table = () => WELLS.map(w => { const l = HOMES.filter(h => h.home.w === w.id); return `${w.name}: 쓰는 사람 ${l.reduce((a, h) => a + h.home.n, 0)}명 · 환자 ${l.reduce((a, h) => a + h.home.s, 0)}명`; }).join('\n');

const LOCKS = {
  lock1: { name: '자물쇠 1 · 누가 어느 물을', ans: ['36'], unit: '명', q: '마루에서 배앓이를 하는 사람은 모두 <b>몇 명</b>인가?',
    wrong: { 320: '그건 마을 사람 전체야. 아픈 사람만 세자.', 18: '한 우물만 셌군. 일곱 골목을 모두 더하게.' },
    hints: [['해온', '골목을 빠짐없이 적었는가. 노트를 펴 보게.'], ['서린의일지', '우물별로 묶어 적으면 빠뜨리지 않는다.'], ['해온', '광장 7+6+5, 동쪽 3+1, 아랫마을 8+6.']],
    echo: '36명. 세는 건 내가 잘해.',
    done: [['해설', '우물별 표가 노트에 정리되었다.'], ['도윤', '광장 우물 환자가 18명으로 제일 많군! 당장 그 우물을 막자.'], ['해온', '잠깐. 18명은 몇 명 가운데 18명인가?']] },
  lock2: { name: '자물쇠 2 · 가장 많은 곳이 범인일까', ans: ['15.6'], unit: '명', q: '우물마다 <b>쓰는 사람 100명당 환자 수</b>를 구하자. 가장 큰 값은? (소수 첫째 자리)',
    wrong: { 12: '광장의 값이야. 다른 두 우물도 나눠 보게.', 5: '동쪽의 값이야. 다른 우물도 보게.', 18: '18은 환자 수야. 쓰는 사람 수로 나눠야 해.', 14: '14는 환자 수야. 90명 가운데 14명이면?', 15: '소수 첫째 자리까지 말해 보게.', 16: '소수 첫째 자리까지 말해 보게.' },
    hints: [['해온', '18명은 150명 가운데, 14명은 90명 가운데일세. 그대로 견줄 수 있을까?'], ['서린의일지', '100명당 환자 = 환자 ÷ 쓰는 사람 × 100.'], ['해온', '14 ÷ 90 × 100 을 셈해 보게.']],
    echo: '환자가 18명인 광장 우물이 범인이야. 18이 14보다 크잖아.',
    done: [['해설', '광장 12, 동쪽 5, 아랫마을 15.6. 범인 후보는 환자 수가 가장 많은 곳이 아니었다.'], ['미르', '아랫마을 우물 바로 위가 거름을 준 밭이야.'], ['해온', '그 우물을 쉬게 하면 90명은 어디서 마시나. 광장 우물의 물살을 재 보게.']] },
  lock3: { name: '자물쇠 3 · 우물을 막으면', ans: ['10.8'], unit: '분', q: '아랫마을 <b>90명</b>의 하루 마실 물(한 사람 <b>3 L</b>)을 광장 우물에서 더 긷는 데 <b>몇 분</b>이 걸리나?',
    wrong: { 270: '그건 필요한 물의 양(L)이야.', 25: '그건 1분에 받는 양(L)이야.', 24: '24초는 10 L를 받는 시간이야.', 108: '1분에 몇 L인지부터 다시 보자. 60초에 맞췄나?' },
    hints: [['해온', '1분에 몇 L가 나오는가부터.'], ['서린의일지', '진자 1번 왕복 = 2초. 1분에 받는 양 = 10 L ÷ 걸린 초 × 60. 시간 = 필요한 양 ÷ 1분에 받는 양.'], ['해온', '10 ÷ 24 × 60 = 25 L. 필요한 물은 90 × 3 L.']],
    echo: '270 ÷ 25 = 10.8. 25가 맞는지는 네가 쟀잖아.',
    done: [['해설', '하루 10.8분이면 된다. 아랫마을 우물을 쉬게 할 수 있다.'], ['미르', '하지만 앓는 사람이 날마다 그 길을 지고 다니긴 힘들어.'], ['도윤', '언덕 위에 옛 물탱크가 있네. 관만 이으면 아랫마을까지 물이 갈까?'], ['해온', '닿는지부터 알아야지. 올라가서 높이를 재게.']] }  ,
  tank: { name: '자물쇠 4 · 높은 물탱크', ans: ['117.6', '118', '120'], unit: 'kPa', q: '아랫마을 꼭지를 잠갔을 때, 물탱크의 물이 꼭지를 미는 <b>압력은 몇 kPa</b>인가?',
    wrong: { 12: '12는 높이(m)야. 1 m마다 압력이 얼마씩 커졌지?', 11: '11 m는 탱크 바닥까지야. 물은 어디까지 차 있지?', 107.8: '탱크 바닥까지만 쟀군. 물 표면까지를 봐야 해.', 108: '탱크 바닥까지만 쟀군. 물 표면까지를 봐야 해.', 110: '탱크 바닥까지만 쟀군. 물 표면까지를 봐야 해.', 588: '60 m는 관의 길이야. 관 실험에서 긴 관은 어땠지?', 9.8: '그건 1 m일 때의 값이야.' },
    hints: [['해온', '관 실험을 다시 보게. 무엇을 바꿨을 때만 압력계가 달라졌나?'], ['서린의일지', '압력은 물 표면에서 꼭지까지의 높이 차를 따른다. 1 m마다 약 9.8 kPa.'], ['해온', '비탈 11 m에 물 깊이 1 m를 더하게. 그다음 9.8을 곱하지.']],
    echo: '탱크 너비가 3 m나 되잖아! 물이 많을수록 세게 밀지. 관도 60 m나 되니 더 세고.',
    done: [] }
};
const BOIL = [['settle', '가라앉히거나 천에 거르기'], ['boil', '팔팔 끓여 1분 이상'], ['store', '뚜껑 있는 깨끗한 그릇에 담기'], ['look', '맑아 보이면 바로 마시기']];
const L4 = { name: '자물쇠 5 · 맑으면 안전할까', hints: [['해온', '눈에 보이는 것만 없으면 안전한가?'], ['서린의일지', '거르기는 흙을 덜 뿐이다. 눈에 안 보이는 것은 끓여서 없앤다.'], ['해온', '거르고, 끓이고, 더러워지지 않게 담게.']], echo: '천에 걸러서 맑아지면 끝! 빨리 마셔.' };
const lockName = id => id === 'lock4' ? L4.name : LOCKS[id].name;
const ORDER = ['lock1', 'lock2', 'lock3', 'tank', 'lock4'];
/* 지금 할 일 */
const stage1 = () => surveyed() < HOMES.length ? 'survey' : !has('lock1') ? 'lock1' : !has('lock2') ? 'lock2' : !flag('flow') ? 'flow' : !has('lock3') ? 'lock3' : !has('tank') && !has('lock4') ? 'tank' : !has('lock4') ? 'lock4' : !flag('end') ? 'meet' : 'done';
const GOAL = { survey: ['골목을 돌며 환자와 쓰는 우물을 적자', null], lock1: ['기록관 앞 해온에게 가자', 'haeon'], lock2: ['해온과 함께 따져 보자', 'haeon'], flow: ['광장 우물의 물살을 재자', 'w1'], lock3: ['광장 우물에서 셈하자', 'w1'], tank: ['언덕 위 물탱크를 살펴보자', 'tank'], lock4: ['치료소 앞 미르에게 가자', 'mir'], meet: ['도윤과 우물 회의를 열자', 'doyun'], done: ['1장을 마쳤습니다', null] };

const calcSources = () => {
  const notes = Object.entries(G.notes).filter(([k]) => k.startsWith('c1.')).map(e => e[1]).join('\n');
  return [notes && { title: '📝 노트', text: notes }, ...DIARY.filter(d => flag(d.need)).map(d => ({ title: '📖 ' + d.title, text: d.text })), G.cards1.length && { title: '🗂 근거 카드', text: G.cards1.join('\n') }].filter(Boolean);
};
const calc = (insert, back, question) => Calc.open({ sources: calcSources(), insert, back, question });
function codePanel(id, prefill = '') {
  const L = LOCKS[id];
  S.modal('🔒 ' + L.name, `<p>${L.q}</p><div class="code"><input id="code" type="text" inputmode="decimal" autocomplete="off" aria-label="암호"><span style="align-self:center">${L.unit}</span><button class="primary" data-act="ok">확인</button></div><div class="react" id="react"></div><div class="btns"><button data-act="calc">🧮 계산기</button><button data-act="note">📝 노트</button><button data-act="hint">💬 힌트</button></div>`, {
    ok: () => {
      const x = $('code').value.trim().replace(/,/g, '').replace(/\s*(명|분|kPa)$/i, ''); if (!x) return;
      const n = String(parseFloat(x));
      if (L.ans.includes(n)) return solve(id);
      $('react').textContent = L.wrong[n] || '아직 아니야. 노트의 숫자를 다시 살펴보자.'; SFX.play('wrong');
    },
    calc: () => calc(v => codePanel(id, v), () => codePanel(id), L.q), note: () => PANELS.note(), hint: () => hintPanel(id)
  });
  $('code').value = prefill;
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') document.querySelector('#modal [data-act="ok"]').click(); });
}
function solve(id) {
  G.solved['ch01.' + id] = true;
  const card = { lock1: '환자 36명 · 광장 18, 동쪽 4, 아랫마을 14', lock2: '100명당: 광장 12, 동쪽 5, 아랫마을 15.6', lock3: '광장에서 대신 긷기: 하루 10.8분', tank: '탱크 물 표면은 꼭지보다 12 m 위 → 약 118 kPa', lock4: '거르고 → 1분 이상 끓이고 → 덮어 담기' }[id];
  if (!G.cards1.includes(card)) G.cards1.push(card);
  if (id === 'lock1') note('table', table());
  if (id === 'lock2') setFlag('d.snow');
  if (id === 'lock4') setFlag('d.boil');
  if (id === 'tank') setFlag('d.tank');
  save(); S.close(); SFX.play('solve'); refresh();
  const saved = () => S.toast('자동 저장했습니다.');
  if (id === 'lock2') return S.cutscene([
    { text: '100명당 환자 — 광장 12명, 동쪽 5명, 아랫마을 15.6명.' },
    { who: '도윤', mood: 'angry', text: '광장이 열여덟으로 제일 많잖아. 그런데 아랫마을이라고?' },
    { who: '나', text: '광장은 150명 가운데 18명이고, 아랫마을은 90명 가운데 14명입니다.' },
    { who: '해온', mood: 'smile', text: '많다는 말에는 늘 ‘몇 명 가운데’가 붙어야 하네.' },
    { who: '미르', mood: 'worry', text: '아랫마을 우물 바로 위가 거름을 준 밭이야.' },
    { who: '해온', text: '그 우물을 쉬게 하면 아흔 명은 어디서 마시나. 광장 우물의 물살을 재 보게.' }
  ], saved);
  if (id === 'tank' && !has('lock4')) return S.cutscene([
    { text: '꼭지를 잠갔을 때의 압력, 약 118 kPa.' },
    { who: '도윤', mood: 'angry', text: '관이 60 m나 되고 탱크도 널찍한데, 그건 왜 셈에 안 넣나?' },
    { who: '나', text: '멈춘 물의 압력은 관의 길이나 탱크의 너비가 아니라, 물 표면에서 꼭지까지의 높이로 정해집니다.' },
    { who: '해온', mood: 'smile', text: '재어 본 사람의 말이군. 다만 물이 흐르기 시작하면 관에 쓸려 압력이 줄어드네. 긴 관일수록 더.' },
    { who: '도윤', text: '100은 넘고 150은 안 넘는다. 관을 잇지.' },
    { who: '미르', mood: 'worry', text: '탱크 물도 샘물일 뿐이야. 끓여 마시는 순서를 정해 줘. 치료소로 와.' }
  ], saved);
  S.talk(id === 'tank' ? [['해설', '꼭지를 잠갔을 때 약 118 kPa. 관을 이을 수 있겠다. 노트에 적었다.']] : id === 'lock4' ? [['해설', '끓인 물 순서가 정해졌다. 아이들도 따라 할 수 있게 문 앞에 붙였다.'], ['서린의일지', '산 위에서는 물이 낮은 온도에서 끓는다. 해발 2000 m쯤보다 높으면 3분.'], ['도윤', '좋아. 광장에서 회의를 하지.']] : LOCKS[id].done, saved);
}
function boilPanel(order = []) {
  S.modal('🔒 ' + L4.name, `<p>흐린 우물물을 마실 수 있게 하려면? <b>순서대로 세 가지</b>를 누르자.</p><div class="cards">${[2, 3, 0, 1].map(i => `<button data-act="s" data-k="${BOIL[i][0]}" ${order.includes(BOIL[i][0]) ? 'disabled' : ''}>${BOIL[i][1]}</button>`).join('')}</div><div class="clue">${order.length ? order.map((k, i) => `${i + 1}. ${BOIL.find(b => b[0] === k)[1]}`).join('<br>') : '아직 고르지 않았다.'}</div><div class="react" id="react"></div><div class="btns"><button data-act="reset">다시 고르기</button><button data-act="hint">💬 힌트</button></div>`, {
    s: b => {
      const next = [...order, b.dataset.k];
      if (next.length < 3) return boilPanel(next);
      if (next.join() === 'settle,boil,store') return solve('lock4');
      boilPanel(); $('react').textContent = next.includes('look') ? '맑아 보이는 것과 안전한 것은 같을까?' : '순서를 다시 생각해 보자. 끓인 뒤에 다시 더러워지면?'; SFX.play('wrong');
    },
    reset: () => boilPanel(), hint: () => hintPanel('lock4')
  });
}
/* 진자 시계로 10 L 받는 시간 재기 (4배 빠르게) */
function flowPanel() {
  const lent = !G.inv.includes('clock');
  if (lent && !flag('lent')) return S.talk([['해온', '시계가 없다고? 내 진자 시계를 빌려주지. 한 번 갔다 오는 데 2초일세.']], () => { setFlag('lent'); save(); flowPanel(); });
  S.modal('🪣 광장 우물의 물살', `<p>10 L 양동이가 차는 동안 진자가 몇 번 왕복하는지 센다.</p><canvas class="mini" id="mc" width="160" height="80" aria-label="물 받기와 진자"></canvas><p class="big" id="cnt">왕복 0번</p><div class="react" id="react"></div><div class="btns"><button class="primary" data-act="go">물 받기 시작 (4배 빠르게)</button></div>`, { go: () => { if (start === null) { start = performance.now(); SFX.play('pour'); requestAnimationFrame(loop); } } });
  const mc = $('mc'), g = mc.getContext('2d'), C = PX.C; let start = null, seen = 0;
  const paint = sec => {
    const k = Math.min(1, sec / 24), h = Math.round(34 * k), th = 0.45 * Math.cos(Math.PI * sec);
    g.clearRect(0, 0, 160, 80);
    PX.box(g, 28, 34, 36, 38, C.iron); PX.r(g, 30, 34, 32, 36, C.beam); PX.r(g, 30, 70 - h, 32, h, C.water); PX.r(g, 40, 6, 12, 6, C.stone); if (start !== null && k < 1) PX.r(g, 45, 12, 3, 58 - h, C.water);
    PX.r(g, 108, 6, 25, 3, C.stone); const x = 120 + Math.sin(th) * 56, y = 9 + Math.cos(th) * 56; PX.line(g, 120, 9, x, y, C.paper); PX.disc(g, Math.round(x), Math.round(y), 5, C.flameD);
  };
  function loop(t) {
    if (!mc.isConnected) return;
    const sec = Math.min(24, (t - start) / 1000 * 4), n = Math.floor(sec / 2 + 1e-6);
    if (n > seen) { seen = n; SFX.play('tick'); }
    paint(sec); $('cnt').textContent = `왕복 ${n}번`;
    if (sec < 24) return requestAnimationFrame(loop);
    setFlag('flow'); note('flow', '광장 우물: 10 L 받는 동안 진자 12번 왕복 (1번 = 2초)'); note('need', '마실 물은 한 사람 하루 3 L · 아랫마을 90명'); save(); refresh();
    $('react').innerHTML = '<span style="color:#a9e6ac">가득 찼다. 12번 왕복. 노트에 적었다.</span>'; document.querySelector('#modal .btns').innerHTML = '<button class="primary" data-act="next">🔒 셈하러 가기</button>';
  }
  paint(0);
  const m = document.getElementById('modal'), old = m.onclick;
  m.onclick = e => { if (e.target.closest('[data-act="next"]')) return codePanel('lock3'); old(e); };
}

/* ----- 물탱크: 높이 재기 + 관 실험 ----- */
const RIGS = [['wide', '넓은 통 · 짧은 관 · 높이 1 m', 1, 26, 0, 9.8], ['thin', '가는 통 · 긴 비탈 관 · 높이 1 m', 1, 8, 1, 9.8], ['high', '가는 통 · 긴 비탈 관 · 높이 2 m', 2, 8, 1, 19.6]];
function tankPanel(rig) {
  const at = document.querySelector('#modal #rc')?.closest('.mbody').scrollTop || 0; // 다시 그려도 보던 자리를 지킨다
  const seen = RIGS.filter(x => flag('rig.' + x[0])), ready = flag('height') && seen.length === RIGS.length;
  S.modal('🛢 언덕 위 물탱크', `<p>샘물이 차는 옛 탱크다. 아랫마을까지 옛 관 <b>60 m</b>. 쪽지: “꼭지를 잠근 압력이 <b>100 kPa</b>는 넘어야 아랫마을 끝 집까지 쓸 만하고, <b>150 kPa</b>를 넘으면 옛 관이 터진다.” (바깥 공기 압력에 더해진 값)</p>
  <div class="btns"><button data-act="h">📏 비탈 높이 재기</button></div>${flag('height') ? '<div class="clue">수평으로 줄을 치며 다섯 번 내려 재었다: 2.5, 2.0, 3.0, 1.5, 2.0 m (탱크 바닥 → 아랫마을 꼭지).<br>탱크 안 물 깊이 1.0 m · 탱크 너비 3 m</div>' : ''}
  <p><b>관 실험</b> · 통에 물을 채우고 꼭지를 잠근 채 압력계를 읽는다.</p><div class="cards">${RIGS.map(x => `<button data-act="r" data-k="${x[0]}">${x[1]}</button>`).join('')}</div><canvas class="mini" id="rc" width="160" height="80" aria-label="통과 관, 압력계"></canvas><div class="clue" id="rread">${seen.map(x => `${x[1]} → <b>${x[5]} kPa</b>`).join('<br>') || '아직 읽은 값이 없다.'}</div>
  <div class="btns">${ready ? '<button class="primary" data-act="go">🔒 셈하러 가기</button>' : ''}<button data-act="hint">💬 힌트</button></div>`, {
    h: () => { setFlag('height'); note('height', '비탈 높이 2.5 + 2.0 + 3.0 + 1.5 + 2.0 m (탱크 바닥 → 꼭지) · 탱크 안 물 깊이 1.0 m · 관 길이 60 m'); save(); tankPanel(rig); },
    r: b => { const x = RIGS.find(v => v[0] === b.dataset.k); setFlag('rig.' + x[0]); note('rigs', '압력계(꼭지 잠금)\n' + RIGS.filter(v => flag('rig.' + v[0])).map(v => `${v[1]}: ${v[5]} kPa`).join('\n')); save(); SFX.play('pour'); tankPanel(x[0]); },
    go: () => codePanel('tank'), hint: () => hintPanel('tank')
  });
  $('rc').closest('.mbody').scrollTop = at; if (rig) $('rread').scrollIntoView({ block: 'nearest' });
  const g = $('rc').getContext('2d'), C = PX.C, x = RIGS.find(v => v[0] === rig) || RIGS[0], m = x[2], w = x[3], long = x[4], top = 64 - m * 24;
  PX.r(g, 0, 70, 160, 10, C.woodD);
  PX.box(g, 22 - w / 2, top, w, 12, C.iron); PX.r(g, 23 - w / 2, top + 2, w - 2, 9, C.water);
  if (long) PX.line(g, 22, top + 12, 112, 64, C.water); else { PX.r(g, 21, top + 12, 3, 64 - top - 11, C.water); PX.r(g, 22, 63, 90, 3, C.water); }
  PX.disc(g, 120, 62, 9, C.paper); if (rig) { const a = Math.PI * (1 + x[5] / 24); PX.line(g, 120, 62, Math.round(120 + Math.cos(a) * 7), Math.round(62 + Math.sin(a) * 7), C.k); }
  for (let y = top; y < 64; y += 3) PX.r(g, 142, y, 1, 1, C.flame); PX.r(g, 138, top, 9, 1, C.flame); PX.r(g, 138, 64, 9, 1, C.flame);
}

/* ----- 회의 ----- */
const PLANS = [['bucket', '아랫마을 우물 두레박 치우기', '의심되는 물을 끊는다', '관을 놓기 전까지 90명이 광장까지 걷는다'], ['boil', '우물은 두고 끓여 마시기만', '걷지 않아도 된다', '땔감이 들고 한 번만 어겨도 다시 아프다'], ['dig', '밭에서 먼 곳에 새 우물 파기', '오래 안심할 수 있다', '파는 동안에도 사람이 아프다'], ['own', '직접 만든 안', '', '']];
function council() {
  if (flag('end')) return S.talk([['도윤', `우리가 고른 것: ${esc(G.meeting1?.title || '')}`], ['서린의일지', '“손잡이를 떼자 병이 멈췄다고 말하고 싶어진다. 순서를 확인하라.”']]);
  if (!has('lock4')) return S.talk([['도윤', !has('lock2') ? '우물을 다 막으면 마실 물이 없어. 막으려면 근거를 가져와.' : '대책까지 들고 오게. 대신 마실 물과 끓이는 법 말이야.']]);
  const picked = new Set(); let plan = null;
  S.modal('💧 우물 회의', `<p>① 근거 카드를 <b>두 장 이상</b> 내야 발언할 수 있다.</p><div class="cards">${G.cards1.map((c, i) => `<button data-act="c" data-i="${i}">${esc(c)}</button>`).join('')}</div><p>② 어떤 안을 내겠는가? 정답은 없다.</p><div class="cards">${PLANS.map(p => `<button data-act="p" data-k="${p[0]}">${p[1]}</button>`).join('')}</div><div id="pinfo" class="clue" hidden></div><textarea id="own" rows="3" maxlength="300" placeholder="직접 만든 안과 근거를 적어 보세요" hidden></textarea><div class="react" id="react"></div><div class="btns"><button class="primary" data-act="say">발언하기</button></div>`, {
    c: b => { const i = +b.dataset.i; if (picked.has(i)) picked.delete(i); else picked.add(i); b.classList.toggle('on'); },
    p: b => { plan = PLANS.find(p => p[0] === b.dataset.k); document.querySelectorAll('[data-act="p"]').forEach(x => x.classList.toggle('on', x === b)); $('own').hidden = plan[0] !== 'own'; $('pinfo').hidden = plan[0] === 'own'; $('pinfo').innerHTML = `얻는 것: ${plan[2]}<br>잃는 것: ${plan[3]}`; },
    say: () => {
      if (picked.size < 2) return $('react').textContent = '근거 카드를 두 장 이상 골라야 한다.';
      if (!plan) return $('react').textContent = '안을 하나 고르자.';
      const own = $('own').value.trim(); if (plan[0] === 'own' && own.length < 10) return $('react').textContent = '어떤 안인지 조금 더 적어 보자.';
      G.meeting1 = { plan: plan[0], title: plan[1], own: plan[0] === 'own' ? own : '', cards: [...picked].map(i => G.cards1[i]) }; setFlag('end'); setFlag('d.end'); save(); S.close(); SFX.play('door'); refresh();
      S.cutscene([
        { bg: 'maru', who: '도윤', text: `‘${plan[1]}’. 해 보지. 열흘 뒤에도 환자를 다시 세게.` },
        { who: '서린', text: '[역사] 1854년 런던. 존 스노의 설명 뒤 9월 8일, 브로드가 펌프의 손잡이를 뗐다. 그때 병은 이미 줄고 있었을지 모른다고 그도 적었다.' },
        { who: '해온', text: '바꾼 뒤에 줄었다고 해서, 바꾼 것 때문이라고 곧바로 말할 수는 없네.' },
        { who: '미르', mood: 'smile', text: '그래도 오늘 밤 아이들은 끓인 물을 마셔.' },
        { bg: 'archive', who: '나', mood: 'smile', text: '열흘 뒤에 다시 세어 적겠습니다.' },
        { text: '1장 「물」 끝. 2장 「하늘」은 준비 중입니다.' }
      ], () => S.toast('자동 저장했습니다.'));
    }
  }, { wide: true });
}

const DIARY = [
  { need: 'd.start', title: '우물과 사람', text: '누가 아픈지보다 먼저, 어느 물을 마셨는지를 적어라. 많다는 말은 ‘몇 명 가운데’를 함께 말해야 한다.' },
  { need: 'd.snow', title: '런던의 지도', text: '[역사] 1854년 런던에서 의사 존 스노는 환자가 난 집을 지도에 표시해 한 펌프 둘레에 몰려 있음을 보였다.' },
  { need: 'd.tank', title: '높이와 압력', text: '[사실] 멈춘 물의 압력은 그릇의 모양이 아니라 깊이를 따른다. 10 m 깊어지면 대략 바깥 공기가 누르는 만큼(약 100 kPa)이 더해진다.' },
  { need: 'd.boil', title: '끓는 물', text: '[사실] 마실 물은 팔팔 끓여 1분 이상, 해발 2000 m쯤보다 높은 곳은 3분. (미국 CDC 안내. 실제 상황에서는 지역 보건 안내를 따를 것)' },
  { need: 'd.end', title: '마지막 쪽', text: '“손잡이를 떼자 병이 멈췄다고 말하고 싶어진다. 순서를 확인하라.”' }
];

/* ----- 사람·우물·집 ----- */
const TALK = {
  haeon: () => { const s = stage1(); if (s === 'lock1' || s === 'lock2') return codePanel(s); S.talk([['해온', s === 'survey' ? `골목마다 문을 두드려 보게. 지금 ${surveyed()}곳을 적었네. 모두 ${HOMES.length}곳일세.` : '근거는 걸어서 모으는 것일세.']]); },
  mir: () => { if (stage1() === 'lock4') return boilPanel(); S.talk([['미르', has('lock4') ? '끓인 물을 마신 아이들은 내가 지켜볼게.' : '아픈 사람이 계속 늘어. 무슨 병인지보다 어디서 오는지를 먼저 알아야 해.']]); },
  doyun: () => council(),
  w1: () => { const s = stage1(); if (s === 'flow') return flowPanel(); if (s === 'lock3') return codePanel('lock3'); S.talk([['해설', '광장 우물. 물은 맑아 보인다. 맑다고 안전한 걸까?']]); },
  w2: () => S.talk([['해설', '동쪽 우물. 개울 건너라 사람들이 덜 온다.']]),
  w3: () => S.talk([['해설', '아랫마을 우물. 바로 위에 거름을 준 밭이 있다.']]),
  // 새 자물쇠가 생기기 전에 끝낸 저장도 풀 수 있게 lock4 를 푼 경우를 함께 본다
  tank: () => { if (stage1() === 'tank' || (has('lock4') && !has('tank'))) return tankPanel(); S.talk([['해설', has('tank') ? '물탱크. 관을 이을 채비가 한창이다.' : '언덕 위의 옛 물탱크. 샘물이 고여 있다.']]); }
};
const spots = [
  ...NPCS.map(n => ({ id: n.id, text: n.who, o: { x: n.x, y: n.y, act: TALK[n.id] } })),
  ...WELLS.map(w => ({ id: w.id, text: w.name, o: { x: w.x, y: w.y, act: TALK[w.id] } })),
  { id: 'tank', text: '물탱크', o: { x: 10, y: 3, top: 2, act: TALK.tank } },
  ...HOMES.map(h => ({ id: h.home.id, text: h.home.name, home: h, o: { x: door(h)[0], y: door(h)[1], door: true, act: () => survey(h) } }))
];
spots.forEach(s => { const b = document.createElement('button'); b.dataset.spot = s.id; b.onclick = () => visit(s.o); $('spots').appendChild(b); s.b = b; });
function refresh() {
  const [text, who] = GOAL[stage1()];
  $('goal').textContent = '목표 — ' + text + (stage1() === 'survey' ? ` (${surveyed()}/${HOMES.length})` : '');
  spots.forEach(s => { const done = s.home && flag(s.home.home.id); s.b.className = 'hs' + (done ? ' done' : '') + (s.id === who ? ' todo' : ''); s.b.textContent = (done ? '✔ ' : '') + s.text; });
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
  const actors = [...NPCS.map(n => ({ y: n.y * T, f: () => mini(bg, n.x * T - cam.x, n.y * T - cam.y, n.who, 'down', 0) })),
    { y: me.py, f: () => mini(bg, Math.round(me.px) - cam.x, Math.round(me.py) - cam.y, '나', me.dir, me.route.length ? 1 + Math.floor(me.walked / 6) % 2 : 0) }];
  actors.sort((a, b) => a.y - b.y).forEach(a => a.f());
  ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, cv.width, cv.height);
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
/* ----- 힌트·가방·일지·노트·메뉴 ----- */
function hintPanel(id) {
  const lid = id || ORDER.find(k => !has(k) && !(k === 'tank' && has('lock4')));
  if (!lid) return S.talk([['해온', '자물쇠는 다 풀렸네.']]);
  if (!id && stage1() === 'survey') return S.talk([['해온', '먼저 일곱 골목을 모두 돌게. 이름표가 초록색이 아닌 집이 남은 곳일세.']]);
  const L = lid === 'lock4' ? L4 : LOCKS[lid], key = 'ch01.' + lid, n = G.hints[key] || 0;
  const shown = L.hints.slice(0, n).map(([who, text]) => `<div class="clue"><b>${who === '서린의일지' ? '📖 서린의 일지' : '🧓 해온'}</b><br>${text}</div>`).join('');
  const echo = flag('echo.' + lid) ? `<div class="clue"><b>📟 메아리</b><br>${L.echo}</div>` : '';
  S.modal('💬 힌트 · ' + lockName(lid), `${shown || '<p>어떤 도움을 청할까? 힌트를 봐도 잃는 것은 없다.</p>'}${echo}<div class="btns">${n < L.hints.length ? `<button class="primary" data-act="more">힌트 ${n + 1} 보기</button>` : ''}<button data-act="echo">📟 메아리에게 묻기</button></div>`, {
    more: () => { G.hints[key] = n + 1; save(); hintPanel(lid); }, echo: () => { setFlag('echo.' + lid); save(); hintPanel(lid); }
  });
}
const PANELS = {
  inv: () => S.modal('🎒 가방', `<div class="clue">${G.inv.includes('clock') ? '🕰️ 진자 시계' : flag('lent') ? '🕰️ 해온에게 빌린 진자 시계' : '📝 연구 노트'}</div>`),
  diary: () => { const open = DIARY.filter(d => flag(d.need)); S.modal('📖 서린의 일지', open.map(d => `<div class="clue"><b>${d.title}</b><br>${d.text}</div>`).join('') || '<p>읽을 수 있는 쪽이 없다.</p>'); },
  calc: () => calc(),
  hint: () => hintPanel(),
  note: () => S.modal('📝 연구 노트 · ' + esc(G.name), (Object.entries(G.notes).filter(([k]) => k.startsWith('c1.')).map(([, t]) => `<div class="clue">${esc(t).replace(/\n/g, '<br>')}</div>`).join('') || '<p>살펴본 것이 여기에 적힌다.</p>') + (G.cards1.length ? `<p><b>근거 카드</b></p>${G.cards1.map(c => `<div class="clue">${esc(c)}</div>`).join('')}` : ''))
};
document.querySelectorAll('#bar button').forEach(b => { b.onclick = () => { keys.clear(); PANELS[b.dataset.p](); }; });
const HELP = '<p><b>걷기</b> · 휴대폰·태블릿은 화면의 방향 패드(바닥을 눌러도 간다). PC는 방향키·WASD.</p><p><b>조사</b> · 가까이 가서 ‘조사’ 단추, PC는 Enter·Space(대화 넘기기도 같다).</p><p><b>말 걸기·조사</b> · 사람·우물·골목 이름표를 누르면 걸어가서 살펴본다. <b>주황색</b> 이름표가 다음에 갈 곳.</p>';
function go(data) { G._drop = true; if (data) S.put(S.AUTO, data); location.href = data ? S.page(data) : 'index.html'; }
$('menu').onclick = () => S.modal('☰ 메뉴', `<div class="btns" style="flex-direction:column"><button data-act="save">💾 저장 · 📂 불러오기</button>${SFX.buttons()}<button data-act="help">❓ 조작 방법</button><button data-act="new">✨ 새로 시작 (0장부터)</button><button data-act="title">🏷 첫 화면으로</button></div>`, {
  save: () => { G.pos.ch01 = [me.x, me.y]; S.saveMenu(G, go); }, help: () => S.help(HELP),
  bgm: b => { b.textContent = '🎵 배경음 ' + (SFX.toggle('bgm') ? '켬' : '끔'); }, sfx: b => { b.textContent = '🔔 효과음 ' + (SFX.toggle('sfx') ? '켬' : '끔'); },
  new: () => S.ask('지금의 진행을 지우고 0장부터 다시 시작할까요? (칸에 저장한 것은 남습니다)', () => go(S.blank())),
  title: () => { G.pos.ch01 = [me.x, me.y]; save(); location.href = 'index.html'; }
});

window.__game = { get state() { return G; }, me, solid, path, spots, stepsTo, HOMES, WELLS, door, table };
if (solid(me.x, me.y)) { me.x = 10; me.y = 8; me.px = 160; me.py = 128; }
setFlag('d.start'); refresh(); resize(); requestAnimationFrame(frame);
if (!flag('intro')) {
  const prev = { equal: '똑같이 나눈 배급 탓인지 아이들이 먼저 쓰러졌어.', need: '배급을 두고 다투는 사이에 병이 번졌어.', search: '식량을 찾으러 나간 사람들까지 앓아.' }[G.meeting?.plan] || '겨울 배급을 정한 지 며칠 만이야.';
  S.cutscene([
    { bg: 'maru', text: '[공상] 봄. 마루에 배앓이가 번진다. 물을 길어 마신 사람들이 앓아눕는다.' },
    { who: '미르', mood: 'worry', text: prev + ' 사흘 새 서른 명이 넘어.' },
    { who: '도윤', mood: 'angry', text: '우물을 다 막으면 마실 물이 없어. 막으려면 근거를 가져와.' },
    { who: '해온', text: `${G.name}야, 책상에서는 알 수 없네. 골목마다 걸어가 누가 어느 물을 마시는지 적어 오게.` }
  ], () => { setFlag('intro'); save(); S.help(HELP); });
}
})();

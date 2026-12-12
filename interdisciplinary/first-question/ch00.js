/* 0장 「첫 번째 눈금」 */
(() => {
const S = window.Story, PX = window.PX, $ = id => document.getElementById(id), esc = S.esc;

const first = S.read(S.AUTO);
if (!first.ok) { location.replace('index.html'); return; }
let G = first.data;
const save = () => S.put(S.AUTO, G);
addEventListener('pagehide', () => { if (!G._drop) save(); });

const has = id => !!G.solved['ch00.' + id];
const flag = id => !!G.flags[id];
const note = (id, text) => { if (!G.notes[id]) { G.notes[id] = text; save(); } };
const give = id => { if (!G.inv.includes(id)) { G.inv.push(id); save(); SFX.play('item'); } };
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

/* ===== 2D 픽셀 창고 ===== */
const VIEWS = [{ id: 'door', name: '문 앞' }, { id: 'scale', name: '저울대' }, { id: 'silo', name: '저장통' }, { id: 'pillar', name: '진자 기둥' }];
/* [id, 이름, 누를 영역 x,y,w,h, 이름표를 아래에 둘지] — 좌표는 장면 192×128 */
const SPOTS = {
  door: [['haeon', '해온', [129, 72, 18, 40]], ['echo', '메아리', [28, 46, 30, 24]], ['door', '문', [78, 40, 36, 56]]],
  scale: [['ledger', '북쪽 장부', [20, 44, 18, 14]], ['tub', '‘통’', [40, 66, 20, 22]], ['bucket', '양동이', [66, 62, 18, 26], true], ['bottle', '1 L 병', [134, 76, 14, 14], true], ['sacks', '남쪽 자루', [150, 88, 34, 34], true], ['lock', '🔒 자물쇠', [151, 41, 20, 16]]],
  silo: [['card', '크기 카드', [14, 40, 28, 22]], ['silo', '저장통 재기', [58, 62, 72, 48], true], ['tape', '접자', [149, 48, 18, 24]], ['people', '주민 기록', [154, 80, 18, 22], true], ['lock', '🔒 자물쇠', [84, 22, 20, 16]]],
  pillar: [['pend', '진자', [76, 62, 40, 22], true], ['lock', '🔒 선택 과제', [140, 56, 20, 16]]]
};
const stage = $('stage'), cv = $('c'), ctx = cv.getContext('2d'), buf = document.createElement('canvas'), bg = buf.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let view = 0, spotEls = [], need = true, sc = 1, ox = 0, oy = 0;
const BW = 192, BH = 128, dpr = () => window.devicePixelRatio || 1;
const css = v => v * sc / dpr();
const lockHere = () => view === 1 ? (!has('lock1') ? 'lock1' : !has('lock2') ? 'lock2' : null) : view === 2 ? (!has('lock3') ? 'lock3' : !has('lock4') && has('lock1') && has('lock2') ? 'lock4' : null) : view === 3 ? (!has('lock5') ? 'lock5' : null) : null;
function setSpots() {
  const host = $('spots'); host.innerHTML = '';
  spotEls = SPOTS[VIEWS[view].id].filter(s => s[0] !== 'lock' || lockHere()).map(([id, text, rc, below]) => {
    const b = document.createElement('button'); b.className = 'hs' + (id === 'lock' ? ' lockbtn' : ''); b.textContent = text; b.dataset.spot = id;
    b.onclick = () => act(id); host.appendChild(b); return { id, b, rc, below };
  });
  placeSpots(); need = true;
}
function placeSpots() {
  const w = stage.clientWidth, h = stage.clientHeight, used = [];
  spotEls.forEach(s => {
    const [rx, ry, rw, rh] = s.rc, hw = s.b.offsetWidth / 2 + 4;
    const x = Math.min(w - hw, Math.max(hw, css(ox + rx + rw / 2))); let y = Math.min(h - 26, Math.max(26, s.below ? css(oy + ry + rh) + 24 : css(oy + ry) - 24));
    for (let k = 0; k < 8 && used.some(u => Math.abs(u.x - x) < u.hw + hw && Math.abs(u.y - y) < 46); k++) y = Math.min(h - 26, y + 48);
    used.push({ x, y, hw }); s.b.style.left = x + 'px'; s.b.style.top = y + 'px';
  });
}
function setView(i) { view = i; [...$('views').children].forEach((b, k) => b.classList.toggle('on', k === i)); setSpots(); refreshGoal(); }
$('views').innerHTML = VIEWS.map(v => `<button>${v.name}</button>`).join('');
[...$('views').children].forEach((b, i) => { b.onclick = () => setView(i); });
/* 화면 픽셀의 정수배로만 키운다. 남는 둘레는 벽과 바닥이 채운다. */
function resize() {
  const W = stage.clientWidth * dpr(), H = stage.clientHeight * dpr(); if (!W || !H) return;
  sc = Math.max(1, Math.floor(Math.min(W / BW, H / BH)));
  buf.width = Math.ceil(W / sc); buf.height = Math.ceil(H / sc); ox = Math.floor((buf.width - BW) / 2); oy = Math.floor((buf.height - BH) / 2);
  cv.width = buf.width * sc; cv.height = buf.height * sc; cv.style.width = css(buf.width) + 'px'; cv.style.height = css(buf.height) + 'px';
  placeSpots(); need = true;
}
new ResizeObserver(resize).observe(stage);
function draw(t) {
  PX.room(bg, ox, oy, buf.width, buf.height);
  PX.SCENES[VIEWS[view].id](bg, { t, ox, oy, still, end: flag('end'), solved: has });
  ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, cv.width, cv.height);
  cv.setAttribute('aria-label', '픽셀 그림: ' + VIEWS[view].name);
}
cv.addEventListener('click', e => { // 물건 그림을 직접 눌러도 된다
  const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * dpr() / sc - ox, y = (e.clientY - b.top) * dpr() / sc - oy;
  const hit = spotEls.find(s => x >= s.rc[0] && x <= s.rc[0] + s.rc[2] && y >= s.rc[1] && y <= s.rc[1] + s.rc[3]);
  if (hit) act(hit.id);
});
let prev = 0;
function frame(t) {
  const covered = S.busy();
  if (need || (!still && !covered && t - prev > (VIEWS[view].id === 'pillar' ? 40 : 160))) { draw(t); need = false; prev = t; }
  requestAnimationFrame(frame);
}

/* ===== 진행 ===== */
function refreshGoal() {
  const step = !has('lock1') ? '⚖️ 저울대: 북쪽의 40통이 몇 kg인지 알아내자.' : !has('lock2') ? '⚖️ 저울대: 남쪽 자루 하나의 질량을 알아내자.' : !has('lock3') ? '🛢️ 저장통: 곡식이 몇 t인지 알아내자.' : !has('lock4') ? '🛢️ 저장통: 며칠을 버틸 수 있을까?' : !flag('end') ? '🚪 문 앞: 배급 회의를 열자.' : '0장을 마쳤습니다.';
  $('goal').textContent = '목표 — ' + step + (has('lock5') ? '' : '  (선택: 🪨 시계 없는 1분)');
  need = true;
}

function sources() {
  const notes = Object.entries(G.notes).filter(([k]) => !k.startsWith('c1.')).map(e => e[1]).join('\n'), cards = G.cards.join('\n');
  return [notes && { title: '📝 노트', text: notes }, ...DIARY.filter(d => flag(d.need) && d.id !== 'd3').map(d => ({ title: '📖 ' + d.title, text: d.text })), cards && { title: '🗂 근거 카드', text: cards }].filter(Boolean);
}
const calc = (insert, back, question) => Calc.open({ sources: sources(), insert, back, question });
function codePanel(id, prefill = '') {
  const L = LOCKS[id];
  S.modal('🔒 ' + L.name, `<p>${L.q}</p><div class="code"><input id="code" type="text" inputmode="decimal" autocomplete="off" aria-label="암호"><span style="align-self:center">${L.unit}</span><button class="primary" data-act="ok">열기</button></div><div class="react" id="react"></div><div class="btns"><button data-act="calc">🧮 계산기</button><button data-act="hint">💬 힌트</button></div>`, {
    ok: () => {
      const v = $('code').value.trim().replace(/,/g, '').replace(/(kg|t|일|번)$/i, '').trim(); if (!v) return;
      const n = String(parseFloat(v));
      if (L.ans.includes(n)) return solve(id);
      $('react').textContent = L.wrong[n] || '철컥… 열리지 않는다. 단서를 다시 살펴보자.'; SFX.play('wrong');
    },
    calc: () => calc(v => codePanel(id, v), () => codePanel(id), L.q),
    hint: () => hintPanel(id)
  });
  $('code').value = prefill;
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') document.querySelector('#modal [data-act="ok"]').click(); });
}
function solve(id) {
  G.solved['ch00.' + id] = true;
  const card = { lock1: '북쪽 40통 = 360 kg', lock2: '남쪽 30자루 = 747 kg', lock3: '저장통 = 10.6 t', lock4: '지금대로면 73일' }[id];
  if (card && !G.cards.includes(card)) G.cards.push(card);
  if (id === 'lock5') give('clock');
  save(); setSpots(); refreshGoal(); S.close(); SFX.play(id === 'lock5' ? 'item' : 'solve');
  if (id === 'lock4') return rationStep();
  const saved = () => S.toast('자동 저장했습니다.');
  if (id === 'lock2') return S.cutscene([
    { text: '24.9 kg × 30자루 = 747 kg.' },
    { who: '남쪽', mood: 'angry', text: '747이라고…? 40통은 360 kg이잖아! 우리가 두 배 넘게 냈어!' },
    { who: '북쪽', mood: 'worry', text: '우린 40이었는데… 40이 30보다 작을 수가 있나.' },
    { who: '도윤', text: '지금까지 큰 숫자를 부른 쪽이 이겨 왔지. 그게 틀렸다는 건가.' },
    { who: '해온', mood: 'smile', text: '숫자가 크다고 양이 많은 건 아니었군. 같은 눈금으로 바꾸기 전에는 견줄 수 없네.' },
    { who: '해온', text: '그런데 자루 하나를 재서 서른 자루를 말해도 되는지는, 기억해 두게.' }
  ], saved);
  S.talk(LOCKS[id].done, saved);
}
function rationStep() {
  S.talk([['해설', '73일. 다음 수확까지는 120일. 47일이 모자란다.'], ['도윤', '그럼 하루에 한 사람이 얼마를 먹으면 120일을 버티지?']], () => rationPanel());
}
const RATION_Q = '320명이 <b>120일</b>을 버티려면 한 사람이 하루에 몇 kg을 먹어야 하나? (소수 둘째 자리)';
function rationPanel(prefill = '') {
    S.modal('✏️ 배급량 계산', `<p>${RATION_Q}</p><div class="code"><input id="code" type="text" inputmode="decimal" aria-label="배급량"><span style="align-self:center">kg</span><button class="primary" data-act="ok">계산 확인</button></div><div class="react" id="react"></div><div class="btns"><button data-act="calc">🧮 계산기</button></div>`, {
      calc: () => calc(v => rationPanel(v), () => rationPanel(), RATION_Q),
      ok: () => {
        const x = parseFloat($('code').value);
        if (x >= 0.3 && x <= 0.31) {
          const c = '120일 버티려면 하루 0.30 kg'; if (!G.cards.includes(c)) G.cards.push(c); G.flags.ration = true; save();
          S.talk([['미르', '0.30 kg이면 하루 1000 kcal 안팎이야. 아이들과 일하는 사람은 버티기 어려워.'], ['해온', '숫자는 나왔네. 정하는 일은 이제부터야. 문 앞으로 가세.']], () => setView(0));
        } else { $('react').textContent = '전체 곡식 ÷ (사람 수 × 날 수). 다시 해 보자.'; SFX.play('wrong'); }
      }
    });
    $('code').value = prefill;
}

/* ----- 저울대 ----- */
function tubPanel() {
  if (!G.inv.includes('bottle')) return S.talk([['해온', '‘통’ 하나가 얼마만 한지, 모두가 아는 것으로 재야 하네. 쓸 만한 병이 없나 보게.']]);
  let n = flag('poured') ? 12 : 0;
  S.modal('🛢 ‘통’ 채우기', `<p>1 L 병으로 물을 떠서 빈 통에 부어 보자. 몇 번이면 가득 찰까?</p><p class="big" id="cnt"></p><canvas class="mini" id="mc" width="150" height="66" aria-label="통에 물 붓기"></canvas><div class="btns"><button class="primary" data-act="pour">🍶 한 병 붓기</button></div><div class="react ok" id="react"></div>`, {
    pour: () => { if (n >= 12) return; n++; anim = 1; SFX.play('pour'); draw(); if (n === 12) { G.flags.poured = true; note('tub', '북쪽의 ‘통’ 하나 = 1 L 병 12번 = 12 L'); save(); } }
  });
  let shown = n, anim = 0;
  const mc = $('mc'), g = mc.getContext('2d'), C = PX.C;
  function paint() {
    if (!mc.isConnected) return;
    shown += (n - shown) * 0.15; anim = Math.max(0, anim - 0.04);
    g.clearRect(0, 0, 150, 66);
    const h = Math.round(44 * shown / 12);
    PX.box(g, 56, 15, 38, 46, C.woodD); PX.r(g, 59, 15, 32, 43, C.beam); PX.r(g, 59, 58 - h, 32, h, C.water); if (h) PX.r(g, 59, 58 - h, 32, 1, C.glass); PX.r(g, 56, 22, 3, 2, C.iron); PX.r(g, 91, 22, 3, 2, C.iron); PX.r(g, 56, 50, 3, 2, C.iron); PX.r(g, 91, 50, 3, 2, C.iron);
    const tip = anim > 0.2, bx = tip ? 92 : 112, by = tip ? 4 : 30;
    if (tip) { PX.box(g, bx, by, 18, 9, C.glass); PX.box(g, bx - 5, by + 3, 4, 3, C.glass); PX.line(g, bx - 5, by + 5, bx - 14, by + 12, C.water); PX.r(g, bx - 15, by + 12, 2, 58 - h - by - 12, C.water); }
    else { PX.box(g, bx, by + 8, 12, 23, C.glass); PX.r(g, bx + 1, by + 14, 10, 16, C.water); PX.box(g, bx + 4, by, 4, 7, C.glass); }
    $('cnt').textContent = n + ' 병';
    $('react').textContent = n === 12 ? '가득 찼다! 통 하나 = 12 L. (노트에 적었다)' : '';
    if (Math.abs(n - shown) > 0.01 || anim > 0) requestAnimationFrame(paint);
  }
  const draw = paint;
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
  G.flags['d.rope'] = true; note('south', '남쪽 장부: 30자루. 같은 자루를 다섯 번 단 기록 24.6, 25.1, 24.9, 27.9, 24.8 kg'); save();
  const got = [];
  S.modal('⚖️ 남쪽 자루', `<div class="clue"><b>남쪽 장부</b><br>같은 자루를 다섯 번 단 기록: 24.6, 25.1, 24.9, <b>27.9</b>, 24.8 kg · 30자루를 냄</div><div class="clue">📖 일지 여백에 낙서가 있다. (📖 일지에서 확인)</div><p>직접 다시 달아 보자. 저울은 0.1 kg까지 읽는다.</p><p style="font-size:2.2em;text-align:center" id="disp">0.0 kg</p><p id="list" class="small"></p><div class="btns"><button data-act="w">자루 올려 달기</button></div>`, {
    w: () => { const x = [24.8, 24.9, 25.0, 24.9, 24.7, 25.1][(Math.random() * 6) | 0]; got.push(x); $('disp').textContent = x.toFixed(1) + ' kg'; $('list').textContent = '내가 잰 값: ' + got.slice(-8).map(v => v.toFixed(1)).join(', ') + (got.length >= 3 ? ' — 잴 때마다 조금씩 흔들린다.' : ''); if (got.length >= 3) note('noise', '같은 자루도 잴 때마다 0.1~0.2 kg씩 흔들린다.'); }
  });
}
/* ----- 저장통 ----- */
function siloPanel() {
  if (!G.inv.includes('tape')) return S.talk([['해온', '눈짐작으로는 안 되지. 잴 것을 찾아오게.']]);
  S.modal('📏 저장통 재기', `<p class="big" id="dim"></p><canvas class="mini" id="mc" width="160" height="90" aria-label="저장통에 접자 대기"></canvas><label class="sl">접자 가로 길이 <input type="range" id="w" min="0" max="3" step="0.1" value="0.5" aria-label="가로"></label><label class="sl">접자 세로 길이 <input type="range" id="h" min="0" max="2.6" step="0.1" value="0.4" aria-label="세로"></label><div class="react ok" id="react"></div><p class="small">둥근 저장통을 앞에서 본 모습이다. 접자를 곡식의 끝에서 끝까지 펴 보자.</p>`);
  const g = $('mc').getContext('2d'), C = PX.C;
  const draw = () => {
    const w = +$('w').value, h = +$('h').value; // 1 m = 30px
    g.clearRect(0, 0, 160, 90);
    PX.box(g, 40, 6, 90, 78, C.ironD); PX.r(g, 40, 6, 90, 18, C.beam); PX.r(g, 40, 24, 90, 60, C.grain); PX.dots(g, 42, 26, 86, 56, C.grainD, 6);
    const tw = Math.round(w * 30), th = Math.round(h * 30);
    PX.r(g, 40, 15, tw, 3, C.flame); PX.r(g, 40, 12, 1, 9, C.white); PX.r(g, 40 + tw - 1, 12, 1, 9, C.white);
    PX.r(g, 31, 84 - th, 3, th, C.flame); PX.r(g, 28, 84 - th, 9, 1, C.white); PX.r(g, 28, 83, 9, 1, C.white);
    $('dim').textContent = `가로 ${w.toFixed(1)} m · 세로 ${h.toFixed(1)} m`;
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
  S.modal('🪨 줄과 돌', `<canvas class="mini" id="mc" width="260" height="100" aria-label="두 진자 비교"></canvas><div class="pair"><span>일지의 1 m</span><span>내 진자</span></div><label class="sl">내 진자의 줄 길이 <b id="Lt"></b><input type="range" id="L" min="0.25" max="1.75" step="0.05" value="0.5" aria-label="줄 길이"></label><label class="sl">돌의 무게 <b id="mt"></b><input type="range" id="m" min="0.2" max="2" step="0.2" value="1" aria-label="돌 무게"></label><label class="sl">흔드는 폭 <b id="at"></b><input type="range" id="a" min="5" max="90" step="5" value="15" aria-label="폭"></label><div class="btns"><button class="primary" data-act="go">함께 놓기</button></div><p id="count" class="react ok"></p><p class="small">왼쪽은 일지에 적힌 ‘1 m 진자’, 오른쪽은 내 진자. 메아리는 옆에서 ‘초’를 센다.</p>`, { go: () => reset() }, { wide: true });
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
    for (; dt > 1e-6; dt -= 0.004) { const h = Math.min(0.004, dt); prevA = A.om; prevB = B.om; step(A, h); step(B, h); tA += h; if (prevA > 0 && A.om <= 0) { nA++; SFX.play('tick'); } if (prevB > 0 && B.om <= 0) nB++; if (tA > nextEcho) { echo++; nextEcho += 0.55 + Math.random() * 0.95; } }
    g.clearRect(0, 0, 260, 100);
    const pend = (x, p, m, col) => { const C = PX.C, px = Math.round(x + Math.sin(p.th) * p.L * 46), py = Math.round(8 + Math.cos(p.th) * p.L * 46), rad = Math.round(3 + m * 2); PX.r(g, x - 8, 5, 17, 3, C.stone); PX.line(g, x, 8, px, py, C.paper); PX.disc(g, px, py, rad + 1, C.k); PX.disc(g, px, py, rad, col); };
    pend(70, A, 1, PX.C.stone); pend(180, B, +$('m').value, PX.C.flameD);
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
      G.meeting = { plan: plan[0], title: plan[1], own: plan[0] === 'own' ? own : '', cards: [...picked].map(i => G.cards[i]) }; G.flags.end = true; G.flags['d.end'] = true; G.chapter = 'ch01'; save(); S.close(); refreshGoal(); SFX.play('door');
      S.cutscene([
        { bg: 'warehouse', who: '도윤', text: `‘${plan[1]}’. 근거까지 들었으니 그렇게 해 보지.` },
        { who: '미르', mood: 'worry', text: '봄까지 사람들이 얼마나 버티는지는 내가 적어 둘게.' },
        { who: '해온', mood: 'smile', text: `${G.name}야, 자네의 첫 기록일세. 숫자는 누가 가져갈지 정해 주지 않네. 다만 거짓말을 어렵게 만들지.` },
        { bg: 'maru', text: '창고 문이 열렸다. 바깥에서 누군가 외친다. “우물가에 사람이 쓰러졌어!”' },
        { text: '0장 「첫 번째 눈금」 끝.' }
      ], () => S.ask('1장 「물」로 넘어갈까요?', () => { location.href = 'ch01.html'; }));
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
  calc: () => calc(),
  inv: () => S.modal('🎒 가방', G.inv.length ? G.inv.map(i => `<div class="clue">${ITEMS[i] || esc(i)}</div>`).join('') : '<p>아직 비어 있다.</p>'),
  diary: () => { const open = DIARY.filter(d => flag(d.need)); S.modal('📖 서린의 일지', open.length ? open.map(d => `<div class="clue"><b>${d.title}</b><br>${d.text.replace(/\n/g, '<br>')}</div>`).join('') : '<p>20년 전 견습생의 일지. 아직 읽을 수 있는 쪽이 없다.</p>'); },
  hint: () => hintPanel(),
  note: () => S.modal('📝 연구 노트 · ' + esc(G.name), (Object.values(G.notes).map(t => `<div class="clue">${esc(t)}</div>`).join('') || '<p>살펴본 것이 여기에 적힌다.</p>') + (G.cards.length ? `<p><b>근거 카드</b></p><div class="cards">${G.cards.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>` : ''))
};
document.querySelectorAll('#bar button').forEach(b => { b.onclick = () => PANELS[b.dataset.p](); });

/* ----- 메뉴 ----- */
function reload(data) { G._drop = true; if (data) S.put(S.AUTO, data); location.href = data && data.flags.end ? 'ch01.html' : 'ch00.html'; }
$('menu').onclick = () => S.modal('☰ 메뉴', `<div class="btns" style="flex-direction:column"><button data-act="save">💾 저장 · 📂 불러오기</button>${SFX.buttons()}<button data-act="help">❓ 조작 방법</button><button data-act="new">✨ 새로 시작</button><button data-act="title">🏷 첫 화면으로</button></div>`, {
  bgm: b => { b.textContent = '🎵 배경음 ' + (SFX.toggle('bgm') ? '켬' : '끔'); }, sfx: b => { b.textContent = '🔔 효과음 ' + (SFX.toggle('sfx') ? '켬' : '끔'); },
  save: () => S.saveMenu(G, d => reload(d)), help: () => S.help(),
  new: () => S.ask('지금의 진행을 지우고 처음부터 시작할까요? (칸에 저장한 것은 남습니다)', () => reload(S.blank())),
  title: () => { save(); location.href = 'index.html'; }
});

/* ----- 시작 ----- */
if (G.flags.end && !G.meeting) { G.flags.end = false; G.chapter = 'ch01'; save(); }
window.__game = { get state() { return G; }, get scale() { return sc; }, toScreen(x, y) { const b = cv.getBoundingClientRect(); return [b.left + css(ox + x), b.top + css(oy + y)]; }, act, setView, solve, period, LOCKS, tests() {
  const T = L => 2 * Math.PI * Math.sqrt(L / gAcc), a = period(1, 0.09), b = period(1, Math.PI / 2);
  const calcOk = (e, v) => { try { return Math.abs(Calc.evaluate(e) - v) < 0.05; } catch (x) { return false; } }, throws = e => { try { Calc.evaluate(e); return false; } catch (x) { return true; } };
  return [['계산기: 저장통 식', calcOk('π×1.5²×2×750÷1000', 10.6), ''], ['계산기: 음수', calcOk('−3+5', 2), ''], ['계산기: 0 나누기·잘못된 식', throws('1÷0') && throws('2××3') && throws('(1+2'), ''], ['작은 폭 주기 1% 이내', Math.abs(a / T(1) - 1) < 0.01, a.toFixed(3)], ['길이 4배면 주기 2배', Math.abs(period(2, 0.09) / period(0.5, 0.09) - 2) < 0.01, ''], ['큰 폭은 더 느림', b > a * 1.15, b.toFixed(3)]];
} };
setView(0); resize(); requestAnimationFrame(frame);
if (!flag('intro')) {
  S.cutscene([...S.INTRO,
    { who: '북쪽', mood: 'angry', text: '우리는 40통이나 냈어!' },
    { who: '남쪽', mood: 'angry', text: '우리는 30자루야. 그게 어디가 적어?' },
    { who: '도윤', text: '아침까지 겨울 배급량을 정해야 해. 못 정하면 힘센 쪽이 다 가져갈 거다.' },
    { who: '해온', text: `${G.name}야, 40이 30보다 크다는 건 알지. 40통이 30자루보다 많은지도 아는가?` },
    { who: '나', mood: 'worry', text: '…모릅니다. 통이 얼마만 한지, 자루가 얼마나 무거운지 모르니까요.' },
    { text: '등 뒤에서 창고 문이 닫혔다. 아침까지, 이 안에서 근거를 찾아야 한다.' }
  ], () => { G.flags.intro = true; save(); setView(1); });
}
})();

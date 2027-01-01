/* 3장 「뜨거워진 지구」: 마을 걷기(town-phaser.js) + 대화 단서(clues.js) + 실험 5곳(+선택 도깨비) + 회의
   「지구 장부」(ledger)는 자물쇠 2~4가 함께 쓴다 */
(() => {
const PX = window.PX, S = window.Story, $ = id => document.getElementById(id), C = PX.C, esc = S.esc;
const first = S.read(S.AUTO);
if (!first.ok || S.chapterOf(first.data) !== 'ch03') { location.replace('index.html'); return; }
let G = first.data;
G.pos = G.pos || {}; G.cards3 = G.cards3 || []; G.pots = G.pots || 1;
let town;
const save = () => S.put(S.AUTO, G);
const has = id => !!G.solved['ch03.' + id], flag = id => !!G.flags['c3.' + id], setFlag = id => { G.flags['c3.' + id] = true; };
addEventListener('pagehide', () => { if (!G._drop) { G.pos.ch03 = [town.me.x, town.me.y]; save(); } });

const DATA = window.CH03(flag);
const LOCKS = ['l1', 'l2', 'l3', 'l4', 'l5'];
const TOPIC_OF = { l1: 'heat', l2: 'balance', l3: 'ice', l4: 'green', l5: 'carbon' };
/* 지금 할 일 */
const stage = () => LOCKS.find(k => !has(k)) || (!flag('end') ? 'meet' : 'done');
const reached = k => stage() === 'meet' || stage() === 'done' || LOCKS.indexOf(k) <= LOCKS.indexOf(stage());
const unlocked = topic => topic === 'history' ? has('l4') : reached(Object.keys(TOPIC_OF).find(k => TOPIC_OF[k] === topic));
const book = Clues({ data: DATA, G, save, prefix: 'c3', unlocked, onChange: () => refresh() });

const STATION = { l1: 'pots', l2: 'lamp', l3: 'ice', l4: 'hut', l5: 'grove' };
const GOAL = { l1: '물동이를 햇볕에 두고, 온도가 어디까지 오르는지 재자', l2: '지구가 받는 열과 내보내는 열을 맞춰 보자', l3: '얼음골에서 얼음이 줄면 어떻게 되는지 보자', l4: '셈한 온도와 잰 온도가 다른 까닭을 움막에서 찾자', l5: '공기에 늘어난 탄소가 어디서 왔는지 따져 보자', meet: '도윤과 여름 회의를 열자', done: '3장을 마쳤습니다' };

/* ----- 지구 장부의 셈 ----- */
const SIG = 5.670374e-8, SUN = 1361, EPS = 0.78;
const emit = T => SIG * T ** 4;
const teq = (a, air) => (SUN * (1 - a) / 4 / (SIG * (air ? 1 - EPS / 2 : 1))) ** 0.25;

/* ----- 암호 창 ----- */
const CODE = {
  l1: { name: '자물쇠 1 · 어디까지 뜨거워지나', ans: [54], unit: '℃', q: '검은 동이가 <b>더 오르지 않는</b> 온도는 몇 ℃인가?',
    wrong: { 52: '그때는 아직 오르는 중이었다. 더 뒤의 값을 보자.', 43: '그건 맨 동이야.', 34: '그건 흰 동이야.', 100: '끓지 않았어. 잰 표를 보자.' } },
  l2: { name: '자물쇠 2 · 받는 만큼 내보내는 온도', ans: [254, 255], unit: 'K', q: '공기가 없다고 치면, 지구는 <b>몇 K</b>에서 받는 만큼 내보내는가?',
    wrong: { 238: '238은 받아서 내보내야 하는 단위 면적당 복사 일률(W/m²)야. 그만큼 내보내는 온도를 눈금판에서 찾자.', 278: '받은 햇빛의 30%가 반사된다는 점을 빠뜨렸어.', 279: '받은 햇빛의 30%가 반사된다는 점을 빠뜨렸어.', 340: '340은 고루 편 햇빛(W/m²)이야. 반사를 빼고, 온도를 찾자.', 953: '953을 둥근 지구에 고루 펴야 해. 그림자와 겉넓이의 비를 보자.', '-18': '맞는 온도인데, K로 적자. 섭씨온도에 273.15를 더해.' } },
  l3: { name: '자물쇠 3 · 얼음이 줄면', ans: [259], unit: 'K', q: '반사율이 0.30에서 <b>0.25</b>로 내려가면, 새로 멈추는 온도는 <b>몇 K</b>인가?',
    wrong: { 255: '255 K는 얼음이 줄기 전이야. 반사율 0.25로 다시 셈하자.', 4: '오른 폭 말고 새 온도(K)를 적자.', 5: '오른 폭 말고 새 온도(K)를 적자.', 238: '그건 얼음이 줄기 전의 에너지야.' } },
  l4: { name: '자물쇠 4 · 빠진 것', ans: [33, 34], unit: 'K', q: '잰 지구의 평균 온도는, 공기가 없다고 셈한 온도보다 <b>몇 K</b> 높은가?',
    wrong: { 15: '15 ℃는 잰 온도 그 자체야. 셈한 온도와의 차를 적자.', 288: '288 K는 잰 온도야. 셈한 255 K를 빼자.', 255: '그건 셈한 온도야. 잰 온도와의 차를 적자.', 3: '−18 ℃와 15 ℃ 사이의 차를 다시 보자.' } }
};
const calc = (insert, back, question) => Calc.open({ sources: book.sources(), insert, back, question });
function codePanel(id, prefill = '') {
  const L = CODE[id], dialBtn = id === 'l2' || id === 'l3' ? '<button data-act="dial">🌡️ 온도 눈금판</button>' : '';
  S.modal('🔒 ' + L.name, `<p>${L.q}</p><div class="code"><input id="code" type="text" inputmode="${id === 'l2' ? 'text' : 'decimal'}" autocomplete="off" aria-label="암호"><span style="align-self:center">${L.unit}</span><button class="primary" data-act="ok">확인</button></div><div class="react" id="react"></div><div class="btns"><button data-act="calc">🧮 계산기</button>${dialBtn}<button data-act="book">📚 단서첩</button></div>`, {
    ok: () => {
      const x = $('code').value.trim().replace('−', '-').replace(',', '.').replace(new RegExp('\\s*' + L.unit + '$', 'i'), ''); if (!x) return;
      const n = Number(x);
      if (L.ans.some(a => Math.abs(a - n) < 0.5)) return solve(id);
      $('react').textContent = L.wrong[n] || (id === 'l2' && n > 290 ? '눈금판 밖이야. 햇빛을 4로 나누고 반사를 뺐는지 보자.' : '아직 아니야. 단서첩을 다시 살펴보자.'); SFX.play('wrong');
    },
    calc: () => calc(v => codePanel(id, String(Math.round(+v * 10) / 10)), () => codePanel(id), L.q),
    dial: () => { const v = $('code').value; dialPanel(() => codePanel(id, v)); },
    book: () => { const v = $('code').value; book.book(TOPIC_OF[id], () => codePanel(id, v)); }
  });
  $('code').value = prefill;
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopPropagation(); document.querySelector('#modal [data-act="ok"]').click(); } });
}
/* 온도 눈금판: 1 K 간격의 표를 손잡이로 */
let dialT = 270;
function dialPanel(back) {
  S.modal('🌡️ 온도 눈금판', `<p>공기가 없을 때, 땅 1 m²가 1초에 <b>내보내는</b> 에너지. 손잡이로 온도를 골라 본다.</p><p class="big" id="dv"></p><input type="range" id="dial" min="250" max="290" step="1" value="${dialT}" aria-label="온도(K)"><div class="btns"><button data-act="m">◀ 1 K</button><button data-act="p">1 K ▶</button><button class="primary" data-act="back">↩ 돌아가기</button></div>`, {
    m: () => set(dialT - 1), p: () => set(dialT + 1), back: () => back()
  });
  const set = v => { dialT = Math.max(250, Math.min(290, v)); $('dial').value = dialT; $('dv').textContent = `${dialT} K → ${emit(dialT).toFixed(1)} W/m²`; };
  $('dial').oninput = e => set(+e.target.value); set(dialT);
}

const EVIDENCE = { l1: '받는 열과 내보내는 열이 같으면 온도가 멈춘다', l2: '공기가 없다면 지구는 약 255 K(−18 ℃)', l3: '얼음이 줄면 더 흡수해 더 더워진다 (약 4 K)', l4: '온실 기체 덕분에 33 K 더 따뜻하다', l5: '늘어난 탄소는 태운 땅속 연료에서 왔다', demon: '[사고 실험] 가려내는 일도 공짜가 아니다' };
const AFTER = {
  l1: [{ text: '해는 계속 비추는데, 온도는 54 ℃에서 멈췄다.' }, { who: '진', mood: 'worry', text: '…끓지는 않네. 왜 멈추지?' }, { who: '나', text: '뜨거워질수록 내보내는 것도 많아지는 것 같습니다. 그러다 받는 만큼이 되면.' }, { who: '해온', mood: 'smile', text: '그럼 동이 자리에 지구를 놓아 보세. 등불 탁자로 오게.' }],
  l2: [{ text: '셈은 말한다. 지구의 평균은 영하 18 ℃.' }, { who: '단비', mood: 'worry', text: '영하라고? 벼가 말라 죽는 여름에?' }, { who: '해온', text: '셈이 틀렸거나, 빠뜨린 것이 있거나. 먼저 얼음골에 가 보세. 땅이 변하면 셈도 변하니.' }],
  l3: [{ text: '얼음이 준 만큼 땅은 햇빛을 더 삼키고, 삼킨 만큼 얼음은 또 줄었다.' }, { who: '미르', text: '열이 열을 부르는 거네. 병이 번지는 것 같아.' }, { who: '해온', text: '그런데 셈은 아직 차갑기만 하네. 실제 지구는 15 ℃일세. 움막에 가 보세.' }],
  l4: [{ text: '셈에서 빠진 것은 공기였다.' }, { who: '진', mood: 'smile', text: '움막이랑은 까닭이 다르다는 거지. 알았어.' }, { who: '해온', text: '이 따뜻함이 없었다면 우리는 얼어 살 수 없었을 걸세. 문제는 그것이 짧은 동안에 더 짙어진 데 있지.' },
    { bg: 'heat', text: '그날 밤, 서린의 궤짝 밑바닥에서 낡은 기록 묶음이 나왔다. [공상] 너른시, 2040년부터 2100년대까지의 여름.' },
    { who: '서린', text: '병원은 환자 때문에 식히는 기계를 끌 수 없었다. 공장은 일하는 사람들 때문에, 집집마다는 아이와 노인 때문에.' },
    { who: '서린', text: '누구도 나쁜 마음이 아니었다. “우리만 끄면 우리만 손해.” 모두가 그렇게 말하고 다음 해로 미뤘다.' },
    { text: '방이 시원해질수록 바깥은 더 뜨거워졌고, 뜨거워질수록 기계를 더 돌렸다.' },
    { bg: 'archive', who: '나', mood: 'worry', text: '얼음골에서 본 고리와 닮았습니다. 사람의 일에도 되먹임이 있었네요.' },
    { who: '해온', text: '[역사] 함께 쓰는 것은 망가지기 쉽다고 쓴 학자가 있었고, 사람들이 규칙을 세워 지켜 낸 곳을 찾아다닌 학자도 있었네. 둘 다 적어 두게.' },
    { who: '해온', text: '그럼 그들이 공기에 보탠 것이 어디서 왔는지 세어 보세. 그루터기 숲으로.' }],
  l5: [{ text: '새로 생긴 것은 없었다. 땅속에 있던 것이 자리를 옮겼을 뿐.' }, { who: '단비', text: '그 자리에 도로 묻을 수는 없어?' }, { who: '해온', text: '묻히는 데 수백만 년이 걸린 것을 백여 년 만에 꺼냈네. 쉽지는 않지.' }, { who: '도윤', text: '까닭은 알았네. 이제 솔재가 무엇을 할지 정하세. 광장으로 오게.' }]
};
function solve(id) {
  G.solved['ch03.' + id] = true;
  if (!G.cards3.includes(EVIDENCE[id])) G.cards3.push(EVIDENCE[id]);
  save(); S.close(); SFX.play('solve'); refresh();
  if (id === 'l4') { book.add('w1'); book.add('w2'); } // 과거 도시 기록
  const [card, who, quiz] = DATA.checks[id];
  S.cutscene(AFTER[id], () => book.choose(who, quiz, () => { book.add(card); refresh(); S.toast('자동 저장했습니다.'); }));
}

/* ----- 공용 그리기 도구 ----- */
const canvas = (id, w, h, label) => `<canvas class="mini" id="${id}" width="${w}" height="${h}" role="img" aria-label="${label}"></canvas>`;
const echoBtn = '<button data-act="echo">📟 메아리에게 묻기</button>';
let reopen = null;
const echo = text => () => S.talk([['메아리', text]], () => reopen && reopen());
function station(title, html, acts) {
  const m = document.querySelector('#modal .mbody'), at = m && m.querySelector('.station') ? m.scrollTop : 0, again = reopen; // 단서첩을 보고 하던 실험으로 돌아온다
  S.modal(title, `<div class="station">${html}</div>`, { book: () => book.book(TOPIC_OF[stage()], again), ...acts });
  const n = document.querySelector('#modal .mbody'); if (n) n.scrollTop = at;
}
function live(cv, draw, interactive = false) { // 창이 닫히거나 다시 그려지면 저절로 멈춘다
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let last = null;
  const step = t => { if (!cv.isConnected) return; const dt = last === null ? 0 : Math.min(0.05, (t - last) / 1000); last = t; draw(still ? 0 : t, still && !interactive ? 1 : dt); requestAnimationFrame(step); };
  draw(0, 0); requestAnimationFrame(step);
}

/* ----- 지구 장부: 햇빛이 들어오고(노랑), 반사되고(흰색), 땅이 적외선을 낸다(빨강) ----- */
function flow(g, x, y0, y1, w, color, t) { // 굵기 w 의 화살. 점선이 흐르는 쪽으로 움직인다
  const down = y1 > y0, top = Math.min(y0, y1), len = Math.abs(y1 - y0), h = Math.max(1, Math.round(w)), off = Math.floor(t / 60) % 8;
  PX.r(g, x - h / 2, top, h, len, color);
  for (let k = 0; k < len; k += 8) { const y = down ? top + (k + off) % len : top + len - 1 - (k + off) % len; PX.r(g, x - h / 2, y, h, 2, 'rgba(0,0,0,.35)'); }
  for (let k = 0; k < 4; k++) PX.r(g, x - h / 2 - 3 + k, down ? y1 - 4 + k : y1 + 3 - k, h + 6 - 2 * k, 1, color);
}
function ledger(g, t, st) { // st = { a, air, T }
  PX.r(g, 0, 0, 160, 100, C.night); PX.disc(g, 16, 8, 6, '#ffd36a');
  const ice = Math.round((st.a - 0.2) / 0.1 * 70); // 반사율만큼 눈밭
  PX.r(g, 0, 82, 140, 18, '#4a5a32'); PX.r(g, 0, 82, ice, 6, '#eef2f4'); PX.r(g, ice, 82, 30, 4, '#776d62');
  flow(g, 30, 4, 78, 340 / 36, '#ffd36a', t);                       // 들어온 햇빛
  flow(g, 52, 78, 6, st.a * 340 / 36, '#f4f1e8', t);                // 반사
  const up = emit(st.T), e = st.air ? EPS : 0;
  if (st.air) {
    PX.r(g, 0, 40, 140, 9, 'rgba(120,180,220,.35)'); for (let x = 4; x < 140; x += 13) PX.r(g, x, 43 + x % 3, 2, 2, '#cfe8f2');
    flow(g, 88, 78, 50, up / 36, '#ff7a5a', t); flow(g, 88, 38, 6, up * (1 - e / 2) / 36, '#ff7a5a', t); flow(g, 118, 50, 78, up * e / 2 / 36, '#ff9a7a', t);
  } else flow(g, 96, 78, 6, up / 36, '#ff7a5a', t);
  const h = Math.max(3, Math.min(80, Math.round((st.T - 235) / 60 * 80)));           // 온도 막대
  PX.box(g, 147, 8, 7, 84, '#2a221a'); PX.r(g, 147, 92 - h, 7, h, '#e8603c'); PX.disc(g, 150, 93, 5, '#e8603c');
}
const LEGEND = '<p class="small">노랑 햇빛 · 흰색 반사 · 빨강 적외선. 화살이 굵을수록 많다. <b>공기를 한 층, 지구 전체를 온도 하나로 본 모형</b>이다.</p>';
/* st.T 는 멈추는 온도로 천천히 따라간다 */
function runLedger(st, onFrame) {
  const cv = $('lg'), g = cv.getContext('2d');
  live(cv, (t, dt) => { st.T += (teq(st.a, st.air) - st.T) * Math.min(1, dt * 1.4); if (Math.abs(teq(st.a, st.air) - st.T) < 0.05) st.T = teq(st.a, st.air); ledger(g, t, st); if (onFrame) onFrame(); });
}
const nums = st => { if ($('ln')) $('ln').innerHTML = `흡수한 햇빛 <b>${(SUN * (1 - st.a) / 4).toFixed(0)}</b> · 우주로 나감 <b>${(emit(st.T) * (st.air ? 1 - EPS / 2 : 1)).toFixed(0)}</b> W/m²<br>땅의 온도 <b>${Math.round(st.T) - 273} ℃</b>`; };

/* ----- 1. 물동이 마당 ----- */
const POTS = [['흰 동이', '#e8e4d8', [20, 25, 29, 32, 33, 34, 34, 34]], ['맨 동이', '#8a5a34', [20, 28, 34, 38, 41, 43, 43, 43]], ['검은 동이', '#2a2a30', [20, 32, 41, 48, 52, 54, 54, 54]]];
const clock = i => { const m = 540 + i * 30; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
DATA.cards.pm = { topic: 'heat', sec: '관찰', from: '마루가 잰 것', text: '30분마다 잰 물 온도(℃), 9:00부터<br>' + POTS.map(p => `${p[0]} ${p[2].join(' · ')}`).join('<br>') };
function potsPanel() {
  reopen = potsPanel;
  const n = G.pots, done = n >= 8;
  station('🪣 물동이 마당', `<p>같은 동이 셋에 같은 물. 색만 다르다. ${done ? '낮이 다 갔다.' : '30분씩 지나며 온도를 재자.'}</p>${canvas('pc', 160, 70, '흰, 맨, 검은 물동이와 온도 막대')}
    <div class="btns">${done ? '<button class="primary" data-act="go">🔒 어디까지 오르는지 정하기</button>' : '<button class="primary" data-act="t">⏱ 30분 지나기</button>'}<button data-act="book">📚 단서첩</button>${echoBtn}</div>
    <table class="tbl"><tr><th>시각</th>${POTS.map(p => `<th>${p[0]}(℃)</th>`).join('')}</tr>${Array.from({ length: n }, (_, i) => `<tr><td>${clock(i)}</td>${POTS.map(p => `<td>${p[2][i]}</td>`).join('')}</tr>`).join('')}</table>`,
    { t: () => { G.pots++; if (G.pots >= 8) { setFlag('pots.done'); book.add('pm'); } save(); SFX.play('tick'); potsPanel(); refresh(); }, go: () => codePanel('l1'), echo: echo('검은 것은 햇빛을 계속 받잖아. 그러니 온도도 끝없이 오르지. 해 질 때까지 두면 끓을걸!') });
  const g = $('pc').getContext('2d');
  live($('pc'), t => {
    PX.r(g, 0, 0, 160, 70, '#6a86b0'); PX.r(g, 0, 56, 160, 14, C.floor); PX.disc(g, 146, 9 + Math.abs(4 - n), 6, '#ffd36a');
    POTS.forEach((p, i) => {
      const x = 14 + i * 48, temp = p[2][n - 1], h = Math.round((temp - 10) * 0.9);
      PX.box(g, x, 34, 24, 22, p[1]); PX.r(g, x + 2, 36, 20, 3, C.water); PX.box(g, x + 30, 14, 4, 42, C.paper); PX.r(g, x + 30, 56 - h, 4, h, '#d8452c');
      if (temp > 30) for (let k = 0; k < 3; k++) { const y = 30 - ((t / 90 + k * 7) % 18); PX.r(g, x + 5 + k * 7 + Math.sin(y / 3) * 2, y, 1, 3, `rgba(255,240,220,${Math.min(.8, (temp - 28) / 30)})`); }
    });
  });
}

/* ----- 2. 등불 탁자 ----- */
function lampPanel() {
  reopen = lampPanel;
  const disk = flag('disk'), skin = flag('skin'), solved = has('l2');
  const st = { a: 0.30, air: false, T: 250 }; let run = false;
  station('🏮 등불 탁자', `<p>[사고 실험] 등불은 해, 반지름 10 cm 공은 지구. ① 공이 <b>빛을 받는 넓이</b>와 ② <b>겉 전체의 넓이</b>를 재자.</p>${canvas('bc', 160, 70, '등불, 공, 벽에 생긴 그림자')}
    <div class="btns"><button data-act="d">${disk ? '✔ ' : ''}① 그림자 원판 재기</button><button data-act="s">${skin ? '✔ ' : ''}② 겉을 종이로 싸서 재기</button></div>
    <div class="clue">${disk ? '그림자 원판: <b>314</b> cm²' : '① 아직'}<br>${skin ? '공 겉에 붙인 종이: <b>1256</b> cm²' : '② 아직'}</div>
    <div class="btns">${disk && skin ? '<button class="primary" data-act="go">🔒 멈추는 온도 정하기</button>' : ''}<button data-act="dial">🌡️ 온도 눈금판</button><button data-act="book">📚 단서첩</button>${echoBtn}</div>
    ${solved ? `<p><b>지구 장부</b> · 셈한 것이 맞는지 차가운 땅에서 시작해 보자.</p>${canvas('lg', 160, 100, '지구가 받는 햇빛과 내보내는 적외선')}<div class="btns"><button class="primary" data-act="run">▶ 돌려 보기</button></div><div class="clue" id="ln"></div>${LEGEND}` : ''}`,
    {
      d: () => { setFlag('disk'); measured(); }, s: () => { setFlag('skin'); measured(); },
      go: () => codePanel('l2'), dial: () => dialPanel(lampPanel),
      run: () => { if (run) { st.T = 180; return; } run = true; st.T = 180; runLedger(st, () => nums(st)); },
      echo: echo('햇빛이 1361이니까 지구의 1 m²마다 1361이 들어오지. 그만큼 내보내려면 뜨겁겠는걸? 눈금판에는 없네, 하하.')
    });
  function measured() { if (flag('disk') && flag('skin')) book.add('bm'); save(); SFX.play('item'); lampPanel(); }
  const g = $('bc').getContext('2d');
  live($('bc'), t => {
    PX.r(g, 0, 0, 160, 70, C.night); PX.lantern(g, 16, 30, t);
    for (let y = -13; y <= 13; y += 6.5) { PX.line(g, 24, 34 + y * 0.3, 66, 34 + y, 'rgba(255,211,106,.45)'); }
    PX.disc(g, 80, 34, 14, '#3f6a32'); PX.disc(g, 76, 30, 5, '#3d7fa0'); PX.r(g, 86, 22, 7, 24, 'rgba(0,0,0,.35)');
    PX.r(g, 118, 4, 3, 62, C.paper); PX.r(g, 118, 19, 3, 31, '#0b0807');
    if (flag('disk')) { PX.disc(g, 140, 34, 14, '#0b0807'); for (let k = -12; k <= 12; k += 4) { PX.r(g, 128, 34 + k, 25, 1, 'rgba(232,220,192,.35)'); PX.r(g, 140 + k, 22, 1, 25, 'rgba(232,220,192,.35)'); } }
    if (flag('skin')) for (let k = -12; k <= 12; k += 4) { const w = Math.floor(Math.sqrt(196 - k * k)); PX.r(g, 80 - w, 34 + k, w * 2 + 1, 1, '#e8dcc0'); }
  });
  if (solved) { const g2 = $('lg').getContext('2d'); ledger(g2, 0, st); }
}
DATA.cards.bm = { topic: 'balance', sec: '관찰', from: '마루가 잰 것', text: '공이 빛을 받는 넓이(그림자 원판) <b>314</b> cm², 공 겉 전체 <b>1256</b> cm². 겉이 원판의 <b>4</b>배.' };

/* ----- 3. 얼음골: 되먹임 (온도 숫자는 숨긴다) ----- */
const iceSt = { a: 0.30, air: false, T: teq(0.30, false) }; let auto = false;
function icePanel(msg = '') {
  reopen = () => icePanel();
  const ready = flag('ice.loop');
  station('🏔️ 얼음골 전망대', `<p><b>지구 장부</b> · 얼음 한 조각을 녹여 보고, <b>‘저절로 녹기’</b>를 끈 때와 켠 때를 견주자. <span class="small">[공상·설명용] 변화를 실제보다 크게 잡았다.</span></p>${canvas('lg', 160, 100, '얼음이 줄며 온도 막대가 오르는 지구 장부')}
    <p class="big" id="alb">반사율 ${iceSt.a.toFixed(2)}</p><div class="react ok" id="react">${msg}</div>
    <div class="btns"><button data-act="melt">🪨 얼음 한 조각 녹이기</button><button data-act="auto" class="${auto ? 'on' : ''}">얼음이 저절로 녹기: ${auto ? '켬' : '끔'}</button><button class="primary" data-act="next">한 바퀴 ▶</button><button data-act="reset">처음으로</button></div>
    <div class="btns">${ready ? '<button class="primary" data-act="go">🔒 새 온도 정하기</button>' : ''}<button data-act="dial">🌡️ 온도 눈금판</button><button data-act="book">📚 단서첩</button>${echoBtn}</div>${LEGEND}`,
    {
      melt: () => { if (iceSt.a < 0.3) return say('한 조각은 이미 녹였다. 이제 ‘한 바퀴’를 눌러 지켜보자.'); iceSt.a = 0.29; SFX.play('tick'); say('바위가 드러났다. 온도 막대를 보자.'); },
      auto: () => { auto = !auto; icePanel(auto ? '이제 더워지면 얼음이 따라 녹는다.' : '얼음은 손으로 녹일 때만 준다.'); },
      next: () => {
        if (iceSt.a >= 0.3) return say('아직 아무 일도 없다. 먼저 얼음 한 조각을 녹여 보자.');
        if (!auto) return say('온도는 새 자리에서 멈춰 있다. 얼음이 저절로 녹지는 않으니까.');
        if (iceSt.a <= 0.251) return say('녹을 얼음이 다했다. 반사율 0.25에서 멈췄다.');
        iceSt.a = Math.round((iceSt.a - 0.01) * 100) / 100; SFX.play('tick'); say('더워진 만큼 얼음이 또 녹았고, 땅은 햇빛을 더 삼켰다.');
        if (iceSt.a <= 0.251 && !flag('ice.loop')) { setFlag('ice.loop'); save(); SFX.play('item'); icePanel('처음 녹인 것은 한 조각인데, 반사율은 0.25까지 내려갔다. 새 온도는 몇 K일까?'); }
      },
      reset: () => { iceSt.a = 0.30; icePanel('얼음을 처음으로 되돌렸다.'); },
      go: () => codePanel('l3'), dial: () => dialPanel(() => icePanel()),
      echo: echo('조금 더워지면 조금 더 더워지고 끝나! 얼음 한 조각 녹은 걸로 무슨 일이 나겠어.')
    });
  function say(m) { $('react').textContent = m; $('alb').textContent = '반사율 ' + iceSt.a.toFixed(2); }
  runLedger(iceSt);
}

/* ----- 4. 비닐 움막: 온실 ----- */
const hutSt = { a: 0.30, air: false, T: teq(0.30, false) };
function hutPanel(msg = '') {
  reopen = () => hutPanel();
  const ready = flag('door') && flag('air'); let open = false, temp = 38;
  station('⛺ 비닐 움막', `<p>① 햇볕 드는 움막의 문을 열어 본다.</p>${canvas('hc', 160, 56, '비닐 움막과 온도계')}<div class="btns"><button data-act="door">🚪 문 열기 / 닫기</button></div>
    <p>② <b>지구 장부</b>에 공기 한 층을 켜고 끈다. 햇빛은 그대로다.</p>${canvas('lg', 160, 100, '공기층이 있을 때와 없을 때의 지구 장부')}<div class="clue" id="ln"></div>
    <div class="btns"><button class="${hutSt.air ? 'on' : ''}" data-act="air">공기층: ${hutSt.air ? '켬' : '끔'}</button></div><div class="react ok" id="react">${msg}</div>
    <div class="btns">${ready ? '<button class="primary" data-act="go">🔒 얼마나 따뜻해졌나</button>' : ''}<button data-act="book">📚 단서첩</button>${echoBtn}</div>${LEGEND}`,
    {
      door: () => { open = !open; SFX.play('door'); if (open && !flag('door')) { setFlag('door'); save(); if (flag('air')) return hutPanel('문을 여니 해는 그대로인데 식는다. 움막은 더운 공기를 가둔 것.'); } $('react').textContent = open ? '문을 여니 햇볕은 그대로인데 식는다. 움막은 더운 공기가 못 나가게 막은 것이다.' : '문을 닫으니 다시 더워진다.'; },
      air: () => { hutSt.air = !hutSt.air; const first = !flag('air'); if (hutSt.air) { setFlag('air'); save(); } hutPanel(hutSt.air ? '적외선이 공기에 붙잡혔다가, 절반은 다시 아래로 내려온다. 지구에는 뚜껑도 문도 없다.' : first ? '' : '공기가 없으면 땅이 낸 적외선이 곧장 나간다.'); },
      go: () => codePanel('l4'),
      echo: echo('온실은 유리가 열을 가둬서 따뜻해. 지구도 똑같아! 공기가 유리 뚜껑이야.')
    });
  const g = $('hc').getContext('2d');
  live($('hc'), (t, dt) => {
    temp += ((open ? 29 : 38) - temp) * Math.min(1, dt * 1.5);
    PX.r(g, 0, 0, 160, 56, '#6a86b0'); PX.r(g, 0, 46, 160, 10, C.floor); PX.disc(g, 14, 10, 6, '#ffd36a');
    for (let k = 0; k <= 22; k++) { const w = Math.round(Math.sqrt(484 - k * k) * 2); PX.r(g, 70 - w, 46 - k, w * 2, 1, 'rgba(230,240,255,.45)'); }
    PX.box(g, 104, 28, 12, 17, open ? C.k : 'rgba(200,220,240,.8)'); [46, 60, 76, 88].forEach(x => { PX.r(g, x, 38, 1, 8, '#2f5a2a'); PX.disc(g, x, 37, 3, '#4a7a38'); });
    if (open) for (let k = 0; k < 4; k++) { const x = 110 + ((t / 40 + k * 9) % 30); PX.r(g, x, 30 + k * 3 - (x - 110) / 4, 4, 1, '#ffb4a0'); }
    const h = Math.round((temp - 20) * 1.8); PX.box(g, 146, 8, 5, 38, C.paper); PX.r(g, 146, 46 - h, 5, h, '#d8452c');
  });
  runLedger(hutSt, () => nums(hutSt));
}

/* ----- 5. 그루터기 숲: 탄소 장부 ----- */
let fossil = 0;
const STORES = [['공기', 6], ['바다', 4], ['숲과 흙', 0]];
function grovePanel(msg = '') {
  reopen = () => grovePanel();
  const sum = 10 + fossil, need = ['c1', 'c5', 'c6'].filter(k => !flag('k.' + k));
  const seen = [flag('k.c1'), flag('k.c5'), flag('k.c6')];
  station('🌲 그루터기 숲 · 탄소 장부', `<p>1850년 무렵부터 2020년대까지 <b>늘거나 준 양</b>이다(덩이). 땅속 연료 칸을 채워 <b>모두 더해 0</b>이 되게 하자.</p>${canvas('kc', 160, 76, '공기, 바다, 숲과 흙, 땅속 연료 네 저장고')}
    <table class="tbl"><tr><th>저장고</th><th>늘고 준 양</th></tr>${STORES.map((s, i) => `<tr><td>${s[0]}</td><td>${seen[i] ? (s[1] ? '+' + s[1] : '0') : '? (기록을 찾자)'}</td></tr>`).join('')}<tr><td>땅속 연료</td><td><button data-act="m" aria-label="한 덩이 빼기">−</button> <b>${fossil > 0 ? '+' : ''}${fossil}</b> <button data-act="p" aria-label="한 덩이 더하기">+</button></td></tr></table>
    <div class="react ok" id="react">${msg || (need.length ? '빈칸은 서린의 일지에서 찾자.' : sum === 0 ? '장부가 맞았다. 생기거나 사라진 탄소는 없다.' : `모두 더하면 ${sum > 0 ? '+' : ''}${sum}. 탄소는 새로 생기지 않는다.`)}</div>
    <div class="btns">${!need.length && sum === 0 ? '<button class="primary" data-act="go">🔒 늘어난 탄소는 어디서 왔나</button>' : ''}<button data-act="book">📚 단서첩</button>${echoBtn}</div>`,
    {
      m: () => { fossil = Math.max(-12, fossil - 1); SFX.play('tick'); grovePanel(); }, p: () => { fossil = Math.min(4, fossil + 1); SFX.play('tick'); grovePanel(); },
      go: () => sourcePanel(), echo: echo('숲이 숨을 쉬잖아! 밤에 나무가 내뿜은 게 쌓여서 공기에 늘어난 거야.')
    });
  const g = $('kc').getContext('2d');
  live($('kc'), t => {
    PX.r(g, 0, 0, 160, 76, C.night); PX.r(g, 0, 46, 160, 30, '#32261c');
    const box = (x, y, label, n, color) => { PX.box(g, x, y, 30, 22, '#120e0a'); for (let i = 0; i < n; i++) PX.disc(g, x + 4 + (i % 5) * 6, y + 18 - Math.floor(i / 5) * 6, 2, color); PX.r(g, x, y - 3, 30, 2, label); };
    box(8, 14, '#8fd0e6', seen[0] ? 6 : 0, '#c8ccd4'); box(46, 14, '#3d7fa0', seen[1] ? 4 : 0, '#6fb0e0'); box(84, 14, '#4a7a38', 0, '#4a7a38'); box(120, 50, '#8a5a34', Math.max(0, -fossil), '#777');
    if (fossil < 0) for (let k = 0; k < Math.min(5, -fossil); k++) { const f = (t / 2400 + k / 5) % 1; PX.r(g, 134 - f * 100, 46 - Math.sin(f * Math.PI) * 30, 2, 2, '#c8ccd4'); }
  });
}
function sourcePanel(msg = '') {
  reopen = () => sourcePanel();
  const opts = [['forest', '숲과 흙이 내뿜었다'], ['sea', '바다에서 올라왔다'], ['fuel', '땅속에 묻혀 있던 연료를 태운 데서 왔다'], ['new', '사람이 늘면서 새로 생겼다']];
  const why = { forest: '숲과 흙은 전체로 거의 그대로였어. 거기서 나왔다면 줄었어야지.', sea: '바다에도 오히려 늘었어(더 산성). 바다에서 나왔다면 줄었어야 해.', new: '탄소는 생기거나 사라지지 않고 자리만 옮겨.' };
  station('🔒 자물쇠 5 · 어디에서 왔나', `<p>공기에 늘어난 탄소는 <b>어디에서</b> 왔는가?</p><div class="choices">${opts.map(o => `<button data-act="o" data-k="${o[0]}">${o[1]}</button>`).join('')}</div><div class="react" id="react">${msg}</div><div class="btns"><button data-act="back">↩ 장부로</button><button data-act="book">📚 단서첩</button></div>`,
    { o: b => { if (b.dataset.k === 'fuel') return solve('l5'); SFX.play('wrong'); $('react').textContent = why[b.dataset.k]; }, back: () => grovePanel() });
}

/* ----- 선택. 맥스웰의 도깨비 ----- */
const balls = Array.from({ length: 12 }, (_, i) => { const fast = i % 2 === 0, side = i < 6 ? 0 : 1; return { x: side ? 90 + (i * 11) % 60 : 10 + (i * 13) % 60, y: 8 + (i * 17) % 70, vx: (i % 3 ? 1 : -1) * (fast ? 34 : 14), vy: (i % 4 < 2 ? 1 : -1) * (fast ? 24 : 9), fast }; });
const sorted = () => balls.filter(b => (b.x > 80) === b.fast).length;
function demonPanel() {
  reopen = demonPanel;
  let open = false, seen = 0;
  station('😈 맥스웰의 도깨비 (선택)', `<p>[사고 실험] 빠른 알갱이(빨강)는 <b>오른쪽</b>, 느린 알갱이(파랑)는 <b>왼쪽</b>으로. 문을 <b>누르고 있는 동안</b>만 열린다. 12개 가운데 10개를 가려 보자.</p>${canvas('dc', 160, 90, '두 칸의 방과 가운데 문')}<p class="big" id="dn"></p>
    <div class="btns"><button class="primary" id="gate" data-act="x">🚪 누르고 있으면 열린다</button><button data-act="book">📚 단서첩</button></div><div class="react ok" id="react">${flag('demon') ? '이미 가려 보았다.' : ''}</div>`, { x: () => {} });
  const cv = $('dc'), g = cv.getContext('2d'), gate = $('gate');
  gate.onpointerdown = e => { gate.setPointerCapture(e.pointerId); open = true; }; gate.onpointerup = gate.onpointercancel = () => { open = false; };
  gate.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); open = true; } }; gate.onkeyup = () => { open = false; };
  gate.style.touchAction = 'none';
  let done = false;
  live(cv, (t, dt) => {
    balls.forEach(b => {
      const nx = b.x + b.vx * dt; let y = b.y + b.vy * dt;
      const cross = (b.x - 80) * (nx - 80) <= 0;
      if (cross && !(open && y > 30 && y < 60)) b.vx = -b.vx; else { if (cross) seen++; b.x = nx; }
      if (b.x < 3) { b.x = 3; b.vx = Math.abs(b.vx); } if (b.x > 157) { b.x = 157; b.vx = -Math.abs(b.vx); }
      if (y < 3) { y = 3; b.vy = Math.abs(b.vy); } if (y > 87) { y = 87; b.vy = -Math.abs(b.vy); } b.y = y;
    });
    PX.r(g, 0, 0, 160, 90, C.night); PX.r(g, 79, 0, 3, 30, C.iron); PX.r(g, 79, 60, 3, 30, C.iron); if (!open) PX.r(g, 80, 30, 1, 30, C.flame);
    balls.forEach(b => PX.disc(g, Math.round(b.x), Math.round(b.y), 2, b.fast ? '#ff7a5a' : '#6fb0e0'));
    const n = sorted(); $('dn').textContent = `제자리 ${n}/12 · 도깨비의 공책 ${seen}줄`;
    if (n >= 10 && !done && !flag('demon')) {
      done = true; setFlag('demon'); if (!G.cards3.includes(EVIDENCE.demon)) G.cards3.push(EVIDENCE.demon); save(); refresh(); SFX.play('solve'); S.close();
      S.talk([['해온', '일 하나 하지 않고 한쪽을 뜨겁게 만든 것처럼 보이지. 그러면 열이 저절로 갈라지지 않는다는 규칙이 깨지네.'], ['해온', '그런데 도깨비는 보고, 적어야 하네. 공책은 끝없이 늘고, 지우는 데에는 반드시 열이 나가지. 가려내는 일도 공짜가 아니라는 것이 오늘날의 답일세.'], ['서린의일지', '“[역사] 1867년 맥스웰이 편지에 처음 적었다. ‘도깨비’라는 이름은 1874년에 붙었다.”']]);
    }
  }, true);
}

/* ----- 회의 ----- */
const PLANS = [['roof', '지붕을 희게 칠한다', '여름에 집이 덜 달아오른다', '겨울에는 햇볕을 덜 받아 춥다'], ['forest', '그늘 숲을 가꾼다', '그늘과 물, 탄소를 함께 얻는다', '자라는 데 여러 해가 걸리고 밭이 줄어든다'], ['burn', '태울 것을 줄인다 (겨울 난방 배급)', '공기에 탄소를 덜 보탠다', '겨울이 춥고, 솔재만으로는 지구에 티가 나지 않는다'], ['own', '직접 만든 안', '', '']];
function council() {
  if (flag('end')) return S.talk([['도윤', `우리가 고른 것: ${esc(G.meeting3?.title || '')}`], ['서린의일지', '“셈은 틀릴 수 있다. 그러니 적어 두고, 다시 재어라.”']]);
  if (stage() !== 'meet') return S.talk([DATA.idle.doyun]);
  const picked = new Set(); let plan = null;
  S.modal('🗓️ 여름 회의', `<p>도윤: “검은 지붕은 겨울에 따뜻하네. 그것도 잊지 말게.”</p><p>① 근거 카드를 <b>두 장 이상</b> 내야 발언할 수 있다.</p><div class="cards">${G.cards3.map((c, i) => `<button data-act="c" data-i="${i}">${esc(c)}</button>`).join('')}</div><p>② 어떤 안을 내겠는가? 정답은 없다.</p><div class="cards">${PLANS.map(p => `<button data-act="p" data-k="${p[0]}">${p[1]}</button>`).join('')}</div><div id="pinfo" class="clue" hidden></div><textarea id="own" rows="3" maxlength="300" placeholder="직접 만든 안과 근거를 적어 보세요" hidden></textarea><div class="react" id="react"></div><div class="btns"><button class="primary" data-act="say">발언하기</button></div>`, {
    c: b => { const i = +b.dataset.i; if (picked.has(i)) picked.delete(i); else picked.add(i); b.classList.toggle('on'); },
    p: b => { plan = PLANS.find(p => p[0] === b.dataset.k); document.querySelectorAll('[data-act="p"]').forEach(x => x.classList.toggle('on', x === b)); $('own').hidden = plan[0] !== 'own'; $('pinfo').hidden = plan[0] === 'own'; $('pinfo').innerHTML = `얻는 것: ${plan[2]}<br>잃는 것: ${plan[3]}`; },
    say: () => {
      if (picked.size < 2) return $('react').textContent = '근거 카드를 두 장 이상 골라야 한다.';
      if (!plan) return $('react').textContent = '안을 하나 고르자.';
      const own = $('own').value.trim(); if (plan[0] === 'own' && own.length < 10) return $('react').textContent = '어떤 안인지 조금 더 적어 보자.';
      G.meeting3 = { plan: plan[0], title: plan[1], own: plan[0] === 'own' ? own : '', cards: [...picked].map(i => G.cards3[i]) }; setFlag('end'); save(); S.close(); SFX.play('door'); refresh();
      S.cutscene([
        { bg: 'maru', who: '도윤', text: `‘${plan[1]}’. 해 보고, 내년에 다시 따져 보세.` },
        { who: '진', text: '그런데 옛 바다는 얼음이 녹아서 찼다며. 바다에 떠 있던 얼음 말이지?' },
        { who: '나', text: '잔에 얼음을 띄워 보겠습니다. 1장에서 밀도를 잰 것처럼요.' },
        { text: '얼음이 다 녹아도 잔의 물높이는 거의 그대로였다. [사실] 뜬 얼음은 밀어내고 있던 만큼의 물이 된다.' },
        { who: '해온', text: '[사실] 바다를 올린 것은 땅 위에 있던 얼음이 흘러든 것과, 데워진 물이 부푼 것일세.' },
        { bg: 'climb', text: '며칠 뒤, 산 아래 무너진 옛길에서 녹슨 우편 자루를 찾았다. 그 안에, 길이 끊기기 전 해안에서 올라온 병 편지가 있었다.' },
        { text: '종이에는 물때를 적은 표, 그리고 한 줄. “마실 물이 짭니다.”' },
        { who: '나', mood: 'worry', text: '지금도 거기 사람이 살까요?' },
        { who: '해온', text: '모르네. 편지만으로는 알 수 없지. 가 보아야 하네.' },
        { text: '지도에 갯마을이 나타났다. 3장 「뜨거워진 지구」 끝. 4장 「떨림」은 준비 중입니다.' }
      ], () => Quiz.offer('3', G, save, () => S.toast('자동 저장했습니다.')));
    }
  }, { wide: true });
}

/* ----- 마을의 사람과 장소 ----- */
const NPCS = [
  { id: 'haeon', who: '해온', x: 11, y: 7 }, { id: 'mir', who: '미르', x: 23, y: 6 }, { id: 'doyun', who: '도윤', x: 16, y: 9 },
  { id: 'jin', who: '진', x: 27, y: 8 }, { id: 'danbi', who: '단비', x: 12, y: 15 }
];
const talk = n => () => {
  if (n === 'doyun' && (stage() === 'meet' || stage() === 'done' || !book.waiting('doyun').length)) return council();
  book.talkTo(n, DATA.who[n]);
};
const need = (ok, msg, open) => () => ok() ? open() : S.talk([['해설', msg]]);
const PLACES = {
  pots: { text: '물동이 마당', x: 7, y: 7, lock: 'l1', open: need(() => flag('k.h2'), '빈 동이 셋이 엎어져 있다. 어떻게 견줄지부터 해온에게 물어보자.', potsPanel) },
  lamp: { text: '등불 탁자', x: 17, y: 7, lock: 'l2', open: lampPanel },
  ice: { text: '얼음골 전망대', x: 29, y: 3, lock: 'l3', open: () => icePanel() },
  hut: { text: '비닐 움막', x: 17, y: 14, lock: 'l4', open: () => hutPanel() },
  grove: { text: '그루터기 숲', x: 29, y: 8, lock: 'l5', open: () => grovePanel() },
  box: { text: '도깨비 상자(선택)', x: 18, y: 12, lock: 'demon', open: demonPanel }
};
const here = p => p.lock === 'demon' ? has('l2') : reached(p.lock);
const done = p => p.lock === 'demon' ? flag('demon') : has(p.lock);
const spots = [
  ...NPCS.map(n => ({ id: n.id, text: n.who, o: { x: n.x, y: n.y, act: talk(n.id) } })),
  { id: 'shelf', text: '서린의 일지', o: { x: 14, y: 6, door: true, act: () => book.talkTo('shelf', '서린의일지') } },
  ...Object.entries(PLACES).map(([id, p]) => ({ id, text: p.text, o: { x: p.x, y: p.y, act: () => { if (!here(p)) return S.talk([['해설', '아직은 무엇을 해야 할지 모르겠다. 목표부터 따라가자.']]); p.open(); } } }))
];
/* 장소의 그림 */
function decor(g, ox, oy) {
  const at = (x, y) => [x * 16 - ox, y * 16 - oy];
  let [x, y] = at(7, 7); [['#e8e4d8', -5], ['#8a5a34', 4], ['#2a2a30', 13]].forEach(([c, dx]) => { PX.box(g, x + dx, y + 6, 6, 7, c); PX.r(g, x + dx + 1, y + 7, 4, 2, C.water); });
  [x, y] = at(17, 7); PX.box(g, x - 2, y + 7, 20, 4, C.wood); PX.r(g, x, y + 11, 2, 4, C.woodD); PX.r(g, x + 14, y + 11, 2, 4, C.woodD); PX.disc(g, x + 11, y + 3, 3, '#3f6a32'); PX.box(g, x + 1, y, 4, 6, C.flameD); PX.r(g, x + 2, y + 2, 2, 3, C.flame);
  [x, y] = at(29, 3); PX.disc(g, x + 8, y + 10, 9, '#776d62'); PX.disc(g, x + 5, y + 7, 5, '#eef2f4'); PX.disc(g, x + 13, y + 12, 2, '#eef2f4');
  [x, y] = at(17, 14); for (let k = 0; k <= 11; k++) { const w = Math.round(Math.sqrt(121 - k * k)); PX.r(g, x + 8 - w, y + 13 - k, w * 2, 1, k % 4 ? 'rgba(220,235,250,.8)' : C.iron); } PX.box(g, x + 5, y + 7, 6, 7, C.woodD);
  [x, y] = at(29, 8); [[-4, 8], [6, 2], [13, 10]].forEach(([dx, dy]) => { PX.box(g, x + dx, y + dy, 6, 5, C.woodD); PX.disc(g, x + dx + 3, y + dy, 3, C.woodL); });
  [x, y] = at(18, 12); PX.box(g, x + 1, y + 2, 14, 11, C.ironD); PX.r(g, x + 7, y + 2, 2, 11, C.iron); PX.disc(g, x + 4, y + 7, 2, '#6fb0e0'); PX.disc(g, x + 12, y + 7, 2, '#ff7a5a');
}
town = Town({ npcs: NPCS, spots, pos: G.pos.ch03, decor });
const { me } = town;

function refresh() {
  const s = stage();
  $('goal').textContent = '목표 — ' + GOAL[s];
  const next = s === 'meet' ? 'doyun' : STATION[s];
  spots.forEach(sp => {
    const p = PLACES[sp.id], npcTalk = sp.id in DATA.who && book.waiting(sp.id).length > 0;
    sp.b.className = 'hs' + (sp.id === next ? ' todo' : '') + (p && done(p) ? ' done' : '');
    sp.b.textContent = (p && done(p) ? '✔ ' : '') + (npcTalk ? '💬 ' : '') + sp.text;
  });
}

const HELP = '<p><b>🧮 계산</b> · 아래 노란 숫자를 누르면 식에 들어간다. <b>☰ 메뉴</b> · 저장 3칸, 파일 내보내기, 소리.</p><p><b>걷기</b> · 휴대폰·태블릿은 화면의 방향 패드(바닥을 눌러도 간다). PC는 방향키·WASD.</p><p><b>조사</b> · 가까이 가서 ‘조사’ 단추, PC는 Enter·Space.</p><p><b>💬 표시</b> · 새로 물어볼 것이 있는 사람이다. 답은 대화에서 얻는다.</p><p><b>📚 단서첩</b> · 모은 것을 주제별로 묶어 본다. 더 들을 사람도 알려 준다.</p>';
function go(data) { G._drop = true; if (data) S.put(S.AUTO, data); location.href = data ? S.page(data) : 'index.html'; }
const PANELS = {
  inv: () => S.modal('🎒 가방', `<div class="clue">🌡️ 온도계 셋</div>${G.cards3.map(c => `<div class="clue">🗂 ${esc(c)}</div>`).join('')}`),
  book: () => book.book(TOPIC_OF[stage()] || 'history'),
  calc: () => calc(),
  who: () => { const l = spots.filter(s => s.id in DATA.who && book.waiting(s.id).length); S.modal('💬 누구에게 물을까', l.length ? `<p>지금 새로 들을 수 있는 곳:</p>${l.map(s => `<div class="clue">${esc(s.text)}</div>`).join('')}` : '<p>지금은 새로 물을 것이 없다. 장소에서 직접 해 보자.</p>'); }
};
document.querySelectorAll('#bar button').forEach(b => { b.onclick = () => { town.stopKeys(); PANELS[b.dataset.p](); }; });
$('menu').onclick = () => S.modal('☰ 메뉴', `<div class="btns" style="flex-direction:column"><button data-act="save">💾 저장 · 📂 불러오기</button>${SFX.buttons()}<button data-act="help">❓ 조작 방법</button><button data-act="new">✨ 새로 시작 (0장부터)</button><button data-act="title">🏷 첫 화면으로</button></div>`, {
  save: () => { G.pos.ch03 = [me.x, me.y]; S.saveMenu(G, go); }, help: () => S.help(HELP, true),
  bgm: b => { b.textContent = '🎵 배경음 ' + (SFX.toggle('bgm') ? '켬' : '끔'); }, sfx: b => { b.textContent = '🔔 효과음 ' + (SFX.toggle('sfx') ? '켬' : '끔'); },
  new: () => S.ask('지금의 진행을 지우고 0장부터 다시 시작할까요? (칸에 저장한 것은 남습니다)', () => go(S.blank())),
  title: () => { G.pos.ch03 = [me.x, me.y]; save(); location.href = 'index.html'; }
});

window.__game = { get state() { return G; }, me, solid: town.solid, path: town.path, spots, stage, book, DATA, balls };
refresh(); town.start();
if (flag('pots.done') && !book.has('pm')) book.add('pm');
/* 정리 질문 도중에 화면을 닫았으면 다시 묻는다 */
{ const k = LOCKS.find(k => has(k) && !book.has(DATA.checks[k][0])); if (k) { const [card, who, quiz] = DATA.checks[k]; if (k === 'l4') { book.add('w1'); book.add('w2'); } book.choose(who, quiz, () => { book.add(card); refresh(); }); } }
if (!flag('intro')) {
  const prev = { back19: '날짜를 열아흐레 되돌린 달력으로', sowing: '씨 뿌리는 날을 옮겨', leap: '윤일까지 넣은 새 달력으로' }[G.meeting2?.plan] || '하늘을 보고 고른 날에';
  S.cutscene([
    { bg: 'maru', text: `[공상] ${prev} 씨를 뿌린 해의 여름.` },
    { who: '단비', mood: 'worry', text: '날짜는 맞았어. 그런데 이삭이 여물기도 전에 말라 버려. 샘도 줄고.' },
    { who: '도윤', mood: 'worry', text: '올겨울 곳간이 또 걱정이군. 내년에도 이러겠나?' },
    { who: '나', text: '그때 지구는 왜 뜨거워졌습니까?' },
    { who: '해온', text: '좋은 물음에 하나를 더 붙이게. “지금 우리는 그것을 어떻게 아는가?”' },
    { who: '해온', mood: 'smile', text: `${G.name}야, 이번에도 묻고, 재고, 적게.` }
  ], () => { setFlag('intro'); save(); S.help(HELP, true); });
}
})();

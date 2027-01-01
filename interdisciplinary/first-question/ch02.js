/* 2장 「하늘」: 마을 걷기(town-phaser.js) + 대화 단서(clues.js) + 실험 5곳(+선택 셈판) + 회의 */
(() => {
const PX = window.PX, S = window.Story, $ = id => document.getElementById(id), C = PX.C, esc = S.esc;
const first = S.read(S.AUTO);
if (!first.ok || S.chapterOf(first.data) !== 'ch02') { location.replace('index.html'); return; }
let G = first.data;
G.pos = G.pos || {}; G.cards2 = G.cards2 || []; G.sun = G.sun || 0;
let town;
const save = () => S.put(S.AUTO, G);
const has = id => !!G.solved['ch02.' + id], flag = id => !!G.flags['c2.' + id], setFlag = id => { G.flags['c2.' + id] = true; };
addEventListener('pagehide', () => { if (!G._drop) { G.pos.ch02 = [town.me.x, town.me.y]; save(); } });

const DATA = window.CH02(flag);
const LOCKS = ['l1', 'l2', 'l3', 'l4', 'l5'];
const TOPIC_OF = { l1: 'sun', l2: 'motion', l3: 'fall', l4: 'gravity', l5: 'orbit' };
/* 지금 할 일 */
const stage = () => LOCKS.find(k => !has(k)) || (!flag('end') ? 'meet' : 'done');
const reached = k => stage() === k || has(k) || (LOCKS.indexOf(k) < LOCKS.indexOf(stage())) || stage() === 'meet' || stage() === 'done';
const unlocked = topic => topic === 'history' ? has('l1') : topic === 'calc' ? has('l5') : reached(Object.keys(TOPIC_OF).find(k => TOPIC_OF[k] === topic));
const book = Clues({ data: DATA, G, save, prefix: 'c2', unlocked, onChange: () => refresh() });

const STATION = { l1: 'shadow', l2: 'ramp', l3: 'tower', l4: 'hill', l5: 'floor' };
const GOAL = { l1: '하지를 찾아 달력이 며칠 밀렸는지 알아내자', l2: '비탈에서 빨라지는 규칙을 찾자', l3: '망루에서 진의 주장을 따져 보자', l4: '뒷산에서 땅에 닿지 않는 속력을 찾자', l5: '밭 옆 너른 바닥에서 행성의 길을 그리자', meet: '도윤과 달력 회의를 열자', done: '2장을 마쳤습니다' };

/* ----- 암호 창 ----- */
const CODE = {
  l1: { name: '자물쇠 1 · 달력은 며칠 밀렸나', ans: [19], unit: '일', q: '하늘의 하지와 옛 책의 하지를 견주면, 지금 달력은 <b>며칠</b> 앞서 가 있는가?',
    wrong: { 191: '그건 올해 하지가 달력에 적힌 날이야. 옛 책의 값과 견줘야 해.', 172: '그건 옛 책에 적힌 값이야.', 22: '두 날 사이의 반을 셈했군. 한가운데 ‘날짜’를 먼저 정해 보자.', 44: '그건 두 날 사이의 길이야. 그 한가운데가 며칠째일까?' } },
  l4: { name: '자물쇠 4 · 떨어지면서 돌기', ans: [7.9, 8], unit: 'km/s', q: '공기가 없다면, 땅에 닿지 않고 도는 <b>가장 작은 속력</b>은 초속 몇 km인가?',
    wrong: { 4.9: '4.9는 1초에 떨어지는 거리(m)야. 그동안 옆으로 얼마를 가야 할까?', 5: '5는 내려가는 높이(m)야. 그만큼 내려가는 동안 옆으로 간 거리는?', 9.8: '모은 값 가운데 ‘8 km 가면 5 m’를 다시 보자.', 11.2: '그건 아주 떠나 버리는 속력에 가깝군. 가장 작게 해 보자.' } },
  l5: { name: '자물쇠 5 · 화성의 1년', ans: [1.9, 1.87, 1.88], unit: '년', q: '화성의 1년은 지구의 <b>몇 년</b>인가? (소수 첫째 자리)',
    wrong: { 1.5: '거리와 시간이 그냥 비례하진 않았어. T² = a×a×a.', 1.52: '메아리의 말이군. 거리와 시간은 그냥 비례하지 않아.', 3.5: '거기까지는 T²이야. 제곱근이 남았어. (계산기의 √)', 3.51: '거기까지는 T²이야. 제곱근이 남았어.', 2.3: '거리를 두 번만 곱했어. 세 번 곱한 뒤 제곱근.', 2.31: '거리를 두 번만 곱했어.', 1.2: '거리의 제곱근을 구했군. 먼저 세 번 곱하자.', 1.23: '거리의 제곱근을 구했군. 먼저 세 번 곱하자.' } }
};
const calc = (insert, back, question) => Calc.open({ sources: book.sources(), insert, back, question });
function codePanel(id, prefill = '') {
  const L = CODE[id];
  S.modal('🔒 ' + L.name, `<p>${L.q}</p><div class="code"><input id="code" type="text" inputmode="decimal" autocomplete="off" aria-label="암호"><span style="align-self:center">${L.unit}</span><button class="primary" data-act="ok">확인</button></div><div class="react" id="react"></div><div class="btns"><button data-act="calc">🧮 계산기</button><button data-act="book">📚 단서첩</button></div>`, {
    ok: () => {
      const x = $('code').value.trim().replace('−', '-').replace(',', '.').replace(new RegExp('\\s*' + L.unit + '$', 'i'), ''); if (!x) return;
      const n = Number(x);
      if (L.ans.some(a => Math.abs(a - n) < 0.005)) return solve(id);
      $('react').textContent = L.wrong[n] || '아직 아니야. 단서첩을 다시 살펴보자.'; SFX.play('wrong');
    },
    calc: () => calc(v => codePanel(id, v), () => codePanel(id), L.q), book: () => { const v = $('code').value; book.book(TOPIC_OF[id], () => codePanel(id, v)); }
  });
  $('code').value = prefill;
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopPropagation(); document.querySelector('#modal [data-act="ok"]').click(); } });
}

const EVIDENCE = { l1: '달력은 하늘보다 19일 앞서 있다', l2: '비탈의 거리는 시간의 제곱을 따른다 (0.2·t²)', l3: '다르게 떨어지는 것은 공기 때문', l4: '초속 약 8 km면 떨어지면서 돈다', l5: '행성의 주기: T² = a³ (화성 약 1.9년)', l6: '작은 걸음으로 셈해야 내년이 맞는다' };
const AFTER = {
  l1: [{ text: '그림자가 말해 준 것: 달력은 하늘보다 열아흐레 앞서 있다.' }, { who: '단비', mood: 'worry', text: '그럼 내가 씨를 뿌린 건 춘분보다 열아흐레 전이었던 거야?' }, { who: '나', text: '달력은 하루도 빠뜨리지 않으셨습니다. 달력이 하늘을 놓친 겁니다.' }, { who: '진', text: '좋아, 날짜는 그렇다 치고. 앞날을 셈하려면 움직이는 것의 규칙부터 알아야지. 비탈로 와.' }],
  l2: [{ text: '종이 네 번째 ‘딱’과 함께 울렸다.' }, { who: '진', mood: 'angry', text: '두 배 시간에 네 배라고? …그래, 눈앞에서 울렸으니.' }, { who: '해온', mood: 'smile', text: '맞히는 것은 규칙을 안다는 뜻일세. 달력도 결국 맞히는 일이지.' }, { who: '진', text: '그래도 무거운 게 먼저 떨어지는 건 못 뒤집을걸. 망루로 와.' }],
  l3: [{ text: '말이 서로 어긋나면, 처음 가정이 틀린 것이다.' }, { who: '진', text: '던지지도 않고 이겼군. 분한데, 맞아.' }, { who: '해온', text: '땅의 돌이 따르는 규칙을 하늘의 달도 따르는지 보세. 뒷산일세.' }],
  l4: [{ text: '초속 8 km. 떨어지는 만큼 둥근 땅이 달아난다.' }, { who: '진', mood: 'smile', text: '달도 계속 떨어지는 중이었다니.' }, { who: '나', text: '그럼 지구도 해를 향해 떨어지고 있는 겁니까?' }, { who: '해온', mood: 'smile', text: '좋은 질문일세. 밭 옆 너른 바닥에 그 길을 그려 보세.' }],
  l5: [{ text: '거리를 알면 1년의 길이를 안다.' }, { who: '해온', text: '지구의 1년도 그 길 위에서 정해지네. 365일이 아니라 365와 4분의 1에 가깝게.' }, { who: '도윤', text: '좋아. 이제 언제 씨를 뿌릴지, 달력을 어떻게 할지 정하세. 광장으로 오게.' }, { who: '해온', mood: 'smile', text: '더 해 보고 싶으면 셈판이 있네. 안 해도 회의는 열 수 있고.' }]
};
function solve(id) {
  G.solved['ch02.' + id] = true;
  if (!G.cards2.includes(EVIDENCE[id])) G.cards2.push(EVIDENCE[id]);
  save(); S.close(); SFX.play('solve'); refresh();
  const saved = () => { refresh(); S.toast('자동 저장했습니다.'); };
  if (id === 'l6') { book.add('cx'); return S.talk([['해온', '걸음을 잘게 할수록 하늘을 닮는군. 먼 앞날일수록 더 조심해야 하네.']], saved); }
  const [card, who, quiz] = DATA.checks[id];
  S.cutscene(AFTER[id], () => book.choose(who, quiz, () => { book.add(card); saved(); }));
}

/* ----- 공용 그리기 도구 ----- */
const canvas = (id, w, h, label) => `<canvas class="mini" id="${id}" width="${w}" height="${h}" role="img" aria-label="${label}"></canvas>`;
const echoBtn = '<button data-act="echo">📟 메아리에게 묻기</button>';
const echo = text => () => S.talk([['메아리', text]], () => reopen && reopen());
let reopen = null;
const keepScroll = () => { const m = document.querySelector('#modal .mbody'); const at = m && m.querySelector('.station') ? m.scrollTop : 0; return () => { const n = document.querySelector('#modal .mbody'); if (n) n.scrollTop = at; }; };
function station(title, html, acts, opt) {
  const back = keepScroll();
  const again = reopen; // 단서첩을 보고 하던 실험으로 돌아온다
  S.modal(title, `<div class="station">${html}</div>`, { book: () => book.book(TOPIC_OF[stage()], again), ...acts }, opt);
  back();
}
function anim(cv, ms, draw, end) { // 창이 닫히거나 다시 그려지면 저절로 멈춘다
  let t0 = null;
  const run = cv._run = (cv._run || 0) + 1;
  const step = t => { if (!cv.isConnected || cv._run !== run) return; if (t0 === null) t0 = t; const k = Math.min(1, (t - t0) / ms); draw(k); if (k < 1) requestAnimationFrame(step); else if (end) end(); };
  requestAnimationFrame(step);
}

/* ----- 1. 그림자 마당 ----- */
const DAYS = [151, 160, 169, 178, 187, 195, 204, 213, 222, 231], TRUE_SOLSTICE = 191;
const shadowCm = day => Math.round(1000 * Math.tan((36 - 23.44 * Math.cos(2 * Math.PI * (day - TRUE_SOLSTICE) / 365.24)) * Math.PI / 180)) / 10;
const sunCard = () => { if (flag('sun.done')) book.add('sm'); };
DATA.cards.sm = { topic: 'sun', sec: '관찰', from: '마루가 잰 것', text: '정오 그림자(달력 날짜 → cm)<br>' + DAYS.map(d => `${d}일째 ${shadowCm(d).toFixed(1)}`).join('<br>') };
function shadowPanel() {
  reopen = shadowPanel;
  const n = G.sun, done = n >= DAYS.length, day = DAYS[Math.max(0, n - 1)];
  station('☀️ 그림자 마당', `<p>1 m 말뚝의 <b>정오</b> 그림자를 며칠마다 잰다. ${done ? '열 번 모두 쟀다.' : n ? `다음은 달력 <b>${DAYS[n]}</b>일째.` : `달력 <b>${DAYS[0]}</b>일째부터.`}</p>${canvas('sc', 160, 74, '말뚝과 그림자')}
    <div class="btns">${done ? '' : '<button class="primary" data-act="m">📍 그림자 끝에 표시하기</button>'}${done ? '<button class="primary" data-act="go">🔒 며칠 밀렸는지 셈하기</button>' : ''}<button data-act="book">📚 단서첩</button>${echoBtn}</div>
    <table class="tbl"><tr><th>달력 날짜</th><th>그림자(cm)</th></tr>${DAYS.slice(0, n).map(d => `<tr><td>${d}일째</td><td>${shadowCm(d).toFixed(1)}</td></tr>`).join('') || '<tr><td colspan="2">아직 잰 것이 없다</td></tr>'}</table>`,
    { m: () => { G.sun++; if (G.sun >= DAYS.length) setFlag('sun.done'); save(); SFX.play('item'); sunCard(); shadowPanel(); refresh(); }, go: () => codePanel('l1'), echo: echo('여름은 지구가 해에 가까이 가서 덥지! 그러니 그림자도 가까워서 짧아지는 거야.') });
  const g = $('sc').getContext('2d'), L = n ? shadowCm(day) : 0;
  PX.r(g, 0, 0, 160, 74, C.night); PX.r(g, 0, 56, 160, 18, C.floor);
  PX.r(g, 40, 16, 3, 40, C.woodD);                                 // 1 m = 40 px
  if (n) { const tip = 42 + Math.round(L * 1.6); PX.r(g, 43, 56, tip - 42, 3, '#120c08'); PX.r(g, tip, 50, 1, 10, C.flame); PX.line(g, 41, 16, tip, 56, '#c9a03a'); const k = Math.max(0, 40 - L); PX.disc(g, Math.round(41 - (tip - 41) * 0.35), Math.round(16 - 4 - k * 0.3) + 2, 4, '#ffd36a'); }
  DAYS.slice(0, n).map(shadowCm).forEach(v => PX.r(g, 42 + Math.round(v * 1.6), 64, 1, 4, C.paper));
}

/* ----- 2. 비탈 ----- */
const RAMP_X = m => 10 + m * 34, RAMP_Y = m => 16 + m * 9.5;
function ramp(g, ball, marks, bell, t = 0) {
  PX.r(g, 0, 0, 160, 66, C.night);
  { const a = 0.55 * Math.cos(Math.PI * t), px = 138, x = Math.round(px + 24 * Math.sin(a)), y = Math.round(3 + 24 * Math.cos(a)); PX.r(g, px - 6, 2, 13, 2, C.stone); PX.line(g, px, 3, x, y, C.paper); PX.disc(g, x, y, 3, C.flameD); } PX.line(g, RAMP_X(0), RAMP_Y(0) + 4, RAMP_X(4.2), RAMP_Y(4.2) + 4, C.wood);
  for (let m = 0; m <= 4; m++) { PX.r(g, RAMP_X(m), RAMP_Y(m) + 6, 1, 3, C.paper); }
  marks.forEach(m => PX.r(g, RAMP_X(m), RAMP_Y(m) - 6, 1, 9, '#f4f1e8'));
  if (bell !== null) { PX.disc(g, Math.round(RAMP_X(bell)), Math.round(RAMP_Y(bell) - 10), 4, C.flame); }
  PX.disc(g, Math.round(RAMP_X(ball)), Math.round(RAMP_Y(ball)), 4, '#c8ccd4');
}
function rampPanel(msg = '') {
  reopen = () => rampPanel();
  if (flag('ramp.marked')) return bellPanel(msg);
  let start = null, marks = [], lastTick = 0;
  station('📐 비탈 · 분필 표시', `<p>공을 놓으면 진자가 <b>1초</b>마다 ‘딱’ 한다. 진자가 <b>끝에 닿을 때</b>(‘딱’) <b>분필 긋기</b>를 누르자. 세 번.</p>${canvas('rc', 160, 66, '비탈을 구르는 공')}<p class="big" id="tick">딱 0번</p><div class="react" id="react">${msg}</div>
    <div class="btns"><button class="primary" data-act="roll">⚪ 공 놓기</button><button data-act="chalk">✏️ 분필 긋기</button><button data-act="book">📚 단서첩</button>${echoBtn}</div>`,
    {
      roll: () => {
        marks = []; lastTick = 0; start = performance.now(); $('react').textContent = '';
        const cv = $('rc');
        anim(cv, 3600, k => {
          if (start === null) return;
          const t = k * 3.6, n = Math.min(3, Math.floor(t));
          if (n > lastTick) { lastTick = n; SFX.play('tick'); $('tick').textContent = `딱 ${n}번`; }
          ramp(g, 0.2 * t * t, marks, null, t);
        }, () => { if (marks.length < 3) $('react').textContent = `표시 ${marks.length}개. ‘딱’ 소리에 맞춰 다시 해 보자.`; });
      },
      chalk: () => {
        if (start === null) return;
        const t = (performance.now() - start) / 1000, n = Math.round(t);
        if (n < 1 || n > 3 || Math.abs(t - n) > 0.35) { $('react').textContent = '소리와 조금 어긋났다.'; return; }
        const m = Math.round(2 * n * n) / 10; if (marks.includes(m)) return;
        marks.push(m); SFX.play('item'); ramp(g, m, marks, null, t);
        if (marks.length === 3) { start = null; setFlag('ramp.marked'); save(); rampPanel('표시 완료: 처음부터 0.2 · 0.8 · 1.8 m. (간격은 0.2 · 0.6 · 1.0)'); }
      },
      echo: echo('두 배 시간이면 두 배 거리! 4초면 2.4 m에서 종이 울릴 거야. 내 말이 맞아.')
    });
  const g = $('rc').getContext('2d'); ramp(g, 0, [], null);
}
let bellAt = 2;
function bellPanel(msg = '') {
  reopen = () => bellPanel();
  station('🔔 비탈 · 종 놓기', `<p><b>자물쇠 2</b> · 공을 놓은 뒤 <b>4초</b>(네 번째 ‘딱’)에 공이 닿을 자리에 종을 놓자.</p>${canvas('rc', 160, 66, '비탈과 종')}
    <label class="rng">종의 자리 <output id="bv">${bellAt.toFixed(1)} m</output><input type="range" id="bell" min="0.4" max="4" step="0.1" value="${bellAt}" aria-label="종의 자리(m)"></label><div class="react" id="react">${msg}</div>
    <div class="btns"><button class="primary" data-act="go">⚪ 굴려 보기</button><button data-act="calc">🧮 계산기</button><button data-act="book">📚 단서첩</button>${echoBtn}</div><div class="clue">분필 표시: 1초 0.2 m · 2초 0.8 m · 3초 1.8 m</div>`,
    {
      go: () => {
        const cv = $('rc'), hit = Math.sqrt(bellAt / 0.2); let rung = false, last = 0;
        $('react').textContent = '';
        anim(cv, 4600, k => {
          const t = k * 4.6, n = Math.min(4, Math.floor(t));
          if (n > last) { last = n; SFX.play('tick'); }
          if (!rung && t >= hit) { rung = true; SFX.play('item'); $('react').textContent = '🔔 딸랑!'; }
          ramp(g, Math.min(4.2, 0.2 * t * t), [0.2, 0.8, 1.8], bellAt, t);
        }, () => {
          if (has('l2')) return;
          if (Math.abs(bellAt - 3.2) < 0.051) return solve('l2');
          $('react').textContent = bellAt < 3.2 ? '종이 네 번째 ‘딱’보다 먼저 울렸다. 공은 4초에 더 멀리 간다.' : '네 번째 ‘딱’이 지난 뒤에 울렸다. 조금 위쪽이다.';
        });
      },
      calc: () => calc(null, () => bellPanel(), '공을 놓은 뒤 <b>4초</b>에 공이 닿는 거리(m)는?'),
      echo: echo('두 배 시간이면 두 배 거리! 2초에 0.8 m니까 4초면 1.6 m야.')
    });
  const g = $('rc').getContext('2d'); ramp(g, 0, [0.2, 0.8, 1.8], bellAt);
  $('bell').oninput = e => { bellAt = +e.target.value; $('bv').textContent = bellAt.toFixed(1) + ' m'; ramp(g, 0, [0.2, 0.8, 1.8], bellAt); };
}

/* ----- 3. 망루 ----- */
const DROPS = [['stone', '큰 돌 · 작은 돌', ['큰 돌', '작은 돌'], [1.3, 1.32], 0], ['cloth', '펼친 붕대 · 뭉친 붕대', ['펼친 붕대', '뭉친 붕대'], [2.9, 1.34], 1]];
const SLIDE = [['soil', '흙바닥', 14], ['wood', '나무 마루', 40], ['ice', '언 개울', 118]];
function towerPanel(msg = '') {
  reopen = () => towerPanel();
  const ready = flag('drop.stone') && flag('drop.cloth') && flag('slide');
  let guess = null, pick = null;
  station('🗼 망루', `<p>① 무엇을 떨어뜨릴지 고르고, <b>먼저 닿을 것을 예측</b>한 뒤 떨어뜨리자.</p><div class="cards">${DROPS.map(d => `<button data-act="pick" data-k="${d[0]}">${flag('drop.' + d[0]) ? '✔ ' : ''}${d[1]}</button>`).join('')}</div><div class="cards" id="guess"></div>${canvas('tc', 160, 96, '떨어지는 두 물건')}<div class="react" id="react">${msg}</div>
    <p>② 같은 힘으로 돌을 밀고 손을 뗀다.</p><div class="cards">${SLIDE.map(s => `<button data-act="slide" data-k="${s[0]}">${s[1]}</button>`).join('')}</div>${canvas('mc', 160, 24, '바닥에서 미끄러지는 돌')}
    <div class="btns">${ready ? '<button class="primary" data-act="go">🔒 진의 말 따져 보기</button>' : ''}<button data-act="book">📚 단서첩</button>${echoBtn}</div>`,
    {
      pick: b => {
        pick = DROPS.find(d => d[0] === b.dataset.k); guess = null;
        document.querySelectorAll('[data-act="pick"]').forEach(x => x.classList.toggle('on', x === b));
        $('guess').innerHTML = `<span>먼저 닿는 것:</span>${[...pick[2], '거의 같이'].map((n, i) => `<button data-act="g" data-i="${i}">${n}</button>`).join('')}`;
      },
      g: b => {
        if (!pick) return; guess = +b.dataset.i;
        const [key, , names, times, answer] = pick, cv = $('tc'), g = cv.getContext('2d'), correct = key === 'stone' ? 2 : 1;
        const paint = sec => {
          PX.r(g, 0, 0, 160, 96, C.night); PX.r(g, 0, 90, 160, 6, C.floor); PX.r(g, 4, 6, 10, 84, C.woodD);
          [50, 112].forEach((x, i) => {
            const fall = t => Math.min(1, (t / times[i]) ** (times[i] > 2 ? 1.15 : 2));
            for (let s = 0.4; s < sec; s += 0.4) PX.r(g, x, Math.round(8 + fall(s) * 78), 2, 1, '#6a7498');
            const y = Math.round(8 + fall(sec) * 78), wide = key === 'cloth' && i === 0, rad = key === 'stone' ? (i ? 3 : 6) : 4;
            if (wide) PX.box(g, x - 9, y - 1, 20, 3, C.paper); else PX.disc(g, x + 1, y, rad, key === 'stone' ? '#9aa0a8' : C.paper);
          });
        };
        $('react').textContent = '';
        anim(cv, times[0] > 2 ? 2900 : 1500, k => paint(k * Math.max(...times)), () => {
          setFlag('drop.' + key); save(); SFX.play('item');
          towerPanel(key === 'stone' ? `${guess === correct ? '예측대로' : '예측과 달리'} 큰 돌과 작은 돌은 거의 같이 닿았다.` : `${guess === correct ? '예측대로' : '예측과 달리'} ${names[answer]}가 먼저 닿았다. 무게는 똑같다.`);
        });
      },
      slide: b => {
        const s = SLIDE.find(v => v[0] === b.dataset.k), cv = $('mc'), g = cv.getContext('2d');
        anim(cv, 600 + s[2] * 12, k => { PX.r(g, 0, 0, 160, 24, C.night); PX.r(g, 0, 18, 160, 6, s[0] === 'ice' ? '#7fc0d8' : s[0] === 'wood' ? C.wood : C.floor); PX.disc(g, Math.round(12 + s[2] * (1 - (1 - k) ** 2)), 13, 5, '#9aa0a8'); },
          () => { setFlag('slide.' + s[0]); if (SLIDE.every(v => flag('slide.' + v[0])) && !flag('slide')) { setFlag('slide'); save(); return towerPanel('바닥이 매끄러울수록 멀리 간다. 아무것도 붙잡지 않는다면?'); } save(); });
      },
      go: () => paradox(), echo: echo('무거울수록 빨라! 깃털을 봐. 그러니 두 돌을 묶으면 두 배로 빨라지지.')
    });
  const g = $('tc').getContext('2d'); PX.r(g, 0, 0, 160, 96, C.night); PX.r(g, 0, 90, 160, 6, C.floor); PX.r(g, 4, 6, 10, 84, C.woodD);
  const h = $('mc').getContext('2d'); PX.r(h, 0, 0, 160, 24, C.night); PX.r(h, 0, 18, 160, 6, C.floor);
}
const PARA = { a: '“무거운 돌이 더 빨리 떨어진다”고 해 보자.', b: '묶은 돌은 더 무거우니, 큰 돌 혼자보다 빨라야 한다.', c: '느린 작은 돌이 뒤에서 붙잡으니, 큰 돌 혼자보다 느려야 한다.', d: '둘 다 참일 수는 없다. 처음 가정이 틀렸다.', e: '그러니 작은 돌이 더 빨리 떨어진다.' };
function paradox(order = [], msg = '') {
  reopen = () => paradox();
  station('🔒 자물쇠 3 · 묶은 돌', `<p>[사고 실험] 큰 돌과 작은 돌을 끈으로 묶었다. 진의 말이 왜 스스로 어긋나는지 <b>네 문장</b>을 차례로 누르자.</p><div class="choices">${['c', 'e', 'a', 'd', 'b'].map(k => `<button data-act="s" data-k="${k}" ${order.includes(k) ? 'disabled' : ''}>${PARA[k]}</button>`).join('')}</div><div class="clue">${order.length ? order.map((k, i) => `${i + 1}. ${PARA[k]}`).join('<br>') : '아직 고르지 않았다.'}</div><div class="react" id="react">${msg}</div><div class="btns"><button data-act="reset">다시 고르기</button><button data-act="book">📚 단서첩</button></div>`,
    {
      s: b => {
        const next = [...order, b.dataset.k];
        if (next.length < 4) return paradox(next);
        if (next[0] === 'a' && [next[1], next[2]].sort().join() === 'b,c' && next[3] === 'd') return vacuum();
        SFX.play('wrong'); paradox([], next.includes('e') ? '그건 가정만 뒤집은 말이야. 두 가지 결과가 부딪히는 것을 보여야 해.' : '먼저 가정을 세우고, 거기서 나오는 두 결과를 견준 다음 결론.');
      },
      reset: () => paradox()
    });
}
function vacuum() {
  book.choose('해온', { ask: '마지막으로 하나. 공기도 마찰도 없는 곳에서 옳은 것은?', options: [['펼친 붕대와 뭉친 붕대는 같이 닿고, 밀어 놓은 돌은 그대로 간다', true, ''], ['뭉친 붕대가 여전히 먼저 닿고, 돌은 곧 선다', false, '붕대를 붙든 것은 공기였고, 돌을 붙든 것은 바닥이었네.'], ['붕대는 같이 닿지만, 밀지 않으면 돌은 곧 선다', false, '언 개울을 떠올려 보게. 붙잡는 것이 줄수록 어땠나?']] }, () => solve('l3'));
}

/* ----- 4. 뒷산 대포 ----- */
let shot = 5;
const trails = [];
function flight(v) { // 지구 반지름을 1, 산 꼭대기 1.03. v 7.9 를 그 높이의 원 속력으로 둔다(산 높이 과장)
  const r0 = 1.03, k = v / 7.9, pts = []; let x = 0, y = r0, vx = k / Math.sqrt(r0), vy = 0, hit = false, away = false;
  for (let i = 0, ang = 0; i < 6000; i++) {
    const dt = 0.004, r3 = Math.hypot(x, y) ** 3, before = Math.atan2(x, y);
    vx -= x / r3 * dt; vy -= y / r3 * dt; x += vx * dt; y += vy * dt;
    let d = Math.atan2(x, y) - before; if (d < -Math.PI) d += 2 * Math.PI; if (d > Math.PI) d -= 2 * Math.PI; ang += d;
    if (i % 6 === 0) pts.push([x, y]);
    const r = Math.hypot(x, y); if (r < 0.999) { hit = true; break; } if (r > 3.4) { away = true; break; } if (ang >= 2 * Math.PI) break;
  }
  pts.push([x, y]); return { pts, hit, away };
}
function hillPanel(msg = '') {
  reopen = () => hillPanel();
  station('⛰️ 뒷산 대포', `<p>공기는 없다고 친다. <b>속력 하나만</b> 바꿔 쏘아 보자. <span class="small">[사고 실험] (산 높이는 크게 과장)</span></p>${canvas('oc', 160, 130, '둥근 지구와 포탄의 자취')}
    <label class="rng">발사 속력 <output id="vv">${shot.toFixed(1)} km/s</output><input type="range" id="v" min="2" max="11.5" step="0.1" value="${shot}" aria-label="발사 속력"></label><div class="react" id="react">${msg}</div>
    <div class="btns"><button class="primary" data-act="fire">💥 쏘기</button><button data-act="go">🔒 가장 작은 속력 정하기</button><button data-act="book">📚 단서첩</button>${echoBtn}</div>`,
    {
      fire: () => {
        const v = shot, f = flight(v), cv = $('oc'); SFX.play('door'); $('react').textContent = '';
        if (!flag('shot')) { setFlag('shot'); save(); refresh(); }
        anim(cv, 1600, k => { paint(); line(f.pts.slice(0, Math.max(2, Math.ceil(f.pts.length * k))), C.flame); }, () => {
          trails.push(f); if (trails.length > 4) trails.shift();
          $('react').textContent = f.hit ? `${v.toFixed(1)} km/s: 땅에 떨어졌다.` : f.away ? (v >= 11.2 ? `${v.toFixed(1)} km/s: 멀리 날아가 돌아오지 않는다.` : `${v.toFixed(1)} km/s: 아주 멀리 갔다가 돌아오는 긴 타원이다.`) : `${v.toFixed(1)} km/s: 땅에 닿지 않고 돌아온다!`;
        });
      },
      go: () => codePanel('l4'), echo: echo('우주에는 중력이 없어서 달이 둥둥 떠 있는 거야. 쏠 필요도 없어.')
    });
  const g = $('oc').getContext('2d'), P = (x, y) => [Math.round(80 + x * 36), Math.round(68 - y * 36)];
  const line = (pts, color) => pts.reduce((a, p) => { const q = P(...p); if (a) PX.line(g, a[0], a[1], q[0], q[1], color); return q; }, null);
  const paint = () => { PX.r(g, 0, 0, 160, 130, C.night); PX.disc(g, 80, 68, 36, '#3f6a32'); PX.disc(g, 68, 60, 9, '#3d7fa0'); PX.disc(g, 94, 82, 7, '#3d7fa0'); PX.r(g, 79, 30, 3, 3, C.stone); trails.forEach(f => line(f.pts, '#6a7498')); };
  paint();
  $('v').oninput = e => { shot = +e.target.value; $('vv').textContent = shot.toFixed(1) + ' km/s'; };
}

/* ----- 5. 기록관 바닥: 타원 ----- */
let ecc = 0.6;
let swept = null; // 부채꼴을 칠한 못 간격
const solveE = (M, e) => { let E = M; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
function floorPanel(msg = '') {
  reopen = () => floorPanel();
  const ready = flag('ellipse') && flag('sweep');
  const got = new Set();
  station('✏️ 너른 바닥', `<p>① 못 두 개에 끈을 걸고, <b>분필을 손가락으로 끌어</b> 한 바퀴 돌리자.</p><label class="rng">못 사이 벌리기<input type="range" id="e" min="0" max="0.8" step="0.05" value="${ecc}" aria-label="못 사이 간격"></label>${canvas('ec', 160, 110, '두 못과 끈으로 그리는 타원')}<div class="react" id="react">${msg}</div>
    <div class="btns">${flag('ellipse') ? '<button class="primary" data-act="run">🌍 행성 돌리기</button>' : ''}${ready ? '<button class="primary" data-act="go">🔒 화성의 1년 셈하기</button>' : ''}<button data-act="book">📚 단서첩</button>${echoBtn}</div>`,
    {
      run: () => {
        const cv = $('ec');
        anim(cv, 5000, k => {
          base(); fan(k); outline(); nail();
          const [x, y] = at(solveE(2 * Math.PI * k, ecc)); PX.disc(g, x, y, 3, '#6fb0e0'); PX.disc(g, fx, 55, 5, '#ffd36a');
        }, () => { swept = ecc; setFlag('sweep'); save(); floorPanel('부채꼴 열두 개는 모양이 달라도 걸린 시간이 같고 넓이도 같다. 해 가까이에서 빠르다.'); });
      },
      go: () => codePanel('l5'), echo: echo('화성은 1.52배 머니까 1년도 1.52년! 간단하지.')
    });
  const cv = $('ec'), g = cv.getContext('2d'), a = 50;
  let b = a * Math.sqrt(1 - ecc * ecc), fx = Math.round(80 + a * ecc);
  const at = E => [Math.round(80 + a * Math.cos(E)), Math.round(55 + b * Math.sin(E))];
  const base = () => PX.r(g, 0, 0, 160, 110, C.floor);
  const outline = () => { for (let i = 0; i < 160; i++) { const [x, y] = at(i / 160 * 2 * Math.PI); PX.r(g, x, y, 1, 1, C.paper); } };
  const nail = () => { PX.disc(g, fx, 55, 2, C.iron); PX.disc(g, 160 - fx, 55, 2, C.iron); };
  const fan = k => { for (let i = 0; i < Math.ceil(k * 12); i++) for (let s = i / 12; s < Math.min(k, (i + 1) / 12); s += 0.004) { const [x, y] = at(solveE(2 * Math.PI * s, ecc)); PX.line(g, fx, 55, x, y, i % 2 ? '#2f4a5a' : '#5a4a2a'); } };
  const paint = E => {
    base(); if (swept === ecc) { fan(1); outline(); nail(); PX.disc(g, fx, 55, 5, '#ffd36a'); return; } got.forEach(i => { const [x, y] = at(i / 48 * 2 * Math.PI); PX.r(g, x - 1, y - 1, 2, 2, C.paper); }); nail();
    const [x, y] = at(E); PX.line(g, fx, 55, x, y, '#c9a03a'); PX.line(g, 160 - fx, 55, x, y, '#c9a03a'); PX.disc(g, x, y, 3, '#f4f1e8');
  };
  paint(0); if (flag('ellipse') && swept !== ecc) outline();
  const drag = e => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 160 - 80, y = (e.clientY - r.top) / r.height * 110 - 55;
    const E = Math.atan2(y / b, x / a), i = Math.round((E + 2 * Math.PI) / (2 * Math.PI) * 48) % 48;
    for (let d = -2; d <= 2; d++) got.add((i + d + 48) % 48);
    paint(E);
    if (got.size >= 46 && !flag('ellipse')) { setFlag('ellipse'); save(); SFX.play('solve'); floorPanel('타원이 그려졌다. 못 두 개가 있는 자리가 초점이고, 해는 그중 한 곳에 있다.'); }
  };
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); drag(e); cv.onpointermove = drag; };
  cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = null; };
  $('e').oninput = e => { ecc = +e.target.value; b = a * Math.sqrt(1 - ecc * ecc); fx = Math.round(80 + a * ecc); got.clear(); paint(0); $('react').textContent = ecc < 0.03 ? '못을 겹치면 원이 된다.' : ''; };
}

/* ----- 6. 셈판(선택) ----- */
const STEPS = [['big', '큰 걸음 (약 90일)', 5.2], ['mid', '중간 걸음 (약 30일)', 1.7], ['small', '작은 걸음 (약 5일)', 0.3]];
function boardPanel(msg = '') {
  reopen = () => boardPanel();
  const one = flag('step1'), two = flag('step2');
  station('🧮 셈판 (선택 과제)', `<p>해를 가운데(0, 0) 두고 행성을 한 걸음씩 옮긴다.<br>한 걸음: <b>새 속도 = 속도 + 끌림</b>, <b>새 자리 = 자리 + 새 속도</b></p>
    <div class="clue">처음: 자리 (10, 0) · 속도 (0, 3)<br>첫 걸음의 끌림 (−0.9, 0) → 새 속도 (−0.9, 3)</div>
    ${one ? '<div class="clue">첫 걸음 뒤 자리 <b>(9.1, 3)</b> · 끌림 (−0.9, −0.3) → 새 속도 (−1.8, 2.7)</div>' : '<div class="code"><span>첫 걸음 뒤 자리 (</span><input id="x1" inputmode="decimal" size="3" aria-label="첫 자리 x"><span>,</span><input id="y1" inputmode="decimal" size="3" aria-label="첫 자리 y"><span>)</span><button class="primary" data-act="s1">확인</button></div>'}
    ${one && !two ? '<div class="code"><span>둘째 걸음 뒤 x =</span><input id="x2" inputmode="decimal" size="4" aria-label="둘째 자리 x"><button class="primary" data-act="s2">확인</button></div>' : ''}
    ${two ? `<p>나머지는 기계에 맡긴다. <b>걸음 크기</b>를 골라 보고, 가장 믿을 만한 것을 정하자.</p><div class="cards">${STEPS.map(s => `<button data-act="run" data-k="${s[0]}">${s[1]}</button>`).join('')}</div>${canvas('bc', 160, 120, '셈한 궤도')}<div class="cards">${STEPS.map(s => `<button data-act="trust" data-k="${s[0]}">${s[1].split(' (')[0]}을 믿는다</button>`).join('')}</div>` : ''}
    <div class="react" id="react">${msg}</div><div class="btns"><button data-act="calc">🧮 계산기</button><button data-act="book">📚 단서첩</button></div>`,
    {
      s1: () => { if (+$('x1').value === 9.1 && +$('y1').value === 3) { setFlag('step1'); save(); return boardPanel('맞았다. 자리에 새 속도를 더했다.'); } SFX.play('wrong'); $('react').textContent = '처음 자리 (10, 0)에 새 속도 (−0.9, 3)를 더해 보자.'; },
      s2: () => { if (Math.abs(+$('x2').value - 7.3) < 0.01) { setFlag('step2'); save(); return boardPanel('맞았다. 이 일을 수백 번 되풀이한다.'); } SFX.play('wrong'); $('react').textContent = '자리 x 9.1에 새 속도의 x(−1.8)를 더해 보자.'; },
      run: b => {
        const h = STEPS.find(s => s[0] === b.dataset.k)[2], cv = $('bc'), g = cv.getContext('2d'), pts = [[10, 0]];
        let x = 10, y = 0, vx = 0, vy = 3;
        for (let t = 0; t < 63; t += h) { const r3 = Math.hypot(x, y) ** 3; vx -= 90 * x / r3 * h; vy -= 90 * y / r3 * h; x += vx * h; y += vy * h; pts.push([x, y]); }
        const P = ([px, py]) => [Math.round(80 + px * 3.6), Math.round(60 - py * 3.6)];
        anim(cv, 1800, k => { PX.r(g, 0, 0, 160, 120, C.night); PX.disc(g, 80, 60, 5, '#ffd36a'); for (let i = 1; i < Math.ceil(pts.length * k); i++) { const a = P(pts[i - 1]), c = P(pts[i]); PX.line(g, a[0], a[1], c[0], c[1], C.paper); PX.r(g, c[0] - 1, c[1] - 1, 2, 2, C.flame); } });
      },
      trust: b => { if (has('l6')) return; if (b.dataset.k === 'small') return solve('l6'); SFX.play('wrong'); $('react').textContent = '세 번 돌렸을 때 길이 제자리로 돌아오는지 다시 보자.'; },
      calc: () => calc(null, () => boardPanel(), '셈판의 값을 더하고 빼 보자.')
    });
  if (two) { const g = $('bc').getContext('2d'); PX.r(g, 0, 0, 160, 120, C.night); PX.disc(g, 80, 60, 5, '#ffd36a'); }
}

/* ----- 회의 ----- */
const PLANS = [['back19', '달력 날짜를 19일 되돌린다', '달력과 하늘이 다시 맞는다', '약속·기록의 날짜를 모두 고쳐야 한다'], ['sowing', '달력은 두고 씨 뿌리는 날만 옮긴다', '당장 혼란이 없다', '해마다 다시 어긋난다'], ['leap', '날짜를 되돌리고 4년마다 하루를 더한다', '오래도록 거의 맞는다', '규칙을 다음 사람에게 가르쳐야 한다'], ['own', '직접 만든 안', '', '']];
function council() {
  if (flag('end')) return S.talk([['도윤', `우리가 고른 것: ${esc(G.meeting2?.title || '')}`], ['서린의일지', '“하늘을 적었거든, 언제 다시 볼지도 적어라.”']], askNext);
  if (stage() !== 'meet') return S.talk([DATA.idle.doyun]);
  if (!flag('sowday')) return S.modal('🌱 먼저 씨 뿌릴 날', `<p>도윤: “회의 전에 이것부터. 올해 남은 씨는 없네. <b>새해</b>에는 하늘의 춘분에 뿌려야 해. 지금 달력으로 <b>며칠째</b>인가?”</p><div class="code"><input id="code" type="text" inputmode="decimal" autocomplete="off" aria-label="날짜"><span style="align-self:center">일째</span><button class="primary" data-act="ok">확인</button></div><div class="react" id="react"></div><div class="btns"><button data-act="calc">🧮 계산기</button><button data-act="book">📚 단서첩</button></div>`, {
    ok: () => { const n = Number($('code').value.trim().replace(/\s*일째?$/, '')); if (n === 98) { setFlag('sowday'); G.cards2.push('새해 씨 뿌리는 날: 옛 달력 98일째'); save(); SFX.play('solve'); S.close(); return S.talk([['단비', '아흔여드레째. 벽에 크게 적어 둘게.']], council); } SFX.play('wrong'); $('react').textContent = n === 79 ? '그게 올해 씨를 잃은 날이야. 달력은 하늘보다 앞서 가고 있어.' : n === 60 ? '거꾸로야. 달력의 날짜가 하늘보다 더 빨리 쌓였어.' : '춘분이 원래 며칠째였는지, 달력이 며칠 앞서는지 단서첩에서 보자.'; },
    calc: () => calc(null, council, '새해 춘분은 옛 달력으로 <b>며칠째</b>인가?'), book: () => book.book('sun')
  });
  const picked = new Set(); let plan = null;
  S.modal('🗓️ 달력 회의', `<p>① 근거 카드를 <b>두 장 이상</b> 내야 발언할 수 있다.</p><div class="cards">${G.cards2.map((c, i) => `<button data-act="c" data-i="${i}">${esc(c)}</button>`).join('')}</div><p>② 어떤 안을 내겠는가? 정답은 없다.</p><div class="cards">${PLANS.map(p => `<button data-act="p" data-k="${p[0]}">${p[1]}</button>`).join('')}</div><div id="pinfo" class="clue" hidden></div><textarea id="own" rows="3" maxlength="300" placeholder="직접 만든 안과 근거를 적어 보세요" hidden></textarea><div class="react" id="react"></div><div class="btns"><button class="primary" data-act="say">발언하기</button></div>`, {
    c: b => { const i = +b.dataset.i; if (picked.has(i)) picked.delete(i); else picked.add(i); b.classList.toggle('on'); },
    p: b => { plan = PLANS.find(p => p[0] === b.dataset.k); document.querySelectorAll('[data-act="p"]').forEach(x => x.classList.toggle('on', x === b)); $('own').hidden = plan[0] !== 'own'; $('pinfo').hidden = plan[0] === 'own'; $('pinfo').innerHTML = `얻는 것: ${plan[2]}<br>잃는 것: ${plan[3]}`; },
    say: () => {
      if (picked.size < 2) return $('react').textContent = '근거 카드를 두 장 이상 골라야 한다.';
      if (!plan) return $('react').textContent = '안을 하나 고르자.';
      const own = $('own').value.trim(); if (plan[0] === 'own' && own.length < 10) return $('react').textContent = '어떤 안인지 조금 더 적어 보자.';
      G.meeting2 = { plan: plan[0], title: plan[1], own: plan[0] === 'own' ? own : '', cards: [...picked].map(i => G.cards2[i]) }; setFlag('end'); save(); S.close(); SFX.play('door'); refresh();
      S.cutscene([
        { bg: 'maru', who: '도윤', text: `‘${plan[1]}’. 그렇게 하지.` },
        { who: '진', text: '내년 춘분에 그림자를 다시 재 보면 누가 맞았는지 알겠군.' },
        { who: '해온', mood: 'smile', text: '달력은 한 번 고치고 끝나는 것이 아닐세. 하늘과 견주는 사람이 있어야 하지.' },
        { bg: 'archive', who: '나', mood: 'smile', text: '해마다 재어 적겠습니다. 다음 사람이 확인할 수 있게.' },
        { text: '2장 「하늘」 끝. 그리고 여름이 왔다.' }
      ], () => Quiz.offer('2', G, save, askNext));
    }
  }, { wide: true });
}

function askNext() { S.ask('3장 「뜨거워진 지구」로 넘어갈까요? (나중에 첫 화면에서도 갈 수 있습니다)', () => { G.pos.ch02 = [town.me.x, town.me.y]; G.chapter = 'ch03'; G._drop = true; const d = { ...G }; delete d._drop; if (S.put(S.AUTO, d)) location.href = 'ch03.html'; }); }

/* ----- 마을의 사람과 장소 ----- */
const NPCS = [
  { id: 'haeon', who: '해온', x: 11, y: 7 }, { id: 'mir', who: '미르', x: 23, y: 6 }, { id: 'doyun', who: '도윤', x: 16, y: 9 },
  { id: 'jin', who: '진', x: 27, y: 8 }, { id: 'danbi', who: '단비', x: 12, y: 15 }
];
const talk = n => () => {
  if (n === 'doyun' && (stage() === 'meet' || stage() === 'done' || !book.waiting('doyun').length)) return council();
  if (n === 'haeon' && stage() === 'l1' && !flag('k.s2')) return book.talkTo(n, '해온');
  book.talkTo(n, DATA.who[n]);
};
const PLACES = {
  shadow: { text: '그림자 마당', x: 7, y: 7, lock: 'l1', open: () => { if (!flag('k.s2')) return S.talk([['해설', '빈 마당이다. 무엇을 재야 할지부터 해온에게 물어보자.']]); shadowPanel(); } },
  ramp: { text: '비탈', x: 29, y: 8, lock: 'l2', open: () => { if (!flag('k.m2')) return S.talk([['해설', '긴 널빤지를 걸친 비탈. 시간을 잴 방법이 먼저 있어야 한다. 해온에게 물어보자.']]); rampPanel(); } },
  tower: { text: '망루', x: 22, y: 11, lock: 'l3', open: () => towerPanel() },
  hill: { text: '뒷산 대포', x: 29, y: 3, lock: 'l4', open: () => hillPanel() },
  floor: { text: '바닥 그림', x: 17, y: 14, lock: 'l5', open: () => floorPanel() },
  board: { text: '셈판(선택)', x: 17, y: 7, lock: 'l6', open: () => { if (!flag('k.c1')) return S.talk([['해설', '빈 셈판. 해온에게 앞날을 셈하는 법을 먼저 물어보자.']]); boardPanel(); } }
};
const here = p => p.lock === 'l6' ? has('l5') : reached(p.lock);
const spots = [
  ...NPCS.map(n => ({ id: n.id, text: n.who, o: { x: n.x, y: n.y, act: talk(n.id) } })),
  { id: 'shelf', text: '서린의 일지', o: { x: 14, y: 6, door: true, act: () => book.talkTo('shelf', '서린의일지') } },
  ...Object.entries(PLACES).map(([id, p]) => ({ id, text: p.text, o: { x: p.x, y: p.y, act: () => { if (!here(p)) return S.talk([['해설', '아직은 무엇을 해야 할지 모르겠다. 목표부터 따라가자.']]); p.open(); } } }))
];
/* 장소의 그림 */
function decor(g, ox, oy) {
  const at = (x, y) => [x * 16 - ox, y * 16 - oy];
  let [x, y] = at(7, 7); PX.disc(g, x + 8, y + 9, 7, '#8c7048'); PX.r(g, x + 7, y - 2, 2, 12, C.woodD);
  [x, y] = at(29, 8); PX.line(g, x - 6, y, x + 20, y + 14, C.wood); PX.line(g, x - 6, y + 1, x + 20, y + 15, C.woodD); PX.disc(g, x - 3, y, 2, '#c8ccd4');
  [x, y] = at(22, 11); PX.box(g, x + 2, y - 26, 12, 8, C.wood); PX.r(g, x + 3, y - 18, 2, 30, C.woodD); PX.r(g, x + 11, y - 18, 2, 30, C.woodD); PX.r(g, x + 3, y - 6, 10, 1, C.woodD);
  [x, y] = at(29, 3); PX.disc(g, x + 8, y + 12, 9, '#6f6a55'); PX.box(g, x + 2, y + 2, 12, 6, C.iron); PX.disc(g, x + 5, y + 10, 3, C.woodD);
  [x, y] = at(17, 14); for (let i = 0; i < 24; i++) PX.r(g, Math.round(x + 8 + 9 * Math.cos(i / 24 * 6.283)), Math.round(y + 8 + 5 * Math.sin(i / 24 * 6.283)), 1, 1, C.paper); PX.r(g, x + 11, y + 7, 2, 2, C.flame);
  [x, y] = at(17, 7); PX.box(g, x + 1, y, 14, 11, '#20302a'); PX.r(g, x + 4, y + 3, 8, 1, C.paper); PX.r(g, x + 4, y + 6, 6, 1, C.paper); PX.r(g, x + 3, y + 11, 1, 4, C.woodD); PX.r(g, x + 12, y + 11, 1, 4, C.woodD);
}
town = Town({ npcs: NPCS, spots, pos: G.pos.ch02, decor });
const { me } = town;

function refresh() {
  const s = stage();
  $('goal').textContent = '목표 — ' + GOAL[s];
  const next = s === 'meet' ? 'doyun' : STATION[s];
  spots.forEach(sp => {
    const p = PLACES[sp.id], npcTalk = sp.id in DATA.who && book.waiting(sp.id).length > 0;
    sp.b.className = 'hs' + (sp.id === next ? ' todo' : '') + (p && has(p.lock) ? ' done' : '');
    sp.b.textContent = (p && has(p.lock) ? '✔ ' : '') + (npcTalk ? '💬 ' : '') + sp.text;
  });
}

const HELP = '<p><b>🧮 계산</b> · 아래 노란 숫자를 누르면 식에 들어간다. <b>☰ 메뉴</b> · 저장 3칸, 파일 내보내기, 소리.</p><p><b>걷기</b> · 휴대폰·태블릿은 화면의 방향 패드(바닥을 눌러도 간다). PC는 방향키·WASD.</p><p><b>조사</b> · 가까이 가서 ‘조사’ 단추, PC는 Enter·Space.</p><p><b>💬 표시</b> · 새로 물어볼 것이 있는 사람이다. 답은 대화에서 얻는다.</p><p><b>📚 단서첩</b> · 모은 것을 주제별로 묶어 본다. 더 들을 사람도 알려 준다.</p>';
function go(data) { G._drop = true; if (data) S.put(S.AUTO, data); location.href = data ? S.page(data) : 'index.html'; }
const PANELS = {
  inv: () => S.modal('🎒 가방', `<div class="clue">🕰️ 1 m 진자</div>${G.cards2.map(c => `<div class="clue">🗂 ${esc(c)}</div>`).join('')}`),
  book: () => book.book(TOPIC_OF[stage()] || 'history'),
  calc: () => calc(),
  who: () => { const l = spots.filter(s => s.id in DATA.who && book.waiting(s.id).length); S.modal('💬 누구에게 물을까', l.length ? `<p>지금 새로 들을 수 있는 곳:</p>${l.map(s => `<div class="clue">${esc(s.text)}</div>`).join('')}` : '<p>지금은 새로 물을 것이 없다. 장소에서 직접 해 보자.</p>'); }
};
document.querySelectorAll('#bar button').forEach(b => { b.onclick = () => { town.stopKeys(); PANELS[b.dataset.p](); }; });
$('menu').onclick = () => S.modal('☰ 메뉴', `<div class="btns" style="flex-direction:column"><button data-act="save">💾 저장 · 📂 불러오기</button>${SFX.buttons()}<button data-act="help">❓ 조작 방법</button><button data-act="new">✨ 새로 시작 (0장부터)</button><button data-act="title">🏷 첫 화면으로</button></div>`, {
  save: () => { G.pos.ch02 = [me.x, me.y]; S.saveMenu(G, go); }, help: () => S.help(HELP, true),
  bgm: b => { b.textContent = '🎵 배경음 ' + (SFX.toggle('bgm') ? '켬' : '끔'); }, sfx: b => { b.textContent = '🔔 효과음 ' + (SFX.toggle('sfx') ? '켬' : '끔'); },
  new: () => S.ask('지금의 진행을 지우고 0장부터 다시 시작할까요? (칸에 저장한 것은 남습니다)', () => go(S.blank())),
  title: () => { G.pos.ch02 = [me.x, me.y]; save(); location.href = 'index.html'; }
});

window.__game = { get state() { return G; }, me, solid: town.solid, path: town.path, spots, stage, book, DATA };
refresh(); town.start();
if (flag('sun.done') && !book.has('sm')) book.add('sm');
/* 정리 질문 도중에 화면을 닫았으면 다시 묻는다 */
{ const k = LOCKS.find(k => has(k) && !book.has(DATA.checks[k][0])); if (k) { const [card, who, quiz] = DATA.checks[k]; book.choose(who, quiz, () => { book.add(card); refresh(); }); } }
if (!flag('intro')) {
  const prev = { bucket: '아랫마을 우물은 쉬고 있고, 앓던 사람들은 일어났다.', boil: '끓여 마신 뒤로 배앓이는 잦아들었다.', dig: '새 우물이 거의 다 되어 간다.' }[G.meeting1?.plan] || '배앓이가 지나간 지 한 해.';
  S.cutscene([
    { bg: 'maru', text: `[공상] ${prev} 그리고 다시 봄.` },
    { who: '단비', mood: 'worry', text: '싹이 다 얼어 죽었어. 달력에 적힌 그날에 뿌렸는데!' },
    { who: '도윤', mood: 'angry', text: '달력이 틀렸다는 건가? 팔십 년을 하루도 안 빼고 세었는데.' },
    { who: '해온', text: '하루도 안 빼고 세었다고 하늘과 맞는 것은 아닐세. 팔십 년 동안 누가 대조해 보았나?' },
    { who: '나', text: '오늘이 며칠인지, 어떻게 알 수 있습니까?' },
    { who: '해온', mood: 'smile', text: `${G.name}야, 그게 이번 질문일세. 사람들에게 묻고, 하늘에게도 묻게.` }
  ], () => { setFlag('intro'); save(); S.help(HELP, true); });
}
})();

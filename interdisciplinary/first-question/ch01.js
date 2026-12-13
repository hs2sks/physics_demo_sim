/* 1장 「물」: 16px 타일 마을, 눌러서 걷기(길찾기)·방향키, 조사·자물쇠·우물 회의 */
(() => {
const PX = window.PX, S = window.Story, $ = id => document.getElementById(id), esc = S.esc;
const first = S.read(S.AUTO);
if (!first.ok || S.chapterOf(first.data) !== 'ch01') { location.replace('index.html'); return; }
let G = first.data; G.chapter = 'ch01';
G.pos = G.pos || {}; G.cards1 = G.cards1 || [];
const save = () => S.put(S.AUTO, G);
const has = id => !!G.solved['ch01.' + id], flag = id => !!G.flags['c1.' + id], setFlag = id => { G.flags['c1.' + id] = true; };
const note = (id, text) => { if (G.notes['c1.' + id] !== text) { G.notes['c1.' + id] = text; save(); } };
addEventListener('pagehide', () => { if (!G._drop) { G.pos.ch01 = [me.x, me.y]; save(); } });
const NPCS = [
  { id: 'haeon', who: '해온', x: 13, y: 7 },
  { id: 'mir', who: '미르', x: 23, y: 6 },
  { id: 'doyun', who: '도윤', x: 16, y: 9 }
];
let town; // 아래에서 만든다
const stepsTo = (from, w) => town.stepsTo(from, w), door = h => town.door(h);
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
const GOAL = { survey: ['골목을 돌며 환자와 쓰는 우물을 적자', null], lock1: ['기록관 앞 해온에게 가자', 'haeon'], lock2: ['해온과 함께 따져 보자', 'haeon'], flow: ['광장 우물의 물살을 재자', 'w1'], lock3: ['광장 우물에서 셈하자', 'w1'], tank: ['언덕 위 물탱크를 살펴보자', 'tank'], lock4: ['치료소 앞 미르에게 가자', 'mir'], meet: ['도윤과 우물 회의를 열자', 'doyun'], done: ['1장을 마쳤습니다 · 도윤에게 가면 2장으로', 'doyun'] };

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
  if (flag('end')) return S.talk([['도윤', `우리가 고른 것: ${esc(G.meeting1?.title || '')}`], ['서린의일지', '“손잡이를 떼자 병이 멈췄다고 말하고 싶어진다. 순서를 확인하라.”']], toNext);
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
        { text: '1장 「물」 끝. 그리고 한 해가 지난다.' }
      ], () => { S.toast('자동 저장했습니다.'); toNext(); });
    }
  }, { wide: true });
}

function toNext() { S.ask('2장 「하늘」로 넘어갈까요?', () => { G.pos.ch01 = [town.me.x, town.me.y]; G.chapter = 'ch02'; save(); G._drop = true; location.href = 'ch02.html'; }); }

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
const HOME_LIST = () => town.HOMES;
const spotList = () => [
  ...NPCS.map(n => ({ id: n.id, text: n.who, o: { x: n.x, y: n.y, act: TALK[n.id] } })),
  ...[['w1', 8, 11, '광장 우물'], ['w2', 25, 14, '동쪽 우물'], ['w3', 8, 20, '아랫마을 우물']].map(([id, x, y, text]) => ({ id, text, o: { x, y, act: TALK[id] } })),
  { id: 'tank', text: '물탱크', o: { x: 10, y: 3, top: 2, act: TALK.tank } }
];
town = Town({ npcs: NPCS, spots: spotList(), pos: G.pos.ch01 });
const { me, spots, HOMES, WELLS } = town;
const wellName = id => WELLS.find(w => w.id === id).name;
/* 골목(집 문 앞) 이름표는 지도를 만든 뒤에 붙인다 */
HOMES.forEach(h => { const s = { id: h.home.id, text: h.home.name, home: h, o: { x: door(h)[0], y: door(h)[1], door: true, act: () => survey(h) } }; const b = document.createElement('button'); b.dataset.spot = s.id; b.onclick = () => town.visit(s.o); $('spots').appendChild(b); s.b = b; spots.push(s); });
function refresh() {
  const [text, who] = GOAL[stage1()];
  $('goal').textContent = '목표 — ' + text + (stage1() === 'survey' ? ` (${surveyed()}/${HOMES.length})` : '');
  spots.forEach(s => { const done = s.home && flag(s.home.home.id); s.b.className = 'hs' + (done ? ' done' : '') + (s.id === who ? ' todo' : ''); s.b.textContent = (done ? '✔ ' : '') + s.text; });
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
document.querySelectorAll('#bar button').forEach(b => { b.onclick = () => { town.stopKeys(); PANELS[b.dataset.p](); }; });
const HELP = '<p><b>걷기</b> · 휴대폰·태블릿은 화면의 방향 패드(바닥을 눌러도 간다). PC는 방향키·WASD.</p><p><b>조사</b> · 가까이 가서 ‘조사’ 단추, PC는 Enter·Space(대화 넘기기도 같다).</p><p><b>말 걸기·조사</b> · 사람·우물·골목 이름표를 누르면 걸어가서 살펴본다. <b>주황색</b> 이름표가 다음에 갈 곳.</p>';
function go(data) { G._drop = true; if (data) S.put(S.AUTO, data); location.href = data ? S.page(data) : 'index.html'; }
$('menu').onclick = () => S.modal('☰ 메뉴', `<div class="btns" style="flex-direction:column"><button data-act="save">💾 저장 · 📂 불러오기</button>${SFX.buttons()}<button data-act="help">❓ 조작 방법</button><button data-act="new">✨ 새로 시작 (0장부터)</button><button data-act="title">🏷 첫 화면으로</button></div>`, {
  save: () => { G.pos.ch01 = [me.x, me.y]; S.saveMenu(G, go); }, help: () => S.help(HELP),
  bgm: b => { b.textContent = '🎵 배경음 ' + (SFX.toggle('bgm') ? '켬' : '끔'); }, sfx: b => { b.textContent = '🔔 효과음 ' + (SFX.toggle('sfx') ? '켬' : '끔'); },
  new: () => S.ask('지금의 진행을 지우고 0장부터 다시 시작할까요? (칸에 저장한 것은 남습니다)', () => go(S.blank())),
  title: () => { G.pos.ch01 = [me.x, me.y]; save(); location.href = 'index.html'; }
});

window.__game = { get state() { return G; }, me, solid: town.solid, path: town.path, spots, stepsTo, HOMES, WELLS, door, table };
setFlag('d.start'); refresh(); town.start();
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

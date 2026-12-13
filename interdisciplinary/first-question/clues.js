/* 대화로 단서를 모으고, 주제별로 묶어 보는 '단서첩'.
   data = { topics:[{id,name}], cards:{id:{topic,sec,from,text}}, talks:[{id,npc,topic,q,need(),lines:[[who,text]],quiz:{ask,options:[[글,맞음?,반응]]},gives}] , idle:{npc:[who,text]} } */
window.Clues = ({ data, G, save, prefix, unlocked, onChange, extra = () => [] }) => { // extra(주제) → [[갈래, 출처, 글(html)]] 노트·일지
  const S = window.Story, key = id => prefix + '.' + id, esc = S.esc;
  const has = id => !!G.flags[key('k.' + id)];
  const add = id => { if (has(id)) return; G.flags[key('k.' + id)] = true; save(); window.SFX.play('item'); S.toast('📚 단서첩에 적었습니다 · ' + data.topics.find(t => t.id === data.cards[id].topic).name); if (onChange) onChange(); };
  const face = who => (window.PX && window.PX.face(who)) || '💬';
  const open = t => unlocked(t.topic) && !has(t.gives) && (!t.need || t.need());
  const waiting = npc => data.talks.filter(t => t.npc === npc && open(t));
  const nameOf = who => who === '서린의일지' ? '서린의 일지' : who;

  const focusFirst = () => document.querySelector('#modal .choices button')?.focus(); // 키보드로도 고를 수 있게 (Tab·Enter)
  /* 보기 고르기: 틀리면 반응을 보여 주고 다시 고른다. 벌점도 막힘도 없다. */
  function choose(who, quiz, done, react = '') {
    S.modal(`${face(who)} ${nameOf(who)}`, `<p class="line">${quiz.ask}</p><div class="choices">${quiz.options.map((o, i) => `<button data-act="o" data-i="${i}">${o[0]}</button>`).join('')}</div><div class="react" id="react">${react}</div>`, {
      o: b => {
        const o = quiz.options[+b.dataset.i];
        if (!o[1]) { window.SFX.play('wrong'); document.getElementById('react').textContent = o[2]; return; }
        S.close(); if (o[2]) S.talk([[who, o[2]]], done); else done();
      }
    }, { noClose: true });
    focusFirst();
  }
  function run(t) {
    S.talk([['나', t.q], ...t.lines], () => { if (t.quiz) choose(t.npc, t.quiz, () => add(t.gives)); else add(t.gives); });
  }
  /* 인물(또는 일지)을 살펴볼 때 */
  function talkTo(npc, who, more = []) { // more: [[단추 글, 할 일]] 자물쇠처럼 말 대신 할 수 있는 것
    const list = waiting(npc);
    if (!list.length) { if (more.length) return more[0][1](); const [w, text] = data.idle[npc]; return S.talk([[w, text]]); }
    S.modal(`${face(who)} ${nameOf(who)}`, `<p>무엇을 ${who === '서린의일지' ? '읽어 볼까' : '물어볼까'}?</p><div class="choices">${list.map((t, i) => `<button data-act="q" data-i="${i}">${t.q}</button>`).join('')}${more.map((m, i) => `<button class="primary" data-act="m" data-i="${i}">${m[0]}</button>`).join('')}</div>`, { q: b => { S.close(); run(list[+b.dataset.i]); }, m: b => { S.close(); more[+b.dataset.i][1](); } });
    focusFirst();
  }
  /* 단서첩: 주제별 → 갈래별. 못 모은 것은 답 대신 '누구에게' 만 알려 준다. */
  const SECS = ['관찰', '들은 말', '기록', '방법·관계', '배운 것'];
  function book(topic, back) { // back: 돌아갈 실험·암호 창
    const list = data.topics.filter(t => unlocked(t.id));
    const cur = list.find(t => t.id === topic) || list[list.length - 1];
    const mine = [...Object.entries(data.cards).filter(([id, c]) => c.topic === cur.id && has(id)).map(([, c]) => c), ...extra(cur.id).map(([sec, from, text]) => ({ sec, from, text }))];
    const body = SECS.map(sec => { const l = mine.filter(c => c.sec === sec); return l.length ? `<h4>${sec}</h4>${l.map(c => `<div class="clue"><small>${c.from}</small><br>${c.text}</div>`).join('')}` : ''; }).join('');
    const rest = data.talks.filter(t => t.topic === cur.id && !has(t.gives));
    const now = [...new Set(rest.filter(open).map(t => nameOf(data.who[t.npc])))];
    const later = rest.length - rest.filter(open).length;
    S.modal('📚 단서첩', `${back ? '<div class="btns" style="margin:0 0 8px"><button class="primary" data-act="back">↩ 돌아가기</button></div>' : ''}<div class="tabs">${list.map(t => `<button data-act="t" data-k="${t.id}" class="${t.id === cur.id ? 'on' : ''}">${t.name}</button>`).join('')}</div>${body || '<p>아직 모은 것이 없다. 사람들에게 물어보자.</p>'}${now.length ? `<p class="small">💬 더 들을 수 있는 곳: <b>${now.map(esc).join(', ')}</b></p>` : ''}${later ? `<p class="small">직접 해 본 뒤에야 물을 수 있는 것이 ${later}가지 남았다.</p>` : ''}`, { t: b => book(b.dataset.k, back), back: () => back() }, { wide: true });
  }
  /* 계산기에 넘길 자료 */
  const sources = () => data.topics.map(t => ({ title: '📚 ' + t.name, text: [...Object.entries(data.cards).filter(([id, c]) => c.topic === t.id && has(id)).map(([, c]) => c.text), ...extra(t.id).map(x => x[2])].join('\n').replace(/<br>/g, '\n').replace(/<[^>]+>/g, '') })).filter(x => x.text);
  /* 자물쇠를 푼 뒤의 정리 질문. mark 해 둔 것은 도중에 화면을 닫아도 다음에 다시 묻는다. */
  const mark = id => { G.flags[key('q.' + id)] = true; save(); };
  function check(id, done) {
    const [card, who, quiz] = data.checks[id];
    if (has(card)) return done && done();
    choose(who, quiz, () => { add(card); if (done) done(); });
  }
  const pending = () => Object.keys(data.checks || {}).find(id => G.flags[key('q.' + id)] && !has(data.checks[id][0]));
  return { has, add, waiting, talkTo, choose, book, sources, mark, check, pending };
};

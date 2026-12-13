/* 『마루 연대기: 다음 사람을 위한 기록』 공용 엔진: 저장·불러오기, 창(모달), 대화 */
window.Story = (() => {
  const VERSION = 1, AUTO = 'crstory.auto', SLOTS = ['crstory.slot1', 'crstory.slot2', 'crstory.slot3'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const HERO = '마루'; // 주인공 이름은 고정
  const blank = () => ({ version: VERSION, name: HERO, chapter: 'ch00', solved: {}, inv: [], notes: {}, hints: {}, flags: {}, cards: [], meeting: null, t: new Date().toISOString() });
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  function parse(raw) {
    if (!raw) return { ok: false, err: 'empty' };
    try {
      const d = JSON.parse(raw);
      if (!isObj(d) || d.version !== VERSION || typeof d.name !== 'string' || !isObj(d.solved) || !Array.isArray(d.inv) || !isObj(d.notes) || !isObj(d.hints) || !isObj(d.flags) || !Array.isArray(d.cards)) return { ok: false, err: 'bad' };
      d.name = HERO; // 이름을 직접 적던 때의 저장도 맞춘다
      return { ok: true, data: d };
    } catch (e) { return { ok: false, err: 'bad' }; }
  }
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, d) => { try { d.t = new Date().toISOString(); localStorage.setItem(k, JSON.stringify(d)); return true; } catch (e) { toast('이 브라우저에서는 저장할 수 없습니다. 파일로 내보내 주세요.'); return false; } };
  const read = k => parse(get(k));
  const when = d => new Date(d.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const chapterOf = d => d.chapter === 'ch03' ? 'ch03' : d.chapter === 'ch02' ? 'ch02' : d.chapter === 'ch01' || d.flags.end ? 'ch01' : 'ch00';
  const page = d => chapterOf(d) + '.html';
  const LOCKIDS = { ch00: ['lock1', 'lock2', 'lock3', 'lock4'], ch01: ['lock1', 'lock2', 'lock3', 'tank', 'lock4'], ch02: ['l1', 'l2', 'l3', 'l4', 'l5'], ch03: ['l1', 'l2', 'l3', 'l4', 'l5'] }; // 0장 5번은 선택
  const label = d => { const c = chapterOf(d); return `${esc(d.name)} · ${+c.slice(2)}장 · 자물쇠 ${LOCKIDS[c].filter(i => d.solved[c + '.' + i]).length}/${LOCKIDS[c].length} · ${when(d)}`; };
  function help(extra = '', only = false) { // only: 장 고유 설명만 보여 준다
    modal('❓ 조작 방법', only ? `<div class="help">${extra}</div>` : `<div class="help">${extra}<p><b>살펴보기</b> · 이름표나 그림 속 물건을 누른다.</p><p><b>🎒 가방</b> 얻은 물건 · <b>💬 물을 곳</b> 새로 물어볼 것이 있는 사람 · <b>📚 단서첩</b> 모은 것을 주제별로 묶어 본다.</p><p><b>🧮 계산</b> · 아래 노란 숫자를 누르면 식에 들어간다. 암호 창에서 열었으면 ‘암호 칸에 넣기’.</p><p><b>단서</b> · 셈에 필요한 것은 사람들에게 묻고 직접 해 보며 모은다. 틀려도 벌점은 없다. 📟 메아리의 답은 확인하고 믿기.</p><p><b>☰ 메뉴</b> · 저장 3칸, 불러오기, 파일 내보내기, 소리 끄기, 새로 시작. 진행은 자동 저장된다.</p></div>`);
  }

  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show'; clearTimeout(t._h); t._h = setTimeout(() => { t.className = ''; }, 2600);
  }
  /* 창 하나. html 안의 [data-act] 단추는 acts[이름](요소)를 부른다. */
  function modal(title, html, acts = {}, opt = {}) {
    let m = document.getElementById('modal');
    if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
    m.innerHTML = `<div class="box${opt.wide ? ' wide' : ''}" role="dialog" aria-modal="true"><div class="mhead"><b>${title}</b>${opt.noClose ? '' : '<button class="x" data-act="close" aria-label="닫기">✕</button>'}</div><div class="mbody">${html}</div></div>`;
    m.classList.add('show');
    m.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act; if (a === 'close') { close(); if (opt.onClose) opt.onClose(); } else if (acts[a]) acts[a](b); };
    return m;
  }
  function close() { const m = document.getElementById('modal'); if (m) { m.classList.remove('show'); m.innerHTML = ''; } }
  const WHO = { 해온: '🧓', 도윤: '🧔', 미르: '🩺', 서린의일지: '📖', 메아리: '📟', 북쪽: '🏔️', 남쪽: '🌾', 나: '🙂', 해설: '🕯️', 진: '🛠️', 단비: '🌱' };
  function talk(lines, done) {
    let i = 0;
    const show = () => {
      const [who, text] = lines[i];
      modal(`${(window.PX && PX.face(who)) || WHO[who] || '💬'} ${who === '서린의일지' ? '서린의 일지' : who === '나' ? HERO : who}`, `<p class="line">${text}</p><div class="btns"><button class="primary" data-act="next">${i < lines.length - 1 ? '다음 ▶' : '확인'}</button></div>`,
        { next: () => { i++; if (i < lines.length) show(); else { close(); if (done) done(); } } }, { noClose: true });
    };
    show();
  }
  function ask(msg, yes) { modal('확인', `<p>${msg}</p><div class="btns"><button class="primary" data-act="y">예</button><button data-act="close">아니요</button></div>`, { y: () => { close(); yes(); } }); }

  function exportFile(d) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
    a.download = `마루연대기_저장_${d.t.slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function importFile(done) {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = () => {
      const file = f.files[0]; if (!file) return;
      if (file.size > 200000) return toast('저장 파일이 아닙니다.');
      file.text().then(txt => { const r = parse(txt); if (!r.ok) return toast('읽을 수 없는 저장 파일입니다.'); put(AUTO, r.data); done(r.data); });
    };
    f.click();
  }
  /* 저장/불러오기 창. current가 있으면 저장 단추도 보인다. */
  function saveMenu(current, onLoad) {
    const rows = SLOTS.map((k, i) => {
      const r = read(k);
      return `<div class="slot"><span>칸 ${i + 1}<small>${r.ok ? label(r.data) : r.err === 'empty' ? '비어 있음' : '손상된 저장'}</small></span>${current ? `<button data-act="s" data-i="${i}">여기에 저장</button>` : ''}<button data-act="l" data-i="${i}" ${r.ok ? '' : 'disabled'}>불러오기</button></div>`;
    }).join('');
    modal('저장 · 불러오기', `${rows}<div class="btns">${current ? '<button data-act="ex">💾 파일로 내보내기</button>' : ''}<button data-act="im">📂 파일 가져오기</button></div><p class="small">진행은 이 기기에 자동 저장됩니다. 아이폰·아이패드는 오래 들어오지 않으면 저장이 지워질 수 있으니 파일로 내보내 두세요.</p>`, {
      s: b => { const k = SLOTS[+b.dataset.i]; const go = () => { if (put(k, current)) toast('저장했습니다.'); saveMenu(current, onLoad); }; if (read(k).ok) ask('이 칸의 저장을 덮어쓸까요?', go); else go(); },
      l: b => { const r = read(SLOTS[+b.dataset.i]); if (r.ok) ask('지금 진행 대신 이 저장을 불러올까요?', () => { put(AUTO, r.data); onLoad(r.data); }); },
      ex: () => exportFile(current),
      im: () => importFile(onLoad)
    });
  }
  return { help, page, chapterOf, AUTO, blank, read, put, parse, label, esc, toast, modal, close, talk, ask, saveMenu };
})();

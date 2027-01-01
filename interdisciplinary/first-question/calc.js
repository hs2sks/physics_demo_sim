/* 게임 속 계산기: 노트·일지의 숫자를 눌러 가져온다. 답은 맞혀 주지 않는다. */
window.Calc = (() => {
  /* eval 없이 푸는 식: + − × ÷ ( ) √ ² π */
  function evaluate(src) {
    const tk = src.replace(/\s/g, '').match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[+−×÷()√²π-]|./g) || []; let i = 0;
    const bad = () => { throw new Error('식을 다시 살펴보자.'); };
    const expr = () => { let v = term(); while (tk[i] === '+' || tk[i] === '−' || tk[i] === '-') { const o = tk[i++], w = term(); v = o === '+' ? v + w : v - w; } return v; };
    const term = () => { let v = unary(); while (tk[i] === '×' || tk[i] === '÷') { const o = tk[i++], w = unary(); if (o === '÷' && w === 0) throw new Error('0으로는 나눌 수 없다.'); v = o === '×' ? v * w : v / w; } return v; };
    const unary = () => { if (tk[i] === '−' || tk[i] === '-') { i++; return -unary(); } if (tk[i] === '√') { i++; const v = unary(); if (v < 0) throw new Error('음수의 제곱근은 구할 수 없다.'); return Math.sqrt(v); } return post(); };
    const post = () => { let v = atom(); while (tk[i] === '²') { i++; v *= v; } return v; };
    const atom = () => { const t = tk[i++]; if (t === 'π') return Math.PI; if (t === '(') { const v = expr(); if (tk[i++] !== ')') bad(); return v; } if (t !== undefined && /^((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/.test(t)) return parseFloat(t); return bad(); };
    const v = expr(); if (i !== tk.length || !Number.isFinite(v)) bad();
    return Number(v.toPrecision(10));
  }
  const esc = s => Story.esc(s);
  const KEYS = ['7', '8', '9', '÷', '⌫', '4', '5', '6', '×', 'C', '1', '2', '3', '−', '(', '0', '.', 'π', '+', ')', 'x²', '√', '='];
  const LABEL = { '÷': '나누기', '×': '곱하기', '−': '빼기', '+': '더하기', '⌫': '지우기', C: '모두 지우기', '√': '제곱근', 'x²': '제곱', π: '원주율', '=': '계산' };
  let expr = '', result = null, history = [], keyHandler = null;

  /* sources: [{title, text}] · insert(값): 있으면 ‘암호 칸에 넣기’ · back(): 돌아갈 곳 */
  function open({ sources, insert, back, question }) { // question: 자물쇠에서 열었을 때의 문제(HTML)
    let msg = '';
    const chips = text => esc(text).replace(/(&#\d+;)|(\d+(?:\.\d+)?)/g, (m, ent, n) => ent ? ent : `<button class="num" data-act="num" data-v="${n}">${n}</button>`).replace(/\n/g, '<br>');
    const draw = () => {
      const d = document.getElementById('cdisp'); if (!d) return;
      d.textContent = expr || '0'; d.scrollLeft = d.scrollWidth;
      document.getElementById('cmsg').textContent = msg || (result !== null ? '= ' + result : '');
      document.getElementById('chist').innerHTML = history.map(v => `<button class="num" data-act="num" data-v="${v}">${v}</button>`).join('');
    };
    const operand = () => /[\d.)π²]$/.test(expr);
    const fresh = () => { if (result !== null) { expr = ''; result = null; } };
    function number(v) { fresh(); if (operand()) msg = '연산 기호를 먼저 눌러 주세요.'; else expr += v[0] === '-' ? `(−${v.slice(1)})` : v; draw(); }
    function key(k) {
      msg = '';
      if (k === '=') { if (!expr) return; try { result = evaluate(expr); history = [String(result), ...history.filter(h => h !== String(result))].slice(0, 5); } catch (e) { result = null; msg = e.message; } }
      else if (k === 'C') { expr = ''; result = null; }
      else if (k === '⌫') { if (result !== null) result = null; else expr = expr.slice(0, -1); }
      else if (/^[\d.π]$/.test(k)) { fresh(); if (k === 'π' && operand()) msg = '연산 기호를 먼저 눌러 주세요.'; else expr += k; }
      else { if (result !== null) { expr = ['+', '−', '×', '÷', 'x²'].includes(k) ? (result < 0 ? `(−${-result})` : String(result)) : ''; result = null; } expr += k === 'x²' ? '²' : k; }
      draw();
    }
    const done = () => { document.removeEventListener('keydown', keyHandler); keyHandler = null; };
    const list = sources.map(s => `<div class="clue"><b>${esc(s.title)}</b><br>${chips(s.text)}</div>`).join('') || '<p class="small">아직 적어 둔 숫자가 없다. 창고를 살펴보면 여기에 모인다.</p>';
    Story.modal('🧮 계산기', `<div class="ctop">${question ? `<div class="cq">🔒 ${question}</div>` : ''}<div id="cdisp" class="cdisp">0</div><div id="cmsg" class="cmsg" aria-live="polite"></div></div><div class="keys">${KEYS.map(k => `<button data-act="k" data-v="${k}" ${LABEL[k] ? `aria-label="${LABEL[k]}"` : ''} class="${k === '=' ? 'primary eq' : ''}">${k}</button>`).join('')}</div>
      <div class="btns">${insert ? '<button class="primary" data-act="ins">↩ 암호 칸에 넣기</button>' : ''}${back ? '<button data-act="back">돌아가기</button>' : ''}</div>
      <p class="small">아래 숫자를 누르면 식에 들어갑니다. <span id="chist"></span></p><div class="refs">${list}</div>`, {
      k: b => key(b.dataset.v), num: b => number(b.dataset.v),
      ins: () => { if (result === null) key('='); if (result === null) return; done(); insert(String(result)); },
      back: () => { done(); back(); }
    }, { onClose: done });
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = e => {
      if (!document.getElementById('cdisp')) return done();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const map = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Delete: 'C', p: 'π' };
      const k = map[e.key] || e.key; if (/^[\d.+()]$/.test(k) || Object.values(map).includes(k)) { e.preventDefault(); key(k); }
    };
    document.addEventListener('keydown', keyHandler); draw();
  }
  return { evaluate, open };
})();

/* 아두이노 가상 실험실 → 실제 UNO(호환) 보드에 올리기.
 * 컴파일은 서버(board.crazyray.uk/api/ard/compile), 업로드는 브라우저 Web Serial + STK500v1(optiboot).
 * 첫 연결은 브라우저 보안 규칙상 사용자가 장치를 골라야 하고, 한 번 허용한 보드는 꽂으면 자동으로 잡힌다. */
(function (root) {
  'use strict';

  const API = 'https://board.crazyray.uk/api/ard/compile';
  const PAGE = 128, FLASH_MAX = 32256;             // UNO: 32 KB − 부트로더 512 B
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function parseHex(hex) {
    const bytes = [];
    for (const line of hex.split(/\r?\n/)) {
      if (!line) continue;
      const b = (line.slice(1).match(/../g) || []).map(x => parseInt(x, 16));
      if (line[0] !== ':' || b.length < 5 || b.length !== b[0] + 5 || (b.reduce((a, c) => a + c, 0) & 255)) throw new Error('컴파일 결과(hex)가 깨졌어요.');
      if (b[3] === 1) break;
      if (b[3] !== 0) continue;
      const addr = (b[1] << 8) | b[2];
      if (addr + b[0] > FLASH_MAX) throw new Error('코드가 보드 저장 공간보다 커요.');
      while (bytes.length < addr) bytes.push(255);
      for (let i = 0; i < b[0]; i++) bytes[addr + i] = b[4 + i];
    }
    return Uint8Array.from(bytes);
  }

  /* 열린 시리얼 포트 한 개: 받은 바이트를 모아 두고 필요한 만큼 꺼낸다 */
  async function openLink(port, baud, onData) {
    await port.open({ baudRate: baud });
    const reader = port.readable.getReader(), writer = port.writable.getWriter();
    let buf = [], wake = null, dead = false;
    const pump = (async () => {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (onData) onData(value); else { for (const v of value) buf.push(v); if (wake) wake(); }
        }
      } catch (e) { /* 선이 뽑힘 */ }
      dead = true; if (wake) wake();
    })();
    return {
      write: data => writer.write(Uint8Array.from(data)),
      clear() { buf = []; },
      async read(n, ms) {
        const end = Date.now() + ms;
        while (buf.length < n) {
          if (dead || Date.now() >= end) return null;
          await new Promise(r => { const t = setTimeout(r, end - Date.now()); wake = () => { clearTimeout(t); r(); }; });
          wake = null;
        }
        return buf.splice(0, n);
      },
      async close() {
        try { await reader.cancel(); } catch (e) { }
        await pump;
        try { reader.releaseLock(); } catch (e) { }
        try { writer.releaseLock(); } catch (e) { }
        try { await port.close(); } catch (e) { }
      },
    };
  }

  /* STK500v1: 명령 + 0x20 을 보내면 0x14 [자료] 0x10 이 온다 */
  async function cmd(link, bytes, replyLen = 0, ms = 1000) {
    await link.write([...bytes, 0x20]);
    const r = await link.read(replyLen + 2, ms);
    if (!r || r[0] !== 0x14 || r[r.length - 1] !== 0x10) throw new Error('보드가 응답하지 않아요. 선을 다시 꽂고 해 보세요.');
    return r.slice(1, -1);
  }

  async function flash(port, image, progress = () => { }) {
    const link = await openLink(port, 115200);
    try {
      let synced = false;
      for (let n = 0; n < 3 && !synced; n++) {
        await port.setSignals({ dataTerminalReady: false, requestToSend: false });
        await sleep(250);
        await port.setSignals({ dataTerminalReady: true, requestToSend: true });   // 자동 리셋 → 부트로더
        await sleep(50);
        for (let i = 0; i < 5 && !synced; i++) {
          link.clear();
          try { await cmd(link, [0x30], 0, 250); synced = true; } catch (e) { }
        }
      }
      if (!synced) throw new Error('부트로더를 찾지 못했어요. UNO(호환) 보드인지, 다른 프로그램(아두이노 IDE 등)이 포트를 쓰고 있지 않은지 확인하세요.');
      await sleep(50); link.clear();
      await cmd(link, [0x30]);
      const sig = await cmd(link, [0x75], 3);
      if (sig.join() !== [0x1e, 0x95, 0x0f].join()) throw new Error('UNO(ATmega328P) 보드가 아니에요. 지금은 UNO(호환)만 올릴 수 있어요.');
      await cmd(link, [0x50]);
      const pages = Math.ceil(image.length / PAGE);
      const pageAt = i => { const p = new Array(PAGE).fill(255); image.slice(i * PAGE, (i + 1) * PAGE).forEach((v, k) => p[k] = v); return p; };
      const addr = i => { const w = i * PAGE / 2; return [0x55, w & 255, w >> 8]; };    // 워드 주소
      for (let i = 0; i < pages; i++) {
        await cmd(link, addr(i));
        await cmd(link, [0x64, 0, PAGE, 0x46, ...pageAt(i)], 0, 2000);
        progress('올리는 중', (i + 1) / pages);
      }
      for (let i = 0; i < pages; i++) {
        await cmd(link, addr(i));
        const got = await cmd(link, [0x74, 0, PAGE, 0x46], PAGE, 2000);
        if (got.join() !== pageAt(i).join()) throw new Error('올린 내용을 다시 읽어 보니 달라요. 다시 올려 주세요.');
        progress('확인 중', (i + 1) / pages);
      }
      await cmd(link, [0x51]);
    } finally { await link.close(); }
  }

  async function compile(sketch, note) {
    for (let n = 0; ; n++) {
      let res, body;
      try {
        res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sketch }) });
        body = await res.json();
      } catch (e) { throw new Error('컴파일 서버에 연결하지 못했어요. 잠시 뒤 다시 해 보세요.'); }
      if (body.ok) return body.hex;
      if (!body.busy || n >= 40) throw new Error(body.error || '컴파일하지 못했어요.');
      note('차례를 기다리는 중… (다른 사람 코드를 컴파일하고 있어요)');
      await sleep(1500 + Math.random() * 1500);
    }
  }

  const api = { parseHex, openLink, flash };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.boardUpload = api;

  /* ── 화면 ── lab.js 가 만든 코드 창(#fl-code) 맨 위에 붙인다. lab.js 는 DOMContentLoaded 에 화면을 만든다 */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI); else initUI();
  function initUI() {
  const src = document.getElementById('fl-src');
  if (!src) return;
  const box = document.createElement('div');
  box.id = 'bu';
  box.innerHTML = `<style>
    #bu{border:1px solid #c7dbf5;background:#eef5ff;border-radius:6px;padding:8px;margin-bottom:8px;font-size:.9em;line-height:1.6}
    #bu .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#bu button{padding:5px 10px}
    #bu pre{margin:6px 0 0;max-height:160px;overflow:auto;white-space:pre-wrap;word-break:break-all;font:12.5px/1.45 ui-monospace,Consolas,monospace}
    #bu-err{color:#b3261e}#bu-out{background:#0f141c;color:#9be39b;border-radius:6px;padding:8px;height:110px}
    #bu-state.bad{color:#b3261e;font-weight:700}#bu-state.ok{color:#1e8f4e;font-weight:700}
    #bu-in{flex:1;min-width:120px;font:13px ui-monospace,Consolas,monospace;padding:5px 8px;border:1px solid #cfd8e3;border-radius:6px}</style>
    <div class="row"><b>🔌 실제 보드 (UNO)</b><button id="bu-pick">보드 연결</button><button id="bu-go" class="primary">⬆ 실제 보드에 올리기</button><span id="bu-state" role="status"></span></div>
    <div>USB로 UNO를 꽂아요. 처음에는 [보드 연결]에서 장치를 골라요. 한 번 고른 보드는 다음부터 자동으로 잡혀요(일부 호환 보드는 다시 꽂을 때마다 골라야 할 수 있어요). 배선은 위에서 만든 회로와 같게 해야 해요.</div>
    <pre id="bu-err" hidden></pre>
    <div id="bu-mon" hidden><b>📡 실제 보드의 시리얼 출력</b><pre id="bu-out" data-no-i18n></pre>
      <div class="row"><input id="bu-in" maxlength="80" autocomplete="off" aria-label="실제 보드로 보낼 글" placeholder="보드로 보낼 글 — Enter"><button id="bu-stop">출력 그만 보기</button></div></div>`;
  const panel = src.closest('.fl-code');
  panel.insertBefore(box, panel.firstChild);
  const $ = id => document.getElementById(id);
  const state = (m, cls) => { $('bu-state').textContent = m; $('bu-state').className = cls || ''; };

  if (!navigator.serial) {
    $('bu-pick').disabled = $('bu-go').disabled = true;
    state('이 브라우저에서는 쓸 수 없어요. 컴퓨터의 Chrome 또는 Edge로 열어 주세요.', 'bad');
    return;
  }

  let port = null, mon = null, busy = false;
  async function stopMonitor() { const m = mon; mon = null; if (m) await m.close(); $('bu-mon').hidden = true; }
  function found(p, more) {
    port = p;
    if (p) state('✔ 보드가 연결됐어요.', 'ok');
    else state(more ? '보드가 여러 개예요. [보드 연결]에서 골라 주세요.' : '연결된 보드가 없어요.');
  }
  async function scan() {
    if (busy) return;
    const list = await navigator.serial.getPorts();
    if (port && list.includes(port)) return;
    found(list.length === 1 ? list[0] : null, list.length > 1);
  }
  async function pick() {
    try { const p = await navigator.serial.requestPort(); await stopMonitor(); found(p); return true; }
    catch (e) { state('보드를 고르지 않았어요.'); return false; }
  }
  navigator.serial.addEventListener('connect', scan);
  navigator.serial.addEventListener('disconnect', async () => {
    const list = await navigator.serial.getPorts();
    if (port && !list.includes(port)) { await stopMonitor(); port = null; scan(); }
  });

  async function monitor(baud) {
    const out = $('bu-out'), dec = new TextDecoder();
    let text = '';
    out.textContent = '';
    mon = await openLink(port, baud, chunk => {
      text = (text + dec.decode(chunk, { stream: true }).replace(/\r/g, '')).slice(-6000);
      out.textContent = text; out.scrollTop = out.scrollHeight;
    });
    $('bu-mon').hidden = false;
  }

  $('bu-pick').addEventListener('click', pick);
  $('bu-go').addEventListener('click', async () => {
    if (busy) return;
    const used = window.CircuitLab && window.CircuitLab.state.parts.find(p => p.type === 'uno');
    if (used && used.board) { state('실제 보드 올리기는 UNO R3(호환)만 돼요. 위의 보드 목록에서 UNO R3를 고른 뒤 올려 주세요.', 'bad'); return; }
    if (!port && !(await pick())) return;
    busy = true; $('bu-go').disabled = $('bu-pick').disabled = true; $('bu-err').hidden = true;
    const sketch = src.value;
    try {
      await stopMonitor();
      state('컴파일하는 중…');
      const image = parseHex(await compile(sketch, state));
      await flash(port, image, (step, r) => state(`${step}… ${Math.round(r * 100)}%`));
      state(`✔ 보드에 올렸어요 (${image.length}바이트)`, 'ok');
      const m = /Serial\s*\.\s*begin\s*\(\s*(\d+)/.exec(sketch);
      if (m) await monitor(+m[1]);
    } catch (e) {
      const msg = e && e.message || String(e);
      if (/\n/.test(msg)) { state('컴파일 오류가 있어요. 아래를 확인하세요.', 'bad'); $('bu-err').textContent = msg; $('bu-err').hidden = false; }
      else state(/open|already/i.test(msg) ? '포트를 열 수 없어요. 아두이노 IDE나 다른 탭이 쓰고 있는지 확인하세요.' : msg, 'bad');
    }
    busy = false; $('bu-go').disabled = $('bu-pick').disabled = false;
  });
  $('bu-in').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !mon) return;
    mon.write(new TextEncoder().encode($('bu-in').value + '\n')); $('bu-in').value = '';
  });
  $('bu-stop').addEventListener('click', stopMonitor);
  scan();
  }
})(typeof window !== 'undefined' ? window : globalThis);

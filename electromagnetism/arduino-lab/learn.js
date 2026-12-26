/* 아두이노 가상 실험실 학습 자료: 보드 4종의 구조, 브레드보드 속 연결.
 * 핀·메모리는 arduino:avr 코어와 공식 데이터시트 기준. 배치도는 부품 자리를 단순화한 그림이다. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    kids.forEach(k => e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k));
    return e;
  };
  const text = (t, x, y, size, fill, anchor) => el('text', { x, y, 'font-size': size, fill: fill || '#1c2733', 'text-anchor': anchor || 'middle', 'font-weight': 700, 'font-family': '"Malgun Gothic","Segoe UI",sans-serif', 'pointer-events': 'none' }, t);
  const html = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; };

  /* ---------- 보드 구조 (자리·크기 단위: mm, 왼쪽 위가 원점, USB 가 왼쪽) ---------- */
  const usb = (x, y, w, h, d) => ['USB 단자', x, y, w, h, '#c9ced6', d];
  const PWR = 'DC 전원 잭';
  const D_RESET = '누르면 스케치가 처음(setup)부터 다시 실행돼요. 프로그램은 지워지지 않아요.';
  const D_ICSP = 'ICSP 핀 6개. 부트로더를 다시 굽거나 SPI 통신(MOSI·MISO·SCK)에 써요.';
  const D_LED = 'ON은 전원, L은 13번 핀에 이어진 내장 LED, TX·RX는 시리얼 통신 중에 깜빡여요.';
  const D_CLK = '16 MHz 박자를 만들어요. 1초에 1600만 번의 박자에 맞춰 명령을 실행해요.';
  const D_REG = 'DC 잭·VIN으로 들어온 전압을 5 V로 낮춰요. 전류가 많으면 뜨거워져요.';
  const BOARDS = {
    uno: {
      name: 'Arduino UNO R3', w: 68.6, h: 53.4, color: '#00868b',
      intro: '가장 널리 쓰는 기본 보드예요. 칩이 소켓에 꽂혀 있는 형태가 많아 교체할 수 있어요.',
      parts: [
        usb(-6, 8, 16, 12, 'USB-B 단자. 컴퓨터에서 코드를 올리고 5 V 전원을 받아요.'),
        [PWR, -2, 39, 14, 9, '#20242c', '어댑터·건전지 연결(권장 7~12 V).'],
        ['디지털 핀 D0~D13', 18.5, 1, 47, 3.6, '#16181d', '0 또는 5 V를 내보내거나 읽어요. ~ 표시(3·5·6·9·10·11)는 PWM. 0·1번은 시리얼 통신(RX·TX)용이에요. 왼쪽 끝에 GND·AREF·SDA·SCL도 있어요.'],
        ['전원 핀', 27, 48.8, 20, 3.6, '#16181d', '5V·3.3V·GND·VIN·RESET. 센서에 전원을 나눠 줘요.'],
        ['아날로그 핀 A0~A5', 49.5, 48.8, 15.5, 3.6, '#16181d', '0~5 V를 0~1023으로 읽어요(10비트). 디지털 핀으로도 쓸 수 있고, A4·A5는 I2C(SDA·SCL)예요.'],
        ['마이크로컨트롤러 ATmega328P', 30, 35, 36, 8, '#1c1f26', '보드의 두뇌. 플래시 32 KB(부트로더 0.5 KB), SRAM 2 KB, EEPROM 1 KB.'],
        ['USB 변환 칩 ATmega16U2', 17, 12, 7, 7, '#2b2f3a', '컴퓨터의 USB 신호를 328P가 알아듣는 시리얼 신호로 바꿔요.'],
        ['클럭(16 MHz)', 22, 25, 11, 4.5, '#cfd6df', D_CLK],
        ['전압 레귤레이터', 10, 30, 7, 7, '#3a3f4a', D_REG],
        ['RESET 버튼', 5, 1.5, 6, 6, '#d64545', D_RESET],
        ['ICSP', 62, 23, 5, 8, '#d9b44a', D_ICSP],
        ['LED (ON·L·TX·RX)', 27, 9, 4, 14, '#3fe07a', D_LED]
      ]
    },
    nano: {
      name: 'Arduino Nano', w: 45, h: 18, color: '#14508c',
      intro: 'UNO와 같은 칩을 손가락만 한 크기에 담았어요. 브레드보드 가운데 홈에 걸쳐 바로 꽂을 수 있어요.',
      parts: [
        usb(38, 5, 9, 8, 'Mini-B USB 단자(호환 보드는 Micro·C형도 있어요). D13·D12 쪽 끝에 있어요.'),
        ['위쪽 핀 줄', 3.5, 0.6, 38, 2.4, '#16181d', 'USB 쪽부터 D13, 3V3, AREF, A0~A7, 5V, RESET, GND, VIN. A6·A7은 아날로그 입력 전용이라 pinMode·digitalWrite를 쓸 수 없어요.'],
        ['아래쪽 핀 줄', 3.5, 15, 38, 2.4, '#16181d', 'USB 쪽부터 D12~D2, GND, RESET, D0(RX), D1(TX). ~ 표시 3·5·6·9·10·11번이 PWM이에요.'],
        ['마이크로컨트롤러 ATmega328P', 27, 5.5, 7, 7, '#1c1f26', 'UNO와 같은 칩의 납작한 모양. SRAM 2 KB, EEPROM 1 KB. 아날로그 입력이 8개(A0~A7)예요.'],
        ['RESET 버튼', 18, 6.5, 4, 5, '#d64545', D_RESET],
        ['LED (ON·L·TX·RX)', 10, 4.5, 2.5, 9, '#3fe07a', D_LED],
        ['ICSP', 2.5, 5.5, 5, 7, '#d9b44a', D_ICSP],
        ['클럭(16 MHz)', 34.5, 6, 3, 6, '#cfd6df', D_CLK + ' USB 변환 칩과 레귤레이터는 주로 뒷면에 있어요.']
      ]
    },
    mega: {
      name: 'Arduino Mega 2560', w: 101.5, h: 53.3, color: '#00757c',
      intro: '핀과 메모리가 훨씬 많아요. LED·모터·센서를 많이 다는 작품이나 3D 프린터 제어에 써요.',
      parts: [
        usb(-6, 8, 16, 12, 'USB-B 단자.'),
        [PWR, -2, 39, 14, 9, '#20242c', '어댑터·건전지 연결(권장 7~12 V).'],
        ['디지털·PWM 핀 D0~D13', 19, 1, 38, 3.6, '#16181d', '2~13번은 모두 PWM(~)이에요. 44~46번도 PWM이에요.'],
        ['통신 핀 D14~D21', 60, 1, 22, 3.6, '#16181d', '시리얼 통신 3쌍(Serial1~3)과 I2C의 SDA(20)·SCL(21). UNO의 A4·A5 자리가 아니에요!'],
        ['전원 핀', 27, 48.8, 20, 3.6, '#16181d', '5V·3.3V·GND·VIN·RESET.'],
        ['아날로그 핀 A0~A15', 50, 48.8, 43, 3.6, '#16181d', '아날로그 입력 16개. 코드에서 A0의 핀 번호는 54예요.'],
        ['디지털 핀 D22~D53', 93, 3, 6, 44, '#16181d', '두 줄짜리 디지털 핀 32개. 50~53번은 SPI 통신에도 써요.'],
        ['마이크로컨트롤러 ATmega2560', 47, 19, 15, 15, '#1c1f26', '플래시 256 KB(부트로더 8 KB), SRAM 8 KB, EEPROM 4 KB.'],
        ['USB 변환 칩 ATmega16U2', 18, 11, 7, 7, '#2b2f3a', 'USB 신호를 시리얼 신호로 바꿔요.'],
        ['클럭(16 MHz)', 30, 22, 11, 4.5, '#cfd6df', D_CLK],
        ['전압 레귤레이터', 10, 30, 7, 7, '#3a3f4a', D_REG],
        ['RESET 버튼', 5, 1.5, 6, 6, '#d64545', D_RESET],
        ['ICSP', 70, 22, 5, 8, '#d9b44a', D_ICSP],
        ['LED (ON·L·TX·RX)', 30, 8, 14, 4, '#3fe07a', D_LED]
      ]
    },
    leonardo: {
      name: 'Arduino Leonardo', w: 68.6, h: 53.3, color: '#00656f',
      intro: 'USB 기능이 칩 안에 있어 컴퓨터가 키보드·마우스로 알아보게 만들 수 있어요(가상 실험실에서는 지원하지 않아요).',
      parts: [
        usb(-1, 10, 9, 8, 'Micro-B USB 단자. 칩에 바로 연결돼요.'),
        [PWR, -2, 39, 14, 9, '#20242c', '어댑터·건전지 연결(권장 7~12 V).'],
        ['디지털 핀 D0~D13', 18.5, 1, 47, 3.6, '#16181d', 'PWM은 3·5·6·9·10·11·13번. I2C의 SDA·SCL은 2·3번이에요(UNO와 달라요!).'],
        ['전원 핀', 27, 48.8, 20, 3.6, '#16181d', '5V·3.3V·GND·VIN·RESET.'],
        ['아날로그 핀 A0~A5', 49.5, 48.8, 15.5, 3.6, '#16181d', '핀 옆 6개 말고도 디지털 4·6·8·9·10·12번을 A6~A11로 읽을 수 있어요(총 12개).'],
        ['마이크로컨트롤러 ATmega32U4', 37, 26, 11, 11, '#1c1f26', '플래시 32 KB(부트로더 4 KB), SRAM 2.5 KB, EEPROM 1 KB. USB 통신까지 직접 해요.'],
        ['클럭(16 MHz)', 22, 28, 11, 4.5, '#cfd6df', D_CLK],
        ['전압 레귤레이터', 10, 30, 7, 7, '#3a3f4a', D_REG],
        ['RESET 버튼', 5, 1.5, 6, 6, '#d64545', D_RESET],
        ['ICSP', 62, 23, 5, 8, '#d9b44a', D_ICSP + ' Leonardo는 SPI가 이 핀에만 있어요.'],
        ['LED (ON·L·TX·RX)', 27, 9, 4, 14, '#3fe07a', D_LED]
      ]
    }
  };
  const TABLE = [['', 'UNO R3', 'Nano', 'Mega 2560', 'Leonardo'],
    ['마이크로컨트롤러', 'ATmega328P', 'ATmega328P', 'ATmega2560', 'ATmega32U4'],
    ['크기(약, mm)', '69 × 53', '45 × 18', '102 × 53', '69 × 53'],
    ['디지털 핀', '14', '14', '54', '20'],
    ['PWM 핀', '6', '6', '15', '7'],
    ['아날로그 입력', '6', '8', '16', '12'],
    ['플래시 / SRAM', '32 KB / 2 KB', '32 KB / 2 KB', '256 KB / 8 KB', '32 KB / 2.5 KB'],
    ['I2C (SDA·SCL)', 'A4·A5', 'A4·A5', '20·21', '2·3'],
    ['USB 단자', 'B형', 'Mini-B', 'B형', 'Micro-B']];

  function boardView(root, id) {
    const B = BOARDS[id], k = 8, pad = 60;
    const svg = el('svg', { viewBox: `${-pad} ${-20} ${B.w * k + pad * 2} ${B.h * k + 40}`, role: 'img', 'aria-label': B.name + ' 구조 그림', class: 'ln-board' });
    svg.style.maxWidth = (B.w * k + pad * 2) + 'px';
    svg.appendChild(el('rect', { x: 0, y: 0, width: B.w * k, height: B.h * k, rx: 14, fill: B.color }));
    const info = html('div', { className: 'ln-info' }); info.setAttribute('aria-live', 'polite');
    const list = html('div', { className: 'ln-list' }), marks = [];
    const pick = i => {
      marks.forEach((m, j) => { m.box.setAttribute('stroke', i === j ? '#ffd400' : 'none'); m.btn.classList.toggle('on', i === j); });
      info.replaceChildren(html('b', { textContent: (i + 1) + '. ' + B.parts[i][0] }), html('div', { textContent: B.parts[i][6] }));
    };
    B.parts.forEach(([name, x, y, w, h, col], i) => {
      const box = el('rect', { x: x * k, y: y * k, width: w * k, height: h * k, rx: 4, fill: col, stroke: 'none', 'stroke-width': 6 });
      const g = el('g', { style: 'cursor:pointer' }, box, el('circle', { cx: (x + w / 2) * k, cy: (y + h / 2) * k, r: 11, fill: '#fff', stroke: '#1c2733', 'stroke-width': 1.5 }), text(String(i + 1), (x + w / 2) * k, (y + h / 2) * k + 5, 14));
      g.addEventListener('click', () => pick(i)); svg.appendChild(g);
      const btn = html('button', { type: 'button', textContent: (i + 1) + '. ' + name }); btn.addEventListener('click', () => pick(i)); list.appendChild(btn);
      marks.push({ box, btn });
    });
    svg.appendChild(text(B.name.replace('Arduino ', ''), B.w * k / 2, B.h * k * 0.68, 20, 'rgba(255,255,255,.75)'));
    root.replaceChildren(html('p', { textContent: B.intro }), svg, info, list);
    pick(0);
  }

  function boardTab(root, start) {
    const bar = html('div', { className: 'ln-bar' }), view = html('div'), btns = {};
    const show = id => { Object.keys(btns).forEach(k => btns[k].classList.toggle('on', k === id)); boardView(view, id); };
    Object.keys(BOARDS).forEach(id => { btns[id] = html('button', { type: 'button', textContent: BOARDS[id].name.replace('Arduino ', '') }); btns[id].addEventListener('click', () => show(id)); bar.appendChild(btns[id]); });
    const table = html('table');
    TABLE.forEach((row, i) => table.appendChild(html('tr', {}, ...row.map((c, j) => html(i && j ? 'td' : 'th', { textContent: c })))));
    root.replaceChildren(bar, view, html('h3', { textContent: '네 보드 비교' }), html('div', { className: 'ln-scroll' }, table),
      html('p', { className: 'ln-note', textContent: '네 보드 모두 5 V에서 동작해요. 핀 하나에는 20 mA 이하를 권장해요(40 mA를 넘으면 손상). 배치 그림은 부품 자리를 단순화한 것이고, 호환 보드는 USB 칩·단자 모양이 다를 수 있어요.' }));
    show(BOARDS[start] ? start : 'uno');
  }

  /* ---------- 브레드보드 ---------- */
  const COLS = 30, P = 24, X0 = 50;
  const ROWY = { tp: 22, tn: 46, a: 94, b: 118, c: 142, d: 166, e: 190, f: 250, g: 274, h: 298, i: 322, j: 346, bp: 394, bn: 418 };
  const hx = c => X0 + (c - 1) * P;
  /* 구멍 이름 → 안에서 이어진 묶음 이름 */
  const netOf = (r, c, split) => {
    if (r.length === 2) return r + (split && c > COLS / 2 ? '2' : '1');          // 전원 레일: 가로 한 줄
    return ('abcde'.includes(r) ? 'U' : 'L') + c;                                 // 가운데: 세로 5칸
  };
  const NETNAME = n => n[0] === 'U' || n[0] === 'L' ? `${n.slice(1)}번 열의 ${n[0] === 'U' ? 'a~e' : 'f~j'} 5구멍` : `${n[0] === 't' ? '위' : '아래'}쪽 ${n[1] === 'p' ? '+(빨강)' : '−(파랑)'} 전원 레일`;
  /* 배치 예시: lead = [행, 열], 부품 다리 두 개. link = 부품·점퍼선으로 이어지는 관계 설명 */
  const EXAMPLES = {
    none: { label: '빈 브레드보드', items: [], note: '구멍을 누르면 안에서 함께 이어진 구멍이 모두 빛나요.' },
    good: { label: 'LED 켜기 (바른 배선)', items: [['wire', ['tp', 5], ['a', 5], '#d64545'], ['res', ['c', 5], ['c', 10]], ['led', ['e', 10], ['e', 12]], ['wire', ['a', 12], ['tn', 12], '#26303c']], note: '+ 레일 → 빨간 점퍼선 → 5열 → 저항 → 10열 → LED → 12열 → 검은 점퍼선 → − 레일. 저항과 LED는 10열을 함께 써서 직렬로 이어져요. 전원 레일에는 아두이노의 5V(또는 신호 핀)와 GND를 연결해요.' },
    bad: { label: '흔한 실수: 두 다리를 같은 열에', items: [['res', ['a', 8], ['e', 8]]], note: '❌ 저항의 두 다리가 모두 8열의 a~e에 꽂혔어요. 안에서 이미 이어져 있어 전류가 저항을 지나지 않고 금속판으로 흘러요(합선). 두 다리는 서로 다른 열에 꽂아요.' },
    chip: { label: '버튼·칩은 가운데 홈에 걸치기', items: [['chip', ['e', 12], ['f', 15]]], note: '가운데 홈을 걸치면 위쪽 다리와 아래쪽 다리가 서로 떨어져요. 좁은 칩은 다리마다 4구멍이 남아요. Nano는 핀 줄 간격이 넓어 보드가 구멍을 덮기 때문에 보통 한쪽 2구멍, 다른 쪽 3구멍만 남아요.' }
  };

  function breadTab(root) {
    let split = false, inside = false, ex = 'none', picked = null, quiz = null, score = [0, 0];
    const svg = el('svg', { viewBox: `0 0 ${X0 * 2 + (COLS - 1) * P} 440`, role: 'img', 'aria-label': '브레드보드 그림. 구멍을 누르면 연결된 구멍이 강조됩니다.', class: 'ln-bread' });
    const info = html('div', { className: 'ln-info' }); info.setAttribute('aria-live', 'polite');
    function draw() {
      svg.replaceChildren(el('rect', { x: 4, y: 4, width: X0 * 2 + (COLS - 1) * P - 8, height: 432, rx: 12, fill: '#f4f1e8', stroke: '#c9c3b2', 'stroke-width': 2 }),
        el('rect', { x: 26, y: 208, width: (COLS - 1) * P + 48, height: 24, rx: 4, fill: '#ddd8c8' }));
      [['tp', '#d64545', -14], ['tn', '#1f6fd6', 14], ['bp', '#d64545', -14], ['bn', '#1f6fd6', 14]].forEach(([r, col, off]) => {
        const seg = split ? [[1, 15], [16, COLS]] : [[1, COLS]];
        seg.forEach(([a, b]) => svg.appendChild(el('line', { x1: hx(a) - 8, y1: ROWY[r] + off, x2: hx(b) + 8, y2: ROWY[r] + off, stroke: col, 'stroke-width': 3 })));
        svg.appendChild(text(r[1] === 'p' ? '+' : '−', 24, ROWY[r] + 6, 20, col));
      });
      'abcdefghij'.split('').forEach(r => svg.appendChild(text(r, 24, ROWY[r] + 5, 13, '#7a7565')));
      for (let c = 1; c <= COLS; c++) if (c === 1 || c % 5 === 0) { svg.appendChild(text(String(c), hx(c), 76, 12, '#7a7565')); svg.appendChild(text(String(c), hx(c), 370, 12, '#7a7565')); }
      if (inside) {
        for (let c = 1; c <= COLS; c++) [['a', 'e'], ['f', 'j']].forEach(([a, b]) => svg.appendChild(el('rect', { x: hx(c) - 8, y: ROWY[a] - 9, width: 16, height: ROWY[b] - ROWY[a] + 18, rx: 6, fill: '#c9a227', 'fill-opacity': .55 })));
        ['tp', 'tn', 'bp', 'bn'].forEach(r => (split ? [[1, 15], [16, COLS]] : [[1, COLS]]).forEach(([a, b]) => svg.appendChild(el('rect', { x: hx(a) - 9, y: ROWY[r] - 8, width: hx(b) - hx(a) + 18, height: 16, rx: 6, fill: '#c9a227', 'fill-opacity': .55 }))));
      }
      const hot = picked && !quiz ? netOf(picked[0], picked[1], split) : null;
      Object.keys(ROWY).forEach(r => {
        for (let c = 1; c <= COLS; c++) {
          const on = hot && netOf(r, c, split) === hot, q = quiz && quiz.h.some(([qr, qc]) => qr === r && qc === c);
          if (on || q) svg.appendChild(el('circle', { cx: hx(c), cy: ROWY[r], r: 11, fill: q ? '#ff7a00' : '#2ecc71', 'fill-opacity': .85 }));
          svg.appendChild(el('rect', { x: hx(c) - 5, y: ROWY[r] - 5, width: 10, height: 10, rx: 2, fill: '#3b3a35' }));
          const hit = el('rect', { x: hx(c) - 12, y: ROWY[r] - 12, width: 24, height: 24, fill: 'transparent', style: 'cursor:pointer' });
          hit.addEventListener('click', () => { if (quiz) return; picked = [r, c]; say(); draw(); }); svg.appendChild(hit);
        }
      });
      if (!quiz) EXAMPLES[ex].items.forEach(([kind, a, b, col]) => part(kind, a, b, col));
    }
    function part(kind, a, b, col) {
      const x1 = hx(a[1]), y1 = ROWY[a[0]], x2 = hx(b[1]), y2 = ROWY[b[0]], g = el('g', { 'pointer-events': 'none' });
      const line = (stroke, w) => g.appendChild(el('path', { d: `M${x1} ${y1} L${x2} ${y2}`, stroke, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none' }));
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      if (kind === 'wire') line(col, 6);
      else if (kind === 'res') { line('#8d96a3', 4); const t = el('g', { transform: `translate(${mx} ${my}) rotate(${ang})` }, el('rect', { x: -30, y: -10, width: 60, height: 20, rx: 9, fill: '#ecd5a6', stroke: '#a58650', 'stroke-width': 2 })); [['-16', '#d64545'], ['-6', '#d64545'], ['4', '#7a4a1c'], ['16', '#d4a82a']].forEach(([x, c]) => t.appendChild(el('rect', { x, y: -10, width: 5, height: 20, fill: c }))); g.appendChild(t); }
      else if (kind === 'led') { line('#8d96a3', 4); g.appendChild(el('circle', { cx: mx, cy: my - 2, r: 13, fill: '#ff3b30', stroke: '#8a1f1f', 'stroke-width': 2 })); g.appendChild(text('+', x1 - 4, y1 + 22, 14, '#d64545')); g.appendChild(text('−', x2 + 4, y2 + 22, 14, '#26303c')); }
      else {
        g.appendChild(el('rect', { x: x1 - 8, y: y1 + 8, width: x2 - x1 + 16, height: y2 - y1 - 16, rx: 4, fill: '#2f3644' }));
        for (let c = a[1]; c <= b[1]; c++) [y1, y2].forEach(y => g.appendChild(el('rect', { x: hx(c) - 4, y: y - 5, width: 8, height: 14, fill: '#c9ced6' })));
        g.appendChild(text('칩', mx, my + 5, 14, '#fff'));
      }
      [[x1, y1], [x2, y2]].forEach(([x, y]) => g.appendChild(el('circle', { cx: x, cy: y, r: 3.5, fill: '#1c2733' })));
      svg.appendChild(g);
    }
    function say() {
      if (quiz) return;
      if (!picked) { info.textContent = EXAMPLES[ex].note; return; }
      const n = netOf(picked[0], picked[1], split);
      info.replaceChildren(html('b', { textContent: NETNAME(n) }), html('div', { textContent: (n[0] === 'U' || n[0] === 'L' ? '세로로 5개가 금속판 하나로 이어져 있어요. 옆 열, 그리고 가운데 홈 건너편과는 이어지지 않아요.' : '가로 방향으로 길게 이어져 있어요. 전원(5V)과 GND를 여기에 꽂아 여러 곳에서 나눠 써요.' + (split ? ' 이 제품은 가운데에서 끊겨 있어 점퍼선으로 이어야 해요.' : '')) }));
    }
    /* 퀴즈: 두 구멍이 안에서 이어졌을까? */
    const ans = html('span'), rows = Object.keys(ROWY), rnd = n => Math.floor(Math.random() * n);
    function ask() {
      const h1 = [rows[rnd(rows.length)], 1 + rnd(COLS)], want = Math.random() < 0.5, all = [];
      rows.forEach(r => { for (let c = 1; c <= COLS; c++) if (!(r === h1[0] && c === h1[1])) all.push([r, c]); });
      const same = h => netOf(h[0], h[1], split) === netOf(h1[0], h1[1], split);
      let pool = all.filter(h => same(h) === want);
      if (!want) { const near = pool.filter(h => Math.abs(h[1] - h1[1]) <= 2); if (near.length) pool = near; }      // 헷갈리는 가까운 구멍을 고른다
      quiz = { h: [h1, pool[rnd(pool.length)]], done: false };
      info.textContent = '주황색 두 구멍은 안에서 이어져 있을까요?';
      const b = (label, v) => { const e = html('button', { type: 'button', textContent: label }); e.addEventListener('click', () => answer(v)); return e; };
      ans.replaceChildren(b('이어짐', true), b('안 이어짐', false)); draw();
    }
    function answer(v) {
      if (!quiz || quiz.done) return; quiz.done = true;
      const [a, b] = quiz.h, na = netOf(a[0], a[1], split), yes = na === netOf(b[0], b[1], split), ok = v === yes;
      score[0] += ok ? 1 : 0; score[1]++;
      info.textContent = `${ok ? '✔ 맞았어요.' : '✖ 아니에요.'} ${yes ? '둘 다 ' + NETNAME(na) + '에 있어요.' : NETNAME(na) + '과(와) ' + NETNAME(netOf(b[0], b[1], split)) + '은(는) 따로예요.'} (${score[0]}/${score[1]})`;
      const next = html('button', { type: 'button', textContent: '다음 문제' }), end = html('button', { type: 'button', textContent: '퀴즈 끝내기' });
      next.addEventListener('click', ask); end.addEventListener('click', stop); ans.replaceChildren(next, end);
    }
    function stop() { quiz = null; picked = null; ans.replaceChildren(); say(); draw(); }
    const sel = html('select'); sel.setAttribute('aria-label', '배치 예시');
    Object.keys(EXAMPLES).forEach(k => sel.appendChild(new Option(EXAMPLES[k].label, k)));
    sel.addEventListener('change', () => { ex = sel.value; stop(); });
    const check = (label, on) => { const c = html('input', { type: 'checkbox' }); c.addEventListener('change', () => on(c.checked)); return html('label', {}, c, ' ' + label); };
    const q = html('button', { type: 'button', textContent: '❓ 연결 퀴즈' }); q.addEventListener('click', () => { picked = null; ask(); });
    root.replaceChildren(html('p', { textContent: '브레드보드는 납땜 없이 부품을 꽂아 회로를 만드는 판이에요. 겉에서는 구멍만 보이지만 속에는 금속 집게가 일정한 규칙으로 구멍을 이어 줘요.' }),
      html('div', { className: 'ln-bar' }, sel, check('속 금속판 보기', v => { inside = v; draw(); }), check('전원 레일이 가운데서 끊긴 제품', v => { split = v; stop(); }), q, ans),
      info, html('div', { className: 'ln-scroll' }, svg),
      html('h3', { textContent: '기억할 세 가지' }),
      html('ul', {}, html('li', { textContent: '가운데 부분은 세로 5칸(a~e, f~j)이 이어져 있고, 가운데 홈을 건너서는 이어지지 않아요.' }),
        html('li', { textContent: '양옆의 + − 레일은 가로로 이어져요. 긴 브레드보드는 중간에서 끊긴 제품도 있으니 선 색이 끊겼는지 확인해요.' }),
        html('li', { textContent: '한 부품의 두 다리는 서로 다른 묶음에 꽂고, 두 부품을 이으려면 같은 묶음에 꽂아요.' })));
    say(); draw();
  }

  /* ---------- 브레드보드로 아두이노 만들기 ---------- */
  // 칩은 홈을 건너 8~21번 열에 꽂는다. 1~14번 다리: f행 왼→오, 15~28번 다리: e행 오→왼
  const PINNAME = ['RESET', 'D0 RX', 'D1 TX', 'D2', 'D3', 'D4', 'VCC', 'GND', 'XTAL1', 'XTAL2', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'AVCC', 'AREF', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  const RED = '#d64545', BLK = '#2b2f36', YEL = '#d99a00', GRN = '#1f9d4c', BLU = '#1f6fd6';
  const W = (a, b, col) => ({ k: 'w', a, b, col }), PT = (k, a, b, label) => ({ k, a, b, label }), TAG = (a, label, col) => ({ k: 'tag', a, label, col });
  const STEPS = [
    { t: '① 칩 꽂기', items: [], d: 'ATmega328P(DIP 28핀)를 가운데 홈에 걸쳐 8~21번 열에 꽂아요. 반달 홈을 왼쪽으로 두면 왼쪽 아래가 1번 핀이에요. 다리가 벌어져 있으면 책상에 대고 살짝 모은 뒤 꽂아요.' },
    { t: '② 전원과 콘덴서', items: [W('j14', 'bp14', RED), W('j15', 'bn15', BLK), W('a16', 'tp16', RED), W('a14', 'tn14', BLK), W('bp29', 'tp29', RED), W('bn27', 'tn27', BLK), PT('cer', 'g14', 'g15', '0.1µF'), PT('cer', 'b14', 'b16', '0.1µF')], d: '7번(VCC)·20번(AVCC)은 + 레일, 8번·22번(GND)은 − 레일에 이어요. 위아래 레일도 서로 이어요. 칩 바로 옆의 0.1 µF 콘덴서는 전압이 순간적으로 흔들리는 것을 막아 줘요.' },
    { t: '③ 리셋', items: [PT('res', 'i8', 'bp8', '10kΩ')], d: '1번(RESET)을 10 kΩ으로 + 레일에 이어요. 평소에는 5 V로 붙잡아 두고, 0 V가 되면 프로그램이 처음부터 다시 시작해요. 원하면 1번과 GND 사이에 버튼을 달아 리셋 버튼을 만들 수 있어요.' },
    { t: '④ 시계(클럭)', items: [PT('xtal', 'g16', 'g17', '16MHz'), PT('cer', 'i16', 'bn16', '22pF'), PT('cer', 'j17', 'bn17', '22pF')], d: '9번·10번 사이에 16 MHz 수정 진동자를 꽂고, 양쪽 다리에서 GND로 18~22 pF 세라믹 콘덴서를 하나씩 이어요. 선은 짧을수록 좋아요.' },
    { t: '⑤ 13번 LED', items: [PT('res', 'a17', 'a23', '220Ω'), PT('led', 'b23', 'b24', 'LED'), W('a24', 'tn24', BLK)], d: '19번 핀이 아두이노의 D13이에요. 220 Ω 저항 → LED 긴 다리(+) → 짧은 다리(−) → GND 순서로 이어요. Blink 예제로 확인할 자리예요.' },
    { t: '⑥ 부트로더 굽기', items: [TAG('h8', 'UNO D10', YEL), TAG('a19', 'UNO D11', GRN), TAG('a18', 'UNO D12', BLU), TAG('c17', 'UNO D13', YEL), TAG('bp2', 'UNO 5V', RED), TAG('bn3', 'UNO GND', BLK)], d: '새 칩에는 부트로더가 없어서 처음 한 번 구워야 해요. (1) UNO만 컴퓨터에 연결해 예제 ArduinoISP를 업로드하고 (2) 그림처럼 이은 뒤 UNO의 RESET(+ 긴 다리)과 GND 사이에 10 µF 전해 콘덴서를 꽂고(업로드한 다음에 꽂아야 해요) (3) 도구 → 보드에서 Arduino Uno, 프로그래머에서 Arduino as ISP를 고르고 (4) 부트로더 굽기를 눌러요. 끝나면 D10~D13 선을 빼요. 부트로더가 이미 든 칩은 이 단계를 건너뛰어요.' },
    { t: '⑦ 스케치 올리기', only: true, items: [TAG('h8', 'UNO RESET', YEL), TAG('h9', 'UNO RX 0', GRN), TAG('h10', 'UNO TX 1', BLU), TAG('bp2', 'UNO 5V', RED), TAG('bn3', 'UNO GND', BLK)], d: '⑥의 10 µF 콘덴서를 빼고, UNO 보드의 ATmega 칩을 조심히 뽑아요(방향을 기억해 두세요). 칩이 소켓에 꽂힌 긴 모양(DIP형) UNO만 뽑을 수 있어요. 남은 USB 변환 칩을 빌려 쓰고, 도구 → 보드는 부트로더를 구울 때와 같게 골라요. UNO의 RX(0) → 칩 2번, TX(1) → 칩 3번, RESET → 1번, 5V·GND를 잇고 평소처럼 업로드해요. USB-시리얼 어댑터를 쓰면 TXD → 2번, RXD → 3번, DTR → 0.1 µF → 1번으로 이어요.' },
    { t: '⑧ 혼자 작동시키기', items: [TAG('bp2', '5V 전원 +', RED), TAG('bn3', '전원 −', BLK)], d: '업로드한 뒤에는 UNO 없이 5 V 전원만 주면 동작해요. 9 V 전지처럼 높은 전압은 바로 꽂지 말고 7805 정전압 회로(입력·출력에 10 µF)를 거쳐요. USB 전원과 다른 전원을 동시에 연결하지 마세요.' }
  ];
  function buildTab(root) {
    let step = 0;
    const svg = el('svg', { viewBox: `0 -66 ${X0 * 2 + (COLS - 1) * P} 576`, class: 'ln-bread', role: 'img', 'aria-label': '브레드보드에 아두이노를 만드는 배선 그림' });
    const info = html('div', { className: 'ln-info' }); info.setAttribute('aria-live', 'polite');
    const xy = h => { const r = h.replace(/\d+$/, ''); return [hx(+h.slice(r.length)), ROWY[r]]; };
    const line = (a, b, col, w) => svg.appendChild(el('path', { d: `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`, stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none' }));
    const label = (t, x, y, fill, size) => { const e = text(t, x, y, size || 11, fill); e.setAttribute('stroke', '#fff'); e.setAttribute('stroke-width', 3); e.setAttribute('paint-order', 'stroke'); svg.appendChild(e); };
    function item(it) {
      const a = xy(it.a), b = it.b && xy(it.b), mx = b && (a[0] + b[0]) / 2, my = b && (a[1] + b[1]) / 2;
      if (it.k === 'w') line(a, b, it.col, 4);
      else if (it.k === 'tag') {
        const top = a[1] < 220, lv = (tagNo++ % 3) * 18, end = [a[0], top ? -12 - lv : 452 + lv];
        line(a, end, it.col, 3); svg.appendChild(el('circle', { cx: a[0], cy: a[1], r: 5, fill: it.col })); label(it.label, end[0], end[1] + (top ? -4 : 13), '#1c2733');
      } else {
        line(a, b, '#8d96a3', 2.5);
        if (it.k === 'res') { svg.appendChild(el('rect', { x: mx - 20, y: my - 7, width: 40, height: 14, rx: 6, fill: '#d8b98a', stroke: '#8a6a3c', transform: `rotate(${Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI} ${mx} ${my})` })); }
        else if (it.k === 'cer') svg.appendChild(el('ellipse', { cx: mx, cy: my, rx: 9, ry: 8, fill: '#e59a3a', stroke: '#9a5a12' }));
        else if (it.k === 'xtal') svg.appendChild(el('rect', { x: mx - 14, y: my - 8, width: 28, height: 16, rx: 8, fill: '#cfd6df', stroke: '#6b7686' }));
        else svg.appendChild(el('circle', { cx: mx, cy: my, r: 9, fill: '#ff5a4d', stroke: '#a32a20' }));
        const side = it.k === 'cer' && a[0] === b[0] ? (it.a === 'i16' ? -24 : 24) : 0;      // 세로로 나란한 콘덴서 이름은 양옆에
        label(it.label, mx + side, side ? my + 4 : my - 11, '#1c2733', 10);
      }
    }
    let tagNo = 0;
    function draw() {
      tagNo = 0; svg.replaceChildren(el('rect', { x: 8, y: 6, width: X0 * 2 + (COLS - 1) * P - 16, height: 428, rx: 10, fill: '#f4f1e8', stroke: '#c9c3b2' }), el('rect', { x: 16, y: 210, width: X0 * 2 + (COLS - 1) * P - 32, height: 20, fill: '#ddd8c8' }));
      [['tp', RED, '+'], ['tn', BLU, '−'], ['bp', RED, '+'], ['bn', BLU, '−']].forEach(([r, c, t]) => svg.appendChild(text(t, 26, ROWY[r] + 6, 18, c)));
      Object.keys(ROWY).forEach(r => { for (let c = 1; c <= COLS; c++) svg.appendChild(el('rect', { x: hx(c) - 4, y: ROWY[r] - 4, width: 8, height: 8, rx: 1.5, fill: '#47453f' })); });
      // 칩
      const x0 = hx(8) - 12, x1 = hx(21) + 12;
      for (let k = 1; k <= 28; k++) { const c = k <= 14 ? 7 + k : 36 - k, y = k <= 14 ? ROWY.f : ROWY.e; svg.appendChild(el('rect', { x: hx(c) - 4, y: y - 8, width: 8, height: 16, fill: '#c9ced6' })); }
      svg.appendChild(el('rect', { x: x0, y: ROWY.e + 6, width: x1 - x0, height: ROWY.f - ROWY.e - 12, rx: 4, fill: '#1c1f26' }));
      svg.appendChild(el('circle', { cx: x0, cy: 220, r: 7, fill: '#f4f1e8' })); svg.appendChild(el('circle', { cx: x0 + 14, cy: ROWY.f - 12, r: 3, fill: '#fff' }));
      svg.appendChild(text('ATmega328P', (x0 + x1) / 2, 225, 14, '#e8ecf2'));
      for (let i = 0; i <= step; i++) if (i === step || !(STEPS[i].items[0] && STEPS[i].items[0].k === 'tag')) STEPS[i].items.forEach(item);
      info.replaceChildren(html('b', { textContent: STEPS[step].t }), html('div', { textContent: STEPS[step].d }));
      btns.forEach((b, i) => b.classList.toggle('on', i === step));
    }
    const btns = STEPS.map((q, i) => { const b = html('button', { type: 'button', textContent: q.t }); b.addEventListener('click', () => { step = i; draw(); }); return b; });
    const move = d => { step = Math.max(0, Math.min(STEPS.length - 1, step + d)); draw(); };
    const prev = html('button', { type: 'button', textContent: '◀ 이전' }), next = html('button', { type: 'button', textContent: '다음 ▶' });
    prev.addEventListener('click', () => move(-1)); next.addEventListener('click', () => move(1));
    const table = html('table');
    [['다리', '아두이노 이름'], ...PINNAME.map((n, i) => [String(i + 1), n])].forEach((row, i) => table.appendChild(html('tr', {}, ...row.map(c => html(i ? 'td' : 'th', { textContent: c })))));
    root.replaceChildren(
      html('p', { textContent: 'UNO의 핵심은 ATmega328P 칩 하나예요. 칩에 전원·리셋·시계 부품만 붙이면 브레드보드 위에 나만의 아두이노를 만들 수 있어요. USB 단자와 전압 조정기는 없으므로 프로그램을 올릴 때는 UNO를 도우미로 씁니다.' }),
      html('h3', { textContent: '준비물' }),
      html('ul', {}, ...['ATmega328P-PU (DIP 28핀)', '16 MHz 수정 진동자 1개, 18~22 pF 세라믹 콘덴서 2개', '10 kΩ 저항 1개, 0.1 µF 콘덴서 2개', 'LED 1개, 220 Ω 저항 1개 (시험용)', '브레드보드, 점퍼선, 도우미 UNO 보드와 USB 케이블'].map(t => html('li', { textContent: t }))),
      html('div', { className: 'ln-bar' }, ...btns), info, html('div', { className: 'ln-scroll' }, svg), html('div', { className: 'ln-bar' }, prev, next),
      html('h3', { textContent: '칩 다리와 아두이노 핀 이름' }), html('div', { className: 'ln-scroll ln-pins' }, table),
      html('p', { className: 'ln-note', textContent: '수정 진동자 없이 칩 안의 8 MHz 시계를 쓰는 방법도 있지만, 보드 설정을 따로 설치해야 해요. 이 만들기 과정은 화면 실험실에서 모의 실행되지 않아요. 참고: 수정 진동자·10 kΩ·22 pF·업로드 방법은 Arduino 공식 문서 "From Arduino to a Microcontroller on a Breadboard", 10 µF는 "ArduinoISP" 문서. 0.1 µF 콘덴서·DTR 연결·7805 전원은 일반적인 회로 설계 방식을 덧붙인 것이에요.' }));
    draw();
  }

  /* ---------- 창 ---------- */
  const style = html('style', { textContent: `
    .ln-back{position:fixed;inset:0;background:rgba(15,25,40,.55);z-index:10001;display:flex;align-items:center;justify-content:center;padding:10px}.ln-back[hidden]{display:none}
    .ln-box{background:#fff;border-radius:14px;width:100%;max-width:960px;height:94vh;display:flex;flex-direction:column}
    .ln-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid var(--border)}.ln-head span{flex:1}
    .ln-body{overflow:auto;padding:10px 16px 20px;line-height:1.6}.ln-body h3{margin:16px 0 6px;font-size:1.02em;color:#1d4a85}.ln-body ul{margin-left:20px}
    .ln-back button.on{background:var(--accent);border-color:var(--accent);color:#fff}
    .ln-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.ln-bar select{font:inherit;padding:6px 8px}
    .ln-board{display:block;width:100%;margin:6px auto}.ln-info{background:#eef5ff;border:1px solid #b9d3f5;border-radius:8px;padding:8px 12px;margin:8px 0;min-height:3.2em}
    .ln-list{display:flex;flex-wrap:wrap;gap:6px}.ln-list button{font-size:.85em;padding:5px 9px}
    .ln-scroll{overflow-x:auto}.ln-bread{display:block;width:100%;min-width:640px}.ln-pins table{min-width:0;max-width:340px}
    .ln-body table{border-collapse:collapse;width:100%;font-size:.9em;min-width:520px}.ln-body th,.ln-body td{border:1px solid var(--border);padding:4px 8px;text-align:center}.ln-body th{background:#f2f5fa}
    .ln-note{font-size:.85em;color:var(--sub);margin-top:8px}` });
  const body = html('div', { className: 'ln-body' });
  const tabs = { board: html('button', { type: 'button', textContent: '🔍 보드 구조' }), bread: html('button', { type: 'button', textContent: '🍞 브레드보드' }), build: html('button', { type: 'button', textContent: '🛠 직접 만들기' }) };
  const close = html('button', { type: 'button', textContent: '✕' }); close.setAttribute('aria-label', '닫기');
  const box = html('div', { className: 'ln-box' }, html('div', { className: 'ln-head' }, tabs.board, tabs.bread, tabs.build, html('span'), close), body);
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '아두이노 학습 자료');
  const back = html('div', { className: 'ln-back', hidden: true }, box);
  let opener = null;
  function open(tab) {
    Object.keys(tabs).forEach(k => tabs[k].classList.toggle('on', k === tab));
    back.hidden = false; body.scrollTop = 0;
    if (tab === 'bread') breadTab(body); else if (tab === 'build') buildTab(body); else boardTab(body, window.CircuitLab && window.CircuitLab.state.board);
  }
  const shut = () => { back.hidden = true; if (opener) opener.focus(); };
  tabs.board.addEventListener('click', () => open('board'));
  tabs.bread.addEventListener('click', () => open('bread'));
  tabs.build.addEventListener('click', () => open('build'));
  close.addEventListener('click', shut);
  back.addEventListener('click', e => { if (e.target === back) shut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !back.hidden) shut(); });
  document.head.appendChild(style); document.body.appendChild(back);
  const header = document.querySelector('header'), before = header.querySelector('.spacer');
  [['board', '🔍 보드 구조'], ['bread', '🍞 브레드보드'], ['build', '🛠 직접 만들기']].forEach(([tab, label]) => {
    const b = html('button', { type: 'button', textContent: label });
    b.addEventListener('click', () => { opener = b; open(tab); close.focus(); });
    header.insertBefore(b, before);
  });
  const m = /[?&]learn=(board|bread|build)\b/.exec(location.search); if (m) open(m[1]);
})();

/* 마이크로비트 실험실: 파이썬은 sim/(MicroPython 시뮬레이터 자체 빌드), 블록은 MakeCode(외부, 누를 때만 연결). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const T = s => (window.CRI ? CRI.t(s) : s);
  const G = 9.8;

  /* ── 예제 ── ts 는 블록 화면에 불러올 같은 실험(MakeCode 가 블록으로 바꿔 보여 준다) */
  const EX = {
    start: {
      title: '처음 시작 — 온도와 밝기 보기',
      principle: '마이크로비트에는 온도·빛·가속도 센서와 LED 25개, 단추 2개가 들어 있어요.',
      tip: 'A·B 단추를 눌러 보고, 오른쪽 장치에서 온도와 밝기를 바꾼 뒤 다시 눌러요.',
      py: `from microbit import *

# A 단추: 온도, B 단추: 빛의 밝기
display.show(Image.HEART)
print("A = 온도, B = 밝기")

while True:
    if button_a.was_pressed():
        t = temperature()
        print("온도", t)
        display.scroll(t)
    if button_b.was_pressed():
        light = display.read_light_level()
        print("밝기", light)
        display.scroll(light)
    sleep(100)
`,
      ts: `basic.showIcon(IconNames.Heart)
input.onButtonPressed(Button.A, function () {
    serial.writeLine("온도 " + input.temperature())
    basic.showNumber(input.temperature())
})
input.onButtonPressed(Button.B, function () {
    serial.writeLine("밝기 " + input.lightLevel())
    basic.showNumber(input.lightLevel())
})
`,
    },
    tilt: {
      title: '기울기 각도 재기 (수평계)', line: true,
      principle: '가만히 있는 가속도 센서는 중력의 방향을 알려 줘요. 좌우 성분과 수직 성분의 비에서 θ = atan(x / −z) 입니다.',
      tip: '오른쪽에서 각도를 바꾸며 센서로 계산한 값과 같은지 비교해요. 점은 낮은 쪽으로 움직여요.',
      py: `from microbit import *
import math

print("시간(s),기울기(도)")
start = running_time()

while True:
    x, y, z = accelerometer.get_values()      # 단위: mg (1000 mg ≈ 1 g)
    angle = math.degrees(math.atan2(x, -z))   # 좌우로 기울인 각도
    t = (running_time() - start) / 1000
    print("{:.1f},{:.1f}".format(t, angle))

    # LED 한 점이 낮은 쪽으로 움직이는 수평계
    col = min(4, max(0, 2 + round(angle / 15)))
    display.clear()
    display.set_pixel(col, 2, 9)
    sleep(300)
`,
      ts: `serial.writeLine("시간(s),기울기(도)")
let start = input.runningTime()
basic.forever(function () {
    let angle = input.rotation(Rotation.Roll)
    serial.writeLine("" + (input.runningTime() - start) / 1000 + "," + angle)
    basic.clearScreen()
    led.plot(Math.constrain(2 + Math.round(angle / 15), 0, 4), 2)
    basic.pause(300)
})
`,
    },
    fall: {
      title: '자유 낙하 시간으로 높이 구하기',
      principle: '떨어지는 동안 가속도 센서의 값은 0에 가까워요(무중량 상태). 그 시간 t에서 h = ½gt² 를 계산해요.',
      tip: '높이를 바꿔 떨어뜨리고 계산한 높이와 비교해요. 높이가 4배면 시간은 몇 배일까요? 실제 보드는 푹신한 곳에 떨어뜨려요.',
      py: `from microbit import *
import math

G = 9.8
print("낙하 시간(s),계산한 높이(m)")

def strength():                # 가속도의 크기 (mg)
    x, y, z = accelerometer.get_values()
    return math.sqrt(x*x + y*y + z*z)

while True:
    display.show(Image.ARROW_S)
    while strength() > 350:    # 낙하 시작: 값이 0에 가까워진다
        sleep(1)
    t0 = running_time()
    while strength() < 1500:   # 바닥에 닿는 충격
        sleep(1)
    t = (running_time() - t0) / 1000
    h = 0.5 * G * t * t        # h = ½gt²
    print("{:.3f},{:.2f}".format(t, h))
    display.show(Image.YES)
    sleep(50)
`,
      ts: `serial.writeLine("낙하 시간(s),계산한 높이(m)")
basic.forever(function () {
    basic.showArrow(ArrowNames.South)
    while (input.acceleration(Dimension.Strength) > 350) {
        basic.pause(1)
    }
    let t0 = input.runningTime()
    while (input.acceleration(Dimension.Strength) < 1500) {
        basic.pause(1)
    }
    let t = (input.runningTime() - t0) / 1000
    let h = 0.5 * 9.8 * t * t
    serial.writeLine("" + t + "," + h)
    basic.showIcon(IconNames.Yes)
    basic.pause(50)
})
`,
    },
    pendulum: {
      title: '단진자의 주기와 중력 가속도',
      principle: '추에 매단 센서의 값은 가장 낮은 곳을 지날 때 가장 커요. 한 주기에 두 번 커지므로 이를 세어 주기 T를 재고 g = 4π²L / T² 를 구해요.',
      tip: '흔들기를 시작한 뒤 마이크로비트의 A를 눌러요. 길이를 바꿀 때는 코드의 LENGTH도 같게 고치고 T와 L의 관계를 찾아요.',
      py: `from microbit import *
import math

LENGTH = 1.00      # 실의 길이(받침점~보드 중심), m
N = 5              # 몇 번의 주기를 잴까

def strength():
    x, y, z = accelerometer.get_values()
    return math.sqrt(x*x + y*y + z*z)

print("실의 길이(m),주기(s)")
print("진자를 흔든 뒤 A 단추")

while True:
    display.show("A")
    while not button_a.was_pressed():
        sleep(50)
    display.show(Image.CLOCK3)

    # 1) 3초 동안 가장 큰 값과 작은 값을 찾아 기준선 정하기
    hi, lo = 0, 9999
    t0 = running_time()
    while running_time() - t0 < 3000:
        s = strength()
        hi, lo = max(hi, s), min(lo, s)
        sleep(10)
    mid, gap = (hi + lo) / 2, (hi - lo) / 8
    if hi - lo < 20:
        print("흔들림이 너무 작아요")
        continue

    # 2) 기준선을 아래에서 위로 지나는 때를 센다 (한 주기에 두 번)
    count = 0
    above = strength() > mid
    while count <= 2 * N:
        s = strength()
        if not above and s > mid + gap:
            above = True
            now = running_time()
            if count == 0:
                first = now
            count += 1
        elif above and s < mid - gap:
            above = False
        sleep(5)

    T = (now - first) / 1000 / N
    g = 4 * math.pi ** 2 * LENGTH / T ** 2
    print("{:.2f},{:.3f}".format(LENGTH, T))
    print("g =", round(g, 2), "m/s^2")
    display.scroll("{:.2f}".format(T))
`,
      ts: `let LENGTH = 1
let N = 5
let hi = 0
let lo = 0
let mid = 0
let gap = 0
let begin = 0
let count = 0
let first = 0
let now = 0
let period = 0
let sample = 0
let above = false
serial.writeLine("실의 길이(m),주기(s)")
input.onButtonPressed(Button.A, function () {
    basic.showIcon(IconNames.Target)
    hi = 0
    lo = 9999
    begin = input.runningTime()
    while (input.runningTime() - begin < 3000) {
        sample = input.acceleration(Dimension.Strength)
        hi = Math.max(hi, sample)
        lo = Math.min(lo, sample)
        basic.pause(10)
    }
    mid = (hi + lo) / 2
    gap = (hi - lo) / 8
    count = 0
    above = input.acceleration(Dimension.Strength) > mid
    while (count <= 2 * N) {
        sample = input.acceleration(Dimension.Strength)
        if (!(above) && sample > mid + gap) {
            above = true
            now = input.runningTime()
            if (count == 0) {
                first = now
            }
            count += 1
        } else if (above && sample < mid - gap) {
            above = false
        }
        basic.pause(5)
    }
    period = (now - first) / 1000 / N
    serial.writeLine("" + LENGTH + "," + period)
    serial.writeLine("g = " + 39.48 * LENGTH / (period * period))
    basic.showNumber(Math.round(period * 100) / 100)
})
`,
    },
    cooling: {
      title: '식는 물체의 냉각 곡선', line: true,
      principle: '온도 차 ΔT가 클수록 빨리 식어요(뉴턴의 냉각 법칙). ΔT는 시간 상수 τ에 따라 ΔT = ΔT₀·e^(−t/τ) 로 줄어요.',
      tip: '마이크로비트의 A를 누르자마자 “꺼내기”를 눌러요. 온도 차가 절반이 되는 시간에서 τ를 구해 장치의 τ와 비교해요. 장치의 시간은 빠르게 흘러요.',
      py: `from microbit import *
import math

ROOM = 20          # 주위 온도 (°C)
print("시간(s),온도(C)")
print("A 단추를 누르면 기록 시작")
display.show("A")
while not button_a.was_pressed():
    sleep(50)

T0 = temperature()
start = running_time()
half = None

while True:
    t = (running_time() - start) / 1000
    T = temperature()
    print("{:.1f},{}".format(t, T))
    if half is None and T0 - ROOM > 5 and T - ROOM <= (T0 - ROOM) / 2:
        half = t
        print("온도 차가 절반:", round(half, 1), "s  →  τ = t / ln2 =", round(half / math.log(2), 1), "s")
    display.clear()
    for i in range(min(25, max(0, T - ROOM))):   # 남은 온도 차를 점의 수로
        display.set_pixel(i % 5, 4 - i // 5, 9)
    sleep(500)
`,
      ts: `let ROOM = 20
serial.writeLine("시간(s),온도(C)")
basic.showString("A")
while (!(input.buttonIsPressed(Button.A))) {
    basic.pause(50)
}
let firstTemp = input.temperature()
let start = input.runningTime()
let found = false
basic.forever(function () {
    let seconds = (input.runningTime() - start) / 1000
    let temp = input.temperature()
    serial.writeLine("" + seconds + "," + temp)
    if (!(found) && firstTemp - ROOM > 5 && temp - ROOM <= (firstTemp - ROOM) / 2) {
        found = true
        serial.writeLine("half = " + seconds + " s")
    }
    led.toggle(2, 2)
    basic.pause(500)
})
`,
    },
    light: {
      title: '거리에 따른 빛의 밝기',
      principle: '작은 광원에서 나온 빛은 거리가 멀어질수록 넓게 퍼져, 밝기가 거리의 제곱에 반비례해요.',
      tip: '장치의 거리를 코드의 r과 같게(10 cm부터 5 cm씩) 맞추고 마이크로비트의 A를 눌러요. “밝기 × r²”이 일정한지 보고, B로 처음부터 다시 해요.',
      py: `from microbit import *

r = 10             # 광원까지의 거리 (cm)
print("거리(cm),밝기")
print("거리를 맞추고 A 단추, B = 처음부터")
display.show("A")

while True:
    if button_a.was_pressed():
        total = 0
        for i in range(10):                # 10번 재어 평균
            total += display.read_light_level()
            sleep(20)
        light = total / 10
        print("{},{:.1f}".format(r, light))
        print("밝기 × r² =", round(light * r * r))
        r += 5
        display.scroll(r, delay=80)      # 다음 거리
        display.show("A")
    if button_b.was_pressed():
        r = 10
        print("거리(cm),밝기")
        display.scroll(r, delay=80)
        display.show("A")
    sleep(50)
`,
      ts: `let r = 10
let total = 0
let average = 0
serial.writeLine("거리(cm),밝기")
input.onButtonPressed(Button.A, function () {
    total = 0
    for (let i = 0; i < 10; i++) {
        total += input.lightLevel()
        basic.pause(20)
    }
    average = total / 10
    serial.writeLine("" + r + "," + average)
    serial.writeLine("light * r * r = " + Math.round(average * r * r))
    r += 5
    basic.showNumber(r)
})
input.onButtonPressed(Button.B, function () {
    r = 10
    serial.writeLine("거리(cm),밝기")
    basic.showNumber(r)
})
`,
    },
  };
  const GROUPS = [['기초', ['start']], ['물리 실험', ['tilt', 'fall', 'pendulum', 'cooling', 'light']]];

  /* ── 상태 ── */
  const KEY = 'microbitLab-v1';
  let cur = 'start', unlocked = false, rigStop = () => { };
  const code = $('code'), sim = $('sim');
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ ex: cur, code: code.value })); } catch (e) { } };
  const status = (m, bad) => { $('status').textContent = m; $('status').className = 'st' + (bad ? ' bad' : ''); };
  const toSim = msg => sim.contentWindow.postMessage(msg, location.origin === 'null' ? '*' : location.origin);

  /* ── 코드 창 ── */
  const gutter = () => { $('gutter').textContent = code.value.split('\n').map((_, i) => i + 1).join('\n'); };
  function insert(text) { code.setRangeText(text, code.selectionStart, code.selectionEnd, 'end'); gutter(); store(); }
  code.addEventListener('input', () => { gutter(); store(); });
  code.addEventListener('scroll', () => { $('gutter').scrollTop = code.scrollTop; });
  code.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert('    '); }
    else if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      const line = code.value.slice(0, code.selectionStart).split('\n').pop();
      insert('\n' + line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : ''));
    }
  });

  /* ── 실행 ── */
  let running = null;
  function stopSim() { running = null; toSim({ kind: 'stop' }); }
  function restartMeasurement() {
    if (running === null) return;
    serialBreak();
    if (cur === 'cooling') { pts = []; draw(); }
    flash(running);
  }
  function flash(source = code.value) {
    running = source;
    toSim({ kind: 'flash', filesystem: { 'main.py': new TextEncoder().encode(source) } });
    status('✔ 실행 중');
    $('simbox').classList.remove('call');
    setTimeout(() => rigSend(), 300);
  }
  $('run').addEventListener('click', () => {
    serialBreak();
    if (unlocked) return flash();
    status('가상 마이크로비트 가운데의 ▶를 한 번 눌러 주세요.', true);
    const box = $('simbox'); box.classList.remove('call'); void box.offsetWidth; box.classList.add('call');
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  $('stop').addEventListener('click', () => { stopSim(); status('정지했어요.'); });
  $('restore').addEventListener('click', () => { if (code.value === EX[cur].py || confirm(T('고친 코드를 지우고 예제 코드로 되돌릴까요?'))) { code.value = EX[cur].py; gutter(); store(); } });
  $('down').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code.value], { type: 'text/x-python' })); a.download = 'main.py'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  window.addEventListener('message', e => {
    if (e.source !== sim.contentWindow || !e.data) return;
    const d = e.data;
    if (d.kind === 'ready') rigSend();
    else if (d.kind === 'request_flash') { unlocked = true; serialBreak(); flash(); }
    else if (d.kind === 'serial_output') onSerial(d.data);
    else if (d.kind === 'internal_error') status('시뮬레이터에 문제가 생겼어요. 새로고침해 주세요.', true);
  });

  window.addEventListener('mb-upload', () => { stopSim(); serialBreak(); status(''); });   // board.js: 실제 보드에 올리기
  window.addEventListener('mb-serial', e => onSerial(e.detail));

  /* ── 시리얼·그래프 ── */
  let line = '', log = '', head = null, pts = [];
  let lightReset = null;
  const NUM = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*$/;
  function serialBreak() { if (log && !log.endsWith('\n')) log += '\n'; line = ''; }
  function onSerial(s) {
    s = s.replace(/\r/g, '');
    log = (log + s).split('\n').slice(-300).join('\n');
    const out = $('serial'); out.textContent = log; out.scrollTop = out.scrollHeight;
    if (/Traceback/.test(s)) status('코드에 오류가 있어요. 시리얼 출력의 마지막 줄을 확인하세요.', true);
    const parts = (line + s).split('\n'); line = parts.pop();
    let changed = false;
    parts.forEach(l => {
      const m = NUM.exec(l);
      if (m) { if (!Number.isFinite(+m[1]) || !Number.isFinite(+m[2])) return; pts.push([+m[1], +m[2]]); if (pts.length > 600) pts.shift(); changed = true; return; }
      const h = /^([^,=]{1,24}),([^,=]{1,24})$/.exec(l.trim());
      if (h && !/^(Traceback|File)/.test(l) && !h.slice(1).some(v => /^\s*[+-]?(?:[\d.]|NaN|Infinity)/i.test(v))) {
        if (!head || head[0] !== h[1] || head[1] !== h[2]) { head = [h[1], h[2]]; pts = []; changed = true; }
        else if (cur === 'light' && l.trim() === '거리(cm),밝기') { pts = []; changed = true; lightReset?.(); }
        else if (EX[cur].line && pts.length) { pts = []; changed = true; }      // 시간 그래프는 다시 실행하면 새로 그린다
      }
    });
    if (changed) draw();
  }
  $('sclear').addEventListener('click', () => { log = ''; line = ''; $('serial').textContent = ''; });
  $('gclear').addEventListener('click', () => { pts = []; draw(); $('gst').textContent = ''; });
  $('gcopy').addEventListener('click', () => {
    if (!pts.length) { $('gst').textContent = '아직 점이 없어요.'; return; }
    const text = (head ? head.join('\t') : 'x\ty') + '\n' + pts.map(p => p.join('\t')).join('\n');
    navigator.clipboard.writeText(text).then(() => { $('gst').textContent = '✔ 복사했어요. 표 계산 프로그램에 붙여 넣으세요.'; }, () => { $('gst').textContent = '복사하지 못했어요.'; });
  });
  function ticks(lo, hi) {
    const raw = (hi - lo) / 5, p = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 5, 10].map(k => k * p).find(v => v >= raw);
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toFixed(8));
    return out;
  }
  function draw() {
    const c = $('graph'), w = c.clientWidth, h = c.clientHeight, r = window.devicePixelRatio || 1;
    if (!w) return;
    c.width = w * r; c.height = h * r;
    const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    g.font = '12px sans-serif'; g.fillStyle = '#5a6b7d';
    if (!pts.length) { g.textAlign = 'center'; g.fillText(T('측정값이 나오면 여기에 그려요.'), w / 2, h / 2); return; }
    const span = i => { let lo = Math.min(...pts.map(p => p[i])), hi = Math.max(...pts.map(p => p[i])); const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.1 || 1; return [lo - pad, hi + pad]; };
    const [x0, x1] = span(0), [y0, y1] = span(1), L = 52, R = 14, Tp = 20, B = 36;
    const X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => h - B - (v - y0) / (y1 - y0) * (h - Tp - B);
    g.strokeStyle = '#e3e8ef'; g.lineWidth = 1;
    g.textAlign = 'center'; ticks(x0, x1).forEach(v => { g.beginPath(); g.moveTo(X(v), Tp); g.lineTo(X(v), h - B); g.stroke(); g.fillText(String(v), X(v), h - B + 14); });
    g.textAlign = 'right'; ticks(y0, y1).forEach(v => { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(w - R, Y(v)); g.stroke(); g.fillText(String(v), L - 6, Y(v) + 4); });
    if (head) { g.fillStyle = '#1c2733'; g.textAlign = 'right'; g.fillText(T(head[0]), w - R, h - 6); g.textAlign = 'left'; g.fillText(T(head[1]), 6, 12); }
    g.strokeStyle = g.fillStyle = '#1f6fd6'; g.lineWidth = 2;
    if (EX[cur].line) { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke(); }
    pts.forEach(p => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), EX[cur].line ? 2 : 4.5, 0, 7); g.fill(); });
  }
  window.addEventListener('resize', draw);

  /* ── 가상 실험 장치 ── 센서 값을 물리 법칙으로 계산해 시뮬레이터에 넣는다 */
  let sensors = {};
  const NAMES = { accelerometerX: 'x', accelerometerY: 'y', accelerometerZ: 'z', temperature: '온도(°C)', lightLevel: '밝기' };
  function put(values) {
    Object.keys(values).forEach(id => { const v = Math.round(values[id]); sensors[id] = v; toSim({ kind: 'set_value', id, value: v }); });
    $('sent').replaceChildren(Object.assign(document.createElement('span'), { textContent: '센서에 넣는 값' }), ' ' + Object.keys(sensors).map(id => T(NAMES[id]) + ' = ' + sensors[id]).join(', ') + (sensors.accelerometerX !== undefined ? ' (mg)' : ''));
  }
  function rigSend() { Object.keys(sensors).length && put(sensors); }
  function slider(label, min, max, step, value, unit, onInput) {
    const row = document.createElement('label');
    const name = Object.assign(document.createElement('span'), { textContent: label });
    const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value });
    const out = document.createElement('output');
    const show = () => { out.textContent = input.value + ' ' + unit; };
    input.addEventListener('input', () => { show(); onInput && onInput(+input.value); });
    show(); row.append(name, input, out); $('rig').appendChild(row);
    return { get value() { return +input.value; }, set(v) { input.value = v; show(); } };
  }
  function buttons(...list) {
    const box = document.createElement('div'); box.className = 'btns';
    const made = list.map(([label, fn]) => { const b = Object.assign(document.createElement('button'), { textContent: label, type: 'button' }); b.addEventListener('click', () => fn(b)); box.appendChild(b); return b; });
    $('rig').appendChild(box); return made;
  }
  const info = () => { const p = Object.assign(document.createElement('p'), { className: 'small' }); $('rig').appendChild(p); return p; };
  const tiltPut = deg => { const a = deg * Math.PI / 180; put({ accelerometerX: 1000 * Math.sin(a), accelerometerY: 0, accelerometerZ: -1000 * Math.cos(a) }); };

  const RIG = {
    start() {
      slider('온도', -5, 50, 1, 21, '°C', v => put({ temperature: v }));
      slider('밝기', 0, 255, 1, 128, '', v => put({ lightLevel: v }));
      put({ temperature: 21, lightLevel: 128 });
    },
    tilt() {
      let timer = 0;
      const s = slider('기울인 각도', -60, 60, 1, 0, '°', v => { halt(); tiltPut(v); });
      const [auto] = buttons(['〰 천천히 흔들기', () => {
        if (timer) return halt();
        const t0 = performance.now(); auto.classList.add('on');
        timer = setInterval(() => { const v = Math.round(40 * Math.sin((performance.now() - t0) / 1000)); s.set(v); tiltPut(v); }, 60);
      }]);
      const halt = () => { clearInterval(timer); timer = 0; auto.classList.remove('on'); };
      tiltPut(0);
      return halt;
    },
    fall() {
      let timers = [];
      const rest = () => put({ accelerometerX: 0, accelerometerY: 0, accelerometerZ: -1000 });
      const s = slider('떨어뜨리는 높이', 0.2, 2, 0.1, 1, 'm');
      buttons(['📦 떨어뜨리기', b => {
        const t = Math.sqrt(2 * s.value / G); b.disabled = true;
        msg.textContent = '떨어지는 중…';
        put({ accelerometerX: 0, accelerometerY: 0, accelerometerZ: -20 });
        timers = [setTimeout(() => put({ accelerometerZ: -2000 }), t * 1000),
          setTimeout(() => { rest(); b.disabled = false; msg.textContent = '이론상 낙하 시간 ' + t.toFixed(3) + ' s'; }, t * 1000 + (running?.includes("sleep(1000)") ? 1120 : 120))];
      }]);
      const msg = info(); rest();
      return () => timers.forEach(clearTimeout);
    },
    pendulum() {
      let timer = 0;
      const rest = () => put({ accelerometerX: 0, accelerometerY: 1000, accelerometerZ: 0 });
      const halt = () => {
        if (!timer) return;
        clearInterval(timer); timer = 0; go.classList.remove('on'); rest(); restartMeasurement();
      };
      const L = slider('실의 길이', 0.2, 1.5, 0.05, 1, 'm', halt);
      const A = slider('처음 각도', 10, 30, 1, 20, '°', halt);
      const start = () => {
        clearInterval(timer);
        const w = Math.sqrt(G / L.value), a = A.value * Math.PI / 180, t0 = performance.now();
        // 실 방향 센서 값 = 장력/질량 = g(cosθ + θ0² sin²ωt), 작은 진폭 근사 θ = θ0 cos ωt
        timer = setInterval(() => { const p = w * (performance.now() - t0) / 1000; put({ accelerometerY: 1000 * (Math.cos(a * Math.cos(p)) + a * a * Math.sin(p) ** 2) }); }, 20);
      };
      const [go] = buttons(['⏯ 흔들기 시작 / 멈춤', () => { if (timer) halt(); else { start(); go.classList.add('on'); } }]);
      rest();
      return () => clearInterval(timer);
    },
    cooling() {
      const ROOM = 20; let timer = 0;
      const reheat = () => { halt(); put({ temperature: T0.value }); restartMeasurement(); };
      const T0 = slider('처음 온도', 30, 50, 1, 45, '°C', () => { if (timer || pts.length) reheat(); else put({ temperature: T0.value }); });
      const tau = slider('시간 상수 τ', 10, 60, 5, 20, 's', () => { if (timer || pts.length) reheat(); });
      const [go] = buttons(['♨ 꺼내기 (식히기 시작)', () => {
        halt(); go.classList.add('on'); const t0 = performance.now();
        timer = setInterval(() => put({ temperature: ROOM + (T0.value - ROOM) * Math.exp(-(performance.now() - t0) / 1000 / tau.value) }), 200);
      }], ['↺ 다시 데우기', reheat]);
      const halt = () => { clearInterval(timer); timer = 0; go.classList.remove('on'); };
      info().textContent = '주위 온도 20 °C';
      put({ temperature: 45 });
      return halt;
    },
    light() {
      const at = r => Math.min(255, 200 * (10 / r) ** 2);
      const distance = slider('광원까지 거리', 10, 50, 5, 10, 'cm', r => put({ lightLevel: at(r) }));
      lightReset = () => { distance.set(10); put({ lightLevel: at(10) }); };
      lightReset();
    },
  };

  /* ── 예제 고르기 ── */
  const sel = $('exsel');
  GROUPS.forEach(([name, list]) => { const g = document.createElement('optgroup'); g.label = T(name); list.forEach(k => g.appendChild(new Option(EX[k].title, k))); sel.appendChild(g); });
  function show(k) {
    cur = k; sel.value = k;
    $('principle').textContent = EX[k].principle; $('tip').textContent = EX[k].tip;
    rigStop(); $('rig').replaceChildren(); sensors = {}; rigStop = RIG[k]() || (() => { });
    pts = []; head = null; draw(); $('gst').textContent = '';
  }
  sel.addEventListener('change', () => {
    const k = sel.value;
    if (code.value !== EX[cur].py && !confirm(T('고친 코드를 지우고 예제를 불러올까요?'))) { sel.value = cur; return; }
    stopSim(); status(''); $('sclear').click();
    show(k); code.value = EX[k].py; gutter(); store();
    if (!$('view-bl').hidden && mcOn) importBlocks();
  });

  /* ── 블록(MakeCode) ── 단추를 누르기 전에는 외부에 연결하지 않는다 */
  const MC = 'https://makecode.microbit.org', BKEY = 'microbitLab-blocks';
  const mc = $('mc');
  let mcOn = false, mcReady = false, pending = false, seq = 0;
  const saved = () => { try { return JSON.parse(localStorage.getItem(BKEY)); } catch (e) { return null; } };
  const toMc = msg => mc.contentWindow.postMessage(msg, MC);
  const ask = (action, extra) => toMc(Object.assign({ type: 'pxteditor', id: 'cr' + (++seq), action, response: true }, extra));
  function importBlocks() {
    if (!mcReady) { pending = true; return; }
    const project = { text: { 'main.blocks': '', 'main.ts': EX[cur].ts, 'README.md': '', 'pxt.json': JSON.stringify({ name: cur, dependencies: { core: '*' }, files: ['main.blocks', 'main.ts', 'README.md'], preferredEditor: 'blocksprj' }) } };
    const id = 'cr' + (++seq); waiting = id;
    toMc({ type: 'pxteditor', id, action: 'importproject', project, response: true });
    $('mcst').textContent = '불러오는 중…';
  }
  let waiting = '';
  window.addEventListener('message', e => {
    if (e.origin !== MC || e.source !== mc.contentWindow || !e.data) return;
    const d = e.data;
    if (d.type === 'pxthost') {
      if (d.action === 'workspacesync') { const p = saved(); toMc({ type: 'pxthost', id: d.id, action: d.action, success: true, projects: p ? [p] : [] }); return; }
      if (d.action === 'workspacesave' && d.project) { try { localStorage.setItem(BKEY, JSON.stringify(d.project)); } catch (err) { } }
      if (d.action === 'editorcontentloaded' && !mcReady) { mcReady = true; if (pending) { pending = false; importBlocks(); } }
      if (d.response) toMc({ type: 'pxthost', id: d.id, success: true });
    } else if (d.id === waiting) {
      waiting = '';
      if (d.success === false) { $('mcst').textContent = '블록을 불러오지 못했어요. 다시 눌러 주세요.'; return; }
      $('mcst').textContent = '✔ 불러왔어요.';
      setTimeout(() => ask('switchblocks'), 800);
    }
  });
  $('mcopen').addEventListener('click', () => {
    mcOn = true; $('mcintro').hidden = true; $('mcwrap').hidden = false;
    pending = !saved();       // 저장해 둔 작업이 있으면 그것을 이어서, 없으면 고른 실험을 불러온다
    mc.src = MC + '/?controller=1&ws=iframe&nocookiebanner=1&lang=' + (window.CRI && CRI.en ? 'en' : 'ko');
  });
  $('mcload').addEventListener('click', () => { if (!saved() || confirm(T('블록 화면의 지금 작업을 지우고 예제를 불러올까요?'))) importBlocks(); });

  function tab(blocks) {
    $('view-py').hidden = blocks; $('view-bl').hidden = !blocks;
    $('tab-py').classList.toggle('on', !blocks); $('tab-bl').classList.toggle('on', blocks);
    if (blocks) stopSim(); else draw();
  }
  $('tab-py').addEventListener('click', () => tab(false));
  $('tab-bl').addEventListener('click', () => tab(true));
  $('projectorBtn').addEventListener('click', () => { document.body.classList.toggle('projector'); draw(); });

  let last = null;
  try { last = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  const first = last && EX[last.ex] ? last.ex : 'start';
  show(first);
  code.value = last && typeof last.code === 'string' ? last.code : EX[first].py;
  gutter();
  window.microbitLab = { EX, show, get points() { return pts; } };
})();

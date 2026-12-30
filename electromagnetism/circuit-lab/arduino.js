/* 아두이노 스케치 번역기·실행기 (회로 실험실용, DOM 없음 — node로 시험 가능)
 * - 아두이노 C++ 스케치(setup/loop)를 JS 제너레이터로 옮겨 가상 시계(µs) 위에서 돌린다.
 * - delay()는 가상 시간을 기다리고, 핀 입출력·시리얼·서보·tone은 host 콜백으로 회로 엔진과 이어진다.
 * - 지원하는 것은 교실 수준의 C++ 부분집합: 변수·배열·함수·if/for/while/switch, 흔한 아두이노 함수, Servo.
 *   지원하지 않는 것: 클래스·포인터·구조체·#define 매크로 함수·2차원 배열·String 메서드. */
(function (root) {
  'use strict';

  const TYPE = '(?:int|long|short|byte|float|double|bool|boolean|char|word|size_t|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|int64_t|String)';
  const QUAL = '(?:(?:const|static|volatile|unsigned|signed|inline)\\s+)*';
  const INTLIKE = new Set(['int', 'long', 'short', 'byte', 'word', 'size_t', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t', 'int8_t', 'int16_t', 'int32_t', 'int64_t']);
  const BUILTIN_DELAY = ['delay', 'delayMicroseconds'];

  /* 문자열·주석을 먼저 떼어 놓아 이후 정규식이 건드리지 못하게 한다 (줄 수는 유지) */
  function protect(src) {
    const strs = []; let out = '', i = 0;
    while (i < src.length) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; }
      else if (c === '/' && d === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') out += '\n'; i++; } i += 2; out += ' '; }
      else if (c === '"' || c === "'") {
        let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
        strs.push(src.slice(i, j + 1)); out += '\u0001' + (strs.length - 1) + '\u0002'; i = j + 1;
      } else { out += c; i++; }
    }
    return { text: out, strs };
  }
  const restore = (t, strs) => t.replace(/[\u0001\u0003](\d+)\u0002/g, (m, k) => {
    const s = strs[+k];
    if (s[0] !== "'") return s;
    const u = unescapeC(s.slice(1, -1));
    return (m[0] === '\u0001' && u.length === 1) ? String(u.charCodeAt(0)) : JSON.stringify(u);   // 'a' → 97 (print 안에서는 "a")
  });
  const unescapeC = s => s.replace(/\\(n|t|r|0|\\|'|")/g, (_, c) => ({ n: '\n', t: '\t', r: '\r', 0: '\0' }[c] || c));

  /* s[open]에 있는 '('의 짝이 되는 ')' 위치 */
  function matchParen(s, open) {
    let d = 0;
    for (let i = open; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { d--; if (d === 0) return i; } }
    return -1;
  }
  /* 식의 끝(괄호 깊이 0에서 ; 또는 ,)을 찾는다 */
  function exprEnd(s, i) {
    let d = 0;
    for (; i < s.length; i++) {
      const c = s[i];
      if (c === '(' || c === '[' || c === '{') d++;
      else if (c === ')' || c === ']' || c === '}') { if (d === 0) return i; d--; }
      else if (d === 0 && (c === ';' || c === ',')) return i;
    }
    return i;
  }
  /* name( … ) 호출을 pre + name( … ) + post 로 감싼다. skip(prevIndex)이 true면 건너뛴다 */
  function wrapCalls(s, name, pre, post, newName) {
    const re = new RegExp('\\b' + name + '\\s*\\(', 'g'); let out = '', last = 0, m;
    while ((m = re.exec(s))) {
      if (/function\*?\s*$/.test(s.slice(Math.max(0, m.index - 12), m.index))) continue;     // 함수 정의 자리
      if (/[.\w$]\s*$/.test(s.slice(Math.max(0, m.index - 2), m.index)) && /\.\s*$/.test(s.slice(Math.max(0, m.index - 3), m.index))) continue;   // obj.name(
      const open = m.index + m[0].length - 1, close = matchParen(s, open); if (close < 0) continue;
      out += s.slice(last, m.index) + pre + (newName || name) + s.slice(open, close + 1) + post; last = close + 1; re.lastIndex = close + 1;
    }
    return out + s.slice(last);
  }

  // 선언형이 사라지기 전에 곱셈·나눗셈을 왼쪽부터 살피고 출력할 실수식을 표시한다.
  function numericTypes(t) {
    const types = new Map(), lengths = new Map();
    const real = new Set('PI HALF_PI TWO_PI sqrt pow sin cos tan atan atan2 exp log radians degrees parseFloat readTemperature readHumidity'.split(' '));
    for (const m of t.matchAll(new RegExp('\\b(' + TYPE + ')\\s+(\\w+)', 'g'))) {
      let name = m[2], pos = m.index + m[0].length;
      for (;;) {
        types.set(name, m[1]);
        const array = /^\s*\[([^\]]+)\]/.exec(t.slice(pos));
        if (array) lengths.set(name, array[1]);
        if (m[1] === 'float' || m[1] === 'double') real.add(name);
        if (/^\s*\(/.test(t.slice(pos))) break;
        pos = exprEnd(t, pos);
        const next = /^,\s*(\w+)\s*(?=[=,;\[])/.exec(t.slice(pos));
        if (!next) break;
        name = next[1]; pos += next[0].length;
      }
    }
    t = t.replace(/\bsizeof\s*\(\s*(\w+)(\s*\[[^\]]+\])?\s*\)/g, (m, n, index) => {
      const ty = types.get(n);
      if (!ty || ty === 'String') return m;
      const bytes = /^(byte|char|bool|boolean|u?int8_t)$/.test(ty) ? 1 : /64/.test(ty) ? 8 : /^(long|float|double|u?int32_t)$/.test(ty) ? 4 : 2;
      if (index) return String(bytes);
      const length = lengths.has(n) ? '(' + lengths.get(n) + ')' : 'sizeof(' + n + ')';
      return '(' + length + '*' + bytes + ')';
    });
    const tokens = [...t.matchAll(/\u0001\d+\u0002|0x[\da-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|\w+(?:\.\w+)*|\+\+|--|\/=|\S/gi)];
    const before = new Map(), after = new Map();
    const wrap = (a, b, fn) => {
      before.set(a, fn + '(' + (before.get(a) || ''));
      after.set(b, (after.get(b) || '') + ')');
    };
    let i = 0;
    const peek = () => tokens[i]?.[0];
    function group(print) {
      let fp = false, first = i, product = null, op = '', unary = null;
      while (i < tokens.length && !/^[)\]]$/.test(peek())) {
        const at = i, v = tokens[i++][0];
        let f = real.has(v.split('.').pop()) || (/^[\d.]/.test(v) && !/^0x/i.test(v) && /[.e]/i.test(v));
        if (v === '(' || v === '[') {
          if (v === '(' && /^(float|double)$/.test(peek()) && tokens[i + 1]?.[0] === ')') {
            i += 2; unary = { at, fp: true }; continue;
          }
          f = group(false); i++;
        } else if (/^[\w.]/.test(v) && v !== 'return') {
          while (peek() === '(' || peek() === '[') {
            i++;
            const inner = group(/\.(print|println)$/.test(v));
            i++;
            if (/^(abs|min|max|sq|constrain)$/.test(v)) f = inner;
          }
        } else if (product && !op && /^[*/%]$/.test(v)) {
          op = v; continue;
        } else if ((!product || op) && /^[+\-!~]$/.test(v)) {
          unary = unary || { at }; continue;
        } else {
          if (v === ',' && print) {
            if (fp) wrap(first, at - 1, '__fp');
            print = false;
          }
          product = unary = null; op = ''; continue;
        }
        if (peek() === '++' || peek() === '--') i++;
        f ||= !!unary?.fp;
        fp ||= f;
        if (!op) product = { at: unary?.at ?? at, fp: f };
        else {
          product.fp ||= f;
          if (op === '/' && !product.fp) wrap(product.at, i - 1, '__i');
        }
        unary = null; op = '';
      }
      if (print && fp) wrap(first, i - 1, '__fp');
      return fp;
    }
    group(false);
    let last = 0, out = '';
    tokens.forEach((m, k) => {
      out += t.slice(last, m.index) + (before.get(k) || '') + m[0] + (after.get(k) || '');
      last = m.index + m[0].length;
    });
    return out + t.slice(last);
  }

  function translate(src) {
    const P = protect(src); let t = P.text;
    const lines = src.split('\n').length;
    const chars = [...t.matchAll(/\bchar\s+(\w+)\s*(?==|;|,)/g)].map(m => m[1]);          // 선언 바꾸기 전에 char 변수 이름을 모아 둔다
    t = t.replace(/^[ \t]*#\s*include[^\n]*/gm, '');
    t = t.replace(/^[ \t]*#\s*define[ \t]+(\w+)\([^\n]*/gm, (_, n) => { throw new Error('#define 매크로 함수(' + n + ')는 지원하지 않아요. 함수나 const 변수로 바꿔 주세요.'); });
    t = t.replace(/^[ \t]*#\s*define[ \t]+(\w+)[ \t]+([^\n]*)/gm, (_, n, v) => 'let ' + n + ' = ' + v + ';');
    t = t.replace(/^[ \t]*#[^\n]*/gm, '');

    t = t.replace(/\((?:unsigned\s+)?(?:int|long|short|byte|word|uint\d+_t|int\d+_t)\)\s*(\w+(?:\.\w+)*(?:\([^()]*\))?|\([^()]*\))/g, '__i($1)');
    t = numericTypes(t);

    // 함수 정의: 반환형 이름(매개변수) {  →  function* 이름(매개변수) {
    const fns = [];
    t = t.replace(new RegExp('(^|[;}\\s])' + QUAL + '(?:void|' + TYPE + '(?:\\s+long)?)\\s*[*&]?\\s*(\\w+)\\s*\\(([^()]*)\\)\\s*\\{', 'g'), (m, pre, name, params) => {
      fns.push(name);
      const ps = params.trim() === '' || params.trim() === 'void' ? '' : params.split(',').map(p => {
        const def = p.split('='); const decl = def[0].replace(/\[[^\]]*\]/g, '').replace(/[*&]/g, ' ').trim().split(/\s+/);
        return decl[decl.length - 1] + (def.length > 1 ? ' =' + def.slice(1).join('=') : '');
      }).join(', ');
      return pre + 'function* ' + name + '(' + ps + ') {';
    });

    // 라이브러리 객체: LiquidCrystal_I2C lcd(0x27, 16, 2);  DHT dht(2, DHT11);
    t = t.replace(/\b(LiquidCrystal_I2C|DHT)\s+(\w+)\s*\(([^()]*)\)\s*;/g, (m, cls, name, args) => 'let ' + name + ' = new ' + cls + '(' + args + ');');
    // print 안의 글자('A')는 그대로 글자로 둔다
    t = t.replace(/(\.(?:print|println|write)\s*\(\s*)\u0001(\d+)\u0002/g, '$1\u0003$2\u0002');
    // Servo 객체
    t = t.replace(/\bServo\s+(\w+(?:\s*,\s*\w+)*)\s*;/g, (_, names) => 'let ' + names.split(',').map(n => n.trim() + ' = new Servo()').join(', ') + ';');

    // 변수 선언 → let (정수형 이름은 기록해 두었다가 나눗셈 결과를 버림한다)
    const ints = new Set();
    t = t.replace(new RegExp('\\b' + QUAL + '(' + TYPE + ')(?:\\s+(?:long|int))?\\b(?:[\\s*&]+)(\\w+)(?=\\s*[=;,\\[)])', 'g'), (m, ty, name, off, all) => {
      if (INTLIKE.has(ty) || /\bunsigned\b/.test(m) && ty !== 'float' && ty !== 'double') ints.add(name);
      return 'let ' + name;
    });
    // 같은 줄의 쉼표 선언(int a = 1, b = 2;)의 두 번째 이름은 let이 한 번이라 정수 목록에 따로 넣는다
    t = t.replace(/\blet\s+(\w+)\s*=([^;(){}]*?),\s*(\w+)\s*=/g, (m, a, x, b) => { if (ints.has(a)) ints.add(b); return m; });
    // 배열
    t = t.replace(/\blet\s+(\w+)\s*\[[^\]]*\]\s*=\s*\{([^}]*)\}/g, 'let $1 = [$2]');
    t = t.replace(/\blet\s+(\w+)\s*\[([^\]]+)\]\s*;/g, 'let $1 = new Array($2).fill(0);');
    // 실수형 변환은 위에서 나눗셈과 출력에 반영했다.
    t = t.replace(/\((?:float|double)\)\s*/g, '');
    t = t.replace(/\(char\)\s*(\w+)/g, '__ch($1)');

    chars.forEach(n => { t = t.replace(new RegExp('(\\.(?:print|println|write)\\s*\\(\\s*)' + n + '(\\s*[,)])', 'g'), '$1__ch(' + n + ')$2'); });
    // 정수 변수에 대입하는 식에 나눗셈이 있으면 소수점을 버린다 (int x = a / 2; 처럼)
    ints.forEach(n => {
      const re = new RegExp('(\\blet\\s+|[;{}]\\s*|^\\s*)(' + n + ')\\s*=(?!=)', 'gm'); let out = '', last = 0, m;
      while ((m = re.exec(t))) {
        const s0 = m.index + m[0].length, e0 = exprEnd(t, s0), ex = t.slice(s0, e0);
        if (!/\//.test(ex)) continue;
        out += t.slice(last, s0) + ' __i(' + ex + ')'; last = e0; re.lastIndex = e0;
      }
      t = out + t.slice(last);
    });

    // 반복문 안에 가상 시계를 한 칸 넘기는 지점을 넣는다 (delay 없는 무한 반복이 멈추지 않도록)
    { const re = /\b(while|for)\s*\(/g; let out = '', last = 0, m;
      while ((m = re.exec(t))) {
        const open = m.index + m[0].length - 1, close = matchParen(t, open); if (close < 0) continue;
        let k = close + 1; while (/\s/.test(t[k] || '')) k++;
        if (t[k] === '{') { out += t.slice(last, k + 1) + ' yield 0;'; last = k + 1; }
        else if (t[k] === ';' && m[1] === 'while') {
          const before = t.slice(0, m.index).replace(/\s+$/, '');
          if (before.endsWith('}')) continue;            // do { } while (조건);
          out += t.slice(last, k) + '{ yield 0; }'; last = k + 1;
        }
        re.lastIndex = close + 1;
      }
      t = out + t.slice(last);
      t = t.replace(/\bdo\s*\{/g, 'do { yield 0;');
    }

    // 사용자 함수 호출은 yield*, delay는 yield
    fns.forEach(f => { t = wrapCalls(t, f, '(yield* ', ')'); });
    BUILTIN_DELAY.forEach(f => { t = wrapCalls(t, f, '(yield ', ')', f === 'delay' ? '__ms' : '__us'); });

    t = restore(t, P.strs);
    return { code: t, fns, lines };
  }

  /* ---- 실행기 ---- */
  const API_NAMES = ['pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'analogReference', 'millis', 'micros', 'map', 'constrain', 'min', 'max', 'abs', 'sq', 'sqrt', 'pow', 'sin', 'cos', 'tan', 'atan', 'atan2', 'exp', 'log', 'floor', 'ceil', 'round', 'radians', 'degrees', 'random', 'randomSeed', 'tone', 'noTone', 'pulseIn', 'Serial', 'Servo', 'sizeof', 'bitRead', 'bitWrite', 'lowByte', 'highByte', 'isnan', 'cli', 'sei', 'Wire', 'LiquidCrystal_I2C', 'DHT', '__ch', '__fp', '__i', '__ms', '__us'];
  const CONSTS = { HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19, PI: Math.PI, HALF_PI: Math.PI / 2, TWO_PI: Math.PI * 2, DEC: 10, HEX: 16, OCT: 8, BIN: 2, DHT11: 11, DHT22: 22, DHT21: 21, NAN: NaN, true: true, false: false, NULL: 0, LSBFIRST: 0, MSBFIRST: 1 };
  const COST = { digital: 4, analog: 112, other: 2 };

  /* board: { a0: 아날로그 A0의 핀 번호, na: 아날로그 핀 수 }. 안 주면 UNO */
  function compile(src, board) {
    const b = board || { a0: 14, na: 6 }, consts = Object.assign({}, CONSTS);
    for (let i = 0; i < 16; i++) delete consts['A' + i];
    for (let i = 0; i < b.na; i++) consts['A' + i] = b.a0 + i;
    let tr;
    try { tr = translate(src); } catch (e) { return { ok: false, error: e.message }; }
    if (!/\bsetup\s*\(/.test(tr.code) && !/\bloop\s*\(/.test(tr.code)) return { ok: false, error: 'setup() 또는 loop() 함수가 없어요. 스케치는 void setup() { … } 와 void loop() { … } 로 이루어져요.' };
    if (!tr.fns.includes('loop')) return { ok: false, error: 'void loop() { … } 함수가 없어요.' };
    let factory;
    const names = API_NAMES.concat(Object.keys(consts)).filter(n => n !== 'true' && n !== 'false');
    try {
      factory = new Function('__api', '"use strict"; const {' + names.join(',') + '} = __api; return (function(){\n' + tr.code + '\n;return { setup: typeof setup === "function" ? setup : null, loop: loop }; })();');
    } catch (e) { return { ok: false, error: '코드를 읽지 못했어요 — ' + syntaxHint(e.message) }; }
    return { ok: true, js: tr.code, create: io => new Runner(factory, io, consts, b.a0) };
  }

  function syntaxHint(m) {
    if (/missing \) after argument list/.test(m)) return '함수 괄호 안에서 쉼표(,)나 닫는 괄호 )가 빠진 곳이 있어요. 예: digitalWrite(13, HIGH)';
    if (/Unexpected end of input|missing \} after/.test(m)) return '중괄호 { } 의 짝이 맞지 않아요. 여는 { 와 닫는 } 의 개수를 확인하세요.';
    if (/Unexpected token '\}'/.test(m)) return '필요 없는 닫는 중괄호 } 가 있거나, 앞 문장이 끝나지 않았어요.';
    if (/Unexpected identifier/.test(m)) return '앞 줄 끝에 세미콜론(;)이나 쉼표가 빠졌거나, 지원하지 않는 문법이에요. (' + m + ')';
    if (/Unexpected token/.test(m)) return '예상하지 못한 글자가 있어요. 괄호·따옴표·세미콜론을 확인하세요. (' + m + ')';
    if (/Invalid or unexpected token/.test(m)) return '알 수 없는 글자가 있어요. 따옴표 짝을 확인하세요.';
    return m + ' (괄호 {} () 짝, 세미콜론, 오타를 확인하세요)';
  }
  function friendly(e) {
    const m = String(e && e.message || e);
    let r;
    if ((r = /^(\w+) is not defined/.exec(m))) return "'" + r[1] + "'은(는) 정의되지 않았어요. 철자를 확인하거나 변수를 먼저 선언하세요.";
    if ((r = /^(?:Assignment to constant|Cannot assign)/.exec(m))) return '상수는 값을 바꿀 수 없어요: ' + m;
    if ((r = /(\w+) is not a function/.exec(m)) && /^\d/.test(r[1])) return '앞 줄 끝에 세미콜론(;)이 빠진 곳이 있어요. (예: int x = 3; )';
    if ((r = /(\w+) is not a function/.exec(m))) return "'" + r[1] + "'은(는) 함수가 아니거나 지원하지 않는 함수예요.";
    if (/Cannot read properties of (undefined|null)/.test(m)) return '배열 칸 번호가 범위를 벗어났거나 선언되지 않은 값을 썼어요.';
    return m;
  }

  function Runner(factory, io, consts, a0) {
    const self = this;
    this.io = io; this.clock = 0; this.error = null; this.dead = false; this.out = [];
    let seed = 12345;
    const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
    const cost = us => { self.clock += us; };
    const isInt = v => Number.isInteger(v);
    const fmtNum = (v, a) => {
      if (typeof v === 'boolean') return v ? '1' : '0';
      const fp = v instanceof Number;
      if (fp) v = +v;
      if (typeof v !== 'number') return String(v);
      if (!fp && isInt(v)) return (a === 2 || a === 8 || a === 16) ? (v >>> 0).toString(a).toUpperCase() : String(v);
      if (!isFinite(v)) return isNaN(v) ? 'nan' : (v > 0 ? 'inf' : '-inf');
      return v.toFixed(a >= 0 && a <= 8 && a !== undefined ? a : 2);
    };
    const serialWrite = s => { cost(60); io.serial && io.serial(s); };
    const Serial = {
      begin() { }, end() { }, flush() { }, setTimeout() { },
      print(v, a) { serialWrite(fmtNum(v, a)); }, println(v, a) { serialWrite(v === undefined ? '\n' : fmtNum(v, a) + '\n'); },
      write(v) { serialWrite(typeof v === 'number' ? String.fromCharCode(v) : String(v)); },
      available() { return io.serialAvail ? io.serialAvail() : 0; }, read() { return io.serialRead ? io.serialRead() : -1; }, peek() { return io.serialPeek ? io.serialPeek() : -1; },
      parseInt() { return io.serialNum ? io.serialNum(false) : 0; }, parseFloat() { return io.serialNum ? io.serialNum(true) : 0; },
      readString() { return io.serialLine ? io.serialLine(-1) : ''; }, readStringUntil(c) { return io.serialLine ? io.serialLine(typeof c === 'string' ? c.charCodeAt(0) : c) : ''; }
    };
    function Servo() { this.pin = -1; this.ang = 0; }
    Servo.prototype.attach = function (pin) { this.pin = pin; cost(5); io.servoAttach && io.servoAttach(pin); return 1; };
    Servo.prototype.detach = function () { io.servoDetach && io.servoDetach(this.pin); this.pin = -1; };
    Servo.prototype.write = function (a) { a = Math.max(0, Math.min(180, +a || 0)); this.ang = a; cost(5); if (this.pin < 0) io.warn && io.warn('servo.attach(핀)을 하기 전에 write()를 불렀어요.'); else io.servoWrite && io.servoWrite(this.pin, a); };
    Servo.prototype.writeMicroseconds = function (us) { this.write((us - 544) * 180 / (2400 - 544)); };
    Servo.prototype.read = function () { return Math.round(this.ang); };
    Servo.prototype.attached = function () { return this.pin >= 0; };

    const chText = v => typeof v === 'number' ? (v === 223 ? '°' : String.fromCharCode(v)) : String(v);
    function LiquidCrystal_I2C(addr, cols, rows) { this.cols = cols || 16; this.rows = rows || 2; cost(1); io.lcd && io.lcd('init', this.cols, this.rows, addr); }
    const LP = LiquidCrystal_I2C.prototype;
    LP.init = LP.begin = function () { io.lcd && io.lcd('init', this.cols, this.rows); };
    LP.backlight = function () { cost(100); io.lcd && io.lcd('bl', 1); }; LP.noBacklight = function () { cost(100); io.lcd && io.lcd('bl', 0); };
    LP.display = function () { io.lcd && io.lcd('disp', 1); }; LP.noDisplay = function () { io.lcd && io.lcd('disp', 0); };
    LP.clear = function () { cost(2000); io.lcd && io.lcd('clear'); }; LP.home = function () { cost(2000); io.lcd && io.lcd('cur', 0, 0); };
    LP.setCursor = function (c, r) { cost(100); io.lcd && io.lcd('cur', c, r); };
    LP.print = function (v, a) { const s = fmtNum(v, a); cost(100 * s.length); io.lcd && io.lcd('print', s); return s.length; };
    LP.println = LP.print; LP.write = function (v) { return this.print(chText(v)); };
    ['cursor', 'noCursor', 'blink', 'noBlink', 'createChar', 'scrollDisplayLeft', 'scrollDisplayRight', 'autoscroll', 'noAutoscroll', 'leftToRight', 'rightToLeft'].forEach(n => { LP[n] = function () { }; });
    function DHT(pin, type) { this.pin = pin; this.type = type; }
    DHT.prototype.begin = function () { cost(10); };
    DHT.prototype.read = function () { return !!io.dht && !!io.dht(this.pin); };
    DHT.prototype.readTemperature = function (f) { cost(5000); const r = io.dht ? io.dht(this.pin) : null; if (!r) return NaN; return f ? r.t * 1.8 + 32 : r.t; };
    DHT.prototype.readHumidity = function () { cost(5000); const r = io.dht ? io.dht(this.pin) : null; return r ? r.h : NaN; };
    DHT.prototype.computeHeatIndex = function (t, h, f) { const T = f ? t : t * 1.8 + 32; let hi = -42.379 + 2.04901523 * T + 10.14333127 * h - 0.22475541 * T * h - 0.00683783 * T * T - 0.05481717 * h * h + 0.00122874 * T * T * h + 0.00085282 * T * h * h - 0.00000199 * T * T * h * h; return f ? hi : (hi - 32) / 1.8; };
    const Wire = { begin() { }, setClock() { } };
    const api = Object.assign({}, consts, { Wire, LiquidCrystal_I2C, DHT, __ch: chText,
      pinMode(p, m) { cost(COST.other); io.pinMode(p | 0, m | 0); },
      digitalWrite(p, v) { cost(COST.digital); io.digitalWrite(p | 0, v ? 1 : 0, self.clock); },
      digitalRead(p) { cost(COST.digital); return io.digitalRead(p | 0) ? 1 : 0; },
      analogRead(p) { cost(COST.analog); p |= 0; if (p >= a0) p -= a0; return Math.max(0, Math.min(1023, Math.round(io.analogRead(p)))); },
      analogWrite(p, v) { cost(COST.digital); io.analogWrite(p | 0, Math.max(0, Math.min(255, Math.round(+v || 0)))); },
      analogReference() { },
      millis() { return Math.floor(self.clock / 1000); }, micros() { return Math.floor(self.clock); },
      map(x, a, b, c, d) { const q = (x - a) * (d - c) / (b - a); return ([x, a, b, c, d].every(isInt) ? Math.trunc(q) : q) + c; },
      constrain: (x, a, b) => x < a ? a : x > b ? b : x, min: Math.min, max: Math.max, abs: Math.abs, sq: x => x * x, sqrt: Math.sqrt, pow: Math.pow,
      sin: Math.sin, cos: Math.cos, tan: Math.tan, atan: Math.atan, atan2: Math.atan2, exp: Math.exp, log: Math.log, floor: Math.floor, ceil: Math.ceil, round: Math.round,
      radians: d => d * Math.PI / 180, degrees: r => r * 180 / Math.PI, isnan: isNaN, cli() { }, sei() { },
      random(a, b) { if (b === undefined) { b = a; a = 0; } return b <= a ? a : a + Math.floor(rnd() * (b - a)); }, randomSeed(s) { seed = (s >>> 0) || 1; },
      tone(p, f, d) { cost(COST.other); io.tone && io.tone(p | 0, +f, d ? d * 1000 : 0, self.clock); }, noTone(p) { cost(COST.other); io.noTone && io.noTone(p | 0); },
      pulseIn(p, lvl, timeout) {
        const us = io.pulseIn ? io.pulseIn(p | 0, lvl ? 1 : 0, self.clock) : 0, lim = timeout === undefined ? 1e6 : timeout;
        if (us <= 0 || us > lim) { cost(Math.min(lim, 1e6)); return 0; } cost(us + 20); return Math.round(us);
      },
      Serial, Servo, sizeof: x => Array.isArray(x) ? x.length : 1,
      bitRead: (v, b) => (v >> b) & 1, bitWrite: (v, b, x) => x ? (v | (1 << b)) : (v & ~(1 << b)), lowByte: v => v & 255, highByte: v => (v >> 8) & 255,
      __fp: v => typeof v === 'number' ? new Number(v) : v, __i: v => Math.trunc(v), __ms: v => Math.max(0, +v || 0) * 1000, __us: v => Math.max(0, +v || 0)
    });
    // 숫자가 아닌 true/false 상수는 JS 예약어라 구조분해에서 뺀다
    delete api.true; delete api.false;
    let prog;
    try { prog = factory(api); } catch (e) { this.error = friendly(e); this.dead = true; return; }
    this.gen = (function* () {
      if (prog.setup) yield* prog.setup();
      for (; ;) { yield* prog.loop(); yield 0; }
    })();
  }
  /* 가상 시각 T(µs)까지 프로그램을 진행한다 */
  Runner.prototype.advance = function (T) {
    if (this.dead) return;
    let guard = 0;
    try {
      while (this.clock <= T && guard++ < 40000) {
        const r = this.gen.next();
        if (r.done) { this.dead = true; return; }
        this.clock += r.value > 0 ? r.value : 1;
      }
    } catch (e) { this.error = friendly(e); this.dead = true; }
  };

  const api = { compile, translate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ArduinoSketch = api;
})(typeof window !== 'undefined' ? window : globalThis);

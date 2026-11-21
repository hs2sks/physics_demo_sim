/* CrazyRay 다국어(영어) 공용 엔진. 한국어 원문을 열쇠로 하는 사전으로 화면 글자를 바꾼다.
   - 언어: 주소 ?lang=en|ko → 저장값(localStorage cr-lang) → 한국어. 한국어면 아무것도 하지 않는다.
   - 사전: 다른 파일이 CRI.add({ '한국어': 'English', '사거리 {0} m': 'Range {0} m' }) 로 채운다. {0}{1}… 는 끼워 넣는 값 자리.
   - CRI.t(문자열): 사전에 있으면 영어, 없으면 그대로. CRI.dom(root): 요소 아래 글자·title·aria-label·placeholder·alt 를 바꾼다.
   - CRI.watch(): 이후 생기는 글자(시뮬레이션이 만드는 글자)도 바꾼다. CRI.canvas(): 캔버스 fillText/strokeText 도 바꾼다. */
(function () {
  'use strict';
  if (window.CRI) return;
  var lang = 'ko';
  try {
    var q = /[?&]lang=(en|ko)\b/.exec(location.search);
    if (q) { lang = q[1]; try { localStorage.setItem('cr-lang', lang); } catch (e) { /* 무시 */ } }
    else lang = localStorage.getItem('cr-lang') === 'en' ? 'en' : 'ko';
  } catch (e) { /* 저장소를 못 써도 한국어로 */ }

  var HANGUL = /[가-힣ㄱ-ㅎ]/;
  var dict = Object.create(null), pats = [];
  var CRI = window.CRI = { lang: lang, en: lang === 'en', missing: Object.create(null) };

  function esc(s) { return s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
  CRI.add = function (map) {
    if (lang !== 'en') return;
    Object.keys(map).forEach(function (k) {
      if (/\{N?\d+\}/.test(k)) {
        var re = new RegExp('^' + esc(k).replace(/\{(N?)\d+\}/g, function (_, n) { return n ? '(\\d+(?:\\.\\d+)?)' : '(.+?)'; }) + '$');
        pats.push({ re: re, to: map[k], w: k.replace(/\{N?\d+\}/g, '').length });
        pats.sort(function (x, y) { return y.w - x.w; });   // 글자가 많은(구체적인) 패턴 먼저
      } else dict[k] = map[k];
    });
  };
  function lookup(k) {
    var v = dict[k];
    if (v !== undefined) return v;
    for (var i = 0; i < pats.length; i++) {
      var m = pats[i].re.exec(k);
      if (m) return pats[i].to.replace(/\{N?(\d+)\}/g, function (_, n) { return CRI.t(m[+n + 1]); });
    }
    return undefined;
  }
  // 앞뒤 공백·줄바꿈은 그대로 두고 가운데 글만 바꾼다
  CRI.t = function (s) {
    if (lang !== 'en' || typeof s !== 'string' || !HANGUL.test(s)) return s;
    var k = s.replace(/^\s+|\s+$/g, '');
    if (!k) return s;
    var v = lookup(k);
    if (v === undefined) { v = lookup(k.replace(/\s+/g, ' ')); }
    if (v === undefined) { CRI.missing[k] = 1; return s; }
    var i = s.indexOf(k);
    return i < 0 ? v : s.slice(0, i) + v + s.slice(i + k.length);
  };

  var ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1 };

  /* 블록 모드(수업 자료·모션그래픽): <b> 등 글자 태그가 섞인 문장을 조각이 아니라 한 문장으로 번역한다.
     키는 태그를 <A>…</A>, <B>…</B>(문서 순서대로 A,B,C…)로 바꾼 글, 줄바꿈은 <br>. 한국어와 영어의 어순이 달라도 자연스러운 문장이 된다.
     원래 요소(id·스크립트가 쥔 참조)를 그대로 옮겨 담으므로 스크립트가 깨지지 않는다. 태그가 하나라도 빠지거나 겹치면 적용하지 않는다. */
  var INLINE = { B: 1, I: 1, EM: 1, STRONG: 1, SUB: 1, SUP: 1, SPAN: 1, U: 1, MARK: 1, CODE: 1, KBD: 1, SMALL: 1, VAR: 1, S: 1, BR: 1 };
  function serial(el, st) {
    var s = '', c;
    for (c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) s += c.nodeValue;
      else if (c.nodeType === 1) {
        if (c.nodeName === 'BR') { s += '<br>'; continue; }
        if (!INLINE[c.nodeName] || c.hasAttribute('data-no-i18n') || st.els.length >= 26) return null;
        var L = String.fromCharCode(65 + st.els.length); st.els.push(c);
        var inner = serial(c, st); if (inner === null) return null;
        s += '<' + L + '>' + inner + '</' + L + '>';
      } else if (c.nodeType !== 8) return null;
    }
    return s;
  }
  function rebuild(el, v, st) {
    var re = /<(\/?)([A-Z])>|<br>/g, m, last = 0, ops = [], used = {}, depth = [];
    while ((m = re.exec(v))) {
      if (m.index > last) ops.push({ t: 'text', s: v.slice(last, m.index) });
      if (m[0] === '<br>') ops.push({ t: 'br' });
      else if (!m[1]) { var i = m[2].charCodeAt(0) - 65; if (!st.els[i] || used[i]) return false; used[i] = 1; depth.push(i); ops.push({ t: 'open', i: i }); }
      else { var j = m[2].charCodeAt(0) - 65; if (depth.pop() !== j) return false; ops.push({ t: 'close' }); }
      last = re.lastIndex;
    }
    if (last < v.length) ops.push({ t: 'text', s: v.slice(last) });
    if (depth.length || Object.keys(used).length !== st.els.length) return false;      // 태그가 빠졌거나 어긋남
    st.els.forEach(function (e) { while (e.firstChild) e.removeChild(e.firstChild); });
    while (el.firstChild) el.removeChild(el.firstChild);
    var stack = [el];
    ops.forEach(function (o) {
      var cur = stack[stack.length - 1];
      if (o.t === 'text') cur.appendChild(document.createTextNode(o.s));
      else if (o.t === 'br') cur.appendChild(document.createElement('br'));
      else if (o.t === 'open') { cur.appendChild(st.els[o.i]); stack.push(st.els[o.i]); }
      else stack.pop();
    });
    return true;
  }
  function tryBlock(n) {
    if (!CRI.blockMode || n.nodeType !== 1 || SKIP[n.nodeName] || !n.firstElementChild) return false;
    var c, hasText = false;
    for (c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && !INLINE[c.nodeName]) return false;
      if (c.nodeType === 3 && /\S/.test(c.nodeValue)) hasText = true;
    }
    if (!hasText || !HANGUL.test(n.textContent)) return false;      // 글자와 태그가 섞인 곳만(태그만 있으면 조각 번역으로 충분)
    var st = { els: [] }, s = serial(n, st);
    if (s === null) return false;
    var k = s.replace(/\s+/g, ' ').replace(/^ | $/g, '');
    if (k.length > 1500) return false;
    var v = lookup(k);
    if (v === undefined) { CRI.missing[k] = 1; return false; }
    return rebuild(n, v, st);
  }

  function walk(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode;
      if (p && SKIP[p.nodeName]) return;
      if (HANGUL.test(n.nodeValue)) { var v = CRI.t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
      return;
    }
    if (n.nodeType !== 1 || SKIP[n.nodeName] || n.hasAttribute('data-no-i18n')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = n.getAttribute(ATTRS[i]);
      if (a && HANGUL.test(a)) { var t = CRI.t(a); if (t !== a) n.setAttribute(ATTRS[i], t); }
    }
    if (n.nodeName === 'INPUT' && (n.type === 'button' || n.type === 'submit') && HANGUL.test(n.value)) n.value = CRI.t(n.value);
    if (tryBlock(n)) return;
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  CRI.dom = function (root) { if (lang === 'en') walk(root || document.documentElement); };

  CRI.watch = function (root) {
    if (lang !== 'en' || !window.MutationObserver) return;
    root = root || document.documentElement;
    var mo = new MutationObserver(function (list) {
      list.forEach(function (m) {                // 들어온 변경은 빠짐없이 처리한다(건너뛰면 탭 전환 뒤 글자가 한국어로 남음)
        if (m.type === 'characterData') { if (!(m.target.parentNode && tryBlock(m.target.parentNode))) walk(m.target); }
        else if (m.type === 'attributes') { var a = m.target.getAttribute(m.attributeName); if (a && HANGUL.test(a)) { var t = CRI.t(a); if (t !== a) m.target.setAttribute(m.attributeName, t); } }
        else if (!tryBlock(m.target)) m.addedNodes.forEach(walk);
      });
      mo.takeRecords();                          // 우리가 바꾼 글자가 다시 관찰되어 되풀이되지 않게
    });
    mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };

  CRI.canvas = function () {
    if (lang !== 'en' || !window.CanvasRenderingContext2D) return;
    var P = CanvasRenderingContext2D.prototype;
    ['fillText', 'strokeText', 'measureText'].forEach(function (name) {
      var orig = P[name];
      P[name] = function (text) { arguments[0] = typeof text === 'string' ? CRI.t(text) : text; return orig.apply(this, arguments); };
    });
  };

  // 화면 밖으로 나가는 글(복사·CSV 저장): 줄·칸(쉼표·탭) 단위로 사전에 있는 것만 영어로. 숫자·기호는 그대로
  CRI.text = function (s) {
    if (lang !== 'en' || typeof s !== 'string' || !HANGUL.test(s)) return s;
    return s.replace(/[^\n,\t]+/g, function (cell) {
      if (!HANGUL.test(cell)) return cell;
      var m = /^(\s*["']?)([\s\S]*?)(["']?\s*)$/.exec(cell);
      return m[1] + CRI.t(m[2]) + m[3];
    });
  };
  CRI.output = function () {
    if (lang !== 'en') return;
    try {
      var cb = navigator.clipboard;
      if (cb && cb.writeText) { var ow = cb.writeText.bind(cb); cb.writeText = function (s) { return ow(CRI.text(s)); }; }
    } catch (e) { /* 클립보드를 못 건드리면 그대로 */ }
    var OB = window.Blob;
    if (OB) {
      var B = function (parts, opts) {
        if (parts && opts && /^text\//.test(opts.type || '')) parts = Array.prototype.map.call(parts, function (p) { return typeof p === 'string' ? CRI.text(p) : p; });
        return new OB(parts, opts);
      };
      B.prototype = OB.prototype; window.Blob = B;
    }
  };

  // 시뮬레이션용 한 번에 켜기: 캔버스 글자 + 화면 글자 + 이후에 생기는 글자
  CRI.auto = function () {
    if (lang !== 'en') return;
    CRI.canvas();
    CRI.output();
    ['alert', 'confirm', 'prompt'].forEach(function (n) {      // 대화상자 글도 영어로
      var o = window[n]; if (typeof o !== 'function') return;
      window[n] = function (m) { arguments[0] = typeof m === 'string' ? CRI.t(m) : m; return o.apply(window, arguments); };
    });
    var go = function () { CRI.dom(document.documentElement); CRI.watch(document.documentElement); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  };

  // <html lang> 와 문서 제목
  if (lang === 'en') document.documentElement.setAttribute('lang', 'en');
  CRI.setLang = function (l) { try { localStorage.setItem('cr-lang', l); } catch (e) { /* 무시 */ } };
})();

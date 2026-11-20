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
      if (/\{N?\d\}/.test(k)) {
        var re = new RegExp('^' + esc(k).replace(/\{(N?)\d\}/g, function (_, n) { return n ? '(\\d+(?:\\.\\d+)?)' : '(.+?)'; }) + '$');
        pats.push({ re: re, to: map[k], w: k.replace(/\{N?\d\}/g, '').length });
        pats.sort(function (x, y) { return y.w - x.w; });   // 글자가 많은(구체적인) 패턴 먼저
      } else dict[k] = map[k];
    });
  };
  function lookup(k) {
    var v = dict[k];
    if (v !== undefined) return v;
    for (var i = 0; i < pats.length; i++) {
      var m = pats[i].re.exec(k);
      if (m) return pats[i].to.replace(/\{N?(\d)\}/g, function (_, n) { return CRI.t(m[+n + 1]); });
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
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  CRI.dom = function (root) { if (lang === 'en') walk(root || document.documentElement); };

  CRI.watch = function (root) {
    if (lang !== 'en' || !window.MutationObserver) return;
    root = root || document.documentElement;
    var busy = false;
    var mo = new MutationObserver(function (list) {
      if (busy) return;
      busy = true;                       // 우리가 바꾼 글자가 다시 관찰되어 되풀이되지 않게
      try {
        list.forEach(function (m) {
          if (m.type === 'characterData') walk(m.target);
          else if (m.type === 'attributes') { var a = m.target.getAttribute(m.attributeName); if (a && HANGUL.test(a)) { var t = CRI.t(a); if (t !== a) m.target.setAttribute(m.attributeName, t); } }
          else m.addedNodes.forEach(walk);
        });
      } finally { setTimeout(function () { busy = false; mo.takeRecords(); }, 0); }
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

  // 시뮬레이션용 한 번에 켜기: 캔버스 글자 + 화면 글자 + 이후에 생기는 글자
  CRI.auto = function () {
    if (lang !== 'en') return;
    CRI.canvas();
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

/* 네 기구가 함께 쓰는 문제 틀과 버튼 줄. 틀(core.js)은 ../measure-tools 를 그대로 쓴다. */
(function () {
  'use strict';
  /* 버튼 줄. items: [[글자, 함수, id]] */
  Lab.pad = function (parent, label, items) {
    var r = Lab.el('div', { class: 'row' }, parent);
    if (label) Lab.el('span', { class: 'lab', text: label }, r);
    var list = items.map(function (it) {
      var a = { type: 'button', text: it[0], on: it[1] }; if (it[2]) a.id = it[2];
      return Lab.el('button', a, r);
    });
    return { row: r, buttons: list };
  };
  Lab.box = function (stage, title, cls) {
    var b = Lab.el('div', { class: 'box' + (cls ? ' ' + cls : '') }, stage);
    if (title) Lab.el('h3', { text: title }, b);
    return b;
  };
  /* 보기를 고르는 문제. o = {prompt, label, options:[[k,글]], answer, why, wrong, hint} */
  Lab.choiceQ = function (o) {
    var text = o.options.filter(function (p) { return p[0] === o.answer; })[0][1];
    return {
      prompt: o.prompt, answer: { c: o.answer }, fields: [{ key: 'c', label: o.label || '답 고르기', options: o.options }],
      hint: o.hint ? function () { return o.hint; } : null,
      check: function (a) { var ok = a.c === o.answer; return { ok: ok, marks: { c: ok }, msg: ok ? '정답!' : (o.wrong || '다시 생각해 보세요.') }; },
      solution: function () { return '답: <b>' + text + '</b><br>' + o.why; }
    };
  };
  /* 숫자를 적는 문제. o = {prompt, label, unit, answer, tol, why, wrongs:[[값, 설명]], wrong, hint} */
  Lab.numberQ = function (o) {
    var tol = o.tol === undefined ? 1e-6 : o.tol;
    return {
      prompt: o.prompt, answer: { v: o.answer }, fields: [{ key: 'v', label: o.label, unit: o.unit || '' }],
      hint: o.hint ? function () { return o.hint; } : null,
      check: function (a) {
        var ok = Math.abs(a.v - o.answer) <= tol + 1e-9, why = o.wrong || '식과 단위를 다시 확인하세요.';
        if (!ok) (o.wrongs || []).forEach(function (w) { if (Math.abs(a.v - w[0]) <= tol + 1e-9) why = w[1]; });
        return { ok: ok, marks: { v: ok }, msg: ok ? '정답!' : why };
      },
      solution: function () { return o.why; }
    };
  };
  Lab.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  /* 씨앗이 있는 난수(표본·별 그림이 매번 같게) */
  Lab.seeded = function (seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; };
})();

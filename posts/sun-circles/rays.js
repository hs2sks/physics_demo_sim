/* 광원 → 구멍(슬릿) → 스크린: 빛알이 곧게 날아가 상이 쌓이는 모습 (기하광학, 회절 제외) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('rcv'), g = cv.getContext('2d'), fr = $('rfront'), f = fr.getContext('2d');
  var D = 10, W = fr.width, ZS = 80, ZP = 250, CY = 200;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 모양과 광원 목록은 아래쪽 시뮬(sim.js)의 것을 그대로 쓴다. 여기 좌표는 -1~1, y는 위가 +
  var HOLE = {}, SRC = {}, TWO = {};
  function adapt(fn) { return function (x, y) { return fn(x / 2, -y / 2); }; }
  Object.keys(window.SHAPES.holes).forEach(function (key) { HOLE[key] = adapt(window.SHAPES.holes[key]); });
  Object.keys(window.SHAPES.sources).forEach(function (key) { SRC[key] = adapt(window.SHAPES.sources[key]); TWO[key] = ends(SRC[key]); });
  // 광원의 양 끝 두 점: 위·아래, 옆으로 납작한 광원(전구 두 개, 형광등)은 왼쪽·오른쪽
  function ends(fn) {
    var pts = [], i, j;
    for (i = -40; i <= 40; i++) for (j = -40; j <= 40; j++) if (fn(i / 40, j / 40)) pts.push([i / 40, j / 40]);
    var range = function (n) { var v = pts.map(function (p) { return p[n]; }); return [Math.min.apply(0, v), Math.max.apply(0, v)]; };
    var X = range(0), Y = range(1), ax = Y[1] - Y[0] < 0.5 * (X[1] - X[0]) ? 0 : 1, R = ax ? Y : X;
    var pick = function (t) { // 그 높이(위치)에 있는 점들 가운데 하나
      var at = R[0] + (R[1] - R[0]) * t, near = pts.filter(function (p) { return Math.abs(p[ax] - at) < 0.03; });
      return near[near.length >> 1];
    };
    // 첫 점은 빨강(위 또는 왼쪽), 둘째 점은 파랑(아래 또는 오른쪽)
    var two = ax ? [pick(0.9), pick(0.1)] : [pick(0.1), pick(0.9)];
    two.axis = ax;
    return two;
  }

  function sample(fn) { for (;;) { var x = Math.random() * 2 - 1, y = Math.random() * 2 - 1; if (fn(x, y)) return [x, y]; } }
  var S, a, L, H, k, mode, hole, src, color, total, parts, stray, running = !still, visible = true, raf = 0;
  var MAX = 9000;

  function ray() {
    var s, h;
    if (mode === 'two') { s = TWO[src][Math.random() < 0.5 ? 0 : 1]; h = sample(HOLE[hole]); }
    else if (mode === 'one') { s = sample(SRC[src]); h = [0, 0]; }
    else { s = sample(SRC[src]); h = sample(HOLE[hole]); }
    var sx = s[0] * S, sy = s[1] * S, hx = h[0] * a, hy = h[1] * a;
    return { s: [sx, sy], h: [hx, hy], q: [hx + (hx - sx) * L / D, hy + (hy - sy) * L / D],
      c: color ? hue(s) : '#ffe9a8', p: Math.random() };
  }
  function deposit(n) {
    f.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n && total < MAX; i++, total++) {
      var r = ray();
      f.globalAlpha = mode === 'all' ? 0.2 : 0.35; f.fillStyle = r.c;
      f.fillRect((r.q[0] / H + 1) * W / 2 - 1.5, (1 - r.q[1] / H) * W / 2 - 1.5, 3, 3);
    }
    f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';
  }

  // 광원의 각 점은 사방으로 빛을 낸다. 구멍이 아닌 곳을 향한 빛은 판에 막힌다.
  function blocked() {
    var s = mode === 'two' ? TWO[src][Math.random() < 0.5 ? 0 : 1] : sample(SRC[src]), half = Math.max(a * 2.2, 5), x, y;
    do { x = (Math.random() * 2 - 1) * half; y = (Math.random() * 2 - 1) * half; } while (mode === 'one' ? Math.abs(x) <= 0.15 && Math.abs(y) <= 0.15 : HOLE[hole](x / a, y / a));
    return { s: [s[0] * S, s[1] * S], h: [x, y], c: color ? hue(s) : '#ffe9a8', p: Math.random() };
  }
  function hue(s) { if (mode === 'two') return s === TWO[src][0] ? '#ff3939' : '#396aff'; return 'hsl(' + Math.round(TWO[src].axis ? 115 - 115 * s[1] : 115 + 115 * s[0]) + ',100%,60%)'; }

  function zScreen() { return ZP + (ZP - ZS) * L / D; }
  function pr(z, x, y) { return [z + x * k * 0.55, CY - y * k + x * k * 0.35]; }
  function path(pts) { pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); }
  function square(z, h) { return [pr(z, -h, h), pr(z, h, h), pr(z, h, -h), pr(z, -h, -h)]; }
  function shape(z, fn, r) { // 모양을 잘게 나눈 칸으로 그림
    var n = 36, d = 2 / n, i, j;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var x = -1 + (i + 0.5) * d, y = -1 + (j + 0.5) * d;
      if (fn(x, y)) path([pr(z, (x - d / 2) * r, (y + d / 2) * r), pr(z, (x + d / 2) * r, (y + d / 2) * r), pr(z, (x + d / 2) * r, (y - d / 2) * r), pr(z, (x - d / 2) * r, (y - d / 2) * r)]);
    }
  }
  function label(t, z, y) { g.fillStyle = '#cfd6e4'; g.font = Math.round(Math.min(28, Math.max(15, 13 * cv.width / (cv.clientWidth || cv.width)))) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(t, z, y); }
  function face(id, fn) { // 광원·구멍을 정면에서 본 작은 그림
    var c = $(id), x = c.getContext('2d'), w = c.width, n = 130, i, j;
    x.fillStyle = id === 'rsv' ? '#121826' : '#606c86'; x.fillRect(0, 0, w, w);
    x.fillStyle = id === 'rsv' ? '#ffd45a' : '#000';
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (fn((i + 0.5) / n * 2.4 - 1.2, 1.2 - (j + 0.5) / n * 2.4)) x.fillRect(i * w / n, j * w / n, w / n + 0.5, w / n + 0.5);
  }
  function scene() {
    var zs = zScreen();
    g.fillStyle = '#121826'; g.fillRect(0, 0, cv.width, cv.height);
    // 광원
    g.beginPath(); shape(ZS, SRC[src], S); g.fillStyle = '#ffd45a'; g.fill();
    // 광원 → 구멍
    var i, r;
    for (i = 0; i < parts.length; i += 2) {
      r = parts[i]; var A = pr(ZS, r.s[0], r.s[1]), B = pr(ZP, r.h[0], r.h[1]);
      g.strokeStyle = r.c; g.globalAlpha = 0.22; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    }
    stray.forEach(function (r) { // 판에 막히는 빛
      var A = pr(ZS, r.s[0], r.s[1]), B = pr(ZP, r.h[0], r.h[1]), t = r.p;
      g.strokeStyle = g.fillStyle = r.c; g.globalAlpha = 0.14; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
      g.globalAlpha = 0.7; g.beginPath(); g.arc(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, 2, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
    // 구멍판
    var half = Math.max(a * 2.2, 5);
    g.beginPath(); path(square(ZP, half)); if (mode === 'one') path(square(ZP, 0.15)); else shape(ZP, HOLE[hole], a); g.fillStyle = 'rgba(96,108,134,.82)'; g.fill('evenodd');
    // 구멍 → 스크린
    for (i = 0; i < parts.length; i += 2) {
      r = parts[i]; var C = pr(ZP, r.h[0], r.h[1]), E = pr(zs, r.q[0], r.q[1]);
      g.strokeStyle = r.c; g.globalAlpha = 0.22; g.beginPath(); g.moveTo(C[0], C[1]); g.lineTo(E[0], E[1]); g.stroke();
    }
    g.globalAlpha = 1;
    // 스크린과 그 위에 쌓인 상
    var u = 2 * H / W * k;
    g.save(); g.transform(u * 0.55, u * 0.35, 0, u, zs - H * k * 0.55, CY - H * k - H * k * 0.35);
    g.globalAlpha = 0.93; g.drawImage(fr, 0, 0); g.restore();
    g.beginPath(); path(square(zs, H)); g.strokeStyle = '#e8ecf5'; g.stroke();
    // 날아가는 빛알
    var z1 = ZP - ZS, z2 = zs - ZP;
    parts.forEach(function (r) {
      var d = r.p * (z1 + z2), P = d < z1
        ? pr(ZS + d, r.s[0] + (r.h[0] - r.s[0]) * d / z1, r.s[1] + (r.h[1] - r.s[1]) * d / z1)
        : pr(ZP + d - z1, r.h[0] + (r.q[0] - r.h[0]) * (d - z1) / z2, r.h[1] + (r.q[1] - r.h[1]) * (d - z1) / z2);
      g.fillStyle = r.c; g.beginPath(); g.arc(P[0], P[1], 3, 0, 7); g.fill();
    });
    label('광원', ZS, 390); label('구멍(슬릿)판', ZP, 390); label('스크린', zs, zs < ZP + 115 ? 412 : 390);
  }

  function frame() {
    raf = 0;
    if (!running || !visible) return;
    var step = 5 / (zScreen() - ZS);
    for (var i = 0; i < parts.length; i++) { parts[i].p += step; if (parts[i].p >= 1) { var p = parts[i].p - 1; parts[i] = ray(); parts[i].p = p; } }
    var sstep = 5 / (ZP - ZS);
    for (var j = 0; j < stray.length; j++) { stray[j].p += sstep; if (stray[j].p >= 1) { var q = stray[j].p - 1; stray[j] = blocked(); stray[j].p = q; } }
    deposit(Math.min(90, 4 + total / 30 | 0));
    scene(); kick();
  }
  function kick() { if (!raf && running && visible) raf = requestAnimationFrame(frame); }

  function reset() {
    mode = document.querySelector('[data-step][aria-pressed=true]').dataset.step;
    hole = $('rhole').value; src = $('rsrc').value; color = $('rcolor').checked;
    S = 3; a = +$('ra').value / 10; L = +$('rL').value;
    var holeW = 2 * a * (1 + L / D), srcW = 2 * S * L / D;
    H = 1.15 * (a * (1 + L / D) + S * L / D);
    k = 160 / (a * 5 + S * 4);
    total = 0; parts = []; stray = [];
    face('rsv', SRC[src]); face('rhv', mode === 'one' ? function (x, y) { return Math.abs(x) <= 0.03 && Math.abs(y) <= 0.03; } : HOLE[hole]);
    for (var i = 0; i < 70; i++) parts.push(ray());
    for (i = 0; i < 90; i++) stray.push(blocked());
    f.fillStyle = '#000'; f.fillRect(0, 0, W, W);
    if (!running) deposit(MAX);
    scene(); kick();

    var ratio = srcW / holeW, t;
    var ax = TWO[src].axis;
    if (mode === 'two') t = '비교용으로 광원의 <b>' + (ax ? '위쪽' : '왼쪽') + ' 점(빨강)</b>과 <b>' + (ax ? '아래쪽' : '오른쪽') + ' 점(파랑)</b>만 켰어요. 점 하나가 스크린에 <b>구멍 모양</b>을 하나씩 찍고, 빨강은 ' + (ax ? '아래·파랑은 위' : '오른쪽·파랑은 왼쪽') + '로 가요.';
    else if (mode === 'one') t = '구멍의 <b>한 점</b>만 열었어요. 광원의 모든 점에서 온 빛이 그 점을 지나며 엇갈려 <b>뒤집힌 광원 모양</b>이 찍혀요.';
    else t = '광원의 <b>모든 곳</b>에서 빛이 사방으로 나가고, 구멍을 지난 빛만 스크린에 닿아요. 구멍의 점마다 광원 모양이, 광원의 점마다 구멍 모양이 겹쳐요. ' + (ratio < 0.5 ? '지금은 스크린이 가까워 <b>구멍 모양</b>이 보여요.' : ratio > 2.2 ? '지금은 스크린이 멀어 <b>광원 모양</b>(뒤집힘)이 보여요.' : '지금은 두 모양이 <b>섞여</b> 보여요.') + (color ? ' 가장자리 색을 보면 ' + (ax ? '위아래' : '좌우') + '가 바뀐 것을 알 수 있어요.' : '');
    if (!color) t = t.replace('(빨강)', '').replace('(파랑)', '').replace('빨강은 ', '첫 점의 상은 ').replace('·파랑은 ', '·둘째 점의 상은 ');
    $('rout').innerHTML = t;
    $('rLv').textContent = L; $('rav').textContent = a.toFixed(1);
    window.__rays = { holeW: holeW, srcW: srcW, H: H, corners: square(zScreen(), H), origins: parts.concat(stray).map(function (r) { return [r.s[0] / S, r.s[1] / S]; }), fill: function () { deposit(MAX); scene(); } };
  }

  document.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-step]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      reset();
    });
  });
  ['rhole', 'rsrc', 'rcolor', 'ra', 'rL'].forEach(function (id) { $(id).addEventListener('input', reset); });
  function playText() { $('rplay').textContent = running ? '⏸ 멈춤' : '▶ 움직이기'; }
  $('rplay').addEventListener('click', function () { running = !running; playText(); kick(); });
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; kick(); }).observe(cv);
  $('rhole').innerHTML = $('hole').innerHTML; $('rsrc').innerHTML = $('src').innerHTML; // 목록도 같게
  $('rhole').value = 'star'; $('rsrc').value = 'sun';
  playText(); reset();
})();

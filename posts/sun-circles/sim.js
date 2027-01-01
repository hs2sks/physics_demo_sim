/* 구멍(물체) 모양 ∗ 광원 모양. 기하광학만 다루고 회절은 넣지 않는다. */
(function () {
  'use strict';
  var N = 260, SUN = 0.0093; // 해의 각지름(rad)
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');
  var off = document.createElement('canvas'); off.width = off.height = N;
  var octx = off.getContext('2d');

  function poly(pts) {
    return function (x, y) {
      var c = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var a = pts[i], b = pts[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
      }
      return c;
    };
  }
  var star = [];
  for (var k = 0; k < 10; k++) {
    var r = k % 2 ? 0.21 : 0.5, t = -Math.PI / 2 + k * Math.PI / 5;
    star.push([r * Math.cos(t), r * Math.sin(t)]);
  }
  function disk(x, y) { return x * x + y * y <= 0.25; }
  var HOLES = {
    star: poly(star),
    circle: disk,
    square: function (x, y) { return Math.abs(x) <= 0.44 && Math.abs(y) <= 0.44; },
    tri: poly([[0, -0.5], [0.433, 0.25], [-0.433, 0.25]]),
    leaf: poly([[-0.5, -0.1], [-0.18, -0.2], [-0.05, -0.48], [0.12, -0.12], [0.5, -0.22], [0.22, 0.08], [0.3, 0.42], [-0.02, 0.2], [-0.34, 0.3], [-0.2, 0.05]]),
    rodH: function (x, y) { return Math.abs(x) <= 0.5 && Math.abs(y) <= 0.06; },
    rodV: function (x, y) { return Math.abs(y) <= 0.5 && Math.abs(x) <= 0.06; }
  };
  var SOURCES = {
    sun: disk,
    crescent: function (x, y) { return disk(x, y) && !disk(x - 0.24, y + 0.06); },
    cloud: function (x, y) { return disk(x, y) && y > -0.06 + 0.09 * Math.sin(x * 11); },
    bulb: disk,
    two: function (x, y) { return Math.pow(Math.abs(x) - 0.38, 2) + y * y <= 0.0144; },
    giyeok: function (x, y) { return (x >= -0.4 && x <= 0.4 && y >= -0.45 && y <= -0.27) || (x >= 0.22 && x <= 0.4 && y >= -0.45 && y <= 0.45); },
    tube: function (x, y) { return Math.abs(x) <= 0.5 && Math.abs(y) <= 0.04; }
  };
  window.SHAPES = { holes: HOLES, sources: SOURCES }; // rays.js 와 같이 쓴다
  var isSun = function (s) { return s === 'sun' || s === 'crescent' || s === 'cloud'; };

  var SCENES = [
    { mode: 'hole', hole: 'star', src: 'sun', a: 10, L: 10 },
    { mode: 'hole', hole: 'square', src: 'sun', a: 10, L: 20 },
    { mode: 'hole', hole: 'circle', src: 'giyeok', a: 2, L: 20, s: 10, D: 40 },
    { mode: 'hole', hole: 'leaf', src: 'crescent', a: 6, L: 400 },
    { mode: 'shadow', hole: 'rodH', src: 'tube', a: 200, L: 20, s: 60, D: 100 }
  ];

  // 막대 손잡이(0~1000) ↔ 로그 값
  var RANGE = { a: [1, 300], L: [2, 1000], s: [1, 100], D: [10, 500] };
  function val(id) { var g = RANGE[id]; return g[0] * Math.pow(g[1] / g[0], $(id).value / 1000); }
  function setVal(id, v) { var g = RANGE[id]; $(id).value = Math.round(1000 * Math.log(v / g[0]) / Math.log(g[1] / g[0])); }
  function fmt(cm) { return cm < 1 ? (cm * 10).toFixed(1) + ' mm' : cm < 100 ? cm.toFixed(1) + ' cm' : (cm / 100).toFixed(2) + ' m'; }

  function draw() {
    var mode = $('mode').value, hole = $('hole').value, src = $('src').value, sun = isSun(src);
    var a = val('a') / 10, L = val('L'), s = val('s'), D = val('D'); // cm
    var holeW = a * (sun ? 1 : 1 + L / D);           // 화면에 비친 구멍 크기
    var srcW = sun ? SUN * L : s * L / D;            // 광원 상의 크기
    var half = 0.7 * (holeW + srcW), px = 2 * half / N;
    var hp = Math.max(2, holeW / px), sp = srcW / px;

    var on = [], x, y, i, j;
    var h = Math.ceil(hp / 2) + 1;
    for (j = -h; j <= h; j++) for (i = -h; i <= h; i++) if (HOLES[hole](i / hp, j / hp)) on.push([i, j]);

    var n = Math.max(32, Math.min(120, Math.ceil(2 * sp / hp))), pts = [];
    if (src === 'tube') n = 120;
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var u = (i + 0.5) / n - 0.5, v = (j + 0.5) / n - 0.5;
      if (SOURCES[src](u, v)) pts.push([Math.round(-u * sp), Math.round(-v * sp)]); // 상은 뒤집힌다
    }

    var acc = new Float32Array(N * N), c = N >> 1, max = 0;
    for (var p = 0; p < pts.length; p++) {
      var dx = c + pts[p][0], dy = c + pts[p][1];
      for (var q = 0; q < on.length; q++) {
        x = dx + on[q][0]; y = dy + on[q][1];
        if (x >= 0 && y >= 0 && x < N && y < N) acc[y * N + x]++;
      }
    }
    for (i = 0; i < acc.length; i++) { acc[i] /= pts.length; if (acc[i] > max) max = acc[i]; }

    var img = octx.createImageData(N, N), d = img.data, dark = [38, 33, 30], lit = [255, 248, 226];
    for (i = 0; i < acc.length; i++) {
      var b = mode === 'hole' ? (max ? acc[i] / max : 0) : 1 - acc[i];
      b = Math.pow(Math.max(0, Math.min(1, b)), 1 / 2.2); // 화면 감마
      for (var m = 0; m < 3; m++) d[i * 4 + m] = dark[m] + (lit[m] - dark[m]) * b;
      d[i * 4 + 3] = 255;
    }
    octx.putImageData(img, 0, 0);

    var W = cv.width, stretch = 1 / Math.cos($('tilt').value * Math.PI / 180);
    ctx.save();
    var bg = mode === 'hole' ? dark : lit;
    ctx.fillStyle = 'rgb(' + bg.join(',') + ')'; ctx.fillRect(0, 0, W, W);
    ctx.drawImage(off, 0, (W - W * stretch) / 2, W, W * stretch);
    // 눈금자
    var unit = Math.pow(10, Math.floor(Math.log10(half))), bar = half / unit >= 5 ? 5 * unit : half / unit >= 2 ? 2 * unit : unit;
    var bw = bar / (2 * half) * W;
    ctx.fillStyle = mode === 'hole' ? '#fff' : '#222';
    ctx.fillRect(16, W - 20, bw, 4); ctx.font = '15px sans-serif'; ctx.fillText(fmt(bar), 16, W - 28);
    ctx.restore();

    var ratio = srcW / holeW, say;
    if (mode === 'hole') say = ratio < 0.35 ? '<b>구멍 모양</b>이 보여요.' : ratio > 2.5 ? '<b>광원 모양</b>이 (뒤집혀) 보여요.' : '두 모양이 <b>섞여</b> 보여요.';
    else say = max < 0.02 ? '그림자가 <b>옅게 퍼져</b> 거의 사라져요.' : max < 1 ? '빛이 완전히 가려진 곳 없이 <b>반그림자</b>만 생겨요.' : ratio < 0.35 ? '물체 모양의 <b>또렷한 그림자</b>예요.' : '본그림자 둘레에 <b>반그림자</b>가 생겨요.';
    if (mode === 'shadow' && (src === 'tube') && (hole === 'rodH' || hole === 'rodV'))
      say = (hole === 'rodH' ? '막대가 형광등과 <b>나란해요</b>. ' : '막대가 형광등과 <b>수직이에요</b>. ') + say;
    $('out').innerHTML = (mode === 'hole' ? '구멍' : '물체') + ' 모양의 크기 <b>' + fmt(holeW) + '</b> · 광원 상의 크기 <b>' + fmt(srcW) + '</b><br>' + say +
      (mode === 'hole' && max < 0.98 ? '<br><span class="meta">가장 밝은 곳은 구멍이 클 때의 ' + (max * 100 < 1 ? '1% 미만' : Math.round(max * 100) + '%') + ' (화면은 보기 좋게 밝기를 올렸어요)</span>' : '');

    $('av').textContent = fmt(a); $('Lv').textContent = fmt(L); $('sv').textContent = fmt(s); $('Dv').textContent = fmt(D);
    $('tv').textContent = $('tilt').value + '°';
    $('lamp').hidden = sun;
    window.__sim = { holeW: holeW, srcW: srcW, max: max, lit: pts.length };
  }

  var queued = false, timer = 0;
  function redraw() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; draw(); }); } }
  function stop() { clearInterval(timer); timer = 0; $('play').textContent = '▶ 화면(종이)을 멀리 옮기기'; }
  function scene(n) {
    stop();
    var S = SCENES[n];
    ['mode', 'hole', 'src'].forEach(function (k) { $(k).value = S[k]; });
    setVal('a', S.a); setVal('L', S.L); setVal('s', S.s || 10); setVal('D', S.D || 100); $('tilt').value = 0;
    document.querySelectorAll('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.scene === n)); });
    redraw();
  }
  document.querySelectorAll('[data-scene]').forEach(function (b) { b.addEventListener('click', function () { scene(+b.dataset.scene); }); });
  ['mode', 'hole', 'src', 'a', 'L', 's', 'D', 'tilt'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      if (id === 'L') stop();
      document.querySelectorAll('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      redraw();
    });
  });
  $('play').addEventListener('click', function () {
    if (timer) return stop();
    if (+$('L').value > 990) $('L').value = 100;
    $('play').textContent = '⏸ 멈춤';
    timer = setInterval(function () {
      $('L').value = +$('L').value + 6; redraw();
      if (+$('L').value >= 1000) stop();
    }, 60);
  });
  scene(0);
})();

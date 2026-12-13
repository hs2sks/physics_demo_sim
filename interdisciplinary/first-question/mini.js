/* 장 중간의 짧은 놀이 4종. 진행을 막지 않고, 열리면 화면 왼쪽 위에 단추가 생긴다 */
window.Mini = (() => {
const S = window.Story, $ = id => document.getElementById(id), PX = window.PX, C = PX.C, G_ = 9.8;
/* 물리: 높이 y 의 구멍에서 나온 물줄기가 바닥에 닿는 거리(수면 H, 마찰 없음) */
const jet = (H, y) => H > y ? 2 * Math.sqrt(y * (H - y)) : 0;
/* 높이 h 를 속력 v 로 지나는 수레에서 놓은 자루가 앞으로 가는 거리(공기 없음) */
const lead = (v, h) => v * Math.sqrt(2 * h / G_);
const rand = (a, b) => a + Math.random() * (b - a);
const canvas = (w, h, label) => `<canvas class="mini" id="mg" width="${w}" height="${h}" aria-label="${label}" style="touch-action:none;max-height:44vh;object-fit:contain"></canvas>`;

const GAMES = {
  pour: { name: '눈금 없이 붓기', ch: '0', when: G => !!G.solved['ch00.lock1'], run(end) {
    const goals = [3, 1.5, 4], errs = []; let i = 0, v = 0, on = false, fixed = false, last = null;
    S.modal('🫗 눈금 없이 붓기', `<p id="goal2"></p>${canvas(160, 100, '눈금 없는 통에 물 붓기')}<div class="btns"><button class="primary" id="hold" data-act="x">누르고 있으면 붓는다 (Space)</button></div><div class="react ok" id="react"></div>`, { x: () => {} });
    const cv = $('mg'), g = cv.getContext('2d'), hold = $('hold');
    const ask = () => { $('goal2').innerHTML = `${i + 1}/3 · 눈금 없는 <b>5 L</b> 통에 <b>${goals[i]} L</b>가 되게 눈대중으로 부어 보자.`; };
    const start = e => { e?.preventDefault(); if (!fixed) on = true; };
    const stop = () => {
      if (!on) return; on = false; fixed = true; const d = v - goals[i]; errs.push(Math.abs(d));
      const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
      $('react').innerHTML = `실제로는 <b>${v.toFixed(2)} L</b> (${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)} L). 눈대중은 흔들린다.` + (i === 2 ? `<br>세 번의 평균 차이 ${mean.toFixed(2)} L. 그래서 눈금이 있는 1 L 병을 쓴다.` : '');
      setTimeout(() => { if (!cv.isConnected) return; if (++i < 3) { v = 0; fixed = false; $('react').textContent = ''; ask(); } else end(Math.max(0, Math.round(100 - mean * 100))); }, 1600);
    };
    hold.onpointerdown = e => { hold.setPointerCapture(e.pointerId); start(e); }; hold.onpointerup = hold.onpointercancel = stop;
    hold.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); }; hold.onkeyup = stop;
    ask(); hold.focus();
    const loop = t => {
      if (!cv.isConnected) return;
      const dt = last == null ? 0 : Math.min(0.05, (t - last) / 1000); last = t; if (on) v = Math.min(5, v + dt * 1.3);
      g.clearRect(0, 0, 160, 100); const h = Math.round(70 * v / 5);
      PX.box(g, 52, 22, 56, 72, C.woodD); PX.r(g, 55, 22, 50, 69, C.beam); PX.r(g, 55, 91 - h, 50, h, C.water);
      if (on) { PX.r(g, 78, 8, 3, 83 - h, C.water); PX.box(g, 66, 2, 16, 7, C.glass); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } },
  jet: { name: '물줄기 맞히기', ch: '1', when: G => !!G.solved['ch01.lock1'], run(end) {
    const y = 1; let i = 0, hit = 0, goal = rand(1.2, 3), flow = null, last = null, t = 0;
    S.modal('💦 물줄기 맞히기', `<p>바닥에서 1 m 높이의 구멍으로 물이 나간다. 물 높이를 정해 <b>양동이</b>에 넣자. <span class="small">(마찰은 없다고 친다)</span></p>${canvas(200, 120, '물통의 구멍에서 나가는 물줄기와 양동이')}<label class="sl">물 높이 <b id="hv"></b><input type="range" id="H" min="1.1" max="3.5" step="0.1" value="1.5" aria-label="물 높이" style="width:100%"></label><div class="btns"><button class="primary" data-act="go">마개 뽑기</button></div><div class="react ok" id="react"></div>`, {
      go: () => {
        if (flow !== null || i >= 3) return; const H = +$('H').value, x = jet(H, y), ok = Math.abs(x - goal) <= 0.2; flow = x; t = 0; if (ok) hit++; SFX.play('pour');
        $('react').textContent = ok ? '들어갔다! 물이 높을수록 구멍의 압력이 커서 더 세게 나간다.' : x < goal ? '못 미쳤다. 압력을 키우려면?' : '넘어갔다. 압력을 줄이려면?';
        setTimeout(() => { if (!cv.isConnected) return; if (++i < 3) { flow = null; goal = rand(1.2, 3); $('react').textContent = ''; } else end(hit); }, 2200);
      }
    });
    const cv = $('mg'), g = cv.getContext('2d'), K = 26, X = 40, floor = 110;
    const loop = now => {
      if (!cv.isConnected) return;
      t += last == null ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
      const H = +$('H').value; $('hv').textContent = H.toFixed(1) + ' m';
      g.clearRect(0, 0, 200, 120); PX.r(g, 0, floor, 200, 10, C.woodD);
      PX.box(g, 12, floor - 3.6 * K, X - 12, 3.6 * K - 1, C.iron); PX.r(g, 14, floor - H * K, X - 16, H * K - 2, C.water); PX.r(g, X - 2, floor - y * K - 1, 4, 3, C.k);
      const bx = Math.round(X + goal * K); PX.box(g, bx - 5, floor - 8, 10, 7, C.wood); PX.r(g, bx - 3, floor - 8, 6, 2, C.beam);
      if (flow !== null) { const tf = Math.sqrt(2 * y / G_), v = flow / tf, upto = Math.min(1, t / 0.8); for (let s = 0; s <= upto; s += 0.02) { const tt = s * tf; PX.r(g, X + v * tt * K, floor - (y - G_ * tt * tt / 2) * K - 1, 2, 2, C.glass); } }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } },
  drop: { name: '수레에서 자루 놓기', ch: '2', when: G => !!G.solved['ch02.l2'], run(end) {
    const h = 5, W = 30, speeds = [4, 7, 5]; let i = 0, hit = 0, goal, x, drop = null, last = null;
    const reset = () => { goal = rand(14, 24); x = 0; drop = null; if ($('react')) $('react').textContent = ''; };
    S.modal('🛒 수레에서 자루 놓기', `<p id="goal2"></p>${canvas(240, 110, '다리 위를 달리는 수레와 아래의 바구니')}<div class="btns"><button class="primary" data-act="go">놓기 (Space)</button></div><div class="react ok" id="react"></div>`, {
      go: () => { if (drop || i >= 3) return; drop = { x0: x, t: 0, done: false }; SFX.play('tick'); }
    });
    const cv = $('mg'), g = cv.getContext('2d'), K = 240 / W, top = 30, floor = 100;
    reset(); document.querySelector('#modal [data-act="go"]').focus();
    const loop = now => {
      if (!cv.isConnected) return;
      const dt = last == null ? 0 : Math.min(0.05, (now - last) / 1000); last = now; const v = speeds[Math.min(i, 2)];
      $('goal2').innerHTML = `${Math.min(i, 2) + 1}/3 · 수레는 <b>${v} m/s</b>, 높이 <b>5 m</b>. 자루가 바구니에 들어가게 놓자. <span class="small">(공기는 없다고 친다)</span>`;
      x += v * dt; if (!drop && x > W) x = 0;
      g.clearRect(0, 0, 240, 110); PX.r(g, 0, floor, 240, 10, C.woodD); PX.r(g, 0, top + 4, 240, 2, C.wood);
      const gx = goal * K; PX.box(g, gx - 6, floor - 7, 12, 6, C.sack);
      const cart = Math.min(x, W) * K; PX.box(g, cart - 8, top - 6, 16, 8, C.iron); PX.disc(g, cart - 5, top + 3, 2, C.k); PX.disc(g, cart + 5, top + 3, 2, C.k);
      if (drop) {
        const T = Math.sqrt(2 * h / G_); drop.t = Math.min(T, drop.t + dt);
        for (let s = 0; s <= drop.t; s += 0.06) PX.r(g, (drop.x0 + v * s) * K, top + (G_ * s * s / 2) / h * (floor - top - 4), 1, 1, C.paper);
        const sx = (drop.x0 + v * drop.t) * K, sy = top + (G_ * drop.t * drop.t / 2) / h * (floor - top - 4); PX.disc(g, sx, sy, 3, C.flameD);
        if (drop.t >= T && !drop.done) {
          drop.done = true; const miss = drop.x0 + lead(v, h) - goal, ok = Math.abs(miss) <= 0.8; if (ok) hit++; SFX.play(ok ? 'item' : 'wrong');
          $('react').textContent = (ok ? '들어갔다!' : miss > 0 ? `${miss.toFixed(1)} m 지나쳤다. 더 일찍 놓자.` : `${(-miss).toFixed(1)} m 모자랐다. 조금 늦게 놓자.`) + ' 자루는 놓인 뒤에도 수레와 같은 빠르기로 앞으로 간다.';
          setTimeout(() => { if (!cv.isConnected) return; if (++i < 3) reset(); else end(hit); }, 2400);
        }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } },
  shade: { name: '모판에 그늘', ch: '3', when: G => !!G.solved['ch03.l1'], run(end) {
    const DUR = 14, H = 40, BED = [86, 114], W = 44; let x = 78, t = 0, inside = 0, last = null;
    S.modal('⛱️ 모판에 그늘', `<p>해가 움직이면 그림자도 옮겨 간다. 가리개를 <b>끌어서</b> 모판을 계속 그늘에 두자. <span class="small">(화살표 키도 된다)</span></p>${canvas(200, 110, '해와 가리개, 모판')}<div class="btns"><button class="primary" data-act="go">시작</button></div><div class="react ok" id="react"></div>`, {
      go: () => { if (run) return; run = true; t = 0; inside = 0; document.querySelector('#modal [data-act="go"]').disabled = true; cv.focus(); }
    });
    let run = false, drag = false;
    const cv = $('mg'), g = cv.getContext('2d'); cv.tabIndex = 0;
    const put = e => { const b = cv.getBoundingClientRect(), s = Math.min(b.width / 200, b.height / 110), left = b.left + (b.width - 200 * s) / 2; x = Math.max(12, Math.min(188, (e.clientX - left) / s)); };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); drag = true; put(e); }; cv.onpointermove = e => { if (drag) put(e); }; cv.onpointerup = cv.onpointercancel = () => { drag = false; };
    cv.onkeydown = e => { const d = e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowRight' ? 5 : 0; if (d) { e.preventDefault(); e.stopPropagation(); x = Math.max(12, Math.min(188, x + d)); } };
    const loop = now => {
      if (!cv.isConnected) return;
      const dt = last == null ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
      if (run) t = Math.min(DUR, t + dt);
      const ang = (35 + 110 * t / DUR) * Math.PI / 180, off = H / Math.tan(ang), sx = x + off; // 해가 왼쪽에서 떠 오른쪽으로 진다
      const cover = Math.max(0, Math.min(BED[1], sx + W / 2) - Math.max(BED[0], sx - W / 2)) / (BED[1] - BED[0]);
      if (run) inside += cover * dt;
      g.clearRect(0, 0, 200, 110); PX.r(g, 0, 0, 200, 92, '#6a86b0'); PX.r(g, 0, 92, 200, 18, C.floor);
      PX.disc(g, Math.round(100 - 85 * Math.cos(ang)), Math.round(58 - 48 * Math.sin(ang)), 7, '#ffd36a');
      PX.r(g, BED[0], 91, BED[1] - BED[0], 6, C.woodD); for (let k = BED[0] + 3; k < BED[1]; k += 6) { PX.r(g, k, 87, 1, 5, '#7a9a3a'); PX.r(g, k - 1, 86, 3, 2, '#9ac85a'); }
      PX.r(g, sx - W / 2, 92, W, 3, 'rgba(0,0,0,.45)');
      PX.r(g, x - 1, 92 - H, 2, H, C.woodD); PX.box(g, x - W / 2, 90 - H, W, 3, C.paper);
      PX.r(g, 4, 4, 100, 4, '#1c120c'); PX.r(g, 4, 4, Math.round(100 * t / DUR), 4, C.paper);
      $('react').textContent = run ? (cover > 0.99 ? '모판이 그늘 안에 있다.' : '햇볕이 든다!') : '‘시작’을 누르면 해가 움직인다.';
      if (run && t >= DUR) return end(Math.round(inside / DUR * 100));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } }
};
const score = (id, s) => id === 'pour' || id === 'shade' ? `${s}점` : `${s}/3`;
function play(id, G, save, then = () => {}) {
  const game = GAMES[id];
  game.run(s => {
    const k = 'mg.' + id; G.flags[k] = Math.max(s, G.flags[k] ?? 0); save();
    S.modal('🎯 ' + game.name, `<p class="big">${score(id, s)}</p><p class="small" style="text-align:center">가장 좋은 기록 ${score(id, G.flags[k])}</p><div class="btns"><button class="primary" data-act="again">다시 하기</button><button data-act="close">그만</button></div>`, { again: () => play(id, G, save, then) }, { onClose: then });
  });
}

/* 장 화면: 조건이 되면 단추를 띄운다 */
const stage = $('stage'), here = location.pathname.match(/ch0(\d)/)?.[1];
if (stage && here) {
  const b = document.createElement('button'); b.id = 'minibtn'; b.hidden = true; stage.appendChild(b);
  b.style.cssText = 'position:absolute;left:8px;top:8px;z-index:5;min-height:44px;border-color:#e0a95a;background:rgba(28,18,12,.9)';
  const [id, game] = Object.entries(GAMES).find(([, v]) => v.ch === here) || [];
  let shown = false;
  const check = () => {
    const G = window.__game?.state; if (!G || !id) return;
    const on = game.when(G); b.hidden = !on; if (!on) return;
    b.textContent = G.flags['mg.' + id] == null ? '🎯 새 놀이' : '🎯 놀이';
    b.title = game.name;
    if (!shown && G.flags['mg.' + id] == null && !S.busy()) { shown = true; S.toast(`새 놀이가 열렸다: ${game.name} (왼쪽 위 단추)`); }
  };
  b.onclick = () => { const G = window.__game.state; play(id, G, () => S.put(S.AUTO, G)); };
  setInterval(check, 800); check();
}
return { GAMES, play, jet, lead, score };
})();

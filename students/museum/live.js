// 전시관 실시간 관람객: 같은 층에 있는 다른 사람을 캡슐 캐릭터로 보여 주고, 이모티콘을 주고받는다.
// 서버는 ~/museum-live (wss://<이 사이트>/museum-ws). 서버가 없거나 끊기면 조용히 혼자 보는 전시관으로 남는다.
// 서버로 보내는 것: 층·위치·방향, 이모티콘 번호뿐. 이름은 서버가 정한 임의 별명(색+동물)이다.
export const EMOJIS = ['👋', '👍', '😊', '😮', '👏', '❤️'];
// 동작: 인사·점프·만세·절·흔들기·춤 (서버에는 번호 0~5만 보낸다)
export const ACTIONS = ['👋', '🦘', '🙌', '🙇', '🤩', '💃'], ACTION_NAMES = ['인사', '점프', '만세', '절', '흔들기', '춤'], ACTION_MS = [2500, 1500, 2000, 1500, 2500, 3000];

export function startLive({ T, scene, pos, getFloor, ui }) {
  const params = new URLSearchParams(location.search), localHost = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const url = (localHost && params.get('ws')) || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/museum-ws`;
  const info = new Map();      // id -> {name,color} (서버는 처음 한 번만 알려 준다)
  const avatars = new Map();   // id -> avatar
  const state = { ws: null, me: null, online: 0, connected: false, fails: 0, sent: '', sentAt: 0, emoAt: 0, dropped: 0 };
  let retryT = 0, lastFloor = -1;

  const bodyGeo = new T.CapsuleGeometry(.22, .55, 4, 14), armGeo = new T.CapsuleGeometry(.05, .16, 3, 8), visorGeo = new T.BoxGeometry(.3, .11, .1), eyeGeo = new T.SphereGeometry(.028, 8, 6);
  const visorMat = new T.MeshBasicMaterial({ color: 0x14202b }), eyeMat = new T.MeshBasicMaterial({ color: 0xffffff });
  function spriteFrom(draw, w, h, sx, sy) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(sx, sy, 1); return s;
  }
  function makeAvatar(id) {
    const inf = info.get(id) || { name: '관람객', color: '#9aa7b4' };
    const g = new T.Group(), rig = new T.Group(); g.add(rig);   // rig: 몸통·얼굴·팔(동작 때 기울이고 돌림)
    const mat = new T.MeshLambertMaterial({ color: inf.color });
    const body = new T.Mesh(bodyGeo, mat); body.position.y = .55; rig.add(body);
    const visor = new T.Mesh(visorGeo, visorMat); visor.position.set(0, .78, -.17); rig.add(visor);
    for (const x of [-.07, .07]) { const e = new T.Mesh(eyeGeo, eyeMat); e.position.set(x, .78, -.225); rig.add(e); }
    const arms = [-1, 1].map(sd => { const p = new T.Group(); p.position.set(sd * .27, .7, 0); rig.add(p); const a = new T.Mesh(armGeo, mat); a.position.y = -.11; p.add(a); p.rotation.z = sd * .12; p.userData.sd = sd; return p; });
    const tag = spriteFrom((x, w, h) => {
      x.font = '700 30px "Noto Sans KR","Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const tw = Math.min(w - 8, x.measureText(inf.name).width + 28);
      x.fillStyle = '#0b1117cc'; x.beginPath(); x.roundRect((w - tw) / 2, 6, tw, h - 12, 14); x.fill();
      x.fillStyle = '#fff'; x.fillText(inf.name, w / 2, h / 2 + 1);
    }, 256, 56, 1.15, .25);
    tag.position.y = 1.5; g.add(tag);
    const bubble = spriteFrom(() => { }, 8, 8, .6, .6); bubble.position.y = 1.95; bubble.visible = false; g.add(bubble);
    g.visible = false; scene.add(g);
    return { id, g, rig, body, arms, bubble, tx: 0, tz: 0, ty: 0, init: false, bob: 0, until: 0, moving: 0, act: null };
  }
  function showEmoji(a, k) {
    const em = EMOJIS[k]; if (!em) return;
    const s = spriteFrom((x, w, h) => { x.font = `${h * .78}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em, w / 2, h / 2 + 4); }, 96, 96, .6, .6);
    a.bubble.material.map = s.material.map; a.bubble.material.needsUpdate = true; a.bubble.visible = true; a.until = performance.now() + 3200;
  }

  function connect() {
    clearTimeout(retryT);
    let ws; try { ws = new WebSocket(url); } catch (e) { return retry(); }
    state.ws = ws;
    ws.onopen = () => { state.connected = true; state.fails = 0; state.sent = ''; ui.status(state); };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'w') { state.me = { id: m.id, name: m.name, color: m.color }; state.online = m.n; ui.status(state); }
      else if (m.t === 's') onSnapshot(m);
      else if (m.t === 'e') { const a = avatars.get(m.id); if (a) showEmoji(a, m.k); }
      else if (m.t === 'a') { const a = avatars.get(m.id); if (a && m.k >= 0 && m.k < ACTIONS.length) a.act = { k: m.k, t0: performance.now(), dur: ACTION_MS[m.k] }; }
    };
    ws.onclose = () => { state.connected = false; state.ws = null; hideAll(); ui.status(state); retry(); };
    ws.onerror = () => { try { ws.close(); } catch (e) { } };
  }
  function retry() { state.fails++; retryT = setTimeout(connect, Math.min(120000, 2000 * 2 ** Math.min(state.fails, 6))); }
  function hideAll() { avatars.forEach(a => { a.g.visible = false; }); }
  function onSnapshot(m) {
    state.online = m.n;
    for (const id in m.m) info.set(+id, { name: m.m[id][0], color: m.m[id][1] });
    const seen = new Set();
    for (const [id, x, z, y] of m.l) {
      seen.add(id);
      let a = avatars.get(id); if (!a) { a = makeAvatar(id); avatars.set(id, a); }
      a.tx = x; a.tz = z; a.ty = y;
      if (!a.init) { a.g.position.set(x, 0, z); a.g.rotation.y = y; a.init = true; }
      a.g.visible = true;
    }
    avatars.forEach((a, id) => { if (!seen.has(id)) { scene.remove(a.g); a.g.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); }); avatars.delete(id); } });
    ui.status(state);
  }

  // 내 위치 보내기: 초당 약 8번, 바뀌었을 때만(2초마다는 무조건)
  setInterval(() => {
    if (!state.connected || document.hidden) return;
    const f = getFloor(); if (f < 0) return;
    if (f !== lastFloor) { lastFloor = f; hideAll(); }
    const key = `${f}|${pos.x.toFixed(2)}|${pos.z.toFixed(2)}|${pos.yaw.toFixed(2)}`, now = performance.now();
    if (key === state.sent && now - state.sentAt < 2000) return;
    state.sent = key; state.sentAt = now;
    state.ws.send(JSON.stringify({ t: 'p', f, x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), y: +pos.yaw.toFixed(2) }));
  }, 120);

  function sendEmoji(k) {
    const now = performance.now(); if (!state.connected || now - state.emoAt < 1300) return false;
    state.emoAt = now; state.ws.send(JSON.stringify({ t: 'e', k })); return true;
  }
  function sendAction(k) {
    const now = performance.now(); if (!state.connected || now - state.emoAt < 1300) return false;
    state.emoAt = now; state.ws.send(JSON.stringify({ t: 'a', k })); return true;
  }
  // 동작 k를 u(0~1) 시점 모습으로: 팔·몸통 기울기·점프 높이·회전
  function pose(a, k, u, t) {
    const [L, R] = a.arms, env = Math.min(1, u * 8, (1 - u) * 8);
    const r = a.rig; r.rotation.set(0, 0, 0); r.position.y = 0;
    if (k === 0) R.rotation.z = (Math.PI * .8 + Math.sin(t * 16) * .3) * env + .12 * (1 - env);
    else if (k === 1) r.position.y = Math.abs(Math.sin(u * Math.PI * 3)) * .45;
    else if (k === 2) { L.rotation.z = -(Math.PI * .88 + Math.sin(t * 12) * .12) * env - .12 * (1 - env); R.rotation.z = (Math.PI * .88 + Math.sin(t * 12 + 1) * .12) * env + .12 * (1 - env); }
    else if (k === 3) r.rotation.x = -Math.sin(u * Math.PI) * .85;
    else if (k === 4) { r.rotation.z = Math.sin(t * 17) * .32 * env; L.rotation.z = -.12 - .5 * Math.abs(Math.sin(t * 17)) * env; R.rotation.z = .12 + .5 * Math.abs(Math.sin(t * 17)) * env; }
    else if (k === 5) { r.rotation.y = u * Math.PI * 2; r.position.y = Math.abs(Math.sin(u * Math.PI * 5)) * .15; L.rotation.z = -.9 * env - .12; R.rotation.z = .9 * env + .12; }
  }
  function tick(dt) {
    const now = performance.now(), k = Math.min(1, dt * 9);
    avatars.forEach(a => {
      const dx = a.tx - a.g.position.x, dz = a.tz - a.g.position.z, d = Math.hypot(dx, dz);
      a.g.position.x += dx * k; a.g.position.z += dz * k;
      let dy = a.ty - a.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.g.rotation.y += dy * k;
      a.moving += ((d > .03 ? 1 : 0) - a.moving) * Math.min(1, dt * 6);
      a.bob += dt * 9 * a.moving; a.body.position.y = .55 + Math.abs(Math.sin(a.bob)) * .05 * a.moving;
      if (a.act) { const u = (now - a.act.t0) / a.act.dur; if (u >= 1) { a.act = null; a.rig.rotation.set(0, 0, 0); a.rig.position.y = 0; a.arms[0].rotation.z = -.12; a.arms[1].rotation.z = .12; } else pose(a, a.act.k, u, now / 1000); }
      if (a.bubble.visible) { const left = a.until - now; if (left <= 0) a.bubble.visible = false; else { a.bubble.material.opacity = Math.min(1, left / 500); a.bubble.position.y = 1.95 + (1 - Math.min(1, left / 3200)) * .25; } }
    });
  }
  connect();
  return { tick, sendEmoji, sendAction, state, EMOJIS, ACTIONS, avatars };
}

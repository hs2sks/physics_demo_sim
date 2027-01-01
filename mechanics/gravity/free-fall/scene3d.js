/* 자유 낙하 3D 장면: 건물 발코니의 학생이 공을 놓는다. 직교 투영이라 세로 길이는 실제 비율이다.
   window.Fall3D.draw(ctx, W, H, dpr, st) — 준비 전이면 false(호출한 쪽이 2D 그림을 그린다). */
(function () {
  let T, r, scene, cam, human, balls, dots, balcony, slab, rail, clampArm, wall, ground, windows, key = '', size = '', ready = false;
  const AZ = 0.24, EL = 0.035;   // 작게 돌려 지면이 경사져 보이지 않게
  const SKY = { earth: [0xcfe6fb, 0x7f9a55, 0xd8c4a8], moon: [0x10141f, 0x8d8f93, 0x9a9da4], mars: [0xe3b79a, 0xa5603a, 0xc9a289], mystery: [0x2a2350, 0x4d6a78, 0x9c93b8] };
  async function load() {
    T = await import(window.FALL_THREE || '../../../vendor/three-0.186.1/build/three.module.js');
    r = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
        scene = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
    scene.add(new T.HemisphereLight(0xffffff, 0x6b5a44, 1.7));
    const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(8, 30, 14); scene.add(sun);
    const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
    const box = (w, h, d, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); scene.add(o); return o; };
    ground = box(300, 0.4, 60, mat(0x7f9a55)); ground.position.y = -0.2;
    wall = box(6.5, 24, 0.4, mat(0xd8c4a8)); wall.position.set(-1.55, 12, -1.9);
    windows = new T.Group(); scene.add(windows);
    const glass = mat(0x5b7fa6, { roughness: 0.25, metalness: 0.2 }), frame = mat(0xf4f0e8);
    for (let f = 0; f < 8; f++) for (let i = 0; i < 3; i++) {   // 층 높이 3 m
      const a = new T.Mesh(new T.BoxGeometry(1.1, 1.4, 0.06), frame), b = new T.Mesh(new T.BoxGeometry(0.96, 1.26, 0.08), glass);
      a.position.set(-3.8 + i * 1.6, 1.7 + f * 3, -1.68); b.position.copy(a.position); b.position.z += 0.02; windows.add(a, b);
    }
    balcony = new T.Group(); scene.add(balcony);
    slab = new T.Mesh(new T.BoxGeometry(1.9, 0.16, 2.1), mat(0x8c8479)); slab.position.set(-1.0, -0.08, -0.65); balcony.add(slab);
    const steel = mat(0x4a5568, { metalness: 0.5, roughness: 0.4 });
    rail = new T.Group(); balcony.add(rail);
    // 난간: 앞쪽과 공을 놓는 쪽 가장자리 (높이 1 m)
    [[-1.9, 0.36], [-1.28, 0.36], [-0.66, 0.36], [-0.07, 0.36], [-0.07, -0.25], [-0.07, -0.9], [-0.07, -1.6]].forEach(([x, z]) => { const p = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1.0), steel); p.position.set(x, 0.5, z); rail.add(p); });
    const front = new T.Mesh(new T.BoxGeometry(1.88, 0.05, 0.05), steel); front.position.set(-0.99, 1.0, 0.36); rail.add(front);
    const side = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 2.0), steel); side.position.set(-0.07, 1.0, -0.62); rail.add(side);
    clampArm = new T.Group(); scene.add(clampArm);   // 10 kg 공을 붙잡았다 놓는 지지대
    const arm = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 1.3), steel); arm.position.set(1.25, 0, -1.05); clampArm.add(arm);
    const grip = new T.Mesh(new T.BoxGeometry(0.22, 0.1, 0.22), mat(0x2d3748)); grip.position.set(1.25, 0, -0.4); clampArm.add(grip);
    human = r3dHuman(T, { shirt: 0xff7a3d, outfit: 'long' }); scene.add(human.group);
    const sph = new T.SphereGeometry(1, 32, 20);
    balls = [0x1f6fd6, 0xd64545].map(c => { const o = new T.Mesh(sph, mat(c, { roughness: 0.35, metalness: 0.3 })); scene.add(o); return o; });
    dots = [0, 1].map(i => { const g = new T.InstancedMesh(sph, new T.MeshBasicMaterial({ color: i ? 0xd64545 : 0x1f6fd6, transparent: true, opacity: 0.42, depthWrite: false }), 80); g.frustumCulled = false; scene.add(g); return g; });
    ready = true; key = ''; window.__fall3d = true;
  }
  load().catch(e => console.warn('3D 장면을 불러오지 못해 2D 그림을 씁니다:', e));

  function render(W, H, dpr, st) {
    const h = st.h, top = h + Math.max(1.6, h * 0.2), bottom = -Math.max(0.5, h * 0.06);
    const span = top - bottom, halfH = span / 2, halfW = halfH * W / H;
    if (size !== W + 'x' + H + 'x' + dpr) { size = W + 'x' + H + 'x' + dpr; r.setPixelRatio(dpr); r.setSize(W, H, false); }
    cam.left = -halfW; cam.right = halfW; cam.top = halfH; cam.bottom = -halfH;
    const ty = (top + bottom) / 2, cx = 0.6, d = 100;
    cam.position.set(cx + d * Math.cos(EL) * Math.sin(AZ), ty + d * Math.sin(EL), d * Math.cos(EL) * Math.cos(AZ));
    cam.lookAt(cx, ty, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const sky = SKY[st.place] || SKY.earth;
    scene.background = new T.Color(sky[0]); ground.material.color.set(sky[1]); wall.material.color.set(sky[2]);
    const floorY = Math.max(0, h - 1.15), stand = floorY > 0;
    balcony.position.y = floorY; balcony.visible = stand;
    const R = Math.max(0.07, span * 0.014);            // 공은 보이도록 키워 그린다
    const x1 = 0.35, x2 = 1.25, z2 = -0.4;
    const release = st.phase === 'falling' || st.phase === 'paused' || st.phase === 'landed';
    const hipY = floorY + (stand ? 0.93 : Math.min(0.93, Math.max(0.45, h - 0.15)));
    const handR = release ? [x1 - 0.05, h + R * 2 + 0.06, 0.18] : [x1, h + R * 0.6, 0.06];
    human.pose({ at: [-0.18, 0], hipY, lean: 4, armR: { to: handR, at: 'palm' }, handR: release ? 'open' : 'relaxed', gaze: release ? [x1, st.y + R, 0] : [x1, h, 0] });
    clampArm.visible = st.compare; clampArm.position.y = h + R * 2 + 0.05;
    [[x1, 0], [x2, z2]].forEach(([x, z], i) => {
      const b = balls[i]; b.visible = i === 0 || st.compare; b.scale.setScalar(R * (i ? 1.5 : 1)); b.position.set(x, st.y + R * (i ? 1.5 : 1), z);
      const m = new T.Matrix4(), n = Math.min(80, st.trail.length);
      for (let k = 0; k < n; k++) { const s = R * (i ? 1.5 : 1); m.makeScale(s, s, s); m.setPosition(x, st.trail[k] + s, z); dots[i].setMatrixAt(k, m); }
      dots[i].count = i === 0 || st.compare ? n : 0; dots[i].instanceMatrix.needsUpdate = true;
    });
    r.render(scene, cam);
    return R;
  }
  let last = null, R = 0.07;
  function draw(ctx, W, H, dpr, st) {
    if (!ready || W < 10 || H < 10) return false;
    const k = [W, H, dpr, st.h, st.place, st.phase, st.y.toFixed(4), st.compare, st.trail.length].join('|');
    if (k !== key) { key = k; try { R = render(W, H, dpr, st); } catch (e) { console.warn(e); ready = false; return false; } }
    ctx.drawImage(r.domElement, 0, 0, W, H);
    const pr = (x, y, z = 0) => { const p = new T.Vector3(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
    // 줄자: 지면에서 놓는 높이까지 (같은 카메라로 투영해 눈금이 실제 비율)
    const tx = st.compare ? 2.9 : 1.5, step = st.h > 12 ? 2 : st.h > 3 ? 1 : 0.5;
    const [ax, ay] = pr(tx, 0), [bx, by] = pr(tx, st.h);
    ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.font = '600 13px sans-serif'; ctx.textAlign = 'left';
    const tag = (s, x, y) => { const w = ctx.measureText(s).width; ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillRect(x - 3, y - 12, w + 6, 16); ctx.fillStyle = '#1c2733'; ctx.fillText(s, x, y); };
    const line = (y) => { const [px, py] = pr(tx, y); ctx.strokeStyle = '#4a3b00'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px - 5, py); ctx.lineTo(px + 5, py); ctx.stroke(); return [px, py]; };
    for (let m = 0; m < st.h - step * 0.4; m += step) { const [px, py] = line(m); tag(`${+m.toFixed(1)} m`, px + 10, py + 4); }
    const [hx, hy] = line(st.h); tag(`h = ${st.h.toFixed(1)} m`, hx + 10, hy + 4);
    ctx.strokeStyle = 'rgba(214,69,69,.7)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(...pr(0.35, st.h)); ctx.lineTo(hx, hy); ctx.stroke(); ctx.setLineDash([]);
    // 이름표: 1 kg은 공 왼쪽, 10 kg은 오른쪽 위 (작게 보일 때도 겹치지 않게)
    const [px, py] = pr(0.35, st.y + R, 0); tag('1 kg', px - ctx.measureText('1 kg').width - 14, py + 4);
    if (st.compare) { const [qx, qy] = pr(1.25, st.y + R * 3, -0.4); tag('10 kg', qx + 2, qy - 6); }
    return true;
  }
  window.Fall3D = { draw };
})();

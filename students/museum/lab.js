// 5층 물리 체험실의 기구 모델. 기본 도형(상자·원기둥·구)만 쓴 간단한 모양이고, 가만히 있어도 조금씩 움직인다.
// 좌표: 원점=탁자 윗면 가운데, x=벽을 따라 옆으로, y=위, z=보는 사람 쪽(벽에서 멀어지는 방향). 기구 크기는 대략 가로 1.2 · 깊이 0.7 · 높이 0.9 이내.
export function makeInstrument(T, model) {
  const g = new T.Group(), anims = [];
  const L = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
  const B = c => new T.MeshBasicMaterial({ color: c });
  const box = (w, h, d, m, x = 0, y = 0, z = 0, p = g) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  const cyl = (r, h, m, x = 0, y = 0, z = 0, p = g, seg = 20) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); p.add(o); return o; };
  const sph = (r, m, x = 0, y = 0, z = 0, p = g) => { const o = new T.Mesh(new T.SphereGeometry(r, 20, 14), m); o.position.set(x, y, z); p.add(o); return o; };
  const line = (pts, c, p = g) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts.map(a => new T.Vector3(...a))), new T.LineBasicMaterial({ color: c })); p.add(l); return l; };
  const metal = L(0x9aa5b1), dark = L(0x2b323a), wood = L(0xb88a55), glass = new T.MeshLambertMaterial({ color: 0x9fd8f2, transparent: true, opacity: .22, depthWrite: false });
  const rod = (len, m, p) => { const o = cyl(.012, len, m, 0, -len / 2, 0, p, 8); return o; };

  if (model === 'pendulum' || model === 'dpend') {
    box(.55, .04, .38, dark, 0, .02, 0); cyl(.018, .86, metal, -.2, .45, 0); box(.5, .028, .028, metal, 0, .86, 0).position.x = .03;
    const piv = new T.Group(); piv.position.set(.22, .85, 0); g.add(piv);
    if (model === 'pendulum') {
      rod(.62, L(0xdddddd), piv); sph(.075, L(0xe5484d), 0, -.66, 0, piv); anims.push(t => { piv.rotation.z = .5 * Math.sin(t * 2.4); });
    } else {
      rod(.3, L(0xdddddd), piv); const p2 = new T.Group(); p2.position.y = -.3; piv.add(p2); sph(.03, metal, 0, 0, 0, p2);
      rod(.3, L(0xdddddd), p2); sph(.07, L(0x3fa7d6), 0, -.32, 0, p2);
      anims.push(t => { piv.rotation.z = 1.0 * Math.sin(t * 1.7) + .2 * Math.sin(t * 4.1); p2.rotation.z = 1.5 * Math.sin(t * 2.9 + 1) - .5 * piv.rotation.z; });
    }
  } else if (model === 'incline') {
    const a = .36, len = 1.1;
    const sh = new T.Shape(); sh.moveTo(-.55, 0); sh.lineTo(.55, 0); sh.lineTo(-.55, Math.sin(a) * len); sh.closePath();
    const wedge = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .36, bevelEnabled: false }), L(0xc7a36b)); wedge.position.z = -.18; g.add(wedge);
    const cart = new T.Group(); g.add(cart); box(.2, .06, .14, L(0xe5484d), 0, .06, 0, cart);
    for (const [x, z] of [[-.07, -.08], [.07, -.08], [-.07, .08], [.07, .08]]) { const w = cyl(.03, .02, dark, x, .025, z, cart, 14); w.rotation.x = Math.PI / 2; }
    anims.push(t => { const u = (t % 3.2) / 3.2, e = u * u; const x = -.5 + 1.0 * e, sl = Math.sin(a) * len / 1.1; cart.position.set(x, (.55 - x) * sl + .005, 0); cart.rotation.z = -Math.atan(sl); });
  } else if (model === 'coaster') {
    box(1.2, .03, .5, dark, 0, .015, 0);
    const pts = [[-.55, .72, 0], [-.35, .6, 0], [-.15, .12, 0], [.05, .1, 0], [.25, .46, 0], [.4, .52, 0], [.55, .2, 0]].map(p => new T.Vector3(...p));
    const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5);
    for (const z of [-.05, .05]) { const tr = new T.Mesh(new T.TubeGeometry(curve, 60, .012, 6), L(0xe5a13a)); tr.position.z = z; g.add(tr); }
    for (let i = 0; i <= 6; i++) { const p = curve.getPoint(i / 6); cyl(.012, p.y, metal, p.x, p.y / 2, 0, g, 8); }
    const car = box(.12, .06, .08, L(0xe5484d)); anims.push(t => { const u = ((t * .22) % 1), uu = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); const p = curve.getPoint(uu); car.position.set(p.x, p.y + .05, 0); const q = curve.getTangent(uu); car.rotation.z = Math.atan2(q.y, q.x); });
  } else if (model === 'torsion' || model === 'coulomb') {
    cyl(.3, .04, dark, 0, .02, 0, g, 28); cyl(.24, .55, glass, 0, .32, 0, g, 28);
    cyl(.004, .5, L(0xdddddd), 0, .3, 0, g, 6);
    const arm = new T.Group(); arm.position.y = .33; g.add(arm); box(.34, .012, .012, metal, 0, 0, 0, arm);
    const col = model === 'coulomb' ? [0xe5484d, 0x3fa7d6] : [0x7d8793, 0x7d8793];
    sph(.03, L(col[0]), -.17, 0, 0, arm); sph(.03, L(col[0]), .17, 0, 0, arm);
    const r2 = model === 'coulomb' ? .04 : .075; sph(r2, L(col[1]), -.31, .33, 0); sph(r2, L(col[1]), .31, .33, 0);
    anims.push(t => { arm.rotation.y = .35 * Math.sin(t * .7); });
  } else if (model === 'circuit') {
    box(1.1, .03, .6, L(0x24633b), 0, .015, 0); const wire = L(0xd0d6dc);
    box(.8, .012, .02, wire, 0, .04, -.25); box(.8, .012, .02, wire, 0, .04, .2); box(.02, .012, .45, wire, -.4, .04, -.025); box(.02, .012, .45, wire, .4, .04, -.025);
    box(.1, .09, .18, L(0xe5a13a), -.4, .075, -.025); box(.04, .03, .05, metal, -.4, .13, -.025);
    const res = cyl(.022, .16, L(0xc8a27a), 0, .06, .2, g, 12); res.rotation.z = Math.PI / 2;
    cyl(.03, .05, metal, .4, .05, -.025); const bulb = sph(.07, new T.MeshBasicMaterial({ color: 0xffe08a }), .4, .13, -.025);
    anims.push(t => { bulb.material.color.setHSL(.12, 1, .55 + .15 * Math.sin(t * 5)); });
  } else if (model === 'sound') {
    box(.4, .56, .32, L(0x272d34), -.25, .28, 0); const cone = cyl(.14, .03, L(0x4a5560), -.25, .33, .17, g, 24); cone.rotation.x = Math.PI / 2; const cap = sph(.04, L(0x8a95a1), -.25, .33, .185);
    cyl(.01, .6, metal, .35, .3, 0, g, 8); sph(.04, L(0x3a4350), .35, .62, 0); cyl(.12, .02, dark, .35, .01, 0, g, 14);
    const rings = []; for (let i = 0; i < 3; i++) { const r = new T.Mesh(new T.TorusGeometry(.1, .008, 6, 32), new T.MeshBasicMaterial({ color: 0x7fd3ee, transparent: true })); r.position.set(-.25, .33, .2); g.add(r); rings.push(r); }
    anims.push(t => { rings.forEach((r, i) => { const u = ((t * .6 + i / 3) % 1); r.position.z = .2 + u * .5; r.scale.setScalar(1 + u * 1.2); r.material.opacity = 1 - u; }); cone.position.z = .17 + .004 * Math.sin(t * 30); });
  } else if (model === 'lens') {
    box(1.2, .03, .08, metal, 0, .015, 0); cyl(.03, .08, wood, -.5, .06, 0, g, 12); const flame = sph(.03, new T.MeshBasicMaterial({ color: 0xffd36a }), -.5, .15, 0); flame.scale.y = 1.5;
    cyl(.025, .12, L(0xf1ead8), -.5, .1, 0, g, 12).position.y = .09;
    const lens = sph(.18, new T.MeshLambertMaterial({ color: 0x9fd8f2, transparent: true, opacity: .35 }), 0, .26, 0); lens.scale.x = .18; box(.04, .22, .05, dark, 0, .11, 0);
    box(.03, .3, .3, L(0xf4f4ee), .5, .18, 0);
    line([[-.5, .15, 0], [0, .38, 0], [.5, .1, 0]], 0xffd36a); line([[-.5, .15, 0], [0, .15, 0], [.5, .1, 0]], 0xffb347);
    anims.push(t => { flame.scale.set(1 + .08 * Math.sin(t * 9), 1.5 + .15 * Math.sin(t * 11), 1); });
  } else if (model === 'prism') {
    box(1.1, .03, .45, dark, 0, .015, 0); const pr = new T.Mesh(new T.CylinderGeometry(.16, .16, .3, 3), new T.MeshLambertMaterial({ color: 0xcfeaf6, transparent: true, opacity: .5 })); pr.position.set(0, .18, 0); pr.rotation.y = Math.PI / 6; g.add(pr);
    box(.5, .012, .02, new T.MeshBasicMaterial({ color: 0xffffff }), -.32, .17, 0);
    const cols = [0xff4d4d, 0xff9a3c, 0xffe14d, 0x59d96a, 0x4db8ff, 0x6a6bff, 0xb36bff];
    cols.forEach((c, i) => { const b = box(.55, .01, .016, B(c), 0, .17, 0); b.position.set(.34, .17, (i - 3) * .026); b.rotation.y = -(i - 3) * .04; });
  } else if (model === 'slit') {
    box(1.2, .03, .4, dark, 0, .015, 0); const las = box(.22, .08, .08, L(0x3a4350), -.5, .1, 0); box(.03, .06, .06, B(0xff4d4d), -.38, .1, 0);
    const pl = L(0x20262d); box(.015, .3, .12, pl, 0, .17, -.1); box(.015, .3, .02, pl, 0, .17, 0); box(.015, .3, .12, pl, 0, .17, .1);
    const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 128; i++) { const v = Math.cos((i - 64) / 7) ** 2 * Math.exp(-(((i - 64) / 48) ** 2)); x.fillStyle = `rgb(${Math.round(255 * v)},${Math.round(40 * v)},${Math.round(40 * v)})`; x.fillRect(i, 0, 1, 8); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    const scr = new T.Mesh(new T.PlaneGeometry(.5, .3), new T.MeshBasicMaterial({ map: tx })); scr.position.set(.52, .2, 0); scr.rotation.y = -Math.PI / 2; g.add(scr);
    line([[-.38, .1, 0], [0, .1, 0]], 0xff6b6b); line([[0, .1, -.06], [.5, .08, -.1]], 0xff9a9a); line([[0, .1, .06], [.5, .08, .1]], 0xff9a9a);
  } else { box(.4, .4, .4, wood, 0, .2, 0); }
  return { g, tick: t => { for (const a of anims) a(t); } };
}

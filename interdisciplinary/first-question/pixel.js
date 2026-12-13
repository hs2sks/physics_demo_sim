/* 픽셀아트 공용 도구: 색, 도형, 인물, 창고 장면. 장이 늘어도 함께 쓴다. */
window.PX = (() => {
  const C = { k: '#1c120c', wall: '#4a3524', wall2: '#3f2c1e', beam: '#2a1c12', floor: '#32261c', floor2: '#3b2d20',
    wood: '#8a5a34', woodL: '#a9744a', woodD: '#5c3a22', iron: '#8b857c', ironD: '#57524c', sack: '#c09a5c', sackD: '#8f6e3c',
    grain: '#e2b64c', grainD: '#b88a2c', stone: '#776d62', stoneD: '#524a42', water: '#5fa4c4', glass: '#a8d4e0',
    skin: '#e8b48a', flame: '#ffd36a', flameD: '#e8862c', paper: '#e8dcc0', ink: '#6a5438', night: '#1a2440', green: '#4fc09a', greenD: '#1f4a3e', white: '#f4ecd8' };
  const r = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /* 1px 어두운 윤곽을 두른 사각형 */
  const box = (g, x, y, w, h, c) => { r(g, x - 1, y - 1, w + 2, h + 2, C.k); r(g, x, y, w, h, c); };
  const line = (g, x0, y0, x1, y1, c) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { r(g, x0, y0, 1, 1, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  const disc = (g, cx, cy, rad, c) => { for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad + rad * 0.6 - y * y)); r(g, cx - w, cy + y, w * 2 + 1, 1, c); } };
  const dots = (g, x, y, w, h, c, step = 4) => { for (let j = 0; j < h; j += step / 2) for (let i = (j / (step / 2)) % 2 ? step / 2 : 0; i < w; i += step) r(g, x + i, y + j, 1, 1, c); };

  const PEOPLE = {
    해온: { hair: '#c9c4b8', robe: '#4f6478', robeD: '#35475a', beard: true },
    도윤: { hair: '#2e2018', robe: '#7a4a34', robeD: '#553020', beard: true },
    미르: { hair: '#4a2e1c', robe: '#4f7a5c', robeD: '#35543f', long: true },
    북쪽: { hair: '#5a3a20', robe: '#5a5f86', robeD: '#3c4060', hat: '#8a94b8' },
    남쪽: { hair: '#241a12', robe: '#8a7a34', robeD: '#605422', hat: '#c9a94c' },
    나: { hair: '#3a2414', robe: '#8a4a5a', robeD: '#602f3c' },
    진: { hair: '#1c140e', robe: '#3f6f8a', robeD: '#2a4c60' },
    단비: { hair: '#5a3a20', robe: '#9a8a3a', robeD: '#6c6028', long: true, hat: '#c9a94c' }
  };
  /* 머리: (x,y)는 왼쪽 위, 12×11 */
  function head(g, x, y, p) {
    r(g, x + 1, y - 1, 10, 13, C.k); r(g, x, y + 1, 12, 9, C.k);
    r(g, x + 2, y + 1, 8, 10, C.skin); r(g, x + 1, y + 2, 10, 7, C.skin);
    r(g, x + 2, y, 8, 3, p.hair); r(g, x + 1, y + 1, 2, p.long ? 10 : 5, p.hair); r(g, x + 9, y + 1, 2, p.long ? 10 : 5, p.hair);
    r(g, x + 3, y + 5, 2, 2, C.k); r(g, x + 7, y + 5, 2, 2, C.k);
    if (p.beard) { r(g, x + 2, y + 8, 8, 3, p.hair); r(g, x + 4, y + 11, 4, 2, p.hair); r(g, x + 5, y + 8, 2, 1, C.k); } else r(g, x + 5, y + 8, 2, 1, '#a8624c');
    if (p.hat) { r(g, x - 1, y + 1, 14, 2, p.hat); r(g, x + 2, y - 2, 8, 3, p.hat); }
  }
  /* 서 있는 사람: (x, foot)는 발 가운데. 키 약 40px */
  function person(g, x, foot, who, bob = 0) {
    const p = PEOPLE[who], y = foot - 40 + bob;
    r(g, x - 9, foot - 1, 18, 3, 'rgba(0,0,0,.35)');
    box(g, x - 6, y + 13, 12, 8, p.robe); box(g, x - 8, y + 21, 16, foot - (y + 21) - 3, p.robe);
    r(g, x + 2, y + 14, 4, foot - y - 17, p.robeD); r(g, x - 8, foot - 8, 16, 2, p.robeD);
    r(g, x - 5, foot - 3, 4, 3, C.k); r(g, x + 1, foot - 3, 4, 3, C.k);
    head(g, x - 6, y + 1, p);
  }
  /* 대화창 얼굴 */
  const faces = {};
  function face(who) {
    if (faces[who]) return faces[who];
    const cv = document.createElement('canvas'); cv.width = cv.height = 18; const g = cv.getContext('2d');
    r(g, 0, 0, 18, 18, C.beam);
    if (PEOPLE[who]) { r(g, 3, 14, 12, 4, PEOPLE[who].robe); head(g, 3, 2, PEOPLE[who]); }
    else if (who === '메아리') { box(g, 2, 3, 14, 11, C.ironD); r(g, 4, 5, 10, 7, C.greenD); [8, 6, 10, 5, 9, 7, 8].forEach((y, i) => r(g, 5 + i, y, 1, 1, C.green)); r(g, 6, 15, 6, 2, C.iron); }
    else if (who === '서린의일지') { box(g, 3, 3, 12, 13, C.woodD); r(g, 5, 4, 9, 11, C.paper); [6, 8, 10, 12].forEach(y => r(g, 6, y, 7, 1, C.ink)); r(g, 3, 3, 2, 13, C.wood); }
    else if (who === '해설') { box(g, 7, 8, 4, 8, C.paper); r(g, 8, 6, 2, 2, C.k); disc(g, 9, 4, 2, C.flameD); r(g, 8, 2, 2, 3, C.flame); r(g, 4, 16, 10, 1, C.iron); }
    else return '';
    return (faces[who] = `<img class="face" alt="" src="${cv.toDataURL()}">`);
  }

  /* ----- 창고 ----- */
  const FLOOR = 96;
  function room(g, ox, oy, W, H) {
    const fy = oy + FLOOR;
    r(g, 0, 0, W, fy, C.wall);
    for (let x = ox % 16 - 16; x < W; x += 16) { r(g, x, 0, 1, fy, C.wall2); r(g, x + 7, (x * 7 & 63) + 8, 2, 1, C.beam); }
    r(g, 0, oy + 10, W, 6, C.beam); r(g, 0, oy + 16, W, 1, C.k);
    r(g, 0, fy, W, H - fy, C.floor); r(g, 0, fy, W, 2, C.k);
    for (let y = fy + 10; y < H; y += 10) r(g, 0, y, W, 1, C.floor2);
    dots(g, 0, fy + 3, W, H - fy - 3, C.floor2, 8);
  }
  function lantern(g, x, y, t) {
    const f = Math.floor(t / 160 + x) % 3;
    g.fillStyle = 'rgba(255,190,90,.07)'; [18 + f, 12, 7].forEach(rad => { for (let j = -rad; j <= rad; j++) { const w = Math.floor(Math.sqrt(rad * rad - j * j)); g.fillRect(x - w, y + 4 + j, w * 2 + 1, 1); } });
    r(g, x, y - 8, 1, 6, C.k); box(g, x - 3, y, 7, 8, C.flameD); r(g, x - 1, y + 2 - (f === 1), 3, 4 + (f === 1), C.flame); r(g, x - 4, y - 2, 9, 2, C.ironD); r(g, x - 4, y + 8, 9, 2, C.ironD);
  }
  function sack(g, x, foot, s = 1) {
    const w = Math.round(18 * s), h = Math.round(20 * s);
    box(g, x - w / 2 + 2, foot - h, w - 4, 3, C.sack); box(g, x - w / 2, foot - h + 4, w, h - 4, C.sack);
    r(g, x + w / 2 - 5 * s, foot - h + 4, 5 * s, h - 4, C.sackD); r(g, x - 3, foot - h - 4, 6, 4, C.sackD); r(g, x - 4, foot - h - 1, 8, 2, C.k);
  }
  function chest(g, x, y, open) { box(g, x, y + 5, 20, 11, C.wood); box(g, x, y, 20, 4, C.woodL); r(g, x + 3, y, 2, 16, C.ironD); r(g, x + 15, y, 2, 16, C.ironD); box(g, x + 8, y + 5, 4, 5, open ? C.green : C.flame); r(g, x + 9, y + 7, 2, 2, C.k); }
  const shelf = (g, x, y, w) => { box(g, x, y, w, 3, C.woodD); r(g, x + 2, y + 3, 2, 4, C.beam); r(g, x + w - 4, y + 3, 2, 4, C.beam); };

  /* 장면. s = { t, ox, oy, end, solved(id), still } 좌표는 192×128 */
  const SCENES = {
    door(g, s) {
      const X = s.ox, Y = s.oy;
      box(g, X + 76, Y + 38, 40, 58, C.woodD);
      if (s.end) { r(g, X + 78, Y + 40, 36, 56, C.night); [[84, 46], [100, 52], [108, 44], [92, 62]].forEach(p => r(g, X + p[0], Y + p[1], 1, 1, C.white)); for (let i = 0; i < 36; i += 2) r(g, X + 78 + i, Y + 82 - Math.abs(18 - i) / 2, 2, 14 + Math.abs(18 - i) / 2, C.k); r(g, X + 110, Y + 40, 6, 56, C.wood); }
      else { r(g, X + 78, Y + 40, 36, 56, C.wood); [87, 96, 105].forEach(x => r(g, X + x, Y + 40, 1, 56, C.woodD)); [46, 66, 86].forEach(y => { r(g, X + 78, Y + y, 36, 3, C.ironD); r(g, X + 80, Y + y + 1, 1, 1, C.iron); r(g, X + 111, Y + y + 1, 1, 1, C.iron); }); box(g, X + 105, Y + 70, 4, 4, C.iron); }
      box(g, X + 28, Y + 46, 30, 24, C.ironD); r(g, X + 31, Y + 49, 24, 15, C.greenD);
      for (let i = 0; i < 22; i++) r(g, X + 32 + i, Y + 56 + Math.round(Math.sin(i * 1.3 + (s.still ? 0 : s.t / 260)) * (i % 5)), 1, 1, C.green);
      r(g, X + 33, Y + 66, 2, 2, Math.floor(s.t / 500) % 2 ? C.flame : C.woodD); r(g, X + 38, Y + 66, 2, 2, C.iron);
      lantern(g, X + 18, Y + 30, s.t); lantern(g, X + 172, Y + 30, s.t);
      sack(g, X + 14, Y + 112); sack(g, X + 30, Y + 108, 0.9); sack(g, X + 178, Y + 108);
      for (let i = 0; i < 28; i++) r(g, X + 46 + (i * 37) % 62, Y + 104 + (i * 13) % 18, 2, 1, i % 3 ? C.grainD : C.grain);
      person(g, X + 138, Y + 112, '해온', s.still ? 0 : Math.floor(s.t / 900) % 2);
    },
    scale(g, s) {
      const X = s.ox, Y = s.oy;
      lantern(g, X + 96, Y + 24, s.t);
      shelf(g, X + 14, Y + 58, 30); box(g, X + 20, Y + 44, 18, 13, C.woodD); r(g, X + 23, Y + 45, 14, 11, C.paper); [48, 51, 54].forEach(y => r(g, X + 25, Y + y, 9, 1, C.ink));
      shelf(g, X + 146, Y + 58, 30); chest(g, X + 151, Y + 41, s.solved('lock2'));
      [[42, 90], [146, 90]].forEach(p => box(g, X + p[0], Y + p[1], 5, 22, C.woodD)); box(g, X + 34, Y + 88, 126, 5, C.woodL);
      // 양팔저울
      box(g, X + 103, Y + 56, 3, 32, C.ironD); box(g, X + 97, Y + 85, 15, 3, C.ironD); r(g, X + 86, Y + 57, 37, 2, C.iron); r(g, X + 103, Y + 53, 3, 4, C.flame);
      [86, 122].forEach(x => { line(g, X + x, Y + 58, X + x - 7, Y + 72, C.iron); line(g, X + x, Y + 58, X + x + 7, Y + 72, C.iron); r(g, X + x - 8, Y + 72, 17, 2, C.ironD); });
      // ‘통’(12 L) · 양동이(10 L) · 1 L 병
      box(g, X + 40, Y + 66, 20, 22, C.wood); r(g, X + 54, Y + 66, 6, 22, C.woodD); r(g, X + 40, Y + 70, 20, 2, C.ironD); r(g, X + 40, Y + 82, 20, 2, C.ironD);
      box(g, X + 66, Y + 67, 18, 21, C.iron); r(g, X + 78, Y + 67, 6, 21, C.ironD); r(g, X + 67, Y + 67, 16, 4, C.grain); line(g, X + 66, Y + 67, X + 75, Y + 61, C.iron); line(g, X + 75, Y + 61, X + 84, Y + 67, C.iron);
      box(g, X + 138, Y + 80, 6, 8, C.glass); r(g, X + 139, Y + 83, 4, 5, C.water); box(g, X + 140, Y + 77, 2, 3, C.glass);
      sack(g, X + 172, Y + 122, 1.1); sack(g, X + 157, Y + 116, 0.9); sack(g, X + 176, Y + 102, 0.8);
    },
    silo(g, s) {
      const X = s.ox, Y = s.oy; // 1 m = 24px: 지름 3.0 m = 72, 곡식 높이 2.0 m = 48
      lantern(g, X + 46, Y + 24, s.t);
      box(g, X + 58, Y + 38, 72, 72, C.iron); r(g, X + 58, Y + 38, 8, 72, C.ironD); r(g, X + 122, Y + 38, 8, 72, C.ironD);
      r(g, X + 66, Y + 40, 56, 68, C.beam); r(g, X + 58, Y + 62, 72, 48, C.grain); r(g, X + 122, Y + 62, 8, 48, C.grainD); dots(g, X + 60, Y + 64, 62, 44, C.grainD, 6); r(g, X + 58, Y + 61, 72, 1, C.white);
      [38, 74, 108].forEach(y => r(g, X + 58, Y + y, 72, 2, C.ironD)); r(g, X + 58, Y + 108, 72, 2, C.k);
      chest(g, X + 84, Y + 22, s.solved('lock4'));
      box(g, X + 14, Y + 40, 28, 22, C.woodD); r(g, X + 17, Y + 43, 22, 16, C.paper); [2, 4, 7, 11].forEach((w, i) => box(g, X + 20 + [0, 4, 9, 7][i], Y + 46 + i * 3, w, 1, C.ink));
      r(g, X + 156, Y + 48, 2, 3, C.iron); box(g, X + 151, Y + 52, 12, 12, C.flame); disc(g, X + 157, Y + 58, 3, C.woodD); r(g, X + 162, Y + 62, 2, 10, C.paper);
      box(g, X + 154, Y + 82, 18, 20, C.woodL); r(g, X + 157, Y + 85, 12, 14, C.paper); [88, 91, 94].forEach(y => r(g, X + 159, Y + y, 8, 1, C.ink)); r(g, X + 160, Y + 80, 6, 3, C.iron);
      for (let i = 0; i < 14; i++) r(g, X + 60 + (i * 29) % 80, Y + 112 + (i * 7) % 8, 2, 1, C.grainD);
    },
    pillar(g, s) {
      const X = s.ox, Y = s.oy; // 1 m = 48px
      lantern(g, X + 30, Y + 30, s.t); sack(g, X + 26, Y + 112); sack(g, X + 46, Y + 106, 0.8);
      box(g, X + 124, Y + 20, 12, 92, C.stone); r(g, X + 131, Y + 20, 5, 92, C.stoneD); [40, 66, 90].forEach(y => r(g, X + 124, Y + y, 12, 1, C.stoneD)); box(g, X + 88, Y + 20, 36, 5, C.stone); box(g, X + 118, Y + 110, 24, 6, C.stoneD);
      const th = s.still ? 0.2 : 0.28 * Math.sin(s.t / 1000 * Math.sqrt(9.8)), bx = X + 96 + Math.sin(th) * 48, by = Y + 25 + Math.cos(th) * 48;
      line(g, X + 96, Y + 25, bx, by, C.paper); disc(g, Math.round(bx), Math.round(by), 6, C.k); disc(g, Math.round(bx), Math.round(by), 5, C.stone); r(g, bx - 3, by - 3, 2, 2, C.paper);
      box(g, X + 64, Y + 25, 3, 48, C.woodL); for (let i = 0; i <= 48; i += 12) r(g, X + 64, Y + 25 + Math.min(i, 47), 3, 1, C.k);
      chest(g, X + 140, Y + 56, s.solved('lock5'));
    }
  };
  return { C, r, box, line, disc, dots, face, person, room, lantern, sack, SCENES };
})();

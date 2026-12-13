/* 큰 얼굴 초상(72×80 픽셀). 모두 직접 그린 인물. mood: '' | angry | worry | smile */
window.Portrait = (() => {
  const P = {
    해온: { name: '해온', role: '노 기록관', skin: ['#e6b48c', '#c48e66', '#f4cba6'], hair: ['#d8d4c8', '#a8a498', '#f4f1e8'], robe: ['#4f6478', '#35475a', '#6d849a'], style: 'bald', beard: 'long', old: true, bg: '#2c3440' },
    도윤: { name: '도윤', role: '마을 대표', skin: ['#d49a70', '#ab744e', '#e6b48c'], hair: ['#2e2018', '#180f0a', '#4a3424'], robe: ['#7a4a34', '#553020', '#9a6444'], style: 'short', beard: 'short', bg: '#3a2a22' },
    미르: { name: '미르', role: '치료사', skin: ['#eec0a0', '#cc9676', '#fad6bc'], hair: ['#4a2e1c', '#2c1a10', '#6e482c'], robe: ['#4f7a5c', '#35543f', '#6f9c7a'], style: 'long', band: '#e8dcc0', bg: '#22382c' },
    북쪽: { name: '북쪽 사람', role: '북쪽 마을', skin: ['#dca47a', '#b47c54', '#ecbe96'], hair: ['#5a3a20', '#382212', '#7a5432'], robe: ['#5a5f86', '#3c4060', '#7a80a8'], style: 'short', hat: ['#8a94b8', '#5f688c'], beard: 'stubble', bg: '#262a40' },
    남쪽: { name: '남쪽 사람', role: '남쪽 마을', skin: ['#c98a60', '#a06a44', '#dca47a'], hair: ['#241a12', '#100a06', '#3a2a1c'], robe: ['#8a7a34', '#605422', '#b09e4c'], style: 'short', straw: true, bg: '#3a3420' },
    나: { name: '마루', role: '기록 견습생', skin: ['#eabc94', '#c6946c', '#f8d2b0'], hair: ['#3a2414', '#22140a', '#5c3c22'], robe: ['#8a4a5a', '#602f3c', '#a86878'], style: 'mid', young: true, bg: '#33222a' },
    진: { name: '진', role: '기술자', skin: ['#d8a070', '#b07a50', '#eab890'], hair: ['#1c140e', '#0c0806', '#34261a'], robe: ['#3f6f8a', '#2a4c60', '#5c8ca8'], style: 'short', young: true, band: '#c9842b', bg: '#1f3038' },
    단비: { name: '단비', role: '농부', skin: ['#d0946a', '#a86e48', '#e2ac84'], hair: ['#5a3a20', '#382212', '#7a5432'], robe: ['#9a8a3a', '#6c6028', '#bcaa54'], style: 'long', straw: true, bg: '#343820' },
    서린: { name: '서린', role: '20년 전 견습생 · 일지', skin: ['#d8c4a0', '#b09a76', '#e8d8b8'], hair: ['#7a6444', '#54422a', '#9a8460'], robe: ['#a08a64', '#7a6648', '#c0aa84'], style: 'long', young: true, bg: '#4a3c28' },
    메아리: { name: '메아리', role: '옛 기록을 외우는 기계', machine: true, bg: '#14241f' }
  };
  const W = 72, H = 80, K = '#1c120c', cache = {};
  function draw(who, mood = '') {
    const p = P[who], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const oval = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + ry * 0.5)))); r(cx - w, cy + y, w * 2, 1, c); } };
    r(0, 0, W, H, p.bg);
    for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 * 2; x < W; x += 4) r(x, y, 1, 1, 'rgba(255,255,255,.07)');
    if (p.machine) {
      r(8, 14, 56, 50, K); r(10, 16, 52, 46, '#57524c'); r(12, 18, 48, 2, '#8b857c'); r(15, 22, 42, 30, K); r(17, 24, 38, 26, '#1f4a3e');
      const eye = mood === 'angry' ? '#e8862c' : '#4fc09a';
      r(23, 31, 7, mood === 'smile' ? 3 : 7, eye); r(42, 31, 7, mood === 'smile' ? 3 : 7, eye);
      for (let i = 0; i < 20; i++) r(26 + i, 44 + (mood === 'worry' ? (i % 4 < 2 ? 0 : 1) : Math.round(Math.sin(i * 0.9) * 2)), 1, 1, eye);
      for (let y = 25; y < 50; y += 3) r(17, y, 38, 1, 'rgba(0,0,0,.18)');
      r(18, 55, 4, 4, '#e8862c'); r(26, 55, 4, 4, '#4fc09a'); r(42, 55, 16, 4, K); r(28, 64, 16, 8, '#57524c'); r(18, 72, 36, 6, '#8b857c');
      return cv;
    }
    const [s, sd, sl] = p.skin, [h, hd, hl] = p.hair, [c, cd, cl] = p.robe;
    // 뒤로 흐르는 긴 머리
    if (p.style === 'long') { oval(36, 36, 25, 27, K); oval(36, 36, 24, 26, hd); r(12, 36, 12, 30, hd); r(48, 36, 12, 30, hd); r(14, 36, 4, 28, h); r(54, 36, 4, 28, h); }
    // 어깨와 옷
    oval(36, 82, 33, 20, K); oval(36, 83, 32, 19, c); oval(20, 80, 10, 14, cl); oval(54, 82, 8, 13, cd);
    r(29, 56, 14, 12, K); r(30, 56, 12, 11, sd); // 목
    for (let i = 0; i < 9; i++) { r(27 + i, 63 + i, 2, 2, cl); r(43 - i, 63 + i, 2, 2, cd); }
    // 얼굴
    oval(36, 37, 19, 23, K); oval(36, 37, 18, 22, s); oval(31, 32, 10, 12, sl); oval(36, 38, 16, 19, s);
    r(50, 30, 4, 20, sd); r(48, 50, 4, 6, sd);
    oval(17, 40, 3, 5, K); oval(17, 40, 2, 4, s); oval(55, 40, 3, 5, K); oval(55, 40, 2, 4, sd);
    // 머리
    if (p.style === 'bald') { r(17, 28, 5, 18, K); r(18, 28, 4, 17, h); r(50, 28, 5, 18, K); r(50, 28, 4, 17, hd); oval(29, 20, 5, 2, sl); }
    else { oval(36, 21, 20, 10, K); oval(36, 21, 19, 9, h); r(17, 21, 5, p.style === 'short' ? 12 : 20, h); r(50, 21, 5, p.style === 'short' ? 12 : 20, hd); r(24, 15, 14, 3, hl); for (let x = 22; x < 50; x += 7) r(x, 27, 5, 3, h); if (p.style === 'mid') { r(20, 26, 12, 6, h); r(17, 34, 4, 12, h); r(51, 34, 4, 12, hd); } }
    if (p.band) { r(18, 24, 36, 4, K); r(18, 25, 36, 2, p.band); }
    if (p.hat) { r(12, 20, 48, 7, K); r(13, 21, 46, 5, p.hat[0]); oval(36, 15, 17, 9, K); oval(36, 15, 16, 8, p.hat[0]); r(20, 18, 33, 3, p.hat[1]); }
    if (p.straw) { for (let i = 0; i < 16; i++) r(36 - 4 - i * 1.8, 8 + i, 8 + i * 3.6, 1, i % 4 === 3 ? '#a8862c' : '#d9b44c'); r(7, 24, 58, 2, K); r(8, 23, 56, 1, '#e8cc6c'); }
    // 눈썹·눈
    const by = 33;
    for (let i = 0; i < 10; i++) {
      const tilt = mood === 'angry' ? Math.round(i / 3) - 1 : mood === 'worry' ? 1 - Math.round(i / 3) : 0;
      r(23 + i, by + tilt, 1, p.old ? 3 : 2, p.old ? h : hd); r(48 - i, by + tilt, 1, p.old ? 3 : 2, p.old ? h : hd);
    }
    for (const ex of [24, 40]) {
      if (mood === 'smile') { r(ex + 1, 40, 6, 1, K); r(ex, 41, 1, 1, K); r(ex + 7, 41, 1, 1, K); }
      else { r(ex, 38, 8, 1, K); r(ex + 1, 39, 6, mood === 'angry' || p.old ? 3 : 4, '#f4ecd8'); r(ex + 3, 39, 3, mood === 'angry' || p.old ? 3 : 4, K); r(ex + 3, 39, 1, 1, '#ffffff'); r(ex + 1, mood === 'angry' || p.old ? 42 : 43, 6, 1, sd); }
    }
    if (p.young) { r(22, 46, 5, 2, '#e89a84'); r(45, 46, 5, 2, '#e89a84'); }
    if (p.old) { r(25, 27, 22, 1, sd); r(28, 30, 16, 1, sd); r(20, 40, 3, 1, sd); r(49, 40, 3, 1, sd); r(27, 45, 4, 1, sd); r(41, 45, 4, 1, sd); }
    // 코·입
    r(36, 40, 2, 8, sd); r(33, 48, 6, 2, sd); r(33, 47, 2, 1, sl);
    const mouth = () => { if (mood === 'angry') { r(30, 52, 12, 5, K); r(31, 53, 10, 1, '#f4ecd8'); r(32, 55, 8, 1, '#a8483c'); } else if (mood === 'smile') { r(30, 52, 1, 1, K); r(41, 52, 1, 1, K); r(31, 53, 10, 2, '#8a3a30'); r(32, 53, 8, 1, '#f4ecd8'); } else if (mood === 'worry') { r(32, 54, 8, 1, '#8a4a38'); r(31, 55, 1, 1, '#8a4a38'); r(40, 55, 1, 1, '#8a4a38'); } else { r(31, 53, 10, 1, '#8a4a38'); r(33, 54, 6, 1, sd); } };
    if (p.beard === 'long') { oval(36, 58, 14, 10, K); oval(36, 58, 13, 9, h); r(28, 62, 16, 12, h); r(30, 74, 12, 3, hd); r(33, 77, 6, 2, hd); r(31, 60, 2, 12, hl); r(40, 60, 2, 12, hd); r(27, 50, 8, 4, h); r(37, 50, 8, 4, h); }
    if (p.beard === 'short') { oval(36, 56, 12, 6, hd); r(28, 49, 16, 3, hd); r(19, 44, 4, 10, hd); r(49, 44, 4, 10, hd); r(31, 51, 10, 6, s); }
    if (p.beard === 'stubble') for (let y = 50; y < 60; y += 2) for (let x = 27 + (y % 4) / 2; x < 46; x += 3) r(x, y, 1, 1, hd);
    mouth();
    if (who === '서린') { r(0, 0, W, H, 'rgba(120,96,56,.22)'); }
    return cv;
  }
  const url = (who, mood = '') => cache[who + mood] || (cache[who + mood] = draw(who, mood).toDataURL());
  return { P, url, W, H };
})();

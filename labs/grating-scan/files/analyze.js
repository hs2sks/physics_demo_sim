// analyze.py 와 같은 계산(브라우저용). data = [[각도, 값], ...]
(function (root) {
  function read(text) {
    const d = [];
    text.split(/\r?\n/).forEach(line => {
      const p = line.replace(/^.*->/, "").trim().split(/[,\t]/);   // 아두이노 타임스탬프 제거
      if (p.length === 2 && p[0].trim() !== "" && p[1].trim() !== "" && isFinite(+p[0]) && isFinite(+p[1])) d.push([+p[0], +p[1]]);
    });
    return d;
  }
  function peaks(data, frac = 0.08) {
    const values = data.map(p => p[1]).sort((a, b) => a - b);
    const low = values.slice(0, Math.max(3, values.length >> 1));
    const bg = low[low.length >> 1];
    const noise = low.map(v => Math.abs(v - bg)).sort((a, b) => a - b)[low.length >> 1];
    let z0 = 0, best = -Infinity;
    data.forEach(([a, v]) => { if (Math.abs(a) <= 8 && (v > best || (v === best && a > z0))) { best = v; z0 = a; } });
    const out8 = data.filter(p => Math.abs(p[0] - z0) > 8).map(p => p[1]);
    const outer = out8.length ? out8.reduce((m, v) => Math.max(m, v)) : values[values.length - 1];
    const th = bg + Math.max(8 * noise, 2, frac * (outer - bg));
    const groups = []; let cur = [], gap = 0;
    data.forEach(([a, v]) => {
      if (v > th) { cur.push([a, v]); gap = 0; }
      else if (cur.length) { if (++gap > 2) { groups.push(cur); cur = []; } }
    });
    if (cur.length) groups.push(cur);
    return { bg, list: groups.filter(g => g.length >= 3).map(g => {
      const top = g.reduce((m, p) => Math.max(m, p[1]), -Infinity);
      let w = 0, s = 0;
      g.forEach(([a, v]) => { const h = v - bg; if (h >= 0.3 * (top - bg)) { w += h; s += a * h; } });
      const half = g.filter(p => p[1] - bg >= 0.5 * (top - bg));
      return { c: s / w, top, width: Math.abs(half[half.length - 1][0] - half[0][0]) };
    }) };
  }
  function analyze(data, linesPerMm) {
    const d = 1e6 / linesPerMm, p = peaks(data);
    const zero = p.list.filter(q => Math.abs(q.c) <= 8).sort((a, b) => b.top - a.top || Math.abs(a.c) - Math.abs(b.c))[0];
    if (!zero) return { error: "0차 피크가 없습니다. 팔을 정면에 맞추고 다시 스캔하세요.", bg: p.bg };
    const left = p.list.filter(q => q.c < zero.c - 4).sort((a, b) => b.c - a.c);
    const right = p.list.filter(q => q.c > zero.c + 4).sort((a, b) => a.c - b.c);
    const rows = [];
    for (let i = 0; i < Math.min(left.length, right.length); i++) {
      if (Math.abs((right[i].c + left[i].c) / 2 - zero.c) > 3)
        return { error: "좌우 비대칭이 3°를 넘습니다. 빠진 피크가 있는지 확인하세요.", bg: p.bg };
      const theta = (right[i].c - left[i].c) / 2;
      rows.push({ m: i + 1, theta, lambda: d * Math.sin(theta * Math.PI / 180) / (i + 1), skew: (right[i].c + left[i].c) / 2 - zero.c, width: (right[i].width + left[i].width) / 2 });
    }
    return { zero: zero.c, rows, bg: p.bg };
  }
  const api = { read, peaks, analyze };
  if (typeof module !== "undefined") module.exports = api; else root.Scan = api;
})(this);

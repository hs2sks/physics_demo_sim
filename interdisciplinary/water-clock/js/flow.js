const $ = (s) => document.querySelector(s);
// 물 흐름 실험(그냥 흘리기 vs 일정 수위)과 측정(실제 입력·가상 측정)
export function flowTab() {
  const G = 981;                            // cm/s²
  const D = () => +$("#tankd").value;       // 통 지름 cm
  const v = () => ({ d: +$("#hole").value / 10, h0: +$("#h0").value, cd: 0.6 });
  const kOf = (d, cd) => cd * (d / D()) ** 2 * Math.sqrt(G / 2);          // √h = √h0 − k t
  const hAt = (t, { d, h0, cd }) => Math.max(0, Math.sqrt(h0) - kOf(d, cd) * t) ** 2;
  const tEnd = (p) => Math.sqrt(p.h0) / kOf(p.d, p.cd);
  let t = 0, playing = false, raf = 0, last = 0, virt = [];
  let real = [];
  try {
    const saved = JSON.parse(localStorage.getItem("waterclock-real") || "[]");
    if (Array.isArray(saved)) real = saved.slice(0, 8);
  } catch { /* 저장소를 사용할 수 없으면 메모리에서만 측정한다. */ }
  const fit = (rows) => { if (rows.length < 3) return null; const xs = rows.map((r) => r[0]), ys = rows.map((r) => Math.sqrt(r[1])), n = xs.length;
    const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0); if (!sxx || !Number.isFinite(sxx)) return null;
    const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx;
    if (!Number.isFinite(slope / kOf(v().d, 1))) return null;
    return { slope, b: my - slope * mx, cd: -slope / kOf(v().d, 1) }; };

  function tanks() {
    const c = $("#tanks"), x = c.getContext("2d"), p = v(), T = tEnd(p);
    x.clearRect(0, 0, c.width, c.height); x.font = "15px system-ui"; x.textAlign = "center";
    const h = hAt(t, p), k = kOf(p.d, p.cd), area = Math.PI * D() ** 2 / 4, q0 = 2 * k * Math.sqrt(p.h0) * area;
    const draw = (ox, level, title, out, note) => {
      const top = 40, H = 180, y = top + H - level / 30 * H;
      x.fillStyle = "#93c5fd"; x.fillRect(ox, y, 90, top + H - y);
      x.strokeStyle = "#334155"; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, top); x.lineTo(ox, top + H); x.lineTo(ox + 90, top + H); x.lineTo(ox + 90, top); x.stroke();
      if (out) { x.strokeStyle = "#3b82f6"; x.lineWidth = 1 + out * 1.5; x.beginPath(); x.moveTo(ox + 90, top + H - 4); x.quadraticCurveTo(ox + 90 + 30 * out, top + H, ox + 90 + 34 * out, top + H + 40); x.stroke(); }
      x.fillStyle = "#111"; x.fillText(title, ox + 45, 24); x.fillText(note, ox + 45, top + H + 62);
    };
    draw(50, h, "그냥 흘리기", h > 0 ? Math.sqrt(h / p.h0) : 0, `수위 ${h.toFixed(1)} cm`);
    draw(300, p.h0, "일정 수위(넘침)", 1, `받은 물 ${Math.round(q0 * t)} mL`);
    // 위에서 보충하고 넘친다
    x.strokeStyle = "#3b82f6"; x.lineWidth = 3; x.beginPath(); x.moveTo(345, 30); x.lineTo(345, 40 + 180 - p.h0 / 30 * 180); x.moveTo(300, 40 + 180 - p.h0 / 30 * 180); x.quadraticCurveTo(280, 40 + 185 - p.h0 / 30 * 180, 276, 220); x.stroke();
    $("#flowinfo").textContent = `t = ${t.toFixed(0)} s / 다 비는 데 ${T.toFixed(0)} s · 처음 유량 ${q0.toFixed(2)} mL/s · 지금 유량 ${(2 * k * Math.sqrt(h) * area).toFixed(2)} mL/s`;
  }
  function graph(id, ylab, f, ymax, series) {
    const c = $(id), x = c.getContext("2d"), p = v(), late = Math.max(0, ...series[1][0].map((r) => r[0])), T = Math.max(tEnd(p), late), L = 66, B = c.height - 30, W = c.width - L - 10, H = B - 10;
    const X = (s) => L + s / T * W, Y = (y) => B - y / ymax * H;
    x.clearRect(0, 0, c.width, c.height); x.font = "13px system-ui"; x.strokeStyle = "#94a3b8"; x.lineWidth = 1; x.fillStyle = "#111";
    x.strokeRect(L, 10, W, H); x.textAlign = "right"; x.fillText(ylab, L - 4, 22); x.fillText(+ymax.toFixed(2), L - 4, 38); x.fillText("0", L - 4, B); x.fillText(`t (s) ${T.toFixed(0)}`, L + W, B + 20);
    x.strokeStyle = "#334155"; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 100; i++) { const s = T * (i / 100), y = Y(f(hAt(s, p))); i ? x.lineTo(X(s), y) : x.moveTo(X(s), y); } x.stroke();
    for (const [rows, color] of series) { x.fillStyle = color; for (const [s, h] of rows) { x.beginPath(); x.arc(X(s), Y(f(h)), 4, 0, 7); x.fill(); } }
    x.strokeStyle = "#dc2626"; x.beginPath(); x.moveTo(X(t), 10); x.lineTo(X(t), B); x.stroke();
  }
  function paint() {
    const p = v(); $("#holev").textContent = (p.d * 10).toFixed(1); $("#tankdv").textContent = D(); $("#h0v").textContent = p.h0;
    tanks();
    const rows = real.filter((r) => Array.isArray(r) && r.length === 2 && r.every((x) => Number.isFinite(x) && x >= 0));
    const height = Math.max(30, ...rows.map((r) => r[1]), ...virt.map((r) => r[1]));
    for (const [id, lab, f, max] of [["#gh", "h (cm)", (h) => h, height], ["#gr", "√h (√cm)", Math.sqrt, Math.sqrt(height)]]) graph(id, lab, f, max, [[virt, "#2563eb"], [rows, "#ea580c"]]);
    const say = (name, r) => { const m = fit(r); return m ? `${name}: 기울기 ${m.slope.toFixed(5)} √cm/s → Cd ≈ ${m.cd.toFixed(2)}` : `${name}: ${r.length < 3 ? "점이 3개 이상 필요" : "시간의 차이와 입력 범위를 확인하세요"}`; };
    $("#fit").textContent = `${say("실제(주황)", rows)} · ${say("가상(파랑)", virt)}`;
  }
  const setPlay = (on) => { playing = on; $("#flowplay").textContent = on ? "⏸ 멈춤" : "▶ 흘리기"; };
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (playing) { const T = tEnd(v()); t = Math.min(T, t + dt * T / 12); if (t >= T) setPlay(false); paint(); } raf = requestAnimationFrame(loop); };
  $("#flowplay").onclick = () => { if (!playing && t >= tEnd(v())) t = 0; setPlay(!playing); };
  $("#flowreset").onclick = () => { setPlay(false); t = 0; paint(); };
  $("#hole").oninput = $("#h0").oninput = $("#tankd").oninput = () => { t = 0; virt = []; $("#virtrows").textContent = ""; paint(); };
  $("#virtual").onclick = () => { const p = { ...v(), cd: 0.55 + Math.random() * 0.12 }, T = tEnd(p);
    virt = Array.from({ length: 8 }, (_, i) => { const s = Math.round(T * i / 9); return [s, Math.max(0, Math.round((hAt(s, p) + (Math.random() - 0.5) * 0.4) * 10) / 10)]; });
    $("#virtrows").textContent = "가상 측정 (t s, h cm): " + virt.map((r) => `(${r[0]}, ${r[1]})`).join(" "); paint(); };
  const body = $("#realbody");
  for (let i = 0; i < 8; i++) { const tr = document.createElement("tr");
    for (const j of [0, 1]) { const td = document.createElement("td"), inp = document.createElement("input"); inp.type = "number"; inp.min = 0; inp.step = "any"; inp.setAttribute("aria-label", `${i + 1}번 ${j ? "높이 cm" : "시간 s"}`);
      inp.value = real[i]?.[j] ?? ""; inp.oninput = () => { const [a, b] = tr.querySelectorAll("input"); real[i] = a.value === "" || b.value === "" ? null : [+a.value, +b.value]; for (let k = 0; k < 8; k++) real[k] ??= [-1, -1]; try { localStorage.setItem("waterclock-real", JSON.stringify(real)); } catch { /* 저장 불가 */ } paint(); };
      if (inp.value === "-1") inp.value = ""; td.append(inp); tr.append(td); }
    body.append(tr); }
  $("#clear").onclick = () => { real.length = 0; try { localStorage.removeItem("waterclock-real"); } catch { /* 저장 불가 */ } body.querySelectorAll("input").forEach((e) => e.value = ""); paint(); };
  paint();
  window.__flow = { tEnd: () => tEnd(v()), hAt: (s) => hAt(s, v()), fit, k: (d, cd) => kOf(d, cd) };
  return { start: () => raf = requestAnimationFrame(loop), stop: () => { setPlay(false); cancelAnimationFrame(raf); } };
}

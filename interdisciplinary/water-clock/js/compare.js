const $ = (s) => document.querySelector(s);
// 같은 시간 동안 두 시계: 흐름 → 측정 → 신호. 위는 장치 모식, 아래는 '계단'과 '직선'
export function compareTab() {
  const END = 24, P = 4;
  let t = 0, playing = false, raf = 0, last = 0;
  const notch = (s) => Math.floor(s / P) + Math.min(1, Math.max(0, (s % P / P - 0.7) / 0.15));   // suun.js 와 같은 시간표
  const marks = [8, 16, 24];
  function paint() {
    const c = $("#cmp"), x = c.getContext("2d"), n = notch(t), u = t % P / P;
    x.clearRect(0, 0, c.width, c.height); x.font = "14px system-ui"; x.textAlign = "center"; x.fillStyle = "#111";
    x.fillText("수운의상대 — 끊어서 센다", 180, 20); x.fillText("자격루 — 쌓아서 잰다", 540, 20);
    // 바퀴
    x.strokeStyle = "#8b5a2b"; x.lineWidth = 5; x.beginPath(); x.arc(180, 140, 80, 0, 7); x.stroke();
    for (let k = 0; k < 12; k++) { const a = (-50 + 30 * k + n * 30) * Math.PI / 180, px = 180 + 80 * Math.cos(a), py = 140 + 80 * Math.sin(a); x.fillStyle = "#7d6a43"; x.fillRect(px - 9, py - 9, 18, 18); }
    x.fillStyle = "#3b82f6"; if (u < 0.5 && t < END) x.fillRect(230, 40, 5, 38);
    x.fillStyle = "#c8702f"; x.fillRect(176, u > 0.6 && u < 0.9 ? 34 : 48, 8, 20);
    // 통과 살대, 구슬
    const h = 130 * t / END; x.fillStyle = "#93c5fd"; x.fillRect(470, 230 - h, 70, h);
    x.strokeStyle = "#334155"; x.lineWidth = 3; x.beginPath(); x.moveTo(470, 80); x.lineTo(470, 230); x.lineTo(540, 230); x.lineTo(540, 80); x.stroke();
    x.fillStyle = "#8b5a2b"; x.fillRect(480, 226 - h, 50, 8); x.fillRect(502, 226 - h - 56, 6, 56);
    marks.forEach((m, i) => { const y = 230 - 130 * m / END - 56, hit = t >= m - 0.01; x.strokeStyle = "#c8702f"; x.beginPath(); x.moveTo(512, y); x.lineTo(550, y); x.stroke(); x.fillStyle = hit ? "#3d434c" : "#c8702f"; x.beginPath(); x.arc(hit ? 600 : 552, hit ? 225 - i * 22 : y - 8, hit ? 10 : 7, 0, 7); x.fill(); });
    x.fillStyle = "#111"; x.fillText(`지금까지 ${Math.floor(n + 1e-6)}칸`, 180, 250); x.fillText(`구슬 신호 ${marks.filter((m) => t >= m - 0.01).length}번`, 540, 250);
    // 그래프
    const graph = (ox, title, f, max) => { const B = 410, H = 100, W = 290; x.strokeStyle = "#94a3b8"; x.lineWidth = 1; x.strokeRect(ox, B - H, W, H); x.fillStyle = "#111"; x.fillText(title, ox + W / 2, B - H - 8); x.fillText("시간 →", ox + W - 25, B + 18);
      x.strokeStyle = "#dc2626"; x.lineWidth = 2; x.beginPath(); for (let s = 0; s <= t + 1e-6; s += 0.05) { const px = ox + s / END * W, py = B - f(s) / max * H; s ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); };
    graph(35, "바퀴가 돈 칸 수: 계단", notch, END / P); graph(395, "받은 통의 수위: 직선", (s) => s, END);
    const phase = u < 0.5 ? 0 : u < 0.6 ? 1 : 2;
    document.querySelectorAll("#flowsteps li").forEach((li, i) => li.classList.toggle("on", i === phase));
    const ring = marks.some((m) => t >= m - 0.01 && t < m + 1);   // 자격루는 흐름·측정이 이어지고 신호만 가끔
    document.querySelectorAll("#flowsteps2 li").forEach((li, i) => li.classList.toggle("on", i < 2 ? t < END : ring));
    $("#ctime").value = t;
  }
  const setPlay = (on) => { playing = on; $("#cplay").textContent = on ? "⏸ 멈춤" : "▶ 함께 작동"; };
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (playing) { t = Math.min(END, t + dt); if (t >= END) setPlay(false); paint(); } raf = requestAnimationFrame(loop); };
  $("#cplay").onclick = () => { if (!playing && t >= END) t = 0; setPlay(!playing); };
  $("#ctime").oninput = (e) => { setPlay(false); t = +e.target.value; paint(); };
  paint();
  return { start: () => raf = requestAnimationFrame(loop), stop: () => { setPlay(false); cancelAnimationFrame(raf); } };
}

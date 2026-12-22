import { makeViewer } from "./viewer.js?v=1";
import { jagyeok } from "./jagyeok.js?v=1";
import { suun } from "./suun.js?v=1";
import { flowTab } from "./flow.js?v=1";
import { compareTab } from "./compare.js?v=1";
const $ = (s) => document.querySelector(s);
const made = {};
const make = { intro: flowTab, suun: () => makeViewer($("#suun"), suun), jagyeok: () => makeViewer($("#jagyeok"), jagyeok), compare: compareTab };
let current = null;
function show(id) {
  current?.stop();
  document.querySelectorAll(".panel").forEach((p) => p.hidden = p.id !== id);
  document.querySelectorAll("[data-tab]").forEach((b) => { b.classList.toggle("on", b.dataset.tab === id); b.setAttribute("aria-selected", b.dataset.tab === id); });
  const key = id === "measure" ? "intro" : id;          // 측정 탭은 도입 탭의 계산을 함께 쓴다
  if (make[key]) made[key] ??= make[key]();
  current = id === "measure" ? null : made[key] ?? null; current?.start();
}
document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => show(b.dataset.tab));
show("intro");
window.__ready = true;

import { loadGLB } from "./glb.js?v=3";
import { dressJagyeok } from "./dress.js?v=3";
import { dressSuun } from "./dress.js?v=3";
import { makeViewer } from "./viewer.js?v=3";
import { jagyeok } from "./jagyeok.js?v=3";
import { suun } from "./suun.js?v=3";
import { flowTab } from "./flow.js?v=3";
import { compareTab } from "./compare.js?v=3";
const $ = (s) => document.querySelector(s);
const M = await loadGLB(new URL("../models/clock-parts.glb?v=3", import.meta.url));
const made = {};
const make = { intro: flowTab, suun: () => makeViewer($("#suun"), suun, dressSuun(M)), jagyeok: () => makeViewer($("#jagyeok"), jagyeok, dressJagyeok(M)), compare: compareTab };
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

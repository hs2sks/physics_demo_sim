// 시뮬레이션 영어 번역에서 빠진 한국어 문자열을 찾는다.
// 사용: node _automation/i18n_scan.mjs <시뮬 경로(예: optics/convex-lens)> [--port 8093] [--clicks 60] [--write]
//   - 사이트 폴더를 http.server 로 띄워 둔 상태에서(python3 -m http.server 8093) ?lang=en 으로 열어,
//     사전에 없는 한글 글자(DOM 글자·title/placeholder·캔버스 fillText)를 모은다. 숫자는 {N0},{N1}… 로 바꿔 패턴 후보로 보여 준다.
//   - 버튼·탭 등을 눌러 보며 나중에 생기는 글자도 모은다(최대 --clicks 개).
//   - --keys N: 방향키(→)를 N번 눌러 슬라이드 덱을 끝까지 넘긴다(수업 자료용)
//   - --write: i18n/src/sim/<키>.json 에 빠진 항목을 "" 로 추가한다(이미 있는 번역은 그대로 둔다).
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire("/home/westray/workshop/tools/browser/");
const { chromium } = require("playwright");
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const a = process.argv.slice(2);
const isFile = a[0].endsWith(".html") && !a[0].endsWith("/index.html");
const sim = isFile ? a[0] : a[0].replace(/\/index\.html$/, "").replace(/\/$/, "");
const opt = (n, d) => { const i = a.indexOf(n); return i < 0 ? d : a[i + 1]; };
const port = opt("--port", "8093"), clicks = +opt("--clicks", "60"), write = a.includes("--write");
const key = (isFile ? sim.slice(0, -5) : sim).replace(/\//g, "-");

const br = await chromium.launch();
const page = await (await br.newContext({ viewport: { width: 1300, height: 900 }, acceptDownloads: false })).newPage();
page.on("dialog", (d) => d.dismiss().catch(() => {}));
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:${port}/${isFile ? sim : sim + "/index.html"}?lang=en`, { waitUntil: "load" });
await page.waitForTimeout(1500);
const url0 = page.url();
const els = await page.$$("button, [role=tab], summary, .tab, input[type=checkbox], input[type=radio], select");
let n = 0;
for (const el of els) {
  if (n >= clicks) break;
  try {
    if (!(await el.isVisible())) continue;
    const tag = await el.evaluate((e) => e.tagName);
    if (tag === "SELECT") { const cnt = await el.evaluate((e) => e.options.length); for (let i = 0; i < Math.min(cnt, 6); i++) { await el.selectOption({ index: i }, { timeout: 500 }).catch(() => {}); await page.waitForTimeout(120); } }
    else await el.click({ timeout: 500, noWaitAfter: true });
    n++; await page.waitForTimeout(150);
    if (page.url() !== url0) await page.goto(url0, { waitUntil: "load" });
  } catch (e) { /* 눌 수 없으면 건너뜀 */ }
}
// 슬라이드 덱: 방향키로 끝까지 넘기며(--keys 횟수) 슬라이드마다 나중에 생기는 글자를 모은다
const keys = +opt("--keys", "0");
for (let i = 0; i < keys; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(120); }
await page.waitForTimeout(800);
const missing =await page.evaluate(() => (window.CRI ? Object.keys(CRI.missing) : null));
const hasCore = await page.evaluate(() => !!window.CRI);
await br.close();

if (!hasCore) { console.log("CRI 없음: 이 시뮬에 i18n 스크립트가 들어 있지 않아요(_automation/i18n_inject.py)"); process.exit(2); }
const tpl = (s) => { let i = 0; return s.replace(/\s+/g, " ").replace(/\d+(?:\.\d+)?/g, () => `{N${i++}}`); };
const groups = new Map();
for (const m of missing.sort()) { const t = tpl(m); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(m); }
console.log(`[${sim}] 눌러 본 것 ${n}개 · 빠진 문자열 ${missing.length}개 → 패턴 후보 ${groups.size}개 · 오류 ${errs.length}`);
for (const [t, ex] of groups) console.log(ex.length > 1 ? `  ${t}   (예: ${ex[0]} …×${ex.length})` : `  ${ex[0]}`);
if (write) {
  const dir = join(ROOT, "i18n", "src", "sim"); mkdirSync(dir, { recursive: true });
  const file = join(dir, key + ".json");
  const cur = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  let added = 0;
  for (const [t, ex] of groups) { const k = t; if (!(k in cur)) { cur[k] = ""; added++; } }
  writeFileSync(file, JSON.stringify(cur, null, 1) + "\n");
  console.log(`→ ${file} (새 항목 ${added}개)`);
}

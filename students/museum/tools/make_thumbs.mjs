// 로컬 작품의 액자 그림(thumbs/<id>.jpg, 480x270)을 헤드리스 브라우저로 만든다. 이미 있는 것은 건너뛴다(--force로 다시).
// 사용: (사이트 루트에서) python3 -m http.server 8765 &  →  node students/museum/tools/make_thumbs.mjs http://localhost:8765
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
const { chromium } = createRequire("/home/westray/workshop/tools/browser/")("playwright");
const HERE = path.dirname(new URL(import.meta.url).pathname), M = path.join(HERE, ".."), base = process.argv[2] || "http://localhost:8765", force = process.argv.includes("--force");
const data = JSON.parse(fs.readFileSync(path.join(M, "works.json"), "utf8"));
fs.mkdirSync(path.join(M, "thumbs"), { recursive: true });
const jobs = data.floors.flatMap(f => f.works).filter(w => !w.ext && !w.thumb && !w.model && !/^https?:/.test(w.u));
const b = await chromium.launch(); let done = 0, fail = [];
async function one(w) {
  const out = path.join(M, "thumbs", w.id + ".jpg");
  if (!force && fs.existsSync(out)) return;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 0.375 }), p = await ctx.newPage();
  try {
    await p.goto(new URL("students/museum/" + w.u, base + "/").href, { waitUntil: "load", timeout: 25000 });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: out, type: "jpeg", quality: 55});
  } catch (e) { fail.push(w.id + " " + e.message.slice(0, 60)); }
  await ctx.close(); done++;
}
const q = [...jobs]; await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(q.shift()); }));
await b.close(); console.log("썸네일", done, "건 처리, 실패", fail.length, fail);

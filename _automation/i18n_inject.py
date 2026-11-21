#!/usr/bin/env python3
"""시뮬레이션 index.html 의 <head> 맨 앞에 영어 보기용 스크립트 2줄을 넣는다(이미 있으면 건너뜀).
사용: python3 -I _automation/i18n_inject.py optics/convex-lens [...]    (되돌리기: --remove)
  core.js 는 한국어일 때 아무것도 안 하므로 기존 화면에는 영향이 없다. 경로는 파일 위치에 맞춰 상대 경로로 쓴다(GitHub Pages 하위 경로에서도 동작)."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = "<!-- i18n -->"
args = [a for a in sys.argv[1:] if not a.startswith("--")]
remove = "--remove" in sys.argv
for sim in args:
    sim = sim.rstrip("/")
    isf = sim.endswith(".html") and not sim.endswith("/index.html")      # 수업 자료처럼 파일 하나짜리 HTML
    if not isf:
        sim = sim.removesuffix("/index.html")
    path = os.path.join(ROOT, sim) if isf else os.path.join(ROOT, sim, "index.html")
    key = (sim[:-5] if isf else sim).replace("/", "-")
    rel = "../" * (sim.count("/") + (0 if isf else 1))
    with open(path, encoding="utf-8", newline="") as f:
        t = f.read()
    t = re.sub(r"<!-- i18n -->.*?<!-- /i18n -->\r?\n?", "", t, flags=re.S)
    if not remove:
        nl = "\r\n" if "\r\n" in t else "\n"
        tag = '%s<script src="%si18n/core.js"></script><script src="%si18n/sims/%s.js"></script><!-- /i18n -->%s' % (MARK, rel, rel, key, nl)
        m = re.search(r"<head[^>]*>\r?\n?", t)
        if not m:
            print("head 없음:", sim); continue
        t = t[:m.end()] + tag + t[m.end():]
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(t)
    print(("제거 " if remove else "삽입 ") + sim)

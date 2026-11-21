#!/usr/bin/env python3
"""시뮬레이션 하나의 사전만 빌드한다(여럿이 동시에 작업해도 서로 덮어쓰지 않게).
사용: python3 -I _automation/i18n_one.py mechanics/equilibrium
  i18n/src/common-sim.json(공용) 위에 i18n/src/sim/<키>.json 을 얹어 i18n/sims/<키>.js 를 쓴다. 영어가 빈 항목은 목록으로 보여 준다."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sim = sys.argv[1].rstrip("/")
isf = sim.endswith(".html") and not sim.endswith("/index.html")
if not isf:
    sim = sim.removesuffix("/index.html")
key = (sim[:-5] if isf else sim).replace("/", "-")


def load(p):
    return json.load(open(os.path.join(ROOT, p), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, p)) else {}


d = load("i18n/src/sim/%s.json" % key)
empty = [k for k, v in d.items() if not v.strip()]
for k in empty:
    print("! 영어 비어 있음:", json.dumps(k, ensure_ascii=False))
d = dict(load("i18n/src/common-sim.json"), **{k: v for k, v in d.items() if v.strip()})
with open(os.path.join(ROOT, "i18n", "sims", key + ".js"), "w", encoding="utf-8") as f:
    f.write("/* 자동 생성: _automation/i18n_build.py (원본: i18n/src/sim/%s.json). 직접 고치지 않는다. */\n" % key)
    if isf:                                    # 수업 자료·모션그래픽: 태그가 섞인 문장을 한 덩어리로 번역(core.js 블록 모드)
        f.write("window.CRI && (CRI.blockMode = true);\n")
    f.write("window.CRI && CRI.add(" + json.dumps(d, ensure_ascii=False, indent=0) + ");\nwindow.CRI && CRI.auto();\n")
print("%s: 사전 %d개 (빈 항목 %d)" % (key, len(d), len(empty)))

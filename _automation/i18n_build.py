#!/usr/bin/env python3
"""i18n/src/*.json → i18n/en.js (공용 영어 사전). 사용: python3 -I _automation/i18n_build.py
  - shell.en.json : 한국어 원문 → 영어 (메뉴·홈·목록 화면 글자, 교과·단원 이름 등)
  - sims.en.json  : 시뮬레이션 href → {title, desc, try} 영어. 한국어 원문은 catalog.json 에서 읽어 열쇠로 쓴다(복사 실수 방지)
catalog.json 을 새로 만든 뒤(자료 추가)에도 다시 돌리면 된다. 영어가 빠진 시뮬레이션·한국어 문자열을 알려 준다."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = re.compile(r"[가-힣]")


def load(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return json.load(f)


cat = load("catalog.json")
shell = load("i18n/src/shell.en.json")
sims = load("i18n/src/sims.en.json")
out = dict(shell)
if os.path.exists(os.path.join(ROOT, "i18n", "src", "docs.en.json")):
    out.update(load("i18n/src/docs.en.json"))              # 수업 자료·모션그래픽 목록의 제목·설명·태그(_automation/i18n_docs.py)
problems = []

for s in cat["sims"]:
    e = sims.get(s["href"])
    if not e:
        problems.append("영어 없음(시뮬레이션): %s %s" % (s["href"], s["title"]))
        continue
    for k in ("title", "desc", "try"):
        if s.get(k) and e.get(k):
            out[s[k]] = e[k]
        elif s.get(k):
            problems.append("영어 없음(%s): %s" % (k, s["href"]))
for href in sims:
    if not any(s["href"] == href for s in cat["sims"]):
        problems.append("catalog 에 없는 href(사전에만 있음): " + href)


def need(label, text):
    if text and H.search(text) and text not in out:
        problems.append("사전에 없음(%s): %s" % (label, text))


for f in cat["fields"]:
    need("분야", f["title"])
for s in cat["sims"]:
    for part in (s.get("unit") or "").split(" · "):
        need("단원", part)
for k in ("lectures", "motion"):
    for x in cat[k]:
        need("교과", x["subject"]); need("단원", x["unit"])
        for t in [x.get("title"), x.get("desc")] + list(x.get("tags") or []):
            need("자료 " + k, t)
for x in cat["students"]:
    need("학생 과목", x["subject"]); need("학생 단원", x.get("unit"))

path = os.path.join(ROOT, "i18n", "en.js")
with open(path, "w", encoding="utf-8") as f:
    f.write("/* 자동 생성: _automation/i18n_build.py (원본: i18n/src/*.json). 직접 고치지 않는다. */\n")
    f.write("window.CRI && CRI.add(" + json.dumps(out, ensure_ascii=False, indent=0, sort_keys=False) + ");\n")
print("쓴 항목 %d개 → %s" % (len(out), path))

# 시뮬레이션별 사전: i18n/src/sim/<키>.json → i18n/sims/<키>.js (키 = 경로의 / 를 - 로, 예: optics-convex-lens)
src_dir = os.path.join(ROOT, "i18n", "src", "sim")
dst_dir = os.path.join(ROOT, "i18n", "sims")
def load_common():
    p = os.path.join(ROOT, "i18n", "src", "common-sim.json")
    return load("i18n/src/common-sim.json") if os.path.exists(p) else {}


if os.path.isdir(src_dir):
    os.makedirs(dst_dir, exist_ok=True)
    for fn in sorted(os.listdir(src_dir)):
        if not fn.endswith(".json"):
            continue
        d = load("i18n/src/sim/" + fn)
        empty = [k for k, v in d.items() if not v.strip()]
        for k in empty:
            problems.append("영어 비어 있음(%s): %s" % (fn[:-5], k))
        d = {k: v for k, v in d.items() if v.strip()}
        d = dict(load_common(), **d)          # 공용 글자(🏠 홈 등) 위에 시뮬별 번역을 덮어쓴다
        with open(os.path.join(dst_dir, fn[:-5] + ".js"), "w", encoding="utf-8") as f:
            f.write("/* 자동 생성: _automation/i18n_build.py (원본: i18n/src/sim/%s). 직접 고치지 않는다. */\n" % fn)
            if fn.startswith(("lectures-", "motion-graphic-")):      # 수업 자료·모션그래픽은 블록 모드(i18n_one.py 와 같은 규칙)
                f.write("window.CRI && (CRI.blockMode = true);\n")
            f.write("window.CRI && CRI.add(" + json.dumps(d, ensure_ascii=False, indent=0) + ");\nwindow.CRI && CRI.auto();\n")
        print("  시뮬 사전 %s: %d개" % (fn[:-5], len(d)))
for p in sorted(set(problems)):
    print("!", p)
sys.exit(1 if problems else 0)

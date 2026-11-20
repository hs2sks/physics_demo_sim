#!/usr/bin/env python3
"""시뮬레이션 HTML 의 <script> 안 한글 문자열 리터럴 중, 아직 사전(i18n/src/sim/<키>.json)에 없는 것을 보여 준다.
사용: python3 -I _automation/i18n_static.py optics/convex-lens
  화면을 직접 눌러 봐야 생기는 글자(나중에 나오는 결과 문장 등)를 놓치지 않으려는 보조 검사다.
  리터럴이 어떤 사전 열쇠의 일부이거나(이어 붙여 만든 글자) 열쇠 패턴과 맞으면 '있음'으로 본다."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = re.compile(r"[가-힣]")
LIT = re.compile(r"""(['"`])((?:\\.|(?!\1).)*[가-힣](?:\\.|(?!\1).)*)\1""")


def norm(s):
    s = re.sub(r"\s+", " ", s.replace("\\n", " ")).strip()
    return re.sub(r"\d+(?:\.\d+)?", "{N}", s)


for sim in sys.argv[1:]:
    sim = sim.rstrip("/").removesuffix("/index.html")
    key = sim.replace("/", "-")
    with open(os.path.join(ROOT, sim, "index.html"), encoding="utf-8") as f:
        t = f.read()
    sc = "\n".join(re.findall(r"<script(?![^>]*\bsrc)[^>]*>(.*?)</script>", t, re.S))
    p = os.path.join(ROOT, "i18n", "src", "sim", key + ".json")
    d = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
    keys = [norm(re.sub(r"\{N\d\}", "0", k)) for k in d]
    miss = []
    for _, s in LIT.findall(sc):
        n = norm(s)
        if n and not any(n in k for k in keys):
            miss.append(s)
    miss = sorted(set(miss))
    print("[%s] 스크립트 한글 리터럴 중 사전에 없는 것 %d개" % (sim, len(miss)))
    for s in miss:
        print("  " + json.dumps(s, ensure_ascii=False))

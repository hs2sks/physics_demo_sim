#!/usr/bin/env python3
"""board.crazyray.uk 영어 사전: i18n/src/board.json → i18n/board.js (board 서버가 crazyray.uk 에서 불러간다).
사용:
  python3 -I _automation/i18n_board.py apply <N|English 파일> <N|한국어 todo 파일>   번역 병합(빈 칸만 채움, '=' 는 삭제)
  python3 -I _automation/i18n_board.py build                                   board.js 만들기
키는 화면에 나온 한국어 글자(숫자는 {N0}…, 태그 섞인 문장은 <A>…</A> 표시, core.js 블록 모드)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "i18n", "src", "board.json")
PH = re.compile(r"\{N?\d+\}|</?[A-Z]>|<br>")


def load():
    return json.load(open(SRC, encoding="utf-8")) if os.path.exists(SRC) else {}


def build():
    d = {k: v for k, v in load().items() if v.strip()}
    docs = os.path.join(ROOT, "i18n", "src", "docs.en.json")          # 관리자 화면의 수업 자료·모션그래픽 목록 제목은 홈페이지 목록 번역을 그대로 쓴다
    if os.path.exists(docs):
        d = dict(json.load(open(docs, encoding="utf-8")), **d)
    with open(os.path.join(ROOT, "i18n", "board.js"), "w", encoding="utf-8") as f:
        f.write("/* 자동 생성: _automation/i18n_board.py (원본: i18n/src/board.json). 직접 고치지 않는다. */\n")
        f.write("window.CRI && (CRI.blockMode = true);\nwindow.CRI && CRI.add(" + json.dumps(d, ensure_ascii=False, indent=0) + ");\nwindow.CRI && CRI.auto();\n")
    print("board.js: %d개 (빈 칸 %d)" % (len(d), sum(1 for v in load().values() if not v.strip())))


def apply(out, todo):
    d = load()
    ko = {}
    last = None
    for line in open(todo, encoding="utf-8"):
        m = re.match(r"(\d+)\|(.*)$", line.rstrip("\n"))
        if m:
            last = m.group(1)
            ko[last] = m.group(2)
        elif last is not None:
            ko[last] += "\n" + line.rstrip("\n")      # 줄바꿈이 든 열쇠
    n = bad = 0
    for line in open(out, encoding="utf-8"):
        i, _, en = line.rstrip("\n").partition("|")
        k = ko.get(i.strip())
        if k is None or not en.strip():
            continue
        if en.strip() == "=":
            d.pop(k, None)
            continue
        if sorted(PH.findall(k)) != sorted(PH.findall(en)):
            print("자리표시자 오류:", i, k[:50], "→", en[:50])
            bad += 1
            continue
        if not d.get(k, "").strip():
            d[k] = en.strip()
            n += 1
    json.dump(d, open(SRC, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("합침 %d · 자리표시자 오류 %d · 아직 빈 칸 %d" % (n, bad, sum(1 for v in d.values() if not v.strip())))


if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    if c == "build":
        build()
    elif c == "apply":
        apply(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)

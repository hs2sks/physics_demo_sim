#!/usr/bin/env python3
"""수업 자료·모션그래픽 목록(catalog.json)의 제목·설명·태그를 영어로 — 셸 목록 카드에 쓰인다.
사용: python3 -I _automation/i18n_docs.py todo          # 번역할 것을 i18n/todo/docs.txt 에 'N|한국어' 로 쓴다
      python3 -I _automation/i18n_docs.py apply 파일     # 'N|English' 를 i18n/src/docs.en.json 에 합친다(= 는 건너뜀)
i18n_build.py 가 docs.en.json 을 셸 사전에 합치고, 빠진 것은 problems 로 알려 준다."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = re.compile(r"[가-힣]")


def jl(p):
    q = os.path.join(ROOT, p)
    return json.load(open(q, encoding="utf-8")) if os.path.exists(q) else {}


def needed():
    cat = jl("catalog.json")
    have = set(jl("i18n/src/shell.en.json")) | set(jl("i18n/src/docs.en.json"))
    out = []
    for k in ("lectures", "motion"):
        for x in cat[k]:
            for t in [x.get("title"), x.get("desc")] + list(x.get("tags") or []):
                if t and H.search(t) and t not in have and t not in out:
                    out.append(t)
    return out


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["todo"]:
        todo = needed()
        os.makedirs(os.path.join(ROOT, "i18n", "todo"), exist_ok=True)
        with open(os.path.join(ROOT, "i18n", "todo", "docs.txt"), "w", encoding="utf-8") as f:
            for i, t in enumerate(todo):
                f.write("%d|%s\n" % (i, t))
        print("번역할 것 %d개 → i18n/todo/docs.txt" % len(todo))
    elif a[:1] == ["apply"]:
        todo = needed()
        d = jl("i18n/src/docs.en.json")
        n = 0
        for line in open(a[1], encoding="utf-8").read().splitlines():
            if "|" not in line:
                continue
            i, en = line.split("|", 1)
            if i.strip().isdigit() and int(i) < len(todo) and en.strip() and en.strip() != "=":
                d[todo[int(i)]] = en
                n += 1
        with open(os.path.join(ROOT, "i18n", "src", "docs.en.json"), "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, indent=1)
            f.write("\n")
        print("합침 %d · 남은 것 %d" % (n, len(needed())))
    else:
        print(__doc__)

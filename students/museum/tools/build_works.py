#!/usr/bin/env python3
"""3D 전시관 작품 목록(museum/works.json) 생성기.  실행: python3 -I students/museum/tools/build_works.py

- 입력(읽기만): students/2026-2/{physics,physics2,mechanics-energy}/items.json, students/2026-1/physics2-mechanics.html,
  이 폴더의 teacher_doppler.json (교사 제작 도플러 자료)
- 개인정보: 학생 이름·학번은 어디에도 쓰지 않는다. 제목 앞 '학번 이름 -' 꼴은 지우고, 본문에 '학번: … | 이름: …' 줄이 있는
  작품은 정리본을 museum/clean/ 에 만들어 그걸 가리킨다. 반(클래스) 정보와 CodePen 사용자 이름도 화면에 쓰지 않는다.
- 도플러(5층): 승인된 학생 작품 중 제목에 '도플러'가 들어간 것은 어느 학기 목록에 있든 5층으로 모은다. 승인 전 작품은 이 목록에 없다.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent          # students/museum
ST = HERE.parent                                        # students
OUT = HERE / "works.json"
CLEAN = HERE / "clean"

TITLE_PII = re.compile(r"^\s*\d{4,5}\s*[가-힣]{2,4}\s*[-–—:·]\s*")
BODY_PII = [
    re.compile(r"<p[^>]*>\s*학번\s*:.*?</p>", re.S),
    re.compile(r"학번\s*:\s*<span[^>]*>\s*\d{4,5}\s*</span>\s*\|\s*이름\s*:\s*<span[^>]*>[^<]*</span>"),
]
TITLE_TAG = re.compile(r"(<title>)\s*\d{4,5}\s*[가-힣]{2,4}\s*[-–—:·]\s*", re.S)

# 게시판에서 아직 승인 전인 도플러 관련 제출물(board_id). 승인되면 어느 과목 목록에 들어가든 5층으로 모은다.
DOPPLER_IDS = {76, 77, 79, 80, 81}
# 정리 뒤에도 남으면 그 작품은 전시하지 않는다(학번+이름, '학번', '이름:' 꼴).
PII_CHECK = re.compile(r"(?<!\d)\d{4,5}\s*[가-힣]{2,4}(?![가-힣])|학번\s*[:：]|이름\s*[:：]")

# 아래층일수록 2학년, 위층일수록 3학년(2026-12-20 사용자 지시). 도플러는 2학년 역학과 에너지 수업이라 2학년 층 사이에 둔다.
FLOORS = [
    dict(id="f1", n=1, name="1층 · 2학년 물리학", sub="등가속도 운동 · 돌림힘 평형", color="#f29e4c"),
    dict(id="f2", n=2, name="2층 · 2학년 역학과 에너지", sub="포물선 운동 · 역학적 에너지 보존", color="#5fc48a"),
    dict(id="f3", n=3, name="3층 · 도플러 효과", sub="소리 높낮이가 달라지는 까닭", color="#ef6f6f"),
    dict(id="f4", n=4, name="4층 · 1학기 3학년 물리학Ⅱ 역학", sub="원운동·포물선·충돌·케플러·열역학", color="#3fa7d6"),
    dict(id="f5", n=5, name="5층 · 2학기 3학년 물리학Ⅱ", sub="빛과 물질 · 상대성이론 · 전자기", color="#b77be8"),
]


def scrub_title(t):
    return TITLE_PII.sub("", t).strip()


def clean_copy(src: Path, key: str):
    """본문에 학번·이름이 있으면 정리본을 만들고 전시관 기준 상대 주소를 돌려준다. 없으면 None."""
    s = src.read_text(encoding="utf-8", errors="ignore")
    t = TITLE_TAG.sub(r"\1", s)
    for p in BODY_PII:
        t = p.sub("", t)
    if t == s:
        return None
    CLEAN.mkdir(exist_ok=True)
    dst = CLEAN / f"{key}.html"
    dst.write_text(t, encoding="utf-8")
    return f"clean/{key}.html"


def student_floor(set_dir, floor, title_ok=lambda t: True):
    items = json.loads((ST / "2026-2" / set_dir / "items.json").read_text(encoding="utf-8"))
    out = []
    for it in items:
        t = scrub_title(it["title"])
        run = ST / "2026-2" / set_dir / it["run"]
        rel = clean_copy(run, f"{set_dir}-{Path(it['run']).stem}") or f"../2026-2/{set_dir}/{it['run']}"
        path = HERE / rel if rel.startswith("clean/") else (HERE / rel).resolve()
        body = re.sub(r"<script[^>]*>.*?</script>", "", path.read_text(encoding="utf-8", errors="ignore"), flags=re.S)
        if PII_CHECK.search(t) or PII_CHECK.search(body):
            print(f"제외(개인정보 의심): {set_dir} board_id={it['board_id']}")
            continue
        out.append(dict(id=f"{set_dir}-{it['board_id']}", t=t, u=rel, k="s", bid=it["board_id"]))
    return out


def first_semester():
    s = (ST / "2026-1" / "physics2-mechanics.html").read_text(encoding="utf-8")
    m = re.search(r"const students = (\[.*?\]);\s*\n", s, re.S)
    arr = json.loads(m.group(1))
    out = []
    for a in arr:
        d = a["summary"].strip()
        t = d if len(d) <= 30 else d[:29].rstrip() + "…"
        # CodePen은 다른 사이트에서 프레임 삽입을 막으므로(X-Frame-Options) 새 탭으로만 연다. 링크는 화면에 글자로 쓰지 않는다.
        out.append(dict(id=f"s1-{a['no']:02d}", t=t, d=d, u=a["links"][0], x=a["links"][1:], k="s", ext=True))
    return out


def main():
    f1 = first_semester()
    f2 = student_floor("physics", "f2")
    f3 = student_floor("physics2", "f3")
    f4all = student_floor("mechanics-energy", "f4")
    dop_students = [w for w in f2 + f3 + f4all if "도플러" in w["t"] or w.get("bid") in DOPPLER_IDS]
    f2 = [w for w in f2 if w not in dop_students]
    f3 = [w for w in f3 if w not in dop_students]
    f4 = [w for w in f4all if w not in dop_students]
    teacher = json.loads((HERE / "tools" / "teacher_doppler.json").read_text(encoding="utf-8"))
    f5_dop = dop_students + [dict(w, k="t") for w in teacher]
    for ws in (f1, f2, f3, f4, f5_dop):
        for w in ws:
            w.pop("bid", None)
    data = {"floors": []}
    for fl, ws in zip(FLOORS, [f2, f4, f5_dop, f1, f3]):
        for i, w in enumerate(ws, 1):
            w["no"] = i
        data["floors"].append(dict(fl, works=ws, student=sum(1 for w in ws if w["k"] == "s")))
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print("works.json:", [(f["n"], len(f["works"]), f["student"]) for f in data["floors"]])


if __name__ == "__main__":
    main()

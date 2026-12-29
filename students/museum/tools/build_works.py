#!/usr/bin/env python3
"""3D 전시관 작품 목록(museum/works.json) 생성기.  실행: python3 -I students/museum/tools/build_works.py

- 입력(읽기만): students/2026-2/{physics,physics2,mechanics-energy}/items.json, students/2026-1/physics2-mechanics.html,
  이 폴더의 teacher_doppler.json (교사 제작 도플러 자료), teacher_art.json (교사 제작 '물리로 그리는 작품' 예시 4점, art/ 폴더에 복사본)
- 개인정보: 학생 이름·학번은 어디에도 쓰지 않는다. 제목 앞 '학번 이름 -' 꼴은 지우고, 본문에 '학번: … | 이름: …' 줄이 있는
  작품은 정리본을 museum/clean/ 에 만들어 그걸 가리킨다. 반(클래스) 정보와 CodePen 사용자 이름도 화면에 쓰지 않는다.
- 도플러(3층, 예시 4점과 함께): 승인된 학생 작품 중 제목에 '도플러'가 들어간 것은 어느 학기 목록에 있든 5층으로 모은다. 승인 전 작품은 이 목록에 없다.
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

# 아래층일수록 2학년, 위층일수록 3학년(2026-12-20 사용자 지시). 1학기 물리학2(CodePen 링크 31점)는 전시관 안에서 열리지 않아 뺐다(12/20). 3층은 12/20 사용자 지시로 '물리·수학·예술 프로젝트'(물리로 그리는 작품 예시 4점, 수학 시뮬레이션 전부, 도플러 교사 자료)를 둔다(안내서는 일정·배점 [교사 입력]이 남아 잠금 폴더에 둠).
FLOORS = [
    dict(id="f1", n=1, name="1층 · 2학년 물리학", sub="등가속도 운동 · 돌림힘 평형", color="#f29e4c"),
    dict(id="f2", n=2, name="2층 · 2학년 역학과 에너지", sub="포물선 운동 · 역학적 에너지 보존", color="#5fc48a"),
    dict(id="f3", n=3, name="3층 · 물리·수학·예술 프로젝트", sub="물리로 그리는 작품 · 수학 시뮬레이션 · 도플러 효과", color="#ef6f6f"),
    dict(id="f4", n=4, name="4층 · 3학년 물리학Ⅱ", sub="빛과 물질 · 상대성이론 · 전자기", color="#b77be8"),
    dict(id="f5", n=5, name="5층 · 물리 체험실", sub="기구를 눌러 시뮬레이션 열기", color="#38c6b5", kind="lab"),
    dict(id="f6", n=6, name="6층 · 시뮬레이션 갤러리", sub="기구와 관련 없는 나머지 시뮬레이션", color="#d4b035"),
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


def lab_and_gallery():
    """5층 체험실(기구 11개)과 6층 갤러리(기구에 쓰이지 않은 나머지 시뮬레이션)는 사이트 시뮬레이션 목록(catalog.json)에서 만든다."""
    cat = json.loads((ST.parent / "catalog.json").read_text(encoding="utf-8"))["sims"]
    by_href = {x["href"]: x for x in cat}
    spec = json.loads((HERE / "tools" / "lab_instruments.json").read_text(encoding="utf-8"))
    lab = []
    for it in spec:
        assert it["href"] in by_href, it["href"]
        lab.append(dict(id="lab-" + it["model"], t=it["t"], d=it["d"], u="../../" + it["href"], k="t", model=it["model"], area=it["area"]))
    used = {it["href"] for it in spec}
    order = ["mechanics", "sports", "electromagnetism", "optics", "modern-physics", "thermodynamics", "semiconductor", "interdisciplinary", "conservation", "chemistry", "biology", "earth-science", "math"]
    rest = [x for x in cat if x["href"] not in used and not x.get("wip") and x["field"] in order]   # 분석 도구(tools)는 시뮬레이션이 아니라 뺀다
    rest.sort(key=lambda x: order.index(x["field"]))
    gal = []
    for x in rest:
        w = dict(id="g-" + x["href"].replace("/index.html", "").replace("/", "-"), t=x["title"], d=x.get("desc", ""), u="../../" + x["href"], k="t")
        if x.get("thumb"):
            w["thumb"] = "../../" + x["thumb"]
        gal.append(w)
    mathw = [w for w, x in zip(gal, rest) if x["field"] == "math"]   # 수학 시뮬레이션은 3층에 건다(6층에서는 뺀다)
    gal = [w for w, x in zip(gal, rest) if x["field"] != "math"]
    return lab, gal, mathw


def main():
    f2 = student_floor("physics", "f2")
    f3 = student_floor("physics2", "f3")
    f4all = student_floor("mechanics-energy", "f4")
    dop_students = [w for w in f2 + f3 + f4all if "도플러" in w["t"] or w.get("bid") in DOPPLER_IDS]
    f2 = [w for w in f2 if w not in dop_students]
    f3 = [w for w in f3 if w not in dop_students]
    f4 = [w for w in f4all if w not in dop_students]
    teacher = json.loads((HERE / "tools" / "teacher_doppler.json").read_text(encoding="utf-8"))
    lab, gal, mathw = lab_and_gallery()
    art = json.loads((HERE / "tools" / "teacher_art.json").read_text(encoding="utf-8"))
    f5_dop = [dict(w, k="t") for w in art] + mathw + dop_students + [dict(w, k="t") for w in teacher]
    for ws in (f2, f3, f4, f5_dop):
        for w in ws:
            w.pop("bid", None)
    data = {"floors": []}
    for fl, ws in zip(FLOORS, [f2, f4, f5_dop, f3, lab, gal]):
        for i, w in enumerate(ws, 1):
            w["no"] = i
        data["floors"].append(dict(fl, works=ws, student=sum(1 for w in ws if w["k"] == "s")))
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print("works.json:", [(f["n"], len(f["works"]), f["student"]) for f in data["floors"]])


if __name__ == "__main__":
    main()

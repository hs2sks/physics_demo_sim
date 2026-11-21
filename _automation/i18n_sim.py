#!/usr/bin/env python3
"""시뮬레이션 영어 번역 파이프라인 — 모델이 읽고 쓸 글자를 '번역해야 할 문장'으로 줄인다.
사용(워크트리 루트에서, 사이트를 http.server 8093 으로 띄워 둔 상태):
  python3 -I _automation/i18n_sim.py prep  optics/double-slit     # 주입 → 스캔 → 정적 추출 → 번역 메모리 채우기 → 할 일 목록
  python3 -I _automation/i18n_sim.py apply optics/double-slit 파일  # 파일의 'N|English' 줄을 사전에 합침
  python3 -I _automation/i18n_sim.py check optics/double-slit     # 빌드 → 재스캔 → 남은 빈 칸·정적 누락 수
  python3 -I _automation/i18n_sim.py tm-stats                      # 번역 메모리 크기
prep 이 하는 일
  1) head 에 스크립트 2줄 주입(이미 있으면 건너뜀)  2) i18n_scan.mjs --write  3) 스크립트 속 한글 리터럴(외부 js 포함)을 열쇠로 추가
  4) 번역 메모리: 이미 번역된 모든 사전(셸·공용·다른 시뮬)에서 '같은 열쇠'의 영어를 빈 칸에 채움(공용 사전에 있는 열쇠는 아예 뺀다)
  (번역 파일에서 영어 자리에 = 만 쓰면 그 열쇠는 화면에 안 나오는 글자라 삭제)
  5) 남은 빈 칸을 i18n/todo/<키>.txt 에 'N|한국어' 로 쓴다 → 모델은 이 목록만 번역해 'N|English' 파일로 돌려주면 된다.
번역 메모리는 정확히 같은 한국어 열쇠만 쓴다(비슷한 문장은 뜻이 달라질 수 있어 모델이 번역)."""
import glob, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HANGUL = re.compile(r"[가-힣]")
PH = re.compile(r"\{N?\d+\}|</?[A-Z]>|<br>")        # 자리표시자와 블록 모드의 태그 표시(<A>…</A>)


def jload(p):
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}


def jsave(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write("\n")


def key_of(sim):
    s = sim_path(sim)
    return (s[:-5] if is_file(s) else s).replace("/", "-")


def is_file(s):
    """수업 자료처럼 파일 하나짜리 .html 인가(폴더/index.html 은 시뮬 방식)."""
    return s.endswith(".html") and not s.endswith("/index.html")


def sim_path(sim):
    s = sim.rstrip("/")
    return s if is_file(s) else s.removesuffix("/index.html")


def sim_json(sim):
    return os.path.join(ROOT, "i18n", "src", "sim", key_of(sim) + ".json")


def run(*cmd):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    return r.stdout + r.stderr


def memory(exclude_key=None):
    """번역 메모리: 한국어 열쇠 → 영어(비어 있지 않은 것). 셸·공용·다른 시뮬 사전을 모은다."""
    tm = {}
    for p in sorted(glob.glob(os.path.join(ROOT, "i18n", "src", "sim", "*.json"))):
        if exclude_key and os.path.basename(p) == exclude_key + ".json":
            continue
        for k, v in jload(p).items():
            if v.strip() and k not in tm:
                tm[k] = v
    for p in ("i18n/src/shell.en.json", "i18n/src/common-sim.json"):
        for k, v in jload(os.path.join(ROOT, p)).items():
            if isinstance(v, str) and v.strip():
                tm[k] = v
    return tm


EDGE = re.compile(r"^([^0-9A-Za-z가-힣{]*)(.*?)([\s.,:;!?…·→]*)$", re.S)


def edges(s):
    """(앞 기호, 가운데 글, 뒤 문장부호). '▶ 시작' → ('▶ ', '시작', ''), '측정 기록:' → ('', '측정 기록', ':')"""
    m = EDGE.match(s)
    return m.group(1), m.group(2), m.group(3)


def lookup(tm, core_index, key):
    """정확히 같은 열쇠 → 없으면 앞뒤 기호·문장부호만 다른 열쇠의 영어에 그 기호를 그대로 붙여 돌려준다."""
    if key in tm:
        return tm[key], "exact"
    if "<" in key:                                            # 태그가 든 블록 키는 완전히 같을 때만 재사용
        return None, None
    pre, core, suf = edges(key)
    if core and core in core_index and (pre or suf):
        en = core_index[core]
        if set(PH.findall(core)) == set(PH.findall(en)):
            return pre + en + suf, "edge"
    return None, None


def core_index_of(tm):
    idx = {}
    for k, v in tm.items():
        _, c, _ = edges(k)
        _, ev, _ = edges(v)
        if c and ev and c not in idx:
            idx[c] = ev
    return idx


# ── 스크립트 속 한글 리터럴 ────────────────────────────────
LIT = re.compile(r"""(['"`])((?:\\.|(?!\1).)*[가-힣](?:\\.|(?!\1).)*)\1""")


def script_text(sim):
    sp = sim_path(sim)
    d = os.path.join(ROOT, os.path.dirname(sp) if is_file(sp) else sp)
    t = open(os.path.join(ROOT, sp) if is_file(sp) else os.path.join(d, "index.html"), encoding="utf-8").read()
    out = re.findall(r"<script(?![^>]*\bsrc)[^>]*>(.*?)</script>", t, re.S)
    for src in re.findall(r"<script[^>]*\bsrc=[\"']([^\"']+)[\"']", t):
        if src.startswith(("http", "//", "../")) or "i18n/" in src:
            continue
        p = os.path.join(d, src.split("?")[0])
        if p.endswith(".js") and os.path.exists(p):
            out.append(open(p, encoding="utf-8").read())
    return "\n".join(out)


def templ(s):
    """숫자를 {N0}{N1}… 로 바꾼 열쇠(스캐너와 같은 규칙: 공백 하나로, 앞뒤 공백 제거)."""
    s = re.sub(r"\s+", " ", s.replace("\\n", " ")).strip()
    i = [0]

    def r(_):
        i[0] += 1
        return "{N%d}" % (i[0] - 1)
    return re.sub(r"\d+(?:\.\d+)?", r, s)


def static_keys(sim):
    """화면에 나올 법한 한글 리터럴만(템플릿 ${}·코드 조각·긴 덩어리 제외)."""
    keys = set()
    for _, s in LIT.findall(script_text(sim)):
        if "${" in s or len(s) > 400 or re.search(r"innerHTML|querySelector|function|=>|\.\w+\(", s):
            continue
        s = s.replace("\\/", "/").replace('\\"', '"').replace("\\t", " ").replace("\\n", " ")
        s = re.sub(r"^\s*>", "", s)
        # 화면에는 태그 사이의 글자 조각이 따로 글자 노드가 되므로, 태그로 잘라 한글이 든 조각만 열쇠로 쓴다
        for piece in re.split(r"<[^<>]*>?|<[^<>]*$", s):
            k = templ(piece)
            if k and HANGUL.search(k) and len(k) <= 300:
                keys.add(k)
    return keys


# ── 명령 ────────────────────────────────────────────────
def prep(sim):
    p = sim_path(sim)
    print(run("python3", "-I", "_automation/i18n_inject.py", p).strip())
    old = jload(sim_json(sim))                                # 지난번 빈 칸은 버리고 이번 스캔으로 다시 만든다
    jsave(sim_json(sim), {k: v for k, v in old.items() if v.strip()})
    run("python3", "-I", "_automation/i18n_one.py", p)         # 사전 파일이 있어야 CRI.auto() 가 돌아 빠진 글자를 모은다
    out = run("node", "_automation/i18n_scan.mjs", p, "--write", "--clicks", "120", "--port", os.environ.get("I18N_PORT", "8093"), "--keys", "150" if is_file(sim_path(sim)) else "0")
    print(out.splitlines()[0] if out.strip() else "스캔 결과 없음")
    d = jload(sim_json(sim))
    added = 0
    for k in sorted(static_keys(sim)):
        if k not in d and not any(k in e for e in d):       # 이미 있는 긴 열쇠의 일부면 건너뜀
            d[k] = ""
            added += 1
    blocks = [k for k, v in d.items() if not v.strip() and re.search(r"<[A-Z]>", k)]      # 이번에 번역할 블록
    for k in [k for k, v in d.items() if not v.strip() and k not in blocks and any(k in b for b in blocks)]:
        del d[k]                                              # 그 블록 안의 조각은 따로 번역하지 않는다(블록이 번역되면 조각은 안 나온다). 남는 조각은 다음 회차에 다시 잡힌다
    empties = [k for k, v in d.items() if not v.strip()]
    for k in [k for k in empties if any(0 < len(e) - len(k) <= 3 and e.startswith(k) for e in d)]:
        del d[k]                                              # 타자 효과가 한 글자씩 쓰는 중간 단계(접두어)는 번역하지 않는다. 완성된 문장만 번역한다
    common = jload(os.path.join(ROOT, "i18n", "src", "common-sim.json"))
    for k in [k for k, v in d.items() if not v.strip() and k in common]:
        del d[k]                                              # 공용 사전이 덮어쓰므로 필요 없음
    tm = memory(exclude_key=key_of(sim))
    idx = core_index_of(tm)
    filled = fuzzy = 0
    for k, v in d.items():
        if not v.strip():
            en, how = lookup(tm, idx, k)
            if en and set(PH.findall(k)) == set(PH.findall(en)):
                d[k] = en
                filled += 1
                fuzzy += how == "edge"
    jsave(sim_json(sim), d)
    todo = [k for k, v in d.items() if not v.strip()]
    tp = os.path.join(ROOT, "i18n", "todo", key_of(sim) + ".txt")
    os.makedirs(os.path.dirname(tp), exist_ok=True)
    with open(tp, "w", encoding="utf-8") as f:
        for i, k in enumerate(todo):
            f.write("%d|%s\n" % (i, k))
    print("정적 추출로 추가 %d · 번역 메모리로 채움 %d(기호·문장부호만 다른 것 %d) · 사전 전체 %d · 번역할 것 %d → %s" % (added, filled, fuzzy, len(d), len(todo), os.path.relpath(tp, ROOT)))
    # 번역할 목록의 번호는 '지금 비어 있는 열쇠의 순서'라 apply 가 같은 순서로 다시 센다


def apply(sim, path):
    d = jload(sim_json(sim))
    todo = [k for k, v in d.items() if not v.strip()]
    n = bad = 0
    for line in open(path, encoding="utf-8").read().splitlines():
        if "|" not in line:
            continue
        i, en = line.split("|", 1)
        if not i.strip().isdigit() or int(i) >= len(todo) or not en.strip():
            continue
        k = todo[int(i)]
        if en.strip() == "=":                                 # '=' : 화면에 안 나오는 글자(콘솔 등) → 열쇠 삭제
            del d[k]
            n += 1
            continue
        if set(PH.findall(k)) != set(PH.findall(en)):
            print("! 자리표시자 불일치:", i, k[:50], "→", en[:50])
            bad += 1
            continue
        d[k] = en
        n += 1
    jsave(sim_json(sim), d)
    print("합침 %d · 자리표시자 오류 %d · 아직 빈 칸 %d" % (n, bad, sum(1 for v in d.values() if not v.strip())))


def check(sim):
    print(run("python3", "-I", "_automation/i18n_one.py", sim_path(sim)).strip())
    out = run("node", "_automation/i18n_scan.mjs", sim_path(sim), "--clicks", "120", "--port", os.environ.get("I18N_PORT", "8093"), "--keys", "150" if is_file(sim_path(sim)) else "0")
    print(out.splitlines()[0] if out.strip() else "스캔 결과 없음")
    d = jload(sim_json(sim))
    keys = [re.sub(r"\{N\d+\}", "0", k) for k in d]
    miss = [k for k in static_keys(sim) if not any(re.sub(r"\{N\d+\}", "0", k) in kk for kk in keys)]
    print("정적 검사 — 사전에 없는 화면 문구 후보 %d개" % len(miss))
    for k in miss[:15]:
        print("  " + json.dumps(k, ensure_ascii=False))


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        print(__doc__)
    elif a[0] == "prep":
        prep(a[1])
    elif a[0] == "apply":
        apply(a[1], a[2])
    elif a[0] == "check":
        check(a[1])
    elif a[0] == "tm-stats":
        print("번역 메모리 %d개" % len(memory()))
    elif a[0] == "tm-test":                                   # 시뮬 사전을 하나씩 빼고 나머지로 채워 보는 시험(적중률)
        ex = ed = tot = 0
        for p in sorted(glob.glob(os.path.join(ROOT, "i18n", "src", "sim", "*.json"))):
            k0 = os.path.basename(p)[:-5]
            tm = memory(exclude_key=k0)
            idx = core_index_of(tm)
            for k, v in jload(p).items():
                tot += 1
                en, how = lookup(tm, idx, k)
                if en and set(PH.findall(k)) == set(PH.findall(en)):
                    ex += how == "exact"
                    ed += how == "edge"
        print("시뮬 사전 %d개 항목: 같은 열쇠로 %d(%.0f%%), 기호·문장부호만 달라서 추가로 %d(%.0f%%)" % (tot, ex, 100 * ex / tot, ed, 100 * ed / tot))
    else:
        print(__doc__)

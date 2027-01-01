#!/usr/bin/env python3
"""스캔 CSV에서 피크를 찾아 파장을 구한다. 단색광(레이저) 전용.
사용: python analyze.py data.csv 500      (500 = 격자의 mm당 줄 수)"""
import sys
from math import radians, sin, isfinite

def read(path):
    data = []
    for line in open(path, encoding="utf-8", errors="ignore"):
        try:
            a, v = line.split("->")[-1].strip().split(",")   # 아두이노 타임스탬프 제거
            a, v = float(a), float(v)
            if isfinite(a) and isfinite(v):
                data.append((a, v))
        except ValueError:
            pass   # 머리글·주석 줄
    return data

def peaks(data, frac=0.08):
    values = sorted(v for _, v in data)
    low = values[:max(3, len(values) // 2)]
    bg = low[len(low) // 2]
    noise = sorted(abs(v - bg) for v in low)[len(low) // 2]
    # 문턱은 가운데(0차) 바깥의 가장 큰 값으로 정한다. 0차가 아주 커도 ±1차가 묻히지 않는다.
    near = [(v, a) for a, v in data if abs(a) <= 8]
    z0 = max(near)[1] if near else 0
    outer = max([v for a, v in data if abs(a - z0) > 8] or [values[-1]])
    th = bg + max(8 * noise, 2, frac * (outer - bg))
    groups, cur, gap = [], [], 0
    for a, v in data:
        if v > th:
            cur.append((a, v))
            gap = 0
        elif cur:
            gap += 1
            if gap > 2:
                groups.append(cur)
                cur = []
    if cur:
        groups.append(cur)
    out = []
    for g in groups:
        if len(g) < 3:
            continue
        top = max(v for _, v in g)
        half = [(a, v - bg) for a, v in g if v - bg >= 0.3 * (top - bg)]   # 윗부분의 무게중심
        w = sum(v for _, v in half)
        out.append((sum(a * v for a, v in half) / w, top))
    return out

def analyze(data, lines_per_mm):
    if not data or not isfinite(lines_per_mm) or lines_per_mm <= 0:
        raise SystemExit("측정값과 격자의 mm당 줄 수를 확인하세요.")
    d = 1e6 / lines_per_mm   # nm
    p = peaks(data)
    zero = [(c, top) for c, top in p if abs(c) <= 8]
    if not zero:
        raise SystemExit("0차 피크가 없습니다. 팔을 정면에 맞추고 다시 스캔하세요.")
    z = min(zero, key=lambda q: (-q[1], abs(q[0])))[0]
    left = sorted((c for c, _ in p if c < z - 4), reverse=True)
    right = sorted(c for c, _ in p if c > z + 4)
    rows = []
    for m, (l, r) in enumerate(zip(left, right), 1):
        if abs((r + l) / 2 - z) > 3:
            raise SystemExit("좌우 비대칭이 3°를 넘습니다. 빠진 피크가 있는지 확인하세요.")
        theta = (r - l) / 2
        rows.append((m, theta, d * sin(radians(theta)) / m, (r + l) / 2 - z))
    return z, rows

if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    z, rows = analyze(read(sys.argv[1]), float(sys.argv[2]))
    print("0차 위치 %.2f도" % z)
    for m, theta, lam, skew in rows:
        note = ""
        if abs(skew) > 0.3:
            note = "  ← 격자가 빔에 수직인지 확인"
        print("%d차: θ = %.2f도, λ = %.1f nm, 좌우 비대칭 %+.2f도%s" % (m, theta, lam, skew, note))
    if not rows:
        print("좌우 짝이 되는 피크가 없습니다. 저항을 키우거나 방을 어둡게 하세요.")

// 마커 네 꼭짓점(픽셀) → 카메라 기준 마커 좌표계 변환(평면 호모그래피 분해).
// 마커 좌표계: X 오른쪽, Y 위, Z 보는 사람 쪽, 원점은 마커 중심, 한 변 = size(m).
// corners: [TL, TR, BR, BL] 픽셀 {x,y}(y는 아래로 증가). f: 초점거리(px), cx·cy: 주점.
// 반환: Three.js 카메라 좌표(x 오른쪽, y 위, -z 앞)로 바꾼 4x4 행렬(열 우선 배열 16개).
export function solveMarkerPose(corners, f, cx, cy, size) {
  const h = size / 2;
  const obj = [[-h, h], [h, h], [h, -h], [-h, -h]];
  // 정규화 카메라 좌표(x 오른쪽, y 아래, z 앞)
  const img = corners.map(c => [(c.x - cx) / f, (c.y - cy) / f]);
  // DLT: 8x8 연립(h33 = 1)
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [X, Y] = obj[i], [u, v] = img[i];
    A.push([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); b.push(u);
    A.push([0, 0, 0, X, Y, 1, -v * X, -v * Y]); b.push(v);
  }
  const s = gauss(A, b);
  if (!s) return null;
  const H = [[s[0], s[1], s[2]], [s[3], s[4], s[5]], [s[6], s[7], 1]];
  let c1 = [H[0][0], H[1][0], H[2][0]], c2 = [H[0][1], H[1][1], H[2][1]], t = [H[0][2], H[1][2], H[2][2]];
  const lam = 1 / Math.hypot(...c1);
  c1 = c1.map(x => x * lam); c2 = c2.map(x => x * lam); t = t.map(x => x * lam);
  if (t[2] < 0) { c1 = c1.map(x => -x); c2 = c2.map(x => -x); t = t.map(x => -x); }
  // 직교화(r1, r2를 대칭적으로 맞춤)
  const dot = (a, b2) => a[0] * b2[0] + a[1] * b2[1] + a[2] * b2[2];
  const norm = a => { const n = Math.hypot(...a); return a.map(x => x / n); };
  const cross = (a, b2) => [a[1] * b2[2] - a[2] * b2[1], a[2] * b2[0] - a[0] * b2[2], a[0] * b2[1] - a[1] * b2[0]];
  const e1 = norm(c1), e2full = c2;
  const sum = norm(e1.map((x, i) => x + norm(e2full)[i]));   // 대각 방향
  const dif = norm(e1.map((x, i) => x - norm(e2full)[i]));
  const k = Math.SQRT1_2;
  const r1 = norm(sum.map((x, i) => k * (x + dif[i])));
  const r2 = norm(sum.map((x, i) => k * (x - dif[i])));
  const r3 = norm(cross(r1, r2));
  // 카메라(x 오른쪽, y 아래, z 앞) → Three(x 오른쪽, y 위, z 뒤): y·z 부호 반전
  const F = v => [v[0], -v[1], -v[2]];
  const R1 = F(r1), R2 = F(r2), R3 = F(r3), T = F(t);
  return [R1[0], R1[1], R1[2], 0, R2[0], R2[1], R2[2], 0, R3[0], R3[1], R3[2], 0, T[0], T[1], T[2], 1];
}

function gauss(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    if (Math.abs(M[p][i]) < 1e-12) return null;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = i + 1; r < n; r++) {
      const m = M[r][i] / M[i][i];
      for (let c = i; c <= n; c++) M[r][c] -= m * M[i][c];
    }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let c = i + 1; c < n; c++) sum -= M[i][c] * x[c];
    x[i] = sum / M[i][i];
  }
  return x;
}

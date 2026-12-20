/* maze.js — 미로 예시: 지금 스테이지 지도에서 "이렇게 쌓으면 길이 빙글빙글 길어져요" 벽 위치를 만든다.
   빈 판(임시 게임)에서 차례로 시험 설치해서, 길을 막지 않고 실제로 가능한 칸만 돌려준다. */
(function (root) {
  'use strict';
  const TD = root.TD;
  /* kind: 'wide' = 기둥 간격 3(포탑을 옆에 놓을 자리), 'tight' = 간격 2(더 촘촘하고 길이 훨씬 길어짐) */
  TD.mazeExample = function (stageNo, kind) {
    const g = TD.create(stageNo, 'easy'); g.gold = 1e9; const base = g.routeLen(), step = kind === 'tight' ? 2 : 3, gap = kind === 'tight' ? 1 : 2;
    const cells = []; let i = 0;
    for (let x = 2; x <= g.COLS - 3; x += step, i++) for (let y = 0; y < g.ROWS; y++) {
      const gapBottom = i % 2 === 0; if (gapBottom ? y >= g.ROWS - gap : y < gap) continue;
      if (g.canPlace('wall', x, y)) continue;                 // 바위·출발/도착·길 막기는 건너뜀
      g.place('wall', x, y); cells.push([x, y]);
    }
    return { cells, len: g.routeLen(), base, kind, route: g.routes()[0] };
  };
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);

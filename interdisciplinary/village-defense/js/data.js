/* data.js — 포탑·적·난이도·스테이지(맵·스토리·웨이브 규칙). 스테이지 추가는 이 파일만 고친다. */
(function (root) {
  'use strict';
  const TD = root.TD = root.TD || {};
  TD.CELL = 40;

  TD.DIFF = {
    easy:   { name: 'Easy',   ko: '쉬움',   hp: 0.33, gold: 1.7, lives: 15, reward: 1.4, color: '#6ccf6c' },
    normal: { name: 'Normal', ko: '보통',   hp: 0.44, gold: 1.35, lives: 12, reward: 1.25, color: '#ffd54a' },
    hard:   { name: 'Hard',   ko: '어려움', hp: 0.5, gold: 1.3, lives: 8,  reward: 1.4, color: '#ff7a5a' },
  };

  /* 적: threat=웨이브 예산 계산용 위험도, speed px/s, mass 상대 질량, fly 공중, armor 직접피해 배율, heat 불 피해 배율, leak 도착 시 목숨 감소 */
  TD.ENEMY = {
    boar:    { name: '멧돼지',     icon: '🐗', hp: 14,  speed: 62, mass: 1,  fly: false, armor: 1,   heat: 1,    reward: 4,  leak: 1, threat: 1,   note: '빠르고 가벼워요. 가벼울수록 충격을 받으면 멀리 밀려요.' },
    wolf:    { name: '늑대',       icon: '🐺', hp: 9,   speed: 88, mass: 1,  fly: false, armor: 1,   heat: 1,    reward: 3,  leak: 1, threat: 1.1, note: '아주 빨라요. 무리로 몰려오니 길게 돌아가는 길로 시간을 벌어요.' },
    eagle:   { name: '독수리',     icon: '🦅', hp: 12,  speed: 70, mass: 1,  fly: true,  armor: 1,   heat: 1,    reward: 5,  leak: 1, threat: 2.6, note: '하늘을 날아 벽을 넘어요. 땅의 함정·투석기·통나무가 안 닿아요.' },
    rhino:   { name: '갑옷 코뿔소', icon: '🦏', hp: 48,  speed: 32, mass: 3,  fly: false, armor: 0.5, heat: 1,    reward: 9,  leak: 2, threat: 3,   note: '두꺼운 갑옷이라 돌·화살이 반만 들어가요. 뾰족한 창(압력)이 잘 통해요.' },
    ice:     { name: '얼음 정령',  icon: '🥶', hp: 28,  speed: 42, mass: 2,  fly: false, armor: 1,   heat: 2,    reward: 7,  leak: 1, threat: 2,   note: '열에 약해요. 불 피해를 두 배로 받아요.' },
    bronze:  { name: '청동 병사',  icon: '🛡️', hp: 36,  speed: 40, mass: 2,  fly: false, armor: 0.6, heat: 0.8,  reward: 8,  leak: 1, threat: 2.5, note: '청동 갑옷을 입었어요. 창끝처럼 좁은 곳에 힘이 모이면 갑옷을 뚫어요.' },
    fspirit: { name: '불 정령',    icon: '👹', hp: 40,  speed: 46, mass: 1.5, fly: false, armor: 1,  heat: 0.12, reward: 9,  leak: 1, threat: 3,   note: '불에서 태어나 열 공격이 거의 안 먹혀요. 돌·통나무·창으로 막아요.' },
    mammoth: { name: '털매머드',   icon: '🦣', hp: 260, speed: 22, mass: 8,  fly: false, armor: 0.6, heat: 1,    reward: 40, leak: 5, threat: 8,   note: '아주 무거워요. 밀어내기는 거의 안 통해요. 느려지게 해 오래 때려요.' },
    chariot: { name: '전차',       icon: '🐎', hp: 42,  speed: 76, mass: 4,  fly: false, armor: 0.8, heat: 1,    reward: 8,  leak: 2, threat: 3.2, note: '빠르면서 무거워요(운동량이 커요). 통나무로는 조금만 밀려요. 멀리서부터 때리세요.' },
    shieldman: { name: '방패병',   icon: '💂', hp: 40,  speed: 36, mass: 2,  fly: false, armor: 1,   heat: 1,    reward: 9,  leak: 1, threat: 3,   shield: 0.25, note: '앞에 든 방패가 앞에서 오는 화살·창·돌을 대부분 막아요. 옆이나 뒤에서 때리세요.' },
    /* 보스 */
    mammothKing: { name: '털매머드 왕', icon: '🦣', boss: true, hp: 650, speed: 20, mass: 14, fly: false, armor: 0.55, heat: 1, reward: 150, leak: 9, threat: 30,
      note: '【보스】 질량이 어마어마해요. 충격량이 같아도 거의 밀리지 않고, 갑옷도 두꺼워요. 느려지게 하고 창과 불로 오래 공략하세요.' },
    fireGiant: { name: '불의 거인', icon: '🌋', boss: true, hp: 900, speed: 24, mass: 6, fly: false, armor: 0.8, heat: 0.1, reward: 200, leak: 9, threat: 40,
      summon: { type: 'wolf', n: 2, every: 7 },
      note: '【보스】 불에는 거의 안 다치고, 7초마다 늑대 둘을 불러내요. 돌·통나무·창으로 힘을 모으세요.' },
    sphinx: { name: '스핑크스', icon: '🦁', boss: true, hp: 800, speed: 21, mass: 10, fly: false, armor: 0.9, heat: 1, reward: 220, leak: 9, threat: 40,
      riddle: 8, weak: ['heat', 'direct', 'pierce'],
      note: '【보스】 약점이 8초마다 바뀌어요(🔥열 → 🪨충격 → 🔱압력). 약점이 아닌 공격은 1/3만 들어가요. 바뀌기 2초 전에 다음 약점이 보여요.' },
  };

  /* 포탑. place='any'. block=길을 막는 벽 역할 */
  TD.TOWER = {
    wall: { name: '돌무더기', icon: '🧱', cost: 5, concept: '길 만들기', base: {}, block: true,
      desc: '싸게 쌓는 벽이에요. 적은 벽을 돌아 가므로, 벽으로 길을 꼬불꼬불 길게 만들수록 포탑이 오래 쏠 수 있어요. 길을 완전히 막으면 설치할 수 없어요.' },
    fire: { name: '불화살', icon: '🔥', cost: 45, concept: '열과 에너지', block: true,
      base: { range: 125, cd: 0.75, dmg: 2.2, burn: 1.6, burnT: 3 },
      desc: '화살에 불을 붙여 쏘면 맞은 적이 3초 동안 불타요. 공중 적도 맞혀요. 얼음 정령은 불 피해를 두 배, 갑옷은 화살 직접 피해를 반만 받아요.',
      up2: { label: '송진 화살 (피해 +50%, 화상 +40%)', mod: { dmg: 1.5, burn: 1.4 } },
      a: { label: '기름 화살 (화상 ×2.2)', mod: { burn: 2.2 } },
      b: { label: '연발 활 (재사용 시간 ×0.5)', mod: { cd: 0.5 } } },
    catapult: { name: '투석기', icon: '🪨', cost: 60, concept: '포물선 운동', block: true,
      base: { range: 140, cd: 1.7, dmg: 13, splash: 50, vh: 150 },
      desc: '포물선으로 돌을 던져 땅 위 적을 범위로 맞혀요. 가는 길을 따라 앞 지점을 겨냥하지만 적이 느려지거나 꺾이면 빗나가요. 공중 적은 못 맞혀요.',
      up2: { label: '큰 돌 (피해 +60%, 범위 +15%)', mod: { dmg: 1.6, splash: 1.15 } },
      a: { label: '확산탄 (범위 ×1.6)', mod: { splash: 1.6 } },
      b: { label: '정밀 투석 (사거리 +30%, 피해 +40%)', mod: { range: 1.3, dmg: 1.4 } } },
    slide: { name: '미끄럼 함정', icon: '🛝', cost: 30, concept: '마찰·빗면', block: false,
      base: { slow: 0.55, dps: 0 },
      desc: '바닥에 깔아요(길을 막지 않아요). 밟고 지나는 땅 위 적이 마찰을 받아 느려져요. 공중 적에게는 소용없어요.',
      up2: { label: '거친 자갈 (속력 배율 0.42)', set: { slow: 0.42 } },
      a: { label: '가시 자갈 (느려짐 + 초당 4 피해)', set: { slow: 0.42, dps: 4 } },
      b: { label: '찐득한 송진 (속력 배율 0.2)', set: { slow: 0.2 } } },
    log: { name: '통나무 굴림', icon: '🪵', cost: 50, concept: '충격량과 운동량', block: true,
      base: { range: 105, cd: 4.5, dmg: 5, J: 110, rad: 34 },
      desc: '통나무를 굴려 적을 뒤로 밀어요. 속도 변화량은 충격량을 질량으로 나눈 값이에요. 게임에서는 그 크기가 클수록 멀리 밀려나요. 공중 적은 못 밀어요.',
      up2: { label: '굵은 통나무 (충격량 +40%)', mod: { J: 1.4, dmg: 1.4 } },
      a: { label: '바위 굴림 (충격량 ×1.8)', mod: { J: 1.8, dmg: 1.6 } },
      b: { label: '연속 굴림 (재사용 시간 ÷2)', mod: { cd: 0.5 } } },
    spear: { name: '투창', icon: '🔱', cost: 55, concept: '압력 (힘÷면적)', block: true,
      base: { range: 150, cd: 1.5, dmg: 16, pierce: 0.6 },
      desc: '뾰족한 창끝에 힘이 좁은 면적으로 모여 압력이 커져요. 갑옷도 잘 뚫어요(갑옷 효과를 60% 무시). 공중 적도 맞혀요.',
      up2: { label: '청동 창끝 (피해 +50%)', mod: { dmg: 1.5 } },
      a: { label: '연발 투창 (재사용 시간 ×0.55)', mod: { cd: 0.55 } },
      b: { label: '장창 (사거리 +40%, 피해 +30%)', mod: { range: 1.4, dmg: 1.3 } } },
    archi: { name: '아르키메데스', icon: '🪞', cost: 160, concept: '빛의 반사·집광', block: true, hero: true,
      base: { range: 190, cd: 8, dur: 2.4, dps: 26, width: 16, beams: 1 },
      desc: '【영웅】 거울로 햇빛을 모아 한 줄로 쏴요(거울로 배를 태웠다는 것은 전해지는 이야기예요). 빛줄기가 지나는 선 위의 적이 모두 열을 받아요(열에 약한 적은 더 아파요, 불 정령엔 거의 안 통해요). 땅·하늘 모두 맞혀요. 맵에 1명만 둘 수 있어요.',
      up2: { label: '큰 거울 (피해 +50%)', mod: { dps: 1.5 } },
      a: { label: '거울 두 장 (빛줄기 2개)', set: { beams: 2 } },
      b: { label: '집광 (피해 ×1.6, 지속 +40%)', mod: { dps: 1.6, dur: 1.4 } } },
    lever: { name: '지레 포', icon: '⚖️', cost: 90, concept: '지레', block: true,
      base: { range: 220, cd: 3, dmg: 34, splash: 28, vh: 230 },
      desc: '긴 지렛대로 무거운 돌을 아주 멀리 던져요. 느리게 쏘지만 한 발이 세고, 범위는 좁아요. 공중 적은 못 맞혀요.',
      up2: { label: '긴 팔 (사거리 +20%, 피해 +30%)', mod: { range: 1.2, dmg: 1.3 } },
      a: { label: '무거운 추 (피해 +70%)', mod: { dmg: 1.7 } },
      b: { label: '빠른 장전 (재사용 시간 ×0.6)', mod: { cd: 0.6 } } },
    crossbow: { name: '도르래 석궁', icon: '🏹', cost: 85, concept: '도르래', block: true,
      base: { range: 165, cd: 2, dmg: 30 },
      desc: '도르래로 센 활시위를 당겨 쏴요. 갑옷을 잘 뚫고 공중 적도 맞혀요. 방패병은 옆·뒤가 보이는 놈을 먼저 골라요.',
      up2: { label: '겹도르래 (피해 +50%)', mod: { dmg: 1.5 } },
      a: { label: '연발 장치 (재사용 시간 ×0.6)', mod: { cd: 0.6 } },
      b: { label: '강철 활 (사거리 +30%, 피해 +35%)', mod: { range: 1.3, dmg: 1.35 } } },
    forge: { name: '대장간', icon: '⚒', cost: 80, concept: '열과 합금', block: true,
      base: { boost: 1.2 },
      desc: '바로 옆 8칸(대각선 포함)의 포탑 피해 +20%. 구리에 주석을 섞은 청동은 구리보다 단단해서 더 좋은 날을 만들어요. 겹쳐도 한 번만 적용되고, 맵에 2개까지예요.' },
    galileo: { name: '갈릴레이', icon: '🔭', cost: 170, concept: '자유 낙하', block: true, hero: true,
      base: { range: 200, cd: 6, dmg: 32, splash: 55, fall: 0.8, balls: 1 },
      desc: '【영웅】 높은 곳에서 무거운 공을 떨어뜨려, 땅 위 적이 가장 많이 모인 곳을 때려요. 공은 무게와 상관없이 같은 시간 만에 떨어져요(공기 저항 무시). 하늘의 적은 못 맞혀요. 피사의 사탑 낙하 실험은 전해지는 이야기예요. 맵에 영웅은 1명만.',
      up2: { label: '큰 공 (피해 +50%)', mod: { dmg: 1.5 } },
      a: { label: '공 두 개 (두 곳 동시)', set: { balls: 2 } },
      b: { label: '더 높은 탑 (피해 +50%, 범위 +25%)', mod: { dmg: 1.5, splash: 1.25 } } },
    newton: { name: '뉴턴', icon: '🍎', cost: 160, concept: '만유인력', block: true, hero: true,
      base: { range: 170, cd: 10, dur: 3.5, slow: 0.45, dps: 6, rad: 60 },
      desc: '【영웅】 적이 있는 곳에 중력장을 만들어 안의 적을 느리게 하고 조금씩 피해를 줘요. 중력은 모든 것에 작용해서 하늘의 적도 느려져요(보스는 조금만). 맵에 영웅은 1명만.',
      up2: { label: '넓은 중력장 (범위 +25%, 피해 +50%)', mod: { rad: 1.25, dps: 1.5 } },
      a: { label: '사과 비 (피해 ×2.5)', mod: { dps: 2.5 } },
      b: { label: '강한 중력 (속력 배율 0.25)', set: { slow: 0.25 } } },
  };
  /* 장비 안내: tip=배치 최적 요소, vs=특히 효과적인 적, why=왜 이 장비가 필요한가 */
  const INFO = {
    wall:     { vs: [], why: '적이 걷는 길을 길게 만들어 다른 포탑이 더 오래 쏘게 해 줘요.', tip: '벽을 한 줄로 길게 세우고 끝에 틈 두 칸을 남기면 적이 틈으로 돌아가요. 다음 줄은 반대쪽에 틈을 남기면 S자 길이 돼요. 출발 칸 바로 앞과 출구 앞은 비워 두세요.' },
    fire:     { vs: ['ice', 'boar', 'eagle'], why: '불에 약한 얼음 정령과 하늘을 나는 독수리를 맞힐 수 있어요.', tip: '길이 사거리 원 안에 길게 들어오는 곳, 특히 벽 바로 옆 길목(꺾이는 모서리 안쪽)에 놓으세요. 적이 오래 머물수록 불이 더 많이 쌓여요.' },
    catapult: { vs: ['boar', 'wolf', 'rhino', 'bronze'], why: '무리 지어 오는 땅 위 적을 범위로 한꺼번에 때려요(공중 적은 못 맞혀요).', tip: '곧게 뻗은 길 옆이 좋아요. 적이 일정한 속도로 직선으로 걸어야 앞 지점을 잘 맞혀요. 길이 꺾이는 바로 앞은 돌이 빗나가기 쉬워요.' },
    slide:    { vs: ['wolf', 'mammoth', 'mammothKing'], why: '아주 빠른 늑대와 너무 무거워 안 밀리는 매머드를 느리게 만들어 다른 포탑이 오래 때리게 해요.', tip: '포탑 사거리 안쪽의 길 위에 깔아요. 느려진 적이 사거리 안에서 오래 머물러요. 한 줄 직선 구간에 여러 개를 이어 깔면 더 느려져요.' },
    log:      { vs: ['wolf', 'boar', 'ice'], why: '가벼운 적을 뒤로 밀어 다시 걷게 만들어 시간을 벌어요(무거운 적은 잘 안 밀려요).', tip: '출구에 가까운 길목, 길이 곧게 열린 곳에 놓으세요. 적 뒤에 벽이 있으면 덜 밀려요. 밀려난 적이 다시 사거리를 지나가게 되어 효과가 커져요.' },
    archi:    { vs: ['ice', 'boar', 'eagle'], why: '영웅 아르키메데스는 거울로 햇빛을 모아 한 줄로 쏘아요. 줄 위에 늘어선 적을 한꺼번에 태워요.', tip: '곧게 뻗은 긴 길 끝에서 길을 바라보게 두세요. 빛줄기가 길을 따라 길게 겹칠수록 많이 맞아요. 사거리가 길어서 출구 가까이 두면 마지막 방어선이 돼요.' },
    lever:    { vs: ['chariot', 'rhino'], why: '빠르고 무거운 전차를 멀리서부터 때릴 수 있어요.', tip: '사거리가 아주 길어요. 길이 여러 번 지나가는 곳이 보이는 자리에 두고, 곧은 길을 노리면 잘 맞아요.' },
    crossbow: { vs: ['shieldman', 'eagle', 'bronze'], why: '앞을 방패로 막는 방패병의 옆과 뒤를 골라 쏴요.', tip: '길이 꺾이는 모퉁이 바깥이나 직선 길의 옆에 두면 적의 옆구리가 자주 보여요.' },
    forge:    { vs: [], why: '대장간은 스스로 쏘지 않고, 옆에 붙은 포탑을 더 강하게 만들어요.', tip: '포탑이 여러 개 모인 곳 한가운데에 두세요. 대각선까지 8칸이 효과를 받고, 강해진 포탑에는 ✨표시가 붙어요.' },
    galileo:  { vs: ['boar', 'wolf', 'bronze'], why: '영웅 갈릴레이는 높은 곳에서 공을 떨어뜨려, 무리 지은 땅 위 적을 한꺼번에 때려요.', tip: '길이 여러 번 지나가는 한가운데에 두면 적이 뭉친 곳을 골라 때려요. 벽으로 접은 S자 길 안쪽이 좋아요.' },
    newton:   { vs: ['eagle', 'wolf'], why: '영웅 뉴턴의 중력장은 빠른 늑대와 하늘의 독수리까지 느리게 만들어요.', tip: '다른 포탑의 사거리가 겹치는 길 위를 사거리에 넣으세요. 느려진 적이 오래 맞아요.' },
    spear:    { vs: ['rhino', 'bronze', 'fspirit', 'eagle'], why: '갑옷이 두꺼운 적과 불이 안 통하는 불 정령, 하늘의 독수리를 한 마리씩 뚫어요.', tip: '사거리가 길어서 길이 길게 보이는 자리가 좋아요. 갑옷 적이 들어오는 첫 구간을 노리면 오래 맞혀요. 길목마다 한두 개씩 흩어 놓으세요.' },
  };
  for (const k in INFO) Object.assign(TD.TOWER[k], INFO[k]);
  TD.TKEYS = ['wall', 'fire', 'catapult', 'slide', 'log', 'spear', 'lever', 'crossbow', 'forge', 'archi', 'galileo', 'newton'];
  TD.HEROES = ['archi', 'galileo', 'newton'];
  TD.HERO_GEM = { galileo: 8, newton: 10 };      // 아르키메데스는 스테이지 5를 깨면 합류

  /* ---------- 스테이지 (시대 ①: 신석기·청동기, 1~10) ----------
     map: '.'풀 '#'바위(못 지음·못 지남) 'W'연못(못 지음·못 지남) 'm'진흙(느려짐) 'S'출발 'E'도착
     towers: 이 스테이지에서 새로 열리는 포탑. pool: [적, 처음 나오는 웨이브]. goal: 별3 조건 */
  const ERA1 = [
    { n: 1, name: '첫 사냥', concept: '열과 에너지', startGold: 200, towers: ['wall', 'fire'], pool: [['boar', 1], ['ice', 9]],
      map: ['............', '............', 'S...........', '............', '............', '...........E', '............', '............'],
      goal: { t: 'walls', max: 14, txt: '돌무더기를 14개 이하로 쓰기' },
      intro: [['불쇠(대장장이)', '움집 마을에 첫 사냥철이 왔어. 그런데 대장간 옆 「시공의 문」이 덜컹거려…'], ['불쇠', '굶주린 멧돼지들이 몰려와! 돌무더기로 길을 길게 꼬아 놓고, 불화살로 막자.']],
      card: '불이 붙은 화살은 화학 에너지가 열에너지가 돼요. 맞은 적이 계속 타며 열을 받아 피해가 쌓여요. 얼음 정령은 열에 약해요.',
      outro: [['불쇠', '해냈다! 불은 어둠도 짐승도 물리쳐 주는구나. 그런데 문 너머에서 또 소리가…']] },
    { n: 2, name: '던지는 돌', concept: '포물선 운동', startGold: 230, towers: ['catapult'], pool: [['boar', 1], ['wolf', 5], ['ice', 11]],
      map: ['..............', '..#...........', 'S.............', '..............', '......##......', '.............E', '..............', '...........#..', '..............'],
      goal: { t: 'noType', type: 'fire', txt: '불화살 없이 클리어' },
      intro: [['불쇠', '돌을 던지는 막대기를 만들었어. 공중에서 둥글게 날아가는 걸 포물선이라고 해.'], ['불쇠', '움직이는 적은 앞을 보고 던져야 맞아. 적이 느려지거나 꺾이면 빗나간다고!']],
      card: '던진 돌은 수평으로는 일정한 속도, 수직으로는 중력으로 가속돼요. 그래서 포물선을 그려요. 움직이는 목표는 도착할 위치를 예측해야 해요.',
      outro: [['불쇠', '돌이 딱 앞에 떨어졌어! 던진 돌의 길이 눈에 보이는 것 같아.']] },
    { n: 3, name: '미끄러운 길', concept: '마찰과 빗면', startGold: 240, towers: ['slide'], pool: [['boar', 1], ['wolf', 6], ['rhino', 10], ['ice', 14]],
      map: ['..............', '..............', 'S...mmmm......', '....mmmm......', '..............', '......mmmm...E', '......mmmm....', '..............', '..............'],
      goal: { t: 'noLeak', txt: '한 마리도 놓치지 않기' },
      intro: [['불쇠', '이 진흙탕을 봐. 짐승들이 푹푹 빠져서 느려져. 바닥이 거칠수록 마찰이 커지거든.'], ['불쇠', '거친 자갈을 깔아 더 느리게 만들자. 느려진 적은 더 오래 맞아!']],
      card: '운동 마찰력의 크기는 접촉면의 재질과 상태에 따라 달라져요. 운동 마찰 계수가 같다면 수직 항력이 클수록 운동 마찰력도 커져요. 진흙과 자갈 함정이 그 예예요.',
      outro: [['불쇠', '느리게 만드는 것도 큰 힘이구나. 그런데 문 너머에 늑대 울음소리가…']] },
    { n: 4, name: '굴러라 통나무', concept: '충격량과 운동량', startGold: 250, towers: ['log'], pool: [['boar', 1], ['wolf', 4], ['rhino', 7], ['ice', 11], ['eagle', 17]],
      map: ['......#.......', '..............', 'S.............', '.......#......', '..............', '..#..........E', '..............', '.....#........', '..............'],
      goal: { t: 'walls', max: 18, txt: '돌무더기를 18개 이하로 쓰기' },
      intro: [['불쇠', '이번엔 통나무야! 굴러서 부딪치면 짐승을 뒤로 밀어낼 수 있어.'], ['불쇠', '가벼운 늑대는 멀리 날아가지만, 무거운 코뿔소는 잘 안 밀려. 질량 때문이야.']],
      card: '충격량(평균 알짜힘×작용 시간)이 같으면 속도 변화는 질량에 반비례해요. 가벼운 적은 멀리 밀리고 무거운 적은 조금 밀려요. 밀어내기는 가벼운 적에게 효과적이에요.',
      outro: [['불쇠', '밀어내서 길을 벌었어! 그런데 저 산 너머에 거대한 그림자가…']] },
    { n: 5, name: '털매머드 왕', concept: '질량과 관성', boss: 'mammothKing', budget: 0.75, startGold: 280, towers: [], pool: [['boar', 1], ['wolf', 3], ['rhino', 6], ['ice', 10], ['eagle', 14]],
      map: ['................', '................', 'S...............', '......##........', '......##...mm...', '..mm............', '...mm...........', '..mm.........#..', '................', '...............E'],
      goal: { t: 'noLeak', txt: '매머드 왕 포함 한 마리도 놓치지 않기' },
      intro: [['불쇠', '땅이 울린다… 털매머드 왕이다! 20번째 파도에 올 거야.'], ['불쇠', '왕은 너무 무거워서 통나무로 밀어도 꿈쩍 안 해. 느리게 하고, 창과 불로 오래 공략하자!']],
      card: '질량이 크면 관성(운동 상태를 유지하려는 성질)도 커서 힘을 줘도 속도가 잘 안 변해요. 그래서 거대한 매머드는 밀기가 어려워요.',
      outro: [['불쇠', '왕을 쓰러뜨렸다! 문이 활짝 열렸어. 이제 청동기 마을로 가 보자!']] },
    { n: 6, name: '창의 끝', concept: '압력', startGold: 280, towers: ['spear'], pool: [['boar', 1], ['rhino', 1], ['bronze', 5], ['wolf', 8], ['ice', 12], ['eagle', 15]],
      map: ['S...............', '................', '....##..........', '....##.......#..', '................', '...............E', '................', '..#.......##....', '................', 'S...............'],
      goal: { t: 'noType', type: 'catapult', txt: '투석기 없이 클리어' },
      intro: [['불쇠', '청동기 마을이다! 청동으로 뾰족한 창끝을 만들었어.'], ['불쇠', '같은 힘도 끝이 좁으면 압력이 훨씬 커져. 두꺼운 갑옷도 뚫을 수 있지!']],
      card: '압력 = 힘 ÷ 면적. 같은 힘을 아주 좁은 면적에 주면 압력이 매우 커져요. 창끝·못·칼날이 날카로운 이유예요.',
      outro: [['불쇠', '갑옷이 뚫리는구나! 이제 하늘에서 오는 놈들만 막으면…']] },
    { n: 7, name: '하늘의 습격', concept: '날개와 사거리', startGold: 300, towers: [], pool: [['boar', 1], ['eagle', 1], ['bronze', 4], ['wolf', 7], ['rhino', 9], ['ice', 13]],
      map: ['................', '......WW........', 'S.....WW........', '......WW...m....', '................', '..........WW...E', '..m.......WW....', '..m.............', '................', '................'],
      goal: { t: 'walls', max: 20, txt: '돌무더기를 20개 이하로 쓰기' },
      intro: [['불쇠', '이번엔 독수리떼야! 연못도 벽도 넘어 직선으로 날아와.'], ['불쇠', '땅의 함정과 돌은 안 닿아. 불화살과 창으로 하늘을 지키자.']],
      card: '날아다니는 적은 길을 따르지 않고 직선으로 이동해요. 벽으로 길을 꼬아도 소용없으니, 날아오는 직선 위에 사거리가 닿는 포탑이 필요해요.',
      outro: [['불쇠', '하늘도 지켰다! 청동의 불꽃 쪽에서 이상한 열기가…']] },
    { n: 8, name: '청동의 불꽃', concept: '열과 합금', startGold: 300, towers: ['forge'], pool: [['boar', 1], ['bronze', 1], ['wolf', 4], ['eagle', 7], ['rhino', 9], ['ice', 12], ['fspirit', 16]],
      map: ['........S.......', '................', '..##........##..', '..##........##..', 'S..............E', '...mmm.....mmm..', '...mmm.....mmm..', '..##........##..', '..##........##..', '................'],
      goal: { t: 'noLeak', txt: '한 마리도 놓치지 않기' },
      intro: [['불쇠', '구리와 주석을 섞으면 청동이 돼. 합금은 원래 금속보다 단단하지!'], ['불쇠', '그런데 저 불 정령은 뭐지? 불화살이 안 먹혀… 돌과 창으로 막아야겠어.']],
      card: '구리에 주석을 섞으면 원자층이 서로 미끄러지기 어려워져 구리보다 단단한 청동이 돼요. 청동 병사의 갑옷이 단단한 이유예요.',
      outro: [['불쇠', '힘들었지만 막았어. 그런데 정령들의 우두머리가 가까워졌다…']] },
    { n: 9, name: '불의 정령', concept: '열 면역과 상성', startHint: '불 정령은 열에 면역이에요! 🔥불화살 말고 🔱투창·🪨투석기·🪵통나무로 막아요. 투창은 길이 길게 보이는 자리에, 15웨이브부터는 하늘 직선에도 한두 개.', startGold: 320, towers: [], pool: [['fspirit', 1], ['wolf', 1], ['bronze', 3], ['rhino', 6], ['ice', 9], ['eagle', 15]],
      map: ['S.................', '..................', '...WW......WW.....', '...WW......WW.....', '..................', '.......mmm.......E', '..................', '...WW......WW.....', '...WW......WW.....', '..................', 'S.................'],
      goal: { t: 'noType', type: 'fire', txt: '불화살 없이 클리어' },
      intro: [['불쇠', '불 정령 무리야! 불에서 태어나 불은 아무 소용 없어.'], ['불쇠', '이럴 땐 열이 아니라 힘으로 막아야 해. 상대의 성질에 맞는 무기를 골라!']],
      card: '효과적인 공격은 상대의 성질에 따라 달라요. 게임에서 열에 강한 적은 불 피해를 적게 받으니 충격과 압력 같은 역학적 방법이 낫습니다.',
      outro: [['불쇠', '정령들이 물러났어. 하지만 불의 거인이 깨어난다고!']] },
    { n: 10, name: '불의 거인', concept: '에너지 보존', boss: 'fireGiant', startGold: 340, towers: [], pool: [['boar', 1], ['wolf', 1], ['bronze', 3], ['fspirit', 6], ['rhino', 8], ['eagle', 13], ['ice', 14], ['mammoth', 17]],
      map: ['..................', '.##..........##...', '.##..........##...', '..................', 'S........mm.......', '........mmmm.....E', 'S........mm.......', '..................', '.##..........##...', '.##..........##...', '..................'],
      goal: { t: 'noLeak', txt: '불의 거인 포함 한 마리도 놓치지 않기' },
      intro: [['불쇠', '불의 거인이 온다! 7초마다 늑대를 불러내고 불도 안 먹혀.'], ['불쇠', '거인을 쓰러뜨리면 첫 번째 시대가 끝나. 모든 포탑을 모아 길을 꼬아 막아내자!']],
      card: '고립계의 총에너지는 일정해요(에너지 보존). 예를 들어 물체가 바닥에서 미끄러지다 마찰로 멈추면 운동 에너지는 주로 물체와 바닥의 내부 에너지로 바뀌어요.',
      outro: [['불쇠', '해냈다! 첫 번째 시대를 지켰어. 시공의 문이 다음 시대로 열린다…']] },
  ];
  /* ---------- 시대 ②: 고대 문명 (11~) ----------
     rec: 장비 칸이 모자랄 때 추천하는 순서(벽 제외). sand: 진흙 칸을 모래로 그린다.
     역사 내용은 시공의 문이 여러 시대를 섞는다는 설정이며, 사용자 확인 전 */
  const ERA2 = [
    { n: 11, hpK: 0.92, name: '피라미드 공사장', concept: '빗면과 일', sand: true, startGold: 380, towers: [], pool: [['boar', 1], ['wolf', 3], ['bronze', 6], ['rhino', 9], ['eagle', 12], ['chariot', 1]],
      map: ['..................', '....#........#....', 'S.......mmm.......', '.......mmmmm......', '....#.............', '.................E', '....#.............', '.......mmmmm......', 'S.......mmm.......', '....#........#....', '..................'],
      goal: { t: 'walls', max: 24, txt: '돌무더기를 24개 이하로 쓰기' },
      intro: [['불쇠(대장장이)', '시공의 문 너머는 모래 벌판이야. 돌을 끌어 올리는 긴 비탈길이 보여!'], ['불쇠', '여러 시대가 뒤섞였는지 전차까지 달려와. 빠르고 무거우니 벽으로 길을 길게 접자.']],
      card: '빗면을 쓰면 더 작은 힘으로 물건을 올릴 수 있지만 그만큼 긴 거리를 움직여야 해요. 마찰이 없다면 한 일(힘×거리)은 곧바로 들어 올릴 때와 같아요. 피라미드에 비탈길을 썼다는 것은 추정이에요.',
      outro: [['불쇠', '전차를 막았어! 저기 누군가 긴 막대로 바위를 움직이고 있는데?']] },
    { n: 12, hpK: 0.78, rec: ['lever', 'spear', 'fire', 'catapult', 'slide', 'log', 'forge'], name: '지레의 힘', concept: '지레', sand: true, startGold: 400, towers: ['lever'], pool: [['boar', 1], ['rhino', 1], ['bronze', 3], ['wolf', 5], ['eagle', 9], ['ice', 12], ['chariot', 1]],
      map: ['S.................', '..................', '..##.......##.....', '..##.......##.....', '..................', 'S................E', '........##........', '..................', '...##........##...', '...##........##...', '..................'],
      goal: { t: 'noType', type: 'catapult', txt: '투석기 없이 클리어' },
      intro: [['아르키메데스', '어서 오게. 이곳은 내가 사는 시라쿠사라네. 긴 지렛대만 있으면 무거운 것도 움직일 수 있지.'], ['불쇠', '지레로 돌을 던지는 포를 만들었어. 아주 멀리까지 날아가!']],
      card: '지레: 시계 방향과 반시계 방향의 돌림힘(힘의 크기×받침점에서 힘의 작용선까지의 수직 거리)이 같으면 회전 평형이에요. 지레 포는 짧은 팔을 큰 힘으로 조금 당겨 긴 팔 끝을 멀리, 빠르게 움직여요. 힘을 덜 들이는 지레는 더 긴 거리를 움직여야 해서 어느 쪽이든 일은 같아요(마찰 무시).',
      outro: [['아르키메데스', '훌륭하네. 그런데 방패를 든 병사들이 오고 있다는군.']] },
    { n: 13, hpK: 1.15, rec: ['lever', 'spear', 'fire', 'catapult', 'slide', 'log', 'forge'], name: '방패의 벽', concept: '힘의 방향', sand: true, startGold: 420, towers: [], pool: [['boar', 1], ['wolf', 4], ['chariot', 7], ['rhino', 10], ['shieldman', 1]],
      map: ['..................', '....#.....#.......', 'S...#.....#.......', '....#.....#.......', '....#.....#.......', '.................E', '....#.....#.......', '....#.....#.......', 'S...#.....#.......', '....#.....#.......', '..................'],
      startHint: '방패병은 앞에서 오는 공격을 거의 막아요(방패 표시 쪽). 길 옆이나 지나간 뒤를 때리는 자리에 포탑을 두세요. 벽으로 길을 꺾으면 옆구리가 드러나요.',
      goal: { t: 'noLeak', txt: '한 마리도 놓치지 않기' },
      intro: [['아르키메데스', '저 방패는 앞에서는 뚫기 어렵네. 힘은 크기만이 아니라 방향이 중요하지.'], ['불쇠', '길을 꺾어서 옆구리를 노리자!']],
      card: '힘은 크기와 방향을 가진 양(벡터)이에요. 옆이나 뒤에서 작용하면 방패가 막아 주지 못해요.',
      outro: [['아르키메데스', '옆을 잘 노렸군. 이번엔 도르래를 써 보겠나?']] },
    { n: 14, hpK: 0.85, rec: ['crossbow', 'lever', 'spear', 'fire', 'catapult', 'slide', 'log', 'forge'], name: '도르래 석궁', concept: '도르래', sand: true, startGold: 440, towers: ['crossbow'], pool: [['boar', 1], ['bronze', 1], ['wolf', 4], ['eagle', 6], ['chariot', 8], ['rhino', 10], ['ice', 13], ['shieldman', 1]],
      map: ['..................', 'S.................', '..##....##....##..', '..##....##....##..', '..................', '.................E', '..................', '..##....##....##..', '..##....##....##..', 'S.................', '..................'],
      goal: { t: 'walls', max: 26, txt: '돌무더기를 26개 이하로 쓰기' },
      intro: [['아르키메데스', '도르래를 여러 개 엮으면 무거운 배도 혼자 끌 수 있다고들 하지.'], ['불쇠', '그럼 아주 센 활시위도 당길 수 있겠네! 방패병의 옆을 골라 쏘는 석궁이야.']],
      card: '움직도르래를 쓰면 줄을 당기는 힘은 줄지만 당겨야 하는 줄의 길이는 늘어나요. 그래서 일은 같아요(마찰·도르래 무게 무시). 천천히 감아 센 활시위를 당길 수 있어요.',
      outro: [['아르키메데스', '저 너머에 수수께끼를 내는 짐승이 있다네. 조심하게.']] },
    { n: 15, hpK: 0.72, rec: ['crossbow', 'lever', 'fire', 'spear', 'catapult', 'slide', 'log', 'forge'], name: '스핑크스', concept: '열·충격·압력', boss: 'sphinx', sand: true, startGold: 500, towers: [], pool: [['boar', 1], ['wolf', 1], ['bronze', 3], ['ice', 9], ['eagle', 11], ['shieldman', 5], ['chariot', 7]],
      map: ['..................', '..##..........##.E', '..##..........##..', '..................', 'S.......##........', '........##........', 'S.......##........', '..................', '..##..........##..', '..##..........##.E', '..................'],
      startHint: '스핑크스는 약점이 8초마다 바뀌어요: 🔥열(불화살) → 🪨충격(투석기·지레 포·통나무) → 🔱압력(투창·석궁). 세 가지를 모두 갖추세요. 도착지가 두 곳이에요.',
      goal: { t: 'noLeak', txt: '스핑크스 포함 한 마리도 놓치지 않기' },
      intro: [['아르키메데스', '저 짐승의 몸은 때마다 성질이 바뀐다네. 머리 위 표시를 보게.'], ['불쇠', '불, 충격, 압력… 세 가지를 모두 준비해야 해!']],
      card: '같은 공격도 상대의 상태에 따라 효과가 달라요. 열은 온도 차이로 전달되는 에너지, 충격력은 짧은 시간 동안 작용하는 큰 힘, 압력은 단위 면적에 수직으로 작용하는 힘(힘÷면적)이에요.',
      outro: [['아르키메데스', '수수께끼를 풀었군! 이제 강 건너에서 배들이 온다네…(다음 이야기는 준비 중이에요)']] },
  ];
  /* 마을 에너지: 적이 도착하면 (적마다 정해진 값만큼) 줄어든다. 0이 되면 패배. 스테이지·난이도별로 지정 */
  const LIVES = { 1: [15, 12, 8], 2: [15, 12, 8], 3: [15, 12, 8], 4: [15, 12, 8], 5: [18, 15, 10], 6: [15, 12, 8], 7: [15, 12, 8], 8: [15, 12, 8], 9: [15, 12, 8], 10: [20, 16, 10], 11: [15, 12, 8], 12: [15, 12, 8], 13: [15, 12, 8], 14: [15, 12, 8], 15: [18, 15, 10] };
  const ALL = ERA1.concat(ERA2);
  ALL.forEach(s => { const l = LIVES[s.n]; s.lives = { easy: l[0], normal: l[1], hard: l[2] }; });
  TD.STAGES = ALL;
  TD.ERAS = [{ id: 1, name: '① 신석기·청동기', from: 1, to: 10 }, { id: 2, name: '② 고대 문명', from: 11, to: 20 }];
  TD.stage = n => TD.STAGES[n - 1];
  /* 이 스테이지에서 처음 나오는 적(앞 스테이지에 없던 적) */
  TD.newEnemies = n => { const seen = new Set(); for (let i = 0; i < n - 1; i++) TD.STAGES[i].pool.forEach(p => seen.add(p[0])); const st = TD.STAGES[n - 1]; const out = st.pool.map(p => p[0]).filter(t => !seen.has(t)); if (st.boss) out.push(st.boss); return out; };
  /* 스테이지까지 열린 포탑(누적) */
  TD.towersFor = n => { const s = new Set(); for (let i = 0; i < n; i++) for (const t of TD.STAGES[i].towers) s.add(t); return TD.TKEYS.filter(k => s.has(k)); };

  /* 장비 칸: 벽·영웅 포함 8칸. 넘으면 고르고(picked), 고른 적이 없으면 추천 순서(rec) */
  TD.SLOTS = 8;
  TD.loadout = (n, hero, picked) => {
    const all = TD.towersFor(n), max = TD.SLOTS - (hero ? 1 : 0); if (all.length <= max) return all;
    const want = (picked && picked.length ? picked : TD.STAGES[n - 1].rec || []).filter(k => k !== 'wall' && all.includes(k));
    const set = new Set(['wall', ...(picked && picked.length ? want : want.concat(all)).slice(0, max - 1)]);
    return all.filter(k => set.has(k));
  };

  /* ---------- 웨이브 생성: 20웨이브 ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  TD.WAVE_N = 20;
  /* 전투 중 스킬(학자의 기술) — 보석으로 해금, 3칸 장착, 쿨다운 */
  TD.BSKILL = {
    bolt:   { name: '번개', icon: '⚡', cd: 40, cost: 3, concept: '전기 방전', desc: '출구에 가장 가까운 적 5마리를 번개로 쳐요(체력 50%, 보스는 8%).' },
    meteor: { name: '운석', icon: '☄', cd: 45, cost: 5, concept: '포물선 운동', target: true, desc: '누른 곳에 운석이 떨어져요. 범위 안 모든 적(공중도) 체력 40%, 보스는 8%. 떨어지는 데 0.9초 걸려요.' },
    freeze: { name: '얼어붙은 시간', icon: '❄', cd: 55, cost: 5, concept: '시간 지연', desc: '5초 동안 모든 적의 속도가 0.3배로 느려져요.' },
    heal:   { name: '수리', icon: '🔧', cd: 80, cost: 4, concept: '에너지 보존', uses: 2, desc: '마을 에너지를 2 회복해요(한 스테이지에 2번까지).' },
  };
  TD.BKEYS = ['bolt', 'meteor', 'freeze', 'heal'];
  TD.BSLOTS = 3;
  /* 상점: 소모품(금화, 다음 판 시작 때 자동 사용)·장비(보석, 2칸 장착) / 다이아는 전투 중에 바로 쓴다 */
  TD.SHOP = {
    start: { name: '시작 지원', icon: '🎒', cur: 'gold', cost: 120, kind: 'use', gold: 60, desc: '다음 판을 금화 +60으로 시작해요.' },
    fence: { name: '튼튼한 울타리', icon: '🚧', cur: 'gold', cost: 150, kind: 'use', life: 3, desc: '다음 판의 마을 에너지 +3.' },
    lens:  { name: '렌즈', icon: '🔎', cur: 'gem', cost: 4, kind: 'gear', mod: { fire: { range: 1.1 }, archi: { range: 1.1 } }, desc: '빛을 모아 겨눠요. 불화살·아르키메데스 사거리 +10%.' },
    whet:  { name: '숫돌', icon: '🔪', cur: 'gem', cost: 4, kind: 'gear', mod: { spear: { dmg: 1.1 } }, desc: '날이 좁아지면 압력이 커져요. 투창 피해 +10%.' },
    sling: { name: '가죽 투석끈', icon: '🧵', cur: 'gem', cost: 4, kind: 'gear', mod: { catapult: { range: 1.1 } }, desc: '같은 각속도로 돌리면 회전 반지름이 클수록 돌의 속력이 커져요. 투석기 사거리 +10%.' },
    weight:{ name: '무게추', icon: '⚓', cur: 'gem', cost: 4, kind: 'gear', mod: { log: { J: 1.15 } }, desc: '속력이 같으면 질량이 클수록 운동량의 크기가 커져요. 통나무가 미는 충격량 +15%.' },
  };
  TD.SKEYS = ['start', 'fence', 'lens', 'whet', 'sling', 'weight'];
  TD.GSLOTS = 2;
  /* ===== 성장(M2): 플레이어 레벨 → 스킬 포인트 → 스킬, 금화 → 포탑 숙련 ===== */
  TD.xpNeed = lv => 40 + 40 * lv;
  TD.SKILLS = [
    { id: 'b1', br: '🔨 건설', name: '넉넉한 출발', desc: '스테이지 시작 금화 +8%', per: 0.08 },
    { id: 'b2', br: '🔨 건설', name: '싼 재료', desc: '포탑·벽 설치 비용 −3%', per: 0.03 },
    { id: 'c1', br: '⚔ 전투', name: '날카로운 날', desc: '모든 포탑 피해 +3%', per: 0.03 },
    { id: 'c2', br: '⚔ 전투', name: '멀리 보기', desc: '모든 포탑 사거리 +3%', per: 0.03 },
    { id: 'w1', br: '📖 지혜', name: '약탈 솜씨', desc: '적을 잡으면 금화 +4%', per: 0.04 },
    { id: 'w2', br: '📖 지혜', name: '느긋한 준비', desc: '웨이브 사이 정리 시간 +4초', per: 4 },
  ];
  TD.SKILL_MAX = 3;
  TD.MASTERY = ['fire', 'catapult', 'log', 'spear', 'lever', 'crossbow', 'archi', 'galileo', 'newton'];      // 숙련할 수 있는 포탑(피해 +3%/단계)
  TD.MASTERY_MAX = 5;
  TD.masteryCost = lv => [80, 160, 260, 380, 520][lv] || 0;

  TD.RELEASE = { stages: 15, diffs: ['easy', 'normal', 'hard'] };           // 게시 범위. 파트별로 넓혀 간다
  /* 적응: 직전 웨이브에서 땅 위 적에게 준 피해가 한 종류(열·충격·압력)에 치우치면(share 초과, full에서 최대) 땅 위 적이 그 종류를 덜 받는다.
     치우친 정도에 비례하고 연속될수록 세진다(ramp). 1·2스테이지는 무기가 1~2가지라 제외. warn 웨이브를 끝내면 예고, from 웨이브부터 적용 */
  TD.ADAPT = { stage: 3, warn: 4, from: 7, window: 1, share: 0.65, full: 0.95, ramp: [0.6, 0.4, 0.2, 0.1, 0.05],
    kind: { heat: { name: '열', gear: '젖은 가죽', asGear: '젖은 가죽으로', icon: '💧', why: '물이 증발하면서 열을 빼앗아요' },
      pierce: { name: '압력', gear: '겹방패', asGear: '겹방패로', icon: '🪖', why: '힘이 넓은 면적에 나뉘어 압력이 작아져요' },
      direct: { name: '충격', gear: '짚 갑옷', asGear: '짚 갑옷으로', icon: '🌾', why: '충돌 시간이 길어져 충격력이 작아져요' } } };
  TD.KIND = { fire: 'heat', archi: 'heat', catapult: 'direct', lever: 'direct', log: 'direct', galileo: 'direct', spear: 'pierce', crossbow: 'pierce' };   // 화면에 보이는 공격 종류
  TD.KNAME = { heat: '🔥열', direct: '🪨충격', pierce: '🔱압력' };
  TD.TUNE = { budget: 1.2, reward: 0.75, hp: 1.1, grow: 0.17 };     // 난이도 곡선 조절값(밸런스 시험용)
  TD.genWave = function (st, w) {          // → [[type, n, gap], ...]
    const r = rng(st.n * 1000 + w), pool = st.pool.filter(p => p[1] <= w).map(p => p[0]);
    const E = TD.ENEMY, big = w === 20, budget = TD.TUNE.budget * (st.budget || 1) * (3 + 1.2 * w + 0.5 * st.n) * (big ? 1.3 : 1) * (w % 5 === 0 ? 1.1 : 1);
    const out = [];
    const add = (type, share) => { const n = Math.max(1, Math.round(budget * share / E[type].threat)); out.push([type, n, Math.max(0.5, (1.35 - 0.02 * w) * 62 / Math.max(30, E[type].speed) * 0.9 + 0.35)]); };
    if (big && st.boss) { out.push([st.boss, 1, 1]); const e = pool.filter(t => !E[t].fly).slice(-2); e.forEach(t => add(t, 0.35)); return out; }
    if (w % 5 === 0 && w < 20) {           // 특수 웨이브
      const kind = w / 5;
      const fast = pool.filter(t => E[t].speed >= 85 || E[t].fly), heavy = pool.filter(t => E[t].threat >= 3);
      if (kind === 1 && pool.includes('wolf')) { add('wolf', 1.0); return out; }
      if (kind === 2 && pool.includes('eagle')) { add('eagle', 0.9); return out; }
      if (kind === 3 && heavy.length) { add(heavy[Math.floor(r() * heavy.length)], 0.9); return out; }
      if (fast.length) { add(fast[Math.floor(r() * fast.length)], 0.9); return out; }
    }
    const k = w < 4 ? 1 : 2, newest = pool.slice(-2), picks = [];
    picks.push(newest[newest.length - 1]);
    if (k === 2) { const rest = pool.filter(t => t !== picks[0]); picks.push(rest.length ? rest[Math.floor(r() * rest.length)] : picks[0]); }
    const uniq = [...new Set(picks)];
    uniq.forEach(t => add(t, 1 / uniq.length));
    return out;
  };
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);

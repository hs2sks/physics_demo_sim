/* 장을 마치면 서린의 궤짝에서 나오는 옛 편지(길이 끊기기 전에 왔고 답장하지 못한 것. 마을끼리는 아직 단절):
   게임에 없던 새 상황에 배운 것을 써 본다. 틀려도 벌점 없음 */
window.Quiz = (() => {
const S = window.Story, $ = id => document.getElementById(id);
/* opts 의 첫 번째가 답(보일 때 섞는다) */
const LETTERS = {
  0: { from: '갯마을의 옛 편지', intro: '“우리는 소금을 바가지로 셈합니다. 셈을 도와주세요.”', qs: [
    { q: '1 L 병으로 물을 네 번 부으면 바가지 하나가 가득 찹니다. 소금 1 L는 1.2 kg입니다. 소금 <b>25바가지</b>는 몇 kg일까요?', opts: ['120 kg', '30 kg', '100 kg', '125 kg'], why: '바가지 하나는 4 L, 25바가지는 100 L, 100 L × 1.2 = 120 kg. 개수 → 부피 → 질량 차례로 바꿉니다.' },
    { q: '같은 항아리를 네 번 달았더니 31.2, 31.4, 36.8, 31.3 kg이 나왔습니다. 셋째 번에는 뚜껑돌이 얹혀 있었습니다. 항아리의 질량으로 무엇을 적을까요?', opts: ['31.3 kg', '32.7 kg', '36.8 kg', '31.2 kg'], why: '튀는 값의 까닭(뚜껑돌)을 알았으니 빼고, 나머지 셋의 평균 31.3 kg을 적습니다.' },
    { q: '“우리는 25바가지, 윗집은 20자루를 냈으니 우리가 더 냈다.” 가장 먼저 확인할 것은?', opts: ['바가지 하나와 자루 하나의 양을 같은 단위로 잰다', '누가 먼저 냈는지 묻는다', '바가지 수를 다시 센다', '목소리가 큰 쪽의 말을 따른다'], why: '단위가 다르면 개수의 크기는 아무것도 말해 주지 않습니다.' }
  ] },
  1: { from: '고원마을의 옛 편지', intro: '“우리 골목에도 배앓이가 돕니다. 어느 샘부터 살펴야 할까요?”', qs: [
    { q: '서쪽 샘은 80명이 쓰고 8명이 앓습니다. 아래 샘은 200명이 쓰고 14명이 앓습니다. 먼저 의심할 샘은?', opts: ['서쪽 샘', '아래 샘', '둘이 똑같다', '환자 수만으로 정해진다'], why: '100명당 서쪽 10명, 아래 7명입니다. 환자 수는 아래가 많지만 비율은 서쪽이 높습니다. 비율은 첫 단서이고, 원인은 더 확인해야 합니다.' },
    { q: '언덕 위 물통의 물 표면이 마당 꼭지보다 <b>8 m</b> 높습니다. 꼭지를 잠갔을 때 압력(바깥 공기 압력에 더해진 값)은 약 얼마일까요?', opts: ['78 kPa', '8 kPa', '178 kPa', '785 kPa'], why: '멈춘 물은 1 m에 약 9.8 kPa. 8 × 9.8 ≈ 78 kPa. 통의 너비나 관의 길이는 들어가지 않습니다.' },
    { q: '우리 마을은 해발 <b>2500 m</b>입니다. 천에 걸러 맑아진 물을 어떻게 해야 할까요?', opts: ['팔팔 3분 끓인다', '맑으니 그냥 마신다', '팔팔 1분 끓이면 충분하다', '한 번 더 거르기만 한다'], why: '[사실] 높은 곳은 기압이 낮아 물이 더 낮은 온도에서 끓습니다. 미국 CDC는 약 2000 m보다 높으면 3분을 권합니다.' }
  ] },
  2: { from: '등대지기의 옛 편지', intro: '“우리도 달력과 하늘이 어긋난 것 같습니다. 몇 가지만 알려 주세요.”', qs: [
    { q: '등대에서 떨어뜨린 돌이 <b>2초</b> 뒤에 땅에 닿았습니다. 공기는 없다고 치고, 처음 1초에 4.9 m 떨어집니다. 등대 높이는?', opts: ['19.6 m', '9.8 m', '4.9 m', '39.2 m'], why: '처음부터의 거리는 시간의 제곱에 비례합니다. 4.9 × 2² = 19.6 m.' },
    { q: '우리는 한 해를 늘 365일로 셉니다. 1년이 실제로 365.2422일이라면 <b>100년</b> 뒤 달력은 하늘과 약 며칠 어긋날까요?', opts: ['약 24일', '약 1일', '약 100일', '어긋나지 않는다'], why: '해마다 0.2422일씩, 100년이면 약 24일입니다. 그래서 날수를 끼워 넣습니다.' },
    { q: '옛 기록에 “400 km 위의 우주 정거장에서는 물방울이 떠다닌다. 중력이 없기 때문”이라고 적혀 있습니다. 맞을까요?', opts: ['틀렸다. 정거장과 물방울이 함께 떨어지고 있다', '맞다. 그 높이에는 중력이 없다', '틀렸다. 공기가 물방울을 받쳐 준다', '알 수 없다. 가 보지 않았으므로'], why: '[사실] 400 km 위의 중력은 땅의 약 89 %입니다. 옆으로 빠르게 가며 함께 떨어지므로 떠 보입니다.' }
  ] },
  3: { from: '얼음골 지기의 옛 편지', intro: '“올해도 더위에 눈이 다 녹았습니다. 까닭을 좀 일러 주세요.”', qs: [
    { q: '같은 천으로 지은 <b>흰 옷</b>과 <b>검은 옷</b>을 햇볕에 널었습니다. 한참 두면 어떻게 될까요?', opts: ['검은 옷이 더 높은 온도에서 멈춘다', '검은 옷은 끝없이 뜨거워진다', '두 옷은 결국 같은 온도가 된다', '흰 옷이 더 뜨거워진다'], why: '검은 것은 더 많이 받습니다. 뜨거워질수록 내보내는 것도 늘어, 받는 만큼이 되는 온도에서 멈춥니다.' },
    { q: '눈이 녹아 흙이 드러난 들판은 눈밭보다 <b>빨리 데워집니다</b>. 가장 큰 까닭은?', opts: ['흙은 햇빛을 덜 되돌려 더 많이 흡수한다', '흙이 스스로 열을 만든다', '눈은 햇빛을 모두 흡수한다', '들판이 해에 더 가까워진다'], why: '새 눈은 햇빛의 약 0.8을 되돌립니다. 흙이 드러나면 더 흡수하고, 그 열이 둘레의 눈을 더 녹입니다.' },
    { q: '바람 없는 밤입니다. <b>구름 낀 밤</b>과 <b>맑은 밤</b>, 어느 아침이 더 추울까요?', opts: ['맑은 밤 다음 아침', '구름 낀 밤 다음 아침', '둘은 언제나 같다', '별이 안 보이는 밤 다음 아침'], why: '[사실] 구름은 땅이 내는 적외선을 흡수해 일부를 아래로 다시 보냅니다. 맑으면 그 몫이 적어 땅이 더 식습니다.' }
  ] }
};
const done = (G, ch) => G.flags['q.' + ch] != null && G.flags['q.' + ch] <= LETTERS[ch].qs.length;
function open(ch, G, save, then = () => {}) {
  const L = LETTERS[ch]; let i = 0, right = 0;
  const finish = () => { G.flags['q.' + ch] = Math.max(right, done(G, ch) ? G.flags['q.' + ch] : 0); save(); S.close(); then(); };
  const show = () => {
    const q = L.qs[i], order = q.opts.map((_, k) => k).sort(() => Math.random() - 0.5); let tried = false, answered = false;
    S.modal(`✉ ${L.from} (${i + 1}/${L.qs.length})`, `${i ? '' : `<p class="clue">${L.intro}<br><span class="small">서린의 궤짝에 답 없이 남아 있던 편지</span></p>`}<p>${q.q}</p><div style="display:flex;flex-direction:column;gap:6px;margin:8px 0">${order.map(k => `<button data-act="a" data-k="${k}" style="min-height:44px">${q.opts[k]}</button>`).join('')}</div><div class="react" id="react"></div><div class="btns"></div>`, {
      a: b => {
        if (answered) return;
        if (+b.dataset.k !== 0) { tried = true; b.disabled = true; $('react').textContent = '다시 따져 보자.'; SFX.play('wrong'); return; }
        answered = true; if (!tried) right++; SFX.play('solve');
        document.querySelectorAll('#modal [data-act="a"]').forEach(x => { x.disabled = x !== b; });
        $('react').innerHTML = `<span style="color:#a9e6ac">${q.why}</span>`;
        document.querySelector('#modal .mbody > .btns').innerHTML = `<button class="primary" data-act="n">${i < L.qs.length - 1 ? '다음 ▶' : '답 적어 두기'}</button>`;
      },
      n: () => { if (++i < L.qs.length) return show(); finish(); S.toast(`다음 사람을 위해 답을 적어 두었다. 한 번에 맞힌 것 ${right}/${L.qs.length}`); }
    }, { onClose: then });
  };
  show();
}
/* 장 끝: 아직 안 풀었으면 권하고, 아니면 바로 다음으로 */
function offer(ch, G, save, then) {
  if (done(G, ch)) return then();
  S.modal('✉ 서린의 궤짝', `<p>서린이 남긴 궤짝에서 <b>${LETTERS[ch].from}</b>가 나왔다. 길이 끊기기 전에 온 것인데 답이 없다. 방금 배운 것으로 답을 적어 볼까? (짧은 문제 3개 · 벌점 없음)</p><div class="btns"><button class="primary" data-act="y">풀어 보기</button><button data-act="later">나중에</button></div><p class="small">나중에 첫 화면의 ‘편지’에서 풀 수 있다.</p>`, { y: () => open(ch, G, save, then), later: () => { S.close(); then(); } }, { onClose: then });
}
return { LETTERS, open, offer, done };
})();

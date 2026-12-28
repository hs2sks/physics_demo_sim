// 3D 전시관 배경음악: 바흐 CC0 녹음 3곡(music/)을 차례로 반복한다. 입장 단추를 누를 때 시작(브라우저가 소리 자동 재생을 막기 때문).
// 켬/끔 기억(localStorage 'museumBgm'), 작품을 크게 보는 동안은 소리를 낮추고, 탭이 가려지면 멈춘다.
// 음량은 슬라이더(0~100, 기본 45, localStorage 'museumBgmVol'). 아이폰은 Audio.volume을 무시하므로 Web Audio의 GainNode로 조절한다.
const TRACKS = ['music/prelude1.mp3', 'music/aria.mp3', 'music/var25.mp3'].map(t => new URL(t, import.meta.url).href), DEFAULT = 45, DUCK = 0.27;   // DUCK: 작품을 열었을 때 음량에 곱하는 값
export function initBgm(btn, slider) {
  const a = new Audio(); a.preload = 'none';
  let level = +localStorage.getItem('museumBgmVol'); if (!(level >= 0 && level <= 100) || localStorage.getItem('museumBgmVol') === null) level = DEFAULT;
  let ctx = null, gain = null;
  let i = 0, on = localStorage.getItem('museumBgm') !== 'off', started = false, ducked = false;
  const label = () => { btn.textContent = on ? '🎵 음악 끄기' : '🔇 음악 켜기'; btn.setAttribute('aria-pressed', String(on)); };
  const target = () => level / 100 * (ducked ? DUCK : 1);
  const vol = () => { if (gain) gain.gain.setTargetAtTime(target(), ctx.currentTime, 0.05); else a.volume = Math.min(1, target()); };
  const wire = () => {   // 사용자 동작 안에서 한 번만 연결한다
    if (ctx || !(window.AudioContext || window.webkitAudioContext)) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); ctx.createMediaElementSource(a).connect(gain); gain.connect(ctx.destination); a.volume = 1; gain.gain.value = target(); }
    catch (e) { ctx = gain = null; }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { });
  };
  const load = () => { a.src = TRACKS[i % TRACKS.length]; };
  const play = () => { wire(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { }); vol(); a.play().catch(() => { }); };   // 막히면 조용히 넘어간다(단추로 다시 켤 수 있음)
  a.addEventListener('ended', () => { i++; load(); play(); });
  a.addEventListener('error', () => { if (started && on && ++i < TRACKS.length * 2) { load(); play(); } });
  btn.addEventListener('click', () => { on = !on; localStorage.setItem('museumBgm', on ? 'on' : 'off'); label(); if (on) { started = true; if (!a.getAttribute('src')) load(); play(); } else a.pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) a.pause(); else if (on && started && a.getAttribute('src')) play(); });
  if (slider) { slider.value = level; slider.addEventListener('input', () => { level = +slider.value; localStorage.setItem('museumBgmVol', String(level)); slider.setAttribute('aria-valuetext', level + '%'); vol(); }); }
  vol(); label();
  return {
    start() { if (started) return; started = true; if (on) { load(); play(); } },   // 입장 단추 같은 사용자 동작 안에서 부른다
    duck(v) { ducked = v; vol(); },
    state: () => ({ src: a.getAttribute('src'), paused: a.paused, t: a.currentTime, vol: gain ? gain.gain.value : a.volume, level, web: !!gain, on }),   // 점검용
  };
}

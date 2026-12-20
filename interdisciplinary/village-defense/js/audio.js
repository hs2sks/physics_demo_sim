/* audio.js — 효과음·배경음(WebAudio 합성, 파일 없음). 첫 터치 때 시작하고, 설정은 이 기기에 저장한다. */
(function (root) {
  'use strict';
  const TD = root.TD, K = 'vd.td.audio';
  let ctx = null, master = null, sfxGain = null, bgmGain = null, noiseBuf = null, timer = null, track = null, step = 0, nextT = 0;
  const set = (() => { try { return Object.assign({ bgm: true, sfx: true }, JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { return { bgm: true, sfx: true }; } })();
  const save = () => { try { localStorage.setItem(K, JSON.stringify(set)); } catch (e) {} };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = set.sfx ? 0.5 : 0; sfxGain.connect(master);
    bgmGain = ctx.createGain(); bgmGain.gain.value = set.bgm ? 0.16 : 0; bgmGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  /* 톤: 주파수 f→f2 로 미끄러지며 dur 초 동안, 파형 type */
  function tone(out, t, f, dur, type, vol, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(out, t, dur, vol, fc, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf;
    f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const S = {                                           // 효과음 정의
    click:   t => tone(sfxGain, t, 520, 0.05, 'square', 0.12),
    place:   t => { tone(sfxGain, t, 330, 0.07, 'square', 0.2); tone(sfxGain, t + 0.07, 495, 0.09, 'square', 0.2); },
    error:   t => tone(sfxGain, t, 150, 0.16, 'sawtooth', 0.2, 90),
    upgrade: t => [392, 523, 659, 784].forEach((f, i) => tone(sfxGain, t + i * 0.06, f, 0.1, 'square', 0.16)),
    sell:    t => { tone(sfxGain, t, 988, 0.06, 'square', 0.14); tone(sfxGain, t + 0.06, 1319, 0.12, 'square', 0.14); },
    fire:    t => { noise(sfxGain, t, 0.12, 0.25, 2600, 0.8); tone(sfxGain, t, 900, 0.1, 'sawtooth', 0.05, 300); },
    rock:    t => tone(sfxGain, t, 220, 0.14, 'triangle', 0.3, 110),
    boom:    t => { noise(sfxGain, t, 0.28, 0.4, 260, 0.7); tone(sfxGain, t, 120, 0.22, 'triangle', 0.3, 45); },
    log:     t => { noise(sfxGain, t, 0.35, 0.35, 170, 0.6); tone(sfxGain, t, 90, 0.3, 'triangle', 0.25, 60); },
    spear:   t => { noise(sfxGain, t, 0.09, 0.2, 4200, 1.2); tone(sfxGain, t, 1400, 0.1, 'triangle', 0.1, 500); },
    hit:     t => tone(sfxGain, t, 260, 0.04, 'square', 0.06),
    kill:    t => { tone(sfxGain, t, 700, 0.06, 'square', 0.12, 1000); },
    leak:    t => { tone(sfxGain, t, 400, 0.3, 'sawtooth', 0.28, 90); },
    summon:  t => { tone(sfxGain, t, 200, 0.3, 'sawtooth', 0.2, 500); },
    boss:    t => { tone(sfxGain, t, 110, 0.6, 'sawtooth', 0.3, 80); tone(sfxGain, t + 0.35, 82, 0.7, 'sawtooth', 0.3, 65); },
    wave:    t => { tone(sfxGain, t, 262, 0.14, 'square', 0.2); tone(sfxGain, t + 0.15, 392, 0.14, 'square', 0.2); tone(sfxGain, t + 0.3, 523, 0.3, 'square', 0.22); },
    clear:   t => [523, 659, 784, 1047].forEach((f, i) => tone(sfxGain, t + i * 0.09, f, 0.16, 'square', 0.18)),
    win:     t => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(sfxGain, t + i * 0.13, f, 0.22, 'square', 0.2)),
    lose:    t => [392, 349, 311, 262].forEach((f, i) => tone(sfxGain, t + i * 0.22, f, 0.3, 'sawtooth', 0.22)),
  };
  const lastT = {};
  function sfx(name) {
    if (!set.sfx || !init() || !S[name]) return;
    const now = ctx.currentTime, gap = name === 'hit' ? 0.07 : name === 'kill' ? 0.04 : 0.025;
    if (lastT[name] && now - lastT[name] < gap) return; lastT[name] = now; S[name](now);
  }

  /* 배경음: 16스텝 반복. 베이스·멜로디(음계 반음 수, null=쉼) */
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const TRACKS = {
    menu:   { bpm: 84, root: 57, bass: [0, null, 7, null, 5, null, 7, null, 0, null, 7, null, 3, null, 5, null], mel: [12, null, 15, null, 14, null, null, null, 12, null, 10, null, 7, null, null, null], wave: 'triangle', mv: 0.9 },
    battle: { bpm: 126, root: 57, bass: [0, 0, 12, 0, 3, 3, 15, 3, 5, 5, 17, 5, 7, 7, 19, 7], mel: [12, null, 15, 12, 17, null, 15, null, 14, null, 12, 10, 12, null, null, 7], wave: 'square', mv: 0.55 },
    boss:   { bpm: 148, root: 52, bass: [0, 0, 0, 12, 0, 0, 1, 13, 0, 0, 0, 12, 3, 3, 1, 1], mel: [12, 13, 12, null, 15, 13, 12, null, 17, 16, 15, null, 13, 12, 13, null], wave: 'sawtooth', mv: 0.4 },
  };
  function sched() {
    if (!track) return;
    const T = TRACKS[track], dur = 60 / T.bpm / 2;
    while (nextT < ctx.currentTime + 0.25) {
      const i = step % 16, b = T.bass[i], m = T.mel[i];
      if (b != null) tone(bgmGain, nextT, N(T.root + b - 12), dur * 0.9, 'triangle', 0.5);
      if (m != null) tone(bgmGain, nextT, N(T.root + m), dur * 1.6, T.wave, T.mv * 0.5);
      if (track !== 'menu' && i % 4 === 2) noise(bgmGain, nextT, 0.04, 0.12, 6000, 1);
      nextT += dur; step++;
    }
  }
  function music(name) {
    if (track === name) return; track = name; step = 0;
    if (!init()) return; nextT = ctx.currentTime + 0.05;
    if (!timer) timer = setInterval(sched, 90);
  }
  function stopMusic() { track = null; }
  function apply() { if (!ctx) return; sfxGain.gain.value = set.sfx ? 0.5 : 0; bgmGain.gain.value = set.bgm ? 0.16 : 0; }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

  TD.audio = { init, sfx, music, stopMusic, set, toggle(k) { set[k] = !set[k]; save(); apply(); return set[k]; } };
})(window);

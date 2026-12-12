/* 배경음·효과음: 파일 없이 Web Audio로 만든다. 첫 누름 뒤에 소리가 난다. */
window.SFX = (() => {
  const KEY = 'crstory.sound';
  let set = { bgm: true, sfx: true };
  try { Object.assign(set, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  let ac = null, out, music, fx, meter, timer = 0, step = 0, next = 0;
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ac) {
      ac = new AC(); meter = ac.createAnalyser(); out = ac.createGain(); out.gain.value = 0.5; out.connect(meter); meter.connect(ac.destination);
      music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out); apply();
      next = ac.currentTime + 0.1; timer = setInterval(schedule, 120);
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  }
  const apply = () => { if (!ac) return; music.gain.value = set.bgm ? 0.5 : 0; fx.gain.value = set.sfx ? 0.9 : 0; };
  function tone(freq, t, dur, { type = 'square', vol = 0.2, dest = fx, to = 0, attack = 0.005 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  /* 배경음: 느린 8마디 (Am – F – C – G), 낮은 베이스와 띄엄띄엄한 선율 */
  const CHORDS = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
  const TUNE = [76, 0, 0, 72, 0, 74, 0, 0, 72, 0, 0, 69, 0, 0, 0, 0, 67, 0, 72, 0, 0, 76, 0, 0, 74, 0, 0, 71, 0, 67, 0, 0];
  const BEAT = 0.42;
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + 0.05; // 멈췄다 돌아왔을 때 밀린 음을 몰아 내지 않는다
    while (next < ac.currentTime + 0.35) {
      if (set.bgm) {
        const ch = CHORDS[Math.floor(step / 8) % 4], i = step % 8;
        if (i === 0) tone(hz(ch[0]), next, BEAT * 7.5, { type: 'triangle', vol: 0.22, dest: music, attack: 0.2 });
        if (i % 2 === 0) tone(hz(ch[1 + (i / 2) % 3]), next, BEAT * 1.8, { type: 'sine', vol: 0.09, dest: music, attack: 0.05 });
        if (TUNE[step % 32]) tone(hz(TUNE[step % 32]), next, BEAT * 2.2, { type: 'square', vol: 0.025, dest: music, attack: 0.04 });
      }
      step++; next += BEAT;
    }
  }
  const SOUNDS = {
    click: t => tone(660, t, 0.05, { vol: 0.08 }),
    key: t => tone(880, t, 0.035, { vol: 0.06 }),
    step: t => tone(150, t, 0.05, { type: 'triangle', vol: 0.12, to: 80 }),
    pour: t => { for (let i = 0; i < 6; i++) tone(500 + i * 90 + Math.random() * 60, t + i * 0.045, 0.07, { type: 'sine', vol: 0.12, to: 900 }); },
    wrong: t => { tone(196, t, 0.16, { vol: 0.16 }); tone(147, t + 0.15, 0.28, { vol: 0.16 }); },
    solve: t => [72, 76, 79, 84].forEach((n, i) => tone(hz(n), t + i * 0.09, 0.3, { vol: 0.14 })),
    item: t => { tone(hz(79), t, 0.08, { vol: 0.12 }); tone(hz(86), t + 0.08, 0.18, { vol: 0.12 }); },
    door: t => { tone(90, t, 1.1, { type: 'sawtooth', vol: 0.14, to: 55, attack: 0.1 }); [60, 67, 72].forEach((n, i) => tone(hz(n), t + 0.7 + i * 0.16, 0.6, { type: 'triangle', vol: 0.2 })); },
    tick: t => tone(1300, t, 0.025, { type: 'triangle', vol: 0.2 })
  };
  const play = name => { if (ac && ac.state === 'running' && set.sfx) SOUNDS[name](ac.currentTime + 0.005); };
  function toggle(k) { set[k] = !set[k]; try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) {} init(); apply(); return set[k]; }
  addEventListener('pointerdown', init, true); addEventListener('keydown', init, true);
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (!b || b.dataset.act === 'pour') return; play(b.closest('.keys') ? 'key' : 'click'); }, true);
  return { play, toggle, on: k => set[k], state: () => ac && ac.state, level: () => { if (!meter) return 0; const a = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(a); return Math.max(...a.map(Math.abs)); },
    buttons: () => `<button data-act="bgm">🎵 배경음 ${set.bgm ? '켬' : '끔'}</button><button data-act="sfx">🔔 효과음 ${set.sfx ? '켬' : '끔'}</button>` };
})();

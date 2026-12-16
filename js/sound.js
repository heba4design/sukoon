// المؤثرات والجو العام ونبضات اللغز، كلها مولّدة في المتصفح بلا ملفات.
const Sound = (() => {
  let ctx, master, amb, muted = false, morse = [], voice = null;
  try { muted = localStorage.getItem('sukoon:mute') === '1'; } catch {}
  function boot() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    amb = ctx.createGain(); amb.gain.value = muted ? 0 : 1; amb.connect(master);
    // ريح
    const n = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate), d = n.getChannelData(0);
    let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
    const s = ctx.createBufferSource(); s.buffer = n; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.8;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 190; lfo.connect(lg).connect(f.frequency);
    const g = ctx.createGain(); g.gain.value = 0.16; s.connect(f).connect(g).connect(amb); s.start(); lfo.start();
    // طنين المحطة
    const h = ctx.createOscillator(), hg = ctx.createGain(); h.type = 'sine'; h.frequency.value = 55; hg.gain.value = 0.03; h.connect(hg).connect(amb); h.start();
  }
  function tone(f, at, len, vol = 0.12, type = 'sine', out = amb) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.setValueAtTime(vol, t + len - 0.012); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); return o;
  }
  const fx = {
    click: () => tone(900, 0, 0.03, 0.05, 'square'),
    ok: () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.35, 0.08)),
    bad: () => { tone(110, 0, 0.3, 0.16, 'sawtooth'); tone(104, 0.02, 0.35, 0.12, 'sawtooth'); },
    knock: () => [0, .28].forEach(t => { tone(78, t, .13, .5, 'triangle'); tone(150, t, .05, .25, 'square'); }),
    door: () => { for (let i = 0; i < 9; i++) tone(150 + i * 13 + (i % 2) * 22, i * .055, .06, .035, 'sawtooth'); tone(70, .55, .12, .3, 'triangle'); },
    msg: () => { tone(1250, 0, 0.06, 0.05); tone(1650, 0.08, 0.06, 0.05); }
  };
  function stopMorse() { morse.forEach(o => { try { o.stop(); } catch {} }); morse = []; }
  function playMorse(m, unit, end) {
    boot(); stopVoice(); stopMorse();
    const line = (letters, f) => { let t = 0.2; for (const l of letters) { for (const c of l) { const u = c === '.' ? 1 : 3; morse.push(tone(f, t, unit * u, 0.13, 'sine', master)); t += unit * (u + 1); } t += unit * 4; } return t; };
    const T = Math.max(line(m.low, 262), line(m.hi, 988)), run = morse;
    setTimeout(() => { if (morse === run) end?.(); }, T * 1000);
  }
  function stopVoice() { if (voice) { voice.pause(); voice = null; } }
  function playVoice(id, onend) {
    boot(); stopMorse(); stopVoice();
    const a = voice = new Audio('audio/' + id + '.mp3');
    a.onended = () => { if (voice === a) voice = null; onend?.(true); };
    a.onerror = () => onend?.(false);
    a.play().catch(() => onend?.(false)); return a;
  }
  return {
    boot, playMorse, stopMorse, playVoice, stopVoice,
    fx: k => { if (ctx && !muted) fx[k]?.(); },
    get muted() { return muted; },
    toggle() { boot(); muted = !muted; amb.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.2); try { localStorage.setItem('sukoon:mute', muted ? '1' : '0'); } catch {} return muted; },
    hush(on) { if (ctx) amb.gain.setTargetAtTime(on || muted ? 0 : 1, ctx.currentTime, 0.8); }
  };
})();

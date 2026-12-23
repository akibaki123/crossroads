// The small sounds of the house, made here, all of them under what is there already: glasses that touch, a drop in the sink, a car up in the street, a step in the snow, the cat.
import { kitOf } from '../sound/thump.js';
export function charmSounds(snd) {
  const K = kitOf(snd), R = Math.random, go = (x, z, near, f) => { const s = K.ready(); if (s) f(s.ctx(), s.spot(x, z, near), s.ctx().currentTime + 0.002); }; let purr = null;
  return {
    ring: (x, z, k = 1) => go(x, z, 1.6, (A, g, T) => { for (let i = 0; i < 6; i++) { const f = 2300 + R() * 2600, t = T + 0.03 + R() * 0.22; K.tone(A, g, f, t, 0.35 + R() * 0.3, 'sine', 0.011 * k); K.tone(A, g, f * 2.71, t, 0.12, 'sine', 0.004 * k); } }),
    drip: (x, z) => go(x, z, 1.0, (A, g, T) => { K.tone(A, g, 620 + R() * 160, T, 0.05, 'sine', 0.045, 1500); K.tone(A, g, 1500, T + 0.045, 0.07, 'sine', 0.012, 1100); }),
    car: (x, z) => go(x, z, 2.4, (A, g, T) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); s.buffer = snd().noise(); s.loop = true; F.type = 'lowpass'; F.frequency.setValueAtTime(140, T); F.frequency.linearRampToValueAtTime(520, T + 2.4); F.frequency.linearRampToValueAtTime(130, T + 5); e.gain.setValueAtTime(0.0001, T); e.gain.linearRampToValueAtTime(0.13, T + 2.4); e.gain.linearRampToValueAtTime(0.0001, T + 5); s.connect(F); F.connect(e); e.connect(g); s.start(T, R()); s.stop(T + 5.1); }),
    crunch: (x, z) => go(x, z, 1.5, (A, g, T) => { for (let i = 0; i < 4; i++) K.hiss(A, g, T + i * 0.022 + R() * 0.01, 0.03, 0.02, 1500 + R() * 900, 1.1); }),
    hook: (x, z) => go(x, z, 1.2, (A, g, T) => { K.hiss(A, g, T, 0.12, 0.03, 700, 0.9); K.tone(A, g, 900, T + 0.05, 0.03, 'triangle', 0.02, 600); }),
    frame: (x, z) => go(x, z, 1.4, (A, g, T) => { K.hiss(A, g, T, 0.1, 0.05, 900, 1.6); K.tone(A, g, 190, T + 0.1, 0.06, 'sine', 0.05, 120); }),
    strum: (x, z) => go(x, z, 1.2, (A, g, T) => { [146.8, 196, 246.9].forEach((f, i) => { K.tone(A, g, f, T + i * 0.045, 1.6, 'triangle', 0.02 - i * 0.004); K.tone(A, g, f * 2, T + i * 0.045, 0.8, 'sine', 0.007); }); }),
    paws: (x, z) => go(x, z, 1.0, (A, g, T) => { K.tone(A, g, 120, T, 0.06, 'sine', 0.05, 70); K.hiss(A, g, T, 0.04, 0.02, 500, 0.8); }),
    // she purrs: one low trembling hiss, on while somebody stays with her (k 0..1)
    purr(k, x, z) { const s = K.ready(); if (!s || (!purr && k <= 0)) return; const A = s.ctx(); if (!purr) { const n = A.createBufferSource(), F = A.createBiquadFilter(), m = A.createGain(), e = A.createGain(), o = A.createOscillator(), d = A.createGain(), b = A.createOscillator(), w = A.createGain(); n.buffer = s.noise(); n.loop = true; F.type = 'lowpass'; F.frequency.value = 210; m.gain.value = 0.5; o.frequency.value = 25; d.gain.value = 0.5; o.connect(d); d.connect(m.gain); n.connect(F); F.connect(m); w.gain.value = 0.75; b.frequency.value = 0.42; const q = A.createGain(); q.gain.value = 0.25; b.connect(q); q.connect(w.gain); m.connect(w); w.connect(e); e.gain.value = 0; e.connect(s.out); n.start(); o.start(); b.start(); purr = e; }
      const L = s.ears, D = Math.hypot(x - L.x, z - L.z); purr.gain.setTargetAtTime(k * 0.16 / (1 + (D / 0.8) ** 2), A.currentTime, 0.4); },
  };
}

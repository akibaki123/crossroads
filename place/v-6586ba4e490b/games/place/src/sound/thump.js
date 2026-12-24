// Blows, made here: the punching machine and a shoved cabinet. snd: () => the place's sound (sound.js: ctx, spot, noise); everything comes from a spot in the house.
export function kitOf(snd) {
  const S = () => (typeof snd === 'function' ? snd() : snd), ready = () => { const s = S(); return s && s.on ? s : null; };
  const tone = (A, to, f, t0, dur, type, g, f2) => { const o = A.createOscillator(), e = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur); e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(g, t0 + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(e); e.connect(to); o.start(t0); o.stop(t0 + dur + 0.02); };
  const hiss = (A, to, t0, dur, g, f, q = 0.8, type = 'bandpass', f2) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), e = A.createGain(); s.buffer = S().noise(); F.type = type; F.frequency.setValueAtTime(f, t0); if (f2) F.frequency.exponentialRampToValueAtTime(f2, t0 + dur); F.Q.value = q; e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(g, t0 + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(F); F.connect(e); e.connect(to); s.start(t0, Math.random()); s.stop(t0 + dur + 0.02); };
  return { ready, tone, hiss };
}
export function boxSounds(snd, x, z) {
  const K = kitOf(snd), go = (near, f) => { const s = K.ready(); if (s) f(s.ctx(), s.spot(x, z, near), s.ctx().currentTime + 0.002); };
  let hum = null;
  return {
    // a fist in leather: the slap, the weight under it, the arm's spring and the tin round it. k 0..1
    hit: (k, w = 0) => go(2.6, (A, g, T) => { if (w > 0.15) { K.hiss(A, g, T + 0.015, 0.22, 0.32 * w, 2400, 1.1, 'bandpass', 900); K.tone(A, g, 420, T + 0.03, 0.3, 'triangle', 0.05 * w, 300); } K.hiss(A, g, T, 0.05 + 0.03 * k, 0.3 + 0.45 * k, 1500 - 500 * k, 0.7); K.hiss(A, g, T, 0.12, 0.35 + 0.4 * k, 420, 0.8, 'lowpass'); K.tone(A, g, 150 - 30 * k, T, 0.16 + 0.12 * k, 'sine', 0.35 + 0.4 * k, 44); if (k > 0.25) { K.tone(A, g, 212, T + 0.02, 0.35, 'triangle', 0.05 * k, 196); K.hiss(A, g, T + 0.03, 0.25, 0.07 * k, 2600, 2.5); } }),
    whiff: () => go(1.8, (A, g, T) => K.hiss(A, g, T, 0.2, 0.09, 500, 0.9, 'bandpass', 1900)),
    latch: (k) => go(2, (A, g, T) => { K.hiss(A, g, T, 0.04, 0.12 + 0.16 * k, 1900, 1.4); K.tone(A, g, 330, T, 0.07, 'square', 0.035 + 0.03 * k, 180); K.tone(A, g, 95, T, 0.12, 'sine', 0.16 * k + 0.05, 52); }),
    drop: () => go(1.8, (A, g, T) => { K.tone(A, g, 140, T, 0.45, 'sawtooth', 0.018, 90); K.hiss(A, g, T + 0.3, 0.06, 0.09, 1100, 1.2); K.tone(A, g, 120, T + 0.31, 0.1, 'sine', 0.1, 60); }),
    creak: () => go(1.3, (A, g, T) => { K.tone(A, g, 610, T, 0.11, 'sawtooth', 0.007, 540); K.tone(A, g, 930, T + 0.05, 0.08, 'triangle', 0.009, 840); }),
    // he holds it: a breath taken in, kept, let out with the blow; the blood in his ears and the arm's hum under it, louder the fuller
    hold: (on) => go(1.8, (A, g, T) => { if (on) K.hiss(A, g, T, 0.32, 0.05, 1100, 1.1, 'bandpass', 2100); else K.hiss(A, g, T, 0.26, 0.09, 1500, 0.9, 'bandpass', 600); }),
    strain(k) {
      const s = K.ready(); if (!s) return; const A = s.ctx(); if (!hum) { if (!(k > 0)) return; const o = A.createOscillator(), o2 = A.createOscillator(), F = A.createBiquadFilter(), e = A.createGain(), m = A.createOscillator(), mg = A.createGain(), b = A.createGain(); o.type = 'sawtooth'; o2.type = 'sine'; F.type = 'lowpass'; e.gain.value = 0; mg.gain.value = 0.35; m.connect(mg); mg.connect(b.gain); o.connect(F); o2.connect(F); F.connect(b); b.connect(e); e.connect(s.out); for (const q of [o, o2, m]) q.start(); hum = { o, o2, F, e, m, beat: 0 }; }
      const T = A.currentTime; hum.e.gain.setTargetAtTime(k > 0 ? 0.02 + 0.13 * k : 0, T, k > 0 ? 0.06 : 0.02); hum.o.frequency.setTargetAtTime(41 + 20 * k, T, 0.08); hum.o2.frequency.setTargetAtTime(62 + 30 * k, T, 0.08); hum.F.frequency.setTargetAtTime(120 + 260 * k, T, 0.08); hum.m.frequency.setTargetAtTime(8 + 7 * k, T, 0.05);
      if (k > 0 && T > hum.beat) { hum.beat = T + 0.62 - 0.22 * Math.min(1, k); for (const [d, v] of [[0, 1], [0.13, 0.6]]) K.tone(A, s.out, 62, T + d, 0.13, 'sine', (0.1 + 0.2 * k) * v, 40); }
    },
    tick: (k) => go(1.9, (A, g, T) => K.tone(A, g, 330 * 2 ** (k * 2), T, 0.055, 'square', 0.032)),
    end: (v) => go(2.4, (A, g, T) => { const N = v >= 800 ? [523, 659, 784, 1047, 784, 1047, 1319] : v >= 500 ? [523, 659, 784, 1047] : v >= 200 ? [523, 659] : [294, 277, 262, 233]; N.forEach((f, i) => { K.tone(A, g, f, T + i * (v < 200 ? 0.17 : 0.095), v < 200 ? 0.2 : 0.16, v < 200 ? 'sawtooth' : 'square', v < 200 ? 0.03 : 0.045); if (v >= 800) K.tone(A, g, f / 2, T + i * 0.095, 0.16, 'triangle', 0.05); }); if (v >= 800) for (let i = 0; i < 3; i++) K.tone(A, g, 1760, T + 0.75 + i * 0.12, 0.3, 'sine', 0.05); }),
  };
}
// a cabinet shoved: glass, coins and a dull knock
export function shoveSound(snd, x, z, near = 2.4) { const K = kitOf(snd), s = K.ready(); if (!s) return; const A = s.ctx(), g = s.spot(x, z, near), T = A.currentTime + 0.002; K.tone(A, g, 105, T, 0.2, 'sine', 0.5, 46); K.hiss(A, g, T, 0.09, 0.32, 480, 0.8, 'lowpass'); for (let i = 0; i < 7; i++) K.tone(A, g, 1900 + Math.random() * 2600, T + 0.02 + Math.random() * 0.22, 0.05, 'sine', 0.02); K.hiss(A, g, T + 0.05, 0.2, 0.05, 3100, 3); K.tone(A, g, 82, T + 0.16, 0.12, 'sine', 0.18, 50); }

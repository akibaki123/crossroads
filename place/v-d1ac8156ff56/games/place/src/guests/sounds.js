// A flat hand, a pistol (not loud), a man falling stiff, coins, a kick: made here, each from its spot in the house. No voices.
import { kitOf } from '../sound/thump.js';
export function guestSounds(snd) {
  const K = kitOf(snd), go = (x, z, near, f) => { const s = K.ready(); if (s) f(s.ctx(), s.spot(x, z, near), s.ctx().currentTime + 0.002); }, R = Math.random;
  return {
    whiff: (x, z) => go(x, z, 1.4, (A, g, T) => K.hiss(A, g, T, 0.16, 0.05, 600, 0.9, 'bandpass', 2100)),
    slap: (x, z) => go(x, z, 2.4, (A, g, T) => { K.hiss(A, g, T, 0.018, 0.5, 2600, 0.6); K.hiss(A, g, T, 0.07, 0.34, 1250, 0.9, 'bandpass', 800); K.tone(A, g, 260, T, 0.06, 'triangle', 0.16, 120); K.hiss(A, g, T + 0.03, 0.12, 0.04, 3400, 1.5); }),
    bang: (x, z) => go(x, z, 4, (A, g, T) => { K.hiss(A, g, T, 0.03, 0.34, 1800, 0.5); K.hiss(A, g, T, 0.28, 0.25, 900, 0.6, 'lowpass', 180); K.tone(A, g, 150, T, 0.2, 'triangle', 0.2, 46); K.hiss(A, g, T + 0.09, 0.7, 0.05, 700, 0.7, 'bandpass', 300); }),
    click: (x, z) => go(x, z, 1.2, (A, g, T) => { K.tone(A, g, 1900, T, 0.03, 'square', 0.03, 900); K.hiss(A, g, T + 0.02, 0.03, 0.05, 2600, 2); }),
    dry: (x, z) => go(x, z, 1.2, (A, g, T) => { K.tone(A, g, 1250, T, 0.022, 'square', 0.035, 700); K.hiss(A, g, T, 0.02, 0.09, 3400, 2.4); }),
    round: (x, z) => go(x, z, 1.2, (A, g, T) => { K.hiss(A, g, T, 0.03, 0.05, 2100, 1.8); K.tone(A, g, 760, T + 0.02, 0.035, 'triangle', 0.05, 520); }),
    drum: (x, z) => go(x, z, 1.4, (A, g, T) => { K.hiss(A, g, T, 0.03, 0.09, 1500, 1.4); K.tone(A, g, 420, T, 0.06, 'triangle', 0.09, 240); K.tone(A, g, 1700, T + 0.05, 0.04, 'square', 0.02, 900); }),
    thud: (x, z) => go(x, z, 2.6, (A, g, T) => { K.tone(A, g, 96, T, 0.2, 'sine', 0.36, 40); K.hiss(A, g, T, 0.1, 0.3, 420, 0.8, 'lowpass'); K.hiss(A, g, T, 0.03, 0.12, 1500, 1); K.tone(A, g, 130, T + 0.17, 0.09, 'sine', 0.12, 60); }),
    clang: (x, z) => go(x, z, 3, (A, g, T) => { for (const [f, v, d] of [[523, 0.12, 0.9], [1187, 0.09, 0.7], [1893, 0.06, 0.5], [2741, 0.04, 0.35]]) K.tone(A, g, f, T, d, 'sine', v, f * 0.985); K.hiss(A, g, T, 0.03, 0.3, 3200, 1.4); }),
    coin: (x, z, k = 1) => go(x, z, 1.7, (A, g, T) => { for (let i = 0; i < 3; i++) { const f = 3100 + R() * 1500; K.tone(A, g, f, T + i * (0.09 - i * 0.02), 0.09, 'sine', 0.045 * k / (i + 1), f * 0.99); } }),
    till: (x, z) => go(x, z, 1.5, (A, g, T) => { K.tone(A, g, 1320, T, 0.14, 'triangle', 0.05); K.tone(A, g, 1980, T + 0.07, 0.22, 'triangle', 0.045); }),
    slot: (x, z) => go(x, z, 1.6, (A, g, T) => { K.tone(A, g, 2400, T, 0.05, 'sine', 0.05, 2300); K.tone(A, g, 1700, T + 0.12, 0.05, 'sine', 0.04); K.hiss(A, g, T + 0.24, 0.05, 0.07, 900, 1.2); K.tone(A, g, 660, T + 0.34, 0.12, 'square', 0.02, 880); }),
    kick: (x, z) => go(x, z, 2.2, (A, g, T) => { K.tone(A, g, 120, T, 0.16, 'sine', 0.3, 52); K.hiss(A, g, T, 0.07, 0.2, 520, 0.8, 'lowpass'); for (let i = 0; i < 4; i++) K.tone(A, g, 1900 + R() * 2200, T + 0.02 + R() * 0.12, 0.05, 'sine', 0.014); }),
    plate: (x, z) => go(x, z, 1.4, (A, g, T) => { K.hiss(A, g, T, 0.05, 0.08, 2300, 1.4); K.tone(A, g, 820, T + 0.02, 0.12, 'triangle', 0.03, 760); K.hiss(A, g, T + 0.4, 0.04, 0.06, 1900, 1.4); }),
  };
}

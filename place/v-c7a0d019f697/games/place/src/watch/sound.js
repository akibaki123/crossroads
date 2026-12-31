// Its sounds, made here: a spring lid, a ring with teeth, a small tube that lights up. Each from the wrist it is on, so a friend across the table hears it too. (Nobody has listened to them yet.)
import { kitOf } from '../sound/thump.js';
export function watchSounds(snd) {
  const K = kitOf(snd), go = (x, z, near, f) => { const s = K.ready(); if (s) f(s.ctx(), s.spot(x, z, near), s.ctx().currentTime + 0.002); };
  return {
    // one notch: two teeth, steel on steel, and the case answering
    notch: (x, z) => go(x, z, 1.5, (A, g, T) => { K.hiss(A, g, T, 0.012, 0.13, 4200, 2.4); K.tone(A, g, 1650, T, 0.03, 'square', 0.022, 1200); K.hiss(A, g, T + 0.045, 0.02, 0.2, 2300, 1.8); K.tone(A, g, 340, T + 0.045, 0.07, 'triangle', 0.09, 210); K.tone(A, g, 2900, T + 0.046, 0.16, 'sine', 0.006); }),
    // the face springs up, the light comes on
    open: (x, z) => go(x, z, 2.1, (A, g, T) => { K.hiss(A, g, T, 0.016, 0.24, 3100, 1.6); K.tone(A, g, 720, T, 0.05, 'square', 0.03, 260); K.tone(A, g, 300, T + 0.03, 0.16, 'triangle', 0.07, 620); K.tone(A, g, 1180, T + 0.05, 0.12, 'sine', 0.012, 1420); K.tone(A, g, 90, T + 0.1, 0.32, 'sawtooth', 0.016, 240); K.hiss(A, g, T + 0.1, 0.3, 0.035, 1800, 0.7, 'bandpass', 5200); }),
    shut: (x, z) => go(x, z, 2.1, (A, g, T) => { K.hiss(A, g, T, 0.12, 0.03, 4200, 0.8, 'bandpass', 900); K.hiss(A, g, T + 0.09, 0.018, 0.26, 2400, 1.7); K.tone(A, g, 260, T + 0.09, 0.08, 'triangle', 0.12, 150); }),
    cloth: (x, z) => go(x, z, 1.1, (A, g, T) => K.hiss(A, g, T, 0.16, 0.035, 900, 0.8, 'bandpass', 1700)),
    // who he looked at has gone
    lost: (x, z) => go(x, z, 1.4, (A, g, T) => { K.hiss(A, g, T, 0.5, 0.06, 5200, 0.6, 'bandpass', 700); K.tone(A, g, 880, T, 0.35, 'sine', 0.014, 110); }),
  };
}

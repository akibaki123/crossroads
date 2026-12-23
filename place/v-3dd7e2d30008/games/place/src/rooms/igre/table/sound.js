// The table's few sounds, made here and quiet: wood on the board, the die, a palm.
import { kitOf } from '../../../sound/thump.js';
import { spot as out } from './seats.js';
export function tableSounds(kit) {
  const K = kitOf(kit.snd), go = (x, z, near, f) => { const s = K.ready(); if (!s) return; const p = out(kit.room, x, z), A = s.ctx(); f(A, s.spot(p[0], p[1], near), A.currentTime + 0.002); };
  const S = {
    put: (A, g, T, k) => { K.tone(A, g, 420 + Math.random() * 60, T, 0.05, 'triangle', 0.09 * k, 250); K.hiss(A, g, T, 0.02, 0.08 * k, 1500, 1.4); K.tone(A, g, 170, T, 0.06, 'sine', 0.09 * k, 110); },
    tock: (A, g, T, k) => { K.tone(A, g, 1150 + Math.random() * 300, T, 0.03, 'triangle', 0.075 * k, 700); K.hiss(A, g, T, 0.014, 0.1 * k, 2900, 1.6); K.tone(A, g, 260, T, 0.04, 'sine', 0.06 * k, 170); },
    take: (A, g, T, k) => K.hiss(A, g, T, 0.02, 0.04 * k, 2400, 1.5),
    rattle: (A, g, T, k) => { K.hiss(A, g, T, 0.016, 0.05 * k, 2100 + Math.random() * 900, 2); K.tone(A, g, 700 + Math.random() * 500, T, 0.02, 'triangle', 0.025 * k, 500); },
    palm: (A, g, T, k) => { K.hiss(A, g, T, 0.05, 0.42 * k, 900, 0.7); K.tone(A, g, 135, T, 0.17, 'sine', 0.42 * k, 60); K.hiss(A, g, T, 0.09, 0.25 * k, 320, 0.8, 'lowpass'); for (let i = 0; i < 5; i++) K.tone(A, g, 900 + Math.random() * 900, T + 0.03 + Math.random() * 0.09, 0.03, 'triangle', 0.02 * k); },
  };
  return { at: (n, x, z, k = 1) => go(x, z, 1.3, (A, g, T) => S[n] && S[n](A, g, T, k)) };
}

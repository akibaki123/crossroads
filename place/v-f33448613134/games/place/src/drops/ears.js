// How a thrown coin sounds in the house, made here from the spot where it happens: cut air, a wall, a table, the last turns on its edge; a cheekbone (a light smack and the coin's ring after it), a jacket (dull, hardly any ring). In the town the same ones are sound/town.js coin_*.
import { kitOf } from '../sound/thump.js';
import { MEETS } from './throw.js';
const FAR = 15, RING = 3;   // m from his ears nothing of it is made any more; that many coins at most turn on their edge at once (four people throwing as fast as they can)
export function throwSounds(snd, ear = null) {
  let flat = []; const near = (x, z) => { const e = ear && ear(); return !e || Math.hypot(x - e.x, z - e.z) < FAR; };
  const K = kitOf(snd), R = Math.random, go = (x, z, loud, f) => { if (!near(x, z)) return; const s = K.ready(); if (s) f(s.ctx(), s.spot(x, z, loud), s.ctx().currentTime + 0.002); }, ring = (A, g, T, k, f = 3300) => { f *= 1 + (R() - 0.5) * 0.12; for (const [m, d, v] of [[1, 0.16, 0.05], [1.52, 0.11, 0.045], [2.31, 0.06, 0.025]]) K.tone(A, g, f * m, T, d, 'sine', v * k, f * m * 0.995); };
  return {
    whiff: (x, z) => go(x, z, 1.5, (A, g, T) => K.hiss(A, g, T, 0.15, 0.07, 700, 1, 'bandpass', 2300)),
    tick: (x, z, k, y, what) => go(x, z, 1.8, (A, g, T) => { if (what === 'flat') { flat = flat.filter((q) => q > T); if (flat.length >= RING) return; flat.push(T + 0.4); let t = 0, d = 0.085; for (let i = 0; i < 9; i++) { ring(A, g, T + t, 0.34 * k, 3000 + i * 60); t += d; d *= 0.78; } return; } if (what === 'wall') { K.hiss(A, g, T, 0.02, 0.2 * k, 2600, 0.9); K.tone(A, g, 240, T, 0.035, 'sine', 0.1 * k, 150); ring(A, g, T, 1.1 * k); return; } K.tone(A, g, 520, T, 0.05, 'triangle', 0.1 * k, 380); K.hiss(A, g, T, 0.015, 0.1 * k, 1800, 1); ring(A, g, T, 0.9 * k, 3000); }),
    hit: (x, z, part, mine) => go(x, z, mine ? 3 : 2, (A, g, T) => { if (part === MEETS.BODY) { K.tone(A, g, 150, T, 0.09, 'sine', 0.3, 78); K.hiss(A, g, T, 0.05, 0.22, 620, 0.8, 'lowpass'); ring(A, g, T + 0.01, 0.3, 2700); return; } K.hiss(A, g, T, 0.026, 0.42, 1900, 0.8); K.hiss(A, g, T, 0.05, 0.16, 900, 0.9); K.tone(A, g, 360, T, 0.045, 'triangle', 0.16, 210); ring(A, g, T + 0.004, 1.7, 3500); }),
  };
}

// TORANJ heard: wood on wood, made here. A loose block clicks light and hollow, a tight one answers short and dull; one drawn out rubs, the more it carries the lower; the fall is many of them.
import { kitOf } from '../../../../sound/thump.js';
export function woodSounds(kit) {
  const K = kitOf(kit.snd), go = (x, z, near, f) => { const s = K.ready(); if (!s) return; const A = s.ctx(); f(A, s.spot(x, z, near), A.currentTime + 0.002); }; let rub = null, last = 0, n = 0;
  // one block on another: k how hard 0..1, wood or the table under it
  const knock = (x, z, k, wood = 1, at = 0) => go(x, z, 1.6, (A, g, T) => { T += at; const f = (wood ? 930 : 640) * (0.82 + Math.random() * 0.42); K.tone(A, g, f, T, 0.028 + 0.03 * k, 'triangle', 0.05 + 0.2 * k, f * 0.72); K.tone(A, g, f * 2.63, T, 0.016, 'sine', 0.02 + 0.07 * k, f * 2.2); K.hiss(A, g, T, 0.012 + 0.01 * k, 0.05 + 0.2 * k, 2600, 1.1); if (k > 0.35 || !wood) K.tone(A, g, wood ? 210 : 150, T, 0.07, 'sine', 0.1 * k + 0.03, 90); });
  return {
    knock,
    tap: (x, z, loose) => go(x, z, 1.5, (A, g, T) => { if (loose) { K.tone(A, g, 1240 + Math.random() * 120, T, 0.04, 'triangle', 0.11, 900); K.hiss(A, g, T, 0.02, 0.09, 3100, 1.4); K.hiss(A, g, T + 0.02, 0.05, 0.035, 1500, 1.2); } else { K.tone(A, g, 470 + Math.random() * 50, T, 0.035, 'triangle', 0.13, 330); K.tone(A, g, 190, T, 0.05, 'sine', 0.1, 120); K.hiss(A, g, T, 0.012, 0.08, 1300, 1); } }),
    // what came together in this picture: [speed, x, z, wood]; the fall is hundreds, so a few a picture, the hardest ones
    hits(L) { if (!L.length) return; const s = K.ready(); if (!s) return; const t = s.ctx().currentTime; if (t - last > 0.05) { last = t; n = 0; } L.sort((a, b) => b[0] - a[0]); for (const [v, x, z, w] of L.slice(0, 4)) { if (n++ > 5) break; const k = Math.min(1, v / 2.2); if (k > 0.03) knock(x, z, k * k * 0.75 + 0.1 * k, w, Math.random() * 0.03); } },
    // rubbing: v how fast (m/s), f how hard it is held (0..1)
    rub(x, z, v, f) {
      const s = K.ready(); if (!s) return; const A = s.ctx(), want = Math.min(1, v / 0.09); if (!rub) { if (want < 0.05) return; const b = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(), o = s.spot(x, z, 1.4); b.buffer = s.noise(); b.loop = true; F.type = 'bandpass'; F.Q.value = 1.6; g.gain.value = 0; b.connect(F); F.connect(g); g.connect(o); b.start(); rub = { b, F, g, t: 0 }; }
      const T = A.currentTime; rub.g.gain.setTargetAtTime(want * (0.03 + 0.1 * f), T, want ? 0.03 : 0.05); rub.F.frequency.setTargetAtTime(700 + 900 * want - 330 * f, T, 0.05); if (want < 0.02) { if ((rub.t += 1) > 60) { rub.b.stop(T + 0.1); rub = null; } } else rub.t = 0;
    },
  };
}

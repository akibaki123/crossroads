// A PC's button, the numbers: on or off for everybody, how long a start takes, how far the bar is. Pure (check `pc power`); the picture and the sound of it are boot.js.
// s from the moment he sits: the button goes in, the monitor wakes, the sky comes, the bar's shortest run, how long it stands full; the longest it all may take; and s until a PC nobody sits at goes off
export const BOOT = { PRESS: 0.42, WAKE: 0.62, SKY: 1.42, RUN: 1.95, FULL: 0.28, MOST: 5.4, IDLE: 900, LAST: 3 };
export const PCS = 11, BLOCKS = 22, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (u) => u * u * (3 - 2 * u);

// ---- the room's rule. S: { n: { on, up, left } }, all in the house's time; left: since when nobody sits there (0: somebody does)
export const power = {
  rule(S, m, t) {
    const n = m.n; if (!Number.isInteger(n) || n < 0 || n >= PCS) return; const q = S[n];
    if (m.k === 'on') { if (!q || (q.left && t - q.left >= BOOT.IDLE)) S[n] = { on: t, up: 0, left: 0 }; else q.left = 0; }
    else if (!q) return; else if (m.k === 'up') { if (!q.up) q.up = t; } else if (m.k === 'left') { if (!q.left) q.left = t; }
  },
  on: (S, n, t, taken) => { const q = S[n]; return !!q && (taken || !q.left || t - q.left < BOOT.IDLE); },
  // how long it has been starting, or -1: it is up
  age: (S, n, t) => { const q = S[n]; if (!q) return -1; const a = t - q.on; return a < 0 ? 0 : (q.up ? t < q.up + BOOT.FULL : a < BOOT.MOST) ? a : -1; },
};
// a room whose PCs have a button
export const powered = (def) => ({ ...def, state: () => ({ ...def.state(), power: {} }), rule(s, use, m, who, t, ...a) { if (use === 'power') power.rule(s.power, m, t); else def.rule(s, use, m, who, t, ...a); } });

// ---- the bar: by jerks, as disks were, never sooner than RUN, never past what is loaded (0..1), the last blocks only when all of it is
const JERKS = [[0, 0], [0.13, 0.18], [0.26, 0.21], [0.45, 0.52], [0.6, 0.57], [0.8, 0.88], [0.9, 0.9], [1, 1]];
export function blocks(age, loaded) { const u = clamp((age - BOOT.SKY) / BOOT.RUN); let v = 1; for (let i = 1; i < JERKS.length; i++) if (u <= JERKS[i][0]) { const [a, b] = JERKS[i - 1], [c, d] = JERKS[i]; v = b + (d - b) * (u - a) / (c - a); break; } return loaded >= 1 ? Math.floor(v * BLOCKS + 1e-6) : Math.min(BLOCKS - BOOT.LAST, Math.floor(Math.min(v, loaded) * BLOCKS)); }

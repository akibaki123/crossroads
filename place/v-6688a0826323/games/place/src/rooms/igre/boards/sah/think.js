// WHO PLAYS WHEN NOBODY SITS ACROSS: the thinking, a piece at a time (a generator that stops every few hundred positions), so the picture never waits for it. Three strengths; who has which, and how he goes about it: WHO.
import { Pos, from, to } from './rules.js';
export const LEVEL = [
  null,
  { depth: 1, calm: false, noise: 130, slip: 0.16, nodes: 3000 },    // sees what he can take, not always what is taken from him
  { depth: 2, calm: true, noise: 34, slip: 0.03, nodes: 26000 },
  { depth: 4, calm: true, noise: 7, slip: 0, nodes: 150000 },
];
// level; s he sits over a move, from .. to; how far he leans in while he thinks; how often he looks at who he plays
export const WHO = { deda: [3, 0.8, 2.2, 0.2, 0.5], profa: [3, 2.6, 6.0, 0.9, 0.12], seka: [3, 1.4, 3.4, 0.5, 0.3], sef: [2, 1.2, 3.6, 0.6, 0.3], kum: [2, 1.6, 4.0, 0.3, 0.6], cica: [2, 1.0, 2.8, 0.4, 0.5], mica: [2, 1.4, 3.6, 0.7, 0.3], zile: [2, 2.0, 5.0, 0.6, 0.2], baja: [1, 1.0, 3.0, 0.8, 0.4], laki: [1, 0.7, 1.9, 0.5, 0.5], gaga: [1, 0.6, 1.6, 0.2, 0.7], zoki: [1, 1.0, 2.6, 0.4, 0.4] };
const VAL = [0, 100, 320, 330, 500, 900, 0];
// where a piece likes to stand, by how near the middle and how far forward: small enough to read
const near = new Int8Array(128); for (let q = 0; q < 128; q++) near[q] = q & 136 ? 0 : 7 - Math.round(Math.abs((q & 7) - 3.5) + Math.abs((q >> 4) - 3.5));
export function worth(q) { // seen by whose move it is
  const b = q.b; let v = 0, heavy = 0; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const x = b[i], a = x < 0 ? -x : x; if (a > 1 && a < 6) heavy += VAL[a]; }
  const end = heavy < 2600; for (let i = 0; i < 120; i++) { if (i & 136) { i += 7; continue; } const x = b[i]; if (!x) continue; const w = x > 0, a = w ? x : -x, r = w ? i >> 4 : 7 - (i >> 4); let p = VAL[a]; if (a === 1) p += end ? r * r * 2 : near[i] * 3 + (r > 3 ? r * 4 : 0); else if (a === 2) p += near[i] * 9 - (r === 0 ? 12 : 0); else if (a === 3) p += near[i] * 5 - (r === 0 ? 12 : 0); else if (a === 4) p += r === 6 ? 22 : near[i]; else if (a === 5) p += near[i] * 2; else p += end ? near[i] * 9 : r === 0 ? ((i & 7) > 5 || (i & 7) < 3 ? 34 : 0) : -r * 22; v += w ? p : -p; }
  return q.s ? -v : v;
}
// the best move for whose move it is: `for (const r of think(P, 3, rnd)) ...` the last thing it gives is [from, to]; before that null, each time it lets go of the page
export function* think(P, level, rnd = Math.random, budget = 1) {
  const K = LEVEL[level], q = new Pos(P); let n = 0, left = K.nodes * budget; const order = (M) => { const S = M.map((m) => { const t = (m >> 7) & 127, x = Math.abs(q.b[t]); return (x ? 1000 + VAL[x] - Math.abs(q.b[m & 127]) : 0) + (m >> 14 === 3 ? 900 : 0); }); return M.map((m, i) => i).sort((a, b) => S[b] - S[a]).map((i) => M[i]); };
  function* calm(a, b, d) { if ((++n & 255) === 0) yield null; const v = worth(q); if (v >= b || d > 7) return v; if (v > a) a = v; for (const m of order(q.gen(true))) { if (!q.make(m)) continue; const w = -(yield* calm(-b, -a, d + 1)); q.undo(); if (w >= b) return w; if (w > a) a = w; } return a; }
  function* look(d, a, b, ply) { if ((++n & 255) === 0) yield null; if (d <= 0) return K.calm ? yield* calm(a, b, 0) : worth(q); if (q.h >= 100) return 0; const chk = q.check; let any = false; if (chk && ply < 7) d++; for (const m of order(q.gen())) { if (!q.make(m)) continue; any = true; const w = -(yield* look(d - 1, -b, -a, ply + 1)); q.undo(); if (w >= b) return w; if (w > a) a = w; if (n > left) break; } return any ? a : chk ? -90000 + ply : 0; }
  let root = order(q.legal()); if (!root.length) return null; if (root.length === 1) { const m = root[0]; yield [from(m), to(m)]; return; } const off = new Map(root.map((m) => [m, (rnd() - 0.5) * 2 * K.noise])); let best = root[0], S = null;
  for (let d = 1; d <= K.depth; d++) { const T = []; let a = -1e9; for (const m of root) { q.make(m); const w = -(yield* look(d - 1, -1e9, -(a - 2 * K.noise - 1), 1)) + (off.get(m) || 0); q.undo(); T.push([m, w]); if (w > a) a = w; if (n > left && d > 1) break; } if (T.length === root.length || d === 1) { T.sort((x, y) => y[1] - x[1]); S = T; best = T[0][0]; root = T.map((x) => x[0]); } else if (T.length && T.some(([m, w]) => m !== best && w > (T.find((x) => x[0] === best) || [0, -1e9])[1])) { best = T.reduce((x, y) => (y[1] > x[1] ? y : x))[0]; } if (n > left || (S && S[0][1] > 80000)) break; }
  if (K.slip && S && S.length > 3 && rnd() < K.slip && S[0][1] < 80000) best = S[1 + ((rnd() * Math.min(5, S.length - 1)) | 0)][0];   // (he didn't see it)
  yield [from(best), to(best)];
}
// all of it at once (the check)
export function thought(P, level, rnd, budget) { let r = null; for (const x of think(P, level, rnd, budget)) if (x) r = x; return r; }

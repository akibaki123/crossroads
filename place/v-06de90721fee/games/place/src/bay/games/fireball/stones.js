// THE STONES IN THE SHALLOWS: a field of six-sided columns, as lava leaves them when it cools in the sea. They always stand there (place/stones.js draws them, one walks on them); when the volcano fires, 149 of them carry the roulette's
// numbers (rings.js). Pure numbers, metres in the frame of the spot `fireball` (x, z; z out to sea, his seat at 0); heights over the sea's face. One lattice, so they stand against each other; its shape is an uneven tongue:
// small ones half in the sand, taller further out, breaking up into single ones. They rise away from his seat and their tops lean towards it: none hides a number behind it.
export const GAP = 1.34, R = GAP / Math.sqrt(3), ROW = GAP * Math.sqrt(3) / 2, FACE = -0.2555, SMALL = 0.86;
export const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const lin = (L, v) => { if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v <= L[i][0]) { const [a, p] = L[i - 1], [b, q] = L[i]; return p + (q - p) * (v - a) / (b - a); } return L[L.length - 1][1]; };
const soft = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), m = (a, b, t) => a + (b - a) * t; return m(m(hash(X, Y, 5), hash(X + 1, Y, 5), u), m(hash(X, Y + 1, 5), hash(X + 1, Y + 1, 5), u), v); };
const MID = [[2, 5.4], [6, 3.4], [10, 1.1], [16, 0], [22, -0.9], [30, -2.6]], WIDE = [[2, 1.5], [6, 2.6], [9.5, 4.4], [12, 7], [17, 9.2], [22, 9], [26, 7.4], [31, 4.6]];
export const tall = (z) => lin([[2, 0.3], [10, 0.42], [30, 2.05]], z), lean = (z) => lin([[8, 0.06], [30, 0.3]], z);
// is there sand here, and how high over the sea's face (the beach's edge runs across the tongue's root)
export const sand = (x, z) => (z < 9.2 - Math.max(0, x + 2.5) * 0.92 - Math.max(0, -11 - x) * 0.9 ? 0.42 : 0);
export const STONES = (() => {
  const all = [], key = (q, r) => q + ',' + r, map = new Map();
  for (let r = 3; r <= 29; r++) for (let q = -30; q <= 20; q++) { const x = (q + r / 2) * GAP, z = r * ROW; if (z < 3.4 || z > 33) continue; const s = Math.abs(x - lin(MID, z)) / lin(WIDE, z) + 1.15 * (soft(x * 0.36 + 3.3, z * 0.3 + 1.7) - 0.5) + 0.25 * hash(q, r, 1) + (hash(q, r, 3) < 0.05 + 0.42 * Math.max(0, z - 12) / 18 ? 0.7 : 0); all.push({ q, r, x, z, s }); }
  all.sort((a, b) => a.s - b.s); const nums = all.filter((c) => c.z > 10.2 && c.z < 30.4).slice(0, 149), top = nums[148].s; for (const c of nums) { c.num = true; map.set(key(c.q, c.r), c); }
  // round them plain ones, fewer and fewer; where the tongue comes ashore only plain ones
  for (const c of all) if (!c.num && !(Math.abs(c.x - LAVA(c.z)) < 0.95 && c.z < 8.6) && (c.z <= 10.2 ? c.s < 1.0 - 0.45 * hash(c.q, c.r, 7) : c.s < top + 0.8 && hash(c.q, c.r, 8) < 0.55 - (c.s - top) * 0.6)) map.set(key(c.q, c.r), c);
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], at = (c) => NB.map(([a, b]) => map.get(key(c.q + a, c.r + b))).filter(Boolean);
  for (const c of all) if (!map.has(key(c.q, c.r)) && c.z > 8.6 && at(c).length > 4 && (c.z < 17 || at(c).length > 5)) { c.pit = true; map.set(key(c.q, c.r), c); }
  { const open = new Set(['-34,16']), go = [[-34, 16]]; while (go.length) { const [a, b] = go.pop(); for (const [q, r] of NB) { const k = key(a + q, b + r); if (a + q < -40 || a + q > 30 || b + r < 0 || b + r > 36 || open.has(k) || map.has(k)) continue; open.add(k); go.push([a + q, b + r]); } } for (const c of all) if (c.z > 8.6 && !map.has(key(c.q, c.r)) && !open.has(key(c.q, c.r))) { c.pit = true; map.set(key(c.q, c.r), c); } }   // (no pool with walls round it one could fall into and not get out of)
  for (const c of map.values()) { const j = hash(c.q, c.r, 2) - 0.5; c.lean = lean(c.z) * (0.75 + 0.5 * hash(c.q, c.r, 4)); c.side = c.num ? 0 : (hash(c.q, c.r, 6) - 0.5) * 0.16; const n = soft(c.x * 0.5 + 40, c.z * 0.5) - 0.5; c.h = c.num ? tall(c.z) + j * 0.13 + n * 0.18 : c.z <= 10.2 ? sand(c.x, c.z) + 0.1 + 0.32 * (j + 0.5) : c.pit ? tall(c.z) - 0.42 : Math.max(0.12, (tall(c.z) - 0.05) * (0.15 + 0.85 * hash(c.q, c.r, 9))); c.k = SMALL + (1 - SMALL) * 0.9; }
  // one that only just stands out of the water beyond the last number may be high: a stack the sea has left
  for (const c of map.values()) if (!c.num && c.z > 27 && !at(c).some((o) => o.num && o.z > c.z)) c.h = 0.3 + 2.1 * hash(c.q, c.r, 9);
  const N = [...map.values()].filter((c) => c.num).sort((a, b) => a.z - b.z || a.x - b.x), P = [...map.values()].filter((c) => !c.num); return { nums: N, plain: P, map, near: at };
})();
// where the volcano's stream runs through the root of it, and the small stones along it in the sand: [x, z, radius, height over the sea's face]
export function LAVA(z) { return lin([[0.4, 6.7], [2, 5.7], [3.6, 4.7], [6, 3.3], [8.6, 1.9]], z); }
export const PEBBLES = (() => { const L = []; for (let r = 0; r < 13; r++) for (let q = -8; q < 16; q++) { const x = (q + (r % 2) / 2) * 0.82, z = 0.9 + r * 0.71, m = LAVA(z), d = Math.abs(x - m); if (d < 0.55 || d > 1.0 + 1.9 * hash(q, r, 21) || hash(q, r, 22) < 0.22) continue; if ([...STONES.map.values()].some((c) => Math.hypot(c.x - x, c.z - z) < 1.12)) continue; L.push([x, z, 0.36 + 0.09 * hash(q, r, 23), sand(x, z) + 0.05 + 0.24 * hash(q, r, 24)]); } return L; })();
// the stone under a point and how high its top is there (over the sea's face), or null
export const topOf = (c, x, z) => c.h + (c === UP.c ? UP.h : 0) + c.lean * (z - c.z) * 0.98 + c.side * (x - c.x), UP = { c: null, h: 0 };   // (UP: the winner stands out of the sea while its number is read)
export function cellAt(x, z) { let r = Math.round(z / ROW), best = null, m = 1e9; for (let k = r - 1; k <= r + 1; k++) { const q = Math.round(x / GAP - k / 2); for (let e = -1; e < 2; e++) { const c = STONES.map.get(q + e + ',' + k); if (!c) continue; const d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; best = c; } } } return best && inside(best, x, z) < 0 ? best : null; }
// how far a point is from a column's side (under 0: in it)
export const inside = (c, x, z) => { const a = Math.abs(x - c.x), b = Math.abs(z - c.z); return Math.max(a, a * 0.5 + b * 0.8660254) - GAP / 2; };

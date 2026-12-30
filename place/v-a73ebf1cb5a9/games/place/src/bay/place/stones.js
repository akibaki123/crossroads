// The six-sided stones in the shallows at the volcano's foot (their places: games/fireball/stones.js), drawn into the island's own pile and walked on like any ground. Nothing on them says that they are the fireball roulette's numbers.
import { S, rng } from './lib.js';
import { SPOTS } from '../spots.js';
import { blades } from './dress.js';
import { STONES, PEBBLES, R, FACE, LAVA, sand, topOf, cellAt, inside, UP, hash } from '../games/fireball/stones.js';
const { at: A, yaw } = SPOTS.fireball, cs = Math.cos(yaw), sn = Math.sin(yaw), out = (x, h, z) => [(A[0] + x * cs + z * sn) / S, (FACE + h) / S, (A[2] - x * sn + z * cs) / S];   // (spot's metres -> the place's units; h over the sea's face)
const WARM = ['#6a4844', '#5a3c40', '#74503f', '#4e363c', '#634440'], TOPS = ['#83604f', '#6e4e48', '#967058', '#5f4444', '#7a5a4c'], WET = '#3c2830', WEED = '#4c5a34';
const CORNER = Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3), Math.cos(i * Math.PI / 3)]);
// the sea's foam lies round them (water.js): how far a point of the place is from the nearest one, in its units
const WETS = [...STONES.map.values()].filter((c) => !sand(c.x, c.z)); let bb = null;
export function stoneAway(X, Z) { const a = X * S - A[0], b = Z * S - A[2], x = a * cs - b * sn, z = a * sn + b * cs; if (!bb) bb = [-34, -8, 34, 60]; if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) return 99; let d = 99; for (const c of WETS) if (Math.abs(c.x - x) < d + 1 && Math.abs(c.z - z) < d + 1) d = Math.min(d, inside(c, x, z)); return d / S; }
export function buildStones(c) {
  const P = c.pile('island'), T = [], K = [], tri = (a, b, d, col) => { T.push(...a, ...b, ...d); K.push(col); }, four = (a, b, d, e, col) => { tri(a, b, d, col); tri(a, d, e, col); };
  const column = (x, z, r, top, low, seed, bev, green) => {   // top(x, z) -> its height there
    const k = Math.floor(hash(seed, 1) * 99), side = WARM[k % 5], q = CORNER.map(([a, b], i) => { const w = r * (1 - 0.045 * hash(seed, i, 3)); return [x + a * w, z + b * w]; }), e = q.map(([a, b]) => [x + (a - x) * (1 - bev / r), z + (b - z) * (1 - bev / r)]), wet = low < 0 ? 0.13 + 0.16 * hash(seed, 5) : -9;
    const mid = out(x, top(x, z) + 0.012, z), tops = TOPS[(k * 3 + (k >> 3)) % 5], ring = e.map(([a, b]) => out(a, top(a, b), b));
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = q[i], b = q[j], ha = top(...a) - bev * 0.8, hb = top(...b) - bev * 0.8, A1 = out(a[0], ha, a[1]), B1 = out(b[0], hb, b[1]), dark = WARM[(k + i * 2) % 5];
      tri(mid, ring[i], ring[j], green ? '#6a7a3c' : tops); four(ring[i], A1, B1, ring[j], tops);
      if (wet > low) { const wa = Math.min(ha, wet + 0.05 * Math.sin(i * 2)), wb = Math.min(hb, wet + 0.05 * Math.sin((i + 1) * 2)), A2 = out(a[0], wa, a[1]), B2 = out(b[0], wb, b[1]); four(A1, A2, B2, B1, i % 2 ? side : dark); const A3 = out(a[0], Math.min(wa, 0.06), a[1]), B3 = out(b[0], Math.min(wb, 0.06), b[1]); four(A2, A3, B3, B2, WET); four(A3, out(a[0], low, a[1]), out(b[0], low, b[1]), B3, hash(seed, i, 9) < 0.45 ? WEED : WET); }
      else four(A1, out(a[0], low, a[1]), out(b[0], low, b[1]), B1, i % 2 ? side : dark); }
  };
  let i = 0; const rn = rng(77);
  for (const s of STONES.map.values()) { const on = sand(s.x, s.z) > 0; column(s.x, s.z, R * (0.95 + 0.03 * hash(s.q, s.r, 12)), (x, z) => topOf(s, x, z), on ? 0.2 : -0.75, ++i, 0.05, !s.num && !on && hash(i, 31) < 0.12); if (!s.num && on && hash(i, 32) < 0.5) { const p = out(s.x + 0.6, 0.42, s.z + 0.3); blades(P, p[0], p[1], p[2], 9, 0.5 + rn() * 0.3, ['#4f8a44', '#6a9a3c', '#8a9a3a'], rn, { up: 1.4, w: 0.07, seg: 2 }); } }
  for (const s of STONES.map.values()) if (STONES.near(s).length > 4 && !sand(s.x, s.z)) { const q = CORNER.map(([a, b]) => out(s.x + a * R * 1.03, 0.07, s.z + b * R * 1.03)); for (let k = 1; k < 5; k++) tri(q[0], q[k], q[k + 1], '#1c1216'); }   // (what one sees down between them is dark, not foam)
  for (const [x, z, r, h] of PEBBLES) column(x, z, r, () => h, sand(x, z) ? 0.2 : -0.6, ++i, 0.035, false);
  P.tris(T, K, { m: 'rock' });
  // green in the cracks of the dry ones, a crab in the sun, gulls on the last stones
  const plain = STONES.plain.filter((q) => !sand(q.x, q.z)), top = (q, x = q.x, z = q.z) => out(x, topOf(q, x, z), z);
  for (const q of plain) if (hash(q.q, q.r, 41) < 0.3) { const p = top(q, q.x + 0.45, q.z - 0.3); blades(P, p[0], p[1] - 0.02, p[2], 7, 0.35 + rn() * 0.3, ['#4f8a44', '#6a9a3c', '#3f7a48'], rn, { up: 1.5, w: 0.06, seg: 2 }); }
  { const q = plain.filter((s) => s.z < 14 && s.h > 0.25).sort((a, b) => b.z - a.z)[0], [x, y, z] = top(q), g = '#e2503a'; P.ball(0.22, g, x, y + 0.14, z, { sy: 0.6 }, 9, 6); for (const s of [-1, 1]) { P.ico(0.1, g, x + s * 0.32, y + 0.2, z + 0.15); for (let k = 0; k < 3; k++) P.rod([x + s * 0.17, y + 0.13, z - 0.1 + k * 0.1], [x + s * 0.4, y + 0.01, z - 0.16 + k * 0.16], 0.028, g); P.rod([x + s * 0.08, y + 0.2, z + 0.13], [x + s * 0.09, y + 0.32, z + 0.15], 0.018, g).ico(0.036, '#140c10', x + s * 0.09, y + 0.34, z + 0.15); } }
  const far = plain.filter((s) => s.z > 16).sort((a, b) => b.h - a.h); for (const [n, turn] of [[0, 0.8], [1, -2.1], [4, 2.4]]) { const q = far[n]; if (!q) continue; const [x, y, z] = top(q); P.at(x, y, z, turn); for (const s of [-1, 1]) P.rod([s * 0.07, 0, 0], [s * 0.06, 0.2, 0], 0.016, '#f0a030'); P.ball(0.2, '#f4efe6', 0, 0.36, 0, { sy: 0.78, sz: 1.5, rx: 0.2 }, 10, 7).ball(0.19, '#8d93a6', 0, 0.41, -0.07, { sy: 0.68, sz: 1.55, rx: 0.2 }, 10, 6).cyl(0.02, 0.09, 0.26, '#2c2c36', 0, 0.36, -0.36, { rx: -1.75 }, 5).ball(0.115, '#f8f4ec', 0, 0.62, 0.24, {}, 9, 7).cyl(0.012, 0.045, 0.19, '#f0a030', 0, 0.6, 0.33, { rx: 1.7 }, 5); for (const s of [-1, 1]) P.ico(0.02, '#140c10', s * 0.095, 0.65, 0.3); P.end(); }
  // one stands on them (the way up and down is col.ground's); what is too high to step on is a wall
  const C = c.col, X0 = out(0, 0, 18), here = (X, Z) => { const a = X * S - A[0], b = Z * S - A[2]; return [a * cs - b * sn, a * sn + b * cs]; };
  C.field([X0[0] - 28, X0[2] - 28, X0[0] + 28, X0[2] + 28], (X, Z, up) => { const [x, z] = here(X, Z), q = cellAt(x, z); if (q) { const h = (FACE + topOf(q, x, z)) / S; return h <= up || q === UP.c ? h : null; } if (z < 11) for (const p of PEBBLES) if (Math.hypot(p[0] - x, p[1] - z) < p[2] * 0.95) return (FACE + p[3]) / S; return null; });
  C.fns.push((X, Z, y, r) => { const [x, z] = here(X, Z); if (x < -15 || x > 15 || z < 2 || z > 36) return false; const lim = (y + (y < -0.35 + 0.35 ? 1.12 : 0.85)) * S - FACE; for (const [a, b] of [[0, 0], ...CORNER]) { const X1 = x + a * r * S, Z1 = z + b * r * S, q = cellAt(X1, Z1); if (q && q !== UP.c && topOf(q, X1, Z1) > lim) return true; } return false; });
  // the volcano's stream (the flow at 1.35) goes on over the sand, under a few flat slabs where one walks, and ends among them in steam
  const pts = []; for (let k = 0; k <= 16; k++) { const z = 0.3 + 7.6 * k / 16, x = LAVA(z) + 0.12 * Math.sin(k * 1.4), p = out(x, Math.max(-0.02, sand(x, z) - 0.02 + (z < 3 ? 0.05 : 0) - Math.max(0, z - 3) * 0.09), z); pts.push([...p, 0, 0, 1]); }
  { const z = 1.5, x = LAVA(z); for (const [dx, dz, r] of [[0, 0, 0.62], [0.95, -0.42, 0.5], [-0.95, 0.42, 0.5]]) column(x + dx, z + dz, r, () => 0.52, 0.3, 700 + dx, 0.04, false); }
  for (const z of [4.4, 6.2, 7.6]) { const p = out(LAVA(z), 0.4, z); c.lamp(p[0], p[1] + 0.4, p[2], '#ff5a14', 1.6, 6); for (let k = 0; k < 4; k++) c.puff({ at: [p[0] + rn() * 1.4 - 0.7, p[1], p[2] + rn() * 1.4 - 0.7], size: 0.9, color: '#d8c0c4', a: 0.3, kind: 1, phase: rn() }); }
  return { pts, w: (u) => 1.15 * (1 - 0.35 * u) * Math.min(1, (1 - u) * 6) };
}

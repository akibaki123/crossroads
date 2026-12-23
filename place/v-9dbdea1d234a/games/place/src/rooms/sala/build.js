// The hall's own look: boards and bottle green, beams, a pillar, lamps on the walls, benches; then every table brings its own (tables.js).
import { shell, doorFrame, pipe, poster } from '../../kit/things.js';
import { word } from '../../kit/art.js';
import { TABLES } from './tables.js';
import { bench as drawBench, BENCH } from '../../ride/bench.js';
import { DARK, WALL, SCONCES } from './index.js';
import { ball } from '../../charm/ball.js';
import { air } from '../../charm/air.js';
const PI = Math.PI;
const bench = (p) => { p.at(0, 0, BENCH.seat); drawBench(p); p.end(); };   // (its back to the wall behind it, -z)
// a lamp on the wall, looking +z: a brass arm, a glass shade. dead: no light in it, the shade cracked and hanging askew
const sconce = (p, dead) => {
  p.cyl(0.05, 0.05, 0.02, 14, { z: 0.01, rx: PI / 2, color: 0xc89a48, mat: 'chrome' }); p.tube([[0, 0, 0.02], [0, -0.03, 0.1], [0, 0.02, 0.17], [0, 0.07, 0.17]], 0.009, { color: 0xc89a48, mat: 'chrome', n: 12, seg: 6 });
  if (dead) { p.cyl(0.016, 0.018, 0.035, 8, { y: 0.085, z: 0.17, color: 0x2a2420, mat: 'metal' }); p.at(0.012, 0.09, 0.19, 0, 0.22, -0.62); p.lathe([[0.035, -0.02], [0.06, 0.01], [0.078, 0.07], [0.085, 0.13]], 16, { color: 0x9a8c74, top: 0xb8aa8c, mat: 'lacquer', gloss: 0.5 }); p.lathe([[0.083, 0.13], [0.076, 0.07], [0.058, 0.01], [0.033, -0.02]], 16, { color: 0x3a342c, mat: 'paint' }); p.end(); return; }
  p.lathe([[0.035, 0.07], [0.06, 0.1], [0.078, 0.16], [0.085, 0.22]], 16, { z: 0.17, color: 0xffb060, top: 0xffdca0, mat: 'glow', bright: 1.05, pulse: 1 }); p.halo(1.1, 1.1, { y: 0.12, z: 0.06, color: 0xff9a40, bright: 0.34, pulse: 1 }); };
export async function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, F = r.def.shape.floor[0].r, X1 = F[2], Z0 = F[1], Z1 = F[3], H = 2.6;
  shell(p, r, { floor: ['boards', 0x8a5c38], ...WALL, ceil: ['plaster', 0x4c4238], fine: 0.56 }); for (const n in r.doors) doorFrame(p, r.doors[n], 0x4a1c16, { mat: 'paint' });
  await kit.breath();
  // two beams along, the pillar under one of them, pilasters where they meet the wall
  for (const [z, w] of [[-0.1, 0.3]]) p.box(X1, 0.2, w, { x: X1 / 2, y: H - 0.1, z, color: 0x4a3426, mat: 'wood', fine: 0.6 }); for (const x of [6.6]) p.box(0.24, 0.16, Z1 - Z0, { x, y: H - 0.08, z: (Z0 + Z1) / 2, color: 0x4a3426, mat: 'wood', fine: 0.6 });
  p.box(0.36, H, 0.36, { x: 6.6, y: H / 2, z: -4.22, color: 0x6a7a68, mat: 'plaster', fine: 0.3 }); p.box(0.4, 1.12, 0.4, { x: 6.6, y: 0.56, z: -4.22, color: 0x5a3420, mat: 'boards', fine: 0.3 }); p.box(0.44, 0.045, 0.44, { x: 6.6, y: 1.13, z: -4.22, color: 0x3a2214, mat: 'wood' });
  const n = kit.near;   // (what nobody can see through the doors from outside)
  pipe(n, [[0.1, 2.42, -3.9], [6.4, 2.42, -3.9], [6.9, 2.42, -4.15], [11.4, 2.42, -4.15]], 0.05, 0x8a5a3e); pipe(n, [[0.1, 2.46, -3.72], [6.4, 2.46, -3.72], [6.9, 2.46, -3.97], [11.4, 2.46, -3.97]], 0.026, 0x9a9488);
  // little lamps on a wire along the beams
  { const C = [0xff8a3a, 0xffd23a, 0x6ad86a, 0xff5a6a, 0x5ab8ff]; let n = 0; for (const [a, b] of [[[0.1, -0.3], [6.4, -0.3]], [[6.8, -0.3], [11.4, -0.3]], [[6.4, 0.1], [6.4, 5.1]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(L / 1.7), P = []; for (let i = 0; i <= k * 4; i++) { const u = i / (k * 4), q = u * k % 1; P.push([a[0] + (b[0] - a[0]) * u, 2.34 - 0.16 * 4 * q * (1 - q), a[1] + (b[1] - a[1]) * u]); } p.tube(P, 0.0035, { color: 0x1a1614, mat: 'paint', seg: 3, n: k * 6 }); for (let i = 1; i < P.length; i++) { const [x, y, z] = P[i]; p.ball(0.021, { x, y: y - 0.022, z, color: C[n++ % 5], mat: 'glow', bright: 1.5, pulse: 1 }, 5, 3); p.halo(0.2, 0.2, { x, y: y - 0.03, z, rx: PI / 2, color: C[(n - 1) % 5], bright: 0.12, pulse: 1 }); } } }
  // the benches, the lamps on the walls (those on the wall with the door can't be seen through it)
  p.at(0, 0, 2.55, PI / 2); bench(p); p.end(); p.at(7.25, 0, Z1, PI); bench(p); p.end();
  for (const [x, z, a] of SCONCES) { const q = a === 0 ? n : p; q.at(x, 1.74, z, a); sconce(q); q.end(); }
  // a radiator, a coat hook rail with a towel
  n.at(0.02, 0.12, -1.65, PI / 2); for (let i = 0; i < 11; i++) n.box(0.09, 0.74, 0.13, { x: -0.55 + i * 0.11, y: 0.42, z: 0.12, color: 0xc8bca0, mat: 'lacquer', gloss: 0.4 }); for (const y of [0.1, 0.74]) n.cyl(0.02, 0.02, 1.25, 8, { y, z: 0.12, rz: PI / 2, color: 0xc8bca0, mat: 'lacquer' }); n.end();
  n.at(X1 - 0.004, 1.72, 2.95, -PI / 2); n.box(1.0, 0.08, 0.03, { z: 0.015, color: 0x5a3018, mat: 'wood' }); for (const x of [-0.38, -0.13, 0.12, 0.37]) n.tube([[x, 0, 0.03], [x, -0.03, 0.08], [x, 0.03, 0.1]], 0.008, { color: 0xd8b060, mat: 'chrome', n: 6, seg: 5 }); n.box(0.3, 0.52, 0.03, { x: -0.13, y: -0.24, z: 0.08, color: 0xd8d0b8, mat: 'cloth' }); n.box(0.3, 0.05, 0.034, { x: -0.13, y: -0.42, z: 0.081, color: 0x2a5a8a, mat: 'cloth' }); n.end();
  // what hangs there: the house's rules, a clock
  p.at(0.004, 1.62, 1.12, PI / 2); poster(p, art, 'kucni-red', 0.4, 0.54, (x, w, h) => { x.fillStyle = '#f0e8d0'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a4a3a'; x.fillRect(0, 0, w, h * 0.19); word(x, 'KUĆNI RED', w / 2, h * 0.1, h * 0.085, '#f0e8d0', { fit: w * 0.86 }); ['Piće ne na sto.', 'Pobednik ostaje.', 'Ko sruši, plaća.', 'Posle ponoći tiho.'].forEach((s, i) => word(x, `${i + 1}. ${s}`, w * 0.08, h * (0.33 + i * 0.165), h * 0.068, '#2a241c', { align: 'left', weight: 700, font: 'Georgia, serif', fit: w * 0.86 })); }, { px: 190, frame: 0x3a2214 }); p.end();
  // the twelve of them, some summer (tools/team-still.mjs); little flags left hanging on the wall behind the billiards
  { const pic = art.file('ekipa', new URL('../../pics/ekipa.jpg', import.meta.url).href, 480, 300, (x, w, h) => { x.fillStyle = '#8a7a5e'; x.fillRect(0, 0, w, h); }); n.at(0.004, 1.66, 0.02, PI / 2); n.box(1.14, 0.75, 0.024, { z: 0.012, color: 0x3a2214, mat: 'wood', gloss: 0.4 }); n.flat(1.06, 0.67, { z: 0.0245, color: 0xe8dcc0, mat: 'paint', gloss: 0.1 }); n.flat(0.94, 0.5875, { z: 0.0255, mat: 'art', rect: pic, gloss: 0.5, fine: 0.2 }); n.end(); }
  { const C = [0xb8382e, 0xe0b040, 0x2f6a8a, 0xd8ccb0, 0x3a7a4a], P = [], a = [3.85, 2.2], b = [6.36, 2.24], at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.2 * 4 * u * (1 - u), -4.385]; for (let i = 0; i <= 12; i++) P.push(at(i / 12)); n.tube(P, 0.003, { color: 0xc8bca0, mat: 'cloth', seg: 3, n: 24 }); for (let i = 0; i < 11; i++) { const [x, y, z] = at((i + 0.5) / 11); n.shape([[-0.07, 0], [0.07, 0], [0, -0.19]], 0.002, { x, y, z: z + 0.004, rz: 0.14 * (1 - 2 * (i + 0.5) / 11) * -1, rx: -0.06 - 0.05 * (i % 3), color: C[i % 5], mat: 'cloth' }); } }
  await kit.breath();
  const party = ball(kit, 6.6, 2.09, -0.1, [...DARK.at, 2.9]), motes = air(kit, [{ k: 'dust', n: 34, at: [TABLES[0].at[0], 1.8, TABLES[0].at[1]], r0: 0.3, r1: 1.1, h: 1.0, a: 0.26, size: 0.0042, life: 55 }]); kit.door().on('goal', () => party.push(kit.door().now(), 0.5));
  const L = []; for (const T of TABLES) { const q = T.near ? kit.near : p; q.at(T.at[0], 0, T.at[1], (T.turn || 0) * PI / 2); L.push(await T.build(T.near ? { ...kit, pile: q } : kit, T)); q.end(); await kit.breath(); }
  // the corner no lamp gets to: the light goes out toward it, softly. Whatever else stands there is lit with it (`light`: the house takes it)
  const c = Math.cos(r.yaw), s = Math.sin(r.yaw), dim = (X, Z) => { const dx = X - r.x, dz = Z - r.z, x = dx * c - dz * s, z = dx * s + dz * c, k = Math.min(1, Math.max(0, (Math.hypot(x - DARK.at[0], z - DARK.at[1]) - DARK.from) / (DARK.to - DARK.from))); return k * k * (3 - 2 * k); };
  const light = (x, y, z, nx, ny, nz, o) => { const k = dim(x, z); kit.light(x, y, z, nx, ny, nz, o); o[0] *= k; o[1] *= k; o[2] *= k; return o; }, darken = (p) => { const bake = p.bake.bind(p); p.bake = async (...q) => { await bake(...q); for (let i = 0; i < p.n; i++) { const k = dim(p.pos[i * 3], p.pos[i * 3 + 2]); if (k < 1 && p.am[i * 2] < 20) for (let e = 0; e < 3; e++) p.col[i * 3 + e] *= k; } }; }; darken(p); darken(kit.near);
  const pulse = kit.pulse;
  const play = Object.assign({}, ...L.map((l) => (l && l.play) || {}));   // (what is played at a table in the room itself: bilijar/)
  return { play, table: (id) => L[TABLES.findIndex((T) => T.id === id)], see() { for (const l of L) if (l && l.see) l.see(); }, light, raw: kit.light, dim, sconce, boards: ['boards', 0x8a5c38], frame(dt, t) { pulse[1] = 0.98 + 0.02 * Math.sin(t * 5.3) * Math.sin(t * 1.7); party.frame(kit.door().now()); motes.frame(t); for (const l of L) if (l && l.frame) l.frame(dt, t); },
    hear(dt, t) { for (const l of L) if (l && l.hear) l.hear(dt, t); },   // (he is somewhere else and doesn't see in: what he hears through the doors)
    on(use, m, who, t) { if (m.k === 'won') party.push(t, 1.6); for (const l of L) if (l && l.on) l.on(use, m, who, t); } };
}

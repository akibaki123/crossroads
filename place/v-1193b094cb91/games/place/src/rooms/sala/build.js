// The hall's own look: boards and bottle green, beams, a pillar, lamps on the walls, benches; then every table brings its own (tables.js).
import { shell, doorFrame, pipe, chair, poster } from '../../kit/things.js';
import { word } from '../../kit/art.js';
import { TABLES } from './tables.js';
const PI = Math.PI;
const bench = (p) => { // its back to the wall behind it (-z), 2.4 m
  for (const [y, z, h] of [[0.44, 0.1, 0.034], [0.44, 0.215, 0.034], [0.44, 0.33, 0.034]]) p.box(2.4, h, 0.1, { y, z, color: 0x8a5228, mat: 'wood', gloss: 0.5, fine: 0.4 }); for (const y of [0.66, 0.82]) p.box(2.4, 0.1, 0.03, { y, z: 0.03, color: 0x8a5228, mat: 'wood', gloss: 0.5, fine: 0.4 });
  for (const x of [-1.0, 0, 1.0]) { p.box(0.05, 0.42, 0.05, { x, y: 0.21, z: 0.34, color: 0x2a2624, mat: 'metal' }); p.box(0.05, 0.88, 0.05, { x, y: 0.44, z: 0.035, color: 0x2a2624, mat: 'metal' }); p.box(0.05, 0.04, 0.34, { x, y: 0.405, z: 0.2, color: 0x2a2624, mat: 'metal' }); } };
const sconce = (p) => { // a lamp on the wall, looking +z: a brass arm, a glass shade
  p.cyl(0.05, 0.05, 0.02, 14, { z: 0.01, rx: PI / 2, color: 0xc89a48, mat: 'chrome' }); p.tube([[0, 0, 0.02], [0, -0.03, 0.1], [0, 0.02, 0.17], [0, 0.07, 0.17]], 0.009, { color: 0xc89a48, mat: 'chrome', n: 12, seg: 6 }); p.lathe([[0.035, 0.07], [0.06, 0.1], [0.078, 0.16], [0.085, 0.22]], 16, { z: 0.17, color: 0xffb060, top: 0xffdca0, mat: 'glow', bright: 1.05, pulse: 1 }); p.halo(1.1, 1.1, { y: 0.12, z: 0.06, color: 0xff9a40, bright: 0.34, pulse: 1 }); };
export async function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, F = r.def.shape.floor[0].r, X1 = F[2], Z0 = F[1], Z1 = F[3], H = 2.6;
  shell(p, r, { floor: ['boards', 0x8a5c38], wall: ['plaster', 0x6a8a74], dado: ['boards', 0x5a3420, 1.12], ceil: ['plaster', 0x4c4238], rail: 0x3a2214, skirt: 0x241610, fine: 0.56 }); for (const n in r.doors) doorFrame(p, r.doors[n], 0x4a1c16, { mat: 'paint' });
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
  for (const [x, z, a] of [[0.004, 2.55, PI / 2], [7.25, Z1 - 0.004, PI], [0.004, -1.35, PI / 2], [X1 - 0.004, 0.4, -PI / 2], [3.6, Z0 + 0.004, 0], [9.4, Z0 + 0.004, 0]]) { const q = a === 0 ? n : p; q.at(x, 1.74, z, a); sconce(q); q.end(); }
  // a radiator, chairs on top of each other in the corner, a coat hook rail with a towel
  n.at(0.02, 0.12, -3.2, PI / 2); for (let i = 0; i < 11; i++) n.box(0.09, 0.74, 0.13, { x: -0.55 + i * 0.11, y: 0.42, z: 0.12, color: 0xc8bca0, mat: 'lacquer', gloss: 0.4 }); for (const y of [0.1, 0.74]) n.cyl(0.02, 0.02, 1.25, 8, { y, z: 0.12, rz: PI / 2, color: 0xc8bca0, mat: 'lacquer' }); n.end();
  for (let i = 0; i < 4; i++) { n.at(11.12, i * 0.16, -4.02, -0.78 + i * 0.05); chair(n, { color: 0x5a3218, seat: [0x7a2a22, 0x2a5a4a, 0x7a5a22, 0x7a2a22][i] }); n.end(); }
  n.at(X1 - 0.004, 1.72, 2.6, -PI / 2); n.box(1.0, 0.08, 0.03, { z: 0.015, color: 0x5a3018, mat: 'wood' }); for (const x of [-0.38, -0.13, 0.12, 0.37]) n.tube([[x, 0, 0.03], [x, -0.03, 0.08], [x, 0.03, 0.1]], 0.008, { color: 0xd8b060, mat: 'chrome', n: 6, seg: 5 }); n.box(0.3, 0.52, 0.03, { x: -0.13, y: -0.24, z: 0.08, color: 0xd8d0b8, mat: 'cloth' }); n.box(0.3, 0.05, 0.034, { x: -0.13, y: -0.42, z: 0.081, color: 0x2a5a8a, mat: 'cloth' }); n.end();
  // what hangs there: the house's rules, a clock
  p.at(0.004, 1.62, 1.12, PI / 2); poster(p, art, 'kucni-red', 0.4, 0.54, (x, w, h) => { x.fillStyle = '#f0e8d0'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a4a3a'; x.fillRect(0, 0, w, h * 0.19); word(x, 'KUĆNI RED', w / 2, h * 0.1, h * 0.085, '#f0e8d0', { fit: w * 0.86 }); ['Piće ne na sto.', 'Pobednik ostaje.', 'Ko sruši, plaća.', 'Posle ponoći tiho.'].forEach((s, i) => word(x, `${i + 1}. ${s}`, w * 0.08, h * (0.33 + i * 0.165), h * 0.068, '#2a241c', { align: 'left', weight: 700, font: 'Georgia, serif', fit: w * 0.86 })); }, { px: 190, frame: 0x3a2214 }); p.end();
  await kit.breath();
  const L = []; for (const T of TABLES) { const q = T.near ? kit.near : p; q.at(T.at[0], 0, T.at[1], (T.turn || 0) * PI / 2); L.push(await T.build(T.near ? { ...kit, pile: q } : kit, T)); q.end(); await kit.breath(); }
  const pulse = kit.pulse;
  return { frame(dt, t) { pulse[1] = 0.98 + 0.02 * Math.sin(t * 5.3) * Math.sin(t * 1.7); for (const l of L) if (l && l.frame) l.frame(dt, t); },
    hear(dt, t) { for (const l of L) if (l && l.hear) l.hear(dt, t); },   // (he is somewhere else and doesn't see in: what he hears through the doors)
    on(use, m, who, t) { for (const l of L) if (l && l.on) l.on(use, m, who, t); } };
}

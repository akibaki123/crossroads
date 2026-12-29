// The cold side: the wall of ice that closes the far left, three who stand frozen in it (nothing anywhere says a word about
// them), the frozen lake with its fishing hole, and a few things people leave on the ice.
import { G0, TAU, rng, noise, clamp, lerp, LANE, spline, laneAway } from './lib.js';
import { flame } from './dress.js';

// the wall's foot: x by z
const WALL = [[-52.4, 12], [-52, 17], [-51.2, 21], [-52.2, 23.6], [-54.4, 25.2], [-56.2, 28], [-56.9, 31.2], [-57.4, 34], [-58.6, 38.6]];
const wallX = (z) => { for (let i = 0; i + 1 < WALL.length; i++) if (z <= WALL[i + 1][1]) return lerp(WALL[i][0], WALL[i + 1][0], clamp((z - WALL[i][1]) / (WALL[i + 1][1] - WALL[i][1]))); return WALL[WALL.length - 1][0]; };
const STANDS = [[25.2, 1.0, 0.1, '#e2474c', '#2b1a12', 'reach'], [28.1, 1.6, -0.12, '#f2b83e', '#141014', 'up'], [31.2, 1.0, 0.26, '#7768ae', '#7a3b20', 'face']];

export function buildIce(c, clear) {
  const P = c.pile('ice'), r = rng(61);
  // the cliff: a skin of facets
  const NZ = 60, NY = 16, pts = [];
  for (let i = 0; i <= NZ; i++) {
    const z = 12 + 27 * i / NZ, x = wallX(z), top = 10 + noise(z * 0.3, 3) * 4 + noise(z * 1.1, 8) * 1.6 - Math.max(0, z - 33) * 1.5, row = [];
    const niche = STANDS.some((s) => Math.abs(z - s[0]) < 1.5);
    for (let j = 0; j <= NY; j++) { const t = j / NY, y = -1 + t * (top + 1), rough = noise(z * 0.55, y * 0.45) * 1.3 + noise(z * 1.6, y * 1.3) * 0.5; row.push([x - t * t * 2.6 + (niche && y < 5.5 ? -0.45 : rough) - (j === NY ? 3 : 0), y, z + noise(y * 0.8, z) * 0.4]); }
    pts.push(row);
  }
  const col = ['#8cc4e4', '#a8d6ee', '#6aa8d4', '#c4e6f6'], T = [], C = [];
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NY; j++) { const a = pts[i][j], b = pts[i + 1][j], d = pts[i + 1][j + 1], e = pts[i][j + 1], k = Math.floor(noise(i * 0.35, j * 0.5) * 2 + 2 + (i * 7 + j * 3) % 3 * 0.34) % 4; T.push(...a, ...b, ...d, ...a, ...d, ...e); C.push(col[k], col[(k + (i + j) % 2) % 4]); }
  P.tris(T, C, { m: 'ice' });
  for (let i = 0; i < NZ; i += 3) { const p = pts[i][NY]; P.ico(1 + r() * 0.8, '#eef7fc', p[0] + 0.6, p[1], p[2], { sy: 0.55, m: 'snow', ry: r() * 3 }, 0); for (let k = 0; k < 3; k++) { const h = 0.7 + r() * 1.8; P.cyl(0.02, 0.16 + h * 0.05, h, '#d8f0fc', p[0] + 1.3 + r() * 0.4, p[1] - h - 0.1, p[2] + (k - 1) * 0.4 + r() * 0.2, { rx: Math.PI, m: 'ice' }, 5); } }
  for (let i = 0; i + 1 < WALL.length; i++) c.col.wall([WALL[i][0] + 0.4, WALL[i][1]], [WALL[i + 1][0] + 0.4, WALL[i + 1][1]], 0.9);
  for (let z = 13; z < 38; z += 2.3) P.rock(0.8 + r() * 0.9, '#b8e0f4', wallX(z) + 0.5 + r() * 0.3, G0 + 0.1, z + r(), { m: 'ice', ry: z, sy: 0.8 });
  // the three: each where it was when it happened
  for (const [z, y, tilt, coat, hair, pose] of STANDS) {
    const x = wallX(z) + 0.55;
    P.at(x, G0 + y - 0.4, z, 1.35, 0, tilt, 1.15); frozen(P, coat, hair, pose); P.end();
    clear.push({ at: [x + 0.2, G0 + y + 1.1, z], s: [1.15, 2.1, 1.3], seed: z | 0, op: 0.22 });
  }
  // the lake: cracked ice a finger above the quay, the hole, what one sits on
  const lake = [[-52.6, 26.8], [-50.6, 24.6], [-46.4, 23.8], [-42, 24.4], [-37.4, 24], [-33.6, 25.4], [-32, 28.6], [-33.4, 33], [-38.4, 36.2], [-45, 37.2], [-50.4, 35.4], [-53.4, 31]];
  P.slab(lake, G0 + 0.06, 0, '#7fbcdc', { m: 'ice', fine: 2.4 });
  const [hx, hz] = [-43.4, 30.6];
  P.disc(2.25, 0.03, '#0c3050', hx, G0 + 0.07, hz, { m: 'lacquer' }, 24);
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.rock(0.3 + (i % 3) * 0.1, '#eaf8ff', hx + Math.cos(a) * 2.5, G0 + 0.16, hz + Math.sin(a) * 2.5, { rx: i, m: 'snow' }); }
  c.col.circle(hx, hz, 2.3, -2, G0 + 1.2);
  // a sled, a bucket of fish, a brazier that warms the ice (and shows where)
  P.at(-37.4, G0 + 0.06, 33.4, -0.7); for (const s of [-1, 1]) P.tube([[s * 0.5, 0.1, -1.1], [s * 0.5, 0.06, 0.7], [s * 0.5, 0.5, 1.15]], 0.07, '#8a4a22', {}, 10, 5); for (let i = 0; i < 5; i++) P.box(1.2, 0.07, 0.26, '#b9803e', 0, 0.36, -0.9 + i * 0.34, { m: 'planks' }); P.box(0.7, 0.5, 0.6, '#3f6f8a', 0, 0.43, -0.6); P.end(); c.col.circle(-37.4, 33.4, 1, -1, 2.5);
  P.cyl(0.34, 0.26, 0.5, '#8a98a8', -40.4, G0 + 0.06, 32.8, { m: 'metal' }, 10); for (let i = 0; i < 3; i++) P.ball(0.13, '#c8d8e8', -40.5 + i * 0.12, G0 + 0.62, 32.8 + (i - 1) * 0.1, { sx: 0.6, sy: 1.8, rz: (i - 1) * 0.5, m: 'metal' }, 6, 5);
  const bx = -45.2, bz = 33.6;
  { const L = spline(LANE, 90); for (let k = 3; k < 74; k++) for (const s of [-1, 1]) { const a = L[k - 1], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, o = 1.75 + r() * 0.35, x = L[k][0] + nx * s * o, z = L[k][1] + nz * s * o; if (r() < 0.25 || laneAway(x, z) < 1.55 || (s < 0 && k > 44)) continue; P.ico(0.16 + r() * 0.22, r() < 0.5 ? '#e4f0fa' : '#cfe2f2', x, G0 + 0.03, z, { sy: 0.6, sx: 1.3, ry: r() * 6, m: 'snow' }); } }
  // lanterns of ice with a flame inside, along the way from the door (they light the snow and point at the volcano)
  for (const [x, z] of [[-47.6, 27.4], [-41.2, 27.4], ...laneLamps()]) { iceLantern(c, P, x, z); c.col.circle(x, z, 0.35, -1, G0 + 0.8); }
  P.cyl(0.55, 0.38, 0.7, '#4a3a40', bx, G0 + 0.55, bz, { m: 'metal' }, 10); for (let i = 0; i < 3; i++) P.rod([bx + Math.cos(i * 2.1) * 0.5, G0, bz + Math.sin(i * 2.1) * 0.5], [bx, G0 + 0.8, bz], 0.06, '#2b2236');
  for (let i = 0; i < 4; i++) P.rod([bx + Math.cos(i * 1.6) * 0.36, G0 + 1.1, bz + Math.sin(i * 1.6) * 0.36], [bx - Math.cos(i * 1.6) * 0.2, G0 + 1.42, bz - Math.sin(i * 1.6) * 0.2], 0.07, '#4a2a1c', { m: 'planks' }, 5); for (const [q, k, s0] of [[-0.18, 0.06, 0.62], [0.2, -0.05, 0.56], [0, 0.12, 0.85]]) flame(c, bx + q, G0 + 1.3 + s0 * 0.75, bz + k, s0, 0.8); c.pool(bx, G0 + 0.07, bz, '#ff9a50', 5.4, 0.7); for (let i = 0; i < 9; i++) c.puff({ at: [bx, G0 + 1.8, bz], size: 0.06, color: '#ffb040', a: 0.9, kind: 5, phase: i / 9 });
  for (let i = 0; i < 3; i++) c.puff({ at: [bx, G0 + 2, bz], size: 0.6, color: '#d8b8c8', a: 0.3, kind: 3, phase: i / 3 });
  c.col.circle(bx, bz, 0.7, -1, 3); c.lamp(bx, G0 + 2.2, bz, '#ff8a3a', 1.5, 9);
  for (const [x, z] of [[-35.6, 28.8], [-49, 32.6]]) { P.cyl(0.36, 0.36, 0.12, '#8a5530', x, G0 + 0.7, z, { m: 'planks' }, 9); for (let k = 0; k < 3; k++) P.rod([x + Math.cos(k * 2.1) * 0.3, G0, z + Math.sin(k * 2.1) * 0.3], [x, G0 + 0.72, z], 0.05, '#5e3a1e'); c.col.circle(x, z, 0.4, -1, 2); }
}
// pairs of lanterns beside the trodden way: they lead from the door to the street
function laneLamps() { const out = [], L = spline(LANE, 60); for (const k of [9, 20, 31, 42, 52]) { const a = L[k - 1], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (const s of [-1, 1]) { const x = L[k][0] + nx * s * 2.05, z = L[k][1] + nz * s * 2.05; if (!(s < 0 && (k > 31 || k === 9)) && !(x > -27.2)) out.push([x, z]); } } return out; }
// a pail of ice with a candle in it: it glows from inside
function iceLantern(c, P, x, z) {
  P.cyl(0.42, 0.5, 0.12, '#eef7fc', x, G0, z, { m: 'snow' }, 10).cyl(0.3, 0.25, 0.52, '#ffb46a', x, G0 + 0.1, z, { glow: true, grad: '#bfe4ff', k: 0.92 }, 10); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; P.rod([x + Math.cos(a) * 0.25, G0 + 0.1, z + Math.sin(a) * 0.25], [x + Math.cos(a) * 0.305, G0 + 0.64, z + Math.sin(a) * 0.305], 0.025, '#e4f6ff', { m: 'ice' }, 4); } P.torus(0.3, 0.045, '#eef9ff', x, G0 + 0.63, z, { rx: Math.PI / 2, m: 'ice' }, 4, 12);
  flame(c, x, G0 + 0.68, z, 0.22, 1.6); c.lamp(x, G0 + 1.1, z, '#ffa850', 0.8, 6); c.pool(x, G0 + 0.07, z, '#ffae6a', 2.6, 0.55);
}
// somebody, caught mid-something
function frozen(P, coat, hair, pose) {
  const skin = '#d8a890', D = '#2a2436';
  const limb = (a, b, r0, r1, col) => { P.rod(a, b, r0, col, { r2: r1 }, 7).ball(r1, col, ...b, {}, 6, 5); };
  const legs = pose === 'reach' ? [[[-0.16, 1.05, 0], [-0.24, 0.55, 0.35], [-0.22, 0.05, 0.5]], [[0.16, 1.05, 0], [0.22, 0.6, -0.1], [0.26, 0.2, -0.62]]] : [[[-0.16, 1.05, 0], [-0.2, 0.55, 0.02], [-0.22, 0.05, 0]], [[0.16, 1.05, 0], [0.2, 0.55, 0.02], [0.22, 0.05, 0]]];
  for (const [h, k, f] of legs) { limb(h, k, 0.14, 0.11, D); limb(k, f, 0.11, 0.09, D); P.box(0.18, 0.13, 0.36, '#1c1418', f[0], f[1] - 0.09, f[2] + 0.08); }
  P.cyl(0.29, 0.25, 0.9, coat, 0, 0.98, 0, {}, 10).ball(0.29, coat, 0, 1.86, 0, { sy: 0.55, sz: 0.85 }, 10, 6).cyl(0.34, 0.31, 0.16, coat, 0, 0.92, 0, { k: 0.8 }, 10);
  const arms = { reach: [[[-0.3, 1.82, 0], [-0.52, 1.55, -0.25], [-0.6, 1.3, -0.5]], [[0.3, 1.82, 0], [0.42, 1.95, 0.4], [0.46, 2.18, 0.72]]], up: [[[-0.3, 1.82, 0], [-0.58, 2.15, 0.08], [-0.55, 2.68, 0.14]], [[0.3, 1.82, 0], [0.58, 2.15, 0.08], [0.55, 2.68, 0.14]]], face: [[[-0.3, 1.82, 0], [-0.46, 1.6, 0.3], [-0.14, 2.06, 0.34]], [[0.3, 1.82, 0], [0.46, 1.6, 0.3], [0.14, 2.06, 0.34]]] }[pose];
  for (const [s, e, h] of arms) { limb(s, e, 0.11, 0.09, coat); limb(e, h, 0.09, 0.075, coat); P.ball(0.1, skin, ...h, {}, 7, 5); }
  P.cyl(0.09, 0.1, 0.16, skin, 0, 1.94, 0, {}, 8).ball(0.25, skin, 0, 2.28, 0, { sy: 1.08 }, 14, 10).ball(0.27, hair, 0, 2.36, -0.06, { sy: 0.85 }, 12, 8).ball(0.05, skin, 0, 2.25, 0.25, {}, 6, 5);
  for (const s of [-1, 1]) P.ball(0.062, '#f4f0ea', s * 0.095, 2.34, 0.21, {}, 8, 6).ball(0.03, '#140c10', s * 0.095, 2.34, 0.27, {}, 6, 5).rod([s * 0.16, 2.47, 0.22], [s * 0.04, 2.45, 0.25], 0.018, '#3a2018');
  P.ball(0.075, '#3a0d18', 0, 2.13, 0.215, { sy: pose === 'face' ? 0.6 : 1.25, sz: 0.5 }, 8, 6);
}

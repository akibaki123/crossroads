// Inside the volcano: a low cave, closed all round (a shell of its own, with the two ways in as short passages out to the
// skin), seven tunnel mouths of the old mine along its back, warm light out of cracks. Sketch units.
import { VO, TAU, rng, noise } from './lib.js';

const N = 96, CX = 10.4, CZ = 7.0, FLOOR = 0.2;
// height over the island and how far out, from the foot of the wall to the middle of the ceiling
const PROF = [[0.2, 1], [1.4, 0.985], [2.6, 0.955], [3.5, 0.87], [4.1, 0.71], [4.55, 0.5], [4.75, 0.27]], TOP = 4.65;
// the corners: the wall's reach by angle
const KN = [[0, 1], [0.5, 1], [0.9, 0.85], [1.25, 1.02], [1.8, 0.98], [2.2, 0.84], [2.55, 1], [3.05, 1], [3.55, 0.85], [3.9, 1], [5.5, 1], [5.9, 0.85], [TAU, 1]];
const K = (a) => { a = ((a % TAU) + TAU) % TAU; let i = 1; while (KN[i][0] < a) i++; const [a0, k0] = KN[i - 1], [a1, k1] = KN[i]; return k0 + (k1 - k0) * (a - a0) / (a1 - a0); };
const back = (a) => a > 3.93 && a < 5.5;   // the mine's wall: upright and plain
const point = (a, j) => {
  const [y, s0] = PROF[j], flat = back(((a % TAU) + TAU) % TAU) && j < 3, s = flat ? 1 : s0 * (1 - 0.06 * Math.abs(noise(Math.cos(a) * 6, j * 1.7, Math.sin(a) * 6))), k = K(a);
  return [VO[0] + Math.cos(a) * CX * k * s, y + (j > 2 ? 0.28 * noise(Math.cos(a) * 9, j * 2.3, Math.sin(a) * 9) : 0), VO[1] + Math.sin(a) * CZ * k * s];
};
// how far out the wall stands at its foot, towards (vx, vz) from the middle
export const caveR = (vx, vz) => { const b = Math.atan2(vz / CZ, vx / CX), k = K(b); return Math.hypot(Math.cos(b) * CX * k, Math.sin(b) * CZ * k); };

// quads turned so that they face `to`
function face(G, a, b, c, d, to) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ok = n[0] * (to[0] - a[0]) + n[1] * (to[1] - a[1]) + n[2] * (to[2] - a[2]) >= 0;
  if (ok) G.push(...a, ...b, ...c, ...a, ...c, ...d); else G.push(...a, ...c, ...b, ...a, ...d, ...c);
}

export function buildCave(c, P, vp, mouths, VH, BASE) {
  const [cx, cz] = VO, mid = [cx, 1.6, cz], G = [[], [], []], tone = ['#5a4a66', '#7a5254', '#4a4260'], M = { m: 'cave' };
  const V = Array.from({ length: N + 1 }, (_, i) => PROF.map((_, j) => point((i % N) / N * TAU, j)));
  const holes = mouths.map(([m, w]) => [m, w, Math.floor((m - w - 0.03) / TAU * N), Math.ceil((m + w + 0.03) / TAU * N)]);
  const pick = (i, j) => G[j > 3 ? 0 : Math.floor(noise(i * 0.23 + 3, j * 0.9) * 2.4 + 4) % 3];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < PROF.length - 1; j++) { if (j < 3 && holes.some((h) => i >= h[2] && i < h[3])) continue; face(pick(i, j), V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1], mid); }
    const t = PROF.length - 1, top = [cx, TOP, cz]; face(pick(i, t), V[i][t], V[i + 1][t], top, top, mid);
  }
  // the ways in: walls and a roof from the cave out to the skin, and the stone over the outer end
  const out = (i, y, o) => vp((i / N) * TAU, (y - BASE) / VH, o);
  for (const [m, w, i0, i1] of holes) {
    const am = m, through = (y) => { const q = vp(am, 0, -1.5); return [q[0], y, q[2]]; };
    for (const i of [i0, i1]) for (let j = 0; j < 3; j++) face(G[2], V[(i + N) % N][j], out(i, PROF[j][0], 0.25), out(i, PROF[j + 1][0], 0.25), V[(i + N) % N][j + 1], through(1.6));
    for (let i = i0; i < i1; i++) {
      face(G[0], V[i][3], V[i + 1][3], out(i + 1, PROF[3][0], 0.25), out(i, PROF[3][0], 0.25), through(1));
      const far = vp(am, 0, 6); face(G[2], out(i, PROF[3][0], 0.25), out(i + 1, PROF[3][0], 0.25), out(i + 1, 4.6, 0.1), out(i, 4.6, 0.1), [far[0], 4, far[2]]);
    }
  }
  G.forEach((g, k) => P.tris(g, tone[k], M));

  // the old mine: seven mouths in the back wall, timbered, rails running out of each, a lantern over it
  const rn = rng(77);
  for (let k = 0; k < 7; k++) {
    const a = 4.71 + (k - 3) * 0.222, x = cx + Math.cos(a) * CX, z = cz + Math.sin(a) * CZ, nx = -Math.cos(a) / CX, nz = -Math.sin(a) / CZ;
    P.at(x, FLOOR, z, Math.atan2(nx, nz));
    const arch = (w, h, col, d) => { const T = []; const n = 10, pts = [[-w, 0]]; for (let i = 0; i <= n; i++) { const q = Math.PI - i / n * Math.PI; pts.push([Math.cos(q) * w, h + Math.sin(q) * w]); } pts.push([w, 0]); for (let i = 0; i < pts.length - 1; i++) T.push(0, h * 0.5, d, pts[i + 1][0], pts[i + 1][1], d, pts[i][0], pts[i][1], d); T.push(0, h * 0.5, d, -w, 0, d, w, 0, d); P.tris(T, col, { glow: true }); };
    arch(0.62, 1.35, '#2a141a', 0.2); arch(0.46, 1.12, '#160a12', 0.24); arch(0.27, 0.78, '#070306', 0.28);
    for (const s of [-1, 1]) P.box(0.17, 1.95, 0.3, '#6e4426', s * 0.7, 0, 0.3, { m: 'planks' });
    P.box(1.68, 0.24, 0.38, '#80522c', 0, 1.95, 0.32, { m: 'planks' });
    // rock shouldering out between two mouths, so each is a hole of its own
    for (const s of k === 6 ? [-1, 1] : [-1]) for (let i = 0; i < 4; i++) P.rock(0.3 + rn() * 0.14 - i * 0.02, tone[(i + k) % 3], s * (1.1 + (rn() - 0.5) * 0.12), 0.2 + i * 0.6, 0.12, { ry: rn() * 6, rx: rn() * 3, sx: 0.8, m: 'cave' });
    for (const s of [-1, 1]) P.rod([s * 0.26, 0.14, 0.3], [s * 0.26, 0.14, 1.75], 0.035, '#9a98a8', { m: 'metal' }, 4);
    for (let i = 0; i < 3; i++) P.box(0.76, 0.05, 0.16, '#5a3a24', 0, 0.08, 0.55 + i * 0.5, { m: 'planks' });
    P.ico(0.1, '#ffd060', 0, 2.42, 0.5, { glow: true, pulse: 1 }, 1).rod([0, 2.15, 0.45], [0, 2.32, 0.5], 0.025, '#2a2024', {}, 4);
    if (k % 2 === 0) P.ico(0.13 + rn() * 0.07, '#ffc93c', (rn() - 0.5) * 0.8, 0.2, 1.9, { m: 'metal' });
    const p = P.world(0, 2.6, 0.9); c.lamp(p.x, p.y, p.z, '#ffa850', 0.9, 4.6); c.halo(p.x, p.y - 0.1, p.z, '#ffa040', 1.2, 0.5);
    P.end();
  }
  // a small pool that never cooled
  { const x = cx + 2.9, z = cz + 5.3; P.cyl(0.85, 0.85, 0.05, '#ff5a14', x, 0.27, z, { glow: true, pulse: 1, sz: 0.75 }, 14); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; P.rock(0.26 + (i % 3) * 0.06, '#4a3038', x + Math.cos(a) * 0.95, 0.33, z + Math.sin(a) * 0.72, { ry: a, sy: 0.6, m: 'cave' }); } c.lamp(x, 1.1, z, '#ff7a20', 1.3, 6); c.col.circle(x, z, 0.9, -1, 1.5); }
  // ---- what makes one look round: crystals that shine by themselves, a hole in the roof with the fire's light in it, the pirates' hoard, a cart, bats
  const crystal = (x, z, y, n, col, s, up = 1) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + x, d = 0.1 + (i % 4) * 0.13, h = s * (0.5 + rn() * 0.9), q = [x + Math.cos(a) * d * s, y, z + Math.sin(a) * d * s]; P.at(...q, a, up * (0.12 + d * 0.9) * (up > 0 ? 1 : -1)).cyl(0.09 * s, 0.13 * s, h * 0.75, col, 0, up > 0 ? 0 : -h * 0.75, 0, { glow: true, k: 0.62, grad: '#e8f8ff' }, 6).cyl(up > 0 ? 0 : 0.09 * s, up > 0 ? 0.09 * s : 0, h * 0.28, '#f0fbff', 0, up > 0 ? h * 0.75 : -h * 1.03, 0, { glow: true, k: 0.85 }, 6).end(); } c.lamp(x, y + up * 0.9, z, col, 1.25, 6.5); c.halo(x, y + up * 0.45, z, col, 2.6 * s, 0.4); c.pool(x, 0.3, z, col, 2.6, 0.7); };
  crystal(cx - 9.0, cz + 0.6, 0.25, 9, '#3fd0e0', 1.15); crystal(cx + 8.4, cz + 1.9, 0.25, 8, '#b070ff', 1.1); crystal(cx - 2.6, cz + 5.9, 0.25, 7, '#48e0a0', 0.8); crystal(cx - 4.6, cz - 1.0, 4.5, 6, '#3fd0e0', 0.7, -1); crystal(cx + 5.4, cz + 1.0, 4.4, 6, '#b070ff', 0.7, -1); for (const [x, z] of [[-9.0, 0.6], [8.4, 1.9]]) c.col.circle(cx + x, cz + z, 0.75, -1, 2);
  P.cyl(0.95, 0.8, 0.3, '#ff7a28', cx + 0.6, 4.62, cz + 0.4, { glow: true, pulse: 1, open: true }, 12).cyl(0.78, 0.78, 0.04, '#ffc060', cx + 0.6, 4.7, cz + 0.4, { glow: true }, 12); c.beam(cx + 0.6, 0.35, 4.7, cz + 0.4, '#ff9040', 1.5, 0.7, 0.55); c.pool(cx + 0.6, 0.3, cz + 0.4, '#ff9a50', 3.0, 1.3); c.lamp(cx + 0.6, 3.4, cz + 0.4, '#ff9040', 1.9, 9); for (let i = 0; i < 26; i++) c.puff({ at: [cx + 0.6 + (rn() - 0.5) * 1.4, 0.4 + rn() * 2, cz + 0.4 + (rn() - 0.5) * 1.4], size: 0.05, color: '#ffc070', a: 0.9, kind: 5, phase: rn() });
  { // the hoard: a heap of gold with a chest open in it, a crown, a goblet, somebody who never left it
    const x = cx + 6.9, z = cz + 4.0; P.ball(1.5, '#e8a828', x, 0.05, z, { sy: 0.42, m: 'metal' }, 18, 9); for (let i = 0; i < 90; i++) { const a = rn() * TAU, d = Math.sqrt(rn()) * 1.55, h = 0.62 * Math.sqrt(Math.max(0, 1 - (d / 1.52) ** 2)); P.cyl(0.11, 0.11, 0.035, i % 6 ? '#ffd048' : '#f4f0ff', x + Math.cos(a) * d, 0.1 + h, z + Math.sin(a) * d, { m: 'metal', rx: (rn() - 0.5) * 1.2, rz: (rn() - 0.5) * 1.2 }, 9); }
    P.at(x - 0.2, 0.55, z - 0.35, -0.7, 0.12).box(1.25, 0.55, 0.8, '#6a3a1c', 0, 0, 0, { m: 'planks' }); for (const q of [-0.5, 0, 0.5]) P.box(0.1, 0.58, 0.84, '#c8963a', q, 0, 0, { m: 'metal' }); P.at(0, 0.55, -0.4, 0, -1.05).cyl(0.4, 0.4, 1.25, '#6a3a1c', 0, -0.625 + 0.0, 0.4, { rz: Math.PI / 2, m: 'planks' }, 12).end(); P.ball(0.42, '#ffd048', 0, 0.5, 0, { sx: 1.3, sy: 0.4, sz: 0.8, m: 'metal' }, 12, 6).end();
    for (let i = 0; i < 8; i++) P.ico(0.08, ['#ff3a5a', '#3ad0ff', '#5aff9a', '#ffe05a'][i % 4], x + Math.cos(i * 2.4) * (0.5 + (i % 3) * 0.3), 0.62 - (i % 3) * 0.08, z + Math.sin(i * 2.4) * (0.5 + (i % 3) * 0.3), { glow: true, k: 0.8 }); P.cyl(0.24, 0.2, 0.16, '#ffd048', x + 0.75, 0.52, z + 0.5, { m: 'metal', open: true }, 10); for (let i = 0; i < 5; i++) P.cyl(0, 0.05, 0.14, '#ffd048', x + 0.75 + Math.cos(i * 1.257) * 0.23, 0.68, z + 0.5 + Math.sin(i * 1.257) * 0.23, { m: 'metal' }, 4);
    c.lamp(x, 2.0, z, '#ffd060', 1.6, 6); c.halo(x, 0.8, z, '#ffc040', 2.8, 0.35); c.col.circle(x, z, 1.45, -1, 1.6); const B = '#efe4c8'; P.at(x - 1.75, 0.28, z + 0.9, 2.5); P.ball(0.2, B, 0, 1.12, 0.12, { sy: 1.05 }, 10, 8).box(0.2, 0.1, 0.16, B, 0, 0.93, 0.18).cyl(0.16, 0.2, 0.05, B, 0, 0.12, 0, {}, 8).rod([0, 0.15, 0], [0, 0.95, 0.03], 0.04, B); for (const s of [-1, 1]) P.ball(0.055, '#120a0c', s * 0.075, 1.14, 0.29, {}, 6, 5).rod([s * 0.14, 0.15, 0], [s * 0.2, 0.5, 0.5], 0.04, B).rod([s * 0.2, 0.5, 0.5], [s * 0.22, 0.03, 0.62], 0.035, B).rod([s * 0.2, 0.85, 0], [s * 0.34, 0.5, 0.2], 0.035, B).rod([s * 0.34, 0.5, 0.2], [s * 0.1, 0.46, 0.46], 0.03, B); for (let i = 0; i < 4; i++) P.torus(0.17 - i * 0.015, 0.02, B, 0, 0.84 - i * 0.12, 0.02, { rx: Math.PI / 2, sy: 0.75 }, 4, 12); P.cyl(0.28, 0.32, 0.07, '#1c1420', 0, 1.26, 0.08, {}, 12).ball(0.2, '#1c1420', 0, 1.33, 0.08, { sy: 0.7 }, 10, 6).cyl(0.08, 0.06, 0.14, '#ffd048', 0.1, 0.5, 0.5, { m: 'metal' }, 8).end(); }
  { // a cart full of ore on a turned-over rail, picks, a rope down from the roof, barrels, a string of lanterns from post to post
    P.at(cx - 4.4, 0.28, cz - 1.7, 0.95).quad([-0.55, 0.35, 0.8], [0.55, 0.35, 0.8], [0.72, 1.05, 1.0], [-0.72, 1.05, 1.0], '#5a6068', { m: 'metal' }).quad([0.55, 0.35, -0.8], [-0.55, 0.35, -0.8], [-0.72, 1.05, -1.0], [0.72, 1.05, -1.0], '#5a6068', { m: 'metal' }); for (const s of [-1, 1]) { P.quad([s * 0.55, 0.35, -s * -0.8], [s * 0.55, 0.35, -s * 0.8], [s * 0.72, 1.05, -s * 1.0], [s * 0.72, 1.05, -s * -1.0], '#6a7078', { m: 'metal' }); for (const q of [-0.5, 0.5]) P.cyl(0.2, 0.2, 0.09, '#2a2830', s * 0.48, 0.16, q, { rz: Math.PI / 2, m: 'metal' }, 12); } P.box(1.1, 0.06, 1.6, '#3a3840', 0, 0.32, 0, { m: 'metal' }); for (let i = 0; i < 15; i++) P.rock(0.22, i % 3 ? '#5a4a58' : '#e8b040', (rn() - 0.5) * 0.95, 0.98 + rn() * 0.22, (rn() - 0.5) * 1.5, { ry: i, m: i % 3 ? 'cave' : 'metal' }); P.end(); c.col.box(cx - 4.4, cz - 1.7, 1.5, 2.1, 0.95, -1, 1.6);
    for (const [x, z, a] of [[-6.0, -1.0, 0.4], [3.4, -3.4, -0.5]]) P.rod([cx + x, 0.3, cz + z], [cx + x + a, 1.5, cz + z - 0.3], 0.045, '#8a5a34').tube([[cx + x + a - 0.35, 1.28, cz + z - 0.3], [cx + x + a, 1.52, cz + z - 0.3], [cx + x + a + 0.35, 1.36, cz + z - 0.3]], 0.05, '#8a8a98', { m: 'metal' }, 8, 5);
    P.rod([cx - 1.6, 4.6, cz + 2.9], [cx - 1.6, 0.9, cz + 2.9], 0.045, '#c9a071').torus(0.2, 0.05, '#c9a071', cx - 1.6, 0.75, cz + 2.9, {}, 5, 12); const PT = [[-8.6, -0.6], [-5.2, 1.6], [-1.2, 4.4], [3.2, 4.8], [6.8, 1.2]]; for (let i = 0; i + 1 < PT.length; i++) { const A = [cx + PT[i][0], 3.7, cz + PT[i][1]], B = [cx + PT[i + 1][0], 3.7, cz + PT[i + 1][1]]; let p = A; for (let k = 1; k <= 8; k++) { const t = k / 8, q = [A[0] + (B[0] - A[0]) * t, 3.7 - 1.6 * t * (1 - t), A[2] + (B[2] - A[2]) * t]; P.rod(p, q, 0.022, '#2a2024', {}, 3); if (k === 3 || k === 6) { P.cyl(0.09, 0.11, 0.2, '#ffc060', q[0], q[1] - 0.36, q[2], { glow: true, grad: '#ff9040' }, 7).cyl(0.03, 0.14, 0.08, '#2a2024', q[0], q[1] - 0.16, q[2], {}, 7).cyl(0.13, 0.12, 0.04, '#2a2024', q[0], q[1] - 0.4, q[2], {}, 7); c.halo(q[0], q[1] - 0.26, q[2], '#ffa040', 1.2, 0.55); if (k === 3) c.lamp(q[0], q[1] - 0.5, q[2], '#ffa850', 0.85, 6); } p = q; } } }
  // two who still dig, two who look at the map
  c.seat(P, cx - 6.7, 0.28, cz - 2.4, 3.6, 'work', 0, 'miner1'); c.seat(P, cx + 2.6, 0.28, cz - 4.7, 3.0, 'work', 0, 'miner2'); c.seat(P, cx - 3.4, 0.28, cz + 3.3, Math.PI, 'watch'); c.seat(P, cx - 5.3, 0.28, cz + 1.9, 1.9, 'watch'); c.seat(P, cx + 4.6, 0.28, cz + 2.6, 0.95, 'watch');
  // humps of rock over the middle of the roof
  for (let i = 0; i < 16; i++) { const a = i * 2.4, f = 0.04 + (i / 16) * 0.42, x = cx + Math.cos(a) * CX * f, z = cz + Math.sin(a) * CZ * f, r = 0.75 + rn() * 0.6; P.rock(r, tone[i % 3], x, 4.78 + rn() * 0.2 - f * 0.35, z, { ry: a, rx: rn() * 0.5, sy: 0.45, m: 'cave' }); }
  // teeth of stone from the roof, all above a jumping head
  for (let i = 0; i < 22; i++) { const a = rn() * TAU, f = 0.12 + rn() * 0.55, x = cx + Math.cos(a) * CX * f, z = cz + Math.sin(a) * CZ * f, h = 0.35 + rn() * 0.45, top = f > 0.45 ? 4.35 : 4.7; P.cyl(0.16 + rn() * 0.12, 0.02, h, tone[i % 3], x, top - h, z, M, 5); }
}

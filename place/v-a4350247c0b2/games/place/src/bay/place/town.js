// The town on the quay: the odd houses, the garden walls that shut the backs, the kladionica, and what lies about in the street.
import * as THREE from 'three';
import { G0, HOUSES, rng, turn, TAU } from './lib.js';
import { lamp, pot, cat, palm, tree, line, wash, bulbs, cafe, bench, crate, barrel, boat } from './dress.js';
import { stories } from './stories.js';
import { buildKladionica } from './kladionica.js';
import { eastEnd } from './cosy.js';

const FRAME = '#f4e6c4', DARK = '#2b2440';
// one window in a wall whose face is at z = 0, looking +z
export function window_(c, P, x, y, w, h, { lit, shut, box = false, seed = 0 }) {
  P.box(w + 0.24, h + 0.24, 0.16, FRAME, x, y - 0.12, 0.04).box(w + 0.34, 0.12, 0.34, '#d9c29c', x, y - 0.22, 0.12);
  if (lit) { P.box(w, h, 0.06, '#1c1018', x, y, 0.1); c.pane(P, x, y + h / 2, 0.152, w, h, { kind: seed % 7 === 3 ? 1 : 0, seed: seed * 7.13 + x * 3.1 + y }); for (const q of [-1, 1]) if ((seed + (q > 0 ? 1 : 0)) % 3) P.box(w * 0.17, h, 0.02, ['#c2506a', '#b0703a', '#6a5aa0'][seed % 3], x + q * w * 0.41, y, 0.17); }
  else P.box(w, h, 0.06, '#2c3458', x, y, 0.13, { m: 'lacquer' });
  P.box(0.07, h, 0.05, FRAME, x, y, 0.18).box(w, 0.07, 0.05, FRAME, x, y + h * 0.62, 0.181);
  if (shut) for (const s of [-1, 1]) { const open = seed % 5 === s + 2; P.at(x + s * (w / 2 + 0.12), y - 0.04, 0.12, open ? s * 1.0 : s * 0.12).box(w * 0.5, h + 0.08, 0.1, shut, s * w * 0.25, 0, 0.03); for (let i = 1; i < 6; i++) P.box(w * 0.42, 0.05, 0.03, FRAME, s * w * 0.25, i * h / 6, 0.09, { k: 0.45 }); P.end(); }
  if (box) { P.box(w + 0.1, 0.24, 0.3, '#8a4a30', x, y - 0.42, 0.24); for (let i = 0; i < 5; i++) P.ico(0.15, i % 2 ? '#e8486a' : '#4a9a46', x - w / 2 + i * w / 4, y - 0.12, 0.26, { m: 'leaf' }); }
  if (lit) { const p = P.world(x, y + h * 0.3, 0.9); c.lamp(p.x, p.y, p.z, lit, 0.16, 4); }
}
export function balcony(P, x, y, w, { pots = true, color = '#2b2440' } = {}) {
  P.box(w, 0.18, 0.85, '#e2cfae', x, y, 0.42);
  for (const s of [-0.4, 0.4]) P.box(0.16, 0.36, 0.5, '#c9b08a', x + s * w, y - 0.36, 0.26);
  P.rod([x - w / 2, y + 0.95, 0.82], [x + w / 2, y + 0.95, 0.82], 0.04, color);
  for (const s of [-1, 1]) P.rod([x + s * w / 2, y + 0.95, 0.82], [x + s * w / 2, y + 0.95, 0.02], 0.04, color);
  const n = Math.max(3, Math.round(w / 0.3));
  for (let i = 0; i <= n; i++) P.rod([x - w / 2 + i * w / n, y + 0.18, 0.82], [x - w / 2 + i * w / n, y + 0.95, 0.82], 0.022, color, {}, 3);
  if (pots) { for (const s of [-0.34, 0.3]) { P.cyl(0.16, 0.12, 0.26, '#b4613c', x + s * w, y + 0.18, 0.5, {}, 6).ico(0.24, '#3f8f4a', x + s * w, y + 0.6, 0.5, { m: 'leaf' }); } }
}
function roof(c, P, w, h, d, col, kind, seed) {
  const o = 0.3, W = w / 2 + o, D = d / 2 + o;
  P.box(w + 0.36, 0.28, d + 0.36, FRAME, 0, h - 0.1, 0);
  if (kind === 0) {   // hipped tiles
    const H = 1.5, r = Math.max(0.1, W - D * 0.9), Y = h + 0.18;
    const A = [-W, Y, D], B = [W, Y, D], C = [W, Y, -D], E = [-W, Y, -D], L = [-r, Y + H, 0], R = [r, Y + H, 0];
    P.quad(A, B, R, L, col, { m: 'roof' }).quad(C, E, L, R, col, { m: 'roof', k: 0.8 }).tris([...B, ...C, ...R, ...E, ...A, ...L], col, { m: 'roof', k: 0.9 });
    P.rod(L, R, 0.11, col).rod(A, L, 0.08, col).rod(B, R, 0.08, col);
  } else {            // flat, with a parapet and what people keep up there
    P.box(w + 0.1, 0.12, d + 0.1, '#6a5560', 0, h + 0.18, 0);
    for (const [bw, bd, x, z] of [[w + 0.2, 0.22, 0, d / 2], [w + 0.2, 0.22, 0, -d / 2], [0.22, d, w / 2, 0], [0.22, d, -w / 2, 0]]) P.box(bw, 0.6, bd, col, x, h + 0.18, z, { m: 'plaster' });
    P.cyl(0.55, 0.55, 0.9, '#8a9aa0', -w * 0.22, h + 0.3, -d * 0.1, { m: 'metal' }, 10);
    for (let i = 0; i < 3; i++) P.ico(0.34, '#3f8f4a', w * 0.1 + i * 0.45, h + 0.62, d * 0.3, { m: 'leaf' });
    if (seed % 2) cat(P, w / 2 - 0.3, h + 0.78, d / 2, 0.3, '#30303a');
  }
  const cx = w * 0.28, top = h + (kind ? 2.2 : 2.0);
  P.box(0.55, top - h, 0.55, '#a8584a', cx, h, -d * 0.2, { m: 'brick' }).box(0.7, 0.16, 0.7, '#6a4a50', cx, top, -d * 0.2);
  if (seed % 3 !== 2) { const p = P.world(cx, top + 0.6, -d * 0.2); for (let i = 0; i < 4; i++) c.puff({ at: [p.x, p.y, p.z], size: 0.9, color: '#8a7090', a: 0.4, kind: 3, phase: i / 4 + seed * 0.13 }); }
  P.rod([-w * 0.1, h + 0.2, -d * 0.3], [-w * 0.1, h + 2.8, -d * 0.3], 0.03, DARK);
  for (let i = 0; i < 3; i++) P.rod([-w * 0.1 - 0.5 + i * 0.1, h + 2.7 - i * 0.3, -d * 0.3], [-w * 0.1 + 0.5 - i * 0.1, h + 2.7 - i * 0.3, -d * 0.3], 0.022, DARK);
}
export function house(c, P, [x, z, w, h, d, col, yaw, shut, roofCol], seed) {
  const r = rng(seed * 57 + 11), y0 = G0;
  P.at(x, y0, z, yaw);
  P.box(w, h, d, col, 0, 0, 0, { m: 'plaster', fine: 1.1 });
  P.box(w + 0.16, 0.75, d + 0.16, '#8a7078', 0, 0, 0, { m: 'blocks', fine: 1.1 });
  for (const s of [-1, 1]) for (let i = 0; i * 0.62 + 0.9 < h - 0.4; i++) P.box(i % 2 ? 0.4 : 0.6, 0.45, 0.12, '#e2cfae', s * (w / 2 - (i % 2 ? 0.14 : 0.24)), 0.9 + i * 0.62, d / 2 + 0.02, { m: 'plaster' });
  P.box(w + 0.1, 0.16, d + 0.1, '#e2cfae', 0, 3.25, 0);
  P.at(0, 0, d / 2);
  // the door, its step, something over it
  const dx = (seed % 2 ? -1 : 1) * w * 0.22;
  P.box(1.36, 2.85, 0.16, FRAME, dx, 0, 0.04).box(1.1, 2.62, 0.1, shut, dx, 0, 0.14, { m: 'planks' }).box(0.45, 0.6, 0.03, '#ffd98a', dx, 1.8, 0.2, { glow: true }).ball(0.07, '#d8b060', dx + 0.33, 1.25, 0.23, {}, 6, 4).box(1.7, 0.22, 0.6, '#b8a090', dx, 0, 0.4, { m: 'blocks' });
  if (seed % 3 === 0) { P.at(dx, 3.0, 0.1, 0, 0.35); for (let i = 0; i < 6; i++) P.box(0.36, 0.08, 1.2, i % 2 ? '#f4e6c4' : '#c5443a', -0.9 + i * 0.36, 0, 0.6); P.end(); }
  else { P.box(0.24, 0.34, 0.24, '#ffd796', dx + 0.95, 2.4, 0.22, { glow: true }).box(0.36, 0.08, 0.34, DARK, dx + 0.95, 2.74, 0.22); const p = P.world(dx + 0.95, 2.4, 0.8), q = P.world(dx + 0.95, 2.57, 0.4), f = P.world(dx + 0.5, 0, 1.5); c.lamp(p.x, p.y, p.z, '#ffbc62', 0.55, 6); c.halo(q.x, q.y, q.z, '#ffae50', 1.3, 0.5); c.pool(f.x, G0, f.z, '#ffac60', 2.6, 0.45); }
  window_(c, P, -dx, 0.9, Math.min(1.2, w * 0.32), 1.5, { lit: seed % 4 === 3 ? null : '#ffd98a', shut: seed % 2 ? shut : null, seed });
  if (seed === 10) { c.panes[c.panes.length - 1].kind = 2; const q = P.world(-dx + 0.5, 2.3, 0.5); for (let i = 0; i < 4; i++) c.puff({ at: [q.x, q.y, q.z], size: 0.5, color: '#e8d0d0', a: 0.3, kind: 3, phase: i / 4 }); c.halo(q.x, q.y - 0.6, q.z, '#ffc070', 1.6, 0.4); }
  const cols = w > 3.7 ? [-w * 0.27, w * 0.27] : [-w * 0.24, w * 0.24], floors = Math.floor((h - 3.4) / 2.35);
  for (let f = 0; f < floors; f++) {
    const y = 4.15 + f * 2.35, bal = f === (seed % Math.max(1, floors));
    if (bal) { balcony(P, 0, y - 0.55, w * 0.86); if ([3, 6, 9].includes(seed)) { const q = P.world(w * 0.05, y - 0.55 + 0.18, 0.44); (c.balconies = c.balconies || []).push({ at: [q.x, q.y, q.z], yaw }); } window_(c, P, -w * 0.18, y - 0.3, 0.9, 1.65, { lit: '#ffc978', shut: null, seed: seed + f }); window_(c, P, w * 0.24, y, 0.7, 1.2, { lit: null, shut, seed: seed + f }); continue; }
    cols.forEach((cx, i) => window_(c, P, cx, y, 0.85, 1.3, { lit: r() < 0.5 ? (r() < 0.8 ? '#ffd184' : '#ffa8c0') : null, shut: r() < 0.75 ? shut : null, box: r() < 0.28, seed: seed * 3 + f * 2 + i }));
  }
  // pipes, a cable, a box on the wall
  P.rod([w / 2 - 0.14, 0.2, 0.14], [w / 2 - 0.14, h - 0.1, 0.14], 0.075, '#6a7a80', { m: 'metal' }, 6);
  if (floors > 1) P.box(0.7, 0.45, 0.34, '#c8c4bc', -w / 2 + 0.55, 5.9 + (seed % 2) * 2.35, 0.18, { m: 'metal' }).disc(0.14, 0.06, DARK, -w / 2 + 0.55, 6.1 + (seed % 2) * 2.35, 0.37, { rx: Math.PI / 2 }, 8);
  line(P, [-w / 2, h - 0.6, 0.1], [w / 2, h - 1.3 - (seed % 3) * 0.5, 0.1], 0.3);
  P.end();
  // the sides have a window or two as well
  for (const s of [-1, 1]) { P.at(s * w / 2, 0, 0, s * Math.PI / 2); for (let f = 0; f < floors; f += 2) window_(c, P, 0.1, 4.15 + f * 2.35, 0.7, 1.15, { lit: r() < 0.35 ? '#ffd184' : null, shut: null, seed: f + seed }); P.end(); }
  roof(c, P, w, h, d, roofCol, seed % 3 === 1 ? 1 : 0, seed);
  P.end();
  c.col.box(x, z, w + 0.2, d + 0.2, yaw, -2, y0 + h);
  const [ax, az] = turn(x, z, yaw, -dx * 1.7, d / 2 + 0.55), [bx, bz] = turn(x, z, yaw, w * 0.45, d / 2 + 0.5);
  pot(c, P, ax, y0, az, 1, seed); if (seed % 2 === 0) pot(c, P, bx, y0, bz, 0.8, seed + 2);
}
// a tuft of ivy on a wall whose face is at z
function ivy(P, x, y, z, s, r) {
  const T = [], K = [], f = Math.sign(z); for (let i = 0; i < 13; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.9, b = r() * TAU, l = 0.13 + r() * 0.09, Z = z + f * (0.02 + r() * 0.12); for (const q of [0, 1]) { const c1 = b + (q ? 1.9 : 0), c2 = c1 + 1.9; T.push(X, Y, Z + f * 0.05, X + Math.cos(c1) * l, Y + Math.sin(c1) * l, Z, X + Math.cos(c2) * l, Y + Math.sin(c2) * l, Z); K.push(['#3f8f4a', '#2f7345', '#6a9a46', '#265c38'][Math.floor(r() * 4)]); } } P.tris(T, K.flatMap((k) => [k]), { m: 'leaf' });
}
// a garden wall that shuts a gap, with ivy over it
function shut(c, P, a, b, h, col = '#c99a80', seed = 1) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), r = rng(seed * 7 + 3);
  P.at((a[0] + b[0]) / 2, G0, (a[1] + b[1]) / 2, yaw);
  P.box(l + 0.3, h, 0.6, col, 0, 0, 0, { m: 'plaster', fine: 1.2 }).box(l + 0.5, 0.25, 0.85, '#8a4f45', 0, h, 0, { m: 'roof' });
  for (let i = 0; i < l * 2.2; i++) ivy(P, (r() - 0.5) * l, h + 0.15 - r() * r() * h * 0.75, (r() < 0.5 ? -1 : 1) * 0.31, 0.32 + r() * 0.3, r);
  P.end(); c.col.wall(a, b, 0.7, -2, G0 + h);
}

export function buildTown(c) {
  const P = c.pile('left'), R = c.pile('right');
  HOUSES.forEach((h, i) => house(c, i < 5 ? P : R, h, i + 1));
  shut(c, P, [-17.9, -2.2], [-17.5, -5.6], 8.5, '#a3202f', 1); shut(c, R, [14.8, -9.4], [18.4, -5.2], 3.4, '#c99a80', 2); shut(c, R, [22.4, -3], [25, 0.8], 3.6, '#b98a86', 3); shut(c, R, [49, 23.4], [53.4, 21.2], 3, '#c99a80', 4); shut(c, R, [34, 10], [36.9, 8.1], 3, '#d0a878', 5); shut(c, R, [33.2, 5.6], [35.8, 7.6], 3, '#c99a80', 6);
  // boulders that shut the corner by the ice
  for (const [x, z, r] of [[-42.4, 4.2, 1.9], [-45.6, 4.6, 2.3], [-48.6, 3.4, 2.6], [-51, 7, 2.2]]) { P.rock(r, '#9cc4dc', x, G0 + r * 0.5, z, { sy: 1.25, ry: x, m: 'ice' }); c.col.circle(x, z, r * 0.95, -2, G0 + r * 2); }

  // the street's lamps that aren't the bonus board, palms where the snow has gone, trees, pots
  for (const [x, z, h, k, s] of [[38.1, 13, 5.4, 0.7, 1], [22.6, 1.8, 5.8, -0.5, 4]]) palm(c, x < 0 ? P : R, x, G0, z, h, k, s);
  tree(c, R, 15.3, G0, -6.9, 1.05, '#5f9048', 2); tree(c, R, 50.9, G0, 23.4, 0.85, '#4f8a3e', 4, '#ff9a2a');
  cafe(c, R, 22.6, G0, 6.4, 0.6); cafe(c, R, 37.6, G0, 15.2, -0.4, '#2f7a6a'); cafe(c, R, 26.4, G0, 9.6, -0.7); cafe(c, R, 13.2, G0, -4.0, 0.5, '#d08a2e'); cafe(c, P, -11.6, G0, -2.05, 0.05);
  wash(R, [22, G0 + 6.4, -1.6], [25.4, G0 + 6.9, 1.8], 1, c); wash(R, [38.4, G0 + 7.2, 8.2], [42, G0 + 6.6, 12.4], 2, c); wash(P, [-37.8, G0 + 7.4, -4.4], [-33.6, G0 + 8.4, -8], 3, c); wash(R, [44.2, G0 + 6.4, 17.6], [47.4, G0 + 4.8, 22], 4, c); wash(P, [-18.4, G0 + 11.4, 1.6], [-17.8, G0 + 8.3, -4.8], 5, c);
  bulbs(c, P, [-16.4, 11, -3], [-0.6, 14.4, -11.2], 2, 18); bulbs(c, R, [15.2, 15, -13.4], [25.6, 12.4, 1.2], 2.6, 16); bulbs(c, R, [-12, 8.6, -4.6], [17, 9.2, -6], 1.4, 24); bulbs(c, R, [33, 8.05, 14.02], [42, 7, 20], 0.9, 12);
  bench(c, R, 5.2, G0, 1.45, 0); bench(c, P, -7.3, G0, 1.95, 0.05); 
  for (const [x, z] of [[-14.4, -2.4], [16.4, -4.2], [37.3, 13]]) pot(c, x < 0 ? P : R, x, G0, z, 1.3, Math.abs(x | 0));
  for (const [x, z] of [[52.6, 25.2], [53.4, 25.4]]) barrel(c, x < 0 ? P : R, x, G0, z);
  crate(c, R, 51.7, G0, 24.7, 1.1, 0.4); crate(c, R, 51.8, G0 + 0.83, 24.7, 0.8, 0.9, false); 
  // a bell that calls the bingo boat: one on the quay before the casino, one on the island's beach; each under a small roof of its own, lit, nothing before it
  c.boatBells = [[-0.4, G0, 1.35], [3.6, 0.25, 41.6]]; for (const [k, [x, y, z]] of c.boatBells.entries()) { const Q = c.pile('ground'), W = '#6e4426', yaw = k ? Math.PI + 0.1 : 0; Q.at(x, y, z, yaw);
    Q.cyl(0.95, 1.02, 0.1, '#c9b0a0', 0, 0, 0, { m: 'blocks' }, 12); for (const s of [-1, 1]) { Q.box(0.14, 2.75, 0.16, W, s * 0.72, 0, 0, { m: 'planks' }).rod([s * 0.72, 2.1, 0], [s * 0.32, 2.62, 0], 0.045, W); Q.quad([-1.0, 2.72, s * 0.5], [1.0, 2.72, s * 0.5], [1.0, 3.12, 0], [-1.0, 3.12, 0], '#b0402f', { m: 'roof' }); }
    Q.box(1.7, 0.14, 0.18, W, 0, 2.6, 0, { m: 'planks' }).box(2.06, 0.06, 0.1, W, 0, 3.08, 0); Q.add(new THREE.LatheGeometry([[0.0, 0.5], [0.1, 0.5], [0.17, 0.44], [0.2, 0.25], [0.27, 0.08], [0.36, 0.0], [0.33, 0.0], [0.24, 0.1]].map((q) => new THREE.Vector2(...q)), 16), '#b9801f', { m: 'metal', y: 2.08, sx: 0.8, sy: 0.9, sz: 0.8 }).torus(0.276, 0.022, '#8a5a14', 0, 2.09, 0, { rx: Math.PI / 2, m: 'metal' }, 4, 16).ico(0.075, '#7a4a20', 0, 1.97, 0, {}, 1).rod([0, 1.94, 0], [0, 1.42, 0], 0.022, '#e9dfc0').ico(0.05, '#d3203f', 0, 1.4, 0, {}, 1);
    c.sign('BINGO', Q, 0, 1.0, 0.1, 0, 1.24, 0.46, { fg: '#fff0c8', bg: '#1f4f6a', kind: 'boat' }); c.sign('BINGO', Q, 0, 1.0, -0.1, Math.PI, 1.24, 0.46, { fg: '#fff0c8', bg: '#1f4f6a', kind: 'boat' }); Q.box(1.32, 0.54, 0.16, W, 0, 0.73, 0, { m: 'planks' });
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10, b = a + TAU / 10; Q.rod([0.86, 1.72 + Math.sin(a) * 0.27, Math.cos(a) * 0.27], [0.86, 1.72 + Math.sin(b) * 0.27, Math.cos(b) * 0.27], 0.075, Math.floor(i / 2.5) % 2 ? '#fff3d6' : '#d3203f', {}, 6); }
    Q.ico(0.07, '#ffe0a0', 0.45, 2.5, 0.16, { glow: true }, 1).ico(0.07, '#ffe0a0', -0.45, 2.5, 0.16, { glow: true }, 1); Q.end(); for (const s of [-1, 1]) c.lamp(x, y + 2.2, z + s * 1.3, '#ffc070', 0.42, 5); for (const s of [-0.45, 0.45]) c.halo(x + s, y + 2.55, z, '#ffb450', 0.9, 0.6); c.pool(x, k ? 0.25 : y, z, '#ffb468', 2.6, 0.6); c.col.box(x, z, 1.7, 0.3, yaw, y - 0.5, y + 2.7); }
  // cats that own the place
  cat(R, 16.4, G0 + 3.65, -7.4, 0.5, '#e08a3a', true); cat(R, 23.7, G0 + 3.85, -1.1, -0.9, '#30303a'); cat(R, 6.0, G0 + 0.72, 1.45, 0.2, '#d8d0c8'); cat(P, -14.9, G0, -0.9, 0.9, '#e08a3a'); cat(R, 51.2, G0 + 3.25, 22.3, -0.6, '#8a7060', true);

  // the quay: a rail where one could fall in, posts to tie up to, boats on the water
  buildBoats(c); stories(c); eastEnd(c, R);
  buildKladionica(c);
}
function buildBoats(c) {
  const P = c.pile('ground');
  for (const [x, z, yaw, l, w, col, k] of [[5.6, 6, 0.3, 4.2, 1.8, '#c23b2e', 1], [10.2, 8.6, 1.2, 3.8, 1.6, '#2f7a76', 1.2], [-7.6, 5.6, -0.15, 3.6, 1.5, '#e0a02e', 1.1], [43, 33, 0.9, 4.6, 1.9, '#4a6ab0', 1], [-24, 27.6, -1.1, 3.6, 1.5, '#e8e0d0', 1]]) c.float(x, z, k, (Q) => { boat(Q, x, -0.45, z, yaw, l, w, col); if (x === 10.2) cat(Q, 10.4, 0.05, 8.9, 2.4, '#e8e0d0', true); });
  for (const [x, z] of [[5.6, 6], [10.2, 8.6], [-7.6, 5.6]]) line(P, [x, 0.2, z - 0.8], [x + 0.4, G0 + 0.2, 3], 0.3, '#c9a071', 0.04, 5);
}

// The main roulette's own table: dark wood, brass, oxblood leather, the hanging board, two lamps, the stools. Everything that stands still goes into one mesh. Metres, y from the floor, +z where the door is.
import * as THREE from 'three';
import { piece, box, rod, ball, spun, bar } from '../roulette-kit/stuff.js';
export const TOP = 0.985, WHEEL = 1.28, LIFT = 0.055, D = 1.3, X = 4.86, ROUND = 1.5;                  // the cloth's height, the wheel, how far it stands on the table, half the depth, half the length, the round middle
export const CLOTHS = [{ id: 'a', x: -1.72, dir: -1 }, { id: 'b', x: 1.72, dir: 1 }].map((c) => ({ ...c, y: TOP + 0.004, z: -0.94, cu: 0.212, cw: 0.402 }));
// chairs in the table's frame: nine a cloth (the first nine the left one), and where each one's winnings are pushed
const HALF = [[1.3, 1.74], [2.15, 1.74], [3.0, 1.74], [3.85, 1.74], [5.33, 0.5], [5.33, -0.5], [4.55, -1.74], [3.85, -1.74], [3.15, -1.74]];
export const SEATS = [...HALF.map(([x, z]) => [-x, z]), ...HALF];
export const sideOf = (seat) => (seat < 9 ? 0 : 1);
export const trayOf = (seat) => { const [x, z] = SEATS[seat], s = Math.sign(x), a = Math.abs(x); return a > 5 ? [s * 4.64, z] : z > 0 ? [s * Math.max(1.62, a), 1.105] : [s * Math.min(4.35, a), -1.09]; };
export const STANDS = [2.42, -1.86], RACK = [[-2.12, -1.1], [2.12, -1.1]], SLOT = [[-1.56, -1.06], [1.56, -1.06]];   // where a croupier stands (the left one at -x); his chips; the brass slit the lost ones go down
const WOOD = '#4a1b0d', DARK = '#2b1009', BRASS = '#d8a03c', LEATHER = '#4e1218';
function outline(d, x, r, n = 7) { // a long table with round corners and a round middle, points going round
  const Q = [], c = 0.42, a0 = Math.acos(d / r) * -1 + Math.PI / 2; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - (Math.PI / 2 - a0) * i / 10; Q.push([Math.cos(a) * r, Math.sin(a) * r]); } for (let i = 0; i <= 2; i++) Q.push([Math.cos(a0) * r + (x - c - Math.cos(a0) * r) * (i + 1) / 3, d]); for (let i = 1; i <= n; i++) { const a = Math.PI / 2 * (1 - i / n); Q.push([x - c + Math.cos(a) * c, d - c + Math.sin(a) * c]); }
  const one = Q.slice(1), out = [Q[0], ...one, ...one.slice().reverse().map(([a, b]) => [a, -b]), [Q[0][0], -Q[0][1]], ...one.map(([a, b]) => [-a, -b]), ...one.slice().reverse().map(([a, b]) => [-a, b])]; return out;
}
const slab = (pts, y0, y1, c, of, bevel = 0) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0 - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return piece(g, c, of, 0, y0 + bevel, 0); };
const tube = (pts, y, r, c, of, n = 6) => { const V = pts.map(([x, z]) => new THREE.Vector3(x, y, z)), k = new THREE.CatmullRomCurve3(V, true, 'catmullrom', 0.3); return piece(new THREE.TubeGeometry(k, 84, r, n, true), c, of); };
export const BOARDS = [ // where the results hang: [x, y, z, width, turned, tilted]
  [0, 3.86, 0.52, 2.0, 0, 0], [0, 3.86, 0.36, 2.0, Math.PI, 0], [-1.74, 1.22, -1.205, 0.86, 0, -0.28], [1.74, 1.22, -1.205, 0.86, 0, -0.28]];
export const BOARD = 0.36;                                                   // height to width
export function body() {
  const out = [], P = (...a) => out.push(piece(...a)), O = outline(D, X, ROUND);
  out.push(slab(O, TOP - 0.13, TOP, WOOD, 'polish', 0.02), slab(O.map(([x, z]) => [x * 0.985, z * 0.95]), TOP - 0.3, TOP - 0.12, DARK, 'polish'), tube(O, TOP + 0.022, 0.062, LEATHER, 'leather'), slab(O.map(([x, z]) => [x * 1.009, z * 1.03]), TOP - 0.078, TOP - 0.052, BRASS, 'brass'), slab(O.map(([x, z]) => [x * 0.99, z * 0.965]), TOP - 0.29, TOP - 0.27, BRASS, 'brass'));
  // what carries it: a drum under the wheel, a chest under each cloth
  out.push(piece(spun([[1.12, 0], [1.12, 0.07], [1.04, 0.1], [1.0, 0.16], [0.96, 0.62], [1.12, TOP - 0.28]], 28), WOOD, 'polish')); for (const y of [0.1, 0.17, 0.62]) P(new THREE.TorusGeometry(y > 0.5 ? 0.965 : y > 0.15 ? 1.0 : 1.045, 0.014, 4, 32), BRASS, 'brass', 0, y, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; P(new THREE.CylinderGeometry(0.045, 0.035, 0.5, 6, 1, true), DARK, 'polish', Math.sin(a) * 1.0, 0.41, Math.cos(a) * 1.0); }
  for (const s of [-1, 1]) { P(box(2.1, 0.1, 1.0), DARK, 'polish', s * 3.1, 0.05, 0); P(box(1.9, TOP - 0.36, 0.82), WOOD, 'polish', s * 3.1, (TOP - 0.28) / 2 + 0.02, 0); P(box(2.12, 0.02, 1.02), BRASS, 'brass', s * 3.1, 0.108, 0);
    for (const z of [-1, 1]) for (let k = -1; k <= 1; k++) { P(box(0.52, 0.44, 0.02), BRASS, 'brass', s * 3.1 + k * 0.6, 0.4, z * 0.408); P(box(0.49, 0.41, 0.03), DARK, 'polish', s * 3.1 + k * 0.6, 0.4, z * 0.408); }
    for (const x of [-0.97, 0.97]) for (const z of [-0.42, 0.42]) P(rod(0.05, TOP - 0.38, 8), BRASS, 'brass', s * 3.1 + x, (TOP - 0.28) / 2 + 0.05, z);
    // his chips in a wooden rack, the slit, the little board's foot
    const [rx, rz] = RACK[s < 0 ? 0 : 1]; P(box(0.02, 0.05, 0.16), DARK, 'polish', rx + s * 0.0, TOP + 0.025, rz); for (let k = 0; k < 6; k++) { const c = ['#c9a227', '#8a1f2b', '#23405e', '#e8dcc0', '#2f6a4a', '#5a3a78'][k], n = [4, 5, 3, 5, 4, 5][k]; for (let q = 0; q < n; q += 3) P(rod(0.047, 0.013 * Math.min(3, n - q) - 0.002, 10), c, 'ivory', rx + s * (0.07 + k * 0.108), TOP + 0.0065 * Math.min(3, n - q) + q * 0.013, rz); }
    const [sx, sz] = SLOT[s < 0 ? 0 : 1]; P(box(0.3, 0.008, 0.13), BRASS, 'brass', sx, TOP + 0.003, sz); P(box(0.25, 0.004, 0.075), '#050303', 'felt', sx, TOP + 0.009, sz); }
  for (const [x, y, z, w, turn, tilt] of BOARDS) { if (w > 1) { if (turn) continue; const h = w * BOARD; P(box(w + 0.16, h + 0.16, 0.12), WOOD, 'polish', x, y, 0.44); for (const q of [-1, 1]) { P(box(w + 0.19, 0.03, 0.15), BRASS, 'brass', x, y + q * (h / 2 + 0.08), 0.44); P(box(0.03, h + 0.16, 0.15), BRASS, 'brass', x + q * (w / 2 + 0.08), y, 0.44); out.push(bar([x + q * 0.8, y + h / 2 + 0.08, 0.44], [x + q * 0.8, 6.55, 0.44], 0.012, BRASS, 'brass', 5)); P(ball(0.05), BRASS, 'brass', x + q * (w / 2 + 0.08), y + h / 2 + 0.12, 0.44); } P(spun([[0, 0.2], [0.05, 0.16], [0.12, 0.05], [0.3, 0]], 12), BRASS, 'brass', x, y + h / 2 + 0.09, 0.44); }
    else { const h = w * BOARD, g = box(w + 0.05, h + 0.05, 0.03); g.translate(0, 0, -0.02); P(g, BRASS, 'brass', x, y, z, tilt); for (const q of [-1, 1]) P(rod(0.012, 0.12, 6), BRASS, 'brass', x + q * 0.2, TOP + 0.05, z - 0.01); } }
  // two billiard lamps under the chandelier's ring
  for (const s of [-1, 1]) { const x = s * 2.6, y = 4.15, z = 0.44; out.push(bar([x, y + 0.3, z], [x, 6.55, z], 0.014, BRASS, 'brass', 5)); P(spun([[0.06, 0.34], [0.1, 0.28], [0.2, 0.22], [0.5, 0.02], [0.52, 0]], 24), '#0e3d2b', 'paint', x, y, z); P(new THREE.TorusGeometry(0.52, 0.016, 4, 24), BRASS, 'brass', x, y, z, Math.PI / 2); P(spun([[0.09, 0.26], [0.19, 0.2], [0.49, 0.012]], 20), '#d99a45', 'paint', x, y - 0.004, z); P(ball(0.11, 10, 7), '#ffe2a0', 'glow', x, y + 0.13, z); }
  for (const [x, z] of SEATS) { P(spun([[0, 0.575], [0.15, 0.575], [0.2, 0.55], [0.205, 0.51]], 12), LEATHER, 'leather', x, 0, z); P(spun([[0.212, 0.512], [0.212, 0.49], [0.03, 0.47]], 12), BRASS, 'brass', x, 0, z); P(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 6, 1, true), BRASS, 'brass', x, 0.25, z); P(spun([[0.03, 0.07], [0.2, 0.022], [0.21, 0.004]], 12), DARK, 'polish', x, 0, z); }
  return out;
}

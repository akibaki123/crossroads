// What stands still on the ledge, in one mesh: a table of basalt columns with a brass-bound top, basalt stools, two fire bowls, the board. Metres in the spot's frame, y from the ledge, +z the stools' side (the open sea); the volcano's wall is behind the croupier.
import * as THREE from 'three';
import { VO, S } from '../../place/lib.js';
import { BASE, VH } from '../../place/island.js';
import { SPOTS } from '../../spots.js';
import { piece, box, rod, spun } from '../roulette-kit/stuff.js';
import { RINGS } from './rules.js';
import { FACE as SEA_ } from './stones.js';
export const TOP = 0.94, WHEEL = 0.62, WX = -1.27, LIFT = 0.03, CHIP = 0.041;    // (the red door's measures: its croupier works at this table too)
export const CLOTHS = [{ id: 'a', x: -0.325, dir: 1, y: TOP + 0.004, z: -0.646, cu: 0.16, cw: 0.272 }];
export const SEATS = [[-0.46, 1.36], [0.28, 1.36], [1.02, 1.36], [1.76, 1.36], [2.5, 0.1]];
export const trayOf = (seat) => { const [x, z] = SEATS[seat]; return x > 2 ? [1.885, z] : [Math.min(1.6, x), 0.79]; };
export const RACK = [-0.72, -0.79], SLOT = [-0.4, -0.79], BOWLS = [[-2.75, -1.15], [2.95, -1.35]], BOWL = 0.98;
export const BOARDS = [[1.45, 2.02, -1.62, 1.55, 0], [1.4, 1.13, -0.86, 0.66, -0.3]], BOARD = 0.36;   // [x, y, z, width, tilted]
export const SOLID = [[-0.02, 0, 3.9, 1.76, 1.0], [1.45, -1.72, 1.8, 0.3, 2.4], ...BOWLS.map(([x, z]) => [x, z, 0.5, 0.5, 1]), ...SEATS.map(([x, z]) => [x, z, 0.36, 0.36, 0.6])];
// from the bay's metres into the spot's frame and back
const { at: A, yaw } = SPOTS.fireball, cs = Math.cos(yaw), sn = Math.sin(yaw);
export const into = (x, y, z) => { const a = x - A[0], b = z - A[2]; return [a * cs - b * sn, y - A[1], a * sn + b * cs]; }, outOf = (x, y, z) => [A[0] + x * cs + z * sn, A[1] + y, A[2] - x * sn + z * cs];
export const MOUTH = into(VO[0] * S, (BASE + VH) * S - 0.5, VO[1] * S);           // the volcano's mouth
// the stones (stones.js) in the shallows at the volcano's foot. ringAt(i): the middle of number i's top. FIELD: where they lie, for his eyes
export const FACE = SEA_ - A[1], SEA = { y: FACE + 1, x: 0, z: 19 }, ringAt = (i) => { const c = RINGS[i].c; return [c.x, FACE + c.h, c.z]; };
const STONE = ['#3b3038', '#463842', '#302730', '#52424a'], DARK = '#211a20', BRASS = '#d8a03c', LEATHER = '#8a1c14', HOT = '#ff5a14';
const hex = (r, h, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, 6), q = g.toNonIndexed(); g.dispose(); for (const k in q.attributes) { const a = q.attributes[k]; q.setAttribute(k, new THREE.BufferAttribute(a.array.slice(0, 54 * a.itemSize), a.itemSize)); } q.clearGroups(); return q; };   // (a basalt column, no underside)
function outline(x0, x1, d, r0, r1, n = 7) { const Q = [], arc = (cx, cz, r, a) => { for (let i = 0; i <= n; i++) { const b = a + Math.PI / 2 * i / n; Q.push([cx + Math.cos(b) * r, cz + Math.sin(b) * r]); } }; arc(x1 - r1, d - r1, r1, 0); arc(x0 + r0, d - r0, r0, Math.PI / 2); arc(x0 + r0, -d + r0, r0, Math.PI); arc(x1 - r1, -d + r1, r1, Math.PI * 1.5); return Q; }
const slab = (pts, y0, y1, c, of, bevel = 0) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0 - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); return piece(g, c, of, 0, y0 + bevel, 0); };
const tube = (pts, y, r, c, of) => piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), true, 'catmullrom', 0.2), 44, r, 5, true), c, of);
export function body() {
  const out = [], P = (...a) => out.push(piece(...a)), O = outline(-2.0, 1.96, 0.88, 0.66, 0.16), O2 = outline(-1.9, 1.86, 0.78, 0.6, 0.12);
  out.push(slab(O, TOP - 0.085, TOP, '#3a2a2c', 'polish', 0.014), slab(O2, TOP - 0.2, TOP - 0.08, DARK, 'polish'), tube(O, TOP + 0.012, 0.038, LEATHER, 'leather'), slab(outline(-2.012, 1.972, 0.892, 0.67, 0.17), TOP - 0.056, TOP - 0.036, BRASS, 'brass'));
  // the foot: basalt columns grown together, the glow between them
  let k = 0; for (const [z, w, n] of [[-0.42, 1.3, 11], [-0.14, 1.5, 12], [0.14, 1.5, 12], [0.42, 1.3, 11]]) for (let i = 0; i < n; i++) { k++; const x = -0.02 + (i / (n - 1) - 0.5) * 2 * w, front = Math.abs(z) > 0.3 || i === 0 || i === n - 1; if (!front) continue; const h = TOP - 0.19 - (k * 7 % 5) * 0.035 * (i % 2); P(hex(0.158, h, 0.15), STONE[k % 4], 'felt', x, h / 2, z + (i % 2) * 0.05 * Math.sign(z), 0, (k % 3) * 0.06); }
  P(box(2.75, TOP - 0.3, 0.8), HOT, 'glow', -0.02, (TOP - 0.3) / 2, 0); for (let i = 0; i < 16; i++) { const a = i * 2.4, x = -1.55 + (i % 8) * 0.44, z = i < 8 ? 0.6 : -0.6, h = 0.08 + (i * 5 % 4) * 0.05; P(hex(0.1, h), STONE[i % 4], 'felt', x + Math.sin(a) * 0.06, h / 2, z, 0, a); }
  { const [x, z] = RACK; for (let i = 0; i < 4; i++) P(rod(CHIP, 0.03, 10), ['#c9a227', '#8a1f2b', '#23405e', '#e8dcc0'][i], 'ivory', x - 0.07, TOP + 0.015 + i * 0.0305, z); P(box(0.07, 0.022, 0.13), BRASS, 'brass', 0.04, TOP - 0.03, -0.965); P(new THREE.TorusGeometry(0.02, 0.007, 5, 12).rotateX(Math.PI / 2), BRASS, 'brass', 0.04, TOP - 0.018, -1.0); const [sx, sz] = SLOT; P(box(0.24, 0.006, 0.105), BRASS, 'brass', sx, TOP + 0.003, sz); P(box(0.2, 0.004, 0.066), '#050303', 'felt', sx, TOP + 0.0065, sz); }
  { const [x, y, z, w, t] = BOARDS[1], h = w * BOARD, g = box(w + 0.05, h + 0.05, 0.03); g.translate(0, 0, -0.022); P(g, BRASS, 'brass', x, y, z, t); for (const q of [-1, 1]) P(rod(0.01, 0.13, 6), BRASS, 'brass', x + q * 0.2, TOP + 0.05, z + 0.005); }
  { const [x, y, z, w] = BOARDS[0], h = w * BOARD; P(box(w + 0.1, h + 0.1, 0.08), DARK, 'polish', x, y, z - 0.05); for (const q of [-1, 1]) { P(box(w + 0.12, 0.022, 0.1), BRASS, 'brass', x, y + q * (h / 2 + 0.05), z - 0.045); P(hex(0.13, y + h / 2 + 0.16, 0.115), STONE[q + 1], 'felt', x + q * (w / 2 + 0.12), (y + h / 2 + 0.16) / 2, z - 0.07); P(hex(0.09, 0.5), STONE[3], 'felt', x + q * (w / 2 + 0.29), 0.25, z - 0.03, 0, 0.4); } }
  for (const [x, z] of SEATS) { P(hex(0.17, 0.5, 0.155), STONE[Math.round(x * 3 + 9) % 4], 'felt', x, 0.25, z); P(spun([[0, 0.575], [0.15, 0.572], [0.195, 0.55], [0.19, 0.5]], 11), LEATHER, 'leather', x, 0, z); P(new THREE.TorusGeometry(0.188, 0.012, 3, 11).rotateX(Math.PI / 2), BRASS, 'brass', x, 0.51, z); }
  for (const [x, z] of BOWLS) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; P(hex(0.12, 0.5 + (i % 3) * 0.1), STONE[i % 4], 'felt', x + Math.cos(a) * 0.12, 0.25 + (i % 3) * 0.05, z + Math.sin(a) * 0.12); } P(spun([[0.06, 0.62], [0.2, 0.72], [0.31, 0.9], [0.33, 0.9], [0.3, 0.88], [0.17, 0.76], [0, 0.74]], 14), '#4a3a34', 'steel', x, 0, z); P(spun([[0, 0.87], [0.29, 0.86]], 12), HOT, 'glow', x, 0, z); }
  return out;
}

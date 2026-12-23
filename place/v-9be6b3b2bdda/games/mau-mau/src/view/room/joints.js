// CHAIR PARTS (the looks round, 22 Dec): what the room's seats and the white plastic chair are put together from. Each returns a geometry or adds to a mesher;
// seats are ONE merged geometry (people.js, seat-kinds.js), so what a part is made of goes in `mat`.
import * as THREE from 'three';
import { loft, lathe } from './fine.js';
import { Q } from '../mats.js';

const PI = Math.PI, TAU = PI * 2, UP = new THREE.Vector3(0, 1, 0);
// a turned leg or spindle from a to b: profile [[radius, 0..1 of the length], ...]
export function turned(m, a, b, prof, o = {}, seg = 12) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), g = lathe(prof.map(([r, t]) => [r, t * L]), seg);
  g.applyMatrix4(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(UP, D.divideScalar(L)), new THREE.Vector3(1, 1, 1))); return m.add(g, { grad: 0, grain: 'y', ...o });
}
// a bar that follows a path: at(t) -> [x, y, z], its section an oval rx (sideways) by rz (across the path in its own plane), k(t) scales it; closed at both ends
export function bar(m, at, rx, rz, o = {}, { n = 14, seg = 10, k = () => 1, side = [1, 0, 0], sq = 1 } = {}) {
  if (Q.low) { n = Math.max(3, Math.round(n * 0.6)); seg = Math.max(6, Math.round(seg * 0.6)); }
  const P = (t) => new THREE.Vector3(...at(Math.min(1, Math.max(0, t)))), S0 = new THREE.Vector3(...side), T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), sg = (x) => Math.sign(x) * Math.pow(Math.abs(x), sq);
  const g = loft((u, v) => { const cap = v < 0.5 / (n + 2) || v > 1 - 0.5 / (n + 2) ? 0 : 1, t = Math.min(1, Math.max(0, (v * (n + 2) - 1) / n)), c = P(t); T.copy(P(t + 0.01)).sub(P(t - 0.01)).normalize(); S.copy(S0).addScaledVector(T, -S0.dot(T)).normalize(); N.crossVectors(T, S); const a = u * TAU, q = k(t) * cap; c.addScaledVector(S, sg(Math.cos(a)) * rx * q).addScaledVector(N, sg(Math.sin(a)) * rz * q); return [c.x, c.y, c.z]; }, seg, n + 2, { closed: true, exact: true });
  return m.add(g, { grad: 0, ...o });
}
// a bent board standing in a chair's back: w wide, h high, t thick, its middle `bow` further back than its ends, its top edge raised by crest(u) (u -1..1);
// both faces, a rounded rim; it stands at (0, y, z) leaning back by `lean`
export function bentBoard(m, w, h, t, { y = 0, z = 0, bow = 0.03, lean = 0.08, crest = () => 0, foot = () => 0, nu = 16, ...o } = {}) {
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]], B = 0.3;                                                   // the section: a rounded rectangle, 12 points
  const sec = []; for (const [sx, sy] of ring) for (let i = 0; i < 3; i++) { const a = Math.atan2(sy, sx) - PI / 4 + i * PI / 4; sec.push([sx * (1 - B) + Math.cos(a) * B, sy, Math.sin(a), sx]); } sec.push(sec[0]);
  const g = loft((u, v) => { const i = Math.round(u * 12), [zz, sy, s] = sec[i], x = v * 2 - 1, up = sy > 0 ? h / 2 + crest(x) : -h / 2 - foot(x), yy = up - sy * t * 0.35 + s * t * 0.35, end = Math.abs(x) > 0.999 ? 0.75 : 1; return [x * w / 2, y + yy * end, z - bow * (1 - x * x) - (yy) * lean + zz * t / 2 * end]; }, 12, Q.low ? 6 : nu, { exact: true });
  // the ends
  m.add(g, { grad: 0, grain: 'x', ...o }); return m;
}
// a board seat with a scoop where one sits: w x d, t thick, its top at y; round corners, the front a little wider
export function scooped(m, w, d, t, { y = 0.45, z = 0, dip = 0.008, wide = 0, n = 5, ...o } = {}) {
  const N = Q.low ? 20 : 40, rim = (a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n), x = c * k, q = s * k; return [x * w / 2 * (1 + wide * q), q * d / 2]; };
  const R = [[0, -0.5], [0.94, -0.5], [1, -0.28], [1, 0.2], [0.965, 0.5], [0.86, 0.5], [0.55, 0.5], [0.3, 0.5], [0, 0.5]];
  const g = loft((u, v) => { const [r, h] = R[Math.round(v * (R.length - 1))], a = -u * TAU, [x, q] = rim(a), sit = h > 0.4 && r < 0.95 ? dip * (1 - Math.pow(r / 0.95, 2.2)) : 0; return [x * r, y - t / 2 + h * t - sit, z + q * r]; }, N, R.length - 1, { closed: true, exact: true });
  return m.add(g, { grad: 0, grain: 'x', ...o });
}

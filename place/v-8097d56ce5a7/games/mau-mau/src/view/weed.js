// WHAT THE WEED LOOKS LIKE (round 3, 22 Dec; the review: "slime on the tray, camouflage in the paper"). One look everywhere it lies: whole buds, what the grinder
// makes of them, and the bed of it in the paper.
//   - a bud is dense and lumpy, longer than wide, narrow at its tip: lumps grown round a stem, dark where they meet, covered in small pointed leaves white with
//     frost at their tips (painted: table-art.js `weed`), a few of them standing out; rusty hairs curl over it;
//   - ground, it is dry crumbs: hard little flakes with corners, dark to pale, one in nine a rusty hair. Never a smooth heap: whatever is under the crumbs is dark.
import * as THREE from 'three';
import { rng } from './gfx.js';
import { turnGeo, tubeGeo } from './table-kit.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, TAU = PI * 2;
export const DEEP = 0x24421a, FLAKES = [0x3f6a22, 0x5a8a2c, 0x7aa63c, 0x9dbd58, 0x4c7a28, 0xc3d294, 0x68983a, 0x35591f], HAIR = 0xd8641a;
const _a = new V(), _b = new V(), _q = new Q4(), UP = new V(0, 1, 0), _o = new V();
// a whole bud lying on its side round (x, y, z), its tip toward +x turned by ry (and tipped by rz): one lumpy body with the picture of its leaves on it, `points` of
// them standing out of it, `hairs` curled over it. seg, rings: how fine the body
export function nug(Q, x, y, z, len, ry, rz, seed = 1, seg = 14, rings = 9, points = 9, hairs = 6) {
  const rnd = rng(seed * 977 + 3), q = new Q4().setFromEuler(new THREE.Euler(0, ry, rz)), R = len * 0.3, ax = new V(1, 0, 0).applyQuaternion(q);
  const fat = (t) => R * Math.pow(Math.max(0, Math.sin(PI * (0.1 + 0.86 * Math.pow(t, 0.8)))), 0.62) * (1.06 - 0.22 * t), at = (t, a, k, out) => out.set((t - 0.5) * len * 0.92, Math.cos(a) * fat(t) * k, Math.sin(a) * fat(t) * k).applyQuaternion(q).add(_o.set(x, y, z));
  const lumps = Array.from({ length: 15 }, (_, k) => ({ t: (k + 0.4) / 15, a: k * 2.39996 + rnd() * 0.5, s: 0.2 + 0.1 * rnd() })), bump = (t, a) => { let m = 0; for (const l of lumps) { const da = Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a)) * 0.32, dt = t - l.t, d = (da * da + dt * dt) / (l.s * l.s * 0.42); m = Math.max(m, 1 - d); } return 0.84 + 0.3 * Math.sqrt(Math.max(0, m)); };
  const g = new THREE.PlaneGeometry(1, 1, seg, rings), p = g.attributes.position, uv = g.attributes.uv, v = new V();
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), t = uv.getY(i), a = u * TAU; const end = t < 1e-6 || t > 1 - 1e-6; at(t, a, end ? 0.0 : bump(t, a), v); p.setXYZ(i, v.x - x, v.y - y, v.z - z); }
  g.computeVertexNormals(); { const n = g.attributes.normal; for (let j = 0; j <= rings; j++) { const i = j * (seg + 1), k = i + seg; v.set(n.getX(i) + n.getX(k), n.getY(i) + n.getY(k), n.getZ(i) + n.getZ(k)).normalize(); n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(k, v.x, v.y, v.z); } }
  { const b = Q.n; Q.add(g, { x, y, z, mat: 'leaf', color: 0xffffff, grad: 0, pic: 'weed' }); for (let i = b; i < Q.n; i++) { _a.set(Q.pos[i * 3] - x, Q.pos[i * 3 + 1] - y, Q.pos[i * 3 + 2] - z); const l = _a.addScaledVector(ax, -_a.dot(ax)).length() / R, k = Math.min(1.5, 0.5 + 0.95 * l); for (let j = 0; j < 3; j++) Q.col[i * 3 + j] *= k; } }   // (dark where the lumps meet)
  for (let k = 0; k < points; k++) {
    const t = 0.05 + 0.85 * (k + 0.5) / points, a = k * 2.39996 + 1.1, pt = at(t, a, 0.92, new V()), out = at(t, a, 1, new V()).sub(at(t, a, 0, new V())).normalize(), dir = out.addScaledVector(ax, 0.55 + 0.8 * t).normalize(), L = len * (0.17 + 0.09 * rnd()) * (1 - 0.35 * t), c = new THREE.ConeGeometry(L * 0.34, L, 3); c.translate(0, L * 0.3, 0); c.scale(1, 1, 0.55); c.applyQuaternion(_q.setFromUnitVectors(UP, dir));
    const b = Q.n; Q.add(c, { x: pt.x, y: pt.y, z: pt.z, mat: 'leaf', color: k % 3 ? 0x6f9e3a : 0x3f6f28, grad: 0 }); for (let i = b; i < Q.n; i++) { const h = _a.set(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2]).sub(pt).dot(dir) / L, w = THREE.MathUtils.clamp((h - 0.1) * 1.1, 0, 0.8); for (let j = 0; j < 3; j++) Q.col[i * 3 + j] += (FROST[j] - Q.col[i * 3 + j]) * w; } }
  for (let k = 0; k < hairs; k++) { const t = 0.14 + 0.66 * (k + rnd() * 0.6) / hairs, a = k * 2.0 + 0.4 + rnd(), s = k % 2 ? 1 : -1; Q.add(tubeGeo([[t, a, 0.95], [t + 0.03, a + 0.22 * s, 1.17], [t + 0.08, a + 0.5 * s, 1.2], [t + 0.13, a + 0.6 * s, 1.08]].map(([tt, aa, kk]) => at(tt, aa, kk, _a).toArray()), [len * 0.012, len * 0.017, len * 0.014, len * 0.004], 3, false), { mat: 'wool', color: k % 3 ? HAIR : 0xf09a3a, grad: 0 }); }
  at(0.03, 0, 0, _a); _b.copy(_a).addScaledVector(ax, -len * 0.12); Q.add(tubeGeo([_a.toArray(), _b.toArray()], len * 0.036, 5), { mat: 'leaf', color: 0x9a8a4c, grad: 0 });
}
const FROST = new THREE.Color(0xeef2d4).toArray();
// one crumb, 4 flat triangles
export function flake(Q, x, y, z, r, rnd) {
  const g = new THREE.TetrahedronGeometry(r, 0), hair = rnd() < 0.11; Q.add(g, { x, y, z, sx: hair ? 2.1 : 1.25, sy: hair ? 0.4 : 0.8, sz: hair ? 0.4 : 1, rx: rnd() * 3, ry: rnd() * 6, rz: rnd() * 3, mat: hair ? 'wool' : 'leaf', color: hair ? HAIR : FLAKES[Math.floor(rnd() * FLAKES.length)], grad: 0 });
}
// a low bed of crumbs, r wide and h high: a dark mound nobody sees with n crumbs over it, `stray` more beside it
export function bed(Q, x, y, z, r, h, n, stray = 0, seed = 1, size = 0.0026) {
  const rnd = rng(seed * 331 + 5), H = (k) => h * Math.pow(1 - k * k, 0.7); Q.add(turnGeo([1, 0.7, 0.35, 0.0001].map((k) => [r * k, H(k) * 0.72]), 10, 3), { x, y, z, mat: 'leaf', color: 0xffffff, grad: 0, pic: 'ground' });
  for (let k = 0; k < n; k++) { const u = Math.sqrt((k + 0.5) / n) * 0.98, a = k * 2.39996 + rnd() * 0.4; flake(Q, x + Math.cos(a) * u * r, y + H(u) * 0.8 + size * 0.25, z + Math.sin(a) * u * r, size * (0.8 + 0.6 * rnd()), rnd); }
  for (let k = 0; k < stray; k++) { const a = rnd() * TAU, u = r * (1.12 + 0.5 * rnd()); flake(Q, x + Math.cos(a) * u, y + size * 0.4, z + Math.sin(a) * u, size * (0.6 + 0.5 * rnd()), rnd); }
}

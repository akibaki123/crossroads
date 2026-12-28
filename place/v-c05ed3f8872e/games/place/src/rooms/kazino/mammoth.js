// THE MAMMOTH: a skeleton twice a real one (6 m at the shoulder), walking, one foreleg ahead. His own frame: x = u (from the skull toward the tail), y up, z = -v (index.js M). The heap of gold
// in his ribs, the clear ice over it, the round deck with the poker table and the spiral stair at his hind leg stand in the same frame. All of it only to look at.
import * as THREE from 'three';
import { HEAD, U, P, FEET, BELLY, STAIR, DECK, hash } from './index.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), BONE = 0xc4a97e, OLD = 0xa4875d, DARKB = 0x5e492e, GOLD = 0xa86f14, AMBER = 0xffb45a, LACQ = 0x2a1a20, WOOD = 0x4a2a1a;
// where his frame stands in the room
export const frame = () => { const [x, z] = P(...HEAD); return { x, z, ry: Math.atan2(U[1], U[0]) }; };
export const inRoom = (u, y, w) => { const f = frame(), c = Math.cos(f.ry), s = Math.sin(f.ry); return [f.x + u * c + w * s, y, f.z - u * s + w * c]; };   // (w: his own z)

// a tube that grows and thins: through pts, radius(t)
export function limb(pts, radius, n = 10, m = 6) {
  const C = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', 0.5), F = C.computeFrenetFrames(n, false), pos = [], nor = [], uv = [], idx = [], p = V(0, 0, 0), q = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, r = radius(t); C.getPointAt(t, p); for (let j = 0; j <= m; j++) { const a = j / m * PI * 2; q.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); pos.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); nor.push(q.x, q.y, q.z); uv.push(t, j / m); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.curve = C; return g;
}
const bone = (p, pts, radius, o = {}) => p.add(limb(pts, radius, o.n || 10, o.m || 6), { color: o.color || BONE, mat: o.mat || 'paint', gloss: o.gloss ?? 0.18 });
const knob = (r0, r1) => (t) => r0 + (r1 - r0) * Math.abs(t * 2 - 1) ** 3;      // (a long bone: thin in the middle, knobbed at the ends)
const lerpT = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const [a, A] = T[i - 1], [b, B] = T[i]; return A + (B - A) * Math.min(1, Math.max(0, (x - a) / (b - a))); };

// the skull: a ball pulled into a high dome, waisted at the temples. What makes it a skull and not a mask: TWO round eye sockets wide apart, each with its own raised ring of bone, and a small
// two-lobed nose low between the tusk sockets, with whole bone between all three (before, they ran into one dark hole).
const DOME = (d, q = V(0, 0, 0)) => {
  q.set(d.x * 0.82, d.y * 1.14, d.z * 0.94);
  if (d.y > 0) { q.y *= 1 + 0.24 * d.y * d.y; q.x += 0.3 * d.y * d.y; q.z *= 1 - 0.16 * d.y * d.y; q.y -= 0.13 * Math.exp(-((d.z / 0.2) ** 2)) * d.y ** 3; }   // (the high peak, leaning back, a groove down its middle)
  else { q.z *= 1 + d.y * 0.36; q.x *= 1 + d.y * 0.1; }
  for (const s of [-1, 1]) { const a = d.angleTo(V(-0.28, 0.26, s * 0.92).normalize()); if (a < 0.8) q.multiplyScalar(1 - 0.34 * Math.cos(a / 0.8 * PI / 2) ** 2); }   // (the waist: what makes its outline a skull's)
  for (const s of [-1, 1]) { const a = d.angleTo(V(-0.45, -0.14, s * 0.88).normalize()); if (a < 0.55) q.multiplyScalar(1 + 0.16 * Math.cos(a / 0.55 * PI / 2) ** 2); }   // (the sockets' bone stands out under the waist)
  return q;
};
const EYES = [-1, 1].map((s) => ({ d: V(-0.55, -0.1, s * 0.83).normalize(), rx: 0.25, ry: 0.175, tip: s * 0.5 })), NOSE = [-1, 1].map((s) => ({ d: V(-1, -0.1, s * 0.13).normalize(), rx: 0.11, ry: 0.25, tip: -s * 0.55 }));
// a hole's own ways: across and up on the skull, at its middle
const across = (h) => { const u = V(0, 1, 0).cross(h.d).normalize(), v = h.d.clone().cross(u).normalize(), c = Math.cos(h.tip), s = Math.sin(h.tip); return [u.clone().multiplyScalar(c).addScaledVector(v, s), v.clone().multiplyScalar(c).addScaledVector(u, -s)]; };
function hole(p, h, rim, deep) {
  const [u, v] = across(h), n = 22, at = (a, k, out) => { const d = h.d.clone().addScaledVector(u, Math.cos(a) * h.rx * k).addScaledVector(v, Math.sin(a) * h.ry * k).normalize(); return DOME(d).addScaledVector(d, out).add(V(-0.1, 4.92, 0)); };
  // the dark inside: rings going in from the lip
  const rings = [[1, 0.01], [0.82, -0.09], [0.5, -deep * 0.85], [0.02, -deep]], pos = [], idx = [];
  for (const [k, o] of rings) for (let i = 0; i < n; i++) pos.push(...at(i / n * PI * 2, k, o).toArray());
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const nn = g.attributes.normal; if (nn.getX(0) * h.d.x + nn.getY(0) * h.d.y + nn.getZ(0) * h.d.z < 0) { g.setIndex(idx.map((_, i) => idx[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i])); g.computeVertexNormals(); } }
  const n0 = p.n; p.add(g, { color: 0x2a170c, mat: 'paint', gloss: 0 });
  for (let r = 0; r < rings.length; r++) for (let i = 0; i < n; i++) { const k = [1.3, 0.45, 0.08, 0.04][r]; for (let c = 0; c < 3; c++) p.col[(n0 + r * n + i) * 3 + c] *= k; }
  const lip = Array.from({ length: n }, (_, i) => at(i / n * PI * 2, 1.04, 0.015));
  p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lip, true), 44, rim, 7, true), { color: 0xd8c093, mat: 'paint', gloss: 0.25 });
}
function skull(p) {
  const g = new THREE.SphereGeometry(1, 40, 30), pa = g.attributes.position, dim = new Float32Array(pa.count).fill(1), d = V(0, 0, 0), q = V(0, 0, 0);
  for (let i = 0; i < pa.count; i++) {
    d.fromBufferAttribute(pa, i).normalize(); DOME(d, q);
    for (const h of [...EYES, ...NOSE]) { const [u, v] = across(h), k = Math.hypot(d.dot(u) / h.rx, d.dot(v) / h.ry); if (d.dot(h.d) > 0 && k < 1.18) { q.addScaledVector(d, -(h.rx > 0.2 ? 0.34 : 0.2) * Math.min(1, (1.18 - k) / 0.3)); if (k < 0.98) dim[i] = 0.05; } }
    pa.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals(); const n0 = p.n, pa0 = pa.array.slice(); p.add(g, { x: -0.1, y: 4.92, color: BONE, mat: 'paint', gloss: 0.2 }); for (let i = 0; i < dim.length; i++) { const x = pa0[i * 3], y = pa0[i * 3 + 1], z = pa0[i * 3 + 2], worn = 0.86 + 0.26 * hash(Math.round(x * 7) * 3.1 + Math.round(y * 7) * 17.3 + Math.round(z * 7) * 29.7), pit = dim[i] < 1 ? 1 : 1 - 0.34 * clamp01(1 - d.set(Math.abs(z) - 0.5, y - 0.3, 0).length() / 0.42) * (x < 0.2 ? 1 : 0); for (let c = 0; c < 3; c++) p.col[(n0 + i) * 3 + c] *= dim[i] * worn * pit; }
  for (const h of EYES) hole(p, h, 0.055, 0.3);
  for (const h of NOSE) hole(p, h, 0.04, 0.17);
  // the ridge down the forehead, between the two swellings of the dome
  bone(p, [-0.12, 0.2, 0.46, 0.66].map((y) => { const e = V(-1, y * 1.1, 0).normalize(), r = DOME(e).addScaledVector(e, -0.005); return [r.x - 0.1, r.y + 4.92, 0]; }), (t) => 0.05 + 0.025 * Math.sin(PI * t), { n: 10, m: 6, color: 0xd8c093 });
  for (const s of [-1, 1]) {
    { const h = EYES[s < 0 ? 0 : 1], [u, v] = across(h); bone(p, [-1.45, -0.7, 0, 0.7, 1.45].map((a) => { const e = h.d.clone().addScaledVector(u, Math.sin(a) * h.rx * 1.35).addScaledVector(v, Math.cos(a) * h.ry * 1.42).normalize(), r = DOME(e).addScaledVector(e, 0.04); return [r.x - 0.1, r.y + 4.92, r.z]; }), (t) => 0.04 + 0.1 * Math.sin(PI * t), { n: 14, m: 8 }); }   // (the heavy brow over each eye)
    bone(p, [[-0.6, 4.55, s * 0.56], [-0.22, 4.38, s * 0.88], [0.25, 4.45, s * 0.8], [0.45, 4.65, s * 0.55]], knob(0.085, 0.14));   // cheek bone
    bone(p, [[-0.34, 4.47, s * 0.3], [-0.74, 4.02, s * 0.43], [-1.14, 3.48, s * 0.52]], (t) => 0.235 + 0.02 * t, { n: 10, m: 12 });  // the tusk's socket
    bone(p, [[0.36, 4.5, s * 0.66], [0.4, 3.82, s * 0.64], [-0.1, 3.4, s * 0.45], [-0.7, 3.19, s * 0.14], [-0.86, 3.18, s * 0.01]], (t) => 0.13 + 0.07 * Math.sin(PI * t), { n: 16 });   // jaw
    p.box(0.58, 0.2, 0.22, { x: -0.02, y: 3.66, z: s * 0.34, rz: 0.16, color: OLD, mat: 'paint' }); for (let k = 0; k < 6; k++) p.box(0.035, 0.025, 0.21, { x: -0.25 + k * 0.092, y: 3.73 + k * 0.015, z: s * 0.34, rz: 0.16, color: DARKB, mat: 'paint' });
  }
}
// the two great tusks: down out of the skull, out round, up and in; gold bands
export const TUSK = [[-1.08, 3.55, 0.5], [-1.72, 2.86, 0.72], [-2.7, 2.48, 1.3], [-3.85, 2.7, 1.8], [-4.65, 3.5, 1.58], [-4.78, 4.45, 1.0], [-4.32, 5.05, 0.45]];
function tusks(p) {
  const R = (t) => 0.285 * (1 - 0.9 * t ** 1.7);
  for (const s of [-1, 1]) {
    const pts = TUSK.map(([a, b, c]) => [a, b, c * s]), g = limb(pts, R, 48, 10), C = g.userData.curve; p.add(g, { color: 0xcbb586, mat: 'paint', gloss: 0.25 });
    for (const t of [0.16, 0.36, 0.56, 0.74]) {
      const at = (k) => C.getPointAt(k).toArray(); bone(p, [at(t - 0.032), at(t), at(t + 0.032)], () => R(t) + 0.022, { n: 3, m: 12, color: GOLD, mat: 'metal', gloss: 0.3 });
      for (const e of [-0.04, 0.04]) bone(p, [at(t + e - 0.006), at(t + e), at(t + e + 0.006)], () => R(t + e) + 0.038, { n: 2, m: 12, color: 0xd69a2a, mat: 'metal', gloss: 0.45 });
    }
  }
}
const SPINE = [[0.55, 4.82], [1.3, 5.04], [2.15, 5.22], [3.0, 5.15], [4.2, 4.86], [5.5, 4.68], [6.8, 4.7], [7.8, 4.74], [8.5, 4.5], [9.02, 3.86], [9.32, 3.0], [9.4, 2.25]];
export const spineY = (x) => lerpT(SPINE, x);
function spine(p) {
  const C = new THREE.CatmullRomCurve3(SPINE.map(([x, y]) => V(x, y, 0))), len = C.getLength(), n = Math.round(len / 0.265), tall = [[0.55, 0.18], [1.3, 0.3], [2.1, 0.86], [3, 0.74], [4.2, 0.5], [5.5, 0.34], [7.4, 0.32], [8.5, 0.16], [9, 0.02], [9.5, 0]];
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = C.getPointAt(t), d = C.getTangentAt(t), r = lerpT([[0.55, 0.19], [2, 0.2], [6, 0.18], [8.4, 0.16], [9.05, 0.09], [9.5, 0.045]], q.x), a = [q.x - d.x * 0.1, q.y - d.y * 0.1, 0], b = [q.x + d.x * 0.1, q.y + d.y * 0.1, 0];
    bone(p, [a, [q.x, q.y, 0], b], knob(r * 0.72, r), { n: 3, m: 8, color: i % 2 ? BONE : OLD });
    const h = q.x > 9 ? 0 : lerpT(tall, q.x);
    if (h > 0.05) { bone(p, [[q.x, q.y + r * 0.6, 0], [q.x + h * 0.14, q.y + r + h * 0.55, 0], [q.x + h * 0.36, q.y + r + h, 0]], (u) => 0.075 - 0.042 * u, { n: 4, m: 5 }); for (const s of [-1, 1]) bone(p, [[q.x, q.y + 0.04, s * r * 0.6], [q.x + 0.04, q.y + 0.1, s * (r + 0.2)]], () => 0.05, { n: 1, m: 5, color: OLD }); }
  }
}
function ribs(p) {
  const W = [1.2, 1.55, 2.05, 2.32, 2.45, 2.45, 2.36, 2.2, 1.98, 1.72, 1.44], B = [3.15, 2.75, 2.35, 2.1, 1.98, 1.96, 2.05, 2.25, 2.55, 2.88, 3.2];
  W.forEach((w, i) => { const x = 2.0 + i * 0.45, ys = spineY(x), yb = B[i], m = (k) => ys + (yb - ys) * k; for (const s of [-1, 1]) bone(p, [[x, ys, s * 0.14], [x + 0.03, ys + 0.03, s * w * 0.44], [x + 0.1, m(0.2), s * w * 0.82], [x + 0.22, m(0.55), s * w], [x + 0.36, m(0.84), s * w * 0.93], [x + 0.5, yb, s * w * 0.7]], (t) => 0.1 - 0.058 * t, { n: 11, m: 5, color: i % 3 === 1 ? OLD : BONE }); });
  bone(p, [[2.15, 3.05, 0], [2.8, 2.45, 0], [3.7, 2.05, 0]], knob(0.08, 0.13), { color: OLD });
}
function legs(p) {
  for (const f of FEET) {
    const s = -Math.sign(f.v), z = -f.v, x = f.u;
    const hip = f.front ? [2.0, 4.0, s * 1.64] : [8.02, 4.06, s * 1.22], mid = f.front ? [x + (2.35 - x) * 0.55, 2.42, s * 1.7] : [x - 0.42 + (8 - x) * 0.25, 2.3, s * 1.46], low = [x + (f.front ? 0.06 : 0.2), 0.68, z * 0.99];
    bone(p, [hip, [(hip[0] + mid[0]) / 2 + (f.front ? 0.1 : -0.1), (hip[1] + mid[1]) / 2, (hip[2] + mid[2]) / 2], mid], knob(f.front ? 0.19 : 0.2, 0.34), { n: 14, m: 10 });
    p.ball(0.29, { x: mid[0], y: mid[1], z: mid[2], sy: 0.85, color: OLD, mat: 'paint' }, 10, 8);
    bone(p, [[mid[0] + 0.1, mid[1] - 0.08, mid[2]], [(mid[0] + low[0]) / 2 + 0.12, 1.55, (mid[2] + low[2]) / 2], [low[0] + 0.08, low[1], low[2]]], knob(0.14, 0.24), { n: 10, m: 9 });
    bone(p, [[mid[0] - 0.14, mid[1] - 0.12, mid[2]], [(mid[0] + low[0]) / 2 - 0.14, 1.52, (mid[2] + low[2]) / 2], [low[0] - 0.12, low[1], low[2]]], knob(0.09, 0.17), { n: 10, m: 7, color: OLD });
    p.ball(0.3, { x: low[0], y: low[1] - 0.06, z: low[2], sy: 0.62, color: BONE, mat: 'paint' }, 10, 8); p.cyl(0.31, 0.45, 0.34, 12, { x, y: 0.36, z, color: OLD, mat: 'paint' });
    for (let k = -2; k <= 2; k++) { const a = PI + k * 0.52, tx = x + Math.cos(a) * 0.5, tz = z + Math.sin(a) * 0.5; bone(p, [[x + Math.cos(a) * 0.2, 0.42, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.4, 0.27, z + Math.sin(a) * 0.4], [tx, 0.11, tz]], (t) => 0.12 - 0.02 * t, { n: 5, m: 6 }); p.ball(0.12, { x: tx, y: 0.1, z: tz, sy: 0.8, color: BONE, mat: 'paint' }, 6, 4); }
  }
  for (const s of [-1, 1]) {   // shoulder blades: broad flat fans, narrow at the joint
    const sh = [[-0.1, -0.02], [-0.3, 0.55], [-0.62, 1.36], [-0.28, 1.72], [0.34, 1.7], [0.74, 1.34], [0.42, 0.66], [0.16, -0.02]];
    p.shape(sh, 0.11, { x: 1.98, y: 4.0, z: s * 1.66 - 0.055, rx: -s * 0.3, color: BONE, mat: 'paint', bevel: 0.035 });
    bone(p, [[1.98, 4.05, s * 1.75], [2.0, 4.85, s * 1.55], [2.12, 5.5, s * 1.32]], (t) => 0.09 - 0.04 * t, { color: OLD });
    // the hips: two great wings and what closes them behind
    p.ball(1, { x: 7.82, y: 4.62, z: s * 0.82, sx: 0.2, sy: 0.82, sz: 0.66, rz: 0.55, rx: s * 0.62, color: BONE, mat: 'paint' }, 18, 14);
    bone(p, [[7.6, 5.22, s * 1.42], [7.95, 4.55, s * 1.28], [8.04, 4.06, s * 1.2]], knob(0.11, 0.2));
    bone(p, [[8.04, 4.05, s * 1.1], [8.6, 3.72, s * 0.62], [8.55, 3.55, s * 0.04]], knob(0.09, 0.15), { color: OLD });
    bone(p, [[8.02, 4.05, s * 1.05], [7.6, 3.55, s * 0.5], [7.62, 3.45, s * 0.02]], knob(0.08, 0.13));
  }
}
export async function skeleton(p, breath) { const f = frame(); p.at(f.x, 0, f.z, f.ry); for (const part of [skull, tusks, spine, ribs, legs]) { part(p); await breath(); } p.end(); }

// --- the heap: coins, thousands of them, poured into a steep pile with two smaller ones leaning on it. Under them a dim bumpy core, so a gap reads as more coins in shadow; every coin is its own
// disc with a bright rim and its own tilt (some twinkle: pulses 10..17). Round its foot they have slid out over the floor; here and there a neat stack, a red or a green stone.
export async function heap(p, breath) {
  const f = frame(); p.at(f.x, 0, f.z, f.ry); p.at(BELLY.u, 0, BELLY.v);
  const a = BELLY.a * 0.9, b = BELLY.b * 0.88, H = BELLY.top - 0.3, HILLS = [[0, 0, 1, 1.12], [-0.8, 0.3, 0.6, 0.72], [0.8, -0.3, 0.55, 0.74], [-0.72, -0.42, 0.5, 0.68], [0.7, 0.42, 0.52, 0.68]];   // [u, w, height (of H), how wide (of the whole)]
  const high = (x, z) => { let h = 0; for (const [u, w, k, r] of HILLS) { const d = Math.hypot((x - u) / (a * r), (z - w) / (b * r)); if (d < 1) h = Math.max(h, H * k * Math.pow(1 - d, 0.8) * (1 + 0.2 * d)); } return h * Math.pow(clamp01((1.01 - Math.hypot(x / a, z / b)) / 0.42), 0.75) * (1 + (hash(Math.round(x * 6) * 3.1 + Math.round(z * 6) * 7.7) - 0.5) * 0.14); };
  const inside = (x, z) => Math.hypot(x / a, z / b) <= 1.02;
  await breath();
  // the core
  { const g = new THREE.PlaneGeometry(2 * a, 2 * b, 30, 22).rotateX(-PI / 2), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { let x = pa.getX(i), z = pa.getZ(i); const d = Math.hypot(x / a, z / b); if (d > 1) { x /= d; z /= d; } pa.setXYZ(i, x, d >= 1 ? -0.02 : Math.max(0.004, high(x, z) - 0.05), z); }   // (its rim reaches the floor: a rim in the air was a hole under the gold)
    const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals(); const n0 = p.n, c = flat.attributes.position.count; p.add(flat, { color: 0xcf8a08, mat: 'paint', gloss: 0.1 });
    for (let i = 0; i < c; i += 3) { const k = 0.6 + hash(i * 0.77) * 0.75; for (let v = 0; v < 3; v++) for (let q = 0; q < 3; q++) p.col[(n0 + i + v) * 3 + q] *= k; } }
  await breath();
  const coin = (x, y, z, tx, tz, r, col, k, o) => {
    const n0 = p.n; p.add(new THREE.CircleGeometry(r, 6).rotateX(-PI / 2), { x, y, z, rx: tx, rz: tz, ry: hash(n0 * 0.13) * 6.3, color: col, ...o });
    for (let v = 0; v < p.n - n0; v++) for (let q = 0; q < 3; q++) p.col[(n0 + v) * 3 + q] *= v ? k * 1.22 : k * 0.62;   // (the middle dull, the rim catching)
  };
  const GOLDS = [0xe3a41e, 0xc07e0e, 0xf7ca4e, 0xd4941a];
  let got = 0;
  for (let i = 0; got < 1130 && i < 9000; i++) {
    if (i % 250 === 249) await breath();
    const x = (((i * 0.7548776662) % 1) * 2 - 1) * a, z = (((i * 0.5698402910) % 1) * 2 - 1) * b; if (!inside(x, z)) continue; const y = high(x, z); got++;
    const sx = clamp01(Math.abs((high(x + 0.09, z) - high(x - 0.09, z)) / 0.18) / 3) * Math.sign(high(x + 0.09, z) - high(x - 0.09, z)), sz = clamp01(Math.abs((high(x, z + 0.09) - high(x, z - 0.09)) / 0.18) / 3) * Math.sign(high(x, z + 0.09) - high(x, z - 0.09));
    const tx = -Math.atan(sz * 2.4) + (hash(i * 3.3) - 0.5) * 1.3, tz = Math.atan(sx * 2.4) + (hash(i * 4.1) - 0.5) * 1.3, gem = got % 131 === 7, col = gem ? (got % 2 ? 0xd8202c : 0x1fae6a) : GOLDS[i % 4];
    coin(x, y + 0.012 + hash(i * 6.1) * 0.035, z, tx, tz, gem ? 0.07 : 0.104 + hash(i * 8.3) * 0.03, col, 0.6 + hash(i * 0.91) * 0.85, got % 17 === 0 ? { mat: 'glow', bright: 0.9, pulse: 10 + (got % 8) } : { mat: 'metal', gloss: 0.35 });
  }
  await breath();
  // slid out over the floor, inside the ice and a little past it
  for (let i = 0; i < 180; i++) { const q = hash(i * 9.7) * PI * 2, d = 0.95 + Math.pow(hash(i * 2.2), 2.2) * 0.55; coin(Math.cos(q) * a * d, 0.016 + (i % 5) * 0.002, Math.sin(q) * b * d, (hash(i * 1.9) - 0.5) * 0.12, (hash(i * 2.7) - 0.5) * 0.12, 0.075, GOLDS[i % 4], 0.7 + hash(i) * 0.5, { mat: 'metal', gloss: 0.35 }); }
  // a few stacks somebody counted
  for (let s = 0; s < 9; s++) { const q = s * 2.1 + 0.4, x = Math.cos(q) * a * (1.02 + (s % 3) * 0.05), z = Math.sin(q) * b * (1.02 + (s % 3) * 0.05), n = 3 + ((hash(s * 5.5) * 8) | 0); for (let k = 0; k < n; k++) p.cyl(0.075, 0.075, 0.022, 6, { x: x + (hash(s * 13 + k) - 0.5) * 0.012, y: 0.012 + k * 0.027, z, color: k % 2 ? 0xf2c24a : 0xb57a12, mat: 'metal', gloss: 0.35 }); }
  p.end(); p.end();
}
export function iceMat() {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN, vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vP; void main() { vec3 n = normalize(vN), V = normalize(cameraPosition - vP); float f = pow(1.0 - abs(dot(n, V)), 2.5), s = pow(max(dot(reflect(-V, n), normalize(vec3(0.3, 0.8, 0.5))), 0.0), 24.0) + pow(max(dot(reflect(-V, n), normalize(vec3(-0.7, 0.4, -0.4))), 0.0), 30.0); float crease = 0.5 + 0.5 * dot(n, vec3(0.57, 0.57, -0.57));
      gl_FragColor = vec4(vec3(0.006, 0.022, 0.05) * (0.4 + crease) + vec3(0.08, 0.26, 0.46) * f + vec3(0.7, 0.85, 1.0) * s * 0.3, 1.0);
      #include <colorspace_fragment>
    }` });
  return mat;
}
// the clear ice over it: faceted, seen through, glinting at a slant
export function clearIce() {
  const g = new THREE.SphereGeometry(1, 20, 7, 0, PI * 2, 0, PI / 2).toNonIndexed(), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = 1 + (hash(Math.round(x * 50) + Math.round(z * 50) * 57 + Math.round(y * 50) * 131) - 0.5) * (y < 0.05 || y > 0.97 ? 0 : 0.09); pa.setXYZ(i, x * BELLY.a * k, Math.pow(Math.max(0, y), 0.8) * BELLY.top, z * BELLY.b * k); }
  g.computeVertexNormals();
  const mat = iceMat();
  const m = new THREE.Mesh(g, mat), [x, y, z] = inRoom(BELLY.u, 0, BELLY.v); m.position.set(x, y, z); m.rotation.y = frame().ry; m.renderOrder = 5; m.name = 'clear ice'; return m;
}
// the deck over the heap with the poker table, and the spiral stair at the hind leg
export function deckAndStair(p) {
  const f = frame(); p.at(f.x, 0, f.z, f.ry);
  p.at(BELLY.u, 0, BELLY.v); p.cyl(DECK.r, DECK.r - 0.18, 0.17, 28, { y: DECK.y - 0.08, color: WOOD, mat: 'wood', gloss: 0.5 }); p.ring(DECK.r, 0.035, { y: DECK.y, rx: PI / 2, color: GOLD, mat: 'metal' }, 5, 36); p.ring(DECK.r - 0.02, 0.014, { y: DECK.y - 0.15, rx: PI / 2, color: AMBER, mat: 'glow', bright: 1.8 }, 4, 36);
  const toStair = Math.atan2(-STAIR.v - 0, STAIR.u - BELLY.u);
  for (let i = 0; i < 18; i++) { const a = i * PI / 9, off = Math.abs(Math.atan2(Math.sin(a - toStair), Math.cos(a - toStair))); if (off < 0.45) continue; p.rod([Math.cos(a) * (DECK.r - 0.05), DECK.y, Math.sin(a) * (DECK.r - 0.05)], [Math.cos(a) * (DECK.r - 0.05), DECK.y + 0.92, Math.sin(a) * (DECK.r - 0.05)], 0.022, { color: GOLD, mat: 'metal' }); }
  p.add(new THREE.TorusGeometry(DECK.r - 0.05, 0.032, 5, 36, PI * 2 - 0.9), { y: DECK.y + 0.92, rx: PI / 2, rz: toStair + 0.45, color: GOLD, mat: 'metal' });
  // on it the one table: a round felt top in a brass ring, three velvet chairs, the side toward the bridge left open
  p.cyl(0.09, 0.2, 0.7, 8, { y: DECK.y + 0.35, color: WOOD, mat: 'wood', gloss: 0.5, open: true }); p.cyl(0.6, 0.55, 0.09, 16, { y: DECK.y + 0.73, color: WOOD, mat: 'wood', gloss: 0.6 }); p.cyl(0.5, 0.5, 0.012, 16, { y: DECK.y + 0.78, color: 0x0f6b45, mat: 'cloth', gloss: 0 }); p.ring(0.56, 0.028, { y: DECK.y + 0.785, rx: PI / 2, color: GOLD, mat: 'metal' }, 3, 18);
  for (const k of [-0.55, 0, 0.55]) { const a = toStair + PI + k * PI, c = Math.cos(a), s = Math.sin(a), o = { ry: -a, color: 0x8a1420, mat: 'cloth', gloss: 0.05 }; p.box(0.36, 0.08, 0.38, { ...o, x: c * 0.86, y: DECK.y + 0.46, z: s * 0.86 }); p.box(0.08, 0.62, 0.38, { ...o, x: c * 1.04, y: DECK.y + 0.8, z: s * 1.04 }); }
  p.end();
  // the stair: 18 treads round a pole, the top one looking at the deck
  const n = 18, da = 0.34, sx = STAIR.u, sz = -STAIR.v, a1 = Math.atan2(BELLY.v - sz, BELLY.u - sx), R = 0.95;
  p.at(sx, 0, sz);
  p.cyl(0.085, 0.1, DECK.y + 1.05, 10, { y: (DECK.y + 1.05) / 2, color: GOLD, mat: 'metal' }); p.ball(0.14, { y: DECK.y + 1.12, color: 0xffd36a, mat: 'glow', bright: 1.6 }, 10, 8);
  const rail = [];
  for (let i = 0; i < n; i++) {
    const a = a1 - (n - 1 - i) * da, y = (i + 1) * DECK.y / n, pts = [[0.06, 0]]; for (let k = 0; k <= 3; k++) { const q = a - da * 0.62 + da * 1.24 * k / 3; pts.push([Math.cos(q) * R, Math.sin(q) * R]); }
    p.shape(pts, 0.065, { y, rx: PI / 2, color: WOOD, mat: 'wood', gloss: 0.5 });
    const c = Math.cos(a), s = Math.sin(a); p.rod([c * R * 0.95, y, s * R * 0.95], [c * R * 0.95, y + 0.9, s * R * 0.95], 0.018, { color: GOLD, mat: 'metal' }); rail.push([c * R * 0.95, y + 0.9, s * R * 0.95]);
    p.box(R * 0.86, 0.012, 0.025, { x: c * R * 0.5, y: y + 0.004, z: s * R * 0.5, ry: -a, color: AMBER, mat: 'glow', bright: 1.1 });
  }
  p.tube(rail, 0.035, { color: GOLD, mat: 'metal', n: 64, seg: 6 });
  p.end();
  // the little bridge from its top to the deck
  { const dx = BELLY.u - sx, dz = BELLY.v - sz, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, from = 0.6, to = L - DECK.r + 0.15, mid = (from + to) / 2; p.box(to - from, 0.11, 0.8, { x: sx + ux * mid, y: DECK.y - 0.055, z: sz + uz * mid, ry: -Math.atan2(uz, ux), color: WOOD, mat: 'wood', gloss: 0.5 });
    for (const s of [-1, 1]) { const o = [-uz * 0.39 * s, ux * 0.39 * s]; p.rod([sx + ux * from + o[0], DECK.y + 0.9, sz + uz * from + o[1]], [sx + ux * to + o[0], DECK.y + 0.92, sz + uz * to + o[1]], 0.028, { color: GOLD, mat: 'metal' }); for (const t of [from + 0.15, to - 0.1]) p.rod([sx + ux * t + o[0], DECK.y, sz + uz * t + o[1]], [sx + ux * t + o[0], DECK.y + 0.91, sz + uz * t + o[1]], 0.02, { color: GOLD, mat: 'metal' }); } }
  p.end();
}

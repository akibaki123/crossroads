// THE THROAT SIGN'S CARTOON CUT (round 3, 22 Dec; the review: "the throat sign doesn't read ... text off, somebody across the table must know at once; so must he"). A red
// line that follows the hand across: over the foot of his own screen (his throat is under it), and across the throat of anybody else who makes the sign. Three
// drops run out of it, then it fades. One small mesh each, there only while it shows.
import * as THREE from 'three';

const V = THREE.Vector3, N = 24, cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
export const CUT = { FROM: 0.15, TO: 0.6, OUT: [1.5, 2.0], DROPS: [[0.3, 1.0], [0.52, 1.7], [0.74, 0.75]] };   // (s after the sign began: the hand goes over it, it fades; drops: where along it, how long)
// a ribbon along at(u) with a thickness (thin at both ends), and drops hanging from it; built again every frame it shows (127 points)
export class Cut {
  constructor() {
    const n = (N + 1) * 4, g = this.geo = new THREE.BufferGeometry(), idx = []; this.p = new Float32Array((n + 3 * 9) * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    for (let i = 0; i < N; i++) for (let r = 0; r < 3; r++) { const a = i * 4 + r; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } for (let d = 0; d < 3; d++) { const b = n + d * 9; for (let k = 1; k < 8; k++) idx.push(b, b + k, b + k + 1); idx.push(b, b + 8, b + 1); } g.setIndex(idx);
    // (a dark edge round it: red on somebody's red collar has to show too)
    const col = new Float32Array(this.p.length), tot = col.length / 3; for (let i = 0; i < tot; i++) { const red = i < n ? i % 4 === 1 || i % 4 === 2 : (i - n) % 9 === 0; col.set(red ? [0.86, 0.02, 0.05] : [0.16, 0.0, 0.01], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 4; this.mesh.name = 'cut';
  }
  // t: s into the sign; at(u, out): the line; up: the way against the drops; w: how thick (m)
  set(t, at, up, w, across) {
    const u = ease((t - CUT.FROM) / (CUT.TO - CUT.FROM)), out = 1 - ease((t - CUT.OUT[0]) / (CUT.OUT[1] - CUT.OUT[0])); this.mesh.visible = u > 0.02 && out > 0.01; if (!this.mesh.visible) return; this.mesh.material.opacity = out;
    const P = this.p, put = (i, v) => { P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; };
    for (let i = 0; i <= N; i++) { const q = i / N * u; at(q, _a); const h = w * (0.12 + 0.88 * Math.sin(Math.PI * Math.min(1, 0.04 + 0.92 * q)) ** 0.5) * (i === N && u < 1 ? 0.4 : 1) * (1 + 0.16 * Math.sin(q * 47)); [0.5, 0.3, -0.3, -0.5].forEach((k, r) => put(i * 4 + r, _b.copy(_a).addScaledVector(up, h * k))); }
    CUT.DROPS.forEach(([q, l], d) => { const b = (N + 1) * 4 + d * 9, k = u > q ? ease((t - CUT.FROM - q * 0.35) / 0.8) : 0; at(q, _a); const r = w * 0.42 * Math.min(1, k * 3), L = w * 2.6 * l * k; put(b, _b.copy(_a).addScaledVector(up, -L)); for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2, y = Math.cos(a), top = Math.max(0, y); put(b + 1 + j, _b.copy(_a).addScaledVector(up, -L + r * y + top * L * 0.96).addScaledVector(across, r * Math.sin(a) * (1 - 0.72 * top))); } });
    this.geo.attributes.position.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mesh.material.dispose(); }
}
const _a = new V(), _b = new V(), _u = new V(), _x = new V();
// his own: across the foot of his view (camera space)
export const MY_CUT = { x0: -0.17, x1: 0.15, y: -0.137, z: -0.305, sag: 0.012, w: 0.011 };
const myLine = (u, out) => out.set(MY_CUT.x0 + (MY_CUT.x1 - MY_CUT.x0) * u, MY_CUT.y - MY_CUT.sag * Math.sin(Math.PI * u), MY_CUT.z);
export function myCut(yh, t) {   // (t < 0: no sign)
  if (t < 0) { if (yh.cutM) { yh.cutM.dispose(); yh.cutM = null; } return; }
  if (!yh.cutM) { yh.cutM = new Cut(); yh.group.add(yh.cutM.mesh); } yh.cutM.set(t, myLine, _u.set(0, 1, 0), MY_CUT.w, _x.set(1, 0, 0));
}
// everybody else's, from the act they are in
export function theirCuts(v) {
  for (const a of v.actors || []) { if (!a || !a.B) continue; const A = a.act, on = A && A.tag === 'sign' && A.g === 'slit' && !A.ended; if (!on) { if (a.cutM) { a.cutM.dispose(); a.cutM = null; } continue; }
    if (!a.cutM) { a.cutM = new Cut(); v.scene.add(a.cutM.mesh); } const B = a.B, h = B.headR3; a.dv('head', 0, 1, 0.2, _u); a.dv('head', 1, 0, 0, _x);
    a.cutM.set(A.t, (u, out) => { const th = (u - 0.5) * 2.3; return a.at('head', Math.sin(th) * h.x * 0.92, B.headC.y - h.y * 1.1 - 0.02 * Math.cos(th), B.headC.z + h.z * (0.1 + 0.92 * Math.cos(th)), out); }, _u.normalize(), 0.036, _x); }
}

// Shapes with a colour and a stuff, piled into one mesh each for what is lit and what only glows. The stuff (plaster, stone, planks...)
// is drawn in the shader, the lamps' light is worked into every corner once (no real lamps), and a whole part (a game's stand-in)
// can be taken out of the pile by its number without a draw of its own.
import * as THREE from 'three';
import { clamp } from './lib.js';
import { due, pause } from '../core/breath.js';

export const MAT = { paint: 0, plaster: 1, paving: 2, planks: 3, rock: 4, sand: 5, ice: 6, roof: 7, carpet: 8, brick: 9, marble: 10, felt: 11, metal: 12, asphalt: 13, snow: 14, leaf: 15, fur: 16, lacquer: 17, blocks: 18, cave: 19, coffer: 20, stone: 21, damask: 22, panel: 23, crystal: 24 };
export const PARTS = 64;
const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), C = new THREE.Color(), D = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), M2 = new THREE.Matrix4();

export const PIVOTS = [];   // what hangs or stands loose: [x, y, z, 2 + how much it swings | 4 + how much it hops] (mat.js moves it when the ground shakes)
export class Pile {
  constructor() { this.lo = 0; this.s = { pos: [], nor: [], col: [], am: [], idx: [], n: 0 }; this.g = { pos: [], nor: [], col: [], am: [], idx: [], n: 0 }; this.st = [new THREE.Matrix4()]; this.part = 0; }
  get top() { return this.st[this.st.length - 1]; }
  at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); this.st.push(new THREE.Matrix4().compose(P.set(x, y, z), Q, S.set(s, s, s)).premultiply(this.top)); return this; }
  end() { this.st.pop(); return this; }
  // another pile's things into this one (which: 's' what is lit, 'g' what glows), so that they are one draw
  take(Q, which) { const A = this[which], B = Q[which], n = A.n; for (const k of ['pos', 'nor', 'col', 'am']) { const a = A[k], b = B[k]; for (let i = 0; i < b.length; i++) a.push(b[i]); b.length = 0; } for (let i = 0; i < B.idx.length; i++) A.idx.push(B.idx[i] + n); B.idx = []; A.n += B.n; B.n = 0; return this; }
  // what fn draws hangs at (x, y, z) (kind 'swing'; or sways on a foot there) or stands loose on it ('hop'); k 0..1 how much
  loose(kind, k, x, y, z, fn) { const w = this.world(x, y, z), was = this.lo; PIVOTS.push([w.x, w.y, w.z, (kind === 'swing' ? 2 : 4) + Math.min(0.99, k)]); this.lo = PIVOTS.length; fn(); this.lo = was; return this; }
  // where a point of the frame stood in now is in the place
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.top); }
  add(geo, color, o = {}) {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ'); Q.setFromEuler(E); M.compose(P.set(o.x || 0, o.y || 0, o.z || 0), o.q || Q, S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)); M2.multiplyMatrices(this.top, M); N.getNormalMatrix(M2);
    const A = o.glow ? this.g : this.s, pa = geo.attributes.position, na = geo.attributes.normal, mat = o.glow ? (o.pulse ?? 0) : (MAT[o.m || 'paint'] ?? 0), flip = M2.determinant() < 0;
    C.set(color); D.set(o.grad ?? color); const k = o.k ?? 1; let y0 = 0, h = 1;
    if (o.grad) { geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; h = Math.max(1e-6, geo.boundingBox.max.y - y0); }
    for (let i = 0; i < pa.count; i++) {
      P.fromBufferAttribute(pa, i); const t = o.grad ? (P.y - y0) / h : 0; P.applyMatrix4(M2); U.fromBufferAttribute(na, i).applyMatrix3(N).normalize();
      A.pos.push(P.x, P.y, P.z); A.nor.push(U.x, U.y, U.z); A.col.push((C.r + (D.r - C.r) * t) * k, (C.g + (D.g - C.g) * t) * k, (C.b + (D.b - C.b) * t) * k); A.am.push(mat, o.part ?? this.part, this.lo);
    }
    const ix = geo.index, c = ix ? ix.count : pa.count;
    for (let i = 0; i < c; i += 3) { const a = A.n + (ix ? ix.getX(i) : i), b = A.n + (ix ? ix.getX(i + 1) : i + 1), d = A.n + (ix ? ix.getX(i + 2) : i + 2); if (flip) A.idx.push(a, d, b); else A.idx.push(a, b, d); }
    A.n += pa.count; geo.dispose(); return this;
  }
  // w h d, standing on y (the sketch's way); o.fine cuts big faces so lamp light has corners to lie on
  box(w, h, d, c, x = 0, y = 0, z = 0, o = {}) { const f = o.fine, s = (a) => f ? clamp(Math.round(a / f), 1, 48) : 1; return this.add(new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), c, { ...o, x, y: y + h / 2, z }); }
  cyl(rt, rb, h, c, x = 0, y = 0, z = 0, o = {}, n = 8) { return this.add(new THREE.CylinderGeometry(rt, rb, h, n, o.hs || 1, !!o.open), c, { ...o, x, y: y + h / 2, z }); }
  disc(r, h, c, x, y, z, o = {}, n = 20) { return this.cyl(r, r, h, c, x, y, z, o, n); }
  ball(r, c, x = 0, y = 0, z = 0, o = {}, a = 10, b = 7) { return this.add(new THREE.SphereGeometry(r, a, b), c, { ...o, x, y, z }); }
  ico(r, c, x, y, z, o = {}, d = 0) { return this.add(new THREE.IcosahedronGeometry(r, d), c, { ...o, x, y, z }); }
  rock(r, c, x, y, z, o = {}) { return this.add(new THREE.DodecahedronGeometry(r, 0), c, { m: 'rock', ...o, x, y, z }); }
  torus(R, r, c, x, y, z, o = {}, a = 5, b = 20, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, a, b, arc), c, { ...o, x, y, z }); }
  rod(a, b, r, c, o = {}, n = 4) { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(); if (l < 1e-4) return this; const q = new THREE.Quaternion().setFromUnitVectors(UP, v.normalize()); return this.add(new THREE.CylinderGeometry(o.r2 ?? r, r, l, n, 1, true), c, { ...o, q, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2 }); }
  tube(pts, r, c, o = {}, n = 0, seg = 5) { const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); return this.add(new THREE.TubeGeometry(curve, n || pts.length * 5, r, seg, false), c, o); }
  // loose triangles [x y z, x y z, x y z, ...]; colours one, or one a triangle
  tris(P3, c, o = {}) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.computeVertexNormals();
    if (!Array.isArray(c)) return this.add(g, c, o);
    const A = o.glow ? this.g : this.s, at = A.col.length; this.add(g, '#ffffff', o);
    for (let i = 0; i < P3.length / 3; i++) { C.set(c[Math.floor(i / 3)]); A.col[at + i * 3] = C.r; A.col[at + i * 3 + 1] = C.g; A.col[at + i * 3 + 2] = C.b; }
    return this;
  }
  quad(a, b, c, d, color, o = {}) { return this.tris([...a, ...b, ...c, ...a, ...c, ...d], color, o); }
  // a floor or slab: polygon [x, z], its top and its thickness
  slab(pts, top, h, c, o = {}, holes = []) {
    const shp = (p) => p.map((q) => new THREE.Vector2(q[0], -q[1])), s = new THREE.Shape(shp(pts));
    holes.forEach((q) => s.holes.push(new THREE.Path(shp(q))));
    let g = h > 0 ? new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }) : new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    if (o.fine) g = subdivide(g, o.fine, h > 0.5 ? h : 0);
    return this.add(g, c, { ...o, y: top - h });
  }
  // the meshes; light(x, y, z, nx, ny, nz, out): the lamps at a corner. made(...): the same in bites (core/breath.js)
  meshes(solidMat, glowMat, light) { const g = this.cut(solidMat, glowMat, light); for (;;) { const q = g.next(); if (q.done) return q.value; } }
  async made(solidMat, glowMat, light) { const g = this.cut(solidMat, glowMat, light); for (;;) { const q = g.next(); if (q.done) return q.value; if (due()) await pause(); } }
  *cut(solidMat, glowMat, light) {
    const out = [];
    for (const [A, mat, lit] of [[this.s, solidMat, true], [this.g, glowMat, false]]) {
      if (!A.n) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); yield; g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3)); yield; g.setAttribute('aM', new THREE.Float32BufferAttribute(A.am, 3)); yield;
      if (lit) {
        g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3));
        const L = new Float32Array(A.n * 3), t = [0, 0, 0];
        for (let i = 0; i < A.n; i++) { if (i % 1024 === 1023) yield; const k = i * 3; light(A.pos[k], A.pos[k + 1], A.pos[k + 2], A.nor[k], A.nor[k + 1], A.nor[k + 2], t); L[k] = t[0]; L[k + 1] = t[1]; L[k + 2] = t[2]; }
        g.setAttribute('aLamp', new THREE.BufferAttribute(L, 3));
      }
      yield; g.setIndex(A.idx); yield; g.computeBoundingSphere(); yield;
      const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.lit = lit; out.push(m);
    }
    return out;
  }
}
// cut every triangle until no side is longer than `fine`
function subdivide(geo, fine, flat = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, out = [];
  const go = (a, b, c, d) => {
    if (d === 0 && flat && (a.y < flat - 1e-3 || b.y < flat - 1e-3 || c.y < flat - 1e-3)) { if (a.y < flat - 1e-3 && b.y < flat - 1e-3 && c.y < flat - 1e-3) return; d = 9.5; }   // (a slab: only its top; what lies under is never seen)
    const l = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], m = Math.max(...l);
    if (m <= fine || d > 9) { out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); return; }
    const i = l.indexOf(m), t = [a, b, c], A = t[i], B = t[(i + 1) % 3], Cc = t[(i + 2) % 3], h = A.clone().add(B).multiplyScalar(0.5);
    go(A, h, Cc, d + 1); go(h, B, Cc, d + 1);
  };
  for (let i = 0; i < p.count; i += 3) go(new THREE.Vector3().fromBufferAttribute(p, i), new THREE.Vector3().fromBufferAttribute(p, i + 1), new THREE.Vector3().fromBufferAttribute(p, i + 2), 0);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); q.computeVertexNormals(); geo.dispose(); return q;
}

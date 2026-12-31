// Sculpting tools for the people (the looks round, 22 Dec). A head or a torso is ONE surface: a handful of round
// masses melted into each other (a distance field: skull, jaw, cheeks, brow, nose, neck), read off by rays from the
// middle on a grid that is finer where the face is. Its normals come from the field itself, so 3000 triangles look
// round, and so does its soft shade (what sits near what). On top of it: `skin` (any surface given as a function),
// `lock` (a tapered strand of hair, a moustache, a cord, a trouser leg). Plain numbers, no WebGL: Node runs it.
//
// Everything lands in a Clay: one buffer with colour, uv (the person's own painted picture), the fabric code
// (fabric.js), four bones a vertex, and how much a vertex blushes.

import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------------------------------------ the field
// masses are added in order; `k` melts one into what is there, cut: true carves it out, m: true puts one on each side (x and -x)
export class Field {
  constructor() { this.p = []; this.warp = null; }
  ell(x, y, z, rx, ry, rz, k = 0.1, o = {}) { this.p.push({ t: 0, x, y, z, rx, ry, rz, k, m: !!o.m, cut: !!o.cut, c: Math.cos(o.tilt || 0), s: Math.sin(o.tilt || 0), tag: o.tag }); return this; }
  // a rod with a radius at each end
  cap(a, b, ra, rb, k = 0.1, o = {}) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; this.p.push({ t: 1, x: a[0], y: a[1], z: a[2], dx, dy, dz, l2: dx * dx + dy * dy + dz * dz || 1e-9, ra, rb, k, m: !!o.m, cut: !!o.cut, tag: o.tag, ix: o.ix ?? 1 }); return this; }
  // the distance at a point (roughly metres of whatever unit the masses are in; negative inside). skip: leave out the masses with this tag
  d(x, y, z, skip = null) {
    let d = 1e3; const P = this.p, ax = x < 0 ? -x : x;
    for (let i = 0; i < P.length; i++) {
      const q = P[i]; if (skip && q.tag === skip) continue;
      let e; const px = (q.m ? ax : x) - q.x, py = y - q.y, pz = z - q.z;
      if (q.t === 0) {
        let ux = px, uy = py; if (q.s) { ux = px * q.c + py * q.s; uy = py * q.c - px * q.s; }
        const a = ux / q.rx, b = uy / q.ry, c = pz / q.rz, k0 = Math.sqrt(a * a + b * b + c * c), a2 = a / q.rx, b2 = b / q.ry, c2 = c / q.rz, k1 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
        e = k1 < 1e-9 ? -Math.min(q.rx, q.ry, q.rz) : k0 * (k0 - 1) / k1;
      } else {
        let h = (px * q.dx + py * q.dy + pz * q.dz) / q.l2; h = h < 0 ? 0 : h > 1 ? 1 : h;
        const vx = (px - q.dx * h) * q.ix, vy = py - q.dy * h, vz = pz - q.dz * h; e = Math.sqrt(vx * vx + vy * vy + vz * vz) - (q.ra + (q.rb - q.ra) * h);
      }
      const k = q.k;
      if (q.cut) { e = -e; const h = clamp(0.5 - 0.5 * (d - e) / k, 0, 1); d = d + (e - d) * h + k * h * (1 - h); }
      else if (d > 500) d = e;
      else { const h = clamp(0.5 + 0.5 * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h); }
    }
    return this.warp ? d + this.warp(x, y, z) : d;
  }
}
// a field in other units: centre c, scales r (x y z), distances times R
export function placed(F, c, r, R) { return (x, y, z, skip) => F.d((x - c.x) / r.x, (y - c.y) / r.y, (z - c.z) / r.z, skip) * R; }

const E = 0.0012;
export function normalAt(f, x, y, z, out, e = E) {
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
  out.set(a - b - c + d, -a - b + c + d, -a + b - c + d); return out.lengthSq() < 1e-16 ? out.set(0, 1, 0) : out.normalize();
}
// from far out along a ray back to the surface: the outermost skin. Returns how far from o it is.
export function shoot(f, ox, oy, oz, dx, dy, dz, far, skip) {
  let t = far;
  for (let i = 0; i < 48; i++) { const d = f(ox + dx * t, oy + dy * t, oz + dz * t, skip); if (d < 0.00025) break; t -= Math.max(d * 0.85, 0.0004); if (t < 0) return 0.0005; }
  return t;
}
// the shade where masses meet: how much closer things are than on an open surface
export function shadeAt(f, p, n, reach) {
  let o = 0; for (let i = 1; i <= 3; i++) { const h = reach * i / 3; o += Math.max(0, h - f(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h)) / h / i; }
  return clamp(1 - 0.55 * o, 0.35, 1);
}

// ------------------------------------------------------------------------------------------------ the clay
const _c = new THREE.Color(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Vector3();
const _col = (c) => (c && c.isColor ? c : _c.set(c));
export class Clay {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.code = []; this.si = []; this.sw = []; this.bl = []; this.idx = []; this.n = 0; }
  // o.w(x, y, z) -> [bone, weight, bone, weight, ...] up to four; o.bone: one bone
  vert(p, n, r, g, b, u, v, o) {
    this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(r, g, b); this.uv.push(u, v); this.code.push(o.code || 0);
    this.bl.push(o.blush ? (typeof o.blush === 'function' ? o.blush(p.x, p.y, p.z) : o.blush) : 0);
    const w = o.w ? o.w(p.x, p.y, p.z) : null;
    if (w) for (let i = 0; i < 4; i++) { this.si.push(w[i * 2] || 0); this.sw.push(w[i * 2 + 1] || 0); } else { this.si.push(o.bone || 0, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    return this.n++;
  }
  // the field read on a grid. rows: [{ y, z, el }] (where the ray starts on the middle line, how steeply it goes up), cols: angles from the front
  // (ascending, the last one = the first + 2 PI). uv(col 0..1, row 0..1, p) -> [u, v]
  field(f, rows, cols, o) {
    const n0 = this.n, C = cols.length, far = o.far || 0.6, keep = o.keep, ok = [], uv = [0, 0], fs = o.shadeF || f, c0 = _col(o.color ?? 0xffffff), cr = c0.r, cg = c0.g, cb = c0.b;
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < C; j++) {
      const R = rows[i], th = cols[j], ce = Math.cos(R.el), dx = Math.sin(th) * ce, dy = Math.sin(R.el), dz = Math.cos(th) * ce, t = shoot(f, 0, R.y, R.z, dx, dy, dz, far);
      _p.set(dx * t, R.y + dy * t, R.z + dz * t); normalAt(f, _p.x, _p.y, _p.z, _n);
      if (o.push) { const h = o.push(_p, _n, j, i); if (h) _p.addScaledVector(_n, h); }
      const k = mix(1, shadeAt(fs, _p, _n, o.reach || 0.05), o.ao ?? 1) * (o.shade ? o.shade(_p, _n) : 1);
      if (o.uv) o.uv(j / (C - 1), i / (rows.length - 1), _p, uv, th);
      let r = cr, g = cg, b = cb; if (o.paint) { const q = o.paint(_p, _n, _a); if (q) { r = q.r; g = q.g; b = q.b; } }
      this.vert(_p, _n, r * k, g * k, b * Math.min(1, k * 1.02), uv[0], uv[1], o); ok.push(keep ? keep(_p) : true);
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < C - 1; j++) {
      const a = i * C + j, b = a + 1, c = a + C, d = c + 1;   // (rows go up, columns turn toward +x: seen from outside that is counter-clockwise)
      if (ok[a] || ok[b] || ok[d]) this.idx.push(n0 + a, n0 + b, n0 + d); if (ok[a] || ok[d] || ok[c]) this.idx.push(n0 + a, n0 + d, n0 + c);
    }
    return this;
  }
  // any surface: fn(u, v, out) for u, v in 0..1; its front is the side where du x dv points. o.both: seen from both sides
  sheet(nu, nv, fn, o) {
    const n0 = this.n, c0 = _col(o.color ?? 0xffffff), cr = c0.r, cg = c0.g, cb = c0.b, e = 0.004, uv = [o.uv0 ? o.uv0[0] : 0, o.uv0 ? o.uv0[1] : 0], sides = o.both ? 2 : 1;
    for (let s = 0; s < sides; s++) {
      const m0 = this.n;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = i / nu, v = j / nv; fn(u, v, _p);
        fn(Math.min(1, u + e), v, _a); fn(Math.max(0, u - e), v, _q); _a.sub(_q); fn(u, Math.min(1, v + e), _b); fn(u, Math.max(0, v - e), _q); _b.sub(_q);
        _n.crossVectors(_a, _b); if (_n.lengthSq() < 1e-20) _n.set(0, 1, 0); _n.normalize(); if (s) _n.negate(); if (s) _p.addScaledVector(_n, o.thick ?? 0.0028);   // (its inside lies a cloth's thickness in: two faces at one depth speckle in the shadow map)
        const k = o.shade ? o.shade(u, v) : 1; let r = cr, g = cg, b = cb; if (o.paint) { const q = o.paint(u, v, _p); if (q != null) { const w = _col(q); r = w.r; g = w.g; b = w.b; } }
        if (o.uv) o.uv(u, v, _p, uv);
        this.vert(_p, _n, r * k, g * k, b * k, uv[0], uv[1], o);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = m0 + i * (nv + 1) + j, b = a + nv + 1, c = a + 1, d = b + 1; if (s) this.idx.push(a, c, b, c, d, b); else this.idx.push(a, b, c, c, b, d); }
    }
    return this;
  }
  // a strand: a smooth line through pts, r(t) its half width, flat: how much thinner it is the other way (toward `up`), ends closed in a point or a dome
  lock(pts, r, o = {}) {
    const seg = o.seg || 6, n = o.n || Math.max(4, (pts.length - 1) * 3), curve = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const rad = typeof r === 'function' ? r : (t) => (Array.isArray(r) ? (r.length === 2 ? mix(r[0], r[1], t) : (() => { const f = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(f)); return mix(r[i], r[i + 1], sm(0, 1, f - i)); })()) : r);
    const flat = o.flat ?? 1, up = o.up || V(0, 0, 1), n0 = this.n, c0 = _col(o.color ?? 0xffffff), cr = c0.r, cg = c0.g, cb = c0.b, c1 = o.color2 != null ? _col(o.color2).clone() : null;
    const P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n; curve.getPoint(t, P); curve.getTangent(t, T); S.crossVectors(T, typeof up === 'function' ? up(t, P) : up); if (S.lengthSq() < 1e-8) S.set(1, 0, 0); S.normalize(); U.crossVectors(S, T).normalize();
      const w = rad(t), h = w * flat;
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        _p.copy(P).addScaledVector(S, ca * w).addScaledVector(U, sa * h); _n.set(0, 0, 0).addScaledVector(S, ca * flat).addScaledVector(U, sa); if (i === 0) _n.addScaledVector(T, -0.7); else if (i === n) _n.addScaledVector(T, 0.7); _n.normalize();
        const g = o.grad ?? 0.16, k = (1 - g * (1 - (sa * 0.5 + 0.5))) * (o.shade ? o.shade(t, a) : 1), m = c1 ? t : 0;
        this.vert(_p, _n, (c1 ? mix(cr, c1.r, m) : cr) * k, (c1 ? mix(cg, c1.g, m) : cg) * k, (c1 ? mix(cb, c1.b, m) : cb) * k, 0, 0, o);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = n0 + i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; this.idx.push(a, c, b, b, c, d); }
    for (const e of [0, 1]) { // the ends
      const t = e, w = rad(t); if (w < 0.0008) continue; curve.getPoint(t, P); curve.getTangent(t, T); if (!e) T.negate(); _p.copy(P).addScaledVector(T, w * (o.cap ?? 0.45) * Math.min(1, flat * 1.5)); const v = this.vert(_p, T.normalize(), cr, cg, cb, 0, 0, o), m0 = n0 + (e ? n * (seg + 1) : 0);
      for (let j = 0; j < seg; j++) if (e) this.idx.push(v, m0 + j + 1, m0 + j); else this.idx.push(v, m0 + j, m0 + j + 1);
    }
    return this;
  }
  // a ready three.js shape, for buttons and beads: o.at (Vector3), o.dir (which way its +z looks), o.size [x, y, z]
  put(geo, o) {
    const p = geo.attributes.position, nn = geo.attributes.normal, n0 = this.n, q = new THREE.Quaternion(), s = o.size || [1, 1, 1], c0 = _col(o.color ?? 0xffffff), cr = c0.r, cg = c0.g, cb = c0.b;
    if (o.dir) { const z = o.dir.clone().normalize(), y = Math.abs(z.y) > 0.95 ? V(0, 0, -Math.sign(z.y)) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(y, z).normalize(); y.crossVectors(z, x); if (o.roll) { const c = Math.cos(o.roll), d = Math.sin(o.roll), x2 = x.clone().multiplyScalar(c).addScaledVector(y, d); y.multiplyScalar(c).addScaledVector(x, -d); x.copy(x2); } q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
    for (let i = 0; i < p.count; i++) {
      _p.fromBufferAttribute(p, i); const k = 1 - (o.grad ?? 0) * 0.5 * (1 - _p.y); _p.set(_p.x * s[0], _p.y * s[1], _p.z * s[2]).applyQuaternion(q).add(o.at);
      _n.fromBufferAttribute(nn, i); _n.set(_n.x / s[0], _n.y / s[1], _n.z / s[2]).applyQuaternion(q).normalize(); this.vert(_p, _n, cr * k, cg * k, cb * k, 0, 0, o);
    }
    const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(n0 + ix.getX(i)); else for (let i = 0; i < p.count; i++) this.idx.push(n0 + i);
    geo.dispose(); return this;
  }
  ball(at, size, o = {}) { return this.put(new THREE.SphereGeometry(1, o.ws || 8, o.hs || 6), { ...o, at, size: Array.isArray(size) ? size : [size, size, size] }); }
  // another clay, moved
  merge(o, dx = 0, dy = 0, dz = 0) {
    const n0 = this.n; for (let i = 0; i < o.n; i++) this.pos.push(o.pos[i * 3] + dx, o.pos[i * 3 + 1] + dy, o.pos[i * 3 + 2] + dz);
    for (const k of ['nor', 'col', 'uv', 'code', 'si', 'sw', 'bl']) { const a = this[k], b = o[k]; for (let i = 0; i < b.length; i++) a.push(b[i]); }
    for (let i = 0; i < o.idx.length; i++) this.idx.push(o.idx[i] + n0); this.n += o.n; return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), A = (n, a, k, T = THREE.Float32BufferAttribute) => g.setAttribute(n, new T(a, k));
    A('position', this.pos, 3); A('normal', this.nor, 3); A('color', this.col, 3); A('uv', this.uv, 2); A('aCode', this.code, 1); A('aBlush', this.bl, 1); A('skinIndex', this.si, 4, THREE.Uint16BufferAttribute); A('skinWeight', this.sw, 4);
    // (corners nobody draws are dropped: the hair under a hat, the skin of the field a mask took away)
    const used = new Int32Array(this.n).fill(-1); let k = 0; for (const i of this.idx) if (used[i] < 0) used[i] = k++;
    if (k < this.n) for (const name of Object.keys(g.attributes)) { const a = g.attributes[name], s = a.itemSize, B = new a.array.constructor(k * s); for (let i = 0; i < this.n; i++) if (used[i] >= 0) for (let c = 0; c < s; c++) B[used[i] * s + c] = a.array[i * s + c]; g.setAttribute(name, new THREE.BufferAttribute(B, s)); }
    g.setIndex(this.idx.map((i) => used[i])); g.computeBoundingSphere(); return g;
  }
}

// columns round a figure, `n` of them, packed toward the front by `k` (1 = even)
export function columns(n, k = 1) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = Math.abs(u); o.push(Math.sign(u) * PI * (a / k + (1 - 1 / k) * a * a * a)); } return o; }

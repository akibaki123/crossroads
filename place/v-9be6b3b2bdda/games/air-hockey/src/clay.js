// Clay (round 2): how the people, the hands and the soft things are made. A shape is a list of round masses melted
// into each other (a distance field); its skin is read off on a grid as one smooth surface (surface nets), its
// normals come from the field, and so does its soft shade: what sits near what is darker. Everything lands in a
// Mesher (gfx.js), so a whole body is one draw call. Plain numbers, no WebGL: the check runs it in Node.

import * as THREE from 'three';

const mix = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const E = new THREE.Euler(), M = new THREE.Matrix4(), C = new THREE.Color();
const rgb = (c) => { const q = c && c.isColor ? c : C.set(c); return [q.r, q.g, q.b]; };

export class Field {
  constructor() { this.p = []; this.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; }
  _add(q, o, x, y, z, R) {
    q.k = o.k ?? 0.02; q.cut = !!o.cut; q.m = !!o.m; q.col = rgb(o.color ?? 0xffffff); q.R = null; q.x = x; q.y = y; q.z = z;
    if (o.rx || o.ry || o.rz) { E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); M.makeRotationFromEuler(E).transpose(); const e = M.elements; q.R = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]]; }
    if (!q.cut) { const b = this.box; for (const s of q.m ? [1, -1] : [1]) { b[0] = Math.min(b[0], s * x - R); b[3] = Math.max(b[3], s * x + R); } b[1] = Math.min(b[1], y - R); b[4] = Math.max(b[4], y + R); b[2] = Math.min(b[2], z - R); b[5] = Math.max(b[5], z + R); }
    this.p.push(q); return this;
  }
  // an egg: centre, three radii. o: k (how far it melts), m (one on each side), cut (carve it out), rx ry rz, color
  ell(x, y, z, a, b, c, o = {}) { return this._add({ t: 0, a, b, c }, o, x, y, z, Math.max(a, b, c)); }
  // a rod from p to q with a radius at each end
  cap(p, q, ra, rb, o = {}) {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    this._add({ t: 1, dx, dy, dz, l2: dx * dx + dy * dy + dz * dz || 1e-9, ra, rb }, o, p[0], p[1], p[2], Math.max(ra, rb));
    if (!o.cut) { const b = this.box, R = rb; for (const s of o.m ? [1, -1] : [1]) { b[0] = Math.min(b[0], s * q[0] - R); b[3] = Math.max(b[3], s * q[0] + R); } b[1] = Math.min(b[1], q[1] - R); b[4] = Math.max(b[4], q[1] + R); b[2] = Math.min(b[2], q[2] - R); b[5] = Math.max(b[5], q[2] + R); }
    return this;
  }
  // a line of rods through points, the radius running through rs
  rope(pts, rs, o = {}) { for (let i = 0; i + 1 < pts.length; i++) { const f = (t) => { const u = t * (rs.length - 1), j = Math.min(rs.length - 2, u | 0); return rs.length < 2 ? rs[0] : mix(rs[j], rs[j + 1], u - j); }; this.cap(pts[i], pts[i + 1], f(i / (pts.length - 1)), f((i + 1) / (pts.length - 1)), o); } return this; }
  // a box with rounded edges: centre, half sizes, the rounding
  slab(x, y, z, a, b, c, r, o = {}) { return this._add({ t: 2, a: a - r, b: b - r, c: c - r, r }, o, x, y, z, Math.hypot(a, b, c)); }
  one(q, x, y, z) {
    let px = (q.m && x < 0 ? -x : x) - q.x, py = y - q.y, pz = z - q.z;
    if (q.R) { const R = q.R, a = R[0] * px + R[1] * py + R[2] * pz, b = R[3] * px + R[4] * py + R[5] * pz, c = R[6] * px + R[7] * py + R[8] * pz; px = a; py = b; pz = c; }
    if (q.t === 0) {
      const a = px / q.a, b = py / q.b, c = pz / q.c, k0 = Math.sqrt(a * a + b * b + c * c), a2 = a / q.a, b2 = b / q.b, c2 = c / q.c, k1 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
      return k1 < 1e-9 ? -Math.min(q.a, q.b, q.c) : k0 * (k0 - 1) / k1;
    }
    if (q.t === 1) { let h = (px * q.dx + py * q.dy + pz * q.dz) / q.l2; h = h < 0 ? 0 : h > 1 ? 1 : h; const vx = px - q.dx * h, vy = py - q.dy * h, vz = pz - q.dz * h; return Math.sqrt(vx * vx + vy * vy + vz * vz) - (q.ra + (q.rb - q.ra) * h); }
    const a = Math.abs(px) - q.a, b = Math.abs(py) - q.b, c = Math.abs(pz) - q.c, u = a > 0 ? a : 0, v = b > 0 ? b : 0, w = c > 0 ? c : 0;
    return Math.sqrt(u * u + v * v + w * w) + Math.min(0, Math.max(a, b, c)) - q.r;
  }
  d(x, y, z) {
    let d = 1e3; const P = this.p;
    for (let i = 0; i < P.length; i++) {
      const q = P[i], k = q.k; let e = this.one(q, x, y, z);
      if (q.cut) { e = -e; const h = cl(0.5 - 0.5 * (d - e) / k, 0, 1); d = d + (e - d) * h + k * h * (1 - h); }
      else if (d > 500) d = e;
      else { const h = cl(0.5 + 0.5 * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h); }
    }
    return this.warp ? d + this.warp(x, y, z) : d;
  }
  // how far a point is from the box round it all (0 inside): a cheap no
  away(x, y, z) { const b = this.box, u = Math.max(b[0] - x, x - b[3], 0), v = Math.max(b[1] - y, y - b[4], 0), w = Math.max(b[2] - z, z - b[5], 0); return Math.sqrt(u * u + v * v + w * w); }
  // whose colour a point has: the nearest mass, melting over about s metres
  color(x, y, z, s, out) {
    let m = 1e9; const P = this.p, D = Field.D; for (let i = 0; i < P.length; i++) { D[i] = P[i].cut ? 1e9 : this.one(P[i], x, y, z); if (D[i] < m) m = D[i]; }
    let r = 0, g = 0, b = 0, W = 0; for (let i = 0; i < P.length; i++) { const u = (D[i] - m) / s; if (u > 6) continue; const w = Math.exp(-u * u), c = P[i].col; r += c[0] * w; g += c[1] * w; b += c[2] * w; W += w; }
    out[0] = r / W; out[1] = g / W; out[2] = b / W; return out;
  }
}
Field.D = new Float64Array(256);

const G3 = [0, 0, 0], CC = [0, 0, 0];
function grad(f, x, y, z, e) {
  const a = f.d(x + e, y - e, z - e), b = f.d(x - e, y - e, z + e), c = f.d(x - e, y + e, z - e), d = f.d(x + e, y + e, z + e);
  let gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d; const l = Math.hypot(gx, gy, gz) || 1; G3[0] = gx / l; G3[1] = gy / l; G3[2] = gz / l; return G3;
}

// the skin of a field, added to a Mesher. o: cell (metres), melt (how soft colours meet), occ (fields that shade it too),
// reach and ao (how far and how much), paint(p, n, c) changes a point's colour in place, keep(x, y, z) false drops a face
export function skin(into, f, o = {}) {
  const h = o.cell || 0.01, pad = h * 2.2, B = f.box, x0 = B[0] - pad, y0 = B[1] - pad, z0 = B[2] - pad;
  const nx = Math.ceil((B[3] + pad - x0) / h) + 1, ny = Math.ceil((B[4] + pad - y0) / h) + 1, nz = Math.ceil((B[5] + pad - z0) / h) + 1;
  const v = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i, S = 4;
  // blocks far from the skin are filled with their middle's value (nothing there to read)
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const m = f.d(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), far = Math.abs(m) > h * S * 1.15;
    for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) v[at(a, b, c)] = far ? m : f.d(x0 + a * h, y0 + b * h, z0 + c * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), occ = [f, ...(o.occ || [])], reach = o.reach ?? 0.05, ao = o.ao ?? 1, melt = o.melt ?? 0.003, pos = into.pos, nor = into.nor, col = into.col;
  const HID = new Set(); // points well inside another shape: a face of only those is never seen, so it isn't made
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cor = new Float64Array(8), P = { x: 0, y: 0, z: 0 }, N = { x: 0, y: 0, z: 0 };
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = at(i, j, k); let neg = 0;
    for (let c = 0; c < 8; c++) { cor[c] = v[a + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? nx * ny : 0)]; if (cor[c] < 0) neg++; }
    if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [p, q] of ED) { const A = cor[p], Q = cor[q]; if (A < 0 === Q < 0) continue; const t = A / (A - Q); sx += mix(p & 1, q & 1, t); sy += mix(p >> 1 & 1, q >> 1 & 1, t); sz += mix(p >> 2, q >> 2, t); n++; }
    let x = x0 + (i + sx / n) * h, y = y0 + (j + sy / n) * h, z = z0 + (k + sz / n) * h;
    grad(f, x, y, z, h * (o.soft ?? 0.35)); { const d = cl(f.d(x, y, z), -h * 0.45, h * 0.45); x -= G3[0] * d; y -= G3[1] * d; z -= G3[2] * d; } N.x = G3[0]; N.y = G3[1]; N.z = G3[2]; P.x = x; P.y = y; P.z = z;
    const hid = o.occ ? o.occ.some((F) => F.away(x, y, z) <= 0 && F.d(x, y, z) < -h * 0.55) : false;
    if (hid) { pos.push(x, y, z); nor.push(N.x, N.y, N.z); col.push(0.2, 0.15, 0.12); into.uv.push(0, 0); HID.add(into.n); id[a] = into.n++; continue; }
    let sh = 0; if (ao > 0) for (let s = 1; s <= 3; s++) { const e = reach * s / 3; let m = 1e9; for (const F of occ) { if (F !== f && F.away(x, y, z) > reach) continue; const d = F.d(x + N.x * e, y + N.y * e, z + N.z * e); if (d < m) m = d; } sh += Math.max(0, e - m) / e / s; }
    const K = 1 - cl(0.6 * sh, 0, 0.72) * ao;
    f.color(x, y, z, melt, CC); if (o.paint) o.paint(P, N, CC);
    pos.push(x, y, z); nor.push(N.x, N.y, N.z); col.push(CC[0] * K, CC[1] * Math.pow(K, 1.12), CC[2] * Math.pow(K, 1.12)); into.uv.push(0, 0); id[a] = into.n++; // (shade goes a little warm)
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (HID.size && HID.has(a) && HID.has(b) && HID.has(c) && HID.has(d)) return; if (o.keep && !o.keep(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2])) return; if (fl) into.idx.push(a, b, c, a, c, d); else into.idx.push(a, c, b, a, d, c); };
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const a = at(i, j, k), s = v[a] < 0, X = 1, Y = nx, Z = nx * ny;
    if (s !== v[a + X] < 0) quad(id[a], id[a - Y], id[a - Y - Z], id[a - Z], s);
    if (s !== v[a + Y] < 0) quad(id[a], id[a - Z], id[a - Z - X], id[a - X], s);
    if (s !== v[a + Z] < 0) quad(id[a], id[a - X], id[a - X - Y], id[a - Y], s);
  }
  return into;
}

// several fields of one body part: each is shaded by, and hidden in, all the others. add(field, options) then done()
export class Clump {
  constructor(into, k = 1) { this.into = into; this.k = k; this.list = []; }
  add(f, o = {}) { this.list.push([f, o]); return this; }
  done() { const all = this.list.map((q) => q[0]); for (const [f, o] of this.list) skin(this.into, f, { ...o, cell: (o.cell || 0.01) * this.k, occ: all.filter((g) => g !== f && !o.alone) }); return this.into; }
}

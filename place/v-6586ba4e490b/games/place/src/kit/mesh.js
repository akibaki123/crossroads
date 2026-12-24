// What a room is made of, piled into ONE mesh (one draw): shapes with a colour and a material, the light of the room's lamps worked out once at every
// corner (shadows from what stands in the way, through open doors too) and kept. A second small mesh holds what only glows over the rest (halos, light in the air).
// No textures but the pictures' sheet (art.js): wood, tiles, plaster are drawn in the shader (mat.js), sharp at any distance.
import * as THREE from 'three';
import { MAT } from './mat.js';

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), D = new THREE.Color(), U = new THREE.Vector3(), W = new THREE.Vector3();

export class Pile {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.am = []; this.idx = []; this.n = 0; this.st = [new THREE.Matrix4()]; this.add_ = { pos: [], col: [], uv: [], am: [], idx: [], n: 0 }; }
  // everything after this stands at x y z turned by ry, until end()
  at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); this.st.push(new THREE.Matrix4().compose(P.set(x, y, z), Q, S.set(s, s, s)).premultiply(this.st[this.st.length - 1])); return this; }
  end() { this.st.pop(); return this; }
  raw() { this.st.push(new THREE.Matrix4()); return this; }   // (the house's own metres, until end(): walls and door frames come from the plan)
  get top() { return this.st[this.st.length - 1]; }
  // a three.js shape: x y z rx ry rz sx sy sz, color, top (the colour at its top), mat ('wood' ...: mat.js), gloss 0..1, pulse (a glow's number), uv: 'box' (metres, by the way a face looks) or 'own'
  add(geo, o = {}) {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E); M.compose(P.set(o.x || 0, o.y || 0, o.z || 0), Q, S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)); M2.multiplyMatrices(this.top, M); N.getNormalMatrix(M2);
    const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, mat = MAT[o.mat || 'paint'] ?? 0, g = o.pulse ?? o.gloss ?? GLOSS[o.mat] ?? 0.12, own = o.uv === 'own' || o.mat === 'art' || o.mat === 'artglow'; C.set(o.color ?? 0xffffff); D.set(o.top ?? o.color ?? 0xffffff);
    const k = o.bright ?? 1; geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, h = Math.max(1e-6, geo.boundingBox.max.y - y0), r = o.rect, flip = M2.determinant() < 0 !== !!o.inside, sg = o.inside ? -1 : 1;   // (inside: seen from within, a bowl)
    for (let i = 0; i < pa.count; i++) {
      P.fromBufferAttribute(pa, i); const t = (P.y - y0) / h; W.set(P.x * (o.sx ?? 1), P.y * (o.sy ?? 1), P.z * (o.sz ?? 1)); P.applyMatrix4(M2); U.fromBufferAttribute(na, i); const ax = Math.abs(U.x), ay = Math.abs(U.y), az = Math.abs(U.z); U.applyMatrix3(N).normalize();
      this.pos.push(P.x, P.y, P.z); this.nor.push(U.x * sg, U.y * sg, U.z * sg); this.col.push((C.r + (D.r - C.r) * t) * k, (C.g + (D.g - C.g) * t) * k, (C.b + (D.b - C.b) * t) * k);
      if (own && ua) { let u = ua.getX(i), v = ua.getY(i); if (r) { u = r[0] + u * r[2]; v = r[1] + v * r[3]; } this.uv.push(u, v); }
      else if (o.world) this.uv.push(ax > ay && ax > az ? P.z : P.x, ay >= ax && ay >= az ? P.z : P.y);
      else this.uv.push(ax > ay && ax > az ? W.z : W.x, ay >= ax && ay >= az ? W.z : W.y);
      this.am.push(mat, g);
    }
    const ix = geo.index, c = ix ? ix.count : pa.count; for (let i = 0; i < c; i += 3) { const a = this.n + (ix ? ix.getX(i) : i), b = this.n + (ix ? ix.getX(i + 1) : i + 1), d = this.n + (ix ? ix.getX(i + 2) : i + 2); if (flip) this.idx.push(a, d, b); else this.idx.push(a, b, d); }
    this.n += pa.count; geo.dispose(); return this;
  }
  // fine: cut big faces every `fine` metres, so light and shadow have corners to lie on
  box(w, h, d, o = {}) { const f = o.fine, s = (a) => (f ? Math.max(1, Math.min(60, Math.round(a / f))) : 1); return this.add(new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), o); }
  cyl(rt, rb, h, seg = 12, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!o.open), o); }
  ball(r, o = {}, a = 12, b = 8) { return this.add(new THREE.SphereGeometry(r, a, b), o); }
  ring(R, r, o = {}, a = 6, b = 20, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, a, b, arc), o); }
  flat(w, h, o = {}) { const f = o.fine; return this.add(new THREE.PlaneGeometry(w, h, f ? Math.max(1, Math.round(w / f)) : 1, f ? Math.max(1, Math.round(h / f)) : 1), o); }
  lathe(pts, seg = 16, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), o); }
  rod(a, b, r, o = {}) { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return this.cyl(r, r, l, o.seg || 6, { ...o, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z }); }
  tube(pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed, 'catmullrom', o.tension ?? 0.3); return this.add(new THREE.TubeGeometry(c, o.n || pts.length * 6, r, o.seg || 6, !!o.closed), o); }
  shape(pts, depth, o = {}) { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: !!o.bevel, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: 1, steps: 1 }), o); }
  // a soft glow over everything: a disc (kind 0) or light in the air (kind 1: fades from its top down), as a flat face w x h
  halo(w, h, o = {}) {
    const A = this.add_; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E); M.compose(P.set(o.x || 0, o.y || 0, o.z || 0), Q, S.set(1, 1, 1)).premultiply(this.top); C.set(o.color ?? 0xffffff); const k = o.bright ?? 1;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.set((u - 0.5) * w, (v - 0.5) * h, 0).applyMatrix4(M); A.pos.push(P.x, P.y, P.z); A.uv.push(u, v); A.col.push(C.r * k, C.g * k, C.b * k); A.am.push(o.kind || 0, o.pulse ?? 0); }
    const n = A.n; A.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); A.n += 4; return this;
  }
  // a cone of lit air under a lamp
  cone(rt, rb, h, o = {}) { const A = this.add_, seg = 36; C.set(o.color ?? 0xffffff); const k = o.bright ?? 0.1, n = A.n; M.makeTranslation(o.x || 0, o.y || 0, o.z || 0).premultiply(this.top);
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; for (const v of [1, 0]) { const r = v ? rt : rb; P.set(Math.cos(a) * r, v ? 0 : -h, Math.sin(a) * r).applyMatrix4(M); A.pos.push(P.x, P.y, P.z); A.uv.push(0.5, v); A.col.push(C.r * k, C.g * k, C.b * k); A.am.push(1, o.pulse ?? 0); } }
    for (let i = 0; i < seg; i++) { const a = n + i * 2; A.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } A.n += (seg + 1) * 2; return this; }
  // the same light as geometry(light) puts in, a few milliseconds of it between two frames: a whole room at once was a second's stop (then geometry(null))
  // scr(x, y, z, nx, ny, nz): how much of a big screen's light gets there (0..): kept apart from the lamps', because its colour changes while one looks (mat.js uScr)
  async bake(light, breath, scr) {
    if (scr) this.scr = new Float32Array(this.n * 3);
    const L = [0, 0, 0], am = this.am, n = this.n; let t0 = performance.now(), piece = 5;   // (ms at a time; where a picture takes long anyway, more of it, or a room would take minutes there)
    for (let i = 0; i < n; i++) { if ((i & 63) === 0 && performance.now() - t0 > piece) { const q = performance.now(); await breath(); t0 = performance.now(); piece = Math.max(5, Math.min(40, (t0 - q) * 0.2)); } if (am[i * 2] >= MAT.glow) continue; const k = i * 3; light(this.pos[k], this.pos[k + 1], this.pos[k + 2], this.nor[k], this.nor[k + 1], this.nor[k + 2], L); if (scr) this.screened(i, scr); this.col[k] *= L[0]; this.col[k + 1] *= L[1]; this.col[k + 2] *= L[2]; }
  }
  screened(i, scr) { const k = i * 3, q = scr(this.pos[k], this.pos[k + 1], this.pos[k + 2], this.nor[k], this.nor[k + 1], this.nor[k + 2]); for (let c = 0; c < 3; c++) this.scr[k + c] = this.col[k + c] * q; }
  geometry(light, scr) {
    const g = new THREE.BufferGeometry(), n = this.n, c = new Float32Array(this.col), am = this.am;
    if (light && scr) { this.scr = new Float32Array(n * 3); for (let i = 0; i < n; i++) if (am[i * 2] < MAT.glow) this.screened(i, scr); }
    if (light) { const L = [0, 0, 0]; for (let i = 0; i < n; i++) { if (am[i * 2] >= MAT.glow) continue; const k = i * 3; light(this.pos[k], this.pos[k + 1], this.pos[k + 2], this.nor[k], this.nor[k + 1], this.nor[k + 2], L); c[k] *= L[0]; c[k + 1] *= L[1]; c[k + 2] *= L[2]; } }
    const nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(this.nor[i * 3 + k] * 127);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(am, 2));
    if (this.scr) g.setAttribute('aScr', new THREE.BufferAttribute(this.scr, 3)); g.setIndex(this.idx); g.computeBoundingSphere(); g.userData.tris = this.idx.length / 3; return g;
  }
  // the pile's triangles sorted by where they stand in the room, a field of 1.3 m at a time: [{ x, z, r, a, n }], so that only the fields he looks at are drawn (house.js)
  fields(size = 1.3) {
    const C = new Map(), I = this.idx, P = this.pos; for (let i = 0; i < I.length; i += 3) { const x = (P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3]) / 3, z = (P[I[i] * 3 + 2] + P[I[i + 1] * 3 + 2] + P[I[i + 2] * 3 + 2]) / 3, u = Math.floor(x / size), w = Math.floor(z / size), k = u + ',' + w; let c = C.get(k); if (!c) C.set(k, (c = { u, w, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, L: [] })); c.L.push(i); for (let j = 0; j < 3; j++) { const q = I[i + j] * 3; if (P[q] < c.x0) c.x0 = P[q]; if (P[q] > c.x1) c.x1 = P[q]; if (P[q + 2] < c.z0) c.z0 = P[q + 2]; if (P[q + 2] > c.z1) c.z1 = P[q + 2]; } }
    const out = [], idx = new Array(I.length); let n = 0; for (const c of [...C.values()].sort((a, b) => a.u - b.u || (a.u & 1 ? b.w - a.w : a.w - b.w))) { const a = n; for (const i of c.L) { idx[n++] = I[i]; idx[n++] = I[i + 1]; idx[n++] = I[i + 2]; } out.push({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, r: Math.hypot(c.x1 - c.x0, c.z1 - c.z0) / 2, a, n: n - a }); } this.idx = idx; return out;
  }
  glow() { const A = this.add_; if (!A.n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(A.am, 2)); g.setIndex(A.idx); g.computeBoundingSphere(); g.userData.tris = A.idx.length / 3; return g; }
}
const GLOSS = { lino: 0.75, tile: 0.7, wood: 0.35, boards: 0.3, metal: 0.8, chrome: 1, lacquer: 0.9, plaster: 0.05, brick: 0.04, cloth: 0, art: 0.25, paint: 0.2 };

// ------------------------------------------------------------------------------------------------
// The light at a spot (world) on a surface looking along n: what the lamps give, with shadows, and the soft dark of corners.
// room: plan.js's; lamps: its own and those next door that shine in through a door; boxes in the way: the room's solids and walls
export function lightOf(H, room, lamps, amb) {
  const B = room.solids, WL = room.walls, F = room.floors, R = room.rounds;
  const blocked = (x, y, z, X, Y, Z, own) => {
    const dx = X - x, dy = Y - y, dz = Z - z;
    if (!own) for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (x > b[0] - 0.01 && x < b[2] + 0.01 && z > b[1] - 0.01 && z < b[3] + 0.01 && y < b[4] + 0.02) continue;     // (on or in that thing itself)
      let t0 = 0, t1 = 1, ok = true;
      for (const [p, d, lo, hi] of [[x, dx, b[0], b[2]], [y, dy, b[5], b[4]], [z, dz, b[1], b[3]]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { ok = false; break; } } else { let a = (lo - p) / d, c = (hi - p) / d; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } } }
      if (ok) return true;
    }
    for (let i = 0; i < R.length; i++) { const r = R[i], ax = r[0] - x, az = r[1] - z, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, (ax * dx + az * dz) / l2)), ex = x + dx * t - r[0], ez = z + dz * t - r[1]; if (Math.hypot(x - r[0], z - r[1]) > r[2] && ex * ex + ez * ez < r[2] * r[2] && y + dy * t < r[3] && y + dy * t > r[3] - 0.12) return true; }
    for (let i = 0; i < WL.length; i++) { const w = WL[i], alongX = w.nz !== 0, c = alongX ? w.z0 : w.x0, p = alongX ? z : x, d = alongX ? dz : dx; if (Math.abs(d) < 1e-6) continue; const t = (c - p) / d; if (t <= 0.004 || t >= 0.996) continue; const q = alongX ? x + dx * t : z + dz * t, a = alongX ? w.x0 : w.z0, b = alongX ? w.x1 : w.z1; if (q < a || q > b) continue; if (w.door && w.door.to && !w.door.hidden && y + dy * t < w.door.y + w.door.h) continue; return true; }
    return false;
  };
  return (x, y, z, nx, ny, nz, o) => {
    let k = 1; const px = x + nx * 0.03, py = y + ny * 0.03, pz = z + nz * 0.03;
    // corners: every wall, floor and ceiling near, and every thing standing near, takes a little
    let f = null; for (const g of F) if (px >= g.r[0] - 0.02 && px <= g.r[2] + 0.02 && pz >= g.r[1] - 0.02 && pz <= g.r[3] + 0.02) { f = g; break; }
    if (f) { if (ny < 0.7) k *= 1 - 0.34 * Math.exp(-Math.max(0, y - Math.min(f.y, f.y1)) / 0.16); if (ny > -0.7) k *= 1 - 0.3 * Math.exp(-Math.max(0, f.top - y) / 0.22); }
    for (const w of WL) { if (w.door && w.door.to && !w.door.hidden) continue; const alongX = w.nz !== 0; if (nx * w.nx + nz * w.nz > 0.7) continue; const q = alongX ? px : pz, a = alongX ? w.x0 : w.z0, b = alongX ? w.x1 : w.z1, d = alongX ? Math.abs(pz - w.z0) : Math.abs(px - w.x0), e = Math.max(0, a - q, q - b); k *= 1 - 0.32 * Math.exp(-Math.hypot(d, e) / 0.2); }
    for (const b of B) { if (px > b[0] && px < b[2] && pz > b[1] && pz < b[3] && py < b[4]) continue; const ex = Math.max(b[0] - px, 0, px - b[2]), ez = Math.max(b[1] - pz, 0, pz - b[3]), ey = Math.max(0, py - b[4], b[5] - py), d = Math.hypot(ex, ey, ez); if (d < 0.6) k *= 1 - 0.4 * Math.exp(-d / 0.14); }
    const u = ny * 0.5 + 0.5; let r = (amb.lo[0] + (amb.hi[0] - amb.lo[0]) * u) * k, g = (amb.lo[1] + (amb.hi[1] - amb.lo[1]) * u) * k, b = (amb.lo[2] + (amb.hi[2] - amb.lo[2]) * u) * k;
    for (const l of lamps) { if (l.people) continue;   // (people: a lamp only for them)
      const dx = l.x - px, dy = l.y - py, dz = l.z - pz, d2 = dx * dx + dy * dy + dz * dz; if (d2 > (l.far || 7) ** 2) continue;
      const d = Math.sqrt(d2) || 1e-4, nl = (dx * nx + dy * ny + dz * nz) / d, wrapK = Math.max(0, (nl + 0.12) / 1.12); if (wrapK <= 0) continue;
      let a = l.power / (0.18 + d2) * wrapK * (1 - Math.min(1, d / (l.far || 7)) ** 4);
      if (l.down) { const c = dy / d; a *= Math.min(1, Math.max(0, (c - l.down) / 0.22)) * 0.94 + 0.06; }          // a shade over it: only a little gets past
      if (a < 0.0015) continue;
      const s = l.soft || 0.06; let v = 0; for (let i = 0; i < 3; i++) { const q = i * 2.094 + 0.4; if (!blocked(px, py, pz, l.x + Math.cos(q) * s, l.y, l.z + Math.sin(q) * s, l.free)) v++; } if (!v) continue;
      a *= v / 3; r += l.c[0] * a; g += l.c[1] * a; b += l.c[2] * a;
    }
    // what the lit floor and walls give back: a little of everything everywhere
    o[0] = r; o[1] = g; o[2] = b; return o;
  };
}

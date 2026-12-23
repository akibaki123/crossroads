// COPLANAR FACES (the cloth round, 20 Dec; his "this white thing is glitching", "this line is also flickering"): two surfaces at the same depth fight for
// the pixel, and which one wins changes with the camera's breathing: a flicker. Pure geometry (three.js objects in, a list out), so Node's check runs it
// on every version of every piece and every shell, and says where.
//
//   coplanarFaults(root, opts) -> [{ a, b, area, at: [x,y,z], n: [x,y,z], gap, kind }]  (room coordinates, `root`'s own frame)
//     a, b: 'mesh name / path' of the two surfaces; area: m2 of the overlap; gap: the distance between the planes (m); kind: 'same' | 'opposite' | 'glass'
//   opts: { tol (m, default 0.0004), minArea (m2, default 4e-5, 0.4 cm2), eyes: [Vector3 ...] (where a viewer's eye can be; a pair counts only when
//          an eye sees the overlap past every opaque surface), skip(mesh) -> true to leave a mesh out, only(a, b) -> true to test only that pair of meshes' groups }
//
// Why 0.4 mm: the depth buffer's step at 3 m is about 0.01 mm (near 0.05, 24 bits), so planes closer than a few steps are the fight; 0.4 mm leaves a
// margin for float rounding in the matrices. A decal laid 2 mm over a surface is not a fault.
import * as THREE from 'three';

const _m = new THREE.Matrix4();

// THE TRIANGLES (22 Dec, the code round: the same finder on flat arrays; it was half of the room's loading time and most of the check's). A soup is every
// triangle of every mesh under a piece in the room's own frame, one number after another:
//   P 9 a triangle (its corners), N 3 (its normal, sign made canonical), D (the plane's offset along N), B 6 (its box), key (its normal's bucket),
//   shows (bit 1: drawn toward +N, bit 2: toward -N), glass (see-through, no depth written), mesh (index into meshes), tri (its number in the geometry)
const Q = 500, SPAN = 1009, HALF = 504;                                   // normals within 1 / Q share a bucket (a normal near a bucket's edge looks next door too)
class Soup {
  constructor() { this.n = 0; this.meshes = []; this.grow(1024); }
  grow(cap) {
    const up = (A, k, T) => { const a = new T(cap * k); if (A) a.set(A); return a; };
    this.cap = cap; this.P = up(this.P, 9, Float64Array); this.N = up(this.N, 3, Float64Array); this.D = up(this.D, 1, Float64Array); this.B = up(this.B, 6, Float64Array);
    this.key = up(this.key, 1, Int32Array); this.shows = up(this.shows, 1, Uint8Array); this.glass = up(this.glass, 1, Uint8Array); this.mesh = up(this.mesh, 1, Int32Array); this.tri = up(this.tri, 1, Int32Array);
  }
}
let _xf = new Float64Array(3 * 4096);
// one triangle's row i from its nine numbers (false: a sliver with no area)
function put(S, i, ax, ay, az, bx, by, bz, cx, cy, cz, side, flip, least = 1e-9) {
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
  let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (len < least) return false;
  nx /= len; ny /= len; nz /= len;
  const lead = Math.abs(nx) > 1e-6 ? nx : Math.abs(ny) > 1e-6 ? ny : nz; let sgn = 1;
  if (lead < 0) { sgn = -1; nx = -nx; ny = -ny; nz = -nz; }
  // the side(s) it draws from, in canonical terms (a mirrored matrix flips the winding: three flips the front face with it)
  const P = S.P, p = i * 9, B = S.B, b = i * 6;
  S.shows[i] = side === 3 ? 3 : (side === 2) === (sgn * flip > 0) ? 2 : 1;
  P[p] = ax; P[p + 1] = ay; P[p + 2] = az; P[p + 3] = bx; P[p + 4] = by; P[p + 5] = bz; P[p + 6] = cx; P[p + 7] = cy; P[p + 8] = cz;
  S.N[i * 3] = nx; S.N[i * 3 + 1] = ny; S.N[i * 3 + 2] = nz; S.D[i] = nx * ax + ny * ay + nz * az;
  B[b] = Math.min(ax, bx, cx); B[b + 1] = Math.min(ay, by, cy); B[b + 2] = Math.min(az, bz, cz); B[b + 3] = Math.max(ax, bx, cx); B[b + 4] = Math.max(ay, by, cy); B[b + 5] = Math.max(az, bz, cz);
  S.key[i] = ((Math.round(nx * Q) + HALF) * SPAN + Math.round(ny * Q) + HALF) * SPAN + Math.round(nz * Q) + HALF;
  return true;
}
// is this mesh one whose surfaces can fight for a pixel (null: no), and how it draws
function meshRow(o, root, opts) {
  if (!o.isMesh || o.isSprite || !o.geometry || !o.geometry.attributes.position || o.visible === false) return null;
  for (let q = o; q && q !== root.parent; q = q.parent) if (q.visible === false) return null;
  if (opts.skip && opts.skip(o)) return null;
  const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat || mat.visible === false) return null;
  if (mat.polygonOffset || mat.depthTest === false) return null;             // laid over on purpose (a polygon offset): not a fight
  const glass = !!(mat.transparent && mat.depthWrite === false) || (mat.transparent && mat.opacity < 0.9) || mat.alphaTest > 0;
  return { o, geo: o.geometry, glass: glass ? 1 : 0, side: mat.side === THREE.DoubleSide ? 3 : mat.side === THREE.BackSide ? 2 : 1, toRoot: null, name: '' };
}
// every triangle of every mesh under `root`, in `frame`'s own frame
function gather(root, frame, opts = {}) {
  frame.updateMatrixWorld(true); root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(frame.matrixWorld).invert(), S = new Soup();
  const least = Math.max(1e-9, 2 * (opts.minArea ?? 1e-5));                   // (a triangle smaller than the smallest overlap that counts can't be half of one: half the triangles of a turned leg or a tassel)
  root.traverse((o) => {
    const M = meshRow(o, root, opts); if (!M) return;
    M.toRoot = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); M.frame = frame; const mi = S.meshes.push(M) - 1;
    const pos = M.geo.attributes.position, idx = M.geo.index, cnt = idx ? idx.count : pos.count, vn = pos.count;
    transformed(pos, M.toRoot);
    if (S.n + cnt / 3 > S.cap) S.grow(Math.max(S.cap * 2, Math.ceil(S.n + cnt / 3)));
    const X = _xf, flip = M.toRoot.determinant() < 0 ? -1 : 1, I = idx ? idx.array : null;
    for (let i = 0; i + 2 < cnt; i += 3) {
      const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3;
      if (put(S, S.n, X[a], X[a + 1], X[a + 2], X[b], X[b + 1], X[b + 2], X[c], X[c + 1], X[c + 2], M.side, flip, least)) { const n = S.n++; S.glass[n] = M.glass; S.mesh[n] = mi; S.tri[n] = i / 3; }
    }
  });
  return S;
}
function transformed(pos, m) {                                               // every corner through the matrix, once
  const n = pos.count, e = m.elements; if (_xf.length < n * 3) _xf = new Float64Array(n * 3);
  const A = pos.isInterleavedBufferAttribute || pos.normalized ? null : pos.array, w = pos.itemSize;
  for (let i = 0; i < n; i++) { const x = A ? A[i * w] : pos.getX(i), y = A ? A[i * w + 1] : pos.getY(i), z = A ? A[i * w + 2] : pos.getZ(i); _xf[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; _xf[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; _xf[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
}
// the shell and the unit are asked for by every piece that stands against them: their soup is kept until something of them moves (dropSoups() lets go)
let KEPT = new WeakMap();
export function dropSoups() { KEPT = new WeakMap(); _xf = new Float64Array(3 * 4096); }
function kept(root, frame, opts) {
  if (opts.skip) return gather(root, frame, opts);
  const now = []; const inv = new THREE.Matrix4().copy(frame.matrixWorld).invert();
  root.traverse((o) => { const M = meshRow(o, root, opts); if (!M) return; _m.multiplyMatrices(inv, o.matrixWorld); const p = M.geo.attributes.position; now.push(o, M.geo, p, p.version, M.geo.index, M.glass, M.side, ..._m.elements); });
  const k = KEPT.get(root); if (k && k.stamp.length === now.length && k.stamp.every((x, i) => x === now[i])) return k.S;
  const S = gather(root, frame, opts); KEPT.set(root, { stamp: now, S }); return S;
}

const nameOf = (M) => M.name || (M.name = pathOf(M.o, M.frame));
function pathOf(o, root) { const names = []; for (let q = o; q && q !== root; q = q.parent) names.push(q.name || (q.isMesh ? 'mesh' : 'node')); return names.reverse().join('/'); }

// the area where triangle i of A and j of B overlap in their plane (Sutherland-Hodgman in the plane's two main axes), and its middle in _at; 0: none
const _at = [0, 0, 0]; let _s = new Float64Array(32), _t = new Float64Array(32); const _k = new Float64Array(6);
function overlap(A, i, B, j) {
  const N = A.N, n0 = N[i * 3], n1 = N[i * 3 + 1], n2 = N[i * 3 + 2], a0 = Math.abs(n0), a1 = Math.abs(n1), a2 = Math.abs(n2);
  const ax = a0 >= a1 && a0 >= a2 ? 0 : a1 >= a2 ? 1 : 2, u = (ax + 1) % 3, v = (ax + 2) % 3, P = A.P, R = B.P, p = i * 9, r = j * 9;
  const cw = (X, q) => (X[q + 3 + u] - X[q + u]) * (X[q + 6 + v] - X[q + v]) - (X[q + 6 + u] - X[q + u]) * (X[q + 3 + v] - X[q + v]) < 0;
  const f1 = cw(P, p) ? [6, 3, 0] : [0, 3, 6], f2 = cw(R, r) ? [6, 3, 0] : [0, 3, 6]; let m = 3;
  for (let k = 0; k < 3; k++) { _s[k * 2] = P[p + f1[k] + u]; _s[k * 2 + 1] = P[p + f1[k] + v]; _k[k * 2] = R[r + f2[k] + u]; _k[k * 2 + 1] = R[r + f2[k] + v]; }
  for (let k = 0; k < 3 && m; k++) {
    const x0 = _k[k * 2], y0 = _k[k * 2 + 1], q = (k + 1) % 3, dx = _k[q * 2] - x0, dy = _k[q * 2 + 1] - y0; let o = 0;
    for (let e = 0; e < m; e++) {
      const f = e + 1 === m ? 0 : e + 1, px = _s[e * 2], py = _s[e * 2 + 1], qx = _s[f * 2], qy = _s[f * 2 + 1];
      const pi = dx * (py - y0) - dy * (px - x0) >= -1e-12, qi = dx * (qy - y0) - dy * (qx - x0) >= -1e-12;
      if (pi) { _t[o++] = px; _t[o++] = py; }
      if (pi !== qi) { const ex = qx - px, ey = qy - py, den = ex * dy - ey * dx; if (Math.abs(den) > 1e-18) { const w = ((x0 - px) * dy - (y0 - py) * dx) / den; _t[o++] = px + ex * w; _t[o++] = py + ey * w; } }
    }
    m = o >> 1; const sw = _s; _s = _t; _t = sw;
  }
  if (m < 3) return 0;
  let ar = 0, cx = 0, cy = 0; for (let e = 0; e < m; e++) { const f = e + 1 === m ? 0 : e + 1; ar += _s[e * 2] * _s[f * 2 + 1] - _s[f * 2] * _s[e * 2 + 1]; cx += _s[e * 2]; cy += _s[e * 2 + 1]; }
  cx /= m; cy /= m; _at[u] = cx; _at[v] = cy; _at[ax] = (A.D[i] - N[i * 3 + u] * cx - N[i * 3 + v] * cy) / N[i * 3 + ax];
  return Math.abs(ar / 2);
}

// a soup's triangles by the bucket of their normal, each bucket in the order of their planes
function buckets(S) {
  if (S.idx) return S.idx; const M = new Map(), D = S.D;
  for (let i = 0; i < S.n; i++) { const b = M.get(S.key[i]); if (b) b.push(i); else M.set(S.key[i], [i]); }
  for (const b of M.values()) if (b.length > 1) b.sort((p, q) => D[p] - D[q] || p - q);
  return (S.idx = M);
}
// the buckets next door a normal near an edge looks into too (as steps of the key); how many, 0 for most
const _near = new Int32Array(8);
function nearby(S, i) {
  let n = 1; _near[0] = 0;
  for (let k = 0; k < 3; k++) { const x = S.N[i * 3 + k] * Q, f = x - Math.round(x), step = f > 0.3 ? 1 : f < -0.3 ? -1 : 0; if (!step) continue; const d = step * (k === 0 ? SPAN * SPAN : k === 1 ? SPAN : 1); for (let q = 0, m = n; q < m; q++) _near[n++] = _near[q] + d; }
  return n;
}
const isNear = (S, i, d) => { const n = nearby(S, i); for (let q = 1; q < n; q++) if (_near[q] === d) return true; return false; };

// every pair of triangles, one of A and one of B, that lie in one plane (within tol), are drawn toward the same side and overlap by minArea: on(i, j, area),
// the middle in _at. same: A and B are one soup, every pair once. only: just these triangles of A (a list)
function findPairs(A, B, same, tol, minArea, on, only = null) {
  const M = buckets(B), far = tol * 4, NA = A.N, NB = B.N, BA = A.B, BB = B.B, step = new Int32Array(8), marked = only && same ? new Uint8Array(A.n) : null;
  if (marked) for (const i of only) marked[i] = 1;
  const scan = (S1, i, S2, b, rev, d) => {                                   // triangle i of S1 against the bucket b of S2
    const D = S2.D, lo0 = S1.D[i] - tol, hi0 = S1.D[i] + tol; let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (D[b[m]] < lo0) lo = m + 1; else hi = m; }
    for (let q = lo; q < b.length && D[b[q]] <= hi0; q++) {
      const j = b[q]; if (same) { if (j === i) continue; if (marked ? marked[j] && j < i && (d === 0 || isNear(S2, j, -d)) : j < i && (d === 0 || isNear(S2, j, -d))) continue; }
      if (rev && isNear(S2, j, -d)) continue;                                // (the first sweep had it)
      const ia = rev ? j : i, ib = rev ? i : j, x = ia * 6, y = ib * 6;
      if (!(A.shows[ia] & B.shows[ib])) continue;                             // never seen from the same side: no fight (a box's back against another's front)
      if (BA[x] > BB[y + 3] + far || BB[y] > BA[x + 3] + far || BA[x + 1] > BB[y + 4] + far || BB[y + 1] > BA[x + 4] + far || BA[x + 2] > BB[y + 5] + far || BB[y + 2] > BA[x + 5] + far) continue;
      if (Math.abs(NA[ia * 3] * NB[ib * 3] + NA[ia * 3 + 1] * NB[ib * 3 + 1] + NA[ia * 3 + 2] * NB[ib * 3 + 2]) < 0.99999) continue;
      const ar = overlap(A, ia, B, ib); if (ar < minArea || ar === 0) continue;
      on(ia, ib, ar);
    }
  };
  const sweep = (S1, S2, map, rev, list) => {
    const n = list ? list.length : S1.n;
    for (let q = 0; q < n; q++) {
      const i = list ? list[q] : q, c = nearby(S1, i); for (let k = 0; k < c; k++) step[k] = _near[k];
      for (let k = rev ? 1 : 0; k < c; k++) { const b = map.get(S1.key[i] + step[k]); if (b) scan(S1, i, S2, b, rev, step[k]); }
    }
  };
  sweep(A, B, M, false, only);
  if (!same && !only) sweep(B, A, buckets(A), true, null);                    // (a normal near an edge on B's side looks next door into A)
}

export function coplanarFaults(root, opts = {}) {
  const tol = opts.tol ?? 0.0004, minArea = opts.minArea ?? 2e-4, S = gather(root, opts.frame || root, opts), groups = new Map();
  const row = (i) => ({ o: S.meshes[S.mesh[i]].o, shows: S.shows[i], tri: S.tri[i] });
  findPairs(S, S, true, tol, minArea, (i, j, area) => {
    const at = _at.slice(), n = [S.N[i * 3], S.N[i * 3 + 1], S.N[i * 3 + 2]], a = nameOf(S.meshes[S.mesh[i]]), b = nameOf(S.meshes[S.mesh[j]]);
    const key = a + ' | ' + b + ' | ' + n.map((x) => x.toFixed(2)).join(',') + ' | ' + S.D[i].toFixed(3) + ' | ' + at.map((x) => Math.floor(x / 0.1)).join(',');
    let g = groups.get(key);
    if (!g) groups.set(key, g = { a, b, area: 0, at, n: n.map((x) => +x.toFixed(3)), gap: Math.abs(S.D[i] - S.D[j]), kind: S.glass[i] || S.glass[j] ? 'glass' : S.shows[i] === S.shows[j] ? 'same' : 'opposite', best: area, ta: row(i), tb: row(j), samples: [] });
    g.area += area; if (area > g.best) { g.best = area; g.at = at; g.ta = row(i); g.tb = row(j); }
    if (g.samples.length < 4) g.samples.push({ at, ta: row(i), tb: row(j) });
  });
  const faults = [...groups.values()];
  return opts.eyes ? filterVisible(faults, root, opts.eyes) : faults;
}

// a pair counts only when some eye sees the overlap, past every opaque surface (hidden faces between two stacked boxes are no flicker)
function filterVisible(faults, root, eyes) {
  if (!faults.length) return faults;
  const occl = []; root.traverse((o) => { if (o.isMesh && o.visible !== false && o.material) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!(m.transparent && m.opacity < 0.9) && !m.transparent && !(m.visible === false)) occl.push(o); } });
  root.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(); rc.firstHitOnly = true; const out = [];
  const w2r = new THREE.Matrix4().copy(root.matrixWorld);
  for (const f of faults) {
    const n = new THREE.Vector3(...f.n).transformDirection(w2r);
    let vis = 0, tested = 0, seen = null;
    for (const smp of f.samples.length ? f.samples : [{ at: f.at, ta: f.ta, tb: f.tb }]) {
      const q = new THREE.Vector3(...smp.at).applyMatrix4(w2r); tested++;
      let ok = false;
      for (const side of [1, -1]) {
        if (!(smp.ta.shows & (side > 0 ? 1 : 2)) || !(smp.tb.shows & (side > 0 ? 1 : 2))) continue;
        for (const e of eyes) {
          const E = e.clone().applyMatrix4(w2r), to = E.clone().sub(q), dist = to.length(); if (to.dot(n) * side <= 1e-4) continue;
          to.normalize(); rc.set(q.clone().addScaledVector(to, 0.0015), to); rc.far = dist - 0.0015;
          if (!rc.intersectObjects(occl, false).length) { ok = true; if (!seen) seen = { eye: e.toArray().map((x) => +x.toFixed(2)), side }; break; }
        }
        if (ok) break;
      }
      if (ok) vis++;
    }
    f.visible = vis / tested;
    if (seen) { out.push({ ...f, seen }); }
  }
  return out;
}


// ---------------------------------------------------------------------------------------------------------------------------------------------------
// THE FIX: lift the later of two coplanar surfaces a hair (1.2 mm, 120 depth steps at 3 m) toward the viewer, so one is always in front. Run once on every
// piece the room builds (place-soba.js `mount`), on the piece against itself and against what it stands on or hangs from (the shell, the unit): the three
// builders' versions author boxes that share a face (a mirrored panel laid on a back plate, a reveal box flush with the wallpaper); this puts a layer between them
// without redrawing any of them. The later one in the mesh's own order is the layer on top, a glass pane is always above what it covers, and a piece is
// above the shell it stands against.
export const LIFT = 0.0012;
export function separateCoplanar(root, piece, against = [], opts = {}) {
  let total = 0, authored = 0, moved = null;
  const center = new THREE.Vector3(0, 1.3, 0), minArea = opts.minArea ?? 1e-5, S = gather(piece, root, opts), others = against.map((q) => kept(q, root, opts));
  for (let pass = 0; pass < 8; pass++) {
    const lifts = new Map(); let pairs = 0;
    const lift = (i) => lifts.set(i, (lifts.get(i) || 0) + 1);
    // a piece rises over what it stands on; of two surfaces of one piece the later one, a glass pane over what it covers. (After the first pass only what
    // was lifted can lie on something new: every other pair was looked at.)
    findPairs(S, S, true, 0.0004, minArea, (i, j) => { pairs++; lift(S.glass[i] !== S.glass[j] ? (S.glass[i] ? i : j) : Math.max(i, j)); }, moved);
    for (const q of others) findPairs(S, q, false, 0.0004, minArea, (i) => { pairs++; lift(i); }, moved);
    if (!pairs) break;
    moved = applyLifts(S, lifts, center, LIFT * (1 + 0.43 * pass) * (pass % 2 ? 0.8 : 1));   // (a lift that lands on a third surface 1 to 1.4 mm away is lifted again by another amount)
    total += lifts.size; if (pass === 0) authored = pairs;
  }
  return { lifted: total, faults: authored };
}

// moves the lifted triangles in their geometries and in the soup; returns the rows that moved (a geometry two meshes share moves in both)
function applyLifts(S, lifts, center, lift) {
  const byGeo = new Map(), R = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [i, k] of lifts) {
    // a triangle's lift in the mesh's own space: the room's step (n * side * lift * k), turned back by the mesh's matrix (its linear part)
    const M = S.meshes[S.mesh[i]]; let side = S.shows[i] === 1 ? 1 : S.shows[i] === 2 ? -1 : 0;
    p.fromArray(S.P, i * 9); n.fromArray(S.N, i * 3); if (!side) side = p.sub(center).dot(n) <= 0 ? 1 : -1;
    v.copy(n).multiplyScalar(side * lift * k).applyMatrix4(R.copy(M.toRoot).setPosition(0, 0, 0).invert());
    let w = byGeo.get(M.geo); if (!w) byGeo.set(M.geo, w = new Map()); w.set(S.tri[i], [v.x, v.y, v.z]);
  }
  for (const [geo, want] of byGeo) {
    const idx = geo.index;
    if (idx) {   // an indexed triangle shares its corners: give each lifted one corners of its own first
      const cnt0 = geo.attributes.position.count, add = want.size * 3, I = cnt0 + add > 65535 ? new Uint32Array(idx.array) : new (idx.array.constructor)(idx.array), from = new Int32Array(add); let q = 0;
      for (const tri of want.keys()) for (let c = 0; c < 3; c++) { from[q] = I[tri * 3 + c]; I[tri * 3 + c] = cnt0 + q++; }
      for (const a of Object.keys(geo.attributes)) { const at = geo.attributes[a], sz = at.itemSize, old = at.array, arr = new old.constructor(old.length + add * sz); arr.set(old); for (let k = 0; k < add; k++) for (let c = 0; c < sz; c++) arr[old.length + k * sz + c] = old[from[k] * sz + c]; geo.setAttribute(a, new THREE.BufferAttribute(arr, sz, at.normalized)); }
      geo.setIndex(new THREE.BufferAttribute(I, 1));
    }
    const P = geo.attributes.position, I = geo.index;
    for (const [tri, d] of want) for (let c = 0; c < 3; c++) { const vi = I ? I.getX(tri * 3 + c) : tri * 3 + c; P.setXYZ(vi, P.getX(vi) + d[0], P.getY(vi) + d[1], P.getZ(vi) + d[2]); }
    P.needsUpdate = true; geo.boundingBox = null; geo.boundingSphere = null;
  }
  const moved = []; S.idx = null;
  for (let i = 0; i < S.n; i++) {
    const M = S.meshes[S.mesh[i]], w = byGeo.get(M.geo); if (!w || !w.has(S.tri[i])) continue;
    const P = M.geo.attributes.position, I = M.geo.index, c = [0, 1, 2].map((k) => { const vi = I ? I.getX(S.tri[i] * 3 + k) : S.tri[i] * 3 + k; return new THREE.Vector3(P.getX(vi), P.getY(vi), P.getZ(vi)).applyMatrix4(M.toRoot); });
    if (put(S, i, c[0].x, c[0].y, c[0].z, c[1].x, c[1].y, c[1].z, c[2].x, c[2].y, c[2].z, M.side, M.toRoot.determinant() < 0 ? -1 : 1)) moved.push(i);
  }
  return moved;
}

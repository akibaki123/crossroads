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

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4();

// every triangle of every mesh under `root`, in root's frame: { p: Float64Array(9), n: [x,y,z] (canonical sign), sgn (+1 when the real normal is the canonical one),
//   d (plane offset along n), mesh, shows: bit 1 = visible from the +n side, bit 2 = from the -n side, glass: transparent without depth write }
export function worldTris(root, opts = {}) {
  const frame = opts.frame || root; frame.updateMatrixWorld(true); root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(frame.matrixWorld).invert(), out = []; let seq = opts.seq0 || 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.visible === false) return;
    let vis = true; for (let q = o; q && q !== root.parent; q = q.parent) if (q.visible === false) vis = false; if (!vis) return;
    if (opts.skip && opts.skip(o)) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat || mat.visible === false) return;
    if (mat.polygonOffset || mat.depthTest === false) return;             // laid over on purpose (a polygon offset): not a fight
    if (o.isSprite || o.isPoints || o.isLine) return;
    const glass = !!(mat.transparent && mat.depthWrite === false) || (mat.transparent && mat.opacity < 0.9) || mat.alphaTest > 0;
    const dbl = mat.side === THREE.DoubleSide, back = mat.side === THREE.BackSide;
    _m.multiplyMatrices(inv, o.matrixWorld);
    const pos = o.geometry.attributes.position, idx = o.geometry.index, cnt = idx ? idx.count : pos.count;
    const name = pathOf(o, frame), toRoot = _m.clone();
    for (let i = 0; i + 2 < cnt; i += 3) {
      const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
      _a.fromBufferAttribute(pos, ia).applyMatrix4(_m); _b.fromBufferAttribute(pos, ib).applyMatrix4(_m); _c.fromBufferAttribute(pos, ic).applyMatrix4(_m);
      const e1x = _b.x - _a.x, e1y = _b.y - _a.y, e1z = _b.z - _a.z, e2x = _c.x - _a.x, e2y = _c.y - _a.y, e2z = _c.z - _a.z;
      let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) continue;                                            // a sliver with no area
      nx /= len; ny /= len; nz /= len;
      // (a mirrored matrix flips the winding: three flips the front face with it, so the real front normal is -n)
      let fs = _m.determinant() < 0 ? -1 : 1;
      let sgn = 1; const ax = Math.abs(nx) > 1e-6 ? nx : Math.abs(ny) > 1e-6 ? ny : nz;
      if (ax < 0) { sgn = -1; nx = -nx; ny = -ny; nz = -nz; }
      // the side(s) this triangle draws from, in canonical terms
      let shows = dbl ? 3 : back ? (sgn * fs > 0 ? 2 : 1) : (sgn * fs > 0 ? 1 : 2);
      out.push({ p: Float64Array.of(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z), n: [nx, ny, nz], d: nx * _a.x + ny * _a.y + nz * _a.z, shows, glass, mesh: name, o, area: len / 2, geo: o.geometry, tri: i / 3, seq: seq++, toRoot });
    }
  });
  return out;
}
function pathOf(o, root) { const names = []; for (let q = o; q && q !== root; q = q.parent) names.push(q.name || (q.isMesh ? 'mesh' : 'node')); return names.reverse().join('/'); }

const KEY = (n) => Math.round(n[0] * 500) + ',' + Math.round(n[1] * 500) + ',' + Math.round(n[2] * 500);   // normals within 0.002 share a bucket (their neighbours are looked at too)

// the polygon where two coplanar triangles overlap (Sutherland-Hodgman in the plane's two main axes); returns the polygon's area and centroid
function overlap(A, B, n) {
  const ax = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2, u = (ax + 1) % 3, v = (ax + 2) % 3;
  const P = (T) => [[T.p[u], T.p[v]], [T.p[3 + u], T.p[3 + v]], [T.p[6 + u], T.p[6 + v]]];
  let sub = P(A); const clip = P(B);
  const area = (q) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  if (area(clip) < 0) clip.reverse(); if (area(sub) < 0) sub.reverse();
  for (let i = 0; i < 3 && sub.length; i++) {
    const a = clip[i], b = clip[(i + 1) % 3], inside = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-12;
    const next = [];
    for (let j = 0; j < sub.length; j++) {
      const p = sub[j], q = sub[(j + 1) % sub.length], pi = inside(p), qi = inside(q);
      if (pi) next.push(p);
      if (pi !== qi) { const d1x = q[0] - p[0], d1y = q[1] - p[1], d2x = b[0] - a[0], d2y = b[1] - a[1], den = d1x * d2y - d1y * d2x; if (Math.abs(den) > 1e-18) { const t = ((a[0] - p[0]) * d2y - (a[1] - p[1]) * d2x) / den; next.push([p[0] + d1x * t, p[1] + d1y * t]); } }
    }
    sub = next;
  }
  if (sub.length < 3) return null;
  const ar = Math.abs(area(sub)); let cx = 0, cy = 0; for (const p of sub) { cx += p[0]; cy += p[1]; } cx /= sub.length; cy /= sub.length;
  // back into 3D on the plane of A
  const pt = [0, 0, 0]; pt[u] = cx; pt[v] = cy; pt[ax] = (A.d - n[u] * cx - n[v] * cy) / n[ax];
  return { area: ar, at: pt };
}

export function coplanarFaults(root, opts = {}) {
  const tol = opts.tol ?? 0.0004, minArea = opts.minArea ?? 2e-4;
  const tris = opts.tris || worldTris(root, opts);
  const faults = findIn(tris, tris, true, tol, minArea);
  return opts.eyes ? filterVisible(faults, root, opts.eyes, opts) : faults;
}
// two lists (the same list = every pair once); only() narrows to one pair of mesh names
export function findBetween(trisA, trisB, root, opts = {}) {
  const tol = opts.tol ?? 0.0004, minArea = opts.minArea ?? 2e-4;
  const faults = findIn(trisA, trisB, false, tol, minArea);
  return opts.eyes ? filterVisible(faults, root, opts.eyes, opts) : faults;
}

function findIn(listA, listB, same, tol, minArea) {
  const groups = new Map();
  for (const { A, B, ov } of findPairs(listA, listB, same, tol, minArea)) {
    const key = A.mesh + ' | ' + B.mesh + ' | ' + A.n.map((x) => x.toFixed(2)).join(',') + ' | ' + (A.d).toFixed(3) + ' | ' + ov.at.map((x) => Math.floor(x / 0.1)).join(',');
    let g = groups.get(key);
    if (!g) groups.set(key, g = { a: A.mesh, b: B.mesh, area: 0, at: ov.at, n: A.n.map((x) => +x.toFixed(3)), gap: Math.abs(A.d - B.d), kind: A.glass || B.glass ? 'glass' : (A.shows & B.shows) === 3 || (A.shows === B.shows) ? 'same' : 'opposite', best: ov.area, ta: A, tb: B, samples: [] });
    g.area += ov.area; if (ov.area > g.best) { g.best = ov.area; g.at = ov.at; g.ta = A; g.tb = B; }
    if (g.samples.length < 4) g.samples.push({ at: ov.at, ta: A, tb: B });
  }
  return [...groups.values()];
}
function findPairs(listA, listB, same, tol, minArea) {
  const out = [];
  const buckets = new Map();
  for (const t of listB) { const k = KEY(t.n); let b = buckets.get(k); if (!b) buckets.set(k, b = []); b.push(t); }
  for (const b of buckets.values()) b.sort((p, q) => p.d - q.d);
  const idOf = new Map(); let nid = 0; const id = (t) => { let i = idOf.get(t); if (i == null) idOf.set(t, i = nid++); return i; };
  for (const A of listA) {
    const k0 = A.n.map((x) => Math.round(x * 500)), edge = A.n.some((x) => Math.abs(x * 500 - Math.round(x * 500)) > 0.3);
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      if ((dx || dy || dz) && !edge) continue;                                                   // neighbours only when the normal sits near a bucket edge
      const b = buckets.get((k0[0] + dx) + ',' + (k0[1] + dy) + ',' + (k0[2] + dz)); if (!b) continue;
      let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m].d < A.d - tol) lo = m + 1; else hi = m; }
      for (let i = lo; i < b.length && b[i].d <= A.d + tol; i++) {
        const B = b[i]; if (B === A) continue; if (same && id(B) <= id(A)) continue;
        if (Math.abs(A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2]) < 0.99999) continue;
        if (!(A.shows & B.shows)) continue;                                                      // never seen from the same side: no fight (a box's back against another's front)
        const ov = overlap(A, B, A.n); if (!ov || ov.area < minArea) continue;
        out.push({ A, B, ov });
      }
    }
  }
  return out;
}
function sameShared() { return false; }

// a pair counts only when some eye sees the overlap, past every opaque surface (hidden faces between two stacked boxes are no flicker)
function filterVisible(faults, root, eyes, opts) {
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
  let total = 0, authored = 0;
  const center = new THREE.Vector3(0, 1.3, 0), minArea = opts.minArea ?? 1e-5;
  for (let pass = 0; pass < 8; pass++) {
    const mine = worldTrisOf(root, piece, opts), lifts = new Map(), pairs = [];
    for (const f of findPairs(mine, mine, true, 0.0004, minArea)) pairs.push([f.A, f.B, false]);
    for (const q of against) { const Q = worldTrisOf(root, q, opts); for (const f of findPairs(mine, Q, false, 0.0004, minArea)) pairs.push([f.A, f.B, true]); }
    if (!pairs.length) break;
    for (const [A, B, cross] of pairs) {
      let mover = A;                                       // a piece rises over what it stands on; of two surfaces of one piece the later one, a glass pane over what it covers
      if (!cross) { if (A.glass !== B.glass) mover = A.glass ? A : B; else if (A.seq < B.seq) mover = B; }
      lifts.set(mover, (lifts.get(mover) || 0) + 1);
    }
    applyLifts(lifts, center, LIFT * (1 + 0.43 * pass) * (pass % 2 ? 0.8 : 1));   // (a lift that lands on a third surface 1 to 1.4 mm away is lifted again by another amount)
    total += lifts.size; if (pass === 0) authored = pairs.length;
  }
  return { lifted: total, faults: authored };
}
function worldTrisOf(root, piece, opts) { return worldTris(piece, { ...opts, frame: root, skip: opts.skip }); }

function applyLifts(lifts, center, lift) {
  const byGeo = new Map();
  for (const [t, k] of lifts) { let m = byGeo.get(t.geo); if (!m) byGeo.set(t.geo, m = []); m.push([t, k]); }
  const R = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const [geo, list] of byGeo) {
    // a triangle's lift in the mesh's own space: the world step (n * side * lift * k), turned back by the mesh's matrix (its linear part)
    const pos = geo.attributes.position; let idx = geo.index;
    const extra = []; const attrs = Object.keys(geo.attributes);
    const want = new Map();
    for (const [t, k] of list) {
      let side = t.shows === 1 ? 1 : t.shows === 2 ? -1 : 0;
      const p = new THREE.Vector3(t.p[0], t.p[1], t.p[2]), n = new THREE.Vector3(...t.n);
      if (!side) side = n.dot(center.clone().sub(p)) >= 0 ? 1 : -1;
      R.copy(t.toRoot).setPosition(0, 0, 0).invert();
      v.copy(n).multiplyScalar(side * lift * k).applyMatrix4(R);
      want.set(t.tri, [v.x, v.y, v.z]);
    }
    if (idx) {
      // an indexed triangle shares its corners: give each lifted one corners of its own first
      const nIdx = Array.from(idx.array), cnt0 = pos.count; let add = 0;
      const arrays = attrs.map((a) => ({ a, at: geo.attributes[a], data: Array.from(geo.attributes[a].array) }));
      for (const tri of want.keys()) for (let c = 0; c < 3; c++) { const src = nIdx[tri * 3 + c]; for (const A of arrays) { const sz = A.at.itemSize; for (let q = 0; q < sz; q++) A.data.push(A.data[src * sz + q]); } nIdx[tri * 3 + c] = cnt0 + add++; }
      for (const A of arrays) { const ctor = A.at.array.constructor; geo.setAttribute(A.a, new THREE.BufferAttribute(new ctor(A.data), A.at.itemSize, A.at.normalized)); }
      geo.setIndex(nIdx);
    }
    const P2 = geo.attributes.position, I2 = geo.index;
    for (const [tri, d] of want) for (let c = 0; c < 3; c++) { const vi = I2 ? I2.getX(tri * 3 + c) : tri * 3 + c; P2.setXYZ(vi, P2.getX(vi) + d[0], P2.getY(vi) + d[1], P2.getZ(vi) + d[2]); }
    P2.needsUpdate = true; geo.boundingBox = null; geo.boundingSphere = null;
  }
}

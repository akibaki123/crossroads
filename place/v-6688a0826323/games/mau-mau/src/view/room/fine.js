// THE ROOM'S JOINERY (the looks round, 22 Dec): what turns a pile of blocks into furniture. A piece in his room (his pick, or a free thing) is built
// with FineMesher in place of the plain Mesher (loader.js): the same calls and the same outer sizes, but
//   box     has its edges eased: a thin rounded strip that catches the lamp (the same 24 corners, 44 triangles)
//   cyl, sphere, rod, torus   are rounder
//   wood    (a brown of a wooden piece, or `mat: 'wood'`) carries grain that runs along the board: a second set of texture coordinates in metres, which
//           finish() turns into the piece's own when it puts the shared grain picture on it
//   brass, nickel, chrome      (the builders' own colours of them) are metal: they mirror the room (mats.js aMat)
// The versions he didn't pick are still built with the plain one (kit.js), as they were.
// On KVALITET NIZAK (mats.js Q.low when a piece is built) all of it is coarser; place-soba.js builds the pieces again when he crosses into it or out.
// Also here, for the pieces modelled in this round: panel() (a raised field), puff() (upholstery with a button grid), loft() (a surface from a function),
// bookRow(), and the shared pictures (each made once).
import * as THREE from 'three';
import { Mesher, canvasTex, markShared, rng } from '../gfx.js';
import { kind, Q } from '../mats.js';

const PI = Math.PI, TAU = PI * 2;

// ------------------------------------------------------------------------------------------------ the eased box
// 24 corners as a box has (three at each corner, one for each face), each pulled in by the bevel b on its face; the strips between two faces share their
// corners, so the light runs round the edge as on a sanded one
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
export function easedBox(w, h, d, b = 0.006) {
  const H = [w / 2, h / 2, d / 2]; b = Math.min(b, H[0] * 0.45, H[1] * 0.45, H[2] * 0.45);
  const pos = [], nor = [], idx = [], id = (sx, sy, sz, ax) => (((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + ax);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let ax = 0; ax < 3; ax++) {
    const s = [sx, sy, sz], p = [0, 1, 2].map((k) => s[k] * (H[k] - (k === ax ? 0 : b))), n = [0, 0, 0]; n[ax] = s[ax]; pos.push(...p); nor.push(...n);
  }
  const V = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const tri = (a, c, e) => { const A = V(a), C = V(c), E = V(e), u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], v = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * (A[0] + C[0] + E[0]) + n[1] * (A[1] + C[1] + E[1]) + n[2] * (A[2] + C[2] + E[2]) >= 0) idx.push(a, c, e); else idx.push(a, e, c); };
  const quad = (a, c, e, f) => { tri(a, c, e); tri(a, e, f); };
  for (const [ax, s] of FACES) { const u = (ax + 1) % 3, v = (ax + 2) % 3, at = (a, c) => { const q = [0, 0, 0]; q[ax] = s; q[u] = a; q[v] = c; return id(...q, ax); }; quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)); }
  for (let e = 0; e < 3; e++) { const u = (e + 1) % 3, v = (e + 2) % 3; for (const a of [-1, 1]) for (const c of [-1, 1]) { const at = (t, ax) => { const q = [0, 0, 0]; q[e] = t; q[u] = a; q[v] = c; return id(...q, ax); }; quad(at(-1, u), at(1, u), at(1, v), at(-1, v)); } }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(id(sx, sy, sz, 0), id(sx, sy, sz, 1), id(sx, sy, sz, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(48), 2)); g.setIndex(idx); return g;
}

// ------------------------------------------------------------------------------------------------ what a colour is made of
const BRASS = new Set([0xc9a24a, 0xe6c66a, 0x8a6a28, 0xd8a838, 0xc99a3c, 0x8d6a22, 0xd8b048, 0xb7893a, 0xd9ab4a, 0xe6bb5a, 0xe3b95a, 0xd8b04a, 0xf0c860]);
const NICKEL = new Set([0xc6cace, 0xc8c8d0, 0xcfcac0, 0xd0d0d0, 0xc0c0c8, 0xc8c8cc, 0xd8d8e0, 0xbab8c0, 0x8a8a92]);
const _c = new THREE.Color(), _h = { h: 0, s: 0, l: 0 };
const hexOf = (c) => (c && c.isColor ? c.getHex() : c);
const BROWN = new Map();
function isWood(hex) { // a brown: orange to yellow of hue, neither pale nor grey nor burning
  if (BROWN.has(hex)) return BROWN.get(hex);
  _c.set(hex).getHSL(_h, THREE.SRGBColorSpace); const d = _h.h * 360, w = d > 8 && d < 38 && _h.s > 0.2 && _h.s < 0.72 && _h.l > 0.08 && _h.l < 0.64; BROWN.set(hex, w); return w;
}

// the grain picture: boards' fibres running along u, 0.9 m of them by 0.45 m, near white (the vertex colour is the wood). Its mean tone is AVG: what is not
// wood in the same mesh looks at the little plain patch in its corner, and the material's colour is lifted by 1 / AVG
const AVG = 0.86, TU = 0.9, TV = 0.45, PLAIN = [6 / 1024, 1 - 6 / 512];
let GRAIN = null;
export function grainTex() {
  if (GRAIN) return GRAIN;
  GRAIN = markShared(canvasTex(1024, 512, (x, w, h) => {
    const r = rng(17), g = (v, a) => `rgba(${v},${Math.round(v * 0.965)},${Math.round(v * 0.92)},${a})`; x.fillStyle = `rgb(222,218,212)`; x.fillRect(0, 0, w, h);
    const line = (y0, wd, col, wob, per) => { x.strokeStyle = col; x.lineWidth = wd; for (const dy of [-h, 0, h]) { x.beginPath(); for (let i = 0; i <= 32; i++) { const u = i / 32, y = y0 + dy + wob * (Math.sin(u * TAU * per + y0) + 0.5 * Math.sin(u * TAU * (per + 1) + y0 * 1.7)); if (i) x.lineTo(u * w, y); else x.moveTo(0, y); } x.stroke(); } };
    for (let i = 0; i < 46; i++) line(r() * h, 5 + r() * 20, r() < 0.5 ? g(255, 0.16) : g(150, 0.13), 3 + r() * 7, 1 + (r() * 2 | 0));       // the broad bands of a sawn board
    for (let i = 0; i < 150; i++) line(r() * h, 0.8 + r() * 1.6, g(r() < 0.3 ? 246 : 96 + r() * 40, 0.13 + r() * 0.2), 2 + r() * 5, 1 + (r() * 2 | 0)); // the fibres
    for (let i = 0; i < 1500; i++) { x.fillStyle = g(82, 0.12 + r() * 0.2); x.fillRect(r() * w, r() * h, 6 + r() * 26, 1); }                 // the pores
    for (const [kx, ky, s] of [[0.27, 0.3, 1], [0.78, 0.74, 0.8]]) for (let k = 7; k > 0; k--) { x.strokeStyle = g(90, 0.12 + (7 - k) * 0.02); x.lineWidth = 2; x.beginPath(); x.ellipse(kx * w, ky * h, k * 11 * s, k * 3.6 * s, 0, 0, TAU); x.stroke(); } // two flames
    x.fillStyle = `rgb(${Math.round(255 * 0.937)},${Math.round(255 * 0.937)},${Math.round(255 * 0.937)})`; x.fillRect(0, 0, 12, 12);          // (0.937 in sRGB is 0.86 of light)
  }, { repeat: [1, 1] })); GRAIN.anisotropy = 8;
  return GRAIN;
}

// ------------------------------------------------------------------------------------------------ the mesher
const _v = new THREE.Vector3();
export class FineMesher extends Mesher {
  constructor() { super(); this.guv = []; this.anyWood = false; this.seed = rng(5); }
  add(geo, o = {}) {
    const hex = hexOf(o.color ?? 0xffffff); let mat = o.mat;
    if (!mat && !o.plain) { if (BRASS.has(hex)) mat = 'metal'; else if (NICKEL.has(hex)) mat = 'metal'; }
    const wood = !o.plain && (mat === 'wood' || (!mat && isWood(hex))), p = geo.attributes.position, n = geo.attributes.normal, G = this.guv;
    if (wood) {
      this.anyWood = true; geo.computeBoundingBox(); const b = geo.boundingBox, L = [(b.max.x - b.min.x) * (o.sx ?? 1), (b.max.y - b.min.y) * (o.sy ?? 1), (b.max.z - b.min.z) * (o.sz ?? 1)], S = [o.sx ?? 1, o.sy ?? 1, o.sz ?? 1];
      const gr = o.grain ? 'xyz'.indexOf(o.grain) : L[0] >= L[1] && L[0] >= L[2] ? 0 : L[1] >= L[2] ? 1 : 2, ou = this.seed(), ov = this.seed();
      for (let i = 0; i < p.count; i++) {
        const q = [p.getX(i) * S[0], p.getY(i) * S[1], p.getZ(i) * S[2]], m = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], a1 = (gr + 1) % 3, a2 = (gr + 2) % 3;
        const across = m[a1] > m[a2] ? q[a2] : q[a1]; G.push(q[gr] / TU + ou, across / TV + ov);
      }
    } else for (let i = 0; i < p.count; i++) G.push(PLAIN[0], PLAIN[1]);
    return super.add(geo, mat === o.mat ? o : { ...o, mat });
  }
  box(w, h, d, o = {}) { const mn = Math.min(w, h, d); return mn < (Q.low ? 0.05 : 0.0065) || o.flat ? super.box(w, h, d, o) : this.add(easedBox(w, h, d, o.ease ?? Math.min(0.009, mn * 0.24)), o); }
  cyl(rt, rb, h, seg, o) { if (Q.low) return super.cyl(rt, rb, h, seg, o); const s = seg || 10, r = Math.max(rt, rb); return super.cyl(rt, rb, h, s < 5 ? s : Math.max(s, Math.min(28, Math.round((r > 0.05 ? 1.7 : 1.35) * s))), o); }
  sphere(r, o, ws = 12, hs = 8) { if (Q.low) return super.sphere(r, o, Math.max(5, Math.round(ws * 0.75)), Math.max(3, Math.round(hs * 0.7))); const k = r * Math.max(1, (o && Math.max(o.sx || 1, o.sy || 1)) || 1) > 0.022 ? 1.6 : 1.15; return super.sphere(r, o, Math.round(ws * k), Math.round(hs * k)); }
  torus(R, r, o, rs = 6, ts = 16, arc = TAU) { if (Q.low) return super.torus(R, r, o, 4, Math.max(8, Math.round(ts * 0.7)), arc); return super.torus(R, r, o, Math.max(rs, 5), Math.round(ts * 1.5), arc); }
  cone(r, h, seg, o) { return super.cone(r, h, (seg || 8) < 5 ? seg : Math.round((seg || 8) * 1.4), o); }
  build() { const g = super.build(); if (this.anyWood) g.setAttribute('guv', new THREE.Float32BufferAttribute(this.guv, 2)); return g; }
}
export class SoftMesher extends FineMesher { add(geo, o = {}) { return super.add(geo, o.mat === 'wood' || o.plain ? o : { ...o, plain: !BRASS.has(hexOf(o.color)) && !NICKEL.has(hexOf(o.color)) }); } }   // (for what has no wood in it: socks, scarves, slippers)
// the grain put on a piece: on every lit mesh with wood in it that has no picture of its own
export function finish(piece) {
  if (!piece) return piece;
  const use = (geo) => { geo.setAttribute('uv', geo.attributes.guv); geo.deleteAttribute('guv'); };
  if (piece.isBufferGeometry) { if (piece.attributes.guv) use(piece); else plainUV(piece); return piece; }
  if (!piece.isObject3D) return piece;
  piece.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.guv) return; const m = o.material;
    if (m && m.isMeshLambertMaterial && !m.map && !m.transparent) { use(o.geometry); withGrain(m); } else o.geometry.deleteAttribute('guv');
  });
  return piece;
}
const plainUV = (geo) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, PLAIN[0], PLAIN[1]); };
export const withGrain = (m) => { m.map = grainTex(); m.color.multiplyScalar(1 / AVG); return m; };
// the material of a chair (people.js and index.js: the seats are bare geometries): the grain and the kinds are in the geometry
export const seatMat = () => withGrain(kind(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'wood'));

// ------------------------------------------------------------------------------------------------ shapes for the pieces of this round
// a surface from a function f(u, v) -> [x, y, z], nu x nv cells (u, v 0..1); smooth normals; closed: u runs round and its seam is sewn
export function loft(f, nu, nv, { closed = false, exact = false } = {}) {   // exact: its cells are counted by the caller: never coarser
  if (Q.low && !exact) { if (nu > 7) nu = Math.max(6, Math.round(nu * 0.6)); if (nv > 7) nv = Math.max(4, Math.round(nv * 0.6)); }
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; _v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, _v.x, _v.y, _v.z); n.setXYZ(b, _v.x, _v.y, _v.z); } }
  return g;
}
export const lathe = (pts, seg = 20) => (Q.low && (seg = Math.max(7, Math.round(seg * 0.55))), new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0004), y)), seg));
// a raised field: a flat middle with sloping edges down to the frame round it (faces +z, its foot at z = 0, `up` high)
export function field(w, h, up = 0.012, slope = 0.035) {
  const W = w / 2, H = h / 2, a = W - slope, b = H - slope, P = [[-W, -H, 0], [W, -H, 0], [W, H, 0], [-W, H, 0], [-a, -b, up], [a, -b, up], [a, b, up], [-a, b, up]], pos = [], nor = [], uv = [], idx = [];
  const quad = (q) => { const A = P[q[0]], B = P[q[1]], C = P[q[2]], n = new THREE.Vector3(...B).sub(_v.set(...A)).cross(new THREE.Vector3(...C).sub(_v.set(...A))).normalize(), s = pos.length / 3; for (const i of q) { pos.push(...P[i]); nor.push(n.x, n.y, n.z); uv.push(0, 0); } idx.push(s, s + 1, s + 2, s, s + 2, s + 3); };
  quad([4, 5, 6, 7]); quad([0, 1, 5, 4]); quad([1, 2, 6, 5]); quad([2, 3, 7, 6]); quad([3, 0, 4, 7]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// upholstery: a cushion w x h, `t` thick, facing +z: a full round edge, a belly, a button grid pulling it in (nx by ny buttons, creases between), and a sag
export function puff(w, h, t, { nx = 0, ny = 0, pull = 0.02, sag = 0, seg = 26, back = true, round = 0.35 } = {}) {
  if (Q.low) seg = Math.max(8, Math.round(seg * 0.55));
  const sq = (s) => Math.sign(s) * Math.pow(Math.abs(s), 0.8), bump = (x, n, W) => { if (!n) return 0; const c = (x / W + 0.5) * (n + 1); return Math.abs(Math.sin(c * PI)); };
  const f = (side) => (u, v) => {
    const a = sq(u * 2 - 1), b = sq(v * 2 - 1), ex = 1 - Math.pow(Math.abs(a), 6), ey = 1 - Math.pow(Math.abs(b), 6), e = Math.pow(Math.max(0, ex * ey), 0.32);
    const x = a * w / 2 * (1 - 0.035 * (1 - e)), y = b * h / 2 * (1 - 0.035 * (1 - e)); let z = t / 2 * (round + (1 - round) * e) * e;
    if (side > 0) { if (nx && ny) { const p = bump(x, nx, w), q = bump(y, ny, h); z -= pull * (1 - Math.pow(Math.min(1, Math.hypot(p, q) / 1.05), 0.55)) * e; z -= pull * 0.45 * (1 - Math.min(1, Math.min(p, q) * 3.2)) * e; } z -= sag * Math.exp(-(x * x) / (w * w * 0.06) - (y * y) / (h * h * 0.08)); }
    return [side > 0 ? x : -x, y, side * z];
  };
  const g = loft(f(1), seg, seg, { exact: true }), out = [g]; if (back) out.push(loft(f(-1), 10, 10)); return out;
}
// where puff's buttons sit: [x, y] of each
export const buttonsOf = (w, h, nx, ny) => { const o = []; for (let i = 1; i <= nx; i++) for (let j = 1; j <= ny; j++) o.push([(i / (nx + 1) - 0.5) * w, (j / (ny + 1) - 0.5) * h]); return o; };

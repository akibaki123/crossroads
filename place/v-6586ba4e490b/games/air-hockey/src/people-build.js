// The people's bodies (round 2): Twitch, Big Dom, Fancy, and the blue kid in the hoodie (a person's seat as the others
// see it). The same four as before, sculpted: a head is one skin (clay.js), so are its hair, a shirt, a belly. What
// moves on a face (eyes, lids, brows, mouth, a moustache, pigtails) is people-face.js; how they move is characters.js.
// Frames: a torso stands on the hips' joint, a head on its own middle; +Z is where they look, +X is their left. Metres.

import * as THREE from 'three';
import { Field, skin, Clump } from './clay.js';
import { Mesher, markShared } from './gfx.js';

const PI = Math.PI, TAU = PI * 2, WHITE = 0xf6f5ee;
const mixc = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

// a thin surface fn(u, v) -> [x, y, z], painted by col(u, v) or a colour; seen from both sides when `both`
const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3(), nn = new THREE.Vector3();
export function sheet(m, nu, nv, fn, color, both = false) {
  const cc = new THREE.Color(), e = 0.004;
  for (let s = 0; s < (both ? 2 : 1); s++) {
    const n0 = m.n;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = fn(u, v), a = fn(Math.min(1, u + e), v), b = fn(Math.max(0, u - e), v), c = fn(u, Math.min(1, v + e)), d = fn(u, Math.max(0, v - e));
      pa.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); pb.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]); nn.crossVectors(pa, pb); if (nn.lengthSq() < 1e-20) nn.set(0, 1, 0); nn.normalize(); if (s) nn.negate();
      const q = typeof color === 'function' ? color(u, v) : color; cc.set(q); const k = typeof color === 'function' && color.k ? color.k(u, v) : 1;
      m.pos.push(p[0] - (s ? nn.x * -0.002 : 0), p[1], p[2] - (s ? nn.z * -0.002 : 0)); m.nor.push(nn.x, nn.y, nn.z); m.col.push(cc.r * k, cc.g * k, cc.b * k); m.uv.push(0, 0); m.n++;
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = n0 + i * (nv + 1) + j, b = a + nv + 1; if (s) m.idx.push(a, a + 1, b, a + 1, b + 1, b); else m.idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  return m;
}
// where a ray from the front (+Z) meets a field, and its normal: for things lying on a chest or a face
export function frontOf(f, x, y, zMax = 0.6) {
  let z = zMax; for (let i = 0; i < 70; i++) { const d = f.d(x, y, z); if (d < 0.0004) break; z -= Math.max(d * 0.8, 0.0006); if (z < -zMax) return 0; } return z;
}
// a flat shape (2D points) laid on the front of a field
export function decal(m, f, pts, color, lift = 0.003, cuts = 2) {
  const c = new THREE.Color(color), v2 = pts.map((p) => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(v2)) v2.reverse();
  let tris = THREE.ShapeUtils.triangulateShape(v2, []).map((t) => t.map((i) => [v2[i].x, v2[i].y]));
  for (let k = 0; k < cuts; k++) tris = tris.flatMap(([a, b, d]) => { const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bd = [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2], da = [(d[0] + a[0]) / 2, (d[1] + a[1]) / 2]; return [[a, ab, da], [ab, b, bd], [da, bd, d], [ab, bd, da]]; });
  const seen = new Map(), at = (p) => {
    const key = p[0].toFixed(5) + ',' + p[1].toFixed(5); if (seen.has(key)) return seen.get(key);
    const z = frontOf(f, p[0], p[1]), e = 0.004, dx = (frontOf(f, p[0] + e, p[1]) - frontOf(f, p[0] - e, p[1])) / (2 * e), dy = (frontOf(f, p[0], p[1] + e) - frontOf(f, p[0], p[1] - e)) / (2 * e); nn.set(-dx, -dy, 1).normalize();
    m.pos.push(p[0] + nn.x * lift, p[1] + nn.y * lift, z + nn.z * lift); m.nor.push(nn.x, nn.y, nn.z); m.col.push(c.r, c.g, c.b); m.uv.push(0, 0); seen.set(key, m.n); return m.n++;
  };
  for (const t of tris) m.idx.push(at(t[0]), at(t[1]), at(t[2]));
}
const circle = (x, y, rx, ry = rx, n = 12) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry]);
// a ring of cloth (a hem, a belt, a cuff): radii, height, thickness
const band = (m, y, rx, rz, h, t, color, o = {}) => sheet(m, 28, 5, (u, v) => { const a = -u * TAU, w = v * PI, r = Math.sin(w) * t, yy = y + (o.y ? o.y(a) : 0) - Math.cos(w) * h / 2; return [(o.x || 0) + Math.sin(a) * (rx + r), yy, (o.z || 0) + Math.cos(a) * (rz + r)]; }, color);

// ---- every head's own field is kept: the face (mouth, moustache) is laid on it
export const HEADS = {};

// (a leg is mostly behind the table, a face is what he looks at: how coarse each is)
const COARSE = { legs: 1.6, torso: 1.5, head: 1.28 };
const clumps = (legs, torso, head) => { const c = { legs: new Clump(legs, COARSE.legs), torso: new Clump(torso, COARSE.torso), head: new Clump(head, COARSE.head) }; c.done = () => { c.legs.done(); c.torso.done(); c.head.done(); }; return c; };

const BUILD = {
  twitch(shirt, sp) {
    const S = sp.skin, pink = mixc(S, 0xf0625a, 0.42), legs = new Mesher(), torso = new Mesher(), head = new Mesher(), CL = clumps(legs, torso, head);
    // legs: striped tights into big high-tops
    const L = new Field(); L.cap([0.075, 0.56, 0], [0.08, 0.12, 0.005], 0.05, 0.034, { m: true, k: 0.004 });
    CL.legs.add(L, { cell: 0.017, ao: 0.6, paint: (p, n, c) => { const on = Math.floor(p.y / 0.055) & 1; const q = new THREE.Color(on ? 0xefe6d8 : 0x3f4f86); c[0] = q.r; c[1] = q.g; c[2] = q.b; } });
    const Sh = new Field(); Sh.cap([0.08, 0.05, -0.02], [0.085, 0.042, 0.125], 0.05, 0.052, { m: true, color: 0xd9363e }).cap([0.08, 0.06, -0.01], [0.08, 0.15, -0.012], 0.045, 0.047, { m: true, color: 0xd9363e, k: 0.03 }).ell(0.086, 0.04, 0.155, 0.047, 0.036, 0.05, { m: true, color: WHITE, k: 0.012 }).slab(0.083, 0.012, 0.055, 0.056, 0.014, 0.13, 0.012, { m: true, color: WHITE, k: 0.004 });
    CL.legs.add(Sh, { cell: 0.016, ao: 0.7 });
    // a long red tee, cap sleeves, a bolt on the chest
    const T = new Field(); T.cap([0, 0.02, 0], [0, 0.26, 0], 0.104, 0.094, { color: shirt }).ell(0, 0.31, 0, 0.13, 0.085, 0.085, { color: shirt, k: 0.05 }).cap([0.05, 0.372, -0.003], [0.137, 0.362, 0], 0.04, 0.05, { m: true, color: shirt, k: 0.04 }).cap([0.137, 0.362, 0], [0.185, 0.335, 0.01], 0.05, 0.056, { m: true, color: shirt, k: 0.02 });
    T.warp = (x, y) => 0.0022 * Math.sin(y * 70 + x * 26) * Math.max(0, 1 - Math.abs(y - 0.16) * 6); // creases at the waist
    const N = new Field(); N.cap([0, 0.36, 0], [0, 0.5, 0.01], 0.043, 0.04, { color: S });
    CL.torso.add(T, { cell: 0.0135 }); CL.torso.add(N, { cell: 0.014 });
    band(torso, 0.415, 0.05, 0.05, 0.022, 0.012, WHITE);
    decal(torso, T, [[0.02, 0.36], [-0.045, 0.265], [-0.008, 0.265], [-0.022, 0.185], [0.05, 0.29], [0.012, 0.29], [0.045, 0.36]], 0xffe14a, 0.007);
    // a pleated skirt with a gold waistband
    sheet(torso, 72, 5, (u, v) => { const a = -u * TAU, r = 0.112 + 0.1 * Math.pow(v, 0.8) + 0.011 * v * Math.cos(a * 12); return [Math.sin(a) * r, 0.045 - 0.155 * v, Math.cos(a) * r * 0.94]; }, Object.assign((u, v) => mixc(0x8a5fd0, 0x55398c, 0.5 - 0.5 * Math.cos(u * TAU * 12 + 0.9)).lerp(new THREE.Color(0xf2c230), v > 0.88 ? 0.85 : 0), { k: (u, v) => 0.72 + 0.28 * v }), true);
    band(torso, 0.045, 0.112, 0.108, 0.034, 0.01, 0xf2c230);
    // the head: round, full cheeks, a small chin, a button nose
    const H = new Field(), o = { color: S };
    H.ell(0, 0.02, -0.012, 0.16, 0.156, 0.152, o).ell(0.074, -0.066, 0.066, 0.066, 0.056, 0.066, { m: true, color: pink, k: 0.045 }).ell(0, -0.122, 0.055, 0.056, 0.036, 0.05, { color: S, k: 0.05 }).ell(0, 0.06, 0.07, 0.11, 0.08, 0.075, { color: S, k: 0.04 })
      .ell(0, -0.03, 0.166, 0.024, 0.021, 0.024, { color: pink, k: 0.02 }).ell(0.163, -0.012, -0.012, 0.022, 0.042, 0.03, { m: true, color: S, k: 0.012 }).ell(0.18, -0.012, 0.0, 0.01, 0.025, 0.016, { m: true, cut: true, k: 0.008 });
    CL.head.add(H, { cell: 0.0125, melt: 0.024, reach: 0.045 });
    for (const [x, y] of [[0.085, -0.045], [0.102, -0.052], [0.093, -0.062], [0.112, -0.038]]) for (const s of [-1, 1]) head.sphere(0.0048, { x: s * x, y, z: frontOf(H, s * x, y) - 0.001, sz: 0.5, color: 0xc87a56, grad: 0 }, 6, 4); // freckles
    // hair: swept back and up from a clear forehead, a side fringe, two bunches (they swing: people-face.js)
    const hc = sp.hair, hi = 0x8f4d28, W = new Field(), ho = { color: hc };
    W.ell(0, 0.062, -0.04, 0.178, 0.156, 0.163, ho).ell(0, -0.05, -0.075, 0.15, 0.11, 0.1, { color: hc, k: 0.05 }).ell(0, -0.055, 0.19, 0.2, 0.2, 0.18, { cut: true, k: 0.012 });
    W.rope([[-0.09, 0.176, 0.05], [0.0, 0.196, 0.075], [0.085, 0.165, 0.078], [0.142, 0.095, 0.05]], [0.02, 0.034, 0.03, 0.012], { color: hc, k: 0.018 }).rope([[-0.07, 0.18, 0.055], [-0.12, 0.155, 0.06], [-0.152, 0.1, 0.035]], [0.022, 0.024, 0.01], { color: hc, k: 0.016 }).ell(0.168, 0.085, -0.035, 0.035, 0.035, 0.035, { m: true, color: hc, k: 0.02 });
    W.rope([[0.01, 0.205, -0.01], [0.03, 0.25, -0.02], [0.065, 0.262, 0.0]], [0.016, 0.012, 0.003], { color: hc, k: 0.012 });
    W.warp = (x, y, z) => 0.0026 * Math.sin(92 * Math.atan2(x + 0.03, z + 0.52) + 6 * y);
    const strand = (p, n, c) => { const s = 0.5 + 0.5 * Math.sin(92 * Math.atan2(p.x + 0.03, p.z + 0.52) + 6 * p.y), k = 0.78 + 0.4 * s + 0.35 * Math.max(0, n.y) * s; const q = new THREE.Color(hi); for (let i = 0; i < 3; i++) c[i] = (c[i] + (q.toArray()[i] - c[i]) * 0.35 * s) * k; };
    CL.head.add(W, { cell: 0.0125, paint: strand });
    for (const s of [-1, 1]) { head.torus(0.031, 0.014, { x: s * 0.186, y: 0.078, z: -0.036, ry: PI / 2, rx: 0.3 * s, color: 0xf2c230, grad: 0.2 }, 7, 14); }
    head.capsule(0.008, 0.05, { x: -0.1, y: 0.158, z: 0.092, rz: 0.95, ry: -0.5, color: 0xf2c230, grad: 0 }); head.capsule(0.008, 0.05, { x: -0.1, y: 0.158, z: 0.092, rz: -0.35, ry: -0.5, color: 0xf2c230, grad: 0 });
    // the bunches, each hanging from its own joint
    const bunch = (s) => { const m = new Mesher(), f = new Field(), q = { color: hc, k: 0.012 }; f.rope([[0, 0, 0], [s * 0.034, -0.028, 0], [s * 0.052, -0.085, 0], [s * 0.044, -0.145, 0.004], [s * 0.07, -0.185, 0.008]], [0.026, 0.043, 0.044, 0.03, 0.006], q); f.warp = (x, y, z) => 0.003 * Math.sin(5 * Math.atan2(z, x - s * 0.045) + y * 44); skin(m, f, { cell: 0.0165, paint: (p, n, c) => { const w = 0.5 + 0.5 * Math.sin(5 * Math.atan2(p.z, p.x - s * 0.045) + p.y * 44); for (let i = 0; i < 3; i++) c[i] *= 0.75 + 0.6 * w; } }); return m; };
    HEADS.twitch = H; CL.done();
    return { legs, torso, head, extra: { bunchR: { m: bunch(-1), at: [-0.192, 0.076, -0.036] }, bunchL: { m: bunch(1), at: [0.192, 0.076, -0.036] } } };
  },

  dom(shirt, sp) {
    const S = sp.skin, red = mixc(S, 0xd8483c, 0.6), legs = new Mesher(), torso = new Mesher(), head = new Mesher(), CL = clumps(legs, torso, head), jeans = 0x35538a;
    const L = new Field(); L.cap([0.14, 0.4, 0], [0.14, 0.13, 0.01], 0.13, 0.092, { m: true, color: jeans }).cap([0.14, 0.12, 0.01], [0.14, 0.1, 0.01], 0.102, 0.104, { m: true, color: mixc(jeans, 0xffffff, 0.3), k: 0.008 });
    const B = new Field(); B.cap([0.14, 0.055, -0.03], [0.15, 0.052, 0.15], 0.066, 0.074, { m: true, color: 0x6a4630 }).slab(0.146, 0.016, 0.06, 0.082, 0.017, 0.17, 0.014, { m: true, color: 0x2e2018, k: 0.004 });
    CL.legs.add(L, { cell: 0.021, ao: 0.7 }); CL.legs.add(B, { cell: 0.021, ao: 0.7 });
    // jeans under a belly; the shirt gave up halfway
    const J = new Field(); J.ell(0, -0.015, 0, 0.33, 0.24, 0.3, { color: jeans });
    const G = new Field(); G.ell(0, 0.27, 0.035, 0.384, 0.312, 0.35, { color: S }).ell(0, 0.135, 0.36, 0.016, 0.022, 0.05, { cut: true, k: 0.02 });
    const T = new Field(), so = { color: shirt };
    T.ell(0, 0.33, 0.03, 0.4, 0.325, 0.366, so).ell(0, 0.52, -0.025, 0.31, 0.19, 0.24, { color: shirt, k: 0.1 }).cap([0.2, 0.585, -0.01], [0.33, 0.52, 0.03], 0.1, 0.1, { m: true, color: shirt, k: 0.05 }).cap([0.33, 0.52, 0.03], [0.39, 0.455, 0.05], 0.1, 0.105, { m: true, color: shirt, k: 0.03 }).ell(0, -0.12, 0.09, 0.62, 0.262, 0.6, { cut: true, k: 0.018 });
    T.warp = (x, y, z) => 0.0035 * Math.sin(Math.abs(x) * 40 - y * 60) * Math.exp(-((Math.abs(x) - 0.27) ** 2 + (y - 0.42) ** 2) * 60);
    const N = new Field(); N.cap([0, 0.6, 0], [0, 0.74, 0.03], 0.13, 0.085, { color: S });
    const dark = mixc(shirt, 0x7a2d00, 0.35);
    CL.torso.add(J, { cell: 0.024 }); CL.torso.add(G, { cell: 0.021, keep: (x, y) => y < 0.3 }); CL.torso.add(N, { cell: 0.02 });
    CL.torso.add(T, { cell: 0.025, reach: 0.07 });
    band(torso, 0.055, 0.32, 0.3, 0.05, 0.014, 0x4a3022); torso.box(0.09, 0.066, 0.02, { y: 0.052, z: 0.318, rx: 0.25, color: 0xe3c040, grad: 0.3 }); torso.box(0.055, 0.034, 0.024, { y: 0.052, z: 0.318, rx: 0.25, color: 0x4a3022, grad: 0 });
    band(torso, 0.655, 0.112, 0.105, 0.03, 0.014, dark, { z: 0.005 });
    // a small head on three chins
    const H = new Field(), o = { color: S };
    H.ell(0, 0.022, -0.006, 0.1, 0.098, 0.098, o).ell(0.056, -0.046, 0.03, 0.062, 0.052, 0.06, { m: true, color: mixc(S, 0xe0604c, 0.35), k: 0.035 }).ell(0, -0.092, 0.03, 0.083, 0.038, 0.07, { color: S, k: 0.02 }).ell(0, -0.13, 0.02, 0.1, 0.036, 0.078, { color: S, k: 0.014 })
      .ell(0, -0.008, 0.106, 0.035, 0.03, 0.032, { color: red, k: 0.014 }).ell(0.022, -0.016, 0.1, 0.016, 0.014, 0.018, { m: true, color: red, k: 0.01 }).ell(0.106, 0.0, -0.005, 0.02, 0.034, 0.024, { m: true, color: red, k: 0.01 }).ell(0.12, 0, 0.004, 0.008, 0.018, 0.012, { m: true, cut: true, k: 0.006 }).ell(0, 0.068, 0.062, 0.07, 0.024, 0.036, { color: S, k: 0.03 });
    CL.head.add(H, { cell: 0.0095, melt: 0.016, reach: 0.032, paint: (p, n, c) => { if (p.y < -0.03 && p.y > -0.115 && p.z > 0) { const k = 1 - 0.14 * Math.min(1, (p.z) / 0.06); c[0] *= k; c[1] *= k; c[2] *= k * 1.03; } } }); // a day's stubble
    const R = new Field(); R.ell(0, 0.0, -0.03, 0.109, 0.062, 0.089, { color: sp.hair }).ell(0, -0.02, 0.085, 0.2, 0.2, 0.1, { cut: true, k: 0.008 }).ell(0, -0.075, -0.05, 0.1, 0.03, 0.1, { cut: true, k: 0.01 }); R.warp = (x, y, z) => 0.0016 * Math.sin(Math.atan2(x, z) * 34); CL.head.add(R, { cell: 0.01 }); // what hair is left runs round the back
    const mo = () => { const m = new Mesher(), f = new Field(); f.rope([[0.0, 0.0, 0.006], [0.03, 0.002, 0.004], [0.062, -0.018, -0.014], [0.082, -0.026, -0.034]], [0.017, 0.021, 0.014, 0.003], { m: true, color: sp.hair, k: 0.008 }); f.warp = (x, y) => 0.0017 * Math.sin(Math.abs(x) * 420 + y * 120); skin(m, f, { cell: 0.0092, ao: 0.4, paint: (p, n, c) => { const k = 0.75 + 0.8 * Math.max(0, n.y) + 0.3 * Math.sin(Math.abs(p.x) * 420 + p.y * 120); c[0] *= k; c[1] *= k; c[2] *= k; } }); return m; };
    const hairs = () => { const m = new Mesher(); for (let k = -1; k <= 1; k++) { const f = new Field(); f.rope([[k * 0.018, 0, 0], [k * 0.026, 0.03, -0.004], [k * 0.05, 0.055, 0.004], [k * 0.066 + 0.012, 0.062, 0.014]], [0.0052, 0.0045, 0.0036, 0.002], { color: sp.hair, k: 0.003 }); skin(m, f, { cell: 0.0062, ao: 0 }); } return m; };
    HEADS.dom = H; CL.done();
    return { legs, torso, head, extra: { tache: { m: mo(), at: [0, -0.044, 0.108] }, hairs: { m: hairs(), at: [0, 0.112, 0.0] } } };
  },

  fancy(shirt, sp) {
    const S = sp.skin, legs = new Mesher(), torso = new Mesher(), head = new Mesher(), CL = clumps(legs, torso, head), tr = 0x7462ad, shoe = 0x4d2c1d;
    const L = new Field(); L.cap([0.068, 0.78, 0], [0.072, 0.09, 0], 0.056, 0.035, { m: true, color: tr });
    CL.legs.add(L, { cell: 0.018, ao: 0.6, paint: (p, n, c) => { const k = Math.abs(Math.sin(Math.atan2(p.z, Math.abs(p.x) - 0.07) * 5)) > 0.93 ? 1.35 : 1; c[0] *= k; c[1] *= k; c[2] *= k; } }); // a pinstripe
    const Sh = new Field(); Sh.rope([[0.072, 0.038, -0.05], [0.073, 0.036, 0.05], [0.075, 0.03, 0.13], [0.077, 0.05, 0.2]], [0.036, 0.037, 0.026, 0.007], { m: true, color: shoe, k: 0.02 }).slab(0.073, 0.01, -0.045, 0.03, 0.012, 0.03, 0.006, { m: true, color: 0x1e120c, k: 0.002 }); CL.legs.add(Sh, { cell: 0.014, ao: 0.6 });
    for (const s of [-1, 1]) legs.box(0.05, 0.03, 0.06, { x: s * 0.072, y: 0.082, z: 0.0, color: WHITE, grad: 0 }); // spats
    // a tailcoat: a long waist, square little shoulders, lapels, tails behind
    const T = new Field(), o = { color: shirt };
    T.cap([0, 0.05, 0], [0, 0.2, 0], 0.092, 0.08, o).cap([0, 0.2, 0], [0, 0.4, 0], 0.08, 0.108, { color: shirt, k: 0.03 }).cap([0.03, 0.468, 0], [0.128, 0.468, 0], 0.045, 0.043, { m: true, color: shirt, k: 0.045 }).ell(0, 0.02, 0, 0.1, 0.05, 0.095, { color: shirt, k: 0.03 });
    CL.torso.add(T, { cell: 0.0135 });
    const N = new Field(); N.cap([0, 0.48, 0], [0, 0.62, 0.01], 0.034, 0.032, { color: S }); CL.torso.add(N, { cell: 0.013 });
    decal(torso, T, [[0, 0.17], [0.05, 0.36], [0.036, 0.49], [-0.036, 0.49], [-0.05, 0.36]], WHITE, 0.014);
    const lap = mixc(shirt, 0x4a3000, 0.32);
    for (const s of [-1, 1]) decal(torso, T, [[s * 0.004, 0.165], [s * 0.03, 0.2], [s * 0.088, 0.385], [s * 0.066, 0.4], [s * 0.082, 0.42], [s * 0.05, 0.492], [s * 0.034, 0.485], [s * 0.05, 0.36]], lap, 0.018);
    for (let k = 0; k < 3; k++) torso.sphere(0.0075, { y: 0.27 + k * 0.055, z: frontOf(T, 0, 0.27 + k * 0.055) + 0.015, color: 0x2a2030, grad: 0 }, 8, 6);
    for (const y of [0.1, 0.145]) torso.sphere(0.012, { x: 0.018, y, z: frontOf(T, 0.018, y) + 0.003, sz: 0.5, color: 0xe3c040, grad: 0 }, 8, 6);
    for (const s of [-1, 1]) sheet(torso, 3, 8, (u, v) => { const a = PI + s * (0.12 + 0.75 * u); const r = 0.1 + 0.035 * v; return [Math.sin(a) * r * -1 * -1, 0.05 - 0.36 * v, Math.cos(a) * r - 0.02 * v * v]; }, Object.assign(() => shirt, { k: (u, v) => 1 - 0.35 * v }), true); // the tails
    const sq = [[-0.082, 0.392], [-0.052, 0.392], [-0.055, 0.42], [-0.062, 0.412], [-0.068, 0.428], [-0.078, 0.415]]; decal(torso, T, sq, 0x8a1c2b, 0.02);
    band(torso, 0.53, 0.036, 0.036, 0.045, 0.006, WHITE);
    const bow = new Field(); bow.ell(0.034, 0.011, 0, 0.026, 0.014, 0.011, { m: true, rz: 0.42, color: 0xb0233a, k: 0.01 }).ell(0.034, -0.011, 0, 0.026, 0.014, 0.011, { m: true, rz: -0.42, color: 0xb0233a, k: 0.01 }).ell(0, 0, 0.006, 0.013, 0.014, 0.012, { color: 0x6d1420, k: 0.003 }); const bm = new Mesher(); skin(bm, bow, { cell: 0.0085, ao: 0.6 }); torso.add(bm.build(), { y: 0.515, z: 0.062, grad: 0, color: 0xffffff }); recolor(torso, bm);
    // a long face, a long nose, a chin that thinks well of itself
    const H = new Field(), so = { color: S }, pk = mixc(S, 0xe88a78, 0.5);
    H.ell(0, 0.035, -0.008, 0.113, 0.122, 0.118, so).ell(0, -0.065, 0.02, 0.078, 0.082, 0.078, { color: S, k: 0.05 }).ell(0, -0.132, 0.05, 0.032, 0.026, 0.033, { color: S, k: 0.03 }).ell(0.013, -0.136, 0.072, 0.014, 0.014, 0.014, { m: true, color: S, k: 0.008 }).ell(0.066, -0.03, 0.062, 0.038, 0.03, 0.038, { m: true, color: pk, k: 0.03 })
      .rope([[0, 0.02, 0.112], [0, -0.012, 0.146], [0, -0.03, 0.178]], [0.015, 0.016, 0.014], { color: mixc(S, 0xe88a78, 0.4), k: 0.014 }).ell(0.012, -0.03, 0.155, 0.011, 0.009, 0.014, { m: true, color: pk, k: 0.006 }).ell(0.118, 0, -0.01, 0.018, 0.038, 0.026, { m: true, color: pk, k: 0.01 }).ell(0.131, 0, -0.002, 0.007, 0.022, 0.013, { m: true, cut: true, k: 0.006 });
    CL.head.add(H, { cell: 0.0105, melt: 0.018, reach: 0.036 });
    const W = new Field(), hc = { color: sp.hair, k: 0.02 };
    W.ell(0, 0.068, -0.03, 0.126, 0.108, 0.12, { color: sp.hair }).ell(0, -0.02, -0.06, 0.112, 0.1, 0.08, { color: sp.hair, k: 0.04 }).ell(0, -0.03, 0.15, 0.17, 0.147, 0.135, { cut: true, k: 0.01 }).ell(0.045, 0.116, 0.085, 0.02, 0.03, 0.05, { cut: true, m: true, k: 0.012 }).rope([[0.04, 0.15, 0.06], [0.0, 0.186, 0.075], [-0.055, 0.178, 0.085], [-0.082, 0.15, 0.07]], [0.022, 0.034, 0.024, 0.004], hc).slab(0.112, 0.0, 0.025, 0.008, 0.034, 0.012, 0.006, { m: true, color: sp.hair, k: 0.008 });
    W.warp = (x, y, z) => 0.0018 * Math.sin(x * 260 + z * 40);
    CL.head.add(W, { cell: 0.0105, paint: (p, n, c) => { const s = 0.5 + 0.5 * Math.sin(p.x * 260 + p.z * 40), g = Math.pow(Math.max(0, n.y * 0.8 + n.z * 0.45), 6); c[0] += 0.05 * s + 0.2 * g; c[1] += 0.05 * s + 0.2 * g; c[2] += 0.075 * s + 0.28 * g; } }); // oiled
    const mo = () => { const m = new Mesher(), f = new Field(); f.rope([[0.003, 0, 0.004], [0.028, -0.003, 0], [0.058, 0.002, -0.014], [0.074, 0.018, -0.022], [0.066, 0.027, -0.016]], [0.0062, 0.0072, 0.0048, 0.0032, 0.002], { m: true, color: sp.hair, k: 0.003 }); skin(m, f, { cell: 0.0062, ao: 0.2 }); return m; };
    const mono = () => { const m = new Mesher(); m.torus(0.053, 0.0058, { color: 0xf0c94a, grad: 0.2 }, 7, 26); m.rod([0.05, -0.012, 0], [0.066, -0.02, 0], 0.004, { color: 0xf0c94a, grad: 0 }); return m; };
    HEADS.fancy = H; CL.done();
    return { legs, torso, head, extra: { tache: { m: mo(), at: [0, -0.052, 0.103] }, mono: { m: mono(), at: [-0.056, 0.025, 0.143] } } };
  },

  hoodie(shirt, sp) {
    const S = sp.skin, legs = new Mesher(), torso = new Mesher(), head = new Mesher(), CL = clumps(legs, torso, head), jeans = 0x46556e;
    const L = new Field(); L.cap([0.085, 0.5, 0], [0.09, 0.12, 0.005], 0.07, 0.058, { m: true, color: jeans }).cap([0.09, 0.12, 0.005], [0.09, 0.095, 0.005], 0.068, 0.068, { m: true, color: mixc(jeans, 0xffffff, 0.25), k: 0.006 }); CL.legs.add(L, { cell: 0.019, ao: 0.7 });
    const Sh = new Field(); Sh.cap([0.09, 0.052, -0.03], [0.095, 0.05, 0.13], 0.058, 0.058, { m: true, color: WHITE }).slab(0.093, 0.016, 0.055, 0.066, 0.017, 0.15, 0.014, { m: true, color: 0xe8a020, k: 0.004 }).ell(0.095, 0.075, 0.1, 0.04, 0.022, 0.05, { m: true, color: shirt, k: 0.01 }); CL.legs.add(Sh, { cell: 0.018, ao: 0.7 });
    const T = new Field(), o = { color: shirt };
    T.cap([0, 0.05, 0], [0, 0.3, 0], 0.16, 0.135, o).cap([0.06, 0.385, 0], [0.165, 0.36, 0], 0.068, 0.07, { m: true, color: shirt, k: 0.05 }).cap([0, 0.01, 0], [0, 0.0, 0], 0.158, 0.156, { color: mixc(shirt, 0x000000, 0.18), k: 0.004 }).slab(0, 0.125, 0.125, 0.092, 0.05, 0.045, 0.03, { color: mixc(shirt, 0xffffff, 0.06), k: 0.004 });
    T.warp = (x, y) => 0.003 * Math.sin(y * 62 + x * 18) * Math.max(0, 1 - Math.abs(y - 0.08) * 9);
    const D = new Field(); D.rope([[0, 0.435, 0.088], [0.085, 0.45, 0.05], [0.118, 0.468, -0.04], [0.07, 0.49, -0.115], [0, 0.49, -0.135]], [0.026, 0.04, 0.052, 0.056, 0.056], { m: true, color: mixc(shirt, 0x000000, 0.08), k: 0.02 });
    const N = new Field(); N.cap([0, 0.38, 0], [0, 0.52, 0.01], 0.045, 0.043, { color: S });
    CL.torso.add(T, { cell: 0.0155 }); CL.torso.add(D, { cell: 0.0165 }); CL.torso.add(N, { cell: 0.016 });
    for (const s of [-1, 1]) { torso.rod([s * 0.03, 0.42, 0.118], [s * 0.034, 0.3, 0.15], 0.0055, { color: WHITE, grad: 0, seg: 6 }); torso.capsule(0.0085, 0.012, { x: s * 0.0345, y: 0.29, z: 0.152, color: 0xe8a020, grad: 0 }); }
    decal(torso, T, circle(0, 0.26, 0.036), WHITE, 0.0075); decal(torso, T, circle(0, 0.26, 0.02), 0x16181e, 0.0105); // a puck on the chest
    const H = new Field(), pk = mixc(S, 0xe8765c, 0.42), so = { color: S };
    H.ell(0, 0.014, -0.006, 0.146, 0.14, 0.14, so).ell(0.066, -0.062, 0.058, 0.06, 0.05, 0.06, { m: true, color: pk, k: 0.04 }).ell(0, -0.112, 0.05, 0.06, 0.032, 0.05, { color: S, k: 0.04 }).ell(0, -0.024, 0.15, 0.024, 0.021, 0.022, { color: pk, k: 0.014 }).ell(0.148, -0.012, -0.01, 0.025, 0.04, 0.03, { m: true, color: pk, k: 0.012 }).ell(0.166, -0.012, 0.0, 0.009, 0.022, 0.015, { m: true, cut: true, k: 0.008 });
    CL.head.add(H, { cell: 0.0122, melt: 0.022, reach: 0.042 });
    for (const s of [-1, 1]) for (const [x, y] of [[0.074, -0.044], [0.09, -0.05], [0.082, -0.06], [0.1, -0.04]]) head.sphere(0.0045, { x: s * x, y, z: frontOf(H, s * x, y) - 0.001, sz: 0.5, color: 0xb8734f, grad: 0 }, 6, 4);
    const W = new Field(); W.ell(0, 0.0, -0.05, 0.146, 0.1, 0.11, { color: sp.hair }).ell(0, -0.05, 0.13, 0.2, 0.15, 0.13, { cut: true, k: 0.01 }).rope([[-0.05, 0.105, 0.115], [-0.01, 0.1, 0.142], [0.045, 0.085, 0.14]], [0.02, 0.02, 0.006], { color: sp.hair, k: 0.012 }); W.warp = (x) => 0.002 * Math.sin(x * 240); CL.head.add(W, { cell: 0.0125 });
    const K = new Field(), cr = 0x2b3f6b; K.ell(0, 0.055, -0.02, 0.152, 0.118, 0.148, { color: cr }).slab(0, -0.12, 0, 0.3, 0.165, 0.3, 0.01, { cut: true, k: 0.006 }).ell(0, 0.055, 0.14, 0.05, 0.026, 0.05, { cut: true, k: 0.008 });
    CL.head.add(K, { cell: 0.0125 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.52, pts = []; for (let i = 0; i <= 6; i++) { const e = 0.35 + i / 6 * 1.15, q = [Math.sin(a) * Math.cos(e) * 0.153, 0.055 + Math.sin(e) * 0.119, -0.02 + Math.cos(a) * Math.cos(e) * 0.149]; pts.push(q); } for (let i = 0; i < 6; i++) head.rod(pts[i], pts[i + 1], 0.0024, { color: 0xc9b98f, grad: 0, seg: 4 }); } // the cap's seams
    head.sphere(0.015, { y: 0.172, z: -0.02, sy: 0.6, color: 0xf0e6d0, grad: 0 });
    sheet(head, 12, 5, (u, v) => { const a = PI + (u - 0.5) * 1.75, r = 0.142 + 0.085 * v * Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 4) * 0.9)); return [-Math.sin(a) * r, 0.052 - 0.03 * v * v - 0.02 * (2 * u - 1) ** 2, Math.cos(a) * r - 0.012]; }, 0xf0e6d0, true); // the bill, behind
    HEADS.hoodie = H; CL.done();
    return { legs, torso, head, extra: {} };
  },
};
// colours of a piece added whole through Mesher.add (it paints one colour): put its own back
function recolor(into, m) { const n = m.col.length / 3, a = into.n - n; for (let i = 0; i < n * 3; i++) into.col[a * 3 + i] = m.col[i]; }

const DONE = {};
export function bodyOf(who, shirt, sp) {
  if (DONE[who]) return DONE[who];
  const b = BUILD[who](new THREE.Color(shirt), sp), out = { legs: markShared(b.legs.build()), torso: markShared(b.torso.build()), head: markShared(b.head.build()), extra: b.extra, field: HEADS[who] };
  return (DONE[who] = out);
}

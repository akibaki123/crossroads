// The huge rock over the bay: one profile (a wave that curls over the town) swept along its foot, broken up with noise and
// ledges, lifted out of the way of the casino. Colours a triangle at a time: cream, rose and mauve strata, grass on the flats,
// ice on the cold side (frost.js).
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { STACKS, FOOT, HALL, DOME, sdPoly, grow, noise, hsh, clamp, sstep, lerp } from './lib.js';
import { coldAt } from './frost.js';

// (n: towards the town from the foot, y) for the wave at its full height
const PROFILE = [[-0.6, -3], [-0.9, 3], [-1.7, 9], [-1.5, 16], [0.3, 23], [4, 30], [9, 36], [15, 40.4], [19.5, 41.3], [22.3, 40], [23.6, 42.2], [22.2, 45.4], [18, 49.4], [11, 53], [3, 54.4], [-6, 52], [-14, 46], [-20, 37], [-24, 27], [-27, 16], [-29, 4], [-30, -3]];
const NS = 230, NP = 56;
const HALLW = grow(HALL, 1.7), CUT = 12.45;

export async function buildRock(pile) {
  const curve = new THREE.CatmullRomCurve3(FOOT.map((q) => new THREE.Vector3(q[0], q[2], q[1])), false, 'centripetal');
  const prof = new THREE.CatmullRomCurve3(PROFILE.map((q) => new THREE.Vector3(q[0], q[1], 0)), false, 'centripetal').getSpacedPoints(NP);
  const V = [], N = 2;
  for (let i = 0; i <= NS; i++) { await rest();
    const s = i / NS, p = curve.getPointAt(s), a = curve.getPointAt(Math.max(0, s - 0.004)), b = curve.getPointAt(Math.min(1, s + 0.004));
    const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
    const h = p.y * (1 + 0.075 * Math.sin(s * 47) + 0.05 * Math.sin(s * 113 + 1)), beak = Math.exp(-(((p.x + 14) / 5.5) ** 2)) * sstep(-4, -14, p.z);
    const row = [];
    for (let j = 0; j <= NP; j++) {
      const q = prof[j], u = prof[Math.max(0, j - 1)], w = prof[Math.min(NP, j + 1)], ex = w.x - u.x, ey = w.y - u.y, el = Math.hypot(ex, ey) || 1;
      const out = [ey / el, -ex / el];   // (the profile runs foot, face, lip, back: this points out of the rock)
      let n = q.x * (q.x > 0 ? h * (1 + 0.27 * beak) : (j > NP / 2 ? h : 1)), y = q.y > 0 ? q.y * h : q.y;
      const x = p.x + nx * n, z = p.z + nz * n;
      const st = y / 4.2 + noise(x * 0.05, 0, z * 0.05) * 1.2, fr = st - Math.floor(st);
      let d = noise(x * 0.085, y * 0.07, z * 0.085) * 2.6 + noise(x * 0.23 + 9, y * 0.16, z * 0.23) * 1.4 + noise(x * 0.6, y * 0.5, z * 0.6) * 0.35 - (fr < 0.24 ? 0.9 : -0.2);
      d *= sstep(-3, 2, y) * 0.75 + 0.25;
      n += out[0] * d; y += out[1] * d * 0.7;
      if (j < NP * 0.3 && y < 15) n = Math.min(n, 0.6);           // nothing into the backs of the houses
      let X = p.x + nx * n, Z = p.z + nz * n;
      // out of the casino's way: up over the hall and over the dome
      if (y < 11.6 && sdPoly(HALLW, X, Z) < 0) y = 11.6 + hsh(i, j) * 0.6;
      const dd = Math.hypot(X - DOME[0], Z - DOME[1]); if (dd < 10.5) { const top = 14 + Math.sqrt(Math.max(0, 10.5 * 10.5 - dd * dd)) * 1.05; if (y < top && y > 2) y = top; }
      if (y < 9 && Math.hypot(X - 2, Z + 40.6) < 5.6) y = 9;
      row.push([X, y, Z]);
    }
    V.push(row);
  }
  const band = ['#dcab8c', '#c4857c', '#a8707e', '#d29a84', '#8d6080'].map((c) => new THREE.Color(c)), grass = new THREE.Color('#6f8a46'), dry = new THREE.Color('#a89448'), ice = ['#a9d3ea', '#78b0da', '#97c6e4'].map((c) => new THREE.Color(c)), dark = new THREE.Color('#5a3a5c');
  const P = [], C = [], ledges = [], unders = [], e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const tri = (a, b, c) => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); e1.cross(e2); const len = e1.length(); if (len < 1e-4) return; e1.divideScalar(len);
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3, r = hsh(Math.round(x * 3), Math.round(y * 3), Math.round(z * 3));
    const q = band[Math.floor(y / 3.1 + noise(x * 0.05, 0, z * 0.05) * 1.6 + 40) % 5].clone(); q.lerp(band[(Math.floor(y / 1.1 + 7) % 5 + 5) % 5], 0.18);
    const up = e1.y, cold = coldAt(x, y, z);
    if (up < -0.3) { q.lerp(dark, 0.45); unders.push([x, y, z]); }
    if (up > 0.6 && y > 2.5 && r < 0.93 && cold < 0.22 + r * 0.1) { q.copy(noise(x * 0.12, z * 0.12) > 0.1 ? dry : grass).multiplyScalar(0.85 + r * 0.3); if (y > 6 && r < 0.3) ledges.push([x, y, z]); } else if (up > 0.6 && y > 6 && r < 0.3) ledges.push([x, y, z]);
    // frozen round the mammoth, and less and less towards the town (frost.js; the snow on it and the rime down it are the shader's)
    { const k = cold + noise(x * 0.11, y * 0.09, z * 0.11) * 0.22 * (1 - cold); if (k > 0.08) q.lerp(ice[Math.floor(y / 2.6 + noise(x * 0.1, 0, z * 0.1) * 2 + 30) % 3], sstep(0.08, 0.6, k) * (up < -0.3 ? 0.9 : 0.96)); }
    q.multiplyScalar(0.94 + r * 0.12);
    // over the hall and its dome nothing of the rock may hang below the roof: such a triangle is cut at the roof's height
    const low = Math.min(a[1], b[1], c[1]); if (low < CUT && [[1 / 3, 1 / 3], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8], [0.45, 0.45], [0.05, 0.5], [0.5, 0.05]].some(([u, v]) => { const w = 1 - u - v, X = a[0] * w + b[0] * u + c[0] * v, Z = a[2] * w + b[2] * u + c[2] * v; return sdPoly(HALL, X, Z) < 0.4; })) {
      const poly = [], T = [a, b, c]; for (let i = 0; i < 3; i++) { const s = T[i], e = T[(i + 1) % 3]; if (s[1] >= CUT) poly.push(s); if ((s[1] >= CUT) !== (e[1] >= CUT)) { const t = (CUT - s[1]) / (e[1] - s[1]); poly.push([s[0] + (e[0] - s[0]) * t, CUT, s[2] + (e[2] - s[2]) * t]); } }
      for (let i = 1; i + 1 < poly.length; i++) { P.push(...poly[0], ...poly[i], ...poly[i + 1]); C.push(q); } return; }
    P.push(...a, ...b, ...c); C.push(q);
  };
  for (let i = 0; i < NS; i++, await rest()) for (let j = 0; j < NP; j++) { tri(V[i][j], V[i + 1][j], V[i + 1][j + 1]); tri(V[i][j], V[i + 1][j + 1], V[i][j + 1]); }
  // its two ends, each cut into triangles that don't lie on one another: a fan from the middle folded over itself in the curl of the wave, and the two layers in one plane flickered (his 30 Dec: "the wall there is shimmering")
  for (const i of [0, NS]) { const R = V[i], a = R[0], b = R[Math.floor(NP / 2)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, f = R.map((v) => new THREE.Vector2(((v[0] - a[0]) * (b[0] - a[0]) + (v[2] - a[2]) * (b[2] - a[2])) / l, v[1])); for (const [p, q, s] of THREE.ShapeUtils.triangulateShape(f, [])) if (i) tri(R[p], R[s], R[q]); else tri(R[p], R[q], R[s]); }
  for (let n = 0; n < C.length; n += 1500, await rest()) pile.tris(P.slice(n * 9, (n + 1500) * 9), C.slice(n, n + 1500), { m: 'rock' });   // (in lots: each corner belongs to one triangle, so nothing changes)
  // the sea stacks
  for (const [x, z, h, r] of STACKS) {
    const g = new THREE.CylinderGeometry(r * 0.4, r * 1.1, h + 3, 11, 9), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + noise(p.getX(i) * 0.4 + x, p.getY(i) * 0.35, p.getZ(i) * 0.4 + z) * 0.45; p.setXYZ(i, p.getX(i) * k + (p.getY(i) / h) * 2, p.getY(i), p.getZ(i) * k); }
    pile.add(g.toNonIndexed(), x < 0 ? '#9cc4dc' : '#b0747a', { x, y: h / 2 - 1.5, z, m: 'rock' });
    pile.ico(r * 0.42, x < 0 ? '#e8f4fc' : '#6f8a46', x + 1.6, h - 0.1, z, { sy: 0.4, m: x < 0 ? 'snow' : 'leaf' }, 1);
  }
  // where the water comes over: the lip nearest x = -14
  let lip = null;
  for (let i = 0; i <= NS; i++) { const v = V[i]; for (let j = 0; j <= NP; j++) if (v[j][1] > 30 && Math.abs(v[j][0] + 14) < 1.6 && (!lip || v[j][2] > lip.z)) lip = { x: v[j][0], y: v[j][1], z: v[j][2], i, j }; }
  const stream = []; if (lip) for (let j = Math.min(NP, lip.j + 7); j >= lip.j; j--) stream.push(V[lip.i][j]);
  // how high the rock is at a spot, seen from above (sketch units; -9: it isn't there)
  const top = (x, z) => { let best = -9; for (let i = 0; i < P.length; i += 9) { const ax = P[i], az = P[i + 2], bx = P[i + 3], bz = P[i + 5], cx = P[i + 6], cz = P[i + 8]; if ((ax > x && bx > x && cx > x) || (ax < x && bx < x && cx < x) || (az > z && bz > z && cz > z) || (az < z && bz < z && cz < z)) continue; const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < 0 || v < 0 || u + v > 1) continue; best = Math.max(best, u * P[i + 1] + v * P[i + 4] + (1 - u - v) * P[i + 7]); } return best; };
  return { lip, stream, ledges, unders, top, tris: P.length / 9 };
}

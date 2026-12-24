// ONE SKIN (the looks round, 22 Dec): an animal's body as a single smooth surface. Round parts (ellipsoids, limbs with two radii) melt into each other and a grid is
// drawn over what they make together (surface nets: a point in each cell the skin passes through), with the skin's own normals and a colour that runs from part to part.
//   blob([{ at: [x, y, z], r: [rx, ry, rz], c, k?, rz? } | { a: [x, y, z], b: [x, y, z], ra, rb, c, k? }], { cell, k, paint }) -> a BufferGeometry with colours
//   k: how far two parts melt (m); paint(x, y, z, colour): the last word on a point's colour (stripes, a bib)
import * as THREE from 'three';
import { Q } from '../mats.js';
export function blob(parts, { cell = 0.012, k = 0.02, paint = null } = {}) {
  if (Q.low) cell *= 1.45;
  const P = parts.map((q) => { const c = new THREE.Color(q.c); if (q.at) { const z = q.rz || 0; return { e: 1, x: q.at[0], y: q.at[1], z: q.at[2], r: q.r, m: Math.min(...q.r), cs: Math.cos(-z), sn: Math.sin(-z), c, k: q.k ?? k }; } const d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]]; return { e: 0, a: q.a, d, l: d[0] * d[0] + d[1] * d[1] + d[2] * d[2], ra: q.ra, rb: q.rb ?? q.ra, c, k: q.k ?? k }; });
  const one = (q, x, y, z) => { if (q.e) { let X = x - q.x, Y = y - q.y; const Z = z - q.z; if (q.sn) { const t = X * q.cs - Y * q.sn; Y = X * q.sn + Y * q.cs; X = t; } X /= q.r[0]; Y /= q.r[1]; const Zr = Z / q.r[2], l = Math.sqrt(X * X + Y * Y + Zr * Zr); return (l - 1) * q.m * (l > 1 ? Math.min(2.2, l) : 1); } const px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], t = Math.max(0, Math.min(1, (px * q.d[0] + py * q.d[1] + pz * q.d[2]) / (q.l || 1))); const ax = px - q.d[0] * t, ay = py - q.d[1] * t, az = pz - q.d[2] * t; return Math.sqrt(ax * ax + ay * ay + az * az) - (q.ra + (q.rb - q.ra) * t); };
  const F = (x, y, z) => { let d = 9; for (const q of P) { const e = one(q, x, y, z), h = Math.max(0, q.k - Math.abs(d - e)) / q.k; d = Math.min(d, e) - h * h * q.k * 0.25; } return d; };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const q of P) for (let i = 0; i < 3; i++) { const c = q.e ? [q.x, q.y, q.z][i] : 0, m = q.e ? (q.sn ? Math.max(q.r[0], q.r[1]) : q.r[i]) : Math.max(q.ra, q.rb); lo[i] = Math.min(lo[i], q.e ? c - m : Math.min(q.a[i], q.a[i] + q.d[i]) - m); hi[i] = Math.max(hi[i], q.e ? c + m : Math.max(q.a[i], q.a[i] + q.d[i]) + m); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 4), o = lo.map((v) => v - cell * 1.5), nx = n[0], ny = n[1], nz = n[2], V = new Float32Array(nx * ny * nz), at = (i, j, l) => i + nx * (j + ny * l);
  // (far from the skin one value does for a block of 4 x 4 x 4: only the blocks the skin can pass through are worked out point by point)
  const far = cell * 4.4; for (let L = 0; L < nz; L += 4) for (let J = 0; J < ny; J += 4) for (let I = 0; I < nx; I += 4) { const d = F(o[0] + (I + 1.5) * cell, o[1] + (J + 1.5) * cell, o[2] + (L + 1.5) * cell), all = Math.abs(d) < far; for (let l = L; l < Math.min(nz, L + 4); l++) for (let j = J; j < Math.min(ny, J + 4); j++) for (let i = I; i < Math.min(nx, I + 4); i++) V[at(i, j, l)] = all ? F(o[0] + i * cell, o[1] + j * cell, o[2] + l * cell) : d; }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [], C = new THREE.Color(), e = cell * 0.4, v = new Float32Array(8);
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0; let neg = 0; for (let q = 0; q < 8; q++) { v[q] = V[at(i + (q & 1), j + ((q >> 1) & 1), l + (q >> 2))]; if (v[q] < 0) neg++; } if (!neg || neg === 8) continue;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) { if (q & b) continue; const r = q | b; if ((v[q] < 0) === (v[r] < 0)) continue; const t = v[q] / (v[q] - v[r]); sx += (q & 1) + (b === 1 ? t : 0); sy += ((q >> 1) & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); m++; }
    if (!m) continue; const x = o[0] + (i + sx / m) * cell, y = o[1] + (j + sy / m) * cell, z = o[2] + (l + sz / m) * cell; id[at(i, j, l)] = pos.length / 3; pos.push(x, y, z);
    const gx = F(x + e, y, z) - F(x - e, y, z), gy = F(x, y + e, z) - F(x, y - e, z), gz = F(x, y, z + e) - F(x, y, z - e), L = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; nor.push(gx / L, gy / L, gz / L);
    let w = 0; C.setRGB(0, 0, 0); for (const q of P) { const s = Math.exp(-Math.max(-0.02, one(q, x, y, z)) * 170); C.r += q.c.r * s; C.g += q.c.g * s; C.b += q.c.b * s; w += s; } C.multiplyScalar(1 / w); if (paint) paint(x, y, z, C); const sh = 0.80 + 0.20 * (gy / L * 0.5 + 0.5); col.push(C.r * sh, C.g * sh, C.b * sh);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = V[at(i, j, l)] < 0;
    if (s !== V[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], s);
    if (s !== V[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], s);
    if (s !== V[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return g;
}

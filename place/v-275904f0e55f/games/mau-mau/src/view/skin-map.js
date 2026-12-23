// HOW FAR HIS SKIN IS FROM THE MIDDLE OF HIM (round 3, 22 Dec): a person's trunk as two little globes (chest, belly), each a table of radii read off his own
// sculpted body, clothes and all, once when he sits down (people.js). What an arm must stay out of (clear.js): the rig's two ellipsoids from before the bodies were
// sculpted are up to 6 cm inside a jacket.
import * as THREE from 'three';
const NA = 24, NB = 14, V = THREE.Vector3, _q = new V();
const cell = (x, y, z, L) => { const j = Math.min(NB - 1, Math.floor(Math.acos(Math.max(-1, Math.min(1, y / L))) / Math.PI * NB)), a = Math.atan2(x, z); return j * NA + Math.min(NA - 1, Math.floor((a < 0 ? a + 2 * Math.PI : a) / (2 * Math.PI) * NA)); };
export function skinMap(geo, bind, B) {
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, C = geo.attributes.aCode, out = {};
  for (const [name, bi, c, r] of [['chest', 2, B.chestC, B.chestR], ['belly', 1, B.bellyC, B.bellyR]]) {
    const R = new Float32Array(NA * NB), n = new Uint16Array(NA * NB), inv = bind[bi].clone().invert(); let max = 0;
    for (let i = 0; i < P.count; i++) { if (SI.getX(i) !== bi || SW.getX(i) < 0.5 || (C && C.getX(i) > 4)) continue; _q.fromBufferAttribute(P, i).applyMatrix4(inv).sub(c); const L = _q.length(); if (L < 1e-4) continue; const k = cell(_q.x, _q.y, _q.z, L); R[k] += L; n[k]++; }
    for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const k = j * NA + i, th = (j + 0.5) / NB * Math.PI, ph = (i + 0.5) / NA * 2 * Math.PI, e = 1 / Math.hypot(Math.sin(th) * Math.sin(ph) / r.x, Math.cos(th) / r.y, Math.sin(th) * Math.cos(ph) / r.z); R[k] = n[k] > 2 ? Math.min(R[k] / n[k], e * 1.5 + 0.02) : e; if (R[k] > max) max = R[k]; }
    out[name] = { c, R, max };
  }
  return out;
}
// how deep a ball at world x y z, radius r, is in it (inv: its frame's inverse)
export function skinDepth(M, inv, x, y, z, r) {
  const e = inv.elements, a = e[0] * x + e[4] * y + e[8] * z + e[12] - M.c.x, b = e[1] * x + e[5] * y + e[9] * z + e[13] - M.c.y, d = e[2] * x + e[6] * y + e[10] * z + e[14] - M.c.z, L = Math.sqrt(a * a + b * b + d * d);
  if (L > M.max + r) return 0; if (L < 1e-4) return M.max; const q = M.R[cell(a, b, d, L)] + r - L; return q > 0 ? q : 0;
}

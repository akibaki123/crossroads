// A TOP WORN OUTSIDE HIS TROUSERS (more-bodies.js, `hem`). Mau Mau's shirt ends at the hip of a sitting man; standing, the same cloth runs on over the tops of his legs, so its pattern,
// weave and folds go on to the edge. Nothing is added but the turned-under edge (walker.js).
import * as THREE from 'three';
import { shoot, sm, mix } from '../../../mau-mau/src/view/sculpt.js';
const PI = Math.PI, N = 0.8;
export function drape(B, G, spec, look, f, HIP, puff) {
  const y1 = HIP - 0.066, yT = HIP + 0.19, y0 = HIP - 0.036, zf = Math.max(B.bellyC.z + B.bellyR.z, 0.116, G.tr * 1.18) + 0.007, zb = -Math.max(0.15, G.tr * 1.2 + 0.03), cz = (zf + zb) / 2, rz = (zf - zb) / 2;
  const rx = Math.max(B.bellyR.x, B.hipR || 0, B.legX ? 0 : G.lx + G.tr * 1.18) + 0.007, ph = B.shW * 40, soft = look.collar === 'biker' ? 0.35 : 1;
  // the seat of a sitting body, tucked in now that he stands
  const back = -Math.max(0.215, 0.07 + B.bellyR.z * 0.95), k = back < -0.138 ? 0.038 / (-back - 0.1) : 1, tuck = (y, z) => z < -0.1 && y < HIP + 0.34 ? -0.1 + (z + 0.1) * mix(k, 1, sm(HIP + 0.1, HIP + 0.34, y)) : z;
  const hang = (a) => { const s = Math.abs(Math.sin(a)) / rx, c = Math.abs(Math.cos(a)) / rz; return (s ** (2 / N) + c ** (2 / N)) ** (-N / 2); };
  const fold = (a) => soft * (0.0045 * Math.sin(a * 7 + ph) + 0.003 * Math.sin(a * 12 + ph * 2.3));   // m: the cloth's own waves at the edge
  // where the cloth is, seen from his middle: angle, height -> how far out
  const skin = (a, y) => shoot(f, 0, y, cz, Math.sin(a), 0, Math.cos(a), 0.7), T = new Map(), top = (a) => { const q = Math.round(a * 400); let r = T.get(q); if (r === undefined) { const s = Math.sin(a), c = Math.cos(a), d = skin(a, yT); r = Math.hypot(s * d, tuck(yT, cz + c * d) - cz); T.set(q, r); } return r; };
  const out = (a, t) => mix(top(a), hang(a) * mix(0.97, 1, t), sm(0, 0.8, t)) + fold(a) * t * t;
  const ring = (a, r, p) => { const d = (puff ? hang(a) : out(a, 1)) * r; p.set(Math.sin(a) * d, y1, cz + Math.cos(a) * d); };
  const shape = (t, n0, skip) => {
    for (let i = 0; i < n0; i++) { const j = i * 3, y = t[j + 1]; if (skip(i) || y < HIP - 0.2) continue; const x = t[j], z = t[j + 2];
      if (puff || y >= yT) { t[j + 2] = tuck(y, z); if (puff && y < HIP + 0.085) { const zz = t[j + 2] - cz, a = Math.atan2(x, zz), r = Math.hypot(x, zz), m = hang(a) * mix(0.86, 1.15, sm(HIP + 0.035, HIP + 0.085, y)); if (r > m) { t[j] = x * m / r; t[j + 2] = cz + zz * m / r; } } continue; }
      const a = Math.atan2(x, z - cz), q = (yT - y) / (yT - y0), h = Math.max(-0.05, Math.min(0.05, Math.hypot(x, z - cz) - skin(a, Math.max(y, y0)))), r = out(a, Math.min(1, q)) + h; t[j] = Math.sin(a) * r; t[j + 1] = q <= 1 ? mix(yT, y1, q) : y1 + (y0 - y); t[j + 2] = cz + Math.cos(a) * r; }
    // whatever of his trousers is under it stays under it
    for (let i = n0; i < t.length / 3; i++) { const j = i * 3, y = t[j + 1]; if (y < y1 + 0.008) continue; const x = t[j], z = t[j + 2] - cz, a = Math.atan2(x, z), r = Math.hypot(x, z), m = (puff ? hang(a) : out(a, Math.max(0, Math.min(1, (yT - y) / (yT - y1))))) - 0.008; if (r > m) { t[j] = x * m / r; t[j + 2] = cz + z * m / r; } }
  };
  // the light on it, worked out again where the cloth moved
  const normals = (g) => {
    if (puff) return; const P = g.attributes.position, Q = g.attributes.normal, ix = g.index.array, S = new Map(), id = new Int32Array(P.count).fill(-1), A = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = [];
    const key = (i) => { if (id[i] >= 0) return id[i]; const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`; let n = S.get(k); if (n === undefined) { n = M.length; M.push(new THREE.Vector3()); S.set(k, n); } return (id[i] = n); };
    for (let i = 0; i < ix.length; i += 3) { const u = ix[i], v = ix[i + 1], w = ix[i + 2]; if (Math.min(P.getY(u), P.getY(v), P.getY(w)) > yT + 0.05 || Math.max(P.getY(u), P.getY(v), P.getY(w)) < y1 - 0.03) continue; A.fromBufferAttribute(P, u); b.fromBufferAttribute(P, v).sub(A); c.fromBufferAttribute(P, w).sub(A); b.cross(c); for (const q of [u, v, w]) M[key(q)].add(b); }
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (id[i] < 0 || y > yT + 0.03 || y < y1 - 0.02) continue; A.copy(M[id[i]]); if (A.lengthSq() < 1e-16) continue; A.normalize(); b.fromBufferAttribute(Q, i); if (A.dot(b) < 0) continue; A.lerp(b, sm(yT, yT + 0.03, y)).normalize(); Q.setXYZ(i, A.x, A.y, A.z); }
  };
  return { ring, shape, normals, y1 };
}

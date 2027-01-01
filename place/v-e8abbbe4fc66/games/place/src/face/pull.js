// WHAT IS UNDER THE MOUSE AND WHERE IT CAN GO: the parts of a face one can take hold of, and a pull on the screen turned into the record's own numbers.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const PARTS = ['nose', 'eye', 'brow', 'ear', 'mouth', 'chin', 'jaw', 'cheek', 'crown'];
// what the wheel does over each
export const WHEEL = { nose: ['noseW'], eye: ['eyeSize'], brow: ['browSize'], ear: ['earSize'], mouth: ['lips'], chin: ['chin'], jaw: ['jaw'], cheek: ['cheeks'], crown: ['headW', 'headH'] };

// p: a spot on the head (its own frame, metres), L: live.js Live -> { part, sx } sx: his left 1, right -1
export function partAt(L, h) {
  const { B, P } = L, c = B.headC, r = B.headR3, F = P.face, H = P.head, x = (h.p.x - c.x) / r.x, y = (h.p.y - c.y) / r.y, z = (h.p.z - c.z) / r.z, ax = Math.abs(x), sx = x < 0 ? -1 : 1, er = F.er * 1.06, ey = F.ey + sx * F.dy, my = F.mY, N = H.nose, W = r.x / B.headR, hy = r.y / B.headR;
  const E = L.S.H.ear, es = E[0]; if (h.code !== 5 && ax > 0.78 && z < 0.45 && y < E[1] + es * 1.5 && y > E[1] - es * 1.5 && Math.abs(L.S.f(h.p.x, h.p.y, h.p.z)) > 0.0025) return { part: 'ear', sx };
  if (z > 0.15 && ax < N.r * N.w * 1.35 + 0.05 && y < N.y + N.len * 0.8 && y > N.y - N.r * N.h - 0.06) return { part: 'nose', sx };
  if (z > 0 && Math.hypot((ax - F.ex) * W / er, (y - ey) * hy / er) < 1.12) return { part: 'eye', sx };
  if (z > 0 && Math.abs(y - (ey + er * 1.05 * F.bY / hy)) < Math.max(0.1, F.bTh * 1.5) && Math.abs(ax - F.ex) * W < F.bLen + 0.08) return { part: 'brow', sx, inner: ax < F.ex };
  if (z > 0.2 && Math.abs(x - F.mx) * W < 0.4 * F.mW + 0.05 && Math.abs(y - my) < 0.07 + F.lu + F.ll) return { part: 'mouth', sx, up: y > my };
  if (y < my - 0.05 && ax < 0.36 && z > 0) return { part: 'chin', sx }; if (y < -0.42 && y > -1.3) return { part: h.code === 5 && z < -0.2 ? 'crown' : 'jaw', sx };
  if (y < 0.12 && z > 0.05 && ax > 0.2) return { part: 'cheek', sx }; return { part: 'crown', sx };
}

// where each number moves the spot he holds: metres in the head's frame for the whole way 0 to 1
export function waysOf(L, q) {
  const { B, P } = L, r = B.headR3, R = B.headR, s = q.sx, es = P.head.ear[0] * R;
  switch (q.part) {
    case 'nose': return { noseL: V(0, -0.27 * r.y, 0), noseW: V(s * 0.2 * r.x, 0, 0), noseOut: V(0, 0, 0.44 * R) };
    case 'eye': return { eyeGap: V(s * 0.38 * r.x, 0, 0), eyeY: V(0, 0.36 * r.y, 0) };
    case 'brow': return { browTilt: V(0, (q.inner ? -1 : 1) * 0.024, 0) };
    case 'ear': return { earSize: V(s * 0.17 * R, 0.33 * R, -0.08 * R), earOut: V(s * (0.5 * es + 0.018), 0, 0.5 * es + 0.012) };
    case 'mouth': return { mouthW: V(s * 0.26 * R, 0, 0), lips: V(0, (q.up ? 1 : -1) * 0.12 * R, 0) };
    case 'chin': return { chin: V(0, -0.36 * r.y, 0.26 * R), jaw: V(s * 0.3 * r.x, 0, 0) };
    case 'jaw': return { jaw: V(s * 0.5 * r.x, 0, 0), chin: V(0, -0.36 * r.y, 0) };
    case 'cheek': return { cheeks: V(s * 0.3 * r.x, 0, 0.2 * R) };
    default: return { headW: V(s * 0.39 * R, 0, 0), headH: V(0, 0.75 * R, 0) };
  }
}
// parts in the middle of a face go wider whichever way they are pulled
export const middle = (part) => part === 'nose' || part === 'mouth' || part === 'chin' || part === 'crown';

// the ways as they look on the screen: px for the whole way, those that point at the eye left out
export function onScreen(L, p, ways, toPx) { const o = {}, a = toPx(L.toWorld(p)); for (const k in ways) { const v = ways[k], b = toPx(L.toWorld(p.clone().add(v))), x = b.x - a.x, y = b.y - a.y, full = v.length() * a.pxm; if (Math.hypot(x, y) > 0.33 * full) o[k] = [x, y]; } return { at: a, ways: o }; }
// a pull of (dx, dy) px -> how far each number goes: the held spot stays under the mouse as well as it can
export function solve(W, dx, dy) {
  const K = Object.keys(W), n = K.length, lam = 60; if (!n) return {}; if (n === 1) { const [a, b] = W[K[0]]; return { [K[0]]: (a * dx + b * dy) / (a * a + b * b + lam) }; }
  const A = K.map((i) => K.map((j) => W[i][0] * W[j][0] + W[i][1] * W[j][1] + (i === j ? lam : 0))), y = K.map((i) => W[i][0] * dx + W[i][1] * dy);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; y[j] -= f * y[i]; }
  const o = {}; for (let i = n - 1; i >= 0; i--) { let v = y[i]; for (let k = i + 1; k < n; k++) v -= A[i][k] * o[K[k]]; o[K[i]] = v / A[i][i]; } return o;
}
export const held = (start, d) => { const o = {}; for (const k in d) o[k] = clamp(start[k] + d[k], 0, 1); return o; };

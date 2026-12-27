// A HAND ON THE BALL, fitted to the ball: the palm lies on it, every finger is closed bone by bone till it touches, the thumb is turned till it does. No finger inside it, none in the air (check.mjs "coin basket").
import * as THREE from 'three';
import { handBones, FING, THUMB, newBones } from '../../../../../../mau-mau/src/view/hand-rig.js';
import { POSES } from '../../../../../../mau-mau/src/view/youarm.js';
import { R } from './ball.js';
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), B = newBones();
// how far a bone's skin is from the ball (its middle at c, the hand's own frame); minus: inside
const seg = (b, l, r0, r1, c, k) => { _a.set(0, 0, 0).applyMatrix4(b); _b.set(0, 0, l * k).applyMatrix4(b); let m = 9; for (let i = 0; i <= 5; i++) { const u = i / 5, x = _a.x + (_b.x - _a.x) * u - c[0], y = _a.y + (_b.y - _a.y) * u - c[1], z = _a.z + (_b.z - _a.z) * u - c[2]; m = Math.min(m, Math.hypot(x, y, z) - R - (r0 + (r1 - r0) * u) * k); } return m; };
export function gaps(pose, c, k) { handBones(pose, k, B); const o = { fing: [], thumb: [], palm: 9 }; FING.forEach((F, f) => o.fing.push([0, 1, 2].map((j) => seg(B[1 + f * 3 + j], F.l[j], F.r[j], F.r[j + 1], c, k)))); o.thumb = [0, 1, 2].map((j) => seg(B[13 + j], THUMB.l[j], THUMB.r[j], THUMB.r[j + 1], c, k)); for (const x of [0.024, 0, -0.022]) for (let i = 0; i <= 8; i++) { const z = 0.012 + 0.073 * i / 8; o.palm = Math.min(o.palm, Math.hypot(x * k - c[0], -0.001 * k - c[1], z * k - c[2]) - R - 0.0165 * k); } return o; }
const GAP = 0.001, got = new Map();
// { name (of the pose, for a hand of this size), at (the ball's middle in the hand's frame, a right hand) }
export function gripOf(k = 1) {
  const key = k.toFixed(2); let g = got.get(key); if (g) return g; k = +key; const p = Float32Array.from(POSES.open), c = [0.004 * k, 0, 0.082 * k]; p[12] = 1.9;
  c[1] = -R; for (let i = 0; i < 200 && gaps(p, c, k).palm < GAP; i++) c[1] -= 0.0005;
  for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) { const i = f * 3 + j; p[i] = j ? -0.05 : -0.5; for (; p[i] < 1.4; p[i] += 0.01) if (gaps(p, c, k).fing[f][j] < GAP) { p[i] -= 0.01; break; } }
  // the thumb: out to the side, as near as it can lie
  let best = null, m = 9; for (const y of [1.05, 1.2, 1.32]) for (let x = -0.3; x < 1.3; x += 0.06) for (const z of [-0.8]) { p[13] = y; p[14] = x; p[15] = z; p[16] = p[17] = 0.05; let t = gaps(p, c, k).thumb; if (t[0] < 0) continue; for (const j of [1, 2]) for (let n = 0; n < 60; n++) { if (gaps(p, c, k).thumb[j] < GAP) { p[15 + j] -= 0.02; break; } p[15 + j] += 0.02; } t = gaps(p, c, k).thumb; const bad = Math.max(0, -t[1]) + Math.max(0, -t[2]), w = t[1] + t[2] * 2 + bad * 50 + 0.02 * Math.abs(p[16]) + 0.02 * Math.abs(p[17]) + 0.01 * (1.35 - y); if (w < m) { m = w; best = [p[13], p[14], p[15], p[16], p[17]]; } }
  if (best) for (let i = 0; i < 5; i++) p[13 + i] = best[i]; const name = 'lopta' + key; POSES[name] = p; g = { name, at: c, pose: p }; got.set(key, g); return g;
}
// where the ball lies in a drawn hand (u: gait.js's arm.out)
export const inHand = (u, g, o) => o.copy(u.W).addScaledVector(u.X, g.at[0]).addScaledVector(u.Y, g.at[1]).addScaledVector(u.Z, g.at[2]);

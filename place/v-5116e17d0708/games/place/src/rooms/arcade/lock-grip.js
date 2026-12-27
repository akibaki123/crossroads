// HOW A HAND HOLDS THE LOCK (sef.js): three fingertips on a ring, a fist round the handle. Found by tools/lock-grip-fit.mjs on the hand's own skin, measured by test/house-kod.mjs. Pure.
// The thing's frame: its axis is x (to the right as one looks at it), y up, z toward who looks; the ring is touched straight in front (0 0 R), the handle is round its middle. A right hand, wrist at its origin (hand-rig.js).
import * as THREE from 'three';
import { handBase, handBones, POSES } from '../../../../mau-mau/src/view/youarm.js';
import { skinHand } from '../../../../mau-mau/src/view/hand-rig.js';
export const R = 0.082, BAR = 0.0135;   // m: a ring's radius, the handle's
export const K0 = { ring: 0.95, bar: 0.92 };   // the size of hand each was fitted at
export const GRIPS = {
  ring: { pose: [0.252, 0.583, 0.385, 0.273, 0.871, 0.383, 0.596, 0.235, 0.22, 0.445, 0.432, 0.231, 0.122, 0.332, 0.243, -1.468, 0.158, 0.021], turn: [-0.045, -0.067, 0.082], at: [0.0019, -0.0068, 0.2358] },
  bar: { pose: [1.158, 1.478, 0.993, 1.328, 1.738, 0.987, 1.138, 1.737, 0.987, 0.504, 1.418, 0.537, 0.152, -0.586, 1.397, -1.761, 0.466, 0.041], turn: [-0.106, 0.029, -0.107], at: [-0.0022, 0.0473, 0.0545] },
};
const EL = { ring: 0.42, bar: 0.12 };   // how far the fingers point up before the fit's own turn
export function matrixOf(what, turn = GRIPS[what].turn, at = GRIPS[what].at, out = new THREE.Matrix4()) { const e = EL[what], Z = new THREE.Vector3(0, Math.sin(e), -Math.cos(e)), Y = new THREE.Vector3(0, Math.cos(e), Math.sin(e)), X = new THREE.Vector3().crossVectors(Y, Z); return out.makeBasis(X, Y, Z).premultiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn))).setPosition(...at); }
const cache = {}; export const M_OF = (what) => cache[what] || (cache[what] = matrixOf(what)); POSES.prsten = Float32Array.from(GRIPS.ring.pose); POSES.poluga = Float32Array.from(GRIPS.bar.pose);
export const NAME = { ring: 'prsten', bar: 'poluga' };
// the wrist of a hand k big: where it touches stays where it is, the rest grows away from it
export function wrist(what, k, out = new THREE.Vector3()) { const g = GRIPS[what].at, c = what === 'ring' ? R : 0, f = k / K0[what]; return out.set(g[0] * f, g[1] * f, c + (g[2] - c) * f); }
const digit = (b) => (b >= 13 ? 4 : b >= 1 ? Math.floor((b - 1) / 3) : -1);
// how a hand k big sits on it, metres: the deepest any skin is inside, how far each finger's nearest skin is off (thumb last). bones: a hand somewhere else (matrix M: from the hand to the thing), else the grip's own
export function measure(what, k = K0[what], { pose = GRIPS[what].pose, M = null, bones = null, P = null, detail = 1 } = {}) {
  const base = handBase(detail); if (!P) { P = new Float32Array(base.n * 3); skinHand(base, bones || handBones(pose, k), P, new Float32Array(base.n * 3), false, k); } if (!M) M = matrixOf(what).setPosition(wrist(what, k)); const e = M.elements, r = what === 'ring' ? R : BAR, near = [9, 9, 9, 9, 9]; let deep = 0, wall = 9;
  for (let i = 0; i < base.n; i++) { const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; if (c < -0.03) continue; const y = e[1] * a + e[5] * b + e[9] * c + e[13], z = e[2] * a + e[6] * b + e[10] * c + e[14], d = Math.hypot(y, z) - r; if (-d > deep) deep = -d; const q = digit(base.bone[i]); if (q >= 0 && Math.abs(d) < near[q]) near[q] = Math.abs(d); wall = Math.min(wall, z); }
  return { deep, near, wall };
}

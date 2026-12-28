// THE BOUNCER'S HAND ON THE CARD: one thing, one pose. The card's frame: its front face is z = 0 (toward who looks), its right edge x = 0, it lies to the left
// of that, THICK metres thick (at a hand of scale 1). The numbers are found by tools/start-grip-fit.mjs and measured by the check (measure). Pure: Node reads it.
import * as THREE from 'three';
import { handBase, handBones, THUMB, FING } from '../../../mau-mau/src/view/youarm.js';
import { skinHand } from '../../../mau-mau/src/view/hand-rig.js';

export const THICK = 0.006;
export const GRIP = { pose: [0.551, 0.647, 0.016, 0.665, 0.684, 0.009, 0.591, 0.931, 0.006, 1.363, 1.338, 0.377, 0.055, 0.18, 0.64, -2.55, -0.002, 0], turn: [0.422, -0.65, 0.6], at: [0.0797, -0.0189, 0.0172] };
// the turn the fit starts from: fingers (hand z) to the left and a little up, the back of the hand (y) away from who looks
const Z0 = new THREE.Vector3(-0.92, 0.39, 0).normalize(), Y0 = new THREE.Vector3(0, 0, -1), X0 = new THREE.Vector3().crossVectors(Y0, Z0);
export function matrixOf(turn = GRIP.turn, at = GRIP.at, out = new THREE.Matrix4()) {
  const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(turn[0], turn[1], turn[2]));
  return out.makeBasis(X0, Y0, Z0).premultiply(R).setPosition(at[0], at[1], at[2]);
}
// how the hand sits on the card, mm: the deepest any of its skin goes into the card, and how far each pad is off the face it lies on
// thick: another thing held the same way (the cosy room's book); M: a hand somewhere else, from the hand to the card
export function measure(pose = GRIP.pose, turn = GRIP.turn, at = GRIP.at, thick = THICK, M = matrixOf(turn, at)) {
  const base = handBase(1), P = new Float32Array(base.n * 3), N = new Float32Array(base.n * 3), B = handBones(pose, 1), v = new THREE.Vector3();
  skinHand(base, B, P, N, false, 1); let deep = 0, front = 9, back = 9; const near = [9, 9, 9, 9, 9];
  const digit = (b) => (b >= 13 ? 4 : b >= 1 ? Math.floor((b - 1) / 3) : -1);
  for (let i = 0; i < base.n; i++) {
    if (P[i * 3 + 2] < -0.03) continue; v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(M); if (v.x > 0.0005) continue;
    const inside = Math.min(-v.x, -v.z, v.z + thick); if (inside > deep) deep = inside;
    const d = digit(base.bone[i]); if (d < 0) continue; const off = d === 4 ? v.z : -thick - v.z; if (off > -0.003) near[d] = Math.min(near[d], Math.abs(off));
  }
  const mm = (x) => Math.round(x * 10000) / 10;
  return { deep: mm(deep), thumb: mm(near[4]), fingers: near.slice(0, 4).map(mm) };
}

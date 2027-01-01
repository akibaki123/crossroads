// HIS OWN HAND under the board with the fruit: the house's hand (hand-rig.js), flat, palm up. How near the board it may be is measured: the highest point of its palm lies on the board's underside, nothing of it is inside.
import * as THREE from 'three';
import { handBase, POSES } from '../../../../../mau-mau/src/view/youarm.js';
import { newBones, handBones, skinHand } from '../../../../../mau-mau/src/view/hand-rig.js';
import { mine } from '../../core/mine.js';
import { bar } from '../roulette-kit/stuff.js';
export function makeHand(mat) {
  const B = handBase(0), pos = new Float32Array(B.n * 3), nor = new Float32Array(B.n * 3), pose = Float32Array.from(POSES.flat); skinHand(B, handBones(pose, 0.95, newBones()), pos, nor, false, 0.95);
  let up = 0; for (let i = 0; i < B.n; i++) up = Math.min(up, pos[i * 3 + 1]);   // (y is the back of the hand: the palm's highest point is the lowest y)
  const sleeve = [bar([0, 0, 0.015], [0.0, 0.016, -0.17], 0.029, mine('skin', '#d99c74'), 'leather', 12), bar([0, 0.014, -0.135], [0.0, 0.05, -0.7], 0.056, mine('cloth', '#34445e'), 'felt', 14)], skin = new THREE.Color(mine('skin', '#d99c74')), n = B.index.length, tot = n + sleeve.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(tot * 3), N = new Float32Array(tot * 3), C = new Float32Array(tot * 3), O = new Float32Array(tot * 3);
  for (let i = 0; i < n; i++) { const v = B.index[i]; for (let k = 0; k < 3; k++) { P[i * 3 + k] = pos[v * 3 + k]; N[i * 3 + k] = nor[v * 3 + k]; } C[i * 3] = skin.r * B.tint[v * 3]; C[i * 3 + 1] = skin.g * B.tint[v * 3 + 1]; C[i * 3 + 2] = skin.b * B.tint[v * 3 + 2]; O[i * 3 + 1] = 0.6; }
  let o = n * 3; for (const g of sleeve) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); C.set(g.attributes.color.array, o); O.set(g.attributes.aOf.array, o); o += g.attributes.position.array.length; g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C], ['aOf', O]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3)); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.matrixAutoUpdate = false; const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), W = new THREE.Vector3();
  return { mesh, palm: up, under(m, thick = 0.022) { // m: the board's matrix (its floor at z 0, +y its far end); he comes from the right and from below
    m.extractBasis(X, Y, Z); W.setFromMatrixPosition(m).addScaledVector(Z, -thick + up).addScaledVector(Y, -0.25).addScaledVector(X, 0.165); const back = Z.clone().negate(), along = Y.clone().multiplyScalar(0.78).addScaledVector(X, -0.626), side = new THREE.Vector3().crossVectors(back, along); mesh.matrix.makeBasis(side, back, along).setPosition(W); }, dispose() { mesh.removeFromParent(); g.dispose(); } };
}

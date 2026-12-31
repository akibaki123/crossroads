// His own arm over the chest: the house's hand (hand-rig.js) with a coin between thumb and two fingers. The coin's place and axis are the physics' (pool.js: GRIP, ARM); the hand is set to it, so what he lets go is what falls.
import * as THREE from 'three';
import { handBase, POSES } from '../../../../../mau-mau/src/view/youarm.js';
import { newBones, handBones, skinHand, handPoint } from '../../../../../mau-mau/src/view/hand-rig.js';
import { piece, OF } from '../shine-kit/stuff.js';
import { mine } from '../../core/mine.js';
import { ARM, R0 } from './pool.js';
export function makeHand(mat, { pose = 'cigar', k = 1.25, skin: hue = mine('skin', '#d99c74'), sleeve = 1.5, cloth = mine('cloth', '#2b5a86') } = {}) {
  const B = handBase(0), pos = new Float32Array(B.n * 3), nor = new Float32Array(B.n * 3), bones = newBones(); skinHand(B, handBones(POSES[pose], k, bones), pos, nor, false, k); const pinch = handPoint(bones, 'pinch', k).clone();
  let palm = 0; for (let i = 0; i < B.n; i++) palm = Math.min(palm, pos[i * 3 + 1]);
  const parts = [piece(new THREE.CylinderGeometry(0.031 * k, 0.028 * k, 0.12, 12).rotateX(Math.PI / 2), hue, 'paint', 0, 0, -0.05 * k), piece(new THREE.CylinderGeometry(0.04 * k, 0.044 * k, 0.05, 16).rotateX(Math.PI / 2), '#f4ead8', 'paint', 0, 0, -0.1 * k), piece(new THREE.CylinderGeometry(0.044 * k, 0.06 * k, sleeve, 16, 6).rotateX(Math.PI / 2), cloth, 'velvet', 0, 0, -0.12 * k - sleeve / 2)], skin = new THREE.Color(hue), n = B.index.length, tot = n + parts.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(tot * 3), N = new Float32Array(tot * 3), C = new Float32Array(tot * 3), O = new Float32Array(tot * 4), f = OF.paint;
  for (let i = 0; i < n; i++) { const v = B.index[i]; for (let q = 0; q < 3; q++) { P[i * 3 + q] = pos[v * 3 + q]; N[i * 3 + q] = nor[v * 3 + q]; } C[i * 3] = skin.r * B.tint[v * 3]; C[i * 3 + 1] = skin.g * B.tint[v * 3 + 1]; C[i * 3 + 2] = skin.b * B.tint[v * 3 + 2]; O.set([f[0], f[1], f[2], 0], i * 4); }
  let o = n; for (const g of parts) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); O.set(g.attributes.aOf.array, o * 4); o += g.attributes.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aOf', O, 4]]) g.setAttribute(name, new THREE.BufferAttribute(a, s)); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.matrixAutoUpdate = false;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(0, -1, 0);
  return { mesh, pinch,
    // holds a coin whose middle is at c (its axis the arm's way): the fingers hold its upper rim
    over(c, way = ARM(c.x), grip = R0 - 0.022, hang = null) { if (hang) D.set(...hang); else D.set(0, -1, 0); Z.set(-way[0], -way[1], -way[2]).normalize(); Y.copy(D).addScaledVector(Z, -D.dot(Z)).normalize().negate(); X.crossVectors(Y, Z); mesh.matrix.makeBasis(X, Y, Z); W.copy(pinch).applyMatrix4(mesh.matrix); mesh.matrix.setPosition(c.x + Y.x * grip - W.x, c.y + Y.y * grip - W.y, c.z + Y.z * grip - W.z); },
    // lies flat under a board: m its matrix (z out of it, y its far end), thick: how thick it is. The palm's highest point touches its underside
    under(m, thick, down = 0.1, right = 0) { m.extractBasis(X, Y, Z); const back = Z.clone().negate(), along = Y.clone().multiplyScalar(0.86).addScaledVector(X, 0.51), side = new THREE.Vector3().crossVectors(back, along); W.setFromMatrixPosition(m).addScaledVector(Z, -thick + palm).addScaledVector(Y, -down).addScaledVector(X, right); mesh.matrix.makeBasis(side, back, along).setPosition(W); },
    dispose() { mesh.removeFromParent(); g.dispose(); } };
}

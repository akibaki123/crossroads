// THE CROUPIER of the red door: the casino's dealer (cards-kit/dealer.js), here on his feet: he pushes the wheel, throws the ball, turns to the key machine and pulls its lever, rakes; when the door opens he runs in, rides a rubber duck over the water and stands before the wheel.
import * as THREE from 'three';
import { createDealer, STAND } from '../cards-kit/dealer.js';
import { TOP } from './table.js';
export const HOME = [-0.74, 0, -1.3];
export async function createMan(group, stage) {
  const at = new THREE.Group(), inn = new THREE.Group(), out = new THREE.Matrix4(), v = new THREE.Vector3(); at.add(inn); inn.position.z = -STAND; group.add(at); const D = await createDealer(inn, { who: 3, vest: 0xb0121e, lamp: [0.2, 0.15, 0.13], top: TOP, far: 0.62, rests: { 1: [0.2, TOP + 0.07, -0.1], [-1]: [-0.2, TOP + 0.07, -0.1] } });
  const M = { D, at, yaw: 0, home: true, hands: null,
    put(x, y, z, yaw = M.yaw) { at.position.set(x, y, z); at.rotation.y = M.yaw = yaw; }, in(parent) { if (at.parent !== parent) parent.add(at); },
    // a hand to a place in the parent's metres
    to(side, x, y, z, secs, arc = 0.04) { at.updateMatrix(); inn.updateMatrix(); out.multiplyMatrices(at.matrix, inn.matrix).invert(); v.set(x, y, z).applyMatrix4(out); D.go(side, v.x, v.y, v.z, secs, arc); return stage.wait(secs); },
    hold(side) { D.H[side].idle = -1e9; }, free() { for (const s of [1, -1]) D.H[s].idle = 1; }, look(x, y, z) { at.updateMatrix(); inn.updateMatrix(); out.multiplyMatrices(at.matrix, inn.matrix).invert(); v.set(x, y, z).applyMatrix4(out); D.look(v.x, v.y, Math.max(v.z, STAND + 0.1)); },
    legs(k) { D.legs(k); }, reset() { M.in(group); M.put(...HOME, 0); M.legs(0); D.rush(); M.free(); D.look(0, TOP, 0.2); }, frame(dt, near) { D.near = near; D.frame(dt); }, dispose() { D.dispose(); at.removeFromParent(); } };
  M.reset(); return M;
}

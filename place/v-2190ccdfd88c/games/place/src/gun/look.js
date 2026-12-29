// THE PISTOL to look at: a fat cartoon revolver, one a person, all of one shape and one material. (He remakes it later: change MODEL here and SOLIDS in grip.js, then tools/gun-grip.mjs)
import * as THREE from 'three';
import { merge, box, tube } from '../guests/look.js';
import { GRIP } from './grip.js';
const PI = Math.PI, _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
export const MUZZLE = [0, 0.082, 0.26];
// its own frame: the wood hangs at 0 0 0, the barrel goes along +z, up is +y
let G = null, M = null; function model() {
  const st = 0x59626e, dk = 0x23272e, wd = 0x8a4a22, br = 0xe0ac3a, drum = [[tube(0.037, 0.037, 0.066, 0, 0.066, 0.035, 12), st]]; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; drum.push([tube(0.0085, 0.0085, 0.004, Math.cos(a) * 0.024, 0.066 + Math.sin(a) * 0.024, 0.0695, 8), dk], [box(0.011, 0.0055, 0.045, Math.cos(a + 0.52) * 0.0365, 0.066 + Math.sin(a + 0.52) * 0.0365, 0.037), dk]); }
  return merge([...drum, [tube(0.0185, 0.0205, 0.17, 0, 0.082, 0.155, 14), st], [tube(0.026, 0.026, 0.022, 0, 0.082, 0.238, 14), st], [tube(0.0135, 0.0135, 0.002, 0, 0.082, 0.2497, 12), 0x08090b], [box(0.014, 0.014, 0.16, 0, 0.102, 0.155), st], [box(0.007, 0.017, 0.016, 0, 0.114, 0.232), br], [box(0.026, 0.028, 0.115, 0, 0.044, 0.05), st], [box(0.028, 0.062, 0.036, 0, 0.068, -0.014), st], [box(0.012, 0.034, 0.016, 0, 0.108, -0.034, -0.6), dk], [box(0.031, 0.115, 0.046, 0, -0.008, -0.032, 0.3), wd], [box(0.034, 0.016, 0.052, 0, -0.064, -0.05, 0.3), br], [new THREE.TorusGeometry(0.021, 0.0042, 6, 14).rotateY(PI / 2).translate(0, 0.014, 0.024), st], [box(0.006, 0.024, 0.007, 0, 0.018, 0.02, 0.3), dk]]);
}
export function pistol() { G = G || model(); M = M || new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 }); const m = new THREE.Mesh(G, M); m.frustumCulled = false; m.matrixAutoUpdate = false; return m; }
// into a right hand (gait.js arms[1].out), as grip.js says: it goes with the hand however that is turned
export function inHand(m, o, k) { const g = GRIP, c = Math.cos(g.tilt) * k, s = Math.sin(g.tilt) * k; _x.copy(o.Y).multiplyScalar(-k); _y.copy(o.X).multiplyScalar(c).addScaledVector(o.Z, -s); _z.copy(o.Z).multiplyScalar(c).addScaledVector(o.X, s); _m.makeBasis(_x, _y, _z); _x.copy(o.W).addScaledVector(o.X, g.at[0] * k).addScaledVector(o.Y, g.at[1] * k).addScaledVector(o.Z, g.at[2] * k); m.matrix.copy(_m).setPosition(_x); m.matrixWorldNeedsUpdate = true; }
// everybody's: one for whoever has it in his hand, seen while his fingers are round it
export class Pistols {
  constructor(scene) { this.scene = scene; this.L = new Map(); }
  // P: [[id, body, is he to be seen], ...] all who stand in the house
  frame(P) {
    const was = new Set(this.L.keys()); for (const [id, b, seen] of P) { if (b.has !== 'gun') continue; was.delete(id); let m = this.L.get(id); if (!m) { m = pistol(); this.scene.add(m); this.L.set(id, m); } const a = b.arms[1]; m.visible = seen && a.shape === 'pistolj' && a.w > 0.6; if (m.visible) inHand(m, a.out, b.B.handScale || 1); }
    for (const id of was) { this.scene.remove(this.L.get(id)); this.L.delete(id); }
  }
  // the muzzle in the house, and which way it looks; null: no pistol to be seen
  muzzle(id, v, dir) { const m = this.L.get(id); if (!m || !m.visible) return null; const e = m.matrix.elements; v.set(...MUZZLE).applyMatrix4(m.matrix); dir.set(e[8], e[9], e[10]).normalize(); return v; }
}

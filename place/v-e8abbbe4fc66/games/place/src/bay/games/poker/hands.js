// HIS OWN HANDS over his chips: the house's hand (mau-mau: hand-rig.js) and a sleeve that runs out of the picture. How it holds a chip was fitted on the hand's own skin against the chip's disc (tools/poker-grip.mjs: nothing of it is inside the chip, the thumb's
// and the two fingers' pads touch it within 0.2 mm); a fingertip that stands on a chip's edge is set by the lowest point of its skin.
import * as THREE from 'three';
import { handBase, POSES } from '../../../../../mau-mau/src/view/youarm.js';
import { newBones, handBones, skinHand } from '../../../../../mau-mau/src/view/hand-rig.js';
import { mine } from '../../core/mine.js';
import { lit } from '../cards-kit/cards.js';
export const K = 1.25, PINCH = { pose: [0.592, 1.152, 0.4, 0.73, 0.483, 0.59, 1.1, 1.2, 0.5, 1.2, 1.25, 0.55, 0.3, 0.062, 0.842, -2.793, -0.008, 0.068], at: [0.0159, -0.0953, 0.1454], axis: [0.154, 0.821, 0.549] };   // where the chip's middle is in the hand, which way its face looks
const CLAW = [0.5, 0.75, 0.42, 0.52, 0.8, 0.44, 0.58, 0.82, 0.46, 0.66, 0.84, 0.48, 0.7, 0.35, 0.7, -1.9, 0.3, 0.4];
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), W = V(), T = V();
const basis = (n, f) => { const Y = n.clone().normalize(), Z = f.clone().addScaledVector(Y, -f.dot(Y)).normalize(), X = V().crossVectors(Y, Z); return new THREE.Matrix4().makeBasis(X, Y, Z); };
// Z: where the fingers point, Y: the back of the hand
const turn = (Z, Y) => { const z = Z.clone().normalize(), y = Y.clone().addScaledVector(z, -Y.dot(z)).normalize(); return new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z); };
export function skinOf(pose, left, k = K) { const B = handBase(0), pos = new Float32Array(B.n * 3), nor = new Float32Array(B.n * 3); skinHand(B, handBones(Float32Array.from(pose), k, newBones()), pos, nor, left, k); return { B, pos, nor }; }
function geo(pose, left, hue) {
  const { B, pos, nor } = skinOf(pose, left), g = new THREE.BufferGeometry(), C = new Float32Array(B.n * 3), c = new THREE.Color(hue); for (let i = 0; i < B.n * 3; i++) C[i] = [c.r, c.g, c.b][i % 3] * B.tint[i]; const I = B.index.slice(); if (left) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); return g;
}
function sleeve(cloth) { const P = [], N = [], C = [], I = [], c = new THREE.Color(), ring = (L, col) => { c.set(col); const n = 18; for (let j = 0; j < L.length; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, [r, y] = L[j]; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a)); C.push(c.r, c.g, c.b); if (j && i) { const o = P.length / 3 - 1; I.push(o, o - 1, o - n - 1, o - 1, o - n - 2, o - n - 1); } } };
  ring([[0.03 * K, 0.012], [0.041 * K, -0.004], [0.046 * K, 0.004], [0.047 * K, 0.1], [0.05 * K, 0.3], [0.056 * K, 1.1]], cloth); const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(I); return g; }
// the point of a turned hand that goes farthest along d
const tipOf = (g, R, d) => { const p = g.attributes.position, v = V(), best = V(); let m = -9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(R); const k = v.dot(d); if (k > m) { m = k; best.copy(v); } } return best; };
export class Hands {
  constructor(group, lamp) {
    const hue = mine('skin', '#dc9a74'), cloth = mine('cloth', '#34445e'); this.mat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }), lamp, 'hand'); this.g = {}; this.hue = hue; this.arm = sleeve(cloth); this.own = new THREE.Group(); group.add(this.own);
    this.S = ['R', 'L'].map((w) => { const h = new THREE.Mesh(this.arm, this.mat), s = new THREE.Mesh(this.arm, this.mat); for (const m of [h, s]) { m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; this.own.add(m); } return { w, h, s, k: 0, last: null }; });
  }
  way(what, left) { // a hand doing something, ready made: its skin, its turn, the point of it that goes to the spot
    const key = what + left; if (this.g[key]) return this.g[key]; const sd = left ? -1 : 1, o = {};
    if (what === 'pinch') { o.g = geo(PINCH.pose, left, this.hue); const n = V(PINCH.axis[0] * sd, PINCH.axis[1], PINCH.axis[2]); o.R = basis(V(0, 1, 0), V(-0.85 * sd, 0, -0.75)).multiply(basis(n, V(0, 0, 1)).invert()); o.p = V(PINCH.at[0] * sd, PINCH.at[1], PINCH.at[2]).applyMatrix4(o.R); }
    else if (what === 'claw') { o.g = geo(CLAW, left, this.hue); o.R = turn(V(-0.25 * sd, -0.42, -0.9), V(0, 1, -0.3)); const d = tipOf(o.g, o.R, V(0, -1, 0)); o.p = V(d.x, d.y, d.z); }
    else { o.g = geo(POSES.point, left, this.hue); o.R = what === 'tip' ? turn(V(-0.6 * sd, -0.66, -0.46), V(-0.3 * sd, 0.7, -0.62)) : turn(V(-0.62 * sd, -0.3, -0.72), V(0.5 * sd, 0.75, -0.45)); o.p = tipOf(o.g, o.R, what === 'tip' ? V(0, -1, 0) : V(-0.3 * sd, 0, -1).normalize()); }
    return (this.g[key] = o);
  }
  // now: { R, L } as rack.js hands() says, his chair's frame, or null; frame: that frame's matrix on the table
  frame(dt, now, frame) {
    this.own.matrixAutoUpdate = false; this.own.matrix.copy(frame); this.own.matrixWorldNeedsUpdate = true;
    for (const q of this.S) { const n = now && now[q.w], on = n && n.a > 0.02; q.k = clamp(q.k + (on ? dt / 0.11 : -dt / 0.2), 0, 1); if (on) q.last = { ...n, at: n.at.slice() }; const L = q.last; q.h.visible = q.s.visible = q.k > 0.01 && !!L; if (!q.h.visible) continue; const left = q.w === 'L', sd = left ? -1 : 1, o = this.way(L.do, left), a = q.k * (on ? clamp(L.a, 0, 1) : 1), u = 1 - a * a * (3 - 2 * a);
      q.h.geometry = o.g; M.identity(); W.set(...L.at); if (L.do === 'pinch' && L.tilt) { M.makeRotationX(L.tilt); T.copy(o.p).applyMatrix4(M); } else T.copy(o.p); M.multiply(M2.copy(o.R)); W.sub(T); W.x += sd * 0.05 * u; W.y += 0.02 * u; W.z += 0.34 * u; q.h.matrix.copy(M).setPosition(W); q.h.matrixWorldNeedsUpdate = true;
      T.set(W.x * 0.7 + sd * 0.24, 0.13, 0.36 + 0.34 * u).sub(W).normalize(); M.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), T)); q.s.matrix.copy(M).setPosition(W); q.s.matrixWorldNeedsUpdate = true; }
  }
  get busy() { return this.S.some((q) => q.k > 0.05); }
  dispose() { this.own.removeFromParent(); for (const k in this.g) this.g[k].g.dispose(); this.arm.dispose(); this.mat.dispose(); }
}

// THE ONE WHO THROWS, for him and for everybody who sees him: his right shoulder towards the board, the dart before his eye, drawn back to his cheek, the arm stretched out after it. The hand is grip.js's: thumb, index and middle finger
// on the barrel; the dart is then drawn from the hand as it really stands (dart()), so it never leaves the fingers. The trunk, the head and the arms are gait.js and Mau Mau's rig; here is only where they go.
import * as THREE from 'three';
import { solveBody, newSkel } from '../../../../../mau-mau/src/view/rig.js';
import { POSES } from '../../../../../mau-mau/src/view/youarm.js';
import { aim } from '../../igre/table/body.js';
import { HOLD, OPEN, DART } from './grip.js';
POSES.dart = Float32Array.from(HOLD.pose); POSES.dartgo = Float32Array.from(OPEN);
const V = THREE.Vector3, M4 = THREE.Matrix4, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const K = newSkel(), S0 = new M4(), T = new V(), D = new V(), U = new V(), Wd = new V(), A = new M4(), B0 = new M4(), GR = new V(...HOLD.tip).addScaledVector(new V(...HOLD.dir), DART.grip);
// the hand's own axes from the dart's: a1 the way it points, a2 up its fingers
const a1 = new V(...HOLD.dir).negate(), a2 = new V(0, 0, 1).addScaledVector(a1, -a1.z).normalize(), INV = new M4().makeBasis(a1, a2, new V().crossVectors(a1, a2)).transpose();
// three places of the grip, his body's own metres off his head's middle: [to his left, up, ahead]; how far up the dart points; how far over to his right the fingers lean
const REST = [-0.15, -0.36, 0.3, 0.25, 0], EYE = [-0.1, -0.075, 0.31, 0.02, 0], BACK = [-0.135, -0.06, 0.15, 0.16, 0], OUTS = [-0.03, 0.03, 0.6, -1.5, 0];
// the same before his own eyes: [right, up, ahead] of the eye along his look
const M_REST = [0.16, -0.21, 0.4, 0.2, 0], M_EYE = [0.044, -0.043, 0.36, 0.05, 0], M_BACK = [0.062, -0.058, 0.29, 0.07, 0], M_OUT = [0.02, -0.055, 0.58, -1.6, 0];
const at = (R, E, B, O, k, f, o) => { for (let i = 0; i < 5; i++) o[i] = mix(R[i], f < 0 ? mix(E[i], B[i], -f) : mix(E[i], O[i], i === 3 ? f ** 4 : f), k); return o; }, _p = [0, 0, 0, 0, 0];
export class Thrower {
  // C, set by whoever knows, in the house: { k 0..1 a dart before his eye, f -1..1 (hand.js place), yaw, pitch: where he looks, on: a dart is in his hand, reach: V or null: he takes them out there }
  constructor() { this.C = null; this.eye = null; this.does = { kind: 'dart', pose: (b, p) => this.pose(b, p), arm: (b, a, i, g, rt) => this.arm(b, a, i, g, rt) }; this.turn = 0; this.on = 0; }
  pose(b, p) {
    const C = this.C; if (!C) { p.x = p.z = p.bounce = 0; return; } const k = soft(C.k), f = C.f;
    if (this.eye) { const e = this.eye, B = b.B, M = S0; b.yaw = C.yaw; p.x = p.z = p.bounce = p.side = p.twist = 0; p.lean = 0.12; M.makeRotationY(b.yaw).setPosition(b.x, b.hipY - B.hipY, b.z); solveBody(B, M, p, K); T.copy(K.sh[0]).add(K.sh[1]).multiplyScalar(0.5); const s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = e.x - T.x, z = e.z - T.z; p.x = x * c - z * s; p.z = x * s + z * c; p.bounce = e.y - 0.38 - T.y; return; }
    p.x = p.z = p.bounce = 0; if (k < 0.01 && !C.reach) return; p.twist += k * (-0.42 - 0.12 * Math.max(0, f) + 0.1 * Math.max(0, -f)); p.lean += k * (0.13 + 0.07 * Math.max(0, f)); p.side += 0.03 * k; p.shrugR += 0.02 * k; aim(b, p, S0.makeRotationY(b.yaw).setPosition(b.x, b.hipY - b.B.hipY, b.z), C.yaw, C.pitch);
  }
  // the hand laid on a dart whose grip is at G, pointing along D, his fingers up along U
  lay(b, G, D, U, g) { const k = b.B.handScale || 1; U.addScaledVector(D, -U.dot(D)).normalize(); A.makeBasis(D, U, Wd.crossVectors(D, U)).multiply(INV); g.X_ = g.X_ || new V(); g.X_.setFromMatrixColumn(A, 0); g.Y.setFromMatrixColumn(A, 1); g.Z.setFromMatrixColumn(A, 2); g.W.copy(G).addScaledVector(g.X_, -GR.x * k).addScaledVector(g.Y, -GR.y * k).addScaledVector(g.Z, -GR.z * k); }
  arm(b, a, i, g, rt) {
    const C = this.C; if (!C || i === 0) return undefined; if (b.sg) return undefined; const own = !!this.eye;
    if (C.reach && !own) { const S = b.k.sh[1]; g.on = 1; D.subVectors(C.reach, S); const l = D.length(), m = Math.min(l - 0.12, (b.B.upper + b.B.fore) * 0.97); D.divideScalar(l); g.W.copy(S).addScaledVector(D, m); g.Z.copy(D); g.Y.set(-0.5, 0.9, 0).applyMatrix4(rt).normalize(); g.pole.set(-0.6, -1, -0.1).applyMatrix4(rt); g.shape = 'dart'; return g; }
    if (C.k < 0.02 && !C.on) return undefined; g.on = 1; const s = Math.sin(C.yaw), c = Math.cos(C.yaw);
    if (own) { const e = this.eye, q = at(M_REST, M_EYE, M_BACK, M_OUT, soft(C.k), C.f, _p), cp = Math.cos(e.pitch), sp = Math.sin(e.pitch), fx = Math.sin(e.yaw), fz = Math.cos(e.yaw); T.set(e.x + fx * cp * q[2] - fz * q[0] - fx * sp * q[1], e.y + sp * q[2] + cp * q[1], e.z + fz * cp * q[2] + fx * q[0] - fz * sp * q[1]); D.set(fx, Math.tan(e.pitch) + q[3], fz).normalize(); U.set(-fz * q[4], 1, fx * q[4]); g.pole.set(-0.55, -1, 0.1).applyMatrix4(rt); }
    else { const h = b.k.hc, q = at(REST, EYE, BACK, OUTS, soft(C.k), C.f, _p); if (C.f < 0) q[0] = mix(q[0], Math.min(q[0], -b.B.headR - 0.02), -C.f * soft(C.k));   /* (past his cheek, however broad) */ T.set(h.x + c * q[0] + s * q[2], h.y + q[1], h.z - s * q[0] + c * q[2]); D.set(s, Math.tan(C.pitch) * 0.6 + q[3], c).normalize(); U.set(-c * q[4], 1, s * q[4]); g.pole.set(-0.35, -1, 0.15).applyMatrix4(rt); }
    this.lay(b, T, D, U, g); { const S = b.k.sh[1], m = (b.B.upper + b.B.fore) * 0.985, l = g.W.distanceTo(S); if (l > m) g.W.sub(S).multiplyScalar(m / l).add(S); }   // (as far as his arm goes)
    g.shape = C.on ? 'dart' : 'dartgo'; return g;
  }
  // where the dart in his hand is, from the hand as it is drawn: its tip and the way of its tail
  dart(b, tip, tail) { const o = b.arms[1].out, k = b.B.handScale || 1; tail.set(0, 0, 0).addScaledVector(o.X, HOLD.dir[0]).addScaledVector(o.Y, HOLD.dir[1]).addScaledVector(o.Z, HOLD.dir[2]).normalize(); tip.copy(o.W).addScaledVector(o.X, GR.x * k).addScaledVector(o.Y, GR.y * k).addScaledVector(o.Z, GR.z * k).addScaledVector(tail, -DART.grip); return k; }
}

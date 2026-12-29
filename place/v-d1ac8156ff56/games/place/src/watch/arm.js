// THE ARM THE WATCH IS ON: where the left hand has to be for it to be looked at (gait.js asks: `b.wrist`), and the finger of the right one that comes to press it or to turn the ring. His own arm is held in his picture, wherever he looks;
// everybody else's is held before the chest, the face turned to his own eyes.
import * as THREE from 'three';
import { HOLD } from './feel.js';
import { WATCH } from './look.js';
const V = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const R = new V(), U = new V(), F = new V(), P = new V(), Y = new V(), Z = new V(), T = new V();
// the three ways of a look: right, up, ahead
export function ways(yaw, pitch, r = R, u = U, f = F) { const s = Math.sin(yaw), c = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); r.set(-c, 0, s); f.set(s * cp, sp, c * cp); u.set(-s * sp, cp, -c * sp); return [r, u, f]; }
// o: { on, mine, eye { x y z yaw pitch } (his own: where they will be in this picture), sway [x, y, roll], high, tap: null | { t, ring } , near: how far there is room before him }
export function wristGoal(o) {
  return (b, a, i, g, rt) => {
    const k = b.B.handScale || 1; if (o.mine) { ways(o.eye.yaw, o.eye.pitch); P.set(o.eye.x, o.eye.y, o.eye.z); }
    if (i === 0) {
      if (!o.on) return undefined; g.on = 1; g.shape = 'fist';
      if (o.mine) {
        const [x, y, z] = HOLD.W, w = o.sway, ro = w[2], cr = Math.cos(ro), sr = Math.sin(ro); g.Z.copy(R).multiplyScalar(0.93).addScaledVector(F, 0.3).addScaledVector(U, 0.12).normalize(); g.Y.copy(F).multiplyScalar(-0.86).addScaledVector(U, 0.5); g.Y.addScaledVector(g.Z, -g.Y.dot(g.Z)).normalize();
        Z.copy(g.Z); g.Z.multiplyScalar(cr).addScaledVector(U, sr); g.Y.addScaledVector(R, -sr * 0.4).normalize();   // (he turns his forearm a little)
        const ah = Math.min(z, o.near ?? 9); g.W.copy(P).addScaledVector(R, x + w[0]).addScaledVector(U, y + o.high + w[1]).addScaledVector(F, ah).addScaledVector(Z, WATCH.BACK * k); g.pole.copy(R).multiplyScalar(-0.75).addScaledVector(U, -0.8).addScaledVector(F, -0.15);
      } else { const q = (x, y, z, v) => v.set(x, y, z).applyMatrix4(rt), br = 0.004 * Math.sin(b.T * 1.7), w = Math.min(1, b.v / 1.5); q(-0.055, 0, 0.27 + b.B.belly * 0.55, g.W); g.W.x += b.k.hc.x; g.W.z += b.k.hc.z; g.W.y = b.k.hc.y - b.B.headR * 1.55 - 0.05 + br + 0.012 * w * Math.cos(b.ph * Math.PI * 4); q(-0.93, 0.12, 0.3, g.Z).normalize(); q(0, 0.62, -0.78, g.Y); g.Y.addScaledVector(g.Z, -g.Y.dot(g.Z)).normalize(); q(0.75, -0.9, -0.1, g.pole); }
      return g;
    }
    // the other hand: one finger to the face, or two to the ring's edge, there and back
    if (!o.on || !o.tap || !o.top || o.tap.t > 0.34) return undefined; const t = o.tap.t, e = ease(t < 0.12 ? t / 0.12 : 1 - (t - 0.17) / 0.17), S = b.k.sh[1]; T.copy(o.top); if (o.mine) { if (o.tap.ring) T.addScaledVector(R, 0.034 * k); } else if (o.tap.ring) { Y.set(-0.034 * k, 0, 0).applyMatrix4(rt); T.add(Y); }
    g.on = 1; if (o.mine) g.Z.copy(R).multiplyScalar(-0.72).addScaledVector(U, 0.28).addScaledVector(F, 0.6).normalize(); else g.Z.subVectors(T, S).normalize(); g.W.copy(T).addScaledVector(g.Z, -(o.mine ? 0.152 : 0.17) * k - 0.055 * (1 - e)); g.Y.set(0, 1, 0); if (o.mine) g.Y.copy(U); g.Y.addScaledVector(g.Z, -g.Y.dot(g.Z)).normalize(); if (o.mine) { g.pole.copy(R).multiplyScalar(0.8).addScaledVector(U, -0.7); } g.shape = 'point'; g.fast = 1; return g;
  };
}

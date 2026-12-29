// THE HANDS ON THE PISTOL (gait.js asks: b.inHand; the clock is b.extra.back, s since he shot): held ready, straight out when there is somebody at the end of it (extra.up), thrown up by the shot; then it comes in before him with the muzzle up,
// and a finger of the other hand pushes rounds into the drum. The rule (one shot, then RELOAD.ALL) is guests/rule.js. A sign, a throw or a slap takes the hand and the pistol isn't seen meanwhile (look.js).
import * as THREE from 'three';
import { POSES } from '../../../mau-mau/src/view/youarm.js';
import { GRIP } from './grip.js';
POSES.pistolj = Float32Array.from(GRIP.pose);
export const RELOAD = { ALL: 3, FROM: 0.4, IN: 0.35, PUSH: [0.95, 1.35, 1.75, 2.15], OUT: 2.35, BACK: 0.45 };   // s after the shot: it goes on being held out, comes in, each round, the way out
const V = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const W = new V(), Z = new V(), Y = new V(), X = new V(), Q = new V(), TIP = [-0.0352, -0.0027, 0.1748];   // (TIP: the end of the pointing finger, a left hand's frame at size 1)
export const loading = (u) => ease((u - RELOAD.FROM) / RELOAD.IN) * (1 - ease((u - RELOAD.OUT) / RELOAD.BACK));
// where the pistol's hand is: into W Z Y, in the house
function hold(b, rt) {
  const x = b.extra, me = b.mine, r = b.B.headR, n = Math.sin(b.nod), k = x.up, u = x.back, kick = u < 0.5 ? Math.exp(-u * 9) * (1 - Math.exp(-u * 90)) : 0, q = loading(u), hc = b.k.hc, z0 = me ? mix(0.48, 0.62, k) : mix(r * 1.9, r * 2.75, k);
  W.set(mix(me ? -0.17 : -r * 0.75, me ? -0.09 : -0.05, q), 0, mix(z0 - kick * 0.12, me ? 0.46 : 0.29 + b.B.belly * 0.55, q)).applyMatrix4(rt).add(hc); W.y = hc.y + mix((me ? mix(-0.3, -0.2, k) : mix(-r * 1.5, -r * 0.62, k)) + kick * 0.12, me ? -0.25 : -r * 1.55 - 0.08, q) - n * mix(0.45, 0.2, q);
  Z.set(mix(0.03, 0.12, q), mix((me ? 0 : mix(-0.35, 0, k)) - n + kick * 1.1, 0.8, q), mix(Math.max(0.2, 1 - Math.abs(n) * 0.5), 0.55, q)).applyMatrix4(rt).normalize(); Y.set(-1, mix(0.12, 0, q), 0).applyMatrix4(rt); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); return q;
}
export function gunArm(b, a, i, g, rt) {
  const x = b.extra; if (!x || b.sg) return undefined; const u = x.back, k = b.B.handScale || 1;
  if (i === 1) { hold(b, rt); g.on = 1; g.W.copy(W); g.Z.copy(Z); g.Y.copy(Y); g.shape = 'pistolj'; g.fast = u < 0.5 ? 1 : 0; return g; }
  if (u < RELOAD.FROM + 0.15 || u > RELOAD.OUT + 0.2) return undefined; hold(b, rt); X.crossVectors(Y, Z);
  // the drum's left side (its own 0.037 0.066 0.035), and how far from it the finger is: at it at every round
  let d = 1; for (const t of RELOAD.PUSH) d = Math.min(d, 1 - ease(1 - Math.abs(u - t) / 0.17)); const px = 0.0405 + 0.035 * d + 0.12 * (1 - ease((u - 0.55) / 0.35)) + 0.12 * ease((u - RELOAD.OUT) / 0.2), py = 0.07 + 0.02 * d, pz = 0.045 + 0.03 * d;
  Q.copy(W).addScaledVector(X, (GRIP.at[0] + py) * k).addScaledVector(Y, (GRIP.at[1] - px) * k).addScaledVector(Z, (GRIP.at[2] + pz) * k);
  g.on = 1; g.fast = 1; g.Z.set(-0.86, 0.28, 0.42).applyMatrix4(rt).normalize(); g.Y.set(0.25, 0.8, -0.3).applyMatrix4(rt); g.Y.addScaledVector(g.Z, -g.Y.dot(g.Z)).normalize(); X.crossVectors(g.Y, g.Z);
  g.W.copy(Q).addScaledVector(X, -TIP[0] * k).addScaledVector(g.Y, -TIP[1] * k).addScaledVector(g.Z, -TIP[2] * k); g.pole.set(0.8, -0.8, -0.1).applyMatrix4(rt); g.shape = 'point'; return g;
}

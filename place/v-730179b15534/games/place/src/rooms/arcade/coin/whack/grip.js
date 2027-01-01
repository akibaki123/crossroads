// THE SOFT HAMMER IN A HAND: a right hand round a stick, the numbers made by tools/hammer-grip-fit.mjs on the hand's own skin (never by eye). The hand's frame: Z wrist to knuckles, Y its back, X the thumb's side, metres at scale 1.
import * as THREE from 'three';
import { POSES } from '../../../../../../mau-mau/src/view/youarm.js';
export const R = 0.0155;                                                            // the handle's radius for a hand of scale 1
export const FIT = { pose: [0.672, 0.97, 0.524, 0.965, 1.043, 0.426, 0.963, 0.985, 0.352, 0.765, 0.9, 0.213, 0.171, -0.224, 1.194, -3.309, 0.512, 0.406], axis: [-0.0347, 0.0768, 0.26, 0.0527] };
// the stick's axis: a point of it (x = 0) and its way, toward the thumb's side
export const axisOf = ([y, z, yaw, up]) => ({ p: [0, y, z], d: [Math.cos(yaw) * Math.cos(up), Math.sin(up), Math.sin(yaw) * Math.cos(up)] });
// how the skin lies to the stick: the deepest point of each bone inside it, how much of it is inside, the nearest of each finger's end and middle, of the thumb, of the palm (m)
export function gaps(base, pos, axis, r = R) {
  const { p, d } = axisOf(axis), near = new Float64Array(16).fill(9), deep = new Float64Array(16); let over = 0;
  for (let i = 0; i < base.n; i++) { if (base.pos[i * 3 + 2] < -0.01) continue; const x = pos[i * 3] - p[0], y = pos[i * 3 + 1] - p[1], z = pos[i * 3 + 2] - p[2], t = x * d[0] + y * d[1] + z * d[2], g = Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - r, b = base.bone[i]; if (g < near[b]) near[b] = g; if (-g > deep[b]) deep[b] = -g; if (g < -0.0004) over += (g * 100) ** 2 / 100; }
  return { deep: [...deep], over, tip: [3, 6, 9, 12].map((b) => near[b]), mid: [2, 5, 8, 11].map((b) => near[b]), thumb: Math.min(near[14], near[15]), palm: Math.min(near[0], near[1], near[4], near[7], near[10]) };
}
POSES.hammer = Float32Array.from(FIT.pose);
const V = THREE.Vector3, A = axisOf(FIT.axis), P = new V(...A.p), D = new V(...A.d), e2 = new V(0, 0, 1).addScaledVector(D, -D.z).normalize(), E = new THREE.Matrix4().makeBasis(D, e2, new V().crossVectors(D, e2)).transpose(), f2 = new V(), f3 = new V(), M = new THREE.Matrix4(), S0 = new V(), a1 = new V(), q1 = new V(), El = new V(), F = new V(), _p = new V();
// the arm's goal g for a hand of scale k at the end of an arm (shoulder S, upper, fore) that holds the stick at `at`, the stick running on along `way` (a unit vector): the hand turns round it as the forearm comes
export function holdGoal(B, S, at, way, pole, g) {
  const k = B.handScale || 1; F.subVectors(at, S).normalize(); S0.copy(S);
  for (let n = 0; n < 5; n++) { f2.copy(F).addScaledVector(way, -F.dot(way)); if (f2.lengthSq() < 1e-6) f2.set(0, -1, 0); f2.normalize(); f3.crossVectors(way, f2); M.makeBasis(way, f2, f3).multiply(E); g.W.copy(at).sub(_p.copy(P).multiplyScalar(k).applyMatrix4(M));
    a1.subVectors(g.W, S0); let d = a1.length(); a1.normalize(); d = Math.max(Math.abs(B.upper - B.fore) + 0.09, Math.min((B.upper + B.fore) * 0.998, d)); q1.copy(pole).addScaledVector(a1, -pole.dot(a1)).normalize(); const c = Math.max(-1, Math.min(1, (B.upper ** 2 + d * d - B.fore ** 2) / (2 * B.upper * d))); El.copy(S0).addScaledVector(a1, B.upper * c).addScaledVector(q1, B.upper * Math.sqrt(1 - c * c)); F.subVectors(g.W, El).normalize(); }
  g.Y.set(0, 1, 0).transformDirection(M); g.Z.set(0, 0, 1).transformDirection(M); g.pole.copy(pole); g.shape = 'hammer'; g.on = 1; return g;
}
// where the stick is in the hand as it was drawn (gait.js's out): it never leaves the fingers. o: { at, way }
export function stickIn(out, k, o) { M.makeBasis(out.X, out.Y, out.Z); o.at.copy(P).multiplyScalar(k).applyMatrix4(M).add(out.W); o.way.copy(D).applyMatrix4(M).normalize(); return o; }
// THE HAMMER over the table, in the machine's own metres (its front +z, who plays stands there): from where he aims to where the stick is taken hold of and which way it runs to the head. lift: 1 held up .. 0 down on `low` (m over the table)
export const LONG = 0.33, HEAD = 0.052, FAT = 0.064, TOP = 0.85, STAND = 0.79, SIDE = [0.15, 0.9887], POLE = [-0.55, 0.6, 0.02];    // from the hand's middle to the head's; the head's radius, half its length; the table; where he stands; which way the stick runs back to his hand; where his elbow goes (his own left, up, ahead)
export function hammerAt(x, z, lift, low, o) { const y = TOP + FAT + low + (0.235 - low * 0.6) * lift, up = 0.05 - 0.3 * lift, n = Math.sqrt(Math.max(0, 1 - up * up)); o.way.set(-SIDE[0] * n, -up, -SIDE[1] * n); o.at.set(x, y, z).addScaledVector(o.way, -LONG); return o; }
// how far he bends and turns for it (these and the numbers above were searched for over every body and every hole: the head comes down within 2 cm, no wrist bent more than a wrist can: check.mjs "coin whack")
export const bend = (x, z) => ({ lean: 0.14 + 0.1 * Math.max(0, Math.min(1, (0.36 - z) / 0.6)) + 0.5 * Math.max(0, -x), twist: 0.395 - x * 0.71 });
// he himself: his trunk isn't in his picture, so his shoulder goes along with the hammer, low and to the right, and his arm hides as few holes as an arm can (searched for the same way, against his own eyes)
export const OWN_POLE = [-2.046, 0.088, 0.126], OWN_EYE = 0.253, ownPose = (p, x, z) => { p.lean += 0.202; p.twist += 0.0015; p.x = -x * 0.97 - 0.106; p.z = -0.0555 - (z - 0.05) * 0.75; p.bounce = -0.194; };   // (OWN_EYE: how much of the way to a far hole his eyes go along, so neither shoulder is ever in the picture)

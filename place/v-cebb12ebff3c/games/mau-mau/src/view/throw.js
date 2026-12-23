// How a card turns on its way to (or from) the pile (the throw round, 17 Dec; the owner: "the way bots and other
// players throw the card on pile ... how card turns goofy"). One rule for every flight of a played card: its
// turn is never one slerp from "face down" to "face up". It is two plain turns:
//   - a TIP about a horizontal axis, the shortest way from the pose the card has (face toward its holder in a fan,
//     face outward if it was turned round, any tilt) to flat face up, never past the edge, never through its back;
//   - a YAW about the vertical, the short way from the heading the tip leaves to the heap's heading,
// each with its own timing. quat(u) = Ry(yaw(u)) * tip(u) * q0, which at the end is exactly Ry(heading of the
// card on the pile), what flatMatrix(.., rot) makes.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _z = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
export const wrapPi = (d) => ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
export const heading = (q) => { _z.set(0, 0, 1).applyQuaternion(q); return Math.atan2(_z.x, _z.z); };

// the tip of a card with orientation q0 to flat face up: plan.R (the turn), plan.psi (the heading it ends with)
export function planTurn(q0, plan = null) {
  plan = plan || { q0: new THREE.Quaternion(), R: new THREE.Quaternion(), psi: 0 };
  plan.q0.copy(q0);
  _n.set(0, 1, 0).applyQuaternion(q0);
  const d = Math.max(-1, Math.min(1, _n.y));
  if (d < -0.8) { _a.set(0, 0, 1).applyQuaternion(q0); plan.R.setFromAxisAngle(_a, Math.PI); } // lying face down: it has to be turned over about its own long axis (a throw never starts like that)
  else { _a.crossVectors(_n, UP); if (_a.lengthSq() < 1e-9) plan.R.identity(); else plan.R.setFromAxisAngle(_a.normalize(), Math.acos(d)); }
  plan.psi = heading(_qa.copy(plan.R).multiply(q0));
  return plan;
}
// the card's orientation with the tip done by te (0..1) and `yaw` radians turned about the vertical so far
export function turnQuat(plan, te, yaw, out) {
  _qb.identity().slerp(plan.R, te);
  return out.setFromAxisAngle(UP, yaw).multiply(_qb).multiply(plan.q0);
}

// after the touch the card keeps a little of its speed along its way and a few degrees of turn, and settles
// (the owner: "a tiny slide"): offset(u) shrinks from 1 to 0 over SLIDE_DUR, fast at first
export const SLIDE_TAU = 0.04, SLIDE_DUR = 0.14;
export const slideLeft = (t) => { if (t >= SLIDE_DUR) return 0; return 1 - (1 - Math.exp(-t / SLIDE_TAU)) / (1 - Math.exp(-SLIDE_DUR / SLIDE_TAU)); };

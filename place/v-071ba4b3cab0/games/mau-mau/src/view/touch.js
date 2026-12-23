// THE FINGERS GIVE WAY (round 3, 22 Dec): a drawn hand laid on the cloth lies ON it. The poses are fixed shapes made in the air: a relaxed open hand has its
// fingertips and its thumb 3 to 6 cm under the wrist, so on the table they went down through it. Each finger that would be under the cloth opens (its joints,
// a little each) until it lies on it; what cannot be opened away lifts the hand. Called with the eased pose, before the skin is laid (youarm.js poseHand).
import * as THREE from 'three';
import { FING, THUMB, handBones, newBones } from './hand-rig.js';
import { TABLE_Y, TABLE_R } from './rig.js';

const TOP = TABLE_Y + 0.003, _p = new THREE.Vector3(), B = newBones(), OPEN = [-0.32, -0.04, -0.03], P = new Float32Array(18);
// how far finger f's lowest point is under the cloth (m; under 0: clear), for bones b in the hand's frame m; mirrored x for a left hand
function under(b, f, k, sx, e, all = false) {
  const D = f < 4 ? FING[f] : THUMB, b0 = f < 4 ? 1 + f * 3 : 13; let d = -9;
  for (let j = all ? 0 : 1; j < 4; j++) {
    if (j < 3) _p.setFromMatrixPosition(b[b0 + j]); else _p.set(0, 0, D.l[2] * k).applyMatrix4(b[b0 + 2]);
    const x = sx * _p.x, X = e[0] * x + e[4] * _p.y + e[8] * _p.z + e[12], Y = e[1] * x + e[5] * _p.y + e[9] * _p.z + e[13], Z = e[2] * x + e[6] * _p.y + e[10] * _p.z + e[14];
    if (Math.hypot(X, Z) > TABLE_R + 0.028 || Y < TOP - 0.1) continue; const q = TOP + D.r[j] * k * 0.9 - Y; if (q > d) d = q;
  }
  return d;
}
const _m = new THREE.Matrix4();
// H: a LiveHand with its pose eased; X Y Z W: the hand's frame now. Changes H.pose (eased back out of it by itself) and moves W up by what the fingers can't give (3 cm at most)
export function layOnCloth(H, W, X, Y, Z) {
  if (H.mesh.userData.shape === 'hold' || W.y > TOP + 0.24 || W.y < TOP - 0.06 || Math.hypot(W.x, W.z) > TABLE_R + 0.22) return 0;
  const k = H.k, sx = H.side > 0 ? -1 : 1, e = _m.makeBasis(X, Y, Z).setPosition(W).elements; let any = false, rest = 0; P.set(H.pose);
  handBones(P, k, B); const d = [0, 0, 0, 0, 0]; for (let f = 0; f < 5; f++) { d[f] = under(B, f, k, sx, e); if (d[f] > 0) any = true; }
  if (!any) return 0;
  for (let it = 0; it < 3; it++) {
    // each finger opens by how much a small opening gives (measured), never past straight
    const Q = under.q || (under.q = new Float32Array(18)); Q.set(P); const h = 0.08;
    for (let f = 0; f < 4; f++) if (d[f] > 0) { Q[f * 3] -= h; Q[f * 3 + 1] -= h * 0.8; } if (d[4] > 0) { Q[14] -= h; Q[16] -= h * 0.5; }
    handBones(Q, k, B); let more = false;
    for (let f = 0; f < 5; f++) if (d[f] > 0) {
      const g = d[f] - under(B, f, k, sx, e), up = g > 0 ? Math.min(0.5, d[f] / g * h) : g < -1e-4 ? -Math.min(0.5, d[f] / -g * h) : 0;
      if (f < 4) for (let j = 0; j < 2; j++) P[f * 3 + j] = Math.min(1.7, Math.max(OPEN[j], P[f * 3 + j] - up * (j ? 0.8 : 1)));
      else { P[14] = Math.max(-0.45, Math.min(1.3, P[14] - up)); P[16] = Math.max(-0.2, P[16] - up * 0.5); }
    }
    handBones(P, k, B); for (let f = 0; f < 5; f++) { d[f] = under(B, f, k, sx, e); if (d[f] > 0.0015) more = true; } if (!more) break;
  }
  for (let f = 0; f < 5; f++) rest = Math.max(rest, d[f]); H.pose.set(P); rest = Math.min(0.03, Math.max(0, rest)); W.y += rest; return rest;
}

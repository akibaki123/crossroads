// WHO SITS AT THE TOWER: the sitter of the board tables (table/body.js), who also goes round it with his head: his trunk moves and leans over to that side. H.side: how far round, to his right (rad)
import * as THREE from 'three';
import { Sitter, aim } from '../../table/body.js';
import { solveBody, newSkel } from '../../../../../../mau-mau/src/view/rig.js';
import { handBones, handPoint } from '../../../../../../mau-mau/src/view/hand-rig.js';
import { poseOf } from '../../../../../../mau-mau/src/view/youarm.js';
import { TABLE } from '../../table/seats.js';
const S = new THREE.Matrix4(), K = newSkel(), PT = new Map(), pointed = (k) => { let g = PT.get(k); if (!g) { g = handPoint(handBones(poseOf('point')), 'index', k, new THREE.Vector3()).clone(); PT.set(k, g); } return g; };
export class Leaner extends Sitter {
  // one finger while he feels for a loose one, two when he has it; H.at: is his hand at the tower
  shape() { const H = this.H; return H.palm < 0.7 ? 'flat' : H.shut > 0.5 ? 'tip' : H.at ? 'point' : 'tipo'; }
  grip(B, sh) { return sh === 'point' ? pointed(B.handScale || 1) : super.grip(B, sh); }
  pitchOf(sh) { return sh === 'point' ? 0.18 : super.pitchOf(sh); }
  pose(b, p) {
    super.pose(b, p); if (b.sit < 0.5) { p.x = 0; return; } const k = Math.sin(this.H.side || 0); this.sd = (this.sd || 0) + (k - (this.sd || 0)) * 0.3; p.x = -0.17 * this.sd; if (Math.abs(this.sd) < 0.01) return;
    p.side = (p.side || 0) + 0.42 * this.sd; S.makeRotationY(b.yaw).setPosition(this.x, this.y + TABLE.cushion + 0.08 - b.B.hipY, this.z); aim(b, p, S, this.H.yaw, this.H.pitch);
  }
}
// HE HIMSELF, as only he sees it: no trunk, just the arm, and that hangs off his eyes, from the lower right, wherever they have gone round the tower. eye: { x, y, z, yaw } in the house
export class Own extends Leaner {
  constructor(r, s) { super(r, s); this.eye = null; }
  pose(b, p) {
    const e = this.eye; if (!e || b.sit < 0.5) { p.x = 0; return super.pose(b, p); } const s = Math.sin(e.yaw), c = Math.cos(e.yaw); b.yaw = e.yaw; p.x = p.z = p.bounce = p.side = p.twist = 0; p.lean = 0.2;
    // the shoulder: so far right of the eyes, below, behind
    const S0 = S.makeRotationY(b.yaw).setPosition(b.x, this.y + TABLE.cushion + 0.08 - b.B.hipY, b.z); solveBody(b.B, S0, p, K); const q = K.sh[1], R = 0.25, U = -0.3, F = -0.06, dx = e.x - c * R + s * F - q.x, dz = e.z + s * R + c * F - q.z; p.x = dx * c - dz * s; p.z = dx * s + dz * c; p.bounce = e.y + U - q.y;
  }
  arm(b, a, i, g, rt) { if (i === 0 && this.eye && b.sit >= 0.5) { const q = b.k.sh[0]; g.on = 1; g.W.set(q.x, q.y - 0.42, q.z); g.Z.set(0, -1, 0); g.Y.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); g.pole.set(0, 0, -1); g.shape = 'rest'; return g; } return super.arm(b, a, i, g, rt); }
}

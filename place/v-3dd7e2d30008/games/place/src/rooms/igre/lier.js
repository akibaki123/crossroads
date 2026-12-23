// A BODY LYING BACK, for him and for everybody who sees him: hips on the cushions, his back propped up, one leg out, the other knee up, a hand behind his head and one on his belly, and his head turned
// where he really looks. As table/body.js it is a use's `does` (kind 'seat', with `legs`, `pose`, `arm`). Which places there are: lie.js.
import * as THREE from 'three';
import { out } from '../../plan.js';
import { aim } from './table/body.js';
const M4 = THREE.Matrix4, V = THREE.Vector3, S0 = new M4(), A = new V(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Lier {
  // r: the room; q: a place of lie.js. gaze(id): where the one who lies there looks, [yaw, pitch] of the house
  constructor(r, q, gaze) { const p = out(r, q.at[0], q.at[1]); this.q = q; this.gaze = gaze; this.x = p[0]; this.z = p[1]; this.yaw = wrap(q.yaw + r.yaw); this.y = r.y + q.y; this.back = (1 - q.up) * 1.5; }
  does(id) { return { kind: 'seat', x: this.x, y: this.y, z: this.z, yaw: this.yaw, h: 0.03, table: 0.3, cards: 0, legs: { y: this.y + 0.045 - (this.q.sink ?? 0.075) }, pose: (b, p) => this.pose(b, p, id), arm: (b, a, i, g, rt) => this.arm(b, a, i, g, rt) }; }
  pose(b, p, id) { if (b.sit < 0.3) return; const k = clamp((b.sit - 0.3) / 0.7, 0, 1), B = b.B; S0.makeRotationY(b.yaw).setPosition(this.x, this.y + 0.11 - B.hipY, this.z); p.lean = -B.leanRest - this.back * k; p.twist = 0; p.side = 0.03; const [y, q] = this.gaze(id); aim(b, p, S0, y, q); }
  arm(b, a, i, g, rt) {
    if (b.sit < 0.7) return null; if (b.sg && (i === 1 || b.sg.g === 'clap')) return undefined; const B = b.B, m = i ? b.k.pelvis : b.k.chest; g.on = 1; const d = (x, y, z, o) => o.set(x, y, z).transformDirection(m);
    if (i) { g.W.set(-0.15, B.bellyC.y + 0.1, B.belly + 0.045).applyMatrix4(m); d(0.92, 0.1, 0.12, g.Z); d(0.05, 0.1, 1, g.Y); d(-1, -0.4, 0.1, g.pole); g.shape = 'rest'; return g; }
    A.copy(B.neckBase); g.W.set(0.15, A.y + B.neck + B.headR * 0.75, -0.1 - B.headR * 0.55).applyMatrix4(m); d(-0.9, 0.35, -0.1, g.Z); d(0.1, 0.1, -1, g.Y); d(1, 0.45, -0.1, g.pole); g.shape = 'rest'; return g;
  }
}

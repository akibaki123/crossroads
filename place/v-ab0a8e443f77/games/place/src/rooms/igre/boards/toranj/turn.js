// A TURN on the page that runs it: the wood, and what comes of it. ended(): null | 'done' (it stood) | 'fell'. Pure: the check and the page use the same.
import { LAW } from './rule.js';
import { storeys } from './blocks.js';
export class Turn {
  constructor(W, P) { this.W = W; W.set(P); this.was = null; this.t = 0; this.up = 0; this.palm = 9; this.res = null; this.by = null; this.loose = -1; this.missed = 0; }   // missed: six times it wouldn't lie: then it stays on the table and the next one is on turn; loose: his block fell beside the tower: he picks it up again
  get ready() { return !!this.was; }
  slam(dx, dz, k) { this.palm = 0; this.W.shake(dx, dz, k); }
  step(dt) {
    const W = this.W; if (!this.was) { W.settle(7); if (W.settling > 0) return null; this.was = W.poses(); } this.t += dt; this.palm += dt; W.step(dt); if (this.res) return this.res; const mine = W.laid >= 0 ? W.laid : W.grip ? W.grip.i : W.out >= 0 ? W.out : this.last ?? -1; if (W.grip && W.grip.tap == null) this.last = W.grip.i;
    if (!(W.asleep && this.res === null && W.laid < 0)) { if (W.fallen(this.was, W.laid >= 0 ? W.laid : mine).length >= LAW.DOWN) { this.res = 'fell'; W.rough(true); this.by = this.palm < LAW.PALM ? 'palm' : 'hand'; W.drop(); if (W.fly) { const f = W.fly; W.fly = null; W.lay(f.i, f.pose, [f.vel[0], 0, f.vel[1]]); } return this.res; } /* (what he had in his fingers drops too) */ }
    if (W.laid >= 0 && !W.fly) { const p = W.pose(W.laid); if (p[1] < 0.05 && storeys(W.poses()).length > 5 && ++this.missed < 6) { this.last = this.loose = W.laid; W.laid = -1; this.up = 0; } else { // it stands when for so long nothing has gone further than a hair from where it was (a block on an edge may shiver for ever)
      this.up += dt; const P = W.poses(); if (!this.ref || P.some((q, i) => Math.hypot(q[0] - this.ref[i][0], q[1] - this.ref[i][1], q[2] - this.ref[i][2]) > 0.0012)) { this.ref = P; this.up = 0; } if (this.up >= LAW.STAND) this.res = 'done'; } }
    return this.res;
  }
}

// ON DECK: he stands, walks and sits on something that moves (the bingo boat; place/index.js `boat`). Where he is is kept in the boat's own metres and goes over the line that way (pose, hold: DECK), so for his friends too he moves with it and never slides.
// He walks round the table between the chairs and the rail; whoever pushes against the rail for a moment goes ashore (gone: true).
import { LEGS } from './walk.js';
export const DECK = 9;                 // the word in a pose's `hold`: x y z yaw are the boat's
const PUSH = 0.42, WALK = 1.7;
export class Deck {
  constructor(place, me) { this.B = place.boat; this.me = me; this.x = 0; this.z = 0; this.y = this.B ? this.B.deck : 0; this.push = 0; this.gone = false; this.v = 0; this.on = false; }
  // on to it, where its rail is nearest to (x, z) of the bay, or at a chair's back
  nearest(x, z) { const q = this.B.from(x, 0, z), l = Math.hypot(q[0], q[2]) || 1, r = (this.B.r[0] + this.B.r[1]) / 2; return [q[0] / l * r, q[2] / l * r]; }
  put([x, z]) { this.x = x; this.z = z; this.push = 0; this.gone = false; this.on = true; this.me.ride = this.ride; this.me.rideYaw = this.B.yaw; }
  off() { this.on = false; this.me.ride = null; }
  chair(i) { const a = this.B.first + i / this.B.chairs * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }
  // he sits on chair i: carried along with it; yaw follows the boat's turning
  sit(i) { const [c, s] = this.chair(i), p = this.B.to(c * this.B.seat, this.B.deck, s * this.B.seat), me = this.me; me.x = p[0]; me.y = p[1] - me.sink; me.z = p[2]; me.vx = me.vz = me.v = 0; me.yaw = this.B.yaw + Math.atan2(-c, -s); this.x = c * this.B.r[0]; this.z = s * this.B.r[0]; }
  ride = () => { const p = this.B.to(this.x, this.B.deck, this.z); return { x: p[0], y: p[1], z: p[2], yaw: this.B.yaw }; };
  step(dt, k) {
    const me = this.me, l = Math.hypot(k.f, k.r) || 1, s = Math.sin(me.yaw - this.B.yaw), c = Math.cos(me.yaw - this.B.yaw), dx = (s * k.f - c * k.r) / l, dz = (c * k.f + s * k.r) / l, [r0, r1] = this.B.r, sp = k.f || k.r ? WALK * (k.run ? 1.5 : 1) : 0, x0 = this.x, z0 = this.z;
    let x = this.x + dx * sp * dt, z = this.z + dz * sp * dt; const r = Math.hypot(x, z) || 1; if (r > r1 && sp && (dx * x + dz * z) / r > 0.45) this.push += dt; else this.push = Math.max(0, this.push - dt * 2); if (this.push > PUSH) this.gone = true;
    const R = Math.max(r0, Math.min(r1, r)); this.x = x * R / r; this.z = z * R / r; this.v = Math.hypot(this.x - x0, this.z - z0) / Math.max(dt, 1e-3); return this;
  }
  // what the friends are told, and what is told back
  pose(sitting = null) { const me = this.me, q = sitting === null ? [this.x, this.B.deck, this.z] : [this.chair(sitting)[0] * this.B.seat, this.B.deck, this.chair(sitting)[1] * this.B.seat]; return { x: q[0], y: q[1], z: q[2], yaw: me.yaw - this.B.yaw, pitch: me.pitch, go: this.v > 0.1 && sitting === null ? 1 : 0, hold: DECK }; }
  static read(B, o) { if (!o || !B || o.hold !== DECK) return o; const p = B.to(o.x, o.y, o.z); return { ...o, deck: { x: o.x, y: o.y, z: o.z, yaw: o.yaw, pitch: o.pitch, go: o.go }, x: p[0], y: p[1], z: p[2], yaw: o.yaw + B.yaw }; }
}
export const EYE = LEGS.eye;

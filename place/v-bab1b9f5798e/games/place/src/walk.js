// His own walking: keys to a spot, a speed, a height. Pure: the check walks it through the house in Node.
import { push, floorAt, roomAt, roofAt, BODY } from './plan.js';
export const WALK = { slow: 1.55, fast: 3.0, up: 9, down: 11, step: 0.05 };   // m/s, and how quickly he gets there and stops
// a hop: m/s he leaves the floor with and what pulls him back (0.36 m, half a second), how much his legs steer him in the air; LOW: m/s crouched; KNEES: how much further from a wall his middle is kept then (m), or his knees would be in it
export const HOP = { V: 2.75, G: 10.5, STEER: 1.6, LOW: 0.85, ROOM: 0.1, KNEES: 0.07 };
export class Walk {
  constructor(H, at) { this.H = H; this.x = at.x; this.z = at.z; this.yaw = at.yaw || 0; this.pitch = 0; this.vx = 0; this.vz = 0; const f = floorAt(H, at.x, at.z); this.y = f ?? 0; this.v = 0; this.room = roomAt(H, at.x, at.z); this.up = false; this.vy = 0; this.low = false; this.tall = 1.75; this.air = 0; this.landed = 0; this.wide = 0; }
  // keys: { f, r } forward and right -1..1, hurry; top: m/s, no faster (on hands and knees: drops/); low: he crouches; jump: he hops, if he stands on something and there is room over him. `up`: his feet are off the floor, `air` how far, `landed`: m/s he came down with in this step (0: he didn't). tall: how high the top of his head is
  step(dt, k, shut, others) {
    dt = Math.min(dt, 0.1); let n = Math.max(1, Math.ceil(dt / 0.02)); const h = dt / n; this.landed = 0; this.low = !!k.low && !this.up; if (k.jump && !this.up && !this.low && roofAt(this.H, this.x, this.z, this.room && this.room.id) - this.y > this.tall + HOP.ROOM) { this.up = true; this.vy = HOP.V; }
    while (n--) {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw); let mx = s * k.f - c * k.r, mz = c * k.f + s * k.r; const l = Math.hypot(mx, mz), st = this.steps && !this.up ? 0.64 : 1, top = (k.top != null ? k.top : this.low ? HOP.LOW : k.hurry && k.f > 0 ? WALK.fast : WALK.slow * (k.f < 0 ? 0.8 : 1)) * st;
      if (l > 1) { mx /= l; mz /= l; }
      const a = 1 - Math.exp(-h * (this.up ? (l > 0.01 ? HOP.STEER : 0) : l > 0.01 ? WALK.up : WALK.down)); this.vx += (mx * top - this.vx) * a; this.vz += (mz * top - this.vz) * a;
      const x0 = this.x, z0 = this.z; this.x += this.vx * h; this.z += this.vz * h;
      if (others) for (const o of others) { const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), m = o.near || 0.4; if (d < m && d > 1e-4 && Math.abs((o.y ?? this.y) - this.y) < 1) { const g = Math.min(m - d, 0.75 * h); this.x += dx / d * g; this.z += dz / d * g; } }   // (people squeeze past each other: slower than a walk, so nobody can block a door)
      { const q = this.low ? HOP.KNEES : 0; this.wide += Math.max(-0.35 * h, Math.min(0.35 * h, q - this.wide)); } push(this.H, this, BODY + this.wide, shut);
      if (!roomAt(this.H, this.x, this.z, this.room && this.room.id)) { this.x = x0; this.z = z0; push(this.H, this, undefined, shut); }
      if (this.up) { const hint = this.room && this.room.id, r1 = roofAt(this.H, this.x, this.z, hint); if (this.y + this.tall > r1 - 0.02 && r1 < roofAt(this.H, x0, z0, hint) - 0.03) { this.x = x0; this.z = z0; } }   // (his head against the wall over a door: he comes down before it)
      const rx = (this.x - x0) / h, rz = (this.z - z0) / h, m = Math.hypot(rx, rz); if (m < Math.hypot(this.vx, this.vz) - 0.02) { this.vx = rx; this.vz = rz; } // (a wall takes the speed that went into it)
      this.v = m; const f = floorAt(this.H, this.x, this.z, false, this.room && this.room.id); if (this.up) { this.vy -= HOP.G * h; this.y += this.vy * h; const top = roofAt(this.H, this.x, this.z, this.room && this.room.id) - this.tall - 0.02; if (this.y > top && this.vy > 0) { this.y = Math.max(f ?? top, top); this.vy = 0; } if (f != null && this.y <= f) { this.y = f; if (this.vy <= 0) { this.up = false; this.landed = -this.vy; this.vy = 0; } } } else if (f != null) this.y += (f - this.y) * (1 - Math.exp(-h * 18)); this.air = this.up && f != null ? this.y - f : 0;
      this.room = roomAt(this.H, this.x, this.z, this.room && this.room.id) || this.room;
    }
    { this.steps = false; if (this.room) for (const f of this.room.floors) if (f.y1 !== f.y && this.x >= f.r[0] && this.x <= f.r[2] && this.z >= f.r[1] && this.z <= f.r[3]) this.steps = true; }   // (steps are taken one at a time)
    if (this.v < 0.02) this.v = 0;
    return this;
  }
}

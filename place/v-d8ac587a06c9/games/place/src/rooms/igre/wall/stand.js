// WHO STANDS AT THE GLASS, face to it (pure: test/house-wall.mjs walks him past it). The settings come up only for him who has stopped before it and looks at it; whoever goes by, looks along it, or sits anywhere gets nothing.
import { glass, HALF } from '../pieces.js';
export const STAND = { NEAR: 1.2, FAR: 1.45, SEE: 0.8, LOSE: 1.15, LEVEL: 0.9, CALL: 2.6, SLOW: 0.3, WAIT: 0.22, AWAY: 0.9, GONE: 0.4 };   // m from the glass to his middle: where it comes, where it goes; how far aside he may look (radians), how far up or down; m/s; how long he has stood, s; so fast along it for so long and it goes too
// the spot of the glass before x z: where it is, which way is in, how far off
export function foot(x, z) { let a = Math.max(-HALF, Math.min(HALF, x)); const s = 2.04 / HALF ** 2; for (let i = 0; i < 4; i++) { const d = s * a; a = Math.max(-HALF, Math.min(HALF, a + ((x - a) + d * (z - glass(a))) / (1 + d * d))); } return spotAt(a, x, z); }
export function spotAt(a, x = a, z = glass(a)) { const d = 2.04 / HALF ** 2 * a, l = Math.hypot(d, 1), g = glass(a), nx = -d / l, nz = 1 / l; return { x: a, z: g, nx, nz, d: (x - a) * nx + (z - g) * nz }; }
export class Stand {
  constructor() { this.on = false; this.t = 0; this.run = 0; this.far = STAND.FAR; }
  // he is a little further off and asks for them (E): there at once, and they stay as far off as he asked from. near: could he
  near(p) { const f = foot(p.x, p.z), aside = Math.acos(Math.max(-1, Math.min(1, -(Math.sin(p.yaw) * f.nx + Math.cos(p.yaw) * f.nz)))); return !this.on && f.d < STAND.CALL && aside < STAND.LOSE; }
  call(p) { if (!this.near(p)) return false; this.f = foot(p.x, p.z); this.on = true; this.run = 0; this.far = Math.max(STAND.FAR, this.f.d + 0.3); return true; }
  // p: { x, z, yaw } in the room's metres, pitch, v how fast he goes; may: is he on his feet and free
  step(dt, p, may, own = true) {   // own: do they come by themselves (not while he has the pistol up)
    if (!may) { this.on = false; this.t = this.run = 0; return false; } const f = this.f = foot(p.x, p.z), aside = Math.acos(Math.max(-1, Math.min(1, -(Math.sin(p.yaw) * f.nx + Math.cos(p.yaw) * f.nz))));
    if (this.on) { this.run = p.v > STAND.AWAY ? this.run + dt : 0; if (f.d > this.far || aside > STAND.LOSE || this.run > STAND.GONE) { this.on = false; this.t = this.run = 0; } return this.on; } this.far = STAND.FAR; if (!own) { this.t = 0; return false; }
    this.t = f.d < STAND.NEAR && aside < STAND.SEE && Math.abs(p.pitch) < STAND.LEVEL && p.v < STAND.SLOW ? this.t + dt : 0; if (this.t > STAND.WAIT) { this.on = true; this.run = 0; } return this.on;
  }
}

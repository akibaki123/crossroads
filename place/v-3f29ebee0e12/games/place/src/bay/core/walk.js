// His own legs in the bay: walk, run, jump, fall, swim, and being carried along a path (the cannon; later the lift, a cougar's jaws). Pure: the check walks it in Node.
import { roomy } from '../../unstuck.js';
export const LEGS = { walk: 2.4, run: 5.2, back: 0.75, swim: 1.7, up: 10, down: 12, air: 2.5, jump: 4.7, g: 14, step: 0.5, slide: 4.2, r: 0.28, eye: 1.64, float: 1.42 };   // (slide: m/s along the ground, how fast one slips down the volcano)   // m/s; up, down: how quickly he gets there and stops; step: how high a kerb he may be asked to come down without falling (how high he can step UP is the place's own business: floorAt); float: how deep he hangs in the water
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export class Walk {
  constructor(place, at) { this.P = place; this.x = at.x; this.z = at.z; this.y = at.y || 0; this.yaw = at.yaw || 0; this.pitch = 0; this.vx = this.vy = this.vz = 0; this.on = true; this.wet = false; this.path = null; this.v = 0; this.surf = 0; this.sink = 0; this.slip = null; const f = place.floorAt(this.x, this.z, this.y); if (f) this.y = f.y; }
  // sink: m the whole place has fallen just now (the earthquake): a path is written for the place as it stands, and ends where the ground is when he comes down
  // afoot: he walks it himself (out of the ice door): his hands keep what they hold
  // points: [[x, y, z], ...] gone through smoothly in secs; arc: metres over the straight line (two points: a cannon). -> a promise, when he is down
  carry({ points, secs, arc = 0, look = true, afoot = false }) { if (this.path) this.path.done();   /* (carried on somewhere else: whoever waits for the end of the first way is not left waiting) */ return new Promise((done) => { this.path = { d0: this.sink, p: points[0][0] === 'me' ? [[this.x, this.y + this.sink, this.z], ...points.slice(1)] : points, secs, arc, look, afoot, t: 0, done }; this.vx = this.vy = this.vz = 0; this.slip = null; }); }
  onPath(u) { const q = this.path, n = q.p.length - 1, s = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(s), t = s - i, a = q.p[i], b = q.p[i + 1], z = q.p[Math.max(0, i - 1)], c = q.p[Math.min(n, i + 2)];
    const at = (k) => 0.5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t * t * t); return [at(0), at(1) + q.arc * 4 * u * (1 - u), at(2)]; }
  // k: { f, r } forward and right -1..1, run, jump; top: m/s, no faster (on hands and knees: drops/)
  step(dt, k) {
    dt = Math.min(dt, 0.1); const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; this.landed = 0; for (let i = 0; i < n; i++) this.one(h, k); return this;
  }
  one(h, k) {
    const P = this.P;
    if (this.ride) { const p = this.ride(), d = wrap(p.yaw - (this.rideYaw ?? p.yaw)); this.rideYaw = p.yaw; this.yaw += d; this.x = p.x; this.y = p.y - this.sink; this.z = p.z; this.vx = this.vy = this.vz = this.v = 0; this.on = true; this.wet = false; return; } this.rideYaw = undefined;   // (he stands on something that moves: the bingo boat)
    if (this.path && this.path.fly) { this.path.fly(h, k); return; }   // (moved by somebody else: the plane's wing, the parachute, ride.js)
    if (this.path) { const q = this.path; if (q.track) q.p[q.p.length - 1] = q.track(); const x0 = this.x, y0 = this.y, z0 = this.z; q.t += h; const u = Math.min(1, q.t / q.secs), p = this.onPath(u); p[1] -= q.d0 + (this.sink - q.d0) * u * u; this.x = p[0]; this.y = p[1]; this.z = p[2]; this.v = Math.hypot(this.x - x0, this.y - y0, this.z - z0) / h; this.on = false; this.wet = false;
      if (q.look && Math.hypot(this.x - x0, this.z - z0) > 1e-4 && u < 0.98) { this.yaw += wrap(Math.atan2(this.x - x0, this.z - z0) - this.yaw) * (1 - Math.exp(-h * 3)); }
      if (u >= 1) { this.path = null; this.vx = this.vz = this.vy = 0; const f = P.floorAt(this.x, this.z, this.y); if (f && f.kind !== 'water') { this.y = f.y; this.on = true; } this.landed = 9; q.done(); } return; }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), L = LEGS; let mx = s * k.f - c * k.r, mz = c * k.f + s * k.r; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const top = this.wet ? L.swim : (k.top != null ? k.top : k.run && k.f > 0 ? L.run : L.walk * (k.f < 0 ? L.back : 1)), a = 1 - Math.exp(-h * (!this.on && !this.wet ? L.air : l > 0.01 ? L.up : L.down) * (this.wet ? 0.35 : 1)); this.vx += (mx * top - this.vx) * a; this.vz += (mz * top - this.vz) * a;
    if (k.jump && this.on) { this.vy = L.jump; this.on = false; }
    // along x, then along z: he slides along what is in the way
    if (this.slip && this.sliding(h, mx, mz)) return;
    const base = this.wet ? this.surf : this.y; let hit = false;   // (a swimmer is asked about as somebody whose feet are at the water's face)
    const free = (x, z) => { const g = P.floorAt(x, z, base); return !!g && (!this.dry || this.wet || g.kind !== 'water') && !P.blocked(x, z, base, L.r) && !(!this.on && !this.wet && g.kind !== 'water' && !g.slide && (Math.abs(base - g.y) < 1.3 || this.vy < -1) && P.blocked(x, z, g.y, L.r)); };   // (in a jump what stands on the floor under him is in his way as if he walked: nobody comes down inside a table, his 28 Dec 21:24)
      // dry: the water's edge is a wall (his 28 Dec 01:45: nobody falls in for now)
    const x1 = this.x + this.vx * h, z1 = this.z + this.vz * h;
    if (free(x1, z1)) { this.x = x1; this.z = z1; } else { // along the wall, however it stands: the way nearest to his own that is free, as fast as his own goes along it
      hit = true; let on = false; for (const a of [0.2, 0.45, 0.7, 0.95, 1.2, 1.45]) { for (const e of [a, -a]) { const c = Math.cos(e), q = Math.sin(e), ax = (this.vx * c + this.vz * q) * c, az = (this.vz * c - this.vx * q) * c; if (free(this.x + ax * h, this.z + az * h)) { this.x += ax * h; this.z += az * h; this.vx = ax; this.vz = az; on = true; break; } } if (on) break; }
      if (!on) this.vx = this.vz = 0; }
    // round a post or a barrel met head on (never in the air: a fall goes straight down): where that gives nothing he goes along it to the side that is open (the side he chose last, while it lasts)
    if (hit && (this.on || this.wet) && l > 0.01 && Math.hypot(this.vx, this.vz) < top * 0.3) { let done = false; for (const g of [0.7, 1.15, 1.45]) { for (const e of [this.side || 1, -(this.side || 1)]) { const S = Math.sin(g * e), C = Math.cos(g * e), v = top * Math.max(0.3, C), dx = (mx * C + mz * S) * v, dz = (mz * C - mx * S) * v; if (free(this.x + dx * h, this.z + dz * h) && free(this.x + dx * 0.12, this.z + dz * 0.12)) { this.x += dx * h; this.z += dz * h; this.vx = dx; this.vz = dz; this.side = e; done = true; break; } } if (done) break; } }
    void hit; this.v = Math.hypot(this.vx, this.vz); const f = P.floorAt(this.x, this.z, base);
    if (!f) { this.void = (this.void || 0) + h; if (this.wet) return; if (this.on && this.void > 0.3) this.on = false; if (!this.on) { this.vy -= L.g * h; this.y += this.vy * h; if (this.y < -4 - this.sink) { const b = this.prev || this.last; if (b) { [this.x, this.y, this.z] = b; this.y -= this.sink; this.on = true; } this.vx = this.vy = this.vz = 0; } } return; } this.void = 0;   // (high over the open sea the place has no floor for him: he falls till it has one; he hung there. Below everything: back where he last stood)
    if (f.kind === 'water') { this.surf = f.y; const top2 = f.y - L.float; if (this.y > top2 + 0.05 && !this.wet) { this.on = false; this.vy -= L.g * h; this.y += this.vy * h; if (this.y <= top2) { this.wet = true; this.landed = 5; } } else { this.wet = true; this.on = false; this.vy += ((top2 - this.y) * 9 - this.vy * 3.4) * h; this.y += this.vy * h; } return; }
    if (f.slide && this.y + Math.min(0, this.vy - L.g * h) * h <= f.y + 0.03) { this.landed = Math.max(this.landed, -this.vy); this.y = f.y; this.vy = 0; this.on = this.wet = false; this.slid = true; this.slip = { v: Math.max(1, this.vx * f.slide[0] + this.vz * f.slide[1]), held: 0 }; return; }
    this.wet = false; if (this.on) { this.lastT = (this.lastT || 0) + h; if (f.kind !== 'bed' && (!this.last || this.lastT > 0.5)) {   /* (never the bed the sea has run off: it comes back) */ this.lastT = 0; this.prev = this.last; this.last = [this.x, f.y + this.sink, this.z]; } }
    if (this.on) { if (f.y < this.y - L.step) { this.on = false; this.vy = 0; } else { this.y += (f.y - this.y) * (1 - Math.exp(-h * 16)); return; } }
    this.vy -= L.g * h; this.y += this.vy * h; if (this.y <= f.y) { this.landed = Math.max(this.landed, -this.vy); this.y = f.y; this.vy = 0; this.on = true; if (this.slid || (P.fallen && P.fallen(this.x, this.z))) this.aside(); }
  }
  // down a slope nobody can stand on (floorAt's `slide`: the volcano's skin): out and down, he can only lean a little to a side, till there is ground under him again. -> false: he is off it
  sliding(h, mx, mz) {
    const P = this.P, L = LEGS, q = this.slip, f = P.floorAt(this.x, this.z, this.y); if (!f || !f.slide || f.y < this.y - 0.4) { this.slip = null; return false; }
    q.v = Math.min(L.slide, q.v + L.g * 0.45 * h); const [dx, dz] = f.slide, lean = Math.max(-0.45, Math.min(0.45, (mx * -dz + mz * dx) * 0.45)), a0 = Math.atan2(dx, dz) - Math.atan(lean); this.on = this.wet = false;
    for (const e of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.5, -1.5]) { const v = q.v * Math.max(0.35, Math.cos(e)), vx = Math.sin(a0 + e) * v, vz = Math.cos(a0 + e) * v, x = this.x + vx * h, z = this.z + vz * h, g = P.floorAt(x, z, this.y);
      if (!g || g.kind === 'water' || P.blocked(x, z, g.slide ? g.y : this.y, L.r, true)) continue; const y0 = this.y; this.x = x; this.z = z; this.vx = vx; this.vz = vz; this.v = v; q.held = 0; if (g.slide) { this.y = g.y; this.vy = Math.max(-9, (g.y - y0) / h); } else { this.slip = null; this.vy = Math.max(-4, this.vy); } return true; }
    this.v = 0; q.v = 1; if ((q.held += h) > 0.6) { const b = this.prev || this.last; this.slip = null; if (b) { [this.x, this.y, this.z] = b; this.y -= this.sink; } this.vx = this.vy = this.vz = 0; this.on = !!b; }   // (held fast by something: back where he last stood)
    return true;
  }
  // he has come down in a gap that is too narrow for him, or in something roped off: a step aside, a hop where it is farther, onto the nearest ground where he can stand (slid down the volcano: and walk away from)
  aside() {
    if (this.P.hot && this.P.hot(this.x, this.z, this.y)) { this.slid = false; return; }   // (on the lava: burn.js throws him off it)
    const P = this.P, r = LEGS.r, ok = (x, z) => { const g = P.floorAt(x, z, this.y); return !!g && g.kind !== 'water' && !g.slide && Math.abs(g.y - this.y) < 0.62 && !P.blocked(x, z, g.y, r) && (!slid || roomy(x, z, g.y, (X, Z, Y) => { const k = P.floorAt(X, Z, Y); return k && k.kind !== 'water' && !k.slide && Math.abs(k.y - Y) < 0.62 && !P.blocked(X, Z, k.y, r + 0.06) ? k.y : null; }, 160)); }, slid = this.slid, side = P.fallen ? P.fallen(this.x, this.z) : 0; this.slid = false; if (ok(this.x, this.z)) return;
    for (let d = 0.08; d < 8; d += 0.08 + d * 0.04) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = this.x + Math.sin(a) * d, z = this.z + Math.cos(a) * d; if ((side && P.fallen(x, z) === 3 - side) || !ok(x, z)) continue; if (d < 0.5) { this.x = x; this.z = z; } else this.carry({ points: [['me'], [x, P.floorAt(x, z, this.y).y + this.sink, z]], secs: 0.3 + d * 0.12, arc: 0.4 + d * 0.12, look: false }); return; }
  }
}

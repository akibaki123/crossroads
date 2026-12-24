// THE MOUSE IS THE CUE (pure: the check drives it with a made-up mouse). Left and right turn it round the white, slowly the finer; the left button held: towards him draws it back, away from him pushes it,
// and when the tip gets to the ball that is the shot, as hard as it was moving just then. Let go before that and nothing happened. Up and down without the button: how high his eyes are. The right button: he looks
// round. W S A D: where on the ball the tip goes. His eyes are low behind the white on his turn, and on his own shoulders the rest of the time.
import { A, B, R, VMAX, TIP, free } from './physics.js';
export const CUE = { REST: 0.028, PULL: 0.34, LONG: 1.42 };           // m: the tip's place before the ball at rest, how far it can be drawn back, how long a cue is
export const HAND = {
  FINE: 0.00021, WIDE: 0.0021, SLOW: 220, FAST: 2600,                 // rad for a dot of the mouse: moved slower than SLOW (dots a second), faster than FAST
  STROKE: 0.0006, ARM: 0.03, WINDOW: 0.05,                            // m of the cue for a dot; drawn back at least so much before a push counts; the speed is that of the last so many s
  GAIN: 2.15, SHORT: 0.55,                                            // from the tip's speed to the ball's; a short pull can't be a break: at most VMAX (pull / PULL) ^ SHORT
  LIFT: 0.0011, PUT: 0.00085, TIPV: 0.55,                             // his eyes up and down for a dot; the white in his hand, m for a dot; the tip over the ball, of R a second
  STAY: 1.7, RISE: 1.9, SINK: 3.6,                                    // s low after a shot; how quickly (1/s) he gets up and bends down
  CALM: 0.9,                                                          // the push's own rest never turns his head: not while the button is down, and at most so many s after
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; }, soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// low behind the white: el 0 (along the cue) .. 1 (from above). y over the cloth
export const lowEye = (x, z, yaw, el) => { const s = Math.sin(yaw), c = Math.cos(yaw), D = 0.66 + 0.16 * el, y = 0.27 + 0.5 * el, to = 0.5 + 0.25 * el; return { x: x - s * D, y, z: z - c * D, yaw, pitch: -Math.atan2(y - 0.02, D + to), fov: 50 }; };
export const putEye = (yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw), D = 0.75 + Math.abs(c) * 0.5; return { x: -s * D, y: 0.86, z: -c * D, yaw, pitch: -0.72, fov: 62 }; };
export class Hand {
  constructor(yaw = 0) { this.yaw = yaw; this.el = 0.22; this.reset(); this.k = 0; this.low = 0; this.speed = 0; this.look = { yaw: 0, pitch: 0 }; this.was = { l: false }; this.t = 0; this.stay = 0; this.calm = 0; this.e = null; this.p = null; }
  reset() { this.back = 0; this.pulled = 0; this.held = false; this.log = []; this.sx = this.sy = 0; }
  // his turn begins: the white (or null: it is in his hand, p where it starts), and which way he aims for a start
  turn(yaw, put) { this.reset(); this.yaw = yaw; this.p = put ? put.slice() : null; this.putYaw = this.p ? Math.round(yaw / (Math.PI / 2)) * Math.PI / 2 : 0; this.need = true; }
  sway(d) { return d > 0.3 ? d * 0.0034 * (Math.sin(this.t * 0.9) + 0.6 * Math.sin(this.t * 2.1 + 1) + 0.25 * Math.sin(this.t * 5.3)) : 0; }
  get putting() { return !!this.p; }
  // i: { dx, dy, l, r, w (up), s, a, d }; o: { my (he may shoot), white [x, z], P the balls, drunk, stand: { x, y, z, yaw } his eyes when he stands (y over the cloth) }. Returns null | { k: 'shot', v } | { k: 'put' }
  step(dt, i, o) {
    dt = Math.min(dt, 0.1); this.t += dt; let ev = null; const v = Math.hypot(i.dx, i.dy) / Math.max(dt, 0.004); this.speed += (v - this.speed) * (1 - Math.exp(-dt * 24)); const press = i.l && !this.was.l; this.was.l = !!i.l; if (!i.l) this.need = false; const my = o.my, L = this.look; this.say = null;
    if (this.calm > 0) { if (!i.l) { this.calm -= dt; if (this.speed < 160) this.calm -= dt * 3; } if (my) this.calm = 0; }
    if (this.calm > 0 && !i.r) { /* the hand is still on its way: his eyes are on the table */ }
    else if (i.r || !my) { const f = 0.0021, top = my ? 0.9 : 0.75; L.yaw = clamp(L.yaw - i.dx * f, my ? -2.6 : -3.1, my ? 2.6 : 3.1); L.pitch = clamp(L.pitch - i.dy * f, -1.1, top); }
    else { const q = Math.exp(-dt * 6); L.yaw *= q; L.pitch *= q; }
    if (!my) { this.held = false; this.back = 0; } else if (i.r) { /* the cue rests */ if (this.held) { this.held = false; this.back = 0; } }
    else if (this.p) { // the white in his hand
      const s = Math.sin(this.putYaw), c = Math.cos(this.putYaw), u = i.dx * HAND.PUT, f = -i.dy * HAND.PUT, x = clamp(this.p[0] - c * u + s * f, -A + R, A - R), z = clamp(this.p[1] + s * u + c * f, -B + R, B - R); this.p = [x, z]; this.ok = free(o.P, x, z); if (press && !this.need && this.ok) { ev = { k: 'put', p: this.p }; this.p = null; this.need = true; } }
    else {
      if (press) { this.held = true; this.pulled = 0; this.log = []; this.back = 0; }
      if (this.held && !i.l) { this.held = false; }                    // (let go: it goes back to its place, no shot)
      if (this.held) {
        const b0 = this.back; this.back = Math.min(CUE.PULL, this.back + i.dy * HAND.STROKE); if (this.back < 0 && this.pulled < HAND.ARM) this.back = 0; if (this.back > this.pulled) this.pulled = this.back; this.log.push([this.t, this.back]); while (this.log.length > 2 && this.t - this.log[1][0] >= HAND.WINDOW) this.log.shift();
        if (this.pulled >= HAND.ARM && this.back <= -CUE.REST) { // there: how fast it was going, over the last moment before
          const q = this.log[0], w = Math.max(dt, this.t - q[0]), tip = Math.max(0, (Math.min(q[1], this.pulled) - this.back) / w); const top = VMAX * Math.min(1, (this.pulled / CUE.PULL)) ** HAND.SHORT; ev = { k: 'shot', v: clamp(tip * HAND.GAIN, 0.12, top), tip }; this.held = false; this.back = -CUE.REST; this.stay = HAND.STAY; this.calm = HAND.CALM; this.went = 0; }
        void b0; }
      else { this.back *= Math.exp(-dt * 12); if (Math.abs(this.back) < 1e-4) this.back = 0;
        const g = mix(HAND.FINE, HAND.WIDE, soft((this.speed - HAND.SLOW) / (HAND.FAST - HAND.SLOW))); if (Math.abs(i.dx) > 0) this.yaw = wrap(this.yaw - i.dx * g); if (Math.abs(i.dy) > Math.abs(i.dx) * 0.8) this.el = clamp(this.el + i.dy * HAND.LIFT, 0, 1);
        const m = HAND.TIPV * dt; if (i.w || i.s || i.a || i.d) { this.sy += ((i.w ? 1 : 0) - (i.s ? 1 : 0)) * m; this.sx += ((i.d ? 1 : 0) - (i.a ? 1 : 0)) * m; const q = Math.hypot(this.sx, this.sy); if (q > TIP) { this.sx *= TIP / q; this.sy *= TIP / q; } } } }
    this.aim = wrap(this.yaw + (my && !this.p ? this.sway(o.drunk || 0) : 0)); this.stay = Math.max(0, this.stay - dt);
    // his eyes: down behind the ball, or up on his shoulders. `k`: how far down
    const down = my || this.stay > 0, w = down ? HAND.SINK : HAND.RISE; this.kv = (this.kv || 0) + (w * w * ((down ? 1 : 0) - this.k) - 2 * w * (this.kv || 0)) * dt; this.k = clamp(this.k + this.kv * dt, 0, 1);
    if (my || !this.lowE) { const g = this.p ? putEye(this.putYaw) : lowEye(o.white[0], o.white[1], this.aim, this.el); if (!this.lowE || this.k < 0.05) this.lowE = g; else { const q = 1 - Math.exp(-dt * (this.p || this.into > 0 ? 7 : 40)); for (const n of ['x', 'y', 'z', 'pitch', 'fov']) this.lowE[n] = mix(this.lowE[n], g[n], q); this.lowE.yaw = wrap(this.lowE.yaw + wrap(g.yaw - this.lowE.yaw) * q); } this.into = this.p ? 0.6 : Math.max(0, (this.into || 0) - dt); }
    const a = o.stand, b = this.lowE, k = soft(this.k), up = { ...a, pitch: a.pitch ?? -0.45, fov: 62 }; const e = { x: mix(up.x, b.x, k), y: mix(up.y, b.y, k), z: mix(up.z, b.z, k), yaw: wrap(up.yaw + wrap(b.yaw - up.yaw) * k), pitch: mix(up.pitch, b.pitch, k), fov: mix(up.fov, b.fov, k) }; e.yaw = wrap(e.yaw + L.yaw); e.pitch = clamp(e.pitch + L.pitch, -1.45, 1.2); this.e = e; return ev;
  }
}

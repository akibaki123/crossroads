// HIS HAND ON THE TABLE, and his eyes that go after it. Pure numbers: the check drives it with a made-up mouse (test/house-igre.mjs).
// The mouse moves the hand over the table in metres, never a spot on the glass: when the view moves the hand stays over the same field. Over the board he leans in; back at the
// table's edge he sits up and sees faces. u: to his right, f: away from him, both from the table's middle; h: how high over the table the fingertips are.
import { TABLE } from './seats.js';
export const HAND = {
  GAIN: 0.0007,                        // m on the table for a dot of the mouse
  U: 0.36, F: [-0.5, 0.33], R: 0.43,     // how far it goes: to his sides, from him, from the middle of the table over the far half (what the shortest arm of the twelve gets to)
  IN: -0.352, OUT: -0.378,              // past this he leans in, back over that he sits up (the board starts at -0.32)
  LEAN: 7.5, FOLLOW: 5.5, BACK: 7,      // how quickly (1/s): he leans, his eyes go after the hand, they come back when the right button is let go
  UP: 0.045, CARRY: 0.045,               // m over the table: an empty hand; the foot of what it carries
  NEAR: 0.036,                          // a thing this near the fingertips is what they close on
  SHAKE: [0.3, 2, 0.9], FLING: 0.55,    // m/s, turns within so many s: that is a shake; or let go in a swing this fast
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
// where his eyes are and point for a hand at u f and a lean L (0 sits up, 1 over the board): { u, f, y (over the pit's floor), yaw (to his right), pitch, fov }
export function eyesFor(u, f, L, rest = null) {   // rest: another look for who sits back (a board that wants to be seen whole)
  const T = TABLE.top, a = { u: 0, f: -0.6, y: 0.975, yaw: 0, pitch: -0.35, fov: 62, ...rest }, pu = u * 0.3, pf = -0.53 + 0.12 * clamp(f + 0.32, 0, 0.64), tu = u * 0.55, tf = f * 0.34 - 0.03, y = T + 0.475;
  const b = { u: pu, f: pf, y, yaw: Math.atan2(tu - pu, tf - pf + 0.25), pitch: -Math.atan2(y - T, Math.hypot(tf - pf, tu - pu)), fov: 50 }; b.yaw *= 0.5;   // (never swings round: a little to the side at most)
  const o = {}; for (const k in a) o[k] = mix(a[k], b[k], L); return o;
}
export class Hand {
  constructor(rest = null) { this.rest = rest; this.reset(); }
  reset() { this.u = 0.1; this.f = -0.42; this.h = HAND.UP; this.L = 0; this.Lv = 0; this.lean = false; this.vu = this.u; this.vf = this.f; this.look = { yaw: 0, pitch: 0 }; this.pu = this.pf = 0; this.vel = [0, 0]; this.turns = []; this.dir = null; this.down = 0; this.was = false; this.palm = 9; this.sh = 0; this.t = 0; this.eyes = eyesFor(this.u, this.f, 0, this.rest); }
  // i: { dx, dy (the mouse), l, r (its buttons, held) }; held: has he a thing in his fingers, die: is it the die. Returns what happened: null | 'close' | 'open'
  step(dt, i, held = false, die = false) {
    dt = Math.min(dt, 0.1); this.t += dt; this.palm += dt; const mu = i.r ? 0 : i.dx * HAND.GAIN, mf = i.r ? 0 : -i.dy * HAND.GAIN, u0 = this.u, f0 = this.f;
    this.u = clamp(this.u + mu, -HAND.U, HAND.U); this.f = clamp(this.f + mf, HAND.F[0], HAND.F[1]); if (this.f > 0) { const q = Math.hypot(this.u, this.f); if (q > HAND.R) { this.u *= HAND.R / q; this.f *= HAND.R / q; } }
    // how fast, and whether he shakes it
    const k = 1 - Math.exp(-dt * 30), vu = dt > 0 ? (this.u - u0) / dt : 0, vf = dt > 0 ? (this.f - f0) / dt : 0; this.vel[0] += (vu - this.vel[0]) * k; this.vel[1] += (vf - this.vel[1]) * k; const v = Math.hypot(vu, vf), sv = Math.hypot(...this.vel);
    if (v > HAND.SHAKE[0]) { const d = [vu / v, vf / v]; if (this.dir && d[0] * this.dir[0] + d[1] * this.dir[1] < -0.2) { this.turns.push(this.t); } this.dir = d; } while (this.turns.length && this.t - this.turns[0] > HAND.SHAKE[2]) this.turns.shift();
    this.sh += ((held && die ? Math.min(1, this.turns.length / 3 + (this.turns.length ? sv * 0.4 : 0)) : 0) - this.sh) * (1 - Math.exp(-dt * 14));
    let ev = null; if (i.l && !this.was) { ev = 'close'; this.turns.length = 0; } else if (!i.l && this.was) ev = 'open'; this.was = !!i.l;
    // the fingers go down to the thing, and up with it
    this.down = clamp(this.down + (i.l && !held ? dt / 0.07 : -dt / 0.12), 0, 1); const want = held ? HAND.CARRY : HAND.UP * (1 - this.down) + 0.024 * this.down; this.h += (want - this.h) * (1 - Math.exp(-dt * (held ? 14 : 24)));
    // the lean: a spring without a swing
    if (!i.r) { if (this.f > HAND.IN) this.lean = true; else if (this.f < HAND.OUT) this.lean = false; }
    { const w = HAND.LEAN, a = w * w * ((this.lean ? 1 : 0) - this.L) - 2 * w * this.Lv; this.Lv += a * dt; this.L += this.Lv * dt; const n = clamp(this.L, 0, 1); if (n !== this.L) { this.L = n; this.Lv = 0; } }
    if (!i.r) { const q = 1 - Math.exp(-dt * HAND.FOLLOW); this.vu += (this.u - this.vu) * q; this.vf += (this.f - this.vf) * q; }
    // the right button: only the eyes, the hand rests where it is
    const E = this.eyes = eyesFor(this.vu, this.vf, this.L, this.rest), K = this.look; if (i.r) { K.yaw = clamp(K.yaw + i.dx * 0.0021, -1.75 - E.yaw, 1.75 - E.yaw); K.pitch = clamp(K.pitch - i.dy * 0.0021, -1.3 - E.pitch, 0.75 - E.pitch); } else { const q = Math.exp(-dt * HAND.BACK); K.yaw *= q; K.pitch *= q; }
    E.yaw = wrap(E.yaw + K.yaw); E.pitch += K.pitch; return ev;
  }
  // let go now: is that a throw of the die?
  get thrown() { return this.turns.length >= HAND.SHAKE[1] || Math.hypot(...this.vel) > HAND.FLING; }
  slam() { this.palm = 0; }
}
// a palm coming down, by the time since: it goes up first (below 0), then falls; 1 is flat on the table. HIT: when it lands, that is when it sounds and everything on the table jumps
export const HIT = 0.15;
export const palmAt = (t) => (t < 0.08 ? -2.4 * Math.sin(t / 0.08 * Math.PI / 2) : t < HIT ? -2.4 + 3.4 * ((t - 0.08) / (HIT - 0.08)) ** 2 : t < 0.55 ? 1 : t < 0.78 ? 1 - (t - 0.55) / 0.23 : 0);
// what is under the fingertips: the nearest of the things ([x, z] or null), or -1
export const under = (list, x, z, near = HAND.NEAR) => { let b = -1, bd = near; list.forEach((p, i) => { if (!p) return; const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = i; } }); return b; };
// the spot a thing let go here stands on: the nearest it may stand on, or -1 (far from all of them: back where it was)
export const nearest = (spots, x, z, may = () => true, far = 0.075) => { let b = -1, bd = far; spots.forEach((p, k) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && may(k)) { bd = d; b = k; } }); return b; };

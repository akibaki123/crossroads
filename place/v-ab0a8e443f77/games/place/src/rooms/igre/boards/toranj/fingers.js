// HIS HAND ON THE TOWER and the eyes that go with it. Pure numbers: the check drives it with a made-up mouse.
//   nothing held: the mouse slides a fingertip over the tower's skin, round its corner as well; the head goes round after it. A short click taps the block under it, a held one takes hold.
//   held: mouse away pushes the block in, towards him draws it out, sideways wiggles it (world.js: a spring that has a limit). It has come free: it goes up by itself, the view with it.
//   over the top: the mouse moves it flat, letting go sets it down. The right button held: only the eyes. Not his turn: the mouse is his eyes.
// u: to his right, f: away from him. A: how far his head has gone round the tower, to his right. Everything else in the tower's metres (blocks.js)
import { L, W, H, axisOf } from './blocks.js';
import { rot, inv } from './world.js';
export const HAND = {
  SKIN: 0.00047,             // m on the wood for a dot of the mouse
  PULL: 0.00027, WIG: 0.00016,   // m his fingers go with the block: along, sideways
  OVER: 0.00033,             // m over the top
  TAP: [0.21, 7],            // a click this short (s) with the mouse this still (dots) is a tap
  ROUND: [1.32, 9], SIDE: 0.185,  // how far round his head goes, how soon; how far from the near corner his finger gets along the skin, either way
  EYE: 7.5, TREMBLE: 0.0065,      // 1/s the eyes; m a hand shakes at the drunkest
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), HALF = L / 2;
export const tremble = (t, k, s = 0) => [k * (Math.sin(t * 2.3 + s) * 0.9 + Math.sin(t * 7.7 + s * 2) * 0.45 + Math.sin(t * 19.3 + s) * 0.22), k * (Math.sin(t * 1.9 + s * 3) * 0.9 + Math.sin(t * 8.9 + s) * 0.45 + Math.sin(t * 22.1 + s * 2) * 0.22)];
// a ray on a block: { d, face 0 x (its width) | 1 y | 2 z (its length), sg, p } or null. Z: its half sizes [l, h, w]
export function hit(P, Z, o, d) { const q = inv(P.slice(3)), a = rot(q, [o[0] - P[0], o[1] - P[1], o[2] - P[2]]), v = rot(q, d), e = [Z[2], Z[1], Z[0]]; let t0 = -1e9, t1 = 1e9, f = -1; for (let k = 0; k < 3; k++) { if (Math.abs(v[k]) < 1e-9) { if (Math.abs(a[k]) > e[k]) return null; continue; } let x = (-e[k] - a[k]) / v[k], y = (e[k] - a[k]) / v[k]; if (x > y) [x, y] = [y, x]; if (x > t0) { t0 = x; f = k; } t1 = Math.min(t1, y); } if (t0 > t1 || t0 < 0.01 || f < 0) return null; const n = [0, 0, 0]; n[f] = v[f] > 0 ? -1 : 1; return { d: t0, face: f, n: rot(P.slice(3), n), p: [o[0] + d[0] * t0, o[1] + d[1] * t0, o[2] + d[2] * t0] }; }

// where fingers have a block that is in the air: by the end on his right and nearer to him, so the rest of it is seen. a: from where he looks at the tower
export function hold(p, a) { const d = axisOf(p), s = d[0] * (Math.sin(a) * 0.7 + Math.cos(a)) + d[2] * (Math.cos(a) * 0.7 - Math.sin(a)) < 0 ? -1 : 1; return [p[0] + d[0] * s * L * 0.45, p[1] + H * 0.15, p[2] + d[2] * s * L * 0.45]; }

export class Fingers {
  // phi: where he sits, seen from the tower's middle (the corner he sees is turned to him)
  constructor(phi) { this.phi = phi; this.reset(); }
  reset() { this.s = 0.055; this.y = 0.17; this.A = 0; this.L = 0; this.t = 0; this.was = false; this.over = null; this.look = { yaw: 0, pitch: 0 }; this.sway = [0, 0]; this.top = 0; this.press = null; this.tip = [0, 0, 0]; this.eyes = null; this.idle = 0; this.palm = 9; this.shut = 0; this.on = false; this.pt = null; this.dpr = [0, 0]; this.e = null; this.hi0 = this.high = 0; this.vy = undefined; }
  dir(a) { return [Math.sin(this.phi + a), Math.cos(this.phi + a)]; }
  // the skin at s: [x, z] from the middle: right of the near corner along that side, and round the next one
  skin(s) { const k = Math.sign(s) || 1, a = Math.abs(s), c0 = this.dir(0), c1 = this.dir(k * Math.PI / 2), c2 = this.dir(Math.PI), R = HALF * Math.SQRT2, m = (p, q, u) => [R * (p[0] + (q[0] - p[0]) * u), R * (p[1] + (q[1] - p[1]) * u)]; return a <= L ? m(c0, c1, a / L) : m(c1, c2, (a - L) / L); }
  // i: { dx, dy, l, r }; o: { turn (his), W (the wood, or null when somebody else runs it), P (all poses), Z (sizes), can (Set), top (how high it is), drunk 0..6 }
  // returns null | 'take' | 'tap' | 'free' | 'let' | 'miss'
  step(dt, i, o) {
    dt = Math.min(dt, 0.1); this.t += dt; this.palm += dt; let ev = null; const W0 = o.W, fly = W0 && W0.fly, mine = !!(o.turn && W0), dx = i.r || !mine ? 0 : i.dx, dy = i.r || !mine ? 0 : i.dy, D = o.drunk || 0, sw = tremble(this.t, HAND.TREMBLE * (0.01 + D / 6), this.phi), sx = sw[0] - this.sway[0], sy = sw[1] - this.sway[1]; this.sway = sw; this.on = mine; this.top += ((o.top || 0) - this.top) * (this.top ? 1 - Math.exp(-dt * 4) : 1);
    this.L += ((mine ? 1 : 0) - this.L) * (1 - Math.exp(-dt * (mine ? 3.2 : 2.4)));
    const vA = this.phi + this.A, F = [-Math.sin(vA), -Math.cos(vA)], Rr = [Math.cos(vA), -Math.sin(vA)];   // (away from him; to his right)
    if (fly) { // it is in the air
      this.press = null; this.over = null; if (fly.ph === 'at') { W0.steer((Rr[0] * dx - F[0] * dy) * HAND.OVER + Rr[0] * sx * 1.6 + F[0] * sy * 1.6, (Rr[1] * dx - F[1] * dy) * HAND.OVER + Rr[1] * sx * 1.6 + F[1] * sy * 1.6); if (this.was && !i.l) { W0.let(); ev = 'let'; } }
      this.s *= Math.exp(-dt * 2); this.y = o.top; this.tip = hold(fly.pose, this.phi + this.A);
    } else if (W0 && W0.grip && W0.grip.tap == null && this.press) { // he has hold of one
      const P = this.press, n = P.n, r = P.r; P.dots += Math.abs(i.dx) + Math.abs(i.dy); const kx = dx * HAND.WIG + sx, ky = dy * HAND.PULL + sy; W0.pull(n[0] * ky + r[0] * kx, n[1] * ky + r[1] * kx); { const c = W0.at(P.i, W0.grip.a); this.tip = [c[0] + Rr[0] * 0.011 + n[0] * 0.004, c[1] - 0.002, c[2] + Rr[1] * 0.011 + n[1] * 0.004]; } P.t += dt;
      const q = W0.pose(P.i), gone = Math.hypot(q[0] - P.from[0], q[2] - P.from[2]);
      if (!i.l) { W0.drop(); this.press = null; if (P.t < HAND.TAP[0] && P.dots < HAND.TAP[1]) { W0.tap(P.i, P.p, [-n[0], -n[1]]); ev = 'tap'; } else ev = 'let'; }
      else if (gone > L * 0.42 && W0.touches(P.i).wood === 0) { W0.lift(P.i, Rr); this.press = null; ev = 'free'; }
      this.s = clamp(this.s, -L, L);
    } else { // his fingertip on the wood
      if (mine) { this.s = clamp(this.s + dx * HAND.SKIN + sx, -HAND.SIDE, HAND.SIDE); this.y = clamp(this.y - dy * HAND.SKIN + sy, 0.004, Math.max(0.05, o.top - 0.004)); }
      const h = mine ? this.cast(o) : null; this.over = h; const w = this.at(this.s, this.y, o); const to = h ? h.p : w, k = 1 - Math.exp(-dt * 30); this.tip = this.tip[0] || this.tip[1] ? [0, 1, 2].map((j) => this.tip[j] + (to[j] - this.tip[j]) * k) : to.slice();
      if (i.l && !this.was && mine) { if (h && o.loose === h.i) { W0.lift(h.i, Rr); ev = 'free'; } else if (h && o.can.has(h.i)) { const n = this.way(h, o.P[h.i]), rr = [n[1], -n[0]]; W0.hold(h.i, h.p); this.press = { i: h.i, p: h.p, n, r: rr, t: 0, dots: 0, from: o.P[h.i].slice(), a: wrap(Math.atan2(n[0], n[1]) - this.phi) }; ev = 'take'; } else if (h) { ev = 'miss'; } }
    }
    this.was = !!i.l; this.shut += (((fly || this.press) ? 1 : 0) - this.shut) * (1 - Math.exp(-dt * 18)); this.see(dt, i, o, fly, mine); return ev;
  }
  // which way "towards him" is for what he touches: out of the face; on its top along its length, his way
  way(h, P) { let n = h.n; if (h.face === 1 || Math.hypot(n[0], n[2]) < 0.5) { n = axisOf(P); const q = this.dir(this.A); if (n[0] * q[0] + n[2] * q[1] < 0) n = n.map((v) => -v); } const l = Math.hypot(n[0], n[2]) || 1; return [n[0] / l, n[2] / l]; }
  // the spot of the skin at a height, wherever the tower leans to there
  at(s, y, o) { const c = this.skin(s); let x = 0, z = 0, k = 0; if (o.P) for (const p of o.P) if (Math.abs(p[1] - y) < H * 0.8 && Math.hypot(p[0], p[2]) < 0.09) { x += p[0]; z += p[2]; k++; } if (k > 1) { x /= k; z /= k; } else x = z = 0; return [c[0] + x * 0.5, y, c[1] + z * 0.5]; }
  cast(o) { if (!this.e) return null; const E = this.e.pos, w = this.at(this.s, this.y, o), d = [w[0] - E[0], w[1] - E[1], w[2] - E[2]], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l; let b = null; for (let i = 0; i < o.P.length; i++) { if (Math.abs(o.P[i][0]) > 1) continue; const h = hit(o.P[i], o.Z[i], E, d); if (h && (!b || h.d < b.d)) { h.i = i; b = h; } } return b; }
  // the eyes: { pos, yaw, pitch, fov } in the tower's metres; they never jump
  see(dt, i, o, fly, mine) {
    const l = this.L, up = fly || (W && o.W && o.W.laid >= 0) ? 1 : 0; this.hi0 = (this.hi0 || 0) + (up - (this.hi0 || 0)) * (1 - Math.exp(-dt * 6)); this.high = (this.high || 0) + (this.hi0 - (this.high || 0)) * (1 - Math.exp(-dt * 4.5));
    let a = HAND.ROUND[0] * Math.tanh(this.s * HAND.ROUND[1]); if (this.press) a = mix(a, this.press.a, 0.45); a *= l * (1 - 0.72 * this.high); const q = 1 - Math.exp(-dt * (this.press ? 1.6 : HAND.EYE)); this.A += (a - this.A) * q; this.vy = (this.vy ?? this.y) + (this.y - (this.vy ?? this.y)) * (1 - Math.exp(-dt * 6));
    const T = this.top, low = { r: 0.5, y: 0.17 + this.vy * 0.8, ty: this.vy * 0.86 + 0.012, tr: 0, fov: 50 }, high = { r: 0.4, y: T + 0.27, ty: T - 0.01, tr: -0.02, fov: 52 }, far = { r: 0.74, y: 0.63, ty: 0.42, tr: 0, fov: 62 }, k = {}; for (const c in low) k[c] = mix(far[c], mix(low[c], high[c], this.high), l);
    const c = this.dir(this.A), pos = [c[0] * k.r, k.y, c[1] * k.r], at = [c[0] * k.tr, k.ty, c[1] * k.tr], dx = at[0] - pos[0], dz = at[2] - pos[2], K = this.look;
    let yaw = Math.atan2(dx, dz), pitch = Math.atan2(at[1] - pos[1], Math.hypot(dx, dz)); if (i.r || !mine) { K.yaw = clamp(K.yaw - i.dx * 0.0021, -1.5, 1.5); K.pitch = clamp(K.pitch - i.dy * 0.0021, -0.85 - pitch, 0.9);   /* (further round and down no neck goes) */ this.rest = 0; } else { const e = Math.exp(-dt * 7); K.yaw *= e; K.pitch *= e; }
    // a little after the finger, so what he does is never at the picture's edge
    this.e = { pos, yaw: wrap(yaw + K.yaw), pitch: clamp(pitch + K.pitch, -1.4, 1.2), fov: k.fov, A: this.A };
  }
}

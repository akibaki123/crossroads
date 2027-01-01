// THE MOUSE IS HIS HAND (pure: the check and tools/pikado-feel.mjs drive it with a made-up one). Without the button the mouse moves his eyes over the board, slowly the finer: where he looks is where a good throw goes.
// The left button: the dart is before his eye and the picture narrows. The mouse towards him draws the hand back, away from him pushes it, and he lets go. How quick the push was is how high it flies; his hand should come back
// THROUGH THE PLACE WHERE IT BEGAN: as far beside it as it passes, so crooked the dart. Letting go without a push: nothing, the dart stays in his hand.
// Quick is measured by his own pull and his own usual push, never by the mouse's dots: mice differ, people too. The time is the mouse's own (each move carries it), not the picture's.
import { V0, VMIN, VMAX } from './rule.js';
export const FEEL = {
  LOB: 0.36,        // how much a push quicker than his usual one shows (the power it goes in with: 1 would be all of it): the height
  SIDE: 0.19,       // how much a crooked push shows
  OWN: 0.07,        // how fast "his usual push" follows how he pushes (the first few throws count far more: that is him finding his hand)
  NEAR: 21,         // degrees of the picture while he holds a dart (34 at the line, 46 while he waits): how near the board comes
  SHAKE: 0.0052,    // m the aim wanders for each step of drunkenness
  EYES: 0.00026,    // m on the board for a dot of the mouse, moved slowly
};
export const WAY = { LEAST: 26, PUSH: 0.35, FROM: 0.2, TO: 0.8, WIDE: 0.0021, SLOW: 220, FAST: 2400, EDGE: [0.42, 0.42], STILL: 0.22, TEMPO: 10, KMIN: 2.5, KMAX: 32, LOOK: 34, WAIT: 46, STAY: 0.55, CALM: 0.8 };
// LEAST: dots a pull has to be; PUSH: how much of the way back he must have come for it to be a throw; FROM TO: between which parts of the way the push is timed; EDGE: how far off the middle he can aim; STILL: s his hand may have stood before he lets go; TEMPO: a push for one who never threw (ways a second)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export class Hand {
  constructor(o = {}) { this.a = [0, 0]; this.tempo = o.tempo || WAY.TEMPO; this.count = o.count || 0; this.pull = o.pull || 200; this.shown = 0; this.after = 9; this.t = 0; this.k = 0; this.kv = 0; this.fov = 62; this.speed = 0; this.look = { yaw: 0, pitch: 0 }; this.stay = 0; this.calm = 0; this.e = null; this.drunk = 0; this.sway = [0, 0]; this.need = true; this.reset(); }
  reset() { this.held = this.wait = false; this.X = this.Y = 0; this.top = 0; this.tx = 0; this.log = []; this.f = 0; this.x = 0; }
  get aim() { return [this.a[0] + this.sway[0], this.a[1] + this.sway[1]]; }
  down(t) { this.reset(); this.held = true; this.log.push([t, 0, 0]); }
  // the mouse, with its own time (s)
  feed(dx, dy, t) {
    if (!this.held && !this.wait) return; this.X += dx; this.Y += dy; this.log.push([t, this.X, this.Y]); if (this.Y > this.top) { this.top = this.Y; this.tx = this.X; } while (this.log.length > 400) this.log.shift(); this.seen = t;
    const L = Math.max(WAY.LEAST, this.top); this.f = this.top < WAY.LEAST * 0.4 ? 0 : (this.top - this.Y) / L; this.x = this.X / L;
  }
  // when on its way forward it was at part q of it: from the farthest place back
  when(q) { const H = this.log, L = this.top; let m = 0; for (let i = 0; i < H.length; i++) if (H[i][2] >= L - 1e-6) m = i; const y = L - L * q; for (let i = m + 1; i < H.length; i++) if (H[i][2] <= y) { const a = H[i - 1], b = H[i], u = (a[2] - y) / Math.max(1e-6, a[2] - b[2]); return { t: a[0] + (b[0] - a[0]) * u, x: a[1] + (b[1] - a[1]) * u }; } return null; }
  // he lets go: { v, s, tempo } or null. A little too soon, his hand still on its way: the dart goes when the hand is there (wait: feed or step finds it), so a first-timer's early finger costs him nothing
  up(t) { if (!this.held) return null; this.held = false; if (this.top < WAY.LEAST || t - (this.seen ?? t) > WAY.STILL || this.f <= 0.05) { this.reset(); return null; } if (this.f < WAY.TO + 0.02) { this.wait = true; return null; } return this.go(); }
  // the hand after the button: the dart, once it is there or has stopped
  late(t) { if (!this.wait) return null; if (this.f >= WAY.TO + 0.02) return this.go(); if (t - this.seen > 0.07) { if (this.f < WAY.PUSH) { this.reset(); return null; } return this.go(); } return null; }
  go() {
    const L = this.top, far = Math.min(1, this.f), to = Math.min(WAY.TO, far - 0.02), a = this.when(WAY.FROM), b = this.when(to), c = this.when(far - 1e-4) || b; if (!a || !b) { this.reset(); return null; }
    const tempo = clamp((to - WAY.FROM) / Math.max(0.004, b.t - a.t), WAY.KMIN, 50), end = c.x + (c.x - this.tx) * (1 / far - 1);   // (not quite there: the way he was going, up to where he began)
    if (!this.count) this.tempo = clamp(tempo, WAY.KMIN, WAY.KMAX);   // (his very first dart: that is his usual push)
    const v = clamp(V0 * (tempo / this.tempo) ** FEEL.LOB, VMIN, VMAX), s = clamp(end / L, -1.4, 1.4) * FEEL.SIDE; this.count++; const w = Math.max(FEEL.OWN, this.count < 7 ? 0.62 / this.count ** 0.7 : 0); this.tempo = clamp(Math.exp(mix(Math.log(this.tempo), Math.log(clamp(tempo, WAY.KMIN, WAY.KMAX)), w)), WAY.KMIN, WAY.KMAX);
    this.pull = clamp(mix(this.pull, L, 0.3), 60, 1500); this.reset(); this.after = 0; this.stay = WAY.STAY; this.calm = WAY.CALM; this.need = true; return { v, s, tempo };
  }
  // where the hand is for the eye: -1 drawn back to his cheek, 0 before his eye, 1 stretched out after the dart
  get place() { if (this.after < 0.75) return this.after < 0.09 ? mix(this.shown, 1, this.after / 0.09) : this.after < 0.24 ? 1 : 1 - soft((this.after - 0.24) / 0.3); if (!this.held && !this.wait) return 0; return this.Y > 0 ? -Math.min(1, this.Y / Math.max(this.pull, this.top)) : this.top > 0 ? Math.min(0.9, -this.Y / this.pull) : 0; }
  // a picture. i: { dx, dy, l, r }; o: { my: he may throw, drunk, stand: his eyes standing there, lean: his eyes over the line (both { x, y, z, yaw, pitch }), at(a) -> [yaw, pitch] from lean to a place on the board }
  step(dt, i, o) {
    dt = Math.min(dt, 0.1); this.t += dt; this.after += dt; if (this.after > 0.75) this.shown += (this.place - this.shown) * (1 - Math.exp(-dt * 30)); const L = this.look, v = Math.hypot(i.dx, i.dy) / Math.max(dt, 0.004); this.speed += (v - this.speed) * (1 - Math.exp(-dt * 24)); this.drunk += ((o.drunk || 0) - this.drunk) * (1 - Math.exp(-dt * 2)); const T = this.t, A = this.drunk > 0.3 ? this.drunk * FEEL.SHAKE : 0;
    this.sway[0] = A * (Math.sin(T * 1.3) + 0.6 * Math.sin(T * 2.7 + 1) + 0.3 * Math.sin(T * 7.1)); this.sway[1] = A * (Math.sin(T * 1.1 + 2) + 0.6 * Math.sin(T * 3.1) + 0.3 * Math.sin(T * 6.3 + 1));
    if (!i.l) this.need = false; if (this.calm > 0) { this.calm -= dt; if (this.speed < 160) this.calm -= dt * 3; }   // (the push's own rest never turns his head)
    if (i.r || (!o.my && this.calm <= 0)) { L.yaw = clamp(L.yaw - i.dx * 0.0021, -2.9, 2.9); L.pitch = clamp(L.pitch - i.dy * 0.0021, -1.1, 0.9); } else if (o.my) { const q = Math.exp(-dt * 7); L.yaw *= q; L.pitch *= q; }
    if (o.my && !this.held && !this.wait && !i.r && this.calm <= 0) { const g = mix(FEEL.EYES, WAY.WIDE, soft((this.speed - WAY.SLOW) / (WAY.FAST - WAY.SLOW))); this.a[0] = clamp(this.a[0] + i.dx * g, -WAY.EDGE[0], WAY.EDGE[0]); this.a[1] = clamp(this.a[1] - i.dy * g, -WAY.EDGE[1], WAY.EDGE[1]); }
    this.stay = Math.max(0, this.stay - dt); const near = o.my || this.stay > 0, w = near ? 5.5 : 3.2; this.kv += (w * w * ((near ? 1 : 0) - this.k) - 2 * w * this.kv) * dt; this.k = clamp(this.k + this.kv * dt, 0, 1);
    const want = near ? (this.held || this.stay > 0 ? FEEL.NEAR : WAY.LOOK) : WAY.WAIT; this.fov += (want - this.fov) * (1 - Math.exp(-dt * (this.held ? 9 : 5)));
    const a = o.stand, b = o.lean, k = soft(this.k), [yw, pt] = o.at(this.aim), yaw = wrap(mix(a.yaw, yw, k) + L.yaw), e = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), yaw, pitch: clamp(mix(a.pitch, pt, k) + L.pitch, -1.4, 1.2), fov: this.fov }; this.e = e; return e;
  }
}

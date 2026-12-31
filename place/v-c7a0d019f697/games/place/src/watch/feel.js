// THE HOLOGRAM WATCH, as numbers (pure: no picture, no page; test/house-watch.mjs). Who is on the ring, where the hand points, how the arm holds still and what moves it.
// What it looks like: look.js. Through whose eyes one sees: eyes.js. All of it in the house: index.js.
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// its feel; the sliders (?feel in the address, then P) change these six and copy them
export const FEEL = {
  sway: 1,        // how much the arm is moved by walking, drink and blows (0: not at all)
  size: 0.4,      // how wide the hologram is, of the whole picture
  soft: 0.8,      // how much less than the arm the hologram moves (0: glued to it, 1: hardly)
  solid: 0.93,    // how little one sees through it
  rate: 20,       // pictures a second in it
  high: 0,        // m: the arm and the hologram higher or lower
};
export const RANGE = { sway: [0, 3], size: [0.2, 0.65], soft: [0, 1], solid: [0.5, 1], rate: [5, 60], high: [-0.06, 0.08] };
export const NAMES = { sway: 'Arm sway', size: 'Hologram size', soft: 'Hologram softness', solid: 'Solid', rate: 'Pictures a second', high: 'Height' };
// where things are before his eyes, m: right, up, ahead. The watch's middle; the hologram's; how far the view may be nodded before the arm stops following it (he looks away from it then)
export const HOLD = { W: [-0.024, -0.165, 0.36], H: [0, 0.035, 0.56], UP: 0.5, DOWN: -0.62, RISE: 0.3, POP: 0.2 };
export const CAT = 'cat';   // (the house's cat is always on the ring, after the people: whoever is alone has her to spy on)

// who is on the ring, in one order on every page: as they came in, the cat last
export const ring = (people, me, cat = true) => [...[...people].filter((p) => p.id !== me).sort((a, b) => (a.n ?? 0) - (b.n ?? 0) || (a.id < b.id ? -1 : 1)).map((p) => p.id), ...(cat ? [CAT] : [])];
// one notch on from `id` (gone: the first there is)
export const next = (L, id, by = 1) => { if (!L.length) return null; const i = L.indexOf(id); return i < 0 ? L[0] : L[(((i + by) % L.length) + L.length) % L.length]; };
// the hand's angle on the dial, so that it points at what lies dx dz (the house's metres) from the watch. Y: the dial's own way up out of the glass, T: its twelve o'clock, S: its three o'clock (unit vectors [x, y, z]).
// What lies ahead of him is up on the dial, behind him down, as on a compass held before the eyes
export function bearing(dx, dz, Y, T, S) { const l = Math.hypot(dx, dz) || 1, d = [dx / l, 0, dz / l], n = d[0] * Y[0] + d[2] * Y[2], q = [d[0] - n * Y[0], -n * Y[1], d[2] - n * Y[2]], u = q[0] * T[0] + q[1] * T[1] + q[2] * T[2], v = q[0] * S[0] + q[1] * S[1] + q[2] * S[2]; return Math.atan2(v, u); }
// something that turns and comes to rest with a bit of a swing: the hand, the ring, the face on its stalk
export class Swing { constructor(k = 120, c = 13, round = false) { this.k = k; this.c = c; this.round = round; this.x = 0; this.v = 0; } to(want, dt) { let n = Math.max(1, Math.ceil(dt / 0.008)); const h = Math.min(dt, 0.1) / n; while (n--) { let e = want - this.x; if (this.round) e = Math.atan2(Math.sin(e), Math.cos(e)); this.v += (e * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } }

// THE ARM. Standing he holds it all but still, only his breath is in it. Steps, starting and stopping, landing, a quick turn, the drink and a jolt move it: a spring that is pushed.
// `a`: what the arm does, m right, up and rad of roll; `h`: what the hologram does with it, later and less
export class Sway {
  constructor() { this.T = 0; this.s = [0, 0, 0]; this.w = [0, 0, 0]; this.a = [0, 0, 0]; this.h = [0, 0, 0]; this.lag = [0, 0]; this.vx = this.vz = 0; this.acc = [0, 0]; this.go = 0; }
  // o: { v m/s, vx, vz, ph 0..1 of a pair of steps, yaw, dyaw, dpitch (rad this frame), drunk 0..8, hit: a jolt this frame 0..1, land m/s }
  step(dt, o, F = FEEL) {
    dt = clamp(dt, 0.001, 0.1); this.T += dt; const T = this.T, q = 1 - Math.exp(-dt * 12), s = Math.sin(o.yaw), c = Math.cos(o.yaw);
    const ax = clamp((o.vx - this.vx) / dt, -14, 14), az = clamp((o.vz - this.vz) / dt, -14, 14); this.vx = o.vx; this.vz = o.vz; this.acc[0] += (-ax * c + az * s - this.acc[0]) * q; this.acc[1] += (ax * s + az * c - this.acc[1]) * q; this.go += (clamp(o.v / 1.55, 0, 1.8) - this.go) * q;
    // pushed: against the way he speeds up, down as he lands, aside at a jolt
    const f = [-this.acc[0] * 0.13, -Math.abs(this.acc[1]) * 0.05, this.acc[0] * 0.25]; if (o.land > 0) this.w[1] -= 0.075 * Math.min(6, o.land); if (o.hit > 0) { const k = Math.sin(T * 37); this.w[0] += 0.55 * o.hit * (k > 0 ? 1 : -1); this.w[1] -= 0.4 * o.hit; this.w[2] += 2.2 * o.hit * (k > 0 ? 1 : -1); }
    let n = Math.ceil(dt / 0.008); const h = dt / n; while (n--) for (let i = 0; i < 3; i++) { this.w[i] += (f[i] - this.s[i] * 95 - this.w[i] * 11) * h; this.s[i] += this.w[i] * h; }
    const L = [clamp(-o.dyaw / dt * -0.011, -0.03, 0.03), clamp(-o.dpitch / dt * 0.008, -0.02, 0.02)]; for (let i = 0; i < 2; i++) this.lag[i] += (L[i] - this.lag[i]) * (1 - Math.exp(-dt * 10));   // (a quick look round: it comes after)
    const g = this.go, p = o.ph * PI * 2, D = ease(((o.drunk || 0) - 1.4) / 5), k = F.sway;
    const x = 0.0052 * g * Math.sin(p) + 0.03 * D * (Math.sin(T * 0.73) + 0.45 * Math.sin(T * 1.9 + 1)) + this.s[0] + this.lag[0], y = 0.0042 * g * Math.cos(p * 2 + 0.9) + 0.02 * D * (Math.sin(T * 0.61 + 2) + 0.5 * Math.sin(T * 1.47)) + this.s[1] + this.lag[1], r = 0.018 * g * Math.sin(p + 0.6) + 0.2 * D * Math.sin(T * 0.57 + 1) + this.s[2];
    this.a[0] = x * k + 0.0006 * Math.sin(T * 0.83 + 1); this.a[1] = y * k + 0.0013 * Math.sin(T * 1.7); this.a[2] = r * k + 0.003 * Math.sin(T * 0.7);   // (the breath stays whatever the slider says)
    const u = 1 - 0.8 * F.soft, e = 1 - Math.exp(-dt / (0.015 + 0.16 * F.soft)); for (let i = 0; i < 3; i++) this.h[i] += (this.a[i] * (i === 2 ? u * 0.5 : u) - this.h[i]) * e; return this;
  }
}

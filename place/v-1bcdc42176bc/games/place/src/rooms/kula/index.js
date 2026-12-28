// THE ROOM AT THE TOP (?toranj; his "you need the whole fucking star system around"): a round room under a painted dome, a great Earth sunk into its floor, glass all round and land behind the glass.
// The curtains shut and the room is gone: one stands in space round the Earth; the lever by it pulls everybody out, step by step, to everything there is.
// Here are the numbers and the rule, no three.js, no page (the check reads them): metres, y up, the globe's middle over 0 0, angles a: x = cos a, z = sin a. What the lever does to sizes: trip.js. What it looks like: build.js and beside it.
import { MAX } from './trip.js';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// --- HOW IT FEELS (the house has no slider panel: this is the one table)
export const FEEL = {
  STEP: 6.5,       // s: one step of the lever, from size to size
  MORE: 2.6,       // s more for every further step pulled at once
  CLOTH: 9,        // s: from the first stir of the curtains to nothing underfoot (SHOW: what happens when)
  DAY: 200,        // s: one turn of the globe
  ROLL: 0.0042,    // rad a mouse count, the globe under a hand
  COAST: 0.9,      // s: how long it runs on when let go
};
export const REST = { AFTER: 14, BACK: 7 };   // s: let go of, the globe turns on as it lies for so long, then rights itself in so many

// THE MOMENT the curtains shut, as parts of FEEL.CLOTH: the cloth; the rings spin up and line up on the globe's own equator; the gold runs from the globe over the floor up to the dome; everything melts from the middle outward; the planets come out
export const SHOW = { cloth: [0, 0.3], rings: [0.1, 0.56], run: [0.24, 0.62], melt: [0.52, 0.95], out: [0.72, 1] };

// --- sizes (the sketch he approved, tower-sketch/)
export const R = 6.75, SILL = 0.94, TOP = 3.7, DOME = 3.3, GLOBE = { r: 1.75, y: 1.2, tilt: 0.40909 }, RAIL = { r: 2.55, h: 0.95 }, PIT = { r: 2.5, y: -1.55 };
export const BAYS = 20, FREE = 5;                                                     // (bays of the wall; the middle of bay i is at i / 20 of the way round. FREE: plain wall, kept for later)
export const LEVER = { a: 0.5, r: 3.05, y: 0.75, long: 0.75, swing: 0.5 }, CORD = { a: 3.5 / 20 * TAU, r: 6.42, y: 1.36 };
export const STEPS = { x: 1.3, z0: 4.62, z1: 5.92, n: 7, down: 1.75 };                // (the way out: down the steps, from x = +1.3 to -1.3)
export const SUN = (() => { const v = [18, 20, 10], l = Math.hypot(...v); return v.map((q) => q / l); })();   // (by day, through the glass)
export const lever = { x: Math.cos(LEVER.a) * LEVER.r, z: Math.sin(LEVER.a) * LEVER.r }, cord = { x: Math.cos(CORD.a) * CORD.r, z: Math.sin(CORD.a) * CORD.r };
// THE RINGS round the globe, an old armillary sphere: how big, how far over it leans (never two alike), how fast that leaning goes round, turns it makes while it spins up. All inside the rail, so nobody ever walks into one
export const RINGS = [{ r: 2.42, w: 0.075, lean: 0.36, rate: 0.05, spin: 1, a: 0.3 }, { r: 2.29, w: 0.075, lean: 0.74, rate: -0.037, spin: -2, a: 2.1 }, { r: 2.16, w: 0.075, lean: 1.08, rate: 0.028, spin: 2, a: 4.0 }, { r: 2.03, w: 0.075, lean: 1.36, rate: -0.045, spin: -3, a: 5.3 }];
// how ring i stands: k the moment (0..1), up: 0..1 swung up out of a hand's way. -> its normal, how high its middle is, how far it has turned in itself
export function ringAt(i, t, k, up, o = {}) { const q = RINGS[i], f = smooth(...SHOW.rings, k), free = q.lean + 0.05 * Math.sin(t * 0.13 + i * 2), lean = (free + (GLOBE.tilt - free) * f) * (1 - up) + 0.1 * (i - 1.5) * up, off = Math.atan2(Math.sin(q.a + t * q.rate - PI), Math.cos(q.a + t * q.rate - PI)), a = PI + off * (1 - f) + TAU * q.spin * f * f; o.lean = lean; o.a = a; o.x = Math.sin(lean) * Math.cos(a); o.y = Math.cos(lean); o.z = Math.sin(lean) * Math.sin(a); o.up = up * (2.15 + 0.16 * i); o.turn = t * q.rate * 1.6 + TAU * q.spin * f * 0.7; return o; }
// where somebody arrives: eight spots round the rail, a pace back from it, facing the globe. (none at the lever)
export const SPOTS = [-0.35, -1.2, -2.0, -2.8, 2.65, 2.0, 1.25, -1.6].map((a) => ({ x: Math.cos(a) * 4.15, z: Math.sin(a) * 4.15, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }));

// --- THE LAND behind the glass: one function. a: the angle, d: metres out from the glass. -> { h: its height over the room's floor, green, dry, rock, cold: how much of each (together 1) }
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 9, y * 9) * 0.08;
const angd = (a, b) => { const d = (((a - b) % TAU) + TAU + PI) % TAU - PI; return d; };
export const LAND = { y: 1.0, shelf: 2.5, far: 44, regions: { green: [-1.45, 0.62], dry: [0.45, 0.95], rock: [-2.75, 0.55], cold: [2.35, 0.75] } };   // (region: its middle, how wide)
export function land(a, d, o = {}) {
  const r = R + 0.05 + Math.max(0, d), x = r * Math.cos(a), z = r * Math.sin(a), G = LAND.regions; let h = (fbm(x * 0.9 + 9, z * 0.9) - 0.5) * 0.28, w = 0;
  if (d > LAND.shelf) { const k = Math.min(1, (d - LAND.shelf) / 28); h += k * k * 19 * Math.pow(noise(x * 0.07 + 3, z * 0.07 + 8) * 0.7 + noise(x * 0.17, z * 0.17) * 0.3, 1.6) + (d - LAND.shelf) * 0.05 * fbm(x * 0.3, z * 0.3); }
  o.h = LAND.y + h * Math.min(1, d / 0.3); for (const n in G) { const q = angd(a, G[n][0]) / G[n][1]; w += o[n] = Math.exp(-q * q) + 1e-4; } for (const n in G) o[n] /= w; return o;
}

// --- what everybody shares, as sums of the house's clock
export const curtainAt = (c, t) => { const d = Math.max(0, t - c.t) / FEEL.CLOTH; return c.on ? Math.min(1, c.k + d) : Math.max(0, c.k - d); };   // 0: open, day; 1: shut, space
export function leverAt(l, t, o = {}) { const u = clamp((t - l.t) / l.d), D = l.d, a = l.from, m = l.v * D, b = l.to; const u2 = u * u, u3 = u2 * u; o.s = u >= 1 ? b : (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * b; o.v = u >= 1 || t < l.t ? 0 : ((6 * u2 - 6 * u) * a + (3 * u2 - 4 * u + 1) * m + (6 * u - 6 * u2) * b) / D; if (t < l.t) o.s = a; o.s = clamp(o.s, 0, MAX); return o; }
// the globe's turn, a quaternion [x, y, z, w]: point on it -> the room
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const axis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const slerp = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], g = 1; if (d < 0) { d = -d; g = -1; } let p = 1 - k, q = k; if (d < 0.9995) { const th = Math.acos(d), s = Math.sin(th); p = Math.sin(p * th) / s; q = Math.sin(q * th) / s; } const r = a.map((v, i) => v * p + b[i] * q * g), l = Math.hypot(...r); return r.map((v) => v / l); };
const upright = (t) => mul(axis(0, 0, 1, GLOBE.tilt), axis(0, 1, 0, 0.9 + t * TAU / FEEL.DAY));
export function turnAt(g, t) {
  if (!g.q) return upright(t); const d = Math.max(0, t - g.t), back = smooth(0, 1, (d - REST.AFTER) / REST.BACK); if (back >= 1) return upright(t);
  const w = Math.hypot(...g.v), run = FEEL.COAST * (1 - Math.exp(-d / FEEL.COAST)); let q = mul(g.q, axis(0, 1, 0, d * TAU / FEEL.DAY)); if (w > 1e-4) q = mul(axis(g.v[0] / w, g.v[1] / w, g.v[2] / w, w * run), q); return back > 0 ? slerp(q, upright(t), back) : q;
}
export const rollBy = (q, yaw, up, dx, dy) => mul(mul(axis(0, 1, 0, dx), axis(-Math.cos(yaw), 0, Math.sin(yaw), dy)), q);   // (yaw: which way he looks; dx round the upright, dy over towards him)
// a point of the globe, as the way from its middle in the room -> where on Earth that is; and back
export function placeOf(q, x, y, z) { const l = Math.hypot(x, y, z) || 1, p = mul(mul([-q[0], -q[1], -q[2], q[3]], [x / l, y / l, z / l, 0]), q); return { lat: Math.asin(clamp(p[1], -1, 1)) * 180 / PI, lon: Math.atan2(-p[2], p[0]) * 180 / PI }; }
export function pointOf(lat, lon, q = null) { const a = lat * PI / 180, b = lon * PI / 180, v = [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b), 0]; return q ? mul(mul(q, v), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3) : v.slice(0, 3); }

// --- the rule. c: the curtains, l: the lever, g: the globe, pins: one a person
export const start = () => ({ c: { on: 1, k: 1, t: -99 }, l: { to: 0, from: 0, v: 0, t: -99, d: 1 }, g: { q: null, v: [0, 0, 0], t: -99 }, pins: [], end: 0 });
const good = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v));
export function rule(s, use, m, who, t) {
  if (!m || typeof m !== 'object') return;
  const pull = (to, at) => { const now = leverAt(s.l, t), d = Math.abs(to - now.s), D = FEEL.STEP + FEEL.MORE * Math.max(0, d - 1), g = Math.sign(to - now.s); s.l = { to, from: now.s, v: at > t ? 0 : now.v * g > 0 ? g * Math.min(Math.abs(now.v), 2.6 * d / D) : now.v * 0.3, t: at, d: D }; };   // (it goes on at the speed it has, and never swings past where it is going)
  const cloth = (on, at) => { s.c = { on, k: curtainAt(s.c, t), t: at }; };
  if (use === 'zavese' && m.k === 'cord') { if (s.c.on) { let at = t; const now = leverAt(s.l, t); if (now.s > 0.01 || s.l.to) { const d = 2.5 + 0.9 * now.s; s.l = { to: 0, from: now.s, v: 0, t, d }; at = t + d; } cloth(0, at); } else cloth(1, t); }   // (opened far out: first back to the Earth)
  else if (use === 'poluga' && m.k === 'pull') { const by = Math.sign(+m.by || 0) * Math.min(MAX, Math.abs(Math.round(+m.by || 0))), to = clamp(s.l.to + by, 0, MAX); if (!s.c.on) { if (by < 0) return; cloth(1, t); pull(to, t + FEEL.CLOTH * (1 - s.c.k) + 0.4); return; } if (to === s.l.to) { if (by > 0 && leverAt(s.l, t).s > MAX - 0.01) s.end++; return; } pull(to, Math.max(t, t + (1 - curtainAt(s.c, t)) * FEEL.CLOTH)); }   // (end: how many times it was pulled past the last step: nothing hangs on it yet)
  else if (use === 'globus' && m.k === 'roll' && good(m.q, 4) && good(m.v, 3)) s.g = { q: m.q.map(Number), v: m.v.map((v) => clamp(+v, -6, 6)), t };
  else if (use === 'globus' && m.k === 'pin' && Number.isFinite(m.lat) && Number.isFinite(m.lon)) { s.pins = s.pins.filter((p) => p.id !== who); if (!m.off) s.pins.push({ id: who, lat: clamp(m.lat, -90, 90), lon: m.lon }); while (s.pins.length > 24) s.pins.shift(); }
  else if (use === 'globus' && m.k === 'clear') s.pins = [];
  else if (use === 'prazno') Object.assign(s, start());                                  // (nobody is here: main.js)
}

// --- what stops him: the round wall, the rail, the rails of the steps
const fences = [], arc = (r, n, inward, top) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, k = inward ? -1 : 1; fences.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r, Math.cos(m) * k, Math.sin(m) * k, false, top]); } };
arc(R - 0.12, 60, true, 12); arc(RAIL.r + 0.04, 36, false, RAIL.h + 0.04);
{ const { x, z0, z1 } = STEPS, h = 0.92; fences.push([-x, z0, x, z0, 0, -1, true, h], [-x, z1, x, z1, 0, 1, true, h], [-x, z0, -x, z1, -1, 0, true, h]); }
const floor = [{ r: [-STEPS.x, STEPS.z0, STEPS.x, STEPS.z1], y: -STEPS.down, y1: 0, along: 'x', steps: STEPS.n, top: 7 }];
for (let i = -9; i < 9; i++) { const z = i * 0.75, q = Math.min(Math.abs(z), Math.abs(z + 0.75)), x = Math.sqrt(Math.max(0, (R + 0.1) ** 2 - q * q)); floor.push({ r: [-x, z, x, z + 0.75], y: 0, top: 7 }); }

// the lamps that light whoever stands here (the room itself is lit in its own shaders): the globe's glow, the gold over it, and the day at the glass. base: how strong; build.js moves them with what is in the middle
const lamp = (x, y, z, color, base, of) => ({ at: [x, y, z], color, power: base, base, of, shine: 0 });
export const lights = [lamp(0, 1.5, 0, 0xa8ccff, 3.2, 'core'), lamp(0, 4.2, 0, 0xffbf70, 1.1, 'gold'), lamp(5.6, 2.6, 3.0, 0xffd8a8, 0.9, 'day'), lamp(-5.6, 2.6, 2.4, 0xd8e4ff, 0.7, 'day'), lamp(0.5, 2.6, -6.2, 0xe4f0d0, 0.7, 'day')];
export const AMBIENT = { day: { lo: [0.05, 0.04, 0.05], hi: [0.055, 0.07, 0.13] }, night: { lo: [0.03, 0.025, 0.03], hi: [0.035, 0.05, 0.11] } };

export default {
  far: { arrive: SPOTS, out: -1.05 },   // (a room that hangs on no door: main.js brings him in and out. out: so far down its steps he is gone)
  shape: { height: 7, floor, fences, doors: {}, solids: [], rounds: [[lever.x, lever.z, 0.2, 0.75]] },
  ambient: { lo: [...AMBIENT.night.lo], hi: [...AMBIENT.night.hi] }, tint: 0x2a1c14, lights,
  state: start, rule, gone(s, id) { s.pins = s.pins.filter((p) => p.id !== id); },
  empty: (s) => !s.c.on || s.c.k < 1 || !!s.l.to || !!s.pins.length || !!s.g.q,     // (is there anything to put back when the last one has gone?)
  build: () => import('./build.js'),
};

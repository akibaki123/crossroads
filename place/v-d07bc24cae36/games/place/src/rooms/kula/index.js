// THE ROOM AT THE TOP (?toranj; his "you need the whole fucking star system around"): a round room under a painted dome, a great Earth sunk into its floor, glass all round and land behind the glass.
// The curtains shut and the room is gone: one stands in space round the Earth; the lever by it pulls everybody out, step by step, to everything there is.
// Here are the numbers and the rule, no three.js, no page (the check reads them): metres, y up, the globe's middle over 0 0, angles a: x = cos a, z = sin a. What the lever does to sizes: trip.js. What it looks like: build.js and beside it.
import { MAX } from './trip.js';
import * as pogodi from './pogodi/rule.js';
import * as farThings from './play.js';
import * as changes from './change.js';
import * as sand from './sandbox/share.js';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// --- HOW IT FEELS (the house has no slider panel: this is the one table)
export const FEEL = {
  STEP: 6.5,       // s: one step of the lever, from size to size
  MORE: 2.6,       // s more for every further step pulled at once
  WHEEL: 2.4,      // s: one level by the mouse wheel (and WHEEL_MORE for every further one)
  WHEEL_MORE: 1.1,
  CLOTH: 9.4,         // s: from the first stir of the curtains to nothing underfoot (SHOW: what happens when)
  BACK: 2.4,       // how much quicker the first part of the way back goes, while there is only sky and the floor isn't coming yet
  LATCH: 4,        // s after a pull in which another one changes nothing (who isn't sure that it has begun pulls again, and that used to turn it round)
  DAY: 200,        // s: one turn of the globe
  ROLL: 0.0042,    // rad a mouse count, the globe under a hand
  COAST: 0.9,      // s: how long it runs on when let go
};
export const REST = { AFTER: 14, BACK: 7 };   // s: let go of, the globe turns on as it lies for so long, then rights itself in so many

// THE MOMENT the curtains shut, as parts of FEEL.CLOTH: the cloth jumps at once, and the light goes with it (Akiman, 29 Dec: "the first thing responding ... is a bit too slow", people pulled four times); the gold starts under the Earth half a second after the pull and is out on the boards at a second and a half, as the last of the day goes; it runs from the water over the floor up to the dome; everything melts, the water first, from the middle outward; out: the light of space (how the planets come up out of the deep: trip.js RISE). The run and the melting keep the pace Akiman saw and loves (28 Dec 02:13): 3.2 and 4.3 s
export const SHOW = { cloth: [0, 0.138], run: [0.0559, 0.3989], melt: [0.2729, 0.7341], out: [0.5479, 1] };
// how far the curtains are drawn at k of the moment. Shutting: a third of the way in the first quarter second; opening: softly
export const clothAt = (k, on) => { const x = clamp(k / SHOW.cloth[1]); return on ? 1 - Math.pow(1 - x, 2.2) : x * x * (3 - 2 * x); };
// WHO COMES BY THE BALL INTO THE LIT ROOM sees it made (build.js `form`): the burn the other way round, from under the Earth outward and up the dome, FORM.RUN s; then the curtains open onto the day. s
export const FORM = { RUN: 3.4, OPEN: [3.0, 4.7], LEN: 4.7 };

// --- sizes (the sketch he approved, tower-sketch/)
export const R = 6.75, SILL = 0.14, TOP = 3.7, DOME = 3.3, GLOBE = { r: 1.75, y: 1.2, tilt: 0.40909 }, WATER = -0.65;
// THE BASIN under the globe (Akiman, 28 Dec 00:53: nothing round the Earth; 00:56 the water may stay): the Earth hangs a hand over still water; two broad round steps go down to it. [how far from the middle, how high within it]
export const BASIN = [[3.7, -0.25], [3.25, -0.5], [2.8, -0.75]], NEAREST = 1.72;     // NEAREST: where a body is softly stopped, an arm short of the globe
export const BAYS = 20;                                                               // (bays of the wall, every one of them glass: his 30 Dec, "why is every part of tower open in glass except this one thing"; the middle of bay i is at i / 20 of the way round)
// FOUR THINGS IN A CROSS round the Earth (Akiman, 30 Dec: "these 4 things should be in 4 opposite sides of room", "both perfectly across the room just like lever and ball"): lever 36 degrees, cord 126, ball 216, map pin 306, each before the
// middle of its window; lever and ball mirror each other, cord and pin too (OUTER: how far out those two stand)
export const CROSS = 2 / 20 * TAU, OUTER = 6.05;
export const LEVER = { a: CROSS, r: 4.2, y: 0.75, long: 0.75, swing: 0.5 }, CORD = { a: CROSS + TAU / 4, r: OUTER, y: 1.36, top: TOP + Math.sqrt(1 - (OUTER / (R - 0.05)) ** 2) * (DOME - 0.06) };   // (top: where the cord hangs from the dome)
export const STEPS = { x: 1.3, z0: 4.62, z1: 5.92, n: 7, down: 1.75 };                // (the way out: down the steps, from x = +1.3 to -1.3)
export const SUN = (() => { const v = [18, 20, 10], l = Math.hypot(...v); return v.map((q) => q / l); })();   // (by day, through the glass)
export const lever = { x: Math.cos(LEVER.a) * LEVER.r, z: Math.sin(LEVER.a) * LEVER.r }, cord = { x: Math.cos(CORD.a) * CORD.r, z: Math.sin(CORD.a) * CORD.r };
// THE STAIRS DOWN ARE NOT THERE (Akiman, 28 Dec: "it should not even exist for now because we have nowhere this leads to"). true brings all of it back: the hole, its boards and posts, the light in it, what stops him, its stars, E at it
export const STAIRS = false;
// kept free: straight across from the lever, on the other side of the Earth, for the magic ball that leads back (a later job): its stand here, and one line in build.js for its stars (signs.js ballOf)
export const BALL = { x: -lever.x, z: -lever.z };
// THE MAP PIN that starts the guessing game (pogodi/pin.js): by the glass, straight across from the cord, clear of every arrival spot. y: how high it stands
export const BOX = (() => { const a = CROSS - TAU / 4, r = OUTER; return { a, x: Math.cos(a) * r, z: Math.sin(a) * r, y: 1.75 }; })();
// where somebody arrives: eight spots round the basin, a pace back from its steps, facing the globe. (none at the lever)
export const SPOTS = [-0.35, -1.2, -2.0, -3.1, 2.65, 2.0, 1.02, -1.6].map((a) => ({ x: Math.cos(a) * 4.75, z: Math.sin(a) * 4.75, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }));

// --- THE VIEW behind the glass (view.js draws it; Akiman, 29 Dec: "around it we have different biomes, since it's 360"). The room stands on a crag, H over the land. at: the middle of each biome, round the room (a sixth each)
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 9, y * 9) * 0.08;
const angd = (a, b) => { const d = (((a - b) % TAU) + TAU + PI) % TAU - PI; return d; };
export const VIEW = { H: 55, at: { sea: 0.65, desert: 2.05, storm: 3.07, snow: -2.2, green: -1.15, cloud: -0.2 }, low: 0.15,   // (low: how high the sun stands over the sea.)
  volcano: -3.02, deck: 27, giant: -0.3, roam: 0.62, far: 420, pace: 104 };   // (deck: the cloud sea's top, m under the floor; the giant: where he paces, how widely, how far off, s there and back)
// how much of each biome at an angle (together 1): each goes over into its neighbour across most of the way between their middles, so that no join is a line
const ROUND = Object.entries(VIEW.at).sort((p, q) => p[1] - q[1]);
export function biomes(a, o = {}) { const n = ROUND.length, x = ROUND[0][1] + ((((a - ROUND[0][1]) % TAU) + TAU) % TAU); let i = 0; while (i < n - 1 && ROUND[i + 1][1] <= x) i++; const [p, from] = ROUND[i], [q, to] = ROUND[(i + 1) % n], k = smooth(0.08, 0.92, (x - from) / (i < n - 1 ? to - from : to + TAU - from)); for (const [m] of ROUND) o[m] = 0; o[p] = 1 - k; o[q] = k; return o; }

// --- what everybody shares, as sums of the house's clock
// (on the way back k goes FEEL.BACK times as fast while only the sky is there: BACK_S[i] is how many s from i / 400 down to 0)
const BACK_S = (() => { const L = [0]; for (let i = 0; i < 400; i++) L.push(L[i] + FEEL.CLOTH / 400 / (1 + (FEEL.BACK - 1) * smooth(SHOW.melt[1] - 0.06, SHOW.melt[1] + 0.06, (i + 0.5) / 400))); return L; })();
export const OPENS = BACK_S[400];   // s: from space back to the lit room
export const curtainAt = (c, t) => { const d = Math.max(0, t - c.t); if (c.on) return Math.min(1, c.k + d / FEEL.CLOTH); const x = clamp(c.k) * 400, i = Math.min(399, Math.floor(x)), s = BACK_S[i] + (BACK_S[i + 1] - BACK_S[i]) * (x - i) - d; if (s <= 0) return 0; let a = 0, b = 400; while (b - a > 1) { const m = (a + b) >> 1; if (BACK_S[m] <= s) a = m; else b = m; } return (a + (s - BACK_S[a]) / (BACK_S[b] - BACK_S[a])) / 400; };   // 0: open, day; 1: shut, space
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

// --- the rule. c: the curtains, l: the lever, g: the globe, geo: the guessing game, see: where a click on the globe has taken them (both: pogodi/)
// (Akiman, 29 Dec: whoever comes in finds it lit, the curtains open; shutting them is the moment. But if somebody has switched it, it stays as he left it, also when nobody is there)
export const start = () => ({ c: { on: 0, k: 0, t: -99 }, l: { to: 0, from: 0, v: 0, t: -99, d: 1 }, g: { q: null, v: [0, 0, 0], t: -99 }, end: 0, geo: null, see: null, far: farThings.fresh(), pl: null, box: null });   // (pl: how each planet is, change.js; box: where gravity has them, sandbox/: null till somebody moves one)
export const homeIn = (s) => 2.5 + 0.9 * s;   // s: from so far out back to the Earth
const good = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v));
export function rule(s, use, m, who, t) {
  if (!m || typeof m !== 'object') return;
  const pull = (to, at, step = FEEL.STEP, more = FEEL.MORE) => { const now = leverAt(s.l, t), d = Math.abs(to - now.s), D = step + more * Math.max(0, d - 1), g = Math.sign(to - now.s); s.l = { to, from: now.s, v: at > t ? 0 : now.v * g > 0 ? g * Math.min(Math.abs(now.v), 2.6 * d / D) : now.v * 0.3, t: at, d: D }; };   // (it goes on at the speed it has, and never swings past where it is going)
  const cloth = (on, at) => { s.c = { on, k: curtainAt(s.c, t), t: at }; };
  const fresh = t < s.c.t + FEEL.LATCH;   // (it has only just been pulled, whatever by: it goes on as it began)
  if (use === 'zavese' && m.k === 'cord') { const k = curtainAt(s.c, t); if (fresh || (!s.c.on && k > 0 && k < SHOW.cloth[1])) return; if (s.c.on) { let at = t; const now = leverAt(s.l, t); if (now.s > 0.01 || s.l.to) { const d = homeIn(now.s); s.l = { to: 0, from: now.s, v: 0, t, d }; at = t + d; } cloth(0, at); } else cloth(1, t); }   // (opened far out: first back to the Earth)
  else if (use === 'poluga' && m.k === 'pull') { const by = Math.sign(+m.by || 0) * Math.min(MAX, Math.abs(Math.round(+m.by || 0))), to = clamp(s.l.to + by, 0, MAX); if (fresh && (!s.c.on || (s.l.to && s.c.k < 1))) return; if (!s.c.on) { if (by < 0) return; cloth(1, t); pull(to, t + FEEL.CLOTH * (1 - s.c.k) + 0.4); return; } if (to === s.l.to) { if (by > 0 && leverAt(s.l, t).s > MAX - 0.01) s.end++; return; } pull(to, Math.max(t, t + (1 - curtainAt(s.c, t)) * FEEL.CLOTH)); }   // (end: how many times it was pulled past the last step: nothing hangs on it yet)
  // THE MOUSE WHEEL (only out in space, the dark whole): to which level, as the lever would be left, so the two always agree; no latch, and quicker
  else if (use === 'poluga' && m.k === 'wheel') { const to = clamp(Math.round(+m.to) || 0, 0, MAX); if (!s.c.on || curtainAt(s.c, t) < 1 || to === s.l.to) return; pull(to, t, FEEL.WHEEL, FEEL.WHEEL_MORE); s.l.w = 1; }
  else if (use === 'globus' && m.k === 'roll' && good(m.q, 4) && good(m.v, 3)) s.g = { q: m.q.map(Number), v: m.v.map((v) => clamp(+v, -6, 6)), t };
  else if (use === 'baci' || use === 'cvor') farThings.rule(s.far, use, m, who, t);   // (what one does on the far levels: play.js)
  else if (use === 'planeta') s.pl = changes.rule(s.pl, m, t);   // (what is done to the planets: change.js)
  else if (use === 'svemir') s.box = sand.rule(s.box, m, who, t);   // (weight, throws, new stars, time: sandbox/)
  else if (use === 'pogodi') { const o = leverAt(s.l, t).s; pogodi.rule(s, m, who, t, o > 0.01 ? homeIn(o) : 0); }   // (the guessing game: out by the planets the room comes home to the Earth first)
  else if (use === 'prazno') Object.assign(s, start());   // (nobody is here, main.js: all of it goes back, so who comes next to an empty tower finds it lit, curtains open, at the Earth; his 31 Dec, in place of 29 Dec's "stays as left")
}

// --- what stops him: the round wall, the rails of the steps down, the globe itself (a round: he slides along it)
const fences = [], arc = (r, n, inward, top) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, k = inward ? -1 : 1; fences.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r, Math.cos(m) * k, Math.sin(m) * k, false, top]); } };
arc(R - 0.12, 60, true, 12);
if (STAIRS) { const { x, z0, z1 } = STEPS, h = 0.92; fences.push([-x, z0, x, z0, 0, -1, true, h], [-x, z1, x, z1, 0, 1, true, h], [-x, z0, -x, z1, -1, 0, true, h]); }
const floor = [...(STAIRS ? [{ r: [-STEPS.x, STEPS.z0, STEPS.x, STEPS.z1], y: -STEPS.down, y1: 0, along: 'x', steps: STEPS.n, top: 7 }] : []), { r: [-3.7, -3.7, 3.7, 3.7], y: 0, top: 7, basin: BASIN }];
for (let i = -9; i < 9; i++) { const z = i * 0.75, q = Math.min(Math.abs(z), Math.abs(z + 0.75)), x = Math.sqrt(Math.max(0, (R + 0.1) ** 2 - q * q)); floor.push({ r: [-x, z, x, z + 0.75], y: 0, top: 7 }); }

// the lamps that light whoever stands here (the room itself is lit in its own shaders): the globe's glow, the gold over it, and the day at the glass. base: how strong; build.js moves them with what is in the middle
const lamp = (x, y, z, color, base, of) => ({ at: [x, y, z], color, power: base, base, of, shine: 0 });
export const lights = [lamp(0, 1.5, 0, 0xa8ccff, 3.2, 'core'), lamp(0, 4.2, 0, 0xffbf70, 1.1, 'gold'), lamp(0, -3, 0, 0xffa050, 3.0, 'sun'), lamp(5.6, 2.6, 3.0, 0xffd8a8, 0.9, 'day'), lamp(-5.6, 2.6, 2.4, 0xd8e4ff, 0.7, 'day'), lamp(0.5, 2.6, -6.2, 0xe4f0d0, 0.7, 'day')];
export const AMBIENT = { day: { lo: [0.05, 0.04, 0.05], hi: [0.055, 0.07, 0.13] }, dark: { lo: [0.003, 0.004, 0.008], hi: [0.004, 0.007, 0.018] }, space: { lo: [0.02, 0.02, 0.03], hi: [0.03, 0.045, 0.1] }, place: { lo: [0.11, 0.105, 0.1], hi: [0.17, 0.18, 0.2] } };   // (place: in a photo by day, pogodi/)

export default {
  far: { arrive: SPOTS, out: -1.05 },   // (a room that hangs on no door: main.js brings him in and out. out: so far down its steps he is gone)
  shape: { height: 7, floor, fences, doors: {}, solids: [], rounds: [[lever.x, lever.z, 0.2, 0.75], [BOX.x, BOX.z, 0.2, 1.8], [0, 0, NEAREST, 2.95]] },
  ambient: { lo: [...AMBIENT.day.lo], hi: [...AMBIENT.day.hi] }, tint: 0x2a1c14, lights,
  state: start, rule,
  empty: (s) => !!s.c.on || !!s.l.to || !!s.g.q || !!s.geo || !!s.see || !!s.far.g || Object.keys(s.far.w).length > 0 || changes.changed(s.pl) || !!s.box,     // (is there anything to put back when the last one has gone?)
  build: () => import('./build.js'),
};

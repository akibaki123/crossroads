// THE LEVER'S TRIP, pure: s = 0 the Earth, 1 the Moon's way round it, 2 the planets, 3 the near stars, 4 the Milky Way, 5 the galaxies, 6 everything. Between two steps everything is a smooth sum of s,
// so all pages see the same and nothing ever jumps. True sizes can't work in a room: each step has its own, and what comes next is drawn in from far away while what stood in the middle shrinks to a dot.
export const MAX = 6;
export const C = [0, 1.2, 0];                                          // the middle of it all: the globe's
export const FAR = 45;                                                 // m: how far off "endlessly far" is drawn
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, lg = (a, b, k) => a * Math.pow(b / a, k);
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const seat = (x) => x / Math.sqrt(1 + (x / FAR) ** 2);           // metres as they'd be -> metres as they are drawn: near things true, far things on the sky
// metres in the room for one light year, at the steps 2 .. 6 (before 2 the stars are all endlessly far)
const K = [300, 0.16, 1.4e-4, 6e-7, 1.85e-10];
export const scaleAt = (s) => { const u = clamp(s - 2, 0, 4), i = Math.min(3, Math.floor(u)); return lg(K[i], K[i + 1], u - i); };
export const SUN_OUT = 26000;                                          // ly from the Sun to the Milky Way's middle
// how far the middle has slid from the Sun to the Milky Way's own middle, 0 .. 1; and back onto us for the galaxies (there it is all one dot)
export const slide = (s) => sm(3.62, 4, s);
export const show = (s) => ({
  sky: 1 - sm(3.2, 3.75, s), stars: 1 - sm(3.4, 3.75, s), fine: s > 3 ? Math.pow(scaleAt(s) / 0.16, 0.42) : 1, small: s > 5 ? Math.pow(scaleAt(s) / 6e-7, 0.7) : 1, near: sm(2.45, 3, s), turn: sm(3.3, 4, s),
  milky: sm(3.2, 3.6, s) * (1 - sm(5.15, 5.5, s)), disc: sm(3.45, 3.95, s) * (1 - sm(5.15, 5.5, s)), grow: mix(1, 12, sm(4.15, 4.95, s)),
  galaxies: sm(4.05, 4.5, s) * (1 - sm(5.2, 5.55, s)), web: sm(5.1, 5.7, s), edge: sm(5.35, 6, s), us: sm(3.6, 3.95, s), lamps: 1 - 0.3 * sm(1.2, 2, s) - 0.35 * sm(2.6, 4, s),
});

// the bodies. J: longitude on 1 Jan 2000 and degrees a day (true); r, size: the drawn way round and radius at step 2; spot: where it floats at step 0 [out, angle, height, radius] (the sketch he approved)
export const BODIES = [
  { id: 'merkur', J: [252.25, 4.09233], r: 1.3, size: 0.05, spot: [3.9, -1.9, 2.9, 0.13] }, { id: 'venera', J: [181.98, 1.60213], r: 1.85, size: 0.085, spot: [4.6, -0.75, 3.7, 0.22] },
  { id: 'zemlja', J: [100.46, 0.98561], r: 2.5, size: 0.095 }, { id: 'mars', J: [355.43, 0.52403], r: 3.2, size: 0.07, spot: [4.6, 0.5, 3.35, 0.17] },
  { id: 'jupiter', J: [34.35, 0.08309], r: 4.4, size: 0.36, spot: [5.8, -2.42, 4.3, 0.62] }, { id: 'saturn', J: [50.08, 0.03346], r: 5.75, size: 0.27, spot: [5.9, -1.35, 2.75, 0.44] },
  { id: 'uran', J: [314.06, 0.01173], r: 7.2, size: 0.17, spot: [6.4, 1.9, 3.3, 0.27] }, { id: 'neptun', J: [304.35, 0.00598], r: 8.6, size: 0.165, spot: [6.6, -0.35, 2.9, 0.28] },
];
const SUN0 = [7.6, -2.95, 3.35], MOON0 = [0.45, 2.7];                   // (the Sun at step 0: out, angle, height. The Moon's: turn, days a shown day)
const polar = (r, a, y) => [Math.cos(a) * r - C[0], y - C[1], Math.sin(a) * r - C[2]];
// along: from one way to another without passing through the middle, the distance by ratio
function along(a, b, k, o = []) { const la = Math.hypot(...a), lb = Math.hypot(...b), l = lg(la, lb, k), th = Math.acos(clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb, -0.9999, 0.9999)), p = Math.sin((1 - k) * th) / la, q = Math.sin(k * th) / lb, x = a[0] * p + b[0] * q, y = a[1] * p + b[1] * q, z = a[2] * p + b[2] * q, m = Math.hypot(x, y, z) || 1; o[0] = x / m * l; o[1] = y / m * l; o[2] = z / m * l; return o; }
// HOW THEY COME (Akiman, 28 Dec 02:13: not "like someony is blowing up a balloon"; "the animation comes from floor right?"): nothing changes its size. They hang deep below from the first hole on, small because far, and rise past
// the floor's edge to their places while the room melts, each in its own time, the Sun last. k: the moment the curtains shut (index.js SHOW). [from, till, how deep, how far out below, how far round it swings]. While one is at the
// height of people it is outside the floor; only over their heads it glides in. Back the same way: they are down again before the floor closes
export const RISE = { jupiter: [0.255, 0.827, 24, 20, 1.0], venera: [0.295, 0.854, 22, 17, -1.3], saturn: [0.282, 0.894, 28, 24, 0.9], mars: [0.308, 0.867, 18, 16, 1.5], merkur: [0.268, 0.814, 16, 15, -1.7], uran: [0.308, 0.907, 30, 25, -1.0], neptun: [0.335, 0.92, 30, 27, 1.1] };
const SUNRISE = [0.468, 1, 30, 20], MOONRISE = [0.268, 0.947, 40], soft = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
function rise(R, spot, k) { const [a, b, deep, wide, swing] = R, e = soft((k - a) / (b - a)), g = sm(a + (b - a) * 0.88, 1, k); return [Math.max(mix(wide, 7.9, e), 7.6 + spot[3]) * (1 - g) + spot[0] * g, spot[1] + swing * (1 - e), mix(-deep, spot[2], e)]; }
// how the solar system stands. day: days since 1 Jan 2000 (they run faster here: build.js). -> { earth, moon, sun, planets: [{ x y z r }] } round the room's middle, orbits: how strongly their ways are drawn, moonway
export function bodiesAt(s, day, drift = 0, k = 1) {
  const k1 = sm(0, 1, s), k2 = sm(1, 2, s), u1 = clamp(s), u2 = clamp(s - 1), gone = s > 2 ? Math.pow(1 / 90, s - 2) : 1, out = 1 - sm(2.72, 2.98, s), P = [];
  let earth = null; const at = (B) => { const L = (B.J[0] + B.J[1] * day) * PI / 180; return [-Math.sin(L) * B.r, 0, -Math.cos(L) * B.r]; };
  BODIES.forEach((B, i) => { const orb = at(B); let p, r;
    if (!B.spot) { p = orb.map((v) => v * sm(1.2, 2, s)); r = s < 1 ? lg(1.75, 0.38, k1) : lg(0.38, B.size, k2); }
    else { const q0 = k < 1 ? rise(RISE[B.id], B.spot, k) : B.spot, f = polar(q0[0], q0[1] + 0.05 * Math.sin(drift * 0.05 + i * 2), q0[2] + 0.05 * Math.sin(drift * 0.23 + i * 1.7)), l = Math.hypot(...f), sky = f.map((v) => v / l * 34); if (s <= 1) { p = along(f, sky, k1); r = B.spot[3]; } else { p = along(sky, orb, k2); r = lg(B.spot[3], B.size, k2); } }
    const q = { id: B.id, x: C[0] + p[0] * gone, y: C[1] + p[1] * gone, z: C[2] + p[2] * gone, r: r * gone * (0.001 + 0.999 * out) }; if (!B.spot) earth = q; P.push(q); });
  const eS = soft((k - SUNRISE[0]) / (SUNRISE[1] - SUNRISE[0])), S0 = polar(mix(SUNRISE[3], SUN0[0], eS), SUN0[1] - 0.5 * (1 - eS), mix(-SUNRISE[2], SUN0[2], eS)), Sf = S0.map((v) => v / Math.hypot(...S0) * 40), e = (Math.pow(0.012, sm(1, 1.98, s)) - 0.012) / 0.988, Sp = s <= 1 ? along(S0, Sf, k1) : Sf.map((v) => v * e);
  const sun = { x: C[0] + Sp[0], y: C[1] + Sp[1], z: C[2] + Sp[2], r: (s <= 1 ? lg(0.34, 0.9, k1) : lg(0.9, 0.52, k2)) * Math.max(gone, 0.05), glow: (s <= 1 ? lg(3.6, 8, k1) : lg(8, 2.9, k2)) * Math.max(gone, 0.11), on: 1 - sm(3.75, 3.98, s) };
  // (its way lies outside the floor: it never goes through anybody)
  const m = MOON0[0] + drift * TAU / 90, md = s <= 1 ? lg(36, 7.7, u1 * u1 * (3 - 2 * u1)) : lg(7.7, 0.19, u2 * u2 * (3 - 2 * u2)), mt = 0.09, mx = Math.cos(m) * md, mz = Math.sin(m) * md, moon = { x: earth.x + mx * gone, y: earth.y + (mx * mt + (s < 1 ? (1 - k1) * 9 : 0) - MOONRISE[2] * (1 - soft((k - MOONRISE[0]) / (MOONRISE[1] - MOONRISE[0])))) * gone, z: earth.z + mz * gone, r: (s <= 1 ? lg(0.62, 0.2, k1) : lg(0.2, 0.026, k2)) * gone * (0.001 + 0.999 * out) };
  return { earth, moon, sun, planets: P, orbits: sm(1.35, 1.9, s) * out, moonway: sm(0.35, 0.85, s) * (1 - sm(1.3, 1.7, s)), moonr: md, gone, out };
}
// (for the check) the most anything near moves toward or away from the middle, as a part of its size, in a second
export const pace = (s, ds) => Math.abs(Math.log(scaleAt(s + ds) / scaleAt(s))) / ds;

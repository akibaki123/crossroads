// THE JOINT (the joint round, 22 Dec; his 20 Dec 14:30 "i want to be able to make a whole weed joint ... you take grinder. you open it. you put weed in.
// you spin it it around so it gets grinded ... you take the filter and the paper. you put in left hand. you take weed with your right start pouring in.
// then you need to roll it and lick the paper ... now you light it up"; 14:41 "that then everything becomes even more of a skill", "twisting is much better
// if you drag it in circles", "you have like 10 hits of joint when you make it, before it goes to nothing"). Pure: the engine, the view and the checks
// read it. THE NUMBERS OF THE FEEL ARE ALL IN `FEEL` BELOW: his to edit, nothing about how it plays is a number anywhere else.
//
// Mouse distances are in screens: 1 = half the height of his screen. Times are seconds. Amounts of weed: 1 = a proper joint's worth.
export const STEPS = ['grind', 'paper', 'filter', 'fill', 'roll', 'lick', 'twist'];
export const FEEL = {
  // 1. the grinder: the bud goes in and the lid on by themselves (LOAD s) while he holds, then circles
  grind: { LOAD: 0.95, TURNS: 4.5, HARD: 0.45, FINE: 1.7 },        // TURNS: circles till it is enough; HARD: how much slower the first ones go (0..1, it eases off); FINE: how far past enough it still gets finer
  // 2, 3. the paper and the filter: carried over to the left hand (REACH: how near the filter has to come; PULL: how far the paper is pulled out of its packet), GRAB s to pick it up
  carry: { REACH: 0.2, GRAB: 0.28, PULL: 0.42 },
  // 4. the fill: how fast it falls (a joint's worth a second), how much is in the grinder, how wide it falls (a share of the paper), how long the tip takes
  fill: { RATE: 0.3, LOAD: 1.35, WIDTH: 0.1, TIP: 0.35, ENOUGH: 0.6, EDGE: 0.06 },   // (it falls under his mouse) ENOUGH: from here letting go goes on to the roll
  // 5. the roll: PULL screens of up and down make it tight; faster than WILD (screens a second) creases it; a push up of TUCK tucks it once it is tight, a big one (EARLY) before that; tucked faster than HASTE it is tucked badly
  roll: { PULL: 2.6, EVEN: 0.42, WILD: 3.4, CREASE: 0.55, TUCK: 0.24, EARLY: 0.5, FROM: 0.45, HASTE: 2.2 },
  // 6. the lick: UP to the mouth, then ACROSS
  lick: { UP: 0.2, ACROSS: 0.42 },
  // 7. the twist: this many small circles
  twist: { TURNS: 1.6 },
  // smoking it: LIGHT s of the flame till it burns; a drag counts from DRAG s, ends by itself after LONG; HITS in a good one, LOOSE in a loose one; it goes out after OUT s nobody smokes it
  smoke: { LIGHT: 1.25, DRAG: 0.45, LONG: 3.2, HITS: 10, LOOSE: 8, OUT: 75, ASH: 3, BURN: 1.0, CLICK: 0.2 },   // ASH: hits till the ash falls by itself; BURN: the roach burns his fingers this long after the last hit; CLICK: a right click shorter than this taps the ash
  // passing it: a bot holds it out this long, then puts it in front of him; a bot whose tray was taken from it stays away this long
  pass: { OFFER: 4, BOT_AWAY: 30 },
};
export const BINS = 8;              // the paper's length in pieces: how much lies in each is the joint's shape
export const JOINTS = ['joint0', 'joint1', 'joint2'];
export const isJoint = (id) => /^joint[0-2]$/.test(id || '');
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const r3 = (x) => Math.round(x * 1000) / 1000;

// what lies on the tray, half made: g how finely it is ground, load what is still in the grinder, f what lies in the paper, miss what fell beside it,
// t how tight it is rolled, c how creased, k how well it is tucked, u how far this step is (0..1: what the others' screens draw)
export const freshWork = () => ({ step: 0, u: 0, g: 0, load: 0, f: new Array(BINS).fill(0), miss: 0, t: 0, c: 0, k: 1 });
export const amountOf = (f) => f.reduce((a, b) => a + b, 0) / BINS;
// how uneven it lies: 0 dead even, 1 a snake that swallowed a brick
export function unevenOf(f) { const m = amountOf(f); if (m < 1e-6) return 1; let s = 0; for (const x of f) s += (x - m) ** 2; return cl(Math.sqrt(s / BINS) / m); }
// the joint this work makes: loose, crook (0..1), tuck (1 good), fat (how thick), f its shape, q how good all in all
export function madeOf(w, by = -1) {
  const loose = r3(cl((1 - w.t) * 1.25 + w.c * 0.25)), crook = r3(cl(unevenOf(w.f) * 1.3 + w.c * 0.7 - 0.08)), tuck = r3(cl(w.k)), fat = r3(cl(amountOf(w.f), 0.25, 1.35)), m = Math.max(1e-3, amountOf(w.f));
  return { by, loose, crook, tuck, fat, fine: r3(cl((w.g - 1) / (FEEL.grind.FINE - 1))), f: w.f.map((x) => Math.round(cl(x / m, 0.2, 2) * 100) / 100), q: r3(cl(1 - 0.4 * loose - 0.4 * crook - 0.2 * (1 - tuck) - 0.25 * cl((0.6 - fat) / 0.35))) };
}
export const PERFECT = { by: -1, loose: 0, crook: 0, tuck: 1, fat: 1, fine: 1, f: new Array(BINS).fill(1), q: 1 };
export const TERRIBLE = { by: -1, loose: 0.9, crook: 1, tuck: 0.2, fat: 0.6, fine: 0, f: [1.6, 0.4, 1.8, 0.7, 0.3, 1.5, 0.5, 1.2], q: 0.1 };
export const hitsOf = (m) => (m.loose > 0.45 ? FEEL.smoke.LOOSE : FEEL.smoke.HITS);

// ------------------------------------------------------------------------------------------------ the movements (his screen runs these, a sum at a time)
// circles, wherever and however big: how much the mouse's way turns. Returns the turns (1 = once round) this move added
export function circle(S, x, y) {
  if (S.x === undefined) { S.x = x; S.y = y; S.a = null; S.way = 0; return 0; }
  const dx = x - S.x, dy = y - S.y; if (Math.hypot(dx, dy) < 0.012) return 0; S.x = x; S.y = y;
  const a = Math.atan2(dy, dx), was = S.a; S.a = a; if (was === null) return 0;
  let d = a - was; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 1.9) return 0;   // (a turn right back is no circle)
  S.way += (Math.sign(d) - S.way) * 0.25; const good = d * (S.way >= 0 ? 1 : -1); return Math.max(0, good) / (Math.PI * 2) * Math.min(1, 0.4 + Math.abs(S.way));
}
// the grinder: `turns` more; what it is ground to now
export function grind(w, turns) { const G = FEEL.grind, ease = 1 - G.HARD * (1 - cl(w.g)); w.g = Math.min(G.FINE, w.g + turns / G.TURNS * ease); w.u = cl(w.g); return w; }
// the pour at x (0..1 along the paper, less or more: beside it) for dt seconds; returns how much fell
export function pour(w, x, dt) {
  const F = FEEL.fill, a = Math.min(w.load, F.RATE * dt); if (!(a > 0)) return 0; w.load = Math.max(0, w.load - a);
  if (x < -F.EDGE || x > 1 + F.EDGE) { w.miss += a; return a; }
  let s = 0; const k = []; for (let i = 0; i < BINS; i++) { const d = ((i + 0.5) / BINS - x) / F.WIDTH; k[i] = Math.exp(-0.5 * d * d); s += k[i]; }
  for (let i = 0; i < BINS; i++) w.f[i] += a * BINS * k[i] / s; w.u = cl(amountOf(w.f)); return a;
}
// the roll: the mouse went dy (up is +) in dt. S: his own stroke so far. Returns 'tuck' when the last push up tucked it
export function rollBy(w, S, dy, dt) {
  const R = FEEL.roll, v = Math.abs(dy) / Math.max(dt, 1e-3); S.v = (S.v || 0) + (v - (S.v || 0)) * Math.min(1, dt * 14);
  if (S.v > R.WILD) w.c = cl(w.c + (S.v - R.WILD) * 0.12 * R.CREASE * dt * 4); const d = Math.abs(dy);
  w.t = cl(w.t + d / R.PULL * (S.v > R.WILD ? 0.4 : 1));
  const m = amountOf(w.f), e = Math.exp(-d * R.EVEN); for (let i = 0; i < BINS; i++) w.f[i] = m + (w.f[i] - m) * e;
  if (dy > 0) { S.run = (S.run || 0) + dy; S.rt = (S.rt || 0) + dt; S.back = 0; } else if (dy < 0) { S.back = (S.back || 0) - dy; if (S.back > 0.02) { S.run = 0; S.rt = 0; } }
  w.u = w.t;
  const need = w.t >= 0.995 ? R.TUCK : w.t >= R.FROM ? R.EARLY : Infinity;
  if (S.run >= need) { const sp = S.run / Math.max(S.rt, 1e-3); w.k = cl(1 - (sp - R.HASTE) / 2.5); return 'tuck'; }
  return null;
}
// the lick: up to the mouth, then across (S keeps how far)
export function lickBy(w, S, dx, dy) {
  const L = FEEL.lick; if ((S.up = Math.max(0, Math.min(L.UP, (S.up || 0) + dy))) >= L.UP * 0.98) S.there = true;
  if (S.there) S.x = cl((S.x || 0) + Math.abs(dx) / L.ACROSS); w.u = S.there ? 0.3 + 0.7 * (S.x || 0) : 0.3 * S.up / L.UP; return (S.x || 0) >= 1;
}
export function twistBy(w, turns) { w.u = cl(w.u + turns / FEEL.twist.TURNS); return w.u >= 1; }

// ------------------------------------------------------------------------------------------------ where things are
// where the tray stands while somebody is at it: inside the ring of things, beside his cards: TURN from his seat (radians) and R from the middle, on his right; on his left
// where the deck lies in front of his right neighbour or that one's cards lie down. Two seats nearer than TIGHT on a screen: half way between them, and smaller. LIFT: a
// phone that lies there is under it
export const TRAY = { TURN: 0.62, R: 0.43, TIGHT: 1.25, SMALL: 0.64, LIFT: 0.013 };
export const TRAY_BED = 0.0045;      // (its bed, above the cloth)
export const JOINT_LIE = { u: 0.068, v: [-0.056, -0.035, -0.076] };   // where the middle of each of the three lies on it (along, across), clear of the bud and inside the rim
export const TRAY_S = 0.8;          // (how big it is drawn there: it stands inside the ring of things)
// gap: how far that neighbour sits from him on this screen (radians); side 1 his right, -1 his left -> [turn, distance, size]
export const trayAt = (gap, side = 1) => (gap >= TRAY.TIGHT ? [TRAY.TURN * side, TRAY.R, TRAY_S] : [Math.min(TRAY.TURN, gap * 0.52) * side, TRAY.R + 0.02, TRAY.SMALL]);
// a joint lies on its side along the rim: the turn that lays its axis (its own +y) along the table's edge at a place
export function lieQ(x, z, tw = 0) { const a = Math.atan2(x, z) + tw, h = Math.SQRT1_2, s = Math.sin(a / 2), c = Math.cos(a / 2); return mul([0, s, 0, c], [0, 0, -h, h]); }   // (+y turned onto +x, then round to the edge's way)
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

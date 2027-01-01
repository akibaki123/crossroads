// NAHRANI KLOVNA, feed the clown, as numbers (pure: test/house-coin-clowns.mjs). The booth, the ball in the hand, the screens: look.js; the heads: head.js, face.js; the hand on the ball: grip.js.
// Three heads turn and open and shut their mouths. A ball in a mouth blows up the balloon on that head: the first is worth 1, the next 2, the next 3. A ball on the nose cashes that balloon. Too many and it bursts, and what was in it is gone.
// Three misses and it is over, and whatever isn't cashed goes with it. No dice at the moment it matters: every balloon has its own limit from the start (`limitOf`), and the clown under it shows what he knows of it (`fearOf`), each in his own way.
// Who throws is the judge of his own ball: he hit what he saw (a head's turn hangs on where people stand, and no two pages see that alike to the hair). Over the line go the throw and what it did; the limit is a sum of the game's number, so everybody sees the same one burst.
// Own metres: middle 0 0, front toward +z, floor 0.
import { Push, LEARN, FEEL as HOOPS } from '../basket/ball.js';
import { put as putIn } from '../../punch.js';
export { LEARN };
export const FEEL = {
  FAR: 3.4,        // m/s forward of his usual push: goes just where he looks
  HARD: 0.12,      // how much a quicker or a lazier push shows (quicker: over it, lazier: under it)
  CROOKED: 0.17,    // how much of a crooked push shows
  KIND: 0.032,     // m a ball may scrape the lip and still drop in
  EYES: 0.0015,    // m over the heads for one count of the mouse
};
export const GAME = { MISSES: 3, TRY: 2, SLOW: 0.5, REST: 2.2, LEAVE: 40, QUICK: 0.038, MOST: 1.75, ANGRY: 7, CROSS: 0.4 };   // TRY: his first throws, which cost nothing until one has gone in (he gets the feel of it); s after the end before a throw starts another; s nobody throws and it ends; how much quicker they get with every ball swallowed, up to how much; s one hit in the face is angry, and how much quicker he is then
export const R = 0.036, HAND = { x: 0.13, y: 1.42, z: 0.83 }, STAND = 1.2, EYE = { y: 1.56, z: 1.13 };
export const HEAD = { X: [-0.455, 0, 0.455], Y: 1.25, Z: -0.4, a: 0.165, b: 0.225, chin: 0.275, c: 0.17 };             // the heads: where, and the egg one is
export const NOSE = { y: 0.03, z: 0.186, r: 0.03 }, MOUTH = { top: -0.04, w: 0.088, deep: 0.165, z: 0.15 };   // in a head's own metres: the ball of the nose; the mouth: its upper lip, half its width, how far it opens
export const PLANE = HEAD.Z + 0.17;                                                                       // where he aims: just before their faces
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, TAU = Math.PI * 2;
export const hash = (...n) => { let h = 0x9e3779b9; for (const v of n) { h = Math.imul(h ^ (v | 0), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; };

// ---- THE THREE. sway: how far he turns; a b: how his turning is made of two; lap: s one round of his mouth takes; ways: what a round can be: [opens at, shuts at, how wide] in parts of it (the first is all he does at the start); fear: how early he shows it (+: too early, a coward; -: nearly not at all)
export const THREE_OF = [
  { id: 'buca', sway: 0.32, a: 1.0, b: 0.44, lap: 3.8, ways: [[[0.14, 0.8, 1]], [[0.06, 0.44, 1], [0.54, 0.94, 1]], [[0.26, 0.86, 1]]], fear: 0.9 },              // the fat one: slow, wide open, frightened of everything
  { id: 'cile', sway: 0.42, a: 1.35, b: 0.6, lap: 3.5, ways: [[[0.12, 0.76, 1]], [[0.05, 0.45, 1], [0.55, 0.95, 1]], [[0.05, 0.14, 0.45], [0.28, 0.84, 1]]], fear: 0 },   // the one in the middle: quick, honest
  { id: 'mrki', sway: 0.48, a: 0.95, b: 0.75, lap: 4.0, ways: [[[0.18, 0.78, 1]], [[0.06, 0.15, 0.45], [0.32, 0.86, 1]], [[0.05, 0.42, 1], [0.48, 0.55, 0.4], [0.6, 0.96, 1]]], fear: -0.9 },   // the thin one: opens a little, shuts again, and shows nearly nothing
];
// how far along he is in his own time. sp: how quick; ang: angry till then
export const phase = (c, t) => { const d = t - c.t0; return c.ph + c.sp * (d + GAME.CROSS * clamp(Math.min(t, c.ang) - c.t0, 0, Math.max(0, d))); };
// how far open, 0 .. 1, by himself. u: his mouth's rounds since it last began anew; n: how many there were before (the first two are plain, then the game's number says which)
export function gape(k, u, n, seed) { if (u < 0) return 0; const q = THREE_OF[k], i = Math.floor(u), x = u - i, W = q.ways[n + i < 2 ? 0 : Math.floor(hash(seed, k, n + i) * q.ways.length)]; let o = 0; for (const [a, b, w] of W) { const e = 0.14 / q.lap; if (x > a && x < b) o = Math.max(o, w * Math.min(ease((x - a) / e), ease((b - x) / e))); } return o; }
const rounds = (c, k, t) => (phase(c, t) - c.mo) / THREE_OF[k].lap;
// whatever happened to his mouth: it is shut for s seconds and begins a round anew. (So nobody throws at the last blink of an opening)
const anew = (c, k, t, s) => { c.mn += Math.max(0, Math.ceil(rounds(c, k, t))); c.mo = phase(c, t) + s * c.sp - 0.08 * THREE_OF[k].lap; c.shut = t + s; };
export const sway = (k, ph) => { const q = THREE_OF[k]; return q.sway * (0.72 * Math.sin(ph * q.a + k * 2) + 0.28 * Math.sin(ph * q.b * TAU / 2 + k)); };
const FACE = HEAD.X.map((x) => Math.atan2(-x, STAND - HEAD.Z) * 0.8);                                    // (from where he stands they look at him)
// how a head is turned at t. p: { a: 0 .. 1 how much somebody else has his eyes, yaw: where that one is }
export const turnOf = (c, k, t, p) => { const a = p ? p.a : 0, own = FACE[k] + sway(k, phase(c, t)) * (1 - 0.65 * a); return own + (clamp(p ? p.yaw : 0, -PULL.MOST, PULL.MOST) - FACE[k]) * a * PULL.PART; };
// how far his mouth is open at t: by himself, but shut while he swallows, while his nose hurts and after a bang
export const openOf = (S, k, t) => { const c = S.c[k]; return t < c.shut || (S.g && S.g.end) ? 0 : gape(k, rounds(c, k, t), S.g ? c.mn : 0, S.seed) * ease((t - c.shut) / 0.16); };

// ---- A FRIEND BESIDE HIM: a head can't help looking at whoever moves close to it, and has enough of him when he stands still. While it looks it sways less: a nuisance who jumps about spoils it, one who stands there holds it still
export const PULL = { NEAR: 1.75, MOVE: 0.35, NEW: 0.5, BORED: 1.3, UP: 5, DOWN: 1.6, MOST: 0.62, PART: 0.85 };   // m; m/s that counts as moving; s; s he is still interesting; how quick it comes and goes; radians a neck is pulled; how much of the way
export class Pull {
  constructor() { this.p = HEAD.X.map(() => ({ a: 0, yaw: 0 })); this.seen = new Map(); }
  // people: [{ id, x, z }] in the booth's own metres, whoever throws left out
  step(dt, people) {
    dt = Math.min(dt, 0.1); const S = this.seen; for (const q of people) { let e = S.get(q.id); if (!e) S.set(q.id, (e = { x: q.x, z: q.z, v: 0, idle: 0, near: 0 })); const v = Math.hypot(q.x - e.x, q.z - e.z) / Math.max(dt, 1e-3); e.v += (Math.min(v, 4) - e.v) * Math.min(1, dt * 8); e.x = q.x; e.z = q.z; e.t = 0.5; e.idle = e.v > PULL.MOVE ? 0 : e.idle + dt; }
    for (const [id, e] of S) if ((e.t -= dt) < 0) S.delete(id);
    this.p.forEach((p, k) => { let best = null, bd = PULL.NEAR; for (const e of S.values()) { const dx = e.x - HEAD.X[k], dz = e.z - HEAD.Z, d = Math.hypot(dx, dz) - 0.35; if (dz > 0.3 && d < bd && e.idle < PULL.BORED) { bd = d; best = e; } }
      if (best) { const y = Math.atan2(best.x - HEAD.X[k], best.z - HEAD.Z); p.yaw += (y - p.yaw) * (p.a < 0.02 ? 1 : 1 - Math.exp(-dt * 7)); } const to = best ? 1 : 0; p.a += clamp(to - p.a, -dt * PULL.DOWN, dt * PULL.UP); });
    return this.p;
  }
}

// ---- THE BALLOON. The limit: the ball that bursts it. How likely the next ball is the one falls as it grows, about as fast as what is in it is worth more: so there is no number at which it is always right to stop
const HAZARD = [0, 0, 0.1, 0.2, 0.25, 0.24, 0.24, 0.24, 0.26, 0.3, 0.4, 1];                                 // that ball 1, 2, 3 .. bursts it, if the ones before didn't
export const limitOf = (seed, k, b) => { let n = 1; for (const h of HAZARD) { if (hash(seed, k, b, n, 77) < h) return n; n++; } return HAZARD.length; };
const NOISE = 3.2;
export const worth = (n) => n * (n + 1) / 2;
// what he shows with n balls in it: 0 calm, 1 uneasy, 2 frightened, 3 out of his mind. He feels how near it is, not exactly, and each has his own way with fear
export const fearOf = (seed, k, b, n) => { if (!n) return 0; const left = limitOf(seed, k, b) - n, off = (hash(seed, k, b, 5) - 0.5) * NOISE; return clamp(Math.round(3.5 - left + off + THREE_OF[k].fear), 0, 3); };

// ---- THE THROW. m: { x y: where he looked, on PLANE; f: m/s forward; a: how crooked }. A ball: [x y z vx vy vz]
export function launch(m) { const L = HAND.z - PLANE, T = L / FEEL.FAR, s = m.f / FEEL.FAR, dx = (m.x - HAND.x) / T, dy = (m.y - HAND.y + 4.905 * T * T) / T, dz = -FEEL.FAR; return [HAND.x, HAND.y, HAND.z, (dx + m.a * dz) * s, dy * s, (dz - m.a * dx) * s]; }
export const DT = 1 / 240;
// one step; yaw(k), open(k): the heads as they are now (yaw null: that one isn't there). Gives null or what it struck: { k: which head or -1, r: 'in' | 'nose' | 'face' | 'back', x, y: where, in that head's own metres, open }
export function fly(b, yaw, open) {
  b[4] -= 9.81 * DT; b[0] += b[3] * DT; b[1] += b[4] * DT; b[2] += b[5] * DT; if (b[2] < -0.59 + R) { b[2] = -0.59 + R; b[5] *= -0.35; b[3] *= 0.6; return { k: -1, r: 'back', x: b[0], y: b[1], open: 0 }; }
  if (b[2] > HEAD.Z + 0.32) return null;
  for (let k = 0; k < 3; k++) {
    const X = b[0] - HEAD.X[k], Y = b[1] - HEAD.Y, Z = b[2] - HEAD.Z; if (Math.abs(X) > 0.27 || Math.abs(Y) > 0.35) continue; const w = yaw(k); if (w == null) continue; const c = Math.cos(w), s = Math.sin(w), x = X * c - Z * s, z = X * s + Z * c;
    const out = (nx, ny, nz, e) => { const vx = b[3] * c - b[5] * s, vz = b[3] * s + b[5] * c, v = vx * nx + b[4] * ny + vz * nz; if (v < 0) { const q = -(1 + e) * v, ax = vx + nx * q, az = vz + nz * q; b[4] += ny * q; b[3] = ax * c + az * s; b[5] = -ax * s + az * c; } };
    { const dy = Y - NOSE.y, dz = z - NOSE.z, d = Math.hypot(x, dy, dz); if (d < R + NOSE.r) { out(x / d, dy / d, dz / d, 0.5); return { k, r: 'nose', x, y: Y, open: open(k) }; } }
    const A = HEAD.a + R, B = (Y < 0 ? HEAD.chin : HEAD.b) + R, C = HEAD.c + R, d = (x / A) ** 2 + (Y / B) ** 2 + (z / C) ** 2; if (d > 1) continue;
    const o = open(k), h = o * MOUTH.deep / 2, my = MOUTH.top - h, fx = Math.abs(x) / Math.max(1e-3, MOUTH.w * (0.72 + 0.28 * o) - R + FEEL.KIND), fy = Math.abs(Y - my) / Math.max(1e-3, h - R + FEEL.KIND);
    if (z > 0.05 && h > R - FEEL.KIND + 0.006 && fx * fx + fy * fy < 1.25) return { k, r: 'in', x, y: Y, open: o };                 // (a mouth's corners are round)
    const l = Math.hypot(x / A / A, Y / B / B, z / C / C); out(x / A / A / l, Y / B / B / l, z / C / C / l, 0.42); return { k, r: 'face', x, y: Y, open: o };
  }
  return null;
}
// the whole of it: { s: how long it flew, ...what it struck }
export function shoot(S, m, t, pull) { const b = launch(m); for (let i = 1; i < 480; i++) { const T = t + i * DT, h = fly(b, (k) => turnOf(S.c[k], k, T, pull && pull[k]), (k) => openOf(S, k, T)); if (h) return { ...h, s: i * DT }; } return { k: -1, r: 'back', x: 0, y: 0, open: 0, s: 2 }; }

// ---- THE MACHINE. c: the heads { ph t0 sp ang: his own time; n: balls in his balloon; b: which balloon of this game; gulp nose pop hurt: when; got: what was cashed last; lost }
const head = () => ({ mo: 0, mn: 0, shut: -9, ph: 0, t0: 0, sp: 0.8, ang: 0, n: 0, b: 0, gulp: -9, nose: -9, pop: -9, hurt: -9, got: 0, lost: 0 });
export const start = () => ({ seed: 1, m: 0, c: [0, 1, 2].map(head), g: null, h: null, last: null, top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })) });
const pace = (S, c, t, to) => { c.ph = phase(c, t); c.t0 = t; c.sp = to; };
const quick = (S) => Math.min(GAME.MOST, GAME.SLOW + (S.g ? S.g.balls : 0) * GAME.QUICK);
export const live = (S) => !!S.g && !S.g.end;
function over(S, t) { const g = S.g; if (!g || g.end) return; g.end = t; g.left = S.c.map((c) => c.n); for (const c of S.c) { pace(S, c, t, 0.8); c.n = 0; c.ang = 0; } const name = g.by.join('+').slice(0, 14); S.last = g.v > 0 ? { v: g.v, name, t, place: put(S, { name, v: g.v }) } : { v: 0, name, t, place: 0 }; }
//   { k: 'throw', x, y, f, a, s, name }  s: a number of his own, the game's if this one starts it · { k: 'hit', i, r, x, y, o }  what it did, from who threw · { k: 'over' }  nobody has thrown for long · { k: 'mine', top }  what a browser remembers
export function rule(S, m, id, t) {
  if (m.k === 'mine') { if (Array.isArray(m.top)) { let k = 0; for (const q of m.top.slice(0, ROWS)) k += put(S, q); if (k) S.m++; } return; }   /* (m counts it: look.js draws from a copy, and takes a new one only when m has moved on. Without it his records stood here and not on the board, 30 Dec and 1 Jan) */ if (Number.isFinite(m.t) && Math.abs(m.t - t) < 2) t = m.t; S.m++;   /* (t: when it was on the page of whoever did it) */
  if (m.k === 'throw') {
    if (S.g && S.g.end && t - S.g.end < GAME.REST) return;
    if (!live(S)) { S.seed = Math.max(1, Math.floor(+m.s) || 1) % 1e9; S.g = { t, v: 0, miss: 0, balls: 0, shots: 0, by: [], end: 0, on: t, hit: null }; for (const c of S.c) { c.n = c.b = 0; c.ang = 0; pace(S, c, t, GAME.SLOW); c.mo += Math.floor(rounds(c, S.c.indexOf(c), t)) * THREE_OF[S.c.indexOf(c)].lap; c.mn = 0; } }
    const g = S.g; if (g.air && t - g.on < 3) return;   /* (one ball at a time; one whose page is gone is forgotten) */ const w = String(m.name || '').trim().slice(0, 14); if (w && !g.by.includes(w) && g.by.length < 3) g.by.push(w); g.shots++; g.on = t; g.air = id;
  } else if (m.k === 'hit') {
    const g = S.g; if (!live(S) || g.air !== id) return; g.air = null; g.on = t; const i = m.i | 0, c = S.c[i], sp = () => { const q = quick(S); for (const e of S.c) pace(S, e, t, q); }; g.hit = { t, i: c ? i : -1, r: String(m.r).slice(0, 5), x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1), o: clamp(+m.o || 0, 0, 1), id };
    if (m.r === 'in' && c) { c.n++; g.balls++; c.gulp = t; if (c.n >= limitOf(S.seed, i, c.b)) { c.lost = worth(c.n - 1); c.n = 0; c.b++; c.pop = t; } sp(); anew(c, i, t, c.pop === t ? 1.1 : 0.5); }
    else if (m.r === 'nose' && c) { c.nose = t; anew(c, i, t, 0.8); c.got = worth(c.n); if (c.n) { g.v += c.got; c.n = 0; c.b++; } }                       // (a nose with nothing over it: only a nose)
    else { if (g.balls || g.shots > GAME.TRY) g.miss++; if (m.r === 'face' && c) { pace(S, c, t, c.sp); c.ang = t + GAME.ANGRY; c.hurt = t; } if (g.miss >= GAME.MISSES) over(S, t); }
  } else if (m.k === 'over') { if (live(S) && t - S.g.on > GAME.LEAVE - 1) over(S, t); }
  else if (m.k === 'off') { if (S.g && S.g.air === id) S.g.air = null; }
}

// ---- HIS HAND: basketball's own push (his usual one is learned once for both), read for a ball that goes where he looks
export const AFTER = 0.04;                                                                                 // s his hand still counts after the button came up: a finger that is a little early costs nothing
export class Flick extends Push {
  up(t) { this.off = t; } get going() { return this.off != null; }                                        // (he let go; `done` gives the throw as soon as the hand is through)
  reset() { super.reset(); this.off = null; }
  done(t) { if (this.off == null || t < this.off + AFTER) return null; return this.let(this.off + AFTER); }
  let(t) { const o = super.let(t); if (o.f < 1) return { f: 0, a: 0, v: o.v }; return { f: clamp(FEEL.FAR * (o.v / this.u) ** FEEL.HARD, 1.9, 6), a: clamp(-o.a / HOOPS.CROOKED * FEEL.CROOKED, -0.35, 0.35), v: o.v }; }
}

// ---- the board: six rows, one a name (as punch.js does it)
export const ROWS = 6; const FIRST = [['Karen', 124], ['Tony', 91], ['Chad', 66], ['Tiny', 43], ['Gary', 21], ['Kevin', 6]];
export const put = (S, q) => (q ? putIn(S, { name: q.name, v: Math.min(999, +q.v || 0) }) : 0);
export const keep = (S) => { const top = S.top.filter((r) => !r.bot).map(({ name, v }) => ({ name, v })); return top.length ? { top } : null; };
export const copy = (S) => ({ ...S, c: S.c.map((c) => ({ ...c })), g: S.g && { ...S.g, by: S.g.by.slice() }, top: S.top.slice() });

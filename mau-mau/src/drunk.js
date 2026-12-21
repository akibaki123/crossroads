// Getting drunk and getting high: every number in one place, and the pure sums the engine and the screens share (the drunk-high round,
// 21 Dec; his 19:15-20:03, quoted in media/review/THINGS-LOG.md "The drunk-high round"). Pure: no DOM, no clock of its own; runs in Node.
//
// THE DRINK: one pool C per person, in glasses (a glass is one poured glass, DRINK.FULL of a brimful one): everything he has swallowed and not
// yet burned off. It drains whenever nothing is going down (DRAIN_LO a second under HI_FROM, DRAIN_HI from there up). The stages and OUT / DEAD read C; his
// screen (and his body on the others' screens) shows `show`, which comes late: a swallow is felt over ABSORB s (linear: half in the first half),
// except that up to NOW glasses are felt at once ("first glass should just touch you like you know you drank something"). So a chug is decided
// at once and felt late: "the worst lands after he stops".
// THE WEED: one pool of hits, his own screen only (a toke lands: one hit), draining a hit every DRAIN s, capped at MAX.
// BOTH: the weed pool at WILD_HITS or more and his drunk stage Warm or more: the wild layer (src/view/tipsy.js), off only after WILD_OFF s below.

// the drink: glasses and seconds (his to tune)
export const SOUSE = {
  DRAIN_LO: 1 / 30,     // a glass every 30 s burns off while the pool is under HI_FROM ...
  DRAIN_HI: 1 / 60,     // ... and a glass a minute from there up
  HI_FROM: 2,
  ABSORB: 20,           // a swallow is felt over this many seconds (half of it in the first half)
  NOW: 1,               // but up to this much is felt at once (the touch: "you know you drank something")
  STAGES: [0.3, 1.5, 2.5, 3.5, 4.5],   // lower bounds of Touch, Warm, Loose, Drunk, Gone (on the level shown)
  GONE_TOP: 7.5,        // Gone gets worse up to here
  OUT: 8,               // the pool reaches this: the fuse (FUSE s: the tunnel closing, a heartbeat), then the black for OUT_FOR s
  DEAD: 10,             // ... and this before the fuse ends: DEAD (sits out the rest of the deal)
  FUSE: 5, OUT_FOR: 15,
  WAKE: 4,              // waking from OUT: the pool is set to this (Drunk), the rest dropped, the screen snaps to it
  AFTER_DEAD: 3,        // the next deal after DEAD starts him here (Loose)
  HANG: 90,             // the hangover after OUT or DEAD (s)
  BEER: 0.25,           // a second of beer at his mouth is this much of a glass
  BOT_CAP: 4,           // a bot's pool never passes this (below Gone); bots never chug past it
  COUGH_AT: 2,          // a chug from the bottle: once this much has gone down in it, a cough: the bottle drops from his lips ...
  COUGH_FOR: 1,         // ... for this long (sippers never get it)
  SKIP: 2,              // OUT or DEAD: the table plays his turn (draw one, pass), his pick, his grabs and his cut this long after they come to him
  DOSE_MERGE: 1,        // swallows this close together are one dose (fewer numbers in the snapshot)
};
export const DRUNK_STAGES = ['sober', 'touch', 'warm', 'loose', 'drunk', 'gone'];
// the weed: hits and seconds
export const WEED = {
  DRAIN: 75,            // a hit wears off every 75 s
  MAX: 8,               // the pool's cap (6+ is Melted)
  LAND: 3,              // a hit is felt over this many seconds after the toke
  STAGES: [0.5, 1.5, 3.5, 5.5],   // lower bounds of Touch (1), Warm (2-3), Floaty (4-5), Melted (6+) on the pool
  WILD_HITS: 3,         // his "hit 3 in last 75 sec"
  WILD_DRUNK: 2,        // and the drunk stage at Warm (2) or more
  WILD_OFF: 5,          // the wild layer goes off only after this long below
};
export const WEED_STAGES = ['none', 'touch', 'warm', 'floaty', 'melted'];

// the pool after dt seconds with nothing coming in
export function drainOver(c, dt) {
  if (!(dt > 0) || !(c > 0)) return Math.max(0, c || 0);
  const S = SOUSE;
  if (c > S.HI_FROM) { const t = (c - S.HI_FROM) / S.DRAIN_HI; if (dt <= t) return c - dt * S.DRAIN_HI; c = S.HI_FROM; dt -= t; }
  return Math.max(0, c - dt * S.DRAIN_LO);
}
// the pool after dt seconds of swallowing at r glasses a second (nothing burns off while it is going down: what is at his mouth has not
// reached him yet; so chugging 4 is 4 when he stops, as he counted it)
export function flowOver(c, r, dt) { c = Math.max(0, c || 0); return r > 0 ? c + r * Math.max(0, dt) : drainOver(c, dt); }
// how long until swallowing at r takes the pool from c to x (Infinity: never)
export function timeTo(c, r, x) { c = Math.max(0, c || 0); return c >= x ? 0 : r > 0 ? (x - c) / r : Infinity; }
// a person's drink record (the engine's S.dk; the snapshot carries it): { c, at, d: [[amount, time], ...], r, from, left }
//   c at `at`; d the doses still being felt; r > 0: he is swallowing now at r a second from `from` (host time), at most `left` more
// what it is at time t: { c, e, show } (c the pool, e what has been felt of it, show what his screen and body show)
export function poolAt(rec, t) {
  if (!rec) return { c: 0, e: 0, show: 0 };
  let c = rec.c || 0, at = rec.at ?? t, U = 0;
  const A = SOUSE.ABSORB, unfelt = (a, t0) => a * Math.max(0, Math.min(1, 1 - (t - t0) / A));
  for (const [a, t0] of rec.d || []) U += unfelt(a, t0);
  if (rec.r > 0 && t > at) {
    const s = Math.max(at, rec.from ?? at); c = drainOver(c, s - at);
    if (t > s) { const tau = Math.min(t - s, rec.left != null ? Math.max(0, rec.left) / rec.r : Infinity); c = flowOver(c, rec.r, tau); c = drainOver(c, t - s - tau); U += unfelt(rec.r * tau, s + tau / 2); }
  } else c = drainOver(c, t - at);
  const e = Math.max(0, c - U);
  return { c, e, show: Math.max(e, Math.min(c, SOUSE.NOW)) };
}
// the drunk stage of a level: 0 sober, 1 Touch, 2 Warm, 3 Loose, 4 Drunk, 5 Gone
export function drunkStage(x) { let k = 0; SOUSE.STAGES.forEach((b, i) => { if (x >= b) k = i + 1; }); return k; }
// how deep into Gone (0 at its start, 1 at GONE_TOP)
export const goneDepth = (x) => Math.max(0, Math.min(1, (x - SOUSE.STAGES[4]) / (SOUSE.GONE_TOP - SOUSE.STAGES[4])));
// the weed stage of a pool of hits: 0 none, 1 Touch, 2 Warm, 3 Floaty, 4 Melted
export function weedStage(h) { let k = 0; WEED.STAGES.forEach((b, i) => { if (h >= b) k = i + 1; }); return k; }
// the weed pool: hits [[time], ...] taken; what is felt at t (each lands over LAND s; the pool drains a hit every DRAIN s, never above MAX)
export class WeedPool {
  constructor() { this.h = 0; this.landing = []; this.t = 0; }
  hit(t) { this.landing.push(t); }
  reset() { this.h = 0; this.landing = []; }
  update(t, dt) {
    this.t = t; this.h = Math.max(0, this.h - dt / WEED.DRAIN);
    for (let i = this.landing.length - 1; i >= 0; i--) { const t0 = this.landing[i], k0 = Math.max(0, Math.min(1, (t - dt - t0) / WEED.LAND)), k1 = Math.max(0, Math.min(1, (t - t0) / WEED.LAND)); this.h += k1 - k0; if (k1 >= 1) this.landing.splice(i, 1); }
    this.h = Math.min(WEED.MAX, this.h); return this.h;
  }
}
// the wild layer's switch: on at WILD_HITS hits with the drunk stage at WILD_DRUNK or more; off only after WILD_OFF s below
export class WildSwitch {
  constructor() { this.on = false; this.below = 0; }
  update(hits, drunkLv, dt) {
    const want = hits >= WEED.WILD_HITS - 1e-9 && drunkStage(drunkLv) >= WEED.WILD_DRUNK;
    if (want) { this.below = 0; if (!this.on) { this.on = true; return 'in'; } return null; }
    if (!this.on) return null;
    this.below += dt; if (this.below >= WEED.WILD_OFF) { this.on = false; this.below = 0; return 'out'; }
    return null;
  }
}
// the ?tipsy=<glasses>,<hits> test switch: [glasses, hits] or null
export function parseTipsy(s) {
  if (s == null || s === '') return null;
  const [a, b] = String(s).split(',').map(Number);
  return [Number.isFinite(a) ? Math.max(0, Math.min(SOUSE.DEAD + 1, a)) : 0, Number.isFinite(b) ? Math.max(0, Math.min(WEED.MAX, b)) : 0];
}

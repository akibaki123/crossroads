// The drink in the house: what everybody has in him, as one small state (state.house) that every screen keeps the same way as a room's: a pure rule, plain JSON,
// a newcomer gets it as it is. The sums and the stages are Mau Mau's own (mau-mau/src/drunk.js: a glass, the pool, what is felt late, OUT at 8); here are only the
// house's own words: a sip from a bottle in the hand, pissing it out, falling where he stands, and a game that takes it all away.
import { SOUSE, poolAt, drunkStage } from '../../mau-mau/src/drunk.js';
export { SOUSE, drunkStage };
export const DRINKS = {   // sips in a bottle, glasses a sip
  beer: { id: 1, sips: 5, a: SOUSE.BEER, look: ['bottleA', 'bottleB'] },          // a beer: 1.25 glasses
  rakija: { id: 2, sips: 6, a: 0.5, look: ['rakija'] },                          // a bottle of rakija: 3
  joint: { id: 3, sips: 5, a: 0, look: ['joint'] },                             // five drags; what they do is his own screen's (Mau Mau's weed pool, dizzy.js), the others see the cloud
};
export const HOUSE = { DOWN: 6.5, SIP: 0.85, TOKE: 2.1, PUDDLE: 60, SICK: 28, EMPTIES: 14, PEOPLE: 12 };   // s on the floor at OUT; s between two sips, two drags; s a puddle takes to dry; s at Gone until it comes up where he stands; how many empties stand about
const fin = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
export const house = {
  start: () => ({ drink: {}, empties: [], puddles: [] }),
  // use: always 'house/drink'. m: { k: 'sip', w } · { k: 'pee', s } he pisses it out over s seconds · { k: 'stop' } he broke off · { k: 'sober' } · { k: 'sick', x, y, z } it came up where he stood: one stage down · { k: 'toke' } nothing to keep · { k: 'set', w, x, y, z, a } an empty put down
  rule(S, m, id, t) {
    let r = settle(S.drink[id], t); const D = DRINKS[m.w];
    if (m.k === 'sip' && D && D.a && !(r && r.out)) {
      const c = r ? poolAt(r, t).c : 0, d = (r ? r.d : []).filter((q) => t - q[1] < SOUSE.ABSORB); const L = d[d.length - 1]; if (L && t - L[1] < SOUSE.DOSE_MERGE) L[0] = +(L[0] + D.a).toFixed(3); else d.push([D.a, +t.toFixed(2)]);
      r = { c: +(c + D.a).toFixed(3), at: +t.toFixed(2), d }; if (r.c >= SOUSE.OUT) r.out = +(t + SOUSE.FUSE).toFixed(2);
    } else if (m.k === 'pee' && r && !r.out) { const P = poolAt(r, t); r = { c: P.c, at: t, d: [], p: [+t.toFixed(2), Math.max(1, Math.min(60, fin(m.s, 10))), +P.c.toFixed(3), +P.show.toFixed(3)] }; }
    else if (m.k === 'sober') r = null;
    else if (m.k === 'sick' && r && !r.out) { r = { c: Math.min(poolAt(r, t).c, 4), at: t, d: [] }; S.puddles = [...S.puddles.filter((q) => t - q[3] < HOUSE.PUDDLE), [+fin(m.x).toFixed(2), +fin(m.y).toFixed(2), +fin(m.z).toFixed(2), +t.toFixed(1)]].slice(-4); }
    else if (m.k === 'set' && D) S.empties = [...S.empties, [D.id, +fin(m.x).toFixed(2), +fin(m.y).toFixed(2), +fin(m.z).toFixed(2), +fin(m.a).toFixed(1)]].slice(-HOUSE.EMPTIES);
    if (r) S.drink[id] = r; else delete S.drink[id];
    for (const k in S.drink) if (k !== id && !level(S.drink[k], t).c) delete S.drink[k];
    const ks = Object.keys(S.drink); if (ks.length > HOUSE.PEOPLE) delete S.drink[ks[0]];
  },
  gone(S, id) { delete S.drink[id]; },
};
// the record as Mau Mau's sums know it: the pissing so far and a finished blackout written into it
function settle(r, t) {
  if (!r) return null; if (r.out && t >= r.out + HOUSE.DOWN) { const at = r.out + HOUSE.DOWN; r = { c: SOUSE.WAKE, at, d: [] }; }
  if (r.p) { const v = level(r, t); r = v.c > 0.02 ? { c: v.c, at: t, d: [] } : null; } return r;
}
// how it is with him at t: c what is in him, show what it does to him (0 .. 8), stage 0..5, fuse 0..1 (the last seconds before he goes down), down, since (s) he went down, woke (s ago, or -1)
export function level(r, t) {
  if (!r) return { c: 0, show: 0, stage: 0, fuse: 0, down: false, since: -1, woke: -1 };
  if (r.p) { const k = Math.max(0, 1 - (t - r.p[0]) / r.p[1]); return { c: r.p[2] * k, show: r.p[3] * k, stage: drunkStage(r.p[3] * k), fuse: 0, down: false, since: -1, woke: -1 }; }
  if (r.out) { const s = t - r.out; if (s >= HOUSE.DOWN) { const P = poolAt({ c: SOUSE.WAKE, at: r.out + HOUSE.DOWN, d: [] }, t); return { c: P.c, show: P.show, stage: drunkStage(P.show), fuse: 0, down: false, since: -1, woke: s - HOUSE.DOWN }; }
    const P = poolAt(r, Math.min(t, r.out)); return { c: P.c, show: Math.max(P.show, SOUSE.GONE_TOP * Math.max(0, 1 + s / SOUSE.FUSE)), stage: 5, fuse: Math.max(0, Math.min(1, 1 + s / SOUSE.FUSE)), down: s >= 0, since: s, woke: -1 }; }
  const P = poolAt(r, t); return { c: P.c, show: P.show, stage: drunkStage(P.show), fuse: 0, down: false, since: -1, woke: -1 };
}
// what it does to a walk at a level x, at time T: a pull of the heading (rad/s) and to a side (-1..1 of his strafe). Under Loose nothing; never so much that he can't get where he wants
const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function stagger(x, T, o = {}) { const a = 0.1 * sm(1.6, 2.6, x) + 0.16 * sm(3, 4.2, x) + 0.2 * sm(4.4, 7, x), s = 0.14 * sm(2.2, 3.2, x) + 0.2 * sm(3.3, 4.4, x) + 0.16 * sm(4.5, 7, x); o.turn = a * (Math.sin(T * 0.71) + 0.6 * Math.sin(T * 1.37 + 2)); o.side = s * (Math.sin(T * 0.53 + 1) + 0.5 * Math.sin(T * 1.13)); return o; }
// what is in his hand as one small number for the line (door.pose `hold`): the kind, at his mouth or not, how full, which look
export const packHold = (h) => (h ? DRINKS[h.kind].id | (h.up ? 4 : 0) | (Math.round(15 * h.left / DRINKS[h.kind].sips) << 3) | (h.v ? 128 : 0) : 0);
export const unpackHold = (n) => { const k = n & 3, kind = k === 1 ? 'beer' : k === 2 ? 'rakija' : k === 3 ? 'joint' : null; return kind ? { kind, up: !!(n & 4), full: ((n >> 3) & 15) / 15, v: n & 128 ? 1 : 0 } : null; };

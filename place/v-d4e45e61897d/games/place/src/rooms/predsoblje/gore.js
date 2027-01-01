// THE BOOKCASE THAT IS A DOOR (predsoblje.gore, up to the cosy room). Shut it is an old bookcase in the corner; one book in it gives (use `knjiga`), and it swings out into the room on the clock's side.
// Here only what it does, pure (test/house-gore.mjs); its look is shelf.js. One small state for everybody: { on, t, a, n, by }: opening (1) or shutting (0) since t, from how far (a), which time it is (n).
// How far it stands open is a sum of that and the shared clock, so all of them see it move together, and who comes later sees it as it is.
import { out, turn } from '../../plan.js';
import { spot } from '../../kit/frame.js';
const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), S = (k) => k * k * (3 - 2 * k);
// WHERE IT STANDS: behind any door that says `shelf` (the lobby's `gore`; with ?klub the hall's `later`), 0.85 wide, `leaf: false`, `thick: true`. Everything here is in the case's own metres, which are the lobby's: that door's middle is at MID.
// frameAt: those metres in a room's (kit/frame.js); caseIn: the house's { r: the room, d: its door, F: the case's metres as a room to hand to out(), into(), posts() }.
// shelf: { red: the book a loud red and nothing else on the case red, back: where whoever pulled the book is led, floor: [x0, z0, x1, z1] how far its light may lie on the floor (else the lobby's corner) }
export const MID = [3.95, 2.75], frameAt = (d) => { const ry = { s: 0, e: PI / 2, n: PI, w: -PI / 2 }[d.face], p = spot({ x: 0, z: 0, ry }, ...MID); return { x: d.at[0] - p[0], z: d.at[1] - p[1], ry }; };
export function caseIn(H) { for (const r of H.rooms.values()) for (const n in r.doors) { const d = r.doors[n]; if (!d.shelf) continue; const q = ((Math.round(d.yaw / (PI / 2)) % 4) + 4) % 4, p = turn({ q }, ...MID); return { r, d, F: { id: r.id, x: d.x - p[0], y: r.y, z: d.z - p[1], q, yaw: q * PI / 2 } }; } return null; }
// the case: its hinge (its own metres), how wide, high, deep; how far it opens (radians)
export const CASE = { x: 3.5, z: 2.746, w: 0.885, h: 2.14, d: 0.24, turn: 88 * PI / 180 }, BOOK = { x: 0.285, y: 1.147, w: 0.044, h: 0.236, tip: 0.72 };
// s: from the hand on the book till it tips (DRAW), the wall clacks and the case moves; from inside nothing of that; how long it takes, how long it stays when the last one has gone; the shortest it is open, and how long it waits for the first one to go in; a cat's width
export const GATE = { DRAW: 0.3, CLACK: 0.82, LEAD: 1.1, IN: 0.1, OPEN: 2.6, OUT: 1.7, SHUT: 2.1, HOLD: 3.5, LEAST: 4, LOOK: 11, CAT: 0.38, PASS: 0.55 };
const lead = (by) => (by === 'k' ? GATE.LEAD : GATE.IN);
// heavy at first, then easy
const heavy = (k) => { k = clamp(k, 0, 1); return S(k ** 1.55); };
export const openAt = (G, now) => { const u = now - G.t; if (G.on) return G.a + (1 - G.a) * heavy((u - lead(G.by)) / (G.by === 'k' ? GATE.OPEN : GATE.OUT)); return G.a * (1 - S(clamp(u / GATE.SHUT, 0, 1))); };
// the book under the hand: 0 in its place, 1 tipped out
export const bookAt = (G, now) => { const u = now - G.t; return G.by !== 'k' || !G.on ? 0 : u < 1.2 ? S(clamp((u - GATE.DRAW) / 0.42, 0, 1)) : 1 - S(clamp((u - 2.0) / 0.9, 0, 1)); };
// where the fingers are on it, u s after he reached for it: the head of its back, going with it as it tips (the house's metres). r: the first room
export const fingers = (r, u) => { const a = BOOK.tip * S(clamp((u - GATE.DRAW) / 0.42, 0, 1)), y = BOOK.h * Math.cos(a) + 0.03 * Math.sin(a), z = CASE.z - CASE.d + 0.03 - BOOK.h * Math.sin(a) + 0.03 * Math.cos(a), p = out(r, CASE.x + BOOK.x + BOOK.w / 2, z); return { x: p[0], y: r.y + BOOK.y + y, z: p[1] }; };
// Whoever pulls it is taken along, softly: up to the book if he stands too far for his arm, and as the case begins to move a long step back and toward the coats, so that the gap opens before his eyes.
// Where he should be u s after (the room's own metres), from where he stood; and what his look rests on (his mouse still turns it)
export const led = (x, z, u, to = [3.84, 1.12]) => { const bx = CASE.x + BOOK.x, bz = CASE.z - CASE.d, d = Math.hypot(x - bx, z - bz) || 1, k = Math.min(1, 0.7 / d), X = bx + (x - bx) * k, Z = bz + (z - bz) * k, a = S(clamp(u / 0.32, 0, 1)), b = S(clamp((u - GATE.LEAD + 0.12) / 1.45, 0, 1)), P = [x + (X - x) * a, z + (Z - z) * a]; return { x: P[0] + (to[0] - P[0]) * b, z: P[1] + (to[1] - P[1]) * b, look: [bx + 0.16 * b, 1.27 + 0.33 * b, bz], done: u > GATE.LEAD + 1.35 }; };
export const gate = {
  start: () => ({ on: 0, t: -99, a: 0, n: 0, by: '' }),
  // tap: a hand on the book; in: somebody inside walks up to it; hold: it is shutting and somebody is in its way; shut: nobody has been near for a while. n: which opening is meant (several pages say the same thing)
  rule(G, m, t) {
    const k = m && m.k, go = (on, by) => { G.a = Math.round(openAt(G, t) * 1000) / 1000; G.on = on; G.t = t; G.n++; G.by = by; };
    if (!G.on && (k === 'tap' || k === 'in')) go(1, k === 'tap' ? 'k' : 'in'); else if (!G.on && k === 'hold' && m.n === G.n && openAt(G, t) > 0.02) go(1, 'hold'); else if (G.on && k === 'shut' && m.n === G.n && t - G.t >= GATE.LEAST - 0.5) go(0, '');
  },
};
// where one is in its way (the room's own metres): where it swings, the doorway, the steps behind it
export const inWay = (x, z) => (x > 3.5 && x < 4.4 && z >= 2.7 && z < 4.0) || (x > 3.38 && z < 2.76 && Math.hypot(x - CASE.x, z - CASE.z) < CASE.w + 0.3);
const within = (x, z) => x > 3.5 && x < 4.4 && z > 2.7 && z < 4.0;   // (in the doorway or on the steps: he went through)
export const inside = (x, z) => x > 3.5 && x < 4.4 && z > 2.9 && z < 3.95;
// the case as something one can't walk through: five posts along it, at `open`
export const posts = (r, open, L = []) => { const a = open * CASE.turn, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 5; i++) { const x = 0.125 + i * (CASE.w - 0.25) / 4, z = -0.12, p = out(r, CASE.x + x * c + z * s, CASE.z - x * s + z * c); L[i] = [p[0], p[1], 0.122, r.y + CASE.h]; } return L; };
// when the cat goes through, and how wide she has it: 0..CAT. way: charm/cat-way.js wayOf()
export function catGap(way, r) { if (!way) return () => 0; const W = [], P = { x: CASE.x + 0.55, z: CASE.z }, p = out(r, P.x, P.z); let a = null; for (let t = 0; t < way.P; t += 0.05) { const o = way.at(t), near = Math.hypot(o.x - p[0], o.z - p[1]) < 0.72 && o.go; if (near && a == null) a = t; if (!near && a != null) { W.push([a, t]); a = null; } }
  return (now) => { const u = ((now % way.P) + way.P) % way.P; for (const [a, b] of W) if (u > a - 0.7 && u < b + 0.5) return GATE.CAT * Math.min(S(clamp((u - a + 0.7) / 0.9, 0, 1)), S(clamp((b + 0.5 - u) / 0.7, 0, 1))); return 0; }; }
// What one page does about it, every frame: how far it is open now (house.js asks `open`), what stands in the way, and its own word to everybody when it should open from inside, wait or shut.
export class Gate {
  constructor({ H, state, act, me, people, sound }) { const at = caseIn(H); this.r = at && at.F; this.d = at && at.d; this.room = at && at.r; this.there = !!(this.d && this.d.to); Object.assign(this, { state, act, me, people, sound }); this.open = 0; this.ms = []; this.rooms = []; this.empty = 0; this.said = 0; this.n = null; this.gap = () => 0; if (this.there) { this.d.D = this; this.room.swing = posts(this.r, 0); } }
  spot() { return this.d ? [this.d.x, this.d.z] : [0, 0]; }
  // now: everybody's clock; mine: where I am, others: everybody else
  step(dt, now, mine, others) {
    if (!this.there) return; const G = this.state(), r = this.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw), own = (p) => { const dx = p.x - r.x, dz = p.z - r.z; return [dx * c - dz * s, dx * s + dz * c]; };
    if (this.n !== G.n) { this.went = G.by !== 'k'; const first = this.n == null; this.n = G.n; if (!first && now - G.t < 1.5) this.sound(G); } const o = openAt(G, now), cat = this.gap(now); this.open = Math.max(o, cat); this.book = bookAt(G, now); posts(r, this.open, this.room.swing); this.said -= dt;
    let way = false; for (const p of others) { const [x, z] = own(p); if (inWay(x, z)) way = true; if (within(x, z)) this.went = true; } const m = mine && own(mine); if (m && inWay(...m)) way = true; if (m && within(...m)) this.went = true;
    const say = (k) => { if (this.said > 0) return; this.said = 0.6; this.act({ k, n: G.n }); }; this.empty = way ? 0 : this.empty + dt;
    if (!G.on) { if (m && inside(...m)) say('in'); else if (way && o > 0.03) say('hold'); }
    else if (now - G.t > (this.went ? GATE.LEAST : GATE.LOOK) && this.empty > GATE.HOLD) { const L = [...this.people()].sort(), i = L.indexOf(this.me()); if (this.empty > GATE.HOLD + 0.8 * Math.max(0, i)) say('shut'); }   // (the first on the list says it; should his page sleep, the next)
    if (this.view) this.view(dt);
  }
}

// HIS OWN CHIPS AT THE POKER TABLE, every one a thing by itself: they stand in stacks, one colour each; one is lifted off, carried, dropped, flicked over the cloth, stacks are run into and fall, all of it real (Rapier, once it has come). What lies past the
// line he is about to bet, everything else is behind: sums, nothing more. The keeper alone knows whose money is what (rules.js); here chips only lie about, and however they lie they are worth what he has: worth(n), give(n), add(L).
// Places are in his chair's own frame: x to his right, y up from the cloth, z towards him (tricks.js); a chip's place is its middle. look.js holds it instead of a Pile (n, L, add, drop, x, z as there).
//   n all of it   home what is behind the line   out what is past it   shift(n) so much past the line (the wheel, the keys)   back() the last ones he sent come back   change() enough small ones again   tidy() all that lies about goes back to the stacks
//   pick(ray) -> { c, col } | null   lift(hit)   aim(ray) the hand goes there   more(d) one chip more, fewer in the hand   letGo(may) -> { k: 'click' | 'toss' | 'down', ... }   trick(name, hit)   pack() what the others are told (theirs.js)
import { Quaternion, Vector3 } from 'three';
import { WORTH, CHIP } from '../cards-kit/cards.js';
import { at, yawOf, layOf, A, R, CZ, D, TOP } from './seats.js';
import { take } from './piles.js';
import { TRICKS } from './tricks.js';
export const BIG = 1.3, RR = CHIP.r * BIG, H = CHIP.h * BIG, LINE = 0.33;     // his own are drawn larger, as his cards are; the line on the cloth, m in from the rim
const S = 10, STEP = 1 / 120, MOST = 20, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u), Y = new Vector3(0, 1, 0), V = new Vector3(), Q = new Quaternion(), rnd = (k) => (Math.random() - 0.5) * 2 * k;
const ROUND = [1, 2, 5, 6];
// a man's stack to play with: tens and fifties enough, then hundreds
export function deal(n) { let m = Math.floor(n / 10); const d = Math.min(m, m % 5 + (m >= 20 ? 10 : m >= 12 ? 5 : 0)); m = (m - d) / 5; if (m < 0 || m % 1) return [0, 0, 0, Math.floor(n / 10)]; const c = Math.min(m, m % 2 + (m >= 12 ? 8 : m >= 6 ? 4 : 0)); m = (m - c) / 2; const b = Math.min(m, m % 5 + (m >= 10 ? 10 : m >= 5 ? 5 : 0)); return [(m - b) / 5, b, c, d]; }
export const inset = (s, x, z) => { const [X, Z] = at(s, -z, x); return Math.abs(X) < A ? R - Math.abs(Z - CZ) : R - Math.hypot(Math.abs(X) - A, Z - CZ); };
// where his stacks stand, and where what he sends before the line does: [to his right, forward], m. Chair 0 has the thrown cards at its right hand: a little closer
const SLOTS = []; export const slotsOf = (s) => SLOTS[s] || (SLOTS[s] = { home: [0, 1, 2, 3, -5.9, -6.9].map((k) => 0.17 - (s ? 0 : 0.02) + k * (s ? 0.08 : 0.077)).map((u) => [u, 0.15 + (s ? 0.6 : 0.25) * u * u]), in: s === 7 ? [[0.12, 0.4], [0.2, 0.435], [0.28, 0.5], [0.3, 0.582]] : ROUND.includes(s) ? [0, 0.082, 0.164, 0.246].map((u) => [u, 0.5]) : [0.13, 0.212, 0.294, 0.376].map((u) => { let d = 0.3; while (d < 0.55 && inset(s, u, -d) < 0.39) d += 0.005; return [u, d]; }) });
// from a place on the table (its own frame) to his
export const toSeat = (s, X, Z) => { const [a, b] = at(s, 0), y = yawOf(s), c = Math.cos(y), k = Math.sin(y); return [(X - a) * c - (Z - b) * k, (X - a) * k + (Z - b) * c]; };
let ids = 0, RAP = null, RAPQ = null;
const rapier = () => RAPQ || (RAPQ = (async () => { const name = 'rapier', m = await import(name), r = m.default || m; await r.init(); RAP = r; })().catch((e) => console.warn('[poker] no physics', e)));
export class Rack {
  constructor({ chips, s, n = 0, hear = () => {} }) {
    Object.assign(this, { chips, s, hear, C: [], own: true, gone: false, held: null, act: null, log: [], T: 0, acc: 0, moved: 0, yaw: yawOf(s), front: 0.6 }); (chips.piles = chips.piles || new Set()).add(this); const P = slotsOf(s); this.cols = [];
    P.home.forEach(([u, d], i) => this.cols.push({ zone: 'home', v: i > 3 ? 0 : i, x: u, z: -d, L: [], over: i > 3 })); P.in.forEach(([u, d], i) => this.cols.push({ zone: 'in', v: i, x: u, z: -d, L: [] })); const [cx, cz] = layOf(s).c; this.board = -toSeat(s, cx, cz)[1] - 0.137; this.front = Math.max(0.6, this.board); rapier(); this.worth(n);
  }
  get n() { return this.C.reduce((a, c) => a + WORTH[c.v], 0); } get out() { return this.C.reduce((a, c) => a + (this.isOut(c) ? WORTH[c.v] : 0), 0); } get home() { return this.n - this.out; } get L() { return this.counts(() => true); } get high() { return Math.max(0, ...this.cols.filter((q) => q.zone === 'home').map((q) => q.L.length)) * H; } get x() { return 0; } get z() { return 0; }
  set x(v) { void v; } set z(v) { void v; }
  counts(f) { const L = [0, 0, 0, 0]; for (const c of this.C) if (f(c)) L[c.v]++; return L; }
  isOut(c) { return c.st === 'hand' ? false : c.st === 'act' ? !!this.act.out : c.col ? c.col.zone === 'in' : inset(this.s, c.x, c.z) > LINE; }
  // ---- chips come and go
  make(v, x, y, z) { const c = { id: ++ids % 9000, v, x, y, z, q: new Quaternion().setFromAxisAngle(Y, rnd(3)), st: 'loose', col: null, b: null, j: [rnd(0.0012), rnd(0.0012)] }; c.i = this.chips.make(WORTH[v], { q: c.q, k: BIG }); this.C.push(c); return c; }
  lose(c) { this.unbody(c); if (c.col) { c.col.L.splice(c.col.L.indexOf(c), 1); c.col = null; } this.chips.drop(c.i); this.C.splice(this.C.indexOf(c), 1); }
  column(v, zone) { const L = this.cols.filter((q) => q.v === v && q.zone === zone); return L.find((q) => q.L.length < MOST) || L[L.length - 1]; }
  // it goes to a stack of its colour by itself, in a small arc
  send(c, zone = 'home', wait = 0, secs = 0.26) { if (c.st === 'hand') this.unhand(c); this.unbody(c); const col = this.column(c.v, zone); if (c.col === col) return; if (c.col) c.col.L.splice(c.col.L.indexOf(c), 1); c.col = col; col.L.push(c); c.st = 'fly'; c.f = { x: c.x, y: c.y, z: c.z, q: c.q.clone(), t: -wait, T: secs }; this.stir(); }
  unhand(c) { const h = this.held; if (!h) return; h.L = h.L.filter((q) => q !== c); if (!h.L.length) this.held = null; }
  worth(n) { const d = n - this.n; if (!d) return; if (d > 0 && this.C.length) { this.add(deal(d)); return; } this.held = this.act = null; for (const c of this.C.slice()) this.lose(c); this.log.length = 0; this.stock(deal(n)); }
  stock(L) { L.forEach((k, v) => { for (; k > 0; k--) { const q = this.column(v, 'home'), c = this.make(v, q.x, (q.L.length + 0.5) * H, q.z); c.st = 'col'; c.col = q; q.L.push(c); } }); this.stir(); }
  add(L, from = null) { this.tidy(); let i = 0; L.forEach((k, v) => { for (; k > 0; k--) { const [x, z] = from || [0.29, -0.2], c = this.make(v, x + rnd(0.02), 0.01 + (i % 12) * H, z + rnd(0.02)); this.send(c, 'home', Math.min(0.3, i++ * 0.012), 0.24); } }); return this; }
  take(n) { const L = [0, 0, 0, 0]; for (const c of this.give(n)) L[c.v]++; return L; }
  set() { return this; } place() {}
  drop() { this.held = this.act = null; for (const c of this.C.slice()) this.lose(c); if (this.w) { this.w.free(); this.w = null; } this.gone = true; this.chips.piles.delete(this); }
  // ---- sums. Exactly n worth of chips go from one side of the line to the other; when there is no other way a big one is changed for small ones
  pass(n, from, secs) {
    if (this.act) this.stop(); const out = from === 'in', side = (c) => this.isOut(c) === out, have = this.counts(side), rest = have.slice(), go = take(rest, n), L = [];
    have.forEach((k, v) => { let d = go[v] + rest[v] - k; for (; d < 0; d++) this.lose(this.C.filter((c) => c.v === v && side(c)).sort((a, b) => (a.st === 'hand') - (b.st === 'hand'))[0]); for (; d > 0; d--) { const q = this.column(v, from), c = this.make(v, q.x, (q.L.length + 0.5) * H, q.z); c.st = 'col'; c.col = q; q.L.push(c); } });
    const rank = (c) => (c.st === 'hand' ? 1e6 : c.col ? 1000 - c.col.L.indexOf(c) : 0);   // (what lies about goes first, then from the top of the stacks, last what he holds)
    go.forEach((k, v) => { this.C.filter((c) => c.v === v && side(c)).sort((a, b) => rank(a) - rank(b)).slice(0, k).forEach((c) => L.push(c)); }); L.forEach((c, i) => this.send(c, out ? 'home' : 'in', Math.min(0.2, i * 0.015), secs)); return L;
  }
  shift(n) { const d = clamp(n, 0, this.n) - this.out; if (!d) return false; const L = this.pass(Math.abs(d), d > 0 ? 'home' : 'in'); if (d > 0) this.log = [...this.log.filter((g) => !g.wheel), Object.assign([...this.log.filter((g) => g.wheel).flat(), ...L], { wheel: 1 })]; return true; }
  // exactly n of his are gone into the pot: where each of them lay
  give(n) { if (this.act) this.stop(); if (this.n < n) this.stock(deal(n - this.n)); if (this.out !== n) this.pass(Math.abs(n - this.out), n > this.out ? 'home' : 'in'); const L = this.C.filter((c) => this.isOut(c)), A0 = L.map((c) => ({ v: c.v, x: c.x, y: c.y, z: c.z, q: c.q.clone() })); for (const c of L) this.lose(c); this.log.length = 0; for (const c of this.C) if (c.col && c.col.zone === 'in') this.send(c); this.stir(); return A0; }
  back(hit) { let L = null; if (hit && hit.c && this.isOut(hit.c)) L = [hit.c]; while (!L && this.log.length) { const g = this.log.pop().filter((c) => this.C.includes(c) && c.st !== 'hand' && this.isOut(c)); if (g.length) L = g; } if (!L) { const o = this.C.filter((c) => this.isOut(c)); if (o.length) L = [o[o.length - 1]]; } if (!L) return false; L.forEach((c, i) => this.send(c, 'home', Math.min(0.2, i * 0.015))); return true; }
  allBack() { this.log.length = 0; this.C.filter((c) => this.isOut(c)).forEach((c, i) => this.send(c, 'home', Math.min(0.2, i * 0.015))); }
  tidy(f = () => true) { const L = this.C.filter((c) => c.st === 'loose' && !this.isOut(c) && f(c)); L.sort((a, b) => a.y - b.y).forEach((c, i) => this.send(c, 'home', Math.min(0.35, i * 0.03), 0.3)); return L.length; }
  change() { if (this.held || this.act || this.C.some((c) => c.st !== 'col' || c.col.zone !== 'home')) return; const L = this.L, n = this.n; if ((L[3] < 5 && n >= 200) || (L[2] < 2 && n >= 400) || this.C.length > 70) { for (const c of this.C.slice()) this.lose(c); this.stock(deal(n)); this.hear('poker_click'); } }
  // ---- his hand
  // ray: { o, d } in his frame -> the nearest of his chips
  pick(ray) {
    let best = null; const hit = (x, z, y0, y1, r, o) => { for (let k = 0; k <= 8; k++) { const y = y1 + (y0 - y1) * k / 8, t = (y - ray.o.y) / ray.d.y; if (t < 0) continue; if (Math.hypot(ray.o.x + ray.d.x * t - x, ray.o.z + ray.d.z * t - z) < r) { if (!best || t < best.t) best = { t, ...o }; return; } } };
    for (const col of this.cols) { const L = col.L.filter((c) => c.st === 'col'); if (L.length) hit(col.x, col.z, 0, L.length * H, RR * 1.12, { c: L[L.length - 1], col }); } for (const c of this.C) if (c.st === 'loose') hit(c.x, c.z, Math.max(0, c.y - H), c.y + H / 2, RR * 1.12, { c, col: null }); return best;
  }
  lift(o) { const c = o.c; if (this.act) return false; const col = c.col, was = this.isOut(c) ? 'in' : 'home'; if (col) { col.L.splice(col.L.indexOf(c), 1); c.col = null; } this.unbody(c); c.st = 'hand'; this.held = { L: [c], x: c.x, y: c.y, z: c.z, vx: 0, vz: 0, rx: 0, rz: 0, t: this.T, far: 0, was, v: c.v, tx: c.x, tz: c.z, off: null }; this.hear('poker_click'); this.stir(); return true; }
  aim(ray) { const h = this.held; if (!h) return; const t = (0.055 - ray.o.y) / ray.d.y; if (!(t > 0)) return; const x = ray.o.x + ray.d.x * t, z = ray.o.z + ray.d.z * t; if (!h.off) { h.off = [clamp(h.x - x, -0.04, 0.04), clamp(h.z - z, -0.06, 0.06)]; h.px = x; h.pz = z; } h.far = Math.max(h.far, Math.hypot(x - h.px, z - h.pz)); h.wx = x; h.wz = z; }
  more(d) { const h = this.held; if (!h) return false; if (d > 0) { if (h.L.length >= 10) return true; const c = this.C.filter((q) => q.v === h.v && q.st === 'col' && q.col.zone === h.was).sort((a, b) => b.col.L.indexOf(b) - a.col.L.indexOf(a))[0]; if (!c) return true; c.col.L.splice(c.col.L.indexOf(c), 1); c.col = null; c.st = 'hand'; h.L.push(c); } else if (h.L.length > 1) this.send(h.L[h.L.length - 1], h.was); this.hear('poker_click'); this.stir(); return true; }
  get speed() { const h = this.held; return h ? Math.hypot(h.rx, h.rz) : 0; }
  // let go. toss: (x, z, vx, vz) -> the chair he throws it to, or null (look.js knows who sits where, and when he may)
  letGo(toss = () => null) {
    const h = this.held; if (!h) return null; const quick = this.T - h.t < 0.3 && h.far < 0.018, L = h.L; if (quick && L.length === 1) { return { k: 'click', c: L[0], was: h.was }; }
    const to = this.speed > 1.25 ? toss(h.x, h.z, h.rx, h.rz) : null; if (to !== null && to !== undefined) { this.held = null; const A0 = L.map((c) => ({ v: c.v, x: c.x, y: c.y, z: c.z, q: c.q.clone() })); for (const c of L) this.lose(c); this.stir(); return { k: 'toss', to, L: A0 }; }
    this.held = null; const v = Math.hypot(h.vx, h.vz), k = v > 1.7 ? 1.7 / v : 1; for (const c of L) c.st = 'loose';
    if (v < 0.4) { const near = this.cols.filter((q) => q.v === h.v && (q.L.length || q.zone === 'home') && !(q.over && !q.L.length)).find((q) => Math.hypot(q.x - h.x, q.z - h.z) < RR * 1.05); if (near) { for (const c of L) { c.col = near; near.L.push(c); c.st = 'fly'; c.f = { x: c.x, y: c.y, z: c.z, q: c.q.clone(), t: 0, T: 0.12, low: 1 }; } this.stir(); return { k: 'down' }; } }
    for (const c of L) this.body(c, h.vx * k, v > 0.5 ? 0.25 : 0, h.vz * k, v); if (this.isOut(L[0])) this.log.push(L.slice()); this.stir(); return { k: 'down' };
  }
  // ---- tricks (tricks.js): in the hand, off a stack, or with one that lies there
  trick(name, o = {}) {
    if (this.act) return false; let L, x, z, y = 0, to = null, spot = null; const h = this.held;
    if (h) { L = h.L.slice(); x = h.x; z = h.z; y = h.y - H / 2; to = 'hand'; if (name === 'riffle' && L.length < 2) name = 'flip'; }
    else if (o.col) { const c = o.col.L.filter((q) => q.st === 'col'); if (name === 'riffle' && c.length < 2) name = 'flip'; const n = name === 'riffle' ? Math.min(8, c.length) : 1; L = c.slice(-n); x = o.col.x; z = o.col.z; to = o.col; if (name === 'riffle') { spot = this.room(o.col); } else y = (c.length - 1) * H; for (const q of L) { o.col.L.splice(o.col.L.indexOf(q), 1); q.col = null; } }
    else if (o.c) { L = [o.c]; x = o.c.x; z = o.c.z; spot = [clamp(x, -0.33, 0.42), clamp(z, -this.front + 0.06, -0.1)]; to = 'lie'; }
    if (!L || !L.length) return false; const out = this.isOut(L[0]); this.act = { name, L, x0: x, z0: z, x: spot ? spot[0] : x, z: spot ? spot[1] : z, y, t: 0, T: TRICKS[name].secs(L.length), to, out, n: L.length, from: L.map((c) => ({ x: c.x, y: c.y, z: c.z, q: c.q.clone() })), id: ++ids % 9000, said: 0 }; for (const c of L) { this.unbody(c); c.st = 'act'; } this.stir(); return true;
  }
  room(col) { return [clamp(col.x, 0.2, 0.36), col.zone === 'home' ? Math.min(-0.09, col.z + RR * 2 + 0.012) : col.z + RR * 2 + 0.012]; }   // (where a stack is riffled: just before it)
  stop() { const a = this.act; if (!a) return; this.act = null; for (const c of a.L) { if (a.to === 'hand' && this.held) c.st = 'hand'; else if (a.to && a.to.L) { c.st = 'fly'; c.col = a.to; a.to.L.push(c); c.f = { x: c.x, y: c.y, z: c.z, q: c.q.clone(), t: 0, T: 0.18 }; } else { c.st = 'loose'; this.body(c, 0, 0, 0, 0); } } this.stir(); }
  // ---- what is real. Ten times as large as life in Rapier, small things stand still better so
  world() {
    if (this.w || !RAP) return this.w; const w = this.w = new RAP.World({ x: 0, y: -9.81 * S, z: 0 }); w.timestep = STEP; const box = (x, y, z, hx, hy, hz, yaw = 0, f = 0.5) => w.createCollider(RAP.ColliderDesc.cuboid(hx * S, hy * S, hz * S).setTranslation(x * S, y * S, z * S).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setFriction(f).setFrictionCombineRule(f < 0.1 ? RAP.CoefficientCombineRule.Min : RAP.CoefficientCombineRule.Average).setRestitution(0.1));
    box(0, -0.1, -0.4, 2, 0.1, 2); box(-0.47, 0.5, -0.4, 0.02, 0.5, 1, 0, 0.02); box(this.s ? 0.57 : 0.45, 0.5, -0.4, 0.02, 0.5, 1, 0, 0.02); for (let u = -0.62; u < 0.68; u += 0.09) { let a = 0, b = 0.7; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (inset(this.s, u, -m) > 0.052) b = m; else a = m; } const e = (x) => { let a = 0, b = 0.7; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (inset(this.s, x, -m) > 0.052) b = m; else a = m; } return b; }; box(u, 0.5, -b + 0.05, 0.075, 0.5, 0.05, Math.atan2(e(u + 0.02) - e(u - 0.02), 0.04), 0.02); }   // (the rail, seen from his chair, and the sides of his own part of the table: nothing leaves it)
    this.wall = box(0, 0.5, -this.front - 0.05, 2, 0.5, 0.05, 0, 0.02); this.fix = new Map(); this.hand = w.createRigidBody(RAP.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -30, 0)); w.createCollider(RAP.ColliderDesc.cylinder(H / 2 * S, RR * 0.96 * S), this.hand); return w;
  }
  body(c, vx, vy, vz, v) { const w = this.world(); this.unbody(c); if (!w) { c.y = H / 2; c.q.set(0, 0, 0, 1); return; } const b = w.createRigidBody(RAP.RigidBodyDesc.dynamic().setTranslation(c.x * S, Math.max(H / 2 + 0.0004, c.y) * S, c.z * S).setRotation(c.q).setLinvel((vx + rnd(0.02)) * S, vy * S, (vz + rnd(0.02)) * S).setAngvel({ x: rnd(v * 3), y: rnd(v * 8), z: rnd(v * 3) }).setLinearDamping(0.5).setAngularDamping(0.8).setCcdEnabled(true)); w.createCollider(RAP.ColliderDesc.cylinder(H / 2 * S, RR * S).setFriction(0.42).setRestitution(0.22).setDensity(1.3), b); c.b = b; c.air = c.y > H * 1.5; }
  unbody(c) { if (c.b) { this.w.removeRigidBody(c.b); c.b = null; } }
  // what stands there and doesn't move: his stacks, his cards, his bet. key -> [x, y, z, half high, radius or [half wide, half deep]]
  stands(cards, bet) {
    const w = this.w, want = new Map(); for (const [i, q] of this.cols.entries()) { const n = q.L.filter((c) => c.st === 'col').length; if (n) want.set('c' + i, [q.x, n * H / 2, q.z, n * H / 2, RR]); } if (cards) want.set('k', [-0.08, cards / 2, -D.cards, cards / 2, [0.16, 0.107]]); if (bet) want.set('b', [0, bet / 2, -D.bet, bet / 2, 0.06]);
    for (const [k, o] of this.fix) { const n = want.get(k); if (n && JSON.stringify(n) === o.k) want.delete(k); else { w.removeCollider(o.c, true); this.fix.delete(k); } }
    for (const [k, [x, y, z, h, r]] of want) this.fix.set(k, { k: JSON.stringify([x, y, z, h, r]), c: w.createCollider((r.length ? RAP.ColliderDesc.cuboid(r[0] * S, h * S, r[1] * S) : RAP.ColliderDesc.cylinder(h * S, r * S)).setTranslation(x * S, y * S, z * S).setFriction(0.42).setRestitution(0.1)) });
  }
  // something runs into a stack: from there up it falls apart
  burst(col, i, vx, vz) { const L = col.L.slice(Math.max(0, i)).filter((c) => c.st === 'col'), n = L.length; if (!n) return; for (const [k, c] of L.entries()) { col.L.splice(col.L.indexOf(c), 1); c.col = null; c.st = 'loose'; const u = 0.35 + 0.45 * (k + 1) / n; this.body(c, vx * u + rnd(0.12), 0.05 + Math.random() * 0.2, vz * u + rnd(0.12), 1); } this.hear(n > 3 ? 'poker_allin' : 'bet'); this.stir(); }
  stir() { this.moved = this.T; }
  // calm: what he swings is on its way to somebody, not into his stacks. front: how far forward chips may lie now; cards: how high his own stand (0: none there); bet: how high his bet is
  frame(dt, { front = 0.6, cards = 0, bet = 0, calm = false } = {}) {
    this.T += dt; const h = this.held; if (front !== this.front) { this.front = front; if (this.wall) this.wall.setTranslation({ x: 0, y: 0.5 * S, z: (-front - 0.05) * S }); for (const c of this.C) if (c.st === 'loose' && -c.z > front - RR * 0.6) this.send(c, this.isOut(c) ? 'in' : 'home'); }
    if (h && h.wx !== undefined && !(this.act && this.act.name !== 'flip')) {
      const x0 = h.tx, z0 = h.tz, k = 1 - Math.exp(-dt * 24); if (h.lx !== undefined && dt > 0) { const g = 1 - Math.exp(-dt / 0.045); h.rx += ((h.wx - h.lx) / dt - h.rx) * g; h.rz += ((h.wz - h.lz) / dt - h.rz) * g; } h.lx = h.wx; h.lz = h.wz; void x0; void z0;
      h.tx = clamp(h.wx + h.off[0], -0.42, this.s ? 0.52 : 0.39); h.tz = clamp(h.wz + h.off[1], -front + RR, -0.06); for (let i = 0; i < 12 && inset(this.s, h.tx, h.tz) < 0.07 + RR; i++) { h.tx *= 0.95; h.tz -= 0.01; } if (h.tz < -front + RR) h.tz = -front + RR;
      const X = h.x, Z = h.z; h.x += (h.tx - h.x) * k; h.z += (h.tz - h.z) * k; if (dt > 0) { const g = 1 - Math.exp(-dt / 0.03); h.vx += ((h.x - X) / dt - h.vx) * g; h.vz += ((h.z - Z) / dt - h.vz) * g; } const v = Math.hypot(h.vx, h.vz);
      let up = 0.055; for (const q of this.cols) if (q.L.length && Math.hypot(q.x - h.x, q.z - h.z) < RR * 2.15) up = Math.max(up, v < 1 ? q.L.length * H + 0.022 : 0); for (const c of this.C) if (c.st === 'loose' && v < 1 && Math.hypot(c.x - h.x, c.z - h.z) < RR * 2) up = Math.max(up, c.y + 0.03); if (cards && Math.abs(h.x + 0.08) < 0.2 && Math.abs(-h.z - D.cards) < 0.14) up = Math.max(up, cards + 0.03);
      h.y += (up - h.y) * (1 - Math.exp(-dt * (up > h.y ? 20 : 9))); if (v > 1 && !calm && this.T - h.t > 0.45) for (const q of this.cols) if (q.L.length && h.y < q.L.length * H + 0.01 && Math.hypot(q.x - h.x, q.z - h.z) < RR * 1.95) this.burst(q, Math.floor((h.y - 0.02) / H * 0.5), h.vx, h.vz);
      h.q = (h.q || new Quaternion()).setFromAxisAngle(V.set(1, 0, 0), clamp(-0.32 + h.vz * 0.12, -0.6, 0.1)); this.stir(); h.L.forEach((c, i) => { if (c.st !== 'hand') return; V.set(0, i * H, 0).applyQuaternion(h.q); c.x = h.x + V.x; c.y = h.y + V.y; c.z = h.z + V.z; c.q.slerp(h.q, 1 - Math.exp(-dt * 20)); });
    }
    // on their way to a stack; standing in one
    for (const q of this.cols) q.L.forEach((c, i) => { const y = (i + 0.5) * H, x = q.x + c.j[0], z = q.z + c.j[1]; if (c.st === 'fly') { const f = c.f; f.t += dt; const u = clamp(f.t / f.T, 0, 1), k = ease(u); c.x = f.x + (x - f.x) * k; c.z = f.z + (z - f.z) * k; c.y = f.y + (y - f.y) * k + (f.low ? 0 : Math.sin(u * Math.PI) * (0.045 + Math.max(0, y - f.y) * 0.4)); Q.identity(); c.q.copy(f.q).slerp(Q, k); this.stir(); if (u >= 1) { c.st = 'col'; if (this.T - (this.clicked || 0) > 0.05) { this.clicked = this.T; this.hear(i ? 'poker_click' : 'bet'); } } } else { c.x = x; c.z = z; if (Math.abs(c.y - y) > 1e-5) { c.y += (y - c.y) * (1 - Math.exp(-dt * 25)); this.stir(); } } });
    if (this.act) { const a = this.act, K = TRICKS[a.name]; a.t += dt; const into = ease(clamp(a.t / 0.16, 0, 1)); if (a.to === 'hand' && h) { a.x = h.x; a.z = h.z; a.y = h.y - H / 2; } a.L.forEach((c, i) => { K.at(a.t, a.n, RR, H, i, c); c.x += a.x; c.y += a.y; c.z += a.z; if (into < 1) { const f = a.from[i]; c.x = f.x + (c.x - f.x) * into; c.y = f.y + (c.y - f.y) * into; c.z = f.z + (c.z - f.z) * into; Q.copy(f.q).slerp(c.q, into); c.q.copy(Q); } });
      if (a.name === 'riffle') { const k = Math.floor((a.t - 0.5) / 0.62 * a.n); if (k > a.said && k <= a.n) { a.said = k; this.hear('poker_click'); } } else if (a.name === 'spin' && a.t > 1 && !a.said) { a.said = 1; this.hear('poker_click'); } this.stir(); if (a.t >= a.T) this.stop(); }
    // the loose ones
    const loose = this.C.some((c) => c.b); if (loose && this.w) { this.stands(cards, bet); if (h && h.wx !== undefined) this.hand.setNextKinematicTranslation({ x: h.x * S, y: h.y * S, z: h.z * S }); else this.hand.setTranslation({ x: 0, y: -30, z: 0 }, false); this.acc = Math.min(0.1, this.acc + dt); while (this.acc >= STEP) { this.acc -= STEP; this.w.step(); }
      for (const c of this.C.slice()) { const b = c.b; if (!b || (b.isSleeping() && Math.abs(1 - 2 * (c.q.x * c.q.x + c.q.z * c.q.z)) > 0.55)) continue; const p = b.translation(), r = b.rotation(), v = b.linvel(), sp = Math.hypot(v.x, v.z) / S; if (Math.hypot(p.x / S - c.x, p.y / S - c.y, p.z / S - c.z) > 2e-5) this.stir(); c.x = p.x / S; c.y = p.y / S; c.z = p.z / S; c.q.set(r.x, r.y, r.z, r.w); if (sp < 0.05 && Math.abs(1 - 2 * (c.q.x * c.q.x + c.q.z * c.q.z)) < 0.55) { if ((c.edge = (c.edge || 0) + dt) > 0.25) { c.edge = 0; b.setAngvel({ x: rnd(7), y: 0, z: rnd(7) }, true); b.setLinvel({ x: 0, y: 0.4 * S, z: -0.25 * S }, true); } }   /* (no chip stays on its edge, leaning on something) */ if (c.air && c.y < H) { c.air = false; this.hear('bet'); } if (sp > 1.1) for (const q of this.cols) if (q.L.length && c.y < q.L.length * H && Math.hypot(q.x - c.x, q.z - c.z) < RR * 2.05) { this.burst(q, Math.floor(c.y / H) - 1, v.x / S * 0.8, v.z / S * 0.8); break; } if (!(c.y > -0.01) || c.y > 0.7 || Math.abs(c.x) > 0.7 || inset(this.s, c.x, c.z) < 0.02) this.send(c); } }
    // where each is drawn: on the table
    const [X, Z] = at(this.s, 0), co = Math.cos(this.yaw), si = Math.sin(this.yaw); Q.setFromAxisAngle(Y, this.yaw); for (const c of this.C) { const i = c.i; i.x = X + c.x * co + c.z * si; i.z = Z - c.x * si + c.z * co; i.y = TOP + c.y; i.q = (i.q === c.q ? new Quaternion() : i.q).copy(Q).multiply(c.q); }
  }
  get still() { return this.T - this.moved > 0.25; }
  // what each of his hands is at: { R, L } as tricks.js says, or null
  hands() { const a = this.act, h = this.held; if (a) { const o = TRICKS[a.name].hands(a.t, a.n, RR, H), put = (q) => q && { ...q, at: [q.at[0] + a.x, q.at[1] + a.y + (q.do === 'pinch' ? H / 2 : 0), q.at[2] + a.z], tilt: q.do === 'pinch' ? -0.32 : 0 }; return { R: put(o.R), L: put(o.L) }; } if (h) return { R: { do: 'pinch', at: [h.x, h.y, h.z], a: 1, tilt: h.q ? 2 * Math.atan2(h.q.x, h.q.w) : -0.32 }, L: null }; return null; }
  // for the others: how many of each colour stand in his stacks (h) and before the line (f), every loose one, what his hand is at. mm and hundredths
  pack() { const m = (v) => Math.round(v * 1000), a = this.act, col = (z) => this.counts((c) => c.col && c.col.zone === z), L = this.C.filter((c) => !c.col && c.st !== 'act').slice(0, 60).map((c) => [c.id, c.v, m(c.x), m(c.y), m(c.z), ...[c.q.x, c.q.y, c.q.z, c.q.w].map((v) => Math.round(v * 100))]), H0 = this.held; return { n: this.n, h: col('home'), f: col('in'), l: L, ...(a ? { a: [a.id, a.name, m(a.x), m(a.y), m(a.z), Math.round(a.t * 100), ...a.L.map((c) => c.v)] } : {}), ...(H0 ? { p: [m(H0.x), m(H0.y), m(H0.z)] } : {}) }; }
}

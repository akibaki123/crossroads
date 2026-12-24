// WHO SITS WHERE NOBODY SITS. They play plainly, cheat now and then, and see only what their head is turned to. One page thinks for them (the first one awake in the room), with the
// same hands and the same acts as a person has: what the others see of them is a hand, a back and a head like anybody's. Pure but for rnd and the clock it is given: the check plays with them.
import { SEATS, TABLE, ours, mine } from './seats.js';
import { HAND } from './hand.js';
export const BOT = {
  CHEAT: 0.02, UNSEEN: 0.06,        // how often a move is a lie: while somebody has his eyes on the table, while nobody has
  SEES: 0.42, NOTICE: 0.85,         // rad off the middle of his look: that he sees; and then he takes it in this often
  SLOW: [0.7, 1.9],                 // s till his palm comes down
  WAIT: [0.3, 0.7], THINK: [0.3, 0.9],
};
const PI = Math.PI, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * k * (10 - 15 * k + 6 * k * k); };
export const TV_AT = [0, 1.36, -2.5];   // where the TV is from the table's middle (x, up from the table's top, z)
// where somebody's eyes are over the table: his seat, how far he leans in
export const headOf = (s, L) => { const q = SEATS[s], d = TABLE.hips - 0.12 - 0.2 * L; return [Math.sin(q.a) * d, 0.55 - 0.03 * L, Math.cos(q.a) * d]; };
// a look from there to a spot: [yaw, pitch] in the table's own frame
export const lookAt = (h, x, y, z) => [Math.atan2(x - h[0], z - h[2]), Math.atan2(y - h[1], Math.hypot(x - h[0], z - h[2]))];
export const offLook = (h, yaw, pitch, x, y, z) => { const v = [x - h[0], y - h[1], z - h[2]], l = Math.hypot(...v) || 1, c = Math.cos(pitch); return Math.acos(clamp((v[0] * Math.sin(yaw) * c + v[1] * Math.sin(pitch) + v[2] * Math.cos(yaw) * c) / l, -1, 1)); };

export class Bot {
  // env: { G, R (tableRule), S: () state, t: () the house's clock, act(s, msg), rnd, hands: [seat] -> { x, z, h, L, yaw, pitch (the table's frame) } of everybody, human(s) }
  constructor(s, env) { this.s = s; this.e = env; this.reset(); }
  reset() { const [x, z] = ours(this.s, 0.12, -0.4); this.x = x; this.z = z; this.h = HAND.UP; this.L = 0; this.sh = 0; this.shut = 0; this.palm = 9; this.yaw = SEATS[this.s].yaw; this.pitch = -0.4; this.face = 1; this.job = null; this.wait = 0; this.tw = null; this.plan = null; this.at = null; this.eyes = 0; this.glance = 0; }
  get hold() { return this.e.S().held[this.s]; }
  r(a) { return a[0] + this.e.rnd() * (a[1] - a[0]); }
  pos(i) { const { G, S } = this.e, q = S(); return i === G.pawns ? [q.die.x, q.die.z] : G.spots[q.at[i]]; }
  // --- what he does, one thing at a time: a script that yields how long each piece of it takes
  *to(x, z, dur, h) { const d = Math.hypot(x - this.x, z - this.z); dur = Math.max(dur, d / 1.25); this.tw = { x0: this.x, z0: this.z, x, z, t: 0, dur, h: h ?? (this.hold >= 0 ? HAND.CARRY : HAND.UP) }; yield dur; }
  *grab(i) { const p = this.pos(i); yield* this.to(p[0], p[1], 0.32, 0.03); this.shut = 1; this.e.act(this.s, { k: 'take', i }); for (let k = 0; k < 12 && this.hold !== i; k++) yield 0.05; if (this.hold !== i) { this.shut = 0; return false; } this.th = HAND.CARRY; yield 0.12; return true; }
  *rest() { const [x, z] = ours(this.s, 0.12, -0.4); this.shut = 0; yield* this.to(x, z, 0.36); }
  *carry(i, to) { const p = this.e.G.spots[to]; yield* this.to(p[0], p[1], 0.45 + this.e.rnd() * 0.3); this.th = 0.028; yield 0.1; this.e.act(this.s, { k: 'put', to }); this.shut = 0; yield 0.15; }
  *turn() {
    const { G, S, rnd } = this.e, s = this.s, tn = S().tn, on = () => S().tn === tn && S().turn === s, D = G.pawns;
    if (S().ph === 't') {
      yield this.r(BOT.WAIT); if (!on() || S().due) return; if (!(yield* this.grab(D))) { yield 0.6; return; } if (!on()) { this.e.act(s, { k: 'set', v: S().die.v, x: this.x, z: this.z }); return; }
      const lie = this.lies() && rnd() < 0.3, [x, z] = ours(s, 0.02 + rnd() * 0.12, -0.22 - rnd() * 0.1); yield* this.to(x, z, 0.3);
      if (lie) { const best = this.wish(); this.face = best; yield 0.25; const [a, b] = this.free(...ours(s, rnd() * 0.2 - 0.1, -0.05)); yield* this.to(a, b, 0.3); this.e.act(s, { k: 'set', v: best, x: a, z: b }); this.shut = 0; yield 0.3; }
      else { this.sh = 1; yield 0.4 + rnd() * 0.35; this.sh = 0; const [a, b] = this.free(...ours(s, rnd() * 0.36 - 0.18, -0.02 + rnd() * 0.2)); this.e.act(s, { k: 'throw', x: a, z: b, tn }); this.shut = 0; yield 0.95; }
      if (!on() || S().ph !== 'm') { yield* this.rest(); return; }
    }
    yield this.r(BOT.THINK); if (!on() || S().ph !== 'm') return; const v = S().v, m = G.think(S().at, s, v, rnd()); if (!m) return; let [i, to] = m;
    if (this.lies()) { const w = this.better(i, v); if (w >= 0) to = w; }
    if (yield* this.grab(i)) yield* this.carry(i, to); yield* this.rest();
  }
  lies() { return this.e.rnd() < (this.e.watched && this.e.watched(this.s) ? BOT.CHEAT : BOT.UNSEEN); }
  // a field or two further than the throw, if that is worth it
  better(i, v) { const { G, S, rnd } = this.e, at = S().at; for (const d of rnd() < 0.7 ? [1, 2] : [2, 1]) { const p = G.to(at, i, v) < 0 || G.inYard(at[i]) ? -1 : G.to(at, i, v + d); if (p >= 0 && G.may(i, p)) return p; } return -1; }
  wish() { const { G, S } = this.e; let best = 6, bs = -1e9; for (let v = 1; v <= 6; v++) { const m = G.think(S().at, this.s, v, 0.5); if (!m) continue; const q = (G.inYard(S().at[m[0]]) ? 40 : 0) + (S().at.some((p, j) => p === m[1] && G.own(j) !== this.s) ? 60 : 0) + (G.inHome(m[1]) ? 45 : 0) + v; if (q > bs) { bs = q; best = v; } } return best; }
  // a spot for the die where nothing stands
  free(x, z) { const { G, S } = this.e; return freeSpot(G.spots, S().at, x, z); }
  *pay() { const { G, S, rnd } = this.e; yield 0.5 + rnd() * 0.5; const D = S().due; if (!D || D.s !== this.s) return; const L = this.e.R.owed(S(), this.s, this.e.t()); if (!L.length) return; const i = L.sort((a, b) => G.steps(b, 0, S().at[b]) - G.steps(a, 0, S().at[a]))[0]; if (yield* this.grab(i)) yield* this.carry(i, G.yardOf(S().at.map((p, k) => (k === i ? -1 : p)), D.c)); yield* this.rest(); }
  *smack(i) { const { S } = this.e, D = this.e.G.pawns, b = () => S().bad[i === D ? 'd' : i]; if (!b() || S().due) return; const p = this.pos(i); this.at = null; yield* this.to(p[0], p[1], 0.24, 0.13); if (!b() || S().due) { yield* this.rest(); return; } this.palm = 0; yield 0.08; this.e.act(this.s, { k: 'slam', i, x: this.x, z: this.z }); yield 0.7; }
  // something was let go that shouldn't stand there: did he see it?
  sin(i, by) { if (by === this.s || this.plan) return; const p = this.pos(i), h = headOf(this.s, this.L); if (offLook(h, this.yaw, this.pitch, p[0], 0.02, p[1]) > BOT.SEES || this.e.rnd() > BOT.NOTICE) return false; this.plan = { i, at: this.e.t() + this.r(BOT.SLOW) }; return true; }
  step(dt) {
    const S = this.e.S(), t = this.e.t(); this.palm += dt;
    if (this.plan && t >= this.plan.at && (!this.job || this.hold < 0)) { const i = this.plan.i; this.plan = null; if (this.hold < 0) { this.job = this.smack(i); this.wait = 0; this.shut = 0; } }
    if (!this.job && t < (this.pause || 0)) { this.th = HAND.UP; } else if (!this.job) { if (this.hold >= 0) { const i = this.hold; this.job = i === this.e.G.pawns ? (function* (b) { b.e.act(b.s, { k: 'set', v: S.die.v, x: S.die.x, z: S.die.z }); yield 0.4; })(this) : (function* (b) { b.e.act(b.s, { k: 'put', to: S.at[i] }); yield 0.4; })(this); } else if (S.due && S.due.s === this.s) this.job = this.pay(); else if (S.ph !== 'o' && S.turn === this.s && !(S.due && t - S.due.t < 14)) this.job = this.turn(); this.wait = 0; }
    if (this.job) { this.wait -= dt; let n = 0; while (this.job && this.wait <= 0 && n++ < 9) { const r = this.job.next(); if (r.done) this.job = null; else this.wait += r.value; } }
    // the hand along its way, a little up in the middle of it
    if (this.tw) { const q = this.tw; q.t += dt; const k = ease(q.t / q.dur); this.x = q.x0 + (q.x - q.x0) * k; this.z = q.z0 + (q.z - q.z0) * k; this.th = q.h + Math.sin(PI * k) * 0.03; if (q.t >= q.dur) { this.th = q.h; this.tw = null; } }
    this.h += ((this.th ?? HAND.UP) - this.h) * (1 - Math.exp(-dt * 18)); const f = mine(this.s, this.x, this.z)[1]; this.L += ((f > -0.345 ? 0.75 : 0) - this.L) * (1 - Math.exp(-dt * 5));
    this.gaze(dt, t, S);
  }
  // where he looks: at a hand that does something, his own pawns, somebody's face, the TV (seat 2 has it behind him)
  gaze(dt, t, S) {
    const H = this.e.hands, s = this.s, h = headOf(s, this.L); if (t > this.eyes) { const q = this.e.rnd(), busy = [0, 1, 2, 3].filter((o) => o !== s && H[o] && (S.held[o] >= 0 || (S.turn === o && S.ph !== 'o'))); this.at = q < 0.3 && busy.length ? ['hand', busy[(this.e.rnd() * busy.length) | 0]] : q < 0.38 ? ['own', s * 2 + ((this.e.rnd() * 2) | 0)] : q < 0.7 || s === 2 ? ['face', (s + 1 + ((this.e.rnd() * 3) | 0)) % 4] : ['tv', this.e.rnd() < 0.7 ? 0 : 1]; this.eyes = t + 1.4 + this.e.rnd() * (this.at[0] === 'tv' ? 3.6 : 2.4); }
    let g; const A = this.job && (this.tw || this.shut) && !(this.sh > 0) ? ['hand', s] : this.at || ['tv'];
    if (A[0] === 'hand' && H[A[1]]) { const q = A[1] === s ? this : H[A[1]]; g = lookAt(h, q.x, 0.03, q.z); } else if (A[0] === 'own' && A[1] < this.e.G.pawns) { const p = this.pos(A[1]); g = lookAt(h, p[0], 0.02, p[1]); } else if (A[0] === 'face') { const q = headOf(A[1], H[A[1]] ? H[A[1]].L : 0); g = lookAt(h, q[0], q[1], q[2]); } else { const o = this.e.look && this.e.look.length ? this.e.look : [TV_AT]; g = lookAt(h, ...o[this.at && this.at[1] ? this.at[1] % o.length : 0]); }
    const k = 1 - Math.exp(-dt * 8), off = clamp(wrap(g[0] - SEATS[s].yaw), -1.6, 1.6); this.yaw = SEATS[s].yaw + wrap(this.yaw - SEATS[s].yaw) + (off - wrap(this.yaw - SEATS[s].yaw)) * k; this.pitch += (g[1] - this.pitch) * k;
  }
}
// where the die may lie so it stands on no pawn: moved off the ones in the way, never off the board
export function freeSpot(spots, at, x, z, r = 0.036, R = 0.29) { for (let n = 0; n < 24; n++) { const d = Math.hypot(x, z); if (d > R) { x *= R / d; z *= R / d; } let hit = false; for (const p of at) { const q = spots[p], dx = x - q[0], dz = z - q[1], l = Math.hypot(dx, dz); if (l < r) { const c = l > 1e-4 ? dx / l : Math.cos(n * 2.4), e = l > 1e-4 ? dz / l : Math.sin(n * 2.4); x = q[0] + c * (r + 0.001) + 0.004 * Math.cos(n * 2.4); z = q[1] + e * (r + 0.001) + 0.004 * Math.sin(n * 2.4); hit = true; } } if (!hit) break; } return [x, z]; }

// WHO PLAYS WHERE NOBODY SITS: the same finger on the same wood as a person's (world.js), with a person's faults. He taps two or three, takes one that gave, draws it out slowly, watches the
// tower while he does and lets go when it leans too far; now and then he is greedy or clumsy. Pure but for rnd: the check plays whole evenings with them.
import { L, W, axisOf, storeys, takeable } from './blocks.js';
import { hold } from './fingers.js';
export const BOT = { SPEED: [0.045, 0.085], TREMOR: 0.001, LEAN: 0.0046, STUBBORN: 0.08, GREEDY: 0.06, WAIT: [0.5, 1.1], LAY: 0.0035 };   // m/s; m his hand trembles; so far the top may lean before he lets go; how often he doesn't; how often he takes what he shouldn't; s; m he misses by when he lays it
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// what may come out without the storey giving way: of three any, of two only the one at the side with the middle one left
export function safe(P, i) { const S = storeys(P).find((q) => q.ids.includes(i)); if (!S) return false; if (S.ids.length === 3) return true; if (S.ids.length !== 2) return false; const j = S.ids.find((k) => k !== i), a = S.along, u = (k) => (a ? P[k][2] : P[k][0]); return Math.abs(u(j)) < W * 0.5; }
export class Bot {
  // env: { W: () the wood, rnd, drunk: () 0..6 }; front: the way he sees the tower from, [x, z] of the tower's metres (from its middle to him); tip: where his fingertips are; act(k): 'tap' | 'laid'
  constructor(front, env, k = 1) { this.f = front; this.e = env; this.k = k; this.reset(); }
  reset() { this.home = [this.f[0] * 0.3 - this.f[1] * 0.1, 0.05, this.f[1] * 0.3 + this.f[0] * 0.1]; this.tip = this.tip || this.home.slice(); this.shut = 0; this.job = null; this.wait = 0; this.tw = null; this.t = 0; this.T = 0; this.fell = 0; this.busy = false; }
  r(a) { return a[0] + this.e.rnd() * (a[1] - a[0]); }
  *to(p, dur) { this.tw = { a: this.tip.slice(), b: p.slice(), t: 0, dur }; yield dur; }
  // the end of a block that is towards him: [point, the way out]
  end(i) { const w = this.e.W(), p = w.pose(i), d = axisOf(p), s = d[0] * this.f[0] + d[2] * this.f[1] < 0 ? -1 : 1, n = Math.hypot(d[0], d[2]) || 1, o = [d[0] * s / n, d[2] * s / n], q = L / 2; return [[p[0] + o[0] * q, p[1], p[2] + o[1] * q], o]; }
  *home_() { this.shut = 0; yield* this.to(this.home, 0.5); }
  *turn() {
    const w = this.e.W(), X = this.e.rnd; this.T = this.T || 0; yield this.r(BOT.WAIT); const base = w.poses(), top = Math.max(...base.map((p) => p[1])), greedy = X() < BOT.GREEDY, can = [...takeable(base)].filter((i) => greedy || safe(base, i)); const pool = can.length ? can : [...takeable(base)], tried = new Set();
    for (let round = 0; round < 9; round++) {
      // tap a few, near one another
      const late = this.T > 26; let best = -1, gave = 0; const y0 = 0.03 + X() * (top - 0.13), L0 = pool.filter((i) => !tried.has(i)).sort((a, b) => Math.abs(base[a][1] - y0) - Math.abs(base[b][1] - y0)).slice(0, 7), n = late || round > 5 ? 1 : 2 + (X() < 0.4 ? 1 : 0);
      for (let k = 0; k < n && L0.length; k++) { const i = L0.splice((X() * L0.length) | 0, 1)[0], [p, o] = this.end(i), a = w.pose(i); tried.add(i); yield* this.to([p[0] + o[0] * 0.02, p[1], p[2] + o[1] * 0.02], 0.35 + X() * 0.2); w.tap(i, p, [-o[0], -o[1]]); this.act && this.act('tap', i); yield 0.3 + X() * 0.25; const b = w.pose(i), d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (d > gave) { gave = d; best = i; } if (gave > 0.0008 && X() < 0.7) break; }
      if (best < 0) { tried.clear(); continue; } if (!late && gave < 0.0006 && round < 6 && X() < 0.85) continue;   // (after half a minute he takes what comes)
      if (yield* this.draw(best, greedy || late || round > 5)) return true;
    } return false;
  }
  // draw it out; true: he has it
  *draw(i, stubborn) {
    const w = this.e.W(), X = this.e.rnd, [p, o] = this.end(i); yield* this.to([p[0] + o[0] * 0.004, p[1], p[2] + o[1] * 0.004], 0.3); this.shut = 1; yield 0.15; w.hold(i, p); const was = w.poses(), topI = was.reduce((b, q, j) => (q[1] > was[b][1] ? j : b), 0), v = this.r(BOT.SPEED) * (this.k > 1.3 ? 1.3 : 1), hard = stubborn || X() < BOT.STUBBORN; let gone = 0, t = 0, px = 0, pz = 0, give = 0; this.busy = true;
    while (gone < L * 1.35 && t < 8) { // (as long as the picture's step: the hand goes on a little each time)
      const dt = this.dt || 1 / 60; t += dt; const [sx, sz] = this.shake(t, BOT.TREMOR * this.k), go = v * ease(t / 0.4) * (0.75 + 0.25 * Math.sin(t * 5 + i)); if (!w.grip) break; w.pull(o[0] * go * dt + sx - px, o[1] * go * dt + sz - pz); px = sx; pz = sz; const q = w.pose(i); gone = Math.hypot(q[0] - was[i][0], q[2] - was[i][2]);
      const c = w.at(i, w.grip.a); this.tip = c; this.tw = null; if (gone > L * 0.6 && w.touches(i).wood === 0) { w.lift(i, [this.f[1], -this.f[0]]); this.busy = false; yield* this.over(); return true; }
      const T = w.pose(topI), lean = Math.hypot(T[0] - was[topI][0], T[2] - was[topI][2]); if (!hard && lean > BOT.LEAN && gone < L * 0.5) { give++; if (give > 6) break; } yield 0;
    }
    w.drop(); this.shut = 0; this.busy = false; yield 0.25; return false;
  }
  shake(t, k) { const D = 1 + 0.9 * (this.e.drunk ? this.e.drunk() : 0), a = this.f[0] * 7; return [k * D * (Math.sin(t * 9.1 + a) * 0.6 + Math.sin(t * 23.7 + a * 2) * 0.4), k * D * (Math.sin(t * 7.9 + a * 3) * 0.6 + Math.sin(t * 26.3 + a) * 0.4)]; }
  // over the top with it, find the place, let go
  *over() {
    const w = this.e.W(), X = this.e.rnd; this.busy = true; while (w.fly && w.fly.ph === 'up') { this.tip = this.grab(); yield 0; } if (!w.fly) return; const S = w.fly.T.slots, s = S[(X() * S.length) | 0] || w.fly.T.at, far = this.fell > 1 ? 1 : 0, m = far ? W * 0.4 : BOT.LAY * this.k * (1 + 0.7 * (this.e.drunk ? this.e.drunk() : 0)) * (X() < 0.08 ? 3 : 1), g = [s[0] + (X() + X() - 1) * m * 2, s[1] + (X() + X() - 1) * m * 2]; let t = 0;
    while (t < 1.1 && w.fly) { const dt = this.dt || 1 / 60, q = 1 - Math.exp(-dt * 6); t += dt; w.steer((g[0] - w.fly.goal[0]) * q, (g[1] - w.fly.goal[1]) * q); this.tip = this.grab(); yield 0; } w.let(); while (w.fly) { this.tip = this.grab(); yield 0; } this.shut = 0; this.busy = false; this.act && this.act('laid'); yield 0.12; yield* this.to([this.tip[0] + this.f[0] * 0.12, this.tip[1] + 0.07, this.tip[2] + this.f[1] * 0.12], 0.35); yield* this.home_();
  }
  // it fell beside the tower: once more, and if that didn't help somewhere else
  *again(i) { this.fell = (this.fell || 0) + 1; const w = this.e.W(), p = w.pose(i); yield* this.to([p[0], p[1] + 0.01, p[2]], 0.5); this.shut = 1; yield 0.15; w.lift(i, [this.f[1], -this.f[0]]); yield* this.over(); return true; }
  grab() { const f = this.e.W().fly; return f ? hold(f.pose, Math.atan2(this.f[0], this.f[1])) : this.tip; }
  step(dt, mine) { this.dt = dt; this.t += dt; if (mine && !this.job && !this.done) { this.job = this.turn(); this.wait = 0; } if (mine && this.done && !this.job && this.e.loose) { const i = this.e.loose(); if (i >= 0) { this.job = this.again(i); this.wait = 0.6; } } this.T = mine ? (this.T || 0) + dt : 0; if (!mine) { this.done = false; if (this.job && !this.busy) { this.job = null; } }
    if (this.job) { this.wait -= dt; let n = 0; while (this.job && this.wait <= 1e-9 && n++ < 9) { const r = this.job.next(); if (r.done) { this.job = null; this.done = !!r.value || !!mine; if (!r.value) this.done = false; } else { this.wait += r.value; if (!r.value) break; } } }
    if (this.tw) { const q = this.tw; q.t += dt; const k = ease(q.t / q.dur); this.tip = [0, 1, 2].map((j) => q.a[j] + (q.b[j] - q.a[j]) * k + (j === 1 ? 0.02 * Math.sin(Math.PI * k) : 0)); if (q.t >= q.dur) this.tw = null; } }
}

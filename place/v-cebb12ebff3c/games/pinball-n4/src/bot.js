// A player for the tests and for the screen behind the start: it tries a flip in its head before it does it.
import { Sim, FL, R, DT, GUARD, H } from './sim.js';

export function ghost(S) {
  const g = Object.create(Sim.prototype); Object.assign(g, S);
  g.quiet = g.ghost = true; g.ev = []; g.ball = { ...S.ball }; g.hand = { ...S.hand }; g.pins = S.pins.map((p) => ({ ...p })); g.burst = S.burst && { ...S.burst }; g.wins = []; g.build();
  g.fl = S.fl.map((f) => ({ ...f })); g.keys = [...S.keys]; g.seeds = S.seeds.map((q) => ({ ...q })); g.popT = S.popT.map((a) => a.slice()); g.lost = []; g.rand = () => 0.4; return g;
}
export class Bot {
  // o.hand: units a second the hand can move; o.late: seconds of random lateness; o.plans: how many seeds it considers
  constructor(S, o = {}) { this.S = S; this.o = { hand: 60, late: 0.012, plans: 3, look: 1.7, every: 1 / 60, ...o }; this.next = 0; this.plan = null; this.hx = 0; this.hy = 10; this.flipAt = [0, 0]; this.up = [0, 0]; this.r = S.rand; this.serveAt = 0.5; }
  // the eye window has a hole in its middle: what he wants to show goes beside the hole, not in it
  handFor(plan, S) {
    if (S.mode === 'split') { const q = plan && S.seeds[plan.i]; if (q && q.hp > 0 && S.t - (this.lastFire ?? S.t) < 4) return q.w === S.hand.w ? [q.x - 3, 9] : [Math.min(12, q.x + 4), 9]; } // the curtain covers all to the right of the hand
    const [x, y] = this.spot(plan, S); if (S.mode !== 'ring') return [x, y]; const k = 0.74 * S.hand.r;
    if (x === 0 && y === 6) return [0, GUARD.y + k]; const q = plan && S.seeds[plan.i]; if (q && x === q.x && y === q.y) return [q.x + (q.x > 0 ? 1 : -1) * k, q.y - 1]; return [x, y];
  }
  spot(plan, S) {
    const b = S.ball; const q = plan && S.seeds[plan.i];
    if (S.t - (this.lastFire ?? S.t) > 4 && b.y > 5.5) return (S.hand.w === 4 ? Math.floor(S.t / 1.2) % 5 === 0 : Math.floor(S.t / 1.5) % 2) ? [b.x, b.y] : [b.x > 0 ? b.x - 8 : b.x + 8, b.y]; // sealed in: open a way out
    if (!q || q.hp <= 0) return b.vy < 0 || b.y < 6 ? [0, 6] : [b.x, b.y];
    const d = Math.hypot(b.x - q.x, b.y - q.y);
    if (S.hand.w === 4 && plan.t < S.t - 1.2) return [b.x > 0 ? -9 : 9, 8]; // its window lifts: keep it off a ball that should come down
    if (plan.t < S.t - 0.25 && b.y < 8.5 && b.vy < 0 && d > 3.2 && S.outer !== 4) return [0, 6];
    if (q.w !== S.hand.w && !S.st.any) return b.y < 7 && b.vy < 0 ? [0, 6] : [q.x > 0 ? -6 : 6, 7]; // this one is solid outside the window
    if (plan.k === 'open') return [q.x, q.y];
    if (plan.k === 'cage') return d < 1.75 || plan.shut ? (plan.shut = d < 3, [q.x, q.y]) : [q.x > 0 ? q.x - 7 : q.x + 7, q.y - 2];
    return [b.x + b.vx * 0.05, b.y + b.vy * 0.05]; // follow
  }
  act(dt) { // call once a frame, before advance
    const S = this.S, b = S.ball; if (S.over) return;
    if (!b.live) { this.serveAt -= dt; S.key(0, false); S.key(1, false); const q = S.seeds.find((s) => s.hp > 0); this.move(q ? q.x : 0, 14, dt); if (this.serveAt < 0) { S.serve(); this.lastFire = S.t; this.serveAt = 0.6; this.plan = null; } return; }
    if (S.st.any && this.plan && S.seeds[this.plan.i].hp > 0) S.hand.w = S.seeds[this.plan.i].w;
    const [hx, hy] = this.handFor(this.plan, S); this.move(hx, hy, dt);
    for (const side of [0, 1]) if (this.up[side] > 0) { this.up[side] -= dt; if (this.up[side] <= 0) S.key(side, false); }
    this.next -= dt; if (this.pend !== undefined) { this.pend -= dt; if (this.pend <= 0) { this.fire(this.pside); this.pend = undefined; } return; }
    if (this.next > 0) return; this.next = this.o.every;
    for (const f of S.fl) { if (f.v < 0 && S.outer !== 4 || f.wd >= 0 && S.worldAt(b.x, b.y) !== f.wd) continue; const side = f.side < 0 ? 0 : 1; if (this.up[side] > 0) continue;
      const c = Math.cos(f.a) * -f.side, sn = Math.sin(f.a) * f.v, x = b.x - f.x, y = b.y - f.y, t = x * c + y * sn, p = Math.abs(-sn * x + c * y);
      if (t < 0.15 || t > f.len + 0.25 || p > FL.r + R + 0.28 || b.vy * f.v > 3) continue;
      const got = this.think(side); const s = t / f.len, rolling = (b.vx * c + b.vy * sn);
      if (got) { this.plan = got; this.pend = this.r() * this.o.late; this.pside = side; return; }
      if (s > 0.86 && rolling > -1 || p < FL.r + R + 0.05 && s > 0.5 && rolling > 11) { const l = S.seeds.map((q, i) => i).filter((i) => S.seeds[i].hp > 0); this.plan = { i: l[Math.floor(this.r() * l.length)], k: 'open', t: S.t }; this.fire(side); return; }
    }
  }
  fire(side) { this.S.key(side, true); this.up[side] = 0.16; this.lastFire = this.S.t; if (this.plan) this.plan.t = this.S.t; }
  move(x, y, dt) { const d = Math.hypot(x - this.hx, y - this.hy), m = this.o.hand * dt; if (d <= m) { this.hx = x; this.hy = y; } else { this.hx += (x - this.hx) / d * m; this.hy += (y - this.hy) / d * m; } this.S.aim(this.hx, this.hy); }
  think(side) {
    const S = this.S; let best = null, bs = 0; const live = S.seeds.map((q, i) => i).filter((i) => S.seeds[i].hp > 0);
    const pick = live.length <= this.o.plans ? live : [...live.slice(0, this.o.plans - 1), live[Math.floor(this.r() * live.length)]];
    for (const i of pick) for (const k of S.seeds[i].max > 1 ? ['cage', 'open'] : ['open', 'follow']) {
      const g = ghost(S), plan = { i, k, t: S.t }; const m = { spot: this.spot, lastFire: S.t, S: g, o: this.o, hx: this.hx, hy: this.hy, move: this.move }; const hp = g.seeds.reduce((a, q) => a + q.hp, 0); if (S.st.any) g.hand.w = S.seeds[i].w;
      g.key(side, true); let n = 0, v = 0; for (let t = 0; t < this.o.look; t += 1 / 60) { if (t > 0.16) g.key(side, false); const h = this.handFor.call(m, plan, g); m.move(h[0], h[1], 1 / 60); const st = g.n; for (let j = 0; j < 8; j++) g.step(); if (g.n !== st) { v = 9 - t; break; } n = hp - g.seeds.reduce((a, q) => a + q.hp, 0); if (n) v = Math.max(v, n * 2 - t); if (!g.ball.live) { v -= 2; break; } }
      if (v > bs) { bs = v; best = { i, k, t: S.t }; }
    }
    return best;
  }
}

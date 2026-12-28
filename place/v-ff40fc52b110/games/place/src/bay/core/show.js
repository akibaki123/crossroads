// Acting out: every machine's plays one after another, on a clock that is stepped (wait() is in game time, so tests and clips step it). 
export class Stage {
  constructor() { this.T = 0; this.waits = []; this.fast = false; this.on = []; }
  wait(s) { return this.fast ? Promise.resolve() : new Promise((r) => this.waits.push([this.T + s, r])); }
  // f(u 0..1) every frame for s seconds
  go(s, f) { if (this.fast) { f(1); return Promise.resolve(); } return new Promise((r) => this.on.push({ t0: this.T, s: Math.max(1e-3, s), f, r })); }
  step(dt) { this.T += dt; const W = this.waits; this.waits = W.filter((w) => w[0] > this.T); for (const w of W) if (w[0] <= this.T) w[1](); const O = this.on; this.on = []; for (const o of O) { const u = Math.min(1, (this.T - o.t0) / o.s); o.f(u); if (u >= 1) o.r(); else this.on.push(o); } }
  rush() { this.fast = true; for (const w of this.waits.splice(0)) w[1](); for (const o of this.on.splice(0)) { o.f(1); o.r(); } }
}
// one spot on this page, with a clock of its own. While nobody here looks at it (asleep) it doesn't move at all: the plays only change what it stands at. Looked at again it is caught up quickly, unseen, to where it is now
// in the middle of its play (wake), so whoever walks up finds the ball rolling, not a dead table.
export const LAG = 45, CALM = 1.2;   // s: a play that began longer ago is not caught up, only its end is shown; how long a play of the crowd may still run when a player has come
const breath = async () => { for (let i = 0; i < 14; i++) await null; };
export class Machine {
  constructor(spot, game) { this.spot = spot; this.game = game; this.stage = new Stage(); this.view = null; this.q = []; this.now = null; this.awake = false; this.quiet = false; this.pend = null; this.was = null; this.at = 0; this.back = 0; this.past = null; this.hurry = 0; this.catching = 0; }
  get busy() { return !!this.now || this.q.length > 0 || !!this.catching || !!this.pend; }
  add(p, t = 0) { // p: { show, who, pay, got, n, state, folk }; t: when it began, on the house's clock
    p.t = t; p.was = this.state; this.state = p.state; p.old = this.old; this.old = { bets: p.bets, n: p.n };
    if (!this.view || !this.awake || this.catching) { if (this.pend && this.done) this.done(this.pend); this.pend = p; return; }
    if (p.folk && this.q.length && this.q[this.q.length - 1].folk) this.stage.rush();   // (never far behind)
    this.q.push(p); this.next();
  }
  async next() {
    if (this.now || !this.q.length || !this.view) return; const p = this.now = this.q.shift(); if (p.folk && this.view.shut && this.view.restore) this.view.restore(p.was ?? p.state); if (this.stale && p.was !== undefined && this.view.restore) { this.stale = false; this.view.restore(p.was); } if (this.began) this.began(p);   // (it was mended while nobody here looked)
    try { await this.view.play(p.show, p.who, p); } catch (err) { console.error('[bay] play', this.spot, err); }
    if (this.stage.fast) { this.stage.fast = false; if (this.view.restore) this.view.restore(this.q.length ? p.state : this.state ?? p.state); } if (this.stale && !this.q.length && this.view.restore) { this.stale = false; this.view.restore(this.state); } this.hurry = 0; this.now = null; if (this.done) this.done(p); this.next();
  }
  // a player has come and the crowd's play is over: what still runs may run out for a moment, then it stands as the keeper says
  clear(state) { this.state = state; this.q = this.q.filter((p) => !p.folk); if (this.pend && this.pend.folk) { this.pend = null; if (this.view && !this.now) this.view.restore && this.view.restore(state); } if (this.now && this.now.folk) this.hurry = this.stage.T + CALM; else if (this.view && !this.now && this.view.restore) this.view.restore(state); }
  put(state) { this.state = state; if (this.view && !this.busy && this.view.restore) this.view.restore(state); else if (this.view) this.stale = true; }   // (stale: the whole state came anew while something was still acted out: what is acted next starts from it)
  frame(dt, t) { if (!this.view || !this.awake || this.catching) return; this.stage.step(dt); if (this.hurry && this.now && this.stage.T > this.hurry) this.stage.rush(); if (!this.busy && this.view.idle) this.view.idle(dt, t); this.view.frame(dt, t); }
  sleep(now) { if (this.now && this.now.folk && this.gone) this.gone(this.now); this.awake = false; this.at = now; }
  async wake(now, t) { // now: the house's clock; t: what the view's frame is given
    if (this.awake || this.catching) return; this.awake = true; if (!this.view) { this.awake = false; return; } this.catching = 1; this.quiet = true; let p = this.pend, lag = now - this.at; this.pend = null;
    try {
      if (this.view.wake && lag > 0.5 && !this.now) { this.view.wake(); this.stage.rush(); for (let i = 0; i < 12; i++) await breath(); this.stage.fast = false; }   // (something of its own ran between the plays: it starts anew by the clock)
      if (p && this.now) { this.stage.rush(); for (let i = 0; i < 40 && this.now; i++) await breath(); }   // (what stood still in the middle is long over)
      if (p) { lag = now - p.t; if (lag > LAG || lag < 0) { this.view.restore && this.view.restore(this.state); if (this.done) this.done(p); lag = 0; }
        else { // the time before it first (the crowd's chips come onto the cloth), then the play itself
          if (p.was && this.view.restore) this.view.restore(p.was); if (this.game.seats > 1 && !this.game.steps && !(p.was && this.game.open && !this.game.open(p.was))) { this.past = { state: p.was, bets: p.bets || [], n: p.n - 1, at: p.t }; for (let s = 14; s > 0; s -= 0.5) { this.back = lag + s; this.view.frame(0.5, t); this.stage.step(0.5); } this.back = 0; this.past = null; } this.q.push(p); this.next(); } }
      else if (this.now && lag > LAG) { this.stage.rush(); for (let i = 0; i < 40 && this.now; i++) await breath(); lag = 0; } else if (!this.now) lag = 0;
      let t0 = performance.now(); for (let s = lag; s > 0 && this.now; s -= 0.1) { await breath(); this.stage.step(Math.min(0.1, s)); this.back = Math.max(0, s - 0.1); this.view.frame(Math.min(0.1, s), t); if (performance.now() - t0 > 6) { await new Promise((r) => setTimeout(r, 4)); t0 = performance.now(); } }
    } catch (err) { console.error('[bay] wake', this.spot, err); }
    this.back = 0; this.past = null; this.quiet = false; this.catching = 0; if (this.pend) { const q = this.pend; this.pend = null; this.q.push(q); this.next(); }
  }
}

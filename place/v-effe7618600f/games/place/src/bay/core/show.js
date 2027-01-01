// Acting out: every machine's plays one after another, on a clock that is stepped (wait() is in game time, so tests and clips step it). 
// STOPPING IT BY HAND (28 Dec): what turns goes through reels(), what is only shown afterwards through part(). tap() is his click while the machine is acting: what still turns slams to its place, what is counted runs to its end.
// A bonus that opens, a wheel, anything he must see stays outside of part(): no click hurries it. rush() is not for him: it throws the whole play away.
export const STOP = { run: 0.05, cells: 1.25, step: 0.02, all: 0.07, kick: 0.13, back: 0.15, least: 0.12, rate: 20, early: 1 };   // s a slammed reel still runs, over so many cells; s between two of them, but all within so many; how far it shoots over (cells) and s it swings back; s it must have turned before; how many times faster what is skipped runs; s a click counts that came before anything turned
// FAST (his 1 Jan 2027: "slower then you constantly pressing like madman but faster then regular auto"): while his AUTO runs with BRZO on (main.js, hasteOf) the stage does by itself what his click would, only calmer. Reels slam after `least` s, `step` s between two; the one that makes him wait still does (q.haste: this one not).
// What is counted afterwards runs `rate` times faster, but never from `big` bets on: that plays as ever. What stands outside of part() (a bonus, a wheel, the cougar, the wave) is never hurried. The reels are the same for a big win and for nothing: how they stop tells nobody anything.
// LAGS: who only watches a player whose plays come faster than they can be shown here
export const FAST = { least: 0.28, step: 0.05, all: 0.2, rate: 5, big: 10, ring: 0.22, gap: 0.1, read: 0.45 }, LAGS = { least: STOP.least, step: STOP.step, all: STOP.all, rate: STOP.rate, big: 1e9, ring: 0.22 };   // ring: s before the same sound may come again in a hurried count; gap: s to the next spin after nothing, read: after a win
export class Stage {
  constructor() { this.T = 0; this.waits = []; this.fast = false; this.on = []; this.G = null; this.may = 0; this.rate = 1; this.early = -9; this.ran = 0; this.haste = null; this.x = 0; this.worth = null; this.real = 0; this.rung = new Map(); }   // (haste: null | FAST | LAGS; x: what this play pays, in bets; worth: what it has come to so far, where a look knows it)
  // how many times faster the time runs just now
  get pace() { return this.rate > 1 ? this.rate : this.haste && this.may && !this.G && !this.fast && (this.worth ?? this.x) < this.haste.big ? this.haste.rate : 1; }
  // may this sound be heard now: a count he has clicked away is mute, a hurried one never says the same twice in one breath
  hears(n) { if (this.rate > 1) return !!this.loud; if (this.pace === 1) return true; if (this.real - (this.rung.get(n) ?? -9) < this.haste.ring) return false; this.rung.set(n, this.real); return true; }
  wait(s) { return this.fast ? Promise.resolve() : new Promise((r) => this.waits.push([this.T + s, r])); }
  // f(u 0..1) every frame for s seconds
  go(s, f) { if (this.fast) { f(1); return Promise.resolve(); } return new Promise((r) => this.on.push({ t0: this.T, s: Math.max(1e-3, s), f, r })); }
  step(dt) { this.real += dt; if (this.G) this.turn(dt); dt *= this.pace; this.T += dt; const W = this.waits; this.waits = W.filter((w) => w[0] > this.T); for (const w of W) if (w[0] <= this.T) w[1](); const O = this.on; this.on = []; for (const o of O) { const u = Math.min(1, (this.T - o.t0) / o.s); o.f(u); if (u >= 1) o.r(); else this.on.push(o); } }
  rush() { this.fast = true; this.rate = 1; const G = this.G; this.G = null; for (const w of this.waits.splice(0)) w[1](); for (const o of this.on.splice(0)) { o.f(1); o.r(); } if (G) { for (const q of G.L) if (!q.over) { q.f(1); if (!q.struck && q.hit) q.hit(); } G.r(); } }
  // A spin of reels that stop one after another -> a promise: all of them stand. Each: { secs: when it stands, f(u) as in go(), at(d, struck): put it d cells before its place (under 0: past it; struck: it has been there already), hit(slammed): it lands (the thud, what lands with it; slammed: it swings back by at()),
  //   tease: true, from, hold(): this one makes him wait: from so many s on its waiting begins (hold: lights, a drum roll), and a click stops it alone }
  reels(L) { this.ran++; if (this.fast) { for (const q of L) { q.f(1); if (q.hit) q.hit(); } return Promise.resolve(); } return new Promise((r) => { this.G = { L: L.map((q) => ({ ...q, k: null, won: 0, over: false, struck: false })), t: 0, r, want: this.T - this.early < STOP.early }; this.early = -9; }); }
  turn(dt) {
    const G = this.G; G.t += dt; if (G.want && G.t >= STOP.least) { G.want = false; this.slam(); }
    if (this.haste && !G.hurried && G.t >= this.haste.least) { const q = G.L.find((o) => !o.over && o.k === null); G.hurried = true; if (q && (!q.tease || q.haste)) this.slam(this.haste); }
    for (const q of G.L) {
      if (q.over) continue; if (q.hold && !q.held && q.k === null && G.t + q.won >= q.from) { q.held = true; q.hold(); }
      if (q.k === null || (q.k += dt) < 0) { const u = Math.min(1, (G.t + q.won) / q.secs); q.f(u); if (u >= 1) { q.over = true; if (q.hit) q.hit(); } continue; }
      if (q.k < STOP.run) { q.at(STOP.cells * (1 - q.k / STOP.run), false); continue; } if (!q.struck) { q.struck = true; if (q.hit) q.hit(true); }
      const b = Math.min(1, (q.k - STOP.run) / STOP.back); q.at(-STOP.kick * Math.sin(b * Math.PI) * (1 - b * 0.5), true); if (b >= 1) { q.over = true; q.at(0, true); }
    }
    if (this.G === G && G.L.every((q) => q.over)) { this.G = null; G.r(); }
  }
  slam(by = STOP) { // the next one that makes him wait, or all of them up to it
    const G = this.G, L = G.L.filter((q) => !q.over && q.k === null); if (!L.length) return false; if (G.t < STOP.least) { G.want = true; return true; }
    const n = L[0].tease ? 1 : (L.findIndex((q) => q.tease) + 1 || L.length + 1) - 1, end = L[n - 1].secs - L[n - 1].won, gap = Math.min(by.step, by.all / n), won = Math.max(0, end - (G.t + STOP.run + (n - 1) * gap)); L.forEach((q, i) => { if (i < n) q.k = -i * gap; else q.won += won; }); return true;   // (the rest comes earlier by as much, each still waits as long as it would have)
  }
  // what one may hurry through with a click: a sum that is counted, lines that light up, a small dance. (Hurried it is mute, unless `loud`: something that lands in it is heard.)
  // worth: how many bets it has come to with this (a look whose win grows step by step: FAST slows down where it gets big, not before)
  async part(f, loud = false, worth = null) { this.may++; this.loud = loud; this.worth = worth; try { return await f(); } finally { if (!--this.may) { this.rate = 1; this.worth = null; } } }
  get live() { return !!(this.G || this.may); }
  begin(early) { this.G = null; this.may = 0; this.rate = 1; this.ran = 0; this.worth = null; this.early = early ? this.T : -9; }
  // his click -> 'stop': a reel slams, 'skip': the show runs to its end, 'early': nothing turns yet, it is kept for what comes, 'late': all is on its way out already
  tap() { if (this.fast) return null; if (this.G && this.slam()) return 'stop'; if (this.may && !this.G && this.rate === 1) { this.rate = STOP.rate; return 'skip'; } if (!this.G && !this.may) this.early = this.T; return this.ran ? 'late' : 'early'; }
}
// one spot on this page, with a clock of its own. While nobody here looks at it (asleep) it doesn't move at all: the plays only change what it stands at. Looked at again it is caught up quickly, unseen, to where it is now
// in the middle of its play (wake), so whoever walks up finds the ball rolling, not a dead table.
export const LAG = 45, CALM = 1.2, OVER = 2;   // s: a play that began longer ago is not caught up, only its end is shown; how long a play of the crowd may still run when a player has come; how long a table's show may run over its time
const breath = async () => { for (let i = 0; i < 14; i++) await null; };
export class Machine {
  constructor(spot, game) { this.spot = spot; this.game = game; this.stage = new Stage(); this.view = null; this.q = []; this.now = null; this.awake = false; this.quiet = false; this.pend = null; this.was = null; this.at = 0; this.back = 0; this.past = null; this.hurry = 0; this.catching = 0; this.early = false; }   // (early: he clicked again before the keeper's word came: the reels stop at once)
  get busy() { return !!this.now || this.q.length > 0 || !!this.catching || !!this.pend; }
  add(p, t = 0) { // p: { show, who, pay, got, n, state, folk }; t: when it began, on the house's clock
    p.t = t; p.was = this.state; this.state = p.state; p.old = this.old; this.old = { bets: p.bets, n: p.n };
    if (!this.view || !this.awake || this.catching) { if (this.pend) { p.gap = true; if (this.done) this.done(this.pend); } this.pend = p; return; }   // (gap: what came before it was never acted here)
    if (p.folk && this.q.length && this.q[this.q.length - 1].folk) this.stage.rush();   // (never far behind)
    this.q.push(p); this.next();
  }
  async next() {
    if (this.now || !this.q.length || !this.view) return; const p = this.now = this.q.shift(); if (p.folk && this.view.shut && this.view.restore) this.view.restore(p.was ?? p.state); if (this.stale && p.was !== undefined && this.view.restore) { this.stale = false; this.view.restore(p.was); } this.stage.begin(this.early); this.early = false; if (this.began) this.began(p);   // (it was mended while nobody here looked)
    try { await this.view.play(p.show, p.who, p); } catch (err) { console.error('[bay] play', this.spot, err); }
    if (this.stage.fast) { this.stage.fast = false; if (this.view.restore) this.view.restore(this.q.length ? p.state : this.state ?? p.state); } if (this.stale && !this.q.length && this.view.restore) { this.stale = false; this.view.restore(this.state); } this.hurry = 0; this.now = null; if (this.done) this.done(p); this.next();
  }
  // a player has come and the crowd's play is over: what still runs may run out for a moment, then it stands as the keeper says
  clear(state) { this.state = state; this.q = this.q.filter((p) => !p.folk); if (this.pend && this.pend.folk) { this.pend = null; if (this.view && !this.now) this.view.restore && this.view.restore(state); } if (this.now && this.now.folk) this.hurry = this.stage.T + CALM; else if (this.view && !this.now && this.view.restore) this.view.restore(state); }
  put(state) { this.state = state; if (this.view && !this.busy && this.view.restore) this.view.restore(state); else if (this.view) this.stale = true; }   // (stale: the whole state came anew while something was still acted out: what is acted next starts from it)
  // A TABLE'S SHOW NEVER RUNS INTO THE NEXT BETS (his 31 Dec: "the buy in phase dont even exist"). p.until: when the keeper has it over, p.at: when the bets after it close (0: none, a step in the middle of something). Late by more than OVER s (this page has had no time for it) it ends at once
  // and the table stands as the keeper says; a step only when more wait behind it.
  onTime(now) { const p = this.now; if (!p || this.game.seats < 2 || this.game.live || this.catching || !this.awake || this.stage.fast || !(p.until > p.t)) return; if (now - p.until > (p.at ? OVER : this.q.length ? OVER * 3 : 1e9)) this.jump(); }
  jump() { for (const o of this.q.splice(0)) if (this.done) this.done(o); if (this.pend) { if (this.done) this.done(this.pend); this.pend = null; } if (this.now) { this.stale = true; this.stage.rush(); } else if (this.view && this.view.restore) this.view.restore(this.state); }
  frame(dt, t) { if (!this.view || !this.awake || this.catching) return; if (dt > 0.25) { const k = Math.min(8, Math.ceil(dt / 0.25)); for (let i = 0; i < k; i++) this.frame(dt > 2 ? 0.25 : dt / k, t); return; } this.stage.step(dt); if (this.hurry && this.now && this.stage.T > this.hurry) this.stage.rush(); if (!this.busy && this.view.idle) this.view.idle(dt, t); this.view.frame(dt, t); }
  sleep(now) { if (this.now && this.now.folk && this.gone) this.gone(this.now); this.awake = false; this.at = now; }
  async wake(now, t) { // now: the house's clock; t: what the view's frame is given
    if (this.awake || this.catching) return; this.awake = true; if (!this.view) { this.awake = false; return; } if (this.away) { this.away = false; if (this.game.seats > 1 && !this.game.live) { this.jump(); return; } }   // (back from another window: a table is at once as it is now, nothing is caught up before his eyes)
    this.catching = 1; this.quiet = true; let p = this.pend, lag = now - this.at; this.pend = null;
    try {
      if (this.view.wake && lag > 0.5 && !this.now) { this.view.wake(); this.stage.rush(); for (let i = 0; i < 12; i++) await breath(); this.stage.fast = false; }   // (something of its own ran between the plays: it starts anew by the clock)
      if (p && this.now) { for (const o of this.q.splice(0)) if (this.done) this.done(o); this.stage.rush(); for (let i = 0; i < 40 && this.now; i++) await breath(); }   // (what stood still in the middle is long over, and so is what waited behind it: begun now it would still run when the table is laid anew for p)
      if (p) { lag = now - p.t; if (lag > LAG || lag < 0) { this.view.restore && this.view.restore(this.state); if (this.done) this.done(p); lag = 0; }
        else { // the time before it first (the crowd's chips come onto the cloth), then the play itself
          if (p.was && this.view.restore) this.view.restore(p.was); if (this.game.seats > 1 && !this.game.steps && !(p.was && this.game.open && !this.game.open(p.was))) { this.past = { state: p.was, bets: p.bets || [], n: p.n - 1, at: p.t }; for (let s = 14; s > 0; s -= 0.5) { this.back = lag + s; this.view.frame(0.5, t); this.stage.step(0.5); } this.back = 0; this.past = null; } this.q.push(p); this.next(); } }
      else if (this.now && lag > LAG) { this.stage.rush(); for (let i = 0; i < 40 && this.now; i++) await breath(); lag = 0; } else if (!this.now) lag = 0;
      let t0 = performance.now(); for (let s = lag; s > 0 && this.now; s -= 0.1) { await breath(); this.stage.step(Math.min(0.1, s)); this.back = Math.max(0, s - 0.1); this.view.frame(Math.min(0.1, s), t); if (performance.now() - t0 > 6) { await new Promise((r) => setTimeout(r, 4)); t0 = performance.now(); } }
    } catch (err) { console.error('[bay] wake', this.spot, err); }
    this.back = 0; this.past = null; this.quiet = false; this.catching = 0; if (this.pend) { const q = this.pend; this.pend = null; if (q.gap) this.stale = true; this.q.push(q); this.next(); }   // (a hand of cards comes in steps: with one of them missing the next one starts from how the table stood)
  }
}

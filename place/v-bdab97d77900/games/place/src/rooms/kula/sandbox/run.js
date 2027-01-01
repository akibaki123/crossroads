// ONE PAGE'S OWN COPY of it, run up to now. A change is always a moment old when it gets here: then the World goes back to before it and comes forward again, so it falls on the same tick everywhere.
// What is drawn never jumps: where a body is suddenly elsewhere (a late change, a new distance, all put back) it glides over.
import { World, HZ, DT, GRID, FEEL, lit } from './world.js';
import { tickAt, opening, CAP } from './share.js';
const BACK = 60, GLIDE = 0.3, HOME = 0.7;                              // ticks between two places to go back to; s: how softly it glides
export class Run {
  constructor() { this.w = null; this.z = 0; this.q = 0; this.bn = -1; this.saves = []; this.grids = new Map(); this.seen = new Map(); this.told = []; this.sent = null; this.hands = new Map(); this.t = null; this.at = 0; this.stats = { back: 0, healed: 0, steps: 0 }; }
  load(S) { this.w = World.unpack(S.b); this.w.ev = []; this.saves = [this.w.copy()]; this.grids.clear(); this.grids.set(S.b.n, JSON.stringify(S.b)); this.bn = S.b.n; this.q = S.q; }
  // up to tick `to`
  catchUp(S, to) {
    if (!this.w || this.z !== S.z) { if (this.z !== S.z) { this.told = []; this.sent = null; } this.z = S.z; this.load(S); }
    if (S.b.n !== this.bn) { const mine = this.grids.get(S.b.n); if (mine && mine === JSON.stringify(S.b)) { this.bn = S.b.n; this.saves = this.saves.filter((s, i, L) => s.n >= S.b.n || (L[i + 1] ? L[i + 1].n > S.b.n : true)); for (const n of this.grids.keys()) if (n < S.b.n) this.grids.delete(n); } else { if (mine) this.stats.healed++; this.load(S); } }
    let first = Infinity; for (const e of S.e) if (e.q > this.q) first = Math.min(first, e.n); if (first < this.w.n) this.rewind(S, first); this.q = S.q;
    if (this.w.n - to > 12) this.rewind(S, Math.floor(to));
    const w = this.w; let i = 0; while (i < S.e.length && S.e[i].n < w.n) i++;
    while (w.n < to) { if (w.n % BACK === 0 && this.saves[this.saves.length - 1].n < w.n) { this.saves.push(w.copy()); if (this.saves.length > 40) this.saves.shift(); } while (i < S.e.length && S.e[i].n === w.n) w.apply(S.e[i++]); w.step(); this.stats.steps++; if (w.n % GRID === 0) { this.grids.set(w.n, JSON.stringify(w.pack())); if (this.grids.size > 12) this.grids.delete(this.grids.keys().next().value); } }
  }
  // back to the last place kept before tick n (n itself is kept as it was before its changes)
  rewind(S, n) { while (this.saves.length > 1 && this.saves[this.saves.length - 1].n > n) this.saves.pop(); const s = this.saves[this.saves.length - 1]; if (s.n > n) { this.load(S); return; } const ev = this.w.ev; this.w = s.copy(); this.w.ev = ev.filter((e) => e.n <= s.n); for (const g of [...this.grids.keys()]) if (g > s.n) this.grids.delete(g); this.stats.back++; }

  // --- WHAT TO DRAW at the house's time t. home: where trip.js has them ([{ id, x, y, z, r }] from its middle C): from there they set off, and there they glide when all is put back
  frame(S, t, home = null) {
    const dt = this.t == null ? 0 : Math.min(0.2, Math.max(0, t - this.t)); this.t = t; const out = { on: !!S, tick: 0, bodies: [], clouds: [], waves: [], ev: [], lost: [], rate: 1 };
    if (!S) { this.w = null; this.z = 0; this.saves = []; const k = Math.exp(-dt / HOME); for (const h of home || []) out.bodies.push(this.show(h.id, h, h.r, k, null)); this.forget(out.bodies); return out; }
    const at = tickAt(S, t), run = this.z === S.z ? Math.min(0.8, Math.max(0, at - this.at) * DT) : 0; this.at = at; this.catchUp(S, Math.floor(at)); out.rate = S.c.r; const w = this.w; out.lost = w.o; const f = (at - w.n) * DT, k = Math.exp(-dt / GLIDE); out.tick = at;
    for (const b of w.b) out.bodies.push(this.show(b.id, { x: b.x + b.vx * f, y: b.y + b.vy * f, z: b.z + b.vz * f }, b.r, k, b, run)); this.forget(out.bodies);
    for (const c of w.d) { const h = c.h ? this.seen.get(c.h) : null, s = (at - c.n) * DT; out.clouds.push({ c, secs: s, host: h || { x: c.x + c.vx * s, y: c.y + c.vy * s, z: c.z + c.vz * s, r: c.a } }); }
    for (const v of w.w) out.waves.push({ k: v.k, x: v.x, y: v.y, z: v.z, p: v.p, r: (at - v.n) * DT * FEEL.SHOCK });
    // what has just happened, each thing once, also if it was worked out twice; nothing that is long over (who comes late hears no old bangs)
    for (const e of w.ev) { if (at - e.n > HZ * Math.max(1, S.c.r)) continue; if (this.told.some((o) => o.k === e.k && o.a === e.a && o.b === e.b && Math.abs(o.n - e.n) < HZ)) continue; this.told.push(e); out.ev.push(e); } if (this.told.length > 60) this.told.splice(0, 30); w.ev = w.ev.filter((e) => at - e.n < HZ * 8);
    return out;
  }
  show(id, p, r, k, b, dt = 0) {
    let v = this.seen.get(id); if (!v) { v = { id, x: p.x, y: p.y, z: p.z, r, dx: 0, dy: 0, dz: 0, px: p.x, py: p.y, pz: p.z, vx: 0, vy: 0, vz: 0 }; this.seen.set(id, v); }
    // (how far it is from where its own speed would have brought it: that is a jump, and becomes a glide)
    const far = 0.03 + (b ? Math.hypot(b.vx, b.vy, b.vz) * 0.5 : 0) * dt, jx = v.px + v.vx * dt - p.x, jy = v.py + v.vy * dt - p.y, jz = v.pz + v.vz * dt - p.z; if (Math.hypot(jx, jy, jz) > far) { v.dx += jx; v.dy += jy; v.dz += jz; } v.dx *= k; v.dy *= k; v.dz *= k; const hand = this.hands.get(id); if (hand) { v.dx = hand.x - p.x; v.dy = hand.y - p.y; v.dz = hand.z - p.z; } v.px = p.x; v.py = p.y; v.pz = p.z; v.vx = b ? b.vx : 0; v.vy = b ? b.vy : 0; v.vz = b ? b.vz : 0;
    v.x = p.x + v.dx; v.y = p.y + v.dy; v.z = p.z + v.dz; v.r = r + (v.r - r) * k; v.k = b ? b.k : null; v.m = b ? b.m : 0; v.times = b ? b.m / b.m0 : 1; v.hot = b ? b.hot : 0; v.lit = b ? lit(b) : id === 'sunce'; v.craters = b ? b.cr : NONE; v.born = b ? b.born : 0; v.of = b ? b.of : id === 'mesec' ? 'zemlja' : null; return v;
  }
  // while somebody has a body in his hand it is drawn there (for the eye only: its pull is still where it was). p null: let go
  hold(id, p) { if (p) this.hands.set(id, p); else this.hands.delete(id); }
  forget(L) { if (this.seen.size > L.length) { const has = new Set(L.map((b) => b.id)); for (const id of this.seen.keys()) if (!has.has(id)) this.seen.delete(id); } }

  // --- what this page sends: a change (day, drift: what build.js gives bodiesAt; only the first change of all needs them), and now and then the World as it stands (one page is enough, more do no harm)
  act(S, m, day, drift) { return S ? { ...m, z: S.z } : { ...m, ...opening(day, drift) }; }
  mark(S, t) {
    if (!S || !this.w || this.z !== S.z || this.bn !== S.b.n || this.q !== S.q) return null; const at = tickAt(S, t), still = at >= S.b.n + CAP; let g = 0; for (const n of this.grids.keys()) if (n > g && n <= this.w.n - (still ? 0 : BACK)) g = n;
    if (g - S.b.n < GRID * (S.e.length > 60 ? 1 : 2) || (this.sent && this.sent.n === g && t - this.sent.t < 2)) return null; this.sent = { n: g, t }; return { k: 'mark', z: S.z, q: S.q, b: JSON.parse(this.grids.get(g)) };
  }
}
const NONE = [];

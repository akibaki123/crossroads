// The coin pusher's money: a CLOSED POT. No chance pays anything here: what falls into the bowl is his at once (his 29 Dec: who last let a coin go, sitting there or just up; nobody known: the sea's), what falls off the sides is the sea's, and every coin that lies in the chest somebody put in. Pure but for the physics (pool.js).
//   always, in coins:   start + put = got + bag + purse + what lies in the chest (a pearl counts as the 15 coins that paid for it)
// put: players' coins in; got: into players' bowls; bag: the sea's; purse: that part of the sea's which it brings back as a pearl, a tooth, a compass, only once it is full.
// start: the pirate's own loot, there once, when the house is new. The crowd plays with coins out of the bag and what falls while it plays goes back into it: it only moves the pot's own coins about.
//   state { pile: the chest as of step sn (pack), run: null | { t0 } the house's time of step 0, sn, inn: [[id, x, roll, kind, step], ...] and gone: [id, ...] since then, id, start, put, got, bag, purse, odd, next, folk, fq }
// The keeper steps the real pile (live.tick, or its own page's picture: Keep.to); every other page steps one of its own, told of each coin and its step, and every wave begins for all of them with the same `pile` (and `mv`: what was still moving).
import { Pile, RAPIER, load, pack, unpack, worth, WAVE, HZ, KINDS, IDS } from './pool.js';
import { LOOT } from './loot.js';
export const COIN = 5, SHARE = [3, 8], LYING = 3, BAG = 60, NEAR = 8;   // money in a coin; of 8 coins lost by players the sea keeps 3 for good; so many special things lie there at most; the bag at the start; s after nobody is near it all stops
let loot = null; const lootWorth = () => loot ?? (loot = worth(unpack(LOOT)));
export const start = () => ({ pile: LOOT, mv: [], run: null, sn: 0, inn: [], gone: [], id: 1000, start: lootWorth() + BAG, put: 0, got: 0, bag: BAG, purse: 0, odd: 0, next: 1, folk: false, fq: 0, fx: 0 });
export const okOn = (on) => !!on && Number.isFinite(on.x) && Math.abs(on.x) <= 1 && (on.r === 0 || on.r === 1);
// what isn't where it should be, in coins (always 0)
export const wrong = (S, inChest) => S.start + S.put - S.got - S.bag - S.purse - inChest;
export const chest = (S) => { const out = new Set(S.gone); return worth(unpack(S.pile).filter((c) => !out.has(c.id))) + S.inn.reduce((s, q) => s + (out.has(q[0]) ? 0 : KINDS[q[3]].worth), 0); };

// a pile that runs by the house's clock
export class Runner {
  constructor(S) { this.P = new Pile(unpack(S.pile), S.sn, S.mv); this.t0 = S.run.t0; this.q = []; this.out = []; this.hits = []; this.seen = []; this.snap = null; const gone = new Set(S.gone); for (const c of [...this.P.L]) if (gone.has(c.id)) this.P.gone(c); for (const q of S.inn) if (!gone.has(q[0])) this.q.push(q); }
  step() { const P = this.P; if (P.n % WAVE === 0 && this.snap !== null && this.snap.n !== P.n) { this.snap = { n: P.n, pile: pack(P.list()), mv: P.moving() }; this.anew(this.snap); return this.step(); } for (let i = this.q.length - 1; i >= 0; i--) if (this.q[i][4] <= P.n + 1) { const [id, x, r, k] = this.q[i]; this.q.splice(i, 1); if (!P.by.has(id)) P.drop(id, x, r, k); } P.step(); if (P.out.length) { const L = P.out.splice(0); this.out.push(...L); this.seen.push(...L); if (this.seen.length > 80) this.seen.splice(0, 40); } if (P.hits.length) { this.hits.push(...P.hits.splice(0)); if (this.hits.length > 60) this.hits.splice(0, 30); } }
  // as far as time t, at most `most` steps; true: it is there
  to(t, most = 40, before = null) { const n = Math.floor((t - this.t0) * HZ + 1e-6); let k = 0; while (this.P.n < n && k < most) { if (before) before(); this.step(); k++; } return this.P.n >= n; }
  // the pile of step n as the keeper wrote it, built from nothing; the picture glides over what little was different. -> how far off the farthest coin was, m (9: one more or one less)
  anew({ n, pile, mv }, inn = null) { const old = this.P, L = unpack(pile), P = this.P = new Pile(L, n, mv); let far = old.n === n && old.L.length !== L.length ? 9 : 0; for (const c of P.L) { const o = old.by.get(c.id); if (!o) continue; const d = [0, 1, 2].map((i) => o.z[i] + (o.o ? o.o[i] : 0) - c.z[i]), l = Math.hypot(...d); if (l > 3e-4) c.o = d; if (old.n === n) far = Math.max(far, l); } old.dispose(); if (inn) for (const q of inn) if (q[4] > n && !this.q.some((o) => o[0] === q[0])) this.q.push(q); return far; }
  dispose() { this.P.dispose(); }
}
export const KEEP = { run: null, at: -99 };   // (the keeper's pile, for the picture on the keeper's own page: one pile there, not two)

export const live = {
  now: true,   // (a coin is let go the moment it is paid, not at the next tick)
  tick(rng, M, t, own, here = null) {
    void here; const S = M.state, full = () => [{ e: { what: 'pile', full: 1 } }]; if (S.fq && !RAPIER) S.fq = 0; if (M.seats[0] || M.bets.length) own.near = t; const want = own.near !== undefined && t - own.near < NEAR && t >= own.near - 1;
    if (own.run && (!S.run || own.run.t0 !== S.run.t0)) { own.run.dispose(); own.run = KEEP.run = null; }   // (another evening was loaded)
    if (!own.run) { if (!want) { S.fq = 0; return []; } if (!RAPIER) { load(); return []; }
      // it begins where it was left; if anything of it was lost on the way (the keeper's page went in the middle of a wave), it is made good here, to the last coin
      S.run = { t0: Math.round((t - S.sn / HZ) * 1000) / 1000 }; own.run = KEEP.run = new Runner(S); own.run.snap = { n: S.sn, pile: S.pile, mv: S.mv }; let d = wrong(S, chest(S)); while (d > 0) { const q = fall(S, own, (rng.next() * 2 - 1) * 0.6, 0, 0, d); S.inn.push(q); own.run.q.push(q); d--; } if (d < 0) S.bag += d; KEEP.at = t; return full(); }
    KEEP.at = t; const R = own.run, D = [], o = {}; if ((t - R.t0) * HZ - R.P.n > 150) { R.t0 = Math.round((t - R.P.n / HZ) * 1000) / 1000; S.run = { t0: R.t0 }; o.full = 1; }   // (the page slept: it goes on from where it was)
    const drop = (x, r, k, i = D.length) => { const q = fall(S, own, x, r, k, i); D.push(q); R.q.push(q); S.inn.push(q); };
    for (const b of M.bets) { S.put += b.n / COIN; S.folk = false; drop(b.on.x, b.on.r, 0); } M.bets = [];
    if (M.seats[0]) { S.fq = 0; S.folk = false; } for (; S.fq > 0; S.fq--) if (S.bag > 0) { S.bag--; S.folk = true; drop(S.fx, 0, 0, 7); }   // (thrown in from where he stands: seven times five steps in the air)
    R.to(t); let got = 0; const his = M.seats[0] || own.his; if (M.seats[0]) own.his = M.seats[0]; const fell = R.out.splice(0);
    for (const c of fell) { const w = KINDS[c.k].worth; S.gone.push(c.id); if (c.to === 'bowl') { if (S.folk || !his) S.bag += w; else { S.got += w; got += w; } } else if (c.k) S.purse += w; else if (S.folk) S.bag++; else { S.odd = (S.odd + SHARE[0]) % SHARE[1]; if (S.odd < SHARE[0]) S.bag++; else S.purse++; } }
    if (R.snap.n !== S.sn) { // a wave is over: the pile as it lay when the next one began
      const at = R.snap.n; S.sn = at; S.pile = R.snap.pile; S.mv = R.snap.mv; const inPile = new Set(unpack(S.pile).map((c) => c.id)); S.inn = S.inn.filter((q) => !inPile.has(q[0]) && !S.gone.includes(q[0])); S.gone = S.gone.filter((id) => inPile.has(id)); o.full = 1;
      if (S.purse >= KINDS[S.next].worth && R.P.L.filter((c) => c.k).length < LYING) { S.purse -= KINDS[S.next].worth; drop((rng.next() * 2 - 1) * 0.45, 0, S.next); S.next = 1 + S.next % (KINDS.length - 1); }
    }
    if (!want && R.P.still && !R.q.length) { S.pile = pack(R.P.list()); S.mv = []; S.sn = R.P.n % WAVE; S.inn = []; S.gone = []; S.run = null; R.dispose(); own.run = KEEP.run = null; return full(); }
    if (!D.length && !o.full && !got) return []; return [{ e: { what: 'pile', ...o, d: D.length ? D : undefined, got: got || undefined }, pay: got ? [[his, got * COIN]] : [] }];
  },
  bet(M, b) { return M.bets.length < 40 ? b : null; },
  ask(rng, who, v, M, t, own) { if (v && v.near) own.near = t; return null; },   // (somebody's page sees it: it runs)
  wake(M) { M.state.run = null; const back = M.bets.map((b) => [b.who, b.n]); M.bets = []; return back; },
};
function fall(S, own, x, r, k, i) { S.id = (S.id + 1) % IDS; while (own.run && own.run.P.by.has(S.id)) S.id = (S.id + 1) % IDS; return [S.id, Math.round(x * 1000) / 1000, r, k, own.run.P.n + 1 + (i ? i * 5 : 0)]; }
// somebody of the crowd lets one go (keeper.js K.play); what comes of it the pile says
export const roll = (rng, bet, S) => { const x = Math.round((rng.next() * 2 - 1) * 650) / 1000; return { pay: 0, show: { x }, state: { ...S, fq: Math.min(3, (S.fq || 0) + 1), fx: x } }; };

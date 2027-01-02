// THE KEEPER: the one place where results are rolled, gold moves, seats are given and big events wait their turn. Pure (no page, no clock of its own), so the check runs whole evenings in Node.
// Every page has the whole state S; only the page that keeps the house calls ask() and tick(). What they give back ("did") goes to every page in one order and is put in with apply().
//   S.gold  { who: n }      S.m  { <spot>: { state, seats: [who | null], n, last, bets, at, until } }      S.ev  { on: { key, until } | null, q: [{ key, secs }], old: [key] }
// n counts the plays of a machine: a play names the n it was made on, so a double click, or an ask sent again after the keeper changed, never plays twice.
//
// A machine for one (seats: 1) holds no gold (his 29 Dec): a bet comes out of his pocket, a win is in it the moment it is rolled. What he hasn't SEEN yet the page keeps out of the number it shows (main.js, unseen). `leave(state, 0) -> { state, back }`: he gets up
// in the middle of something that is his (a win he could still gamble): back goes home with him. (An evening saved before that may still hold `credit`: K.load and the next one who sits down are given it.)
// A table (seats: n) pays pockets; its bets wait `wait` seconds and are rolled together.
// A table that runs by itself (g.live, the plane): live.tick(rng, M, now, own, here) every tick, live.bet(M, bet) lays one, live.ask(rng, who, v, M, now, own) from anywhere, no seat needed; they change M and give { e, pay }.
// A table with `auto` goes round by itself from the first second, player or none: after every show bets are open for `wait` s (M.at: when they close), then it is rolled with whatever lies there.
// roll gets a fourth thing, { folk: [chairs people of the crowd sit on] }; null from it: nobody there at all, nothing happens this time.
// A machine for one that no player holds is played by the crowd (folk.js says when: K.play, K.clear). M.folk = { n: their bet } while what stands in it is theirs: no gold moves, nothing falls into it, and before a player is on,
// their bonus is played to its end at once. What a player left in it (gold, a running bonus) keeps the crowd away (K.held).
// `own` is the keeper's alone (OWN): what is in it goes into no message, no save and no snapshot. Whoever takes the house over starts with an empty one. That is where a secret lives until it happens.
import { Cheats } from '../../watch/cheat.js';
import { playGold } from './gold.js'; import { PARE } from './pare.js'; import { createRule } from './mooch.js';
import { radioRule } from '../../sound/radio-rule.js';   // (the town's own radio, S.radio: { on, st, vol }, the same for everybody here and none of the house's)
import { createBook, put as putSlips, start as noSlips } from '../../lucky6/book.js';   // (the slips of SREĆNIH 6: S.l6; they are the person's, he carries them about: no table holds them)
import * as Floor from '../../drops/rule.js';   // (what lies on the town's floor: S.drops; thrown out of a pocket, picked up into one, in the same breath as it goes to everybody)
//
// WHERE THE HOLOGRAM WATCH MAY BE USED (`cheat: { caught(S, seat, by, hid), wrong(S, by, at, hid), lifted(S, hid, seat) }`; poker): ../../watch/cheat.js judges, on this page alone. ask { k: 'point', m, at: who }. What somebody has lifted is told to the one who looks at him in his
// hologram (and who sits beside that one and sees it) and to nobody else: `spy: { who: { m, v } }`, on the line as `own` is. K.holo(id): what the house knows of his watch. Caught: { k: 'out' }, his own page lets him fall (bay/main.js).
// A table of STEPS (`steps: true`; poker): money lies on it as the players' own chips and one step follows another on the keeper's clock. No bets; instead the game has
//   next(rng, state, hid, { here: [is a player on chair s], folk: [{ seat, id }] | null, over })   asked whenever the last show is over -> as `move`, or null: nothing to do; over: the one whose turn it is has let his `late` run out
//   leave(state, seat) -> { state, back }     he gets up or is gone: back goes into his pocket
// What roll and move may say besides: hid: what ONLY this page may know (it is in no copy, no save, on no line; a new keeper starts without: next gets undefined); own: { <seat>: data } told to that player and to nobody else (own(state, hid, seat):
// the same again, if he asks); fresh: a new round, whoever sits there now is paid by it; quiet: no show, no turn is over; soon: s, the show is cut short.
const copy = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const RADIO = () => ({ on: 1, st: 0, vol: 3 });
export const spotsOf = (g) => (Array.isArray(g.spot) ? g.spot : [g.spot]);
export const EVENTS = { quakeEvery: 1200, gap: 3, keep: 40 };   // s: at least so long between two earthquakes; between any two big events; how many old names are remembered

export function createKeeper({ games, rng, now, gold = playGold(), onBet = () => {}, wall = () => Date.now() / 1000 }) {   // (wall: the real time in s; only the draws of SREĆNIH 6 go by it: they run while nobody is here)
  const G = {}; for (const g of games) for (const s of spotsOf(g)) G[s] = g;
  const K = { S: { gold: {}, m: {}, ev: { on: null, q: [], old: [] }, cues: [], drops: Floor.start(), radio: RADIO(), l6: noSlips() }, games: G, gold, hid: {}, folk: () => null };   // (folk(spot): who of the crowd sits on its chairs, from this page)
  if (gold.use) gold.use(K.S.gold); const OWN = {}, mooch = createRule(); K.sitters = () => []; K.staffed = () => true; K.holo = () => null;
  const TABLES = () => Object.keys(G).filter((m) => G[m].cheat), sat = () => { const P = new Map(); for (const m of TABLES()) K.machine(m).seats.forEach((w, s) => { if (w) P.set(w, { table: m, seat: s }); }); return P; }; let spied = [], roundOf = {};
  const cheats = K.cheats = new Cheats({ now, holo: (id) => K.holo(id), secret: (id) => { const p = sat().get(id); return p ? G[p.table].cheat.lifted(K.machine(p.table).state, K.hid[p.table], p.seat) : null; }, tell: (id, x) => spied.push({ spy: { [id]: x } }) });   // (which chairs of a table people of the crowd sit on: the page says)
  const book = K.book = createBook({ S: () => K.S, gold, now, wall, onBet }), sellsSlips = (who) => Object.keys(G).some((m) => G[m].slips && K.S.m[m].seats.includes(who));
  const clockOf = (g) => (typeof g.wait === 'number' ? g.wait : g.clock ?? 12), self = (g) => g.seats > 1 && !!g.auto && !g.live;
  const fresh = (g) => ({ state: g.start ? copy(g.start()) : {}, seats: Array(g.seats).fill(null), n: 0, last: null, bets: [], at: 0, until: 0 });
  K.machine = (m) => { const g = G[m]; if (!g) return null; const M = K.S.m[m]; return M && M.seats.length === g.seats ? M : (K.S.m[m] = fresh(g)); };
  for (const m in G) K.machine(m);
  K.costOf = (m, n) => { const g = G[m], M = K.machine(m); return g.cost ? g.cost(n, M.state) : n; };      // (a free spin costs nothing, whoever presses)
  const seatOf = (M, who) => M.seats.indexOf(who);
  const slim = (M, e, g) => { const h = g && g.heavy && !e.full ? { ...M, state: { ...M.state } } : M; if (h !== M) for (const k of g.heavy) delete h.state[k]; const c = copy(h); if (e.k === 'play') delete c.last; return c; };   // (what fell last is the play's own show: not sent twice)
  // g.heavy: names of big things in the state (the pusher's two hundred coins); they go over the line only with an e that says `full`, else every page keeps what it has
  // all that is his at this moment, whatever happens to his page: his pocket, what stands in the machine he sits at, his chips on a table, bets that aren't rolled yet (the house keeps this for him: src/save.js)
  K.worth = (who) => { let n = gold.of(who); for (const m in K.S.m) { const g = G[m], M = K.S.m[m]; if (!g) continue; const s = M.seats.indexOf(who); if (s >= 0 && g.leave) { const R = g.leave(copy(M.state), s); n += (R && R.back) || 0; } if (g.live) { for (const [w, k] of g.live.wake(copy(M))) if (w === who) n += k; } else for (const b of M.bets) if (b.who === who) n += b.n; } return n; };
  const did = (m, e, who) => ({ m, M: m ? slim(K.S.m[m], e, G[m]) : undefined, g: Object.fromEntries(Object.values(who || []).filter(Boolean).map((w) => [w, gold.of(w)])), e });
  const no = (who, why, m) => [{ e: { k: 'no', who, why, m } }];
  const okBet = (g, n) => Number.isSafeInteger(n) && n >= g.min && n <= g.max && n % (g.step || 1) === 0;

  const told = (m, { e, pay = [] }) => { for (const [w, n] of pay) if (n) gold.give(w, n, 'win ' + m); return did(m, { k: 'live', ...e }, pay.map((p) => p[0])); };
  const runs = (m, here) => G[m].live.tick(rng, K.machine(m), now(), OWN[m] || (OWN[m] = {}), here).map((q) => told(m, q));
  // the house was shut and is opened again (its clock starts anew): what lay on such a table undecided goes back
  K.wake = () => { delete K.S.l6.t0; for (const m in K.S.m) if (G[m] && G[m].live) { OWN[m] = {}; for (const [w, n] of G[m].live.wake(K.S.m[m])) gold.give(w, n, 'back ' + m); } };
  function getUp(m, who, lost) {   // lost: his line broke, or something took him from his seat
    const M = K.machine(m), s = seatOf(M, who); if (s < 0) return null; M.seats[s] = null;
    let n = 0; if (G[m].leave) { const R = G[m].leave(copy(M.state), s); if (R) { M.state = R.state; if (R.back) gold.give(who, R.back, 'up ' + m); if (G[m].seats === 1) n = R.back || 0; } }   // (the reels and a running bonus stay as they are for whoever comes next)
    return did(m, { k: 'up', who, seat: s, lost: !!lost, n }, [who]);
  }
  function rolled(m, who, R, cost, n = 0) {
    const g = G[m], M = K.S.m[m]; if (!R || !Number.isSafeInteger(R.pay) || R.pay < 0) throw new Error(`${g.id}: roll must give a whole pay, not ${R && R.pay}`);
    M.n++; if (R.state !== undefined) M.state = copy(R.state); M.last = copy(R.show) ?? null; if (R.pay) gold.give(who, R.pay, 'win ' + m);
    return did(m, { k: 'play', who, n: M.n, show: copy(R.show), pay: R.pay, cost, bet: n }, [who]);
  }
  // somebody asks for something -> what happened, for every page
  K.gift = (who, n, pare) => { gold.open(who); return gold.give(who, n, 'cheat') ? [did(null, { k: 'gift', who, n, pare }, [who])] : []; };   // (core/cheat.js: only after his signature)
  K.ask = (who, a) => {
    const S = K.S, k = a && a.k;
    if (k === 'hi') { const out = []; for (const m in S.m) if (G[m]) { const d = getUp(m, who, true); if (d) out.push(d); } if (a.own && gold.put && Number.isSafeInteger(a.had) && a.had >= 0) gold.put(who, a.had); else gold.open(who, a.had); out.push(...book.hi(who, a.own ? a.l6 || [] : undefined)); out.push(did(null, { k: 'hi', who, h: a.h }, [who])); return out; }   // (come in, or come back after a refresh: he is on his feet)
    if (k === 'pare') return K.gift(who, PARE, 1);   // (the man at KASA: core/pare.js)
    if (k === 'mooch') { const e = mooch.ask(who, a, now()); return e ? [{ e }] : []; }   // (somebody of the crowd beside a player: core/mooch.js. No money)
    if (k === 'l6') return book.ask(who, a, sellsSlips(who));
    if (k === 'cue') { // a game or the place tells the crowd something: every page that acts it out says so, the first one counts
      if (typeof a.key !== 'string' || S.cues.includes(a.key)) return []; S.cues.push(a.key); if (S.cues.length > 60) S.cues.shift(); return [{ cue: a.key, e: { k: 'cue', what: a.what, at: a.at, s: a.s, spot: a.spot, who: a.who, yaw: a.yaw, hunt: a.hunt, wait: a.wait, every: a.every, to: a.to, r: a.r, secs: a.secs, out: a.out, t: now() } }];
    }
    if (k === 'event') { const E = S.ev, key = String(a.key).slice(0, 60); if ((E.on && E.on.key === key) || E.old.includes(key) || E.q.some((x) => x.key === key)) return []; if (/^quake/.test(key) && ((E.quake !== undefined && now() - E.quake < EVENTS.quakeEvery) || E.q.some((x) => /^quake/.test(x.key)))) { E.old.push(key); if (E.old.length > EVENTS.keep) E.old.shift(); return [{ ev: copy(E), e: { k: 'refused', key } }]; }   // (so soon after the last one there is none, not one twenty minutes later that nobody understands)
      E.q.push({ key, secs: Math.min(180, Math.max(1, +a.secs || 1)) }); return [{ ev: copy(E), e: { k: 'queued', key } }, ...K.tick()]; }
    // something took him from where he sat (a cougar, later the ice, a mammoth): he is up, what is his in a machine goes into his pocket, bets that lie on a table play out and pay him all the same
    if (k === 'taken') return Object.keys(S.m).filter((m) => G[m]).map((m) => getUp(m, who, true)).filter(Boolean);
    if (k === 'drop') { const c = Floor.clean({ ...a.c, p: who, toss: 1 }, now()); if (!c || Floor.known(S.drops, c.i)) return []; gold.open(who); if (!gold.take(who, c.v, 'drop')) return [{ e: { k: 'no', who, why: 'gold', i: c.i } }]; const R = Floor.drop(S.drops, c, now()); if (R.back) gold.give(R.back.p, R.back.v, 'back'); return [did(null, { k: 'drop', who, c: R.c, back: R.back ? R.back.i : undefined }, [who])]; }
    if (k === 'take') { const c = Floor.take(S.drops, a.i, who); if (!c) return []; gold.open(who); gold.give(who, c.v, 'floor'); return [did(null, { k: 'take', who, i: c.i, c }, [who])]; }   // (two hands on one coin: the first asked has it)
    if (k === 'radio') { if (!['pow', 'prev', 'next', 'vol'].includes(a.act)) return []; radioRule(S.radio, a.act, { v: a.v }); return [did(null, { k: 'radio', who, act: a.act, R: { ...S.radio } })]; }
    if (k === 'hit') { const c = Floor.turned(S.drops, { ...a, p: who }, now()); if (!c || typeof a.who !== 'string') return []; return [did(null, { k: 'hit', who0: who, i: c.i, p: who, who: a.who.slice(0, 60), part: a.part | 0, x: +a.x || 0, z: +a.z || 0, f: c.f, b: c.b, at: now() })]; }   // (the coin has met somebody: only he who threw it says so, drops/index.js)
    if (k === 'bring') { Floor.bring(S.drops, a); return [did(null, { k: 'bring', who, L: a.L, D: a.D })]; }
    const m = a && a.m, g = G[m]; if (!g) return no(who, 'none', m); const M = K.machine(m), seat = seatOf(M, who); gold.open(who);
    if (k === 'sit') {
      if (seat >= 0) return [did(m, { k: 'sit', who, seat }, [who])]; const s = Number.isInteger(a.seat) && M.seats[a.seat] === null ? a.seat : M.seats.indexOf(null); if (s < 0) return no(who, 'taken', m);
      const out = []; for (const o in S.m) if (o !== m && G[o]) { const d = getUp(o, who, false); if (d) out.push(d); } if (g.seats === 1 && clear(m)) out.push(did(m, { k: 'clear' })); M.seats[s] = who; const n = M.credit || 0; delete M.credit; if (n) gold.give(who, n, 'old ' + m); out.push(did(m, { k: 'sit', who, seat: s, n }, [who])); return out;
    }
    if (k === 'live' && g.live) { const out = runs(m), r = g.live.ask(rng, who, a.v, M, now(), OWN[m]); if (r) out.push(told(m, r)); return out; }
    if (seat < 0) return no(who, 'seat', m);
    if (k === 'up') return [getUp(m, who, false)];
    if (k === 'point' && g.cheat) { // he points at somebody at his table: that one has his watch out, or had a moment ago
      const P = sat(), at = P.get(a.at), how = at && at.table === m ? cheats.point(who, a.at, P) : null; if (!how) return []; const R = how === 'caught' ? g.cheat.caught(copy(M.state), at.seat, seat, K.hid[m]) : g.cheat.wrong(copy(M.state), seat, at.seat, K.hid[m]); if (!R) return []; const d = stepped(m, R, who);
      if (how === 'wrong') return [d, { e: { k: 'finger', who, at: a.at, n: R.n, m } }]; cheats.out(a.at); M.seats[at.seat] = null; d.M = slim(M, d.e, g); return [d, { e: { k: 'out', who: a.at, by: who, n: R.n, m, seat: at.seat } }]; }
    if (k === 'own') { const o = g.own && K.hid[m] ? g.own(M.state, K.hid[m], seat) : null; return o ? [{ own: { [who]: { m, v: o } } }] : []; }
    if (g.steps && k !== 'move') return [];
    // A table may also have (all left out: nothing changes): `stack: n` bets on the same thing lie on one heap, at most n; `bets: [{ n, on }, ...]` lays several at once, all or none; `back` takes some of it again (`back: true`: without the heaps)
    // (on, n, or all: true) while bets are open; `auto: s` so long after a round it goes on by itself, bets or none.
    // `clock: s` (with auto): the bets close so long after the last round, whoever bet when. A step of a bonus that several play at once gives `late: 'keep'`: the time for all of them runs on.
    if (g.seats > 1 && k === 'back' && (g.stack || g.back)) {
      if (a.n !== M.n) return []; const on = JSON.stringify(a.on); let sum = 0; for (const b of M.bets) if (b.who === who && (a.all || JSON.stringify(b.on) === on)) { const x = a.all ? b.n : Math.min(b.n, Math.max(0, Math.floor(+a.some || 0))); b.n -= x; sum += x; }
      if (!sum) return []; M.bets = M.bets.filter((b) => b.n > 0); gold.give(who, sum, 'back ' + m); if (!M.bets.length && !self(g)) M.at = 0; return [did(m, { k: 'back', who, seat, n: sum }, [who])];
    }
    if (g.seats > 1 && k === 'play' && (g.stack || a.bets)) {
      const L = Array.isArray(a.bets) ? a.bets : [a.bet]; if (!L.length || L.length > 160 || L.some((b) => !b || !okBet(g, b.n) || (g.okOn && !g.okOn(b.on)))) return no(who, 'bet', m); if (a.n !== M.n) return [];
      const next = copy(M.bets); let sum = 0; for (const { n, on } of L) { sum += n; const key = JSON.stringify(on), h = g.stack && next.find((b) => b.who === who && JSON.stringify(b.on) === key); if (h) h.n += n; else next.push({ seat, who, n, on: copy(on) }); if (g.stack && (h ? h.n : n) > g.stack) return no(who, 'full', m); }
      if (next.length > 600) return no(who, 'full', m); if (!gold.take(who, sum, 'bet ' + m)) return no(who, 'gold', m); onBet(m, sum); M.bets = next; if (!M.at) M.at = g.clock ? Math.max(now() + 3, M.until + g.clock) : Math.max(now() + (g.wait ?? 12), M.until); return [did(m, { k: 'bet', who, seat, n: sum }, [who])];
    }
    if (k === 'play') {
      const n = a.bet && a.bet.n; if (!okBet(g, n)) return no(who, 'bet', m); if (g.okOn && !g.okOn(a.bet.on)) return no(who, 'bet', m); if (a.n !== M.n) return [];
      if (g.live) { const out = runs(m), b = g.live.bet(M, { seat, who, n, on: copy(a.bet.on) }); if (!b) return out; if (!gold.take(who, n, 'bet ' + m)) return [...out, ...no(who, 'gold', m)]; onBet(m, n); M.bets.push(b); out.push(did(m, { k: 'bet', who, seat, n }, [who])); return g.live.now ? [...out, ...runs(m)] : out; }
      if (g.seats > 1) { if (M.bets.length > 200 || (g.most && M.bets.reduce((s, b) => s + (b.who === who ? b.n : 0), n) > g.most)) return no(who, 'bet', m); if (!gold.take(who, n, 'bet ' + m)) return no(who, 'gold', m); onBet(m, n); M.bets.push({ seat, who, n, on: copy(a.bet.on) }); if (typeof g.wait === 'function') { const w = Math.max(now() + g.wait(M), M.until); M.at = self(g) && M.at ? Math.max(Math.min(M.at, w), now() + 3) : w; }   // (whoever lays a chip always has 3 s for the next one, however late he came)
      else if (!M.at) M.at = Math.max(now() + (g.wait ?? 12), M.until); return [did(m, { k: 'bet', who, seat, n }, [who])]; }
      const cost = K.costOf(m, n); if (cost && !gold.take(who, cost, 'bet ' + m)) return no(who, 'gold', m); if (cost) onBet(m, cost);
      return [rolled(m, who, g.roll(rng, { n, on: a.bet.on }, copy(M.state)), cost, n)];
    }
    if (k === 'move' && g.move) { // a decision inside a play (pick a chest, one more card): no bet, or one the game asks for itself (cost)
      if (a.n !== M.n) return []; if (g.seats > 1 && !g.steps && M.whose && M.whose[seat] !== who) return no(who, 'move', m); const cost = g.moveCost ? g.moveCost(a.v, M.state, seat) : 0; if (cost == null) return no(who, 'move', m);
      if (cost && !gold.take(who, cost, 'bet ' + m)) return no(who, 'gold', m);
      const R = g.move(rng, a.v, copy(M.state), seat, K.hid[m]); if (!R) { if (cost) gold.give(who, cost, 'back ' + m); return no(who, 'move', m); }
      if (g.seats === 1) return [rolled(m, who, R, cost)]; if (g.steps) return [stepped(m, R, who)]; return [tablePays(m, R, M.whose || M.seats, 'play')];
    }
    return [];
  };
  // ---- the crowd at a machine for one
  const goes = (g, S) => (g.cost ? g.cost(g.min, S) === 0 : false) || (g.pilot ? g.pilot(copy(S), rng) != null : false);   // (a bonus or a play in the middle)
  K.goes = (m) => goes(G[m], K.machine(m).state);
  K.held = (m) => { const g = G[m], M = K.machine(m); return !!M.seats[0] || (!M.folk && (goes(g, M.state) || !!(g.holds && g.holds(M.state)))); };
  K.crowdPlays = (m) => !!G[m] && G[m].seats === 1 && G[m].crowd !== false;
  const turnOf = (g, S, n, on) => { const v = g.pilot ? g.pilot(copy(S), rng) : null; return v != null ? [g.move(rng, v, copy(S), 0), 0] : [g.roll(rng, { n, on, folk: true }, copy(S)), g.cost ? g.cost(n, S) : n]; };
  K.play = (m, n) => { // one press of somebody of the crowd
    const g = G[m], M = K.machine(m); if (!K.crowdPlays(m) || K.held(m)) return []; if (!M.folk) M.folk = { n, ...(g.leaves ? { was: copy(M.state) } : null) }; else if (!goes(g, M.state)) M.folk.n = n;
    const [R, cost] = turnOf(g, M.state, M.folk.n, g.bets ? g.bets(rng) : undefined); if (!R) return K.clear(m); M.n++; if (R.state !== undefined) M.state = copy(R.state); M.last = copy(R.show) ?? null; return [did(m, { k: 'play', who: '~', folk: 1, n: M.n, show: copy(R.show), pay: R.pay, cost, bet: M.folk.n })];
  };
  function clear(m) { const g = G[m], M = K.machine(m); if (!M.folk) return false; for (let i = 0; i < 3000 && goes(g, M.state); i++) { const [R] = turnOf(g, M.state, M.folk.n); if (!R) break; if (R.state !== undefined) M.state = copy(R.state); } if (g.leaves) M.state = copy(g.leaves(copy(M.state), M.folk.was)); delete M.folk; M.n++; return true; }
  K.clear = (m) => (clear(m) ? [did(m, { k: 'clear' })] : []);   // (nothing of theirs is left in it)
  function tablePays(m, R, whose, k, bets) { // pay: { seat: n }
    const g = G[m], M = K.S.m[m], got = {}; for (const s in R.pay || {}) { const n = R.pay[s]; if (!Number.isSafeInteger(n) || n < 0) throw new Error(`${g.id}: roll must give whole pays`); if (n && whose[s]) { gold.give(whose[s], n, 'win ' + m); got[whose[s]] = (got[whose[s]] || 0) + n; } }
    M.n++; if (R.state !== undefined) M.state = copy(R.state); M.last = copy(R.show) ?? null; if (R.late !== 'keep') { M.until = now() + (R.secs || 0); M.lateAt = R.late ? M.until + R.late : 0; } if (self(g)) M.at = !(g.open && !g.open(M.state)) ? M.until + clockOf(g) : 0;   // (late: s after the show for the one whose turn it is, then g.late decides)
    return did(m, { k, n: M.n, show: copy(R.show), pay: copy(R.pay || {}), got, bets }, whose);
  }
  function stepped(m, R, who) { // a step of a table of steps
    const M = K.S.m[m]; if (R.hid !== undefined) K.hid[m] = R.hid; if (R.quiet) { M.state = copy(R.state); if (R.soon) M.until = Math.min(M.until, now() + R.soon); return did(m, { k: 'set', who }, [who]); }
    if (R.fresh) M.whose = Object.fromEntries(M.seats.map((w, s) => [s, w]).filter((q) => q[1])); const d = tablePays(m, R, M.whose || {}, 'play'); if (R.own) { d.own = {}; for (const s in R.own) if (M.seats[s]) d.own[M.seats[s]] = { m, v: copy(R.own[s]) }; } return d;
  }
  // the keeper's own clock, some times a second. here: who is in the house
  K.tick = (here = null) => {
    const out = [], S = K.S, t = now(), E = S.ev;
    if (here) for (const m in S.m) if (G[m]) for (const w of S.m[m].seats.slice()) if (w && !here.has(w)) out.push(getUp(m, w, true));
    { const P = sat(); cheats.step(P); for (const m of TABLES()) { const n = K.machine(m).state.n; if (roundOf[m] !== n) { roundOf[m] = n; cheats.round(m); } } out.push(...spied.splice(0)); }
    for (const m in G) if (G[m].live) out.push(...runs(m, here)); out.push(...book.tick(here));
    for (const m in S.m) { const g = G[m], M = S.m[m]; if (!g || g.seats < 2 || !g.late || !M.lateAt) continue; const s = g.actor(M.state, M), gone = !M.whose || M.whose[s] !== M.seats[s]; if (t < (gone ? M.until : M.lateAt)) continue;
      const was = M.lateAt; M.lateAt = 0; const R = g.late(rng, copy(M.state), gone, s); if (R && R.late === 'keep') M.lateAt = was; if (R) out.push(tablePays(m, R, M.whose || {}, 'play')); }   // (his time is up; or nobody sits there any more: a bet on the table plays out)
    for (const m in S.m) { const g = G[m], M = S.m[m]; if (!g || !g.steps || t < M.until) continue; const R = g.next(rng, M.state, K.hid[m], { here: M.seats.map(Boolean), folk: K.folk(m), over: M.lateAt > 0 && t >= M.lateAt }); if (R) out.push(stepped(m, R)); }
    for (const m in S.m) { const g = G[m], M = S.m[m]; if (!g || g.live || g.steps || g.seats < 2 || (g.open && (t < M.until || !g.open(M.state)))) continue;
      if (self(g) && !M.at) { M.at = Math.max(t, M.until) + (M.n ? clockOf(g) : Math.min(6, clockOf(g))); out.push(did(m, { k: 'open' })); continue; }
      if (!M.at || t < M.at) continue; if (self(g) && !K.staffed(m)) { M.at = t + 5; out.push(did(m, { k: 'open' })); continue; } // (nobody to deal: it waits for the next one, bets lie)
      const folk = K.sitters(m).filter((q) => !M.seats[q]), B = M.bets, whose = {}; M.bets = []; M.at = 0; const at = {}; B.forEach((b) => { const key = b.who; if (at[key] === undefined) at[key] = b.seat; whose[at[key]] = key; });   // (who lost his line or got up is paid all the same: a bet on the table plays out)
      const R = g.roll(rng, B.map((b) => ({ seat: at[b.who], n: b.n, on: b.on })), copy(M.state), { folk }); if (!R) { M.until = t; continue; } M.whose = whose; out.push(tablePays(m, R, whose, 'play', B)); }
    let ch = false; if (E.on && t >= E.on.until) { E.old.push(E.on.key); if (E.old.length > EVENTS.keep) E.old.shift(); E.free = E.on.until + EVENTS.gap; E.on = null; ch = true; }
    if (!E.on && E.q.length && t >= (E.free || 0)) { const i = E.q.findIndex((x) => !(/^quake/.test(x.key) && E.quake !== undefined && t - E.quake < EVENTS.quakeEvery)); if (i >= 0) { const [x] = E.q.splice(i, 1); E.on = { key: x.key, from: t, until: t + x.secs }; if (/^quake/.test(x.key)) E.quake = t; ch = true; } }
    if (ch) out.push({ ev: copy(E), e: { k: 'event', on: copy(E.on) } });
    return out;
  };
  K.apply = (d) => { const S = K.S; if (d.e && !d.m) { const e = d.e; if (e.k === 'drop') Floor.drop(S.drops, e.c, e.c.t); else if (e.k === 'hit') Floor.turned(S.drops, e, e.at); else if (e.k === 'take') Floor.take(S.drops, e.i, e.who); else if (e.k === 'bring') Floor.bring(S.drops, e); else if (e.k === 'radio') S.radio = { ...e.R }; } if (d.m && d.M && G[d.m]) { const was = S.m[d.m], M = S.m[d.m] = copy(d.M); for (const k of (G[d.m] && G[d.m].heavy) || []) if (M.state[k] === undefined && was) M.state[k] = was.state[k]; if (M.last === undefined) M.last = copy(d.e.show) ?? null; } for (const w in d.g || {}) S.gold[w] = d.g[w]; if (d.l6) putSlips(S, d.l6); if (d.ev) S.ev = copy(d.ev); if (d.cue && !S.cues.includes(d.cue)) { S.cues.push(d.cue); if (S.cues.length > 60) S.cues.shift(); } };
  K.save = () => copy(K.S);
  K.load = (S) => { K.hid = {}; cheats.forget(); spied = []; K.S = { gold: {}, m: {}, ev: null, cues: [], ...copy(S) }; if (!K.S.drops || !Array.isArray(K.S.drops.L) || !Array.isArray(K.S.drops.done)) K.S.drops = Floor.start(); if (!K.S.radio) K.S.radio = RADIO(); if (!K.S.l6 || typeof K.S.l6.p !== 'object') K.S.l6 = noSlips(); K.S.ev = { on: null, q: [], old: [], ...copy(S.ev || {}) }; for (const m in K.S.m) if (!G[m]) delete K.S.m[m]; for (const m in G) K.machine(m); if (gold.use) gold.use(K.S.gold);
    for (const m in G) { const M = K.S.m[m], w = G[m].seats === 1 && M.seats[0]; if (M.credit > 0) { if (w) { gold.open(w); gold.give(w, M.credit, 'old ' + m); delete M.credit; } } else delete M.credit; } };   // (wins an older evening still held in a machine: his who sits there, else whoever sits down next)
  return K;
}

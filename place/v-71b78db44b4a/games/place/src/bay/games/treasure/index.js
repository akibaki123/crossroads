// THE TREASURE WHEEL on the pirate's island: 54 parts, eight bets, four bonuses one plays oneself. The sums are rules.js; how it stands table.js; how it goes look.js; the mountain's inside mine.js.
// state: { last: [names of the parts it stopped on, newest first], at: where the wheel stands (parts), k: what the crowd bets, b: a bonus that is being played (rules.js: open) }
import * as R from './rules.js';
import { SECS } from './times.js';
const settle = (b, prize) => { const pay = {}; for (const s in b.who) { const p = prize(s); if (p !== null) pay[s] = R.pays(b.who[s], p, b.x); } return pay; };
const shut = (state) => { const { b, ...rest } = state; void b; return rest; };
const DO = { // what one step of each bonus does; by: whose hand it is (a seat, somebody of the crowd, or null: nobody pressed in time)
  loot(rng, b, state, by) { const q = R.pull(rng, b), show = { k: 'loot', by, ...q, rung: b.rung, x: b.x, who: b.who }; return q.over ? { pay: settle(b, () => R.LADDER[b.rung]), show, state: shut(state), secs: SECS.pull + SECS.lootEnd(b.rung) } : { pay: {}, show, state, secs: SECS.pull, late: b.folk ? 0.1 : 2.2 }; },
  marbles(rng, b, state, by) { const q = R.rocks(rng), sum = q.falls.reduce((s, h) => s + b.lit[h], 0); return { pay: settle(b, () => sum), show: { k: 'marbles', by, ...q, sum, lit: b.lit, x: b.x, who: b.who }, state: shut(state), secs: SECS.rocks(q.falls.length) }; },
  map(rng, b, state, holes) { // holes: just dug
    const over = R.crew(b).every((s) => !R.digsLeft(b, s)), show = { k: 'map', holes, x: b.x, who: b.who, folk: b.folk, over }; if (over) show.sums = Object.fromEntries(R.crew(b).map((s) => [s, R.found(b, s)]));
    return over ? { pay: settle(b, (s) => R.found(b, s)), show, state: shut(state), secs: SECS.dig + SECS.mapEnd } : { pay: {}, show, state, secs: 0, late: b.folk ? SECS.folkDig : 'keep' }; },
  mine(rng, b, state) { const q = R.down(rng, b), show = { k: 'mine', ...q, bank: b.bank, dead: b.dead, x: b.x, who: b.who, folk: b.folk }; return q.over ? { pay: settle(b, (s) => b.bank[s]), show, state: shut(state), secs: SECS.level + SECS.mineEnd } : { pay: {}, show, state, secs: SECS.level, late: b.folk ? 1.5 : SECS.pick }; },
};
const free = (rng, b, k = -1) => { const L = []; for (let i = 0; i < 64; i++) if (!b.holes.some((h) => h[0] === i) && (k < 0 || Math.floor((i % 8) / 3) === k && i % 8 % 3 < 2)) L.push(i); return rng.pick(L); };   // (k: one of the crowd's three, each on two columns of his own)
const waits = (b) => (b.k === 'map' ? R.crew(b).filter((s) => R.digsLeft(b, s)) : b.k === 'mine' ? R.missing(b) : R.crew(b));   // whom it waits for
export default {
  id: 'treasure', spot: 'treasure', also: ['dig'], seats: 8, min: 1, max: 500, step: 1, first: 10, stack: 1000, title: ['TOČAK BLAGA', 'TREASURE WHEEL'], what: ['uloži na polje gde će točak stati; četiri polja nose bonus', 'bet on where the wheel will stop; four of its parts carry a bonus'],
  clock: SECS.bets, auto: SECS.bets,                               // (core/keeper.js: the bets close so many s after the last round, somebody there or not)
  okOn: (on) => R.BETS.includes(on),
  start: () => ({ last: [], at: 0, k: 1 }),
  roll(rng, bets, state) {
    const i = rng.int(54), on = R.PARTS[i], [who, x] = R.boostOf(rng), at = Math.round((i + 0.12 + rng.next() * 0.76) * 100) / 100, s = state || {}, mine = {}, boost = who === on ? x : 1;
    const st = { last: [on, ...(s.last || [])].slice(0, 14), at, k: 1 + rng.int(1e6) }, show = { i, at, from: s.at || 0, boost: [who, x], k: s.k || 1 };
    for (const b of bets) if (b.on === on) mine[b.seat] = (mine[b.seat] || 0) + b.n;
    if (R.isNum(on)) return { pay: Object.fromEntries(Object.entries(mine).map(([q, n]) => [q, R.pays(n, +on, boost)])), show, state: st, secs: SECS.spin + SECS.paid };
    st.b = R.open(rng, on, boost, mine); return { pay: {}, show: { ...show, b: st.b }, state: st, secs: SECS.spin + SECS.slam + SECS.intro[on], late: SECS.think(st.b) };
  },
  move(rng, v, state, seat) {
    const b = state.b, s = String(seat); if (!b || !b.who[s] || !v) return null;
    if (b.k === 'loot') return v.pull ? DO.loot(rng, b, state, s) : null; if (b.k === 'marbles') return v.throw ? DO.marbles(rng, b, state, s) : null;
    if (b.k === 'map') { const h = R.dig(rng, b, s, v.dig); return h && DO.map(rng, b, state, [h]); }
    if (!Number.isInteger(v.go) || v.go < 0 || v.go > 6 || b.dead[s] !== undefined || b.pick[s] !== undefined) return null; b.pick[s] = v.go;
    return R.missing(b).length ? { pay: {}, show: { k: 'pick', pick: { ...b.pick }, lvl: b.lvl }, state, secs: 0, late: 'keep' } : DO.mine(rng, b, state);
  },
  actor: (s, M) => { if (!s.b || s.b.folk) return -1; const L = waits(s.b), gone = (q) => !M || !M.whose || M.whose[q] !== M.seats[q], g = s.b.k === 'map' || s.b.k === 'mine' ? L.find(gone) : L.every(gone) ? L[0] : L.find((q) => !gone(q)); return +(g ?? L[0] ?? -1); },
  open: (s) => !s.b,
  late(rng, state, gone, seat) { // his time is up, he has gone, or it is the crowd's own turn
    const b = state.b; if (!b) return null; if (b.k === 'loot') return DO.loot(rng, b, state, null); if (b.k === 'marbles') return DO.marbles(rng, b, state, null);
    const L = gone ? [String(seat)] : waits(b);
    if (b.k === 'map') { const holes = []; for (const s of L) for (let n = b.folk ? 1 : R.digsLeft(b, s); n > 0; n--) holes.push(R.dig(rng, b, s, free(rng, b, b.folk ? +s[1] : -1))); return DO.map(rng, b, state, holes); }
    for (const s of L) if (b.pick[s] === undefined) b.pick[s] = rng.int(7); return R.missing(b).length ? { pay: {}, show: { k: 'pick', pick: { ...b.pick }, lvl: b.lvl }, state, secs: 0, late: 'keep' } : DO.mine(rng, b, state);
  },
  pilot: (s, rng) => (!s.b || s.b.folk ? null : s.b.k === 'loot' ? { pull: 1 } : s.b.k === 'marbles' ? { throw: 1 } : s.b.k === 'map' ? { dig: free(rng, s.b) } : { go: rng.int(7) }),
  bonus: (show) => !!show.b, bets: (rng) => rng.pick(R.BETS),
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

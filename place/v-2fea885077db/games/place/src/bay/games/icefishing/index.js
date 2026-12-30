// ICE FISHING on the frozen lake: a wheel of 53 by the hole, five bets laid by hand, and the bigger the fish the bigger the machine that pulls it out. The sums: rules.js.
import * as R from './rules.js';
import { SECS } from './times.js';
export default {
  id: 'icefishing', spot: 'icefishing', seats: 8, min: 1, max: 500, step: 1, first: 10, stack: 1000, early: true, title: ['PECANJE NA LEDU', 'ICE FISHING'], what: ['uloži na ribu, točak kaže koja se peca', 'bet on a fish, the wheel says which one is caught'],
  clock: SECS.bets, auto: true, far: 60,                                        // (round after round by itself, somebody there or not)
  okOn: (on) => R.BETS.includes(on),
  start: () => ({ last: [], at: 0.5, k: 1 }),                                   // last: [[which, what it was worth], ...], at: where the wheel stands, k: from it every page works out what the crowd bets
  roll(rng, bets, state) {
    const i = rng.int(53), on = R.PARTS[i], at = Math.round((i + 0.14 + rng.next() * 0.72) * 100) / 100, s = state || {}, marks = R.iced(rng), x = (marks.find((m) => m[0] === i) || [0, 1])[1], v = R.isLeaf(on) ? 1 : R.fishOf(rng, on), pay = {};
    for (const b of bets) if (b.on === on) pay[b.seat] = (pay[b.seat] || 0) + R.pays(b.n, v, x);
    return { pay, show: { i, at, from: s.at ?? 0.5, marks, on, v, x, k: s.k || 1 }, state: { last: [[on, v * x], ...(s.last || [])].slice(0, 12), at, k: 1 + rng.int(1e6) }, secs: SECS.spin + (R.isLeaf(on) ? SECS.leaf : SECS.slam + SECS[R.pulls(on, v)]) };
  },
  bonus: (show) => !R.isLeaf(show.on), bets: (rng) => rng.pick(R.BETS),
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

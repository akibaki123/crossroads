// THE BIG WHEEL on the casino's back wall: 54 parts, seven signs, round after round by itself; whoever comes lays chips on the board. The sums are rules.js, how it runs run.js (real mechanics, nothing steered), how it stands table.js, how it goes look.js, its man man.js.
// state: { i: the part it stands on, d, w: the run that brought it there (run.js), last: [signs, newest first], k: what the crowd bets }
import { BETS, PARTS, pays } from './rules.js';
export const SECS = { bets: 13, grab: 1.15, turn: 12.9, call: 1.0, paid: 2.9 };
export default {
  id: 'bigwheel', spot: 'wheel', seats: 8, min: 1, max: 500, step: 1, first: 10, stack: 1000, title: ['VELIKI TOČAK', 'THE BIG WHEEL'], what: ['uloži na znak na kom će točak stati', 'bet on the sign where the wheel will stop'], clock: SECS.bets, auto: SECS.bets, ready: true,
  okOn: (on) => BETS.includes(on), start: () => ({ i: 0, d: 0, w: 0.4, last: [], k: 1 }),
  roll(rng, bets, state) {
    const i = rng.int(54), on = PARTS[i], s = state && state.i !== undefined ? state : { i: 0, d: 0, w: 0.4, last: [], k: 1 }, d = (i - s.i + 54) % 54, w = Math.round(rng.next() * 1000) / 1000, pay = {}; for (const b of bets) if (b.on === on) pay[b.seat] = (pay[b.seat] || 0) + pays(on, b.n);
    return { pay, show: { i, d, w, from: [s.i, s.d, s.w], k: s.k }, state: { i, d, w, last: [on, ...s.last].slice(0, 9), k: 1 + rng.int(1e6) }, secs: SECS.grab + SECS.turn + SECS.call + SECS.paid };
  },
  bonus: (show) => PARTS[show.i] === 'crown', bets: (rng) => rng.pick(BETS), build: async (ctx) => (await import('./look.js')).build(ctx),
};

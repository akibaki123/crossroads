// PLINKO on the casino's back wall: a piece of night with glowing pins. One takes a ball (which one is what it is worth), holds it over one of three pipes and lets go; the next one is in the hand at once, as many in the air as he likes.
// The sums are rules.js, how a ball falls fall.js (real knocks, nothing steered), how it stands table.js, how it goes look.js. state: { last: [[pipe, slot], ...] newest first }
import { RISKS, pays, slotOf, times } from './rules.js';
export default {
  id: 'plinko', spot: 'plinko', seats: 1, min: 10, max: 500, step: 10, first: 10, title: ['KLIKERI', 'NIGHT MARBLES'], what: ['pusti kuglu niz klinove, važi gde padne', 'drop a ball through the pins, it pays where it lands'],
  okOn: (on) => Number.isInteger(on) && on >= 0 && on < RISKS.length, start: () => ({ last: [] }),
  roll(rng, bet, state) { const r = bet.on || 0, s = slotOf(rng), w = Math.round(rng.next() * 9999) / 1e4; return { pay: pays(bet.n, r, s), show: { r, s, w }, state: { last: [[r, s], ...((state && state.last) || [])].slice(0, 8) } }; },
  bonus: (show) => times(show.r, show.s) >= 25, bets: (rng) => rng.weigh([5, 4, 3]), build: async (ctx) => (await import('./look.js')).build(ctx),
};

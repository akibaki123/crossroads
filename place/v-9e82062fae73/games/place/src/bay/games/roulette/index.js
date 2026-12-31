// THE MAIN ROULETTE, the middle of the casino: one wheel, a cloth on each side of it, eighteen chairs. The sums, the ball and the cloth are games/roulette-kit/; how this table looks and acts is look.js.
// state: { last: [the numbers that fell, newest first], seed: the ball's next run (it says nothing about the number), back: which way round it is thrown, k: what the people of the house bet }
import { betOf, settle, split, BETS } from '../roulette-kit/rules.js';
const KEYS = Object.keys(BETS);
export default {
  id: 'roulette', spot: 'roulette', seats: 18, min: 1, max: 500, step: 1, stack: 5000, title: ['RULET', 'ROULETTE'], what: ['pogodi broj ili boju', 'guess the number or the colour'],
  wait: 18, auto: true, solid: true,                                     // (core/keeper.js: round after round by itself, bets open for 18 s)
  okOn: (on) => typeof on === 'string' && on.length < 12 && /^[ab]$/.test(split(on)[0]) && !!betOf(on),
  start: () => ({ last: [], seed: 1, back: 0, k: 1 }),
  roll(rng, bets, state) {
    const win = rng.int(37), s = state || {};
    return { pay: settle(bets, win), secs: 23.4, show: { win, seed: s.seed || 1, back: s.back ? 1 : 0, k: s.k || 1 }, state: { last: [win, ...(s.last || [])].slice(0, 13), seed: 1 + rng.int(2 ** 31 - 2), back: s.back ? 0 : 1, k: 1 + rng.int(1e6) } };
  },
  bets: (rng) => 'a:' + rng.pick(KEYS),
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

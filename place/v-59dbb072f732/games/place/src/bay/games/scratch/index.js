// SCRATCH CARDS, at the kladionica's middle window: four kinds of the town's own, silver one scratches off with a coin. The sums: rules.js; the cards' faces: card.js; the window and its clerk: window.js, clerk.js; what goes on: look.js.
import { start, roll, move, pilot, leave, okOn, KINDS } from './rules.js';
export default {
  id: 'scratch', spot: 'kladionica', seats: 1, min: 5, max: 50, step: 5, title: ['SREĆKE', 'SCRATCH CARDS'], what: ['kupi srećku i ogrebi je', 'buy a card and scratch it'],
  start, roll, move, pilot, leave, okOn, bets: (rng) => rng.pick(KINDS).id, bonus: (show) => show.k === 'buy' && show.c.m === 5,
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

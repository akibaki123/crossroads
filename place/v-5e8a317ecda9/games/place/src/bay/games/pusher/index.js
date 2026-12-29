// THE COIN PUSHER on the island's beach: a pirate's chest half sunk in the sand, and the sea is what pushes. Real physics of every coin (pool.js), the closed pot (rules.js), the picture (look.js). How much comes back: tools/pusher.mjs.
import { start, roll, live, okOn, COIN } from './rules.js';
export default {
  id: 'pusher', spot: 'pusher', seats: 1, min: COIN, max: COIN, step: COIN, solid: true, title: ['GUSARSKI KOVČEG', 'THE PIRATE\'S CHEST'], what: ['ubaci novčić, more gura pare ka tebi', 'drop a coin, the sea pushes the money to you'],
  start, roll, okOn, live, heavy: ['pile', 'mv'], bets: (rng) => ({ x: rng.next() * 1.3 - 0.65, r: 0 }),
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

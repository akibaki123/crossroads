// VOĆKICE: the Serbian fruit machine with three squares, as two fruit sellers' stalls in the street, each a machine of its own. The sums: rules.js. The stall: stall.js, its boards: boards.js, the seller: seller.js, what goes on: look.js.
import { start, roll, move, moveCost, cost, pilot, leave, MIN, MAX, STEP } from './rules.js';
export default {
  id: 'fruit', spot: ['fruit', 'fruit2'], seats: 1, min: MIN, max: MAX, step: STEP, solid: true, title: ['VOĆKICE', 'VOĆKICE'], what: ['stari srpski slot s voćem', 'the old Serbian fruit slot'],
  start, roll, move, moveCost, cost, pilot, leave,
  leaves: (s, was) => ({ ...s, bet: was ? was.bet : s.bet }),   // (the crowd plays a round to its end before a player is on: full squares and nothing to win in them; the slate says again what the last player bet)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

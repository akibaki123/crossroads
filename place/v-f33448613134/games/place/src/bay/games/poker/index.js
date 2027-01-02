// POKER, the big table at the back of the casino: no-limit hold'em, 10 / 20, friends against each other and against whoever of the crowd sits there. One hand: hand.js, what cards are worth: eval.js, the people of the house: bots.js,
// chairs, chips and time: rules.js. How it looks: look.js, folk.js (what the people at the table do with their arms and faces). Three.js only in those two.
import { step, move, moveCost, leave, own, start, caught, wrong, lifted, SEATS, BUY } from './rules.js';
export default {
  id: 'poker', spot: 'poker', seats: SEATS, steps: true, min: BUY[0], max: BUY[1], step: 10, first: 1000, title: ['POKER', 'POKER'], what: ['teksas holdem za stolom', 'Texas hold\'em at a table'],
  start, next: step, move, moveCost, leave, own, open: () => true, cheat: { caught, wrong, lifted },
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

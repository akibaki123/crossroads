// THE BOOK: a giant old book on its stand, the reels are painted on its page. The sums: rules.js. What is seen: look.js (painted by paint.js, made by parts.js).
import { roll, start, cost, move, moveCost, leave } from './rules.js';
export default {
  id: 'book', spot: 'book', seats: 1, min: 10, max: 500, step: 10, first: 10, title: ['KNJIGA', 'THE BOOK'],
  start, roll, cost, move, moveCost, leave, bonus: (show) => show.sym !== undefined,
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

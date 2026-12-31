// COUGARS in the casino hall: a proud old jungle machine, and nothing anywhere says what it can do. What it pays: rules.js. How it looks: look.js. What comes out of it: crowd/hunt.js (what he does), cat.js (how he moves).
import { roll, start } from './rules.js';
export default {
  id: 'cougars', spot: 'cougars', seats: 1, min: 10, max: 500, step: 10, solid: true, title: ['KUGAR', 'COUGAR'], what: ['slot iz džungle', 'a jungle slot'],
  start, roll, cost: (n, state) => (state.free > 0 ? 0 : n), bonus: (show) => !show.fr && show.add > 0,
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

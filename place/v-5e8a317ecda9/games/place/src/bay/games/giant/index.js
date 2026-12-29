// The giant slot at the casino's back wall. What it does: rules.js. How it looks and moves: look.js, loaded when a page draws it (Node never does).
import { roll, start } from './rules.js';
export default {
  id: 'giant', spot: 'giant', seats: 1, min: 5, max: 500, step: 5, title: ['VELIKI SLOT', 'THE GIANT SLOT'], what: ['slot od tri metra: povuci ručicu', 'a slot as big as a house: pull the lever'], lever: true, solid: true,
  start, roll,
  bonus: (show) => show.x > 0,                                                         // (tools/pay.mjs counts it)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

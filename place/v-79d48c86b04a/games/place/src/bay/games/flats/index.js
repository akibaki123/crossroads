// The flats on the street, their windows the reels. What they do: rules.js. How they look and move: look.js, loaded when a page draws them (Node never does).
import { roll, start } from './rules.js';
export default {
  id: 'flats', spot: 'flats', seats: 1, min: 4, max: 400, step: 4, title: ['SOLITER', 'THE FLATS'], what: ['slot u prozorima zgrade', 'a slot in the windows of the flats'],
  start, roll, cost: (n, state) => (state.b ? 0 : n),
  bonus: (show) => !!show.cut,                                                         // (tools/pay.mjs counts it)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

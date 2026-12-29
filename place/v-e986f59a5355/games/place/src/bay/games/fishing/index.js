// The fishing slot at the end of the fishermen's pier. What it does: rules.js. How it looks and moves: look.js, loaded when a page draws it (Node never does).
import { roll, start } from './rules.js';
export default {
  id: 'fishslot', spot: 'fishslot', seats: 1, min: 2, max: 400, step: 2, solid: true, title: ['PECAROŠ', 'THE ANGLER'], what: ['slot s ribama', 'a slot with fish'],
  start, roll, cost: (n, state) => (state.b ? 0 : n), bonus: (show) => !!show.go,
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

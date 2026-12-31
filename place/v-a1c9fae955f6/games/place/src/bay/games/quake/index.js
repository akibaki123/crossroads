// The earthquake slot, in its niche of the volcano, a part of the mountain. What it does: rules.js; how it looks: look.js, loaded when a page draws it (Node never does). Five drops in one play: that play is paid twice and the great wave comes (core/wave.js).
import { roll, start } from './rules.js';
export default {
  id: 'quake', spot: 'quake', seats: 1, min: 10, max: 500, step: 10, title: ['ZEMLJOTRES', 'EARTHQUAKE'], what: ['slot uklesan u planinu', 'a slot cut into the mountain'], solid: true,
  start, roll, cost: (n, state) => (state.b ? 0 : n), bonus: (show) => !show.f && !!show.go,
  rest: [60, 150], plays: [4, 9],   // (the crowd comes to it now and then, not one after another: it shakes the place, his 31 Dec)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

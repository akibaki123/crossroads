// The ice slot hewn out of the mammoth's block, the giant slot's cold twin and the door of the whole place. What it does: rules.js. How it looks and moves: look.js, body.js, parts.js, eye.js, loaded when a page draws it.
import { roll, start, move } from './rules.js';
export default {
  id: 'ice', spot: 'iceslot', seats: 1, min: 5, max: 500, step: 5, title: ['LEDENI SLOT', 'THE ICE SLOT'], what: ['slot od leda', 'a slot made of ice'], lever: true, solid: true, first: 10,
  start, roll, move,                                                                   // (the one move: the door, asked by the lever held down)
  early: true,                                                                         // (built before the first picture: one comes out of it)
  bonus: (show) => show.x > 0,                                                         // (tools/pay.mjs counts it)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

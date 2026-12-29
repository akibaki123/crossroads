// The flats' lift that never got fixed: one walks into it. The rules: rules.js; where its floors and walls are: shape.js; the picture: look.js.
import { start, roll, move, pilot, leave } from './rules.js';
export default {
  id: 'lift', spot: 'lift', seats: 1, min: 50, max: 1000, step: 50, first: 50, title: ['LIFT', 'THE LIFT'], what: ['stani na crveno ili plavo, pola poda se otvara; izađi kad hoćeš', 'stand on red or blue, half the floor opens; walk out when you like'], afoot: true, far: 48,   // afoot: he stands in it on his own legs (main.js)
  start, roll, move, pilot, leave,
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

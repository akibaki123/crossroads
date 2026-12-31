// The red plane that takes off from the little airfield. Its rules: rules.js; the way it flies: path.js; the picture: look.js; the number and buttons on his screen: ui.js.
import { start, roll, live, okOn } from './rules.js';
export default {
  id: 'plane', spot: 'aviator', seats: 8, min: 5, max: 500, step: 5, title: ['CRVENI AVION', 'THE RED PLANE'], what: ['uloži pre poletanja, uzmi pare dok leti', 'bet before take-off, take the money while it flies'],
  start, roll, okOn, live,
  bets: (rng) => ({ i: 0, auto: rng.pick([101, 110, 137, 150, 200, 255, 300, 500, 1000]) }), bonus: (show) => show.x >= 1000,       // (tools/pay.mjs: people who get out at these; a flight over 10)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

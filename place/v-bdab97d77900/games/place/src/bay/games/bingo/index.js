// THE BINGO BOAT: it sails round the bay with everybody on it. The sums rules.js; the boat boat.js; its people crew.js; cards and balls cards.js; the dice and the street lamps lamps.js; how a round goes look.js.
// state: { s: what the cards on the table are made from, n: rounds so far, last: the balls that came last }
import { roll, start, ONS, SECS, SEATS } from './rules.js';
export default {
  id: 'bingo', spot: 'bingo', seats: SEATS, min: 10, max: 500, step: 10, first: 10, stack: 500, far: 70, afloat: true, title: ['BINGO BROD', 'BINGO BOAT'], what: ['kupi listić, brojevi se izvlače na brodu', 'buy a card, the numbers are drawn on board'],
  auto: true, wait: SECS.wait,                       // round after round on its own clock (core/keeper.js)
  okOn: (on) => ONS.includes(on), start, roll,
  bets: (rng) => rng.pick(ONS), bonus: (show) => !!show.b,
  big: (M, now) => !!(M.last && M.last.b) && now < M.until + 14,     // the dice are for the whole town: acted out wherever one looks (main.js awaken)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

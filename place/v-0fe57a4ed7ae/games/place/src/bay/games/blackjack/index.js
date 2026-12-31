// Blackjack, three tables in the casino. What it does: rules.js. How it looks and moves: look.js, out of ../cards-kit/. Three.js only in there.
import { roll, move, moveCost, late, pilot, start, actor } from './rules.js';
export default {
  id: 'blackjack', spot: ['blackjack1', 'blackjack2', 'blackjack3'], seats: 6, min: 10, max: 1000, step: 10, most: 1000, solid: true, title: ['BLEKDŽEK', 'BLACKJACK'], what: ['dođi do 21 pre krupijea', 'closer to 21 than the dealer'],
  start, roll, move, moveCost, late, pilot,
  actor,                                                              // whose turn: the keeper lets his 15 s run
  open: (state) => state.turn < 0,                                    // bets laid while a round is on wait for the next
  auto: true, back: true, clock: 9,                                               // hand after hand by itself, bets open for 9 s between two
  wait: (M) => (M.seats.every((w) => !w || M.bets.some((b) => b.who === w)) ? 3 : 7),   // s from the last bet to the deal: short when everybody who sits there has bet
  okOn: (on) => on === undefined || on === null || (Array.isArray(on.bots) && on.bots.length <= 6 && on.bots.every((s) => Number.isInteger(s) && s >= 0 && s < 6)),   // who of the crowd plays along (they bet nobody's gold)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

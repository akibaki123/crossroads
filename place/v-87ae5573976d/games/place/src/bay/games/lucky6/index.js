// SREĆNIH 6 in the kladionica: where one fills a slip and hands it in. The sums: rules.js; the slips and their money: book.js (the person's, not the table's); where the seats are: seats.js; his pad on the table: look.js; the screens, the slips in hand, the key: town.js.
import { SPOT_IDS } from './seats.js';
export default {
  id: 'lucky6', spot: SPOT_IDS, seats: 2, min: 10, max: 500, step: 10, title: ['SREĆNIH 6', 'SIX OF LUCK'], what: ['sedi, popuni listić i gledaj izvlačenje', 'sit down, fill a slip and watch the draw'], onMap: SPOT_IDS[0],
  slips: true, okOn: () => false, roll: () => null,   // (no bets on the table itself: a slip is asked for with { k: 'l6' })
  build: async (ctx) => (await import('./look.js')).build(ctx),
};

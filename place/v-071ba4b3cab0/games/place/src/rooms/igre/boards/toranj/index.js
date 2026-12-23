// TORANJ: a tower of wooden blocks. In turn everybody draws one out from below and lays it on top; whoever brings it down has lost. The rule: rule.js; the wood: world.js; the hand: fingers.js;
// who plays where nobody sits: bot.js; the table with it on: play.js.
import { rule, start } from './rule.js';
export const G = { id: 'toranj', title: 'TORANJ', seats: 4 };
export const R = { start, rule };
export default G;

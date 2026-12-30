// KOŠARKA as the pinball room sees it (coin/list.js): what E does there, and its rule. The game: ball.js.
import { start, rule, keep } from './ball.js';
import { WORDS } from '../../../../words.js';
WORDS.basket = ['ubacuj', 'shoot hoops']; WORDS.basket_how = ['<span class="cap">levi</span> drži loptu, gurni miš napred i pusti', 'hold <span class="cap">left</span>: a ball. Push the mouse forward, let go'];
const eyes = { y: 1.56, out: -0.06, to: [0, 1.36, -0.86], fov: 66 };
export const basket = {
  id: 'basket', start, rule: (s, m, id, t) => rule(s, m, id, t), keep,
  uses: { basket: { kind: 'play', act: 'basket', at: [0, 1.25, 1.2], stand: [0, 1.64], yaw: Math.PI, size: 0.62, reach: 2, how: 'basket_how', nod: -0.12, bare: true, eyes } },
  load: () => import('./look.js'),
};

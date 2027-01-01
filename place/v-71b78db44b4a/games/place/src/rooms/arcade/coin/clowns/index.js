// NAHRANI KLOVNA, feed the clown, as the pinball room sees it (coin/list.js): what E does there, and its rule. The game: rule.js. The heads: face.js, head.js.
import { start, rule, keep, STAND, EYE, PLANE } from './rule.js';
import { WORDS } from '../../../../words.js';
Object.assign(WORDS, { clowns: ['nahrani klovna', 'feed the clown'], clowns_how: ['miš: gledaj u usta &nbsp; drži <span class="cap">levi</span>, gurni miš napred i pusti &nbsp; nos: uzmi poene', 'mouse: look at a mouth &nbsp; hold <span class="cap">left</span>, push the mouse forward, let go &nbsp; the nose: cash in'] });
export const clowns = {
  id: 'clowns', start, rule: (s, m, id, t) => rule(s, m, id, t), keep,
  uses: { clowns: { kind: 'play', act: 'clowns', at: [0, 1.2, -0.1], stand: [0, STAND], yaw: Math.PI, size: 0.62, reach: 2, how: 'clowns_how', nod: -0.12, bare: true, eyes: { y: EYE.y, out: STAND - EYE.z, to: [0, 1.22, PLANE], fov: 60 } } },
  load: () => import('./look.js'),
};

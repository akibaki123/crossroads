// KANDŽA, the claw machine, as coin/list.js plugs it in. Pure. rule.js what the house knows of it, look.js the hands and the line, machine.js the machine itself (physics, picture, sounds).
import { WORDS } from '../../../../words.js';
import { start, rule, keep } from './rule.js';
Object.assign(WORDS, { claw: ['hvataj', 'work the claw'], claw_coin: ['klik: ubaci žeton', 'click: a coin'], claw_aim: ['miš vozi kandžu · klik: spusti je · <span class="cap">razmak</span> gurni mašinu', 'the mouse drives the claw · click: drop it · <span class="cap">space</span> shove it'] });
export const AT = { stand: 1.12 };
export const claw = {
  id: 'claw', start, rule, keep,
  uses: { claw: { kind: 'play', act: 'claw', at: [0, 1.2, 0.3], stand: [0, AT.stand], yaw: Math.PI, size: 0.6, reach: 1.9, how: 'claw_coin', nod: -0.2, bare: true, eyes: { y: 1.55, out: -0.04, to: [0, 1.13, 0], fov: 76 } } },
  load: () => import('./look.js'),
};

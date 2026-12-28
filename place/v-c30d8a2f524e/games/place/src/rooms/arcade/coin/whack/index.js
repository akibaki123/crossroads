// WHACK-A-MOLE: what coin/list.js plugs in. Pure. rule.js the game, look.js the picture, grip.js the hammer in the hand (../light/rec.js the recordings, sound/made/ the rest).
import { WORDS } from '../../../../words.js';
import { start, rule, keep } from './rule.js';
Object.assign(WORDS, { whack: ['uzmi čekić', 'take the hammer'], wh_how: ['miš: čekić &nbsp; klik: udari krticu, ježa ne', 'mouse: the hammer &nbsp; click: hit the mole, not the hedgehog'] });
export const whack = { id: 'whack', uses: { whack: { kind: 'play', act: 'whack', at: [0, 1.0, 0.1], stand: [0, 0.79], yaw: Math.PI, size: 0.6, reach: 1.7, how: 'wh_how', nod: -0.5, bare: true, eyes: { y: 1.7, out: -0.05, to: [0, 0.98, -0.07], fov: 64 } } }, start, rule, keep, load: () => import('./look.js') };

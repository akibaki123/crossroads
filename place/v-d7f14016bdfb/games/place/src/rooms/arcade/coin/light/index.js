// STOP THE LIGHT: what coin/list.js plugs in. Pure. rule.js the game, look.js the picture and the hands, rec.js the recordings.
import { WORDS } from '../../../../words.js';
import { start, rule, keep, SEATS } from './rule.js';
Object.assign(WORDS, { light: ['zaustavi svetlo', 'stop the light'], lt_how: ['klik: lupi dugme kad je svetlo u tvojim lampama', 'click: hit the button when the light is in your lamps'] });
// where he stands from its middle, how high its top is
export const AT = { stand: 0.84, top: 0.9 };
const PI = Math.PI, use = (s) => { const a = s * PI / 2, x = Math.sin(a), z = Math.cos(a); return { kind: 'play', act: 'light', at: [x * 0.3, 0.95, z * 0.3], stand: [x * AT.stand, z * AT.stand], yaw: a + PI, size: 0.45, reach: 1.5, how: 'lt_how', nod: -0.75, bare: true, eyes: { y: 1.55, out: 0.13, to: [x * 0.13, AT.top, z * 0.13], fov: 60 } }; };
export const NAMES = ['light', 'light_b', 'light_c', 'light_d'];
export const light = { id: 'light', uses: Object.fromEntries(NAMES.slice(0, SEATS).map((n, s) => [n, use(s)])), start, rule, keep, load: () => import('./look.js') };

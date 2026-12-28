// STOP THE LIGHT: what coin/list.js plugs in. Pure. rule.js the game, look.js the picture and the hands, rec.js the recordings.
import { WORDS } from '../../../../words.js';
import { start, rule, keep, SEATS } from './rule.js';
Object.assign(WORDS, { light: ['zaustavi svetlo', 'stop the light'], lt_how: ['klik: pusti svetlo · klik: zaustavi ga na crvenoj lampi', 'click: let the light go · click: stop it on the red lamp'] });
// where he stands from its middle, how high its top is
export const AT = { stand: 0.84, top: 0.9 };
const PI = Math.PI, use = (s) => { const a = s * PI / 2, x = Math.sin(a), z = Math.cos(a); return { kind: 'play', act: 'light', at: [x * 0.3, 0.95, z * 0.3], stand: [x * AT.stand, z * AT.stand], yaw: a + PI, size: 0.45, reach: 1.5, how: 'lt_how', nod: -0.6, bare: true, eyes: { y: 1.56, out: 0.08, to: [x * 0.11, AT.top, z * 0.11], fov: 63 } }; };
export const NAMES = ['light', 'light_b', 'light_c', 'light_d'];
export const light = { id: 'light', uses: Object.fromEntries(NAMES.slice(0, SEATS).map((n, s) => [n, use(s)])), start, rule, keep, load: () => import('./look.js') };

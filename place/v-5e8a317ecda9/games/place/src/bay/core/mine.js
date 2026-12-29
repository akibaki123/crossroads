// HIS OWN SKIN AND SLEEVE at the games: what main.js was told by the house (his person), else the game's own.
import { customOf } from '../../../../mau-mau/src/view/custom.js';
import { CAST_BY_ID } from '../../../../mau-mau/src/view/cast.js';
const M = {}, hex = (n) => '#' + n.toString(16).padStart(6, '0');
export function wearOf(person) { const P = customOf(person), s = P ? P.spec : CAST_BY_ID[person]; if (!s) return; M.skin = hex(s.skin); M.cloth = hex((P && P.look.sleeveCol) || s.shirt); }
export const mine = (what, own) => M[what] || own;

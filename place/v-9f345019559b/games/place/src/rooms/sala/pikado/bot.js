// WHO THROWS FOR THE HOUSE (pure): he looks where a person of his kind would and misses as one does: his push now a little quicker, now slower, his hand not quite straight. The same flight as anybody's.
import { V0, middle, out, sum } from './rule.js';
import { FEEL } from './hand.js';
export const BOT = { PUSH: 0.13, SIDE: 0.095, EYE: 0.006, THINK: [0.9, 1.9] };   // how unlike each other his pushes are; how crooked they come (as hand.js counts it); m his eye is off; s he looks before he draws back
const gauss = (rnd) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(6.2831853 * rnd());
export const aimFor = (left, darts) => { const L = left <= 60 * darts ? out(left, darts) : [], f = L.length && left <= 100 ? L[0] : { n: 20, m: 3 }; return middle(f.m === 1 && f.n < 25 ? { n: f.n, m: 1 } : f); };
export function think(S, rnd = Math.random, skill = 1) { const q = S.P[S.turn], a = aimFor(q.left, 3 - S.d.length); void sum; return { a: [a[0] + gauss(rnd) * BOT.EYE * skill, a[1] + gauss(rnd) * BOT.EYE * skill], v: V0 * Math.exp(gauss(rnd) * BOT.PUSH * skill * FEEL.LOB), s: gauss(rnd) * BOT.SIDE * skill * FEEL.SIDE }; }

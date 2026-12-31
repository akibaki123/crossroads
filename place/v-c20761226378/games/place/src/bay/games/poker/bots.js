// THE PEOPLE OF THE HOUSE AT THE POKER TABLE: how each of them plays, and what his body gives away. Who he is goes by his body, so the same man plays the same way wherever and whenever one meets him. Pure.
// choose() sees his own two cards and what lies on the table, nothing else.
//   open, limp, again, stay: the best share of all hands he raises, just calls, raises again, calls a raise with (before the flop)   bet, up: how good he must be to bet, to raise (his chance against one man)
//   bluff: how often he bets with nothing   fear: how much a bet frightens him   size: his bets, in pots   chips: what he sits down with, in big blinds   tell: how often his body says the truth
import { score } from './eval.js';
import { BB as BB0, UNIT } from './hand.js';
export const KINDS = {
  tight: { open: 0.11, limp: 0.16, again: 0.035, stay: 0.1, bet: 0.7, up: 0.86, bluff: 0.03, fear: 0.2, size: [0.55, 0.75], chips: 60, tell: 0.85 },     // waits for good cards; when he bets, he has them: sits up straight before he does
  loose: { open: 0.08, limp: 0.38, again: 0.03, stay: 0.2, bet: 0.62, up: 0.86, bluff: 0.06, fear: 0.13, size: [0.45, 0.65], chips: 50, tell: 0.7 },       // wants to see everything; looks down at his chips when he likes his cards
  bluff: { open: 0.24, limp: 0.27, again: 0.055, stay: 0.16, bet: 0.58, up: 0.83, bluff: 0.2, fear: 0.14, size: [0.6, 0.95], chips: 90, tell: 0.75 },        // bets big with little; leans in and stares when there is nothing behind it
  nervous: { open: 0.1, limp: 0.34, again: 0.03, stay: 0.15, bet: 0.62, up: 0.85, bluff: 0.06, fear: 0.17, size: [0.3, 0.5], chips: 40, tell: 0.85 },     // small bets, runs from big ones; the hands shake when the cards are really good
  solid: { open: 0.17, limp: 0.2, again: 0.05, stay: 0.15, bet: 0.62, up: 0.82, bluff: 0.13, fear: 0.12, size: [0.5, 0.75], chips: 80, tell: 0.35 },      // knows what he is doing; gives little away
};
export const WHO = { deda: 'tight', profa: 'tight', kum: 'loose', baja: 'loose', cica: 'loose', gaga: 'bluff', laki: 'bluff', zile: 'solid', sef: 'solid', zoki: 'solid', mica: 'nervous', seka: 'nervous' };
export const kindOf = (id) => WHO[id] || 'solid';
// where two cards stand among all 169 kinds of hands, best 0 to worst 1295 (played out against two others, 12 000 times each)
const T = 'kpztz6y7yuzhyiwktjrcnvj5dgv9fkxjvxwwx7xvw8t7pimhi2arvdrkaituu6vlumv1snpuk1gga9szpalh7bqls8rwr1q9ncjhg49autronol247mwo7ovojm5hfcl9xuesfmokyim23lalpieiugsby7rsvqtp6k9hvff16fsf7eve4b66mq2p2nkjth7ejbm0wc9d59m8j4wn4lxkukghndwbq8q0q83725f37kckkjphrends927g580l5z3z2sgzh3egdocxbi8y6e4k4c0f3j2cecctbeaz8u7k67542z2k1y091j8b6u6b5n5r4o4g3r1u1r1b1103';
export const place = ([a, b]) => { const x = Math.max(a % 13, b % 13), y = Math.min(a % 13, b % 13), i = a % 13 === b % 13 || Math.floor(a / 13) === Math.floor(b / 13) ? x * 13 + y : y * 13 + x; return parseInt(T.slice(i * 2, i * 2 + 2), 36) / 1295; };
// his chance to win against n hands nobody knows
export function chance(rng, hole, bd, n, times = 130) {
  const D = []; for (let i = 0; i < 52; i++) if (!hole.includes(i) && !bd.includes(i)) D.push(i); const need = 5 - bd.length, k = need + n * 2, me = [...hole, ...bd, 0, 0, 0, 0, 0].slice(0, 7), he = me.slice(); let won = 0;
  for (let t = 0; t < times; t++) { for (let i = 0; i < k; i++) { const j = i + rng.int(D.length - i), x = D[i]; D[i] = D[j]; D[j] = x; } for (let i = 0; i < need; i++) me[2 + bd.length + i] = he[2 + bd.length + i] = D[i]; for (let i = 0; i < bd.length; i++) he[2 + i] = bd[i]; const v = score(me); let same = 1; for (let q = 0; q < n && same; q++) { he[0] = D[need + q * 2]; he[1] = D[need + q * 2 + 1]; const w = score(he); if (w > v) same = 0; else if (w === v) same++; } if (same) won += 1 / same; }
  return won / times;
}
// T: { hole, bd, pot (all of it), call, st, to, c, m: may(H), n: how many others are still in, ups: raises before the flop, by: the kind of who bet last }
export function choose(rng, k, S) {
  const BB = S.bb || BB0, K = typeof k === 'string' ? KINDS[k] : k, { hole, bd, pot, call, c, m, n } = S, r = rng.next(), all = m.hi, near = (x) => { x = Math.max(m.lo, Math.min(all, Math.round(x / UNIT) * UNIT)); return x > S.st + c * 0.62 ? all : x; }, frac = K.size[0] + (K.size[1] - K.size[0]) * rng.next(), up = (x, s) => (m.raise ? { v: 'r', to: near(x), s } : { v: 'c', s });
  if (!bd.length) {
    const p = place(hole), bbs = call / BB, deep = Math.min(1, (3 / Math.max(3, bbs)) ** 0.62);   // (the more it costs, the better he wants to be)
    if (!S.ups) { const few = n < 3 ? 2.2 : n < 4 ? 1.4 : 1; if (p < K.open * few) return up((2 + frac * 1.6 + Math.max(0, pot / BB - 1.5) * 0.8) * BB, p < 0.06 ? 2 : 1); if (!call) return { v: 'c', s: 0 }; return p < K.limp * few ? { v: 'c', s: 0 } : { v: 'f', s: 0 }; }
    const few = n < 2 ? 1.7 : 1; if (p < K.again * few * (S.ups > 1 ? 0.45 : 1) || (S.ups < 2 && n < 3 && r < K.bluff * 0.12)) return up(S.to * (2.6 + frac * 0.8), p < 0.05 ? 2 : p < 0.15 ? 1 : -1); if (!call) return { v: 'c', s: 0 }; return p < K.stay * few * deep * (S.ups > 1 ? 0.6 : 1) + (bbs <= 1 ? 0.15 : 0) ? { v: 'c', s: p < 0.05 ? 2 : 0 } : { v: 'f', s: 0 };
  }
  const e = chance(rng, hole, bd, Math.min(n, 4)), many = 0.8 ** (Math.min(n, 4) - 1), s = e > 0.86 * many ? 2 : e > 0.68 * many ? 1 : 0;
  if (!call) { if (e > K.bet * many && r < 0.88) return up(pot * frac, s); if (r < K.bluff * (n > 2 ? 0.35 : 1)) return up(pot * frac, e > 0.45 ? 0 : -1); return { v: 'c', s }; }
  const f = call / Math.max(1, pot - call), need = call / (pot + call) + K.fear * Math.min(1.2, f * 1.3) * (n > 1 ? 0.8 : 1) + (S.ups > 1 ? 0.06 : 0);
  if (e > K.up * many + (S.ups > 1 ? 0.06 : 0) && r < 0.85) return up(S.to * 2 + pot * frac * 0.7, 2); if (e > need) return { v: 'c', s }; if (n < 2 && r < K.bluff * 0.14 && bd.length < 5) return up(S.to * 2.2 + pot * 0.4, -1); return { v: 'f', s: 0 };
}
// what one can see on him while he thinks: 0 nothing, 1 his sign of good cards, 2 his sign of a bluff (only who bluffs has one)
export function shows(rng, k, s, bets) { const K = KINDS[k], r = rng.next(); if (k === 'bluff') return bets && s < 0 ? (r < K.tell ? 2 : 0) : r < 0.07 ? 2 : 0; return s > 1 ? (r < K.tell ? 1 : 0) : r < 0.05 ? 1 : 0; }

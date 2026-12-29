// THE BINGO BOAT, the sums. Pure: the keeper rolls here, the look reads the same show and works out the same cards.
// Seven chairs, four cards before each: 5 x 5, the middle free, 24 numbers of 60 (a column has its own twelve). Twenty balls. After the bets close the lady gives every card four free stamps and one golden number (times 2 to 100).
// Every full line pays 3 x the bet on that card, times the golden number if it lies in it.
// The two tickets are the same for the whole boat: 3 numbers (1 round in 20 she stamps one herself) open three throws of the big dice, 4 numbers (1 in 7) five throws, along twenty street lamps.
import { rngOf } from '../../core/rng.js';
export const SEATS = 7, CARDS = 4, NUMBERS = 60, DRAWN = 20, LINE = 3, GIFTS = 4;
export const GOLD = [[2, 632], [3, 201], [5, 110], [10, 42], [25, 12], [100, 3]];                 // times, how often of 1000
export const LINES = [...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c)), ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c)), [0, 6, 12, 18, 24], [4, 8, 12, 16, 20]];
export const ONS = ['c0', 'c1', 'c2', 'c3', 't3', 't5'];
export const TICKETS = { 3: { need: 3, gift: 1 / 20, rolls: 3, most: 6, prizes: [2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 8, 10, 12, 15, 22] }, 5: { need: 4, gift: 1 / 7, rolls: 5, most: 9, prizes: [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 10, 12, 15, 18, 30] } };
export const LAMPS = 20, TAX = { 5: 10, 14: 20 }, MOST_X = 5;                                       // lamp 0 is the start: no prize; lamps that take 10 and 20 %; past the start all prizes x2, x3 ... up to x5
const mix = (a, b, c) => { let h = (a ^ Math.imul(b + 1, 0x9e3779b1) ^ Math.imul(c + 1, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const some = (r, from, n) => { const L = from.slice(); for (let i = 0; i < n; i++) { const j = i + r.int(L.length - i), t = L[i]; L[i] = L[j]; L[j] = t; } return L.slice(0, n); };
const TWELVE = Array.from({ length: 12 }, (_, i) => i + 1), REST = Array.from({ length: 25 }, (_, i) => i).filter((i) => i !== 12);
export function cardOf(seed, seat, k) { const r = rngOf(mix(seed, seat, k)), C = Array(25).fill(0); for (let c = 0; c < 5; c++) some(r, TWELVE, 5).forEach((n, i) => { C[i * 5 + c] = c * 12 + n; }); C[12] = 0; return C; }
export function giftOf(g, seat, k) { const r = rngOf(mix(g, seat, k + 40)), L = some(r, REST, GIFTS + 1); return { free: L.slice(0, GIFTS), gold: L[GIFTS], x: GOLD[r.weigh(GOLD.map((q) => q[1]))][0] }; }
export function ticketsOf(seed) { const L = some(rngOf(mix(seed, 90, 1)), Array.from({ length: NUMBERS }, (_, i) => i + 1), 7); return { 3: L.slice(0, 3).sort((a, b) => a - b), 5: L.slice(3).sort((a, b) => a - b) }; }
// what is stamped on a card once these balls are out: [25] true/false
export const stamped = (card, gift, has) => card.map((n, i) => i === 12 || (!!gift && gift.free.includes(i)) || has.has(n));
export const full = (st) => LINES.filter((L) => L.every((i) => st[i]));
export const worth = (st, gift) => full(st).reduce((s, L) => s + LINE * (gift && L.includes(gift.gold) ? gift.x : 1), 0);   // x the bet
// ---- the dice and the lamps
export function throwAll(rng, kind) {
  const T = TICKETS[kind], P = some(rng, T.prizes, T.prizes.length), board = Array.from({ length: LAMPS }, (_, i) => (i === 0 || TAX[i] ? 0 : P.pop())), rolls = []; let allow = T.rolls;
  while (rolls.length < allow) { const a = 1 + rng.int(6), b = 1 + rng.int(6); rolls.push([a, b]); if (a === b) allow = Math.min(T.most, allow + 1); } return { board, rolls };
}
export function walk({ board, rolls }) { // the light's way: every throw { from, to, sum, pass, x, prize, tax, total } (total in the bet's times)
  let at = 0, x = 1, total = 0; return rolls.map(([a, b]) => { const from = at, sum = a + b; let pass = false; at += sum; if (at >= LAMPS) { at -= LAMPS; pass = true; x = Math.min(MOST_X, x + 1); } const tax = TAX[at] || 0, prize = board[at] * x; total = tax ? total * (100 - tax) / 100 : total + prize; return { from, to: at, sum, dice: [a, b], pass, x, prize, tax, total: Math.round(total * 1e6) / 1e6, twin: a === b }; });
}
export const start = () => ({ s: 1, n: 0, last: [] });
export function roll(rng, bets, state) {
  const s = state || start(), balls = some(rng, Array.from({ length: NUMBERS }, (_, i) => i + 1), DRAWN), has = new Set(balls), g = rng.int(4294967296), T = ticketsOf(s.s), show = { s: s.s, g, balls, n: s.n || 0 }, pay = {}, memo = {};
  for (const k of [3, 5]) { const q = TICKETS[k], gift = rng.next() < q.gift ? rng.int(q.need) : -1; if (gift >= 0) (show.gift = show.gift || {})[k] = gift; if (T[k].every((n, i) => i === gift || has.has(n))) (show.b = show.b || {})[k] = throwAll(rng, k); }
  const put = (seat, n) => { if (n > 0) pay[seat] = (pay[seat] || 0) + n; };
  for (const { seat, n, on } of bets) { if (on[0] === 't') { const b = show.b && show.b[on[1]]; if (b) { const w = walk(b); put(seat, Math.floor(n * w[w.length - 1].total + 1e-6)); } continue; }
    const k = +on[1], key = seat * 4 + k; if (memo[key] === undefined) { const G = giftOf(g, seat, k); memo[key] = worth(stamped(cardOf(s.s, seat, k), G, has), G); } put(seat, n * memo[key]); }
  return { pay, show, secs: secsOf(show), state: { s: rng.int(4294967296), n: (s.n || 0) + 1, last: balls } };
}
// ---- how long everything takes, s (look.js acts by the same numbers)
export const SECS = { wait: 14, gifts: 3.4, ball: 1.72, done: 3.6, call: 4.2, fall: 5.6, kick: 2.7, step: 0.17, over: 1.1, prize: 1.35, end: 4.2, slam: 2.4 };
export const bonusSecs = (b) => SECS.slam + SECS.call + SECS.fall + SECS.end + walk(b).reduce((t, w, i) => t + (i ? SECS.kick : 0) + w.sum * SECS.step + (w.pass ? SECS.over : 0) + SECS.prize, 0);
export const secsOf = (show) => Math.round((SECS.gifts + DRAWN * SECS.ball + SECS.done + Object.values(show.b || {}).reduce((t, b) => t + bonusSecs(b), 0)) * 10) / 10;
// ---- worked out exactly (no chance in it)
const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }, all = (j) => { let r = 1; for (let i = 0; i < j; i++) r *= (DRAWN - i) / (NUMBERS - i); return r; };
export function exact() {
  const xm = GOLD.reduce((s, [x, w]) => s + x * w, 0) / 1000; let card = 0; for (const [n, L] of [[8, 5], [4, 4]]) for (let k = 0; k <= Math.min(L, GIFTS); k++) { const j = L - k, p = choose(L, k) * choose(24 - L, GIFTS - k) / choose(24, GIFTS) * all(j); card += LINE * n * p * (1 + (xm - 1) * j / (24 - GIFTS)); }
  const ticket = (kind) => { const T = TICKETS[kind], mean = T.prizes.reduce((a, b) => a + b, 0) / T.prizes.length, seen = new Map(), often = (1 - T.gift) * all(T.need) + T.gift * all(T.need - 1);
    const go = (at, x, done, allow) => { if (done === allow) return [1, 0]; const key = [at, x, done, allow].join(); if (seen.has(key)) return seen.get(key); let A = 0, B = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { let p = at + a + b, X = x; if (p >= LAMPS) { p -= LAMPS; X = Math.min(MOST_X, x + 1); } const [c, d] = go(p, X, done + 1, a === b ? Math.min(T.most, allow + 1) : allow); A += c * (TAX[p] ? 1 - TAX[p] / 100 : 1) / 36; B += (c * (p && !TAX[p] ? mean * X : 0) + d) / 36; } seen.set(key, [A, B]); return [A, B]; };
    const gives = go(0, 1, 0, T.rolls)[1]; return { often, gives, back: often * gives }; };
  return { card, t3: ticket(3), t5: ticket(5) };
}

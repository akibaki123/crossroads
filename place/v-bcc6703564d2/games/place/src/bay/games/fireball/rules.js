// THE FIREBALL ROULETTE, the sums. A single-zero roulette (roulette-kit/rules.js) where a straight number pays 25 to 1; what is kept there pays for the fire. Every other bet pays as on any table. Pure.
//   a round: the volcano spits 3 to 7 fireballs, each sets a number alight; about one in eight brings a multiplier, x2 to x20. The ball on a burning number: the great shot out over the sea into 149 rings. A plain ring is a prize, 30 to 500; a green one
//   doubles what is written on all of them and throws it up again. prize = what the ring says x doubles x the number's own x, at most CAP. It comes INSTEAD of the 25 to 1 and is read the same way: "30x" is 30 to 1, the bet itself comes back too.
// Published of the real one: 25, 17, 11, 8, 5, 2, 1 to 1; 149 pockets, plain ones 30x to 500x, a smaller number that double; the 2,500x cap. Measured over 133,475 rounds (livecasinodata.com): how many numbers burn (MANY), how often each multiplier (OFTEN0). How many pockets of each kind is not published: HOLDS is ours.
import { BETS, split, payOf } from '../roulette-kit/rules.js';
export const CAP = 2500, D = 'x2';
export const HOLDS = [[500, 1], [300, 3], [200, 6], [150, 8], [100, 19], [75, 23], [50, 38], [30, 42], [D, 9]], LOW = 30;   // what is in the rings, how many of each: 149
export const MANY = [30.6, 28.8, 23.0, 11.7, 5.9], TIMES = [1, 2, 3, 4, 5, 7, 10, 15, 20], OFTEN0 = [87.21, 4.05, 4.11, 1.87, 1.28, 0.75, 0.47, 0.21, 0.05];   // how likely 3, 4, 5, 6, 7 burning numbers are; their multipliers, as measured
const sum = (L) => L.reduce((a, b) => a + b, 0), memo = new Map();
// where each lies: rings of six round the middle, seven deep (1 + 6 + 12 ... + 42 = 169, the 20 outermost corners left out). [x, z] in ring widths, z out to sea; the rich ones are spread, never two green ones side by side
export const RINGS = (() => {
  const P = []; for (let q = -7; q <= 7; q++) for (let r = -7; r <= 7; r++) if (Math.abs(q + r) <= 7) P.push([q + r / 2, r * Math.sqrt(3) / 2]);
  P.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])); P.length = 149;
  const val = Array(149).fill(0), order = [], far = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 149; i++) order.push(i); for (let i = 148; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const put = (v, n, gap) => { for (let g = gap; n > 0; g -= 0.5) for (const i of order) if (n > 0 && !val[i] && !P.some((_, j) => val[j] === v && far(i, j) < g)) { val[i] = v; n--; } };
for (const [v, n] of [...HOLDS].sort((a, b) => a[1] - b[1])) put(v, n, v === D ? 4 : n < 4 ? 6 : n < 10 ? 4 : n < 25 ? 2.2 : 1);
  return P.map(([x, z], i) => ({ x, z, v: val[i] }));
})();
// what a shot is worth when all in the rings is already times x
export function worth(x) { if (x * LOW >= CAP) return CAP; if (!memo.has(x)) memo.set(x, sum(HOLDS.map(([v, n]) => n * (v === D ? worth(x * 2) : Math.min(CAP, v * x)))) / 149); return memo.get(x); }
export const FIRES = sum(MANY.map((w, i) => w * (i + 3))) / sum(MANY), SHOT = FIRES / 37;   // burning numbers a round; how often the ball falls on one
// a straight bet: 26/37 without the shot, (prize + 1)/37 with it; to be 36/37 the prize must be NEED on average. The measured chances of x2 to x20 are all taken times LEAN (close to 1) so that this is exact
const NEED = (36 - 26 * (1 - SHOT)) / SHOT - 1, more = sum(OFTEN0.map((w, i) => w * (worth(TIMES[i]) - worth(1)))) / 100;
export const LEAN = (NEED - worth(1)) / more, OFTEN = OFTEN0.map((w, i) => (i ? w * LEAN : 100 - (100 - w) * LEAN) / 100);
export const isNum = (on) => /^s\d/.test(split(on)[1]);
export const plain = (on, n, win) => (isNum(on) ? payOf(on, n, win) / 36 * 26 : payOf(on, n, win));   // what a bet gives back without the shot, itself in it
export function firesOf(rng) { const n = 3 + rng.weigh(MANY), L = Array.from({ length: 37 }, (_, i) => i), out = []; for (let i = 0; i < n; i++) { const [k] = L.splice(rng.int(L.length), 1); out.push([k, TIMES[rng.weigh(OFTEN)]]); } return out; }
// the shot: which rings it lies in, one after another (all but the last are green)
export function shotOf(rng, x) { const path = []; let k = x; do { path.push(rng.int(149)); if (RINGS[path[path.length - 1]].v !== D) break; k *= 2; } while (k * LOW < CAP); if (RINGS[path[path.length - 1]].v === D) { let i; do i = rng.int(149); while (RINGS[i].v === D); path.push(i); } return { x, path, prize: read(x, path) }; }
export const read = (x, path) => Math.min(CAP, RINGS[path[path.length - 1]].v * x * 2 ** (path.length - 1));
export function settle(bets, win, shot) { const pay = {}; for (const b of bets) { const p = shot && isNum(b.on) && +split(b.on)[1].slice(1) === win ? b.n * (shot.prize + 1) : plain(b.on, b.n, win); if (p) pay[b.seat] = (pay[b.seat] || 0) + p; } return pay; }
// s. The ball lies BALL after the bets close; all numbers burn by LIT. The shot: the roar, the flight, the hops, one more leap for each green ring, the number over it
export const FIRST = 2.4, GAP = 0.72, LIT = FIRST + 7 * GAP, BALL = 13, ROAR = 2.6, FLY = 2.5, HOP = [0.75, 0.6, 0.48], LEAP = 1.9, SHOW = 3.2;
export const shotSecs = (path) => ROAR + FLY + sum(HOP) + (path.length - 1) * (LEAP + 0.5) + SHOW, PAID = 6.5;
// what a bet gives back, worked out over every number (the check)
export function exact(on) { const nums = BETS[split(on)[1]].nums, w = sum(TIMES.map((x, i) => OFTEN[i] * worth(x))); let s = 0; for (const win of nums) s += isNum(on) ? (1 - SHOT) * plain(on, 1, win) + SHOT * (w + 1) : plain(on, 1, win); return s / 37; }

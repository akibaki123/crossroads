// SREĆNIH 6 (the draw he calls Lucky 6; his 30 Dec, claude/CASINO.md "Numbers"). Pure sums, no clock and no money of their own.
//   48 numbers, 35 are drawn. A slip has 6 to 10 numbers; all six of a six must drop. What it pays goes by the place the sixth came in (PAY). Two of the 35 places wear a clover: one of his six on one of them x2, both x4.
//   7 to 10 numbers are a system: every six in them plays, the stake is split over them. A colour ticket is the six numbers of one colour.
//   CUT of the stake goes to the house: what is won with numbers gives back 96% (by sum: exact(), test/house-lucky6.mjs). On top the jackpot: every round each slip gets a code of four digits, the round draws one.
//   THE JACKPOT PAYS BY THE BET (his 31 Dec, "Do both"; before, a bet of 10 won as much as one of 500 and gave back 147%): the chance is the same for all, the biggest stake takes the whole pot, a smaller one its share (jackOf), the rest stays in.
//   So it is worth 1% of any stake while the pot stands at POT: 97% with the numbers. Every 50,000 that players' own stakes have put on top (POT_IN) are worth 1% more; by itself it settles at 98 to 99%.
// WHAT A ROUND DRAWS IS WORKED OUT FROM ITS NUMBER, and its number from the clock: nobody has to be there, every page has the same balls, and slips of somebody who was away are settled exactly as if he had watched.
// (Whoever reads this code can work out a draw ahead: he knows and said go, 30 Dec 23:32: a game among friends.)
export const N = 48, DRAWN = 35, PICK = 6, MOST = 10, CUT = 0.06, CLOVERS = 2;
export const SLIPS = 4, ROUNDS = 10, STAKES = [10, 20, 30, 50, 100, 150, 200, 300, 400, 500];
export const POT = 50000, POT_IN = 0.02, CODES = 10000, TOP = STAKES[STAKES.length - 1];
export const jackOf = (pot, stake) => Math.floor(pot * stake / TOP + 1e-7), afterJack = (pot, paid) => Math.max(POT, Math.round((pot - paid) * 100) / 100);   // what a slip of this stake takes out of the pot; what is in it then (the house fills it up to POT)
// what the sixth number pays, by the place it came in: 6th ... 35th, times the stake after the cut
export const PAY = [7000, 5000, 3000, 1400, 700, 400, 200, 150, 100, 75, 65, 55, 50, 45, 40, 30, 20, 18, 15, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1];
export const payAt = (place) => (place >= PICK && place <= DRAWN ? PAY[place - PICK] : 0);
export const colourOf = (n) => (n - 1) % 8, ofColour = (c) => Array.from({ length: PICK }, (_, i) => i * 8 + c + 1);

// ---- the clock of a round: s of betting, then the draw. t: the real time in s, the same everywhere
export const TIME = { BET: 60, LEAD: 2.6, BALL: 1.8, END: 70 }, ROUND = TIME.BET + TIME.END;
export const roundAt = (t) => Math.floor(t / ROUND);
export const inRound = (t) => t - roundAt(t) * ROUND;
export const ballAt = (i) => TIME.BET + TIME.LEAD + i * TIME.BALL;   // s into the round when ball i (1 ... 35) has landed
export const ballsOut = (s) => (s < ballAt(1) ? 0 : Math.min(DRAWN, Math.floor((s - TIME.BET - TIME.LEAD) / TIME.BALL + 1e-6)));
export const CODE_AT = ballAt(DRAWN) + 1.6;                          // s into the round when the jackpot's code is out
// balls that are out at time t in round r: all of an old one, none of one to come
export const outAt = (r, t) => { const q = roundAt(t); return r < q ? DRAWN : r > q ? 0 : ballsOut(inRound(t)); };
export const codeOut = (r, t) => r < roundAt(t) || (r === roundAt(t) && inRound(t) >= CODE_AT);
// the first round a slip paid for at t plays in
export const nextFor = (t) => roundAt(t) + (inRound(t) < TIME.BET ? 0 : 1);

// ---- chance: 128 bits of sfc32 out of a round's number (or a slip's name), shuffled well enough that neighbours have nothing to do with each other
const mix = (h, k) => { h = Math.imul(h ^ k, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return (h ^ (h >>> 13)) >>> 0; };
export function hash(s, seed = 0x5bd1e995) { let h = seed >>> 0; for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i) + i * 131); return mix(h, s.length + 77); }
export function chance(key) {
  let a = hash(key, 0x1b873593), b = hash(key, 0xe6546b64), c = hash(key, 0x3c6ef372), d = 1;
  const next = () => { const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; };
  for (let i = 0; i < 15; i++) next(); return next;
}
const known = new Map();
// { balls: [35 numbers in their order], at: [place of each number 1..48, 0: not drawn], clover: [two places], code: the jackpot's }
export function draw(r) {
  const was = known.get(r); if (was) return was; const f = chance('srecnih6/' + r), all = Array.from({ length: N }, (_, i) => i + 1), at = Array(N + 1).fill(0);
  for (let i = 0; i < DRAWN; i++) { const j = i + Math.floor(f() * (N - i)); [all[i], all[j]] = [all[j], all[i]]; at[all[i]] = i + 1; }
  const a = 1 + Math.floor(f() * DRAWN); let b = 1 + Math.floor(f() * (DRAWN - 1)); if (b >= a) b++; const D = { r, balls: all.slice(0, DRAWN), at, clover: [Math.min(a, b), Math.max(a, b)], code: Math.floor(f() * CODES) };
  known.set(r, D); if (known.size > 60) known.delete(known.keys().next().value); return D;
}
export const codeOf = (id, r) => Math.floor(chance(`kod/${id}/${r}`)() * CODES), four = (c) => String(c).padStart(4, '0');

// ---- a slip's numbers
export const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return Math.round(r); };
export const okNums = (L) => Array.isArray(L) && L.length >= PICK && L.length <= MOST && new Set(L).size === L.length && L.every((n) => Number.isInteger(n) && n >= 1 && n <= N);
export const sixes = (n) => choose(n, PICK);
const SETS = {}; function sets(n) { if (SETS[n]) return SETS[n]; const out = [], go = (i, L) => { if (L.length === PICK) { out.push(L); return; } for (let k = i; k < n; k++) go(k + 1, [...L, k]); }; go(0, []); return (SETS[n] = out); }
// what these numbers have won with the first k balls of D, times the stake after the cut (a system: the mean over its sixes)
export function times(nums, D, k = DRAWN) {
  const P = nums.map((n) => (D.at[n] && D.at[n] <= k ? D.at[n] : 0)); if (P.filter(Boolean).length < PICK) return 0; const C = D.clover, x = (q) => (q === C[0] || q === C[1] ? 1 : 0);
  if (nums.length === PICK) return payAt(Math.max(...P)) * [1, 2, 4][P.reduce((s, q) => s + x(q), 0)];
  let sum = 0; for (const S of sets(nums.length)) { let last = 0, cl = 0, ok = true; for (const i of S) { const q = P[i]; if (!q) { ok = false; break; } if (q > last) last = q; cl += x(q); } if (ok) sum += payAt(last) * [1, 2, 4][cl]; } return sum / sixes(nums.length);
}
export const win = (stake, m) => Math.round(stake * (1 - CUT) * m + 1e-7);

// ---- what it gives back, by sum: every place the sixth can come in, every way the clovers can lie. stake: with the rounding to whole money of a six at that stake; left out: without any
export function exact(stake) {
  const all = choose(N, PICK), two = choose(DRAWN, CLOVERS), cl = [choose(DRAWN - PICK, 2), PICK * (DRAWN - PICK), choose(PICK, 2)].map((n) => n / two), X = [1, 2, 4]; let back = 0, hit = 0, table = 0;
  for (let k = PICK; k <= DRAWN; k++) { const p = choose(k - 1, PICK - 1) / all; hit += p; table += p * payAt(k); for (let i = 0; i < 3; i++) back += p * cl[i] * (stake ? win(stake, payAt(k) * X[i]) / stake : (1 - CUT) * payAt(k) * X[i]); }
  return { back, hit, table, clover: cl[0] + 2 * cl[1] + 4 * cl[2] };
}

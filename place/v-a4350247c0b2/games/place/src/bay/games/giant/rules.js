// The giant slot: three reels of three, five lines, a second chance for the third reel, a wheel when all nine are alike. Pure. (CASINO.md: plays like Fire Joker, 96.15%, at most 800 times the bet.)
// The strips are our own, searched until the sum over every stop came out at 96.15% (exact: check.mjs bay): 25.2% of spins pay, the second chance comes 1 in 31, the wheel 1 in 226.
export const SYM = ['x', 'cherry', 'lemon', 'grapes', 'plum', 'bar', 'star', 'seven', 'wild'], WILD = 8;
export const PAY = [2, 4, 5, 6, 7, 15, 20, 25, 80];                                  // three alike on a line, in line bets (a line bet is a fifth of the bet)
export const LINES = [[0, 0, 0], [1, 1, 1], [2, 2, 2], [0, 1, 2], [2, 1, 0]];        // which row on each reel, 0 = top
export const WHEEL = [[1, 30], [2, 28], [3, 18], [4, 10], [5, 8], [7, 4], [10, 2]];  // times, how often in 100
export const wound = (S, letters) => S.map((s) => s.split(' ').flatMap((q) => Array(+q[1] || 1).fill(letters.indexOf(q[0]))));   // 'c3 w1' -> the strip
export const STRIPS = wound(['c3 p3 x3 c1 l2 g1 s1 w3 73 b2 c1 l2', 'w3 s1 c2 x3 w1 c3 l3 x3 b2 c3 g3 73 c1 p3 s2', 'x1 b3 s1 p3 g3 w3 s2 x1 72 l3 g2 c2 p1'], 'xclgpbs7w');
export const windowOf = (S, i) => { const n = S.length; return [S[i % n], S[(i + 1) % n], S[(i + 2) % n]]; }, windowAt = (r, i) => windowOf(STRIPS[r], i);
// what these pay together: the symbol, WILD if all are wild, -1 if they aren't alike
export const alike = (L) => { let s = WILD; for (const q of L) if (q !== WILD) { if (s === WILD) s = q; else if (s !== q) return -1; } return s; };
export function settle(W) { // three windows -> { lines: [[line, symbol, pays]], sum, all }
  const lines = []; let sum = 0; LINES.forEach((l, i) => { const s = alike([W[0][l[0]], W[1][l[1]], W[2][l[2]]]); if (s >= 0) { lines.push([i, s, PAY[s]]); sum += PAY[s]; } });
  return { lines, sum, all: alike(W.flat()) >= 0 };
}
export function chance(W) { // no line, and two reels full of one symbol: which reel spins again, or -1
  const f = W.map(alike); for (let k = 2; k >= 0; k--) { const a = f[(k + 1) % 3], b = f[(k + 2) % 3]; if (a >= 0 && b >= 0 && alike([a, b]) >= 0) return k; } return -1;
}
export const start = () => ({ at: [4, 9, 7] });                                       // where the reels stand
export function roll(rng, bet) {
  const at = STRIPS.map((S) => rng.int(S.length)), show = { at: at.slice(), again: -1, to: 0, lines: [], x: 0 }; let W = at.map((i, r) => windowAt(r, i)), R = settle(W);
  if (!R.sum) { const k = chance(W); if (k >= 0) { at[k] = rng.int(STRIPS[k].length); show.again = k; show.to = at[k]; W = at.map((i, r) => windowAt(r, i)); R = settle(W); } }
  if (R.all) show.x = WHEEL[rng.weigh(WHEEL.map((w) => w[1]))][0];
  show.lines = R.lines; const pay = (bet.n / 5) * R.sum * (show.x || 1); return { pay, show, state: { at } };
}

// THE BOOK: five reels of three on its page, ten lines from the left, the little book is wild and scatter. Pure. (CASINO.md: plays like Book of Ra Deluxe, 95.1%.)
// Three books anywhere: ten free spins, one symbol is chosen. In them, after the lines are paid, it fills every reel it stands on, if it stands on enough of them to pay at all, and pays again on all ten lines, wherever those reels are.
// After a win, or after all of the free spins: red or black, a card out of 52, right doubles it, wrong loses it, five times at most (his 28 Dec). Half and half, so the pay-back stays. Nobody has to: the win is in his pocket already, state.dbl is only an offer (it takes the win out again); the next spin, or getting up, takes the offer away.
// The strips are ours (the real ones aren't published), searched until the exact sum, exact() below, came out at 95.12%. No symbol comes twice within three rows, so a reel shows each at most once.
export const SYM = ['pirate', 'mammoth', 'volcano', 'cat', 'key', 'fish', 'anchor', 'dice', 'cherries', 'book'], BOOK = 9;
export const PAY = [[0, 0, 10, 100, 1000, 5000], [0, 0, 5, 40, 400, 2000], [0, 0, 5, 30, 100, 750], [0, 0, 5, 30, 100, 750], [0, 0, 0, 5, 40, 150], [0, 0, 0, 5, 40, 150], [0, 0, 0, 5, 25, 100], [0, 0, 0, 5, 25, 100], [0, 0, 0, 5, 25, 100]];   // so many alike from the left, in line bets (a tenth of the bet each)
export const BOOKS = [0, 0, 0, 2, 20, 200], FREE = 10, CAP = 10000, TIMES = 5;                     // books anywhere, in whole bets; free spins they bring, again and again; the most one bet can bring with all its free spins, in bets
export const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [1, 2, 2, 2, 1], [1, 0, 0, 0, 1], [2, 2, 1, 0, 0], [0, 0, 1, 2, 2], [2, 1, 1, 1, 0]];   // which row on each reel, 0 = top
export const STRIPS = ['PhkfdakhdfadhCkdaVhfahVkBakfhdVCaMk', 'fakhadhVfdafChVfadhkCdkfdkhaMBfhCdP', 'fdhkaVfkCfdhMaPkMVBkdCfdMhafhakP', 'PkVPdkhafChkfhMaVhdaMdCBadCkfaMhadVf', 'ChkahPdhBdafVdhfCkdfkadMafMahdfhaMkPCfV'].map((s) => Array.from(s, (q) => 'PMVCkfadhB'.indexOf(q)));
export const windowAt = (r, i) => { const S = STRIPS[r], n = S.length; return [S[i % n], S[(i + 1) % n], S[(i + 2) % n]]; };
export const least = (s) => (PAY[s][2] ? 2 : 3);                                        // on how many reels it must stand to pay
export function settle(W) { // five windows -> { lines: [[line, symbol, how many, pays]], sum, books }
  const lines = []; let sum = 0; LINES.forEach((l, i) => { let s = BOOK, k = 0; for (; k < 5; k++) { const q = W[k][l[k]]; if (q === BOOK) continue; if (s === BOOK) s = q; else if (q !== s) break; } const p = PAY[s === BOOK ? 0 : s][k]; if (p) { lines.push([i, s === BOOK ? 0 : s, k, p]); sum += p; } });
  return { lines, sum, books: W.reduce((n, w) => n + w.includes(BOOK), 0) };
}
export const start = () => ({ at: [33, 22, 12, 21, 7], free: 0, bet: 10, sym: -1, won: 0, all: 0 });   // where the reels stand; free spins left, on which bet, the chosen symbol, what they have brought, how many there were
export const cost = (n, S) => (S.free > 0 ? 0 : n);
export function roll(rng, b, S) {
  const on = S.free > 0, n = on ? S.bet : b.n, at = STRIPS.map((s) => rng.int(s.length)), W = at.map((i, r) => windowAt(r, i)), R = settle(W), show = { at, lines: R.lines, free: on ? 1 : 0 }; let sum = R.sum + BOOKS[R.books] * 10, x = 0, grow = [];
  if (on) { grow = [0, 1, 2, 3, 4].filter((r) => W[r].includes(S.sym)); if (grow.length >= least(S.sym)) { x = PAY[S.sym][grow.length] * 10; show.grow = grow; show.x = x; sum += x; } }
  if (R.books > 2) show.add = FREE; if (R.books > 2 && !on) show.sym = rng.int(9);
  const before = on ? S.won : 0, pay = Math.min((n / 10) * sum, CAP * n - before), won = before + pay, full = won >= CAP * n, free = full ? 0 : (on ? S.free - 1 : 0) + (show.add || 0);
  show.left = free; show.won = won; if (on && !free) show.end = 1;
  const all = free ? 0 : won, dbl = all && all * 2 <= CAP * n ? { n: all, k: 0 } : undefined;
  return { pay, show, state: free > 0 ? { at, free, bet: n, sym: on ? S.sym : show.sym, won: on ? won : 0, all: (on ? S.all : 0) + (show.add || 0) } : { at, free: 0, bet: n, sym: -1, won: 0, all: 0, dbl } };
}
export const isRed = (card) => card % 4 === 1 || card % 4 === 2;                        // a card 0 to 51: % 4 spade, heart, diamond, club; / 4 the ace, two ... king
export const moveCost = (v, S) => ((v === 'r' || v === 'b') && S.dbl ? S.dbl.n : 0);    // the whole win is on it
function guess(rng, v, S) { const { n, k } = S.dbl, card = rng.int(52), ok = isRed(card) === (v === 'r'), on = ok && k + 1 < TIMES && n * 4 <= CAP * S.bet; return { pay: ok ? n * 2 : 0, show: { dbl: v, card, ok, n, k }, state: { ...S, dbl: on ? { n: n * 2, k: k + 1 } : undefined } }; }
export const move = (rng, v, S) => ((v === 'r' || v === 'b') && S.dbl && !S.free ? guess(rng, v, S) : v === 'on' && S.free > 0 ? roll(rng, { n: S.bet }, S) : null);   // the free spins go on by themselves while somebody stands there (the look asks)
export const leave = (S) => ({ state: { ...S, dbl: undefined }, back: 0 });              // he gets up: his win is in his pocket already, the offer goes with him
// the exact sum over every stop: { back, lines, books, bonus: 1 in so many, free: what ten free spins and all they bring are worth, in bets }. (The cap is left out: it takes under a thousandth of a point.)
export function exact() {
  const p = STRIPS.map((s) => SYM.map((_, q) => s.filter((v) => v === q).length / s.length)), pays = (s, k) => PAY[s < 0 ? 0 : s][k]; let lines = 0;
  const go = (r, s, pr) => { if (!pr) return; if (r === 5) { lines += pr * pays(s, 5); return; } for (let q = 0; q < 10; q++) if (q === BOOK || s < 0 || q === s) go(r + 1, q === BOOK ? s : q, pr * p[r][q]); else lines += pr * p[r][q] * pays(s, r); }; go(0, -1, 1);
  const on = (q) => p.reduce((d, c) => { const e = [0, 0, 0, 0, 0, 0]; d.forEach((v, i) => { e[i] += v * (1 - 3 * c[q]); if (i < 5) e[i + 1] += v * 3 * c[q]; }); return e; }, [1, 0, 0, 0, 0, 0]), of = (d, f) => d.reduce((a, v, k) => a + v * f[k], 0), d = on(BOOK), books = of(d, BOOKS), three = d[3] + d[4] + d[5];
  let fills = 0; for (let s = 0; s < 9; s++) fills += of(on(s), PAY[s]) / 9; const free = FREE / (1 - FREE * three) * (lines + books + fills); return { back: lines + books + three * free, lines, books, bonus: 1 / three, free };
}

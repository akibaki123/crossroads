// The big house: 7 x 7 windows, five or more alike who touch win, go, and those above come down. Pure. (Plays like Sugar Rush: 96.5%, a win every 2.9th spin, the bonus 1 in 323, at most 5000 times the bet.)
// Its pay table and rules are the real one's; how often each neighbour lives where isn't published. Ours: every window draws on its own, and in some spins ("a full house", FULL) whole staircases of one family live there.
// Tuned with a copy of this file in C (same generator, the same sums to the last piece of gold): see media/review/P16-bighouse.md.
export const N = 7, CAP = 5000, POST = 7;                                             // a side; at most so many bets; the kind that brings the free spins (the trumpeter)
export const PAY = [ // 5, 6, ... 14, 15 or more alike, in twentieths of the bet
  [4, 5, 6, 8, 10, 20, 30, 50, 100, 200, 400], [5, 6, 8, 10, 15, 25, 40, 60, 120, 240, 500], [6, 8, 10, 15, 20, 30, 50, 70, 160, 300, 600], [8, 10, 15, 20, 25, 40, 60, 100, 200, 400, 800],
  [10, 15, 20, 25, 30, 60, 90, 200, 400, 800, 1200], [15, 20, 25, 30, 40, 80, 120, 250, 600, 1200, 2000], [20, 30, 35, 40, 50, 100, 150, 300, 700, 1400, 3000]];
export const SPINS = [0, 0, 0, 10, 12, 15, 20, 30];                                   // for so many trumpeters
const W = [30, 27, 25, 23, 21, 20, 18], SUM = W.reduce((a, b) => a + b), CUM = W.map((w, i) => W.slice(0, i + 1).reduce((a, b) => a + b) / SUM);
export const LIVE = { post: 0.00625, full: [0.077, 0.414], like: [0.433, 0.3] };        // a trumpeter in a window (one a staircase at most); how often a full house, and how likely one there is as the one below him: [ordinary, free spins]
export const times = (lv) => (lv > 1 ? 1 << (lv - 1) : 0);                            // what a window's mark is worth: 1 only marked, 2 x2, 3 x4 ... 8 x128
// the groups that win: [[windows, kind]]; window = row * 7 + column, row 0 on top
export function groups(g) {
  const seen = new Uint8Array(49), out = [];
  for (let i = 0; i < 49; i++) { if (seen[i] || g[i] === POST) continue; const q = [i], k = g[i]; seen[i] = 1; for (let h = 0; h < q.length; h++) { const x = q[h], c = x % 7; for (const y of [x > 6 ? x - 7 : -1, x < 42 ? x + 7 : -1, c ? x - 1 : -1, c < 6 ? x + 1 : -1]) if (y >= 0 && !seen[y] && g[y] === k) { seen[y] = 1; q.push(y); } } if (q.length > 4) out.push([q, k]); }
  return out;
}
export const worth = (q, k, lv) => { let m = 0; for (const i of q) m += times(lv[i]); return [PAY[k][Math.min(10, q.length - 5)], m || 1]; };   // [twentieths, times]
// winners out, the rest down, next() for who comes in from the top; from: where each one was (under 0: so many floors over the house)
export function fall(g, won, next) {
  const from = Array(49); for (let c = 0; c < 7; c++) { let w = 6; for (let r = 6; r >= 0; r--) if (!won[r * 7 + c]) { g[w * 7 + c] = g[r * 7 + c]; from[w * 7 + c] = r; w--; } const n = w + 1; for (let r = 0; r < n; r++) g[r * 7 + c] = -1; let last = -1; for (; w >= 0; w--) { last = g[w * 7 + c] = next(c, last); from[w * 7 + c] = w - n; } } return from;
}
export const start = () => ({ g: '0123456123456023456013456012456012356012346012345', lv: '', free: 0, of: 0, bet: 0, won: 0 });
// state: g who lives where, lv the marks (only while free spins run), free how many are left, of how many there were, bet what they run on, won what the round has brought (twentieths)
// show: g who comes in, d who comes in after them (in order), lv the marks it starts with, f this was a free spin, add free spins won now, free left, won gold of the whole round; all the rest is worked out again from g and d (look.js)
export function roll(rng, bet, S) {
  const f = S.free > 0 ? 1 : 0, n = f ? S.bet : bet.n, lv = f && S.lv ? [...S.lv].map(Number) : Array(49).fill(0), like = rng.next() < LIVE.full[f] ? LIVE.like[f] : 0, g = Array(49).fill(-1); let d = '', sum = 0, at = f ? S.won : 0, cap = false;
  const next = (c, last) => {
    let u = rng.next(); if (u < LIVE.post) { let has = false; for (let r = 0; r < 7; r++) if (g[r * 7 + c] === POST) has = true; if (!has) return POST; u = rng.next(); } else u = (u - LIVE.post) / (1 - LIVE.post);
    if (last >= 0) { if (u < like) return last; u = (u - like) / (1 - like); } for (let k = 0; k < 6; k++) if (u < CUM[k]) return k; return 6;
  };
  const family = (c, last) => { const k = next(c, last); if (k !== POST) famed = k; return k; }; let famed = -1;   // (the trumpeter doesn't break a family)
  for (let c = 0; c < 7; c++) { famed = -1; for (let r = 6; r >= 0; r--) g[r * 7 + c] = family(c, famed); } const g0 = g.join('');
  for (;;) {
    const G = groups(g); if (!G.length) break; const won = new Uint8Array(49); for (const [q, k] of G) { const [p, m] = worth(q, k, lv); sum += p * m; for (const i of q) won[i] = 1; }
    if (at + sum >= CAP * 20) { sum = CAP * 20 - at; cap = true; break; } for (let i = 0; i < 49; i++) if (won[i] && lv[i] < 8) lv[i]++;
    let was = -1; fall(g, won, (c) => { if (c !== was) { was = c; famed = -1; } const k = family(c, famed); d += k; return k; });
  }
  const add = cap ? 0 : SPINS[g.reduce((a, k) => a + (k === POST), 0)], free = cap ? 0 : S.free - f + add, on = free > 0, of = f ? S.of + add : add; at += sum;
  return { pay: sum * n / 20, show: { g: g0, d, lv: f ? S.lv : '', f, add, free, of, won: at * n / 20 }, state: { g: g.join(''), lv: on ? (f ? lv.join('') : '') : '', free, of: on ? of : 0, bet: n, won: on ? at : 0 } };
}

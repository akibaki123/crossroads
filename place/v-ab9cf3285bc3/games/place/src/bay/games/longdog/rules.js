// The long dog: three reels of three in his belly. Pure. (CASINO.md: plays like El Dorado Infinity Reels, published 95.51 to 96.54%.) A thing that lies on reel 1, 2 and 3, anywhere on them, pays; so he grows a reel, and one more on
// the multiplier. Does the new reel hold one of the things that still run from the left (or the golden bone, which is all of them), he grows again; does it not, that was it. It pays: every one of them that lies there x its worth x the
// multiplier. Twelve reels: the wall is full, 888 times the bet, whatever lies there.
// Free spins (his 28 Dec, as the real one has them): sausages in a win, that is on reels 1, 2 and 3: ten of them, and four more whenever it happens again in them. In them every reel he grows puts 2 on the multiplier, not 1. The storing and gambling of levels is left out.
export const SPECIAL = 8, GIVES = 10, MORE = 4;                                             // the sausages; the free spins they bring; and again in them
export const SYM = ['ball', 'boot', 'paper', 'duck', 'hydrant', 'cheese', 'medal', 'ham', 'sausage', 'cup', 'bone'], BONE = 10, FIRST = 3, FULL = 12, TOP = 888;
export const PAY = [2, 2, 2, 2, 3, 3, 4, 6, 8, 12];                                              // one of it, in tenths of the bet (three at least and x2 at least: the least win is 1.2 bets)
// how often a thing falls on one place, reel 1, reels 2 and 3, a reel he has grown (parts; searched until exact() below came out at 96.07%: 87.3 without the free spins and 8.8 from them; 24.4% of plays pay, 6 reels 1 in 28, 9 in 516, 12 in 8,898). No bone on reel 1.
export const ODDS = [[136, 128, 120, 112, 104, 96, 88, 80, 93, 64, 0], [163, 149, 135, 121, 107, 93, 79, 65, 51, 37, 5], [136, 128, 120, 112, 104, 96, 88, 80, 72, 64, 30]];
export const oddsOf = (r) => ODDS[r === 0 ? 0 : r < FIRST ? 1 : 2];
const draw = (rng, r) => [0, 1, 2].map(() => rng.weigh(oddsOf(r)));
const has = (w, s) => w.includes(s) || w.includes(BONE);
export const multOf = (n, free) => (n - FIRST) * (free ? 2 : 1) + 1;                     // three reels x1, four x2, ... eleven x9; in free spins x1, x3, ... x17
// windows (all the reels that came, the last one the one that brought nothing) -> { live: what ran after each reel, hits: the places that count, per kind, sum: tenths of the bet, x, full }
export function settle(W, free) {
  let live = SYM.map((_, s) => s).filter((s) => s !== BONE && [0, 1, 2].every((r) => has(W[r], s))); const runs = live.map((s) => ({ s, to: FIRST }));
  for (let r = FIRST; r < W.length; r++) { live = live.filter((s) => has(W[r], s)); for (const q of runs) if (live.includes(q.s)) q.to = r + 1; }
  let sum = 0; for (const q of runs) { q.n = 0; for (let r = 0; r < q.to; r++) for (const c of W[r]) if (c === q.s || c === BONE) q.n++; sum += q.n * PAY[q.s]; }
  return { runs, sum, x: multOf(W.length, free), full: W.length >= FULL };
}
export const start = () => ({ w: [[0, 8, 3], [9, 1, 6], [10, 4, 7]], free: 0, bet: 10, won: 0 });   // what lies in his belly; free spins left, on which bet, what they have brought
export const cost = (n, S) => (S.free > 0 ? 0 : n);
export const move = (rng, v, S) => (v === 'on' && S.free > 0 ? roll(rng, { n: S.bet }, S) : null);   // the free spins go on by themselves while somebody stands there (the look asks)
export function roll(rng, bet, S) {
  const on = !!S && S.free > 0, n = on ? S.bet : bet.n;
  const W = [0, 1, 2].map((r) => draw(rng, r)); let live = SYM.map((_, s) => s).filter((s) => s !== BONE && W.every((w) => has(w, s)));
  while (live.length && W.length < FULL) { const w = draw(rng, W.length); W.push(w); live = live.filter((s) => has(w, s)); }
  const R = settle(W, on), pay = !R.runs.length ? 0 : R.full ? n * TOP : (n / 10) * R.sum * R.x, add = R.runs.some((q) => q.s === SPECIAL) ? (on ? MORE : GIVES) : 0, free = (on ? S.free - 1 : 0) + add, won = on ? S.won + pay : 0, show = { w: W };
  if (add) show.add = add; if (on) { show.free = 1; if (!free) show.end = 1; } if (on || add) Object.assign(show, { left: free, won, bet: n }); return { pay, show, state: { w: W.slice(0, FIRST), free, bet: n, won: free ? won : 0 } };
}
// the exact sum: { back, wins, reach: [.. how often he gets n reels long ..], base: without the free spins, one: what one free spin gives back, every: the sausages 1 in so many, spins: how many free ones they bring in all }. what runs on from the left (a set) is all that matters for what comes; the pay is linear in what lies there
export function exact(odds = ODDS, pays = PAY) { const a = part(odds, pays, false), one = part(odds, pays, true).back, p = a.special, spins = GIVES / (1 - MORE * p); return { ...a, base: a.back, one, every: 1 / p, spins, back: a.back + p * spins * one }; }
function part(odds, pays, free) {
  const pr = odds.map((o) => { const t = o.reduce((a, b) => a + b); return o.map((v) => v / t); }), N = SYM.length;
  // for a set of live things L (bits) and a reel's odds: every outcome as [bits that go on, chance, worth that lies there on average, given it]
  const memo = {}, reel = (o, L) => { const k = o + ':' + L; if (memo[k]) return memo[k]; const M = new Map(), p = pr[o]; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) { const q = p[a] * p[b] * p[c]; if (!q) continue; let on = 0, w = 0; for (let s = 0; s < BONE; s++) if (L >> s & 1) { const n = [a, b, c].filter((v) => v === s || v === BONE).length; if (n) { on |= 1 << s; w += n * pays[s]; } } const e = M.get(on) || [0, 0]; e[0] += q; e[1] += q * w; M.set(on, e); } return (memo[k] = [...M].map(([on, [q, w]]) => [on, q, w / q])); };
  // but what lies there of a thing that falls out before reel 3 counts nothing: the first three by hand, things kept apart
  const reach = Array(FULL + 1).fill(0); let back = 0, wins = 0, special = 0;
  const run = (L, n, q, A) => { reach[n] += q; if (n === FULL) { back += q * TOP * 10; return; } const later = go(L, n); back += q * (A * later[0] + later[1]) + q * later[2]; for (let i = n + 1; i <= FULL; i++) reach[i] += q * later[3][i]; };
  const mg = {}, go = (L, n) => { // alive, n reels long, one more comes: [mean multiplier unless full, mean multiplier x what is still added, 888s, how often each length]
    const k = L + ':' + n; if (mg[k]) return mg[k]; const o = [0, 0, 0, Array(FULL + 1).fill(0)], m = n + 1; for (const [on, q, w] of reel(2, L)) { o[3][m] += q; if (m === FULL) { o[2] += q * TOP * 10; continue; } if (!on) { o[0] += q * multOf(m, free); continue; } const f = go(on, m); o[0] += q * f[0]; o[1] += q * (w * f[0] + f[1]); o[2] += q * f[2]; for (let i = m + 1; i <= FULL; i++) o[3][i] += q * f[3][i]; } return (mg[k] = o); };
  // reels 1 to 3: chance of each set that is on all three, and the mean worth of it
  const cnt = (o) => { const M = new Map(), p = pr[o]; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) { const q = p[a] * p[b] * p[c]; if (!q) continue; let on = 0; for (let s = 0; s < BONE; s++) if ([a, b, c].some((v) => v === s || v === BONE)) on |= 1 << s; let e = M.get(on); if (!e) M.set(on, e = [0, Array(BONE).fill(0)]); e[0] += q; for (let s = 0; s < BONE; s++) e[1][s] += q * [a, b, c].filter((v) => v === s || v === BONE).length; } return [...M].map(([on, [q, n]]) => [on, q, n.map((v) => v / q)]); };
  const c0 = cnt(0), c1 = cnt(1); for (const [a, qa, na] of c0) for (const [b, qb, nb] of c1) { if (!(a & b)) continue; for (const [c, qc, nc] of c1) { const L = a & b & c; if (!L) continue; let A = 0; for (let s = 0; s < BONE; s++) if (L >> s & 1) A += (na[s] + nb[s] + nc[s]) * pays[s]; wins += qa * qb * qc; if (L >> SPECIAL & 1) special += qa * qb * qc; run(L, FIRST, qa * qb * qc, A); } }
  return { back: back / 10, wins, reach, special };
}

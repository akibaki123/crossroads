// PUMA (COUGAR in English), the sums. 5 x 3, 10 lines, left to right. A cat that lands on one of the three middle columns covers all of it and stands for everything but the paw. Three, four, five paws anywhere: 10, 15, 20 free spins,
// two more for every paw in them; there a covered column stays covered. All three covered: he is out (look.js), and what is left of the bonus is played out in the same roll and paid.
// Known of the real one (IGT): the lines, the cat's columns, 10/15/20 and +2, the pays for five and the best one's 50/500/2500. Not published: the strips, the other pays, how often. Those are ours.
// state: { at: [5 stops], fr: 0 | 1 which strips they lie on, bet, free: spins left, stay: [0|1 x3], won: in this bonus, dead: how many he has had }
export const S = { CAT: 0, PAW: 1, BEAR: 2, BOAR: 3, MOOSE: 4, GOAT: 5, HEN: 6, A: 7, K: 8, Q: 9, J: 10 };
export const PAY = [null, null, [50, 500, 2500], [30, 200, 1000], [20, 80, 500], [15, 40, 150], [10, 30, 100], [10, 20, 50], [10, 20, 50], [5, 15, 50], [5, 15, 50]];   // for 3, 4, 5, in line bets (a tenth of the bet)
export const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 1, 1, 2]];
export const FREE = [0, 0, 0, 10, 15, 20], MORE = 2, CAP = 200, NEVER = 12;
// a strip out of how many of each (cat, paw, bear, ... J): each as evenly round it as it goes
export function strip(n) { const L = []; n.forEach((k, s) => { for (let i = 0; i < k; i++) L.push([(i + 0.5 + s * 0.618) / k % 1, s]); }); return L.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[1]); }
export const COUNTS = [
  [[0, 1, 1, 3, 1, 1, 3, 3, 3, 1, 8], [1, 1, 1, 1, 4, 3, 1, 6, 7, 8, 9], [1, 1, 1, 1, 4, 3, 1, 6, 7, 8, 9], [1, 1, 1, 1, 4, 3, 1, 6, 7, 8, 9], [0, 1, 2, 1, 3, 2, 1, 1, 3, 2, 7]],   // the paid spins
  [[0, 0, 0, 0, 0, 3, 0, 6, 4, 8, 8], [1, 0, 2, 3, 3, 3, 3, 8, 3, 10, 11], [1, 0, 2, 3, 3, 3, 3, 8, 3, 10, 11], [1, 0, 2, 3, 3, 3, 3, 8, 3, 10, 11], [0, 1, 1, 2, 5, 7, 2, 2, 1, 1, 4]],   // the free ones: a paw only on the last, small animals first
];
export const STRIPS = COUNTS.map((R) => R.map(strip));
export const start = () => ({ at: [3, 9, 17, 25, 6], fr: 0, bet: 10, free: 0, stay: [0, 0, 0], won: 0, dead: 0 });
export const windowOf = (fr, at) => at.map((a, c) => { const s = STRIPS[fr][c]; return [0, 1, 2].map((r) => s[(a + r) % s.length]); });
const best = (c, W, cover) => { let f = -1, n = 0; for (; n < 5; n++) { const s = n > 0 && n < 4 && cover[n - 1] ? S.CAT : W[n][c[n]]; if (s === S.PAW) break; if (s === S.CAT) continue; if (f < 0) f = s; else if (s !== f) break; } return n > 2 && f > 0 ? [f, n, PAY[f][n - 3]] : null; };
// a window with its covered columns -> { sum (line bets), lines: [[line, symbol, how many, pay]], paws }
export function settle(W, cover) {
  const lines = []; let sum = 0, paws = 0; LINES.forEach((c, i) => { const b = best(c, W, cover); if (b) { lines.push([i, ...b]); sum += b[2]; } });
  W.forEach((q, c) => { if (!(c > 0 && c < 4 && cover[c - 1])) for (const s of q) if (s === S.PAW) paws++; }); return { sum, lines, paws };
}
function once(rng, fr, stay) { const at = STRIPS[fr].map((s) => rng.int(s.length)), W = windowOf(fr, at), cover = stay.map((x, i) => (x || W[i + 1].includes(S.CAT) ? 1 : 0)); return { at, cover, ...settle(W, cover) }; }
// bet.folk: somebody of the crowd plays. He never gets the bonus nor the third cat (he comes out on players' plays only), and what a player left running stays as it is for a player
export function roll(rng, bet, state) {
  if (bet.folk) { const s = { ...start(), ...state }, l = bet.n / 10; let R; do R = once(rng, 0, [0, 0, 0]); while (R.paws > 2 || R.cover.every(Boolean)); const pay = R.sum * l; return { pay, show: { at: R.at, fr: 0, was: [0, 0, 0], cover: R.cover, lines: R.lines, sum: pay, add: 0, left: 0, won: 0 }, state: { ...s, at: R.at, fr: 0, bet: s.free > 0 ? s.bet : bet.n } }; }
  const s = { ...start(), ...state }, fr = s.free > 0, n = fr ? s.bet : bet.n, l = n / 10, R = once(rng, fr ? 1 : 0, fr ? s.stay : [0, 0, 0]);
  const add = fr ? R.paws * MORE : FREE[Math.min(5, R.paws)] || 0; let left = Math.min(CAP, (fr ? s.free - 1 : 0) + add), won = (fr ? s.won : 0) + (fr ? R.sum * l : 0), pay = R.sum * l;
  const show = { at: R.at, fr: fr ? 1 : 0, was: fr ? s.stay : [0, 0, 0], cover: R.cover, lines: R.lines, sum: pay, add, left, won };
  const out = R.cover.every(Boolean); let dead = s.dead;
  if (out) { let rest = 0, k = 0, m = fr || add ? left : 0; while (m > 0 && k < CAP) { m--; k++; const Q = once(rng, 1, [1, 1, 1]); rest += Q.sum * l; m += Q.paws * MORE; } pay += rest; show.out = { rest, spins: k, n: NEVER + rng.int(8), seed: 1 + rng.int(1e6), was: dead }; dead += show.out.n; left = 0; won = 0; }
  return { pay, show, state: { at: R.at, fr: fr ? 1 : 0, bet: n, free: left, stay: left > 0 && fr ? R.cover : [0, 0, 0], won: left > 0 ? won : 0, dead } };
}
// ---- the exact sums, for the check: every stop of every strip. -> { back, base, bonus: 1 in, out: 1 in (paid spins), presses: 1 in, worth: a bonus in bets }
export function exact(counts = COUNTS) {
  const cells = counts.map((R) => R.map((n) => { const s = strip(n); return s.map((_, a) => [0, 1, 2].map((r) => s[(a + r) % s.length])); })), mid = (c) => c > 0 && c < 4;
  const spin = (fr, stay) => { const out = []; for (let k = 0; k < 8; k++) { const cover = [k & 1, k >> 1 & 1, k >> 2 & 1]; if (stay.some((x, i) => x && !cover[i])) continue; let p = 1, W = [1];   // W: how likely so many paws
    const row = cells[fr].map((L, c) => { const F = [0, 1, 2].map(() => Array(11).fill(0)), i = c - 1; let use = L; if (mid(c) && !stay[i]) { use = L.filter((w) => w.includes(0) === !!cover[i]); p *= use.length / L.length; } if (mid(c) && cover[i]) { F.forEach((f) => { f[0] = 1; }); return F; }
      const N = Array(W.length + 1).fill(0); for (const w of use) { w.forEach((s, r) => { F[r][s] += 1 / use.length; }); const j = w.includes(1) ? 1 : 0; W.forEach((x, q) => { N[q + j] += x / use.length; }); } W = N; return F; });
    if (!p) continue; let e = 0; for (const c of LINES) for (let f = 2; f < 11; f++) { const q = c.map((r, i) => row[i][r][f] + (i ? row[i][r][0] : 0)); e += q[0] * q[1] * q[2] * ((1 - q[3]) * PAY[f][0] + q[3] * ((1 - q[4]) * PAY[f][1] + q[4] * PAY[f][2])); } out.push([k, p, e / 10, W]); } return out; };
  // a bonus: [what it pays, does he come out], by how many spins are left and what is covered (paws add spins: the mean of them, a spin more at a time)
  const T = Array.from({ length: 8 }, (_, k) => spin(1, [k & 1, k >> 1 & 1, k >> 2 & 1])), most = 90, V = Array.from({ length: most + 12 }, () => Array.from({ length: 8 }, () => [0, 0, 0]));
  for (let go = 0, d = 1; go < 400 && d > 1e-9; go++) { d = 0; for (let n = 1; n < most; n++) for (let k = 0; k < 8; k++) { let e = 0, o = 0, m = 0; for (const [c, p, pay, W] of T[k]) { const out = c === 7 && k !== 7; W.forEach((x, j) => { const v = V[n - 1 + j * MORE][c]; e += p * x * (pay + v[0]); o += p * x * (out ? 1 : v[1]); m += p * x * (1 + (c === 7 ? 0 : v[2])); }); } d = Math.max(d, Math.abs(e - V[n][k][0])); V[n][k] = [e, o, m]; } }
  let base = 0, bonus = 0, worth = 0, out = 0, more = 0; for (const [k, p, pay, W] of spin(0, [0, 0, 0])) { base += p * pay; W.forEach((x, j) => { const f = FREE[Math.min(5, j)]; if (f) { bonus += p * x; worth += p * x * V[f][k === 7 ? 7 : 0][0]; if (k !== 7) { out += p * x * V[f][0][1]; more += p * x * V[f][0][2]; } } }); if (k === 7) out += p; }
  return { back: base + worth, base, bonus: 1 / bonus, worth: worth / bonus, out: 1 / out, presses: (1 + more) / out, all: T[7][0][2] };
}

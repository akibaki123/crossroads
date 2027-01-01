// The ice slot: three reels of three, five lines, everything lies frozen until it is pulled loose. Pure. (CASINO.md: plays like Fire Joker Freeze, 96.18%, at most 1,000 times the bet.) The lines, the strips' way of
// writing and the second chance for the third reel are the giant slot's (../giant/rules.js); two wilds, the pays, the freezing and the four rings of the wheel are its own.
// Lost, but a mammoth is in the window: his breath freezes that whole reel (it is all mammoth then) and the others spin once more. He has breath for two reels.
import { LINES, wound, windowOf } from '../giant/rules.js';
export { LINES };
export const SYM = ['bones', 'berries', 'fish', 'mitten', 'skate', 'pick', 'star', 'seven', 'flame', 'mammoth'], FLAME = 8, MAMMOTH = 9;
export const PAY = [2, 3, 4, 5, 7, 10, 15, 20, 50, 50];                                // three alike on a line, in line bets (a fifth of the bet each)
// the wheel, ring by ring from the inside out: twelve equal parts, each as likely as the next; 0 is a snow crystal: one ring further out. How many reels are all mammoth says where it starts.
export const RINGS = [[2, 3, 2, 0, 3, 2, 4, 2, 0, 3, 2, 4], [3, 4, 3, 0, 4, 3, 5, 3, 0, 4, 3, 5], [4, 5, 4, 0, 5, 4, 6, 4, 0, 5, 4, 6], [6, 10, 6, 6, 10, 6, 20, 6, 10, 6, 6, 10]];
// (searched until the exact sum over every stop, exact() below, came out at 96.19%: 26.0% of pulls pay, he freezes a reel in 1 of 5.7, a reel spins alone in 1 of 54, nine alike in 1 of 213)
export const STRIPS = wound(['b2 s3 f2 b3 m2 p3 x3 s1 71 x1 k1 w3 M1 p2', 'b3 x3 73 k3 p2 x3 f2 72 x3 w1 M1 m1 f1', 's1 m3 f2 k2 s1 k3 s3 w1 M1 m3 f3 p2 x1 b2'], 'xbfmkps7wM');
const wild = (q) => q >= FLAME;
export const windowAt = (r, i) => windowOf(STRIPS[r], i);
export const alike = (L) => { let s = FLAME; for (const q of L) if (!wild(q)) { if (wild(s)) s = q; else if (s !== q) return -1; } return s; };
export function settle(W) { // three windows -> { lines: [[line, symbol, pays]], sum, all }
  const lines = []; let sum = 0; LINES.forEach((l, i) => { const s = alike([W[0][l[0]], W[1][l[1]], W[2][l[2]]]); if (s >= 0) { lines.push([i, s, PAY[s]]); sum += PAY[s]; } });
  return { lines, sum, all: sum > 0 && alike(W.flat()) >= 0 };
}
export const breath = (W) => [0, 1, 2].filter((r) => W[r].includes(MAMMOTH)).slice(0, 2);   // which reels he freezes
export function chance(W) { const f = W.map(alike); for (let k = 2; k >= 0; k--) { const a = f[(k + 1) % 3], b = f[(k + 2) % 3]; if (a >= 0 && b >= 0 && alike([a, b]) >= 0) return k; } return -1; }   // two reels full of one thing: which one spins again, or -1
export const ring0 = (W) => W.filter((w) => w.every((q) => q === MAMMOTH)).length;
export const ICED = [MAMMOTH, MAMMOTH, MAMMOTH];
export const start = () => ({ at: [3, 11, 7], ice: [] });                               // where the reels stand, which of them are ice
export function roll(rng, bet) {
  const at = STRIPS.map((S) => rng.int(S.length)), show = { at: at.slice(), ice: [], again: -1, to: null, lines: [], wh: [], x: 0 }; let W = at.map((i, r) => windowAt(r, i)), R = settle(W);
  if (!R.sum) {
    const ice = breath(W), k = ice.length ? -1 : chance(W);
    if (ice.length || k >= 0) { show.ice = ice; show.again = k; for (let r = 0; r < 3; r++) if (ice.length ? !ice.includes(r) : r === k) at[r] = rng.int(STRIPS[r].length); show.to = at.slice(); W = at.map((i, r) => (ice.includes(r) ? ICED : windowAt(r, i))); R = settle(W); }
  }
  if (R.all) for (let k = ring0(W); !show.x; k++) { const i = rng.int(12); show.wh.push([k, i]); show.x = RINGS[k][i]; }
  if (bet.folk) show.folk = 1;   // (somebody of the crowd pulled: it pays him as it pays anybody, but the mammoth sleeps on)
  show.lines = R.lines; return { pay: (bet.n / 5) * R.sum * (show.x || 1), show, state: { at, ice: show.ice } };
}
export const move = (rng, v, state) => (v === 'door' ? { pay: 0, show: { door: 1 }, state } : null);   // the lever held down until it clanks: the whole machine swings open, and shuts. It costs nothing and touches nothing
// the exact sum over every stop: { back, wins, frozen, again, nine, most }
export function exact(S = STRIPS) {
  const n = S.map((s) => s.length), mean = [0, 0, 0, 0]; for (let k = 3; k >= 0; k--) mean[k] = RINGS[k].reduce((a, v) => a + (v || mean[k + 1]), 0) / 12;
  const w = S.map((s) => s.map((_, i) => windowOf(s, i))), val = (W) => { const R = settle(W); return [R.sum * (R.all ? mean[ring0(W)] : 1), R.sum > 0 ? 1 : 0, R.all ? 1 : 0, R.sum]; }, memo = {}; let back = 0, wins = 0, frozen = 0, again = 0, nine = 0, most = 0;
  const over = (key, L) => { if (memo[key]) return memo[key]; const o = [0, 0, 0]; let c = 0; for (const a of L[0]) for (const b of L[1]) for (const d of L[2]) { const v = val([a, b, d]); o[0] += v[0]; o[1] += v[1]; o[2] += v[2]; most = Math.max(most, v[3] * (v[2] ? 20 : 1)); c++; } return (memo[key] = o.map((q) => q / c)); };
  for (const a of w[0]) for (const b of w[1]) for (const d of w[2]) {
    const W = [a, b, d]; let v = val(W); if (v[3]) most = Math.max(most, v[3] * (v[2] ? 20 : 1));
    if (!v[3]) { const ice = breath(W), k = ice.length ? -1 : chance(W); if (ice.length) { frozen++; v = over('i' + ice, w.map((L, r) => (ice.includes(r) ? [ICED] : L))); } else if (k >= 0) { again++; v = over(`a${k},${W.map((q, r) => (r === k ? '' : q.join('')))}`, w.map((L, r) => (r === k ? L : [W[r]]))); } }
    back += v[0]; wins += v[1]; nine += v[2];
  }
  const N = n[0] * n[1] * n[2]; return { back: back / 5 / N, wins: wins / N, frozen: frozen / N, again: again / N, nine: nine / N, most: most / 5 };
}

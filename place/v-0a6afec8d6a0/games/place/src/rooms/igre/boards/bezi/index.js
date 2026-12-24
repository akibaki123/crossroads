// BEŽI KUĆI: round the clover and home. Two pawns each, one already out; a 1 or a 6 brings the other out; who lands on somebody sends him home; first with both inside wins.
// A board is only this: its pieces, its spots, what a throw allows (all of it pure), how somebody plain plays it (think), and look.js, its picture. README "Add a board game".
import { ours } from '../../table/seats.js';
export const N = 36;
const PER = 2, CORNER = 0.385, SIDE = 0.19;
// the clover: fields at even steps along it; field 0 is the first one left of seat 0's middle, then clockwise
const r = (a) => SIDE + (CORNER - SIDE) * (1 - Math.cos(4 * a)) / 2, onIt = (a) => [Math.sin(a) * r(a), Math.cos(a) * r(a)];
const ring = (() => { const M = 7200, L = [0]; let p = onIt(0); for (let i = 1; i <= M; i++) { const q = onIt(-i / M * Math.PI * 2); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } const out = []; let j = 0; for (let k = 0; k < N; k++) { const at = (k + 0.5) / N * L[M]; while (L[j + 1] < at) j++; out.push(onIt(-(j + (at - L[j]) / (L[j + 1] - L[j])) / M * Math.PI * 2)); } return out; })();
export const HOME = N, YARD = N + 4 * PER;   // spots: 0..35 the ring · 36..43 the houses, two a seat · 44..51 where the pawns wait, two a seat
export const spots = [...ring, ...[0, 1, 2, 3].flatMap((s) => [ours(s, 0, -0.13), ours(s, 0, -0.075)]), ...[0, 1, 2, 3].flatMap((s) => [ours(s, -0.042, -0.268), ours(s, 0.042, -0.268)])].map((p) => p.map((v) => Math.round(v * 1e4) / 1e4));
const own = (i) => (i / PER) | 0, first = (s) => s * N / 4;
const inYard = (p) => p >= YARD, inHome = (p) => p >= HOME && p < YARD;
// how far a pawn has come: -1 waiting, 0..35 on the ring from its own first field, 36 37 in the house. And back
const far = (s, p) => (inYard(p) ? -1 : inHome(p) ? N + p - HOME - s * PER : (p - first(s) + N) % N), spotAt = (s, k) => (k < N ? (first(s) + k) % N : HOME + s * PER + k - N);
const yardOf = (at, s) => { for (let k = 0; k < PER; k++) if (!at.includes(YARD + s * PER + k)) return YARD + s * PER + k; return YARD + s * PER; };
// where a throw takes a pawn, or -1
const to = (at, i, v) => { const s = own(i), k = far(s, at[i]); let p; if (k < 0) { if (v !== 1 && v !== 6) return -1; p = first(s); } else { if (k + v > N + PER - 1) return -1; p = spotAt(s, k + v); } const j = at.indexOf(p); return j >= 0 && own(j) === s ? -1 : p; };
const moves = (at, s, v) => { const o = []; for (let i = s * PER; i < (s + 1) * PER; i++) { const p = to(at, i, v); if (p >= 0) o.push([i, p]); } return o; };
export default {
  arrow: { from: 0.031, half: 0.075, tip: 0.1085, holes: [[0.075, 0.0212]] },   // the light arrow of whose turn it is, round the first house field, its tip at the second (seat 0's side)
  along: (i, p) => Math.max(0, far(own(i), p)) / (N + PER - 1),          // how near home a pawn is, 0..1
  id: 'bezi', title: 'BEŽI KUĆI', seats: 4, colors: [0xe8483a, 0x4a9af0, 0xf0b428, 0x4fbf5c],   // (the light of whose turn it is)
  half: 0.32, die: true, spots, pawns: 4 * PER, own, to, moves, yardOf, inYard, inHome,
  start: () => [0, 1, 2, 3].flatMap((s) => [first(s), YARD + s * PER + 1]),
  out: (p) => p < HOME,                                                  // a pawn there can be carried home
  waits: (p, s) => p >= YARD + s * PER && p < YARD + (s + 1) * PER,       // one of the spots he carries it to
  won: (at, s) => { for (let i = s * PER; i < (s + 1) * PER; i++) if (!inHome(at[i])) return false; return true; },
  may: (i, p) => p < HOME || (p < YARD ? ((p - HOME) / PER | 0) : ((p - YARD) / PER | 0)) === own(i),   // the coloured fields take only their own colour
  steps: (i, a, b) => far(own(i), b) - far(own(i), a),                   // how many fields further b is than a, for him
  // what somebody plain does with a throw: hit, get in, get out, run with the one in danger. rnd: 0..1
  think(at, s, v, rnd = 0.5) { let best = null, bs = -1e9; for (const [i, p] of moves(at, s, v)) { const hit = at.findIndex((q, j) => q === p && own(j) !== s), k = far(s, at[i]); let q = k * 0.4 + rnd * ((i * 7) % 3); if (hit >= 0) q += 60 + far(own(hit), at[hit]); if (inHome(p)) q += inHome(at[i]) ? 5 : 45; if (inYard(at[i])) q += 40; for (let j = 0; j < at.length; j++) if (own(j) !== s && p < HOME && at[j] < HOME) { const d = (p - at[j] + N) % N; if (d > 0 && d < 7) q -= 6; } if (q > bs) { bs = q; best = [i, p]; } } return best; },
};

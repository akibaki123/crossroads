// A GAME OF CHESS ON A TABLE, as every page has it: pure, the same acts in the same order everywhere. Only what the rules allow happens; anything else is as if it had not been asked.
//   P the position (rules.js) · at[i] the field piece i stands on, -1 taken · ty what each is (0..15 white, 16..31 black; a pawn that got across is a 'Q') · white: which of the two seats has white
//   seat[q] { id, name } or null (somebody from the house plays) · held[q] the piece in his fingers, -1 · last [from, to] · took: the taken ones, as they went · seen: how often each position has stood
//   over { w the colour that won or -1, why, t } · g counts games (who comes to play goes by it) · n counts everything
import { START, play, same, ended, moves } from './rules.js';
// two: which of the table's four seats the two sit at (pieces.js `pair`)
const TY = 'RNBQKBNRPPPPPPPPPPPPPPPPRNBQKBNR', AT = () => Array.from({ length: 32 }, (_, i) => (i < 16 ? i : 32 + i)), int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null), clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
export const colourOf = (S, q) => (S.white === q ? 0 : 1), seatOf = (S, c) => (c ? 1 - S.white : S.white), own = (i) => (i < 16 ? 0 : 1);
const lay = (S, t) => { const P = START(); Object.assign(S, { P, at: AT(), ty: TY, last: null, took: [], seen: { [same(P)]: 1 }, over: null, held: [-1, -1], ht: [0, 0], t, t0: t }); };
export function start(t = 0, g = 0, two = [0, 2], seat = -1) {   // seat: which side he stands nearer to who lays it there: white looks at him
  const S = { g: 'sah', two: [...two], n: 0, n0: g, game: 0, white: Math.max(0, two.indexOf(seat)), seat: [null, null] }; lay(S, t); return S; }
export const pieceAt = (S, f) => S.at.indexOf(f);
// what somebody may do with piece i now: [[field, does it take something]]
export function may(S, i) { if (S.over || i < 0 || own(i) !== S.P.s || S.at[i] < 0) return []; return moves(S.P).filter((m) => m[0] === S.at[i]).map((m) => [m[1], S.at.includes(m[1]) || m[2] === 2]); }
export function rule(S, seat, m, who, t) {
  if (!S || !S.P || !m || typeof m !== 'object') return; t = Number.isFinite(t) ? t : 0; const k = m.k, q0 = S.two.indexOf(seat);
  if (k === 'sit') { if (q0 < 0 || (S.seat[q0] && S.seat[q0].id !== who)) return; for (const q of [0, 1]) if (S.seat[q] && S.seat[q].id === who) { S.seat[q] = null; S.held[q] = -1; } S.seat[q0] = { id: String(who).slice(0, 24), name: clean(m.name) }; S.held[q0] = -1; S.n++; return; }
  if (k === 'gone') { if (q0 < 0 || !S.seat[q0] || (S.seat[q0].id !== who && S.seat[q0].id !== m.id)) return; S.seat[q0] = null; S.held[q0] = -1; S.n++; return; }
  if (k === 'let') { if (q0 >= 0 && S.held[q0] >= 0 && t - S.ht[q0] > 40) { S.held[q0] = -1; S.n++; } return; }   // (he fell asleep with it in his hand)
  const q = m.as != null ? (int(m.as, 0, 1) != null && !S.seat[m.as] ? m.as : -1) : S.seat.findIndex((x) => x && x.id === who); if (q < 0) return; const c = colourOf(S, q);
  if (k === 'new') { if (!S.over || m.n !== S.game || t - S.over.t < 1) return; S.white = 1 - S.white; S.game++; lay(S, t); S.n++; return; }
  if (S.over) return;
  if (k === 'take') { const i = int(m.i, 0, 31); if (i == null || own(i) !== c || S.at[i] < 0 || S.held[q] >= 0) return; S.held[q] = i; S.ht[q] = t; S.n++; return; }
  if (k === 'tip') { S.held[q] = -1; S.over = { w: 1 - c, why: 'tip', t }; S.n++; return; }
  if (k !== 'put') return; const i = S.held[q], to = int(m.to, 0, 63); if (i < 0) return; S.held[q] = -1; S.n++; if (to == null || c !== S.P.s) return;
  const f = S.at[i], r = play(S.P, f, to); if (!r) return;
  if (r.took >= 0) { const j = S.at.indexOf(r.took); if (j >= 0) { S.at[j] = -1; S.took.push(j); } } S.at[i] = to; if (r.kind === 3) S.ty = S.ty.slice(0, i) + 'Q' + S.ty.slice(i + 1);
  if (r.kind === 1) { const h = to & 56, short = (to & 7) === 6, j = S.at.indexOf(h + (short ? 7 : 0)); if (j >= 0) S.at[j] = h + (short ? 5 : 3); }
  S.P = r.P; S.last = [f, to]; S.t = t; if (r.P.h === 0) S.seen = {}; const s = same(r.P); S.seen[s] = (S.seen[s] || 0) + 1;
  const e = ended(r.P, S.seen); if (e) S.over = { w: e === 'mate' ? c : -1, why: e, t };
}

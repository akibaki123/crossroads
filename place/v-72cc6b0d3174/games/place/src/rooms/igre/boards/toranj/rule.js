// TORANJ, the rule: whose turn it is, how the tower stands between turns, who brought it down. The wood itself is worked out on the page of whoever is on turn (world.js); here comes only
// what it came to, in one order for everybody. Pure.
//   S.seed which tower (its blocks' sizes, blocks.js) · at the tower at rest as a string, null: new · turn, tn counts turns · laid how many blocks were laid on this one
//   ph 'p' they play | 'f' it lies on the table · lost { s, n, by 'hand' | 'palm' } · slam { s, t, x, z } the last palm on the table · shook[s] the turn he last did it · seat[s] { id, name } or null
import { N, CHARS } from './blocks.js';
export const SEATS_N = 4, LAW = { DOWN: 3, STAND: 3, LAUGH: 7.5, PALM: 1.8, EMPTY: 90 };   // so many blocks down and the tower is down (one or two that slip off are only bad luck); s: so long it must stand before the turn is over; from the fall to the new tower; a fall this soon after a palm is the palm's; so long a table waits for people to come back
const int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null), num = (v, m) => (Number.isFinite(v) ? Math.round(Math.max(-m, Math.min(m, v)) * 1e3) / 1e3 : 0), clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
export const start = (t = 0, n0 = 0, seed = 1 + (((n0 * 337 + Math.floor(Math.abs(t) * 7)) >>> 0) % 9973)) => ({ g: 'toranj', n0, t0: t, n: 0, seed, at: null, turn: 0, tn: 0, laid: 0, ph: 'p', t, seat: [null, null, null, null], lost: null, slam: null, shook: [-1, -1, -1, -1], best: 0, alone: 0 });
// WHO PLAYS: the people at the table; one alone gets two of the regulars, across from him and beside him, so his turn comes round soon
export function players(S, all = false) { const p = [0, 1, 2, 3].filter((s) => S.seat[s]); if (p.length === 1) return [p[0], (p[0] + 1) % 4, (p[0] + 2) % 4].sort((a, b) => a - b); return p.length ? p : all ? [0, 1, 2] : []; }
const seatOf = (S, who, m) => { const a = int(m.as, 0, 3); if (a != null) return S.seat[a] ? -1 : a; return S.seat.findIndex((q) => q && q.id === who); };
const next = (S, t, from = S.turn) => { const P = players(S, true); let s = from; for (let k = 0; k < 4; k++) { s = (s + 1) % 4; if (P.includes(s)) break; } S.turn = s; S.tn++; S.t = t; };
const sane = (S, t) => { if (!players(S, true).includes(S.turn)) next(S, t); };
// seat: whose chair it came from (sit, gone)
export function rule(S, seat, m, who, t) {
  if (!S || S.g !== 'toranj' || !m || typeof m !== 'object') return; const s = seatOf(S, who, m);
  if (m.k === 'sit') { const q = int(seat, 0, 3); if (q == null) return; if (S.seat[q] && S.seat[q].id !== who) return; const o = S.seat.findIndex((x) => x && x.id === who); if (o >= 0) S.seat[o] = null; const empty = !S.seat.some(Boolean); S.seat[q] = { id: String(who).slice(0, 40), name: clean(m.name) }; if (empty && S.alone && t - S.alone > LAW.EMPTY) { const st = S.seat, b = S.best, k = S.n; Object.assign(S, start(t, S.n0, (S.seed % 9973) + 1)); S.seat = st; S.n = k + 1; S.best = b; S.turn = q; } else if (empty && !S.tn) S.turn = q; S.alone = 0; sane(S, t); return; }
  if (m.k === 'gone') { const q = int(seat, 0, 3); if (q == null || !S.seat[q] || !(S.seat[q].id === who || S.seat[q].id === m.id)) return; S.seat[q] = null; if (!S.seat.some(Boolean)) S.alone = t; sane(S, t); return; }
  if (m.k === 'new') { if (S.ph !== 'f' || m.n !== S.n || t - S.t < 1) return; S.n++; S.seed = (S.seed % 9973) + 1; S.at = null; S.ph = 'p'; S.laid = 0; S.t = t; S.tn++; S.lost = null; S.slam = null; sane(S, t); return; }
  if (s < 0 || S.ph !== 'p') return;
  // his turn is over: this is how it stands, for everybody
  if (m.k === 'done') { if (s !== S.turn || m.tn !== S.tn || typeof m.at !== 'string' || m.at.length !== N * CHARS) return; S.at = m.at; S.laid++; S.best = Math.max(S.best, S.laid); next(S, t); return; }
  if (m.k === 'fell') { if (s !== S.turn || m.tn !== S.tn) return; const p = S.slam && S.slam.tn === S.tn && m.by === 'palm' ? S.slam.s : null, l = p ?? s; S.lost = { s: l, n: S.seat[l] ? S.seat[l].name : '', by: p == null ? 'hand' : 'palm' }; S.ph = 'f'; S.t = t; S.turn = l; sane(S, t); return; }
  // a palm on the table, once a turn each
  if (m.k === 'slam') { if (S.shook[s] === S.tn) return; S.shook[s] = S.tn; S.slam = { s, t, tn: S.tn, x: num(m.x, 0.6), z: num(m.z, 0.6) }; }
}

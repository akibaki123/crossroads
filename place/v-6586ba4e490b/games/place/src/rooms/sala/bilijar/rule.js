// EIGHT-BALL AS EVERYBODY KNOWS IT (pure): two sides, solids 1 to 7 and stripes 9 to 15, one shot each, go on after one of yours goes down, the 8 last. The 8 too early, or together with the white: lost.
// The white down, or nothing hit at all: the other one puts it where he likes. No called pockets, no other foul. The 8 on the break: racked again, the same one breaks. Who shoots works the shot out on his
// own page (physics.js) and says how it ended; every page plays it from `shot`, who comes in the middle of it too.
import { rack, free, SPOT, A, B, R, VMAX, TIP } from './physics.js';
import { comes, plan } from './cat.js';
export const LAW = { LOOK: 0.5, ALONE: 30, STALE: 90, AGAIN: 1.5 };   // s: after the balls lie still till the next may shoot; how long the house's people go on by themselves; a table left longer than this is racked again; from the end to `again`
export const kindOf = (i) => (i === 0 || i === 8 ? 0 : i < 8 ? 1 : -1);
export const kindFor = (S, s) => (s ? -S.kind : S.kind);
// what he has still to put down: the numbers, [8] when his own are gone, all but the 8 while nobody has a kind
export const left = (S, s) => { const k = kindFor(S, s), L = []; for (let i = 1; i < 16; i++) if (i !== 8 && S.b[i] && (!k || kindOf(i) === k)) L.push(i); return L.length || !k ? L : S.b[8] ? [8] : []; };
export const start = () => ({ ph: 'idle', seat: [null, null], turn: 0, kind: 0, b: rack(1), hand: 0, n: 0, g: 1, t: 0, shot: null, win: -1, brk: 1, bk: 0, alone: 0, sh: 0, cat: 0, mess: null });   // sh: shots in this game; cat: after which of them she comes (0: not in this one); mess: { t0, seed } she is here, or was: nobody wins (cat.js)
export const seatOf = (S, id) => S.seat.findIndex((q) => q && q.id === id);
const fresh = (S, t, bk = 0, cat = null) => { S.sh = 0; S.mess = null; S.cat = cat === 0 ? 0 : cat === 1 ? 1 : comes(t * 1000 + S.g * 977); S.g++; S.b = rack(S.g); S.ph = 'p'; S.kind = 0; S.turn = S.bk = bk; S.brk = 1; S.hand = 0; S.win = -1; S.shot = null; S.t = t + 0.6; S.n++; };
const num = (v, a, b) => { v = +v; return v === v ? Math.min(b, Math.max(a, v)) : 0; }, clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
// what a shot makes of it: { on: he goes on, hand, win (a side or -1), kind, again (racked again) }. Pure on what was before it
export function judge(S, first, pots) {
  const s = S.turn, o = 1 - s, white = pots.includes(0); let kind = S.kind; const mine = () => (s ? -kind : kind); let gone = left(S, s).filter((i) => i !== 8).length, ready = kind !== 0 && gone === 0, on = false;
  for (const i of pots) { if (i === 0) continue; if (i === 8) { if (S.brk) return { again: true, on: true, hand: 0, win: -1, kind: 0 }; return { on: false, hand: 0, win: ready && !white ? s : o, kind }; } if (!kind) { kind = s ? -kindOf(i) : kindOf(i); gone = 0; for (let j = 1; j < 16; j++) if (S.b[j] && kindOf(j) === mine()) gone++; } if (kindOf(i) === mine()) { on = true; if (--gone <= 0) ready = true; } }
  const foul = white || !first; return { on: on && !foul, hand: foul ? 1 : 0, win: -1, kind };
}
export function rule(S, m, who, t) {
  if (!m || typeof m !== 'object') return; const my = seatOf(S, who);
  if (m.k === 'sit') { if (my >= 0) return; const u = String(m.u ?? '').slice(0, 4), q = { id: who, name: clean(m.name), u }, none = !S.seat[0] && !S.seat[1];
    let s = S.seat[0] ? S.seat[1] ? -1 : 1 : S.seat[1] ? 0 : S.ph === 'p' && S.last === 1 ? 1 : 0; if (s < 0) { if (S.ph !== 'over' || (S.mess && t < S.t)) return; s = S.win < 0 ? 1 : 1 - S.win; }   // (the winner stays, his rule on the wall: whoever stands beside takes the loser's place)
    S.seat[s] = q; if (S.ph !== 'p' || (none && t - S.alone > LAW.STALE)) { if (!(S.mess && t < S.t)) fresh(S, t, S.ph === 'over' ? 1 - s : s, m.cat); } S.alone = 0; }
  else if (m.k === 'gone') { const s = m.id != null ? seatOf(S, m.id) : my; if (s < 0) return; S.seat[s] = null; S.last = s; if (!S.seat[0] && !S.seat[1]) S.alone = t; }
  else if (m.k === 'new') { if (S.ph === 'over' && m.n === S.n && t > S.t + LAW.AGAIN && (my >= 0 || m.as != null)) fresh(S, t, S.win < 0 ? 1 - S.bk : S.win, m.cat); }
  else if (m.k === 'shot') {
    const s = S.turn; if (S.ph !== 'p' || m.n !== S.n || t < S.t - 0.4 || !(S.seat[s] ? S.seat[s].id === who : m.as === s)) return; if (!Array.isArray(m.d) || !Array.isArray(m.s) || !Array.isArray(m.at) || m.at.length !== 16 || !Array.isArray(m.pots) || !Array.isArray(m.p)) return;
    const from = S.b.slice(), l = Math.sqrt(m.d[0] ** 2 + m.d[1] ** 2); if (!(l > 0.5 && l < 2)) return; if (S.hand || !from[0]) { const x = num(m.p[0], -A + R, A - R), z = num(m.p[1], -B + R, B - R); if (!free(S.b, x, z)) return; from[0] = [x, z]; }
    const pots = m.pots.map((i) => i | 0).filter((i, k, L) => i >= 0 && i < 16 && L.indexOf(i) === k && from[i]), sec = num(m.sec, 0.1, 40), at = m.at.map((p, i) => (!from[i] || pots.includes(i) || !Array.isArray(p) ? null : [num(p[0], -A - 0.06, A + 0.06), num(p[1], -B - 0.06, B + 0.06)])), J = judge({ ...S, b: from }, m.first | 0, pots);
    S.shot = { n: S.n, t0: t, from, d: [+m.d[0], +m.d[1]], v: num(m.v, 0.05, VMAX), s: [num(m.s[0], -TIP, TIP), num(m.s[1], -TIP, TIP)], sec, by: s, pots }; S.n++; S.t = t + sec + LAW.LOOK; S.brk = 0; S.kind = J.kind; S.b = at;
    if (J.again) { S.g++; S.b = rack(S.g); S.brk = 1; S.kind = 0; S.hand = 0; return; }
    if (J.win >= 0) { S.ph = 'over'; S.win = J.win; S.hand = 0; if (!S.b[0]) S.b[0] = null; return; } S.hand = J.hand; if (!J.on) S.turn = 1 - s;
    if (S.cat && ++S.sh >= S.cat) { S.mess = { t0: t + sec + 0.5, seed: S.g }; S.ph = 'over'; S.win = -1; S.hand = 0; S.t = S.mess.t0 + plan(S.b, S.g).sec; }
  }
}
// where the white lies before it is put down by hand
export const place = (S) => { const z0 = SPOT.cue[1]; for (let i = 0; i < 200; i++) { const x = (i % 11 - 5) * 0.06, z = z0 + ((i / 11) | 0) * 0.06; const X = i === 0 ? 0 : x; if (free(S.b, X, z)) return [X, z]; } return [0, z0]; };

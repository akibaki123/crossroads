// ONE HAND of no-limit hold'em, the sums: blinds, whose turn, what he may do, when a street is over, the pots, who gets them. Pure; it knows nothing of chairs, clocks or bots. All money is in whole chips of UNIT.
//   H, what everybody may see: { id, btn (chair), p: [{ s chair, c behind, in all he put in, st this street, f folded, a all in, did, saw, bot, gone, h: his cards once they lie face up }], bd: board, to: this street's bet,
//     min: the least raise, turn: index in p or -1, street 0..3, agg: who bet last, over }
//   hid, what only the keeper's page has: { deck, hole: { <chair>: [a, b] } }
// What happens is told as a list of small steps (ev); their lengths are in rules.js:
//   ['new', btn, [[chair, chips, kind]]] ['blind', chair, n] ['deal', [chairs]] ['a', chair, 'f' fold | 'k' check | 'c' call | 'b' bet | 'r' raise, chips moved, all in] ['back', chair, n] nobody called it
//   ['pull', [pots]] ['bd', [cards]] ['up', chair, [a, b]] ['muck', chair] ['rake', n] ['win', pot's number, [[chair, n]], score | 0, [the five]] ['end', s more]
import { score, five } from './eval.js';
export const UNIT = 10, SB = 10, BB = 20, RAKE = 0.04, CAP = 40;   // the house: 4% of the pot in whole chips, never more than two big blinds, nothing when there was no flop
const pack = (rng) => { const D = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = rng.int(i + 1); [D[i], D[j]] = [D[j], D[i]]; } return D; };
export const live = (H) => H.p.filter((q) => !q.f), acts = (q) => !q.f && !q.a;
const next = (H, i, ok) => { for (let k = 1; k <= H.p.length; k++) { const j = (i + k) % H.p.length; if (ok(H.p[j])) return j; } return -1; };
const put = (H, q, n) => { n = Math.min(n, q.c); q.c -= n; q.in += n; q.st += n; if (!q.c && !q.gone) q.a = 1; return n; };

export function begin(rng, id, players, btn, o = null) { // o: { sb, bb, rake }: other blinds than the casino's, no rake (rooms/poker)
  // players: [{ s, c, bot }] by chair, btn: a chair one of them sits on
  const D = pack(rng), H = { id, btn, p: players.map((q) => ({ s: q.s, c: q.c, in: 0, st: 0, ...(q.bot ? { bot: q.bot } : {}) })), bd: [], to: o ? o.bb : BB, min: o ? o.bb : BB, turn: -1, street: 0, agg: -1, ...(o ? { bb: o.bb, sb: o.sb, rk: o.rake || 0 } : {}) }, hid = { deck: D, hole: {} }, n = H.p.length, b = H.p.findIndex((q) => q.s === btn), sb = n === 2 ? b : (b + 1) % n, bb = (sb + 1) % n, ev = [['new', btn, players.map((q) => [q.s, q.c, q.bot || 0])]];
  for (const [i, x] of [[sb, o ? o.sb : SB], [bb, o ? o.bb : BB]]) ev.push(['blind', H.p[i].s, put(H, H.p[i], x)]);
  const order = H.p.map((_, i) => H.p[(b + 1 + i) % n]); for (const q of order) hid.hole[q.s] = [D.pop()]; for (const q of order) hid.hole[q.s].push(D.pop()); ev.push(['deal', order.map((q) => q.s)]);
  H.turn = next(H, bb, acts); if (done(H)) H.turn = -1; return { H, hid, ev };
}
// what the one whose turn it is may do: call: chips it costs him; raise: may he; lo, hi: the least and the most he can raise TO (this street's total)
export function may(H, i = H.turn) {
  const q = H.p[i]; if (!q || q.f || q.a) return null; const call = Math.min(q.c, H.to - q.st), raise = !q.gone && q.c > call && (!q.did || H.to - q.saw >= H.min) && H.p.some((x) => x !== q && acts(x)), hi = q.st + q.c;   // (an all-in smaller than a raise doesn't let those who have spoken raise again)
  return { call, raise, lo: Math.min(H.to + H.min, hi), hi };
}
export const done = (H) => { const A = H.p.filter(acts); return live(H).length < 2 || (!A.length || A.every((q) => q.did && q.st === H.to) || (A.length === 1 && A[0].st >= Math.max(...live(H).filter((q) => q !== A[0]).map((q) => q.st)))); };
export function act(H, v, to = 0) { // 'f' | 'c' (a call, or a check when it costs nothing) | 'r' raise to `to`  -> ev, or null: not allowed
  const i = H.turn, q = H.p[i], m = may(H); if (!m) return null; let e;
  if (v === 'f') { q.f = 1; e = ['a', q.s, 'f', 0, 0]; }
  else if (v === 'c') { const n = put(H, q, m.call); e = ['a', q.s, n ? 'c' : 'k', n, q.a ? 1 : 0]; }
  else if (v === 'r') { if (!m.raise || !Number.isSafeInteger(to) || to % UNIT || to > m.hi || to < m.lo) return null; const was = H.to, n = put(H, q, to - q.st); if (to - was >= H.min) H.min = to - was; H.to = to; H.agg = i; e = ['a', q.s, was ? 'r' : 'b', n, q.a ? 1 : 0]; }
  else return null;
  q.did = 1; q.saw = H.to; H.turn = done(H) ? -1 : next(H, i, acts); return [e];
}
export function potsOf(P) { // [{ n, who: [indices] }], the main pot first
  const L = [...new Set(P.filter((q) => !q.f && q.in > 0).map((q) => q.in))].sort((a, b) => a - b), out = []; let was = 0;
  for (const x of L) { const n = P.reduce((s, q) => s + Math.min(q.in, x) - Math.min(q.in, was), 0), who = P.map((q, i) => i).filter((i) => !P[i].f && P[i].in >= x), o = out[out.length - 1]; if (o && o.who.length === who.length) o.n += n; else out.push({ n, who }); was = x; }
  return out;
}
// the street is over: chips in, cards out, on to the next one that needs somebody's word, or to the end
export function onward(H, hid) {
  const ev = []; if (H.turn >= 0 || H.over) return ev;
  { // what nobody called goes back
    const S = H.p.slice().sort((a, b) => b.in - a.in), n = S[0].in - (S[1] ? S[1].in : 0); if (n > 0 && !S[0].f) { S[0].in -= n; S[0].st -= n; S[0].c += n; if (S[0].a) S[0].a = 0; ev.push(['back', S[0].s, n]); } }
  if (H.p.some((q) => q.st)) ev.push(['pull', potsOf(H.p).map((x) => x.n)]);
  const alone = live(H).length === 1, open = !alone && H.p.filter(acts).length < 2, P0 = H.p.some((q) => !q.f && !q.bot), show = (q) => { q.h = hid.hole[q.s]; ev.push(['up', q.s, q.h]); }; if (alone) return finish(H, hid, ev, true);
  for (;;) {
    if (H.street === 3) return finish(H, hid, ev, false); if (open) for (const q of H.p) if (!q.f && !q.h) show(q);   // (nobody can bet any more: all cards on the table)
    hid.deck.pop(); const c = []; for (let k = H.street ? 1 : 3; k; k--) c.push(hid.deck.pop()); H.bd.push(...c); H.street++; ev.push(open && P0 ? ['bd', c, H.street === 3 ? 1.5 : 0.8] : ['bd', c]);
    for (const q of H.p) { q.st = 0; q.did = q.saw = 0; } H.to = 0; H.min = H.bb || BB; H.agg = -1; if (open) continue; H.turn = next(H, H.p.findIndex((q) => q.s === H.btn), acts); return ev;
  }
}
function finish(H, hid, ev, alone) {
  const P = H.p, pots = potsOf(P), sum = pots.reduce((s, x) => s + x.n, 0), rake = H.street ? Math.min(CAP, Math.floor(sum * (H.rk ?? RAKE) / UNIT) * UNIT) : 0, big = pots.reduce((a, b) => (b.n > a.n ? b : a), pots[0]); big.n -= rake; H.rake = rake; if (rake) ev.push(['rake', rake]);
  const V = P.map((q) => (q.f || alone ? 0 : score([...hid.hole[q.s], ...H.bd]))), b = P.findIndex((q) => q.s === H.btn), left = (i) => (i - b - 1 + P.length) % P.length;
  if (!alone) { // the last who bet shows first, then the next to his left; who sees that he is beaten in every pot throws his away unseen
    const best = pots.map(() => 0), from = H.agg >= 0 ? H.agg : next(H, b, (q) => !q.f); for (let k = 0; k < P.length; k++) { const i = (from + k) % P.length, q = P[i]; if (q.f) continue; const good = pots.some((x, j) => x.who.includes(i) && V[i] >= best[j]); if (good && !q.h) { q.h = hid.hole[q.s]; ev.push(['up', q.s, q.h]); } else if (!q.h) { q.m = 1; ev.push(['muck', q.s]); } if (q.h) pots.forEach((x, j) => { if (x.who.includes(i)) best[j] = Math.max(best[j], V[i]); }); } }
  for (let j = pots.length - 1; j >= 0; j--) { const x = pots[j], top = Math.max(...x.who.map((i) => V[i])), W = x.who.filter((i) => V[i] === top).sort((a, c) => left(a) - left(c)), each = Math.floor(x.n / UNIT / W.length) * UNIT; let odd = (x.n - each * W.length) / UNIT;   // (chips that can't be split: one each from the first to the left of the button)
    const got = W.map((i) => { const n = each + (odd-- > 0 ? UNIT : 0); P[i].c += n; P[i].won = (P[i].won || 0) + n; return [P[i].s, n]; }); ev.push(['win', j, got, alone ? 0 : top, alone ? [] : five([...hid.hole[P[W[0]].s], ...H.bd])]); }
  H.turn = -1; H.over = 1; ev.push(P.some((q) => !q.f && !q.h && !q.bot && !q.gone) ? ['end', 3] : ['end']); return ev;   // (who may still show what he had gets a moment to think about it)
}

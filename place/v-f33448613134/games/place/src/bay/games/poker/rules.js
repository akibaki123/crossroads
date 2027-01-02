// THE POKER TABLE: who sits on which chair with how many chips, one hand after another (hand.js), the people of the house (bots.js), the clock. Pure; the keeper (core/keeper.js, `steps`) runs it step by step.
//   S, on every page: { ch: [{ c chips, bot: who, k kind } | { c, hu: 1 } | null], btn, n hands so far, H: the hand (hand.js) or null, pk: [chairs whose cards are lifted], rush }
//   hid, only on the keeper's page: the deck and everybody's cards. A player is told his own two (`own`), nobody else hears them before they lie face up. When that page is gone, a new keeper can't know them: everybody gets back what he
//   put in, a new hand begins ('void').
// A decision is one step: ['think', chair, s, what his body gives away] and what he does; the end of a street comes with the word that ended it.
import { begin, act, may, onward, live, done, UNIT, BB } from './hand.js';
import { choose, shows, kindOf, KINDS } from './bots.js';
export const SEATS = 8, LATE = 20, BUY = [200, 2000], BOTS = [1, 2, 4, 5, 7];   // s to make up one's mind; the least and the most chips one sits down with; the chairs played by nobody's body when there is no crowd at all
export const TIME = { new: 0.6, shuffle: 1.7, blind: 0.3, card: 0.17, dealt: 0.4, a: 0.5, back: 0.4, pull: 0.8, flop: 1.7, bd: 1.0, up: 0.75, muck: 0.3, rake: 0.6, win: 1.5, end: 2.6, void: 1.2, show: 0, gift: 1.3, caught: 0.9 }, RUSH = 8;
export const timeOf = (e) => (e[0] === 'think' ? e[2] : e[0] === 'deal' ? TIME.shuffle + e[1].length * 2 * TIME.card + TIME.dealt : (e[0] === 'bd' && e[1].length > 1 ? TIME.flop : TIME[e[0]] || 0) + (e[0] === 'end' && e[1] || 0) + (e[0] === 'bd' && e[2] || 0));
const copy = (o) => JSON.parse(JSON.stringify(o));
export const start = () => ({ ch: Array(SEATS).fill(null), btn: -1, n: 0, H: null, pk: [], rush: 0 });
export const actor = (S) => (S.H && S.H.turn >= 0 ? S.H.p[S.H.turn].s : null);
export const handOf = (S, seat) => (S.H ? S.H.p.find((q) => q.s === seat && !q.gone) || null : null);
const people = (S) => S.H.p.filter((q) => !q.bot && !q.gone), alone = (S) => !!S.H && !S.H.over && !people(S).some((q) => !q.f);   // (only the house's people still play for this pot)
const keep = (S) => { for (const q of S.H.p) { const c = S.ch[q.s]; if (!q.gone && c) c.c = q.c; } settle(S); };
function told(S, ev, o = {}) { let secs = 0; for (const e of ev) secs += timeOf(e); if (S.rush) secs /= RUSH; if (S.H) keep(S); const pay = {}; if (S.H && S.H.over && !S.H.paid) { S.H.paid = 1; for (const q of S.H.p) if (q.gone && !q.bot && q.c) { pay[q.s] = q.c; q.c = 0; } } const a = S.H && S.H.turn >= 0 ? S.H.p[S.H.turn] : null; return { pay, show: { ev, ...(S.rush ? { q: 1 } : {}) }, state: S, secs: Math.round(secs * 100) / 100, late: a && !a.bot && !a.gone ? LATE : 0, ...o }; }   // (who has got up is paid into his pocket)

function sitDown(S, folk, here = []) { // the chairs before a new hand: the crowd's people who sit there play, each with the chips he had
  const F = folk || BOTS.map((s, i) => ({ seat: s, id: ['deda', 'gaga', 'kum', 'mica', 'zile'][i] })), at = {}; for (const f of F) at[f.seat] = f.id;
  for (let s = 0; s < SEATS; s++) { const c = S.ch[s]; if (c && c.hu) continue; const id = at[s]; if (id === undefined || here[s]) { S.ch[s] = null; continue; } if (c && c.bot === id) { const K = KINDS[c.k]; if (c.c < BB * 12) c.c = K.chips * BB; else if (c.c > BB * 160) c.c = K.chips * BB * 1.5; } else { const k = kindOf(id); S.ch[s] = { c: KINDS[k].chips * BB, bot: id, k }; } }
}
// ONE GIVES ANOTHER A CHIP (his 31 Dec): chips go from one stack to another, never out of nothing. No hand is on: at once. While a hand is on they lie before him who gets them (S.gf) and are nobody's bet: they are still the giver's as far as the hand
// goes, change no bet and no all-in, and change hands when it is over; has he lost them by then, there is no gift. S.gi: how many gifts so far; S.gd: the last ones that have changed hands (for the picture: look.js). $: he has got up, his chips are in it
const move1 = (S, s, n) => { const q = handOf(S, s), c = S.ch[s]; if (c) c.c += n; if (q && c && !!q.bot === !!c.bot) q.c = c.c; }, donor = (S, s) => { const c = S.ch[s]; return !!c && !!c.hu; };
export const pledged = (S, s) => (S.gf || []).reduce((n, g) => n + (g.f === s && !g.$ ? g.n : 0), 0);
export function gift(S, f, t, n) { // -> S, or null: not allowed
  const c = S.ch[f], to = S.ch[t], q = handOf(S, f), on = !!S.H && !S.H.over; if (f === t || !donor(S, f) || !to || to.w || c.w || !Number.isSafeInteger(n) || n <= 0 || n % UNIT || (S.gf || []).length > 11) return null;
  if ((q ? q.c : c.c) - pledged(S, f) < n) return null; const g = { i: (S.gi = (S.gi || 0) + 1), f, t, n }; S.gf = [...(S.gf || []), g]; if (!on) settle(S); return S;
}
export function settle(S) { if (!S.gf || !S.gf.length || (S.H && !S.H.over)) return; const L = S.gf; S.gf = []; for (const g of L) { const c = S.ch[g.f]; if (!S.ch[g.t] || (!g.$ && (!c || c.c < g.n))) continue; if (!g.$) move1(S, g.f, -g.n); move1(S, g.t, g.n); S.gd = [...(S.gd || []), { i: g.i, f: g.f, t: g.t, n: g.n }].slice(-6); } }
// who gets up: what he has tossed to somebody is that one's -> what he takes along less (more, when somebody else's who has gone himself lay before him)
export function giftsOf(S, s, have) { let n = 0; S.gf = (S.gf || []).filter((g) => { if (g.t === s) { if (g.$) n += g.n; return false; } if (g.f === s && !g.$) { if (have + n < g.n) return false; n -= g.n; g.$ = 1; } return true; }); return n; }
export function step(rng, S0, hid, o) { // the keeper asks some times a second -> what happens now, or null
  if (S0.H && !S0.H.over) {
    if (!hid) { const S = copy(S0); for (const q of S.H.p) { q.c += q.in; q.in = q.st = 0; } S.H.over = 1; S.H.turn = -1; S.rush = 0; return told(S, [['void']], { hid: null }); }
    const q0 = S0.H.p[S0.H.turn]; if (!q0.bot && !q0.gone && !o.over) return null; const S = copy(S0), h = copy(hid), ev = [];
    do ev.push(...speak(rng, S, h, o)); while (S.rush && !S.H.over); return told(S, ev, { hid: S.H.over ? { hole: h.hole } : h });
  }
  const sit = S0.ch.filter((c) => c && c.hu && c.c > 0).length; if (!sit && !o.demo) return null; const S = copy(S0); sitDown(S, o.folk, o.here);
  const P = S.ch.map((c, s) => (c && c.c > 0 ? { s, c: c.c, ...(c.hu ? {} : { bot: c.k }) } : null)).filter(Boolean); if (P.length < 2) return null;
  let b = S.btn; do b = (b + 1) % SEATS; while (!P.some((q) => q.s === b)); S.btn = b; S.pk = []; S.rush = 0; S.n++; const R = begin(rng, S.n, P, b); S.H = R.H; const ev = R.ev; if (S.H.turn < 0) ev.push(...onward(S.H, R.hid)); return told(S, ev, { hid: R.hid, fresh: true, own: ownOf(S, R.hid) });
}
const ownOf = (S, hid) => { const o = {}; for (const q of S.H.p) if (!q.bot && !q.gone) o[q.s] = { id: S.H.id, c: hid.hole[q.s] }; return o; };
export const own = (S, hid, seat) => (S.H && hid && hid.hole && hid.hole[seat] && handOf(S, seat) ? { id: S.H.id, c: hid.hole[seat] } : null);
function speak(rng, S, hid, o) { // whoever's turn it is, when no player has to be asked: somebody of the house, one who got up, one whose time is up
  const H = S.H, q = H.p[H.turn], m = may(H), ev = [];
  if (!q.bot && !q.gone) { ev.push(['late', q.s], ...act(H, H.to > q.st ? 'f' : 'c')); }
  else if (q.gone) ev.push(...act(H, H.to > q.st ? 'f' : 'c'));
  else {
    const pot = H.p.reduce((s, x) => s + x.in, 0), d = choose(rng, q.bot, { hole: hid.hole[q.s], bd: H.bd, pot, call: m.call, st: q.st, to: H.to, c: q.c, m, n: live(H).length - 1, ups: H.ups || 0 }), quick = d.v === 'f' && !H.bd.length ? 0.55 : 1, slow = (d.v === 'r' ? 0.5 : 0) + (m.call > pot * 0.4 ? 0.6 : 0);
    const secs = Math.min(3, (1 + rng.next() * 1.2 + slow) * quick) * (alone(S) && !o.demo ? 0.4 : 1); ev.push(['think', q.s, Math.round(secs * 100) / 100, shows(rng, q.bot, d.s, d.v === 'r')]); ev.push(...(act(H, d.v, d.to) || act(H, m.call ? 'f' : 'c')));
  }
  return after(S, hid, ev);
}
function after(S, hid, ev) { const H = S.H, e = ev[ev.length - 1]; if (e[2] === 'r' || e[2] === 'b') H.ups = (H.ups || 0) + 1; const n = H.street; ev.push(...onward(H, hid)); if (H.street !== n) H.ups = 0; if (H.over) for (const q of H.p) if (q.bot === 'bluff' && q.won && !q.h && H.bd.length > 3 && (hid.hole[q.s][0] + hid.hole[q.s][1]) % 3 === 0) { q.h = hid.hole[q.s]; ev.splice(-1, 0, ['up', q.s, q.h]); } return ev; }   // (the bluffer sometimes shows what he had)

// HE TURNS HIS CARDS OVER FOR EVERYBODY because he wants to (his 2 Jan 2027): when the hand is over both ('show') or only one of them ('show:0', 'show:1'; q.sh: the face, or -1); all in, with nothing left for him to say, both at once ('open'; q.op). Until then no page but
// his own knows them: a card that isn't shown is never in what is sent. The club's tables ask here too (rooms/poker/club.js)
export function turnOver(H, q, c, v) {
  if (!c || !q || q.f || q.h || q.gone) return false; if (v === 'open') { if (H.over || !q.a) return false; q.h = c; q.op = 1; return true; } if (!H.over) return false;
  if (v === 'show') { q.h = c; delete q.sh; return true; } const j = +v.slice(5), sh = q.sh || [-1, -1]; if (sh[j] >= 0) return false; sh[j] = c[j]; if (sh[0] >= 0 && sh[1] >= 0) { q.h = c; delete q.sh; } else q.sh = sh; return true;
}
// CHEATING (watch/cheat.js says who; the club's rule, rooms/poker/club.js `point`, here too: his 1 Jan 2027, "Yes, same as in the club"). Caught: his hand is dead, all he has goes to the others in equal parts, his chair is empty (the keeper puts him out).
// A wrong finger: one big blind to whom he pointed at. -> as `move`, or null
const has = (S, s) => { const q = handOf(S, s); return q ? q.c : S.ch[s] ? S.ch[s].c : 0; };
function share(S, s, n, to, first) { if (!to.length || n <= 0) return []; const each = Math.floor(n / UNIT / to.length) * UNIT, G = to.map((i) => [i, each]), rest = n - each * to.length; if (rest) (G.find((q) => q[0] === first) || G[0])[1] += rest; const L = G.filter((q) => q[1] > 0); for (const [i, k] of L) move1(S, i, k); return L.length ? [['gift', s, L]] : []; }
export function caught(S, seat, by, hid, text = 'CHEAT!') {
  const c = S.ch[seat], H = S.H; if (!c || !c.hu) return null; const h = copy(hid), q = handOf(S, seat), ev = [['caught', seat, by, text]]; S.gf = (S.gf || []).filter((g) => g.f !== seat && g.t !== seat);
  if (H && !H.over && q && !q.f && h) { if (H.turn >= 0 && H.p[H.turn] === q) ev.push(...after(S, h, act(H, 'f'))); else { q.f = 1; if (done(H)) H.turn = -1; const e = [['a', seat, 'f', 0, 0]]; ev.push(...(H.turn < 0 ? after(S, h, e) : e)); } }
  const n = has(S, seat), to = S.ch.map((x, i) => (x && i !== seat && !x.w && (has(S, i) > 0 || (H && !H.over && handOf(S, i) && handOf(S, i).a && !handOf(S, i).f)) ? i : -1)).filter((i) => i >= 0); ev.push(...share(S, seat, n, to, by)); if (q) { q.gone = 1; q.c = 0; } S.ch[seat] = null; S.pk = S.pk.filter((i) => i !== seat);
  return { ...told(S, ev, { hid: h && H && H.over ? { hole: h.hole } : h }), n };
}
export function wrong(S, by, at, hid) { const a = S.ch[by], b = S.ch[at]; if (!a || !b || !a.hu || !b.hu) return null; const n = Math.min(BB, Math.max(0, has(S, by) - pledged(S, by) - UNIT)); if (n <= 0) return null; move1(S, by, -n); return { ...told(S, share(S, by, n, [at], at), { hid }), n }; }
// what he has lifted just now, for a hologram that looks at him, not a moment longer than his cards are up; null: nothing
export const lifted = (S, hid, s) => { const q = handOf(S, s); return hid && hid.hole && hid.hole[s] && q && !q.bot && !q.f && !S.H.over && S.pk.includes(s) ? { s, h: S.H.id, c: hid.hole[s] } : null; };
// what a player says: 'f' 'c' 'r:<to>' his turn; 'buy:<n>'; 'show' 'show:0' 'show:1' after the end, 'open' all in (turnOver); 'peek:1' 'peek:0' he lifts his cards, everybody sees that he does; 'rush' he has thrown his cards away and doesn't want to wait; 'gift:<chair>:<n>' he tosses somebody chips of his own
const num = (v, k) => { const x = v.slice(k.length); return v.startsWith(k) && /^[1-9]\d{0,6}$/.test(x) ? +x : 0; };
export function moveCost(v, S, seat) { if (typeof v !== 'string') return null; if (!v.startsWith('buy:')) return 0; const n = num(v, 'buy:'), c = S.ch[seat], has = c && c.hu ? c.c : 0, q = handOf(S, seat); return n && n % UNIT === 0 && n + has >= BUY[0] && n + has <= BUY[1] && !(q && !q.bot && !q.f && !S.H.over) ? n : null; }
export function move(rng, v, S, seat, hid) {
  if (typeof v !== 'string') return null; const H = S.H, q = handOf(S, seat), mine = q && !q.bot;
  if (v.startsWith('buy:')) { const n = moveCost(v, S, seat); if (!n) return null; if (q && q.bot && !H.over) q.gone = 1; const c = S.ch[seat]; S.ch[seat] = { hu: 1, c: (c && c.hu ? c.c : 0) + n }; if (mine) q.c = S.ch[seat].c; return { state: S, quiet: true }; }   // (somebody of the house sat there: his cards are played no further than for nothing)
  if (v.startsWith('gift:')) { const m = /^gift:([0-7]):([1-9]\d{0,6})$/.exec(v), g = m && gift(S, seat, +m[1], +m[2]); return g ? { state: g, quiet: true } : null; }
  if (!mine) return null;
  if (v === 'peek:1' || v === 'peek:0') { const on = S.pk.includes(seat); if (on === (v === 'peek:1') || q.f || H.over) return null; S.pk = on ? S.pk.filter((s) => s !== seat) : [...S.pk, seat]; return { state: S, quiet: true }; }
  if (v === 'open' || /^show(:[01])?$/.test(v)) return hid && hid.hole && turnOver(H, q, hid.hole[seat], v) ? { state: S, quiet: true } : null;
  if (v === 'rush') { if (S.rush || !hid || !alone(S)) return null; S.rush = 1; return { state: S, quiet: true, soon: 0.2 }; }
  if (H.over || !hid || actor(S) !== seat) return null; const e = v === 'f' || v === 'c' ? act(H, v) : num(v, 'r:') ? act(H, 'r', num(v, 'r:')) : null; if (!e) return null; const h = copy(hid), ev = after(S, h, e); return told(S, ev, { hid: H.over ? { hole: h.hole } : h });
}
// he gets up, or his line is gone: his chips go back into his pocket; what he has put in stays in the pot, his cards are played on for nothing, never for another chip; if they win, he is paid
export function leave(S, seat) { const c = S.ch[seat]; if (!c || !c.hu) return null; c.c += giftsOf(S, seat, c.c); S.ch[seat] = null; const q = handOf(S, seat); if (q && !q.bot) { q.gone = 1; q.c = 0; } S.pk = S.pk.filter((s) => s !== seat); return { state: S, back: c.c }; }

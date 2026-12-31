// THE SLIPS, the keeper's side (core/keeper.js calls it; pure). They belong to the person, not to a table: S.l6 is a part of the evening every page has.
//   S.l6 { t0: the real time minus the house's clock (left out: not known yet), pot: the jackpot, p: { <who>: { L: [slip, ...], away: {...} } } }
//   slip { id, n: [numbers], s: stake a round, of: rounds paid for, r: the round it plays now or next, got: paid out in that round so far, pot: how the jackpot stood when he paid, log: [[times, paid, jackpot], ...] one a round that is over }
// MONEY: the whole slip is paid when it is handed in. A round pays as the balls fall: what the numbers are worth with the balls that are out, less what `got` says was paid already. The money and `got` change in the same breath and go into
// his save in the same write (src/town.js keep), so whatever breaks in between, the round is either still open in both or paid in both. A round that is over moves `r` on and never comes back.
// Who isn't here isn't paid here: he takes his slips with him, and they are settled where he turns up next (hi), out of the rounds' own numbers.
import * as R from './rules.js';
const num = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
export const start = () => ({ pot: R.POT, p: {} });
// slips out of a save or somebody else's page: whole, or not at all
export const clean = (L) => (Array.isArray(L) ? L : []).filter((q) => q && typeof q.id === 'string' && /^[a-z0-9]{4,24}$/.test(q.id) && R.okNums(q.n) && R.STAKES.includes(q.s) && num(q.of, 1, R.ROUNDS) && num(q.r, 0, 1e9) && num(q.got, 0, 1e12) && num(q.pot, 0, 1e12) && Array.isArray(q.log) && q.log.length <= q.of).slice(0, R.SLIPS)
  .map((q) => ({ id: q.id, n: [...q.n], s: q.s, of: q.of, r: q.r, got: q.got, pot: q.pot, log: q.log.map((x) => [+x[0] || 0, +x[1] || 0, +x[2] || 0]) }));
export const over = (q) => q.log.length >= q.of;
export const costOf = (q) => q.s * q.of;

export function createBook({ S, gold, now, wall, onBet = () => {} }) {
  const B = () => { const s = S(); if (!s.l6 || typeof s.l6 !== 'object' || !s.l6.p) s.l6 = start(); return s.l6; }, of = (who) => B().p[who] || (B().p[who] = { L: [] });
  const T = () => { const b = B(); if (b.t0 === undefined || b.t0 === null) b.t0 = wall() - now(); return now() + b.t0; };
  // as far as his slips can be settled now -> what happened: [{ id, r, x, n (paid now), jack, end, done }]
  function settle(who) {
    const out = [], b = B(), P = b.p[who]; if (!P || !P.L.length) return out; const t = T(), cur = R.roundAt(t);
    for (const q of P.L) {
      if (!over(q) && q.r > cur + R.ROUNDS + 2) q.r = R.nextFor(t);   // (bought in a house whose clock was far ahead: what is left of it plays from now on)
      while (!over(q)) {
        const k = R.outAt(q.r, t); if (!k) break; const D = R.draw(q.r), x = R.times(q.n, D, k), w = R.win(q.s, x), end = R.codeOut(q.r, t); let jack = 0, paid = 0;
        if (w > q.got) { paid = w - q.got; gold.give(who, paid, 'l6'); q.got = w; }
        if (end) { if (R.codeOf(q.id, q.r) === D.code) { const late = q.r < cur; jack = R.jackOf(late ? Math.max(R.POT, q.pot) : b.pot, q.s); gold.give(who, jack, 'l6 jackpot'); b.pot = R.afterJack(b.pot, jack); } q.log.push([Math.round(x * 100) / 100, q.got, jack]); }
        if (paid || jack || end) out.push({ id: q.id, r: q.r, x: Math.round(x * 100) / 100, n: paid, jack, end, w });
        if (!end) break; q.r++; q.got = 0; if (over(q)) out[out.length - 1].done = 1;
      }
    }
    return out;
  }
  const told = (who, e) => ({ l6: { who, v: JSON.parse(JSON.stringify(of(who))), pot: B().pot, t0: B().t0 }, g: { [who]: gold.of(who) }, e: { k: 'l6', who, ...e } });
  return {
    get S() { return B(); }, of, settle, time: T, over,
    // he comes in. L: what he has with him (his save's; undefined: what this evening remembers of him counts). His rounds that went by are settled at once, and he is told of them in one piece
    hi(who, L) { if (L !== undefined) { const v = clean(L); if (v.length || B().p[who]) B().p[who] = { L: v }; } const P = B().p[who]; if (!P || !P.L.length) return []; const H = settle(who), away = H.filter((h) => h.end).length; return [told(who, { away: 1, H: away ? H : [] })]; },
    tick(here) { const out = []; T(); for (const who in B().p) { if (here && !here.has(who)) continue; const H = settle(who); if (H.length) out.push(told(who, { H })); } return out; },
    // a: { do: 'buy', id (made by his page: the same one asked twice is one slip), n, s, of } | { do: 'again', id, as (the new one's id) } | { do: 'toss', id }. at: he sits where slips are handed in
    ask(who, a, at) {
      const no = (why) => [{ e: { k: 'no', who, why, l6: 1 } }], P = of(who), i = P.L.findIndex((q) => q.id === a.id);
      if (a.do === 'toss') { if (i < 0 || !over(P.L[i])) return []; P.L.splice(i, 1); return [told(who, { toss: 1 })]; }
      let q = null, at0 = -1; if (a.do === 'again') { if (i < 0 || !over(P.L[i])) return []; q = { id: a.as, n: P.L[i].n, s: P.L[i].s, of: P.L[i].of }; at0 = i; } else if (a.do === 'buy') { if (i >= 0) return []; q = { id: a.id, n: a.n, s: a.s, of: a.of }; } else return [];
      if (!at) return no('seat'); if (P.L.some((o) => o.id === q.id)) return []; const t = T(), [v] = clean([{ ...q, r: R.nextFor(t), got: 0, pot: 0, log: [] }]); if (!v) return no('bet');
      if (at0 < 0 && P.L.length >= R.SLIPS) { at0 = P.L.findIndex(over); if (at0 < 0) return no('slips'); }   // (four: the oldest one that has run out makes room)
      const cost = costOf(v); gold.open(who); if (!gold.take(who, cost, 'l6')) return no('gold'); onBet('lucky6', cost); const b = B(); b.pot = Math.round((b.pot + cost * R.POT_IN) * 100) / 100; v.pot = Math.floor(b.pot); v.n = [...v.n].sort((x, y) => x - y);
      if (at0 >= 0) { if (a.do === 'again') P.L[at0] = v; else { P.L.splice(at0, 1); P.L.push(v); } } else P.L.push(v); return [told(who, { buy: 1, cost, id: v.id })];
    },
  };
}
// on every page: what the keeper said is put in
export const put = (S, d) => { if (!S.l6 || !S.l6.p) S.l6 = start(); if (d.v) S.l6.p[d.who] = JSON.parse(JSON.stringify(d.v)); if (d.pot !== undefined) S.l6.pot = d.pot; if (d.t0 !== undefined) S.l6.t0 = d.t0; };

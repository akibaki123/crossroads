// The red plane: a number climbs from 1.00 while it flies, whoever takes his money before it flies off gets his bet times the number. Pure. (CASINO.md; 97%: the chance to reach x is 0.97 / x.)
// Nobody knows when it goes, not even the keeper's page: nothing is drawn beforehand. Every tick (some ten a second) the keeper rolls whether it got from the number it had to the one it has now
// (chance: old / new), which comes to exactly 0.97 / x. `own` is what only the keeper has: the number up to which that is rolled. It is never sent and never saved.
//   state { r: which flight, ph: 'bet' | 'fly' | 'gone', at: since when, off: when it took off, x: where it went (hundredths), how: in which way, last: [x, ...] }      M.bets [{ who, seat, n, on: { i, auto }, r, got, x }]
// Pages show everything LATE seconds behind the keeper, so the word that it went is there before the picture gets to it: no page ever shows a number it didn't reach. A take names the number he saw;
// it counts if the plane reached it and the word comes at most GRACE after it went.
export const RATE = 0.12, TOP = 1000000, BACK = 0.97, BET = 8, REST = 3, LATE = 0.35, GRACE = 1.4, KEEP = 14;   // numbers in hundredths: TOP = 10,000.00
export const xAt = (t) => Math.min(TOP / 100, Math.exp(RATE * Math.max(0, t))), tOf = (x) => Math.log(x) / RATE, cents = (x) => Math.floor(x * 100 + 1e-6);
export const start = () => ({ r: 0, ph: 'gone', at: -99, off: -99, x: 0, how: 0, last: [] });
// whole gold: what is over a whole piece is paid by chance (10 at 1.55: 15 or 16), so small bets pay back the same as big ones and nobody ever gets less than what stood there
export const worth = (n, c) => Math.floor(n * c / 100 + 1e-9);
export const paid = (rng, n, c) => { const w = worth(n, c), f = n * c / 100 - w; return w + (f > 1e-9 && rng.next() < f ? 1 : 0); };
export const okOn = (on) => !!on && (on.i === 0 || on.i === 1) && (on.auto === 0 || (Number.isSafeInteger(on.auto) && on.auto >= 101 && on.auto <= TOP));

export const live = {
  // the keeper's clock: changes M, gives [{ e, pay: [[who, n], ...] }] of what everybody must hear
  tick(rng, M, t, own, here = null) {
    const S = M.state, out = [];
    if (S.ph === 'gone') { if (t < S.at + REST) return out; const due = S.at + REST; S.ph = 'bet'; S.at = t - due > 1 ? t : due; S.r++; M.bets = M.bets.filter((b) => b.r === S.r); M.at = S.at + BET; out.push({ e: { what: 'open' } }); return out; }
    if (S.ph === 'bet') { if (t < S.at + BET) return out; S.off = S.at = t - S.at - BET > 1 ? t : S.at + BET; S.ph = 'fly'; M.at = 0; own.seen = 1; out.push({ e: { what: 'off' } }); if (rng.next() >= BACK) { gone(1); return out; } }
    const x1 = own.seen ?? xAt(t - S.off), x2 = Math.max(x1, xAt(t - S.off)), u = rng.next(), end = u >= x1 / x2 ? x1 / u : 0, c = cents(end || x2), pay = [], took = [];   // (a keeper who takes over begins where it is: that it got there everybody has seen)
    for (const b of M.bets) if (b.r === S.r && !b.got) { const lost = here && !here.has(b.who), a = b.on.auto; if (a && a <= c) give(rng, b, a, pay, took); else if (c >= TOP) give(rng, b, TOP, pay, took); else if (lost && !end) give(rng, b, cents(x1), pay, took); }   // (his line broke: he is out at the number of that moment)
    own.seen = x2; if (took.length) out.push({ e: { what: 'took', took }, pay }); if (end) gone(end); else if (c >= TOP) gone(TOP / 100); return out;
    function gone(x) { S.ph = 'gone'; S.x = cents(x); S.at = S.off + tOf(x); S.how = rng.int(4); S.last = [S.x, ...S.last].slice(0, KEEP); M.at = 0; delete own.seen; out.push({ e: { what: 'gone' } }); }
  },
  // a bet laid now: for this flight while it stands, else for the next; null: he has that one already
  bet(M, b) { const S = M.state, r = S.ph === 'bet' ? S.r : S.r + 1; return M.bets.some((o) => o.who === b.who && o.on.i === b.on.i && o.r === r) ? null : { ...b, r, got: 0, x: 0 }; },
  // he turns the dial of a bet that hasn't flown ({ dial: i, x: where it is taken by itself, 0: he takes it himself }), he takes his money ({ take: i, x: the number he saw }), or a bet back that hasn't flown ({ back: i }); from anywhere in the bay
  ask(rng, who, v, M, t, own) {
    const S = M.state; if (!v) return null;
    if (v.back !== undefined) { const k = M.bets.findIndex((b) => b.who === who && b.on.i === v.back && (b.r > S.r || (b.r === S.r && S.ph === 'bet'))); if (k < 0) return null; const [b] = M.bets.splice(k, 1); return { e: { what: 'back', who, i: v.back }, pay: [[who, b.n]] }; }
    if (v.dial !== undefined) { const b = M.bets.find((o) => o.who === who && o.on.i === v.dial && (o.r > S.r || (o.r === S.r && S.ph === 'bet'))); if (!b || !okOn({ i: v.dial, auto: v.x })) return null; b.on.auto = v.x; return { e: { what: 'dial', who, i: v.dial }, pay: [] }; }
    const b = M.bets.find((o) => o.who === who && o.on.i === v.take && o.r === S.r && !o.got); if (!b || !Number.isSafeInteger(v.x) || v.x < 100) return null; const pay = [], took = [];
    if (S.ph === 'fly') give(rng, b, Math.min(v.x, cents(own.seen ?? 1)), pay, took); else if (S.ph === 'gone' && v.x <= S.x && S.off + tOf(v.x / 100) <= S.at && t - S.at <= GRACE && S.x > 100) give(rng, b, v.x, pay, took); else return null;
    return { e: { what: 'took', took }, pay };
  },
  // the house was shut in the middle of it: what hadn't been decided goes back
  wake(M) { const S = M.state, pay = M.bets.filter((b) => !b.got && !(b.r === S.r && S.ph === 'gone')).map((b) => [b.who, b.n]); M.bets = []; M.at = 0; M.state = { ...start(), r: S.r, last: S.last }; return pay; },
};
function give(rng, b, c, pay, took) { b.x = c; b.got = paid(rng, b.n, c); pay.push([b.who, b.got]); took.push({ who: b.who, i: b.on.i, x: c, got: b.got }); }

// one whole flight at once, for tools/pay.mjs: the same chances in one draw
export function roll(rng, bets, state) {
  const u = rng.next(), X = u >= BACK ? 1 : Math.min(TOP / 100, 1 / (1 - rng.next())), c = u >= BACK ? 0 : cents(X), pay = {}; for (const b of bets) if (b.on.auto && b.on.auto <= c) pay[b.seat] = (pay[b.seat] || 0) + paid(rng, b.n, b.on.auto);
  return { pay, show: { x: Math.max(100, c) }, state };
}
const mix = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
// those of the crowd who are in it too, for looks only: the same on every page, from the flight's number. x: where he wants out (says nothing about where it goes)
export const others = (r, n) => Array.from({ length: n }, (_, k) => ({ who: mix(r, k), x: Math.max(104, Math.min(9000, cents(0.98 / (0.004 + 0.92 * mix(r, k + 50))))) })).sort((a, b) => a.x - b.x);

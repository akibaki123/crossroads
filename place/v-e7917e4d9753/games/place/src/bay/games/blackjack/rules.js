// BLACKJACK, the sums. Six decks, the dealer stands on every 17, 3 to 2, double on any two (after a split too), split once (aces: one card each), no insurance, no surrender, the dealer looks for blackjack.
// Pure. A card is 0..51: suit (S H D C) * 13 + rank (2..10 J Q K A). What happens is told as a list of small steps (`ev`), each with its length in TIME, so the show and the clock agree:
//   ['in', [[seat, bet, bot], ...]]  the bets lie there        ['c', h, card] a card to hand h      ['d', card] the dealer's (-1: face down)     ['peek', yes]  he looks under it
//   ['turn', h] it is his turn       ['bj', h]  ['x', h] bust   ['2', h, card] double                ['s', h] split: the hand after h is the new one    ['hole', card] turned over
//   ['six'] the dealer's 21 in six cards or more    ['pay', h, 'l' | 'p' | 'w' | 'b', won]           ['end'] the cards go
// Nobody's page is ever told what isn't seen: `left` only counts what is in the shoe, and the card under the dealer's is drawn when it is turned (drawHidden keeps the odds exactly those of a real shoe).
export const DECKS = 6, SHUFFLE = 78, LATE = 15, BOTS = 4;   // cards left when it is shuffled; s to make up one's mind; people of the crowd at a table
export const TIME = { in: 0.3, c: 0.36, d: 0.36, peek: 0.8, turn: 0.25, bj: 0.3, x: 0.45, 2: 0.85, s: 0.75, hole: 0.7, six: 0.8, pay: 0.42, end: 1.0, shuffle: 1.6 };
export const rank = (c) => c % 13, value = (c) => (c % 13 === 12 ? 11 : Math.min(10, (c % 13) + 2));
export function total(c) { let t = 0, a = 0; for (const x of c) { const v = value(x); t += v; if (v === 11) a++; } while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 }; }
export const isBJ = (h) => h.c.length === 2 && !h.q && total(h.c).t === 21;
export const start = () => ({ left: Array(52).fill(DECKS), hands: [], d: [], turn: -1, hid: 0 });
const size = (L) => { let n = 0; for (let i = 0; i < 52; i++) n += L[i]; return n; };
function draw(rng, S, not = -1) { // not: 11 or 10, a value it can't be
  const L = S.left; let n = size(L); if (not > 0) for (let i = 0; i < 52; i++) if (value(i) === not) n -= L[i]; let x = rng.int(n); for (let i = 0; i < 52; i++) { if (not > 0 && value(i) === not) continue; x -= L[i]; if (x < 0) { L[i]--; return i; } } throw new Error('an empty shoe');
}
const never = (S) => (S.hid && S.d.length === 1 ? { 11: 10, 10: 11 }[value(S.d[0])] || -1 : -1);   // (what the hidden card is known not to be, once he has looked)
// a card from the shoe while another one lies hidden: put some allowed card aside, draw, put it back. Drawing in this way and the hidden one last gives every order the chance it has in a real shoe.
function drawHidden(rng, S) { const n = never(S); if (n < 0) return draw(rng, S); const h = draw(rng, S, n), c = draw(rng, S); S.left[h]++; return c; }

// what a good player does (six decks, stands on soft 17, double after split). two: may he double; pair: may he split. -> 'h' 's' 'd' 'p'
export function best(c, up, two = c.length === 2, pair = false) {
  const { t, soft } = total(c), u = value(up), v = value(c[0]);
  if (pair && c.length === 2 && value(c[1]) === v) { if (v === 11 || v === 8) return 'p'; if ((v === 2 || v === 3 || v === 7) && u <= 7) return 'p'; if (v === 4 && (u === 5 || u === 6)) return 'p'; if (v === 6 && u <= 6) return 'p'; if (v === 9 && u !== 7 && u <= 9) return 'p'; }
  if (soft) { if (t >= 19) return 's'; if (t === 18) return two && u >= 3 && u <= 6 ? 'd' : u <= 8 ? 's' : 'h'; const from = t === 17 ? 3 : t >= 15 ? 4 : 5; return two && u >= from && u <= 6 ? 'd' : 'h'; }
  if (t >= 17) return 's'; if (t >= 13) return u <= 6 ? 's' : 'h'; if (t === 12) return u >= 4 && u <= 6 ? 's' : 'h';
  if (two && ((t === 11 && u <= 10) || (t === 10 && u <= 9) || (t === 9 && u >= 3 && u <= 6))) return 'd'; return 'h';
}
export const can = (S, i) => { const h = S.hands[i], n = h ? h.c.length : 0; return { h: !!h, s: !!h, d: n === 2 && !(h.q && rank(h.c[0]) === 12), p: n === 2 && !h.q && value(h.c[0]) === value(h.c[1]) }; };
export const actor = (S) => (S.turn >= 0 && S.hands[S.turn] ? S.hands[S.turn].s : null);

function doIt(rng, S, i, v, ev) { // one decision of hand i
  const h = S.hands[i], one = () => { const c = drawHidden(rng, S); h.c.push(c); return c; };
  if (v === 'h') { ev.push(['c', i, one()]); }
  else if (v === 'd') { h.b *= 2; h.x2 = 1; ev.push(['2', i, one()]); h.done = 1; }
  else if (v === 'p') { const o = { s: h.s, b: h.b, bot: h.bot, c: [h.c.pop()], q: 1 }; h.q = 1; S.hands.splice(i + 1, 0, o); ev.push(['s', i]); ev.push(['c', i, one()]); if (rank(h.c[0]) === 12) h.done = 1; }
  else h.done = 1;
  const t = total(h.c).t; if (t > 21) { ev.push(['x', i]); h.done = 1; } else if (t === 21) h.done = 1;
}
function botDoes(rng, S, h, i) { const c = can(S, i); let v = best(h.c, S.d[0], c.d, c.p); const t = total(h.c); if (!t.soft && t.t >= 12 && t.t <= 16 && rng.next() < 0.07) v = v === 'h' ? 's' : 'h'; return v; }   // (sensible, now and then a feeling)
// on from where it stands until somebody has to decide, or to the end of the round
function run(rng, S, ev) {
  while (S.turn < S.hands.length) {
    const i = S.turn, h = S.hands[i]; if (h.done) { S.turn++; continue; }
    if (h.c.length === 1) { const c = drawHidden(rng, S); h.c.push(c); ev.push(['c', i, c]); if (rank(h.c[0]) === 12 || total(h.c).t === 21) { h.done = 1; continue; } }
    ev.push(['turn', i]); if (!h.bot) return null; while (!h.done) doIt(rng, S, i, botDoes(rng, S, h, i), ev);
  }
  return finish(rng, S, ev);
}
function finish(rng, S, ev, bj = false) {
  const H = S.hands, live = H.some((h) => total(h.c).t <= 21 && !isBJ(h));
  if (!bj) { const c = draw(rng, S, never(S)); S.d.push(c); ev.push(['hole', c]); if (live) while (total(S.d).t < 17) { const c = draw(rng, S); S.d.push(c); ev.push(['d', c]); } if (S.d.length >= 6 && total(S.d).t === 21) ev.push(['six']); }
  const D = total(S.d).t, pay = {}; H.forEach((h, i) => { const t = total(h.c).t, b = isBJ(h), k = bj ? (b ? 'p' : 'l') : b ? 'b' : t > 21 ? 'l' : D > 21 || t > D ? 'w' : t === D ? 'p' : 'l', back = k === 'l' ? 0 : k === 'p' ? h.b : k === 'w' ? h.b * 2 : h.b * 2.5; if (!h.bot && back) pay[h.s] = (pay[h.s] || 0) + back; ev.push(['pay', i, k, k === 'l' ? 0 : back - h.b]); });
  ev.push(['end']); S.hands = []; S.d = []; S.turn = -1; S.hid = 0; return pay;
}
const told = (S, ev, pay) => { let secs = 0; for (const e of ev) secs += TIME[e[0]]; secs = Math.round(secs * 100) / 100; return { pay: pay || {}, show: { ev }, state: S, secs, late: pay ? 0 : LATE }; };

export function roll(rng, bets, S, { folk = [] } = {}) { // bets: [{ seat, n, on: { bots: [seats] } | undefined }]; folk: the chairs people of the crowd sit on
  const ev = [], sum = new Map(), bots = new Set(folk); for (const b of bets) { if (b.n) sum.set(b.seat, (sum.get(b.seat) || 0) + b.n); for (const s of (b.on && b.on.bots) || []) bots.add(s); }
  if (!sum.size && !bots.size) return null;   // (an empty table: the dealer waits)
  if (!S.left || size(S.left) < SHUFFLE) { S.left = Array(52).fill(DECKS); ev.push(['shuffle']); }
  const H = []; for (const [s, b] of sum) H.push({ s, b, c: [] }); for (const s of [...bots].sort().slice(0, BOTS)) if (!sum.has(s)) H.push({ s, b: rng.pick([10, 20, 20, 30, 50, 50, 60, 100, 200]), c: [], bot: 1 });
  H.sort((a, b) => a.s - b.s); S.hands = H; S.d = []; S.hid = 0; ev.push(['in', H.map((h) => [h.s, h.b, h.bot ? 1 : 0])]);
  H.forEach((h, i) => { const c = draw(rng, S); h.c.push(c); ev.push(['c', i, c]); }); const up = draw(rng, S); S.d.push(up); ev.push(['d', up]); H.forEach((h, i) => { const c = draw(rng, S); h.c.push(c); ev.push(['c', i, c]); }); ev.push(['d', -1]);
  H.forEach((h, i) => { if (isBJ(h)) { h.done = 1; ev.push(['bj', i]); } });
  if (value(up) >= 10) { const h = draw(rng, S); if (value(h) + value(up) === 21) { S.d.push(h); ev.push(['peek', 1], ['hole', h]); return told(S, ev, finish(rng, S, ev, true)); } S.left[h]++; S.hid = 1; ev.push(['peek', 0]); }
  S.turn = 0; return told(S, ev, run(rng, S, ev));
}
export function move(rng, v, S, seat) { if (actor(S) !== seat || !'hsdp'.includes(v) || typeof v !== 'string' || v.length !== 1 || !can(S, S.turn)[v]) return null; const ev = []; doIt(rng, S, S.turn, v, ev); return told(S, ev, run(rng, S, ev)); }
export const moveCost = (v, S, seat) => (actor(S) !== seat ? null : (v === 'd' || v === 'p') && can(S, S.turn)[v] ? S.hands[S.turn].b : 0);
// nobody has said anything: he stands. gone: nobody sits there any more (got up, lost his line, dead): his bet plays out as a sensible man would, without another chip
export function late(rng, S, gone) { const h = S.hands[S.turn]; if (!h) return null; let v = 's'; if (gone) { v = best(h.c, S.d[0], false, false); } return move(rng, v, S, h.s); }
export const pilot = (S) => { const s = S.turn, h = S.hands[s]; if (!h) return null; const c = can(S, s); return best(h.c, S.d[0], c.d, c.p); };

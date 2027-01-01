// SCRATCH CARDS at the betting shop's window. Pure. Nine fields, three alike win that sum; what lies under the silver is rolled when the card is sold. Four kinds, four prices, the same chances (CASINO.md: his, more generous than real ones).
//   state { hand: [{ k: kind, n: price, f: '012345210' what is under each field, m: which sum wins or -1, o: bits of the fields scratched open }, ...], sold }   the first of the hand is the one in his fingers; all of it stays when he goes
export const WIN = [[1, 0.1], [2, 0.12], [5, 0.05], [10, 0.015], [50, 0.003], [1000, 0.00006]], ALL = 511, MOST = 12;   // times the price, how often
export const KINDS = [{ id: 'cat', price: 5, words: ['MACA', 'KITTY'] }, { id: 'volcano', price: 10, words: ['VULKAN', 'VOLCANO'] }, { id: 'mammoth', price: 20, words: ['MAMUT', 'MAMMOTH'] }, { id: 'pirate', price: 50, words: ['GUSAR', 'PIRATE'] }];
export const exact = () => ({ back: WIN.reduce((s, [x, p]) => s + x * p, 0), wins: WIN.reduce((s, [, p]) => s + p, 0) });
export const sum = (c, i) => WIN[i][0] * c.n;
export const start = () => ({ hand: [], sold: 0 });
const KIND = (on) => KINDS.findIndex((k) => k.id === on); export const okOn = (on) => KIND(on) >= 0;
// three alike of the one that wins, never three of anything else; a card that wins nothing often has two of something dear
export function fields(rng, m) {
  const L = m >= 0 ? [m, m, m] : [], n = WIN.map((_, i) => (i === m ? 9 : 0)); while (L.length < 9) { const i = rng.weigh([5, 5, 4, 4, 3, 2]); if (n[i] >= 2) continue; n[i]++; L.push(i); }
  for (let i = 8; i > 0; i--) { const j = rng.int(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L.join('');
}
export function draw(rng) { let u = rng.next(); for (let i = 0; i < WIN.length; i++) if ((u -= WIN[i][1]) < 0) return i; return -1; }
export const open = (c) => [...c.f].map((v, i) => (c.o >> i) & 1 ? +v : -1);
export const won = (c) => c.m >= 0 && open(c).filter((v) => v === c.m).length === 3, dead = (c) => c.o === ALL && c.m < 0;   // (he sees three alike; there is nothing more to find)
export function roll(rng, bet, S) { // he buys one: it goes to the end of those in his hand, a finished one that won nothing falls to the floor
  const m = draw(rng), c = { k: KIND(bet.on), n: bet.n, f: fields(rng, m), m, o: 0 }; let hand = S.hand.filter((q) => !dead(q)), pay = 0; if (hand.length >= MOST) { const q = hand.shift(); if (q.m >= 0) pay = sum(q, q.m); } hand = [...hand, c]; return { pay, show: { k: 'buy', c, i: hand.length - 1 }, state: { hand, sold: S.sold + 1 } };
}
export function move(rng, v, S) {
  void rng; const c = S.hand[0]; if (!v || !c) return null; const rest = S.hand.slice(1);
  if (Number.isInteger(v.open)) { const o = (c.o | v.open) & ALL; return o === c.o ? null : { pay: 0, show: { k: 'open', was: c.o, o }, state: { ...S, hand: [{ ...c, o }, ...rest] } }; }
  if (v.cash) return won(c) ? { pay: sum(c, c.m), show: { k: 'cash', c }, state: { ...S, hand: rest } } : null;
  if (v.bin) return dead(c) ? { pay: 0, show: { k: 'bin', c }, state: { ...S, hand: rest } } : null;
  if (Number.isInteger(v.next) && v.next > 0 && v.next < S.hand.length) { const q = S.hand[v.next]; return { pay: 0, show: { k: 'next' }, state: { ...S, hand: [q, ...S.hand.filter((x) => x !== q)] } }; }
  return null;
}
// he gets up: the cards on which he has found three alike are paid out to him; one that lost is thrown away, what is not scratched open stays
export const leave = (S) => ({ state: { ...S, hand: S.hand.filter((c) => !won(c) && !dead(c)) }, back: S.hand.reduce((n, c) => n + (won(c) ? sum(c, c.m) : 0), 0) });
export const pilot = (S) => { const c = S.hand[0]; return !c ? null : c.o !== ALL ? { open: ALL } : won(c) ? { cash: 1 } : { bin: 1 }; };

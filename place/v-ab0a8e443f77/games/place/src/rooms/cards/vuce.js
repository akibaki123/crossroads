// REKORDI VUČE (his 22 Dec 22:17): who had to eat the most cards in one go. The characters hold it until people push them off; bots never get on it.
// One row a name, his biggest. The rule is pure and the same on every screen; each browser also keeps the list it saw last and brings it back (main.js, `keep`).
export const ROWS = 6, LEAST = 3;                                                     // rows on the board; a plain 2-card penalty is nobody's record
const FIRST = [['Tiny', 16], ['Gary', 14], ['Chad', 12], ['Doris', 11], ['Nigel', 9], ['Chef', 7]];
const same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase(), clean = (q) => { const n = Math.floor(+(q && q.n)), name = String((q && q.name) || '').trim().slice(0, 14); return name && n >= LEAST && n <= 156 ? { name, n } : null; };   // (156 cards are three decks)
export const vuce = {
  start: () => ({ top: FIRST.map(([name, n]) => ({ name, n, bot: 1 })), last: null, k: 0 }),
  // somebody ate n cards: true when it changed the board
  put(S, q, t = 0, fresh = true) {
    const e = clean(q); if (!e) return false; const had = S.top.find((r) => !r.bot && same(r, e)); if (had && had.n >= e.n) return false;
    const rest = S.top.filter((r) => r !== had); let i = rest.findIndex((r) => e.n > r.n || (e.n === r.n && r.bot)); if (i < 0) i = rest.length; if (i >= ROWS) return false;   // (as many as a character is enough to push him down; a person has to be beaten)
    rest.splice(i, 0, e); S.top = rest.slice(0, ROWS); if (fresh) { S.last = { name: e.name, n: e.n, place: i + 1, t }; S.k++; } return true;
  },
  // m: { k: 'ate', name, n } from the page that runs the table · { k: 'mine', top } what a browser remembers from before
  rule(S, m, t) { if (m.k === 'ate') vuce.put(S, m, t); else if (m.k === 'mine' && Array.isArray(m.top)) for (const q of m.top.slice(0, ROWS)) vuce.put(S, q, t, false); },
  people: (S) => S.top.filter((r) => !r.bot).map(({ name, n }) => ({ name, n })),
};

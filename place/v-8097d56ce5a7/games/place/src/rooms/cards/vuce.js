// REKORDI VUČE (his 22 Dec 22:17): who had to eat the most cards in one go. The characters hold it until people push them off; bots never get on it.
// One row a name, his biggest. The rule is pure and the same on every screen; each browser also keeps the list it saw last and brings it back (main.js, `keep`).
export const ROWS = 6, LEAST = 3;                                                     // rows on the board; a plain 2-card penalty is nobody's record
const FIRST = [['Tiny', 16], ['Gary', 14], ['Chad', 12], ['Doris', 11], ['Nigel', 9], ['Chef', 7]];
// VUČA NA SEDMICE (his 23 Dec 23:42: "a picture of a 7 card ... next to it record for longest 7 suck"): the same, but only what somebody ate for sevens stacked on each other
const SEVENS = [['Gramps', 18], ['Jade', 15], ['Tony', 12], ['Damien', 9], ['Kevin', 9], ['Doris', 6]];
const blank = (L) => ({ top: L.map(([name, n]) => ({ name, n, bot: 1 })), last: null, k: 0 });
const same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase(), clean = (q) => { const n = Math.floor(+(q && q.n)), name = String((q && q.name) || '').trim().slice(0, 14); return name && n >= LEAST && n <= 156 ? { name, n } : null; };   // (156 cards are three decks)
export const vuce = {
  start: () => ({ ...blank(FIRST), sed: blank(SEVENS) }),
  // somebody ate n cards: true when it changed the board
  put(S, q, t = 0, fresh = true) {
    const e = clean(q); if (!e) return false; const had = S.top.find((r) => !r.bot && same(r, e)); if (had && had.n >= e.n) return false;
    const rest = S.top.filter((r) => r !== had); let i = rest.findIndex((r) => e.n > r.n || (e.n === r.n && r.bot)); if (i < 0) i = rest.length; if (i >= ROWS) return false;   // (as many as a character is enough to push him down; a person has to be beaten)
    rest.splice(i, 0, e); S.top = rest.slice(0, ROWS); if (fresh) { S.last = { name: e.name, n: e.n, place: i + 1, t }; S.k++; } return true;
  },
  // m: { k: 'ate', name, n, s: 1 for sevens } from the page that runs the table · { k: 'mine', top, sed } what a browser remembers from before
  rule(S, m, t) { if (!S.sed) S.sed = blank(SEVENS); if (m.k === 'ate') { vuce.put(S, m, t); if (m.s) vuce.put(S.sed, m, t); } else if (m.k === 'mine') for (const [B, L] of [[S, m.top], [S.sed, m.sed]]) if (Array.isArray(L)) for (const q of L.slice(0, ROWS)) vuce.put(B, q, t, false); },
  people: (S) => S.top.filter((r) => !r.bot).map(({ name, n }) => ({ name, n })),
};

// POBEDE: who won how many at the PCs, all games together. Filled by the game's own `end` (door/match.js); characters hold the board until people push them off, as REKORDI VUČE does it.
export const ROWS = 7; const FIRST = [['Damien', 9], ['Kevin', 7], ['Jade', 5], ['Gary', 4], ['Tony', 3], ['Chef', 2], ['Nigel', 1]];
const same = (a, b) => a.toLowerCase() === b.toLowerCase(), nameOf = (s) => String(s ?? '').trim().slice(0, 14);
export const wins = {
  start: () => ({ top: FIRST.map(([name, n]) => ({ name, n, bot: 1 })), all: {}, side: [0, 0], last: null, seen: [] }),
  // m: { k: 'won', id, winner: 0 | 1, names: [the people of that side], score } once a match · { k: 'mine', top } what a browser remembers from before
  rule(S, m, t = 0) {
    if (m.k === 'won') { const id = String(m.id ?? '').slice(0, 60); if (!id || S.seen.some((q) => q[0] === id && t - q[1] < 60) || (m.winner !== 0 && m.winner !== 1)) return; S.seen = [...S.seen, [id, t]].slice(-12);   // (two pages may both say it; the next match of the same evening may well end at the same second of its own clock)
      S.side[m.winner]++; const L = [...new Set((Array.isArray(m.names) ? m.names : []).map(nameOf).filter(Boolean))].slice(0, 5); for (const n of L) add(S, n, (S.all[key(S, n)] || 0) + 1); S.last = { winner: m.winner, names: L, score: Array.isArray(m.score) ? m.score.slice(0, 2).map((x) => Math.floor(+x) || 0) : null, t }; }
    else if (m.k === 'mine' && Array.isArray(m.top)) for (const q of m.top.slice(0, 20)) { const n = nameOf(q && q.name), c = Math.floor(+(q && q.n)); if (n && c > 0 && c < 100000) add(S, n, Math.max(S.all[key(S, n)] || 0, c)); }
  },
  people: (S) => Object.entries(S.all).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 20),
};
const key = (S, n) => Object.keys(S.all).find((k) => same(k, n)) || n;
function add(S, name, n) { S.all[key(S, name)] = n; const P = wins.people(S); if (P.length >= 20) for (const k in S.all) if (!P.some((q) => q.name === k)) delete S.all[k]; const B = FIRST.map(([name, n]) => ({ name, n, bot: 1 })).filter((b) => !P.some((q) => same(q.name, b.name))); S.top = [...P.map((q) => ({ ...q })), ...B].sort((a, b) => b.n - a.n || (a.bot || 0) - (b.bot || 0)).slice(0, ROWS); }

// WHAT ONE PRESS COSTS on the machine he sits at: a step of the round sums 1 2 5 10 ... between the game's min and max (`first`: where it begins). Each game keeps the one he left it at. The machines show it on themselves.
export const betsOf = (g) => { const L = [], s = g.step || 1; for (const k of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const n = Math.round((k * Math.max(1, s === 1 ? 1 : s)) / s) * s; if (n >= g.min && n <= g.max) L.push(n); } if (L[0] !== g.min) L.unshift(g.min); if (L[L.length - 1] !== g.max) L.push(g.max); return L; };
export function createStake() {
  let g = null, bets = [], i = 0; const last = {};
  return { get bet() { return g ? bets[i] : 0; }, show(game) { g = game; bets = betsOf(g); i = last[g.id] ?? Math.max(0, bets.indexOf(g.first)); }, hide() { g = null; }, more(d) { if (!g || !d) return; i = Math.max(0, Math.min(bets.length - 1, i + d)); last[g.id] = i; } };
}

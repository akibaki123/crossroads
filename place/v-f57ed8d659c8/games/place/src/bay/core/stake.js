// WHAT ONE PRESS COSTS on the machine he sits at: a step of the round sums 1 2 5 10 ... between the game's min and max (`first`: where it begins). Each game keeps the one he left it at. The machines show it on themselves.
export const betsOf = (g) => { const L = [], s = g.step || 1; for (const k of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const n = Math.round((k * Math.max(1, s === 1 ? 1 : s)) / s) * s; if (n >= g.min && n <= g.max) L.push(n); } if (L[0] !== g.min) L.unshift(g.min); if (L[L.length - 1] !== g.max) L.push(g.max); return L; };
// one step on that ladder from any sum; ×2 (his 1 Jan: "almost all things need a double button") also makes sums that are no step of it (40), from which the steps go on
export const stepBet = (L, n, d) => (d > 0 ? L.find((v) => v > n) ?? L[L.length - 1] : L.filter((v) => v < n).pop() ?? L[0]);
export function createStake() {
  let g = null, bets = [], n = 0; const last = {}, set = (v) => { n = last[g.id] = v; };
  return { get bet() { return g ? n : 0; }, show(game) { g = game; bets = betsOf(g); n = last[g.id] ?? (bets.includes(g.first) ? g.first : bets[0]); }, hide() { g = null; }, more(d) { if (!g || !d) return; let v = n; for (let k = Math.min(bets.length, Math.abs(d)); k > 0; k--) v = stepBet(bets, v, d); set(v); }, twice() { if (g) set(Math.min(g.max, n * 2)); } };
}

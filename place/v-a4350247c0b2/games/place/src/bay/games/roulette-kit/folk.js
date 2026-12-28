// THE ROULETTE KIT, what the people of the house bet: worked out from a number everybody has (k) and the chair, so all pages see the same chips. Their chips are only seen; no gold moves. Pure.
import { chance } from './run.js';
import { BETS } from './rules.js';
const EVEN = ['red', 'black', 'odd', 'even', 'low', 'high'], REST = Object.keys(BETS).filter((k) => /^[vct]/.test(k));
export function folkBets(k, seats, last = 14) { // [{ seat, on, n, at }], at: s after the bets open
  const out = []; for (const seat of seats) { const r = chance(k * 31 + seat * 977 + 5); for (let i = 0; i < 6; i++) r(); if (r() < 0.12) continue; const kind = r(), n = 1 + Math.floor(r() * (kind < 0.35 ? 1.6 : 3.4)); let at = 1.5 + r() * 7;
    for (let i = 0; i < n; i++) { const on = kind < 0.35 ? (r() < 0.6 ? EVEN[Math.floor(r() * 6)] : (r() < 0.5 ? 'd' : 'k') + Math.floor(r() * 3)) : r() < 0.62 ? 's' + Math.floor(r() * 37) : REST[Math.floor(r() * REST.length)]; if (!out.some((b) => b.seat === seat && b.on === on)) out.push({ seat, on, n: (kind < 0.35 ? [10, 20, 50, 25] : [1, 2, 5, 3])[Math.floor(r() * 4)] * (r() < 0.15 ? 5 : 1), at }); at += 0.4 + r() * 2.2; if (at > last) break; } }
  return out.sort((a, b) => a.at - b.at);
}

// HOW FINE THE HOUSE IS DRAWN (his setting: auto, low, mid, high). dpr: how many of the screen's dots a picture dot covers; far: from how far on people get the lighter body (people/far.js); all: so from the first
// friend on, not only in a full house; down: it may get coarser by itself on a slow machine (only when he left the choice to us). game: what is said to a game that has such a switch (-1: its own business).
import { FAR } from './people/far.js';
export const LEVELS = {
  auto: { ratio: (d) => Math.min(d, 1.5), far: 1, free: 5, down: true, game: -1 },
  low: { ratio: (d) => Math.min(d, 1) * 0.7, far: 0.6, free: 0, down: false, game: 0 },
  mid: { ratio: (d) => Math.min(d, 1), far: 1, free: 5, down: false, game: 1 },
  high: { ratio: (d) => Math.min(2, Math.max(d, 1.25)), far: 1.8, free: 11, down: false, game: 2 },
};
const M = ['IN', 'OUT', 'WIN', 'WOUT', 'AWAY', 'BACK'], OWN = { ...FAR };
export function quality(name) { const L = LEVELS[name] || LEVELS.auto; for (const k of M) FAR[k] = OWN[k] * L.far; FAR.FREE = L.free; return L; }

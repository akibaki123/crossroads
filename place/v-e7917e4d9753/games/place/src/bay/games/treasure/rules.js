// THE TREASURE WHEEL, the sums. Pure. 54 parts: 18 ones, 15 twos, 8 fives, 4 tens (each pays its number to one), Loot 4, Marbles 2, Map 2, the Mine 1. A bet that wins comes back too, on a bonus as well.
// Before every spin one of the eight bets gets a boost (x2 to x20): its number, or all its bonus finds, is worth so many times more. How often which bet gets it (BOOST) is worked out here so that every one of the eight gives back exactly BACK.
export const BACK = 0.965;
export const BETS = ['1', '2', '5', '10', 'loot', 'marbles', 'map', 'mine'], COUNT = { 1: 18, 2: 15, 5: 8, 10: 4, loot: 4, marbles: 2, map: 2, mine: 1 }, isNum = (on) => +on > 0;
// the parts in their order round the wheel: no two neighbours alike, the bonuses spread out
export const PARTS = '1 2 1 loot 2 5 1 2 1 10 2 1 marbles 1 2 5 1 loot 2 1 2 10 1 5 2 1 map 1 5 2 1 loot 2 1 10 5 2 1 marbles 2 1 5 1 loot 2 5 1 2 10 1 map 2 5 mine'.split(' ');
const sum = (L) => L.reduce((a, b) => a + b, 0), mean = (T) => sum(T.map(([v, w]) => v * w)) / sum(T.map((q) => q[1])), draw = (rng, T) => T[rng.weigh(T.map((q) => q[1]))][0];
// LOOT: 20 green and 20 red balls in the barrel, out one after another; every green is a rung up, a red ends it; at most 15
export const LADDER = [5, 8, 12, 16, 25, 40, 60, 90, 130, 200, 300, 450, 700, 1000, 1500, 2000], BALLS = 20;
// MARBLES: nine holes, five of them lit; three dice say how many rocks the volcano throws, each falls into one of the nine; a rock in a lit hole adds its number
export const LIT = [[1, 34], [2, 26], [3, 16], [5, 13], [10, 8], [20, 3]];
// MAP: what lies under the 64 squares (0: a key), five for each digger; the keys among his five: 1, 2, 3 of them
export const UNDER = [[1, 27], [2, 16], [3, 9], [5, 5], [10, 2], [20, 1], [100, 1], [0, 3]], KEYS = [0, 10, 50, 1000], DIGS = 5;
// THE MINE: skulls among the seven tunnels, and what lies in the others, level by level
export const SKULLS = [0, 0, 1, 3, 3, 3], VEIN = [[[2, 3], [3, 3], [5, 2]], [[3, 3], [4, 3], [6, 2]], [[5, 3], [7, 3], [10, 2], [20, 1]], [[10, 3], [15, 3], [20, 2], [40, 1]], [[15, 3], [25, 3], [40, 2], [80, 1]], [[50, 45], [75, 30], [150, 17], [300, 7], [1000, 1]]];

// ---- what a bonus is worth on the average, exactly
export const LOOT_P = (() => { const L = []; let p = 1; for (let k = 0; k <= 15; k++) { const g = k < 15 ? (BALLS - k) / (2 * BALLS - k) : 0; L.push(p * (1 - g)); p *= g; } return L; })();
const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
export const KEY_P = [0, 1, 2, 3].map((j) => choose(3, j) * choose(61, DIGS - j) / choose(64, DIGS));
export const DEEP = SKULLS.reduce((L, s, i) => [...L, (i ? L[i - 1] : 1) * (7 - s) / 7], []);   // how likely one gets the treasure of each level
export const WORTH = { loot: sum(LOOT_P.map((p, k) => p * LADDER[k])), marbles: 10.5 * 5 / 9 * mean(LIT), map: DIGS * mean(UNDER) + sum(KEY_P.map((p, j) => p * KEYS[j])), mine: sum(DEEP.map((p, i) => p * mean(VEIN[i]))) };
export const worth = (on) => WORTH[on] || +on;

// ---- the boost: [how often this bet gets it, [[times, weight], ...]]
const N = [[2, 75], [3, 17], [5, 6], [10, 1.5], [20, 0.5]], B = [[2, 50], [3, 28], [5, 15], [10, 7]], T = [[2, 60], [3, 28], [5, 12]], ONE = [[2, 30], [3, 26], [5, 24], [10, 14], [20, 6]];
const need = (on) => (BACK * 54 / COUNT[on] - 1) / worth(on);                 // what a boost has to be worth on the average, over all rounds
export const BOOST = (() => { const out = {}; let left = 1; for (const on of BETS.slice(1)) { const t = isNum(on) ? N : on === 'mine' ? T : B, p = (need(on) - 1) / (mean(t) - 1); out[on] = [p, t]; left -= p; }
  const m = 1 + (need('1') - 1) / left, a = mean(N), b = mean(ONE), k = (m - a) / (b - a), S = (t) => sum(t.map((q) => q[1])); if (left <= 0 || k < 0 || k > 1) throw new Error('the boosts do not add up'); out['1'] = [left, N.map(([v, w], i) => [v, w / S(N) * (1 - k) + ONE[i][1] / S(ONE) * k])]; return out; })();
export const boostOf = (rng) => { const on = BETS[rng.weigh(BETS.map((q) => BOOST[q][0]))]; return [on, draw(rng, BOOST[on][1])]; };
export const exact = (on) => COUNT[on] / 54 * (1 + worth(on) * (1 + BOOST[on][0] * (mean(BOOST[on][1]) - 1)));   // what one bet gives back (the check)
export const pays = (n, prize, x) => n * (1 + prize * x);

// ---- the bonuses, a step each. b: { k, x: its boost, who: { seat: his bet }, folk: nobody of the players bet on it: people of the crowd play it }
const FOLK = ['f0', 'f1', 'f2'];                                               // who digs and goes in when the crowd plays
export const crew = (b) => (b.folk ? FOLK.slice(0, b.k === 'mine' ? 2 : 3) : Object.keys(b.who));
export function open(rng, k, x, who) {
  const b = { k, x, who, folk: !Object.keys(who).length };
  if (k === 'loot') b.rung = 0;
  else if (k === 'marbles') { const h = Array.from({ length: 9 }, (_, i) => i); b.lit = Array(9).fill(0); for (let i = 0; i < 5; i++) b.lit[h.splice(rng.int(h.length), 1)[0]] = draw(rng, LIT); }
  else if (k === 'map') b.holes = [];
  else { b.lvl = 0; b.bank = {}; b.dead = {}; b.pick = {}; for (const s of crew(b)) b.bank[s] = 0; }
  return b;
}
export const pull = (rng, b) => { const green = rng.int(2 * BALLS - b.rung) < BALLS - b.rung; if (green) b.rung++; return { green, over: !green || b.rung === 15 }; };
export const rocks = (rng) => { const dice = [0, 1, 2].map(() => 1 + rng.int(6)); return { dice, falls: Array.from({ length: sum(dice) }, () => rng.int(9)) }; };
export const mineOf = (b, s) => b.holes.filter((h) => h[1] === s), digsLeft = (b, s) => DIGS - mineOf(b, s).length;
export function dig(rng, b, s, sq) { // (what is left under the sand is drawn from when he digs: nobody can know it before)
  if (!Number.isInteger(sq) || sq < 0 || sq > 63 || digsLeft(b, s) < 1 || b.holes.some((h) => h[0] === sq)) return null;
  const T = UNDER.map(([v, n]) => [v, n - b.holes.filter((h) => h[2] === v).length]), h = [sq, s, draw(rng, T)]; b.holes.push(h); return h;
}
export const found = (b, s) => { const L = mineOf(b, s).map((h) => h[2]); return sum(L) + KEYS[L.filter((v) => !v).length]; };
export const alive = (b) => crew(b).filter((s) => b.dead[s] === undefined), missing = (b) => alive(b).filter((s) => b.pick[s] === undefined);
export function down(rng, b) { // everybody has picked: what was in the seven, who goes on
  const what = SKULLS[b.lvl] ? Array.from({ length: 7 }, (_, i) => (i < SKULLS[b.lvl] ? 0 : 1)) : Array(7).fill(1); for (let i = 6; i > 0; i--) { const j = rng.int(i + 1); [what[i], what[j]] = [what[j], what[i]]; } for (let i = 0; i < 7; i++) if (what[i]) what[i] = draw(rng, VEIN[b.lvl]);
  const pick = b.pick, lvl = b.lvl; for (const s in pick) if (what[pick[s]]) b.bank[s] += what[pick[s]]; else b.dead[s] = lvl; b.pick = {}; b.lvl++; return { what, pick, lvl, over: b.lvl > 5 || !alive(b).length };
}

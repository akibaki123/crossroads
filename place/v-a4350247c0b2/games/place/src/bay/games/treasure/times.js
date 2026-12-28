// THE TREASURE WHEEL, how long everything takes (s, game time). index.js tells the keeper, look.js acts it out in the same numbers.
export const SECS = {
  bets: 9.5, boost: 2.6, turn: 7.2, spin: 10.4, paid: 2.6,                      // bets lie open; the parrot; the wheel; boost + turn + a breath; the pay
  intro: { loot: 3.4, marbles: 5.4, map: 3.6, mine: 6.2 },                      // from the wheel at rest until one can do something
  think: (b) => (b.folk ? { loot: 0.4, marbles: 0.8, map: 0.3, mine: 1.5 }[b.k] : { loot: 5, marbles: 6, map: 34, mine: 7 }[b.k]),
  pull: 2.9, lootEnd: (rung) => 4 + (rung > 5 ? 2 : 0),
  dice: 2.3, gap: 0.42, flight: 2.0, rocks: (n) => 2.3 + n * 0.42 + 2.0 + 3.6,
  dig: 2.1, folkDig: 2.3, mapEnd: 4.6,
  pick: 6, level: 6.4, mineEnd: 6.0,
};

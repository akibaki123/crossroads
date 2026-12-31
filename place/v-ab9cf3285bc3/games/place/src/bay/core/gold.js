// GOLD. Everything that costs or pays goes through take and give, whole numbers, and nothing else in the bay touches anybody's gold.
// This is play gold: START each, kept in `book` (part of what every page has, so it outlives the keeper). In the house he brings his own along (put) and the house keeps it
// (src/save.js, src/town.js); only the keeper's page ever calls take and give.
export const START = 1000;
const whole = (n) => Number.isSafeInteger(n) && n >= 0;
export function playGold(book = {}) {
  return {
    use(b) { book = b; },                                  // (another copy of the evening came in: that one counts)
    open(who, n = START) { if (book[who] === undefined) book[who] = whole(n) ? n : START; return book[who]; },
    put(who, n) { if (whole(n)) book[who] = n; },            // (he comes out of the house with his own purse, src/save.js: that counts, not what an old evening remembers)
    of: (who) => book[who] ?? 0,
    take(who, n, why) { void why; if (!whole(n) || !(book[who] >= n)) return false; book[who] -= n; return true; },   // true: it is taken; false: nothing happened
    give(who, n, why) { void why; if (!whole(n)) return false; book[who] = (book[who] ?? 0) + n; return true; },
  };
}

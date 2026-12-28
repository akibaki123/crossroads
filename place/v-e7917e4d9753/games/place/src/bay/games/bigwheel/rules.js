// THE BIG WHEEL, the sums. 54 parts as every casino's big wheel; seven signs. What a sign pays comes so that every field of the board gives back the same: its parts x (what it pays + the stake) = 52 of 54, 96.30%. No bad field. Pure.
export const KINDS = { one: { n: 26, x: 1 }, three: { n: 13, x: 3 }, clover: { n: 4, x: 12 }, bell: { n: 4, x: 12 }, shoe: { n: 4, x: 12 }, star: { n: 2, x: 25 }, crown: { n: 1, x: 51 } };
export const BETS = Object.keys(KINDS);
// clockwise from the top: ones at every second place, the crown between two of the twelves, the stars far from it and from each other
export const PARTS = (() => { const L = Array(54).fill('one'); L[0] = 'crown'; const odd = ['clover', 'bell', 'shoe']; let k = 0; for (let j = 0; j < 27; j++) L[j * 2 + 1] = j % 2 ? 'three' : j === 8 || j === 18 ? 'star' : odd[k++ % 3]; return L; })();
export const pays = (on, n) => n * (KINDS[on].x + 1);                          // with the stake
export const exact = () => Object.fromEntries(BETS.map((b) => [b, PARTS.filter((p) => p === b).length * (KINDS[b].x + 1) / 54]));

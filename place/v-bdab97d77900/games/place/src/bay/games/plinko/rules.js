// PLINKO, the sums. 12 rows of pins: twelve times left or right, one chance in two each, so 13 slots with 1, 12, 66, 220, 495, 792, 924 (and back) ways of 4096. Three pipes to drop into: the same pins, other prizes. Pure.
export const WAYS = [1, 12, 66, 220, 495, 792, 924, 792, 495, 220, 66, 12, 1];
// what slot 0..6 gives, in tenths of the ball (the right half is the same); bets go in tens, so every pay is a whole number
const HALF = [[130, 35, 16, 14, 10, 10, 5], [350, 90, 35, 25, 10, 6, 2], [2500, 250, 60, 20, 8, 2, 1]];
export const RISKS = ['calm', 'brave', 'wild'], TENTHS = HALF.map((h) => [...h, ...h.slice(0, 6).reverse()]), BALLS = [10, 20, 50, 100, 200, 500];
export const pays = (n, risk, slot) => n * TENTHS[risk][slot] / 10, times = (risk, slot) => TENTHS[risk][slot] / 10;
export const exact = () => TENTHS.map((T) => T.reduce((s, v, i) => s + v * WAYS[i], 0) / 40960);
export const slotOf = (rng) => { let s = 0; for (let i = 0; i < 12; i++) s += rng.int(2); return s; };

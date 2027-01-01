// THE RED DOOR, the sums. A single-zero roulette (roulette-kit/rules.js) where a straight number gives 20 back instead of 36 (19 to 1); what is kept there pays for the door. Pure.
//   a round: 3 to 15 keys fall on numbers, some of them with a multiplier. The ball on a key opens the door: a wheel of 64 parts, three pointers four parts apart. Who had the number straight has PICK seconds to choose one (nobody ends that early; who says nothing gets one by chance).
//   What his pointer lies on is ALL the number gives back, instead of the 19 to 1 (his real one's help pages, 31 Dec: 19 to 3999 : 1); every other bet pays as at any roulette, door or no door. DOUBLE: every number on the wheel twice as much, and it turns once more, for those on that pointer alone.
//   When all numbers stand at CAP the DOUBLE parts are CAP too. Nobody had the number: the crowd's man goes in to the blue one, for all to see.
//   A straight number: (no key on it) x 20/37 + (a key) x worth/37 = 36/37, as all the rest; the chance of a multiplier (MULTI) is worked out from that.
import { BETS, split, payOf } from '../roulette-kit/rules.js';
export const D = 'x2', CAP = 4000, STEP = 4;
// his real wheel, part for part, clockwise from the top (his picture of 31 Dec 00:08), and what colour each part has there: magenta red orange purple yellow-grey green blue
export const PARTS = [200, 40, 50, 30, D, 50, 70, 50, D, 40, 30, 50, 100, 30, 70, 30, D, 50, 100, 40, D, 50, 30, 50, D, 40, 70, 50, 200, 30, 50, 40, D, 50, 70, 40, 100, 50, 40, 30, D, 50, 100, 50, D, 30, 50, 40, 100, 30, 70, 50, D, 40, 50, 30, D, 50, 100, 40, D, 50, 70, 30];
export const HUES = 'mroproygrbrbogpoyrobropoyrorgobrpyogrobrypyobryrobporgoyrpbrobry', LOW = 30;
export const POINT = [-STEP, 0, STEP], NAMES = [['zelena', 'green'], ['plava', 'blue'], ['žuta', 'yellow']];
export const MANY = [18, 18, 16, 13, 10, 8, 6, 4, 3, 2, 1, 1, 1], TIMES = [2, 3, 5, 10, 20], OFTEN = [50, 25, 15, 8, 2];   // how likely 3, 4 ... 15 keys are; the multipliers and how likely each is
const sum = (L) => L.reduce((a, b) => a + b, 0), memo = new Map();
export const prizeOf = (p, x) => (p === D ? CAP : Math.min(CAP, p * x)), by = (p, x = 1) => (p === D && x * LOW < CAP ? 2 : 0);   // (by: what a part does to a wheel whose numbers are already times x: 2, or 0: it is a prize)
// what one pointer is worth when every number is already times x
export function worth(x) { if (x * LOW >= CAP) return CAP; if (!memo.has(x)) memo.set(x, sum(PARTS.map((p) => (p === D ? worth(x * 2) : prizeOf(p, x)))) / PARTS.length); return memo.get(x); }
export const KEYS = sum(MANY.map((w, i) => w * (i + 3))) / sum(MANY), DOOR = KEYS / 37;   // keys a round; how often the door opens
const NEED = 20 + 16 / DOOR, times = sum(TIMES.map((x, i) => OFTEN[i] * worth(x))) / sum(OFTEN);
export const MULTI = (NEED - worth(1)) / (times - worth(1));
export const isNum = (on) => /^s\d/.test(split(on)[1]);
export const plain = (on, n, win) => (isNum(on) ? payOf(on, n, win) / 36 * 20 : payOf(on, n, win));   // what a bet gives back with the door shut, itself in it

export function keysOf(rng) { const n = 3 + rng.weigh(MANY), L = Array.from({ length: 37 }, (_, i) => i), out = []; for (let i = 0; i < n; i++) { const [k] = L.splice(rng.int(L.length), 1); out.push([k, rng.next() < MULTI ? TIMES[rng.weigh(OFTEN)] : 1]); } return out; }
// where the wheel stops, once for every turn it needs: [part under the blue one, where in the part 0..1]. used: which pointers somebody has
export function turns(rng, x, used) { const stops = []; let go = used; while (go.length) { const s = rng.int(64); stops.push([s, Math.round((0.14 + rng.next() * 0.72) * 100) / 100]); go = go.filter((p) => by(PARTS[(s + POINT[p] + 64) % 64], x)); x *= 2; } return stops; }   // (whoever is still on it has doubled at every turn, so x is the same for all of them)
// what a pointer went through: { prize, x: all it was multiplied by, n: at which turn it was over, at: the part it lies on }
export function read(stops, x, p) { for (let i = 0; i < stops.length; i++) { const at = (stops[i][0] + POINT[p] + 64) % 64, q = PARTS[at]; if (by(q, x)) x *= 2; else return { prize: prizeOf(q, x), x, n: i, part: q, at }; } return null; }
// what lies on the table when the door opens, by chair: num on the number, rest on everything else, back: what the ordinary bets give
export function owed(bets, win) { const num = {}, rest = {}, back = {}; for (const b of bets) { const p = plain(b.on, b.n, win); if (isNum(b.on) && p) { num[b.seat] = (num[b.seat] || 0) + b.n; } else { rest[b.seat] = (rest[b.seat] || 0) + b.n; if (p) back[b.seat] = (back[b.seat] || 0) + p; } } return { num, rest, back }; }
export function settleDoor(rng, d) { // d: { win, x, num, rest, back, pick } -> the wheel's turns and what everybody gets
  const has = Object.keys(d.num), used = has.length ? [...new Set(Object.values(d.pick))].sort() : [1], lead = has.length ? d.lead : 1, stops = turns(rng, d.x, used), won = {}, pay = {}; for (const p of used) won[p] = read(stops, d.x, p).prize;
  for (const s of new Set([...has, ...Object.keys(d.rest)])) { const n = (d.back[s] || 0) + (d.num[s] ? d.num[s] * won[d.pick[s]] : 0); if (n) pay[s] = n; }
  return { pay, wheel: { stops, used, lead, pick: d.pick } };
}
// s: the last key lies, so long after the bets close (the reel, then up to fifteen of them); the ball lies; from there to the open door; the wheel's first turn, one more; to pick a pointer. With the door a round is under 40 s to the money, without under 20
// PICK: always all of it. BOOM: a DOUBLE: the wheel bursts, every number runs like a reel and they stop doubled one after another (ROLL of it), then the next turn. TIMES_: the same with the key's own multiplier, before the first turn
export const LAND = 7.3, BALL = 13, OPEN = 14.5, SPIN = [6, 4.6], PICK = 10, LEVER = 1.2, ROLL = 3, BOOM = 5.6, TIMES_ = 4.2;
export const secsOf = (w, x = 1) => 1.2 + LEVER + SPIN[0] + (x > 1 ? TIMES_ : 0) + (w.stops.length - 1) * (SPIN[1] + BOOM) + 24;
// what every bet of the cloth gives back, worked out (the check): not by the formula above but over every number, key and prize
export function exact(on) { const nums = BETS[split(on)[1]].nums, one = isNum(on), key = DOOR, w = (1 - MULTI) * worth(1) + MULTI * times; let s = 0; for (let win = 0; win < 37; win++) { const hit = nums.includes(win), p = plain(on, 1, win); s += (1 - key) * p + key * (one && hit ? w : p); } return s / 37; }

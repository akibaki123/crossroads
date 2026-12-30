// THE RED DOOR, the sums. A single-zero roulette (roulette-kit/rules.js) where a straight number gives 20 back instead of 36 (19 to 1); what is kept there pays for the door. Pure.
//   a round: 3 to 15 keys fall on numbers, a quarter of them with a multiplier. The ball on a key opens the door: a wheel of 64 parts, three pointers four parts apart. Who had the number straight picks one and gets its prize
//   on top of the 19 to 1; every other bet pays as at any roulette, door or no door (his 28 Dec). Nobody had the number: the crowd's man goes in to the blue one, for all to see. x2 and x3 raise that pointer's prize and it turns once more.
//   A straight number: 20/37 + (a key on it) x prize/37 = 36/37, as all the rest; the chance of a multiplier (MULTI) is worked out from that.
import { BETS, split, payOf } from '../roulette-kit/rules.js';
export const D = 'x2', T = 'x3', CAP = 3980, STEP = 4;             // CAP: with the 20 of the bet itself the most is 4000 bets
export const PARTS = [500, 15, 20, 25, D, 15, 20, 30, 50, 15, 25, 20, 100, 15, 30, 20, 25, 15, 50, 20, T, 15, 25, 30, 20, 15, 250, 20, 25, 15, 50, 30, D, 20, 15, 25, 20, 100, 15, 30, 50, 25, 15, 20, D, 25, 30, 15, 150, 20, 25, 50, 15, 20, T, 25, 30, 15, 250, 20, D, 25, 50, 100];
export const POINT = [-STEP, 0, STEP], NAMES = [['zelena', 'green'], ['plava', 'blue'], ['žuta', 'yellow']];
export const MANY = [18, 18, 16, 13, 10, 8, 6, 4, 3, 2, 1, 1, 1], TIMES = [2, 3, 5, 10, 20], OFTEN = [50, 25, 15, 8, 2];   // how likely 3, 4 ... 15 keys are; the multipliers and how likely each is
const sum = (L) => L.reduce((a, b) => a + b, 0), memo = new Map();
export const by = (p) => (p === D ? 2 : p === T ? 3 : 0), prizeOf = (p, x) => Math.min(CAP, p * x);
// what one pointer is worth when every prize is already times x
export function worth(x) { if (x * 15 >= CAP) return CAP; if (!memo.has(x)) memo.set(x, sum(PARTS.map((p) => (by(p) ? worth(x * by(p)) : prizeOf(p, x)))) / PARTS.length); return memo.get(x); }
export const KEYS = sum(MANY.map((w, i) => w * (i + 3))) / sum(MANY), DOOR = KEYS / 37;   // keys a round; how often the door opens
const PRIZE = 16 / DOOR, times = sum(TIMES.map((x, i) => OFTEN[i] * worth(x))) / sum(OFTEN);
export const MULTI = (PRIZE - worth(1)) / (times - worth(1));
export const isNum = (on) => /^s\d/.test(split(on)[1]);
export const plain = (on, n, win) => (isNum(on) ? payOf(on, n, win) / 36 * 20 : payOf(on, n, win));   // what a bet gives back with the door shut, itself in it

export function keysOf(rng) { const n = 3 + rng.weigh(MANY), L = Array.from({ length: 37 }, (_, i) => i), out = []; for (let i = 0; i < n; i++) { const [k] = L.splice(rng.int(L.length), 1); out.push([k, rng.next() < MULTI ? TIMES[rng.weigh(OFTEN)] : 1]); } return out; }
// where the wheel stops, once for every turn it needs: [part under the blue one, where in the part 0..1]. used: which pointers somebody has
export function turns(rng, x, used) { const stops = []; let go = used; while (go.length) { const s = rng.int(64); stops.push([s, Math.round((0.14 + rng.next() * 0.72) * 100) / 100]); go = go.filter((p) => by(PARTS[(s + POINT[p] + 64) % 64])); } return stops; }
// what a pointer went through: { prize, x: all it was multiplied by, n: at which turn it was over }
export function read(stops, x, p) { for (let i = 0; i < stops.length; i++) { const q = PARTS[(stops[i][0] + POINT[p] + 64) % 64]; if (by(q)) x *= by(q); else return { prize: prizeOf(q, x), x, n: i, part: q }; } return null; }
// what lies on the table when the door opens, by chair: num on the number, rest on everything else, back: what the ordinary bets and the 19 to 1 give
export function owed(bets, win) { const num = {}, rest = {}, back = {}; for (const b of bets) { const p = plain(b.on, b.n, win); if (isNum(b.on) && p) { num[b.seat] = (num[b.seat] || 0) + b.n; back[b.seat] = (back[b.seat] || 0) + p; } else { rest[b.seat] = (rest[b.seat] || 0) + b.n; if (p) back[b.seat] = (back[b.seat] || 0) + p; } } return { num, rest, back }; }
export function settleDoor(rng, d) { // d: { win, x, num, rest, back, pick } -> the wheel's turns and what everybody gets
  const has = Object.keys(d.num), used = has.length ? [...new Set(Object.values(d.pick))].sort() : [1], lead = has.length ? d.lead : 1, stops = turns(rng, d.x, used), won = {}, pay = {}; for (const p of used) won[p] = read(stops, d.x, p).prize;
  for (const s of new Set([...has, ...Object.keys(d.rest)])) { const n = (d.back[s] || 0) + (d.num[s] ? d.num[s] * won[d.pick[s]] : 0); if (n) pay[s] = n; }
  return { pay, wheel: { stops, used, lead, pick: d.pick } };
}
// s: the last key lies, so long after the bets close (the reel, then up to fifteen of them); the ball lies; from there to the open door; the wheel's first turn, one more; to pick a pointer. With the door a round is under 40 s to the money, without under 20
// (30 Dec: OPEN has 2 s of the bonus in it (look.js `bonus`), a turn after DOUBLE 0.4; the count at the end runs while the chips are paid)
// (29 Dec: the croupier goes in and comes back at a pace one can follow: OPEN from 4.8, the lever before the first turn, a longer way home)
export const LAND = 7.3, BALL = 13, OPEN = 14.5, SPIN = [6, 4.6], PICK = 6, LEVER = 1.2;
export const secsOf = (w) => 1.2 + LEVER + SPIN[0] + (w.stops.length - 1) * (SPIN[1] + 3.8) + 22.5;
// what every bet of the cloth gives back, worked out (the check): not by the formula above but over every number, key and prize
export function exact(on) { const nums = BETS[split(on)[1]].nums, one = isNum(on), key = DOOR, w = (1 - MULTI) * worth(1) + MULTI * times; let s = 0; for (let win = 0; win < 37; win++) { const hit = nums.includes(win), p = plain(on, 1, win); s += (1 - key) * p + key * (one && hit ? p + w : p); } return s / 37; }

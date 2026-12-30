// The 50/50 lift. Chips in the box, one floor up, half the floor opens; who still stands may walk out with what he has or ride on. Pure.
// A half is as likely as the other (rng.int(2)) and rolled only when the choice has closed; the house takes its 3% once, in the first number: 0.97 x 2 to the k. So the pay-back is exactly 97% at every floor, wherever he
// gets out. Bets go in fifties: then every floor pays a whole number and nothing is rounded.
// state { ph: 'idle' | 'pick' (going up, he chooses) | 'open' (he stood: out or on), k: floors he has stood, n: his bet, s: where somebody of the crowd will stand (0 red, 1 blue; a player's side is where his feet are) }
export const TOP = 5, BACK = 0.97, times = (k) => BACK * 2 ** k, worth = (n, k) => Math.round(n * 97 * 2 ** k / 100), said = (k) => String(Math.round(times(k) * 100) / 100);
export const SECS = { doors: 0.75, up: 2.1, pick: 6, hold: 0.75, stood: 1.5, wait: 7 };   // s: doors, a floor up, time to choose, held breath, after it, how long the doors stand open
const idle = () => ({ ph: 'idle', k: 0, n: 0, s: 0 });
export const start = idle;
export const roll = (rng, bet) => { const s = rng.int(2); return { pay: 0, show: { a: 'go', k: 1, n: bet.n, s, on: 1 }, state: { ph: 'pick', k: 0, n: bet.n, s } }; };
export function move(rng, v, S) {
  if (S.ph === 'pick' && (v === 'r' || v === 'b')) {
    const side = v === 'b' ? 1 : 0, hole = rng.int(2), k = S.k + 1, fell = side === hole;
    return { pay: 0, show: { a: 'drop', k, n: S.n, side, hole }, state: fell ? idle() : { ph: 'open', k, n: S.n, s: 0 } };
  }
  if (S.ph === 'open' && v === 'up' && S.k < TOP) { const s = rng.int(2); return { pay: 0, show: { a: 'go', k: S.k + 1, n: S.n, s }, state: { ph: 'pick', k: S.k, n: S.n, s } }; }
  if (S.ph === 'open' && v === 'out') { const pay = worth(S.n, S.k); return { pay, show: { a: 'out', k: S.k, n: S.n, pay }, state: idle() }; }
  return null;
}
// what somebody of the crowd (and tools/pay.mjs) does next
export const pilot = (S, rng) => (S.ph === 'pick' ? (S.s ? 'b' : 'r') : S.ph === 'open' ? (S.k < TOP && rng.next() < 0.62 ? 'up' : 'out') : null);
// his line broke in the lift: he has what he stood for (nothing stood yet: his bet), as if he had walked out
export const leave = (S) => ({ state: idle(), back: S.ph === 'idle' ? 0 : S.k ? worth(S.n, S.k) : S.n });

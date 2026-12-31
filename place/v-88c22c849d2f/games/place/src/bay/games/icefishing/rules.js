// ICE FISHING, the sums. Pure. A wheel of 53 parts: 23 birch leaves, 23 oak leaves, 4 small fish, 2 middle ones, 1 huge. Five bets, one for each.
// After the bets close some parts get a number frozen on (x2 to x10): what is won there is worth so many times more. A leaf pays 1 to 1 times its number; a fish pays its weight (3 to 500) times its number. The bet comes back too.
// The real one publishes: the wheel, 1 to 1, up to 100 / 200 / 500 and up to x10, and what each bet gives back (BACK). Not published: how often numbers fall and how heavy the fish are; those are ours, worked out here so that BACK comes out exactly.
export const BACK = { birch: 0.971, oak: 0.971, small: 0.9569, middle: 0.956, huge: 0.9517 };
export const BETS = ['birch', 'oak', 'small', 'middle', 'huge'], COUNT = { birch: 23, oak: 23, small: 4, middle: 2, huge: 1 }, isLeaf = (on) => on === 'birch' || on === 'oak';
const FISH_AT = { 0: 'huge', 8: 'small', 16: 'middle', 23: 'small', 30: 'small', 38: 'middle', 45: 'small' };
export const PARTS = (() => { let k = 0; return Array.from({ length: 53 }, (_, i) => FISH_AT[i] || BETS[k++ % 2]); })();
const sum = (L) => L.reduce((a, b) => a + b, 0), mean = (T) => sum(T.map(([v, w]) => v * w)) / sum(T.map((q) => q[1]));
// the numbers: how likely a part gets one, and which
export const TIMES = [[2, 58], [3, 24], [5, 12], [10, 6]], ICED = { fish: 0.25 };
ICED.leaf = (BACK.birch * 53 / 23 - 2) / (mean(TIMES) - 1);
export const onAverage = (on) => 1 + (isLeaf(on) ? ICED.leaf : ICED.fish) * (mean(TIMES) - 1);
// the fish: [weight in bets, how often]; the lightest one's `how often` is worked out so that the mean is just right
const need = (on) => (BACK[on] * 53 / COUNT[on] - 1) / onAverage(on);
const table = (on, low, T) => { const m = need(on), w = sum(T.map(([v, q]) => q * (v - m))) / (m - low); if (!(w > 0)) throw new Error('the fish do not add up: ' + on); return [[low, w], ...T]; };
export const FISH = {
  small: table('small', 3, [[4, 20], [5, 18], [7, 14], [10, 10], [15, 5], [25, 2.6], [50, 0.9], [100, 0.35]]),
  middle: table('middle', 8, [[10, 24], [12, 18], [15, 12], [20, 8], [30, 6], [50, 3], [100, 0.9], [200, 0.3]]),
  huge: table('huge', 20, [[25, 26], [30, 16], [40, 9], [60, 5], [100, 2.2], [200, 0.7], [500, 0.2]]),
};
export const BIG = 20;                                                         // a middle fish from this weight on is too much for the excavator: the crane
export const pulls = (k, v) => (k === 'small' ? 'rod' : k === 'huge' ? 'copter' : v >= BIG ? 'crane' : 'digger');
const draw = (rng, T) => T[rng.weigh(T.map((q) => q[1]))][0];
export const iced = (rng) => { const L = []; PARTS.forEach((on, i) => { if (rng.next() < (isLeaf(on) ? ICED.leaf : ICED.fish)) L.push([i, draw(rng, TIMES)]); }); return L; };
export const fishOf = (rng, on) => draw(rng, FISH[on]);
export const pays = (n, prize, x) => n * (1 + prize * x);                      // prize: 1 on a leaf, the fish's weight on a fish
export const exact = (on) => COUNT[on] / 53 * (1 + (isLeaf(on) ? 1 : mean(FISH[on])) * onAverage(on));
export const often = (on) => { const S = sum(FISH[on].map((q) => q[1])); return FISH[on].map(([v, w]) => [v, S / w * 53 / COUNT[on]]); };   // one in how many rounds
export const crane = () => { const S = sum(FISH.middle.map((q) => q[1])); return sum(FISH.middle.filter((q) => q[0] >= BIG).map((q) => q[1])) / S; };

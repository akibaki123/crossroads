// PONOR, the abyss: A trap door, a shaft, and out of its bottom high over a land: an island in a sea, a burning crater in its middle, and round the crater something lies asleep that he takes for
// mountains until he comes out low over it. Plain data: places in the ride's metres (way.js), sizes in metres, times in seconds. Not a word here about how any of it looks.
import { straight } from '../way.js';
import { rise } from '../acts/rise.js';
import { storm } from '../acts/storm.js';
import { row } from '../acts/row.js';
import { deep } from '../acts/deep.js';
import { climb } from '../acts/climb.js';
export const SEA = -485;                                       // how far down the water is
const LOW = SEA + 86;                                           // how high he comes out
export const ponor = {
  name: 'ponor', look: 'dusk', drop: 0.1, lean: [1.15, 2.0],
  line: [...straight([0, 0, 0], [0, LOW + 78, 0], 22), [0, LOW + 56, -3], [0, LOW + 34, -13], [0, LOW + 16, -31], [0, LOW + 5, -56], [0, LOW, -86], [0, LOW - 3, -118], [0, LOW - 8, -150], [0, LOW - 14, -182], [0, LOW - 19, -214], [0, LOW - 22, -246], [0, LOW - 22, -290], [0, LOW - 20, -340]],
  speed: [[0, 6], [0.35, 30, 1], [2.7, 90], [4.65, 104], [5.85, 76], [7.45, 50]],
  tilt: [[4.95, 1], [6.35, 0.6]], bank: 0.1,
  arms: [[0.15, 0], [0.6, 1], [60, 1]], howl: [[0.3, 7.0], [12.9, 14.6], [15.5, 17]],   // (an act may say it itself)
  acts: [{ name: 'rise', make: (o) => rise({ ...o, S: ponor.things.find((q) => q.kind === 'sleeper'), sea: SEA }) }, { name: 'storm', make: () => storm() }, { name: 'row', make: () => row(), soft: 0.12 }, { name: 'deep', make: () => deep() }, { name: 'climb', make: () => climb({ crater: ponor.things.find((q) => q.kind === 'crater') }) }],
  hits: [[1.1, 'gold', 0.8, 1], [2.6, 'cyan'], [4.05, 'magenta'], [5.5, 'lime'], [7.1, 'violet', 0.8]],
  rails: [[5.6, 7.45]],                                      // when he is on rails (s of the fall); an act says it from its own start (`rails`, `chain`: pulled up a hill)
  loose: {
    slipper: { ahead: [[0, 0], [1.2, 0.6], [2.2, 1.0], [4.5, 1.2], [5.4, 8]], side: [[0, 0], [1.2, -0.1]], lift: [[0, 0], [2.2, 0.12]], spin: [0.55, 0.4, 0.3] },   // beside him all the way down
  },
  things: [
    { kind: 'sky', sun: [-0.5, 0.4, -0.77] },
    { kind: 'land', at: [0, SEA, -20], r: 330 },                                                          // the island
    { kind: 'crater', at: [0, SEA + 24, 0], r: 62, rim: 96, high: 40 },                                    // the fire in its middle, the ring of rock round it
    { kind: 'sleeper', at: [0, SEA + 16, -8], ring: 158, thick: 27, head: [0, SEA + 20, -292], size: 86, looks: 6.0 },   // it lies round the crater, its head toward him as he comes out; its eye opens at `looks`
    { kind: 'rock', at: [-34, -122, 26], r: 17 }, { kind: 'rock', at: [44, -180, -30], r: 24, tower: true }, { kind: 'rock', at: [-58, -256, -46], r: 30 }, { kind: 'rock', at: [38, -298, 52], r: 21 },   // land that floats
    { kind: 'flyer', at: [10, -158, -6], r: 40, turn: 0.42, start: 2.5, size: 15 }, { kind: 'flyer', at: [-20, -235, 14], r: 62, turn: -0.33, start: 0.4, size: 20 },
    { kind: 'clouds', from: -50, to: -370, n: 46, clear: 13, wide: 190 },
    { kind: 'track', from: LOW + 20, to: -246 },                                                                 // rails where the fall is caught, as far as her nose (`to`: z)
  ],
};

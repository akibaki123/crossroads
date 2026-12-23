// What stands in the hall. A new table (ping pong, billiards) is a folder of its own beside hokej/ and one line here; the room itself (index.js, build.js) doesn't change.
// A table says everything in its own frame, its middle at 0 0 (hokej/index.js is the example): { id, uses, solids, rounds, lights, state, rule, keep, build }. Here only where it stands and how it is turned (quarter turns).
// The free floor, each with room to walk round and swing: FLOOR below (only what is waiting for its turn stands there, the check keeps the rest off it).
import hokej from './hokej/index.js';
import { bilijar, pingpong, pikado, streljana } from './uskoro.js';
export const TABLES = [
  { ...hokej, at: [3.35, 2.6], turn: 0 },
  // delivered and not unpacked yet (uskoro.js; `soon`: whose floor below it stands on). The real one replaces its line, and its entry in FLOOR goes
  { ...bilijar, at: [5.2, -1.6] },
  { ...pingpong, at: [9.2, 0.4] },
  { ...pikado, at: [11.5, 4.45] },
  { ...streljana, at: [5.3, 5.2] },
];
export const FLOOR = {
  pingpong: { at: [9.2, 0.4], r: [7.25, -2.9, 11.15, 3.7], table: [1.525, 2.74] },   // along z: 1.9 m behind each end
  pikado: { at: [11.5, 4.45], r: [8.5, 3.7, 11.5, 5.2], wall: [3.7, 5.2] },               // a bare piece of the east wall and 3 m in front of it
  bilijar: { at: [5.2, -1.6], r: [3.15, -4.0, 7.25, 0.8], table: [1.42, 2.54] },         // along z, beside the way in: 1.35 m at its sides, 1.15 at its ends
};

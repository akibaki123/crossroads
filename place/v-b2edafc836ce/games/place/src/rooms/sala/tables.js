// What stands in the hall. A new table (ping pong, billiards) is a folder of its own beside hokej/ and one line here; the room itself (index.js, build.js) doesn't change.
// A table says everything in its own frame, its middle at 0 0 (hokej/index.js is the example): { id, uses, solids, rounds, lights, state, rule, keep, build }. Here only where it stands and how it is turned (quarter turns).
// The free floor, each with room to walk round and swing: FLOOR below (nothing is drawn there, the check keeps it empty).
import hokej from './hokej/index.js';
export const TABLES = [
  { ...hokej, at: [3.35, 2.6], turn: 0 },
];
export const FLOOR = {
  pingpong: { at: [9.2, 0.4], r: [7.25, -2.9, 11.15, 3.7], table: [1.525, 2.74] },   // along z: 1.9 m behind each end
  pikado: { at: [11.5, 4.45], r: [8.5, 3.7, 11.5, 5.2], wall: [3.7, 5.2] },               // a bare piece of the east wall and 3 m in front of it
  bilijar: { at: [3.4, -2.25], r: [0.8, -4.3, 6.0, -0.2], table: [2.54, 1.42] },         // along x: a cue's length round it
};

// What stands in the hall. A new table (ping pong) is a folder of its own beside hokej/ and one line here; the room itself (index.js, build.js) doesn't change.
// A table says everything in its own frame, its middle at 0 0 (hokej/index.js is the example): { id, uses, solids, rounds, lights, state, rule, keep, build }. Here only where it stands and how it is turned (quarter turns).
// Where each stands, and the floor kept free for what is to come: places.js.
import hokej from './hokej/index.js';
import bilijar from './bilijar/index.js';
import pikado from './pikado/index.js';
import { pingpong } from './uskoro.js';
import { HOKEJ, BILIJAR, PINGPONG, PIKADO } from './places.js';
export { FLOOR } from './places.js';
export const TABLES = [
  { ...hokej, ...HOKEJ },
  { ...bilijar, ...BILIJAR },
  { ...pikado, ...PIKADO },
  // delivered and not unpacked yet (uskoro.js; `soon`: whose floor in places.js FLOOR it stands on). The real one replaces its line, and its entry in FLOOR goes
  { ...pingpong, ...PINGPONG },
];

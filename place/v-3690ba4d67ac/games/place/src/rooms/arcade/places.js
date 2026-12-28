// WHERE EVERYTHING STANDS in the pinball room, one line a thing, the room's own metres (his plan of 27 Dec: plan/nova, turned half round: the row stands along z = -2.75, the hall is at +z, the PCs at +x).
// turn: which way its front looks (0 = +z). What isn't built yet is a dark dummy (dummies.js): nothing to press. A REAL MACHINE takes its line out of DUMMIES and stands at the same numbers; nothing else moves.
import { round } from '../../kit/uneven.js';
const PI = Math.PI;
export const FLOOR = 0x7a6896;   // the linoleum (wild.js: the very tiles that jump)
// the row, from the door's side on. MAMMOTH IN ITS MIDDLE, a tenth bigger than the rest (`k`), the one cold light among warm ones: the two that glow cold as well stand at the ends. He stands exactly straight before
// a flat piece of wall: the ground opens and the wall parts there, and the passage and what is behind it go with him (MID: kod.js, look.js, wild.js, vault.js and the door `tajna` count from it). He stays fourth here
export const MID = 1.32, PINS = [
  { id: 'high-tide', x: -2.26, z: -1.8, turn: 0.21 }, { id: 'overwound', x: -1.13, z: -1.95, turn: 0.08 }, { id: 'noon', x: 0, z: -1.98, turn: 0 }, { id: 'mammoth', x: MID, z: -1.965, turn: 0, k: 1.1 },
  { id: 'knock-on', x: 2.55, z: -1.43, turn: -0.36 }, { id: 'magnetar', x: 3.68, z: -0.88, turn: -0.52 }, { id: 'elsewhere', x: 4.74, z: -0.13, turn: -0.685 },
];
export const BOXER = { x: -3.34, z: -0.77, turn: 0.85 }, FRIDGE_STANDS = { x: -3.95, z: 2.68, turn: PI / 2 };
export const DUMMIES = {
  water: { x: 7.35, z: 7.83, turn: PI, w: 2.7, d: 1.0, h: 2.2 },
  basket: { x: 5.21, z: 7.08, turn: PI, w: 1.05, d: 2.6, h: 2.35 },
  whack: { x: 8.91, z: 5.48, turn: -PI / 2, w: 1.0, d: 0.95, h: 1.9 },
  ball: { x: 9.03, z: 4.0, turn: -PI / 2, w: 0.8, d: 0.7, h: 1.9 },
  shoot: { x: 2.06, z: 4.78, turn: PI / 2, w: 1.6, d: 1.15, h: 2.1 },
  clowns: { x: 0.71, z: 4.78, turn: -PI / 2, w: 1.5, d: 1.35, h: 2.1 },
  shoot2: { x: -2.8, z: 6.6, turn: PI, w: 1.6, d: 1.15, h: 2.1 },
  claw: { x: -0.14, z: 2.08, turn: PI / 4, w: 1.0, d: 1.0, h: 1.95 },
  light: { x: 3.46, z: 2.48, turn: PI, r: 0.55, h: 1.48 },
  loop: { x: -3.89, z: 4.13, turn: PI / 2, w: 1.2, d: 0.5, h: 1.75 },
};
// kept empty: whatever comes later. [x, z, how far round it]
export const FREE = [[8.36, 0.95, 0.5], [-2.04, 3.48, 0.6]];   // ([-0.94, 6.6] has the magic ball: src/atom/place.js WHERE)
// the roller shutter in the corner by the PCs: shut, more behind it later
export const SHUTTER = { a: [8.86, 0.43], b: [7.72, -0.39] };
// two loudspeakers high on the wall, playing what the big radio on the counter plays (his 28 Dec 18:53): by the shutter at the row's end, and over the magic ball. x, z: on the wall itself
export const SPEAKERS = [{ x: 7.08, z: -0.53, y: 2.0, turn: Math.atan2(-0.06, 0.5) }, { x: -0.84, z: 7.58, y: 2.0, turn: Math.atan2(-0.06, -0.42) }];
// the wall, round the room (kit/uneven.js). Straight where a door is: in (-x), hall (+z), next (+x); flat behind Mammoth
export const OUT = [
  [6.46, 0.45], [6.22, 0.19], [5.98, -0.07], [5.73, -0.31], [5.47, -0.55], [5.2, -0.77], [4.92, -0.99], [4.64, -1.2], [4.34, -1.38], [4.04, -1.57], [3.73, -1.74], [3.42, -1.89], [3.1, -2.04], [2.79, -2.22], [2.46, -2.42], [2.14, -2.6], [1.86, -2.75],
  [-0.95, -2.75], [-1.64, -2.69], [-2.07, -2.62], [-2.5, -2.53], [-2.92, -2.42], [-3.23, -2.27], [-3.49, -2.02], [-3.72, -1.71], [-3.92, -1.41], [-4.09, -1.11], [-4.2, -0.72], [-4.2, 3.72], [-4.24, 4.14], [-4.31, 4.56], [-4.35, 5.01], [-4.37, 5.44], [-4.32, 5.93], [-4.21, 6.34], [-4.05, 6.71], [-3.83, 7.03], [-3.57, 7.28], [-3.24, 7.46],
  [-2.86, 7.57], [-2.45, 7.64], [-2.04, 7.68], [-1.5, 7.67], [-1.05, 7.61], [-0.63, 7.55], [-0.19, 7.48], [0.2, 7.39], [0.62, 7.32], [1.02, 7.4], [1.34, 7.55], [1.64, 7.75], [1.92, 7.97], [2.17, 8.3], [2.4, 8.9], [6.6, 8.9], [7.35, 8.87], [7.76, 8.78], [8.15, 8.68], [8.51, 8.54], [8.83, 8.32], [9.07, 8.0], [9.21, 7.64], [9.31, 7.22], [9.38, 6.78], [9.4, 6.32],
  [9.4, 1.5], [9.3, 1.13], [9.1, 0.74], [8.86, 0.43], [7.72, -0.39], [7.33, -0.5], [6.83, -0.56], [6.6, -0.45], [6.53, 0.0],
];
export const AREA = Math.abs(round(OUT));

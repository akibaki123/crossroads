// WHERE EVERYTHING STANDS in the hall, one line a thing, the room's own metres (his plan of 27 Dec: plan/nova). 0 0 is the middle of the way in; he walks in toward +z, +x is on his left, -x on his right.
// turn: quarter turns. Move a thing here and nothing else moves; `check.mjs hall` and `check.mjs map` say whether it still fits.
import { walls } from '../../kit/uneven.js';
import { BENCH } from '../../ride/bench.js';
import { KLUB } from '../../map.js';
const PI = Math.PI, HP = PI / 2;
// the wall, round the room (kit/uneven.js). Straight where a door is: the way in (z = 0), the fair's (z = 8.08), the one for later (x = -4.65). Flat behind the benches and the darts
export const OUT = [
  [1.2, 0], [-1.45, 0], [-2.3, 0.05], [-3.15, 0.27], [-3.65, 0.7], [-4.05, 1.18], [-4.4, 1.85], ...(KLUB ? [[-4.65, 2.4]] : [[-4.57, 2.45], [-4.65, 2.9]]), [-4.65, 5.95], [-4.35, 6.2], [-3.96, 6.46], [-3.4, 7.0], [-2.8, 7.48], [-2.0, 7.82], [-1.15, 8.03], [-0.3, 8.08], [1.5, 8.08], [1.95, 8.0], [2.4, 7.6],
  [5.65, 7.6], [6.3, 7.1], [6.9, 6.4], [7.45, 5.9], [7.95, 5.65], [7.95, 3.35], [8.2, 3.2], [8.49, 3.1], [8.49, 1.1], [8.35, 0.7], [8.1, 0.3], [7.8, 0.03], [7.0, 0], [5.8, 0], [5.0, 0.12], [4.2, 0.27], [3.4, 0.4], [2.55, 0.45], [1.9, 0.3],
];
// `fair`, `later`: shut, nobody opens them yet. A room hangs on one by its line in map.js
export const DOORS = {
  in: { at: [0, 0], face: 'n', w: 1.7, h: 2.1, kind: 'door' },          // (its leaves: rooms/arcade/index.js `hall`)
  fair: { at: [0.6, 8.08], face: 's', w: 1.1, h: 2.1, kind: 'door', color: 0x4a3a2c, ...(KLUB ? { w: 0.8, h: 2.02, color: 0x3a6a72 } : {}) },       // (?klub: the toilets)
  later: { at: [-4.65, KLUB ? 3.1 : 3.6], face: 'w', w: 1.1, h: 2.1, kind: 'door', color: 0x4a3a2c, ...(KLUB ? { w: 0.85, h: 2.05, leaf: false, thick: true, shelf: { red: true, back: [4.0, 1.12], floor: [1.4, -2.4, 6.2, 2.745] } } : {}) },   // (?klub: the bookcase, the cosy room behind it)
};
// the tables (tables.js says what each is). wall: the flat wall behind it, from its middle (its boards hang there)
export const HOKEJ = { at: [4.45, 4.25], turn: 0, wall: 7.6 - 4.25 };
export const BILIJAR = { at: [0.35, 6.1], turn: 3, way: [[0, 0.3], [0.2, 1.6], [0, 3.6]] };   // way: how the cat gets to it from the door
export const PINGPONG = { at: KLUB ? [-3.43, 1.02] : [-2.55, 2.85], lean: KLUB ? 0.8 : 0.42 };   // (?klub: folded in the bend by the way in, out of the bookcase's way: one sees the bookcase from the door)
export const PIKADO = { at: [-4.65, 5.45], turn: 2 };   // (the flat wall behind it: z 4.9 to 5.95; whoever throws stands 2.4 m from it, those who wait up to 3.6: nothing else goes there)
// floor kept for what isn't there yet: nothing else is put on it (check.mjs hall). kuglana: where bowling may come
export const FLOOR = {
  pingpong: { at: [-2.55, 2.85], r: [-3.5, 0.8, -1.2, 4.9], table: [1.525, 2.74] },
  kuglana: { r: [1.2, 0.6, 6.8, 2.3] },
};
// the two benches one watches from: [the seat's middle, which way he looks]. The third is the ride
const B = BENCH.seat + 0.004;
export const BENCHES = { zapad: { at: [7.95 - B, 4.5], yaw: -HP }, jug: { at: [3.9, 7.6 - B], yaw: PI } };
// THE RIDE's bench, in the corner no lamp gets to (src/ride/). trap: the floor that opens; dead: the lamp that doesn't burn [x, z, which way it faces]; ladder, slipper: [x, z, turned]; dark: from nearly black (`least`) to the room's own light, metres from it
export const RIDE = {
  at: [8.49 - B, 2.1], yaw: -HP, trap: [7.19, 1.28, 8.49, 2.92], dead: [6.7, 0.004, 0], ladder: [7.28, 0.42, 0.35], slipper: [7.55, 2.55, -1.25], dark: { at: [8.49, 2.1], from: 0.9, to: 2.7, least: 0.06 },
};
// a high round table with two stools in the right half, to stand at and watch both tables (off the floors kept above); the chalkboard on the far wall by the billiards: [x, z, which way it faces]
export const HIGH = { at: [-0.68, 3.35], r: 0.3, stools: [[-0.68, 2.8], [-0.68, 3.92]] };
export const LISTA = { at: [-0.8, 8.015], yaw: PI, stand: [-0.8, 7.6] };
export const LADDER = [RIDE.ladder[0] - 0.34, 0, RIDE.ladder[0] + 0.34, 0.8];
export const RADIATOR = { x: 6.0, z: 0 };
// the nearest spot on the wall, and the way into the room from there: [x, z, yaw]
const W = walls(OUT, DOORS);
export function onWall(x, z, off = 0.004) {
  let best = null, bd = 1e9; for (const w of W) { if (w.door) continue; const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], t = Math.max(0, Math.min(1, ((x - w.a[0]) * dx + (z - w.a[1]) * dz) / (dx * dx + dz * dz))), px = w.a[0] + dx * t, pz = w.a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = [px + w.n[0] * off, pz + w.n[1] * off, Math.atan2(w.n[0], w.n[1])]; } } return best;
}
// the lamps on the walls
export const SCONCES = [[-2.4, 0.1], [1.75, 0.3], [4.2, 0.27], KLUB ? [-4.45, 1.98] : [-4.5, 2.2], [-4.2, 6.3], [-3.1, 7.25], [1.85, 8.0], [6.3, 7.1], [7.4, 5.95]].map(([x, z]) => onWall(x, z));
// ?klub: loudspeakers high on the wall, the big radio's as in the pinball room (his 31 Dec 21:28: "same connection like the other room has"): [on the wall, which way it looks]
export const ZVUCNICI = KLUB ? [[-3.65, 6.78], [5.2, 0.1]].map(([x, z]) => { const [X, Z, turn] = onWall(x, z, 0); return { x: X, z: Z, y: 2.0, turn }; }) : [];
// ?klub: the low shelf beside the bookcase, on the side of the darts (polica.js; his 31 Dec 21:52: "add another smaller wooden piece mb a much emptier bookshelf next to it so this one doesnt feel so alone"): from z to z along the wall, how deep, how high; its lamp
export const POLICA = KLUB ? { z: [3.66, 4.42], x: -4.65, d: 0.27, h: 1.08, lamp: [-4.5, 1.45, 3.84] } : null;

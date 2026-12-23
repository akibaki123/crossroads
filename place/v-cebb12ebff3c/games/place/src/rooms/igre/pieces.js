// THE COSY ROOM IN NUMBERS: a nest under a vault of ribs, going down in soft terraces towards a wall that is a window to somewhere else (screen.js). At the bottom, in a hollow, the board table;
// round it, at different heights, places to lie: a deep sofa, a high one under the low ceiling at the back, a berth in the wall of books, a round cushion by the glass; a fire under a hood.
// Metres of the room itself: x to the right as one looks at the screen from the way in is -x... simply: the screen is at -z, the way in at +z on the right (+x). y 0 is the floor one comes in on.
import { TABLE, SEATS } from './table/seats.js';
export const HALF = 3.6, FRONT = -3.8, BACK = 3.8, ARCH = 1.98;      // the walls: left and right, the screen's, the way in's; where the vault ends and the low ceiling of the back begins
export const DOWN = { door: -0.54, in: 0, step: -0.18, ring: -0.36, hollow: -0.7 };  // the floors, one lower than the other
export const PIT = 1.0, RIM = 0.12, NEST = [0, -1.28];                    // half the hollow, the row of cushions round it, its middle: one walks a whole circle round it, two bodies wide between all that stands (his 23 Dec 12:29; check.mjs "igre round")
export const DOOR = { x: 3.17, w: 0.85, h: 2.05 }, UP = [2.745, 2.86, HALF, BACK];   // the way in: at the very corner, three steps up from it
// the vault: how high it is over a spot
export const top = (z) => 2.78 + (2.24 - 2.78) * Math.min(1, Math.max(0, (z + 0.6) / 2.6)) ** 1.5;
export const vault = (x, z) => { const t = top(z), q = Math.min(1, Math.abs(x) / HALF); return 0.62 + (t - 0.62) * (1 - q ** 2.7) ** (1 / 2.7); };
// the screen's line across the room, bent round it: z at x
export const glass = (x) => -3.72 + 1.02 * (x / HALF) ** 2;
export const FIRE = { x: -2.5, z: -0.62, r: 0.42, y: DOWN.ring };           // the round hearth, its hood hanging over it
export const SOFA = { x0: -2.5, x1: 0.95, z0: 0.82, z1: 2.16, y: DOWN.ring, seat: 0.4 };   // deep: one lies on it with one's feet to the glass
export const HIGH = { x0: -3.52, x1: -1.02, z0: 2.6, z1: 3.76, y: 0.5, seat: 0.3 };         // the high one at the back, on its own floor
export const BERTH = { x0: 2.62, x1: 3.58, z0: -1.62, z1: 0.72, y: 0.12, top: 1.3 };         // the berth in the books: its bed's height, its own ceiling
export const ROUND = { x: 2.66, z: -2.42, r: 0.6, y: DOWN.ring };                          // the round cushion by the glass
export const PIPE = { x: 1.8, z: -3.29 };                                              // the nargila, by the glass in reach of the round cushion
export const GAMES = { x: 0.62, w: 1.36, h: 1.92, d: 0.34, box: [0.98, 1.13] };                                // the shelf of board games, on the back wall
// THE TABLES. One line each: where its middle stands, how it is turned (any angle), the floor its people sit on, which game lies on it (index.js BOARDS), what it looks like (build.js). regulars: its
// bots sit there also when nobody plays. tuck: its cushions are pushed under it, this far from its middle, till somebody sits on them. ups: where one gets up to, for a seat with no room behind it. box: it is bare until somebody
// brings its game from the shelf. A second one needs nothing else: its state, its seats and its people are its own
const T0 = /[?&]toranj/.test((globalThis.location && location.search) || '');   // (?toranj: the tower stands on the table in the hollow, for a try)
export const TABLES = [
  { id: 'a', game: T0 ? 'toranj' : 'bezi', at: NEST, turn: 0, floor: DOWN.hollow, kind: 'hollow', regulars: !T0, out: 1.42 },
  { id: 'b', game: 'bezi', at: [-2.72, -2.28], turn: Math.PI / 4, floor: DOWN.ring, kind: 'low', regulars: false, box: true, out: 1.2, tuck: 0.38, ups: { 0: [-1.7, -1.5], 1: [-2.86, -1.4], 2: [-1.95, -3.12], 3: [-1.72, -2.98] } },
];
const [cx, cz] = NEST, P = PIT, tidy = (v) => Math.round(v * 1e5) / 1e5;
export const floors = [
  { r: [cx - P, cz - P, cx + P, cz + P], y: DOWN.hollow, top: 2.8 },
  { r: [-HALF, FRONT, HALF, cz - P], y: DOWN.ring, top: 2.8 }, { r: [-HALF, cz - P, cx - P, cz + P], y: DOWN.ring, top: 2.8 }, { r: [cx + P, cz - P, HALF, cz + P], y: DOWN.ring, top: 2.8 }, { r: [-HALF, cz + P, HALF, 1.2], y: DOWN.ring, top: 2.8 },
  { r: [-HALF, 1.2, HALF, 1.9], y: DOWN.step, top: 2.6 }, { r: [-HALF, 1.9, HALF, UP[1]], y: DOWN.in, top: 2.3 }, { r: [-HALF, UP[1], UP[0], BACK], y: DOWN.in, top: 2.3 },
  { r: UP, y: DOWN.in, y1: DOWN.door, along: 'z', steps: 3, top: 2.3 },
];
export const solids = [
  [cx - P - RIM, cz - P - RIM, cx - P, cz + P + RIM, DOWN.ring + 0.24, DOWN.hollow], [cx + P, cz - P - RIM, cx + P + RIM, cz + P + RIM, DOWN.ring + 0.24, DOWN.hollow], [cx - P, cz - P - RIM, cx + P, cz - P, DOWN.ring + 0.24, DOWN.hollow], [cx - P, cz + P, cx + P, cz + P + RIM, DOWN.ring + 0.24, DOWN.hollow],
  [cx - TABLE.half, cz - TABLE.half, cx + TABLE.half, cz + TABLE.half, DOWN.hollow + TABLE.top - 0.008, DOWN.hollow + TABLE.top - 0.05],
  [SOFA.x0, SOFA.z0, SOFA.x1, SOFA.z1, SOFA.y + SOFA.seat, SOFA.y],
  [HIGH.x0 - 0.08, HIGH.z0 - 0.1, HIGH.x1, BACK, HIGH.y + HIGH.seat, 0],
  [BERTH.x0, BERTH.z0, HALF, BERTH.z1, BERTH.y, DOWN.ring], [3.26, BERTH.z1, HALF, 1.9, 1.7, DOWN.ring], [UP[0] - 0.06, UP[1], UP[0], BACK, 0.9, DOWN.door], [3.26, -2.72, HALF, BERTH.z0, 1.7, DOWN.ring],                 // the berth, the books either side of it
  [-HALF, FRONT, HALF, -3.7, 2.7, -0.4], [-HALF, -3.7, -2.7, -3.25, 2.4, -0.4], [2.7, -3.7, HALF, -3.25, 2.4, -0.4], [-HALF, -3.25, -3.3, -2.92, 2, -0.4], [3.3, -3.25, HALF, -2.92, 2, -0.4],   // behind the glass (what holds one back from it: bends)
  [-HALF, -1.3, -3.12, 1.4, DOWN.ring + 0.4, DOWN.ring],                                                                                                               // the low bench along the left wall
  [GAMES.x - GAMES.w / 2, BACK - GAMES.d, GAMES.x + GAMES.w / 2, BACK, GAMES.h],
  [-HALF, 1.5, -2.84, ARCH + 0.06, 2.3, 2.2], [2.9, 1.7, HALF, ARCH + 0.06, 2.3, 2.2],                                                                                             // where the vault comes down too low for a tall one's head
];
// THE GLASS AND THE VAULT'S SIDES as what holds one back: [x, z, which way is in (nx nz), how much further off than a wall one stays, how near his eyes may come]: 24 straight pieces along the bend, so one slides along it
export const bends = []; { const N = 24, S = 1.02; for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * HALF, d = 2 * S * x / HALF ** 2, l = Math.hypot(d, 1); bends.push([x, glass(x), -d / l, 1 / l, 0.14, 0.22]); } bends.push([-HALF, 0, 1, 0, 0, 0.24], [HALF, 0, -1, 0, 0, 0.24]); }
export const rounds = [[FIRE.x, FIRE.z, FIRE.r, DOWN.ring + 0.36], [ROUND.x, ROUND.z, ROUND.r - 0.04, DOWN.ring + 0.34], [PIPE.x, PIPE.z, 0.15, DOWN.ring + 0.62], [2.98, 1.56, 0.2, 0.7], [TABLES[1].at[0], TABLES[1].at[1], 0.62, DOWN.ring + 0.38]];   // the hearth, the round cushion, the nargila, the guitar, the second table with its cushions
// a spot of a table in the room's metres, and back: [x, y over its top, z]
export const at = (T, x, z) => { const c = Math.cos(T.turn), n = Math.sin(T.turn); return [tidy(T.at[0] + x * c + z * n), tidy(T.at[1] - x * n + z * c)]; };
export const from = (T, x, y, z) => { const c = Math.cos(T.turn), n = Math.sin(T.turn), dx = x - T.at[0], dz = z - T.at[1]; return [dx * c - dz * n, y - T.floor - TABLE.top, dx * n + dz * c]; };
// A TABLE AS A PLACE in the house (table/seats.js spot), so it never asks where it is. r: the room
export const frameOf = (r, T) => { const c = Math.cos(r.yaw), n = Math.sin(r.yaw); return { x: r.x + T.at[0] * c + T.at[1] * n, y: r.y + T.floor - TABLE.pit, z: r.z - T.at[0] * n + T.at[1] * c, yaw: r.yaw + T.turn }; };
export const looksOf = (T) => [from(T, 0, 1.1, -3.7), from(T, FIRE.x, -0.05, FIRE.z)];   // what else its people look at: the screen, the fire
void SEATS;
// what shines, but for the screen: [x y z] of the room
export const lamps = [
  { at: [cx, DOWN.hollow + 1.5, cz], color: 0xffb870, power: 1.6, down: -0.05, soft: 0.1, size: 0.09, pulse: 1, free: 1, far: 5 },
  { at: [FIRE.x, DOWN.ring + 0.52, FIRE.z], color: 0xff8438, power: 2.3, soft: 0.2, size: 0.16, pulse: 2, free: 1, far: 4.6 },
  { at: [3.1, 1.02, -0.5], color: 0xffa04c, power: 0.7, soft: 0.05, size: 0.06, pulse: 3, free: 1, far: 3 },            // in the berth
  { at: [3.0, 1.45, 1.3], color: 0xffac5c, power: 0.7, soft: 0.08, size: 0.05, free: 1, far: 2.4 },                    // over the books
  { at: [3.0, 1.45, -2.1], color: 0xffac5c, power: 0.5, soft: 0.08, size: 0.05, free: 1, far: 2.6 },
  { at: [-2.95, 1.62, 3.3], color: 0xffa858, power: 0.7, soft: 0.06, size: 0.06, free: 1, far: 2.8 },                    // by the high sofa
  { at: [TABLES[1].at[0], 0.92, TABLES[1].at[1]], color: 0xffb060, power: 0.55, down: -0.2, soft: 0.08, size: 0.07, pulse: 6, free: 1, far: 2.6 },   // the lantern over the second table
  { at: [3.1, 1.75, 3.35], color: 0xffb060, power: 0.7, soft: 0.06, size: 0.05, free: 1, far: 3 },                         // on the steps one comes up
  { at: [GAMES.x, 2.02, 3.1], color: 0xffb468, power: 0.7, down: 0.1, soft: 0.06, size: 0.05, free: 1, far: 3.0 },                   // over the shelf of games
  // the screen, as people and polished things have it (what it throws on the room is mesh.js's `scr`)
  { at: [-1.7, 1.1, -3.0], color: 0xffffff, power: 1.7, size: 0.9, people: 1, side: 0, far: 9 }, { at: [1.7, 1.1, -3.0], color: 0xffffff, power: 1.7, size: 0.9, people: 1, side: 1, far: 9 },
];
// how much of the screen's light gets to a spot of the room looking along n: the front third has the picture's colour, behind it the boards are brown under the lamps
const S = []; for (const [x, w] of [[-2.7, 0.8], [-0.9, 1.1], [0.9, 1.1], [2.7, 0.8]]) for (const y of [0.35, 1.7]) S.push([x, y, glass(x) + 0.05, w * 0.5]);
export const screened = (x, y, z, nx, ny, nz) => { const q = Math.min(1, Math.max(0, (z - glass(Math.max(-3.5, Math.min(3.5, x))) - 0.7) / 2.3)), far = 1 - q * q * (3 - 2 * q) * 0.97; let k = 0; for (const [a, b, c, w] of S) { const dx = a - x, dy = b - y, dz = c - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-4, l = (dx * nx + dy * ny + dz * nz) / d; if (l > -0.15) k += w * (l + 0.15) / 1.15 / (0.5 + d2) * Math.min(1, Math.max(0.15, -dz / d + 0.25)); } return k * 4.6 * far; };

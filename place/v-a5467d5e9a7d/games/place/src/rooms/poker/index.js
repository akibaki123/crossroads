// THE CLUB'S POKER, a rough one to try with friends (?poker in the address: the room hangs on no door yet, one wakes in it). Two tables: a knockout and an open one; the bouncer waits in the corridor.
//   club.js who decides (one page, the keeper's) · seat.js what one does at the table (mouse, keys, the watch) · build.js the room and its people · scene.js the bouncer and whoever he drags out · panel.js the words on the glass
// The cards, chips and dealer are the casino town's own (bay/games/poker). A cheat: watch/cheat.js, watch/seated.js, for any game.
import { SEATS, start, rule, seatOf } from './club.js';
import { TOP, SEATH, chairOf, usesOf } from './lay.js';
export { TOP, SEATH };
// the tables' middles in the room's metres; where the bouncer stands (in the corridor); where the one he throws out lands. What each word of a lay means: lay.js
export const TABLES = [[-3.05, -0.35], [3.05, -0.35]], POST = [1.55, 4.35, -Math.PI / 2], DROP = [-1.9, 4.45];
export const LAY = {
  room: 'poker', state: (S) => S, tables: TABLES.map((at) => ({ at, ry: 0 })), post: POST, drop: DROP, beyond: [DROP[0] - 0.9, DROP[1] + 0.1], home: [[DROP[0] - 0.55, 3.5], [0.5, 3.5]], most: [3, 4.6],
  behind: (c, d) => [Math.max(-5.75, Math.min(5.75, c.x - Math.sin(c.yaw) * d)), Math.max(-2.25, c.z - Math.cos(c.yaw) * d)], way: (b, s, [bx]) => [[bx, 2.0], [0, 2.0], [0, 3.8]],
};
export const chairAt = (b, s) => chairOf(LAY, b, s);
const rounds = [], solids = [];
for (const b of [0, 1]) {
  for (const s of SEATS) { const c = chairAt(b, s); rounds.push([c.x, c.z, 0.24, 1.05]); }
  const [x, z] = TABLES[b]; solids.push([x - 0.95, z - 0.72, x + 0.95, z + 0.72, TOP + 0.05], [x - 1.42, z - 0.42, x + 1.42, z + 0.42, TOP + 0.05], [x - 0.35, z - 1.35, x + 0.35, z - 0.7, 1.7]);
}
export default {
  shape: {
    height: 2.9,
    floor: [{ r: [-6.1, -2.6, 6.1, 2.6] }, { r: [-0.62, 2.6, 0.62, 3.0], top: 2.15 }, { r: [-3.2, 3.0, 3.2, 5.4], top: 2.6 }],
    doors: { in: { at: [-3.2, 4.3], face: 'w', w: 1, h: 2.05, kind: 'door', color: 0x3a1420 } },
    solids, rounds,
  },
  uses: usesOf(LAY), tint: 0x4a1a2a, start: { at: [0, 2.0], yaw: Math.PI },
  ambient: { lo: [0.42, 0.27, 0.28], hi: [0.42, 0.27, 0.3] },
  lights: [...TABLES.map(([x, z]) => ({ at: [x, 2.35, z], color: 0xffd09a, power: 3.2, down: 0.4, soft: 0.2, size: 0.1 })), { at: [0, 2.6, 1.6], color: 0xff4a6a, power: 1.2, soft: 0.2, size: 0.12 }, { at: [-1.2, 2.4, 4.2], color: 0xffb070, power: 1.5, soft: 0.2, size: 0.1 }, { at: [2.4, 2.4, 4.4], color: 0xff5a7a, power: 0.4, soft: 0.2, size: 0.1 }],
  state: start, rule, seatOf, poker: LAY, build: () => import('./build.js'), brain: () => import('./brain.js'), 
};

// THE COSY ROOM: a nest under a vault of ribs, going down in soft terraces towards a wall that is a window to somewhere else (screen.js). In the hollow at the bottom four sit round one low table, four more round another by the glass (TABLES in pieces.js: a line each);
// round it places to lie (lie.js), a fire under a hood, a wall of books, a shelf of board games. Which game lies on the table: BOARD below (boards/<name>/). The table, the hands and the
// cheating: table/. Every number of the room: pieces.js. A new board: README "Add a board game".
import BOARD from './boards/bezi/index.js';
import TOWER, { R as TOWER_RULE } from './boards/toranj/index.js';
import { tableRule } from './table/rule.js';
import { SEATS, TABLE } from './table/seats.js';
import { PIT, DOWN, GAMES, SOFA, DOOR, BACK, TABLES, at, floors, solids, rounds, bends, lamps } from './pieces.js';
import { start as wallStart, rule as wallRule } from './wall/rule.js';   // (the glass: what it shows, the remote, YouTube)
import { LIES } from './lie.js';
export { PIT };
// the boards there are, by name, each with its rule
export const BOARDS = { bezi: { G: BOARD, R: tableRule(BOARD) }, toranj: { G: TOWER, R: TOWER_RULE } };
const ofTable = (use) => (use.length === 2 ? TABLES.find((T) => T.id === use[0]) : null);
const PI = Math.PI;
// WHERE THE RIDE'S PEOPLE WAKE: side by side on the left of the deep sofa, under the blanket that always lies there, the screen before them. [x, z] of each in the room's own metres, y the floor the
// sofa stands on, where they look, how high the seat is. Nobody can lie down there: the places for that are the others (lie.js)
export const WAKE = { room: 'igre', y: SOFA.y, spots: [[-2.05, 1.66], [-1.4, 1.66], [-0.75, 1.66]], yaw: PI, wall: 0.36, h: SOFA.seat };
const uses = {};
for (const T of TABLES) for (const q of SEATS) { const p = at(T, q.x, q.z), G = BOARDS[T.game].G; uses[T.id + q.s] = { kind: 'play', free: true, act: 'sit', title: G.title, board: T.id, seat: q.s, at: [p[0], T.floor + 0.75, p[1]], stand: [p[0], p[1], T.floor], yaw: q.yaw + T.turn, size: 0.44, reach: 2.0, back: T.out - TABLE.hips, ...(T.ups && T.ups[q.s] ? { up: T.ups[q.s] } : {}), how: 'b_hand', nod: -0.3, ...(T.box ? { when: (s) => !!s.laid } : {}), view: { y: 0.975, out: TABLE.hips - 0.6, pitch: -0.27, fov: 62 } }; }
for (const n in LIES) uses[n] = LIES[n];
// the box of the game that is there: taken from the shelf it lies on the other table; taken again, when nobody sits there, it is back
uses.box = { kind: 'play', tap: true, act: 'box', at: [GAMES.box[0], GAMES.box[1], BACK - 0.2], stand: [GAMES.box[0], BACK - 1.0], yaw: 0, size: 0.22, reach: 2.0 };
uses.remote = { kind: 'play', tap: true, act: 'remote', at: [0.87, 0.29, 1.04], stand: [1.0, 0.45, DOWN.ring], yaw: 0, size: 0.2, reach: 2.2 };   // on the deep sofa's arm, always (his 23 Dec 14:53: one place and that's it); Q is the same from anywhere in the room, and nothing says so but the panel
export default {
  shape: { height: 2.3, floor: floors, doors: { in: { at: [DOOR.x, BACK], face: 's', w: DOOR.w, h: DOOR.h, kind: 'door', leaf: false, spill: true, thick: true, y: DOWN.door } }, solids, rounds, bends },
  uses, tint: 0x5a3a22,
  ambient: { lo: [0.07, 0.056, 0.06], hi: [0.075, 0.062, 0.07] },
  lights: lamps,
  state: () => ({ ...Object.fromEntries(TABLES.map((T) => [T.id, BOARDS[T.game].R.start()])), wall: wallStart(), laid: 0 }),
  rule(s, use, m, who, t) { if (use === 'remote') return wallRule(s.wall, m, who, t); if (use === 'box') { if (m && m.k === 'tap') for (const T of TABLES) if (T.box) { if (!s.laid) { s.laid = 1; s[T.id] = BOARDS[T.game].R.start(); } else if (!s[T.id].seat.some(Boolean)) s.laid = 0; } return; } const T = ofTable(use); if (T && (!T.box || s.laid)) BOARDS[T.game].R.rule(s[T.id], use, m, who, t); },   // wall: what the glass shows (wall/rule.js); laid: is there a game on the other table
  build: () => import('./build.js'),
};

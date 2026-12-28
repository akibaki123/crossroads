// THE COSY ROOM: a nest under a vault of ribs, going down in soft terraces towards a wall that is a window to somewhere else (screen.js). In the hollow at the bottom four sit round one low table, four more round another by the glass (TABLES in pieces.js: a line each);
// round it places to lie (lie.js), a fire under a hood, a wall of books, a shelf of board games. Which game lies on a table: whichever box somebody put there (boxes.js; boards/<name>/). The table, the hands and the
// cheating: table/. Every number of the room: pieces.js. A new board: README "Add a board game".
import BOARD from './boards/bezi/index.js';
import * as tower from './boards/toranj/rule.js';
import { tableRule } from './table/rule.js';
import * as chess from './boards/sah/table.js';
import * as boxes from './boxes.js';
import * as war from './boards/vojvoda/place.js';   // (VOJVODA: played on a page of its own)
import { SEATS, TABLE } from './table/seats.js';
import { PIT, DOWN, SOFA, DOOR, BACK, TABLES, at, floors, solids, rounds, bends, lamps } from './pieces.js';
import { start as wallStart, rule as wallRule } from './wall/rule.js';   // (the glass: what it shows, people's own screens)
import { LIES } from './lie.js';
import { uses as prica } from './knjiga/place.js';   // (the little picture book, knjiga/)
import * as ball from './kugla/place.js';   // (the magic ball, kugla/)
export { PIT };
// THE GAMES THERE ARE, by name (a box on the shelf brings one, boxes.js): title; seats(T): which of table T's four it uses; start(t, n, T, seat): its table, laid by who comes to that seat; rule(S, seat, m, who, t); how it is drawn and played: build.js PLAYED
const old = tableRule(BOARD);
export const BOARDS = { bezi: { G: BOARD, R: old } }, withSeat = (R) => (S, seat, m, who, t) => R.rule(S, '', { ...m, ...(m && (m.k === 'sit' || m.k === 'gone') ? { s: seat } : {}) }, who, t);
export const GAMES_ON = {
  sah: { title: 'ŠAH', seats: (T) => T.pair, start: (t, n, T, seat) => chess.start(t, n, T.pair, seat), rule: chess.rule },
  bezi: { title: BOARD.title, seats: () => [0, 1, 2, 3], start: () => old.start(), rule: withSeat(old) },
  vojvoda: { title: 'VOJVODA', seats: () => [], start: () => ({ g: 'vojvoda', seat: [] }), rule() {} },
  toranj: { title: 'TORANJ', seats: () => [0, 1, 2, 3], start: (t, n) => tower.start(t, n), rule: tower.rule },
};
// what somebody in this room carries (main.js asks: he takes it nowhere else)
export const carry = { of: (s, id) => boxes.carried(s, id), use: (b) => boxes.BOXES[b].use, held: (s) => Object.keys(s.box).filter((b) => s.box[b] && !TABLES.some((T) => T.id === s.box[b])).map((b) => [b, s.box[b]]) };
const ofTable = (use) => (use.length === 2 ? TABLES.find((T) => T.id === use[0]) : null);
const PI = Math.PI;
// WHERE THE RIDE'S PEOPLE WAKE: side by side on the left of the deep sofa, under the blanket that always lies there, the screen before them. [x, z] of each in the room's own metres, y the floor the
// sofa stands on, where they look, how high the seat is. Nobody can lie down there: the places for that are the others (lie.js)
export const WAKE = { room: 'igre', y: SOFA.y, spots: [[-2.05, 1.66], [-1.4, 1.66], [-0.75, 1.66]], yaw: PI, wall: 0.36, h: SOFA.seat };
const uses = {};
// a seat is there while a game lies on its table that uses it
const free = (T, q) => (s) => { const g = boxes.gameOn(s, T.id); return !!g && GAMES_ON[g].seats(T).includes(q); }, busy = (s, T) => !!(s[T.id] && s[T.id].seat.some(Boolean));
for (const T of TABLES) for (const q of SEATS) { const p = at(T, q.x, q.z); uses[T.id + q.s] = { kind: 'play', free: true, act: 'sit', board: T.id, seat: q.s, at: [p[0], T.floor + 0.75, p[1]], stand: [p[0], p[1], T.floor], yaw: q.yaw + T.turn, size: 0.5, reach: 2.2, back: T.out - TABLE.hips, ...(T.ups && T.ups[q.s] ? { up: T.ups[q.s] } : {}), how: '', nod: -0.3, when: free(T, q.s), view: { y: 0.975, out: TABLE.hips - 0.6, pitch: -0.4, fov: 64 } }; }
// the table itself (his 23 Dec 14:43: "you click on it and poof, the game is now on the table, and when you sit down you start playing"): a click puts down what he carries, he stays on his feet; with empty hands it packs a
// game nobody plays: its box is in his hands again
for (const T of TABLES) uses['table_' + T.id] = { kind: 'play', tap: true, act: 'lay', onto: T.id, at: [T.at[0], T.floor + TABLE.top + 0.03, T.at[1]], stand: [T.at[0], T.at[1] + (T.kind === 'low' ? 0.9 : 0), T.floor], yaw: PI, size: 0.24, reach: 2.5, back: T.kind === 'low' ? 0 : 1.42, when: (s, now, L, all, id) => !busy(s, T) && (!!boxes.carried(s, id) || !!s[T.id]) };
for (const n in LIES) uses[n] = LIES[n];
uses.kugla = ball.use; Object.assign(uses, war.uses, prica);
// the boxes on the shelf that have a game in them: one press takes it, one puts it back. The others don't answer
for (const [n, b] of Object.entries(boxes.BOXES)) if (!uses[b.use]) { const [x, y, d] = b.shelf; void n; uses[b.use] = { kind: 'play', tap: true, act: 'box', box: true, title: GAMES_ON[b.game].title, at: [x, y + 0.14, BACK - d], stand: [x, BACK - 0.95], yaw: 0, size: 0.2, reach: 2.1, when: (s, now, L, all, id) => { const c = boxes.carried(s, id); return c ? boxes.BOXES[c].use === b.use : !!boxes.home(s, b.use); } }; }
export default {
  shape: { height: 2.3, floor: floors, doors: { in: { at: [DOOR.x, BACK], face: 's', w: DOOR.w, h: DOOR.h, kind: 'door', leaf: false, spill: true, thick: true, y: DOWN.door } }, solids, rounds: [...rounds, ball.round], bends },
  uses, tint: 0x5a3a22,
  ambient: { lo: [0.07, 0.056, 0.06], hi: [0.075, 0.062, 0.07] },
  lights: [...lamps, ball.lamp],
  carry,
  state: () => { const s = { ...Object.fromEntries(TABLES.map((T) => [T.id, null])), box: boxes.start(), laid: 0, wall: wallStart() }; if (boxes.TRY) { s.box[boxes.TRY] = 'a'; s.a = GAMES_ON[boxes.BOXES[boxes.TRY].game].start(0, 0, TABLES[0]); } return s; },   // a, b: the game on each table, or null; box: where every box is; laid: how many have been laid out; wall: what the glass shows (wall/rule.js)
  rule(s, use, m, who, t) { if (use === 'wall') return wallRule(s.wall, m, who, t); if (boxes.rule(s, use, m, who, t, GAMES_ON)) return; const T = ofTable(use), g = T && s[T.id] && boxes.gameOn(s, T.id); if (g) GAMES_ON[g].rule(s[T.id], +use[1], m, who, t); },
  build: () => import('./build.js'),
};

// VOJVODA IN THE HOUSE, plain numbers: its box goes only on the sunken table; while it lies there six places are round it, the four cushions and two more in the hollow's corners, and whoever sits down on one is taken into the
// game's own page (games/vojvoda, its src/seat-play.js) by the door, as at the hockey table. The room itself keeps nothing of the war: the page of whoever sat first runs it.
import { TABLES, at } from '../../pieces.js';
import { TABLE, SEATS } from '../../table/seats.js';
export const GAME = 'vojvoda', KEY = 'igre/rat', T = TABLES.find((q) => q.id === 'a');
const PI = Math.PI, CORNER = 0.735, GET = 1.42;      // from the middle to the hips, each way; how far off he gets up
// k: the place (the four cushions 0..3 as everywhere, 4 and 5 the corners); x z of the table; yaw: to its middle; up: where he stands up to, beyond the hollow's rim
export const PLACES = [...SEATS.map((q) => ({ k: q.s, x: q.x, z: q.z, yaw: q.yaw, up: [Math.sin(q.a) * GET, Math.cos(q.a) * GET] })), ...[1, -1].map((s, i) => ({ k: 4 + i, x: s * CORNER, z: s * CORNER, yaw: Math.atan2(-s, -s), up: [s * 1.36, s * 1.36], corner: true }))];
export const on = (s) => !!s && s.box[GAME] === T.id;
const CAST = ['deda', 'sef', 'kum', 'gaga', 'baja', 'profa'];
export const uses = Object.fromEntries(PLACES.map((p) => { const a = at(T, p.x, p.z); return ['rat' + p.k, { kind: 'machine', game: GAME, table: 'rat', seat: p.k, title: 'VOJVODA', at: [a[0], T.floor + 0.6, a[1]], stand: [a[0], a[1], T.floor], yaw: p.yaw + T.turn, size: 0.42, reach: 2.2, up: at(T, ...p.up), nod: -0.5, bot: CAST[p.k], when: on, view: { y: 1.02, out: 0.3, pitch: -0.95, fov: 58 } }]; }));
void PI; void TABLE;

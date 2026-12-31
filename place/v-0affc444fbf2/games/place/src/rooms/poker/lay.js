// WHERE THE CLUB'S POKER STANDS (pure). The same two tables stand in two rooms: the rough one they were tried in (?poker, index.js) and the club itself (?klub, rooms/klub). A lay says how, in the room's own metres:
// { room, state(what the room keeps) -> the poker's part of it, tables: [{ at: [x, z], ry }], post: [x, z, yaw] the bouncer's place, drop: [x, z] where who is thrown out lands, lie: how he lies there,
//   way(b): from behind a table's chairs to the drop, spots [x, z], shut(kit) -> is what is in the way open for whoever is dragged }. Table 0 is the knockout (chairs a1..a6), 1 the open one (b1..b6).
import { at, yawOf, CZ, TOP, SEATH, CHAIR } from '../../bay/games/poker/seats.js';
import { SEATS } from './club.js';
export { TOP, SEATH };
const on = (T, x, z) => { const c = Math.cos(T.ry || 0), s = Math.sin(T.ry || 0); return [T.at[0] + x * c + z * s, T.at[1] - x * s + z * c]; };
export const chairOf = (L, b, s) => { const T = L.tables[b], [x, z] = at(s, -CHAIR), q = on(T, x, z - CZ); return { x: q[0], z: q[1], yaw: yawOf(s) + Math.PI + (T.ry || 0) }; };
export const NAMES = ['POKER: KNOCKOUT', 'POKER: OPEN TABLE'];
export function usesOf(L) { const U = {}; for (const b of [0, 1]) for (const s of SEATS) { const c = chairOf(L, b, s), T = L.tables[b]; U[(b ? 'b' : 'a') + s] = { kind: 'play', free: true, act: 'sit', title: NAMES[b], table2: b, chair2: s, at: [c.x, 0.95, c.z], stand: [c.x, c.z], yaw: c.yaw, size: 0.45, reach: 2.2, back: 0.72, how: '', eyes: { y: 1.55, out: 0.2, to: [T.at[0], TOP, T.at[1]], fov: 62 }, when: (S) => { const q = L.state(S).t[b].S.ch[s]; return !(q && q.bot); } }; } return U; }
// what stops one who walks: the chairs, the table in a row of rounds (it may stand at any angle), its dealer
export const roundsOf = (L) => L.tables.flatMap((T, b) => [...SEATS.map((s) => { const c = chairOf(L, b, s); return [c.x, c.z, 0.24, 1.05]; }), ...[-0.68, -0.34, 0, 0.34, 0.68].map((u) => [...on(T, u, 0), 0.74, TOP + 0.05]), [...on(T, 0, -1.02), 0.34, 1.7]]);

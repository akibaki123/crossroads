// THE CLUB'S FOUR TABLES as numbers (pure): two of Mau Mau (sitting down there takes one to the stadium, as in the old nook: the same seat uses, tables `klub/mau1` and `klub/mau2`), and the club's poker (rooms/poker: lay.js says what a lay is),
// a knockout and an open table. Where they stand: plan.js LATER. How they look: build.js.
import { ORIGIN, C, spot, LATER } from './plan.js';
import { usesOf, roundsOf, chairOf } from '../poker/lay.js';
const PI = Math.PI, L = ([x, z]) => [x - ORIGIN[0], z - ORIGIN[1]];
export const N = 6, OUT = 1.04, MAU = { r: 0.78, top: 0.75, chair: 0.45 };
// Mau Mau: table i (0, 1) in the room's metres, its first chair with its back to the wall; seat i + 1 on your left, as Mau Mau goes
export const maus = LATER.mau.map((q, i) => { const [x, z] = L(q), a0 = Math.atan2(q[0] - C[0], q[1] - C[1]); return { key: 'mau' + (i + 1), x, z, a0, seats: Array.from({ length: N }, (_, k) => { const a = a0 - k * 2 * PI / N; return { a, x: x + Math.sin(a) * OUT, z: z + Math.cos(a) * OUT }; }) }; });
const mauUses = () => { const u = {}; for (const T of maus) T.seats.forEach((s, i) => { u[`${T.key}-${i}`] = { kind: 'seat', game: 'mau-mau', place: 'stadion', table: T.key, seat: i, cheat: 1, title: 'MAU MAU', at: [s.x, 0.62, s.z], stand: [s.x, s.z, 0], yaw: s.a + PI, size: 0.42, reach: 2.1, chair: MAU.chair, mid: OUT }; }); return u; };
// POKER. The way out for whoever cheated: from behind his chair round the end of the table to where the dealers stand with their backs, along the bar, through the curtain; he is let go in the entrance
// (past the stools: whoever sits there reaches 3.65 from the middle)
const T = LATER.poker.map((q) => ({ at: L(q.at), ry: q.ry })), on = (b, x, z) => { const { at, ry } = T[b], c = Math.cos(ry), s = Math.sin(ry); return [at[0] + x * c + z * s, at[1] - x * s + z * c]; };
const behind = (c, d = 0.62) => [c.x - Math.sin(c.yaw) * d, c.z - Math.cos(c.yaw) * d], back = (b, s) => behind(chairOf(POKER, b, s));
const round = (b, s) => (s > 3 ? [...[5, 6].filter((q) => q > s).map((q) => back(b, q)), on(b, -2.3, -0.75)] : [...[2, 1].filter((q) => q < s).map((q) => back(b, q)), on(b, 2.3, -0.75), on(b, 1.2, -1.75), on(b, 0, -1.8), on(b, -1.2, -1.75)]);
export const POKER = {
  room: 'klub', state: (S) => S.poker, tables: T, lamps: true, look: { seat: 0x7a1430, leather: 0x1c0c12, wood: 0x3a1418 }, sees: ['ulaz'], post: [-0.62, -1.72, -PI / 2], drop: [1.62, 0.05], beyond: [2.5, 0.1], home: [[1.2, -0.35], [0.3, -0.35], [-0.5, -0.5]], most: [4.2, 7.5], behind, back,
  way: (b, s) => [...round(b, s), ...(b ? [160, 140, 120].map((a) => L(spot(a, 4.08))) : []), ...(b || s < 4 ? [L(spot(104, 4.7))] : []), [-1.1, 0.1], [0.3, 0]],
  come: (b, s, W) => [...(b || s < 4 ? [[-1.0, -0.35]] : []), ...W.slice(0, -2).reverse()],   // (from beside the curtain: round the first table's end)
};
export const uses = { ...mauUses(), ...usesOf(POKER) };
export const rounds = [...maus.flatMap((T) => [[T.x, T.z, MAU.r, MAU.top], ...T.seats.map((s) => [s.x, s.z, 0.17, 0.45])]), ...roundsOf(POKER)];

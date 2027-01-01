// GETTING UP (his 29 Dec: "tough to get out of red roulette when you quit you kind of hitting the chair"): whoever leaves a seat stands on the nearest free ground behind it, with room to walk off, still facing the table. One rule for every game; pure, the check asks it for every seat.
//   standUp(place, { x, y, z, yaw }, face: [x, z]) -> { x, y, z, yaw }     x, z: the seat; yaw: how he sat; face: the middle of the table. Nothing free anywhere near (never so in the town): the seat itself
import { LEGS } from './walk.js';
export const ROOM = { r: LEGS.r + 0.06, step: 0.12, from: 0.24, least: 0.45, far: 2.6, back: 0.6, side: 0.45, rise: 0.45, chair: 0.75 };   // m: his width and a little; how finely it looks; the nearest, a proper step, the farthest; how far he can then walk backwards, and to one side; how much higher or lower; so near the seat what stands between is his own chair
const same = (P, x, z, y, r) => { const f = P.floorAt(x, z, y); return f && f.kind !== 'water' && Math.abs(f.y - y) < ROOM.rise && !P.blocked(x, z, f.y, r) ? f : null; };
const open = (P, x, z, y, dx, dz, l, r = LEGS.r) => { for (let d = 0.1; d <= l + 1e-6; d += 0.1) { const f = same(P, x + dx * d, z + dz * d, y, r); if (!f) return false; y = f.y; } return true; };
export function standUp(P, s, face) {
  const bx = -Math.sin(s.yaw), bz = -Math.cos(s.yaw), L = [];
  for (let d = ROOM.from; d <= ROOM.far; d += ROOM.step) for (let k = 0; k <= 8; k++) for (const e of k && k < 8 ? [1, -1] : [1]) { const a = k * Math.PI / 8 * e; L.push([d * (1 + 0.35 * (1 - Math.cos(a))) + (d < ROOM.least ? 9 : 0), d, a]); }   // (straight back first; to the side costs a little, forward the most; less than a step only where there is no more room)
  L.sort((p, q) => p[0] - q[0]);
  for (const [, d, a] of L) {
    const c = Math.cos(a), n = Math.sin(a), dx = bx * c + bz * n, dz = bz * c - bx * n, x = s.x + dx * d, z = s.z + dz * d, f = same(P, x, z, s.y, ROOM.r); if (!f) continue;
    let wall = false; for (let q = ROOM.chair; q < d && !wall; q += 0.12) wall = !same(P, s.x + dx * q, s.z + dz * q, s.y, 0.1); if (wall) continue;   // (never through a wall or over the table)
    const yaw = Math.atan2(face[0] - x, face[1] - z), hx = -Math.sin(yaw), hz = -Math.cos(yaw); if (!open(P, x, z, f.y, hx, hz, ROOM.back) || !(open(P, x, z, f.y, hz, -hx, ROOM.side) || open(P, x, z, f.y, -hz, hx, ROOM.side))) continue;
    return { x, y: f.y, z, yaw };
  }
  return { ...s };
}

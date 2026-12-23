// Round the table: where the four sit and how a spot on the table reads from each side. The table's own metres: its middle at 0 0, the board flat on it, x and z as the room has them.
// Seat 0 has its back to the sofa and looks at the TV; seat s + 1 sits on the left of seat s.
export const TABLE = { half: 0.42, top: 0.38, pit: -0.34, hips: 0.665, cushion: 0.2, back: 0.72 };   // half its side; its top over the pit's floor; the pit's floor under the room's; from the middle to the hips; how high he sits; from there back to where he stands up
export const SEATS = [0, 1, 2, 3].map((s) => { const a = -s * Math.PI / 2, yaw = a + Math.PI; return { s, a, yaw, x: Math.sin(a) * TABLE.hips, z: Math.cos(a) * TABLE.hips, fx: Math.round(Math.sin(yaw)), fz: Math.round(Math.cos(yaw)), rx: Math.round(-Math.cos(yaw)), rz: Math.round(Math.sin(yaw)) }; });
// a spot of the table as he has it: [to his right, away from him]; and back
export const mine = (s, x, z) => { const q = SEATS[s]; return [x * q.rx + z * q.rz, x * q.fx + z * q.fz]; };
export const ours = (s, u, f) => { const q = SEATS[s]; return [u * q.rx + f * q.fx, u * q.rz + f * q.fz]; };
// a table's frame in the house: { x, y (such that y + TABLE.pit is the floor its people sit on), z, yaw (any angle) }: a spot of the table in the house's metres
export const spot = (r, x, z) => { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); return [r.x + x * c + z * s, r.z - x * s + z * c]; };

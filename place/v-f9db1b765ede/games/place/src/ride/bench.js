// A bench: slats, iron feet, its back to the wall. Every bench of the hall is this one (rooms/sala), long or short, and so is the one that isn't a bench. Its own frame: 0 0 0 on the floor
// under the middle of the seat, he sits looking along +z.
export const BENCH = { h: 0.45, seat: 0.215, short: 1.52, long: 2.4 };   // seat: from the wall to the middle of the seat
export const spots = (w) => (w < 2 ? [0.49, 0, -0.49] : [0.62, 0, -0.62]);   // who sits where along it
export function bench(p, w = BENCH.long) {
  p.at(0, 0, -BENCH.seat); for (const [y, z, h] of [[0.44, 0.1, 0.034], [0.44, 0.215, 0.034], [0.44, 0.33, 0.034]]) p.box(w, h, 0.1, { y, z, color: 0x8a5228, mat: 'wood', gloss: 0.5, fine: 0.2 }); for (const y of [0.66, 0.82]) p.box(w, 0.1, 0.03, { y, z: 0.03, color: 0x8a5228, mat: 'wood', gloss: 0.5, fine: 0.2 });
  for (const x of w < 2 ? [-w / 2 + 0.16, w / 2 - 0.16] : [-1.0, 0, 1.0]) { p.box(0.05, 0.42, 0.05, { x, y: 0.21, z: 0.34, color: 0x2a2624, mat: 'metal' }); p.box(0.05, 0.88, 0.05, { x, y: 0.44, z: 0.035, color: 0x2a2624, mat: 'metal' }); p.box(0.05, 0.04, 0.34, { x, y: 0.405, z: 0.2, color: 0x2a2624, mat: 'metal' }); } p.end();
}
// what one sits on, as uses of a room: name, the seat's middle in the room, which way he looks, how long the bench is. more: what else each has
export function seatsOf(name, [x, z], yaw, w, more = {}) { const s = Math.sin(yaw), c = Math.cos(yaw), o = {}; spots(w).forEach((k, i) => { const X = x + c * k, Z = z - s * k; o[name + i] = { kind: 'play', sits: true, act: 'sit', at: [X, 0.62, Z], size: 0.34, stand: [X, Z], yaw, ...more }; }); return o; }

// THE ROW. Portals straight on the track, one behind the other, and behind each hardly more than half a second of somewhere else: a sky, a light, one thing. No reasons. Pure.
export const STEP = 0.68, WORLDS = ['deep', 'clocks', 'pinball', 'planet', 'room', 'city'], SEC = STEP * WORLDS.length, O = [9000, -200, 0], SPEED = 92;
const PI = Math.PI;
export function row() {
  return {
    sec: SEC, alt: 'row', world: (u) => Math.max(0, Math.min(WORLDS.length - 1, Math.floor(u / STEP))), step: STEP, near: () => false, gates: () => false, calm: () => 0.02,
    seat(u, o) { o.x = O[0] + 6 * Math.sin(u * 2.3); o.y = O[1] + 4 * Math.sin(u * 3.1); o.z = O[2] - SPEED * u; o.yaw = PI - 0.1 * Math.cos(u * 2.3); o.pitch = 0; o.roll = 0.075 + 0.05 * Math.sin(u * 2.3); return o; },
    // (each a boom of its own colour, a door on the way)
    hits: WORLDS.map((w, i) => [i * STEP + 0.01, ['teal', 'gold', 'magenta', 'violet', 'orange', 'blue'][i], 0.55]), doors: WORLDS.map((w, i) => [(i + 1) * STEP, i % 5]), rails: [[0, SEC]], sounds: WORLDS.map((w, i) => [i * STEP, 'zip']),
    does(u, o) { o.dark = 0; o.whip = 0; return o; }, arms: () => 1, howl: () => true,
  };
}

// The five pictures and the loop: hard cuts, the camera never stands still (his 27 Dec). Plain numbers, Node reads them.
export const SHOT = 6, SHOTS = 5, LOOP = SHOT * SHOTS;
// at: where the camera is at the start and at the end; look: what it looks at, the same; fov: up to down, degrees, at 16:9
export const CAMS = [
  { name: 'street', fov: 40, at: [[-4.6, 0.5, 10.6], [-3.3, 0.58, 9.7]], look: [[0.75, 1.75, 0.3], [1.1, 1.82, 0.3]] },
  { name: 'list', fov: 33, at: [[3.3, 1.62, 3.05], [2.85, 1.66, 2.65]], look: [[1.62, 1.72, 0.8], [1.57, 1.76, 0.8]] },
  { name: 'patdown', fov: 46, at: [[0.62, 0.12, 3.86], [0.4, 0.15, 3.66]], look: [[-0.02, 0.76, 1.5], [-0.07, 0.87, 1.5]] },
  { name: 'shades', fov: 24, at: null, look: null },   // (worked out from his head: index.js)
  { name: 'door', fov: 37, at: [[-0.75, 1.32, 5.5], [-0.35, 1.36, 4.6]], look: [[0, 1.36, 0], [0, 1.38, 0]] },
];
export const shotAt = (t) => { const u = ((t % LOOP) + LOOP) % LOOP, i = Math.min(SHOTS - 1, Math.floor(u / SHOT)); return { i, t: u - i * SHOT }; };
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
// shot 5: how far the door is open (0..1), and where the one who goes in is
export const doorAt = (t) => ease((t - 0.9) / 0.95) * (1 - ease((t - 4.55) / 0.75));
export const enterAt = (t) => { const k = clamp((t - 1.45) / 2.9); return { x: -0.12 + 0.12 * k, z: 1.55 - 2.45 * k, yaw: Math.PI - 0.05 * (1 - k) }; };
// the doorway: half its width, its height, the leaf's thickness
export const DOOR = { half: 0.9, h: 2.42, leaf: 0.07, swing: 1.72 };
export const ROPE = { z: 1.68, posts: [1.95, 3.45, 4.95, 6.45], h: 0.98 };

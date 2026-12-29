// THE RIDES AS NUMBERS (pure): how far out he has been pulled at a moment, where the eyes are then, from the atom to the Earth in the tower, and the way back. One length runs through all of it: L, the log2 of how many metres the eyes
// are from what they look at. Small, it is the worlds in his eye (chain.js: each a small thing in the next); then his eye, his face, the room; from the roof on it is the height over the roof.
import { SITE } from './place.js';
export const R = 6371008.8, PI = Math.PI;
export const UP = {
  OPEN: 0.8,          // s: the glass clears
  EYE: 4.5,           // s: his eye fills the picture: from here on everything is the real room
  FACE: 5.9, ROOM: 8.1,   // s: his face; the room from above
  VAN: 7.9,           // s: friends see the glass take him
  JUMP: 8.75,         // s: he is in the tower's room (the roof has closed over the pinball room, nothing of either is in the picture)
  LAND: 13.6,         // s: the Earth stands
  MADE: 1.2,          // s: ... and so quickly what is in it, when the room is lit and is made round the Earth
  ROUND: [12.5, 15.0], // s: the room round it comes out of the dark
};
export const DOWN = { OPEN: 0.55, VAN: 0, JUMP: 0.7, LAND: 3.6, FROM: Math.log2(R * 9) };
export const CORE = 10;            // m: half the innermost map tile (geo.js); each further one is twice as wide
export const TILES = 20;            // 10 m .. 5243 km
export const PICS = [40, 160, 640, 2560, 10240, 40960, 163840, 327680, 655360, 1310720, 5242880];   // half their widths, m (data/, tools/kugla-map.py)
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v); export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const smooth = (a, b, v) => ease((v - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
// a smooth line through [t, L] that never turns back (Fritsch-Carlson); a, b: how fast at its two ends
export function line(P, a = 0, b = 0) {
  const n = P.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  m[0] = a; m[n - 1] = b; for (let i = 1; i < n - 1; i++) { const w = 2 * h[i] + h[i - 1], v = h[i] + 2 * h[i - 1]; m[i] = d[i] * d[i - 1] <= 0 ? 0 : (w + v) / (w / d[i - 1] + v / d[i]); }
  return (t) => { if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (t > P[i + 1][0]) i++; const s = (t - P[i][0]) / h[i], u = 1 - s; return P[i][1] * u * u * (1 + 2 * s) + m[i] * h[i] * s * u * u + P[i + 1][1] * s * s * (3 - 2 * s) - m[i + 1] * h[i] * s * s * u; };
}
// from: L at the first moment (inside the atom), eye: L where his eye fills the picture, end: the height at which the eyes stand over the Earth in the tower
export const upLine = (from, eye, end) => line([[0, from], [UP.OPEN, from + 0.7], [UP.EYE, eye], [UP.FACE, Math.log2(0.3)], [6.7, Math.log2(0.95)], [UP.ROOM, Math.log2(10)], [UP.JUMP, 6.1], [10.9, 17.2], [11.9, 20.6], [UP.LAND, end]]);
export const downLine = () => line([[0, DOWN.FROM], [DOWN.OPEN, DOWN.FROM - 0.6], [1.4, 20.2], [2.75, 5.2], [3.15, 2.4], [DOWN.LAND, -2.6]]);

// THE ROOM UNDER THE ROOF. The map's own ways: e east, n north, metres from the middle of the room; the house stands turned as its street does. Where x (to the right on the plan) and z (down it) go
export const turnOf = () => { const c = Math.cos(SITE.turn), s = Math.sin(SITE.turn); return { c, s, en: (x, z) => [x * c - z * s, -x * s - z * c], xz: (e, n) => [e * c - n * s, -e * s - n * c] }; };
// a floor of boxes as outlines: strips one behind the other (kit/uneven.js) become one smooth line round them all, anything else stays its boxes
function rounded(F) { const G = [...F].sort((a, b) => a[1] - b[1]); if (G.length > 5 && G.every((f, i) => !i || Math.abs(f[1] - G[i - 1][3]) < 0.01)) { const a = G[0], b = G[G.length - 1], m = (f) => (f[1] + f[3]) / 2; return [[[a[0], a[1]], [a[2], a[1]], ...G.map((f) => [f[2], m(f)]), [b[2], b[3]], [b[0], b[3]], ...G.map((f) => [f[0], m(f)]).reverse()]]; } return F.map(([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); }
// the hole in the roof: the room's own floor (r: plan.js's room). -> { x, z: its middle in the house's metres, y: the roof over it, ways: its outlines, from that middle in the room's own turn, yaw, half }
export function skylight(r) {
  const F = r.def.shape.floor.map((f) => f.r), x0 = Math.min(...F.map((f) => f[0])), z0 = Math.min(...F.map((f) => f[1])), x1 = Math.max(...F.map((f) => f[2])), z1 = Math.max(...F.map((f) => f[3])), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
  return { x: r.x + mx * c + mz * s, z: r.z - mx * s + mz * c, y: r.y + r.def.shape.height + 0.06, yaw: r.yaw, ways: rounded(F).map((P) => P.map(([x, z]) => [x - mx, z - mz])), half: Math.hypot(x1 - x0, z1 - z0) / 2 };
}
// how the eyes turn on the way out from his eye: from the way he looks (e0 below level) up over his forehead till they look straight down. k: 0 .. 1 by L
export const lift = (L) => smooth(Math.log2(0.16), Math.log2(3.2), L);
export const overTo = (L) => smooth(1.5, 4.6, L);      // ... from his face to the middle of the roof
export const north = (L) => smooth(2.2, 8, L);       // ... and the picture comes round with north up
export const swing = (h) => smooth(Math.log2(0.42), Math.log2(1.66), Math.log2(h / R));   // over the Earth: from straight over the house to where he stands (h: metres up)
export const DAY = [16.05, 16.95];                  // which map tiles are lit as the globe is (before: pictures of the night, painted)

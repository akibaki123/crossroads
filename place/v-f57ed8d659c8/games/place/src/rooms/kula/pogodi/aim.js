// The globe under his eyes, pure: he looks straight at one spot of it (lat, lon), north up, from so near (z 0: the whole ball, 1: a town); the mouse goes over it as a finger over a map. No three.js here: the check drives it with made-up mouse counts.
const RAD = Math.PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const LOOK = {
  FAR: [1.95, 62], NEAR: [0.27, 5.2],   // [m over the ground, the eye's angle] for the whole ball and for a town: 0.0245 m of globe on the screen's height, 89 km
  NOTCH: 0.105,                         // one click of the wheel, of the way from ball to town
  GAIN: [1.75, 1.0],                    // how many pixels of map one mouse count is, far out and close in
  IN: 0.34, OUT: 0.26,                  // s: his eyes over to the globe, and back to the place
  RISE: 0.3, SINK: 0.22,                // s: in a place the Earth comes up from below the picture, and goes down again
  SIDE: { IN: [0.05, 0.5], WIDE: 0.62, GAP: 0.02, AIR: 1.04 },   // in a place the whole ball stands at the right: over which nearness it comes to the middle, how much of a narrow window it may take, what is left beside it (of the picture's height), its air
  LAT: 86, CLICK: 7,                    // CLICK: so many counts of moving with the button down are still a click
};
const lg = (a, b, k) => a * Math.pow(b / a, k);
export const over = (z) => ({ h: lg(LOOK.FAR[0], LOOK.NEAR[0], z), fov: 2 * Math.atan(lg(Math.tan(LOOK.FAR[1] * RAD / 2), Math.tan(LOOK.NEAR[1] * RAD / 2), z)) / RAD });
export const tall = (z) => { const o = over(z); return 2 * o.h * Math.tan(o.fov * RAD / 2); };   // m of ground the screen's height shows, in its middle
export const zFor = (v) => clamp(Math.log(v / tall(0)) / Math.log(tall(1) / tall(0)), 0, 1);
export const mapZoom = (z, r, H) => Math.log2(360 / (256 * (tall(z) / r / RAD / H)));             // as the maps on the web count it: 0 the world on 256 pixels
// WHERE THE EARTH STANDS ON THE SCREEN over a place: at the right, so that the left of the picture is the place; the nearer he goes, the more of it the Earth has, in the middle at last. cen 1: in the middle and as big as ever (the answer).
// -> x: how far right of the middle the spot he aims at is, m: how big against a picture as high as the screen (every count of pixels goes by H * m), r: how far its edge is from that spot, all in pixels
export function stand(z, W, H, R, cen = 0) { const S = LOOK.SIDE, sil = (z) => { const o = over(z); return Math.tan(Math.asin(R * S.AIR / (R + o.h))) / Math.tan(o.fov * RAD / 2) / 2; }, r0 = sil(0), m0 = Math.min(1, S.WIDE * W / (2 * r0 * H)); let k = clamp((z - S.IN[0]) / (S.IN[1] - S.IN[0]), 0, 1); k = k * k * (3 - 2 * k); k = 1 - (1 - k) * (1 - cen); const m = m0 + (1 - m0) * k; return { x: Math.max(0, W / 2 - (r0 * m0 + S.GAP) * H) * (1 - k), m, r: sil(z) * H * m }; }
// the mouse, dx dy counts: `grab`: he holds it and pulls the map along, else his look goes over it
export function move(a, dx, dy, r, H, grab = false) { const k = tall(a.z) / H / r / RAD * (LOOK.GAIN[0] + (LOOK.GAIN[1] - LOOK.GAIN[0]) * a.z) * (grab ? -1 : 1); a.lat = clamp(a.lat - dy * k, -LOOK.LAT, LOOK.LAT); a.lon = ((a.lon + dx * k / Math.max(0.16, Math.cos(a.lat * RAD)) + 540) % 360 + 360) % 360 - 180; return a; }
// a spot of the globe that lies off the middle of what he sees by px, py pixels (right, up)
export function spotAt(a, px, py, r, H) { const o = over(a.z), k = Math.tan(o.fov * RAD / 2) / (H / 2), d = norm([px * k, py * k, -1]), D = r + o.h, b = D * d[2], q = b * b - (D * D - r * r); if (q < 0) return null; const t = -b - Math.sqrt(q), p = [d[0] * t / r, d[1] * t / r, (D + d[2] * t) / r]; const la = a.lat * RAD, c = Math.cos(la), s = Math.sin(la), y = p[1] * c + p[2] * s, z = -p[1] * s + p[2] * c; return { lat: Math.asin(clamp(y, -1, 1)) / RAD, lon: ((a.lon + Math.atan2(p[0], z) / RAD + 540) % 360) - 180 }; }
// how the globe must be turned (a quaternion x y z w) so that lat, lon faces u (from its middle toward him), north up
export function face(lat, lon, u) {
  const a = lat * RAD, b = lon * RAD, n = [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)], e = [-Math.sin(b), 0, -Math.cos(b)], no = cross(n, e), U = norm(u), E = norm(cross([0, 1, 0], U)), N = cross(U, E);
  // the turn that takes e, no, n to E, N, U
  const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => E[i] * e[j] + N[i] * no[j] + U[i] * n[j])), t = m[0][0] + m[1][1] + m[2][2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; } else { const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2; q = [0, 0, 0, (m[k][j] - m[j][k]) / s]; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; }
  return q;
}
export function slerp(a, b, k) { let d = 0, g = 1; for (let i = 0; i < 4; i++) d += a[i] * b[i]; if (d < 0) { d = -d; g = -1; } let p = 1 - k, q = k; if (d < 0.9995) { const th = Math.acos(d), s = Math.sin(th); p = Math.sin(p * th) / s; q = Math.sin(q * th) / s; } const r = a.map((v, i) => v * p + b[i] * q * g), l = Math.hypot(...r); return r.map((v) => v / l); }
// along the shortest way over the ground from a to b
export function between(a, b, k) { const v = (p) => [Math.cos(p[0] * RAD) * Math.cos(p[1] * RAD), Math.sin(p[0] * RAD), Math.cos(p[0] * RAD) * Math.sin(p[1] * RAD)], A = v(a), B = v(b), w = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)); if (w < 1e-6) return [...b]; const s = Math.sin(w) || 1e-6, p = Math.sin((1 - k) * w) / s, q = Math.sin(k * w) / s, r = norm(A.map((x, i) => x * p + B[i] * q)); return [Math.asin(clamp(r[1], -1, 1)) / RAD, Math.atan2(r[2], r[0]) / RAD]; }
export const apart = (a, b) => { const v = (p) => [Math.cos(p[0] * RAD) * Math.cos(p[1] * RAD), Math.sin(p[0] * RAD), Math.cos(p[0] * RAD) * Math.sin(p[1] * RAD)], A = v(a), B = v(b); return Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)); };

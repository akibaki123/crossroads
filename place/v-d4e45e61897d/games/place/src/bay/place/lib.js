// What every part of the place is built with. Everything in place/ is in SKETCH UNITS (x, z and y as the sketch has them; 1 = 0.73 m);
// the whole place is drawn under one root scaled by S, and only index.js speaks metres to the outside.
export { S } from '../spots.js';
export const TAU = Math.PI * 2, G0 = 1.2, TR = 2.4, SEA = -0.35;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed = 7) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export const hsh = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), W = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - W);
  return lerp(lerp(lerp(hsh(X, Y, W), hsh(X + 1, Y, W), u), lerp(hsh(X, Y + 1, W), hsh(X + 1, Y + 1, W), u), v), lerp(lerp(hsh(X, Y, W + 1), hsh(X + 1, Y, W + 1), u), lerp(hsh(X, Y + 1, W + 1), hsh(X + 1, Y + 1, W + 1), u), v), w) * 2 - 1;
}
// a point (lx, lz) of a thing standing at (x, z), turned by yaw
export const turn = (x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
// signed distance to a polygon: under zero inside
export function sdPoly(P, x, z) {
  let d = 1e9, s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j], ex = b[0] - a[0], ez = b[1] - a[1], wx = x - a[0], wz = z - a[1], t = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez || 1));
    d = Math.min(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2);
    if ((a[1] > z) !== (b[1] > z) && x < ex * (z - a[1]) / ez + a[0]) s = -s;
  }
  return s * Math.sqrt(d);
}
// Catmull-Rom through 2D points, n samples
export function spline(pts, n, closed = false) {
  const out = [], N = pts.length, segs = closed ? N : N - 1, at = (i) => closed ? pts[((i % N) + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
  const total = closed ? n : n + 1;
  for (let k = 0; k < total; k++) {
    const u = k / n * segs, i = Math.min(segs - 1, Math.floor(u)), t = u - i, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), t2 = t * t, t3 = t2 * t;
    out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)));
  }
  return out;
}
export function grow(p, k) {   // a polygon pushed outwards by k
  let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; });
  const s = A > 0 ? 1 : -1;
  return p.map((a, i) => { const b = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], dx = c[0] - b[0], dz = c[1] - b[1], l = Math.hypot(dx, dz) || 1; return [a[0] + s * dz / l * k, a[1] - s * dx / l * k]; });
}
export const circle = (x, z, rx, n = 32, rz = rx) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * rx, z + Math.sin(i / n * TAU) * rz]);

// ---------------- the layout, from the sketch ----------------
export const SHORE = [[-60, 33], [-54, 37.4], [-46, 39.4], [-38, 38.4], [-31.4, 34], [-27, 27.6], [-23, 20.4], [-19.4, 13.4], [-16.8, 7.4], [-12.8, 4.3], [-6, 2.8], [2, 2.4], [9.6, 3.2], [13, 7], [15, 12], [19.6, 16.6], [28, 19.8], [36, 23.4], [44, 28], [54, 32]];
export const SHR = spline(SHORE, 150);
export const BACK = [[58, 24], [54, 8], [42, -8], [24, -28], [-7, -36], [-34, -32], [-54, -18], [-68, 4], [-70, 26]];
export const LAND = [...SHR, ...BACK];
export const BEACH = spline([[13, 6], [11.8, 11], [12.8, 16.4], [17, 20.6], [22.6, 23], [28, 25.6], [32.6, 24.6], [33.4, 21], [24, 13], [17, 6]], 60, true);
const I = (x, z) => [38 + (18.6 + (x - 51.6) * 1.24) * 1.2, 20 + (18.3 + (z - 32.3) * 1.35) * 1.2];
export const VO = [12, 54];                                             // the volcano's middle
const OFF = [VO[0] - 62.5, VO[1] - 42.6];                               // (the sketch drew the island round another spot)
const isl = [I(41.8, 31), I(42.6, 28), I(46, 25.6), I(51, 25.6), I(55.5, 24.6), I(60, 26), I(62.2, 30), I(63.2, 35.4), I(58, 40.2), I(52.5, 41), I(47.5, 40.8), [48, 56], [44.3, 54], I(40.9, 35.6)];
export const ISLE = spline(isl.map(([x, z]) => [x + OFF[0], z + OFF[1]]), 110, true);
export const LOBE = spline([[7.5, 70], [0, 71], [-9, 70.4], [-18, 66.2], [-19.4, 60], [-16.8, 54], [-13.2, 46.4], [-8, 41.4], [-2, 38.6], [5, 39.6], [10, 45], [5, 56], [7, 63]], 90, true);
export const HALL = [[-17.4, -16], [-16.4, -5.8], [-10.2, -10.8], [-3.4, -12.2], [0.3, -11.7], [5.7, -11.7], [10, -12.4], [15.2, -14.4], [20.4, -17.6], [25.4, -22], [26, -29.4], [22, -34.4], [15.4, -36.6], [-8, -36.6], [-14, -34.6], [-17.4, -30]];
export const TERRACE = [[-17.6, -18], [-17.6, -6], [-15, -3.4], [-10.6, -3.7], [-7, -4.8], [-3.6, -5], [3, -4.4], [9.6, -4.8], [14, -6.6], [17.6, -11], [18, -18]];
export const DOME = [3.4, -20];
// the rock's foot: x, z, how tall it is there
export const FOOT = [[-57, 37, 0.3], [-60.5, 27, 0.5], [-61, 14, 0.74], [-57, 3, 0.92], [-49, -4, 1.02], [-41, -10, 1.06], [-32, -15.5, 1.08], [-22, -18.6, 1.1], [-12, -20, 1.06], [3, -20.5, 1.0], [14, -17.6, 0.86], [21, -11.5, 0.72], [27, -6.4, 0.6], [33, 0, 0.52], [38, 6, 0.46], [43, 12, 0.42], [47.5, 18, 0.36], [51, 24, 0.28], [54, 31, 0.16]];
export const ICE_DOOR = [-45.7, 20.6], ICE_YAW = 0.9;                   // the giant ice slot, the door he comes out of
// the odd houses that fill the gaps: x z w h d, colour, turn, shutters, roof
export const HOUSES = [
  [-39.6, -6.4, 4, 8.6, 3.4, '#d9826a', 0.8, '#3f6a8a', '#8a3f33'], [-34.4, -10.6, 3.8, 10.4, 3.4, '#f0ddb0', 0.7, '#2f6a50', '#9a4f3a'], [-29.2, -14, 4.4, 8.2, 3.4, '#7fb8a8', 0.6, '#2d4c6c', '#7a4a5a'], [-23.6, -16.2, 3.8, 11, 3.4, '#e9c272', 0.4, '#3a5a8a', '#8a3f33'], [-20.2, -16.4, 3.6, 12.6, 3.4, '#c97f5a', 0.4, '#2f6a50', '#9a4f45'],
  [18.2, -12, 3.6, 10, 3.4, '#e9c272', -0.5, '#3a5a8a', '#8a3f33'], [23, -8, 3.4, 12.4, 3.4, '#d9826a', -0.65, '#2d5a4c', '#7a4a5a'], [26.2, -4.2, 3.4, 9.6, 3.2, '#b7a0d8', -0.55, '#3a4a7a', '#6a4a7a'], [37, 5.6, 3.8, 11, 3.4, '#f0ddb0', -0.85, '#a0453a', '#9a4f45'], [40.6, 10.8, 4, 7, 3.6, '#7fb8a8', -0.9, '#8a3a2a', '#9a4f3a'], [44.6, 16.4, 3.8, 9.2, 3.4, '#e09a62', -0.95, '#3a5a8a', '#8a3f33'], [48, 22, 3.6, 5.6, 3.4, '#f3e3c6', -1.05, '#2d5a4c', '#7a4a5a']];
export const CANNONS_TOWN = [[15.4, 13.4], [18.6, 16.2], [22.2, 18.2]], LAND_TOWN = [28.6, 22.4], LAND_ISLE = [-13.5, 58.8];
// the cannons: a triangle between the town's beach, the island and the mammoth's ice (his 1 Jan: one had to walk the whole town to get back to the mammoth). LANDS: where one comes down (sketch units, y the ground there) and what its sign says;
// CANNONS: at, y the ground under it, to, land (a key of LANDS, when it isn't `to`'s own), s its size. From the ice one comes down in the middle of the island's beach: the sandcastle's highest tower stands on that side of the castle
export const LANDS = { isle: { at: LAND_ISLE, y: 0.24, sign: ['OSTRVO', 'ISLAND'] }, beach: { at: [-6.4, 56.4], y: 0.2 }, town: { at: LAND_TOWN, y: 0.65, sign: ['GRAD', 'TOWN'] }, mammoth: { at: [-41.8, 34.9], y: 1.2, sign: ['MAMUT', 'MAMMOTH'] } };
export const CANNONS = [...CANNONS_TOWN.map((at) => ({ at, y: 0.65, to: 'isle', s: 0.7 })), { at: [-7.6, 44.9], y: 0.24, to: 'mammoth', s: 0.54 }, { at: [-2.6, 41.8], y: 0.24, to: 'town', s: 0.54 }, { at: [-49.4, 35.4], y: 1.2, to: 'isle', land: 'beach', s: 0.54 }, { at: [2.0, 57.5], y: 10.5, to: 'mammoth', s: 0.5 }];

// the street's twenty lamps along the quay: evenly, but clear of the cannons, the two piers' heads and the bell
// the bingo boat's way round the bay, METRES; what floats keeps out of it (onBoatsWay: x, z sketch units, m metres to its middle line)
export const BOAT_WAY = [[-4.2, 18], [-3.4, 13.6], [0, 11.4], [3.6, 12.9], [6.4, 17], [10.4, 19.6], [13, 21.6], [11.6, 24], [7.6, 24.2], [2.6, 23], [-1.8, 21.4]];
const WAY = spline(BOAT_WAY, 90, true); export const onBoatsWay = (x, z, m = 5) => WAY.some((q) => Math.hypot(q[0] - x * 0.73, q[1] - z * 0.73) < m);
export function lampSpots() {
  const L = SHR.filter((q) => q[0] > -30 && q[0] < 49), no = [...CANNONS_TOWN.map((q) => [...q, 3]), [-19.4, 8.4, 3.4], [36.4, 22, 2.6], [-0.4, 2.4, 2.4]], ok = (q) => no.every((n) => Math.hypot(q[0] - n[0], q[1] - n[1]) > n[2]), D = [0], out = [];
  for (let i = 1; i < L.length; i++) D.push(D[i - 1] + (ok(L[i]) && ok(L[i - 1]) ? Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) : 0));
  const T = D[D.length - 1];
  for (let i = 0; i < 20; i++) { const d = (i + 0.4) / 20 * T; let k = 1; while (D[k] < d) k++; const a = L[k - 1], b = L[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (d - D[k - 1]) / Math.max(1e-6, D[k] - D[k - 1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; out.push([a[0] + (b[0] - a[0]) * u + dz * 1.15, a[1] + (b[1] - a[1]) * u - dx * 1.15]); }
  return out;
}

// the way trodden through the snow from the door of ice to the street
export const LANE = [[-43.9, 21.4], [-40.2, 23.0], [-36.4, 22.0], [-32.0, 18.4], [-28.2, 14.4], [-24.4, 10.6]];
export const laneAway = (x, z) => { let d = 1e9; for (let i = 0; i + 1 < LANE.length; i++) { const a = LANE[i], b = LANE[i + 1], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)); d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)); } return d; };

// WHAT STANDS FAR OUT ON THE OPEN SEA (his 1 Jan: "the view is empty ... no reason to look"): simple islands one behind the other as before, now with real faces, so the turning sun goes round them;
// an old railway on stone arches from one to the other with the train on it (it is OUR train, so now and then it breaks down half way and stands there smoking); an island with a few houses, a church and a lighthouse;
// boats that go out in the morning and come home at dusk; once in a long while a whale. Two draws for all of it, no shadows. What moves goes by the real time (NOW.sec), so friends see the same thing at the same moment.
// In METRES, round the bay's middle; an azimuth is atan2(x, z), in degrees here: 0 straight out, + to the left of who looks out from the casino. Light, haze and night come from day.js.
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { D, NOW, SKYC } from './day.js';

const C = [-1.46, 19.7], DEG = Math.PI / 180, TAU = Math.PI * 2, SLOTS = 44;   // (C: the bay's middle, metres; SLOTS: how many things move by themselves, 0 stands still)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hsh = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hsh(i) + (hsh(i + 1) - hsh(i)) * u; };
const noise2 = (x, y) => { const j = Math.floor(y), f = y - j, u = f * f * (3 - 2 * f); return noise(x + j * 57.31) * (1 - u) + noise(x + (j + 1) * 57.31) * u; };
const at = (deg, R, y = 0) => [C[0] + Math.sin(deg * DEG) * R, y, C[1] + Math.cos(deg * DEG) * R];

// R: how far; haze: how much of the sky is in it; mist: how high the mist stands (m); isles: [from, to (degrees), height (m), seed]. Nothing high stands where the sun goes down (-23)
const RANGES = [
  { R: 475, haze: 0.66, mist: 7, isles: [[10, 33, 30, 3], [30, 70, 50, 11], [64, 96, 32, 5], [90, 148, 62, 8], [142, 178, 36, 2], [-182, -128, 48, 13], [-134, -84, 60, 17], [-86, -50, 38, 4], [-52, -33, 26, 21], [-14, 4, 17, 6]] },
  { R: 372, haze: 0.42, mist: 4.5, isles: [[78, 100, 26, 31], [101, 127, 31, 7], [118, 150, 18, 9], [-100, -74, 27, 19], [-160, -122, 27, 23]] },
  { R: 235, haze: 0.14, mist: 2, isles: [[104, 116, 12, 41], [118.5, 122, 6.5, 42], [-126, -106, 17, 45], [-92, -88.5, 6, 46]] },
];
// THE RAILWAY: along a bow R out from the middle, from RAIL.from to RAIL.to, its rails at RAIL.y; out of a tunnel in the one island, past the houses, into a tunnel in the other
export const RAIL = { R: 282, from: 72, to: -49, y: 23, span: 15.5, town: [26.5, 43.5] };
const ENDS = [[66, 90, 47, 51], [-41.5, -72, 52, 53]];   // (the islands it comes from and goes to: nearer end, far end, height, seed)
const along = (s) => RAIL.from - s / (RAIL.R * DEG), LONG = (RAIL.from - RAIL.to) * DEG * RAIL.R;   // metres from its begin -> azimuth

// where the train is, t: the real time in seconds -> { s: metres along, v: which way, still: 0..1 broken down }. One every five minutes, there and back; about one in three breaks down on the bridge everybody sees from the square
const EVERY = 300, V = 13, TRAIN = 6, CAR = 15.2;
export function trainAt(t) {
  const n = Math.floor(t / EVERY), u = t - n * EVERY, back = n % 2 !== 0, bad = hsh(n + 0.37) < 0.34, stop = (RAIL.from + 25) * DEG * RAIL.R + (hsh(n + 1.9) - 0.5) * 40, far = (back ? LONG - stop : stop) + 45, T1 = far / V, HALT = 95; let d = u * V - 10, still = 0;
  if (bad && u > T1 - 3) { const w = u - (T1 - 3); d = far - 10 - 3 * V + (w < 6 ? V * (w - w * w / 12) : 3 * V); if (w > 6) still = Math.min(1, (w - 6) / 2); if (w > HALT) { const g = w - HALT; still = Math.max(0, 1 - g / 8); d += g < 26 ? V * g * g / 52 : V * (g - 13); } }
  const s = back ? LONG + 90 - d : d - 90; return { s: d - 90 > LONG + 120 ? 1e4 : s, way: back ? -1 : 1, still, n };
}
// the whale: in a slot of nine minutes it jumps once at most, where somebody in the town or on the island can see it
const JUMP = 540;
export function whaleAt(t) { const n = Math.floor(t / JUMP); if (hsh(n + 7.7) > 0.62) return null; const u = (t - n * JUMP - 60 - 400 * hsh(n + 2.2)) / 4.6; if (u < 0 || u > 1.9) return null; const left = hsh(n + 3.3) < 0.5; return { u, az: left ? 24 + 12 * hsh(n + 4.4) : -14 - 16 * hsh(n + 4.4), R: 128 + 26 * hsh(n + 5.5), way: hsh(n + 6.6) < 0.5 ? 1 : -1 }; }
// the boats of the village, by the town's hour: [where one fishes: azimuth, how far; when it leaves]. At night they lie in the harbour
const BOATS = [[-27, 176, 5.7], [20, 158, 6.3], [47, 168, 6.0], [-13, 205, 6.7]], HOME_ = [[33, 242], [30.6, 243], [38.2, 243], [35.6, 240]];
const boatAt = (i, h) => { const [az, R, go] = BOATS[i], a = smooth(go, go + 3.2, h) * (1 - smooth(18.4 + i * 0.3, 21.2 + i * 0.3, h)), [a0, r0] = HOME_[i], out = h < 13 ? 1 : -1, p = [a0 + (az - a0) * a, r0 + (R - r0) * smooth(0, 0.8, a)]; return { az: p[0], R: p[1], go: a > 0.004 && a < 0.996, out: out * Math.sign(az - a0), rest: a <= 0.004 }; };

export function buildFar(quality = 'mid') {
  const fine = quality === 'high' ? 2 : quality === 'low' ? 0 : 1, pos = [], nor = [], col = [], par = [], ext = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  const LIT = [];   // (lamps with a soft ball of light round them at night: [x, y, z, size])
  let haze = 0.1, mist = 2, slot = 0, glow = 0;   // glow: 0 none, 1 to 2 a window (the part says when its light goes out), 3 a lamp that burns all night, 4 always lit
  const tri = (p, q, r, c, n = null) => { a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b).normalize(); const e = n || [a.x, a.y, a.z]; for (const v of [p, q, r]) { pos.push(...v); nor.push(...e); col.push(...c); par.push(haze, mist, slot, glow); ext.push(0); } };
  const quad = (p, q, r, s, c) => { tri(p, q, r, c); tri(p, r, s, c); };
  // a box with its foot's middle at (x, y, z) in a frame: f(lx, ly, lz) -> where; top: how much smaller it is up there
  const own = (x, y, z) => [x, y, z], box = (f, x, y, z, w, h, d, c, top = 1) => { const W = w / 2, E = d / 2, P = (i, j, k) => f(x + i * W * (j ? top : 1), y + j * h, z + k * E * (j ? top : 1)); quad(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), c); if (f === own) quad(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), c); quad(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), c); quad(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), c); quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), c); };
  const roof = (f, x, y, z, w, h, d, c) => { const W = w / 2, E = d / 2; quad(f(x - W, y, z + E), f(x + W, y, z + E), f(x + W, y + h, z), f(x - W, y + h, z), c); quad(f(x + W, y, z - E), f(x - W, y, z - E), f(x - W, y + h, z), f(x + W, y + h, z), c); tri(f(x + W, y, z + E), f(x + W, y, z - E), f(x + W, y + h, z), c); tri(f(x - W, y, z - E), f(x - W, y, z + E), f(x - W, y + h, z), c); };
  const cone = (f, x, y, z, r0, r1, h, n, c) => { for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU, A = [Math.cos(p), Math.sin(p)], B = [Math.cos(q), Math.sin(q)]; quad(f(x + B[0] * r0, y, z + B[1] * r0), f(x + A[0] * r0, y, z + A[1] * r0), f(x + A[0] * r1, y + h, z + A[1] * r1), f(x + B[0] * r1, y + h, z + B[1] * r1), c); } };
  // the frame of something standing at an azimuth: its x runs to the right of who looks out from the bay, its z towards him
  const frame = (deg, R, y0 = 0) => { const s = Math.sin(deg * DEG), k = Math.cos(deg * DEG); return (x, y, z) => [C[0] + s * (R - z) - k * x, y0 + y, C[1] + k * (R - z) + s * x]; };

  const ROCK = [0.44, 0.27, 0.25], ROCK2 = [0.34, 0.2, 0.24], GREEN = [0.2, 0.34, 0.15], GREEN2 = [0.3, 0.4, 0.17], SAND = [0.72, 0.53, 0.34], STONE = [0.5, 0.32, 0.23], STONE2 = [0.36, 0.23, 0.2];
  // an island: the outline it always had (a few summits of their own steepness on a low shore), with a real front of spurs and gullies down to the water, so the light lies differently on it at every hour
  const isle = (from, to, H, seed, R, { shore = 0.13, deep = 0.3, flat = null } = {}) => {
    const peaks = Array.from({ length: 2 + (seed % 3) }, (_, i) => ({ c: 0.18 + 0.64 * hsh(seed * 7 + i * 13), h: i ? 0.38 + 0.45 * hsh(seed + i * 5) : 1, w: 0.22 + 0.3 * hsh(seed * 3 + i) }));
    const line = (t) => { if (t <= 0 || t >= 1) return 0; let v = shore * Math.sin(Math.PI * t) ** 0.5; for (const p of peaks) v = Math.max(v, p.h * clamp(1 - Math.abs(t - p.c) / p.w) ** 1.35); return 1.25 * H * Math.max(0, v * Math.min(1, t * 7, (1 - t) * 7) + (noise(t * 17 + seed) - 0.5) * 0.09 * Math.sin(Math.PI * t)); };
    const wide = Math.abs(to - from) * DEG * R, E = Math.min(70, Math.max(wide * deep, H * 0.7)), nu = Math.round(clamp(wide / [haze > 0.3 ? 26 : 15, 6, 3.6][fine], 8, 64)), nv = [3, 6, 10][fine], g = [];
    const high = (t, v, x) => { const k = Math.sin(Math.PI * clamp(v * 0.5, 0, 1)) ** 0.9, spur = Math.abs(((noise2(x * 0.045 + seed, v * 1.4) * 2.2 + x * 0.03 + 40) % 1) * 2 - 1), h = line(t) * k * (0.74 + 0.36 * (spur + (1 - spur) * v)) + (noise2(x * 0.11 + seed * 3, v * 6) - 0.5) * H * 0.07 * Math.sin(Math.PI * v) * Math.min(1, line(t) / H * 4); return flat ? flat(h, t, v) : h; };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const jog = (q) => (i > 0 && i < nu && j > 0 && j < nv ? (hsh(i * 3.1 + j * 17.7 + seed + q) - 0.5) * 0.55 : 0), t = (i + jog(1)) / nu, v = (j + jog(2)) / nv, az = from + (to - from) * t, bow = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), x = t * wide, y = j === 0 ? -2.5 : high(t, v, x), q = at(az, R - E * (1 - v) * (0.25 + 0.75 * bow), y); q.k = y / H; g.push(q); }
    const N = nu + 1, face = (p, q, r) => { if (from > to) [q, r] = [r, q]; a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b).normalize(); const up = a.y, hi = (p[1] + q[1] + r[1]) / 3, e = hsh(p[0] * 0.31 + q[2] * 0.17 + seed); let c = hi < 1.6 ? SAND : up > 0.62 + 0.14 * (e - 0.5) && hi < H * 0.8 ? mix(GREEN, GREEN2, e) : mix(ROCK2, ROCK, e); tri(p, q, r, mix(c, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.85], hsh(e * 91))); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = g[j * N + i], q = g[j * N + i + 1], r = g[(j + 1) * N + i + 1], s = g[(j + 1) * N + i]; if (hsh(i + j * 9 + seed) < 0.5) { face(p, r, q); face(p, s, r); } else { face(p, s, q); face(q, s, r); } }
    return { high: (deg, v) => { const t = (deg - from) / (to - from); return high(t, v, t * wide); }, E, line };
  };
  for (const L of RANGES) { haze = L.haze; mist = L.mist; for (const [f, t, H, s] of L.isles) isle(f, t, H, s, L.R); }

  // ---------- the railway ----------
  haze = 0.05; mist = 2.2; const { R, y: Y, span } = RAIL;
  for (const [near, end, H, s] of ENDS) { const k = (t) => (near < end ? t : 1 - t); isle(Math.min(near, end), Math.max(near, end), H, s, R + 18, { shore: 0.5, deep: 0.5, flat: (h, t, v) => Math.max(h, (Y + 15 + 9 * hsh(Math.round(t * 20))) * smooth(0.1, 0.19, k(t)) * (1 - smooth(0.3, 0.55, k(t))) * smooth(0, 0.62, v)) }); }
  { const from = ENDS[0][0] + 3, to = ENDS[1][0] - 3.6, n = Math.round((from - to) * DEG * R / span), da = (from - to) / n, W = 2.6, seg = fine ? 8 : 4, house = (d) => d < RAIL.town[1] - 1.2 && d > RAIL.town[0] + 1.2;
    for (let i = 0; i < n; i++) {
      const d0 = from - da * i, d1 = d0 - da, half = da / 2, c = mix(STONE, STONE2, hsh(i * 3.3) * 0.5), big = i % 5 === 0, pw = big ? 0.19 : 0.13, P = (d, y, z) => at(d, R - z, y);   // (pw: a pier's half width, a part of the span)
      // the deck, its wall on both sides
      quad(P(d0, Y - 1.5, W), P(d1, Y - 1.5, W), P(d1, Y + 1.1, W), P(d0, Y + 1.1, W), c); quad(P(d1, Y + 0.2, -W), P(d0, Y + 0.2, -W), P(d0, Y + 1.1, -W), P(d1, Y + 1.1, -W), c);   // (nobody ever gets behind it: only the sides one sees from the bay)
      quad(P(d0, Y + 0.2, W), P(d1, Y + 0.2, W), P(d1, Y + 0.2, -W), P(d0, Y + 0.2, -W), STONE2);
      { const z = W + 0.35; quad(P(d0, Y - 1.5, z), P(d1, Y - 1.5, z), P(d1, Y - 0.9, z), P(d0, Y - 0.9, z), [c[0] * 1.15, c[1] * 1.15, c[2] * 1.15]); quad(P(d0, Y - 0.9, z), P(d1, Y - 0.9, z), P(d1, Y - 0.9, W), P(d0, Y - 0.9, W), c); }
      if (house((d0 + d1) / 2)) continue;   // (past the houses it runs on the ground)
      const rr = (0.5 - pw) * span, top = Y - 2.6, y0 = top - rr, A = (k) => { const e = Math.PI * k / seg; return [d0 - half + (Math.cos(e) * (0.5 - pw)) * da, y0 + Math.sin(e) * rr]; };
      for (let k = 0; k < seg; k++) { const [p, yp] = A(k), [q, yq] = A(k + 1); quad(P(p, yp, W), P(q, yq, W), P(q, Y - 1.5, W), P(p, Y - 1.5, W), c); quad(P(q, yq, W), P(p, yp, W), P(p, yp, -W), P(q, yq, -W), STONE2); }
      // the pier at d0, wider at its foot, with a ledge where the arches spring from
      const w = pw * da, foot = 1.35, L = [[d0 + w, d0 - w, y0, Y - 1.5, 1]]; for (const [l, r, , yt] of L) { quad(P(l, y0, W), P(r, y0, W), P(r, yt, W), P(l, yt, W), c); }
      const B = (e, y, z) => P(d0 - e * w * (y < y0 - 0.1 ? foot : 1.12), y, z * (y < y0 - 0.1 ? 1.5 : 1.15)); for (const [y1, y2] of [[-3, y0]]) { quad(B(-1, y1, W), B(1, y1, W), B(1, y2, W), B(-1, y2, W), mix(c, STONE2, 0.35)); quad(B(1, y1, W), B(1, y1, -W), B(1, y2, -W), B(1, y2, W), c); quad(B(-1, y1, -W), B(-1, y1, W), B(-1, y2, W), B(-1, y2, -W), c); }
      if (big) { const f = frame(d0, R); box(f, 0, y0, W + 0.5, span * 0.2, Y + 1.9 - y0, 1.3, c); glow = 3; box(f, 0, Y + 2.1, W + 0.5, 1.5, 1.9, 1.5, [1.0, 0.62, 0.25]); LIT.push([...f(0, Y + 3, W + 2), 5.5]); glow = 0; }
    }
    // the mouths of the two tunnels, and the rock that closes over them
    for (const [d, s] of [[from + 0.1, 1], [to - 0.1, -1]]) { const f = frame(d, R); box(f, 0, Y - 3, 0, 5, 15, 13, STONE2, 0.9); box(f, 0, Y + 12, 0, 6.2, 1.4, 14, STONE); box(f, -s * 2.6, Y, 0, 0.3, 9, 6.2, [0.015, 0.01, 0.02]); }
  }

  // ---------- the island with people ----------
  const [t0, t1] = RAIL.town, T = isle(t0 - 3, t1 + 3, 30, 61, R + 24, { shore: 0.42, deep: 0.62, flat: (h, t, v) => { const in_ = smooth(0.06, 0.2, t) * smooth(0.06, 0.2, 1 - t), slope = 1.5 + (Y - 3) * smooth(0.12, 0.62, v); return Math.min(h * (1 - in_ * 0.8) + slope * in_ * 0.8, Y - 1.2 + 22 * smooth(0.88, 1, v)); } });
  // the ground under a spot z in front of its back line
  const ground = (d, z) => { const t = (d - t0 + 3) / (t1 - t0 + 6), bow = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); return T.high(d, clamp(1 - z / (T.E * (0.25 + 0.75 * bow)))); };
  { const WALL = [[0.84, 0.62, 0.4], [0.78, 0.33, 0.22], [0.82, 0.54, 0.2], [0.34, 0.56, 0.56], [0.84, 0.76, 0.66]], TILE = [[0.56, 0.18, 0.12], [0.46, 0.15, 0.14], [0.62, 0.26, 0.14]];
    const wins = (f, x, y, z, w, h, k) => { const nx = Math.max(1, Math.round(w / 2.4)), ny = Math.max(1, Math.round(h / 3)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const e = hsh(k * 7.7 + i * 3.1 + j * 5.3); if (e < (fine ? 0.22 : 0.5)) continue; glow = 1 + 0.97 * hsh(k * 3.3 + i * 9.1 + j * 2.7); const X = x + ((i + 0.5) / nx - 0.5) * w * 0.86, Yy = y + (j + 0.32) * (h / ny), ww = 0.8, hh = 1.0; quad(f(X - ww, Yy, z), f(X + ww, Yy, z), f(X + ww, Yy + hh * 1.6, z), f(X - ww, Yy + hh * 1.6, z), [0.16 + e * 0.02, 0.13, 0.17]); glow = 0; } };
    // three rows of houses up the slope, the railway runs behind the second
    const ROWS = [[14, 47, 5, 0], [11, 35, 6, 0], [8, 2, 6, Y]], sz = [0.6, 0.9, 1][fine]; let k = 0;
    for (const [n0, z, h0, y_] of ROWS) { const n = Math.round(n0 * (fine ? 1 : 0.62)), in__ = z > 40 ? 1.8 : z > 20 ? 2.9 : 4.3, lo = t0 + in__, hi = t1 - in__; for (let i = 0; i < n; i++) { k++; const d = lo + (hi - lo) * (i + 0.5 + (hsh(k) - 0.5) * 0.5) / n, f = frame(d, R + 24), zz = z + (hsh(k * 1.7) - 0.5) * 4, w = 4.6 + 3.4 * hsh(k * 2.3), mid = 1 - Math.abs(2 * (d - lo) / (hi - lo) - 1), h = h0 * (0.6 + 0.45 * hsh(k * 3.9) + (z > 40 ? 0.15 : 0.5) * clamp(mid * 1.3)), e = 5.5, zc = z === 2 ? 12 : zz; if (z === 2 && Math.abs(d - (t0 + t1) / 2) < 1.6) continue; const y = z === 2 ? y_ : Math.max(1.5, ground(d, zc + 2)) + 0.3; box(f, 0, y - 6, zc, w, h + 6, e, WALL[k % 5]); roof(f, 0, y + h, zc, w * 1.12, 2.2 + 1.2 * hsh(k * 5), e * 1.2, TILE[k % 3]); wins(f, 0, y, zc + e / 2 + 0.5, w, h, k); } }
    // the church on top, the quay with its lamps, a few pines
    { const f = frame((t0 + t1) / 2 + 0.4, R + 24); box(f, 0, Y - 4, 8, 7, 12, 11, WALL[4]); roof(f, 0, Y + 8, 8, 7.6, 4, 12.4, TILE[0]); box(f, 5.6, Y - 4, 10, 4.2, 23, 4.2, WALL[4]); cone(f, 5.6, Y + 19, 10, 3.2, 0.05, 7, 4, TILE[1]); glow = 3; box(f, 5.6, Y + 14, 12.2, 1.5, 2.4, 0.2, [1, 0.6, 0.25]); glow = 0; wins(f, 0, Y, 13.6, 6, 6, 77); }
    { const f = frame((t0 + t1) / 2, R + 24), len = (t1 - t0 - 5) * DEG * R; box(f, 0, -3, 53, len, 4, 5, STONE2); box(f, len * 0.33, -3, 62, 5, 4, 16, STONE2); glow = 3; for (let i = 0; i < 7; i++) box(f, (i / 6 - 0.5) * len * 0.92, 3.9, 54.5, 0.8, 0.9, 0.8, [1, 0.66, 0.3]); for (let i = 0; i < 7; i++) LIT.push([...f((i / 6 - 0.5) * len * 0.92, 4.4, 56), 4.6]); glow = 0; for (let i = 0; i < 7; i++) box(f, (i / 6 - 0.5) * len * 0.92, 1, 54.5, 0.22, 3, 0.22, [0.08, 0.06, 0.08]); }
    for (let i = 0; i < [8, 16, 30][fine]; i++) { const d = t0 - 1.5 + (t1 - t0 + 3) * hsh(i * 2.9 + 4), v = 0.78 + 0.2 * hsh(i * 7.1), y = T.high(d, v), f = frame(d, R + 24 - T.E * (1 - v) * 0.8); if (y > 3) cone(f, 0, y - 1, 0, 1.7 * sz + 0.5, 0.05, 7 + 4 * hsh(i), 5, [0.09, 0.2, 0.12]); }
  }
  // its lighthouse, on a rock of its own beside it
  const LAMP = at(t0 - 6.2, R - 10, 31.5);
  { isle(t0 - 9.2, t0 - 3.4, 8, 64, R - 4, { shore: 0.8, deep: 0.5 }); const f = frame(t0 - 6.2, R - 10); for (let i = 0; i < 4; i++) cone(f, 0, 5 + i * 6, 0, 3.3 - i * 0.4, 2.9 - i * 0.4, 6, fine ? 10 : 7, i % 2 ? [0.72, 0.13, 0.1] : [0.9, 0.86, 0.8]); cone(f, 0, 29, 0, 2.9, 2.9, 0.7, 10, [0.12, 0.1, 0.14]); glow = 3; cone(f, 0, 29.7, 0, 1.4, 1.4, 3.2, 8, [1.0, 0.8, 0.42]); glow = 0; cone(f, 0, 32.9, 0, 2.1, 0.05, 2.3, 8, [0.72, 0.13, 0.1]); }

  // ---------- what moves: each part in a slot of its own, its frame x ahead, y up, z to the side ----------
  mist = 0.01;
  // the train: an engine with its chimney and five cars, 1 is the engine
  for (let i = 1; i <= TRAIN; i++) { slot = i; const L = CAR - 1.2, red = [0.62, 0.1, 0.09], cream = [0.9, 0.78, 0.56], dark = [0.07, 0.06, 0.08];
    if (i === 1) { box(own, -4, 1.2, 0, 6, 5.6, 4.2, red); box(own, -4, 6.8, 0, 7, 0.6, 5, dark); box(own, 3, 1.2, 0, 8, 3.6, 3.4, dark); cone(own, 5.4, 4.8, 0, 0.7, 1.2, 2.8, 8, dark); box(own, 0.9, 4.8, 0, 1.6, 1.1, 1.6, [0.75, 0.5, 0.14]); glow = 3; box(own, 7.1, 3.3, 0, 0.3, 1.2, 1.2, [1, 0.85, 0.5]); glow = 4; for (const z of [2.14, -2.14]) { const s = Math.sign(z); quad(own(-4 - s * 1.5, 3.8, z), own(-4 + s * 1.5, 3.8, z), own(-4 + s * 1.5, 5.8, z), own(-4 - s * 1.5, 5.8, z), [1, 0.6, 0.25]); } glow = 0; }
    else { box(own, 0, 1.2, 0, L, 2.3, 4.2, red); box(own, 0, 3.5, 0, L, 2.4, 4.2, cream); box(own, 0, 5.9, 0, L * 1.02, 0.7, 4.5, dark, 0.94); glow = 1.5; for (const z of [2.16, -2.16]) { const s = Math.sign(z); for (let k = 0; k < 5; k++) { const X = (k - 2) * L / 5.3; quad(own(X - s * 0.95, 3.7, z), own(X + s * 0.95, 3.7, z), own(X + s * 0.95, 5.5, z), own(X - s * 0.95, 5.5, z), [0.13, 0.13, 0.18]); } } glow = 0; }
    for (const x of [-4.4, 4.4]) box(own, x, 0.2, 0, 3, 1.2, 3, dark); }
  // its smoke: soft lumps (slots 8 to 21), the whale's splash (26 to 33)
  const ball = (r, c, seed) => { const G = new THREE.IcosahedronGeometry(r, fine ? 1 : 0).toNonIndexed().attributes.position; for (let i = 0; i < G.count; i += 3) { const P = [0, 1, 2].map((k) => { const v = [G.getX(i + k), G.getY(i + k), G.getZ(i + k)], q = 1 + 0.16 * Math.sin(v[0] * 5 / r + seed) * Math.sin(v[1] * 4 / r + seed); return v.map((e) => e * q); }); tri(P[0], P[1], P[2], c); } };
  for (let i = 0; i < 14; i++) { slot = 8 + i; ball(1, [0.5, 0.47, 0.5], i); } for (let i = 0; i < 8; i++) { slot = 26 + i; ball(1, [0.95, 0.97, 1.0], i * 3); }
  // the boats (22 to 25): a hull, a small house on it, a mast with its lamp, a sail
  for (let i = 0; i < 4; i++) { slot = 22 + i; const c = [[0.12, 0.3, 0.46], [0.6, 0.14, 0.1], [0.14, 0.38, 0.28], [0.8, 0.55, 0.16]][i], K = (x, y, z) => own(x, y, z * (1 - 0.75 * smooth(1, 5.4, Math.abs(x)) * (x > 0 ? 1 : 0.35))); for (const [x0, x1] of [[-4.6, -1], [-1, 2], [2, 5.6]]) for (const s of [1, -1]) { const e = [K(x0, -0.5, s * 1.3), K(x1, -0.5, s * 1.3), K(x1, 1.7 + (x1 > 5 ? 0.9 : 0), s * 1.7), K(x0, 1.7, s * 1.7)]; if (s > 0) quad(...e, c); else quad(e[1], e[0], e[3], e[2], c); } quad(K(-4.6, 1.5, 1.6), K(5.6, 1.9, 1.6), K(5.6, 1.9, -1.6), K(-4.6, 1.5, -1.6), [0.5, 0.34, 0.2]); quad(K(-4.6, -0.5, -1.3), K(-4.6, -0.5, 1.3), K(-4.6, 1.7, 1.7), K(-4.6, 1.7, -1.7), c); box(own, -2.4, 1.6, 0, 2.6, 2.3, 2.2, [0.88, 0.84, 0.76]); box(own, -2.4, 3.9, 0, 3.1, 0.3, 2.6, c); box(own, 0.6, 1.6, 0, 0.25, 8, 0.25, [0.3, 0.18, 0.1]); const S_ = [0.95, 0.86, 0.7]; tri(own(0.8, 2.6, 0), own(4.9, 2.9, 0), own(0.8, 9.2, 0), S_, [0, 0.3, 0.95]); tri(own(0.5, 2.8, 0), own(0.5, 8.6, 0), own(-3.6, 4.6, 0), [0.85, 0.5, 0.34], [0, 0.3, 0.95]); glow = 3; box(own, 0.6, 9.6, 0, 0.8, 0.8, 0.8, [1, 0.7, 0.35]); glow = 0; }
  // the whale (34): dark above, pale below, its fins and its tail
  { slot = 34; const S = [[-8, 0.25], [-6.4, 0.7], [-3.5, 1.7], [0, 2.5], [3.5, 2.6], [6.4, 1.9], [8, 0.6]], n = 8, P = (k, e) => { const [x, r] = S[k], A = e / n * TAU; return own(x, Math.cos(A) * r * 0.95 - (k > 3 ? 0.2 : 0), Math.sin(A) * r); }, dark = [0.09, 0.13, 0.22], pale = [0.72, 0.76, 0.8]; for (let k = 0; k < S.length - 1; k++) for (let e = 0; e < n; e++) quad(P(k, e), P(k, e + 1), P(k + 1, e + 1), P(k + 1, e), e >= 3 && e <= 4 && k > 1 ? pale : dark); for (const s of [1, -1]) { for (const f of [0, 1]) { const A = own(3.4, -0.8, s * 2), B = own(-0.4, -1.4, s * 5.4), G = own(1.4, -0.9, s * 2), E = own(-7.6, 0, 0), F = own(-10.4, 0.5, s * 3), H = own(-8.8, 0.1, 0); if (f) { tri(A, B, G, dark); tri(E, F, H, dark); } else { tri(A, G, B, dark); tri(E, H, F, dark); } } } }
  // two sails that go round slowly, by day and by night (35, 36)
  for (let i = 0; i < 2; i++) { slot = 35 + i; tri(own(-0.2, 0.9, 0), own(3, 0.9, 0), own(-0.2, 7.2, 0), [0.96, 0.9, 0.8], [0, 0.2, 0.98]); tri(own(-0.7, 1.1, 0), own(-0.7, 5.6, 0), own(-2.8, 1.1, 0), [0.8, 0.28, 0.2], [0, 0.2, 0.98]); box(own, 0.2, -0.5, 0, 6.6, 1.3, 1.6, [0.26, 0.14, 0.12], 1.1); glow = 3; box(own, -0.45, 7.3, 0, 0.5, 0.5, 0.5, [1, 0.8, 0.5]); glow = 0; }
  slot = 0;

  const g = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', pos, 3], ['normal', nor, 3], ['aC', col, 3], ['aP', par, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, k));
  const uM = { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(0, -900, 0, 0)) }, uK = { value: Array.from({ length: SLOTS }, () => new THREE.Vector3(0, 1, 0)) };   // (where, turned how; pitch, size, how dark)
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uDark: U.uDark, uM, uK, uS: D.uS, uSun: D.uSun, uLightAt: D.uLightAt, uLight: D.uLight, uAmb: D.uAmb, uGnd: D.uGnd, uHaze: D.uHaze, uGlow: D.uGlow, uLamp: D.uLamp, uHour: D.uHour },
    vertexShader: `attribute vec3 aC; attribute vec4 aP; uniform vec4 uM[${SLOTS}]; uniform vec3 uK[${SLOTS}]; varying vec3 vC, vN, vP; varying vec3 vQ;
      void main() { vec3 p = position, n = normal; int s = int(aP.z + 0.5); vC = aC;
        if (s > 0) { vec4 m = uM[s]; vec3 k = uK[s]; float c = cos(k.x), q = sin(k.x); p *= k.y; p.xy = mat2(c, q, -q, c) * p.xy; n.xy = mat2(c, q, -q, c) * n.xy; c = cos(m.w); q = sin(m.w); p.xz = mat2(c, q, -q, c) * p.xz; n.xz = mat2(c, q, -q, c) * n.xz; p += m.xyz; vC *= 1.0 - k.z; }
        vN = n; vP = p; vQ = vec3(aP.xy, aP.w); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vC, vN, vP, vQ; uniform float uTime, uDark, uLamp, uHour; uniform vec3 uSun, uLightAt, uLight, uAmb, uGnd, uHaze, uGlow;
      #include <common>
      ${NOISE}
      ${SKYC}
      void main() {
        vec3 n = normalize(vN), v = normalize(vP - cameraPosition); if (dot(n, v) > 0.0 && vQ.z < 0.5) n = -n;
        // (by day the sun mostly stands over the sea: what looks this way would lie in its own shade all day, so the light comes half from behind him)
        float l = max(0.0, dot(n, normalize(uLightAt - v * 0.75 * (smoothstep(0.1, 0.4, uSun.y) + 0.8 * smoothstep(-0.05, -0.15, uSun.y))))); vec3 c = vC * (uLight * l * 0.39 + mix(uGnd, uAmb, 0.5 + 0.5 * n.y) * 0.5);
        // a lit edge against a low sun: what stands before it burns along its outline
        float low = exp(-max(0.0, uSun.y) * 5.0), to = max(0.0, dot(v, uSun));
        float night = smoothstep(0.35, 0.9, uLamp), h = uHour < 12.0 ? uHour + 24.0 : uHour, e = fract(vQ.z);
        if (vQ.z > 3.5) c = vC * 1.1; else if (vQ.z > 2.5) c = mix(c, vC * 1.5, night); else if (vQ.z > 0.5) { float bed = (1.0 - smoothstep(0.0, 0.04, h - 22.6 - 5.0 * e)) + smoothstep(0.0, 0.04, h - 28.6 - e); c = mix(c, vec3(1.0, 0.56, 0.2) * (0.75 + 0.4 * e), night * clamp(abs(e - 0.5) < 0.001 ? 1.0 : bed, 0.0, 1.0)); }
        // the air before it: the far haze, warmer towards the sun, and the mist that lies on the water
        vec3 air = mix(uHaze, skyc(0.07), 0.5) * 0.92 + uGlow * low * pow(to, 10.0) * 0.45; c = mix(c, air, vQ.x);
        float w = ns(vP.xz * 0.035 + vec2(uTime * 0.02, 0.0)), top = vQ.y * (0.45 + 1.1 * w); c = mix(c, mix(uHaze * 0.72, air, 0.4), 0.6 * exp(-pow(max(vP.y + 0.3, 0.0) / top, 1.6)));
        gl_FragColor = vec4(c * (1.0 - 0.45 * uDark), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = 'far';
  // the lighthouse's light: two long soft beams that go round, and its flash when one of them looks at him
  const beam = (() => {
    const B = 250, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0, 0, -1, 1, 1, -1, 1, 1, 1, 1, 0, 1, 1, -1, -1, 2, 1, -1, 2, 1, 1, 2, -1, 1, 2], 3)); q.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
    const o = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uSec: { value: 0 }, uStar: D.uStar, uAt: { value: new THREE.Vector3(...LAMP) } },
      vertexShader: `uniform float uSec; uniform vec3 uAt; varying vec3 vU; varying float vF; void main() { vU = position; float a = uSec * 0.52; vec2 d = vec2(sin(a), cos(a)); vec3 to = cameraPosition - uAt; float L = length(to); to /= L; vF = pow(abs(dot(d, normalize(to.xz))), 90.0);
        if (position.z < 1.5) { if (position.z > 0.5) d = -d; vec3 x = normalize(vec3(d.x, 0.035, d.y)), s = normalize(cross(x, to)); vF = 1.0 - 0.6 * smoothstep(0.9, 1.0, abs(dot(x, to))); gl_Position = projectionMatrix * modelViewMatrix * vec4(uAt + x * position.x * ${B}.0 + s * position.y * (0.8 + position.x * 8.0), 1.0); }
        else { vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), to)), u = cross(to, r); gl_Position = projectionMatrix * modelViewMatrix * vec4(uAt + to * 4.0 + (r * position.x + u * position.y) * (5.0 + 20.0 * vF), 1.0); } }`,
      fragmentShader: `varying vec3 vU; varying float vF; uniform float uStar; void main() { float k = smoothstep(0.5, 0.95, uStar), a; if (vU.z < 1.5) { float l = clamp(1.0 - vU.x / 0.72, 0.0, 1.0), e = 1.0 - vU.y * vU.y; a = l * l * e * e * e * 0.17 * vF; } else { float d = length(vU.xy); a = d > 1.0 ? 0.0 : (pow(1.0 - d, 3.0) * 0.6 + 0.7 * exp(-d * d * 40.0)) * (0.35 + 1.1 * vF); } gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * a * k, 1.0);
        #include <colorspace_fragment>
      }` })); o.frustumCulled = false; o.renderOrder = 2; o.name = 'far light'; return o;
  })();
  m.add(beam);
  const MOVE = 7, balls = (() => { const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); // each lamp twice: the soft ball round it and its long broken streak on the water towards him; the last MOVE of them go with the boats, the sails and the train
    const all = [...LIT, [...LAMP, 7], ...Array.from({ length: MOVE }, () => [0, -900, 0, 1])], A = new THREE.InstancedBufferAttribute(new Float32Array([...all, ...all].flat()), 4).setUsage(THREE.DynamicDrawUsage); q.setAttribute('aL', A); q.setAttribute('aW', new THREE.InstancedBufferAttribute(new Float32Array([...all.map(() => 0), ...all.map(() => 1)]), 1)); q.instanceCount = all.length * 2;
    const o = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamp: D.uLamp, uTime: U.uTime }, vertexShader: `attribute vec4 aL; attribute float aW; varying vec2 vU; varying float vW, vD; void main() { vU = position.xy; vW = aW; vD = 0.0; vec4 p = viewMatrix * vec4(aL.xyz, 1.0); p.xy += position.xy * aL.w;
        if (aW > 0.5) { vec2 to = aL.xz - cameraPosition.xz; float L = length(to), eh = max(0.5, cameraPosition.y), m = L * eh / (eh + aL.y), e = mix(m * 0.5, min(L * 0.96, m * 2.6 + 30.0), position.y * 0.5 + 0.5); to /= L; vD = e; vec2 q = cameraPosition.xz + to * e + vec2(-to.y, to.x) * position.x * (0.35 + e * 0.0032 * sqrt(aL.w)); p = viewMatrix * vec4(q.x, aL.y < -100.0 ? -900.0 : 0.3, q.y, 1.0); }
        gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec2 vU; varying float vW, vD; uniform float uLamp, uTime; void main() { float a;
        if (vW > 0.5) { float s = log(vD) * 15.0, w = vU.x + 0.35 * sin(s * 1.7 + uTime * 1.3) * (1.0 - 0.5 * vU.y), e = max(0.0, 1.0 - w * w); a = e * (1.0 - vU.y * vU.y) * (0.45 + 0.55 * sin(s * 2.3 - uTime * 1.9 + 2.0 * sin(s * 0.9 + uTime * 0.7))) * 0.1 * smoothstep(1.0, 0.2, vU.y); }
        else { float d = length(vU); if (d > 1.0) discard; a = pow(1.0 - d, 3.0) * 0.6 + 0.7 * exp(-d * d * 30.0); }
        gl_FragColor = vec4((vW > 0.5 ? vec3(1.0, 0.42, 0.09) : vec3(1.0, 0.6, 0.25)) * max(a, 0.0) * smoothstep(0.4, 1.0, uLamp), 1.0);
        #include <colorspace_fragment>
      }` })); o.frustumCulled = false; o.renderOrder = 2; o.name = 'far lamps'; return o; })();
  m.add(balls);

  const aL = balls.geometry.attributes.aL, half_ = aL.count / 2, lit = (i, p, y, r) => { for (const k of [half_ - MOVE + i, 2 * half_ - MOVE + i]) aL.setXYZW(k, p ? p[0] : 0, p ? p[1] + y : -900, p ? p[2] : 0, r); aL.needsUpdate = true; };
  const put = (i, x, y, z, yaw = 0, pitch = 0, size = 1, dark = 0) => { uM.value[i].set(x, y, z, yaw); uK.value[i].set(pitch, size, dark); }, gone = (i) => uM.value[i].set(0, -900, 0, 0);
  const railAt = (s) => { const d = along(s); return at(d, RAIL.R, Y + 0.2); }, headed = (deg, way) => Math.atan2(Math.sin(deg * DEG), -Math.cos(deg * DEG)) + (way < 0 ? Math.PI : 0);   // (the way +x looks at an azimuth, to the right)
  m.onBeforeRender = () => {
    const t = NOW.sec, h = NOW.h; beam.visible = D.uStar.value > 0.5; balls.visible = D.uLamp.value > 0.4; beam.material.uniforms.uSec.value = t % (TAU / 0.52 * 100);
    const Tr = trainAt(t); for (let i = 0; i < TRAIN; i++) { const s = Tr.s - Tr.way * i * CAR, lost = s < 8 || s > LONG - 8; if (lost) { gone(i + 1); continue; } const p = railAt(s), shake = Tr.still > 0 && Tr.still < 1 ? 0.15 * Math.sin(t * 30 + i) : 0; put(i + 1, p[0], p[1] + shake, p[2], headed(along(s), Tr.way)); if (i === 0 && balls.visible) lit(6, p, 4, 9); }
    if (balls.visible && (Tr.s < 8 || Tr.s > LONG - 8)) lit(6, null, 0, 1);
    for (let i = 0; i < 14; i++) { const life = 7 + 9 * Tr.still, u = (t / life + i / 14) % 1, A = u * life, was = trainAt(t - A), s = was.s + was.way * 5.4; if (s < 12 || s > LONG - 12 || (Tr.still > 0.5 ? hsh(i) < 0 : false)) { gone(8 + i); continue; } const p = railAt(s), k = (2.0 + (4.2 + 2.0 * was.still) * Math.sqrt(u)) * (1 - smooth(0.66, 1, u)); put(8 + i, p[0] + A * 0.9 + Math.sin(i * 5) * u * 2, p[1] + 7.5 + A * (1.9 + 0.7 * was.still) - u * u * 3, p[2] + Math.cos(i * 3) * u * 2, i + u, 0, k, 0.62 * was.still); }
    for (let i = 0; i < 4; i++) { const q = boatAt(i, h), p = at(q.az, q.R + Math.sin(t * 0.05 + i * 2) * 2), rock = Math.sin(t * 1.1 + i * 1.9) * 0.05; put(22 + i, p[0], -0.1 + Math.sin(t * 0.9 + i) * 0.15, p[2], q.go ? headed(q.az, -q.out) : q.rest ? headed(q.az, 1) + 0.3 * i : headed(q.az, i % 2 ? 1 : -1) + Math.sin(t * 0.07 + i) * 0.35, rock, 1.15); if (balls.visible) lit(i, p, 8.5, 3.6); }
    for (let i = 0; i < 2; i++) { const way = [0.0016, -0.0012][i], d = [96, -62][i] + t * way / DEG, e = ((d % 360) + 540) % 360 - 180, p = at(e, [188, 214][i], -0.1); put(35 + i, p[0], p[1], p[2], headed(e, way > 0 ? -1 : 1), Math.sin(t * 0.8 + i) * 0.04); if (balls.visible) lit(4 + i, p, 7.5, 3); }
    const W = whaleAt(t); if (!W) { gone(34); for (let i = 0; i < 8; i++) gone(26 + i); } else {
      const u = W.u, across = (u * 26 - 13) * W.way / (W.R * DEG), p = at(W.az - across, W.R); if (u < 1.05) put(34, p[0], -7 + 44 * u * (1 - u) * 1.05, p[2], headed(W.az, W.way), 1.15 - 2.3 * u, 1.15); else gone(34);
      for (let i = 0; i < 8; i++) { const late = i < 3 ? 0.02 : 0.86, k = (u - late) / (i < 3 ? 0.5 : 0.95); if (k < 0 || k > 1) { gone(26 + i); continue; } const a_ = i * 2.4, side = i < 3 ? -13 : 12, q = at(W.az - side * W.way / (W.R * DEG), W.R); put(26 + i, q[0] + Math.cos(a_) * 5 * k, -0.6 + (i < 3 ? 9 : 22) * k * (1 - k), q[2] + Math.sin(a_) * 5 * k, i, 0, (i < 3 ? 1.2 : 2.3) * (1 - k * 0.7)); } }
  };
  return m;
}

// The way the red plane goes, in the bay's metres: a pure function of the time, so every page has it at the same spot. Its nose is +z of its own; yaw as everywhere (0 looks along +z), roll plus = the right wing down.
//   ground(tau) while people bet (tau -1..8: it comes in from the sea, rolls to the land's end, turns, warms up) · flight(t) · away(how, a, t) a seconds after it went
export const DECK = 0.957, HEAD = 0.16, REV = 5.4;     // the strip's height and direction; from when on it stands and warms up
const ax = [Math.sin(HEAD), Math.cos(HEAD)], P0 = [-13.98, 14.9], LONG = 9.6;             // where it turns and starts from; from there to the rail at the sea's end
export const strip = (u, lat = 0) => [P0[0] + ax[0] * u + ax[1] * lat, P0[1] + ax[1] * u - ax[0] * lat], onStrip = (x, z) => { const X = x - P0[0], Z = z - P0[1]; return [X * ax[0] + Z * ax[1], X * ax[1] - Z * ax[0]]; };
export const MID = [3, 41];                                                               // the middle of the big rounds
const first = [strip(0), strip(5), strip(10), [-11.3, 31], [-12.2, 38], [-16.2, 45], [-23.5, 48.5], [-30.5, 45.5], [-34, 38], [-31.5, 30], [-24.5, 25], [-14, 21.5], [-2, 19.2]];
const lap = [[12, 19], [25, 21.5], [35, 29], [39, 40], [36, 52], [27, 61.5], [12, 66.5], [-4, 66.5], [-18, 62], [-28, 54], [-32.5, 43], [-29.5, 32], [-20, 24], [-7, 20]];
const PTS = first.slice(); for (let k = 0; k < 7; k++) for (const [x, z] of lap) { const g = 1 + k * 0.09; PTS.push([MID[0] + (x - MID[0]) * (x < 0 ? 1 : g), z < MID[1] ? MID[1] + (z - MID[1]) * (1 + k * 0.01) : MID[1] + (z - MID[1]) * (g + k * 0.05)]); }
// the line through them, a point every STEP metres
const STEP = 0.25, LINE = []; { const at = (i) => PTS[Math.max(0, Math.min(PTS.length - 1, i))]; let last = null, left = 0; for (let i = 0; i < PTS.length - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let k = 0; k < 200; k++) { const t = k / 200, q = [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); if (!last) { LINE.push(q); last = q; continue; } let l = Math.hypot(q[0] - last[0], q[1] - last[1]); while (l + left >= STEP) { const u = (STEP - left) / l; last = [last[0] + (q[0] - last[0]) * u, last[1] + (q[1] - last[1]) * u]; LINE.push(last); left = 0; l = Math.hypot(q[0] - last[0], q[1] - last[1]); } left += l; last = q; } } }
const A = 4.4, V = 9.6, T1 = V / A, S1 = V * T1 / 2, UP = 5;                                // m/s2 on the strip, m/s in the air; where the wheels leave the planks
const go = (t) => (t < T1 ? A * t * t / 2 : S1 + V * (t - T1)), high = (s) => { const d = Math.max(0, s - UP), e = d * d / (d + 1.4); return 46 * (1 - Math.exp(-e / 118)) + 0.02 * e; };
const on = (s) => { const i = Math.max(0, Math.min(LINE.length - 2, Math.floor(s / STEP))), u = Math.min(1, s / STEP - i), a = LINE[i], b = LINE[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
export function flight(t, o = {}) {
  t = Math.max(0, t); const s = go(t), p = on(s), w = 1.6, q = on(s + w), b = on(Math.max(0, s - w)), f = on(s + 5), y1 = Math.atan2(q[0] - b[0], q[1] - b[1]), y2 = Math.atan2(f[0] - q[0], f[1] - q[1]), air = Math.min(1, high(s) / 3);
  o.x = p[0]; o.z = p[1]; o.y = DECK + high(s) + (s > UP ? Math.sin(t * 1.7) * 0.12 * air : 0); o.yaw = y1; o.pitch = Math.atan2(high(s + w) - high(Math.max(0, s - w)), 2 * w) * 0.9; o.roll = -Math.max(-0.85, Math.min(0.85, wrap(y2 - y1) * V * V / 5 / 9.8 * 1.5)) * air + Math.sin(t * 1.1) * 0.04 * air; o.v = t < T1 ? A * t : V; return o;
}
export function ground(tau, o = {}) {
  const T0 = 2.7, q = T0 - tau; let u, h = 0, lat = 0, yaw = HEAD + Math.PI; o.pitch = 0; o.roll = 0;
  const place = (q) => { const U = 8.2 + 9.6 * q + q * q * 1.15; return [U, -0.03 * Math.max(0, U - 11) ** 2]; };
  if (q > 0) { [u, lat] = place(q); const [u2, l2] = place(Math.max(0, q - 0.15)), a = strip(u, lat), b = strip(u2, l2); if (q > 0.15) yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); h = 14 * (q / 3.7) ** 1.35; o.pitch = -0.12 + 0.2 * sm(1 - q / 0.9); o.roll = lat ? 0.22 * sm(q / 2) : 0; o.v = 12; }
  else if (tau < 4.5) { const k = (tau - T0) / 1.8; u = 8.2 * (1 - k) ** 2; h = Math.abs(Math.sin(k * 11)) * 0.13 * Math.max(0, 1 - k * 2.2); o.pitch = 0.07 * (1 - k); o.v = 9 * (1 - k); }
  else { u = 0; const k = sm((tau - 4.5) / (REV - 4.5)); yaw = HEAD + Math.PI * (1 - k); o.v = tau < REV ? 0.6 : 0; }
  const p = strip(u, lat); o.x = p[0]; o.z = p[1]; o.y = DECK + h; o.yaw = yaw; return o;
}
// 0 into a cloud, 1 a bang and straight off, 2 a loop and away, 3 rolling over and over out to sea. t: how long it had flown. o.k: how much of it is left (small, far, or gone)
export const OUT = 1.9;
export function away(how, a, t, o = {}) {
  flight(t, o); const s = Math.sin(o.yaw), c = Math.cos(o.yaw), low = o.y - DECK < 4; let fx = s, fy = Math.sin(o.pitch), fz = c; o.k = 1 - sm((a - OUT * 0.6) / (OUT * 0.4));
  if (low) { const d = 9 * a + 24 * a * a; o.x += ax[0] * d - ax[1] * 1.9 * a * a; o.z += ax[1] * d + ax[0] * 1.9 * a * a; o.y += 1.5 * a + 5 * a * a; o.pitch = 0.35 * sm(a * 3); o.roll = Math.sin(a * 9) * 0.35 * sm(a); return o; }   // (it was still at the strip: roars off just over the sea)
  if (how === 0) { const d = V * a + 7 * a * a; o.x += fx * d; o.z += fz * d; o.y += -1.2 * Math.sin(Math.min(1, a / 0.8) * 3.14) + a; o.pitch = -0.3 * Math.sin(Math.min(1, a / 0.8) * 6.28); o.k = a < 0.75 ? 1 : 0; return o; }
  if (how === 2) { const L = 1.05, R = 4.6; if (a < L) { const q = sm(a / L * 0.5 + 0.0) * 2, w = (a / L + 0.0) * Math.PI * 2; void q; o.x += fx * (Math.sin(w) * R + a * 4); o.z += fz * (Math.sin(w) * R + a * 4); o.y += R * (1 - Math.cos(w)); o.pitch = w; o.roll = 0; return o; } a -= L; o.x += fx * 4.2; o.z += fz * 4.2; o.k = 1 - sm((a - 0.5) / 0.7); }
  // and off: out to sea and up, faster and faster
  const l0 = Math.hypot(fx, fz) || 1, k = sm(a * 1.6), tx = mix(fx / l0, 0.12, k), tz = mix(fz / l0, 1, k), l = Math.hypot(tx, tz) || 1, d = V * a + (how === 1 ? 46 : 30) * a * a; fx = tx / l; fz = tz / l; void fy;
  o.x += fx * d; o.z += fz * d; o.y += d * 0.34; o.yaw += wrap(Math.atan2(fx, fz) - o.yaw) * k; o.pitch = mix(o.pitch, 0.33, k); o.roll = how === 3 ? o.roll + a * 11 : o.roll * (1 - k); return o;
}

// THE STORM. Black; he falls, and a bolt strikes under him and stays standing: the bolt is the rail. Each strike lays the next stretch, kinked, somewhere else. Every flash shows who else is there: other
// dragons, nearer each time. A thin one comes in and bites the end of the bench; it goes on crooked, a clamp ticking. Pure: u is seconds from the dark.
import { ease } from '../way.js';
const PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const STRIKES = [1.0, 2.25, 3.5, 4.75, 6.0, 7.2], SEC = 8.3, BITE = 6.0, O = [6000, -200, 0], SPEED = 78;
const K = [[0, 0], [0, 0], [26, 9], [-21, -7], [24, -17], [-25, 6], [6, 20], [0, 6]], S = [-1, ...STRIKES, SEC + 0.6];
export function storm() {
  const raw = (u, q) => { let i = 0; while (i < S.length - 2 && u > S[i + 1]) i++; const k = cl((u - S[i]) / (S[i + 1] - S[i]), 0, 1); return K[i][q] + (K[i + 1][q] - K[i][q]) * k; }, at = (u, q) => { let e = 0; for (let i = -3; i <= 3; i++) e += raw(u + i * 0.035, q); return e / 7; };
  const line = (u, o = [0, 0, 0]) => { o[0] = O[0] + at(u, 0); o[1] = O[1] + at(u, 1); o[2] = O[2] - SPEED * u; return o; }, a = [0, 0, 0], b = [0, 0, 0];
  const seat = (u, o) => { line(u, a); line(u + 0.12, b); o.x = a[0]; o.y = a[1] + (u < STRIKES[0] ? 34 * (1 - (u / STRIKES[0]) ** 2) : 0) - (u > STRIKES[0] ? 0.07 * Math.exp(-(u - STRIKES[0]) * 9) : 0); o.z = a[2]; o.yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); o.yaw = PI + Math.atan2(Math.sin(o.yaw - PI), Math.cos(o.yaw - PI)) * 0.7; o.pitch = u < STRIKES[0] ? 0.12 : cl(-(b[1] - a[1]) / 14, -0.2, 0.2); o.roll = u > BITE ? 0.075 + 0.1 * Math.exp(-(u - BITE) * 4) * Math.cos((u - BITE) * 17) : 0; return o; };
  return {
    sec: SEC, doors: [[SEC, 1]], line, seat, alt: 'storm', strikes: STRIKES, bite: BITE, near: (u) => u > 1.2, gates: (u) => u > 2,
    rails: [[STRIKES[0], SEC]], hits: [[STRIKES[0], 'white', 1, 1], [STRIKES[1], 'violet'], [STRIKES[2], 'cyan'], [STRIKES[3], 'magenta'], [STRIKES[4], 'gold', 1.1, 1], [STRIKES[5], 'lime']],
    sounds: [[STRIKES[0], 'clunk'], ...STRIKES.map((t) => [t, 'bolt']), [4.4, 'growl', 0.8], [BITE - 0.35, 'wing', 0.7], [BITE, 'crack', 1.4], [BITE + 0.3, 'creak'], ...Array.from({ length: 5 }, (_, i) => [BITE + 0.6 + i * 0.36, 'tick'])],
    // the others: i 0 is the thin one that bites
    beasts(u, o) { const q = {}; seat(cl(u, 0, SEC), q); for (let i = 0; i < 5; i++) { const e = i % 2 ? 1 : -1, near = cl(u / 7, 0, 1), d = mix(150 + 40 * i, 24 + 13 * i, ease(near)), w = u * (0.7 + 0.13 * i) + i * 1.9; let x = q.x + e * d, y = q.y + 14 * Math.sin(w) + (i - 1.5) * 9, z = q.z - mix(130, 46 + 9 * i, near) - 16 * Math.cos(w * 0.7), size = 44 + 13 * i, yaw = PI - e * 0.35 + 0.3 * Math.sin(w); if (i === 0) { const k = ease((u - BITE + 1.1) / 1.05) * (1 - ease((u - BITE - 0.12) / 0.7)); x = mix(x, q.x + 9.2, k); y = mix(y, q.y + 0.4, k); z = mix(z, q.z - 0.5, k); size = 30; yaw = mix(yaw, PI * 1.5, k); if (u < BITE - 1.1) x = q.x + d; else if (u > BITE + 0.8) x = q.x + mix(9, 70, ease((u - BITE - 0.5) / 1.2)); } o[i] = { p: [x, y, z], yaw, pitch: 0.12 * Math.sin(w * 1.3), roll: 0.35 * Math.sin(w), size, beat: Math.sin(u * (5.5 - i * 0.5) + i) }; } return o; },
    does(u, o) { o.dark = 0; o.whip = 0; return o; }, arms: () => 1, howl: (u) => u > 0.3,
  };
}

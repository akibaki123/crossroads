// A long body bent along a line. The line is N spots, DS metres apart along her (s: 0 in the middle of her head, less toward the nose, more toward the tail), smooth between them. Pure: what happens
// (acts/) sets the spots, the bench reads them to ride on her, a look bends her along them (looks/dusk/dragon.js has the same sum in its shader).
export const N = 26, DS = 20, S0 = -80, TAIL = 400;
const UP = [0, 1, 0], clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const spots = () => new Float32Array(N * 4);                       // x y z of each, and how much she rolls there (rad)
// where s is: o.p the spot, o.T toward the tail, o.R to her right... seen from behind her head, o.U up out of her back
export function along(C, s, o) {
  const u = clamp((s - S0) / DS, 1, N - 2 - 1e-5), i = Math.floor(u), f = u - i, a = (1 - f) ** 3 / 6, b = (3 * f ** 3 - 6 * f * f + 4) / 6, c = (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, e = f ** 3 / 6, da = -((1 - f) ** 2) / 2, db = (3 * f * f - 4 * f) / 2, dc = (-3 * f * f + 2 * f + 1) / 2, de = f * f / 2, g = (k, q) => C[(i + k) * 4 + q], p = o.p, T = o.T;
  for (let q = 0; q < 3; q++) { p[q] = a * g(-1, q) + b * g(0, q) + c * g(1, q) + e * g(2, q); T[q] = da * g(-1, q) + db * g(0, q) + dc * g(1, q) + de * g(2, q); } const l = Math.hypot(T[0], T[1], T[2]) || 1; T[0] /= l; T[1] /= l; T[2] /= l;
  const w = a * g(-1, 3) + b * g(0, 3) + c * g(1, 3) + e * g(2, 3), U = [0, 0, 0], Z = C.ref || UP;
  // R = up x forward, U = forward x R, forward = -T   (up: C.ref, when she stands on her tail)
  const F = [-T[0], -T[1], -T[2]], R = [Z[1] * F[2] - Z[2] * F[1], Z[2] * F[0] - Z[0] * F[2], Z[0] * F[1] - Z[1] * F[0]], h = Math.hypot(...R) || 1; R[0] /= h; R[1] /= h; R[2] /= h; U[0] = F[1] * R[2] - F[2] * R[1]; U[1] = F[2] * R[0] - F[0] * R[2]; U[2] = F[0] * R[1] - F[1] * R[0]; const cw = Math.cos(w), sw = Math.sin(w); for (let q = 0; q < 3; q++) { o.R[q] = R[q] * cw + U[q] * sw; o.U[q] = U[q] * cw - R[q] * sw; } return o;
}
export const frame = () => ({ p: [0, 0, 0], T: [0, 0, 0], R: [0, 0, 0], U: [0, 0, 0] });
// how thick she is at s (m), her head's size, and how high over her middle the rails run
export const HEAD = 86;
const THICK = [[40, 16.5], [70, 17], [100, 19], [140, 24], [190, 30], [230, 29], [270, 23], [310, 14.5], [350, 7.5], [400, 1.2]];
export const thick = (s) => { if (s <= THICK[0][0]) return THICK[0][1]; for (let i = 1; i < THICK.length; i++) if (s <= THICK[i][0]) { const [a, p] = THICK[i - 1], [b, q] = THICK[i], k = (s - a) / (b - a), e = k * k * (3 - 2 * k); return p + (q - p) * (0.5 * k + 0.5 * e); } return 1.2; };
export const over = (s) => { const k = clamp((s - 30) / 50, 0, 1), e = k * k * (3 - 2 * k); return 21.4 * (1 - e) + (thick(s) * 1.16 + 1.3) * e; };

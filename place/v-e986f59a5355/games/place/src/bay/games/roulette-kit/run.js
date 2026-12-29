// THE ROULETTE KIT, the ball's run. Nothing is steered: the ball is thrown and rolls, falls, knocks and hops by its own mechanics (a small ball against the wheel's real profile, eight stops, 37 walls that turn).
// The number is known before: a wheel is the same 37 times round, so turning its painted ring by whole pockets under the very same run changes nothing in it. The run is worked out once, seen in which pocket it ends,
// and the wheel is started turned so that this pocket carries the number. Lengths in wheel radii (the wood's outer edge = 1), seconds, y 0 = where the slope meets the rotor. Pure.
export const PK = Math.PI * 2 / 37;
export const W = {
  A: 0.0215,                                                                  // the ball's radius
  OUT: [[1, 0.17], [0.955, 0.175], [0.945, 0.165], [0.947, 0.13], [0.93, 0.108], [0.9, 0.096], [0.665, 0.012]],   // the standing bowl, from the wood's edge in: lip, wall, track, slope
  IN: [[0.655, 0.004], [0.53, -0.026], [0.522, -0.06], [0.4, -0.066], [0.39, -0.02], [0.14, 0.062], [0.06, 0.075]],   // the rotor: number ring, back wall, pocket floor, the cone
  FRET: { r0: 0.4, r1: 0.527, top: -0.03, low: -0.066, half: 0.0035 },
  STOPS: Array.from({ length: 8 }, (_, i) => ({ a: (i + 0.5) / 8 * Math.PI * 2, r: 0.79, flat: i % 2 === 1, len: 0.034, up: 0.006, fat: 0.0095 })),   // the metal stops, one along the slope, one across
};
export const outY = (r) => { const L = W.OUT; for (let i = 0; i < L.length - 1; i++) if (r <= L[i][0] && r >= L[i + 1][0]) return L[i][1] + (L[i + 1][1] - L[i][1]) * (L[i][0] - r) / (L[i][0] - L[i + 1][0] || 1); return L[L.length - 1][1]; };
export const stopEnds = (s) => { const c = Math.cos(s.a), n = Math.sin(s.a), y = outY(s.r) + s.up; if (s.flat) return [[c * s.r - n * s.len, y, n * s.r + c * s.len], [c * s.r + n * s.len, y, n * s.r - c * s.len]]; const p = (r) => [c * r, outY(r) + s.up, n * r]; return [p(s.r - s.len), p(s.r + s.len)]; };
const ENDS = W.STOPS.map((s) => [...stopEnds(s), s.fat, s.a]), SEG = [...W.OUT.slice(1).map((b, i) => [W.OUT[i], b, 0]), [W.OUT[W.OUT.length - 1], W.IN[0], 0], ...W.IN.slice(1).map((b, i) => [W.IN[i], b, 1])];
const G = 10.5, H = 1 / 900, REC = 15;                                        // gravity for a wheel of 1.28 m drawn a little quicker than life; the step; one in so many kept (60 a second)

export function chance(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// one throw: { P: xyz 60 times a second, spin: [w0, k] the rotor's turning, slot: the pocket it lies in, drop: when it leaves the track, rest: when it lies, hits: [[t, how hard, 'stop' | 'wall' | 'pocket' | 'floor']] }
function throwIt(rnd, w0) {
  const A = W.A, P = [], hits = [], v = [0, 0, 0], F = W.FRET, spin = [-(1.05 + rnd() * 0.3), 0.012], tilt = 0.05 + rnd() * 0.05, ta = rnd() * 6.2832, gx = Math.cos(ta) * tilt, gz = Math.sin(ta) * tilt;
  const a0 = -Math.PI / 2 + (rnd() - 0.5) * 0.5, p = [Math.cos(a0) * 0.92, 0.135, Math.sin(a0) * 0.92], s0 = w0 * 0.92; v[0] = -Math.sin(a0) * s0; v[2] = Math.cos(a0) * s0;
  let th = 0, drop = 0, rest = 0, still = 0, lastHit = -1;
  const touch = (nx, ny, nz, deep, w, kind, t) => { // pushed out along the normal; what it touches turns with w
    p[0] += nx * deep; p[1] += ny * deep; p[2] += nz * deep; const sx = -p[2] * w, sz = p[0] * w; let rx = v[0] - sx, ry = v[1], rz = v[2] - sz; const vn = rx * nx + ry * ny + rz * nz; if (vn >= 0) return;
    const hard = -vn, e = hard > 0.09 ? (kind === 'stop' ? 0.6 : kind === 'pocket' ? 0.72 : kind === 'floor' ? 0.6 : 0.5) : 0, tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz, tl = Math.hypot(tx, ty, tz) || 1e-9;
    const mu = hard > 0.09 ? 0.1 : kind === 'floor' ? 0.1 : kind === 'pocket' ? 0.05 : 0.0185, cut = Math.min(tl, mu * (1 + e) * hard) / tl; const q = (1 + e) * hard; v[0] += nx * q - tx * cut; v[1] += ny * q - ty * cut; v[2] += nz * q - tz * cut;
    if (hard > 0.12 && t - lastHit > 0.03) { hits.push([t, hard, kind]); lastHit = t; }
  };
  for (let i = 0; i < 32 / H; i++) {
    const t = i * H, w = spin[0] * Math.exp(-spin[1] * t); if (i % REC === 0) P.push(p[0], p[1], p[2]);
    th += w * H; v[0] += gx * H; v[1] -= G * H; v[2] += gz * H; { const s = Math.hypot(v[0], v[1], v[2]), k = 1 - 0.012 * s * H; v[0] *= k; v[1] *= k; v[2] *= k; } p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H;
    const r = Math.hypot(p[0], p[2]), cx = p[0] / r, cz = p[2] / r;
    for (const [a, b, turns] of SEG) { const ex = b[0] - a[0], ey = b[1] - a[1]; let u = ((r - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey); u = u < 0 ? 0 : u > 1 ? 1 : u; const X = r - a[0] - ex * u, Y = p[1] - a[1] - ey * u, d = Math.hypot(X, Y); if (d < A && d > 1e-9) touch(X / d * cx, Y / d, X / d * cz, A - d, turns ? w : 0, turns && r < 0.55 ? 'floor' : 'wall', t); }
    if (p[1] < outY(Math.min(0.94, Math.max(0.67, r))) + 0.05 && r > 0.7 && r < 0.88) for (const [a, b, fat] of ENDS) { const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2]; let u = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey + (p[2] - a[2]) * ez) / (ex * ex + ey * ey + ez * ez); u = u < 0 ? 0 : u > 1 ? 1 : u; const X = p[0] - a[0] - ex * u, Y = p[1] - a[1] - ey * u, Z = p[2] - a[2] - ez * u, d = Math.hypot(X, Y, Z); if (d < A + fat && d > 1e-9) touch(X / d, Y / d, Z / d, A + fat - d, 0, 'stop', t); }
    if (r < F.r1 + A && r > F.r0 - A && p[1] < F.top + A) { // the walls between the pockets
      const an = Math.atan2(p[2], p[0]) - th, k = Math.round(an / PK - 0.5) + 0.5, fa = k * PK + th, fx = Math.cos(fa), fz = Math.sin(fa); let q = p[0] * fx + p[2] * fz; q = q < F.r0 ? F.r0 : q > F.r1 ? F.r1 : q; const y = p[1] > F.top ? F.top : p[1], X = p[0] - fx * q, Y = p[1] - y, Z = p[2] - fz * q, d = Math.hypot(X, Y, Z); if (d < A + F.half && d > 1e-9) touch(X / d, Y / d, Z / d, A + F.half - d, w, 'pocket', t);
    }
    if (!drop && r < 0.875) drop = t;
    if (p[1] < -0.036 && r < 0.53 && r > 0.39) { const sx = v[0] + p[2] * w, sz = v[2] - p[0] * w; if (Math.hypot(sx, v[1], sz) < 0.05) { if (++still > 90) { rest = t; const an = Math.atan2(p[2], p[0]) - th; return { P, spin, th, slot: Math.round(an / PK), an, r, y: p[1], drop, rest, hits }; } } else still = 0; } else still = 0;
    if (r > 1.05 || p[1] < -0.3 || !(r > 0)) return null;
  }
  return null;
}
export const LONG = [9.5, 14.5];                                              // s from the throw to the ball at rest: no run is shorter or longer
export function runOf(seed) { // the run of this seed: the first throw that is a good one to watch (it hops, and is over in time). -> what throwIt gives
  const rnd = chance(seed); let best = null; for (let k = 0; k < 24; k++) { const R = throwIt(rnd, 6.6 + rnd() * 3); if (!R) continue; const hops = R.hits.filter((h) => h[1] > 0.3 && h[0] > R.drop).length, far = Math.max(0, LONG[0] - R.rest, R.rest - LONG[1]); if (!far && hops >= 4 && R.rest - R.drop > 2.4) return Object.assign(R, { tries: k + 1 }); if (!best || far < best.far) best = Object.assign(R, { far, tries: k + 1 }); }
  return best;
}
// where the ball is t seconds after the throw (into o: x y z); after it has come to rest the wheel carries it
export function ballAt(R, t, o) { const P = R.P, f = Math.min(P.length / 3 - 1.001, Math.max(0, t * 60)), i = Math.floor(f), u = f - i; for (let c = 0; c < 3; c++) o[c] = P[i * 3 + c] + (P[i * 3 + 3 + c] - P[i * 3 + c]) * u; return o; }
export const turned = (R, t) => R.spin[0] * (1 - Math.exp(-R.spin[1] * t)) / R.spin[1];   // how far the rotor has turned t seconds after the throw

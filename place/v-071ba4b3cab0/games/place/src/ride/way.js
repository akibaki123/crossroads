// A WAY THE BENCH CAN GO: WHAT HAPPENS, not how it looks. Made of plain data and worked out once into a table: where the bench is and how it is turned, 120 times a second, everything
// between is soft. The same sum on every screen, so nothing of the ride goes over the line but the moment it began. No picture in here: test/house-ride.mjs runs it in Node.
// The ride's own metres: 0 0 0 is where the bench stands in the hall, y up; he looks toward -z. It falls straight down, flat, as it stood; out in the open air it leans forward till he looks down
// at what he falls at (his head toward -z); a dive comes out toward -z, the way he looked in the first place. How to write a way: README.md, "The bench".
import { mayhem } from './mayhem.js';
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const soft = (k) => { k = clamp(k, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); };
export const HZ = 120, SHAFT = 32, HALL = 5;   // m: how deep the shaft under the trap door is, then the open air; so deep he sees nothing of the hall any more
// for those who stay in the hall, s after it lets go: the floor under the bench opens, the bench drops out of sight, the floor claps shut; later it opens once more, quietly, and the bench comes up empty
export const SEEN = { open: 0.09, g: 13, shut: [0.5, 0.6], m: 2.7, wait: 1.6, part: 0.5, run: 1.5, rest: 0.7 };
// numbers over time: [[t, v], ...], soft from one to the next
export const track = (K) => (t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], soft((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
// how far, when speeds are [t, m/s] with soft changes (or [t, m/s, 1]: the change to it is all at once and even, as when something lets go): exact
export const farOf = (K) => { const S = [0]; for (let i = 1; i < K.length; i++) S.push(S[i - 1] + (K[i][1] + K[i - 1][1]) / 2 * (K[i][0] - K[i - 1][0])); return (t) => { if (t <= K[0][0]) return 0; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const d = K[i][0] - K[i - 1][0], k = (t - K[i - 1][0]) / d; return S[i - 1] + K[i - 1][1] * d * k + (K[i][1] - K[i - 1][1]) * d * (K[i][2] ? k * k / 2 : k ** 3 - k ** 4 / 2); } return S[K.length - 1]; }; };
export const straight = (a, b, n) => Array.from({ length: n }, (_, i) => a.map((v, q) => v + (b[q] - v) * (i + 1) / n));   // knots on one straight

// d (times in s from the end of the two still seconds; in `speed`, `tilt` from the fall):
//   drop, lean: [s, s]            the trap door falls open and the bench with it; from the fall: when the seat begins to lean forward, when he looks straight down (in the open air, not before)
//   loose: { slipper: { ahead, side, lift: [[s from the fall, m], ...], spin: [x, y, z] rad/s } }     what falls with him: how far it gets below him, to his side, toward his head
//   line: [[x, y, z], ...]        knots, as far apart as you like (a soft curve near them; on one straight it is straight). The first ones straight down through the room; it comes out of a dive toward -z
//   speed: [[t, m/s, 1?], ...]    the last one is where the ride is over: black, that very moment (nap.js: where he wakes)
//   tilt: [[t, k], ...]           how much of a slope the bench takes, 0..1 (1 in the dive, about a half after it: the horizon stays where it can); bank: the most it leans in a bend (rad)
//   hits: [[s, colour, how big], ...]   the booms: from them the drum and all the nonsense beside the way (mayhem.js); an act has its own, and `hush`: [[s, s], ...] when nothing at all may happen
//   acts: [{ name, make }, ...]   what comes after the line, one after the other: make({ z0, v0, lineY, way }) gives { sec, seat(u, o), ... } (acts/): u is seconds from where it begins
//   arms: [[t, 0..1], ...], howl: [[t0, t1], ...]     when hands and feet fly out, when the mouths are open
//   things: [{ kind, ... }], look    what is there along the way: places, sizes, seconds. How each is drawn is a look's business (looks/)
// an act may also give (all in s from its start): hits, sounds: [[s, name, how loud]] · doors: [[s, colour]] portals on the track itself · hush: [[s, s]] nothing at all happens · calm(u): how much nonsense (0 none, 1 as
//   everywhere), near(u), gates(u): are there things past his ears, burning gates · burning: what falls out comes back on fire · arms(u), howl(u), glance(u), reach(u) of the people · body(u, C), does(u, o), big: where she
//   is and what she does (spine.js) · apart(u, o, side), split: the bench in two · alt: another sky than the island's ('storm', 'row', 'deep')
export function makeWay(d) {
  const drop = d.drop, L = [[0, 30, 0], [0, 15, 0], [0, 0, 0], ...d.line], far = farOf(d.speed), end0 = d.speed[d.speed.length - 1][0], tilt = track(Array.isArray(d.tilt) ? d.tilt : [[0, d.tilt ?? 1]]), bank = d.bank ?? 0.12, lean = d.lean || [1.1, 2.1], arms = track(d.arms || [[0, 0]]);
  // the curve: soft in its bends' beginnings too (a cubic B-spline), walked once for its length
  const at = (u, o) => { u = clamp(u, 0, L.length - 1 - 1e-6); const i = Math.floor(u), f = u - i, a = (1 - f) ** 3 / 6, b = (3 * f ** 3 - 6 * f * f + 4) / 6, c = (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, e = f ** 3 / 6, g = (k) => L[clamp(k, 0, L.length - 1)]; for (let q = 0; q < 3; q++) o[q] = a * g(i - 1)[q] + b * g(i)[q] + c * g(i + 1)[q] + e * g(i + 2)[q]; return o; };
  const N = 60, P = [], S = [0]; for (let i = 0; i <= (L.length - 1) * N; i++) { P.push(at(i / N, [0, 0, 0])); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); }
  const uAt = (s) => { let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return (a + (s - S[a]) / (S[b] - S[a] || 1)) / N; };
  let s0 = 0; { let i = 0; while (P[i][1] > 1e-9) i++; s0 = S[i] + P[i][1]; }   // (where on it the fall begins)
  const n = Math.ceil(end0 * HZ) + 2, X = new Float64Array(n * 3), Q = [0, 1, 2].map(() => new Float64Array(n)), A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0]; let yaw = PI;
  for (let i = 0; i < n; i++) {
    const t = i / HZ, u = uAt(far(t) + s0); at(u, A); X.set(A, i * 3); at(u + 0.004, B); at(u - 0.004, C); const dx = B[0] - C[0], dy = B[1] - C[1], dz = B[2] - C[2], h = Math.hypot(dx, dz), l = Math.hypot(h, dy) || 1;
    if (h / l > 0.2) yaw += wrap(Math.atan2(dx, dz) - yaw); Q[0][i] = yaw; Q[1][i] = -Math.atan2(dy, h) * tilt(t) * ease((t - lean[0]) / (lean[1] - lean[0]));   // (straight up or down it keeps the way it looked)
  }
  const blur = (F, sec) => { const w = Math.round(sec * HZ); for (let k = 0; k < 3; k++) { const sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + F[i]; for (let i = 0; i < n; i++) { const r = Math.min(w, i, n - 1 - i); F[i] = (sum[i + r + 1] - sum[i - r]) / (2 * r + 1); } } };
  blur(Q[0], 0.14); blur(Q[1], 0.12); for (let i = 1; i < n - 1; i++) Q[2][i] = bank * Math.tanh((Q[0][i + 1] - Q[0][i - 1]) * HZ / 2 * 0.35) * Math.cos(Q[1][i]); blur(Q[2], 0.2);
  const heading = Q[0].slice();   // (of the track: what the bench does after it breaks off is its own business)
  // what comes after the line: each act says itself where the bench is (sampled as finely, and the turn from one to the next made soft)
  const lineY = (z) => { let a = 0, c = L.length - 1; for (let i = 0; i < 40; i++) { const m = (a + c) / 2; if (at(m, A)[2] > z || m < 24) a = m; else c = m; } return at(a, A)[1]; }, n1 = Math.round(end0 * HZ), acts = []; let N1 = n1, X1 = X, Q1 = Q; { let t0 = end0; const o = {}; for (const c of d.acts || []) { const p = [0, 1, 2].map((q) => X1[(N1 - 1) * 3 + q]), p1 = [0, 1, 2].map((q) => X1[N1 * 3 + q]), v = p1.map((e, q) => (e - p[q]) * HZ), a = c.make({ at: p1, v, v0: Math.hypot(...v), z0: p1[2], lineY, before: acts[acts.length - 1] }), m = Math.round(a.sec * HZ), x = new Float64Array((N1 + m + 2) * 3), q = [0, 1, 2].map((k) => { const f = new Float64Array(N1 + m + 2); f.set(Q1[k].subarray(0, N1 + 1)); return f; }); x.set(X1.subarray(0, (N1 + 1) * 3)); let yw = Q1[0][N1];
      for (let i = 1; i < m + 2; i++) { a.seat(i / HZ, o); const k = N1 + i; x[k * 3] = o.x; x[k * 3 + 1] = o.y; x[k * 3 + 2] = o.z; yw += wrap(o.yaw - yw); q[0][k] = yw; q[1][k] = o.pitch; q[2][k] = o.roll || 0; }
      const w = Math.round((c.soft ?? 0.3) * HZ); for (const f of q) { const g = f.slice(); for (let i = N1 - 2 * w; i < f.length; i++) { const h = Math.min(w, f.length - 1 - i, Math.max(0, i - (N1 - 2 * w))); let e = 0; for (let k = -h; k <= h; k++) e += g[i + k]; f[i] = e / (2 * h + 1); } }
      acts.push({ name: c.name, t0, ...a }); t0 += m / HZ; N1 += m; X1 = x; Q1 = q; } }
  const X2 = X1, Q2 = Q1, n2 = X2.length / 3, end = N1 / HZ, D2 = new Float64Array(n2); for (let i = 0; i < n2; i++) { const h = i <= n1 ? 0 : Math.hypot(X2[i * 3] - X2[i * 3 - 3], X2[i * 3 + 1] - X2[i * 3 - 2], X2[i * 3 + 2] - X2[i * 3 - 1]); D2[i] = i <= n1 ? far(i / HZ) : D2[i - 1] + (h > 4 ? 0 : h); }   // (a jump, in the dark, isn't speed)
  const gone = (t) => { if (t <= end0) return far(t); const x = Math.min(t * HZ, n2 - 1.001), i = Math.floor(x); return D2[i] + (D2[i + 1] - D2[i]) * (x - i); };
  const cut = drop + end, home = cut + SEEN.wait + SEEN.part + SEEN.run, total = home + SEEN.rest, get = (F, off, st, x) => { const i = Math.floor(x), f = x - i, g = (k) => F[clamp(k, 0, n2 - 1) * st + off], a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); };
  const K0 = [[0, 0]], L0 = Object.fromEntries(['slipper'].map((n) => { const q = (d.loose || {})[n] || {}; return [n, { ahead: track(q.ahead || K0), side: track(q.side || K0), lift: track(q.lift || K0), spin: q.spin || [0, 0, 0] }]; }));
  const W = {
    name: d.name, d, total, length: far(end0), T: { drop, out: 0, line: drop + end0, cut, home }, acts,
    // where the bench is at t: x y z, yaw (0: it looks along +z), pitch (nose down), roll
    pose(t, o = {}) { const x = clamp(t - drop, 0, end) * HZ; o.x = get(X2, 0, 3, x); o.y = get(X2, 1, 3, x); o.z = get(X2, 2, 3, x); o.yaw = get(Q2[0], 0, 1, x); o.pitch = get(Q2[1], 0, 1, x); o.roll = get(Q2[2], 0, 1, x); return o; },
    far: (t) => gone(clamp(t - drop, 0, end)), v: (t) => { const f = (x) => gone(clamp(x - drop, 0, end)); return Math.max(0, (f(t + 0.01) - f(t - 0.01)) / 0.02); }, when(s) { let a = 0, b = end0; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (far(m) < s) a = m; else b = m; } return drop + (a + b) / 2; },
    // the track by how far along it is from the fall (m): a spot; its frame: the spot, across, up (where his head would be), along
    on(s, o = [0, 0, 0]) { return at(uAt(clamp(s + s0, 0, S[S.length - 1])), o); },
    frame(s) { const e = 0.06, a = this.on(s - e), b = this.on(s + e), m = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, T = [0, 1, 2].map((q) => (b[q] - a[q]) / m), y = get(heading, 0, 1, clamp((this.when(s) - drop) * HZ, 1, n - 2)); let R = [Math.cos(y), 0, -Math.sin(y)]; const k = R[0] * T[0] + R[2] * T[2]; R = R.map((v, i) => v - T[i] * k); const l = Math.hypot(...R) || 1; R = R.map((v) => v / l); return { at: this.on(s), R, U: [T[1] * R[2] - T[2] * R[1], T[2] * R[0] - T[0] * R[2], T[0] * R[1] - T[1] * R[0]], T }; },
    // the act that is on, and how far into it (s); before the first of them: 0
    act(t) { const u = clamp(t - drop, 0, end); let a = acts[0]; for (const q of acts) if (u >= q.t0) a = q; return a ? { act: a, u: Math.max(0, u - a.t0) } : null; },
    arms: (t) => { const q = W.act(t); return q && t > W.T.line && q.act.arms ? q.act.arms(q.u) : arms(t); }, howl: (t) => { const q = W.act(t); return q && t > W.T.line && q.act.howl ? q.act.howl(q.u) : (d.howl || []).some(([a, b]) => t > a && t < b); },
    // the bench is in two: where the others' half is (as if it were the whole of it), or null
    apart(t, o, side) { const q = W.act(t); return q && t > W.T.line && q.act.apart ? q.act.apart(q.u, o, side) : null; }, glance: (t) => { const q = W.act(t); return q && t > W.T.line && q.act.glance ? q.act.glance(q.u) : 0; }, reach: (t) => { const q = W.act(t); return q && q.act.reach ? q.act.reach(q.u) : 0; },
    // --- what he sees: how much of the open air's light gets to him in the shaft (nearly none till its end)
    sky: (t) => { const k = clamp(W.far(t) / SHAFT, 0, 1); return 0.03 + 0.97 * k ** 7; },
    // where a loose thing is, in the ride's metres from where it lay: down, aside, toward his head; how long it has been turning
    loose(name, t, o = {}) { const q = L0[name], u = Math.max(0, t - drop); o.down = far(Math.min(u, end)) + q.ahead(u); o.side = q.side(u); o.lift = q.lift(u); o.spin = q.spin; o.u = u; return o; },
    room: (t) => t < W.T.out,                                                                                                          // he is still in the hall
    // --- what the others see: how far the floor is open under the bench (0..1), how deep the bench is (m)
    trap(t) { const u = t - drop, w = t - cut - SEEN.wait; if (u <= 0 || t >= total) return 0; if (t < cut) return clamp(u / SEEN.open, 0, 1) ** 2 * (1 - clamp((u - SEEN.shut[0]) / (SEEN.shut[1] - SEEN.shut[0]), 0, 1) ** 2); return ease(w / SEEN.part) * (1 - ease((t - home) / (SEEN.rest * 0.8))); },
    sunk(t) { const u = t - drop; if (u <= 0 || t >= home) return 0; if (t < cut + SEEN.wait) return Math.min(SEEN.m, SEEN.g * u * u); return SEEN.m * (1 - soft((t - cut - SEEN.wait - SEEN.part) / SEEN.run)); },
  };
  let mad = null; Object.defineProperty(W, 'mayhem', { get: () => mad || (mad = mayhem(W)) });   // (all the rest that happens round him: mayhem.js)
  W.T.out = W.when(HALL); W.T.sky = W.when(SHAFT); return W;
}

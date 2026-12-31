// WHAT ONE DOES ON THE FAR LEVELS (Akiman, 30 Dec: "so that you really want to see the juicy stuff the universe can show in on some of these levels"). Pure: no three.js, no page (the check reads it).
// The near stars: fly into them and they are strung together, a drawing of one's own that everybody sees and that comes apart when looked at from elsewhere. The Milky Way: a black hole in its middle that
// takes whoever comes near round and throws him out; clouds where stars are born round whoever is in them. The galaxies: two one takes and throws at each other, they tear into long tails and fall into one.
// The web: its bright knots wake when somebody dives in; all of them awake and the whole of it lights.
import { C } from './trip.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), PI = Math.PI, TAU = PI * 2;
const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
// how much of each thing there is at lever s
export const there = (s) => ({ stars: sm(2.75, 3, s) * (1 - sm(3.1, 3.4, s)), milky: sm(3.75, 4, s) * (1 - sm(4.12, 4.4, s)), pair: sm(4.7, 5, s) * (1 - sm(5.15, 5.4, s)), web: sm(5.65, 6, s) });

// --- the string of stars
export const STRING = { MOST: 32, NEAR: 0.38, REST: 0.35 };   // how many; how near one's chest or eyes a star is strung; s between two
// --- the black hole: r its black, reach: from where it takes him, g: how hard, turn: how much of it round, kick: m/s out of the middle
export const HOLE = { r: 0.34, reach: 2.6, g: 5.5, turn: 1.5, core: 0.7, kick: 9, axis: (() => { const v = [0.28, 0.92, 0.2], l = Math.hypot(...v); return v.map((q) => q / l); })() };
// --- the clouds, round the middle: [out, angle, height over the middle, how big, colour]
export const CLOUDS = [[3.4, 0.2, 0.5, 1.25, [1.0, 0.32, 0.55]], [4.6, 1.75, -0.4, 1.45, [0.25, 0.75, 0.85]], [3.0, 2.95, 1.5, 0.95, [0.62, 0.4, 1.0]], [5.6, 4.1, 0.2, 1.6, [1.0, 0.5, 0.25]], [4.0, 5.3, -1.1, 1.1, [0.35, 0.55, 1.0]]]
  .map(([r, a, y, size, c]) => ({ x: Math.cos(a) * r, y: C[1] + y, z: Math.sin(a) * r, size, c }));
// --- the web: how near a knot wakes it; after all are awake, so long, then they sleep again
export const WEB = { KNOTS: 12, NEAR: 0.55, FEAST: 45 };

export const fresh = () => ({ n: [], g: null, w: {}, all: 0 });
const good = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v));
// the rule, on the state's `far`
export function rule(p, use, m, who, t) {
  if (use === 'niz') { const i = m.i | 0; if (m.k === 'star' && i >= 0 && i < 20000 && p.n[p.n.length - 1] !== i) { if (p.n.length > 2 && p.n[0] === p.n[p.n.length - 1]) p.n = [i]; else { p.n.push(i); if (p.n.length > STRING.MOST) p.n.shift(); } } }   // (back at the first one the drawing is closed: the next star begins a new one)
  else if (use === 'baci' && m.k === 'throw' && (m.g === 0 || m.g === 1) && good(m.p, 3) && good(m.v, 3)) p.g = { t, g: m.g, p: m.p.map((v) => clamp(+v, -9, 9)), v: m.v.map((v) => clamp(+v, -PAIR.FAST, PAIR.FAST)) };
  else if (use === 'cvor' && m.k === 'wake') { const i = m.i | 0; if (p.all && t > p.all + WEB.FEAST) { p.w = {}; p.all = 0; } if (i < 0 || i >= WEB.KNOTS || p.w[i] != null) return; p.w[i] = t; if (Object.keys(p.w).length >= WEB.KNOTS) p.all = t; }
}

// --- TWO GALAXIES: two heavy middles that pull each other, and round each a disc of stars that only the middles pull (Toomre's way: that is all the long tails need). Fixed steps from the throw, so every page
// sees the same; who comes later runs them at once.
export const PAIR = {
  HOME: [[-1.9, 3.3, 0.5], [1.9, 3.0, -0.5]], TILT: [[0.35, 0.92, 0.18], [-0.55, 0.62, 0.56]], R: 0.95, GM: 0.42, SOFT: 0.16, DRAG: 0.9, DT: 1 / 30, FAST: 1.8, LASTS: 55, BACK: 3,   // (LASTS: s after a throw they are whole and at home again; BACK: s of fading there)
};
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export class Pair {
  constructor(n = 900) {
    this.n = n; this.p = new Float32Array(n * 2 * 3); this.v = new Float32Array(n * 2 * 3); this.c = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]; this.r = new Float32Array(n * 2); this.of = null; this.steps = 0;
    let s = 1234; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; this.seed = Array.from({ length: n }, (_, i) => [0.16 + 0.84 * Math.pow(R(), 0.8), (i % 2) * PI + R() * 1.5 + 4.2 * Math.pow(i / n, 0.5), (R() - 0.5) * 0.05, R()]);
    // the stars in two arms, the inner ones the thicker
    this.seed.forEach((q, i) => { q[1] = (i % 2) * PI + q[0] * 5.2 + (R() - 0.5) * 1.3; });
    this.set(null);
  }
  // as it is at a throw (null: at home, at rest)
  set(G) {
    this.of = G ? G.t : null; this.steps = 0;
    for (let g = 0; g < 2; g++) {
      const c = this.c[g], H = PAIR.HOME[g], O = PAIR.HOME[1 - g], to = unit([O[0] - H[0], O[1] - H[1], O[2] - H[2]]);
      // the one that wasn't thrown comes a little to meet it, past its side: a flyby tears better than a hit
      const meet = G ? 0.16 : 0, side = unit(cross(to, [0, 1, 0]));
      for (let i = 0; i < 3; i++) { c[i] = G && G.g === g ? G.p[i] : H[i]; c[3 + i] = G ? (G.g === g ? G.v[i] : to[i] * meet - side[i] * meet * 0.5) : 0; }
      const n = unit(PAIR.TILT[g]), a = unit(cross(n, [0, 0, 1])), b = cross(n, a);
      for (let k = 0; k < this.n; k++) { const j = g * this.n + k, [rr, an, up] = this.seed[k], r = rr * PAIR.R, cs = Math.cos(an), sn = Math.sin(an), sp = Math.sqrt(PAIR.GM * r * r / Math.pow(r * r + PAIR.SOFT * PAIR.SOFT, 1.5)); this.r[j] = rr;
        for (let i = 0; i < 3; i++) { this.p[j * 3 + i] = c[i] + (a[i] * cs + b[i] * sn) * r + n[i] * up; this.v[j * 3 + i] = c[3 + i] + (b[i] * cs - a[i] * sn) * sp; } }
    }
  }
  // the middle of one held in somebody's hand: its stars go with it
  carry(g, x, y, z) { const c = this.c[g], d = [x - c[0], y - c[1], z - c[2]]; for (let i = 0; i < 3; i++) c[i] += d[i]; for (let k = 0; k < this.n; k++) for (let i = 0; i < 3; i++) this.p[(g * this.n + k) * 3 + i] += d[i]; }
  step() {
    const dt = PAIR.DT, A = this.c[0], B = this.c[1], e2 = PAIR.SOFT * PAIR.SOFT; this.steps++;
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), f = PAIR.GM / Math.pow(d * d + 4 * e2, 1.5), drag = PAIR.DRAG * Math.max(0, 1 - d / 1.3);   // (in among each other they lose their speed to the stars: they end as one)
    for (let i = 0; i < 3; i++) { const q = i === 0 ? dx : i === 1 ? dy : dz, dv = B[3 + i] - A[3 + i]; A[3 + i] += (q * f + dv * drag) * dt; B[3 + i] -= (q * f + dv * drag) * dt; }
    // neither goes off for good
    for (const c of this.c) { const ox = c[0], oy = c[1] - 2.4, oz = c[2], o = Math.sqrt(ox * ox + oy * oy + oz * oz); if (o > 4.5) { const k = (o - 4.5) * 0.25 * dt / o; c[3] -= ox * k; c[4] -= oy * k; c[5] -= oz * k; } for (let i = 0; i < 3; i++) c[i] += c[3 + i] * dt; }
    const p = this.p, v = this.v, M = PAIR.GM * dt;
    for (let j = 0, o = 0; j < this.n * 2; j++, o += 3) {
      const x = p[o], y = p[o + 1], z = p[o + 2]; let ax = 0, ay = 0, az = 0;
      for (let g = 0; g < 2; g++) { const c = this.c[g], qx = c[0] - x, qy = c[1] - y, qz = c[2] - z, q = qx * qx + qy * qy + qz * qz + e2, k = M / (q * Math.sqrt(q)); ax += qx * k; ay += qy * k; az += qz * k; }
      v[o] += ax; v[o + 1] += ay; v[o + 2] += az; p[o] = x + v[o] * dt; p[o + 1] = y + v[o + 1] * dt; p[o + 2] = z + v[o + 2] * dt;
    }
  }
  // to the moment t of the house's clock under the shared throw. most: how many steps in one go (who comes late catches up over a few pictures). -> how whole the picture is (it fades out and back before it goes home)
  at(G, t, most = 240) {
    const age = G ? t - G.t : Infinity, live = G && age < PAIR.LASTS + PAIR.BACK;
    if (!live || age >= PAIR.LASTS) { if (this.of != null) this.set(null); return live ? sm(0, PAIR.BACK, age - PAIR.LASTS) : 1; }
    if (this.of !== G.t) this.set(G);
    const want = Math.max(0, Math.floor(age / PAIR.DT)); for (let i = 0; i < most && this.steps < want; i++) this.step();
    return 1 - sm(PAIR.LASTS - 2.5, PAIR.LASTS, age);
  }
}

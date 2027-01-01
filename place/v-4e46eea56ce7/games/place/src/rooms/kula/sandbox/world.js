// GRAVITY AND CRASHES AS NUMBERS (pure): the Sun, the planets, what is added to them; everything pulls everything. Steps of one size, and in what decides only + - * / Math.sqrt, floor and round,
// so the same start and the same changes give the same bits on every PC (no Math.sin, pow, cbrt, exp in here: browsers may differ in their last digit, and here a last digit grows).
// Metres round trip.js's middle C at the lever's step 2 (planets), y up; masses in suns; a tick is DT seconds.
import { BODIES } from '../trip.js';
export const HZ = 120, DT = 1 / HZ, GRID = 1200;                       // GRID: every so many ticks all numbers are rounded, on every page alike; only there can the state be handed over
// --- HOW IT FEELS
export const FEEL = {
  YEAR: 405.8,     // s: the Earth's way round the Sun, as long as it is before anybody touches anything (trip.js: 0.9 days a second), so that starting all this speeds nothing up. The time signs go to 16x
  MONTH: 90,       // s: the Moon's way round the Earth (trip.js too)
  ADDED: 16,       // how much harder what somebody has added pulls (a new star, a black hole, a planet made heavier) than what was there all along: or nothing of it would be seen at that pace
  LIT: 0.05,       // suns: a planet made this heavy lights up as a star
  FALL: 8,         // suns: stars that run together into this much fall into a black hole
  SMASH: 2.2,      // m/s: two of a like size that meet this fast leave only pieces
  COOL: 14,        // s: how long what was hit glows
  SHOCK: 5,        // m/s: how fast the blast of a star runs out
  PUSH: 1.5,       // m/s: what it gives to a planet near by
  ASH: 1.7,        // m: planets this near to an exploding star are gone
  LOST: 45,        // m: further out than this it is gone (trip.js FAR)
};
export const MOST = 24, RINGS = 5, WAVES = 4, MASS = [1e-8, 20], SPEED = 6;       // bodies, clouds of debris, blasts at once; how heavy one can be; the fastest throw
const PI = 3.141592653589793, EPS = 0.0009, G = 4 * PI * PI * 2.5 * 2.5 * 2.5 / (FEEL.YEAR * FEEL.YEAR), MOONW = 2 * PI / FEEL.MONTH;
export const GM = G;
const NATURAL = { mesec: 1.2e-7, merkur: 1e-6, venera: 8e-6, zemlja: 1e-5, mars: 2e-6, jupiter: 6e-5, saturn: 2.5e-5, uran: 1.5e-5, neptun: 1.7e-5 };   // (lighter than the real ones: their ways lie much closer together here, and must hold for hours)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), Q = (v) => Math.round(v * 1e6) + 0, QM = (v) => Math.round(v * 1e12) + 0;
export function cbrt(v) { if (!(v > 0)) return 0; let x = v > 1 ? v : 1; for (let i = 0; i < 80; i++) { const y = (2 * x + v / (x * x)) / 3; if (y >= x) break; x = y; } return x; }
export function sincos(turns) { let u = turns - Math.floor(turns), s = 1, c = 1; if (u >= 0.5) { u -= 0.5; s = c = -1; } if (u > 0.25) { u = 0.5 - u; c = -c; } const x = u * 2 * PI, q = x * x; let a = 0, b = 0; for (let k = 10; k > 0; k--) { a = (1 + a) * -q / ((2 * k) * (2 * k + 1)); b = (1 + b) * -q / ((2 * k - 1) * (2 * k)); } return [s * x * (1 + a), c * (1 + b)]; }
// k: 's' star, 'p' planet, 'c' piece, 'm' moon, 'h' black hole, 'n' what is left of a small star
// how much of a body is added: all of a new one; of a planet or the Moon what it has been made heavier by; of the Sun nothing (a heavier Sun pulls as a Sun does), unless it is a black hole
const added = (b) => (b.id === 'sunce' ? (b.k === 'h' && b.m > 1 ? (b.m - 1) / b.m : 0) : NATURAL[b.id] ? (b.m > NATURAL[b.id] ? (b.m - NATURAL[b.id]) / b.m : 0) : b.k === 'c' ? 0 : 1);
// the pull between two, the same both ways (so nothing gets pushed along out of nowhere): the heavier one says how strong
export const pull = (a, b) => { const f = a.m > b.m ? added(a) : b.m > a.m ? added(b) : Math.max(added(a), added(b)); return G * (1 + (FEEL.ADDED - 1) * f); };
export const lit = (b) => b.k === 's' || b.k === 'n' || ((b.k === 'p' || b.k === 'm') && b.m >= FEEL.LIT);
export function sizeOf(b) { if (b.k === 'h') return clamp(0.16 * cbrt(b.m), 0.1, 0.5); if (b.k === 'n') return 0.09; const star = clamp(0.7 * cbrt(b.m), 0.26, 1.4); if (b.k === 's') return star; const r = b.r0 * clamp(cbrt(b.m / b.m0), 0.45, 2); return lit(b) ? Math.max(r, star) : r; }

const body = (id, k, m, r0, x, y, z, vx, vy, vz, n = 0) => { const b = { id, k, x, y, z, vx, vy, vz, m, m0: m, r0, hot: 0, born: n, safe: 0, of: null, ox: 0, oz: 0, cr: [], r: 0, ax: 0, ay: 0, az: 0 }; b.r = sizeOf(b); return b; };

export class World {
  constructor() { this.n = 0; this.s = 1; this.c = 0; this.b = []; this.d = []; this.w = []; this.o = []; this.ev = []; }   // (o: what has flown off for good, and which way: [id, x, y, z])
  rnd() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }
  find(id) { for (const b of this.b) if (b.id === id) return b; return null; }

  // --- the start: where trip.js has the planets on this day, each as fast as a round way asks for. moon: how far round it is, in turns
  static open(day, moon, seed) {
    const w = new World(); w.s = seed; w.b.push(body('sunce', 's', 1, 0.7, 0, 0, 0, 0, 0, 0)); let px = 0, pz = 0;
    for (const B of BODIES) { const [s, c] = sincos((B.J[0] + B.J[1] * day) / 360), r = B.r, v = Math.sqrt(G * r * r / ((r * r + EPS) * Math.sqrt(r * r + EPS))), m = NATURAL[B.id]; w.b.push(body(B.id, 'p', m, B.size, -s * r, 0, -c * r, -c * v, 0, s * v)); px -= c * v * m; pz += s * v * m; }
    w.b[0].vx = -px; w.b[0].vz = -pz; const e = w.find('zemlja'), q = body('mesec', 'm', 1.2e-7, 0.05, 0, 0, 0, 0, 0, 0), [s, c] = sincos(moon); q.of = 'zemlja'; q.ox = c; q.oz = s; w.b.push(q); w.ride(q, e, 0); return w.round();
  }
  // the Moon isn't pulled by the Earth (as close as it is drawn, the Sun would have it): it rides round it, until something heavy comes near or the Earth is gone
  ride(q, e, dt) { if (dt) { const c = MCOS, s = MSIN, x = q.ox * c - q.oz * s, z = q.ox * s + q.oz * c, l = Math.sqrt(x * x + z * z) || 1; q.ox = x / l; q.oz = z / l; } const d = Math.max(0.42, e.r * 2.2), v = d * MOONW; q.x = e.x + q.ox * d; q.y = e.y + q.ox * d * 0.09; q.z = e.z + q.oz * d; q.vx = e.vx - q.oz * v; q.vy = e.vy; q.vz = e.vz + q.ox * v; }

  // --- one tick: half the way, the pull, the other half (so no way round grows or shrinks by itself)
  step() {
    const L = this.b, N = L.length, h = DT / 2;
    for (let i = 0; i < N; i++) { const b = L[i]; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.ax = b.ay = b.az = 0; }
    for (let i = 0; i < N; i++) { const a = L[i]; for (let j = i + 1; j < N; j++) { const b = L[j], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, q = x * x + y * y + z * z + EPS, k = pull(a, b) / (q * Math.sqrt(q)), p = k * b.m, o = k * a.m; a.ax += x * p; a.ay += y * p; a.az += z * p; b.ax -= x * o; b.ay -= y * o; b.az -= z * o; } }
    // the whole picture is held over the room: the same soft push for all, so it changes nothing between them
    let M = 0, X = 0, Y = 0, Z = 0, U = 0, V = 0, W = 0; for (let i = 0; i < N; i++) { const b = L[i], q = 1 - (b.x * b.x + b.y * b.y + b.z * b.z) / 1600; if (q <= 0) continue; const m = b.m * q * q; M += m; X += b.x * m; Y += b.y * m; Z += b.z * m; U += b.vx * m; V += b.vy * m; W += b.vz * m; }
    let tx = 0, ty = 0, tz = 0; if (M > 0) { tx = (X * 0.04 + U * 0.4) / M; ty = (Y * 0.04 + V * 0.4) / M; tz = (Z * 0.04 + W * 0.4) / M; }
    for (let i = 0; i < N; i++) { const b = L[i]; b.vx += (b.ax - tx) * DT; b.vy += (b.ay - ty) * DT; b.vz += (b.az - tz) * DT; const q = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz; if (q > 196) { const k = 14 / Math.sqrt(q); b.vx *= k; b.vy *= k; b.vz *= k; } b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (b.hot > 0) b.hot = b.hot < 1e-3 ? 0 : b.hot * COOLING; }
    this.n++;
    for (let i = 0; i < N; i++) { const q = L[i]; if (!q.of) continue; const e = this.find(q.of); if (!e) { q.of = null; continue; } this.ride(q, e, 1); let tug = 0; for (let j = 0; j < N; j++) { const b = L[j]; if (b === e || b === q || b.m < 1e-5) continue; const x = b.x - e.x, y = b.y - e.y, z = b.z - e.z, d = x * x + y * y + z * z; tug += 2 * pull(b, e) * b.m / (d * Math.sqrt(d) + 1e-9); } if (tug > MOONW * MOONW / 3) { q.of = null; this.tell('loose', q, e); } }
    if (this.w.length) this.blasts();
    this.meet();
    for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; if (b.x * b.x + b.y * b.y + b.z * b.z > FEEL.LOST * FEEL.LOST) { this.tell('lost', b); if (b.k !== 'c') { const l = Math.sqrt(b.x * b.x + b.y * b.y + b.z * b.z); if (this.o.length >= 8) this.o.shift(); this.o.push([b.id, Math.round(b.x / l * 1e3) / 1e3, Math.round(b.y / l * 1e3) / 1e3, Math.round(b.z / l * 1e3) / 1e3]); } this.drop(b); } }
    if (this.d.length) this.d = this.d.filter((c) => c.h || this.n - c.n < 14 * HZ);
    if (this.n % GRID === 0) this.round();
  }
  tell(k, a, b = null, more = null) { this.ev.push({ n: this.n, k, a: a ? a.id : null, b: b ? b.id : null, x: a ? a.x : 0, y: a ? a.y : 0, z: a ? a.z : 0, r: a ? a.r : 0, ...more }); }
  drop(b) { const i = this.b.indexOf(b); if (i >= 0) this.b.splice(i, 1); this.d = this.d.filter((c) => c.h !== b.id); for (const q of this.b) if (q.of === b.id) { q.of = null; q.safe = this.n + 60; } }
  // one more body; full: the oldest piece makes room, or it doesn't come
  add(b) { if (this.b.length >= MOST) { if (b.k === 'c') return null; const o = this.b.find((q) => q.k === 'c'); if (!o) return null; this.drop(o); } this.b.push(b); return b; }

  // --- who touches whom: over the whole of the last step, so nothing slips through anything
  meet() {
    for (let i = 0; i < this.b.length; i++) for (let j = i + 1; j < this.b.length; j++) { const p = this.b[i], q = this.b[j], R = p.r + q.r, x = q.x - p.x; if (x > R + 0.25 || x < -R - 0.25) continue; if (p.safe > this.n || q.safe > this.n || p.of === q.id || q.of === p.id) continue;
      const y = q.y - p.y, z = q.z - p.z, u = q.vx - p.vx, v = q.vy - p.vy, w = q.vz - p.vz, vv = u * u + v * v + w * w, t = vv > 0 ? clamp(-(x * u + y * v + z * w) / vv, -DT, 0) : 0, X = x + u * t, Y = y + v * t, Z = z + w * t; if (X * X + Y * Y + Z * Z >= R * R) continue;
      const big = q.m > p.m ? q : p; this.crash(big, big === p ? q : p, Math.sqrt(vv)); i = -1; break; }
  }
  crash(a, b, v) {
    // where on a: the way to b as it was a step ago. up: round what the pieces will go
    const rx = b.vx - a.vx, ry = b.vy - a.vy, rz = b.vz - a.vz; let nx = b.x - a.x - rx * DT, ny = b.y - a.y - ry * DT, nz = b.z - a.z - rz * DT; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l > 1e-9) { nx /= l; ny /= l; nz /= l; } else { nx = 1; ny = nz = 0; }
    const at = { nx, ny, nz, v, px: a.x + nx * a.r, py: a.y + ny * a.r, pz: a.z + nz * a.r, s: b.r }, part = b.m / a.m, M = a.m + b.m, starry = (q) => q.k === 'h' || lit(q);
    const both = () => { const k = b.m / M; a.vx += rx * k; a.vy += ry * k; a.vz += rz * k; a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; a.z += (b.z - a.z) * k; };
    if (starry(a) || starry(b)) {
      if (b.k === 'h' && a.k !== 'h') { const id = a.id, k = b.k; both(); a.k = k; a.m = Math.min(MASS[1], M); a.m0 = a.m; a.r = sizeOf(a); this.tell('eaten', a, b, at); a.id = b.id; for (const q of this.b) if (q !== b && q.of === id) q.of = null; this.d = this.d.filter((c) => c.h !== id); this.b.splice(this.b.indexOf(b), 1); this.cloud('disc', a, at, rx, ry, rz, a.r * 1.7, a.r * 2.6); return; }   // (a hole lighter than what it meets still wins)
      both(); a.m = Math.min(MASS[1], M); const two = starry(b); this.drop(b);
      if (a.k === 'h') { a.m0 = a.m; a.r = sizeOf(a); this.tell(b.k === 'h' ? 'holes' : 'eaten', a, b, at); if (b.k === 'h') this.wave(a, 0.25, 'ripple'); else if (b.k !== 'c') this.cloud('disc', a, at, rx, ry, rz, a.r * 1.7, a.r * 2.6); return; }
      if (two) { a.k = 's'; a.hot = 1; a.m0 = a.m; if (a.m >= FEEL.FALL) { a.k = 'h'; a.hot = 0; a.r = sizeOf(a); this.tell('nova', a, b, at); this.wave(a, 1, 'nova'); } else { a.r = sizeOf(a); this.tell('stars', a, b, at); this.wave(a, 0.4, 'flash'); } return; }
      a.hot = Math.max(a.hot, clamp(b.r * 2.5, 0.05, 1)); if (a.k === 's') a.m0 = a.m; a.r = sizeOf(a); this.tell('burnt', a, b, at); return;
    }
    if (part > 0.25 && v > FEEL.SMASH && b.k !== 'c') { const g = body('', 'c', M, cbrt(a.r * a.r * a.r + b.r * b.r * b.r), a.x + (b.x - a.x) * b.m / M, a.y + (b.y - a.y) * b.m / M, a.z + (b.z - a.z) * b.m / M, a.vx + rx * b.m / M, a.vy + ry * b.m / M, a.vz + rz * b.m / M); this.tell('smash', a, b, { ...at, r: g.r }); this.drop(a); this.drop(b); this.cloud('burst', g, at, rx, ry, rz, g.r, 1.6); this.pieces(g, 6, null, 0.8); return; }
    const small = b.k === 'c' || part < 0.02, r3 = cbrt(a.r0 * a.r0 * a.r0 + b.r * b.r * b.r); both(); a.m0 = a.m0 * M / a.m; a.m = Math.min(MASS[1], M); a.r0 = r3; a.r = sizeOf(a); this.drop(b);
    const old = a.cr.length > 1 ? a.cr.slice(-1) : a.cr; a.cr = [...old, [nx, ny, nz, clamp(b.r / a.r * 1.5, 0.12, 0.95), this.n]]; a.hot = Math.max(a.hot, small ? 0.15 : clamp(0.45 + part * 2, 0, 1));
    this.tell(small ? 'hit' : 'merge', a, b, at); if (b.k !== 'c') { this.cloud('ring', a, at, rx, ry, rz, a.r * 1.55, a.r * clamp(0.5 + part * 3, 0.5, 1.4)); if (!small) this.pieces(a, 3, at, 0.5, b); }
  }
  // debris nobody works out one by one: a cloud is a line of numbers and debris.js draws the same grains from it on every page. One for each body
  cloud(k, h, at, rx, ry, rz, a, w) {
    const { nx, ny, nz } = at; let ux = ny * rz - nz * ry, uy = nz * rx - nx * rz, uz = nx * ry - ny * rx, l = Math.sqrt(ux * ux + uy * uy + uz * uz); if (l < 0.05) { ux = this.rnd() - 0.5; uy = 1; uz = this.rnd() - 0.5; const d = ux * nx + uy * ny + uz * nz; ux -= nx * d; uy -= ny * d; uz -= nz * d; l = Math.sqrt(ux * ux + uy * uy + uz * uz); if (l < 1e-6) { ux = nx === 0 ? 1 : 0; uy = 0; uz = 1 - ux; l = 1; } }
    const own = k === 'burst' ? null : h.id; if (own) this.d = this.d.filter((c) => c.h !== own); if (this.d.length >= RINGS) this.d.splice(Math.max(0, this.d.findIndex((c) => !c.h)), 1);
    this.rnd(); this.d.push({ k, h: own, n: this.n, s: this.s, a, w, ux: ux / l, uy: uy / l, uz: uz / l, nx, ny, nz, x: h.x, y: h.y, z: h.z, vx: h.vx, vy: h.vy, vz: h.vz });
  }
  // the few pieces that are bodies: they fly, fall back, hit others
  pieces(g, many, at, fast, from = g) { for (let i = 0; i < many; i++) { let x = this.rnd() * 2 - 1, y = (this.rnd() * 2 - 1) * 0.6, z = this.rnd() * 2 - 1; if (at) { x = x * 0.8 + at.nx; y = y * 0.8 + at.ny; z = z * 0.8 + at.nz; } const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-3) { x = 1; y = z = 0; } else { x /= l; y /= l; z /= l; } const r = clamp(from.r * (0.16 + 0.16 * this.rnd()), 0.012, 0.09), d = (g.r + r) * 1.1, v = fast * (0.6 + 0.9 * this.rnd()), m = Math.max(MASS[0], Math.min(from.m * 0.01, 1e-5)); const c = this.add(body('k' + ++this.c, 'c', m, r, g.x + x * d, g.y + y * d, g.z + z * d, g.vx + x * v, g.vy + y * v, g.vz + z * v, this.n)); if (c) { c.hot = 1; c.safe = this.n + 40; } } }
  wave(a, p, k) { if (this.w.length >= WAVES) this.w.shift(); this.w.push({ k, x: a.x, y: a.y, z: a.z, n: this.n, p }); }
  blasts() {
    for (const w of this.w) { if (w.k === 'ripple') continue; const r1 = (this.n - w.n) * DT * FEEL.SHOCK, r0 = r1 - DT * FEEL.SHOCK;
      for (const b of [...this.b]) { if (b.of) continue; const x = b.x - w.x, y = b.y - w.y, z = b.z - w.z, d = Math.sqrt(x * x + y * y + z * z); if (d <= r0 || d > r1 || d < 0.02) continue; if (w.p >= 1 && d < FEEL.ASH && (b.k === 'p' || b.k === 'm') && !lit(b)) { const at = { nx: x / d, ny: y / d, nz: z / d }; this.tell('ash', b); b.vx += x / d * 2; b.vy += y / d * 2; b.vz += z / d * 2; this.cloud('burst', b, at, 0, 0, 0, b.r, 1.2); this.drop(b); continue; } const k = w.p * FEEL.PUSH / (1 + d * 0.12) / (1 + b.m / 0.02) / d; b.vx += x * k; b.vy += y * k; b.vz += z * k; if (!lit(b) && b.k !== 'h') b.hot = Math.max(b.hot, w.p * clamp(1.3 - d * 0.12, 0, 1)); } }
    this.w = this.w.filter((w) => (this.n - w.n) * DT * FEEL.SHOCK < FEEL.LOST);
  }

  // --- WHAT HE CAN DO (e: a change as the rule has checked it, share.js)
  // whose pull is strongest where it stands (nobody much lighter than itself)
  lord(b) { let best = null, most = 0; for (const q of this.b) { if (q === b || q.of || q.k === 'c' || q.m < b.m * 0.1) continue; const x = q.x - b.x, y = q.y - b.y, z = q.z - b.z, f = pull(q, b) * q.m / (x * x + y * y + z * z + 1e-6); if (f > most) { most = f; best = q; } } return best; }
  // round its lord, r from it (or where it is), the way round it went before
  circle(b, r = 0) {
    const a = this.lord(b); if (!a) return; let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l; const d = r ? Math.max(r, a.r + b.r + 0.05) : l, vx = b.vx - a.vx, vy = b.vy - a.vy, vz = b.vz - a.vz;
    let ux = y * vz - z * vy, uy = z * vx - x * vz, uz = x * vy - y * vx, m = Math.sqrt(ux * ux + uy * uy + uz * uz); if (m < 0.02) { ux = -y * x; uy = 1 - y * y; uz = -y * z; m = Math.sqrt(ux * ux + uy * uy + uz * uz); if (m < 1e-3) { ux = 1; uy = uz = 0; m = 1; } } ux /= m; uy /= m; uz /= m;
    const v = Math.sqrt(pull(a, b) * (a.m + b.m) / d); b.x = a.x + x * d; b.y = a.y + y * d; b.z = a.z + z * d; b.vx = a.vx + (uy * z - uz * y) * v; b.vy = a.vy + (uz * x - ux * z) * v; b.vz = a.vz + (ux * y - uy * x) * v;
  }
  apply(e) {
    if (e.k === 'put') { const S = { planet: ['p', 1e-5, 0.1], star: ['s', 1, 0.7], hole: ['h', 5, 0.27] }[e.what], b = body('x' + e.q, S[0], e.m || S[1], S[2], e.p[0], e.p[1], e.p[2], 0, 0, 0, this.n); if (S[0] === 'p') { b.m0 = S[1]; b.r = sizeOf(b); } if (!this.add(b)) return; if (e.v) { b.vx = e.v[0]; b.vy = e.v[1]; b.vz = e.v[2]; } else this.circle(b); this.tell('new', b); return; }
    const b = this.find(e.id); if (!b) return;
    if (e.k === 'set') { b.of = null; b.x = e.p[0]; b.y = e.p[1]; b.z = e.p[2]; this.circle(b); b.safe = 0; }
    else if (e.k === 'mass') { const was = lit(b); b.m = clamp(b.m0 * e.x, MASS[0], MASS[1]); b.r = sizeOf(b); if (!was && lit(b)) this.tell('lights', b); }
    else if (e.k === 'way') { if (!b.of) { this.circle(b, e.r); b.safe = 0; } }
    else if (e.k === 'throw') { b.of = null; if (e.p) { b.x = e.p[0]; b.y = e.p[1]; b.z = e.p[2]; } if (e.v) { b.vx = e.v[0]; b.vy = e.v[1]; b.vz = e.v[2]; } b.safe = 0; }
    else if (e.k === 'gone') { this.tell('gone', b); this.drop(b); }
    else if (e.k === 'blow' && b.k !== 'h') { if (lit(b)) { const hole = b.m >= 3; b.k = hole ? 'h' : 'n'; b.m = hole ? b.m * 0.4 : Math.max(0.02, b.m * 0.12); b.m0 = b.m; b.of = null; b.cr = []; b.hot = 0; b.r = sizeOf(b); this.d = this.d.filter((c) => c.h !== b.id); this.tell('nova', b); this.wave(b, 1, 'nova'); } else { this.tell('smash', b); const at = { nx: 1, ny: 0, nz: 0 }; this.drop(b); this.cloud('burst', b, at, 0, 0, 0, b.r, 1.4); this.pieces(b, b.k === 'c' ? 0 : b.k === 'm' ? 2 : 6, null, 0.8); } }
  }

  // --- handed over: whole numbers, micrometres (masses finer). What is packed on a GRID tick is exactly what every page has there
  pack() { const o = (v) => v.map(Q); return { n: this.n, s: this.s, c: this.c, b: this.b.map((b) => [b.id, b.k, ...o([b.x, b.y, b.z, b.vx, b.vy, b.vz]), QM(b.m), QM(b.m0), Q(b.r0), Q(b.hot), b.born, b.safe > this.n ? b.safe : 0, b.of || 0, Q(b.ox), Q(b.oz), ...b.cr.map((c) => [...c.slice(0, 4).map((v) => Math.round(v * 1e3) + 0), c[4]])]), d: this.d.map((c) => [c.k, c.h || 0, c.n, c.s, ...o([c.a, c.w, c.ux, c.uy, c.uz, c.nx, c.ny, c.nz]), ...(c.h ? [] : o([c.x, c.y, c.z, c.vx, c.vy, c.vz]))]), w: this.w.map((w) => [w.k, w.n, ...o([w.x, w.y, w.z, w.p])]), o: this.o.map((a) => a.slice()) }; }
  static unpack(P) {
    const w = new World(), u = 1e6; w.n = P.n; w.s = P.s; w.c = P.c;
    w.b = P.b.map((a) => { const b = body(a[0], a[1], a[8] / 1e12, a[10] / u, a[2] / u, a[3] / u, a[4] / u, a[5] / u, a[6] / u, a[7] / u, a[12]); b.m0 = a[9] / 1e12; b.hot = a[11] / u; b.safe = a[13]; b.of = a[14] || null; b.ox = a[15] / u; b.oz = a[16] / u; b.cr = a.slice(17).map((c) => [c[0] / 1e3, c[1] / 1e3, c[2] / 1e3, c[3] / 1e3, c[4]]); b.r = sizeOf(b); return b; });
    w.d = P.d.map((a) => { const v = a.slice(4).map((q) => q / u), [r, l, ux, uy, uz, nx, ny, nz, x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0] = v; return { k: a[0], h: a[1] || null, n: a[2], s: a[3], a: r, w: l, ux, uy, uz, nx, ny, nz, x, y, z, vx, vy, vz }; });
    w.w = P.w.map((a) => ({ k: a[0], n: a[1], x: a[2] / u, y: a[3] / u, z: a[4] / u, p: a[5] / u })); w.o = (P.o || []).map((a) => a.slice()); return w;
  }
  round() { const w = World.unpack(this.pack()); this.b = w.b; this.d = w.d; this.w = w.w; this.o = w.o; return this; }
  copy() { const w = new World(); w.n = this.n; w.s = this.s; w.c = this.c; w.b = this.b.map((b) => ({ ...b })); w.d = this.d.slice(); w.w = this.w.slice(); w.o = this.o.slice(); return w; }
}
const [MSIN, MCOS] = sincos(1 / FEEL.MONTH / HZ), COOLING = 1 - DT / FEEL.COOL;

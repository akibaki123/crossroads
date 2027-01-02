// The island: the volcano one climbs (a path once round it up to the ledges, a treasure room inside), its lava
// down to the sand, palms, the sandcastle and the sand heap one is shot into.
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { SPOTS, S } from '../spots.js';
import { VO, TR, TAU, G0, rng, noise, clamp, LAND_ISLE, LAND_TOWN, LANDS, LOBE, ISLE, sdPoly } from './lib.js';
import { palm, crate, barrel, torch, flame, blades, boat, horn } from './dress.js';
import { buildCave, caveR } from './cave.js';

export const RX = 12.5, RZ = 8.6, VH = 20, BASE = 0.2;
export const rr = (t, a) => (0.8 * Math.pow(1 - clamp(t), 1.5) + 0.2) * (1 + 0.05 * Math.sin(a * 5 + t * 4) + 0.03 * Math.sin(a * 9 - t * 7));
// a point of the cone's skin at angle a and height share t, pushed out by o
export const vp = (a, t, o = 0) => { const k = rr(t, a); return [VO[0] + Math.cos(a) * (RX * k + o), BASE + t * VH, VO[1] + Math.sin(a) * (RZ * k + o)]; };
const MOUTHS = [[2.72, 0.2], [0.5, 0.22]];
const SKIN = 0.36;   // how far his middle stays out of the rock he slides on (a little under his own r, walk.js: on the rock he always counts as blocked, nobody stands there)
// the earthquake machine stands back in a niche in the rock: the cells of the skin left open for it
const NICHE = { a: 0.217, c0: -3, c1: 9, r0: 7, r1: 12 };
const nearNiche = (a, t) => t > 0.3 && t < 0.66 && Math.abs(Math.atan2(Math.sin(a - NICHE.a), Math.cos(a - NICHE.a))) < 0.5;
export const A0 = 3.08, A1 = 7.9, PH = 10.2, RL = PH + 0.1;
const LEDGE = [14.3, 13];   // the roulette's ledge: its outer edge, an oval
export const py = (a) => 0.05 + (a - A0) / (A1 - A0) * PH;
const at = (p, a, t, o) => [...p, Math.cos(a) * RZ, Math.sin(a) * RX];   // (a flow's point carries which way the skin faces)
export const FLOWS = [[1.35, 0.02, 1], [5.3, 0.02, 1.25], [4.1, 0.3, 0.8], [5.72, 0.02, 1], [3.45, 0.5, 0.7], [0.55, 0.7, 0.5], [3.0, 0.02, 0.8]];

export async function buildIsland(c) {
  const P = c.pile('island');
  cone(c, P); await rest(); path(c, P); await rest(); treasure(c, P); await rest(); buildCave(c, P, vp, MOUTHS, VH, BASE); await rest(); shore(c, P); await rest();
  const flows = [];
  for (const [a, t, k] of FLOWS) {
    const up = [a, a + TAU].find((q) => q > A0 && q < A1), yp = up === undefined ? null : py(up), cross = yp !== null && yp / VH > t && yp > 1, end = cross ? (yp + 0.35) / VH : t, pts = [], N = 26;
    for (let i = 0; i <= N; i++) { const u = i / N, th = 1.0 - (1.0 - end) * u, aa = a + (0.07 * Math.sin(u * 11 + a * 3) + 0.04 * Math.sin(u * 23)) * (cross ? 1 - u * u : 1); pts.push(at(vp(aa, th, 0.3), aa)); }
    const foot = (P0) => { const q = P0[P0.length - 1]; for (let i = 1; i <= 4; i++) P0.push([q[0] + Math.cos(a) * i * 0.6, 0.36 - i * 0.03, q[2] + Math.sin(a) * i * 0.5, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 1]); };
    if (!cross) { if (t < 0.05) foot(pts); flows.push({ pts, w: t < 0.05 ? (u) => k * (0.32 + 0.62 * u) : (u) => k * (0.32 + 0.62 * u) * Math.min(1, (1 - u) * 5) }); continue; }
    // it comes down into a basin at the path's inner edge, runs under the path's planks and out of the wall below
    flows.push({ pts, w: (u) => k * (0.32 + 0.5 * u) });
    const lo = [], o1 = vp(a, yp / VH, 2.62), d1 = vp(a, (yp - 3.2) / VH, 0.2); for (let i = 0; i <= 22; i++) { const y = (yp - 0.32) * (1 - i / 22) + 0.2 * (i / 22), s = (yp - y) / 3.2, aa = a + 0.05 * Math.sin(i * 0.6) * Math.min(1, i / 6), q = s < 1 ? [o1[0] + (d1[0] - o1[0]) * s, y + BASE, o1[2] + (d1[2] - o1[2]) * s] : vp(aa, y / VH, 0.3); lo.push([...q, Math.cos(a) * RZ, Math.sin(a) * RX, s < 1 ? -3 : 0.35]); } foot(lo); flows.push({ pts: lo, w: (u) => k * (0.62 + 0.5 * u) });
    const Y = yp + BASE, B = vp(a, yp / VH, 0.1); P.cyl(0.56, 0.56, 0.05, '#ff7a1c', B[0], Y + 0.12, B[2], { glow: true, pulse: 1 }, 14); for (let i = 0; i < 10; i++) { const b = i / 10 * TAU; P.rock(0.2 + (i % 3) * 0.05, i % 2 ? '#3a2834' : '#54394a', B[0] + Math.cos(b) * 0.62, Y + 0.14, B[2] + Math.sin(b) * 0.62, { ry: i, rx: i * 2 }); } c.col.circle(B[0], B[2], 0.62, Y - 0.5, Y + 1.6); c.lamp(B[0], Y + 1, B[2], '#ff7a20', 1.2, 6);
    const yaw = Math.atan2(Math.cos(a) * RZ, Math.sin(a) * RX), M1 = vp(a, yp / VH, 1.75); P.at(M1[0], Y + 0.02, M1[2], yaw).box(1.1, 0.03, 1.55, '#ff6a14', 0, 0, 0, { glow: true, pulse: 1 }); for (let i = 0; i < 7; i++) P.box(1.3, 0.07, 0.11, '#2a2028', 0, 0.02, -0.72 + i * 0.24, { m: 'metal' }); for (const s of [-1, 1]) P.box(0.14, 0.09, 1.7, '#3a2c34', s * 0.62, 0, 0, { m: 'metal' }); P.end();
    const M2 = vp(a, yp / VH, 2.5); for (let i = 0; i <= 6; i++) { const b = i / 6 * Math.PI; P.rock(0.24, i % 2 ? '#3a2834' : '#54394a', M2[0] + Math.sin(a + 1e-6) * -Math.cos(b) * 0.62, Y - 0.72 + Math.sin(b) * 0.5, M2[2] + Math.cos(a) * Math.cos(b) * 0.62, { rx: i, ry: i }); }
  }
  const pools = FLOWS.filter((f) => f[1] < 0.05).map(([a, , k], i) => { const q = vp(a, 0, 2.4); return [q[0], 0.34 + i * 0.004, q[2], 1.5 * k, 1.2 * k]; });
  pools.push([VO[0], BASE + VH - 0.5, VO[1], RX * 0.2, RZ * 0.2]);
  // the melt lights the rock beside it
  for (const f of flows) for (let i = 3; i < f.pts.length - 2; i += 4) { const p = f.pts[i]; c.lamp(p[0] + p[3] * 0.9, p[1] + 0.4, p[2] + p[4] * 0.9, '#ff5a14', 1.5, 5.5); }
  return { flows, pools };
}

function cone(c, P) {
  const N = 90, R = 20, G = [[], [], []];
  const pt = (i, r) => { const a = (i % N) / N * TAU, t = r / R, rough = r > 2 ? noise(Math.cos(a) * 9, t * 14, Math.sin(a) * 9) * 0.75 + noise(Math.cos(a) * 23, t * 33, Math.sin(a) * 23) * 0.3 - 0.35 : -0.1; return vp(a, t, rough); };
  for (let i = 0; i < N; i++) for (let r = 0; r < R; r++) {
    const am = (i + 0.5) / N * TAU;
    if (r < 4 && MOUTHS.some((m) => Math.abs(am - m[0]) < m[1] * (r === 3 ? 0.55 : 1))) continue;
    if (r >= NICHE.r0 && r < NICHE.r1 && [i, i - N].some((q) => q >= NICHE.c0 && q < NICHE.c1)) continue;
    const a = pt(i, r), b = pt(i + 1, r), d = pt(i + 1, r + 1), e = pt(i, r + 1);
    const g = G[(Math.floor(r / 2 + noise(i * 0.3, r * 0.2) * 2 + 4)) % 3]; g.push(...a, ...d, ...b, ...a, ...e, ...d);
  }
  niche(c, P, (i, r) => pt(i + N, r));
  P.tris(G[0], '#5a3c4a', { m: 'rock' }).tris(G[1], '#6e4a52', { m: 'rock' }).tris(G[2], '#45303e', { m: 'rock' });
  // the rim: jagged teeth round the mouth, hot inside
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.rock(0.7 + 0.35 * Math.sin(i * 5), i % 2 ? '#3a2834' : '#54394a', VO[0] + Math.cos(a) * RX * 0.215, BASE + VH - 0.1 + 0.45 * Math.sin(i * 3), VO[1] + Math.sin(a) * RZ * 0.215, { rx: i, ry: i * 2, sy: 1.3 }); }
  P.cyl(RX * 0.18, RX * 0.12, 1.4, '#ff6a14', VO[0], BASE + VH - 1.9, VO[1], { open: true, glow: true, sz: RZ / RX }, 20);
  c.lamp(VO[0], BASE + VH + 2, VO[1], '#ff6a1f', 2.6, 14); c.halo(VO[0], BASE + VH + 0.6, VO[1], '#ff5a18', 11, 0.55);
  { const rs = rng(44); for (let i = 0; i < 90; i++) { const a = rs() * TAU, k = rs(); c.puff({ at: [VO[0] + Math.cos(a) * (k < 0.5 ? 2 : 13 + rs() * 7), k < 0.5 ? BASE + VH - 1 : 0.5 + rs() * 3, VO[1] + Math.sin(a) * (k < 0.5 ? 1.4 : 9 + rs() * 6)], size: 0.07 + rs() * 0.07, color: rs() < 0.6 ? '#ff8a2a' : '#ffc84a', a: 0.95, kind: 5, phase: rs() }); } }
  // the two ways in: rough stone arches
  for (const [a, w] of MOUTHS) for (let i = 0; i < 11; i++) { const q0 = -1 + i / 5, h = 0.35 + 3.9 * Math.sqrt(Math.max(0, 1 - q0 * q0 * 0.96)), q = vp(a + q0 * w * 1.12, Math.max(0, h - BASE) / VH, 0.1); P.rock(0.66 + 0.15 * Math.sin(i * 4), '#4a3440', q[0], h, q[2], { rx: i, ry: i * 2 }); }
  // the body can't be walked into: a shell, open at the mouths
  // (skinR: how far out the rock is for somebody whose foot is at y; inMouth: he stands before one of the two ways in)
  const angle = (vx, vz) => Math.atan2(vz / RZ, vx / RX), skinR = (a, y) => { const k = rr((y - BASE + 0.8) / VH, a); return Math.hypot(Math.cos(a) * (RX * k), Math.sin(a) * (RZ * k)) - 0.25; }, inMouth = (a) => MOUTHS.some((m) => Math.abs(Math.atan2(Math.sin(a - m[0]), Math.cos(a - m[0]))) < m[1] * 0.85);
  const body = (x, z, y, r) => {
    const vx = x - VO[0], vz = z - VO[1]; if (Math.abs(vx) > RX + 3 || Math.abs(vz) > RZ + 3 || y > BASE + VH) return false;
    const a = angle(vx, vz), R0 = skinR(a, y), d = Math.hypot(vx, vz);
    if (d > R0 + r) return false;
    if (y < 1.6) { if (inMouth(a)) return false; return d > Math.min(R0 - 1.05, caveR(vx, vz) - 0.15) - r; }
    return true;
  };
  body.body = true; c.col.fns.push(body);
  // ...nor fallen into (his 30 Dec: off the path one fell through the skin and stood in the wall): whoever comes down on it lies on it at the height where it would stop him, and slides down and out to the foot.
  const skinY = (vx, vz) => { const a = angle(vx, vz), d = Math.hypot(vx, vz) - SKIN; if (d >= skinR(a, BASE)) return null; if (d < skinR(a, BASE + VH - 0.4)) return BASE + VH - 0.4; let lo = BASE, hi = BASE + VH - 0.4; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (d < skinR(a, m)) lo = m; else hi = m; } return hi; };
  c.col.slopes.push((x, z, y) => {
    const vx = x - VO[0], vz = z - VO[1]; if (Math.abs(vx) > RX + 1 || Math.abs(vz) > RZ + 1) return null; const a = angle(vx, vz), top = Math.min(y + 0.05, BASE + VH - 0.4); if (Math.hypot(vx, vz) - SKIN < skinR(a, top) && top > y) return null;   // (he stands inside, in the cave)
    const Y = skinY(vx, vz); if (Y === null || Y > y + 0.05 || (Y < 1.6 && inMouth(a))) return null;
    let dx = vx / (RX * RX), dz = vz / (RZ * RZ); const l = Math.hypot(dx, dz); if (l < 1e-4) { dx = -0.4; dz = 0.9; } else { dx /= l; dz /= l; } return { y: Y, slide: [dx, dz] };
  });
  // boulders thrown round its foot
  const rand = rng(8); for (let i = 0; i < 26; i++) { const a = rand() * TAU, q = vp(a, 0, 1.0 + rand() * 2.6); if (MOUTHS.some((m) => Math.abs(a - m[0]) < 0.4) || FLOWS.some((f) => Math.abs(a - f[0]) < 0.14) || (a > A0 - 0.2 && a < A0 + 0.7) || Math.abs(a - 1.9) < 0.75 || Math.abs(a - 4.75) < 0.65) continue; const s = 0.25 + rand() * 0.6; P.rock(s, '#4a3642', q[0], 0.3, q[2], { ry: a, sy: 0.7 }); if (s > 0.5) c.col.circle(q[0], q[2], s, -1, 2); }
}

const QL = [6.3, 6.7];   // from where to where along the path the earthquake's wider spot runs
const DOWN = [20, 24];   // the piece of the path (its steps) that is open to the stair down to the cannons (his 1 Jan: "open one of these ropes and add a few stairs")
const PATH_RAIL = 112 / 130;   // the share of the path's length its outer rail runs
// how far out the path reaches (m past the rock's skin, sketch units). Where its rail leaves its edge for a ledge's, the ground goes out to the rail with it: there were three holes behind the rail, on the way every step to the roulette and the earthquake takes (his 30 Dec: "i slipped without even trying")
const STEPS = 130, OUT = 2.5, reach = (() => {
  const onEdge = (a) => { const q = vp(a, py(a) / VH, 2.4); return [q[0], q[2]]; }, k = 6.5, i = vp(k, py(k) / VH, 4.6), corner = (q) => [VO[0] + (i[0] - VO[0]) / Math.cos(k) * Math.cos(q) * 0.97, VO[1] + (i[2] - VO[1]) / Math.sin(k) * Math.sin(q) * 0.97], aR = A0 + (A1 - A0) * PATH_RAIL;
  const L = [[6.195, QL[0], onEdge(6.195), corner(QL[0])], [QL[1], 6.788, corner(QL[1]), onEdge(6.788)], [aR, 1.5 + TAU, onEdge(aR), [VO[0] + Math.cos(1.5) * LEDGE[0] * 0.97, VO[1] + Math.sin(1.5) * LEDGE[1] * 0.97]]];
  const W = Array.from({ length: STEPS + 1 }, (_, n) => { const a = A0 + (A1 - A0) * n / STEPS; let o = OUT; for (const [a0, a1, p, q] of L) if (a >= a0 - 1e-6 && a <= a1 + 0.02) { const nx = q[1] - p[1], nz = p[0] - q[0], s = vp(a, py(a) / VH, 0), t = (nx * (p[0] - s[0]) + nz * (p[1] - s[2])) / (nx * Math.cos(a) + nz * Math.sin(a)); o = Math.max(OUT, Math.min(10, t + 0.1)); } return o; });
  for (let n = 1; n <= STEPS; n++) if (A0 + (A1 - A0) * n / STEPS > 1.5 + TAU && W[n] === OUT) W[n] = W[n - 1];   // (the last steps lie under the ledge)
  return (a) => { const u = clamp((a - A0) / (A1 - A0)) * STEPS, n = Math.min(STEPS - 1, Math.floor(u)); return W[n] + (W[n + 1] - W[n]) * (u - n); };
})();
// where on the path is (vx, vz) from the middle: [angle, how far out], the angle in the path's own turn, or null
const onPath = (vx, vz) => {
  let a = Math.atan2(vz / RZ, vx / RX), o = 0.95; while (a < A0 - 0.06) a += TAU; if (a > A1 + 0.06) return null;
  for (let it = 0; it < 6; it++) { const k = rr(py(a) / VH, a), c = Math.cos(a), s = Math.sin(a), na = Math.atan2(vz / (RZ * k + o), vx / (RX * k + o)); a = na + Math.round((a - na) / TAU) * TAU; o = Math.max(-0.7, Math.min(10, vx * c + vz * s - k * (RX * c * c + RZ * s * s))); }
  return a < A0 - 0.06 || a > A1 + 0.06 ? null : [a, o];
};
function path(c, P) {
  const N = STEPS, top = [], skirt = [], skirt2 = [], e = (a, o) => { const y = py(a), q = vp(a, y / VH, o); q[1] = y + BASE; return q; }, f = (a) => { if (py(a) > 3.6) return vp(a, (py(a) - 3.2) / VH, -0.3); const q = e(a, reach(a) + 0.4); q[1] = BASE - 0.06; return q; };
  for (let i = 0; i < N; i++) {
    const a = A0 + (A1 - A0) * i / N, b = A0 + (A1 - A0) * (i + 1) / N, i1 = e(a, -0.6), i2 = e(b, -0.6), o1 = e(a, reach(a)), o2 = e(b, reach(b)), d1 = f(a), d2 = f(b);
    top.push(...i1, ...i2, ...o2, ...i1, ...o2, ...o1); (i % 4 < 2 ? skirt : skirt2).push(...o1, ...o2, ...d2, ...o1, ...d2, ...d1);
    // a timber edge on the path, and a post under it every few steps down to the foot
    { const u1 = [o1[0], o1[1] + 0.07, o1[2]], u2 = [o2[0], o2[1] + 0.07, o2[2]]; const gap = i >= DOWN[0] && i < DOWN[1]; if (!gap && (b < QL[0] + 0.01 || a > QL[1] - 0.01)) P.rod(u1, u2, 0.11, '#b9803e', { m: 'planks' }, 4); if (i % 6 === 3 && py(a) > 0.6 && !gap) P.rod([o1[0] * 1.0, o1[1] - 0.05, o1[2]], [d1[0], d1[1], d1[2]], 0.13, '#8a5530', { m: 'planks' }, 5); }
    if (i % 4 === 0 && i / N <= PATH_RAIL && py(a) > 0.6 && !(a > QL[0] - 0.15 && a < QL[1] - 0.02)) {   // (none across the earthquake's wider spot; nowhere else a gap: one falls off only over it, his 30 Dec)
      const n = e(a + (A1 - A0) * 4 / N, 2.4), p = e(a, 2.4), more = i / N < PATH_RAIL && i !== DOWN[0];
      P.cyl(0.07, 0.09, 1.15, '#8a5530', p[0], p[1], p[2], { m: 'planks' }, 5);
      if (more) P.tube([[p[0], p[1] + 1.05, p[2]], [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2 + 0.75, (p[2] + n[2]) / 2], [n[0], n[1] + 1.05, n[2]]], 0.05, '#d8a860', {}, 6, 3);
      if (more) c.col.wall([p[0], p[2]], [n[0], n[2]], 0.2, p[1], p[1] + 1.6);
    }
    if (i % 13 === 6 && py(a) > 1 && !(a > QL[0] && a < QL[1])) { const p = e(a, reach(a) - 0.15); P.cyl(0.05, 0.07, 1.6, '#3a2430', p[0], p[1], p[2], {}, 5).cyl(0.13, 0.06, 0.18, '#2a2024', p[0], p[1] + 1.55, p[2], {}, 6); flame(c, p[0], p[1] + 2.0, p[2], 0.36); c.lamp(p[0], p[1] + 1.8, p[2], '#ff9a40', 0.6, 6); }
  }
  stair(c, P, e);
  P.tris(top, '#d0a672', { m: 'sand' }).tris(skirt, '#7d5450', { m: 'blocks' }).tris(skirt2, '#754c50', { m: 'blocks' });
  // green that has taken on the warm ground, and yellow crusts by the cracks
  { const rv = rng(57), G = [['#4f8a44', '#3f7a48', '#6a9a3c'], ['#8a9a3a', '#b08a34', '#6a7a34'], ['#3f7a48', '#2f6a40', '#5a9a50']]; for (let i = 0; i < 74; i++) { const a = rv() * TAU, t = 0.02 + rv() * rv() * 0.46, q = vp(a, t, 0.02); if (MOUTHS.some((m) => t < 0.24 && Math.abs(a - m[0]) < 0.45) || FLOWS.some((f) => Math.abs(a - f[0]) < 0.15)) continue; if (nearNiche(a, t)) continue; P.rock(0.24, '#4a3440', q[0], q[1] - 0.05, q[2], { ry: a, sy: 0.5 }); blades(P, q[0], q[1], q[2], 11, 0.55 + rv() * 0.4, G[i % 3], rv, { up: 1.5, w: 0.07, seg: 2 }); } }
  // stones along the path's inner side, so that the wall grows out of the ground
  { const rv = rng(91); for (let i = 0; i < 90; i++) { const a = A0 + 0.15 + (A1 - A0 - 0.3) * rv(), q = vp(a, py(a) / VH, -0.05 + rv() * 0.3), s = 0.12 + rv() * rv() * 0.4; if (py(a) < 0.4 || nearNiche(a, py(a) / VH + 0.03)) continue; P.rock(s, ['#4a3440', '#5e424a', '#3a2834'][i % 3], q[0], py(a) + BASE + s * 0.3, q[2], { ry: a * 9, rx: i, sy: 0.8 }); } }
  c.col.field([VO[0] - 18, VO[1] - 14, VO[0] + 18, VO[1] + 14], (x, z, up) => {
    const vx = x - VO[0], vz = z - VO[1], q = onPath(vx, vz); if (!q || q[1] < -0.7 || q[1] > reach(q[0]) + 0.05) return null;
    const h = py(clamp(q[0], A0, A1)) + BASE; return h <= up ? h : null;
  });
  // what is built out under the path (skirt) is as solid as the rock: from the outside nobody walks or jumps into it. (Only for who is outside the rock: under it lies the cave.) Most of a body's height with a jump in it: from a step's height to 3.4 over his foot
  c.col.fns.push((x, z, y, r) => {
    const vx = x - VO[0], vz = z - VO[1], d = Math.hypot(vx, vz); if (Math.abs(vx) > RX + 5 || Math.abs(vz) > RZ + 5) return false;
    const w = onPath(vx, vz); if (!w || w[0] < A0 || w[0] > A1) return false; const a = w[0], O = reach(a);
    const h = py(a), Y = h + BASE; if (y + 0.85 > Y - 0.15 || y + 3.4 < Y - 3.2) return false; const { x: kx, z: kz } = { x: Math.cos(a) * RX * rr((y - BASE + 0.8) / VH, a), z: Math.sin(a) * RZ * rr((y - BASE + 0.8) / VH, a) }; if (d < Math.hypot(kx, kz) - 0.6) return false;
    const far = (q) => Math.hypot(q[0] - VO[0], q[2] - VO[1]), o = far(vp(a, h / VH, O)), low = h > 3.6, u0 = low ? far(vp(a, (h - 3.2) / VH, -0.3)) : far(vp(a, h / VH, O + 0.4)), drop = low ? 3.2 : h + 0.06, top = Math.min(y + 3.4, Y - 0.15);
    for (let q = Math.max(y + 0.85, Y - drop); q <= top; q += 0.3) if (d < o + (u0 - o) * (Y - q) / drop + 0.15) return true; return d < o + (u0 - o) * (Y - top) / drop + 0.15;
  });
  // the ledges: the roulette's, and a wider spot for the earthquake machine
  ledge(c, P, 1.5, 2.86, 4.4, 3, ...LEDGE, RL, '#d0a672', true, vp(A0 + (A1 - A0) * PATH_RAIL, py(A0 + (A1 - A0) * PATH_RAIL) / VH, 2.4));
  const a = 6.5, y = py(a), i = vp(a, y / VH, -0.6), o = vp(a, y / VH, 4.6);
  ledge(c, P, a - TAU - 0.2, a - TAU + 0.2, (i[0] - VO[0]) / Math.cos(a), (i[2] - VO[1]) / Math.sin(a), (o[0] - VO[0]) / Math.cos(a), (o[2] - VO[1]) / Math.sin(a), y, '#c49a6a', false, null, 0.006, 4);
  // its two short sides, from the corners of its rail to where the path's own goes on
  for (const [q, at] of [[QL[0], [6.195, 2.4]], [QL[1], [6.788, 2.4]]]) { const Y = y + BASE, b = [VO[0] + (o[0] - VO[0]) / Math.cos(a) * Math.cos(q) * 0.97, VO[1] + (o[2] - VO[1]) / Math.sin(a) * Math.sin(q) * 0.97], p = vp(at[0], py(at[0]) / VH, at[1]), h = py(at[0]) + BASE; P.cyl(0.08, 0.09, 1.15, '#8a5530', p[0], h - 0.05, p[2], { m: 'planks' }, 5).rod([p[0], h + 1.05, p[2]], [b[0], Y + 1.05, b[1]], 0.065, '#c98c4e'); c.col.wall([p[0], p[2]], b, 0.2, Math.min(h, Y) - 0.3, Y + 1.6); }
}
// five steps of planks between two ropes, from the gap in the path's rail (DOWN) straight down to the sand by the cannons; a little wider at its foot
function stair(c, P, e) {
  const A = (i) => A0 + (A1 - A0) * i / STEPS, a = A((DOWN[0] + DOWN[1]) / 2), l = e(A(DOWN[0]), 2.4), r = e(A(DOWN[1]), 2.4), top = e(a, 2.5), F = 0.24, W = Math.hypot(r[0] - l[0], r[2] - l[2]), ux = (r[0] - l[0]) / W, uz = (r[2] - l[2]) / W;
  let nx = uz, nz = -ux; if (nx * (top[0] - VO[0]) + nz * (top[2] - VO[1]) < 0) { nx = -nx; nz = -nz; }
  const N = 5, RUN = 0.52, H = top[1] - F, yaw = Math.atan2(nx, nz), mx = (l[0] + r[0]) / 2 + nx * 0.1, mz = (l[2] + r[2]) / 2 + nz * 0.1, at = (d, s, y) => [mx + nx * d + ux * s, y, mz + nz * d + uz * s], wide = (d) => W / 2 + 0.05 + d * 0.13, L = N * RUN;
  for (let k = 0; k < N; k++) { const y = top[1] - H * k / N, q = at(k * RUN + 0.24, 0, y), w = wide(k * RUN + 0.24) * 2; P.at(q[0], y, q[2], yaw).box(w, 0.1, RUN + 0.06, k % 2 ? '#b9803e' : '#a9713a', 0, -0.1, 0, { m: 'planks' }).box(w - 0.1, H / N, 0.06, '#7a4a28', 0, -0.1 - H / N, RUN / 2 - 0.02, { m: 'planks' }); P.end(); }
  for (const s of [-1, 1]) {
    const p0 = at(-0.1, s * wide(0), top[1]), p1 = at(L * 0.5, s * wide(L * 0.5), top[1] - H * 0.5), p2 = at(L + 0.05, s * wide(L), F);
    P.rod([p0[0], p0[1] - 0.22, p0[2]], [p2[0], p2[1] + 0.02, p2[2]], 0.13, '#8a5530', { m: 'planks' }, 5);   // (the cheek the steps rest in)
    for (const p of [p1, p2]) P.cyl(0.075, 0.095, 1.2 + (p === p1 ? 0.5 : 0.1), '#8a5530', p[0], p[1] - (p === p1 ? 0.5 : 0.1), p[2], { m: 'planks' }, 5);
    const end = s < 0 ? l : r, pts = [[end[0], end[1] + 1.05, end[2]], [p1[0], p1[1] + 1.1, p1[2]], [p2[0], p2[1] + 1.1, p2[2]]]; for (let k = 0; k < 2; k++) { const u = pts[k], v = pts[k + 1]; P.tube([u, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.2, (u[2] + v[2]) / 2], v], 0.05, '#d8a860', {}, 6, 3); }
    c.col.wall([end[0], end[2]], [p2[0], p2[2]], 0.14, F - 1, top[1] + 1.5);
  }
  const u = at(-0.5, 0, top[1]), v = at(L + 0.1, 0, F - 0.03); c.col.ramp(u.map((q, i) => (i === 1 ? top[1] + H * 0.5 / L * 0 : q)), v, wide(L) * 2);
}
function ledge(c, P, a0, a1, r0x, r0z, r1x, r1z, y, color, railEnd, from, wild = 0.06, n = 12) {   // wild: how uneven its edge is
  const O = [], In = [], Y = y + BASE, side = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, w = 1 + wild * Math.sin(i * 2.3); O.push([VO[0] + Math.cos(a) * r1x * w, VO[1] + Math.sin(a) * r1z * w]); In.unshift([VO[0] + Math.cos(a) * r0x, VO[1] + Math.sin(a) * r0z]); }
  const poly = [...O, ...In];
  P.slab(poly, Y, 0.5, color, { m: 'sand' }); c.col.floor(poly, Y);
  const t = Math.max(0, (y - 5.5) / VH), tri = (a, b, d) => side.push(...a, ...b, ...d), U = (i) => [O[i][0], Y - 0.3, O[i][1]];
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, d1 = vp(a, t, -0.3), d2 = vp(b, t, -0.3); tri(U(i), U(i + 1), d2); tri(U(i), d2, d1); }
  for (const [i, a] of [[0, a0], [n, a1]]) tri(U(i), vp(a, (y - 0.3) / VH, -0.3), vp(a, t, -0.3));
  P.tris(side, '#4e3644', { m: 'rock' });
  for (let i = 0; i < n; i++) {
    const s = 0.97, q = (k) => [VO[0] + (O[k][0] - VO[0]) * s, VO[1] + (O[k][1] - VO[1]) * s], a = q(i), b = q(i + 1);
    P.rod([a[0], Y + 1.05, a[1]], [b[0], Y + 1.05, b[1]], 0.065, '#c98c4e').cyl(0.08, 0.09, 1.1, '#8a5530', a[0], Y, a[1], { m: 'planks' }, 5);
    c.col.wall(a, b, 0.2, Y, Y + 1.6);
  }
  if (from) {   // from where the path's own rail stops, out to the wider ledge's
    const b = [VO[0] + (O[0][0] - VO[0]) * 0.97, VO[1] + (O[0][1] - VO[1]) * 0.97];
    P.rod([from[0], Y + 1.05, from[2]], [b[0], Y + 1.05, b[1]], 0.065, '#c98c4e').cyl(0.08, 0.09, 1.1, '#8a5530', from[0], Y - 0.2, from[2], { m: 'planks' }, 5);
    for (const u of [0.25, 0.5, 0.75]) P.cyl(0.07, 0.08, 1.7, '#8a5530', from[0] + (b[0] - from[0]) * u, Y - 0.65, from[2] + (b[1] - from[2]) * u, { m: 'planks' }, 5);
    c.col.wall([from[0], from[2]], b, 0.2, Y - 0.4, Y + 1.6);
  }
  if (railEnd) {
    const a = [VO[0] + (O[n][0] - VO[0]) * 0.97, VO[1] + (O[n][1] - VO[1]) * 0.97], b = [VO[0] + Math.cos(a1) * RX * 0.42, VO[1] + Math.sin(a1) * RZ * 0.42];   // (right into the rock: there was a gap between the two)
    for (let k = 0; k < 4; k++) { const p = [a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4], q = [a[0] + (b[0] - a[0]) * (k + 1) / 4, a[1] + (b[1] - a[1]) * (k + 1) / 4]; P.rod([p[0], Y + 1.05, p[1]], [q[0], Y + 1.05, q[1]], 0.065, '#c98c4e').cyl(0.08, 0.09, 1.1, '#8a5530', p[0], Y, p[1], { m: 'planks' }, 5); }
    c.col.wall(a, b, 0.2, Y, Y + 1.6);
  }
}
// the niche: from the hole cut in the skin back to a flat wall behind the earthquake machine
function niche(c, P, pt) {
  const s = SPOTS.quake, x = s.at[0] / S, y = s.at[1] / S, z = s.at[2] / S, ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), { c0, c1, r0, r1 } = NICHE;
  const W = (lx, ly, lz) => [x + lx * ca + lz * sa, y + ly, z - lx * sa + lz * ca];
  const rim = []; for (let i = c0; i <= c1; i++) rim.push(pt(i, r0)); for (let r = r0 + 1; r <= r1; r++) rim.push(pt(c1, r)); for (let i = c1 - 1; i >= c0; i--) rim.push(pt(i, r1)); for (let r = r1 - 1; r > r0; r--) rim.push(pt(c0, r));
  const inner = rim.map((p) => { const dx = p[0] - x, dz = p[2] - z; return W(clamp(dx * ca - dz * sa, -2.1, 2.1), clamp(p[1] - y, -0.06, 4.6), -1.15); });
  const T = [], mid = W(0, 2.2, -1.15);
  for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length; T.push(...rim[i], ...rim[j], ...inner[j], ...rim[i], ...inner[j], ...inner[i], ...inner[i], ...inner[j], ...mid); }
  P.tris(T, '#4a3240', { m: 'rock' });
  P.quad(W(-2.1, -0.04, -1.15), W(2.1, -0.04, -1.15), W(2.1, -0.04, 1.5), W(-2.1, -0.04, 1.5), '#c49a6a', { m: 'sand' });
}
function treasure(c, P) {
  const x = VO[0], z = VO[1], ring = Array.from({ length: 36 }, (_, i) => [x + Math.cos(i / 36 * TAU) * RX * 1.01, z + Math.sin(i / 36 * TAU) * RZ * 1.01]);
  P.slab(ring, 0.28, 0.1, '#7a5448', { m: 'cave', fine: 2 }); c.col.floor(ring, 0.28);
  const rn = rng(9);
  for (const [px, pz] of []) { for (let i = 0; i < 40; i++) { const a = rn() * TAU, d = rn() * 1.1; P.cyl(0.14, 0.14, 0.05, i % 5 ? '#ffc93c' : '#f0f0ff', x + px + Math.cos(a) * d, 0.29 + (1.1 - d) * 0.45 * rn(), z + pz + Math.sin(a) * d, { m: 'metal', rx: (rn() - 0.5) * 0.6 }, 7); } c.col.circle(x + px, z + pz, 1.0, -1, 1.5); }
  crate(c, P, x - 5.2, 0.28, z - 2.4, 1.1, 0.5); barrel(c, P, x + 5.6, 0.28, z + 1.6);
  P.box(2.4, 0.12, 1.5, '#8a5530', x - 3.4, 1.2, z + 1.4, { m: 'planks' }).box(1.9, 0.02, 1.1, '#f0dca8', x - 3.4, 1.32, z + 1.4).rod([x - 4, 1.35, z + 1.2], [x - 3, 1.35, z + 1.6], 0.04, '#c5202f').rod([x - 3.9, 1.35, z + 1.65], [x - 3.1, 1.35, z + 1.15], 0.04, '#c5202f');
  for (const s of [-1, 1]) for (const q of [-1, 1]) P.cyl(0.08, 0.08, 1, '#3a2415', x - 3.4 + s, 0.28, z + 1.4 + q * 0.6, {}, 5);
  c.col.box(x - 3.4, z + 1.4, 2.4, 1.5, 0, -1, 2);
  for (const [px, pz] of [[-6.4, -1.2], [6, -1.6], [3.6, 4], [-3.4, 4]]) { P.cyl(0.1, 0.14, 1.5, '#3a2415', x + px, 0.3, z + pz, {}, 5).cyl(0.18, 0.09, 0.22, '#2a2024', x + px, 1.75, z + pz, {}, 7);flame(c, x + px, 2.15, z + pz, 0.4); c.lamp(x + px, 2.3, z + pz, '#ff9a40', 0.9, 8); }
}
function shore(c, P) {
  const rn = rng(23);
  // palms, ferns, stones, shells, a crab or two
  for (const [x, z, h, k, s] of [[24.9, 48.8, 4.6, 0.6, 1], [12.8, 41.2, 3.8, -0.5, 2], [18.9, 64.2, 4.2, 0.8, 3], [21.9, 44.8, 4, 0.6, 4], [-17, 62.6, 4.6, 0.7, 5], [-12.6, 67.6, 3.6, 0.5, 6], [25.6, 59, 4.4, 0.7, 7]]) if (sdPoly(ISLE, x, z) < 0 || sdPoly(LOBE, x, z) < 0) palm(c, P, x, 0.2, z, h, k, s);
  for (let i = 0; i < 150; i++) {
    const x = -17 + rn() * 45, z = 38 + rn() * 32; if (Math.abs(x + 2.4) < 5 && Math.abs(z - 62.2) < 5) continue; if (Math.hypot(x + 3.3, z - 50.3) < 5.2 || Math.hypot(x - 3.6, z - 41.6) < 2) continue; if (!(sdPoly(ISLE, x, z) < -0.6 || sdPoly(LOBE, x, z) < -0.6) || Math.hypot((x - VO[0]) / (RX + 2), (z - VO[1]) / (RZ + 2)) < 1) continue;
    if (i % 3 === 0) for (let k = 0; k < 5; k++) { const a = k * 1.26 + i; P.tris([x, 0.24, z, x + Math.cos(a) * 0.8, 0.62, z + Math.sin(a) * 0.8, x + Math.cos(a + 0.5) * 0.3, 0.55, z + Math.sin(a + 0.5) * 0.3], k % 2 ? '#3f8f4a' : '#5aa04a', { m: 'leaf' }); }
    else P.ico(0.08 + rn() * 0.13, ['#f4ead8', '#e8a090', '#8a7068'][i % 3], x, 0.27, z, { sy: 0.55 });
  }
  for (const [x, z, a] of [[-10, 52, 0.4], [21, 63, 2.1], [3.4, 63.4, 4]]) { P.ball(0.24, '#e2503a', x, 0.36, z, { sy: 0.6 }, 8, 5); for (const s of [-1, 1]) { P.ico(0.11, '#e2503a', x + s * 0.34, 0.42, z + 0.16); for (let k = 0; k < 3; k++) P.rod([x + s * 0.18, 0.34, z - 0.1 + k * 0.1], [x + s * 0.42, 0.22, z - 0.16 + k * 0.16], 0.03, '#e2503a'); P.ico(0.04, '#140c10', x + s * 0.08, 0.53, z + 0.14); } }
  // ---- the beach is lived on: a hammock between two palms, a rowing boat pulled up, a table of planks with coconuts, nets, a chest half in the sand, a sign that points everywhere
  { const A = [-16.9, 62.4], B = [-13.2, 67.3], h = 1.7, ya = 0.24; P.rod([A[0] + 0.15, ya + 2.0, A[1] + 0.2], [A[0] + 0.75, ya + 1.45, A[1] + 1.0], 0.03, '#c9a071').rod([B[0] - 0.1, ya + 2.0, B[1] - 0.15], [B[0] - 0.7, ya + 1.45, B[1] - 0.95], 0.03, '#c9a071'); const T = [], C = []; for (let i = 0; i < 14; i++) { const u = i / 14, v = (i + 1) / 14, q = (t, s0) => { const X = A[0] + 0.75 + (B[0] - A[0] - 1.45) * t, Z = A[1] + 1.0 + (B[1] - A[1] - 1.95) * t, w = 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.0)) + 0.06, nx = 0.8, nz = -0.6; return [X + nx * w * s0, ya + 1.45 - 0.85 * Math.sin(Math.PI * t) + Math.abs(s0) * 0.16, Z + nz * w * s0]; }; for (const [a, b] of [[-1, 0], [0, 1]]) { T.push(...q(u, a), ...q(v, a), ...q(v, b), ...q(u, a), ...q(v, b), ...q(u, b)); const k = i % 2 ? '#e8503a' : '#fff0d0'; C.push(k, k); } } P.tris(T, C, { m: 'felt' }); void h; }
  P.at(-16.2, 0.32, 56.2, 0.4, 0, 0.2); boat(P, 0, 0, 0, 0, 4.0, 1.7, '#2f7a76'); P.end(); c.col.box(-16.2, 56.2, 4, 1.7, 0.4, -1, 1.4);
  P.at(-9.7, 0.22, 63.4, 0.3).box(1.9, 0.09, 0.95, '#a87848', 0, 0.72, 0, { m: 'planks' }); for (const s of [-1, 1]) P.cyl(0.28, 0.28, 0.72, '#8a5530', s * 0.62, 0, 0, { m: 'planks' }, 10); for (const [a, b] of [[-0.6, 0.1], [-0.1, -0.15], [0.35, 0.2]]) P.ball(0.15, '#6a4a30', a, 0.94, b, { m: 'fur' }, 9, 7).cyl(0.1, 0.1, 0.02, '#f8f4ea', a, 1.06, b, {}, 9).rod([a, 1.05, b], [a + 0.08, 1.3, b], 0.012, '#ff5a7a', {}, 4); P.cyl(0.3, 0.2, 0.16, '#c98c4e', 0.7, 0.81, -0.1, { m: 'planks' }, 10); for (let i = 0; i < 5; i++) P.ball(0.1, ['#ff9a2a', '#ffd23f', '#e2503a'][i % 3], 0.7 + Math.cos(i * 1.3) * 0.12, 0.99 + (i > 3 ? 0.1 : 0), -0.1 + Math.sin(i * 1.3) * 0.12, {}, 8, 6); P.end(); c.col.box(-9.7, 63.4, 2, 1, 0.3, -1, 1.4);
  P.at(-15.9, 0.1, 47.6, 1.0, -0.22, 0.12).box(1.3, 0.6, 0.85, '#7a4826', 0, 0, 0, { m: 'planks' }).cyl(0.425, 0.425, 1.3, '#8a5530', 0, 0.6 - 0.65, 0, { rz: Math.PI / 2, m: 'planks' }, 14); for (const q of [-0.55, 0, 0.55]) P.box(0.1, 0.64, 0.9, '#c8963a', q, 0, 0, { m: 'metal' }).torus(0.44, 0.045, '#c8963a', q, 0.6, 0, { ry: Math.PI / 2, m: 'metal' }, 4, 16, Math.PI); P.box(0.22, 0.24, 0.06, '#ffd050', 0, 0.42, 0.45, { m: 'metal' }).end(); c.col.circle(-15.9, 47.6, 0.7, -1, 1.4);
  P.at(1.6, 0.2, 55.6, 0.6).cyl(0.09, 0.12, 2.9, '#6e4a30', 0, 0, 0, { m: 'planks' }, 7); for (const [y, a, col, t] of [[2.45, 0.2, '#c8342e', 'TOČAK'], [2.0, 2.5, '#2f6f8a', 'VULKAN'], [1.55, -0.9, '#d8932e', 'TOPOVI']]) { P.at(0, y, 0, a).box(1.35, 0.36, 0.07, col, 0.5, 0, 0.1, { m: 'planks' }); c.sign(t, P, 0.5, 0.18, 0.142, 0, 1.2, 0.3, { fg: '#fff3d6', bg: col }); P.tris([1.175, 0, 0.135, 1.45, 0.18, 0.135, 1.175, 0.36, 0.135], col).end(); } P.end(); horn(c, P, 1.6, 3.15, 55.6, -0.5); c.col.circle(1.6, 55.6, 0.2, -1, 2);
  for (let i = 0; i < 26; i++) { const a = rn() * TAU, d = rn() * 0.5, X = -6.2 + Math.cos(a) * 2.6 * d - 4.6, Z = 71.0 - 1.6 + Math.sin(a) * 1.3 * d; P.rod([X, 0.24, Z], [X + rn() - 0.5, 0.24 + rn() * 0.1, Z + rn() - 0.5], 0.018, '#8ab0a0', {}, 3); }
  // the pirate's flag, torches along the way from the beach to the path
  P.at(5.6, 0, -4.4); P.cyl(0.07, 0.1, 5.4, '#4a3020', -1.2, 0.2, 44.6, { m: 'planks' }, 6); P.tris([-1.2, 5.5, 44.6, 0.9, 5.15, 44.9, -1.2, 4.2, 44.6], '#1c1420'); P.ball(0.2, '#f4ead8', -0.62, 5.0, 44.74, { sz: 0.3 }, 8, 6).rod([-0.95, 4.68, 44.72], [-0.32, 4.7, 44.82], 0.05, '#f4ead8'); P.end(); c.col.circle(4.4, 40.2, 0.2); horn(c, P, 4.4, 3.5, 40.2, -0.7);   // (at the water: the way between wheel and cannons stays free)
  for (const [x, z] of [[-10.6, 47.4], [2.3, 57.4], [2.4, 67.2], [-9.6, 68.8], [10.4, 41]]) torch(c, P, x, 0.2, z);
  // the digging field is roped off: who digs there sits at the wheel, nobody walks over the raked sand
  { const s0 = SPOTS.dig; c.col.box(s0.at[0] / S, s0.at[2] / S, 8.2, 8.2, 0, -1, 1.45); }
  // a fire the pirates left burning on the west beach, logs round it, a guitar, bottles
  { const x = -13.6, z = 65.0; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; P.rock(0.2 + (i % 3) * 0.04, '#6a5058', x + Math.cos(a) * 0.72, 0.26, z + Math.sin(a) * 0.72, { ry: i, sy: 0.7 }); } for (let i = 0; i < 5; i++) { const a = i * TAU / 5; P.rod([x + Math.cos(a) * 0.55, 0.25, z + Math.sin(a) * 0.55], [x - Math.cos(a) * 0.08, 0.85, z - Math.sin(a) * 0.08], 0.075, i % 2 ? '#3a2018' : '#5a3424', { m: 'planks' }, 5); }
    for (const [q, w, s0] of [[-0.2, 0.05, 0.6], [0.2, 0.12, 0.55], [0, -0.05, 0.95]]) flame(c, x + q, 0.45 + s0 * 0.75, z + w, s0, 0.8); c.lamp(x, 1.7, z, '#ff8a30', 1.7, 9); c.pool(x, 0.2, z, '#ff9a50', 5.2, 0.9); for (let i = 0; i < 14; i++) c.puff({ at: [x, 1, z], size: 0.06, color: '#ffb040', a: 0.95, kind: 5, phase: i / 14 }); for (let i = 0; i < 4; i++) c.puff({ at: [x, 1.8, z], size: 0.6, color: '#8a6a78', a: 0.25, kind: 3, phase: i / 4 });
    for (const a of [0.5, 2.6, 4.3]) { const lx = x + Math.cos(a) * 1.9, lz = z + Math.sin(a) * 1.9, tx = -Math.sin(a) * 0.95, tz = Math.cos(a) * 0.95; P.rod([lx - tx, 0.42, lz - tz], [lx + tx, 0.42, lz + tz], 0.25, '#6b4a36', { m: 'planks' }, 9); for (const s of [-1, 1]) P.disc(0.25, 0.03, '#c9a071', lx + tx * s, 0.42, lz + tz * s, { rx: Math.PI / 2, ry: Math.atan2(tx, tz) }, 9); }
    P.at(x + 1.95, 0.72, z + 1.05, 2.0, -0.35).ball(0.3, '#c8803f', 0, 0, 0, { sz: 0.35, m: 'lacquer' }, 12, 8).ball(0.23, '#c8803f', 0, 0.32, 0, { sz: 0.35, m: 'lacquer' }, 12, 8).cyl(0.085, 0.085, 0.02, '#2a1610', 0, 0.12, 0.1, { rx: Math.PI / 2 }, 10).box(0.075, 0.85, 0.05, '#4a2a1a', 0, 0.42, 0.06).box(0.12, 0.18, 0.05, '#2a1610', 0, 1.24, 0.05).end();
    for (const [a, b, col] of [[1.2, -1.4, '#4c8a5a'], [1.4, -1.25, '#8a5a2c'], [-1.6, -0.5, '#4c8a5a']]) P.cyl(0.07, 0.07, 0.28, col, x + a, 0.2, z + b, { m: 'lacquer' }, 7).cyl(0.025, 0.05, 0.14, col, x + a, 0.48, z + b, { m: 'lacquer' }, 6); c.col.circle(x, z, 0.95, -1, 2); }
  // a wreck's ribs on the far beach, washed out year by year; a bottle with something in it at the water's edge
  P.at(23.6, -0.25, 64.6, 0.62, 0.1, 0.2); P.tube([[-3.2, 0.5, 0], [-1.2, 0.02, 0], [1.4, 0, 0], [3.2, 0.7, 0]], 0.14, '#5a3c2c', { m: 'planks' }, 12, 6); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { const u = -2.3 + i * 0.95, h = [1.5, 1.9, 1.3, 2.0, 0.8, 1.4][(i + (q > 0 ? 2 : 0)) % 6]; P.tube([[u, 0.1, 0], [u, 0.35, q * 0.8], [u + 0.1, h, q * 1.15]], 0.085, i % 2 ? '#6b4a36' : '#5a3c2c', { m: 'planks' }, 7, 5); } for (let i = 0; i < 3; i++) P.box(2.4 - i * 0.5, 0.05, 0.26, '#7a5a40', -0.6 + i * 0.3, 0.42 + i * 0.3, 0.86 + i * 0.1, { rx: 0.5, m: 'planks' }); P.end(); c.col.box(23.6, 64.6, 6, 1.9, 0.62, -1, 2);
  P.at(-15.4, 0.24, 66.6, 0.7, 0, 1.25).cyl(0.09, 0.09, 0.3, '#5cae8a', 0, 0, 0, { m: 'lacquer' }, 8).cyl(0.03, 0.09, 0.1, '#5cae8a', 0, 0.3, 0, { m: 'lacquer' }, 8).cyl(0.032, 0.03, 0.08, '#c98c4e', 0, 0.4, 0, {}, 6).end();
  // soft landings: a sandcastle here, a heap with a target cloth on the town's beach
  P.at(LAND_ISLE[0], 0.24, LAND_ISLE[1], 1.25);
  const SD = '#e6bc72', S2 = '#f6d896';
  const tw = (x, z, r, h) => { P.cyl(r * 0.86, r * 1.08, h, SD, x, 0, z, { m: 'sand' }, 10).cyl(r * 1.05, r * 1.05, 0.35, S2, x, h, z, { m: 'sand' }, 10); for (let i = 0; i < 6; i++) P.box(0.34, 0.4, 0.34, S2, x + Math.cos(i * TAU / 6) * r * 0.82, h + 0.3, z + Math.sin(i * TAU / 6) * r * 0.82, { m: 'sand' }); P.box(0.3, 0.55, 0.06, '#7a5838', x, h * 0.55, z + r * 0.96); };
  tw(-2.9, -2.7, 1.05, 3.8); tw(2.9, -2.7, 1.05, 3); tw(-3.1, 2.4, 0.95, 2.6); tw(3.1, 2.4, 0.95, 2.6); tw(0, -3.6, 1.35, 5.2);
  P.cyl(0, 1.3, 1.9, '#d9a056', 0, 5.4, -3.6, { m: 'sand' }, 10).rod([0, 7, -3.6], [0, 9, -3.6], 0.06, '#5e3a1e').tris([0, 9, -3.6, 1.5, 8.6, -3.55, 0, 8.2, -3.6], '#d3203f').box(5, 1.7, 0.8, SD, 0, 0, -3.1, { m: 'sand' });
  for (const s of [-1, 1]) P.box(0.8, 1.6, 4.6, SD, s * 3.05, 0, -0.1, { m: 'sand' });
  P.cyl(2.1, 2.3, 0.22, S2, 0, 0, 0, { m: 'sand' }, 18); [[1.7, '#d3203f'], [1.2, '#fff3d6'], [0.65, '#d3203f']].forEach(([r, col], k) => P.cyl(r, r, 0.02, col, 0, 0.22 + k * 0.025, 0, {}, 20));
  for (const [x, z, r] of [[-2.9, -2.7, 1.1], [2.9, -2.7, 1.1], [-3.1, 2.4, 1], [3.1, 2.4, 1], [0, -3.6, 1.4], [-1.5, -3.1, 0.6], [1.5, -3.1, 0.6], [-3.05, 0, 0.6], [3.05, 0, 0.6]]) { const p = P.world(x, 0, z); c.col.circle(p.x, p.z, r, -1, 4); }
  P.end();
  // who comes from the ice: a cloth on a low heap in the middle of the beach. Who comes to the ice: the same, on trodden snow, low enough to walk over
  for (const [k, low, high, rim] of [['beach', '#e0b46a', S2, '#d9a056'], ['mammoth', '#c9dcec', '#f4fbff', '#dfeefa']]) { const q = LANDS[k]; P.at(q.at[0], q.y, q.at[1]); P.cyl(1.75, 2.05, 0.1, low, 0, 0, 0, { m: 'sand' }, 18); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; P.rock(0.24 + (i % 3) * 0.07, i % 2 ? high : rim, Math.cos(a) * 1.95, 0.05, Math.sin(a) * 1.95, { ry: i, sy: 0.45 }); } [[1.5, '#d3203f'], [1.05, '#fff3d6'], [0.55, '#d3203f']].forEach(([r, col], i) => P.cyl(r, r, 0.02, col, 0, 0.1 + i * 0.022, 0, {}, 20)); P.end(); }
  P.at(LAND_TOWN[0], 0.65, LAND_TOWN[1]);
  P.ball(3, '#e8c272', 0, -0.5, 0, { sx: 1.15, sy: 0.55, m: 'sand' }, 18, 10); [[1.5, '#d3203f'], [1.05, '#fff3d6'], [0.55, '#d3203f']].forEach(([r, col], k) => P.cyl(r, r, 0.04, col, 0, 1.11 + k * 0.035, 0, {}, 20));
  for (const s of [-1, 1]) { P.rod([s * 3.3, -0.2, 1.2], [s * 3.3, 3.4, 1.2], 0.09, '#5e3a1e').box(0.9, 0.6, 0.05, s > 0 ? '#ffb52e' : '#4d9de0', s * 3.3 + 0.45, 2.8, 1.2); }
  P.end();
  c.col.field([LAND_TOWN[0] - 3.5, LAND_TOWN[1] - 3, LAND_TOWN[0] + 3.5, LAND_TOWN[1] + 3], (x, z) => { const k = 1 - ((x - LAND_TOWN[0]) / 3.45) ** 2 - ((z - LAND_TOWN[1]) / 3) ** 2; if (k <= 0) return null; const h = 0.65 - 0.5 + 1.65 * Math.sqrt(k); return h > 0.65 ? h : null; });
}

// WHAT THE BOXES LOOK LIKE from the stairs, before any of them is a game: a great wheel that turns, a bar of lit onyx, tables in green felt, the roulette's own little wheel going round, and
// slot cabinets with lit fronts. Only the look: none of it can be used. Each draws inside its own line of index.js THINGS, so what stops him is what it was.
// `p` is the solid pile; `spin(x, y, z, ry, axis, rate)` gives a pile of its own that turns (build.js).
import * as THREE from 'three';
import { P, outlineOf, hash, THINGS } from './index.js';
import { limb, iceMat } from './mammoth.js';
import { WHEEL } from './life.js';

const PI = Math.PI, GOLD = 0xd9a441, DEEP = 0x8a5c14, WOOD = 0x4a2416, LACQ = 0x2a121a, RED = 0x8a1424, FELT = 0x0f7a48, AMBER = 0xffa42c, CREAM = 0xfff0c8;
const gold = { color: GOLD, mat: 'metal', gloss: 0.5 }, wood = { color: WOOD, mat: 'wood', gloss: 0.5 }, lacq = { color: LACQ, mat: 'lacquer', gloss: 0.7 };
const glow = (color, bright = 1, pulse) => ({ color, mat: 'glow', bright, ...(pulse == null ? {} : { pulse }) });
const stand = (p, T) => { const [x, z] = P(...T.at); p.at(x, T.y || 0, z, (T.turn || 0) * PI / 180); };
const room = (T) => outlineOf(T).map((q) => P(...q));
// an outline drawn in toward its middle
const inward = (pts, k) => { const c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]); return pts.map((q) => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]); };
const slab = (p, pts, y1, h, o) => p.shape(pts, h, { y: y1, rx: PI / 2, ...o });
const railAround = (p, pts, y, r, o, seg = 5) => pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; p.rod([a[0], y, a[1]], [b[0], y, b[1]], r, { ...o, seg, open: true }); });

// --- a table: a waisted wooden foot, a top in felt, a brass rail round it
function table(p, T, rail = 0.045) {
  const pts = room(T), top = T.h;
  slab(p, inward(pts, 0.55), top - 0.2, top - 0.2, wood); slab(p, inward(pts, 0.68), 0.09, 0.09, lacq); slab(p, pts, top - 0.012, 0.19, wood);
  slab(p, inward(pts, 0.9), top, 0.012, { color: FELT, mat: 'cloth', gloss: 0 });
  railAround(p, inward(pts, 0.96), top + 0.02, rail, { color: 0x3a120e, mat: 'lacquer', gloss: 0.8 }, 6);
  railAround(p, pts, top - 0.1, 0.016, gold, 4);
  // the felt's printed boxes, in cream thread
  const a = inward(pts, 0.68); railAround(p, a, top + 0.003, 0.006, { color: 0xd8c890, mat: 'paint' }, 3);
}

// --- the big wheel: the rim and the stand stay, the face turns
const JEWELS = [0xd0182a, 0xe89c14, 0x0f9a52, 0x1650d0, 0x8a1fae, 0xe85c10];
function wheel(p, T, spin) {
  const R = T.w / 2 - 0.04, Y = T.h - R;
  stand(p, T);
  p.box(T.w * 0.66, 0.34, T.d * 0.96, { y: 0.17, ...wood }); p.box(T.w * 0.68, 0.035, T.d, { y: 0.34, ...gold }); p.box(T.w * 0.68, 0.035, T.d, { y: 0.02, ...gold });
  for (const s of [-1, 1]) { p.rod([s * T.w * 0.3, 0.3, 0], [s * 0.1, Y, -0.2], 0.07, { ...gold, seg: 7 }); p.ball(0.1, { x: s * T.w * 0.3, y: 0.4, ...gold }, 8, 6); }
  p.cyl(R, R, 0.16, 48, { y: Y, z: -0.02, rx: PI / 2, ...lacq });
  p.ring(R - 0.04, 0.075, { y: Y, z: 0.09, ...gold }, 6, 48); p.ring(R - 0.17, 0.022, { y: Y, z: 0.12, ...gold }, 4, 48);
  for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2; p.add(new THREE.OctahedronGeometry(0.055, 0), { x: Math.cos(a) * (R - 0.04), y: Y + Math.sin(a) * (R - 0.04), z: 0.18, ...glow(0xffc050, 1.25, 1 + (i % 6)) }); }
  // a gilded crest over the flapper's pin
  p.ball(0.09, { y: Y + R, z: 0.24, ...gold }, 8, 6);
  for (let i = -3; i <= 3; i++) { const a = PI / 2 + i * 0.16, l = 0.34 - Math.abs(i) * 0.06; p.rod([Math.cos(a) * R, Y + Math.sin(a) * R, 0.05], [Math.cos(a) * (R + l), Y + Math.sin(a) * (R + l), 0.05], 0.028, gold); p.ball(0.05, { x: Math.cos(a) * (R + l), y: Y + Math.sin(a) * (R + l), z: 0.05, ...glow(0xffd070, 1.1, 20 + (i + 3) % 4) }, 6, 4); }
  p.end();
  const [x, z] = P(...T.at), ry = (T.turn || 0) * PI / 180;
  const f = spin(x + Math.sin(ry) * 0.13, Y, z + Math.cos(ry) * 0.13, ry, 'z', WHEEL.rate), r1 = R - 0.2, N = WHEEL.pegs;
  // the flapper: pushed aside by each peg, then it springs back (the same beat as its tick)
  { const g = spin(x + Math.sin(ry) * 0.27, Y + R - 0.02, z + Math.cos(ry) * 0.27, ry, 'z', (t) => { const u = (t * WHEEL.rate / (PI * 2 / WHEEL.pegs)) % 1; return u > 0.8 ? (u - 0.8) * 2.2 : 0.44 * Math.exp(-u * 14) * Math.cos(u * 30); }); g.cyl(0.11, 0.001, 0.36, 8, { y: -0.18, ...glow(0xff2418, 0.9) }); }
  for (let i = 0; i < N; i++) {
    const a = i / N * PI * 2, d = PI * 2 / N, col = JEWELS[i % 6], am = a + d / 2;
    f.add(new THREE.RingGeometry(0.46, r1 * 0.68, 2, 1, a, d), { ...glow(col, 0.46) }); f.add(new THREE.RingGeometry(r1 * 0.68, r1, 3, 1, a, d), { ...glow(col, 0.78) });
    f.add(new THREE.CircleGeometry(0.085, i % 2 ? 4 : 8), { x: Math.cos(am) * r1 * 0.83, y: Math.sin(am) * r1 * 0.83, z: 0.008, rz: am, ...glow(CREAM, 0.95) });
    f.add(new THREE.CircleGeometry(0.05, 4), { x: Math.cos(am) * r1 * 0.55, y: Math.sin(am) * r1 * 0.55, z: 0.008, rz: am, ...glow(0xffc040, 0.85) });
    f.box(r1 - 0.44, 0.022, 0.02, { x: Math.cos(a) * (r1 + 0.44) / 2, y: Math.sin(a) * (r1 + 0.44) / 2, z: 0.012, rz: a, ...glow(0xffd060, 0.85) });
    f.cyl(0.028, 0.028, 0.1, 5, { x: Math.cos(a) * r1, y: Math.sin(a) * r1, z: 0.05, rx: PI / 2, ...glow(0xfff0c0, 0.9) });
  }
  for (let i = 0; i < 16; i++) f.add(new THREE.CircleGeometry(0.47, 1, i * PI / 8, PI / 8), { z: 0.015, ...glow(i % 2 ? 0xffd050 : 0xb87008, 0.85) });
  f.ring(0.46, 0.028, { z: 0.03, ...glow(0xffcc50, 0.9) }, 4, 32); f.ring(r1, 0.026, { z: 0.02, ...glow(0xffcc50, 0.9) }, 4, 48); f.ball(0.14, { z: 0.06, sz: 0.6, ...glow(0xffe090, 1.0) }, 10, 6);
}

// --- the roulette: a wide round table, and in its middle the wheel going round
function roulette(p, T, spin) {
  const [x, z] = P(...T.at), R = T.r, h = T.h;
  p.cyl(R * 0.5, R * 0.62, h - 0.2, 20, { x, y: (h - 0.2) / 2, z, ...wood }); p.cyl(R * 0.66, R * 0.68, 0.08, 24, { x, y: 0.04, z, ...lacq });
  p.cyl(R - 0.02, R - 0.12, 0.19, 36, { x, y: h - 0.105, z, ...wood }); p.cyl(R - 0.14, R - 0.14, 0.012, 36, { x, y: h - 0.004, z, color: FELT, mat: 'cloth', gloss: 0 });
  p.ring(R - 0.09, 0.075, { x, y: h + 0.02, z, rx: PI / 2, color: 0x3a120e, mat: 'lacquer', gloss: 0.8 }, 5, 30); p.ring(R - 0.005, 0.018, { x, y: h - 0.1, z, rx: PI / 2, ...gold }, 4, 36);
  p.ring(R * 0.7, 0.007, { x, y: h + 0.005, z, rx: PI / 2, color: 0xd8c890, mat: 'paint' }, 3, 30);
  // the bowl
  p.cyl(0.9, 0.8, 0.1, 32, { x, y: h + 0.045, z, open: true, ...wood }); p.ring(0.9, 0.06, { x, y: h + 0.1, z, rx: PI / 2, ...wood }, 6, 32); p.ring(0.84, 0.012, { x, y: h + 0.13, z, rx: PI / 2, ...gold }, 3, 32);
  const f = spin(x, h + 0.085, z, 0, 'y', -0.9), flat = -PI / 2;
  for (let i = 0; i < 37; i++) { const a = i / 37 * PI * 2; f.add(new THREE.RingGeometry(0.52, 0.76, 1, 1, a, PI * 2 / 37), { rx: flat, color: i === 0 ? 0x10a050 : i % 2 ? 0xc01420 : 0x141014, mat: 'paint', gloss: 0.4 }); f.box(0.23, 0.012, 0.008, { x: Math.cos(a) * 0.64, y: 0.006, z: -Math.sin(a) * 0.64, ry: a, ...gold }); }
  f.cyl(0.52, 0.52, 0.02, 32, { y: -0.005, ...wood }); f.cyl(0.12, 0.44, 0.1, 24, { y: 0.05, color: GOLD, mat: 'metal', gloss: 0.7 }); f.ring(0.76, 0.012, { y: 0.005, rx: PI / 2, ...gold }, 3, 36); f.ring(0.52, 0.012, { y: 0.008, rx: PI / 2, ...gold }, 3, 30);
  f.cyl(0.03, 0.05, 0.16, 8, { y: 0.17, ...gold }); f.ball(0.05, { y: 0.27, ...gold }, 8, 6);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2; f.rod([0, 0.19, 0], [Math.cos(a) * 0.24, 0.19, Math.sin(a) * 0.24], 0.012, { ...gold, seg: 4, open: true }); f.ball(0.032, { x: Math.cos(a) * 0.24, y: 0.19, z: Math.sin(a) * 0.24, ...gold }, 6, 4); }
  f.ball(0.035, { x: 0.68, y: 0.035, ...glow(0xfffcf0, 0.95) }, 8, 6);
}

// --- the bar: its front and its top are thin onyx with the lamps behind
function bar(p, T) {
  const pts = room(T), H = T.h;
  slab(p, inward(pts, 0.96), H - 0.1, H - 0.1, lacq);
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), n = Math.max(1, Math.round(L / 0.3));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, v = hash(i * 7.7 + k * 3.1);
      p.box(L / n - 0.035, 0.72, 0.03, { x, y: 0.51, z, ry, color: v > 0.6 ? 0xffa020 : 0xe06808, top: v > 0.3 ? 0xffcc60 : 0xffa830, mat: 'glow', bright: 0.62 + v * 0.3 }); }
    p.rod([a[0], 0.08, a[1]], [a[0], H - 0.1, a[1]], 0.035, gold);
  });
  slab(p, pts, H, 0.09, { color: 0xffa42c, mat: 'glow', bright: 0.66 }); slab(p, inward(pts, 0.72), H + 0.004, 0.004, { color: 0xffd478, mat: 'glow', bright: 0.74 }); slab(p, inward(pts, 0.34), H + 0.008, 0.004, { color: 0xffb040, mat: 'glow', bright: 0.7 });
  railAround(p, pts, H, 0.028, gold); railAround(p, pts, 0.1, 0.022, gold);
  // bottles and glasses standing on it
  const [cx, cz] = P(...T.at), C = [0x1c7a3a, 0x9a4a10, 0xb8e0e8, 0x7a1420, 0xd08a1c];
  for (let i = 0; i < 14; i++) { const x = cx + (hash(i * 3.3) - 0.5) * 0.5 + 0.05, z = cz + (i - 6.5) * 0.3 + (hash(i * 9.1) - 0.5) * 0.1, col = C[i % 5], tall = 0.2 + hash(i * 1.7) * 0.1;
    if (i % 4 === 3) { p.cyl(0.035, 0.022, 0.09, 6, { x, y: H + 0.055, z, color: 0xdff6ff, mat: 'chrome' }); continue; }
    p.cyl(0.045, 0.045, tall, 6, { x, y: H + tall / 2, z, color: col, mat: 'glow', bright: 0.6 }); p.cyl(0.015, 0.035, 0.1, 6, { x, y: H + tall + 0.05, z, color: col, mat: 'glow', bright: 0.5 }); p.cyl(0.018, 0.018, 0.02, 6, { x, y: H + tall + 0.11, z, ...gold }); }
}

// --- a slot cabinet: lit reels in a brass frame, a glowing crown over them, its arm at the side. Front toward -z
const FRUIT = [0xd8182c, 0x14a050, 0x2060e0, 0xf0a000, 0xa020c0];
function slot(p, T, i) {
  const w = T.w, d = T.d, h = T.h, k = w / 0.9, pulse = 20 + (i % 4), body = { color: i % 3 === 0 ? 0x5a0c1a : i % 3 === 1 ? 0x10245a : 0x2a1040, mat: 'lacquer', gloss: 0.8 }, F = -d / 2;
  stand(p, T);
  p.box(w, h * 0.5, d * 0.8, { y: h * 0.25, z: d * 0.1, ...body }); p.box(w, h * 0.34, d * 0.62, { y: h * 0.66, z: d * 0.19, ...body });
  p.box(w, 0.05 * k, d, { y: h * 0.5, ...gold }); p.box(w * 0.7, 0.012, d * 0.14, { y: h * 0.5 + 0.03 * k, z: F + d * 0.1, ...glow(0xffd880, 0.9, pulse) });
  for (const s of [-1, 1]) p.rod([s * (w / 2 - 0.015), 0, F + d * 0.18], [s * (w / 2 - 0.015), h * 0.84, F + d * 0.18], 0.025 * k, gold);
  // the reels
  const gz = F + d * 0.19 - 0.012, gy = h * 0.665;
  p.box(w * 0.82, h * 0.25, 0.01, { y: gy, z: gz + 0.006, ...gold });
  for (let c = -1; c <= 1; c++) { p.box(w * 0.23, h * 0.215, 0.012, { x: c * w * 0.25, y: gy, z: gz - 0.002, ...glow(CREAM, 0.72, pulse) });
    for (let r = -1; r <= 1; r++) { const col = FRUIT[((i * 7 + c * 3 + r * 2 + 20) | 0) % 5]; p.add(new THREE.CircleGeometry(0.036 * k, r ? 4 : 8), { x: c * w * 0.25, y: gy + r * h * 0.066, z: gz - 0.011, ry: PI, ...glow(col, 0.85) }); } }
  // the crown: a half round of lit glass with bulbs about it
  const cy = h * 0.83, cr = w * 0.46, cd = d * 0.19 - 0.02;
  p.add(new THREE.CircleGeometry(cr, 14, 0, PI), { y: cy, z: cd - d * 0.12, ry: PI, sy: (h - cy) / cr, ...glow([0xff4030, 0xffa018, 0x30a0ff][i % 3], 0.7, pulse) });
  p.add(new THREE.CircleGeometry(cr * 0.55, 10, 0, PI), { y: cy, z: cd - d * 0.12 - 0.006, ry: PI, sy: (h - cy) / cr, ...glow(0xffe8a0, 0.85) });
  p.box(w, 0.04 * k, d * 0.36, { y: cy, z: F + d * 0.38, ...gold });
  for (let b = 0; b <= 8; b++) { const a = b / 8 * PI; p.add(new THREE.OctahedronGeometry(0.026 * k, 0), { x: Math.cos(a) * cr, y: cy + Math.sin(a) * (h - cy), z: cd - d * 0.12 - 0.01, ...glow(0xffd060, 1.3, 1 + (b % 6)) }); }
  // the lit panel on its belly: a stone in a brass frame
  { const bz = -d * 0.3; p.box(w * 0.66, h * 0.22, 0.012, { y: h * 0.32, z: bz - 0.004, ...gold }); p.box(w * 0.6, h * 0.19, 0.012, { y: h * 0.32, z: bz - 0.01, ...glow([0x8a1020, 0x1030a0, 0x601890][i % 3], 0.6, pulse) });
    p.add(new THREE.CircleGeometry(h * 0.07, 4), { y: h * 0.32, z: bz - 0.018, ry: PI, ...glow(0xffc828, 0.95, pulse) }); p.add(new THREE.CircleGeometry(h * 0.035, 4), { y: h * 0.32, z: bz - 0.02, ry: PI, ...glow(0xfff4c0, 0.95) }); }
  // the tray and the arm
  p.box(w * 0.5, 0.05 * k, d * 0.12, { y: h * 0.16, z: F + d * 0.16, ...gold });
  p.rod([w / 2, h * 0.5, 0], [w / 2 + 0.05 * k, h * 0.72, -0.02], 0.015 * k, { color: 0xc8ccd4, mat: 'chrome' }); p.ball(0.045 * k, { x: w / 2 + 0.05 * k, y: h * 0.73, z: -0.02, color: 0xc01420, mat: 'lacquer', gloss: 0.8 }, 8, 6);
  p.end();
}

// --- the betting den: deep leather sofas, and on three screens a match
function sofa(p, T) {
  const w = T.w, d = T.d, leather = { color: 0x6a2414, mat: 'lacquer', gloss: 0.45 };
  stand(p, T);
  p.box(w - 0.1, 0.3, d - 0.08, { y: 0.21, ...leather }); for (const s of [-1, 1]) for (const q of [-1, 1]) p.cyl(0.035, 0.022, 0.07, 5, { x: s * (w / 2 - 0.1), y: 0.035, z: q * (d / 2 - 0.1), ...wood });
  const n = w > 2 ? 3 : 2, c = (w - 0.4) / n; for (let i = 0; i < n; i++) p.box(c - 0.03, 0.16, d - 0.34, { x: -(w - 0.4) / 2 + c * (i + 0.5), y: 0.45, z: -0.12, ...leather });
  p.box(w, 0.6, 0.2, { y: 0.66, z: d / 2 - 0.12, ...leather }); p.cyl(0.13, 0.13, w, 9, { y: 0.96, z: d / 2 - 0.12, rz: PI / 2, ...leather });
  for (const s of [-1, 1]) { p.box(0.2, 0.3, d - 0.1, { x: s * (w / 2 - 0.1), y: 0.48, ...leather }); p.cyl(0.13, 0.13, d - 0.08, 9, { x: s * (w / 2 - 0.1), y: 0.64, rx: PI / 2, ...leather }); }
  for (let i = 0; i < n * 3; i++) p.ball(0.018, { x: -(w - 0.5) / 2 + (w - 0.5) * (i + 0.5) / (n * 3), y: 0.72 + (i % 2) * 0.1, z: d / 2 - 0.225, ...gold }, 5, 3);
  p.end();
}
function tv(p, T, i) {
  const w = T.w, h = T.h - 1.15, y = 1.15 + h / 2, F = T.d / 2;   // (the screens look at the sofas)
  stand(p, T);
  p.box(0.07, 1.15, 0.07, { y: 0.575, ...gold }); p.box(0.42, 0.05, T.d * 2, { y: 0.025, ...gold }); p.box(w, h, T.d * 0.7, { y, ...lacq });
  p.box(w - 0.1, h - 0.1, 0.012, { y, z: F, ...glow(0x1a8a3a, 0.75, 20 + i) });
  for (let s = 0; s < 3; s++) p.box((w - 0.1) / 6, h - 0.1, 0.004, { x: -(w - 0.1) / 2 + (w - 0.1) * (s * 2 + 0.5) / 6, y, z: F + 0.008, ...glow(0x28a848, 0.72, 20 + i) });
  const line = (x, dy, a, b) => p.box(a, b, 0.004, { x, y: y + dy, z: F + 0.012, ...glow(0xe8f8e8, 0.8) });
  line(0, 0, 0.012, h - 0.16); line(0, h / 2 - 0.08, w - 0.16, 0.012); line(0, -h / 2 + 0.08, w - 0.16, 0.012); for (const s of [-1, 1]) { line(s * (w / 2 - 0.08), 0, 0.012, h - 0.16); line(s * (w / 2 - 0.2), 0, 0.012, h * 0.4); }
  p.ring(h * 0.16, 0.006, { y, z: F + 0.012, ...glow(0xe8f8e8, 0.8) }, 3, 14);
  for (let k = 0; k < 14; k++) p.box(0.026, 0.05, 0.004, { x: (hash(i * 31 + k) - 0.5) * (w - 0.24), y: y + (hash(i * 17 + k * 3) - 0.5) * (h - 0.24), z: F + 0.016, ...glow(k % 2 ? 0xf02818 : 0xf8f8ff, 0.95) });
  p.end();
}
// --- the drum of numbered balls, turning in its cradle
function drum(p, T, spin) {
  const R = 0.55, Y = T.h - R, L = T.w - 0.24;
  stand(p, T);
  for (const s of [-1, 1]) { for (const q of [-1, 1]) p.rod([s * (T.w / 2 - 0.05), 0, q * T.d * 0.45], [s * (T.w / 2 - 0.05), Y, 0], 0.035, { ...gold, seg: 6 }); p.ball(0.08, { x: s * (T.w / 2 - 0.05), y: Y, ...gold }, 8, 6); }
  p.end();
  const [x, z] = P(...T.at), f = spin(x, Y, z, (T.turn || 0) * PI / 180, 'x', 1.1);
  for (const s of [-1, 0, 1]) f.ring(R, s ? 0.026 : 0.01, { x: s * L / 2, ry: PI / 2, ...gold }, 4, 24);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; f.rod([-L / 2, Math.cos(a) * R, Math.sin(a) * R], [L / 2, Math.cos(a) * R, Math.sin(a) * R], 0.007, { ...gold, seg: 3, open: true }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i * PI / 4; f.rod([s * L / 2, Math.cos(a) * R, Math.sin(a) * R], [s * L / 2, -Math.cos(a) * R, -Math.sin(a) * R], 0.009, { ...gold, seg: 3, open: true }); }
  for (let i = 0; i < 26; i++) { const a = hash(i * 2.3) * PI * 2, r = Math.sqrt(hash(i * 4.7)) * (R - 0.11); f.ball(0.075, { x: (hash(i * 8.9) - 0.5) * (L - 0.16), y: Math.cos(a) * r, z: Math.sin(a) * r, color: [0xf4f0e4, 0xd8202c, 0x2060e0, 0xf0a818, 0x14a050][i % 5], mat: 'glow', bright: 0.6 }, 6, 4); }
}
// --- the cashier's cage: a dark counter, gilded bars, a crest, a lamp burning inside and nobody at it
function cage(p, T) {
  const w = T.w, d = T.d, h = T.h;
  stand(p, T);
  p.box(w, 1.05, d, { y: 0.525, ...wood }); p.box(w + 0.02, 0.06, d + 0.02, { y: 1.08, ...gold }); p.box(w + 0.02, 0.05, d + 0.02, { y: 0.04, ...gold });
  for (let s = 0; s < 4; s++) { const a = s * PI / 2, c = Math.round(Math.cos(a)), q = Math.round(Math.sin(a));
    for (let i = 0; i <= 9; i++) { const t = -0.5 + i / 9, x = c ? c * (w / 2 - 0.05) : t * (w - 0.1), z = q ? q * (d / 2 - 0.05) : t * (d - 0.1); p.rod([x, 1.1, z], [x, h - 0.3, z], i % 9 ? 0.013 : 0.035, { ...gold, seg: i % 9 ? 3 : 7, open: true }); }
    p.box(c ? 0.05 : w, 0.07, c ? d : 0.05, { x: c * (w / 2 - 0.05), y: h - 0.27, z: q * (d / 2 - 0.05), ...gold }); p.box(c ? 0.035 : w, 0.035, c ? d : 0.035, { x: c * (w / 2 - 0.05), y: 1.8, z: q * (d / 2 - 0.05), ...gold });
    p.ring(0.3, 0.022, { x: c * (w / 2 - 0.05), y: h - 0.24, z: q * (d / 2 - 0.05), ry: c ? PI / 2 : 0, ...gold }, 4, 10, PI); p.ball(0.07, { x: c * (w / 2 - 0.05), y: h + 0.1, z: q * (d / 2 - 0.05), ...glow(0xffd070, 1.1, 20 + s) }, 6, 4); }
  p.ball(0.1, { y: h - 0.5, ...glow(0xffc060, 1.2) }, 8, 6); p.rod([0, h - 0.4, 0], [0, h - 0.27, 0], 0.01, gold);
  for (let i = 0; i < 9; i++) p.cyl(0.07, 0.07, 0.05 + hash(i * 3.3) * 0.18, 7, { x: -0.5 + (i % 3) * 0.17 + hash(i) * 0.03, y: 1.2, z: -0.4 + ((i / 3) | 0) * 0.17, color: 0xf2c24a, mat: 'metal', gloss: 0.4 });
  p.end();
}

// --- WHAT FROZE BY THE WALL: three who stayed too long, each in a block of clear ice with a pale light behind, and a red dress on its hanger. Nothing says why. (Front toward -z.)
const SUIT = 0x0c1026, SKIN = 0x9fb8c4, SHIRT = 0xd8ecf4;
const flesh = (p, pts, r0, r1, color, n = 6) => p.add(limb(pts, (t) => r0 + (r1 - r0) * t, n, 6), { color, mat: 'paint', gloss: 0.3 });
function backlight(p, w, h, d) {
  const n0 = p.n; p.add(new THREE.CircleGeometry(1, 20), { y: h * 0.53, z: d / 2 - 0.04, ry: PI, sx: w * 0.46, sy: h * 0.44, ...glow(0x0e3a62, 0.55) });
  for (let c = 0; c < 3; c++) p.col[n0 * 3 + c] = [0.2, 0.52, 0.68][c];     // (bright behind the middle, gone at the edge: CircleGeometry's first corner is its centre)
}
function person(p, how) {
  const hipY = how === 'kneel' ? 0.56 : 0.96, chestY = hipY + 0.5, headY = chestY + 0.34, lean = how === 'press' ? -0.07 : 0, woman = how === 'reach', cloth = woman ? 0x2a0c34 : SUIT;
  for (const s of [-1, 1]) {
    if (how === 'kneel') { flesh(p, [[s * 0.1, hipY, 0], [s * 0.14, 0.12, -0.22]], 0.095, 0.07, cloth); flesh(p, [[s * 0.14, 0.11, -0.22], [s * 0.15, 0.08, 0.16]], 0.068, 0.05, cloth); }
    else if (!woman) { flesh(p, [[s * 0.1, hipY, 0], [s * 0.13, 0.52, s * 0.02], [s * 0.15, 0.08, s * 0.03]], 0.095, 0.055, cloth, 8); p.box(0.1, 0.07, 0.2, { x: s * 0.15, y: 0.045, z: s * 0.03 - 0.05, color: 0x05060c, mat: 'lacquer', gloss: 0.8 }); }
  }
  if (woman) p.lathe([[0.001, 0], [0.33, 0.02], [0.24, 0.3], [0.14, 0.72], [0.13, 0.98]], 14, { y: 0.02, sz: 0.62, color: cloth, mat: 'lacquer', gloss: 0.5 });
  flesh(p, [[0, hipY - 0.04, 0], [0, hipY + 0.22, lean * 0.5], [0, chestY + 0.06, lean]], woman ? 0.11 : 0.14, woman ? 0.13 : 0.17, cloth, 8);
  if (!woman) { p.add(new THREE.CircleGeometry(0.11, 3), { y: chestY - 0.02, z: lean - 0.178, ry: PI, rz: -PI / 2, sx: 1.5, color: SHIRT, mat: 'glow', bright: 0.6 }); p.box(0.075, 0.03, 0.015, { y: chestY + 0.09, z: lean - 0.18, color: 0x70101c, mat: 'glow', bright: 0.7 }); }
  flesh(p, [[0, chestY + 0.06, lean], [0, headY - 0.1, lean * 1.3]], 0.055, 0.05, SKIN, 3);
  const hz = lean * 1.5, hy = how === 'kneel' ? headY - 0.04 : headY;
  p.ball(0.12, { y: hy, z: hz, sx: 0.92, sy: 1.14, color: SKIN, top: 0xd4e8f0, mat: 'glow', bright: 0.42 }, 10, 8);
  p.ball(0.126, { y: hy + 0.045, z: hz + 0.028, sy: woman ? 1.15 : 0.92, color: woman ? 0x1c0806 : 0x0a0806, mat: 'paint' }, 10, 7);
  for (const s of [-1, 1]) p.ball(0.018, { x: s * 0.043, y: hy + 0.012, z: hz - 0.106, sy: 0.75, color: 0x020206, mat: 'paint' }, 6, 4);
  p.ball(0.028, { y: hy - 0.058, z: hz - 0.098, sx: 0.85, sy: how === 'press' ? 1.3 : 0.6, color: 0x120408, mat: 'paint' }, 8, 5);   // (the mouth: open)
  const hand = (x, y, z, up = 1) => { p.ball(0.05, { x, y, z, sz: 0.45, color: SKIN, mat: 'glow', bright: 0.55 }, 8, 5); for (let k = 0; k < 4; k++) p.rod([x + (k - 1.5) * 0.022, y + up * 0.03, z], [x + (k - 1.5) * 0.034, y + up * 0.11, z], 0.01, { color: SKIN, mat: 'glow', bright: 0.55, seg: 4, open: true }); };
  for (const s of [-1, 1]) {
    const sh = [s * (woman ? 0.14 : 0.19), chestY + 0.02, lean];
    let elbow, wrist;
    if (how === 'press') { elbow = [s * 0.34, chestY - 0.14, -0.1]; wrist = [s * 0.3, chestY + 0.16, -0.27]; }        // both palms on the ice
    else if (how === 'kneel') { elbow = [s * 0.34, chestY - 0.04, -0.12]; wrist = [s * 0.15, hy + 0.02, hz - 0.02]; }   // holding his head
    else if (s > 0) { elbow = [0.3, chestY + 0.22, -0.05]; wrist = [0.24, chestY + 0.55, -0.16]; }                   // reaching up
    else { elbow = [-0.24, chestY - 0.26, 0]; wrist = [-0.27, chestY - 0.5, -0.04]; }
    flesh(p, [sh, elbow], 0.062, 0.045, cloth, 4); flesh(p, [elbow, wrist], 0.045, 0.032, how === 'reach' ? SKIN : cloth, 4);
    hand(wrist[0], wrist[1] + (how === 'kneel' ? 0 : 0.045), wrist[2], how === 'reach' && s < 0 ? -1 : 1);
  }
}
function frozen(p, T, how) { stand(p, T); backlight(p, T.w, T.h, T.d); person(p, how); p.end(); }
function dress(p, T) {
  stand(p, T); backlight(p, T.w, T.h, T.d);
  const red = { mat: 'lacquer', gloss: 0.6 };
  p.lathe([[0.001, 0], [0.4, 0.015], [0.33, 0.2], [0.2, 0.55], [0.14, 0.86], [0.115, 1.0]], 22, { y: 0.72, sz: 0.5, color: 0x9a0a1c, ...red });
  p.lathe([[0.115, 0], [0.15, 0.17], [0.165, 0.27], [0.14, 0.33]], 18, { y: 1.72, sz: 0.55, color: 0xc0102a, ...red });
  for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.34; p.tube([[Math.cos(a) * 0.12, 1.7, Math.sin(a) * 0.06], [Math.cos(a) * 0.22, 1.25, Math.sin(a) * 0.11], [Math.cos(a) * 0.41, 0.74, Math.sin(a) * 0.205]], 0.012, { color: 0xd81832, mat: 'lacquer', n: 6, seg: 3 }); }
  for (const s of [-1, 1]) p.rod([s * 0.1, 2.02, -0.02], [s * 0.075, 2.17, 0], 0.008, { color: 0xc0102a, mat: 'lacquer', seg: 4, open: true });
  p.rod([-0.2, 2.15, 0], [0, 2.24, 0], 0.012, gold); p.rod([0, 2.24, 0], [0.2, 2.15, 0], 0.012, gold); p.rod([-0.2, 2.15, 0], [0.2, 2.15, 0], 0.008, gold); p.ring(0.045, 0.008, { y: 2.29, ...gold }, 4, 10, PI * 1.5);
  p.add(new THREE.OctahedronGeometry(0.028, 0), { y: 1.99, z: -0.095, ...glow(0xfff4d0, 1.2, 12) });
  p.end();
}
// the blocks' clear ice: one drawing for all of them
export function iceBlocks() {
  const pos = [];
  for (const T of Object.values(THINGS)) {
    if (T.kind !== 'ice') continue;
    const g = new THREE.BoxGeometry(T.w, T.h, T.d, 5, 10, 3).toNonIndexed(), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const key = Math.round(x * 31) * 1.7 + Math.round(y * 31) * 57.3 + Math.round(z * 31) * 113.9;
      const u = Math.abs(x) / (T.w / 2), v = Math.abs(y) / (T.h / 2), q = Math.abs(z) / (T.d / 2), top = y > T.h * 0.3 ? (y / (T.h / 2) - 0.6) / 0.4 : 0, edge = 1 - 0.09 * (u ** 6 * q ** 6) - 0.12 * Math.max(0, top) ** 2;
      x *= edge * (1 + (hash(key) - 0.5) * 0.1 * (u > 0.98 ? 1 : 0.3)); z *= edge; if (v > 0.98 && y > 0) y -= hash(key + 3) * 0.22 + 0.1 * u ** 4; else if (v < 0.98) z *= 1 + (hash(key + 7) - 0.5) * 0.09;
      a.setXYZ(i, x, y, z);
    }
    const [X, Z] = P(...T.at); g.translate(0, T.h / 2, 0); g.rotateY(T.turn * PI / 180); g.translate(X, 0, Z); for (const v of a.array) pos.push(v); g.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, iceMat()); m.renderOrder = 5; m.name = 'ice blocks'; return m;
}

// --- the guests' door: two tall red leaves under a gilded arch, warm light standing in the gap between them
function guestDoor(p, T) {
  const w = T.w, h = T.h - w / 2, F = -T.d / 2;
  stand(p, T);
  p.box(w, h, T.d * 0.6, { y: h / 2, z: T.d * 0.2, ...lacq }); p.add(new THREE.CircleGeometry(w / 2, 16, 0, PI), { y: h, z: F + 0.02, ry: PI, ...glow(0xc87820, 0.55) }); p.add(new THREE.CircleGeometry(w * 0.3, 14, 0, PI), { y: h, z: F + 0.012, ry: PI, ...glow(0xffc868, 0.62) });
  p.ring(w / 2, 0.075, { y: h, z: F + 0.02, ...gold }, 5, 16, PI); p.ring(w * 0.3, 0.025, { y: h, z: F, ...gold }, 3, 12, PI);
  for (let i = 1; i < 6; i++) { const a = i / 6 * PI; p.rod([0, h, F], [Math.cos(a) * w * 0.48, h + Math.sin(a) * w * 0.48, F], 0.016, { ...gold, seg: 4, open: true }); }
  for (const s of [-1, 1]) {
    p.box(w / 2 - 0.14, h - 0.06, 0.06, { x: s * (w / 4 + 0.015), y: (h - 0.06) / 2, z: F + 0.07, color: 0x6e0e1a, mat: 'lacquer', gloss: 0.8 });
    for (const [y, t] of [[h * 0.27, h * 0.34], [h * 0.7, h * 0.4]]) for (const [dx, dy, bw, bh] of [[0, t / 2, w / 2 - 0.34, 0.025], [0, -t / 2, w / 2 - 0.34, 0.025], [-(w / 4 - 0.17), 0, 0.025, t], [w / 4 - 0.17, 0, 0.025, t]]) p.box(bw, bh, 0.012, { x: s * (w / 4 + 0.015) + dx, y: y + dy, z: F + 0.036, ...gold });
    p.ball(0.045, { x: s * 0.13, y: 1.05, z: F + 0.01, ...gold }, 8, 6);
    p.box(0.1, h, 0.14, { x: s * (w / 2 - 0.02), y: h / 2, z: F + 0.07, ...gold }); p.ball(0.09, { x: s * (w / 2 - 0.02), y: h, z: F + 0.03, ...glow(0xffd070, 1.1, 20) }, 8, 6);
  }
  p.box(0.03, h - 0.06, 0.02, { y: (h - 0.06) / 2, z: F + 0.08, ...glow(0xffd890, 1.0) }); p.box(w - 0.2, 0.014, 0.05, { y: 0.02, z: F + 0.03, ...glow(0xffc060, 0.9) });
  p.end();
}

export const MADE = {
  loser1: (p, T) => frozen(p, T, 'press'), loser2: (p, T) => frozen(p, T, 'reach'), loser3: (p, T) => frozen(p, T, 'kneel'), dress,
  guests: guestDoor,
  wheel, roulette, bar: (p, T) => bar(p, T), craps: (p, T) => table(p, T, 0.085), blackjack1: (p, T) => table(p, T), blackjack2: (p, T) => table(p, T),
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`slot${i + 1}`, (p, T) => slot(p, T, i)])), giant: (p, T) => slot(p, { ...T, turn: T.turn + 180 }, 10),   // (it looks back down the crack)
  sofa1: sofa, sofa2: sofa, sofa3: sofa, tv1: (p, T) => tv(p, T, 0), tv2: (p, T) => tv(p, T, 1), tv3: (p, T) => tv(p, T, 2), drum, cashier: cage,
  clerk: (p, T) => table(p, T), plinko: (p, T) => table(p, T), pawn: (p, T) => table(p, T), stove: (p, T) => table(p, T, 0.07),
};

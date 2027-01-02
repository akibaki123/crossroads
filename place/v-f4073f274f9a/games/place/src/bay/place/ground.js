// The ground: the quay and its stones, the street, the beaches, the island, the runway on its pier and the fisherman's piers.
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { LAND, SHR, BEACH, ISLE, LOBE, G0, SEA, grow, spline, rng, turn, sdPoly, clamp, TAU, LAND_TOWN, LAND_ISLE } from './lib.js';
import { lamp, line, crate, barrel, palm } from './dress.js';

// the part of the quay one may walk on: the line at the back goes through the houses, so that nobody gets behind them
export const TOWN = [...SHR, [50, 23.2], [48, 22], [44.6, 16.4], [40.6, 10.8], [37, 5.6], [34, 8], [30, 4], [26.2, -4.2], [23, -8], [18.2, -12], [17, -12], [-17.6, -12], [-17.8, -5], [-18.5, 0], [-26.4, -8.6], [-41.6, 4.1], [-45.6, 5.4], [-50, 8], [-52.6, 14], [-52.4, 21], [-55.4, 25], [-57.4, 29], [-57.8, 33.5]];
const STREET = spline([[-30, 20.6], [-24.4, 14], [-19, 6.6], [-13, 0.4], [-5, -1], [3, -1], [10, -0.3], [16.4, 4.4], [21.4, 10], [28, 13], [35, 17.4], [42, 22.6]], 60);

export async function buildGround(c) {
  const P = c.pile('ground'), r = rng(19);
  // the quay: one slab, the paler street worked into its corners' colours so nothing lies on anything
  P.slab(LAND, G0, 2.6, '#a07a78', { m: 'paving', fine: 2.6 }); await rest();
  const A = P.s, pale = new THREE.Color('#d0ac86'), rose = new THREE.Color('#b88a80'), col = new THREE.Color();
  for (let i = 0; i < A.n; i++) { if (i % 256 === 255) await rest();
    const k = i * 3; if (A.am[i * 3] !== 2 || A.pos[k + 1] < G0 - 0.1) continue;
    const x = A.pos[k], z = A.pos[k + 2]; let d = 1e9; for (const p of STREET) d = Math.min(d, Math.hypot(x - p[0], z - p[1]));
    col.setRGB(A.col[k], A.col[k + 1], A.col[k + 2]); col.lerp(pale, clamp((3.6 - d) / 1.8)); if (Math.sin(x * 0.21 + 1) * Math.sin(z * 0.27) > 0.45) col.lerp(rose, 0.5);
    A.col[k] = col.r; A.col[k + 1] = col.g; A.col[k + 2] = col.b;
  }
  c.col.floor(TOWN, G0); await rest();
  // the quay's face: coping stones, rocks in the water, a rail with posts, mooring bollards
  for (let i = 0; i < SHR.length - 1; i++) {
    const a = SHR[i], b = SHR[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const beach = a[0] > 12.4 && a[0] < 33; if (beach) continue;
    P.box(l + 0.08, 0.3, 0.7, i % 3 ? '#c9b0a0' : '#b89c94', mx, G0 - 0.26, mz + 0.02, { ry: yaw, m: 'blocks' });
    if (i % 2 === 0 && a[0] > -20) P.rock(0.55 + r() * 0.5, ['#8d7480', '#a08488', '#6a5a70'][i % 3], a[0], SEA + 0.1, a[1] + 0.55, { ry: r() * 3, sy: 0.8 });
    if (a[0] < -22 && a[0] > -58.6) { if (i % 3 === 0 && a[0] > -58) P.ico(0.65 + r() * 0.5, '#e2f0f8', a[0], G0 - 0.1, a[1] - 0.45, { sy: 0.55, sx: 1.3, m: 'snow', ry: r() * 3 });
      // a rope on posts: where the walk ends one sees why
      if (a[0] < -23.6) { const N = 3, q = (j) => { const e = SHR[Math.min(SHR.length - 1, j)], f = SHR[Math.min(SHR.length - 1, j + 1)], L = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, u = [(f[1] - e[1]) / L, -(f[0] - e[0]) / L]; return [e[0] + u[0] * 0.55, e[1] + u[1] * 0.55]; }; if (i % N === 0) { const A = q(i), B = q(i + N), y = G0 + 0.95; P.cyl(0.07, 0.1, 1.15, '#6e4426', A[0], G0, A[1], { m: 'planks' }, 6).ico(0.13, '#eef7fc', A[0], G0 + 1.17, A[1], { sy: 0.6, m: 'snow' }); P.tube([[A[0], y, A[1]], [(A[0] + B[0]) / 2, y - 0.22, (A[1] + B[1]) / 2], [B[0], y, B[1]]], 0.04, '#c9a071', {}, 6, 4); c.col.wall(A, B, 0.2, -0.2, G0 + 3); } }   // (its first post stands in the wall of ice, nobody goes round it, and it is too high to hop over: his 30 Dec)
      continue; }
    if (a[0] < -15.6 || a[0] > 50.6 || (a[0] > 32.9 && a[0] < 39.6)) continue;   // (none before the fisherman's pier, nor the one loose piece between it and the sand: his 30 Dec, "just remove these 2 pieces of railing")
    if (a[0] > 47.9 && a[0] < 50.0) continue;   // (the footbridge to the lighthouse)
    const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];   // inland
    const A0 = [a[0] - n[0] * 0.3, a[1] - n[1] * 0.3 - 0.0], B0 = [b[0] - n[0] * 0.3, b[1] - n[1] * 0.3];
    const ai = [a[0], a[1] - 0.35], bi = [b[0], b[1] - 0.35];
    P.rod([ai[0], G0 + 1.3, ai[1]], [bi[0], G0 + 1.3, bi[1]], 0.065, '#2d6a58', { m: 'metal' }).rod([ai[0], G0 + 0.7, ai[1]], [bi[0], G0 + 0.7, bi[1]], 0.035, '#2d6a58');
    if (i % 2) { P.cyl(0.05, 0.07, 1.34, '#2d6a58', ai[0], G0, ai[1], { m: 'metal' }, 5).ico(0.09, '#d8b060', ai[0], G0 + 1.4, ai[1]); }
    c.col.wall(ai, bi, 0.3, -0.2, G0 + 1.5);
  }
  await rest();
  // the ice shore's edge: floes drifting
  for (let i = 0; i < 26; i++) { const x = -27 + r() * 9 - (i % 3) * 8, z = 33 + r() * 10; if (sdPoly(LAND, x, z) < 1) continue; P.slab(Array.from({ length: 6 }, (_, j) => { const a = j / 6 * TAU, q = 0.5 + r() * 1.3; return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }), SEA + 0.22, 0.4, '#dff2fb', { m: 'ice' }); }
  // the cannon beach
  P.slab(BEACH, 0.65, 1.6, '#f0cf8a', { m: 'sand', fine: 4.2 }); c.col.floor(BEACH, 0.65); await rest();
  for (let i = 0; i < 46; i++) { const x = 13 + r() * 20, z = 13 + r() * 12; if (sdPoly(BEACH, x, z) > -0.5 || sdPoly(LAND, x, z) < 0.4) continue; P.ico(0.07 + r() * 0.09, ['#f4ead8', '#e8a090', '#c8b8a8'][i % 3], x, 0.67, z, { sy: 0.5, m: 'paint' }); }
  // steps down to the beach
  for (let i = 0; i < 2; i++) { const p = [[13, 6.2], [13.4, 7.6], [12.4, 9]][i + 1]; P.box(2.2, 0.28, 1, '#c9b0a0', p[0] + 0.9, 0.62 - i * 0.02 + (1 - i) * 0.26, p[1] + i * 0.4, { m: 'blocks' }); }
  await rest();
  // the island
  P.slab(ISLE, 0.25, 1.4, '#efca84', { m: 'sand', fine: 2.5 }).slab(LOBE, 0.2, 1.35, '#f2d08c', { m: 'sand', fine: 2.5 });
  c.col.floor(ISLE, 0.25); c.col.floor(LOBE, 0.2);
  { const B = P.s, dark = new THREE.Color('#a87a54'), pale2 = new THREE.Color('#fbe2ae'), K = new THREE.Color(); await rest(); for (let i = 0; i < B.n; i++) { if (i % 1024 === 1023) await rest(); if (B.am[i * 3] !== 5) continue; const k = i * 3, x = B.pos[k], z = B.pos[k + 2]; if (B.pos[k + 1] < 0.1 || z < 36) continue; const d = -Math.min(sdPoly(ISLE, x, z), sdPoly(LOBE, x, z)); K.setRGB(B.col[k], B.col[k + 1], B.col[k + 2]); K.lerp(dark, clamp((1.9 - d) / 1.7) * 0.75); if (Math.sin(x * 0.7) * Math.sin(z * 0.6 + 1) > 0.35) K.lerp(pale2, 0.35); B.col[k] = K.r; B.col[k + 1] = K.g; B.col[k + 2] = K.b; } }   // (wet where the sea was a moment ago)
  for (const [poly, y] of [[BEACH, 0.3], [ISLE, -0.12], [LOBE, -0.14]]) P.slab(grow(poly, 0.9), y - 0.1, 0.5, '#c9a878', { m: 'sand' });
  await rest(); buildRunway(c); await rest(); buildPiers(c);
}

// ---------- the small airfield on a pier: planks, the strip, lights, the watch tower with its wind sock ----------
function buildRunway(c) {
  const P = c.pile('left'), x = -20.2, z = 13.4, yaw = 0.16, at = (lx, lz) => turn(x, z, yaw, lx, lz - 8.5);
  P.at(x, 1.0, z, yaw).at(0, 0, -8.5);
  P.box(6.6, 0.22, 21, '#8a5434', 0, 0.05, 19, { m: 'planks', fine: 1.5 }).box(5.2, 0.05, 20.2, '#5a5260', 0, 0.26, 19, { m: 'asphalt', fine: 1.4 });
  for (let i = 0; i < 11; i++) for (const q of [-3, 0, 3]) P.cyl(0.2, 0.27, q ? 3 : 2.2, '#5e3a2a', q, -2.1, 9.6 + i * 2, { m: 'planks' }, 7);
  for (let i = 0; i < 6; i++) P.box(0.28, 0.02, 1.6, '#fff3d6', 0, 0.315, 13.6 + i * 2.9);
  for (const e of [9.9, 28.1]) for (let i = 0; i < 6; i++) P.box(0.36, 0.02, 1.4, '#fff3d6', -1.8 + i * 0.72, 0.315, e);
  for (let i = 0; i < 9; i++) for (const q of [-3, 3]) { P.cyl(0.09, 0.12, 0.45, '#2a2230', q, 0.27, 9.4 + i * 2.4, {}, 6); const col = i % 2 ? '#ffcf5a' : '#ff6a4a'; P.ico(0.17, col, q, 0.83, 9.4 + i * 2.4, { glow: true, pulse: 1 }); { const h = P.world(q, 0.83, 9.4 + i * 2.4); c.halo(h.x, h.y, h.z, col, 1.0, 0.6); } if (i % 3 === 1) { const p = P.world(q, 1.1, 9.4 + i * 2.4); c.lamp(p.x, p.y, p.z, col, 0.35, 5); } }
  P.end().end();
  const deck = [at(-3.3, 8.5), at(3.3, 8.5), at(3.3, 29.5), at(-3.3, 29.5)]; c.col.floor(deck, 1.31);
  P.at(x, 1.0, z, yaw).at(0, 0, -8.5).at(4.9, 0, 10.6, -0.25);
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.rod([a * 1.15, -3.2, b * 1.15], [a * 0.8, 5, b * 0.8], 0.13, '#8a5530', { m: 'planks' }, 6);
  for (const h of [1.2, 3.2]) for (const s of [-1, 1]) P.rod([-1, h, s * 1], [1, h + 1.6, s * 0.9], 0.06, '#8a5530').rod([s * 1, h, -1], [s * 0.9, h + 1.6, 1], 0.06, '#8a5530');
  P.box(2.8, 0.2, 2.8, '#c98c4e', 0, 5, 0, { m: 'planks' }).box(2.1, 1.6, 2.1, '#ffdf9a', 0, 5.2, 0, { glow: true }).box(2.3, 0.7, 2.3, '#f4e6c4', 0, 5.2, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(0.16, 1.7, 0.16, '#c5302f', a * 1.08, 5.2, b * 1.08);
  P.cyl(0.15, 2.1, 1, '#c5302f', 0, 6.9, 0, { ry: Math.PI / 4, m: 'roof' }, 4).rod([0, 7.8, 0], [0, 9.3, 0], 0.05, '#333340');
  for (let i = 0; i < 4; i++) P.cyl(0.28 - i * 0.05, 0.34 - i * 0.05, 0.55, i % 2 ? '#fff3d6' : '#ff6a4a', -0.35 - i * 0.53, 8.8 - i * 0.09, 0, { rz: Math.PI / 2 + 0.14, open: true }, 8);
  const p = P.world(0, 6, 1.6), h = P.world(0, 6, 0); c.lamp(p.x, p.y, p.z, '#ffc978', 0.7, 9); c.halo(h.x, h.y, h.z, '#ffb050', 4, 0.5); c.streak(h.x, SEA, h.z, '#ffb050', 6, 0.9, true);
  const t = P.world(0, 0, 0); c.col.box(t.x, t.z, 2.6, 2.6, yaw - 0.25, -2, 8);
  P.end().end().end();
  
  for (const lz of [12, 18, 24, 29.3]) for (const q of [-3.15, 3.15]) { const [a, b] = at(q, lz); P.cyl(0.09, 0.09, 1, '#f4e6c4', a, 1.3, b, {}, 6); }
  line(P, [...ins(at(-3.15, 12), 2.2)], [...ins(at(-3.15, 29.3), 2.2)], 0.3, '#c9a071', 0.035, 10);
  c.col.wall(at(-3.3, 11), at(-3.3, 29.5), 0.25, 1.2, 3); c.col.wall(at(3.3, 14), at(3.3, 29.5), 0.25, 1.2, 3); c.col.wall(at(-3.3, 29.5), at(3.3, 29.5), 0.25, 1.2, 3);
}
const ins = (p, y) => [p[0], y, p[1]];

// ---------- the fisherman's piers ----------
function buildPiers(c) {
  const P = c.pile('right'), x = 36.6, z = 21.6, yaw = -0.3, at = (lx, lz) => turn(x, z, yaw, lx - 14, lz - 22), top = 0.75 + 0.21;
  P.at(x, 0.75, z, yaw).at(-14, 0, -22);
  P.box(2.8, 0.16, 8.4, '#8a5530', 14, 0.05, 26, { m: 'planks', fine: 2 }).box(9, 0.155, 2.75, '#9a6238', 18.6, 0.05, 28.98, { m: 'planks', fine: 2 });
  for (const [a, b] of [[12.8, 29.9], [15, 30.2], [22.9, 29.4], [12.8, 25.8], [15.2, 25.8], [19, 30.2]]) P.cyl(0.16, 0.2, 2.6, '#5e3a2a', a, -1.3, b, { m: 'planks' }, 7).cyl(0.2, 0.2, 0.14, '#f4e6c4', a, 1.2, b, {}, 7);
  // the old men's staging beside the fishing slot, and the planks that lead to it
  P.box(2.85, 0.155, 2.7, '#8f5a34', 19.18, 0.05, 35.55, { m: 'planks', fine: 2 }).box(1.3, 0.15, 4, '#9a6238', 19.95, 0.05, 32.25, { m: 'planks', fine: 2 });
  for (const [a, b] of [[17.95, 36.7], [20.45, 36.7], [20.45, 34.4], [17.95, 34.4]]) P.cyl(0.14, 0.17, 2.2, '#5e3a2a', a, -1.35, b, { m: 'planks' }, 7);
  c.col.floor([at(17.75, 34.2), at(20.6, 34.2), at(20.6, 36.9), at(17.75, 36.9)], top); c.col.floor([at(19.3, 30), at(20.6, 30), at(20.6, 34.4), at(19.3, 34.4)], top);
  P.end().end();
  c.col.floor([at(12.6, 21.6), at(15.4, 21.6), at(15.4, 30.2), at(12.6, 30.2)], top); c.col.floor([at(15, 27.6), at(23.1, 27.6), at(23.1, 30.42), at(15, 30.42)], top);
  const [lx, lz] = at(22.8, 29.4); lamp(c, P, lx, top, lz, { h: 2.6, power: 0.7 });
}

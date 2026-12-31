// Small things to find while walking, and the life on the water: nobody says a word about any of them. Sketch units.
import { G0, TR, SEA, TAU, S, SHR, rng, turn, sdPoly, LAND, BEACH, ISLE, LOBE, onBoatsWay } from './lib.js';
import { flame, line } from './dress.js';

// a gull that sits
export function gull(P, x, y, z, yaw = 0) { P.at(x, y, z, yaw).ball(0.15, '#f4eef0', 0, 0.2, 0, { sz: 1.75, sy: 0.9 }, 8, 6).ball(0.13, '#b8b4c8', 0, 0.25, -0.06, { sz: 1.9, sy: 0.7 }, 8, 5).ball(0.09, '#f8f2f2', 0, 0.38, 0.2, {}, 7, 5).cyl(0, 0.028, 0.12, '#f0a030', 0, 0.3, 0.33, { rx: Math.PI / 2 }, 4).box(0.05, 0.03, 0.2, '#3a3442', 0, 0.22, -0.32); for (const s of [-1, 1]) P.ball(0.014, '#141014', s * 0.07, 0.41, 0.25, {}, 4, 3).rod([s * 0.05, 0, 0.02], [s * 0.05, 0.1, 0], 0.013, '#f0a030', {}, 3); P.end(); }
const ring = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r]);

export function stories(c) {
  const L = c.pile('left'), R = c.pile('right'), O = c.pile('ground'), r = rng(303);
  // paper lanterns somebody lets go every evening: they drift over the bay
  for (let i = 0; i < 90; i++) { const a = i * 2.4, d = 3 + (i % 17) * 1.9, x = 3 + Math.cos(a) * d * 1.7, z = 20 + Math.sin(a) * d * 0.75; if ([LAND, BEACH, ISLE, LOBE].some((p) => sdPoly(p, x, z) < 2) || (x > -24 && x < -15 && z > 8 && z < 36) || onBoatsWay(x, z)) continue; const col = ['#ffb056', '#ff8a5a', '#ffd27a', '#ff9ab0'][i % 4];
    c.float(x, z, 1.6, (P) => { P.box(0.62, 0.05, 0.62, '#6b4a30', x, SEA + 0.02, z, { ry: i }).box(0.44, 0.52, 0.44, col, x, SEA + 0.07, z, { ry: i, glow: true, grad: '#fff0c0' }); for (let k = 0; k < 4; k++) { const b = i + k * TAU / 4 + TAU / 8; P.box(0.05, 0.56, 0.05, '#5a3020', x + Math.sin(b) * 0.33, SEA + 0.06, z + Math.cos(b) * 0.33, { ry: i }); } }); c.halo(x, SEA + 0.4, z, col, 1.5, 0.6); c.streak(x, SEA, z, col, 0.6, 0.55, true); }
  // buoys with a small light, where the fishermen's nets are; one gull has one to herself
  for (const [x, z, col] of [[27, 31, '#ff5a3a'], [33, 40, '#58d683'], [-13, 24, '#ff5a3a']]) { c.float(x, z, 2.2, (P) => { P.cyl(0.5, 0.36, 0.6, '#d3402f', x, SEA - 0.15, z, { m: 'metal' }, 10).cyl(0.52, 0.52, 0.12, '#f4ead8', x, SEA + 0.2, z, {}, 10).cyl(0.06, 0.22, 0.8, '#d3402f', x, SEA + 0.45, z, { m: 'metal' }, 6).ico(0.13, col, x, SEA + 1.35, z, { glow: true, pulse: 1 }, 1); if (z === 31) gull(P, x + 0.2, SEA + 0.33, z + 0.24, 2); }); c.halo(x, SEA + 1.35, z, col, 1.6, 0.8); c.streak(x, SEA, z, col, 1.6, 0.6, true); }
  // ---- wet feet: somebody swam over from the island and went straight on into the casino
  { const F = c.pile('ground'), way = [[1.35, 1.9], [1.9, 0.6], [2.5, -0.9], [2.75, -2.0]]; let k = 0; for (let i = 0; i + 1 < way.length; i++) { const a = way[i], b = way[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.55), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let q = 0; q < n; q++, k++) { const x = a[0] + (b[0] - a[0]) * q / n, z = a[1] + (b[1] - a[1]) * q / n, s = k % 2 ? 1 : -1, y = G0 + 0.016; if (z < -1.7) continue; F.at(x + Math.cos(yaw) * s * 0.14, y, z - Math.sin(yaw) * s * 0.14, yaw); F.slab(ring(0, 0.09, 0.1, 9), 0, 0, '#46465a', { m: 'lacquer' }).slab(ring(0, -0.12, 0.075, 8), 0, 0, '#46465a', { m: 'lacquer' }); F.end(); } }
    F.slab(ring(1.2, 2.0, 0.36, 14), G0 + 0.014, 0, '#46465a', { m: 'lacquer' }); }
  // ---- the last snowman stands where the snow ends and the palms begin: sun glasses, a cocktail, a puddle
  { const x = -35.4, z = 26.2; L.slab(ring(x, z, 1.05, 18), G0 + 0.02, 0, '#7f9fc0', { m: 'lacquer' }).ball(0.62, '#e8f2fa', x, G0 + 0.44, z, { sy: 0.8, m: 'snow' }, 14, 10).ball(0.44, '#eef6fc', x + 0.04, G0 + 1.15, z, { m: 'snow' }, 14, 10).ball(0.31, '#f2f8fd', x + 0.1, G0 + 1.72, z + 0.02, { m: 'snow' }, 12, 9); const yaw = 0.9; L.at(x + 0.1, G0 + 1.72, z, yaw); for (const s of [-1, 1]) L.cyl(0.1, 0.1, 0.03, '#17141c', s * 0.12, 0.05, 0.28, { rx: Math.PI / 2, m: 'lacquer' }, 10); L.rod([-0.05, 0.07, 0.31], [0.05, 0.07, 0.31], 0.015, '#17141c').cyl(0, 0.05, 0.3, '#ff8a2a', 0, -0.13, 0.42, { rx: Math.PI / 2 + 0.2 }, 6).cyl(0.44, 0.44, 0.03, '#e2b85a', 0, 0.22, 0, { rz: 0.12, m: 'planks' }, 14).cyl(0.24, 0.26, 0.22, '#e2b85a', 0, 0.24, 0, { rz: 0.12, m: 'planks' }, 12).torus(0.25, 0.03, '#d3203f', 0, 0.28, 0, { rx: Math.PI / 2 }, 4, 12); L.end();
    L.rod([x + 0.3, G0 + 1.25, z + 0.2], [x + 0.75, G0 + 1.42, z + 0.55], 0.035, '#5a3a24').rod([x - 0.3, G0 + 1.2, z - 0.1], [x - 0.8, G0 + 0.85, z - 0.2], 0.035, '#5a3a24').cyl(0.12, 0.03, 0.2, '#ffb04a', x + 0.78, G0 + 1.42, z + 0.57, { glow: true, k: 0.8 }, 8).cyl(0.015, 0.015, 0.34, '#f4f1de', x + 0.8, G0 + 1.48, z + 0.55, { rz: -0.3 }, 4); c.col.circle(x, z, 0.65, -2, G0 + 2); }
  // ---- gulls that sit where fishermen leave something; one stole a chip
  for (const [lx, lz, a] of [[12.8, 29.9, 0.4], [22.9, 29.4, 2.4]]) { const [x, z] = turn(36.6, 21.6, -0.3, lx - 14, lz - 22); gull(O, x, 2.09, z, a); } for (const [lx, lz, a] of [[-3.15, 18, 1.2], [3.15, 24, -1.4]]) { const [x, z] = turn(-20.2, 13.4, 0.16, lx, lz - 8.5); gull(O, x, 2.3, z, a); }
  // ---- steam out of a grating in the street and from the kitchen's window
  for (const [x, z] of [[17.6, 4.2], [-19.6, 9.6]]) { O.slab(ring(x, z, 0.46, 14), G0 + 0.018, 0, '#2a2430', { m: 'metal' }); for (let i = -2; i <= 2; i++) O.box(0.76 - Math.abs(i) * 0.12, 0.012, 0.05, '#5a5060', x, G0 + 0.018, z + i * 0.14, { m: 'metal' }); for (let i = 0; i < 5; i++) c.puff({ at: [x, G0 + 0.1, z], size: 0.7, color: '#d8b8c4', a: 0.26, kind: 3, phase: i / 5 }); }
  // ---- fireflies over the pots and under the palms on the warm side
  for (let i = 0; i < 46; i++) { const q = SHR[70 + Math.floor(r() * 76)], x = q[0] + (r() - 0.5) * 3, z = q[1] - 2 - r() * 7; c.puff({ at: [x, G0 + 0.4 + r() * 2, z], size: 0.075, color: '#ffe27a', a: 0.9, kind: 5, phase: r() }); }
  // ---- snow comes down on the ice side, ashes and sparks on the way to the island
  for (let i = 0; i < 230; i++) c.puff({ at: [-60 + r() * 36, 13 + r() * 2, 6 + r() * 34], size: 0.06 + r() * 0.07, color: '#f4f8ff', a: 0.85, kind: 6, phase: r() });
  void flame; void line; void TR; void S;
}

// ON TOP OF THE ROCK, above the houses (his 1 Jan: "just a touch so that ride from plane looks better"): a windmill that turns, the miller's hut, a way of flat stones along the ridge with a few lamps
// on it, olive trees and lavender on the grass. Nobody gets up there; one sees it from the plane, the cannons, and its lamps at night from the quay. Sketch units; top(x, z): the rock's height there.
import * as THREE from 'three';
import { rng } from './lib.js';

const MILL = [39.5, 5], WAY = [[30, -9], [33.5, -3.5], [37, 1.5], [41.5, 6], [44, 11], [46.5, 15.5], [48, 20], [50, 24.5]];
export function buildRidge(c, top, quality) {
  const P = c.pile('right'), r = rng(19), low = quality === 'low', near = (x, z) => WAY.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.6) || Math.hypot(x - MILL[0], z - MILL[1]) < 3.4;
  // ---------- the mill ----------
  const [mx, mz] = MILL, my = Math.min(...[[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].map(([a, b]) => top(mx + a, mz + b))) - 0.2, yaw = -1.15, hub = new THREE.Vector3(mx + Math.sin(yaw) * 1.55, my + 7.35, mz + Math.cos(yaw) * 1.55);
  P.cyl(2.5, 2.8, 1.2, '#8f6a62', mx, my - 0.4, mz, { m: 'blocks' }, low ? 8 : 12).cyl(1.35, 2.1, 6.2, '#efe2cc', mx, my + 0.6, mz, { m: 'plaster' }, low ? 10 : 14).cyl(0.06, 1.65, 1.9, '#a8402f', mx, my + 6.7, mz, { m: 'roof' }, low ? 10 : 14).torus(1.5, 0.1, '#7a3026', mx, my + 6.75, mz, { rx: Math.PI / 2 }, low ? 3 : 5, low ? 10 : 16);
  P.at(mx, my, mz, yaw).box(0.95, 1.9, 0.2, '#3f6a8a', 0, 0.8, 1.95, { m: 'planks' }); for (const y of [3.4, 5.1]) { P.box(0.62, 0.8, 0.14, '#6a4030', 0, y - 0.05, 2.02 - y * 0.115); P.box(0.44, 0.62, 0.16, '#ffcf7a', 0, y + 0.04, 2.03 - y * 0.115, { glow: true }); const w = P.world(0, y + 0.35, 2.3 - y * 0.115); c.halo(w.x, w.y, w.z, '#ffb858', 2.2, 0.6); } P.end();
  P.rod([mx, my + 7.35, mz], hub.toArray(), 0.16, '#4a3226');
  // the hut beside it, its woodpile, a wall of loose stones
  { const x = mx - 3.9, z = mz - 2.6, y = top(x, z) - 0.3; P.at(x, y, z, -2.5).box(3, 2, 2.4, '#e0b48a', 0, 0, 0, { m: 'plaster' }).tris([-1.75, 1.9, 1.5, 1.75, 1.9, 1.5, 1.75, 3.1, 0, -1.75, 1.9, 1.5, 1.75, 3.1, 0, -1.75, 3.1, 0, 1.75, 1.9, -1.5, -1.75, 1.9, -1.5, -1.75, 3.1, 0, 1.75, 1.9, -1.5, -1.75, 3.1, 0, 1.75, 3.1, 0], '#9a4f3a', { m: 'roof' }).tris([1.5, 2, 1.2, 1.5, 2, -1.2, 1.5, 3, 0, -1.5, 2, -1.2, -1.5, 2, 1.2, -1.5, 3, 0], '#e0b48a', { m: 'plaster' }).box(0.6, 0.6, 0.1, '#ffc870', 0.75, 0.9, 1.19, { glow: true }).box(0.7, 1.4, 0.1, '#6a3f2a', -0.6, 0.05, 1.19, { m: 'planks' }).box(0.45, 1.3, 0.45, '#a8705a', 0.9, 2.3, -0.5, { m: 'brick' }); P.end(); c.halo(x + Math.sin(-2.5) * 1.4 + 0.4, y + 1.2, z + Math.cos(-2.5) * 1.4, '#ffb858', 1.6, 0.4); }
  // ---------- the way, its lamps ----------
  const way = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = low ? 17 : 58;
  for (let i = 0; i <= n; i++) { const q = way.getPointAt(i / n), x = q.x + (r() - 0.5) * 0.5, z = q.z + (r() - 0.5) * 0.5, y = top(x, z); if (y < 3) continue; P.cyl(0.42 + r() * 0.16, 0.5 + r() * 0.16, 0.5, ['#d8bfa4', '#c4a890', '#e4cfb4'][i % 3], x, y - 0.32, z, { ry: r() * 3, m: 'stone' }, low ? 5 : 6); }
  for (const u of [0.06, 0.24, 0.42, 0.6, 0.78, 0.95]) { const q = way.getPointAt(u), x = q.x + 0.95, z = q.z - 0.5, y = top(x, z); if (y < 3) continue; P.cyl(0.05, 0.08, 1.7, '#3a2a30', x, y - 0.2, z, {}, 5).ico(0.24, '#ffd890', x, y + 1.65, z, { glow: true, pulse: 1 }, low ? 0 : 1); if (!low) P.cyl(0.08, 0.3, 0.16, '#3a2a30', x, y + 1.85, z, {}, 6); c.lamp(x, y + 1.6, z, '#ffb060', 1.15, 6.5); c.halo(x, y + 1.65, z, '#ffb858', 3.0, 0.75); }
  // ---------- what grows: round olive trees, lavender in rows, a few yellow bushes ----------
  for (let i = 0, k = 0; i < 260 && k < (low ? 5 : 34); i++) { const x = 20 + r() * 34, z = -24 + r() * 50, y = top(x, z); if (y < 8 || near(x, z) || Math.abs(top(x + 0.7, z) - y) > 0.8 || Math.abs(top(x, z + 0.7) - y) > 0.8) continue; k++; const s = 0.8 + r() * 0.7; P.cyl(0.1, 0.17, 1.1 * s, '#6a4a38', x, y - 0.2, z, {}, 5).ico(0.95 * s, ['#7f9a5a', '#6a8a52', '#93a866'][k % 3], x, y + 1.35 * s, z, { sy: 0.78, m: 'leaf', ry: k }, low ? 0 : 1); }
  for (const [x0, z0, a] of [[35, 7.5, 0.5], [43, 1.5, 0.9], [34, -9, 0.3]]) for (let i = 0; i < (low ? 0 : 4); i++) for (let j = 0; j < (low ? 4 : 7); j++) { const u = (j - 3) * 0.72, v = (i - 1.5) * 0.85, x = x0 + u * Math.cos(a) + v * Math.sin(a), z = z0 - u * Math.sin(a) + v * Math.cos(a), y = top(x, z); if (y < 8 || near(x, z)) continue; P.ico(0.36, i % 2 ? '#8a6ac8' : '#a07ad8', x, y + 0.12, z, { sy: 0.75, m: 'leaf', ry: j }); }
  return { hub, yaw };
}
// its sails, which turn by themselves (index.js): four lattices of wood with cloth on them, in the mill's own frame
export function millSails(Pile, low) {
  const P = new Pile(); for (let i = 0; i < 4; i++) { P.at(0, 0, 0, 0, 0, i * Math.PI / 2); P.box(0.16, 4.7, 0.12, '#5a3c2c', 0, 0, 0, { m: 'planks' }); P.box(1.15, 3.5, 0.05, '#f4ead4', 0.62, 1.0, 0.03); for (let k = low ? 4 : 0; k < 5; k++) P.box(1.25, 0.07, 0.09, '#6a4a36', 0.6, 1.0 + k * 0.86, 0.03); P.box(0.07, 3.5, 0.09, '#6a4a36', 1.2, 1.0, 0.03); P.end(); } P.ico(0.3, '#a8402f', 0, 0, 0.1, {}, 1); return P;
}

// Where the ball stands (metres of the cosy room): the dead corner behind the deep sofa's end, under the slope, before the high sofa's foot. One gets there past the fire, between the bench and the sofa, and nowhere from
// there: nobody passes it on his way (check.mjs "kugla place"). r: the glass; y: its middle. Pure.
import { DOWN } from '../pieces.js';
export const AT = { x: -3.2, z: 1.86, r: 0.115, y: 0.62, top: 0.385, foot: 0.17 };
export const use = { kind: 'play', act: 'kugla', at: [AT.x, AT.y, AT.z], stand: [-2.745, 1.86, DOWN.step], yaw: -Math.PI / 2, size: 0.26, reach: 1.45, how: '', nod: -0.62, back: 0, unseen: true, after: -1.0, eyes: { y: 1.19, out: 0.16, to: [AT.x, AT.y - DOWN.step, AT.z], fov: 48 } };
export const round = [AT.x, AT.z, AT.foot + 0.02, AT.y + AT.r];
export const lamp = { at: [AT.x - 0.06, AT.y + 0.3, AT.z + 0.05], color: 0x8a6cff, power: 0, people: 1, kugla: 1, shine: 0, size: 0.1, far: 3 };
// the little table and the carved foot the glass sits in: part of the room's one mesh
export function stand(p) {
  const D = 0x1d1517, W = { color: 0x2c1c18, mat: 'wood', gloss: 0.55 }, h = AT.top - DOWN.step, y = DOWN.step; p.at(AT.x, y, AT.z);
  p.lathe([[0, 0], [0.13, 0], [0.135, 0.02], [0.1, 0.045], [0.045, 0.075], [0.032, 0.13], [0.052, 0.2], [0.058, 0.25], [0.036, 0.31], [0.028, 0.4], [0.05, h - 0.055], [0.12, h - 0.03], [0, h - 0.028]], 16, W); p.lathe([[0, h - 0.03], [0.185, h - 0.03], [0.198, h - 0.02], [0.198, h - 0.008], [0.188, h], [0, h]], 28, { ...W, color: 0x3a241c }); p.ring(0.15, 0.0035, { y: h, rx: Math.PI / 2, color: 0xa8803c, mat: 'chrome' }, 4, 28);
  const b = AT.y - AT.r - AT.top, H = (k) => h + k * (b + 0.035); p.lathe([[0, H(0)], [0.098, H(0)], [0.102, H(0.12)], [0.092, H(0.2)], [0.066, H(0.5)], [0.064, H(0.6)], [0.088, H(0.86)], [0.09, H(0.96)], [0.08, H(1)], [0.066, H(0.93)], [0, H(0.7)]], 24, { color: D, top: 0x3a2c2c, mat: 'wood', gloss: 0.7 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, X = (r, q, da) => [Math.sin(a + da) * r, H(q), Math.cos(a + da) * r]; p.tube([X(0.1, 0.12, -0.24), X(0.08, 0.34, -0.1), X(0.071, 0.52, 0.06), X(0.085, 0.8, 0.02), X(0.094, 0.95, -0.12)], 0.0045, { color: 0x4a3a38, mat: 'metal', seg: 4, n: 9 }); p.ball(0.0095, { x: Math.sin(a + 0.35) * 0.098, y: H(0.17), z: Math.cos(a + 0.35) * 0.098, color: 0x54423e, mat: 'metal' }, 6, 4); } p.end();
}

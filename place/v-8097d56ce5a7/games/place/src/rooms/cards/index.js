// The nook with the card table, two steps up. The map's line says where the table takes you: place: 'stadion' | 'soba'.
import { vuce } from './vuce.js';
const N = 6, R = 1.04, T = [0, 0.1], UP = 0.34;
export const seats = Array.from({ length: N }, (_, i) => { const a = Math.PI - i * 2 * Math.PI / N + Math.PI / N; return { a, x: T[0] + Math.sin(a) * R, z: T[1] + Math.cos(a) * R }; });   // seat i + 1 on your left, as Mau Mau goes
const uses = (line) => { const u = {}; seats.forEach((s, i) => { u[i] = { kind: 'seat', game: 'mau-mau', place: line.place || 'stadion', table: 'cards', seat: i, title: 'MAU MAU', at: [s.x, UP + 0.62, s.z], stand: [s.x, s.z, UP], yaw: s.a + Math.PI, size: 0.42, reach: 2.1, chair: 0.45, mid: R }; }); u.lamp = { kind: 'play', tap: true, act: 'lamp', at: [T[0], 1.94, T[1]], stand: [T[0], T[1] + 1.4, UP], yaw: Math.PI, size: 0.24, reach: 1.9 }; return u; };
export const TABLE = { x: T[0], z: T[1], r: 0.78, top: 0.75, up: UP };
export default {
  shape: {
    height: 2.55,
    floor: [{ r: [-2.15, -1.85, 2.15, 2.05], y: UP }, { r: [-1.25, -2.55, 1.25, -1.85], y: 0, y1: UP, along: 'z', steps: 2, top: 2.3 }],
    doors: { in: { at: [0, -2.55], face: 'n', w: 2.5, h: 2.12, kind: 'open' } },
    solids: [[-2.15, 1.62, -0.9, 2.05, 1.25], [1.72, 1.0, 2.15, 2.05, 2.1]],
    rounds: [[T[0], T[1], 0.78, UP + 0.75], ...seats.map((s) => [s.x, s.z, 0.17, UP + 0.45])],
  },
  uses, tint: 0x5a3a22,
  ambient: { lo: [0.1, 0.066, 0.045], hi: [0.1, 0.078, 0.066] },
  lights: [
    { at: [T[0], 1.86, T[1]], color: 0xffaa55, power: 1.55, down: 0.05, soft: 0.05, size: 0.06, pulse: 1 },
    { at: [-1.7, 1.75, 1.75], color: 0xff8a3a, power: 0.34, soft: 0.07, size: 0.07, pulse: 2 },
    { at: [1.0, 2.35, 1.95], color: 0x7aa0e0, power: 0.22, soft: 0.3, size: 0.2, pulse: 0, free: 1 },
    { at: [1.78, 2.42, -0.62], color: 0xffd8a0, power: 0.5, soft: 0.06, size: 0.05 },              // the little lamp over the records
  ],
  state: () => ({ lamp: 0, vuce: vuce.start() }), rule(s, use, m, who, t) { if (use === 'lamp') s.lamp++; else if (use === 'vuce') vuce.rule(s.vuce, m, t); },
  keep: { use: 'vuce', get: (s) => { const top = vuce.people(s.vuce), sed = s.vuce.sed ? vuce.people(s.vuce.sed) : []; return top.length || sed.length ? { k: 'mine', top, ...(sed.length ? { sed } : {}) } : null; } },   // what each browser remembers of this room, and tells the house when it comes in
  build: () => import('./build.js'),
};

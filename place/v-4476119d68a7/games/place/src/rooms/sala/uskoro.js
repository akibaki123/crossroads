// What the hall is waiting for (his 23 Dec 04:39: "just put placeholders ofc, and that goes with all that is like planned"): the ping pong table
// folded up on its wheels. Nothing here can be used. Each stands as one line in tables.js with
// `soon: '<whose floor in FLOOR it stands on>'`; the real thing replaces that line. Together under 5 thousand triangles. `near: true`: can't be seen from outside the hall, drawn only for who is in it or at its door.
import { PINGPONG } from './places.js';
const PI = Math.PI, none = { uses: {}, lights: [] };
const spin = (a, L) => L.map(([x, z, r, top]) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a), r, top]);   // rounds of a thing that stands at an angle

// --- ping pong: both halves folded up back to back on their wheels, the net over the top, two bats in the holder
const PA = PINGPONG.lean;
export const pingpong = {
  id: 'pingpong', soon: 'pingpong', near: true, ...none, rounds: spin(PA, [[-0.58, 0, 0.27, 1.6], [-0.2, 0, 0.29, 1.6], [0.2, 0, 0.29, 1.6], [0.58, 0, 0.27, 1.6]]),
  async build(kit) {
    const p = kit.pile, M = { color: 0x2a2c30, mat: 'metal' }; p.at(0, 0, 0, PA);
    for (const s of [-1, 1]) { p.at(0, 0.17, s * 0.13, s > 0 ? 0 : PI, -0.055); p.box(1.525, 1.37, 0.022, { y: 0.685, color: 0x3a86d0, mat: 'lacquer', gloss: 0.35, fine: 0.35 }); for (const x of [-0.7525, 0.7525]) p.box(0.02, 1.37, 0.002, { x, y: 0.685, z: 0.012, color: 0xf0f0ea, mat: 'paint' }); p.box(1.525, 0.02, 0.002, { y: 1.36, z: 0.012, color: 0xf0f0ea, mat: 'paint' }); p.box(0.005, 1.37, 0.002, { y: 0.685, z: 0.012, color: 0xf0f0ea, mat: 'paint' });
      for (const y of [0.02, 1.35]) p.box(1.5, 0.05, 0.03, { y, z: -0.026, ...M }); for (const x of [-0.6, 0.6]) p.box(0.03, 1.3, 0.03, { x, y: 0.68, z: -0.026, ...M }); p.end(); }
    // the frame on the floor, four wheels, a strap that holds the halves together
    for (const x of [-0.58, 0.58]) { p.box(0.04, 0.04, 0.62, { x, y: 0.14, ...M }); for (const z of [-0.27, 0.27]) { p.cyl(0.055, 0.055, 0.03, 14, { x, y: 0.055, z, rz: PI / 2, color: 0x17171a, mat: 'paint' }); p.cyl(0.025, 0.025, 0.034, 10, { x, y: 0.055, z, rz: PI / 2, color: 0xc8a030, mat: 'lacquer' }); p.box(0.012, 0.1, 0.05, { x: x + 0.024, y: 0.105, z, ...M }); } } p.box(1.2, 0.035, 0.035, { y: 0.14, ...M });
    for (const s of [-1, 1]) p.box(1.545, 0.045, 0.003, { y: 0.92, z: s * (0.13 + 0.0125 - 0.041 + 0.002), rx: s * -0.055, color: 0xe07a1e, mat: 'cloth' }); for (const s of [-1, 1]) p.box(0.003, 0.045, 0.2, { x: s * 0.772, y: 0.92, color: 0xe07a1e, mat: 'cloth' });
    // the net thrown over the top: the white band, the mesh hanging a hand's width over this side
    p.tube([[-0.86, 1.5, 0.1], [-0.6, 1.555, 0.06], [0, 1.548, 0.02], [0.5, 1.556, 0.05], [0.8, 1.47, 0.11]], 0.009, { color: 0xf4f4ee, mat: 'cloth', seg: 5, n: 22 }); for (let i = 0; i < 32; i++) { const x = -0.78 + i * 0.049, d = 0.17 + 0.03 * Math.sin(i * 0.7); p.box(0.0022, d, 0.0022, { x, y: 1.54 - d / 2, z: 0.092 + 0.004 * Math.sin(i), rx: -0.06, color: 0x1c2420, mat: 'cloth' }); } for (let j = 0; j < 4; j++) p.tube([[-0.78, 1.5 - j * 0.045, 0.094], [0, 1.488 - j * 0.045, 0.092], [0.76, 1.5 - j * 0.045, 0.094]], 0.0014, { color: 0x1c2420, mat: 'cloth', seg: 3, n: 8 });
    // two bats and a ball in the wire holder at its end
    p.at(-0.785, 0.62, 0, -PI / 2); p.box(0.3, 0.012, 0.1, { z: 0.05, ...M }); p.box(0.3, 0.05, 0.006, { y: 0.03, z: 0.1, ...M }); for (const [x, c, a] of [[-0.07, 0xc02a24, 0.1], [0.075, 0x1a1a1c, -0.16]]) { p.at(x, 0.02, 0.055, 0, -0.06, a); p.cyl(0.078, 0.078, 0.012, 20, { y: 0.21, rx: PI / 2, color: c, mat: 'paint', gloss: 0.25 }); p.box(0.026, 0.11, 0.022, { y: 0.09, color: 0xb88450, mat: 'wood' }); p.end(); } p.ball(0.02, { x: 0.005, y: 0.03, z: 0.055, color: 0xfaf4e4, mat: 'paint', gloss: 0.4 }, 10, 7); p.end(); p.end();
  },
};

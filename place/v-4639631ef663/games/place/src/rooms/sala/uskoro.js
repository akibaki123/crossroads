// What the hall is waiting for (his 23 Dec 04:39: "just put placeholders ofc, and that goes with all that is like planned"): the ping pong table
// folded up on its wheels, the darts in their open cabinet with the lamp off. Nothing here can be used. Each stands as one line in tables.js with
// `soon: '<whose floor in FLOOR it stands on>'`; the real thing replaces that line. Together under 5 thousand triangles. `near: true`: can't be seen from outside the hall, drawn only for who is in it or at its door.
import { word } from '../../kit/art.js';
const PI = Math.PI, none = { uses: {}, lights: [] };
const spin = (a, L) => L.map(([x, z, r, top]) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a), r, top]);   // rounds of a thing that stands at an angle

// --- ping pong: both halves folded up back to back on their wheels, the net over the top, two bats in the holder
const PA = 0.42;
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

// --- darts: the cabinet open on the wall behind it, its own lamp off, no darts; at 0 0 the wall, the thrower stands at -x
export const pikado = {
  id: 'pikado', soon: 'pikado', near: true, ...none,
  async build(kit) {
    const p = kit.pile, art = kit.art, W = { color: 0x5a2e18, mat: 'wood', gloss: 0.5 }; p.at(-0.004, 1.73, 0, -PI / 2); p.box(0.56, 0.56, 0.05, { z: 0.025, ...W, fine: 0.2 }); p.box(0.52, 0.52, 0.006, { z: 0.052, color: 0x20382c, mat: 'cloth' });
    const face = art.pic('pikado', 220, 220, (x, w) => { const N = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], R = w / 2 * 0.98, q = (a, b, i, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, R * b, (i - 0.5) * PI / 10 - PI / 2, (i + 0.5) * PI / 10 - PI / 2); x.arc(0, 0, R * a, (i + 0.5) * PI / 10 - PI / 2, (i - 0.5) * PI / 10 - PI / 2, true); x.fill(); }; x.fillStyle = '#20382c'; x.fillRect(0, 0, w, w); x.save(); x.translate(w / 2, w / 2); x.fillStyle = '#141416'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
      for (let i = 0; i < 20; i++) { const d = i % 2; q(0.07, 0.754, i, d ? '#d8c69c' : '#1a1a1c'); q(0.44, 0.475, i, d ? '#2f7a45' : '#b02a24'); q(0.72, 0.754, i, d ? '#2f7a45' : '#b02a24'); word(x, String(N[i]), Math.sin(i * PI / 10) * R * 0.87, -Math.cos(i * PI / 10) * R * 0.87, w * 0.07, '#e8e0cc', { weight: 700 }); } x.fillStyle = '#2f7a45'; x.beginPath(); x.arc(0, 0, R * 0.07, 0, 7); x.fill(); x.fillStyle = '#b02a24'; x.beginPath(); x.arc(0, 0, R * 0.03, 0, 7); x.fill(); x.restore(); });
    p.cyl(0.228, 0.228, 0.036, 28, { z: 0.072, rx: PI / 2, color: 0x1a1a1c, mat: 'paint' }); p.flat(0.448, 0.448, { z: 0.0905, mat: 'art', rect: face, gloss: 0.05 }); p.ring(0.227, 0.004, { z: 0.091, color: 0x8a8e96, mat: 'metal' }, 4, 30);
    for (const s of [-1, 1]) { p.at(s * 0.28, 0, 0.05, s * 0.3); p.box(0.28, 0.56, 0.03, { x: s * 0.14, z: 0.015, ...W, fine: 0.2 }); p.box(0.23, 0.5, 0.004, { x: s * 0.14, z: 0.032, color: 0x1e2a26, mat: 'paint' }); for (let i = 0; i < 3; i++) p.box(0.19, 0.0015, 0.001, { x: s * 0.14, y: 0.14 - i * 0.12, z: 0.0345, color: 0x8a948c, mat: 'paint' }); p.box(0.2, 0.014, 0.028, { x: s * 0.14, y: -0.21, z: 0.045, ...W }); for (let i = 0; i < 3; i++) p.cyl(0.0045, 0.0045, 0.03, 6, { x: s * 0.14 - 0.05 + i * 0.05, y: -0.204, z: 0.046, color: 0x0c0a08, mat: 'paint' }); p.end(); }
    // its lamp on a brass arm: off
    p.tube([[0, 0.28, 0.03], [0, 0.42, 0.06], [0, 0.44, 0.24], [0, 0.4, 0.34]], 0.008, { color: 0xb88a40, mat: 'chrome', n: 14, seg: 6 }); p.at(0, 0.385, 0.35, 0, 0.5); p.lathe([[0.02, 0.05], [0.05, 0.035], [0.075, -0.02], [0.07, -0.02], [0.045, 0.03], [0, 0.04]], 14, { color: 0x244a38, mat: 'lacquer', gloss: 0.6 }); p.ball(0.024, { y: -0.004, color: 0xb8b4a8, mat: 'lacquer', gloss: 0.9 }, 8, 6); p.end(); p.end();
    p.box(0.045, 0.008, 0.62, { x: -2.37, y: 0.004, color: 0xb88a40, mat: 'metal' });   // the line on the floor
  },
};

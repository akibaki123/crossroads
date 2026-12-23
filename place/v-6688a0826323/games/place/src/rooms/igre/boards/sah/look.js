// THE CHESS SET, drawn: a plain turned Staunton set of our own shapes, light wood and dark, and the board that is its own box: two halves on a hinge, the fields outside. Every piece in its own frame, standing on 0, looking to +z.
// Colours come at the end (view.js: the light where it stands times the wood), here only how a surface catches light from above.
import * as THREE from 'three';
import { Pile } from '../../../../kit/mesh.js';
export const F = 0.056, EDGE = 0.022, THICK = 0.022, DEEP = F * 4 + EDGE, WIDE = F * 8 + EDGE * 2;   // a field, the board's border, how thick a half is, how far a half goes from the hinge, how wide the board is
export const TALL = { P: 0.053, R: 0.061, N: 0.07, B: 0.076, Q: 0.089, K: 0.1 }, FOOT = { P: 0.0168, R: 0.0188, N: 0.0192, B: 0.0186, Q: 0.0205, K: 0.021 };
export const GRIP = { P: 0.041, R: 0.05, N: 0.056, B: 0.058, Q: 0.07, K: 0.074 };                    // how high up fingers hold it
const PI = Math.PI, W = { color: 0xffffff, mat: 'wood', gloss: 0.62 };
// the foot everybody stands on, up to a waist r at height h
const foot = (R, r, h) => [[0, 0], [R, 0], [R, 0.0045], [R * 0.95, 0.007], [R * 0.8, 0.0085], [R * 0.82, 0.0115], [R * 0.62, 0.0145], [r * 1.25, h * 0.55], [r, h]];
const thin = (P, seg) => (seg > 12 ? P : P.filter((_, i) => i < 3 || i > P.length - 3 || i % 2 === 0));
const DRAW = {
  P(p, n) { p.lathe(thin([...foot(FOOT.P, 0.0062, 0.029), [0.0108, 0.0305], [0.0108, 0.0325], [0.0062, 0.034]], n), n, W); p.ball(0.0104, { y: 0.0426, ...W }, n, Math.max(5, n >> 1)); },
  R(p, n) { p.lathe(thin([...foot(FOOT.R, 0.0098, 0.038), [0.0104, 0.0415], [0.0142, 0.0435], [0.0142, 0.0555], [0.0104, 0.0555], [0.0104, 0.0515], [0, 0.0515]], n), n, W); const k = n > 12 ? 6 : 4; for (let i = 0; i < k; i++) { const a = (i + 0.5) / k * PI * 2; p.box(0.0072, 0.0062, 0.0042, { x: Math.sin(a) * 0.0122, y: 0.058, z: Math.cos(a) * 0.0122, ry: a, ...W }); } },
  B(p, n) { p.lathe(thin([...foot(FOOT.B, 0.0066, 0.041), [0.0118, 0.0425], [0.0118, 0.0448], [0.0066, 0.0465], [0.0102, 0.0525], [0.0106, 0.0575], [0.0082, 0.0645], [0.0036, 0.0705], [0, 0.0715]], n), n, W); p.ball(0.0032, { y: 0.0732, ...W }, 8, 5); if (n > 12) p.box(0.0016, 0.0125, 0.0085, { x: 0.0042, y: 0.0632, z: 0.0058, rz: -0.62, rx: -0.2, color: 0x6a5a48, mat: 'wood', gloss: 0.1 }); },
  Q(p, n) { p.lathe(thin([...foot(FOOT.Q, 0.0076, 0.05), [0.0138, 0.052], [0.0138, 0.0545], [0.0078, 0.0565], [0.0092, 0.066], [0.0142, 0.0775], [0.0118, 0.0785], [0.0085, 0.076], [0, 0.0795]], n), n, W); if (n > 12) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; p.ball(0.0026, { x: Math.sin(a) * 0.0131, y: 0.0788, z: Math.cos(a) * 0.0131, ...W }, 6, 4); } p.ball(0.0046, { y: 0.0838, ...W }, n > 12 ? 10 : 6, 5); },
  K(p, n) { p.lathe(thin([...foot(FOOT.K, 0.0082, 0.054), [0.0144, 0.056], [0.0144, 0.0588], [0.0084, 0.061], [0.0098, 0.07], [0.0136, 0.0802], [0.0128, 0.0826], [0.0046, 0.0866], [0, 0.0868]], n), n, W); p.box(0.0044, 0.0145, 0.0038, { y: 0.0925, ...W }); p.box(0.0128, 0.0042, 0.0038, { y: 0.0942, ...W }); },
  N(p, n) { // a horse's head cut from a board, on the same foot
    p.lathe(thin([...foot(FOOT.N, 0.0128, 0.0205), [0.0134, 0.0225], [0, 0.0235]], n), n, W); const H = [[-0.0112, 0.0215], [0.0112, 0.0215], [0.0102, 0.029], [0.0056, 0.0365], [0.0042, 0.0418], [0.0098, 0.0404], [0.0172, 0.0382], [0.0196, 0.0408], [0.0192, 0.0452], [0.0142, 0.0512], [0.0098, 0.0582], [0.0052, 0.0632], [0.0034, 0.0698], [-0.0008, 0.0652], [-0.0072, 0.0602], [-0.0122, 0.0512], [-0.0142, 0.0402], [-0.0136, 0.0302]];
    p.at(0, 0, 0, -PI / 2); p.at(0, 0, -0.0052); p.shape(n > 12 ? H : H.filter((_, i) => i % 2 === 0 || i === 7 || i === 12 || i === 1), 0.0104, { ...W, bevel: n > 12 ? 0.0024 : 0 }); p.end(); p.end(); if (n > 12) for (const s of [-1, 1]) p.ball(0.0014, { x: s * 0.0078, y: 0.0545, z: 0.0072, color: 0x20140c, mat: 'paint' }, 6, 4); },
};
// how much light a side gets from a lamp over the table: the top all of it, what looks down little
const shade = (x, y, z, nx, ny, nz, q) => { const k = 0.6 + 0.42 * ny + 0.1 * nx + 0.06 * nz - 0.18 * Math.max(0, 1 - y / 0.02); q[0] = q[1] = q[2] = Math.max(0.16, k); return q; };
export const pieceGeo = (ty, near) => { const p = new Pile(); DRAW[ty](p, near ? 20 : 8); return p.geometry(shade); };
// one half of the board, the hinge along x at 0, the fields up (y 0), going to +z
export function halfGeo() {
  const p = new Pile(), oak = { color: 0x5e3620, mat: 'wood', gloss: 0.55 }; p.box(WIDE, THICK, DEEP, { y: -THICK / 2 - 0.0002, z: DEEP / 2, ...oak }); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) p.flat(F, F, { x: (i - 3.5) * F, z: (j + 0.5) * F, y: 0.0003, rx: -PI / 2, color: (i + j) & 1 ? 0x6b4730 : 0xdcc49c, mat: 'wood', gloss: 0.4 });
  p.box(0.03, 0.012, 0.004, { y: -THICK / 2, z: DEEP + 0.002, color: 0xc89a4a, mat: 'metal', gloss: 0.8 }); return p.geometry((x, y, z, nx, ny, nz, q) => { q[0] = q[1] = q[2] = 0.72 + 0.28 * ny; return q; });
}
export const WOOD = [0xe2be88, 0x563520];   // the light ones, the dark ones

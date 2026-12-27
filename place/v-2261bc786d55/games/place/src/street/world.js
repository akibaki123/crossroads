// What stands on the street and never moves: the block of flats, the club's black front, the pharmacy, lamps, rope, cars. Piled into ONE mesh as a room
// is (kit/mesh.js): colour and material a corner, the lamps' light worked in once. Only what the five cameras see is built.
import * as THREE from 'three';
import { Pile } from '../kit/mesh.js';
import { word } from '../kit/art.js';
import { streetLight } from './light.js';
import { DOOR, ROPE } from './shots.js';

const PI = Math.PI;
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---- the block: floors of 3 m from 3.6 up, its top well out of every picture
function flats(p) {
  const R = rnd(911), stone = 0x8d857a, dirty = 0x6f685f, frame = 0xd8d2c4;
  const X0 = -13.6, X1 = 11.2;
  p.box(X1 - X0, 13.4, 0.3, { x: (X0 + X1) / 2, y: 10.2, z: -0.32, color: stone, mat: 'plaster', fine: 0.55 });
  for (let f = 0; f <= 4; f++) p.box(X1 - X0 + 0.1, 0.16, 0.14, { x: (X0 + X1) / 2, y: 3.55 + f * 3, z: -0.12, color: dirty, mat: 'plaster', fine: 0.7 });
  const lit = [0xffc26a, 0xffd99a, 0xe8a050, 0xbfd4ff];
  const pane = (x, y, z, w, h, on, c) => {
    if (on) {
      p.box(w, h, 0.03, { x, y, z, color: c, bright: 0.85, mat: 'glow' });
      const n = 5; for (let i = 0; i < n; i++) if (i < 2 || i > n - 3) p.box(w / n * 0.9, h - 0.04, 0.02, { x: x - w / 2 + (i + 0.5) * w / n, y, z: z + 0.015 + (i % 2) * 0.012, color: c, bright: 0.45 + 0.12 * (i % 2), mat: 'glow' });
    } else p.box(w, h, 0.03, { x, y, z, color: 0x1a2230, mat: 'chrome' });
    p.box(w + 0.12, 0.07, 0.09, { x, y: y + h / 2 + 0.03, z: z + 0.02, color: frame }); p.box(w + 0.2, 0.08, 0.16, { x, y: y - h / 2 - 0.04, z: z + 0.04, color: dirty });
    for (const q of [-w / 2 - 0.03, 0, w / 2 + 0.03]) p.box(0.06, h, 0.07, { x: x + q, y, z: z + 0.025, color: frame });
  };
  const aircon = (x, y) => {
    p.box(0.78, 0.5, 0.3, { x, y, z: -0.02, color: 0xc9c6bc, mat: 'paint' });
    p.cyl(0.19, 0.19, 0.02, 14, { x: x - 0.14, y, z: 0.14, rx: PI / 2, color: 0x35363a, mat: 'metal' });
    for (let i = -2; i <= 2; i++) p.box(0.4, 0.012, 0.012, { x: x - 0.14, y: y + i * 0.07, z: 0.155, color: 0x9a9890 });
    p.tube([[x + 0.34, y - 0.2, 0.05], [x + 0.46, y - 0.55, -0.1], [x + 0.46, y - 1.2, -0.14]], 0.018, { color: 0x222222, seg: 4, n: 6 });
  };
  const dish = (x, y, z) => { p.lathe([[0.001, 0], [0.16, 0.012], [0.27, 0.06], [0.29, 0.085]], 14, { x, y, z, rx: PI / 2 - 0.25, ry: 0.5, color: 0xcfccc4, mat: 'paint' }); p.rod([x, y, z], [x + 0.14, y - 0.04, z + 0.26], 0.012, { color: 0x555555 }); };
  const curtain = (x, y, z, w, h, c) => {
    const g = new THREE.PlaneGeometry(w, h, Math.max(6, Math.round(w * 14)), 1), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 31) * 0.045 + (a.getY(i) < 0 ? Math.sin(a.getX(i) * 9) * 0.03 : 0));
    g.computeVertexNormals(); p.add(g, { x, y, z, color: c, mat: 'cloth' });
  };
  const balcony = (x, w, y0) => {
    p.box(w, 0.16, 0.95, { x, y: y0 + 0.02, z: 0.3, color: dirty, mat: 'plaster', fine: 0.5 });
    for (let u = -w / 2 + 0.06; u <= w / 2; u += 0.135) p.box(0.022, 0.92, 0.022, { x: x + u, y: y0 + 0.56, z: 0.74, color: 0x23242a, mat: 'metal' });
    p.box(w, 0.055, 0.07, { x, y: y0 + 1.03, z: 0.74, color: 0x2a2b31, mat: 'metal' }); p.box(w, 0.035, 0.035, { x, y: y0 + 0.2, z: 0.74, color: 0x2a2b31, mat: 'metal' });
    for (const q of [-1, 1]) { p.box(0.04, 0.96, 0.04, { x: x + q * w / 2, y: y0 + 0.56, z: 0.74, color: 0x2a2b31 }); p.box(0.03, 0.04, 0.9, { x: x + q * w / 2, y: y0 + 1.03, z: 0.28, color: 0x2a2b31 }); }
    const k = R(); if (k < 0.45) { // drawn curtains on a rail, as half the block has them
      const c = [0x9a938a, 0x8a7a68, 0x70707c, 0xa89a80][(R() * 4) | 0]; let u = -w / 2 + 0.1; while (u < w / 2 - 0.45) { const q = 0.4 + R() * 0.35; if (R() < 0.8) curtain(x + u + q / 2, y0 + 1.6, 0.66, q, 1.72, c); u += q + 0.03; }
      p.box(w, 0.03, 0.03, { x, y: y0 + 2.49, z: 0.68, color: 0x2a2b31 });
    } else { // pots and washing
      for (let i = 0; i < 4; i++) if (R() < 0.7) { const u = -w / 2 + 0.25 + i * (w - 0.5) / 3, s = 0.7 + R() * 0.6; p.cyl(0.1 * s, 0.075 * s, 0.17 * s, 8, { x: x + u, y: y0 + 0.2, z: 0.55, color: 0x8a4a30 }); for (let j = 0; j < 4; j++) p.ball(0.1 * s, { x: x + u + (R() - 0.5) * 0.2, y: y0 + 0.36 + R() * 0.24 * s, z: 0.55 + (R() - 0.5) * 0.14, sy: 1.2, color: R() < 0.5 ? 0x33502a : 0x27402a }, 6, 4); }
      if (R() < 0.6) for (let i = 0; i < 3; i++) p.box(0.26, 0.4, 0.015, { x: x - w / 4 + i * 0.34, y: y0 + 1.3, z: 0.42, color: [0xb8b4ac, 0x5a6a90, 0x8a3a3a, 0xc8c0a0][(R() * 4) | 0], mat: 'cloth' });
    }
  };
  for (let f = 0; f < 4; f++) {
    const y0 = 3.62 + f * 3;
    for (let b = 0, x = -12.2; x < 10.6; b++, x += 2.55) {
      const kind = b % 4, on = R() < 0.3, c = lit[(R() * lit.length) | 0];
      if (kind === 1 || kind === 2) { // the balconies: a door and a window behind
        pane(x - 0.45, y0 + 1.22, -0.16, 0.75, 2.05, on, c); pane(x + 0.62, y0 + 1.6, -0.16, 0.9, 1.25, on && R() < 0.6, c);
        if (kind === 1) balcony(x + 1.27, 4.9, y0);
        if (R() < 0.5) dish(x + (R() < 0.5 ? -1.0 : 1.1), y0 + 1.7 + R() * 0.5, 0.55);
      } else {
        pane(x, y0 + 1.55, -0.16, 1.25, 1.35, on, c);
        if (R() < 0.3 && !on) p.box(1.25, 0.55, 0.03, { x, y: y0 + 1.95, z: -0.12, color: 0x6a5238, mat: 'boards' });   // (a shutter half down)
        if (R() < 0.75) aircon(x + (R() < 0.5 ? -1.05 : 1.05), y0 + 0.55 + R() * 1.4);
      }
    }
    for (const x of [-9.6, -2.35, 2.9, 8.1]) p.cyl(0.05, 0.05, 3.0, 6, { x: x + 0.02 * f, y: y0 + 1.45, z: -0.12, color: 0x4a463f, mat: 'metal' });   // drain pipes
  }
  // the end of the block: beyond it the road goes on into the night
  p.box(0.3, 17, 1.2, { x: X1 + 0.1, y: 8.4, z: -0.7, color: dirty, mat: 'plaster', fine: 0.8 });
}

// ---- the ground floor: shut shops to the left, the club's black front, a bare bit, the pharmacy
function ground(p, art, text) {
  const black = 0x34303a, stone = 0x6e675e;
  // shut shops, dark glass
  p.box(10.2, 3.55, 0.2, { x: -8.5, y: 1.77, z: -0.3, color: stone, mat: 'plaster', fine: 0.45 });
  for (const x of [-11.6, -8.6, -5.6]) {
    p.box(2.4, 2.6, 0.06, { x, y: 1.55, z: -0.17, color: 0x10161e, mat: 'chrome' });
    for (const q of [-1.23, -0.4, 0.4, 1.23]) p.box(0.06, 2.66, 0.08, { x: x + q, y: 1.55, z: -0.14, color: 0x1a1a1e, mat: 'metal' });
    p.box(2.55, 0.08, 0.1, { x, y: 2.9, z: -0.14, color: 0x1a1a1e, mat: 'metal' }); p.box(2.6, 0.34, 0.14, { x, y: 3.15, z: -0.1, color: 0x2e2a28 });
  }
  // the black wall, round the doorway
  const dh = DOOR.h, dw = DOOR.half, L = -3.35, Rr = 3.7, wall = { z: -0.15, color: black, mat: 'paint', gloss: 0.3, fine: 0.16 };
  p.box(-dw - L, 3.2, 0.3, { x: (L - dw) / 2, y: 1.6, ...wall }); p.box(Rr - dw, 3.2, 0.3, { x: (Rr + dw) / 2, y: 1.6, ...wall }); p.box(dw * 2, 3.2 - dh, 0.3, { x: 0, y: (3.2 + dh) / 2, ...wall });
  for (const s of [-1, 1]) p.box(0.09, dh + 0.09, 0.08, { x: s * (dw + 0.045), y: (dh + 0.09) / 2, z: 0.02, color: 0x4a4048, mat: 'lacquer' });
  p.box(dw * 2 + 0.18, 0.09, 0.08, { x: 0, y: dh + 0.045, z: 0.02, color: 0x4a4048, mat: 'lacquer' });
  for (const s of [-1, 1]) p.box(0.06, dh, 1.2, { x: s * (dw + 0.03), y: dh / 2, z: -0.9, color: 0x3a1c2a });   // the passage in: only its cheeks
  p.box(2.0, 0.06, 1.2, { x: 0, y: dh + 0.03, z: -0.9, color: 0x2a1420 }); p.box(1.9, 0.03, 1.2, { x: 0, y: -0.012, z: -0.9, color: 0x2a0c14, mat: 'carpet' });
  p.box(1.95, 0.03, 0.42, { x: 0, y: 0.006, z: 0.24, color: 0x1c1c1e, mat: 'carpet' });
  for (let x = -3.0; x < 3.7; x += 0.62) if (Math.abs(x) > dw + 0.2) p.box(0.035, 3.12, 0.03, { x, y: 1.56, z: 0.012, color: 0x1c1a22, mat: 'lacquer' });   // battens
  p.box(-dw - L, 0.14, 0.05, { x: (L - dw) / 2, y: 0.07, z: 0.02, color: 0x6a4a20, mat: 'chrome' }); p.box(Rr - dw, 0.14, 0.05, { x: (Rr + dw) / 2, y: 0.07, z: 0.02, color: 0x6a4a20, mat: 'chrome' });
  // the canopy, wide and black, a thin gold edge, little lamps under it
  p.box(10.2, 0.34, 1.7, { x: 1.85, y: 3.3, z: 0.62, color: 0x141217, mat: 'paint', gloss: 0.2, fine: 0.6 });
  p.box(10.24, 0.035, 0.035, { x: 1.85, y: 3.135, z: 1.475, color: 0x8a6a30, mat: 'chrome' });
  for (const x of [-1.75, 0, 1.75, 4.3, 6.1]) { p.cyl(0.075, 0.075, 0.02, 10, { x, y: 3.122, z: 1.0, color: x < 0 ? 0xffb0d8 : 0xffe0c4, bright: 1.6, mat: 'glow' }); p.halo(0.55, 0.55, { x, y: 3.1, z: 1.0, rx: PI / 2, color: 0xff9ac4, bright: 0.45 }); }
  // the light the neon throws on the wall
  p.halo(2.9, 1.5, { x: 0, y: 2.74, z: 0.03, color: 0xff2a80, bright: 0.34 }); p.halo(5.6, 3.6, { x: 0, y: 1.9, z: 0.012, color: 0xb02a80, bright: 0.07 });
  // between the club and the pharmacy
  p.box(3.0, 3.2, 0.2, { x: 5.2, y: 1.6, z: -0.32, color: black, fine: 0.3 });
  // posters in frames by the queue
  for (const [x, c] of [[4.55, 0x6a2050], [5.55, 0x1c3a6a]]) { p.box(0.74, 1.02, 0.04, { x, y: 1.85, z: 0.01, color: 0x8a6a30, mat: 'chrome' }); p.box(0.64, 0.92, 0.02, { x, y: 1.85, z: 0.035, color: c }); p.ball(0.19, { x, y: 1.95, z: 0.047, sz: 0.05, color: 0xd8c090 }, 10, 6); for (let i = 0; i < 3; i++) p.box(0.46 - i * 0.1, 0.04, 0.012, { x, y: 1.6 - i * 0.085, z: 0.052, color: 0xe8e0d0 }); }
  // the pharmacy: its window lit, the sign in the house's language, the green cross
  p.box(4.6, 3.55, 0.2, { x: 8.95, y: 1.77, z: -0.3, color: 0x3c5248, mat: 'plaster', fine: 0.5 });
  for (const x of [7.55, 9.25]) { p.box(1.5, 2.3, 0.05, { x, y: 1.3, z: -0.17, color: 0xbfe8d8, bright: 0.62, mat: 'glow' }); for (let i = 0; i < 4; i++) { p.box(1.3, 0.04, 0.05, { x, y: 0.62 + i * 0.44, z: -0.13, color: 0x4a6058 }); for (let j = 0; j < 7; j++) p.box(0.09, 0.14 + ((i * 3 + j) % 3) * 0.04, 0.04, { x: x - 0.56 + j * 0.185, y: 0.72 + i * 0.44, z: -0.13, color: [0xd8d8d0, 0x6a9ac8, 0xc86a6a, 0x8ac890][(i + j) % 4] }); } for (const q of [-0.77, 0, 0.77]) p.box(0.06, 2.36, 0.08, { x: x + q, y: 1.3, z: -0.11, color: 0xd8dcd8, mat: 'metal' }); }
  const sign = art.pic('apoteka', 768, 128, (x, w, h) => drawSign(x, w, h, text.pharmacy));
  p.box(3.3, 0.55, 0.1, { x: 8.4, y: 2.86, z: -0.12, color: 0x0c2418 });
  p.flat(3.2, 0.5, { x: 8.4, y: 2.86, z: -0.055, mat: 'artglow', rect: sign, color: 0xffffff });
  p.halo(3.8, 1.0, { x: 8.4, y: 2.86, z: -0.03, color: 0x20ff90, bright: 0.2 });
  for (const [w, h, d] of [[0.52, 0.17, 0.07], [0.17, 0.52, 0.066]]) p.box(w, h, d, { x: 6.85, y: 3.75, z: 0.55, color: 0x30ff90, bright: 1.25, mat: 'glow' });
  p.rod([6.85, 3.75, -0.1], [6.85, 3.75, 0.52], 0.02, { color: 0x333333 }); p.halo(1.3, 1.3, { x: 6.85, y: 3.75, z: 0.6, color: 0x20ff80, bright: 0.3 });
  // a kerb and what a pavement has on it
  p.box(36, 0.13, 0.22, { x: 0, y: -0.062, z: 4.5, color: 0x77736c, mat: 'concrete', fine: 0.6 });
  p.cyl(0.11, 0.13, 0.72, 10, { x: -3.7, y: 0.36, z: 4.2, color: 0x2a2c30, mat: 'metal' }); p.ball(0.12, { x: -3.7, y: 0.72, z: 4.2, sy: 0.6, color: 0x2a2c30, mat: 'metal' });
}
export function drawSign(x, w, h, text) { x.fillStyle = '#0e6a44'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8fff4'; for (const u of [46, w - 46]) { x.fillRect(u - 26, h / 2 - 9, 52, 18); x.fillRect(u - 9, h / 2 - 26, 18, 52); } word(x, text, w / 2, h / 2 + 3, 82, '#f4fff9', { fit: w - 190 }); }

// ---- lamps, wires, the rope, what is far off
function furniture(p) {
  for (const [x, z, lo] of [[5.0, 4.25, 0.8], [-9.5, 4.45, 0]]) {
    p.at(0, -lo, 0);
    p.cyl(0.06, 0.1, 5.4 - lo, 8, { x, y: 2.6 + lo / 2, z, color: 0x3a3c40, mat: 'metal' }); p.cyl(0.13, 0.15, 0.4, 8, { x, y: 0.2 + lo, z, color: 0x2a2c30, mat: 'metal' });
    p.tube([[x, 5.25, z], [x, 5.6, z], [x + 0.25, 5.72, z - 0.05], [x + 0.55, 5.55, z - 0.15]], 0.035, { color: 0x3a3c40, mat: 'metal', seg: 5 });
    p.cyl(0.08, 0.19, 0.16, 10, { x: x + 0.55, y: 5.45, z: z - 0.15, color: 0x2a2c30, mat: 'metal' });
    p.ball(0.11, { x: x + 0.55, y: 5.34, z: z - 0.15, sy: 0.55, color: 0xffd080, bright: 2.2, mat: 'glow' }, 10, 6);
    p.halo(1.7, 1.7, { x: x + 0.55, y: 5.34, z: z - 0.05, color: 0xff9a30, bright: 0.55 }); p.end();
  }
  for (const [a, b] of [[[-16, 5.9, 5.2], [16, 6.3, 5.0]], [[-16, 6.6, 7.4], [16, 6.1, 7.8]], [[5.0, 4.3, 4.25], [14, 5.6, 9]]]) p.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.25, (a[2] + b[2]) / 2], b], 0.008, { color: 0x111114, seg: 3, n: 20 });
  // the rope: brass posts, red velvet hanging between them
  for (const x of ROPE.posts) {
    p.cyl(0.15, 0.17, 0.035, 14, { x, y: 0.018, z: ROPE.z, color: 0xb8862e, mat: 'chrome' }); p.cyl(0.028, 0.028, ROPE.h, 10, { x, y: ROPE.h / 2, z: ROPE.z, color: 0xc8983a, mat: 'chrome' });
    p.ball(0.05, { x, y: ROPE.h + 0.02, z: ROPE.z, color: 0xd8a848, mat: 'chrome' }, 10, 7); p.cyl(0.04, 0.04, 0.05, 10, { x, y: ROPE.h - 0.07, z: ROPE.z, color: 0xd8a848, mat: 'chrome' });
  }
  for (let i = 0; i + 1 < ROPE.posts.length; i++) { const a = ROPE.posts[i], b = ROPE.posts[i + 1], y = ROPE.h - 0.07; p.tube([[a, y, ROPE.z], [a + (b - a) * 0.22, y - 0.14, ROPE.z], [(a + b) / 2, y - 0.2, ROPE.z], [b - (b - a) * 0.22, y - 0.14, ROPE.z], [b, y, ROPE.z]], 0.028, { color: 0x9a1022, mat: 'cloth', seg: 7, n: 18, tension: 0.5 }); }
  // past the block's end: dark shapes with a few windows, and trees, never looked at closely
  const R = rnd(77);
  for (let i = 0; i < 6; i++) { const x = 14 + i * 3.8 + R() * 2, h = 5 + R() * 7, z = -5 - R() * 7; p.box(3.2, h, 2, { x, y: h / 2, z, color: 0x14161e }); for (let j = 0; j < 7; j++) p.box(0.22, 0.3, 0.02, { x: x - 1.2 + R() * 2.4, y: 1 + R() * (h - 2), z: z + 1.02, color: R() < 0.7 ? 0xffb860 : 0xa8c0ff, bright: 0.5, mat: 'glow' }); }
  for (let i = 0; i < 5; i++) { const x = 13 + i * 2.7, z = 1.5 + R() * 1.5; p.cyl(0.09, 0.12, 2.2, 6, { x, y: 1.1, z, color: 0x14100c }); for (let j = 0; j < 3; j++) p.ball(0.9, { x: x + R() - 0.5, y: 2.7 + R() * 0.8, z: z + R() - 0.5, color: 0x101a14 }, 8, 6); }
}

// ---- cars of our own: a side's outline pushed out to a body's width, four wheels, glass, lamps. No maker's anything.
function car(p, c, taxi, checks) {
  p.at(c.x, c.y || 0, c.z, c.ry);
  const W = 1.72, color = c.color, shine = c.taxi ? 1 : 2.4, side = (pts, w, bev, q) => p.shape(pts, w - bev * 2, { z: -w / 2 + bev, bevel: bev, ...q });
  const arch = (cx) => { const a = []; for (let i = 0; i <= 8; i++) { const t = PI - i / 8 * PI; a.push([cx + Math.cos(t) * 0.43, 0.32 + Math.sin(t) * 0.43]); } return a; };
  side([[-2.18, 0.34], ...arch(-1.38), ...arch(1.42), [2.2, 0.36], [2.3, 0.55], [2.22, 0.74], [1.75, 0.86], [0.95, 0.94], [-1.45, 0.98], [-2.1, 0.92], [-2.27, 0.66]], W, 0.07, { color, bright: shine, mat: 'lacquer' });   // the body, nose at +x
  side([[-1.55, 0.93], [-1.02, 1.36], [-0.62, 1.46], [0.18, 1.45], [0.5, 1.37], [1.12, 0.92]], W - 0.18, 0.06, { color: 0x0a0e16, mat: 'chrome' });   // the glass, all round
  side([[-1.06, 1.375], [-0.64, 1.47], [0.2, 1.46], [0.52, 1.375], [0.3, 1.42], [-0.6, 1.425]], W - 0.14, 0.04, { color, bright: shine, mat: 'lacquer' });   // the roof
  for (const q of [-1, 1]) {
    for (const u of [-0.32, 0.51]) p.box(0.07, 0.52, 0.02, { x: u, y: 1.18, z: q * (W / 2 - 0.082), rz: u > 0 ? 0.5 : 0, color, mat: 'lacquer' });
    p.box(3.0, 0.035, 0.02, { x: -0.1, y: 0.955, z: q * (W / 2 + 0.005), color: 0xb8bcc4, mat: 'chrome' }); p.box(0.17, 0.11, 0.2, { x: 0.98, y: 1.02, z: q * (W / 2 + 0.06), color, mat: 'lacquer' });
    for (const u of [-0.45, 0.6]) p.box(0.17, 0.035, 0.015, { x: u, y: 0.8, z: q * (W / 2 + 0.008), color: 0xb8bcc4, mat: 'chrome' });
  }
  for (const u of [-1.38, 1.42]) for (const q of [-1, 1]) {
    p.cyl(0.345, 0.345, 0.24, 20, { x: u, y: 0.345, z: q * 0.74, rx: PI / 2, color: 0x0c0c0e });
    p.cyl(0.215, 0.215, 0.02, 18, { x: u, y: 0.345, z: q * 0.868, rx: PI / 2, color: 0x9aa0aa, mat: 'chrome' });
    for (let k = 0; k < 5; k++) p.box(0.05, 0.38, 0.012, { x: u, y: 0.345, z: q * (0.882 + k * 0.0012), rz: k * PI / 5 * 2, color: 0x5a606a, mat: 'metal' });
    p.cyl(0.05, 0.05, 0.02, 8, { x: u, y: 0.345, z: q * 0.897, rx: PI / 2, color: 0xc8ccd4, mat: 'chrome' });
  }
  for (const q of [-1, 1]) {
    p.box(0.04, 0.1, 0.38, { x: 2.355, y: 0.66, z: q * 0.55, rz: 0.25, color: c.on ? 0xfff0d0 : 0xc8d4ea, bright: c.on ? 1.8 : 1.3, mat: c.on ? 'glow' : 'chrome' });
    p.box(0.04, 0.12, 0.42, { x: -2.345, y: 0.76, z: q * 0.52, rz: -0.1, color: 0xc01418, bright: c.on ? 1.1 : 0.35, mat: 'glow' });
    if (c.on) p.halo(0.8, 0.45, { x: 2.4, y: 0.66, z: q * 0.55, ry: PI / 2, color: 0xffd9a0, bright: 0.5 });
  }
  p.box(0.03, 0.17, 0.62, { x: 2.355, y: 0.5, z: 0, color: 0x101014, mat: 'metal' }); p.box(0.02, 0.035, 0.6, { x: 2.375, y: 0.5, z: 0, color: 0xa8acb4, mat: 'chrome' });
  if (c.taxi) {
    p.box(0.46, 0.17, 0.2, { x: -0.3, y: 1.57, z: 0, color: 0xfff2c0, bright: 1.1, mat: 'glow' }); p.halo(0.9, 0.5, { x: -0.3, y: 1.6, z: 0.12, color: 0xffd060, bright: 0.3 });
    for (const q of [-1, 1]) { p.flat(0.42, 0.14, { x: -0.3, y: 1.57, z: q * 0.103, ry: q > 0 ? 0 : PI, mat: 'artglow', rect: taxi }); p.flat(1.1, 0.12, { x: -0.1, y: 0.68, z: q * (W / 2 + 0.006), ry: q > 0 ? 0 : PI, mat: 'art', rect: checks }); }
  }
  p.end();
}

export const CARS = [{ x: -4.55, z: 2.4, ry: -PI / 2 + 0.06, color: 0x252a3a }, { x: -6.75, z: 2.35, ry: -PI / 2 - 0.02, color: 0x2a2a34 }, { x: 6.0, z: 5.5, ry: PI, color: 0xe0a812, taxi: true, on: true, y: -0.12 }];

export function buildWorld(art, text) {
  const p = new Pile();
  flats(p); ground(p, art, text); furniture(p);
  const taxi = art.pic('taxi', 192, 64, (x, w, h) => { x.fillStyle = '#fff2b8'; x.fillRect(0, 0, w, h); word(x, 'TAXI', w / 2, h / 2 + 3, 48, '#17130a'); });
  const checks = art.pic('sahovnica', 176, 20, (x, w, h) => { x.fillStyle = '#e8b018'; x.fillRect(0, 0, w, h); x.fillStyle = '#14120c'; for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(i * 10, j * 10, 10, 10); });
  for (const c of CARS) car(p, c, taxi, checks);
  const geo = p.geometry(streetLight); return { geo, glow: p.glow() };
}

// one leaf of the padded door, in its own frame: hinge at 0, running to +x (s = -1: to -x); buttons pulled into black leather
export function buildLeaf(s) {
  const p = new Pile(), w = DOOR.half - 0.012, h = DOOR.h - 0.03;
  const g = new THREE.BoxGeometry(w, h, DOOR.leaf, 17, 46, 1), a = g.attributes.position, n = g.attributes.normal;
  const sx = 0.21, sy = 0.21;
  for (let i = 0; i < a.count; i++) if (n.getZ(i) > 0.5) { const x = a.getX(i), y = a.getY(i), u = (x / sx + y / sy), v = (x / sx - y / sy), puff = Math.sqrt(Math.abs(Math.sin(u * PI) * Math.sin(v * PI))); const edge = Math.min(1, Math.min(w / 2 - Math.abs(x), h / 2 - Math.abs(y)) / 0.07); a.setZ(i, a.getZ(i) - 0.03 + puff * 0.034 * Math.max(0, edge)); }
  g.computeVertexNormals();
  p.add(g, { x: s * w / 2, y: h / 2 + 0.015, color: 0x262229, mat: 'paint', gloss: 0.75 });
  for (let i = -6; i <= 6; i++) for (let j = -14; j <= 14; j++) { const x = (i + j) * sx / 2, y = (i - j) * sy / 2; if (Math.abs(x) > w / 2 - 0.06 || Math.abs(y) > h / 2 - 0.06) continue; p.add(new THREE.OctahedronGeometry(0.016), { x: s * (w / 2) + x, y: h / 2 + 0.015 + y, z: 0.008, sz: 0.6, color: 0x8a7040, mat: 'chrome' }); }
  p.rod([s * (w - 0.1), 0.95, 0.09], [s * (w - 0.1), 1.45, 0.09], 0.018, { color: 0xc8983a, mat: 'chrome' });
  for (const y of [0.98, 1.42]) p.rod([s * (w - 0.1), y, 0], [s * (w - 0.1), y, 0.09], 0.012, { color: 0xc8983a, mat: 'chrome' });
  return p.geometry((x, y, z, nx, ny, nz, o) => streetLight(x + (s > 0 ? -DOOR.half : DOOR.half), y, z + 0.04, nx, ny, nz, o));
}

// ---- the neon: our own handwriting bent out of tube. Each letter: how wide it is in a box 1 high, then its strokes.
const GLYPH = {
  K: [0.66, [[0.1, 1], [0.08, 0.5], [0.04, 0]], [[0.6, 0.96], [0.34, 0.66], [0.1, 0.46], [0.3, 0.5], [0.42, 0.3], [0.5, 0.06], [0.66, 0.1]]],
  C: [0.66, [[0.62, 0.82], [0.52, 0.99], [0.3, 0.98], [0.1, 0.74], [0.03, 0.4], [0.12, 0.08], [0.34, 0], [0.62, 0.16]]],
  l: [0.36, [[0.02, 0.22], [0.16, 0.45], [0.27, 0.82], [0.22, 1], [0.11, 0.86], [0.08, 0.45], [0.1, 0.08], [0.2, 0], [0.36, 0.14]]],
  u: [0.55, [[0.05, 0.54], [0.03, 0.18], [0.12, 0.01], [0.26, 0.05], [0.38, 0.24], [0.42, 0.55], [0.39, 0.2], [0.43, 0.03], [0.55, 0.1]]],
  b: [0.55, [[0.02, 0.28], [0.15, 0.6], [0.22, 0.99], [0.12, 0.92], [0.09, 0.5], [0.08, 0.04], [0.16, 0.34], [0.32, 0.54], [0.45, 0.4], [0.4, 0.1], [0.22, 0], [0.09, 0.07]]],
};
export function neonGeo(name, size = 0.52) {
  const L = name[0] + name.slice(1).toLowerCase(), gap = 0.07; let W = -gap; for (const c of L) W += GLYPH[c][0] + gap;
  const tubes = []; let x = -W / 2;
  for (const c of L) { const [w, ...strokes] = GLYPH[c]; for (const s of strokes) { const curve = new THREE.CatmullRomCurve3(s.map(([u, v]) => new THREE.Vector3((x + u + (v - 0.5) * 0.2) * size, (v - 0.5) * size, 0)), false, 'catmullrom', 0.5); tubes.push(new THREE.TubeGeometry(curve, s.length * 6, 0.017, 6, false)); for (const e of [0, 1]) { const b = new THREE.SphereGeometry(0.017, 6, 4), q = curve.getPoint(e); b.translate(q.x, q.y, q.z); tubes.push(b); } } x += w + gap; }
  { const curve = new THREE.CatmullRomCurve3([[-W / 2, -0.7], [-W * 0.1, -0.76], [W * 0.3, -0.72], [W / 2 + 0.1, -0.62]].map(([u, v]) => new THREE.Vector3(u * size, v * size, 0))); tubes.push(new THREE.TubeGeometry(curve, 24, 0.011, 6, false)); }   // a line drawn under it, as a sign writer would
  const g = new THREE.BufferGeometry(), pos = [], idx = []; let n = 0;
  for (const t of tubes) { const a = t.attributes.position; for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i)); for (let i = 0; i < t.index.count; i++) idx.push(t.index.getX(i) + n); n += a.count; t.dispose(); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); g.userData.width = (W + 0.1) * size; return g;
}

// whoever stands behind in the queue, whose shoes the camera looks out between (shot 3): two red heels seen from behind, two slim legs that lean in to her hips,
// a short dark red dress, her hands clasped behind her. Built to 2.3 m: a tall window sees much higher than a wide one (nothing may end in the air)
export function buildLegs() {
  const p = new Pile(), red = 0xc0102c, skin = 0xc98e6e;
  for (const s of [-1, 1]) {
    p.at(s * 0.53, 0, 0, Math.PI / 2 - s * 0.55);   // (she looks at the door like everybody: heels to the camera, toes to the door and a little outward, so the shoe still reads)
    p.tube([[0.175, 0.016, 0], [0.11, 0.014, 0], [0.04, 0.035, 0], [-0.045, 0.098, 0], [-0.1, 0.112, 0]], 0.014, { color: red, mat: 'lacquer', seg: 8, n: 24 });   // the sole and its arch
    p.ball(0.045, { x: 0.12, y: 0.038, z: 0, sx: 1.55, sy: 0.6, sz: 0.95, color: red, mat: 'lacquer' }, 16, 10);   // the toe
    p.cyl(0.014, 0.006, 0.11, 8, { x: -0.1, y: 0.055, z: 0, color: red, mat: 'lacquer' });   // the heel
    p.ball(0.038, { x: -0.078, y: 0.135, z: 0, sx: 0.95, sy: 0.9, color: red, mat: 'lacquer' }, 12, 8);
    p.tube([[0.11, 0.045, 0], [0.035, 0.07, 0], [-0.035, 0.125, 0]], 0.023, { color: skin, seg: 8, n: 10 });   // the foot
    p.lathe([[0.001, 0], [0.028, 0.0], [0.029, 0.07], [0.042, 0.2], [0.058, 0.32], [0.045, 0.45], [0.062, 0.62], [0.085, 0.84], [0.1, 1.02], [0.12, 1.3]], 14, { x: -0.052, y: 0.13, z: 0, color: skin });
    p.tube([[-0.052 - 0.03, 0.2, 0], [-0.052, 0.2, 0.031], [-0.052 + 0.03, 0.2, 0], [-0.052, 0.2, -0.031]], 0.004, { closed: true, color: 0xd8a848, mat: 'chrome', seg: 4, n: 16 });
    p.end();
  }
  // (the feet stay apart for the picture to look through; from the ankle up each leg leans in)
  for (let i = 0; i < p.pos.length; i += 3) { const k = Math.min(1, Math.max(0, (p.pos[i + 1] - 0.13) / 1.3)); p.pos[i] -= Math.sign(p.pos[i]) * 0.35 * k; p.pos[i + 2] -= 0.06 * Math.min(1, k * 1.4); }   // (and forward, so the thighs hang in the middle of the dress)
  const dress = 0x8c0c26, dark = 0x2a060e;
  p.lathe([[0.001, 1.34], [0.325, 1.2], [0.325, 1.22], [0.3, 1.36], [0.285, 1.46], [0.19, 1.64], [0.2, 1.72], [0.25, 1.84], [0.235, 1.96], [0.13, 2.02], [0.001, 2.04]], 24, { sz: 0.62, color: dress });
  p.lathe([[0.192, 1.625], [0.198, 1.66]], 24, { sz: 0.63, color: dark, mat: 'lacquer' });
  p.cyl(0.055, 0.062, 0.12, 10, { y: 2.07, color: skin }); p.ball(0.12, { y: 2.2, z: -0.02, sy: 1.15, color: 0x1a0f0c }, 14, 10);
  for (const s of [-1, 1]) { p.tube([[s * 0.21, 1.95, 0], [s * 0.31, 1.66, 0.07], [s * 0.19, 1.45, 0.215], [s * 0.05, 1.4, 0.225]], 0.034, { color: skin, seg: 8, n: 18 }); p.ball(0.055, { x: s * 0.215, y: 1.93, z: 0, color: dress }, 10, 8); }
  return p;
}

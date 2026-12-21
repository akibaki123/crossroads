// C / seats: kitchen (3 variants), stool, armchair, garden. Each returns ONE BufferGeometry (Mesher, vertex colours only) in the seat
// frame of today's gardenChair(): +z toward the table, the seat's top at y = 0.45, the backrest's front face at z = -0.215.
// At most 0.6 wide, arms included; the kitchen and garden chairs keep their back feet near z = -0.2 (the game rocks them on those).
// kitchen 0: a beech chair with a heart inlaid in the top rail; 1: a blue painted ladder-back, chipped, with a red vinyl seat patched
// with duct tape; 2: a chrome-tube chair with a mustard plastic shell (the "kuhinjska"). stool: a cream-painted stool with a crocheted
// pad tied on with two bows. armchair: the beige tufted one with wooden arms and lace on the arms and the back. garden: a white
// monobloc with arms and a fan back, a cigarette burn, a crack.
import { PI, shade, mix, puffBox, ext } from './util.js';

const SEAT = 0.45;

// a leg: tapered, from the seat down, splayed a little
function leg(m, x, z, w0, w1, col, sx = 1.04, sz = 1.03, top = SEAT - 0.03) {
  m.rod([x, top, z], [x * sx, 0.0, z * sz], w0, { color: col, grad: 0.35, seg: 6 });
  void w1;
}
function ring(m, y, x0, x1, z0, z1, r, col) {
  m.rod([x0, y, z0], [x1, y, z0], r, { color: col, grad: 0.2, seg: 5 }); m.rod([x0, y, z1], [x1, y, z1], r, { color: col, grad: 0.2, seg: 5 });
  m.rod([x0, y, z0], [x0, y, z1], r, { color: col, grad: 0.2, seg: 5 }); m.rod([x1, y, z0], [x1, y, z1], r, { color: col, grad: 0.2, seg: 5 });
}

function kitchen0(THREE, kit) {
  const m = new kit.Mesher(), WD = 0xc99b5c, WD2 = 0x9a6c36, DK = 0x6a4020;
  m.box(0.43, 0.03, 0.43, { y: SEAT - 0.015, z: 0.0, color: WD, color2: 0xdcb070, grad: 0.15 });
  m.cyl(0.015, 0.015, 0.43, 8, { y: SEAT - 0.015, z: 0.215, rz: PI / 2, color: WD, grad: 0.1 });
  for (let i = 0; i < 4; i++) m.box(0.003, 0.002, 0.4, { x: -0.15 + i * 0.1, y: SEAT + 0.0005, z: 0.0, color: WD2, grad: 0 });          // the grain
  ring(m, SEAT - 0.055, -0.19, 0.19, -0.19, 0.18, 0.016, WD2);                                                                          // the rails under the seat
  for (const sx of [-1, 1]) { leg(m, sx * 0.19, 0.18, 0.019, 0, DK, 1.05, 1.06); m.rod([sx * 0.19, SEAT - 0.02, -0.2], [sx * 0.2, 0, -0.205], 0.019, { color: DK, grad: 0.35, seg: 6 }); }
  ring(m, 0.17, -0.2, 0.2, -0.2, 0.18, 0.011, DK);
  // the back: two posts that lean back, a curved top rail with a red heart, three slats and a lower rail
  for (const sx of [-1, 1]) m.rod([sx * 0.19, SEAT, -0.205], [sx * 0.19, 0.96, -0.245], 0.02, { color: DK, grad: 0.25, seg: 6 });
  m.box(0.4, 0.075, 0.03, { y: 0.9, z: -0.232, rx: -0.07, color: WD, color2: 0xdcb070, grad: 0.1 }); m.cyl(0.04, 0.04, 0.03, 10, { x: 0, y: 0.915, z: -0.236, rx: PI / 2 - 0.07, sx: 5, sz: 0.5, color: WD, grad: 0 });
  m.sphere(0.017, { x: -0.011, y: 0.905, z: -0.215, color: 0xc4302a }, 6, 4); m.sphere(0.017, { x: 0.011, y: 0.905, z: -0.215, color: 0xc4302a }, 6, 4); m.cone(0.027, 0.034, 4, { x: 0, y: 0.883, z: -0.215, rx: PI, ry: PI / 4, color: 0xc4302a });
  m.box(0.36, 0.035, 0.022, { y: 0.56, z: -0.222, rx: -0.07, color: WD2, grad: 0.1 });
  for (let i = 0; i < 4; i++) m.box(0.04, 0.3, 0.018, { x: -0.135 + i * 0.09, y: 0.72, z: -0.227, rx: -0.07, color: WD, color2: 0xdcb070, grad: 0.2 });
  return m.build();
}
function kitchen1(THREE, kit) {
  const m = new kit.Mesher(), BL = 0x6f9ab8, BL2 = 0x5a86a6, RAW = 0xc89a5a, RED = 0xa8282a;
  // red vinyl seat, stitched in diamonds, patched with grey duct tape on one corner
  m.add(puffBox(THREE, 0.42, 0.045, 0.42, 0.014, 5, 5), { y: SEAT - 0.0385, z: 0.0, color: RED, color2: 0xc43a38, grad: 0.2 });
  m.box(0.42, 0.035, 0.42, { y: SEAT - 0.065, color: BL, grad: 0.3 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.sphere(0.012, { x: sx * 0.09, y: SEAT - 0.003, z: sz * 0.09, color: shade(RED, 0.7), grad: 0 }, 5, 3);
  m.box(0.1, 0.002, 0.07, { x: 0.12, y: SEAT + 0.0, z: 0.15, ry: 0.5, color: 0x9a9c9e, grad: 0 });
  for (const sx of [-1, 1]) {
    for (const [z, zf] of [[0.18, 1.06], [-0.2, 1.03]]) {
      m.rod([sx * 0.185, SEAT - 0.06, z], [sx * 0.2, 0.012, z * zf], 0.022, { color: BL2, grad: 0.35, seg: 7 });
      m.sphere(0.026, { x: sx * 0.189, y: 0.3, z: z * 1.01, sy: 0.7, color: BL, grad: 0.1 }, 7, 4);
      m.box(0.014, 0.03, 0.014, { x: sx * 0.2, y: 0.02, z: z * zf, color: RAW, grad: 0 });   // paint worn off the feet
    }
  }
  ring(m, 0.14, -0.2, 0.2, -0.2, 0.18, 0.012, BL2); ring(m, 0.26, -0.195, 0.195, -0.2, 0.18, 0.01, BL2);
  for (const sx of [-1, 1]) { m.rod([sx * 0.185, SEAT - 0.05, -0.2], [sx * 0.185, 0.94, -0.25], 0.02, { color: BL, grad: 0.3, seg: 6 }); m.sphere(0.024, { x: sx * 0.185, y: 0.955, z: -0.252, color: BL2 }, 6, 4); }
  // a ladder back: four rungs, the top one wide and curved; chips of raw wood showing on the edges
  for (let i = 0; i < 4; i++) { const y = 0.58 + i * 0.1; m.box(0.37 + (i === 3 ? 0.03 : 0), i === 3 ? 0.07 : 0.045, 0.022, { y: y + (i === 3 ? 0.02 : 0), z: -0.222 - i * 0.01, rx: -0.07, color: i % 2 ? BL : BL2, color2: shade(BL, 1.2), grad: 0.15 }); }
  for (const [x, y] of [[-0.12, 0.88], [0.15, 0.89], [-0.17, 0.58], [0.06, 0.68]]) m.box(0.03, 0.012, 0.024, { x, y, z: -0.24, rx: -0.07, color: RAW, grad: 0 });
  return m.build();
}
function kitchen2(THREE, kit) {
  const m = new kit.Mesher(), CH = 0xc8ccd0, MU = 0xd88a2a, MU2 = 0xe8a040;
  m.add(puffBox(THREE, 0.42, 0.04, 0.42, 0.016, 5, 5), { y: SEAT - 0.036, z: 0.0, color: MU, color2: MU2, grad: 0.2 });
  m.box(0.4, 0.012, 0.4, { y: SEAT - 0.062, color: 0x2a2a2a, grad: 0 });
  m.cyl(0.02, 0.02, 0.42, 8, { y: SEAT - 0.03, z: 0.21, rz: PI / 2, color: MU2, grad: 0.1 });
  const R = 0.011;
  // tube frame: front legs, and the rear legs that run up as the back's two uprights, joined by a hoop at the top
  for (const sx of [-1, 1]) {
    m.rod([sx * 0.19, SEAT - 0.055, 0.17], [sx * 0.21, 0.0, 0.2], R, { color: CH, color2: 0xffffff, grad: 0.1, seg: 6 });
    m.rod([sx * 0.19, SEAT - 0.055, -0.2], [sx * 0.21, 0.0, -0.215], R, { color: CH, grad: 0.1, seg: 6 });
    m.rod([sx * 0.19, SEAT - 0.055, -0.2], [sx * 0.19, 0.55, -0.225], R, { color: CH, color2: 0xffffff, grad: 0.1, seg: 6 });
    m.rod([sx * 0.19, 0.55, -0.225], [sx * 0.19, 0.91, -0.24], R, { color: CH, color2: 0xffffff, grad: 0.1, seg: 6 });
    m.rod([sx * 0.19, SEAT - 0.055, -0.2], [sx * 0.19, SEAT - 0.055, 0.17], R, { color: CH, grad: 0.1, seg: 6 });
    m.rod([sx * 0.21, 0.2, 0.2 - 0.0], [sx * 0.21, 0.2, -0.21], R * 0.9, { color: CH, grad: 0.1, seg: 6 });
    for (const z of [0.2, -0.215]) m.cyl(0.016, 0.014, 0.02, 7, { x: sx * 0.21, y: 0.01, z, color: 0x1a1a1a, grad: 0 });
  }
  m.rod([-0.19, 0.91, -0.24], [0.19, 0.91, -0.24], R, { color: CH, color2: 0xffffff, grad: 0, seg: 6 }); m.rod([-0.21, 0.2, 0.2], [0.21, 0.2, 0.2], R * 0.9, { color: CH, grad: 0.1, seg: 6 });
  // the shell: a mustard plastic back panel with two slots, riveted to the uprights
  m.add(puffBox(THREE, 0.36, 0.015, 0.2, 0.01, 5, 3), { y: 0.7, z: -0.226, rx: PI / 2 - 0.07, color: MU, color2: MU2, grad: 0.15 });
  for (const sx of [-1, 1]) m.box(0.1, 0.025, 0.006, { x: sx * 0.08, y: 0.71, z: -0.218, rx: -0.07, color: 0x6a4410, grad: 0 });
  for (const sx of [-1, 1]) for (const y of [0.63, 0.77]) m.cyl(0.006, 0.006, 0.006, 6, { x: sx * 0.185, y, z: -0.214, rx: PI / 2, color: 0xe0e0e0, grad: 0 });
  return m.build();
}
function stool(THREE, kit) {
  const m = new kit.Mesher(), CR = 0xe6dac0, WOODR = 0xb08040;
  m.box(0.36, 0.035, 0.36, { y: SEAT - 0.0425 - 0.0, color: CR, grad: 0.15 });
  m.box(0.34, 0.04, 0.34, { y: SEAT - 0.085, color: shade(CR, 0.9), grad: 0.3 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    m.rod([sx * 0.155, SEAT - 0.08, sz * 0.155], [sx * 0.185, 0.012, sz * 0.185], 0.021, { color: CR, grad: 0.35, seg: 6 });
    m.box(0.032, 0.03, 0.032, { x: sx * 0.185, y: 0.02, z: sz * 0.185, color: WOODR, grad: 0 });  // the paint is worn off the feet
  }
  ring(m, 0.2, -0.17, 0.17, -0.17, 0.17, 0.012, shade(CR, 0.92));
  m.box(0.05, 0.12, 0.012, { x: 0.12, y: 0.35, z: 0.178, color: WOODR, grad: 0 });                    // a chip off the apron
  // the crocheted pad tied on: a round orange cushion with a cream centre and two bows trailing over the front
  m.cyl(0.18, 0.18, 0.026, 14, { y: SEAT - 0.013, color: 0xd8742a, color2: 0xe88a3a, grad: 0.15 });
  m.cyl(0.11, 0.11, 0.004, 12, { y: SEAT + 0.0, color: 0xf2e6c8, grad: 0 }); m.cyl(0.05, 0.05, 0.004, 10, { y: SEAT + 0.002, color: 0xc43a2a, grad: 0 });
  for (const sx of [-1, 1]) { m.rod([sx * 0.04, SEAT - 0.01, 0.16], [sx * 0.07, SEAT - 0.07, 0.19], 0.005, { color: 0xc43a2a, seg: 3 }); m.sphere(0.012, { x: sx * 0.07, y: SEAT - 0.07, z: 0.19, color: 0xc43a2a }, 5, 3); m.sphere(0.012, { x: sx * 0.015, y: SEAT - 0.005, z: 0.165, color: 0xc43a2a }, 5, 3); }
  return m.build();
}
function armchair(THREE, kit) {
  const m = new kit.Mesher(), BG = 0xd6c29a, BG2 = 0xe6d4b0, SEAM = 0x8a7448, WD = 0x6a3d22, LACE = 0xf6f0e2;
  // base frame and four wooden legs
  m.box(0.5, 0.07, 0.44, { y: 0.305, z: 0.0, color: WD, color2: shade(WD, 1.1), grad: 0.3 });
  for (const [x, z, a] of [[-0.215, 0.2, 1], [0.215, 0.2, 1], [-0.215, -0.19, 0], [0.215, -0.19, 0]]) m.rod([x, 0.28, z], [x * 1.07, 0.012, z * 1.1], 0.024, { color: WD, grad: 0.4, seg: 6 }), void a;
  // the seat cushion, tufted: puffed, four buttons, a seam across
  m.add(puffBox(THREE, 0.46, 0.12, 0.43, 0.035, 6, 5), { y: 0.355, z: 0.02, color: BG, color2: BG2, grad: 0.15 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.sphere(0.012, { x: sx * 0.11, y: 0.446, z: 0.02 + sz * 0.1, color: SEAM, grad: 0 }, 5, 3);
  m.box(0.46, 0.003, 0.006, { y: 0.449, z: 0.02, color: SEAM, grad: 0 });
  m.box(0.46, 0.08, 0.02, { y: 0.38, z: 0.245, color: shade(BG, 0.92), grad: 0.1 });
  // the back: a tall thick puffed slab, front face at z = -0.215, tufted in a diamond grid
  m.add(puffBox(THREE, 0.46, 0.09, 0.52, 0.025, 6, 6), { y: 0.71, z: -0.285, rx: PI / 2, color: BG, color2: BG2, grad: 0.15 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3 - (r % 2); c++) { const x = (c - (2 - (r % 2)) / 2) * 0.13 + 0.0, y = 0.55 + r * 0.115; m.sphere(0.013, { x, y, z: -0.222 + 0.02 * (1 - Math.abs(x) * 2) * 0 , color: SEAM, grad: 0 }, 5, 3); }
  for (let i = 0; i < 4; i++) { m.box(0.46, 0.004, 0.006, { y: 0.55 + i * 0.115 + 0.057, z: -0.222, color: SEAM, grad: 0 }); }
  // arms: an upholstered cheek, then a wooden arm board on a front post, rounded at the front
  for (const sx of [-1, 1]) {
    const x = sx * 0.263;
    m.add(puffBox(THREE, 0.05, 0.27, 0.44, 0.012, 2, 5), { x, y: 0.5, z: 0.0, rz: 0, color: BG, color2: BG2, grad: 0.1 });
    m.box(0.07, 0.03, 0.46, { x, y: 0.655, z: 0.0, color: WD, color2: shade(WD, 1.2), grad: 0.15 }); m.cyl(0.035, 0.035, 0.03, 8, { x, y: 0.655, z: 0.23, color: WD, grad: 0.15 });
    m.box(0.04, 0.26, 0.04, { x, y: 0.51, z: 0.21, color: WD, grad: 0.3 });
    m.box(0.05, 0.002, 0.14, { x, y: 0.672, z: 0.0, ry: 0.1, color: LACE, grad: 0 });   // a crocheted runner on each arm
  }
  m.cyl(0.05, 0.05, 0.46, 8, { y: 0.985, z: -0.285, rz: PI / 2, color: BG2, grad: 0.1 });   // the rolled top of the back
  m.box(0.17, 0.17, 0.003, { x: 0, y: 0.86, z: -0.208, rz: PI / 4, color: LACE, grad: 0 });   // and a doily on the back, a diamond
  return m.build();
}
function garden(THREE, kit) {
  const m = new kit.Mesher(), W = 0xf0eee6, W2 = 0xdad8cc, SH = 0xbebcb0;
  m.add(puffBox(THREE, 0.44, 0.032, 0.44, 0.012, 4, 5), { y: SEAT - 0.028, z: 0.0, color: W, color2: 0xffffff, grad: 0.15 });
  for (let i = -3; i <= 3; i++) m.box(0.02, 0.004, 0.26, { x: i * 0.055, y: SEAT + 0.001, z: 0.04, color: SH, grad: 0 });
  m.cyl(0.02, 0.02, 0.44, 10, { y: SEAT - 0.022, z: 0.22, rz: PI / 2, color: W, grad: 0.1 });
  m.box(0.4, 0.045, 0.4, { y: SEAT - 0.06, color: W2, grad: 0.35 });
  for (const sx of [-1, 1]) for (const [z, zf, x] of [[0.17, 1.1, 0.185], [-0.19, 1.04, 0.19]]) {
    m.rod([sx * x, SEAT - 0.06, z], [sx * x * 1.12, 0.012, z * zf], 0.026, { color: W, grad: 0.4, seg: 7 });
    m.cyl(0.03, 0.028, 0.016, 7, { x: sx * x * 1.12, y: 0.008, z: z * zf, color: 0x6a6a68, grad: 0 });
  }
  ring(m, 0.17, -0.21, 0.21, -0.2, 0.18, 0.013, W2);
  // the fan back: nine slats radiating from a point under the seat's rear, rolled edges, a rolled top rail; leans back a touch
  const px = 0, py = 0.38, pz = -0.2;
  for (let k = 0; k < 9; k++) {
    const a = (k - 4) * 0.12, c = Math.cos(a), s = Math.sin(a), r0 = 0.1, r1 = 0.52 + (Math.abs(k - 4) === 4 ? 0 : 0);
    const z0 = pz - 0.017, lean = (r) => -0.05 * r;
    const p0 = [px + s * r0, py + c * r0, z0 + lean(r0)], p1 = [px + s * r1, py + c * r1, z0 + lean(r1)];
    m.rod(p0, p1, k === 0 || k === 8 ? 0.016 : 0.0125, { color: W, color2: 0xffffff, grad: 0.1, seg: 5 });
  }
  m.add(new THREE.CircleGeometry(0.3, 12, PI / 2 - 0.46, 0.92), { x: px, y: py + 0.0, z: pz - 0.012, color: W2, color2: W, grad: 0.1 });   // the solid part of the fan, down at the hub
  m.box(0.34, 0.05, 0.03, { y: SEAT + 0.04, z: -0.215, color: W, grad: 0.2 });
  const arc = []; for (let k = 0; k <= 12; k++) { const a = (k / 12 - 0.5) * 0.96, r = 0.52; arc.push([Math.sin(a) * r, py + Math.cos(a) * r, pz - 0.017 - 0.05 * r]); }
  for (let i = 0; i < 12; i++) m.rod(arc[i], arc[i + 1], 0.019, { color: 0xf8f6ee, grad: 0, seg: 6 });
  const arc2 = []; for (let k = 0; k <= 12; k++) { const a = (k / 12 - 0.5) * 0.96, r = 0.3; arc2.push([Math.sin(a) * r, py + Math.cos(a) * r, pz - 0.017 - 0.05 * r]); }
  for (let i = 0; i < 12; i++) m.rod(arc2[i], arc2[i + 1], 0.012, { color: W2, grad: 0.1, seg: 5 });
  for (const sx of [-1, 1]) m.rod([sx * 0.2, SEAT - 0.03, -0.2], [sx * 0.222, 0.62, -0.235], 0.022, { color: W, grad: 0.15, seg: 6 });
  // arms: a board on each side from the back post to a front post, 0.055 wide: the chair is 0.585 across
  for (const sx of [-1, 1]) {
    const x = sx * 0.265;
    m.box(0.055, 0.026, 0.42, { x, y: 0.645, z: 0.03, color: W, color2: 0xffffff, grad: 0.1 }); m.cyl(0.0275, 0.0275, 0.026, 8, { x, y: 0.645, z: 0.24, color: W, grad: 0.1 });
    m.rod([x, SEAT - 0.02, 0.2], [x, 0.635, 0.2], 0.02, { color: W, grad: 0.2, seg: 6 }); m.rod([x, SEAT - 0.02, -0.175], [x, 0.635, -0.175], 0.02, { color: W, grad: 0.2, seg: 6 });
    m.box(0.03, 0.17, 0.02, { x, y: 0.5, z: 0.02, color: W2, grad: 0.2 });
  }
  // marks: two cigarette burns on the seat and a hairline crack at the corner
  m.cyl(0.007, 0.007, 0.002, 6, { x: 0.1, y: SEAT + 0.003, z: 0.12, color: 0x3a2a20, grad: 0 }); m.cyl(0.005, 0.005, 0.002, 6, { x: -0.13, y: SEAT + 0.003, z: 0.02, color: 0x3a2a20, grad: 0 }); m.box(0.002, 0.002, 0.07, { x: -0.19, y: SEAT + 0.002, z: -0.15, ry: 0.4, color: 0x8a8a80, grad: 0 });
  return m.build();
}

export const kitchen = (THREE, kit, opts = {}) => [kitchen0, kitchen1, kitchen2][((opts.variant | 0) % 3 + 3) % 3](THREE, kit);
export { stool, armchair, garden };

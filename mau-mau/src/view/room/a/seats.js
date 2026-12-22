// ROOM VERSION A, the four seat slots. Each returns ONE BufferGeometry (Mesher, vertex colours, no textures) in the seat frame of today's
// gardenChair(): +z toward the table, the seat's top at y = 0.45, the backrest's front face at about z = -0.215 (CHAIR_BACK_Z), at most 0.6 m wide.
// Kitchen chairs and the garden chair keep their back feet near z = -0.2 (the game rocks them on those).
//   kitchen 0 / 1 / 2: three wooden chairs from the concept (ladder back; spindle back with a green seat; splat back with a red seat)
//   stool: the plain wooden stool, no back          armchair: the beige tufted armchair with wooden arms
//   garden: the white plastic monobloc armchair with a fanned slatted back
import { roundBox, PI } from './util.js';
import { kitchenChair, stoolSeat } from '../seats.js';

const Y = 0.45;                                   // the seat's top

// (the looks round, 22 Dec: his picks, the three kitchen chairs and the stool, are modelled in room/seats.js)
export const buildKitchen = (THREE, kit, opts = {}) => kitchenChair((((opts.variant | 0) % 3) + 3) % 3);
export const buildStool = () => stoolSeat();

export function buildArmchair(THREE, kit) {
  const m = new kit.Mesher(), WOOD = 0xa9763f, WOOD2 = 0xbd8a53, B = 0xcdb68e, B2 = 0xdfcba5, BD = 0xa08657;
  // the wooden frame: four tapering legs (the back ones slope), a seat rail all round, and the arm boards on two posts each
  for (const sx of [-1, 1]) {
    m.rod([sx * 0.235, 0.0, 0.2], [sx * 0.225, 0.3, 0.19], 0.02, { color: WOOD, grad: 0.3, seg: 7 });
    m.rod([sx * 0.235, 0.0, -0.22], [sx * 0.225, 0.3, -0.21], 0.02, { color: WOOD, grad: 0.3, seg: 7 });
    m.box(0.045, 0.05, 0.47, { x: sx * 0.228, y: 0.325, z: 0.0, color: WOOD, grad: 0.15 });                       // the seat rail
    m.rod([sx * 0.255, 0.3, 0.2], [sx * 0.255, 0.62, 0.2], 0.0185, { color: WOOD, grad: 0.1, seg: 7 });              // the arm's front post
    m.rod([sx * 0.255, 0.3, -0.21], [sx * 0.255, 0.62, -0.21], 0.0185, { color: WOOD, grad: 0.1, seg: 7 });           // and back post
    m.box(0.075, 0.032, 0.5, { x: sx * 0.255, y: 0.63, z: -0.0, color: WOOD2, color2: 0xe0ad74, grad: 0.1 });          // the arm board
    m.add(roundBox(THREE, 0.05, 0.26, 0.4, 0.02, 2), { x: sx * 0.255, y: 0.46, z: 0.0, color: B, color2: B2, grad: 0.25 });   // the padded arm panel under it
  }
  m.box(0.4, 0.05, 0.02, { y: 0.325, z: 0.225, color: WOOD, grad: 0.1 }); m.box(0.4, 0.05, 0.02, { y: 0.325, z: -0.225, color: WOOD, grad: 0.1 });
  // the seat cushion (top at y 0.45) with the tufting buttons and creases
  m.add(roundBox(THREE, 0.42, 0.115, 0.45, 0.04, 3), { y: Y - 0.0575, z: 0.01, color: B, color2: B2, grad: 0.25 });
  for (const gx of [-0.07, 0.07]) m.box(0.006, 0.004, 0.36, { x: gx, y: Y - 0.003, z: 0.0, color: BD, grad: 0 });
  m.box(0.36, 0.004, 0.006, { y: Y - 0.003, z: 0.0, color: BD, grad: 0 });
  for (const gx of [-0.14, 0, 0.14]) for (const gz of [-0.09, 0.09]) m.sphere(0.01, { x: gx, y: Y - 0.004, z: gz, color: BD, grad: 0 }, 5, 4);
  // the back: one deep cushion leaning back, its front face at z = -0.215, with a 3 x 3 button grid
  const bt = 0.11, byc = 0.7, bh = 0.5, tilt = 0.1;
  m.add(roundBox(THREE, 0.44, bh, bt, 0.045, 3), { y: byc, z: -0.215 - bt / 2 + 0.0, rx: -tilt, color: B, color2: B2, grad: 0.25 });
  const fz = (y) => -0.215 - (y - 0.45) * Math.tan(tilt) * 1.0 + 0.003;
  for (const gx of [-0.1, 0.1]) m.box(0.006, bh - 0.08, 0.004, { x: gx, y: byc, z: fz(byc) + 0.003, rx: -tilt, color: BD, grad: 0 });
  for (const gy of [0.62, 0.78]) m.box(0.38, 0.006, 0.004, { y: gy, z: fz(gy) + 0.003, color: BD, grad: 0 });
  for (const gx of [-0.1, 0.1]) for (const gy of [0.62, 0.78]) m.sphere(0.0105, { x: gx, y: gy, z: fz(gy) + 0.005, color: 0x8d7650, grad: 0 }, 5, 4);
  for (const sx of [-1, 1]) m.rod([sx * 0.23, 0.3, -0.25], [sx * 0.23, 0.95, -0.315], 0.016, { color: WOOD, grad: 0.1, seg: 6 });         // the back's wooden uprights
  return m.build();
}

export function buildGarden(THREE, kit) {
  const m = new kit.Mesher(), W = 0xf2f0e8, W2 = 0xdad8cc, SH = 0xbdbbb0, y = Y;
  // the monobloc armchair: a moulded seat with a rolled lip and slots, splayed legs with ribs, two arms, a fan of slats in the back
  m.add(roundBox(THREE, 0.47, 0.034, 0.44, 0.014, 2), { y: y - 0.017, z: 0.005, color: W, color2: 0xffffff, grad: 0.18 });
  for (let i = -3; i <= 3; i++) m.box(0.022, 0.004, 0.26, { x: i * 0.055, y: y + 0.0005, z: 0.02, color: SH, grad: 0 });
  m.box(0.43, 0.03, 0.4, { y: y - 0.048, z: 0.0, color: W2, grad: 0.35 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const a = [sx * 0.19, y - 0.05, sz * 0.18], b = [sx * 0.225, 0, sz * 0.205 + (sz < 0 ? -0.015 : 0)];
    m.rod(a, b, 0.026, { color: W, grad: 0.4, seg: 7 }); m.cyl(0.03, 0.028, 0.014, 7, { x: b[0], y: 0.007, z: b[2], color: 0x6a6a68, grad: 0 });
  }
  m.rod([-0.21, 0.17, 0.19], [0.21, 0.17, 0.19], 0.014, { color: W2, grad: 0.3, seg: 5 }); m.rod([-0.22, 0.17, -0.2], [0.22, 0.17, -0.2], 0.014, { color: W2, grad: 0.3, seg: 5 });
  // the arms: a flat rolled board each, running from the back post to the front, on a curved support
  for (const sx of [-1, 1]) {
    m.rod([sx * 0.255, y + 0.2, -0.205], [sx * 0.255, y + 0.2, 0.2], 0.026, { color: W, color2: 0xffffff, grad: 0.1, seg: 7 });
    m.rod([sx * 0.255, y + 0.2, 0.2], [sx * 0.235, y - 0.03, 0.195], 0.02, { color: W, grad: 0.1, seg: 6 });
    m.rod([sx * 0.255, y + 0.2, -0.205], [sx * 0.235, y - 0.02, -0.2], 0.02, { color: W, grad: 0.1, seg: 6 });
  }
  // the back: a fan of 9 slats from the seat's back edge up to a curved top rail, wider at the top
  const nS = 8;
  for (let i = 0; i < nS; i++) {
    const t = (i - (nS - 1) / 2) / ((nS - 1) / 2), xb = t * 0.19, xt = t * 0.255, ang = Math.atan2(xt - xb, 0.46);
    const yb = y + 0.02, yt = y + 0.485, zb = -0.205, zt = -0.245 - 0.02 * (1 - t * t) * 0 - 0.03;
    m.add(new THREE.BoxGeometry(0.036, 0.465, 0.012), { x: (xb + xt) / 2, y: (yb + yt) / 2, z: (zb + zt) / 2 - 0.001 * 0 - 0.005, rz: -ang, rx: -0.085, color: W, color2: 0xffffff, grad: 0.1 });
  }
  for (const sx of [-1, 1]) m.rod([sx * 0.2, y + 0.0, -0.205], [sx * 0.262, y + 0.485, -0.247], 0.022, { color: W, grad: 0.1, seg: 7 });
  const arc = 14;
  for (let k = 0; k < arc; k++) {
    const a0 = k / arc * 2 - 1, a1 = (k + 1) / arc * 2 - 1;
    const p0 = [a0 * 0.262, y + 0.485 + (1 - a0 * a0) * 0.035, -0.247 - (1 - a0 * a0) * 0.01], p1 = [a1 * 0.262, y + 0.485 + (1 - a1 * a1) * 0.035, -0.247 - (1 - a1 * a1) * 0.01];
    m.rod(p0, p1, 0.0215, { color: 0xf7f5ee, grad: 0, seg: 6 });
  }
  m.rod([-0.19, y + 0.17, -0.236], [0.19, y + 0.17, -0.236], 0.013, { color: W2, grad: 0.2, seg: 5 });           // a rib across behind the slats
  return m.build();
}

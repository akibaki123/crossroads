// B / seats: kitchen (3 variants), stool, armchair, garden. Each returns ONE BufferGeometry made with Mesher (vertex colours only),
// in today's gardenChair() frame: +z toward the table, the seat's top at y = 0.45, the backrest's front face at z = -0.215, back feet
// near z = -0.2 for the chairs the game rocks. At most 0.6 m wide, arms included.
//   kitchen 0: a chunky beech ladder-back, four fat slats and a scalloped top rail
//   kitchen 1: a green painted spindle-back with a red button cushion
//   kitchen 2: a chrome-tube chair with red vinyl seat and back (the 1975 kitchen)
//   stool: a mustard-painted round stool with a doily
//   armchair: the overstuffed cream tufted armchair with wooden arms
//   garden: a monobloc white plastic chair, fan back and big arms
import { PI, TAU, mix } from './util.js';

const SY = 0.45, BZ = -0.215;

function legs(m, pts, top, col, r = 0.022, spread = 0.1, o = {}) {
  for (const [x, z] of pts) m.rod([x, top, z], [x * (1 + spread), 0.0, z + Math.sign(z) * (o.zs ?? 0.015)], r, { color: col, color2: mix(col, 0xffffff, 0.15), grad: 0.4, seg: o.seg || 6 });
}

export function buildKitchen(THREE, kit, opts = {}) {
  const v = (opts.variant | 0) % 3, m = new kit.Mesher();
  if (v === 0) {
    const BE = 0xd9a05a, BEH = 0xf0c078, DK = 0xa8683a;
    m.box(0.43, 0.045, 0.42, { y: SY - 0.0225, z: 0.0, color: BE, color2: BEH, grad: 0.2 });                // the plank seat
    m.box(0.43, 0.014, 0.012, { y: SY - 0.005, z: 0.215, color: DK, grad: 0 });
    legs(m, [[-0.18, 0.17], [0.18, 0.17]], SY - 0.04, DK, 0.027, 0.08);                                         // the front legs
    legs(m, [[-0.18, -0.19], [0.18, -0.19]], SY - 0.04, DK, 0.027, 0.06, { zs: -0.015 });                       // the back feet, near z = -0.2
    for (const [a, b, y] of [[[-0.19, 0.17], [0.19, 0.17], 0.16], [[-0.19, -0.19], [0.19, -0.19], 0.14], [[-0.2, 0.17], [-0.2, -0.19], 0.2], [[0.2, 0.17], [0.2, -0.19], 0.2]]) m.rod([a[0], y, a[1]], [b[0], y, b[1]], 0.014, { color: DK, seg: 5, grad: 0.2 });
    for (const sx of [-1, 1]) m.rod([sx * 0.195, SY - 0.03, -0.2], [sx * 0.2, SY + 0.5, -0.255], 0.024, { color: DK, color2: BE, grad: 0.15, seg: 6 });  // the posts, leaning back
    for (let i = 0; i < 4; i++) { const y = SY + 0.14 + i * 0.1, z = -0.222 - (y - SY) * 0.09; m.box(0.37, 0.065, 0.022, { y, z, rx: -0.1, color: BE, color2: BEH, grad: 0.2 }); }
    m.box(0.45, 0.07, 0.034, { y: SY + 0.52, z: -0.262, rx: -0.1, color: DK, color2: BE, grad: 0.15 });
    for (const sx of [-1, 1]) m.sphere(0.04, { x: sx * 0.21, y: SY + 0.53, z: -0.262, color: DK, color2: BE, grad: 0.1 }, 7, 5);          // the knobs on the top rail
  } else if (v === 1) {
    const GR = 0x3f9a58, GRH = 0x62bd78, RED = 0xc42030;
    m.box(0.4, 0.04, 0.4, { y: SY - 0.1, z: 0.0, color: GR, color2: GRH, grad: 0.2 });                          // the seat frame
    m.box(0.41, 0.075, 0.41, { y: SY - 0.0375, z: 0.0, color: RED, color2: 0xe84a5a, grad: 0.25 });             // the fat cushion, top at 0.45
    for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) m.sphere(0.014, { x, y: SY + 0.001, z, color: 0xf6e8c0, grad: 0 }, 5, 4);
    legs(m, [[-0.17, 0.17], [0.17, 0.17]], SY - 0.1, GR, 0.026, 0.08);
    legs(m, [[-0.17, -0.19], [0.17, -0.19]], SY - 0.1, GR, 0.026, 0.06, { zs: -0.012 });
    for (const [a, b, y] of [[[-0.18, 0.17], [0.18, 0.17], 0.15], [[-0.18, -0.19], [0.18, -0.19], 0.15], [[-0.19, 0.17], [-0.19, -0.19], 0.15], [[0.19, 0.17], [0.19, -0.19], 0.15]]) m.rod([a[0], y, a[1]], [b[0], y, b[1]], 0.013, { color: 0xf0d870, seg: 5, grad: 0.2 });
    for (const sx of [-1, 1]) m.rod([sx * 0.19, SY - 0.06, -0.2], [sx * 0.19, SY + 0.5, -0.255], 0.024, { color: GR, color2: GRH, grad: 0.15, seg: 6 });
    m.box(0.43, 0.08, 0.034, { y: SY + 0.5, z: -0.255, rx: -0.1, color: 0xf0d870, color2: 0xfff0a0, grad: 0.2 });             // the yellow top rail
    for (let i = 0; i < 5; i++) { const x = -0.12 + i * 0.06; m.rod([x, SY + 0.06, -0.224], [x, SY + 0.47, -0.25], 0.0125, { color: GRH, seg: 5, grad: 0.1 }); }
    m.box(0.4, 0.05, 0.02, { y: SY + 0.07, z: -0.222, rx: -0.1, color: GR, grad: 0.2 });
    m.sphere(0.034, { y: SY + 0.5, z: -0.272, sx: 1.0, sy: 1.1, sz: 0.5, color: RED, grad: 0 }, 6, 5);               // a heart-ish button on the rail
  } else {
    const CR = 0xe8eaf0, RD = 0xd0202c;
    // the frame: a tube bent into front legs + seat rails, and back legs + back uprights, with chrome shine
    const T = (a, b, r = 0.0125) => m.rod(a, b, r, { color: CR, color2: 0xffffff, grad: 0.1, seg: 6 });
    for (const sx of [-1, 1]) {
      T([sx * 0.19, 0.0, 0.19], [sx * 0.19, SY - 0.05, 0.19]); T([sx * 0.19, SY - 0.05, 0.19], [sx * 0.19, SY - 0.05, -0.18]);
      T([sx * 0.19, 0.0, -0.2], [sx * 0.19, SY - 0.05, -0.2]); T([sx * 0.19, SY - 0.05, -0.2], [sx * 0.19, SY + 0.48, -0.256]);
      m.sphere(0.017, { x: sx * 0.19, y: 0.008, z: 0.19, color: 0x2a2a2a, grad: 0 }, 6, 4); m.sphere(0.017, { x: sx * 0.19, y: 0.008, z: -0.2, color: 0x2a2a2a, grad: 0 }, 6, 4);
    }
    T([-0.19, SY - 0.05, 0.19], [0.19, SY - 0.05, 0.19]); T([-0.19, 0.2, 0.19], [0.19, 0.2, 0.19]); T([-0.19, 0.2, -0.2], [0.19, 0.2, -0.2]);
    m.box(0.42, 0.06, 0.41, { y: SY - 0.03, z: 0.0, color: RD, color2: 0xf04a50, grad: 0.3 });                   // the vinyl seat
    m.box(0.43, 0.012, 0.42, { y: SY - 0.064, z: 0.0, color: CR, grad: 0 });
    m.box(0.38, 0.2, 0.05, { y: SY + 0.3, z: -0.243, rx: -0.1, color: RD, color2: 0xf04a50, grad: 0.3 });        // the back pad
    m.box(0.4, 0.014, 0.035, { y: SY + 0.4, z: -0.252, rx: -0.1, color: CR, grad: 0 }); m.box(0.4, 0.014, 0.035, { y: SY + 0.2, z: -0.234, rx: -0.1, color: CR, grad: 0 });
  }
  return m.build();
}

export function buildStool(THREE, kit) {
  const m = new kit.Mesher(), MU = 0xe8b030, MUH = 0xffd860, WD = 0xc88a4a;
  m.cyl(0.2, 0.2, 0.045, 14, { y: SY - 0.0225, color: MU, color2: MUH, grad: 0.2 });                              // the round seat, painted mustard
  m.cyl(0.195, 0.195, 0.015, 14, { y: SY - 0.0525, color: mix(MU, 0x000000, 0.2), grad: 0 });
  // the doily on top (a thin disc with scallops) and a worn patch
  m.cyl(0.17, 0.17, 0.004, 12, { y: SY + 0.002, color: 0xfaf0d8, grad: 0 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.cyl(0.05, 0.05, 0.004, 5, { x: Math.cos(a) * 0.17, z: Math.sin(a) * 0.17, y: SY + 0.002, color: 0xfaf0d8, grad: 0 }); }
  for (const a of [0.7, 2.3, 3.9, 5.5]) { const x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15; m.rod([x, SY - 0.05, z], [x * 1.5, 0, z * 1.5], 0.026, { color: WD, color2: 0xe8aa6a, grad: 0.4, seg: 6 }); m.sphere(0.02, { x: x * 1.5, y: 0.01, z: z * 1.5, color: 0x3a2a20, grad: 0 }, 5, 4); }
  m.torus(0.19, 0.012, { y: 0.17, rx: PI / 2, color: WD, grad: 0.2 }, 4, 14);                                       // the ring stretcher
  return m.build();
}

export function buildArmchair(THREE, kit) {
  const m = new kit.Mesher();
  const CRM = 0xe8d6a8, CRH = 0xfaf0d0, WD = 0x8a4a26, WDH = 0xb26a3a, TUFT = 0x8a6a42;
  // the wooden base frame and four fat tapered legs
  m.box(0.52, 0.07, 0.5, { y: 0.255, z: -0.01, color: WD, color2: WDH, grad: 0.25 });
  for (const [x, z] of [[-0.23, 0.2], [0.23, 0.2], [-0.23, -0.2], [0.23, -0.2]]) m.rod([x, 0.24, z], [x * 1.14, 0.0, z * 1.1], 0.03, { color: WD, color2: WDH, grad: 0.4, seg: 6 });
  // the arms: stuffed boxes with a rolled top and a wooden cap board on the front, outside edge at x = 0.29
  for (const sx of [-1, 1]) {
    const x = sx * 0.245;
    m.box(0.09, 0.27, 0.5, { x, y: 0.43, z: -0.02, color: CRM, color2: CRH, grad: 0.3 });
    m.cyl(0.05, 0.05, 0.5, 8, { x, y: 0.57, z: -0.02, rx: PI / 2, color: CRM, color2: CRH, grad: 0.2 });
    m.box(0.1, 0.03, 0.2, { x, y: 0.62, z: 0.1, color: WD, color2: WDH, grad: 0.15 });
    m.cyl(0.05, 0.05, 0.03, 8, { x, y: 0.62, z: 0.2, color: WD, color2: WDH, grad: 0.1 });
    m.box(0.06, 0.24, 0.03, { x, y: 0.42, z: 0.255, color: WD, color2: WDH, grad: 0.2 });
  }
  // the seat cushion, fat, top at 0.45, a rolled front
  m.box(0.4, 0.13, 0.43, { y: 0.385, z: 0.005, color: CRM, color2: CRH, grad: 0.25 });
  m.cyl(0.065, 0.065, 0.4, 8, { y: 0.385, z: 0.225, rz: PI / 2, color: CRM, color2: CRH, grad: 0.2 });
  // the back: a tall slab leaning back (its front face at z = -0.215 where it meets the seat), a rolled top, and the quilting: grooves and buttons
  const lean = 0.15;
  m.box(0.58, 0.6, 0.13, { y: 0.74, z: -0.3235, rx: -lean, color: CRM, color2: CRH, grad: 0.3 });
  m.cyl(0.07, 0.07, 0.58, 8, { y: 1.035, z: -0.345, rz: PI / 2, color: CRM, color2: CRH, grad: 0.2 });
  const fz = (y) => BZ - (y - 0.45) * lean;
  for (const x of [-0.14, 0, 0.14]) m.box(0.008, 0.42, 0.006, { x, y: 0.75, z: fz(0.75) + 0.001, rx: -lean, color: TUFT, grad: 0 });
  for (const y of [0.62, 0.78, 0.94]) m.box(0.52, 0.008, 0.006, { y, z: fz(y) + 0.001, color: TUFT, grad: 0 });
  for (const x of [-0.14, 0, 0.14]) for (const y of [0.62, 0.78, 0.94]) m.sphere(0.018, { x, y, z: fz(y) + 0.004, color: mix(CRM, 0x6a4a2a, 0.6), grad: 0 }, 5, 4);
  return m.build();
}

export function buildGarden(THREE, kit) {
  const m = new kit.Mesher(), W = 0xf2efe4, WH = 0xffffff, SH = 0xcfcbbb;
  m.box(0.46, 0.05, 0.43, { y: SY - 0.025, z: 0.0, color: W, color2: WH, grad: 0.2 });                              // the fat moulded seat
  m.cyl(0.026, 0.026, 0.46, 8, { y: SY - 0.02, z: 0.215, rz: PI / 2, color: W, color2: WH, grad: 0.1 });            // the rolled front lip
  for (let i = -2; i <= 2; i++) m.box(0.03, 0.004, 0.3, { x: i * 0.075, y: SY + 0.001, z: 0.0, color: SH, grad: 0 });
  m.box(0.4, 0.04, 0.38, { y: SY - 0.07, z: 0.0, color: SH, grad: 0.3 });
  // four legs, sloping out, with a cheerful fat foot each
  for (const [x, z, zz] of [[-0.18, 0.18, 0.015], [0.18, 0.18, 0.015], [-0.18, -0.19, -0.012], [0.18, -0.19, -0.012]]) { m.rod([x, SY - 0.06, z], [x * 1.18, 0.0, z + zz], 0.03, { color: W, color2: WH, grad: 0.4, seg: 6 }); m.cyl(0.036, 0.036, 0.018, 6, { x: x * 1.18, y: 0.009, z: z + zz, color: 0x6a6a64, grad: 0 }); }
  m.rod([-0.2, 0.17, 0.19], [0.2, 0.17, 0.19], 0.016, { color: SH, seg: 5, grad: 0.2 }); m.rod([-0.2, 0.17, -0.2], [0.2, 0.17, -0.2], 0.016, { color: SH, seg: 5, grad: 0.2 });
  // the arms: a post up from the seat's front corner, a thick bar back along the side to the fan, a fat round knob at the front
  for (const sx of [-1, 1]) {
    const x = sx * 0.245;
    m.rod([x, SY - 0.02, 0.14], [x, SY + 0.2, 0.14], 0.03, { color: W, seg: 6, grad: 0.1 });
    m.rod([x, SY + 0.2, 0.17], [x, SY + 0.2, -0.2], 0.03, { color: W, color2: WH, grad: 0.1, seg: 6 });
    m.sphere(0.036, { x, y: SY + 0.2, z: 0.17, color: WH, grad: 0.1 }, 7, 5);
    m.rod([x, SY + 0.2, -0.2], [x * 0.85, SY + 0.12, -0.23], 0.03, { color: W, seg: 6, grad: 0.1 });
  }
  // the fan: nine slats radiating from low behind the seat, a fat rolled rim on the arc, a hub plate
  const cy = SY + 0.05, cz = -0.2, n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.1, r0 = 0.05, r1 = 0.46 + 0.04 * Math.cos(a * 2);
    const p0 = [Math.sin(a) * r0, cy + Math.cos(a) * r0, cz - 0.034 - 0.0], p1 = [Math.sin(a) * r1, cy + Math.cos(a) * r1, cz - 0.04 - Math.abs(Math.sin(a)) * 0.01];
    m.rod(p0, p1, 0.0165, { color: W, color2: WH, grad: 0.1, seg: 5 });
  }
  const rim = 14;
  for (let k = 0; k < rim; k++) {
    const a0 = (k / rim - 0.5) * 1.1, a1 = ((k + 1) / rim - 0.5) * 1.1, rr = (a) => 0.46 + 0.04 * Math.cos(a * 2);
    m.rod([Math.sin(a0) * rr(a0), cy + Math.cos(a0) * rr(a0), cz - 0.04], [Math.sin(a1) * rr(a1), cy + Math.cos(a1) * rr(a1), cz - 0.04], 0.026, { color: WH, color2: W, grad: 0.0, seg: 5 });
  }
  m.box(0.2, 0.09, 0.03, { y: cy + 0.03, z: cz - 0.03, color: W, color2: WH, grad: 0.2 });
  m.box(0.46, 0.04, 0.028, { y: SY + 0.14, z: -0.215, color: W, grad: 0.1 });                                       // a front rail where the back meets the seat, so the face is at -0.215
  return m.build();
}

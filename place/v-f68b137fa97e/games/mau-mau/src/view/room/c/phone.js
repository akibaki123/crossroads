// C / phone (walls round): the hall's phone table, 0.5 x 0.4 x 0.95, origin the footprint centre on the floor, faces +z. A little teak table on four splayed
// legs with a drawer, a lower shelf with a leaning stack of old phone books and a magazine; on top a crocheted doily, a glossy red rotary phone
// (a dial with ten finger holes, a finger stop, a coiled handset cord, a cord to the wall) and a fat yellow phone book with a ribbon and a
// pencil on it. `handset` marks the receiver (its middle, for a later round that lifts it).
import { PI, shade, ext } from './util.js';
import { taperRod, bentRod, doilyMesh } from './wall-util.js';

const TEAK = 0x6a3f22, TEAK_L = 0x8a5a34, RED = 0xb82a22, RED_L = 0xd8483c;

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'phone_c';
  const m = new kit.Mesher();
  const TOP = 0.7, HX = 0.215, HZ = 0.167;
  // the table: top, apron, a drawer in front, four splayed legs, a lower shelf
  ext(m, -HX, TOP - 0.03, -HZ, HX, TOP, HZ, { color: TEAK, color2: TEAK_L, grad: 0.15 });
  ext(m, -HX - 0.004, TOP - 0.006, -HZ - 0.004, HX + 0.004, TOP + 0.002, HZ + 0.004, { color: 0x4a2a14, grad: 0 });
  ext(m, -HX + 0.03, TOP - 0.11, -HZ + 0.03, HX - 0.03, TOP - 0.03, HZ - 0.03, { color: shade(TEAK, 0.85), grad: 0.1 });
  ext(m, -0.15, TOP - 0.1, HZ - 0.036, 0.15, TOP - 0.04, HZ - 0.026, { color: TEAK_L, color2: shade(TEAK_L, 1.1), grad: 0.1 });   // the drawer's front
  m.cyl(0.011, 0.011, 0.012, 8, { x: 0, y: TOP - 0.07, z: HZ - 0.024, rx: PI / 2, color: 0xc9a24a, color2: 0xe6c66a, grad: 0.2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    taperRod(THREE, m, [sx * (HX + 0.02), 0.0, sz * (HZ + 0.02)], [sx * (HX - 0.03), TOP - 0.03, sz * (HZ - 0.03)], 0.011, 0.017, { color: TEAK, color2: TEAK_L, grad: 0.2, seg: 6 });
    m.cyl(0.0125, 0.012, 0.014, 6, { x: sx * (HX + 0.0195), y: 0.007, z: sz * (HZ + 0.0195), color: 0xc9a24a, grad: 0 });
  }
  ext(m, -HX + 0.0, 0.22, -HZ + 0.0, HX - 0.0, 0.234, HZ - 0.0, { color: TEAK, color2: TEAK_L, grad: 0.1 });
  // the lower shelf: three phone books leaning (yellow, grey, a thin brown), a magazine and a slipper-sized gap
  const bk = (x, w, h, d, c, rz, z = 0) => { ext(m, x - w / 2, 0.234, z - d / 2, x + w / 2, 0.234 + h, z + d / 2, { color: c, grad: 0.1 }); void rz; };
  bk(-0.11, 0.18, 0.05, 0.24, 0xd8b230, 0, -0.03); bk(-0.11, 0.17, 0.04, 0.23, 0x6a7a8a, 0, -0.03); m.box(0.17, 0.04, 0.23, { x: -0.11, y: 0.234 + 0.05 + 0.02, z: -0.03, color: 0x6a7a8a, grad: 0.1 });
  m.box(0.18, 0.012, 0.26, { x: 0.1, y: 0.24, z: 0.0, ry: 0.15, color: 0xe8e0c8, grad: 0 }); m.box(0.18, 0.0025, 0.26, { x: 0.1, y: 0.2465, z: 0.0, ry: 0.15, color: 0x3a8ab0, grad: 0 });   // a magazine with a blue cover
  // ---------------------------------------------------------------- on top
  // the fat phone book, flat at the right: cream pages, yellow covers, a darker label, a ribbon, a pencil on it
  const BX = 0.115, BZ = 0.0, BH = 0.065;
  ext(m, BX - 0.09, TOP, BZ - 0.12, BX + 0.09, TOP + 0.004, BZ + 0.12, { color: 0xd8b230, grad: 0 });
  ext(m, BX - 0.086, TOP + 0.004, BZ - 0.116, BX + 0.086, TOP + BH - 0.004, BZ + 0.116, { color: 0xf0e8cc, color2: 0xf8f2de, grad: 0.1 });
  for (let i = 0; i < 6; i++) m.box(0.172, 0.0015, 0.001, { x: BX, y: TOP + 0.012 + i * 0.009, z: BZ + 0.1165, color: 0xcdbf98, grad: 0 });
  ext(m, BX - 0.09, TOP + BH - 0.004, BZ - 0.12, BX + 0.09, TOP + BH, BZ + 0.12, { color: 0xd8b230, color2: 0xecc848, grad: 0.1 });
  ext(m, BX - 0.09, TOP, BZ - 0.12, BX - 0.083, TOP + BH, BZ + 0.12, { color: 0xb89420, grad: 0 });                                    // the spine
  ext(m, BX - 0.06, TOP + BH, BZ - 0.08, BX + 0.06, TOP + BH + 0.0012, BZ - 0.02, { color: 0x1a1a1e, grad: 0 });                       // a black label block
  ext(m, BX - 0.05, TOP + BH, BZ - 0.0, BX + 0.05, TOP + BH + 0.001, BZ + 0.012, { color: 0xb82a22, grad: 0 });
  m.rod([BX + 0.06, TOP + BH, BZ + 0.1], [BX + 0.1, TOP + BH - 0.01, BZ + 0.15], 0.0025, { color: 0xb82a22, seg: 3 }); m.box(0.007, 0.002, 0.04, { x: BX + 0.1, y: TOP + BH - 0.012, z: BZ + 0.15, color: 0xb82a22, grad: 0 });   // the ribbon
  m.rod([BX - 0.05, TOP + BH + 0.004, BZ + 0.06], [BX + 0.07, TOP + BH + 0.004, BZ - 0.06], 0.0045, { color: 0xe8b020, seg: 6 }); m.cone(0.0045, 0.012, 6, { x: BX + 0.076, y: TOP + BH + 0.004, z: BZ - 0.066, rz: -PI / 2 + 0.2, rx: 0, color: 0x3a2a1a, grad: 0 });   // the pencil
  // the phone, on the left: a red body (a wide flat dome on a box), a dial, a cradle with the handset on it
  const PXc = -0.075, PY = TOP + 0.003, PZ = 0.0;
  m.box(0.215, 0.026, 0.19, { x: PXc, y: PY + 0.013, z: PZ, color: RED, color2: RED_L, grad: 0.2 });
  m.sphere(0.11, { x: PXc, y: PY + 0.026, z: PZ + 0.0, sx: 0.97, sy: 0.26, sz: 0.85, color: RED, color2: RED_L, grad: 0.2 }, 14, 6);
  m.cyl(0.108, 0.112, 0.006, 14, { x: PXc, y: PY + 0.003, z: PZ, sz: 0.88, color: 0x2a2a2e, grad: 0 });
  // the dial on the front slope: a metal ring, ten holes, a white number disc, a finger stop
  const DX = PXc + 0.0, DY = PY + 0.06, DZ = PZ + 0.035, TL = 0.45;
  m.cyl(0.062, 0.062, 0.006, 20, { x: DX, y: DY, z: DZ, rx: TL, color: 0xc8c8d0, color2: 0xe8e8f0, grad: 0.1 });
  for (let i = 0; i < 10; i++) { const a = 0.6 + i * 0.5, r = 0.046; m.cyl(0.0085, 0.0085, 0.008, 8, { x: DX + Math.cos(a) * r, y: DY + 0.004 * Math.cos(TL) - r * Math.sin(a) * Math.sin(TL), z: DZ + 0.004 * Math.sin(TL) + r * Math.sin(a) * Math.cos(TL), rx: TL, color: 0x15151a, grad: 0 }); }
  m.cyl(0.026, 0.026, 0.008, 14, { x: DX, y: DY + 0.0045, z: DZ + 0.002, rx: TL, color: 0xf4f0e0, grad: 0 });
  m.box(0.016, 0.004, 0.014, { x: DX + 0.054, y: DY - 0.026, z: DZ + 0.05, rx: TL, color: 0x9a9aa2, grad: 0 });
  // the cradle: two small posts and the handset (a long arched capsule with a cap at each end), lying across the top
  const HY = PY + 0.098, HZ0 = PZ - 0.055;
  for (const sx of [-1, 1]) m.box(0.02, 0.03, 0.03, { x: PXc + sx * 0.075, y: PY + 0.065, z: HZ0, sy: 1.3, color: RED, color2: RED_L, grad: 0.2 });
  m.capsule(0.014, 0.17, { x: PXc, y: HY, z: HZ0, rz: PI / 2, color: RED, color2: RED_L, grad: 0.2 }, 3, 8);
  for (const sx of [-1, 1]) { m.cyl(0.03, 0.026, 0.03, 12, { x: PXc + sx * 0.093, y: HY - 0.012, z: HZ0, color: RED, color2: RED_L, grad: 0.15 }); m.cyl(0.027, 0.027, 0.004, 12, { x: PXc + sx * 0.093, y: HY - 0.029, z: HZ0, color: 0x15151a, grad: 0 }); }
  // the coiled cord from the handset's back to the base's right side, a plain cord to the wall
  for (let i = 0; i < 10; i++) m.torus(0.011, 0.0028, { x: PXc + 0.0 + i * 0.012 - 0.02, y: HY - 0.02 - i * 0.0035, z: HZ0 - 0.02 - i * 0.012, ry: 0.4, color: 0x15151a, grad: 0 }, 3, 8);
  bentRod(THREE, m, [[PXc - 0.108, PY + 0.02, PZ - 0.01], [PXc - 0.13, PY + 0.008, PZ - 0.08], [PXc - 0.13, PY + 0.003, PZ - 0.16], [-HX + 0.03, TOP - 0.02, -HZ - 0.0]], 0.0035, 0.0035, { color: 0x15151a, seg: 4, nojoint: true });
  m.rod([-HX + 0.03, TOP - 0.02, -HZ - 0.0], [-HX + 0.03, 0.18, -HZ - 0.03], 0.0035, { color: 0x15151a, seg: 4 });
  const body = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); body.name = 'phone_body'; g.add(body);
  const dl = doilyMesh(THREE, kit, 0.36, -0.03, TOP + 0.0035, 0.0, 0.8); dl.name = 'doily'; g.add(dl);
  const hs = new THREE.Object3D(); hs.name = 'handset'; hs.position.set(PXc, HY, HZ0); g.add(hs);
  return g;
}

// ROOM VERSION A, slot `phone`: the hall's telephone table: a little dark walnut table on four splayed legs with a lower shelf, a crocheted doily on its top, a mint-green rotary
// phone on the doily (a dial with ten finger holes, the handset on its cradle with a curly cord), and a fat yellow phone book on the lower shelf with a pencil on a string.
// 0.46 x 0.34 x 0.9. Origin: the footprint centre on the floor, front +z. Marker `handset` on the receiver (its middle) for a later round.
import { marker, PI, TAU } from './util.js';
import { tube, doilyTex } from './bits.js';

export function buildPhone(THREE, kit) {
  const g = new THREE.Group(); g.name = 'phone';
  const m = new kit.Mesher();
  const WAL = 0x4a2b1f, WAL2 = 0x6a4028, LIGHT = 0x8a5a38, MINT = 0x93bba3, MINT2 = 0xb4d4c0, MINTD = 0x6a947c;
  const TW = 0.4, TD = 0.3, TY = 0.72;
  // ---- the table: top, apron, four splayed legs, a shelf low down
  m.box(TW, 0.025, TD, { y: TY - 0.0125, color: WAL2, color2: LIGHT, grad: 0.1 });
  m.box(TW - 0.04, 0.05, TD - 0.04, { y: TY - 0.05, color: WAL, grad: 0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(THREE, m, [sx * (TW / 2 - 0.03), TY - 0.03, sz * (TD / 2 - 0.03)], [sx * (TW / 2 + 0.005), 0, sz * (TD / 2 + 0.005)], 0.017, 0.011, { color: WAL, color2: WAL2, grad: 0.2, seg: 6 });
  m.box(TW - 0.02, 0.02, TD - 0.02, { y: 0.27, color: WAL2, color2: LIGHT, grad: 0.1 });
  // ---- the phone book on the shelf: fat, yellow cover, a darker spine, page edges, the title band
  m.box(0.21, 0.07, 0.29, { x: -0.04, y: 0.28 + 0.035, z: 0.0, ry: 0.06, color: 0xf0f0e0, grad: 0 });
  m.box(0.215, 0.012, 0.295, { x: -0.04, y: 0.28 + 0.066, z: 0.0, ry: 0.06, color: 0xe6c030, color2: 0xf2d450, grad: 0 });
  m.box(0.215, 0.012, 0.295, { x: -0.04, y: 0.28 + 0.004, z: 0.0, ry: 0.06, color: 0xd8b028, grad: 0 });
  m.box(0.02, 0.07, 0.295, { x: -0.04 - 0.1, y: 0.28 + 0.035, z: -0.006, ry: 0.06, color: 0xc8a020, grad: 0 });
  m.box(0.15, 0.002, 0.04, { x: -0.04, y: 0.28 + 0.0725, z: 0.07, ry: 0.06, color: 0x2a2a30, grad: 0 });
  m.box(0.1, 0.002, 0.012, { x: -0.04, y: 0.28 + 0.0725, z: 0.0, ry: 0.06, color: 0x2a2a30, grad: 0 });
  m.rod([0.07, 0.29, 0.1], [0.11, 0.3, 0.05], 0.0022, { color: 0xb02a22, seg: 3, grad: 0 }); m.rod([0.11, 0.3, 0.05], [0.13, 0.285, 0.0], 0.005, { color: 0xe0b030, seg: 5, grad: 0 });   // a pencil on a string
  // ---- the phone: a mint body (a low rounded wedge), a dial plate on its sloping front, a cradle with the handset across
  const px = 0.0, pz = 0.0, py = TY + 0.0;
  m.sphere(1, { x: px, y: py + 0.03, z: pz, sx: 0.115, sy: 0.04, sz: 0.095, color: MINT, color2: MINT2, grad: 0.15 }, 12, 6);
  m.box(0.2, 0.026, 0.17, { x: px, y: py + 0.013, z: pz, color: MINTD, color2: MINT, grad: 0.1 });
  m.box(0.19, 0.02, 0.16, { x: px, y: py + 0.036, z: pz - 0.0, rx: -0.0, color: MINT, color2: MINT2, grad: 0.1 });
  // the dial: a round plate tilted toward the front, a ring of ten holes, a finger stop
  const dz = pz + 0.04, dy = py + 0.058, TH = 0.45, nrm = [0, Math.cos(TH), Math.sin(TH)], tan = [0, -Math.sin(TH), Math.cos(TH)];
  const onDial = (u, v, h) => ({ x: px + u, y: dy + v * tan[1] + h * nrm[1], z: dz + v * tan[2] + h * nrm[2] });
  m.cyl(0.052, 0.054, 0.008, 18, { x: px, y: dy, z: dz, rx: TH, color: 0xe8e4d4, grad: 0 });
  m.torus(0.05, 0.004, { ...onDial(0, 0, 0.004), rx: -(PI / 2 - TH), color: 0xb8b0a0, grad: 0 }, 4, 18);
  for (let i = 0; i < 10; i++) { const a = -0.5 + i * 0.5, rr = 0.034; m.cyl(0.0085, 0.0085, 0.004, 8, { ...onDial(Math.sin(a + 1.6) * rr, Math.cos(a + 1.6) * rr, 0.0045), rx: TH, color: 0x1e1c1a, grad: 0 }); }
  m.cyl(0.012, 0.012, 0.01, 8, { ...onDial(0, 0, 0.006), rx: TH, color: 0xc8c0a8, grad: 0 });
  // the cradle: two prongs and the handset laid in them (long axis along x)
  const hy = py + 0.092;
  for (const s of [-1, 1]) m.cyl(0.012, 0.016, 0.03, 8, { x: s * 0.085, y: py + 0.075, z: pz - 0.015, color: MINT, grad: 0.1 });
  m.cyl(0.012, 0.012, 0.15, 8, { x: 0, y: hy, z: pz - 0.015, rz: PI / 2, color: MINT, color2: MINT2, grad: 0.1 });                   // the handle
  for (const s of [-1, 1]) { m.sphere(0.03, { x: s * 0.083, y: hy - 0.004, z: pz - 0.015, sx: 1.0, sy: 0.78, sz: 0.95, color: MINT, color2: MINT2, grad: 0.15 }, 10, 6); m.cyl(0.026, 0.026, 0.006, 10, { x: s * 0.083, y: hy - 0.026, z: pz - 0.015, color: 0x2a2a2a, grad: 0 }); }
  // the curly cord: from the cradle's side down the table edge, a spiral of small turns
  const cord = [[-0.115, py + 0.03, pz + 0.0], [-0.14, py + 0.01, pz + 0.06], [-0.16, py + 0.0, pz + 0.1], [-0.19, TY - 0.005, pz + 0.12]];
  for (let i = 0; i < cord.length - 1; i++) m.rod(cord[i], cord[i + 1], 0.0035, { color: 0x1e1c1a, seg: 4, grad: 0 });
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'phone' }));
  // the doily under the phone (its own small lace mesh, lying on the top)
  const dm = new THREE.Mesh(new THREE.CircleGeometry(0.17, 36).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: doilyTex(kit, 512, 9), alphaTest: 0.5, side: THREE.DoubleSide, color: 0xfff6e0 })); dm.position.set(0, TY + 0.0015, 0.0); dm.name = 'doily'; g.add(dm);
  marker(THREE, g, 'handset', 0, hy, pz - 0.015);
  return g;
}

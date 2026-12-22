// ROOM VERSION A, slot `antlers`: deer antlers on a wooden plaque, the hunter's uncle's pride: a shield-shaped walnut plaque with a lighter border and a brass plate,
// a bone-coloured skull cap, and two antlers, each a curved beam that tapers, with a brow tine, four tines up the beam and a fork at the top. 0.52 wide x 0.18 deep x 0.6 high.
// Origin: the centre of the plaque's back plate, facing +z.
import { PI } from './util.js';
import { tube } from './bits.js';

export function buildAntlers(THREE, kit) {
  const g = new THREE.Group(); g.name = 'antlers';
  const m = new kit.Mesher();
  const WAL = 0x4a2b1f, WAL2 = 0x6a4028, LIGHT = 0x8a5a38, BONE = 0xd9c9a0, BONE2 = 0xf0e4c0, BONED = 0x9a8458;
  // ---- the plaque: a shield, wider on top, a rounded bottom point; a stepped border
  m.box(0.27, 0.26, 0.026, { y: 0.03, z: 0.013, color: WAL, color2: WAL2, grad: 0.15 });
  m.cyl(0.135, 0.135, 0.026, 18, { y: -0.1, z: 0.013, rx: PI / 2, sy: 1.0, color: WAL, color2: WAL2, grad: 0.1 });         // the rounded lower half (a disc behind the box's lower edge)
  m.box(0.23, 0.22, 0.012, { y: 0.03, z: 0.031, color: WAL2, color2: LIGHT, grad: 0.1 });
  m.cyl(0.115, 0.115, 0.012, 18, { y: -0.1, z: 0.031, rx: PI / 2, color: WAL2, color2: LIGHT, grad: 0.1 });
  m.box(0.07, 0.022, 0.006, { y: -0.12, z: 0.039, color: 0xc99a3c, color2: 0xe6bb5a, grad: 0 });                                  // the brass date plate
  m.cyl(0.015, 0.015, 0.008, 6, { x: -0.04, y: 0.15, z: 0.036, rx: PI / 2, color: 0xc99a3c, grad: 0 });
  m.cyl(0.015, 0.015, 0.008, 6, { x: 0.04, y: 0.15, z: 0.036, rx: PI / 2, color: 0xc99a3c, grad: 0 });
  // ---- the skull cap: the front of the skull with the two pedicles
  m.sphere(0.07, { y: 0.045, z: 0.07, sx: 0.95, sy: 0.82, sz: 0.9, color: BONE, color2: BONE2, grad: 0.15 }, 10, 7);
  m.sphere(0.036, { y: 0.0, z: 0.118, sx: 0.8, sy: 1.25, sz: 1.1, color: BONE, color2: BONE2, grad: 0.1 }, 8, 6);                 // the nose
  for (const s of [-1, 1]) m.sphere(0.012, { x: s * 0.034, y: 0.025, z: 0.13, color: 0x2a1a10, grad: 0 }, 5, 4);                     // the eye sockets
  // ---- the antlers: mirrored. The beam: out and up with a curve and a lean forward, tapering; the points are in the antler's frame (s = side)
  for (const s of [-1, 1]) {
    const P = [[0.04, 0.09, 0.075], [0.1, 0.12, 0.11], [0.16, 0.17, 0.14], [0.2, 0.25, 0.155], [0.215, 0.34, 0.14], [0.2, 0.43, 0.115]];
    const R = [0.019, 0.017, 0.015, 0.013, 0.011, 0.008];
    const Yc = (y) => 0.09 + (y - 0.09) * 0.8;       // the antlers are a little lower than first drawn
    for (const p of P) p[1] = Yc(p[1]);
    const pt = (i, f = 0) => [s * P[i][0], P[i][1], P[i][2]];
    for (let i = 0; i < P.length - 1; i++) {
      tube(THREE, m, pt(i), pt(i + 1), R[i], R[i + 1], { color: BONE, color2: BONE2, grad: 0.2, seg: 6 });
      m.sphere(R[i + 1] * 1.02, { x: pt(i + 1)[0], y: pt(i + 1)[1], z: pt(i + 1)[2], color: BONE, color2: BONE2, grad: 0.15 }, 6, 4);
    }
    m.sphere(0.021, { x: pt(0)[0], y: pt(0)[1] - 0.005, z: pt(0)[2], color: BONED, grad: 0.1 }, 7, 5);                                  // the burr at the base
    // tines: [from point on the beam, tip, base radius]: the brow tine goes forward and up, then tines rise from the beam, the last two fork at the top
    const tine = (i, f, tip, r0, r1 = 0.0035) => { const a = [pt(i)[0] + (pt(i + 1)[0] - pt(i)[0]) * f, pt(i)[1] + (pt(i + 1)[1] - pt(i)[1]) * f, pt(i)[2] + (pt(i + 1)[2] - pt(i)[2]) * f]; tube(THREE, m, a, [s * tip[0], Yc(tip[1]), tip[2]], r0, r1, { color: BONE, color2: BONE2, grad: 0.15, seg: 5 }); };
    tine(0, 0.7, [0.095, 0.2, 0.21], 0.012);          // the brow tine
    tine(1, 0.6, [0.12, 0.27, 0.19], 0.011);          // the bez
    tine(2, 0.5, [0.19, 0.4, 0.2], 0.0105);
    tine(3, 0.4, [0.3, 0.37, 0.2], 0.0095);
    tine(3, 0.8, [0.26, 0.5, 0.17], 0.009);
    tine(4, 0.5, [0.3, 0.5, 0.14], 0.008);
    tine(5 - 1, 1.0, [0.17, 0.53, 0.09], 0.0075);
    tine(4, 1.0, [0.24, 0.55, 0.12], 0.0075);
  }
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'antlers' }));
  g.scale.setScalar(0.86);
  return g;
}

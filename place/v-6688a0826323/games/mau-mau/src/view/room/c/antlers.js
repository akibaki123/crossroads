// C / antlers (walls round): deer antlers on a wooden plaque, 0.7 x 0.35 x 0.6, origin the centre of the back plate, faces +z.
// An oval oak plaque with a carved rim, a bone-coloured skull cap screwed on it with the two coronets, and a six-point pair: beams that sweep out
// and up in a lyre with a brow tine, a bez tine and a crown of two. A little brass plate with two screws. A green felt hunter's hat with a feather
// hangs from one tine (the flat's way of using everything), and a bit of red string hangs from the other.
import { PI, shade } from './util.js';
import { bentRod, taperRod } from './wall-util.js';

const OAK = 0x5a3a1e, OAK_L = 0x7a5230, BONE = 0xe8dcc0, HORN = 0xcdb98e, HORN_D = 0x8a7248;

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'antlers_c';
  const m = new kit.Mesher();
  // the plaque: an oval (a cylinder squashed), a lighter inner step, a rim of little beads
  m.cyl(0.17, 0.17, 0.02, 28, { x: 0, y: -0.02, z: 0.01, rx: PI / 2, sy: 1.0, sx: 1.0, sz: 1.2, color: OAK, color2: OAK_L, grad: 0.1 });
  m.cyl(0.15, 0.15, 0.012, 28, { x: 0, y: -0.02, z: 0.022, rx: PI / 2, sz: 1.2, color: OAK_L, color2: shade(OAK_L, 1.15), grad: 0.1 });
  m.cyl(0.13, 0.13, 0.006, 28, { x: 0, y: -0.02, z: 0.03, rx: PI / 2, sz: 1.2, color: shade(OAK, 0.85), grad: 0 });
  for (let i = 0; i < 22; i++) { const a = i * 2 * PI / 22; m.sphere(0.005, { x: Math.cos(a) * 0.162, y: -0.02 + Math.sin(a) * 0.194, z: 0.026, color: 0x2a1a0a, grad: 0 }, 4, 3); }
  // a point at the bottom: a small shield tip, and the brass plate with two screws
  m.cone(0.05, 0.07, 4, { x: 0, y: -0.235, z: 0.01, rx: 0, rz: PI, sz: 0.2, color: OAK, grad: 0.1 });
  m.box(0.1, 0.03, 0.006, { x: 0, y: -0.15, z: 0.034, color: 0xc9a24a, color2: 0xe6c66a, grad: 0.2 }); for (const sx of [-1, 1]) m.cyl(0.004, 0.004, 0.004, 6, { x: sx * 0.042, y: -0.15, z: 0.038, rx: PI / 2, color: 0x6a4a18, grad: 0 });
  // the skull cap: a flattened bone shell with a brow ridge, and two burrs
  m.sphere(0.075, { x: 0, y: 0.0, z: 0.05, sx: 1.0, sy: 0.72, sz: 0.45, color: BONE, color2: 0xf6ecd6, grad: 0.2 }, 12, 8);
  m.sphere(0.03, { x: 0, y: -0.045, z: 0.068, sx: 0.45, sy: 1.3, sz: 0.4, color: shade(BONE, 0.94), grad: 0.1 }, 8, 6);          // the nose bridge
  m.box(0.003, 0.05, 0.004, { x: 0, y: 0.015, z: 0.074, color: shade(BONE, 0.8), grad: 0 });                                   // the seam
  for (const sx of [-1, 1]) m.cyl(0.026, 0.03, 0.03, 10, { x: sx * 0.04, y: 0.04, z: 0.07, rx: -0.5, rz: sx * 0.3, color: HORN_D, color2: HORN, grad: 0.1 });      // the coronets
  // a pair of six-point antlers; side s = -1 / +1. Points (x, y, z) outward, up, forward then back
  for (const s of [-1, 1]) {
    const pt = (x, y, z) => [s * x, y, z];
    const beam = [pt(0.04, 0.05, 0.08), pt(0.07, 0.09, 0.105), pt(0.12, 0.14, 0.125), pt(0.19, 0.19, 0.125), pt(0.25, 0.25, 0.1), pt(0.275, 0.33, 0.075), pt(0.265, 0.4, 0.05), pt(0.235, 0.46, 0.03)];
    bentRod(THREE, m, beam, 0.02, 0.0075, { color: HORN_D, color2: HORN, grad: 0.35, seg: 7 });
    // the tines off the beam
    taperRod(THREE, m, pt(0.05, 0.065, 0.095), pt(0.085, 0.15, 0.185), 0.013, 0.0045, { color: HORN_D, color2: HORN, grad: 0.3, seg: 6 });   // brow tine, forward
    taperRod(THREE, m, pt(0.13, 0.15, 0.125), pt(0.16, 0.27, 0.13), 0.012, 0.004, { color: HORN_D, color2: HORN, grad: 0.3, seg: 6 });          // bez tine
    taperRod(THREE, m, pt(0.205, 0.215, 0.12), pt(0.22, 0.34, 0.1), 0.011, 0.0045, { color: HORN_D, color2: HORN, grad: 0.3, seg: 6 });         // trez
    taperRod(THREE, m, pt(0.27, 0.35, 0.07), pt(0.33, 0.42, 0.06), 0.008, 0.003, { color: HORN_D, color2: HORN, grad: 0.3, seg: 5 });           // crown 1
    // pearls (the rough ridges) near the burr
    for (let i = 0; i < 5; i++) m.sphere(0.006, { x: s * (0.05 + i * 0.012), y: 0.06 + i * 0.012, z: 0.09 + i * 0.004, color: HORN_D, grad: 0 }, 4, 3);
    // the tip ends: a pale point on each tine
    for (const [a, b] of [[pt(0.085, 0.15, 0.185), 0.2], [pt(0.16, 0.27, 0.13), 0.3], [pt(0.22, 0.34, 0.1), 0.0]]) m.sphere(0.0048, { x: a[0], y: a[1], z: a[2], color: 0xf4ecd8, grad: 0 }, 4, 3); void 0;
  }
  // the hat on the left tine of the right... the hat hangs from the bez tine on the left (x < 0): a green felt hunter's hat with a brim, a dent and a feather
  const hx = -0.185, hy = 0.255, hz = 0.135;
  m.cyl(0.075, 0.075, 0.006, 16, { x: hx, y: hy + 0.0, z: hz, rx: 0.2, color: 0x3a6a3a, grad: 0 });                                    // the brim
  m.cyl(0.036, 0.048, 0.06, 12, { x: hx, y: hy + 0.03, z: hz - 0.004, rx: 0.2, color: 0x3f7a42, color2: 0x4f9050, grad: 0.2 });         // the crown
  m.cyl(0.037, 0.049, 0.01, 12, { x: hx, y: hy + 0.012, z: hz - 0.001, rx: 0.2, color: 0x6a4a2a, grad: 0 });                          // the band
  m.sphere(0.012, { x: hx + 0.03, y: hy + 0.018, z: hz + 0.02, color: 0xc9a24a, grad: 0 }, 5, 4);                                       // a badge
  taperRod(THREE, m, [hx + 0.034, hy + 0.025, hz + 0.0], [hx + 0.06, hy + 0.1, hz - 0.01], 0.005, 0.0015, { color: 0xf0e0b8, color2: 0x8a6a3a, grad: 0.2, seg: 4 });     // the feather
  m.rod([-0.19, 0.245, 0.13], [-0.185, 0.253, 0.135], 0.002, { color: 0x1a1a1a, seg: 3 });
  // a red string with a bead hung on the right bez tine, and a tiny bell
  m.rod([0.16, 0.27, 0.13], [0.165, 0.17, 0.145], 0.002, { color: 0xc02a22, seg: 3 }); m.sphere(0.012, { x: 0.165, y: 0.16, z: 0.145, color: 0xc9a24a, color2: 0xf0d070, grad: 0.1 }, 6, 4);
  const geo = m.build(); geo.scale(0.8, 0.8, 0.8);   // the whole piece at 0.8: 0.7 x 0.6 is the slot
  const body = new THREE.Mesh(geo, kit.lambert({ side: THREE.DoubleSide })); body.name = 'antlers'; g.add(body);
  return g;
}

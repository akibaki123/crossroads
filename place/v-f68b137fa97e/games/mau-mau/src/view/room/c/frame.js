// C / frame: the wall frame for his picture, 0.45 x 0.08 x 0.6, origin at the middle of the back plate, faces +z.
// Dark walnut outer band with a row of gold dentil blocks along the top and bottom, a gold liner stepping in, a cream lip, gold
// rosettes at the corners and the middle of each side, a hanging cord to a brass nail, a sprig of dried lavender and wheat tucked
// into one corner (the flat's way of decorating). `picture` (0.30 x 0.40) sits just in front of a dark backing, behind the liner's lip.
import { PI, ext, shade } from './util.js';

const WAL = 0x4a2a18, GOLD = 0xd0a840, GOLD2 = 0xf0d070, CREAM = 0xe8dcc0;

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'frame_c';
  const m = new kit.Mesher();
  const hw = 0.225, hh = 0.275;
  ext(m, -hw, -hh, -0.005, hw, hh, 0.005, { color: 0x2e1c10, grad: 0 });                                // back plate
  // outer walnut band 0.035 wide, 0.045 deep
  const B = 0.035;
  ext(m, -hw, hh - B, 0.005, hw, hh, 0.05, { color: WAL, color2: shade(WAL, 1.3), grad: 0.25 }); ext(m, -hw, -hh, 0.005, hw, -hh + B, 0.05, { color: WAL, color2: shade(WAL, 1.3), grad: 0.25 });
  ext(m, -hw, -hh + B, 0.005, -hw + B, hh - B, 0.05, { color: WAL, color2: shade(WAL, 1.3), grad: 0.25 }); ext(m, hw - B, -hh + B, 0.005, hw, hh - B, 0.05, { color: WAL, color2: shade(WAL, 1.3), grad: 0.25 });
  // gold liner 0.04 wide, a step lower; then a cream lip 0.008
  const L0 = hw - B, L1 = L0 - 0.04, Y0 = hh - B, Y1 = Y0 - 0.04;
  ext(m, -L0, Y1, 0.005, L0, Y0, 0.036, { color: GOLD, color2: GOLD2, grad: 0.2 }); ext(m, -L0, -Y0, 0.005, L0, -Y1, 0.036, { color: GOLD, color2: GOLD2, grad: 0.2 });
  ext(m, -L0, -Y1, 0.005, -L1, Y1, 0.036, { color: GOLD, color2: GOLD2, grad: 0.2 }); ext(m, L1, -Y1, 0.005, L0, Y1, 0.036, { color: GOLD, color2: GOLD2, grad: 0.2 });
  const lip = 0.008, LX = L1 + lip, LY = Y1 + lip;   // lip edge: the picture's opening is 0.30 x 0.40 at L1 = 0.15, Y1 = 0.2
  ext(m, -L1, LY - lip, 0.005, L1, LY, 0.043, { color: CREAM, grad: 0 }); ext(m, -L1, -LY, 0.005, L1, -LY + lip, 0.043, { color: CREAM, grad: 0 });
  ext(m, -L1, -LY + lip, 0.005, -LX, LY - lip, 0.043, { color: CREAM, grad: 0 }); ext(m, LX, -LY + lip, 0.005, L1, LY - lip, 0.043, { color: CREAM, grad: 0 });
  ext(m, -L1, -Y1, 0.005, L1, Y1, 0.02, { color: 0x2a2018, grad: 0 });                                    // the dark backing behind the picture
  // dentil blocks along the top and bottom bands, and the two sides
  for (let i = 0; i < 8; i++) { const x = -0.165 + i * 0.047; for (const y of [hh - B / 2, -hh + B / 2]) m.box(0.022, 0.012, 0.01, { x, y, z: 0.055, color: GOLD, color2: GOLD2, grad: 0.1 }); }
  for (let i = 0; i < 9; i++) { const y = -0.19 + i * 0.047; for (const x of [hw - B / 2, -hw + B / 2]) m.box(0.012, 0.022, 0.01, { x, y, z: 0.055, color: GOLD, color2: GOLD2, grad: 0.1 }); }
  // rosettes: the four corners and the middle of each side, on the band's middle line
  const rx = hw - B / 2, ry = hh - B / 2;
  for (const [x, y] of [[-rx, ry], [rx, ry], [-rx, -ry], [rx, -ry], [0, ry], [0, -ry], [-rx, 0], [rx, 0]]) { m.cyl(0.017, 0.017, 0.012, 8, { x, y, z: 0.05, rx: PI / 2, color: GOLD, color2: GOLD2, grad: 0.2 }); m.sphere(0.008, { x, y, z: 0.057, color: 0x8a1a1a, grad: 0.1 }, 5, 4); }
  // the cord from the top corners to the brass nail above (the nail is inside the 0.6 height: the cord is slack)
  m.rod([-0.17, hh - 0.015, -0.005], [0, hh - 0.005, -0.01], 0.003, { color: 0x1a1a1a, seg: 3 }); m.rod([0.17, hh - 0.015, -0.005], [0, hh - 0.005, -0.01], 0.003, { color: 0x1a1a1a, seg: 3 });
  // a dried sprig in the top right corner: lavender (mauve buds on a stem) and two ears of wheat, tucked behind the rosette
  m.rod([0.19, 0.19, 0.06], [0.205, 0.255, 0.064], 0.0028, { color: 0x6a7a4a, seg: 3 });
  for (let i = 0; i < 5; i++) m.sphere(0.007, { x: 0.2 + i * 0.0015, y: 0.2 + i * 0.011, z: 0.066, sy: 1.3, color: 0x8a6ab0, grad: 0 }, 5, 3);
  for (const dx of [-0.02, 0.02]) { m.rod([0.18, 0.19, 0.06], [0.17 + dx * 2, 0.26, 0.062], 0.0025, { color: 0xc8b070, seg: 3 }); for (let i = 0; i < 4; i++) m.sphere(0.006, { x: 0.172 + dx * 2 * (0.8 + i * 0.04), y: 0.225 + i * 0.01, z: 0.064, sy: 1.5, color: 0xd8c080, grad: 0 }, 4, 3); }
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'frame_wood' }));
  const pic = new THREE.Object3D(); pic.name = 'picture'; pic.position.set(0, 0, 0.022); pic.userData = { w: 0.30, h: 0.40 }; g.add(pic);
  return g;
}

// C / lamps: returns a group with two children, `ceiling` and `floor`, each with its own origin.
// ceiling: origin at the very top of the cord, which hangs down to y = -1.0. A braided cord, a brass cap, a turned wooden hub, three
// brass arms that curl out, and three milk-glass tulip shades with scalloped rims, each with a bulb you can see from below. 0.8 x 0.8 x 1.0.
// floor: origin on the floor under the pole. A wooden tripod, a pole in bamboo joints with a beaded pull-chain, a tan fabric drum shade
// that glows. 0.5 x 0.5 x 1.7. `ceilingLight` and `floorLight` mark where the real lights go.
import { PI, shade } from './util.js';

const BRASS = 0xc9a24a, WOODD = 0x6a3d22;

function tulip(THREE, kit, glow, x, y, z, a, scale = 1) {
  // a bell: a lathe profile, the rim scalloped (six little waves), opening downward; built hanging from (x, y, z)
  const prof = [[0.012, 0.0], [0.03, -0.012], [0.056, -0.05], [0.082, -0.105], [0.095, -0.15], [0.092, -0.17]].map(([r, h]) => new THREE.Vector2(r * scale, h * scale));
  const g = new THREE.LatheGeometry(prof, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { if (p.getY(i) < -0.168 * scale) { const ang = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + 0.022 * scale * (0.5 + 0.5 * Math.cos(ang * 7))); const rr = 1 + 0.06 * Math.cos(ang * 7); p.setX(i, p.getX(i) * rr); p.setZ(i, p.getZ(i) * rr); } }
  g.computeVertexNormals(); glow.add(g, { x, y, z, ry: a, color: 0xf2e2bc, color2: 0xfff4d8, grad: 0.0 });
  glow.sphere(0.03 * scale, { x, y: y - 0.1 * scale, z, color: 0xfffbe8, grad: 0 }, 8, 6);
}

function ceilingLamp(THREE, kit) {
  const g = new THREE.Group(); g.name = 'ceiling';
  const m = new kit.Mesher(), glow = new kit.Mesher();
  m.cyl(0.075, 0.09, 0.03, 14, { y: -0.015, color: BRASS, color2: 0xe8c866, grad: 0.3 }); m.cyl(0.03, 0.03, 0.03, 10, { y: -0.04, color: BRASS, grad: 0.2 });
  // the cord: a twisted braid, two colours alternating in short slanted pieces, down to the hub
  for (let i = 0; i < 20; i++) { const y0 = -0.05 - i * 0.026; m.rod([0.0, y0, 0.0], [0.004 * (i % 2 ? 1 : -1), y0 - 0.026, 0.0], 0.0085, { color: i % 2 ? 0x6a3d22 : 0xe8d8a0, grad: 0, seg: 5 }); }
  const hy = -0.62;
  m.cyl(0.02, 0.02, 0.06, 8, { y: hy + 0.075, color: BRASS, grad: 0.2 }); m.sphere(0.055, { y: hy, sy: 0.9, color: 0x7a4a24, color2: 0x9a6a38, grad: 0.3 }, 12, 8); m.cyl(0.07, 0.07, 0.014, 12, { y: hy - 0.045, color: BRASS, grad: 0.2 });
  m.cone(0.03, 0.06, 8, { y: hy - 0.09, rx: PI, color: 0x7a4a24, grad: 0.2 }); m.sphere(0.014, { y: hy - 0.125, color: BRASS }, 6, 4);
  for (let k = 0; k < 3; k++) {
    const a = k * 2 * PI / 3 + PI / 6, c = Math.cos(a), s = Math.sin(a);
    const P = (r, y) => [c * r, hy + y, s * r];
    // the arm: out, up in a curl, over, and down to the socket; a brass S with a small bead
    const pts = [P(0.05, 0.0), P(0.12, -0.02), P(0.2, 0.01), P(0.27, 0.03), P(0.32, 0.0), P(0.33, -0.06), P(0.325, -0.13)];
    for (let i = 0; i < pts.length - 1; i++) m.rod(pts[i], pts[i + 1], 0.011 - i * 0.0006, { color: BRASS, color2: 0xe8c866, grad: 0.2, seg: 6 });
    m.sphere(0.017, { x: pts[3][0], y: pts[3][1], z: pts[3][2], color: BRASS, color2: 0xe8c866 }, 8, 5);
    m.cyl(0.022, 0.022, 0.04, 8, { x: pts[6][0], y: pts[6][1] - 0.02, z: pts[6][2], color: BRASS, grad: 0.2 });
    tulip(THREE, kit, glow, pts[6][0], pts[6][1] - 0.035, pts[6][2], -a, 1);
  }
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'brass' }));
  g.add(Object.assign(new THREE.Mesh(glow.build(), kit.basic({ side: THREE.DoubleSide })), { name: 'shades' }));
  const light = new THREE.Object3D(); light.name = 'ceilingLight'; light.position.set(0, hy - 0.12, 0); g.add(light);
  return g;
}

function floorLamp(THREE, kit) {
  const g = new THREE.Group(); g.name = 'floor';
  const m = new kit.Mesher(), glow = new kit.Mesher();
  const BAM = 0xc9bf78, BAM2 = 0x9a9248;
  // tripod legs, a hub, a pole of bamboo joints
  for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 + 0.5; m.rod([Math.cos(a) * 0.02, 0.5, Math.sin(a) * 0.02], [Math.cos(a) * 0.2, 0.012, Math.sin(a) * 0.2], 0.017, { color: WOODD, grad: 0.4, seg: 6 }); m.sphere(0.02, { x: Math.cos(a) * 0.2, y: 0.02, z: Math.sin(a) * 0.2, color: 0x2a2a2a }, 6, 4); }
  m.cyl(0.04, 0.03, 0.07, 10, { y: 0.52, color: WOODD, color2: 0x8a5a38, grad: 0.3 }); m.cyl(0.028, 0.028, 0.012, 10, { y: 0.56, color: BRASS });
  for (let i = 0; i < 9; i++) { const y0 = 0.57 + i * 0.1; m.cyl(0.0125, 0.0125, 0.085, 7, { y: y0 + 0.0425, color: BAM, color2: 0xddd490, grad: 0.2 }); m.cyl(0.02, 0.02, 0.014, 8, { y: y0 + 0.092, color: BAM2, grad: 0.1 }); }
  m.cyl(0.02, 0.025, 0.05, 8, { y: 1.46, color: BRASS, grad: 0.2 });
  // the spider that holds the shade, a ring
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; m.rod([0, 1.5, 0], [Math.cos(a) * 0.15, 1.65, Math.sin(a) * 0.15], 0.0035, { color: BRASS, seg: 3 }); }
  // the pull-chain: beads hanging from the shade's inside rim down to a little acorn, off to the side
  for (let i = 0; i < 9; i++) m.sphere(0.0065, { x: 0.12 + i * 0.001, y: 1.38 - i * 0.017, z: 0.0, color: 0xd0cfc8, grad: 0 }, 4, 3);
  m.cone(0.014, 0.03, 6, { x: 0.128, y: 1.2, z: 0, rx: PI, color: 0x6a3d22, grad: 0.2 });
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'pole' }));
  // the shade: a tan fabric drum, a little wider at the bottom, glowing; the bulb inside, a ring at the top and bottom
  glow.add(new THREE.CylinderGeometry(0.15, 0.23, 0.3, 16, 1, true), { y: 1.55, color: 0xe6cf9e, color2: 0xf6e4b8, grad: 0.0 });
  glow.add(new THREE.RingGeometry(0.19, 0.23, 16), { y: 1.4, rx: -PI / 2, color: 0x8a6a40, grad: 0 });
  glow.add(new THREE.RingGeometry(0.12, 0.15, 16), { y: 1.7, rx: -PI / 2, color: 0x8a6a40, grad: 0 });
  glow.sphere(0.04, { y: 1.5, color: 0xfffbe8, grad: 0 }, 8, 6);
  g.add(Object.assign(new THREE.Mesh(glow.build(), kit.basic({ side: THREE.DoubleSide })), { name: 'shade' }));
  const light = new THREE.Object3D(); light.name = 'floorLight'; light.position.set(0, 1.5, 0); g.add(light);
  return g;
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'lamps_c';
  g.add(ceilingLamp(THREE, kit), floorLamp(THREE, kit));
  return g;
}

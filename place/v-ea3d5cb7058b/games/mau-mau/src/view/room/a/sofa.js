// ROOM VERSION A, slot `sofa`: the green floral sofa from his picture, 2.0 x 0.9 x 0.9, facing +z, its back toward -z (the wall), origin on the floor.
// Moss-green fabric with cream flowers (a texture, projected by world size so the flowers stay one size on every face), three seat cushions, two
// leaning back cushions, boxy arms with a beech top board and a wooden front, tapered wooden legs, a rope-striped bolster and a little cushion.
// Meshes: the fabric (textured) and the wood and trim (vertex colours).
import { roundBox, planarUV, texMat, PI } from './util.js';
import { sofaTex } from './tex.js';

export function buildSofa(THREE, kit) {
  const g = new THREE.Group(); g.name = 'sofa';
  const f = new kit.Mesher(), w = new kit.Mesher();
  const WOOD = 0x7a5230, WOOD2 = 0x9a6a3c, GREEN = 0xffffff, DK = 0x1e3a22;
  const FAB = 0xdfe8d6;     // a little under 1: the fabric tint over the texture
  const T = (r) => ({ color: FAB, color2: 0xffffff, grad: 0.22, ...r });
  // the legs and the rails of the frame
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.cyl(0.032, 0.022, 0.15, 7, { x: sx * 0.9, y: 0.075, z: sz * 0.37, color: WOOD, color2: WOOD2, grad: 0.3 });
  w.box(1.96, 0.04, 0.04, { y: 0.17, z: 0.4, color: WOOD, grad: 0.1 });
  // the seat base and arms (fabric)
  f.add(roundBox(THREE, 1.96, 0.17, 0.84, 0.045, 2), T({ y: 0.235, z: 0.0 }));
  for (const sx of [-1, 1]) {
    f.add(roundBox(THREE, 0.15, 0.5, 0.86, 0.05, 2), T({ x: sx * 0.9, y: 0.4, z: 0.0 }));
    w.box(0.19, 0.032, 0.88, { x: sx * 0.9, y: 0.655, z: 0.0, color: WOOD2, color2: 0xb27c48, grad: 0.1 });                 // the beech top board
    w.box(0.15, 0.24, 0.016, { x: sx * 0.9, y: 0.4, z: 0.43, color: WOOD, color2: WOOD2, grad: 0.15 });                    // the wooden face on the front of the arm
  }
  // three seat cushions with a dark seam between
  for (let i = 0; i < 3; i++) {
    f.add(roundBox(THREE, 0.57, 0.13, 0.7, 0.045, 2), T({ x: -0.585 + i * 0.585, y: 0.38, z: 0.07 }));
  }
  for (const x of [-0.2925, 0.2925]) w.box(0.012, 0.1, 0.66, { x, y: 0.38, z: 0.07, color: DK, grad: 0 });
  // two back cushions leaning back, a roll on top
  for (const sx of [-1, 1]) {
    f.add(roundBox(THREE, 0.95, 0.46, 0.17, 0.06, 2), T({ x: sx * 0.49, y: 0.66, z: -0.285, rx: -0.14 }));
  }
  f.add(roundBox(THREE, 1.9, 0.12, 0.17, 0.055, 2), T({ y: 0.86 - 0.06, z: -0.33, rx: -0.14 }));
  // the bolster at one end (a cylinder, rope bands round it) and a small cushion at the other
  w.cyl(0.075, 0.075, 0.42, 10, { x: -0.62, y: 0.52, z: 0.12, rx: 0.2, rz: PI / 2 - 0.15, color: 0xa63a2e, color2: 0xc9503f, grad: 0.2 });
  for (const t of [-0.19, 0.19]) w.torus(0.077, 0.006, { x: -0.62 + Math.cos(0.15) * 0.0 + t * 0.99, y: 0.52 + t * 0.15, z: 0.12 + t * 0.2, ry: PI / 2, rz: 0.0, color: 0xe3c36a, grad: 0 }, 4, 10);
  w.add(roundBox(THREE, 0.4, 0.4, 0.1, 0.04, 2), { x: 0.58, y: 0.6, z: -0.05, rx: -0.5, ry: -0.18, color: 0xc7a24a, color2: 0xe6c36c, grad: 0.15 });
  const gf = f.build(); planarUV(THREE, gf, 0.4);
  const fabric = new THREE.Mesh(gf, texMat(THREE, sofaTex(kit))); fabric.name = 'fabric'; g.add(fabric);
  const wood = new THREE.Mesh(w.build(), kit.lambert()); wood.name = 'wood'; g.add(wood);
  return g;
}

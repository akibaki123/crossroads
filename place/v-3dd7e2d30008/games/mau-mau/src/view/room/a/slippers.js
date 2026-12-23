// ROOM VERSION A, slot `slippers`: the row of guests' slippers by the door, as every flat had: four pairs lined up toes into the flat, each pair different
// (brown plaid felt, a faded blue pair, red terry cloth with a white edge, a small grey pair for the kids), the heels worn, a few fluffs.
// About 0.86 x 0.27 x 0.06. Origin: the row's centre on the floor, toes toward +z.
import { PI } from './util.js';

export function buildSlippers(THREE, kit) {
  const g = new THREE.Group(); g.name = 'slippers';
  const m = new kit.Mesher();
  // one slipper at (x, z), turned by yaw, size k: a sole, a closed toe box, a strap-less heel cup that is open at the back, a trim edge
  const slipper = (x, z, yaw, k, upper, upper2, sole, trim, stripe) => {
    const P = (lx, ly, lz) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: x + (lx * c + lz * s) * k, y: ly * k, z: z + (-lx * s + lz * c) * k }; };
    const rot = { ry: yaw };
    let p = P(0, 0.008, 0.0); m.sphere(1, { ...p, ...rot, sx: 0.045 * k, sy: 0.011 * k, sz: 0.118 * k, color: sole, grad: 0.1 }, 10, 5);        // the sole
    p = P(0, 0.027, 0.048); m.sphere(1, { ...p, ...rot, sx: 0.043 * k, sy: 0.03 * k, sz: 0.066 * k, color: upper, color2: upper2, grad: 0.15 }, 10, 6);   // the toe box
    p = P(0, 0.021, -0.02); m.sphere(1, { ...p, ...rot, sx: 0.04 * k, sy: 0.019 * k, sz: 0.06 * k, color: upper, color2: upper2, grad: 0.15 }, 9, 5);       // the middle (open above)
    p = P(0, 0.04, 0.0); m.cyl(0.03 * k, 0.032 * k, 0.014 * k, 10, { ...p, ...rot, color: trim, grad: 0 });                                            // the opening's trim ring
    p = P(0, 0.04, -0.01); m.sphere(1, { ...p, ...rot, sx: 0.035 * k, sy: 0.006 * k, sz: 0.045 * k, color: trim, grad: 0 }, 8, 4);
    if (stripe) { p = P(0, 0.05, 0.055); m.box(0.075 * k, 0.006 * k, 0.012 * k, { ...p, ...rot, color: stripe, grad: 0 }); p = P(0, 0.047, 0.03); m.box(0.07 * k, 0.006 * k, 0.012 * k, { ...p, ...rot, color: stripe, grad: 0 }); p = P(0, 0.052, 0.078); m.box(0.05 * k, 0.006 * k, 0.012 * k, { ...p, ...rot, color: stripe, grad: 0 }); }
    p = P(0, 0.006, -0.09); m.sphere(1, { ...p, ...rot, sx: 0.03 * k, sy: 0.008 * k, sz: 0.022 * k, color: 0x2a2018, grad: 0 }, 6, 3);                    // the worn heel
  };
  const pair = (cx, yawL, yawR, k, ...c) => { slipper(cx - 0.055 * k, 0, yawL, k, ...c); slipper(cx + 0.055 * k, 0.006, yawR, k, ...c); };
  pair(-0.33, 0.06, -0.04, 1.0, 0x7a4a2a, 0x93603a, 0x2a2018, 0xd8c8a0, 0xb02a22);      // brown plaid felt: red stripes
  pair(-0.1, -0.05, 0.05, 0.95, 0x4a6a9a, 0x6a88b8, 0x24242a, 0xcdd8e8, 0xdde6f2);     // faded blue
  pair(0.13, 0.03, -0.07, 1.05, 0xc23a30, 0xdc5a4a, 0x2a2018, 0xf6efe0, 0xf6efe0);      // red terry cloth with a white edge
  pair(0.34, -0.08, 0.04, 0.78, 0x8c8c94, 0xa8a8b0, 0x2e2e34, 0xe8c8d0, 0xe8a0b4);     // the small grey pair, a pink stripe
  // a few fluffs fallen on the floor
  for (const [fx, fz] of [[-0.21, 0.09], [0.02, -0.1], [0.24, 0.1]]) m.sphere(0.006, { x: fx, y: 0.004, z: fz, color: 0xeee6d2, grad: 0 }, 4, 3);
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'slippers' }));
  return g;
}

// The white plastic garden chair every yard in the Balkans has, in the seat frame (+z toward the table, the
// seat's top at y = SEAT_Y = 0.45, the backrest's front face at about z = -0.215 = CHAIR_BACK_Z in rig.js).
// A moulded seat with slots and a rolled front lip, four splayed legs with a stretcher each way, two
// curved back posts, and a SLATTED back: five horizontal slats with gaps, curved round the sitter, a thick
// rolled top rail. One merged geometry, shared by every chair (people.js scales it sideways for a wide sitter).
// Same outer size as the chair it replaces (bodies.js chairGeo), so nobody sits differently: seat 0.46 x 0.44,
// back from y 0.46 to 0.93, curved panel's width 0.45.

import * as THREE from 'three';
import { Mesher, markShared } from './gfx.js';

const PI = Math.PI;
let CHAIR = null;

export function gardenChair(seatY = 0.45) {
  if (CHAIR) return CHAIR;
  const m = new Mesher(), y = seatY;
  const W = 0xeeece3, W2 = 0xdcdad0, SH = 0xbdbbb0;   // warm white plastic (a little aged, so the floodlight does not burn it to paper), a greyer white in the recesses
  // --- the seat: a slab, slightly dished (a front lip, a raised back edge), moulded slots running front to back
  m.box(0.45, 0.032, 0.43, { y: y - 0.016, z: 0.005, color: W, color2: 0xffffff, grad: 0.18 });
  m.cyl(0.02, 0.02, 0.45, 10, { y: y - 0.014, z: 0.225, rz: PI / 2, color: W, color2: 0xffffff, grad: 0.1 });        // the rolled front lip
  m.cyl(0.016, 0.016, 0.45, 8, { y: y - 0.006, z: -0.205, rz: PI / 2, color: W, grad: 0.1 });                          // the back edge
  for (const sx of [-1, 1]) m.cyl(0.013, 0.013, 0.4, 8, { x: sx * 0.222, y: y - 0.008, z: 0.0, rx: PI / 2, color: W, grad: 0.1 }); // the rolled side edges
  for (let i = -3; i <= 3; i++) m.box(0.022, 0.004, 0.27, { x: i * 0.055, y: y + 0.0005, z: 0.02, color: SH, grad: 0 }); // seat slots (dark grooves)
  m.box(0.43, 0.03, 0.43, { y: y - 0.045, z: 0.0, color: W2, grad: 0.35 });                                           // the apron under the seat
  // --- legs: splayed, tapering, with a stretcher each way
  const legs = [[-0.19, 0.18], [0.19, 0.18], [-0.2, -0.19], [0.2, -0.19]];
  for (const [x, z] of legs) { m.rod([x, y - 0.045, z], [x * 1.18, 0, z * 1.14], 0.0255, { color: W, grad: 0.4, seg: 8 });
    m.rod([x * 1.03, y - 0.05, z * 1.03 + Math.sign(z) * 0.012], [x * 1.19, 0.03, z * 1.15 + Math.sign(z) * 0.012], 0.0075, { color: W2, grad: 0.3, seg: 4 }); } // the moulded rib down the outside of each leg
  for (const [x, z] of legs) m.cyl(0.031, 0.029, 0.016, 8, { x: x * 1.18, y: 0.008, z: z * 1.14, color: 0x6a6a68, grad: 0 }); // rubber feet
  m.rod([-0.215, 0.17, 0.2], [0.215, 0.17, 0.2], 0.016, { color: W2, grad: 0.3, seg: 6 });
  m.rod([-0.225, 0.17, -0.21], [0.225, 0.17, -0.21], 0.014, { color: W2, grad: 0.3, seg: 6 });
  m.rod([-0.205, 0.17, 0.2], [-0.21, 0.17, -0.2], 0.013, { color: W2, grad: 0.3, seg: 6 });
  m.rod([0.205, 0.17, 0.2], [0.21, 0.17, -0.2], 0.013, { color: W2, grad: 0.3, seg: 6 });
  // --- the back: two posts that lean back, a rolled rail on top, five curved slats between them
  const R = 0.42, cz = 0.19, arc = 1.1;          // the panel is an arc of a circle of radius 0.42 whose centre is 0.19 ahead
  for (const sx of [-1, 1]) m.rod([sx * 0.218, y - 0.02, -0.2], [sx * 0.222, y + 0.485, -0.242], 0.0245, { color: W, grad: 0.15, seg: 8 });
  const nSlat = 5, y0 = y + 0.13, y1 = y + 0.455, sh = 0.046;
  for (let s = 0; s < nSlat; s++) {
    const yc = y0 + (y1 - y0) * (s / (nSlat - 1)) - (s === nSlat - 1 ? 0.0 : 0);
    const seg = 7;
    for (let k = 0; k < seg; k++) {
      const a = (k + 0.5) / seg * arc - arc / 2;               // angle about the arc's centre (0 = straight behind)
      const x = Math.sin(a) * R, z = cz - Math.cos(a) * R;
      // the panel leans back a touch with height
      const lean = (yc - y) * 0.09;
      // a slat is a flattened six-sided tube, open at the ends (smooth normals: it catches the light like moulded plastic, where a box was a plank); same triangles as the box
      m.add(new THREE.CylinderGeometry(1, 1, (arc / seg) * R * 1.05, 6, 1, true), { x, y: yc, z: z - lean, ry: -a, rx: -0.1, rz: PI / 2, sx: sh * 0.5, sz: 0.0115, color: W, grad: 0 });
    }
  }
  // the rolled top rail: a thick tube following the arc
  const rail = 18;
  for (let k = 0; k < rail; k++) {
    const a0 = (k / rail) * arc - arc / 2, a1 = ((k + 1) / rail) * arc - arc / 2;
    const p0 = [Math.sin(a0) * R, y + 0.49, cz - Math.cos(a0) * R - 0.049], p1 = [Math.sin(a1) * R, y + 0.49, cz - Math.cos(a1) * R - 0.049];
    m.rod(p0, p1, 0.0215, { color: 0xf6f4ec, grad: 0, seg: 6 });
  }
  // two upright ribs behind the slats keep them together
  for (const a of [-0.28, 0.28]) m.box(0.02, 0.4, 0.018, { x: Math.sin(a) * (R + 0.012), y: y + 0.3, z: cz - Math.cos(a) * (R + 0.012) - 0.046, ry: -a, color: W2, grad: 0.2 });
  CHAIR = markShared(m.build());
  return CHAIR;
}

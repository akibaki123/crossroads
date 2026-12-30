// ROOM VERSION A, slot `tv`: the old CRT television. A walnut-veneer cabinet with a dark front, a deep recessed tube glass on the left, the control
// strip on the right (speaker slats, two chunky knobs, push buttons, a made-up badge), a tapered rear, little feet and rabbit-ear antennae.
// (The rabbit ears are low: the set stands in the top niche of the wall unit.) Origin on the floor under the middle of it, facing +z. Marker `screen` ({ w, h } in metres, facing +z) sits 1.5 mm in front of the glass.
import { marker, PI } from './util.js';

export function buildTv(THREE, kit) {
  const g = new THREE.Group(); g.name = 'tv';
  const m = new kit.Mesher();
  const FY = 0.035, BH = 0.43, BW = 0.64, ZF = 0.19;          // the cabinet: from y 0.035, 0.43 high, 0.64 wide, front face at z 0.21
  const SX = -0.1, SW = 0.38, SH = 0.285, SY = FY + 0.225;  // the screen: x centre, size, y centre
  const WOOD = 0x6e4329, WOOD2 = 0x865533, FRONT = 0x4d463d, DARK = 0x15161a, CHROME = 0xcfcac0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(0.05, FY, 0.04, { x: sx * 0.26, y: FY / 2, z: sz * 0.14, color: 0x1e1610, grad: 0 });
  // the cabinet shell: a front block, wood top, sides, and the back tapering down to the tube's neck
  m.box(BW, BH, 0.27, { y: FY + BH / 2, z: ZF - 0.135, color: WOOD, color2: WOOD2, grad: 0.2 });
  m.box(BW + 0.012, 0.014, 0.28, { y: FY + BH + 0.002, z: ZF - 0.14, color: WOOD2, grad: 0 });          // the top's lip
  m.box(BW - 0.07, BH - 0.07, 0.14, { y: FY + BH / 2 - 0.01, z: -0.05, color: 0x2a2420, color2: 0x35302a, grad: 0.2 });
  m.box(0.34, 0.26, 0.1, { y: FY + BH / 2 - 0.02, z: -0.14, color: 0x1f1b18, grad: 0.2 });
  m.cyl(0.07, 0.07, 0.07, 8, { y: FY + BH / 2 - 0.02, z: -0.17, rx: PI / 2, color: 0x141210, grad: 0 });
  for (let i = 0; i < 6; i++) m.box(0.2, 0.008, 0.004, { x: 0.0, y: FY + 0.06 + i * 0.045, z: -0.1915, color: 0x0c0a08, grad: 0 });      // the vent slots on the back
  // the front: a dark plate, a deep bezel round the glass, the glass set back
  m.box(BW - 0.02, BH - 0.02, 0.012, { y: FY + BH / 2, z: ZF - 0.002, color: FRONT, color2: 0x625a4e, grad: 0.15 });
  const bz = ZF + 0.006;
  m.box(SW + 0.07, 0.04, 0.02, { x: SX, y: SY + SH / 2 + 0.02, z: bz, color: DARK, grad: 0 }); m.box(SW + 0.07, 0.04, 0.02, { x: SX, y: SY - SH / 2 - 0.02, z: bz, color: DARK, grad: 0 });
  for (const s of [-1, 1]) m.box(0.04, SH + 0.04, 0.02, { x: SX + s * (SW / 2 + 0.015), y: SY, z: bz, color: DARK, grad: 0 });
  m.box(SW, SH, 0.002, { x: SX, y: SY, z: ZF + 0.0055, color: 0x1b2420, color2: 0x2d3a34, grad: 0.1 });   // the glass (the derby is drawn over it)
  // the control strip: silver plate, speaker slats on top, a tuning dial window, two knobs, four push buttons, a badge
  const cx = 0.21, cw = 0.17;
  m.box(cw, BH - 0.07, 0.006, { x: cx, y: FY + BH / 2, z: bz, color: 0x8c867a, color2: 0xa8a294, grad: 0.15 });
  for (let i = 0; i < 6; i++) m.box(cw - 0.04, 0.007, 0.004, { x: cx, y: FY + BH - 0.07 - i * 0.017, z: bz + 0.004, color: 0x26231f, grad: 0 });
  m.box(cw - 0.04, 0.03, 0.004, { x: cx, y: FY + 0.235, z: bz + 0.004, color: 0x1c2a2a, color2: 0x3b5a4e, grad: 0.1 });
  for (const sx of [-1, 1]) { const kx = cx + sx * 0.04, ky = FY + 0.17;
    m.cyl(0.026, 0.03, 0.028, 10, { x: kx, y: ky, z: bz + 0.015, rx: PI / 2, color: 0x1e1a16, grad: 0 }); m.cyl(0.02, 0.02, 0.006, 10, { x: kx, y: ky, z: bz + 0.031, rx: PI / 2, color: CHROME, grad: 0 });
    m.box(0.004, 0.026, 0.004, { x: kx, y: ky + 0.006, z: bz + 0.035, color: 0x1e1a16, grad: 0 }); }
  for (let i = 0; i < 4; i++) m.box(0.026, 0.02, 0.01, { x: cx - 0.054 + i * 0.036, y: FY + 0.09, z: bz + 0.007, color: i === 0 ? 0xc0392b : 0x3a3630, grad: 0 });
  m.box(0.07, 0.014, 0.004, { x: cx, y: FY + 0.05, z: bz + 0.004, color: 0xd9ae4a, grad: 0 });            // the made-up badge
  m.sphere(0.006, { x: cx + 0.07, y: FY + 0.275, z: bz + 0.006, color: 0xff3a2a, grad: 0 }, 5, 4);          // the red standby light
  // the rabbit ears: a little dome, two thin chrome rods in a V with a ball on each tip
  m.sphere(0.035, { x: 0.17, y: FY + BH + 0.01, z: -0.02, sy: 0.55, color: 0x2a2420, grad: 0 }, 8, 4);
  for (const s of [-1, 1]) { const a = [0.17, FY + BH + 0.02, -0.02], b = [0.17 + s * 0.12, FY + BH + 0.04, -0.06]; m.rod(a, b, 0.0035, { color: CHROME, grad: 0, seg: 4 }); m.sphere(0.008, { x: b[0], y: b[1], z: b[2], color: CHROME, grad: 0 }, 5, 4); }
  const mesh = new THREE.Mesh(m.build(), kit.lambert()); mesh.name = 'tv'; g.add(mesh);
  marker(THREE, g, 'screen', SX, SY, ZF + 0.008, { w: SW, h: SH });
  return g;
}

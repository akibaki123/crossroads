// C / door (walls round): a real flat's front-room door, closed, with its casing, mounted on a plain wall. 1.3 x 0.12 x 2.3, origin the bottom
// centre of the casing on the floor, z = 0 is the wall, faces +z. His word on today's door: "dogshit ... fix the door it looks bad".
// So: a walnut-veneer door with real grain, a raised panel below and a tall ribbed frosted-glass window above that glows warm (the hall's
// lamp is on behind it, with the blur of a coat on a peg), beading round the glass, a casing with plinth blocks and a corbelled cornice,
// brass hinges, a lever handle on a long plate with a key left in the lock on a wooden tag, a brass kick plate, and a carrier bag of
// carrier bags knotted on the handle. Meshes: wood (vertex colour), leaf grain, glass glow = 3.
import { PI, ext, shade, tex } from './util.js';
import { grainTex, bentRod, taperRod } from './wall-util.js';

const WAL = 0x7a4a26, WAL_L = 0x93603a, BRASS = 0xc9a24a, BRASS_D = 0x8a6a28;

function leafTex(x, w, h) { grainTex(x, w, h, '#8c5a2e', 'rgba(52,26,8,0.24)', 7); }
function glassTexFn(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.55, '#f6d98c'); g.addColorStop(1, '#e8c070'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  // the hall behind it: a coat on a peg and a round hat, blurred (frosted glass hides detail, not shapes)
  x.filter = 'blur(9px)'; x.fillStyle = 'rgba(70,42,24,0.5)'; x.fillRect(w * 0.18, h * 0.12, w * 0.3, h * 0.78); x.beginPath(); x.ellipse(w * 0.74, h * 0.2, w * 0.13, h * 0.05, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(120,70,40,0.3)'; x.fillRect(w * 0.6, h * 0.5, w * 0.2, h * 0.4); x.filter = 'none';
  // the ribs: vertical flutes, each one lit on one side and shaded on the other
  const n = 18, rw = w / n;
  for (let i = 0; i < n; i++) { const lg = x.createLinearGradient(i * rw, 0, (i + 1) * rw, 0); lg.addColorStop(0, 'rgba(255,255,230,0.32)'); lg.addColorStop(0.45, 'rgba(255,255,230,0)'); lg.addColorStop(0.55, 'rgba(110,70,20,0)'); lg.addColorStop(1, 'rgba(110,70,20,0.32)'); x.fillStyle = lg; x.fillRect(i * rw, 0, rw, h); x.fillStyle = 'rgba(90,55,20,0.28)'; x.fillRect(i * rw - 1, 0, 2, h); }
  let s = 5; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,240,${0.05 + rn() * 0.08})`; x.fillRect(rn() * w, rn() * h, 1 + rn() * 2, 4 + rn() * 14); }
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'door_c';
  const m = new kit.Mesher();
  const LW = 0.43, LT = 2.06;                                 // the leaf: x -0.43..0.43, y 0.02..2.06
  const ZL = 0.042;                                           // the leaf's front plane
  // ---------------------------------------------------------------- the casing
  ext(m, LW, 0, 0, LW + 0.1, 2.16, 0.07, { color: WAL, color2: WAL_L, grad: 0.15 }); ext(m, -LW - 0.1, 0, 0, -LW, 2.16, 0.07, { color: WAL, color2: WAL_L, grad: 0.15 });
  ext(m, -LW - 0.1, LT, 0, LW + 0.1, 2.16, 0.07, { color: WAL, color2: WAL_L, grad: 0.15 });
  for (const sg of [-1, 1]) { m.box(0.13, 0.13, 0.082, { x: sg * (LW + 0.05), y: 0.065, z: 0.041, color: shade(WAL, 1.1), color2: WAL_L, grad: 0.1 }); m.box(0.115, 0.012, 0.086, { x: sg * (LW + 0.05), y: 0.134, z: 0.043, color: shade(WAL, 0.85), grad: 0 }); }   // plinth blocks
  // the inside edge: a thin liner so the leaf sits in a rebate
  ext(m, LW - 0.004, 0.0, 0.0, LW + 0.0, LT, 0.056, { color: 0x4a2a14, grad: 0 }); ext(m, -LW, 0.0, 0.0, -LW + 0.004, LT, 0.056, { color: 0x4a2a14, grad: 0 }); ext(m, -LW, LT - 0.004, 0, LW, LT, 0.056, { color: 0x4a2a14, grad: 0 });
  // the cornice: a cap over the head board, then a thin bevel, two corbels under
  ext(m, -LW - 0.17, 2.16, 0, LW + 0.17, 2.205, 0.1, { color: shade(WAL, 1.05), color2: WAL_L, grad: 0.15 }); ext(m, -LW - 0.14, 2.205, 0, LW + 0.14, 2.235, 0.085, { color: shade(WAL, 0.9), color2: WAL, grad: 0.1 });
  ext(m, -LW - 0.12, 2.235, 0, LW + 0.12, 2.255, 0.07, { color: shade(WAL, 0.8), grad: 0 });
  for (const sg of [-1, 1]) { m.box(0.05, 0.05, 0.075, { x: sg * (LW + 0.14), y: 2.135, z: 0.045, color: shade(WAL, 0.9), grad: 0.1 }); m.box(0.035, 0.03, 0.07, { x: sg * (LW + 0.14), y: 2.1, z: 0.045, color: shade(WAL, 0.8), grad: 0 }); }
  // ---------------------------------------------------------------- the leaf: stiles and panels in front of the grain sheet
  // the lower raised panel (x +-0.29, y 0.3..0.98): a frame of steps
  const px = 0.29;
  ext(m, -px - 0.03, 0.27, ZL, px + 0.03, 1.01, ZL + 0.007, { color: shade(WAL, 0.78), grad: 0 });            // the groove round it
  ext(m, -px, 0.3, ZL, px, 0.98, ZL + 0.012, { color: WAL, color2: WAL_L, grad: 0.15 });
  ext(m, -px + 0.045, 0.345, ZL + 0.012, px - 0.045, 0.935, ZL + 0.02, { color: shade(WAL, 1.12), color2: shade(WAL_L, 1.1), grad: 0.15 });   // the raised field
  // the glass opening (x +-0.27, y 1.12..1.92) in a beaded frame
  const GX = 0.27, G0 = 1.12, G1 = 1.92;
  ext(m, -GX - 0.04, G0 - 0.04, ZL, GX + 0.04, G0, ZL + 0.014, { color: WAL, grad: 0.1 }); ext(m, -GX - 0.04, G1, ZL, GX + 0.04, G1 + 0.04, ZL + 0.014, { color: WAL, color2: WAL_L, grad: 0.1 });
  ext(m, -GX - 0.04, G0, ZL, -GX, G1, ZL + 0.014, { color: WAL, grad: 0.1 }); ext(m, GX, G0, ZL, GX + 0.04, G1, ZL + 0.014, { color: WAL, grad: 0.1 });
  const B = 0.018;                                                                                              // the beading: a rounded strip in a lighter wood
  ext(m, -GX, G0, ZL + 0.014, GX, G0 + B, ZL + 0.03, { color: WAL_L, grad: 0 }); ext(m, -GX, G1 - B, ZL + 0.014, GX, G1, ZL + 0.03, { color: WAL_L, grad: 0 });
  ext(m, -GX, G0 + B, ZL + 0.014, -GX + B, G1 - B, ZL + 0.03, { color: WAL_L, grad: 0 }); ext(m, GX - B, G0 + B, ZL + 0.014, GX, G1 - B, ZL + 0.03, { color: WAL_L, grad: 0 });
  // the kick plate: brass, four screws
  ext(m, -LW + 0.02, 0.02, ZL, LW - 0.02, 0.19, ZL + 0.004, { color: BRASS, color2: 0xe6c66a, grad: 0.2 });
  for (const [x, y] of [[-0.38, 0.04], [0.38, 0.04], [-0.38, 0.17], [0.38, 0.17]]) m.cyl(0.006, 0.006, 0.003, 6, { x, y, z: ZL + 0.0055, rx: PI / 2, color: BRASS_D, grad: 0 });
  // three hinges on the left (the knuckle, two leaves)
  for (const y of [0.3, 1.06, 1.84]) { m.cyl(0.0085, 0.0085, 0.1, 8, { x: -LW - 0.002, y, z: 0.052, color: BRASS, color2: 0xe6c66a, grad: 0.2 }); m.box(0.05, 0.1, 0.004, { x: -LW + 0.026, y, z: ZL + 0.003, color: BRASS_D, grad: 0.1 }); m.box(0.016, 0.1, 0.004, { x: -LW - 0.012, y, z: 0.058, color: BRASS_D, grad: 0.1 }); }
  // ---------------------------------------------------------------- the lock side: a long brass plate, a lever, the key in the lock on a wooden tag
  const HX = LW - 0.1, HY = 1.02, HZ = ZL + 0.004;
  ext(m, HX - 0.024, HY - 0.15, HZ, HX + 0.024, HY + 0.15, HZ + 0.005, { color: BRASS, color2: 0xe6c66a, grad: 0.25 });
  for (const dy of [0.12, -0.12]) m.cyl(0.0055, 0.0055, 0.003, 6, { x: HX, y: HY + dy, z: HZ + 0.0065, rx: PI / 2, color: BRASS_D, grad: 0 });
  m.cyl(0.02, 0.02, 0.014, 12, { x: HX, y: HY, z: HZ + 0.012, rx: PI / 2, color: BRASS, color2: 0xe6c66a, grad: 0.2 });
  bentRod(THREE, m, [[HX, HY, HZ + 0.03], [HX, HY, HZ + 0.05], [HX - 0.07, HY - 0.003, HZ + 0.052], [HX - 0.13, HY - 0.012, HZ + 0.05]], 0.0085, 0.0085, { color: BRASS, color2: 0xe6c66a, grad: 0.15, seg: 8 }); m.sphere(0.012, { x: HX - 0.13, y: HY - 0.012, z: HZ + 0.05, color: BRASS, color2: 0xe6c66a }, 8, 6);
  m.box(0.014, 0.034, 0.003, { x: HX, y: HY - 0.09, z: HZ + 0.0075, color: 0x1a1008, grad: 0 }); m.cyl(0.008, 0.008, 0.003, 8, { x: HX, y: HY - 0.07, z: HZ + 0.0075, rx: PI / 2, color: 0x1a1008, grad: 0 });
  m.box(0.008, 0.07, 0.006, { x: HX + 0.0, y: HY - 0.075, z: HZ + 0.011, color: 0x8a8a92, grad: 0.1 }); m.box(0.032, 0.012, 0.006, { x: HX + 0.0, y: HY - 0.108, z: HZ + 0.011, color: 0x8a8a92, grad: 0 });   // the key
  m.torus(0.012, 0.0025, { x: HX, y: HY - 0.04, z: HZ + 0.012, color: 0x8a8a92, grad: 0 }, 4, 10);                                  // the key's bow
  m.rod([HX, HY - 0.04, HZ + 0.013], [HX + 0.006, HY - 0.075, HZ + 0.04], 0.0015, { color: 0x6a6a72, seg: 3 });
  m.box(0.034, 0.05, 0.008, { x: HX + 0.008, y: HY - 0.105, z: HZ + 0.046, rz: 0.2, color: 0xb0743c, grad: 0.1 });                  // a wooden tag with a hole
  // ---------------------------------------------------------------- the carrier bag of carrier bags, knotted on the lever's tip
  const BXc = HX - 0.12, top = HY - 0.015, BZ = HZ + 0.02;
  for (const dx of [-0.02, 0.012]) m.rod([BXc + dx * 0.5, top, HZ + 0.052], [BXc + dx, top - 0.07, HZ + 0.054], 0.0045, { color: 0xeeeef2, seg: 4 });   // the two handles pulled tight
  m.sphere(0.014, { x: BXc, y: top - 0.012, z: HZ + 0.056, color: 0xeeeef2, grad: 0 }, 6, 4);                                           // the knot
  const blobs = [[0, -0.20, 0.105, 0.14, 0xeeeef2], [-0.045, -0.25, 0.09, 0.115, 0x4a78c0], [0.05, -0.23, 0.09, 0.125, 0xe8e0c8], [0.01, -0.29, 0.085, 0.09, 0xd88a30], [-0.04, -0.14, 0.07, 0.09, 0xeeeef2], [0.045, -0.15, 0.07, 0.08, 0x4a78c0], [0.0, -0.33, 0.06, 0.06, 0xa8c8e0]];
  for (const [dx, dy, r, sy, c] of blobs) m.sphere(r, { x: BXc + dx, y: top + dy, z: BZ, sx: 0.9, sy: sy / r, sz: 0.4, color: c, color2: shade(c, 1.1), grad: 0.18 }, 8, 6);
  for (const [dx, dy, rz, c] of [[-0.085, -0.22, 0.6, 0xeeeef2], [0.09, -0.27, -0.7, 0xd88a30], [0.0, -0.37, 0.1, 0xeeeef2], [-0.08, -0.31, 0.5, 0x4a78c0]]) m.cone(0.022, 0.07, 4, { x: BXc + dx, y: top + dy, z: BZ + 0.0, sz: 0.4, rz, color: c, grad: 0 });   // corners and handles poking out
  for (const [dx, dy] of [[-0.03, -0.05], [0.03, -0.06]]) m.torus(0.02, 0.003, { x: BXc + dx, y: top + dy, z: BZ + 0.035, rx: 0.4, color: 0xeeeef2, grad: 0 }, 4, 8);
  const body = new THREE.Mesh(m.build(), kit.lambert()); body.name = 'door_wood'; g.add(body);
  // the leaf's grain sheet (behind the panels), and the glass
  const lm = new kit.Mesher(); const lp = new THREE.PlaneGeometry(2 * LW, LT - 0.02); lp.translate(0, 0.02 + (LT - 0.02) / 2, ZL - 0.0005); lm.add(lp, { color: 0xffffff, grad: 0 });
  const leaf = new THREE.Mesh(lm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 256, 512, leafTex, null), vertexColors: true })); leaf.name = 'door_leaf'; g.add(leaf);
  const gm = new kit.Mesher(); const gp = new THREE.PlaneGeometry(2 * GX, G1 - G0); gp.translate(0, (G0 + G1) / 2, ZL + 0.0012); gm.add(gp, { color: 0xffffff, grad: 0 });
  const glass = new THREE.Mesh(gm.build(), new THREE.MeshBasicMaterial({ map: tex(THREE, kit, 256, 400, glassTexFn, null), vertexColors: true, fog: false, color: 0xe8d8b0 })); glass.name = 'door_glass'; g.add(glass);
  void taperRod;
  return g;
}

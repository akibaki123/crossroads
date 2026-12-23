// B / door: a padded front-room door, the way a 1980s Yugoslav flat padded its door with leatherette and brass studs: an oxblood quilted slab
// (the quilting is a small texture, the studs are real), a fat cream casing with a cornice cap, a brass lever, a peephole, a number plate and a door
// sill; and the bag of plastic bags hangs on the handle, stuffed, bulging, knotted. Origin: bottom centre of the casing on the floor, the wall is z = 0,
// faces +z. 1.3 wide x 0.12 deep (bag included) x 2.3 high. No hole: it is a closed door on a plain wall.
import { PI, TAU, PAL, mix } from './util.js';

export function buildDoor(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'door';
  const m = new Mesher();
  const CASE = 0xf0e4c4, CASEH = 0xfff4d8, BR = 0xe0b040, BRH = 0xfff0a0;
  const W = 0.92, H = 2.04, CW = 0.14, ZS = 0.02;               // slab width and height, casing width, the slab's front face (z)
  // ---- the casing: two jambs, a head, a cornice, and little plinth blocks at the foot
  for (const s of [-1, 1]) {
    m.box(CW, H + 0.07, 0.05, { x: s * (W / 2 + CW / 2 - 0.01), y: (H + 0.07) / 2, z: 0.025, color: CASE, color2: CASEH, grad: 0.15 });
    m.box(CW + 0.03, 0.1, 0.07, { x: s * (W / 2 + CW / 2 - 0.01), y: 0.05, z: 0.035, color: mix(CASE, 0x7a4a2a, 0.3), grad: 0.1 });   // plinth block
    m.box(0.02, H, 0.06, { x: s * (W / 2 - 0.005), y: H / 2, z: 0.03, color: mix(CASE, 0x7a4a2a, 0.15), grad: 0 });   // the moulding on the inner edge
  }
  m.box(W + CW * 2 - 0.02, 0.13, 0.05, { x: 0, y: H + 0.065, z: 0.025, color: CASE, color2: CASEH, grad: 0.15 });
  m.box(W + CW * 2 + 0.06, 0.05, 0.085, { x: 0, y: H + 0.155, z: 0.0425, color: CASEH, color2: 0xfffaea, grad: 0.1 });         // the cornice, overhanging
  m.box(W + CW * 2 + 0.02, 0.035, 0.075, { x: 0, y: H + 0.115, z: 0.0375, color: mix(CASE, 0x9a6a3a, 0.25), grad: 0 });
  m.box(W, 0.03, 0.07, { x: 0, y: 0.015, z: 0.035, color: 0x7a7468, grad: 0.1 });                                              // the threshold
  // ---- the slab itself: a dark board behind, the quilted face on top (the texture), a rim of wood showing
  m.box(W, H - 0.04, 0.04, { x: 0, y: H / 2 + 0.01, z: 0.02, color: 0x5a1218, color2: 0x7a1c24, grad: 0.3 });
  // brass studs at the seams' crossings (the texture's lattice below: crossings at (i, j) with i + j even), the edge ones make a trim
  const cols = 5, rows = 11, QW = W - 0.02, QH = H - 0.08, qy0 = 0.05;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { if ((i + j) % 2 || i === 0 || i === cols || j === 0 || j === rows) continue; m.sphere(0.0185, { x: (i / cols - 0.5) * QW, y: qy0 + (1 - j / rows) * QH, z: 0.058, sz: 0.7, color: BR, color2: BRH, grad: 0.1 }, 5, 3); }
  // ---- the lever handle on a long brass plate, a lock keyhole plate and a peephole with a big brass ring
  const hy = 1.02, hx = W / 2 - 0.1;
  m.box(0.055, 0.2, 0.01, { x: hx, y: hy, z: 0.062, color: BR, color2: BRH, grad: 0.2 });
  m.cyl(0.02, 0.02, 0.025, 8, { x: hx, y: hy + 0.03, z: 0.075, rx: PI / 2, color: BR, color2: BRH, grad: 0.1 });
  m.box(0.14, 0.026, 0.026, { x: hx - 0.06, y: hy + 0.03, z: 0.088, color: BR, color2: BRH, grad: 0.1 });                        // the lever, pointing to the hinge side
  m.sphere(0.017, { x: hx - 0.13, y: hy + 0.03, z: 0.088, color: BR, color2: BRH, grad: 0.1 }, 6, 4);
  m.cyl(0.009, 0.009, 0.012, 6, { x: hx, y: hy - 0.04, z: 0.068, rx: PI / 2, color: 0x2a1a10, grad: 0 });
  m.torus(0.028, 0.008, { x: 0, y: 1.58, z: 0.066, color: BR, color2: BRH, grad: 0 }, 5, 10);                                    // the peephole
  m.cyl(0.02, 0.02, 0.01, 8, { x: 0, y: 1.58, z: 0.064, rx: PI / 2, color: 0x181c20, grad: 0 });
  // the number plate: a little brass sign, and a bell button with a tiny cream plate
  m.box(0.17, 0.08, 0.01, { x: 0, y: 1.78, z: 0.063, color: BR, color2: BRH, grad: 0.2 });
  m.box(0.05, 0.05, 0.01, { x: W / 2 + CW / 2, y: 1.2, z: 0.055, color: 0xf0ead8, grad: 0 }); m.cyl(0.013, 0.013, 0.012, 8, { x: W / 2 + CW / 2, y: 1.2, z: 0.064, rx: PI / 2, color: 0xe08030, grad: 0 });
  // a draught strip at the foot: a brown rubber bar
  m.box(W - 0.04, 0.04, 0.012, { x: 0, y: 0.06, z: 0.046, color: 0x3a2a20, grad: 0 });
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));

  // ---- the quilting and the number "14": one textured plane in front of the slab (diamond pillows, a stitched shine)
  const q = canvasTex(256, 512, (x, w, h) => {
    x.fillStyle = '#4a0c14'; x.fillRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows;
    for (let j = -1; j <= rows + 1; j++) for (let i = -1; i <= cols + 1; i++) {
      if ((i + j) % 2 === 0) continue;                                                     // pillows sit between the crossings
      const px = i * cw, py = j * ch;
      const gr = x.createRadialGradient(px - cw * 0.12, py - ch * 0.18, 2, px, py, ch * 0.95);
      gr.addColorStop(0, '#e0606a'); gr.addColorStop(0.45, '#b02a36'); gr.addColorStop(1, '#6a1018');
      x.fillStyle = gr; x.beginPath(); x.moveTo(px, py - ch * 0.94); x.lineTo(px + cw * 0.94, py); x.lineTo(px, py + ch * 0.94); x.lineTo(px - cw * 0.94, py); x.closePath(); x.fill();
    }
  });
  const qm = new Mesher(); qm.plane(W - 0.02, H - 0.08, { x: 0, y: 0.05 + (H - 0.08) / 2, z: 0.0405, color: 0xffffff, grad: 0 });
  const qmesh = new THREE.Mesh(qm.build(), lambert({ map: q })); qmesh.name = 'quilting'; g.add(qmesh);
  // the number plate's digits
  const nt = canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#e0b040'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a2a10'; x.font = 'bold 44px Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('14', w / 2, h / 2 + 2); x.strokeStyle = '#8a5a10'; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4); });
  const nm = new Mesher(); nm.plane(0.16, 0.07, { x: 0, y: 1.78, z: 0.0685, color: 0xffffff, grad: 0 });
  const nmesh = new THREE.Mesh(nm.build(), lambert({ map: nt })); nmesh.name = 'number'; g.add(nmesh);

  // ---- the bag of bags: hangs from the lever's tip, a fat white carrier stuffed with lumpy bags, handles knotted over the lever
  const b = new Mesher(), bx = hx - 0.12, bz = 0.084, T = 0.3;
  // two white handle loops over the lever's tip, knotted
  for (const s of [-1, 1]) b.torus(0.026, 0.006, { x: bx + s * 0.012, y: hy - 0.005, z: bz, rz: s * 0.2, color: 0xf0f0e8, grad: 0 }, 4, 10);
  // the sack: a tall white plastic bag, bulging at the belly and gathered at the neck; the lumps inside show as bumps of every colour
  b.sphere(0.1, { x: bx, y: hy - 0.21, z: bz, sx: 0.95, sy: 1.75, sz: T, color: 0xf6f2e6, color2: 0xffffff, grad: 0.25 }, 9, 7);
  b.cone(0.05, 0.1, 7, { x: bx, y: hy - 0.05, z: bz, sz: 0.45, color: 0xf6f2e6, grad: 0 });
  const lumps = [[-0.06, -0.17, 0.065, 0x3a78c8], [0.06, -0.2, 0.06, 0xd83a3a], [-0.02, -0.28, 0.06, 0xe8c030], [0.045, -0.31, 0.045, 0x3aa860], [-0.065, -0.3, 0.045, 0xe86aa8], [0.0, -0.12, 0.05, 0x7a4ac8]];
  for (const [dx, dy, r, c] of lumps) b.sphere(r, { x: bx + dx, y: hy + dy, z: bz + 0.008, sz: T * 1.1, color: c, color2: mix(c, 0xffffff, 0.35), grad: 0.15 }, 6, 5);
  // the stuffing that spills out of the neck: crumpled coloured bags pushing up between the handles
  for (const [dx, dy, r, c] of [[-0.03, -0.035, 0.032, 0xd83a3a], [0.03, -0.045, 0.03, 0x3a78c8], [0.0, -0.065, 0.036, 0xe8c030]]) b.sphere(r, { x: bx + dx, y: hy + dy, z: bz + 0.006, sz: 0.5, color: c, color2: mix(c, 0xffffff, 0.35), grad: 0 }, 6, 4);
  g.add(new THREE.Mesh(b.build(), lambert({ side: THREE.DoubleSide })));
  return g;
}

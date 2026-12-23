// ROOM VERSION A, slot `door`: a front-room door of a 1980s Yugoslav flat, closed, with its casing and the bag of plastic bags on its handle.
// Walnut-veneer leaf (a grain texture, a recessed lower panel), a tall ribbed frosted-glass window in the upper half lit warm from the hall,
// a flat veneered casing (two jambs, a header with a cap), brass hinges, a brass lever with its rose and keyhole plate, and the bag of bags.
// 1.12 wide (casing outer) x 0.125 deep x 2.14 high. Origin: the bottom centre of the casing on the floor, back on the wall (z = 0), facing +z.
// Meshes: door (vertex colours: casing, beads, brass, the bag), leaf (veneer texture), glass (ribbed frosted glass, a dim unlit glow).
import { rng, TAU, PI } from './util.js';

const LW = 0.86, LH = 2.03, LY = 0.014;       // the leaf: width, height, gap above the floor
const GX0 = -0.3, GX1 = 0.3, GY0 = 1.0, GY1 = 1.9;   // the glass opening in the leaf (leaf frame: x centred, y from the floor)

function veneerTex(kit) {
  return kit.canvasTex(256, 512, (x, w, h) => {
    const R = rng(21);
    x.fillStyle = '#9a6238'; x.fillRect(0, 0, w, h);
    // long grain streaks, a little darker and lighter, wavy
    for (let i = 0; i < 160; i++) {
      const px = R() * w, a = R() < 0.5 ? 'rgba(60,28,10,' : 'rgba(205,150,95,';
      x.strokeStyle = a + (0.08 + R() * 0.16) + ')'; x.lineWidth = 0.6 + R() * 1.8;
      x.beginPath(); x.moveTo(px, 0); for (let y = 0; y <= h; y += 64) x.lineTo(px + Math.sin(y * 0.02 + i) * (1 + R() * 3), y); x.stroke();
    }
    // two cathedral figures in the grain
    for (const [cx, cy] of [[70, 330], [190, 440]]) for (let k = 1; k < 6; k++) { x.strokeStyle = 'rgba(50,22,8,0.14)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, cy, 6 * k, 26 * k, 0, PI, TAU); x.stroke(); }
    const px = (m) => m / LW * w, py = (m) => (LH - m) / LH * h;       // metres on the leaf (x from its left edge, y from the floor) -> pixels
    // the veneered rails: a darker frame line round the edge, the lower panel (a bevelled recess), the lock-rail shadow
    x.strokeStyle = 'rgba(40,18,6,0.5)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3);
    const bx0 = px(0.13), bx1 = px(LW - 0.13), by0 = py(0.97), by1 = py(0.16);
    x.fillStyle = 'rgba(70,32,12,0.26)'; x.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    x.fillStyle = 'rgba(255,215,160,0.28)'; x.fillRect(bx0, by0, bx1 - bx0, 3); x.fillRect(bx0, by0, 3, by1 - by0);
    x.fillStyle = 'rgba(30,12,2,0.45)'; x.fillRect(bx0, by1 - 3, bx1 - bx0, 3); x.fillRect(bx1 - 3, by0, 3, by1 - by0);
    // a lighter lock rail across the middle
    x.fillStyle = 'rgba(255,215,160,0.1)'; x.fillRect(0, py(1.0), w, 2);
    // a few scuffs where hands and feet have been
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(30,14,6,0.2)'; x.fillRect(px(0.1) + R() * 20, py(0.08) - R() * 6, 8 + R() * 22, 2); }
  });
}

function glassTex(kit) {
  return kit.canvasTex(128, 256, (x, w, h) => {
    // vertical ribs: each a lit gradient (bright in the middle, dim at the sides), pale warm yellow
    const n = 22, rw = w / n;
    for (let i = 0; i < n; i++) {
      const g = x.createLinearGradient(i * rw, 0, (i + 1) * rw, 0);
      g.addColorStop(0, '#9c8a58'); g.addColorStop(0.5, '#f3e2a0'); g.addColorStop(1, '#b09c64');
      x.fillStyle = g; x.fillRect(i * rw, 0, rw + 0.5, h);
    }
    const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(255,255,230,0.18)'); v.addColorStop(1, 'rgba(70,40,10,0.22)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  });
}

export function buildDoor(THREE, kit) {
  const g = new THREE.Group(); g.name = 'door';
  const m = new kit.Mesher();
  const CASE = 0x9b6a3c, CASE2 = 0xb07a48, BEAD = 0x5b3418, BRASS = 0xc99a3c, BRASS2 = 0xe6bb5a, DARK = 0x2a1a10;
  const OX = LW / 2 + 0.005;                                  // the casing's inner edge
  const cw = 0.09, top = LY + LH;                              // jamb width, the leaf's top
  // ---- the casing (a flat veneered architrave): two jambs, a header, a cap moulding, a thin inner step; its front face at z = 0.045
  for (const s of [-1, 1]) {
    m.box(cw, top + cw + 0.01, 0.04, { x: s * (OX + cw / 2), y: (top + cw + 0.01) / 2, z: 0.02, color: CASE, color2: CASE2, grad: 0.15 });
    m.box(0.012, top + 0.004, 0.012, { x: s * (OX + 0.006), y: (top + 0.004) / 2, z: 0.045, color: BEAD, grad: 0 });       // the inner step against the leaf
    m.box(0.012, top, 0.008, { x: s * (OX + cw - 0.006), y: top / 2, z: 0.0445, color: 0x7a4c28, grad: 0 });                // the groove line near the outer edge
  }
  m.box(2 * (OX + cw), cw, 0.04, { y: top + cw / 2 + 0.005, z: 0.02, color: CASE, color2: CASE2, grad: 0.1 });
  m.box(2 * (OX + cw) + 0.04, 0.028, 0.06, { y: top + cw + 0.016, z: 0.03, color: 0xa87444, color2: 0xbb8450, grad: 0.1 });     // the cap
  m.box(2 * OX + 0.02, 0.012, 0.012, { y: top + 0.006, z: 0.045, color: BEAD, grad: 0 });
  // ---- the leaf: its body (the veneer face is a textured mesh over it), its edge visible in the casing's step
  m.box(LW, LH, 0.028, { y: LY + LH / 2, z: 0.014, color: 0x7a4a28, color2: 0x8a5a30, grad: 0.15 });
  m.box(LW + 0.012, 0.03, 0.036, { y: LY + 0.015, z: 0.018, color: 0x5a3416, grad: 0 });                                    // a worn kick strip at the foot
  // ---- the glass's frame: four beads, a mullion down the middle, a sill
  const gw = GX1 - GX0, gh = GY1 - GY0, gcx = (GX0 + GX1) / 2, gcy = (GY0 + GY1) / 2;
  for (const s of [-1, 1]) m.box(0.03, gh + 0.03, 0.016, { x: gcx + s * (gw / 2 + 0.005), y: gcy, z: 0.036, color: BEAD, color2: 0x6b4020, grad: 0.1 });
  for (const s of [-1, 1]) m.box(gw + 0.06, 0.03, 0.016, { x: gcx, y: gcy + s * (gh / 2 + 0.005), z: 0.036, color: BEAD, color2: 0x6b4020, grad: 0.1 });
  m.box(0.035, gh, 0.014, { x: gcx, y: gcy, z: 0.034, color: 0x6b4020, color2: 0x7c4c28, grad: 0.1 });
  // ---- hinges: three brass barrels on the left edge
  for (const hy of [0.3, 1.0, 1.75]) { m.cyl(0.008, 0.008, 0.09, 6, { x: -OX + 0.0, y: hy, z: 0.047, color: BRASS, color2: BRASS2, grad: 0.1 }); m.box(0.026, 0.09, 0.004, { x: -OX + 0.012, y: hy, z: 0.034, color: BRASS, grad: 0 }); }
  // ---- the handle: a brass rose, the lever pointing at the hinge side (-x), a keyhole plate below
  const hx = 0.33, hy = 1.0;
  m.box(0.045, 0.2, 0.006, { x: hx, y: hy - 0.02, z: 0.034, color: BRASS, color2: BRASS2, grad: 0.1 });                       // the long back plate
  m.cyl(0.026, 0.026, 0.014, 14, { x: hx, y: hy, z: 0.04, rx: PI / 2, color: BRASS, color2: BRASS2, grad: 0.1 });            // the rose
  m.cyl(0.008, 0.008, 0.03, 8, { x: hx, y: hy, z: 0.058, rx: PI / 2, color: BRASS, grad: 0 });                                // the spindle
  m.cyl(0.0085, 0.0085, 0.13, 8, { x: hx - 0.065, y: hy, z: 0.072, rz: PI / 2, color: BRASS, color2: BRASS2, grad: 0.1 });  // the lever
  m.sphere(0.0105, { x: hx - 0.131, y: hy, z: 0.072, color: BRASS2, grad: 0 }, 8, 5);
  m.sphere(0.0105, { x: hx, y: hy, z: 0.072, color: BRASS, grad: 0 }, 8, 5);
  m.box(0.016, 0.034, 0.004, { x: hx, y: hy - 0.07, z: 0.038, color: DARK, grad: 0 });                                       // the keyhole slot
  // ---- the bag full of plastic bags, hanging on the lever: a lumpy sack made of several squashed bags (white, blue, red, yellow, green), the loops
  // of all of them tied over the lever. It hangs against the door (z from about 0.045 to 0.12).
  const bx = hx - 0.07, by = hy - 0.15, bz = 0.076;
  const lump = (dx, dy, dz, rx, ry, rz, col, col2) => m.sphere(1, { x: bx + dx, y: by + dy, z: bz + dz, sx: rx, sy: ry, sz: rz, color: col, color2: col2 || col, grad: 0.22 }, 9, 6);
  lump(0, 0, 0, 0.085, 0.125, 0.034, 0xe9ecef, 0xf6f7f8);                              // the main white bag
  lump(-0.04, -0.035, 0.012, 0.05, 0.08, 0.03, 0x2f6ab0, 0x5b8fd0);                     // a blue one bulging out low left
  lump(0.045, -0.03, 0.01, 0.045, 0.075, 0.03, 0xc0392b, 0xe0574a);                      // a red one low right
  lump(0.0, 0.05, 0.012, 0.045, 0.05, 0.028, 0xe0b030, 0xf3cd58);                       // a yellow one up top
  lump(0.015, -0.075, 0.016, 0.04, 0.04, 0.026, 0x3a8a4c, 0x5eb070);                    // a green one at the bottom
  lump(-0.055, 0.045, 0.006, 0.028, 0.05, 0.024, 0xd9a0b0, 0xefc0cc);                   // a small pink one
  // the knotted tops and the loops over the lever
  m.sphere(0.022, { x: bx + 0.005, y: by + 0.135, z: bz - 0.008, sy: 0.8, color: 0xdfe3e6, grad: 0.1 }, 7, 5);
  m.rod([bx + 0.005, by + 0.14, bz - 0.01], [hx - 0.04, hy + 0.012, 0.072], 0.006, { color: 0xdfe3e6, seg: 4, grad: 0 });
  m.rod([bx + 0.005, by + 0.14, bz - 0.01], [hx - 0.095, hy + 0.012, 0.072], 0.006, { color: 0xe9ecef, seg: 4, grad: 0 });
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'door' }));

  // ---- the leaf's face: the veneer texture over a flat plate with the glass opening cut out (z = 0.03)
  const shape = new THREE.Shape(); shape.moveTo(-LW / 2, LY); shape.lineTo(LW / 2, LY); shape.lineTo(LW / 2, LY + LH); shape.lineTo(-LW / 2, LY + LH); shape.closePath();
  const hole = new THREE.Path(); hole.moveTo(GX0, GY0); hole.lineTo(GX0, GY1); hole.lineTo(GX1, GY1); hole.lineTo(GX1, GY0); hole.closePath(); shape.holes.push(hole);
  const lg = new THREE.ShapeGeometry(shape), p = lg.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + LW / 2) / LW; uv[i * 2 + 1] = (p.getY(i) - LY) / LH; }
  lg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const leaf = new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ map: veneerTex(kit) })); leaf.position.z = 0.0305; leaf.name = 'leaf'; g.add(leaf);
  // ---- the ribbed frosted glass, lit from the hall behind: a dim unlit glow
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({ map: glassTex(kit), color: 0xd8d0b8 }));
  glass.position.set(gcx, gcy, 0.0294); glass.name = 'glass'; g.add(glass);
  return g;
}

// B / frame: a fat gilded frame for his picture: a carved crest on top with a bow, a stud on every corner, a cream mat, a little dried-flower
// spray tucked in the corner. Origin: the centre of the back plate, faces +z. About 0.45 x 0.07 x 0.6. Marker `picture` {w: 0.30, h: 0.40}, portrait,
// at the mat's surface; a pale blank canvas lies under it so an empty frame is not a hole.
import { PI, TAU, PAL, mix } from './util.js';

export function buildFrame(THREE, kit) {
  const { Mesher, lambert } = kit;
  const g = new THREE.Group(); g.name = 'frame';
  const m = new Mesher();
  const GD = 0xd8a838, GDH = 0xffd870, GDL = 0x8a5a1a;
  const OW = 0.45, OH = 0.53, cy = -0.025;                                  // the frame's outer size, its centre a little low (the crest goes above)
  const bw = 0.055, bh = 0.05;
  const gold = (o = {}) => ({ color: GD, color2: GDH, grad: 0.3, ...o });
  m.box(OW - 0.01, OH - 0.01, 0.012, { y: cy, z: 0.006, color: 0xd8c898, grad: 0.1 });                    // the back plate
  m.box(OW - 2 * bw + 0.02, OH - 2 * bh + 0.02, 0.006, { y: cy, z: 0.0165, color: 0xf2e8d0, grad: 0 });    // the blank canvas
  // the mat: four strips round the picture
  const pw = 0.30, ph = 0.40, py = cy, mt = 0.017;
  for (const sy of [-1, 1]) m.box(pw + 2 * mt, mt, 0.008, { y: py + sy * (ph / 2 + mt / 2), z: 0.022, color: 0xf6ecd0, grad: 0 });
  for (const sx of [-1, 1]) m.box(mt, ph, 0.008, { x: sx * (pw / 2 + mt / 2), y: py, z: 0.022, color: 0xf6ecd0, grad: 0 });
  // the moulding: flat outer band, a raised inner bead, a dark rebate line
  for (const sy of [-1, 1]) {
    m.box(OW, bh, 0.05, { y: cy + sy * (OH / 2 - bh / 2), z: 0.025, ...gold() });
    m.box(OW - 0.08, 0.015, 0.058, { y: cy + sy * (OH / 2 - bh + 0.012), z: 0.029, color: GDH, color2: 0xfff0a0, grad: 0.2 });
    m.box(OW - 2 * bw, 0.008, 0.052, { y: cy + sy * (OH / 2 - bh - 0.004), z: 0.026, color: GDL, grad: 0 });
  }
  for (const sx of [-1, 1]) {
    m.box(bw, OH - 2 * bh, 0.05, { x: sx * (OW / 2 - bw / 2), y: cy, z: 0.025, ...gold() });
    m.box(0.015, OH - 2 * bh - 0.04, 0.058, { x: sx * (OW / 2 - bw + 0.012), y: cy, z: 0.029, color: GDH, color2: 0xfff0a0, grad: 0.2 });
    m.box(0.008, OH - 2 * bh, 0.052, { x: sx * (OW / 2 - bw - 0.004), y: cy, z: 0.026, color: GDL, grad: 0 });
  }
  // a stud on every corner and one at the middle of each side
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) m.sphere(0.03, { x: sx * (OW / 2 - 0.036), y: cy + sy * (OH / 2 - 0.036), z: 0.048, color: GD, color2: GDH, grad: 0.1 }, 8, 6);
  for (const sx of [-1, 1]) m.sphere(0.022, { x: sx * (OW / 2 - bw / 2), y: cy, z: 0.052, color: GD, color2: GDH, grad: 0.1 }, 7, 5);
  // the crest: a carved fan (a half-disc of rays) with a bead at the top
  const ty = cy + OH / 2 - 0.005;
  m.cyl(0.062, 0.062, 0.04, 12, { x: 0, y: ty + 0.01, z: 0.028, rx: PI / 2, color: GD, color2: GDH, grad: 0.1 });
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; m.box(0.012, 0.05, 0.012, { x: Math.sin(a) * 0.04, y: ty + 0.03 + Math.cos(a) * 0.02, z: 0.052, rz: -a, color: GDL, grad: 0 }); }
  m.sphere(0.022, { y: ty + 0.068, z: 0.04, color: GD, color2: GDH, grad: 0.1 }, 8, 6);
  m.box(0.3, 0.02, 0.05, { y: ty - 0.005, z: 0.025, color: GD, color2: GDH, grad: 0.2 });
  // a red bow ribbon and a tuck of dried flowers in the lower-right corner
  const bx = 0.14, by = cy - OH / 2 + 0.03;
  for (const s of [-1, 1]) m.sphere(0.03, { x: bx + s * 0.03, y: by, z: 0.06, sx: 1.3, sy: 0.7, sz: 0.5, rz: s * 0.5, color: 0xc42030, color2: 0xe8404a, grad: 0.1 }, 7, 5);
  m.sphere(0.014, { x: bx, y: by, z: 0.065, color: 0x8a1020, grad: 0 }, 6, 4);
  // (the dried-flower garland lies along the top bar, left of the crest: little blossoms and leaves, never over the picture)
  const gy = cy + OH / 2 - bh / 2;
  for (let i = 0; i < 6; i++) { const x = -0.19 + i * 0.03; m.sphere(0.014, { x, y: gy + (i % 2) * 0.006, z: 0.056, color: [0xe8803a, 0xf0d040, 0xd8502a, 0xf6efe0, 0xf06aa0, 0xe8803a][i], grad: 0 }, 6, 4); if (i % 2) m.sphere(0.01, { x: x + 0.012, y: gy - 0.014, z: 0.055, sx: 1.6, sy: 0.6, color: 0x4a8a2a, grad: 0 }, 5, 4); }
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const p = new THREE.Object3D(); p.name = 'picture'; p.position.set(0, py, 0.0265); p.userData = { w: pw, h: ph }; g.add(p);
  return g;
}

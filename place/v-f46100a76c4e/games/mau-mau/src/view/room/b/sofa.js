// B / sofa: the green floral sofa, overstuffed and slightly saggy, three fat seat cushions under a clear plastic cover that nobody ever took
// off, a bolster on one arm, a doily on each back cushion, wooden arm caps and stubby legs. 2.0 wide x 0.9 deep x 0.9 high; faces +z, origin
// the footprint centre on the floor. Three meshes: the floral cloth (textured), the wood and trimmings, the plastic cover (translucent).
import { PI, TAU, PAL, mix, worldUV, paintFloral } from './util.js';

export function buildSofa(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'sofa';
  const f = new Mesher(), w = new Mesher(), p = new Mesher();
  const WH = 0xffffff, WD = 0x8a4a26, WDH = 0xb26a3a;
  const cloth = (o) => ({ color: WH, color2: 0xffffff, grad: 0.28, ...o });
  const fabric = (kind, o) => f[kind](...o.a, o.o);

  // ---- the frame, legs
  w.box(1.96, 0.1, 0.84, { y: 0.2, z: 0.0, color: WD, color2: WDH, grad: 0.25 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.rod([sx * 0.88, 0.17, sz * 0.36], [sx * 0.94, 0.0, sz * 0.4], 0.04, { color: WD, color2: WDH, grad: 0.4, seg: 6 });
  // ---- the upholstery (floral)
  f.box(1.6, 0.15, 0.82, { y: 0.31, z: 0.0, ...cloth() });                                         // the seat base under the cushions
  for (let i = 0; i < 3; i++) {                                                                      // three seat cushions, the top at 0.45 (the sitters' seat height)
    const x = (i - 1) * 0.545;
    f.box(0.53, 0.14, 0.58, { x, y: 0.38, z: 0.14, ...cloth() });
    f.cyl(0.07, 0.07, 0.53, 8, { x, y: 0.38, z: 0.43, rz: PI / 2, ...cloth() });                    // the fat rolled front
  }
  for (let i = 0; i < 3; i++) {                                                                      // three back cushions, leaning, with a sag
    const x = (i - 1) * 0.545;
    f.box(0.52, 0.5, 0.16, { x, y: 0.68, z: -0.3, rx: -0.14, ...cloth() });
    f.cyl(0.075, 0.075, 0.52, 8, { x, y: 0.93, z: -0.345, rz: PI / 2, ...cloth() });
  }
  for (const sx of [-1, 1]) {                                                                        // the arms: stout boxes with a rolled top
    const x = sx * 0.9;
    f.box(0.2, 0.34, 0.84, { x, y: 0.43, z: 0.0, ...cloth() });
    f.cyl(0.1, 0.1, 0.84, 8, { x, y: 0.6, z: 0.0, rx: PI / 2, ...cloth() });
    f.sphere(0.1, { x, y: 0.6, z: 0.42, ...cloth() }, 8, 6);
    w.box(0.17, 0.04, 0.5, { x, y: 0.715, z: 0.1, color: WD, color2: WDH, grad: 0.15 });           // the wooden cap on each arm
    w.cyl(0.085, 0.085, 0.04, 8, { x, y: 0.715, z: 0.35, color: WD, color2: WDH, grad: 0.15 });
  }
  f.box(1.96, 0.7, 0.2, { y: 0.62, z: -0.38, ...cloth() });                                         // the back, under the cushions
  f.cyl(0.1, 0.1, 1.96, 8, { y: 0.97, z: -0.38, rz: PI / 2, ...cloth() });
  // ---- the bolster on the right arm and a mustard throw pillow on the left of the seat (plain cloth: vertex colour only)
  w.cyl(0.075, 0.075, 0.5, 10, { x: 0.52, y: 0.58, z: 0.0, rz: PI / 2, rx: 0.0, color: 0xe8a030, color2: 0xffc860, grad: 0.3 });
  for (const sx of [-1, 1]) w.cyl(0.082, 0.082, 0.015, 10, { x: 0.52 + sx * 0.25, y: 0.58, z: 0.0, rz: PI / 2, color: 0xc42030, grad: 0 });
  w.box(0.38, 0.38, 0.1, { x: -0.55, y: 0.62, z: -0.1, rx: -0.4, rz: 0.1, color: 0xd8422a, color2: 0xf08a50, grad: 0.3 });
  w.box(0.1, 0.1, 0.02, { x: -0.55, y: 0.63, z: -0.04, rx: -0.4, rz: 0.1 + PI / 4, color: 0xf6e8c0, grad: 0 });     // a diamond appliqué
  // ---- doilies on the back cushions and on both arms
  const doily = (x, y, z, r, rx = 0, rz = 0) => {
    w.cyl(r, r, 0.006, 12, { x, y, z, rx, rz, color: 0xfaf0d8, grad: 0 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; w.cyl(r * 0.3, r * 0.3, 0.006, 5, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * Math.cos(rx), z: z - Math.sin(a) * r * Math.sin(rx) * 0.0, rx, rz, color: 0xfaf0d8, grad: 0 }); }
  };
  // (the antimacassars on the back cushions: a lace strip with a scalloped hem, hung over the top)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.545, zf = -0.22 - (0.8 - 0.68) * 0.14 + 0.01;
    w.box(0.4, 0.2, 0.01, { x, y: 0.8, z: zf, rx: -0.14, color: 0xfaf0d8, grad: 0 });
    for (let k = 0; k < 5; k++) w.cyl(0.04, 0.04, 0.01, 6, { x: x - 0.16 + k * 0.08, y: 0.695, z: zf + 0.012, rx: PI / 2 - 0.14, color: 0xfaf0d8, grad: 0 });
    w.box(0.3, 0.02, 0.012, { x, y: 0.82, z: zf - 0.002, rx: -0.14, color: 0xe8603a, grad: 0 });
  }
  for (const sx of [-1, 1]) { w.cyl(0.13, 0.13, 0.006, 12, { x: sx * 0.9, y: 0.742, z: -0.1, color: 0xfaf0d8, grad: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; w.cyl(0.04, 0.04, 0.006, 5, { x: sx * 0.9 + Math.cos(a) * 0.13, y: 0.742, z: -0.1 + Math.sin(a) * 0.13, color: 0xfaf0d8, grad: 0 }); } }
  // buttons on the back
  for (let i = 0; i < 3; i++) for (const bx of [-0.12, 0.12]) w.sphere(0.018, { x: (i - 1) * 0.545 + bx, y: 0.6, z: -0.222, color: 0xd8a830, grad: 0 }, 5, 4);

  // ---- the plastic cover over the seat: a clear sheet, a little baggy, with a crease or two catching the light
  p.box(1.62, 0.15, 0.62, { y: 0.388, z: 0.14, color: 0xffffff, grad: 0 });
  p.cyl(0.08, 0.08, 1.62, 8, { y: 0.385, z: 0.43, rz: PI / 2, color: 0xffffff, grad: 0 });
  for (const x of [-0.27, 0.27]) p.box(0.012, 0.006, 0.6, { x, y: 0.462, z: 0.14, color: 0xffffff, grad: 0 });

  const ft = canvasTex(256, 256, (x, ww, hh) => paintFloral(x, ww, hh), { repeat: [1, 1] }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.anisotropy = 4;
  g.add(new THREE.Mesh(worldUV(f.build(), 1 / 0.55), lambert({ map: ft })));
  g.add(new THREE.Mesh(w.build(), lambert({ side: THREE.DoubleSide })));
  const pm = new THREE.Mesh(p.build(), lambert({ transparent: true, opacity: 0.2, depthWrite: false })); pm.renderOrder = 3; g.add(pm);
  g.scale.set(0.935, 0.83, 0.88);                                   // squat it into its 2.0 x 0.9 x 0.9 (as built: 2.14 wide, 1.09 high, 1.0 deep)
  return g;
}

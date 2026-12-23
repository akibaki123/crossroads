// C / free2 (walls round): "Masina za sivenje", a black sewing machine with gold swirls on an iron treadle table. 0.9 x 0.5 x 1.1, origin the footprint
// centre on the floor, faces +z. Why: the other half of every flat of the era: grandma's machine, half a flowered dress under the needle, spools,
// scissors and a measuring tape on the table, the treadle and flywheel below with the belt on. A made-up name ("NADA") in gold: no brand, no
// real decals. Cast-iron end frames with scrolls, a wooden top with a drawer, the head on its base plate (a pillar, an arm, a needle head, a
// handwheel, a spool pin with a red spool), a pincushion tomato. userData.proposal says where it wants to stand.
import { PI, ext, shade, tex } from './util.js';
import { bentRod, taperRod } from './wall-util.js';

const IRON = 0x1e1e22, IRON_L = 0x34343c, MAC = 0x2e2e36, MAC_L = 0x54545e, GOLD = 0xd8b048, TEAK = 0x7a4a2a, TEAK_L = 0x96603a;

function decal(x, w, h) {
  x.clearRect(0, 0, w, h); x.strokeStyle = '#e8c458'; x.fillStyle = '#e8c458'; x.lineWidth = 3; x.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const cx = w * (0.12 + i * 0.19), up = i % 2 ? 1 : -1; x.beginPath(); x.moveTo(cx - 28, h * 0.5); x.bezierCurveTo(cx - 12, h * 0.5 + up * 30, cx + 12, h * 0.5 - up * 30, cx + 28, h * 0.5); x.stroke(); x.beginPath(); x.arc(cx + 28, h * 0.5, 4, 0, 7); x.fill(); }
  x.font = `bold ${Math.round(h * 0.4)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NADA', w / 2, h * 0.18); x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.35, h * 0.34); x.lineTo(w * 0.65, h * 0.34); x.stroke();
}
function flowers(x, w, h) {
  x.fillStyle = '#f2e6c8'; x.fillRect(0, 0, w, h); const cols = ['#d8483a', '#3a78c0', '#e8a030'];
  for (let i = 0; i < 14; i++) { const cx = (i * 47) % w + 12, cy = (i * 31) % h + 10; x.fillStyle = cols[i % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + Math.cos(k * 1.26) * 7, cy + Math.sin(k * 1.26) * 7, 5, 0, 7); x.fill(); } x.fillStyle = '#f8e070'; x.beginPath(); x.arc(cx, cy, 3.5, 0, 7); x.fill(); x.fillStyle = '#3a8a4a'; x.fillRect(cx + 10, cy + 6, 9, 3); }
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'free2_c';
  g.userData.proposal = { name: 'Masina za sivenje', wall: 'W', along: -2.4, why: 'grandma\'s treadle sewing machine, the other half of the flat; the west wall north of the sofa has room beside the plates\' shelf' };
  const m = new kit.Mesher();
  const TY = 0.76, HX = 0.45, HZ = 0.22;
  // the table top: wood, with a front lip and a drawer front on the left; two cast end frames and a stretcher
  ext(m, -HX, TY - 0.035, -HZ, HX, TY, HZ, { color: TEAK, color2: TEAK_L, grad: 0.15 });
  ext(m, -HX - 0.006, TY - 0.014, -HZ - 0.006, HX + 0.006, TY + 0.002, HZ + 0.006, { color: 0x4a2a14, grad: 0 });
  ext(m, -0.4, TY - 0.15, HZ - 0.04, -0.04, TY - 0.035, HZ - 0.012, { color: shade(TEAK, 0.9), color2: TEAK, grad: 0.1 }); ext(m, -0.38, TY - 0.14, HZ - 0.012, -0.06, TY - 0.045, HZ - 0.004, { color: TEAK_L, grad: 0.1 });
  m.cyl(0.013, 0.013, 0.014, 8, { x: -0.22, y: TY - 0.095, z: HZ + 0.0, rx: PI / 2, color: GOLD, grad: 0.2 });
  for (const sx of [-1, 1]) {
    const X = sx * (HX - 0.05);
    ext(m, X - 0.02, 0.0, -0.17, X + 0.02, 0.03, 0.17, { color: IRON, grad: 0 });                                                                                 // the foot
    for (const sz of [-1, 1]) m.rod([X, 0.02, sz * 0.16], [X, TY - 0.035, sz * 0.1], 0.013, { color: IRON, color2: IRON_L, grad: 0.2, seg: 6 });                    // the uprights, leaning in
    for (const sz of [-1, 1]) { m.torus(0.05, 0.007, { x: X, y: 0.14, z: sz * 0.16, ry: PI / 2, color: IRON_L, grad: 0 }, 4, 12, PI); m.torus(0.038, 0.006, { x: X, y: 0.42, z: sz * 0.125, ry: PI / 2, rz: PI, color: IRON_L, grad: 0 }, 4, 12, PI); }   // scrolls
    ext(m, X - 0.02, TY - 0.06, -0.12, X + 0.02, TY - 0.035, 0.12, { color: IRON, color2: IRON_L, grad: 0 });                                                       // the top rail
    m.rod([X, 0.12, -0.13], [X, 0.12, 0.13], 0.008, { color: IRON, seg: 5 });
    m.box(0.04, 0.12, 0.05, { x: X, y: 0.36, z: 0.0, color: IRON_L, grad: 0 });
    for (const z of [-0.06, 0.0, 0.06]) m.sphere(0.012, { x: X + sx * 0.022, y: 0.36, z, color: GOLD, grad: 0 }, 5, 3);   // little gold bosses
  }
  m.rod([-HX + 0.05, 0.12, 0.0], [HX - 0.05, 0.12, 0.0], 0.01, { color: IRON, seg: 5 });
  // the treadle: a wide iron plate on a pivot rod, the pitman rod up to the flywheel on the right
  ext(m, -0.3, 0.075, -0.1, 0.3, 0.09, 0.1, { color: IRON, color2: IRON_L, grad: 0.2 }); for (let i = 0; i < 6; i++) m.box(0.5, 0.004, 0.006, { x: 0, y: 0.092, z: -0.08 + i * 0.03, color: IRON_L, grad: 0 });
  m.sphere(0.014, { x: 0, y: 0.08, z: 0.0, color: GOLD }, 5, 3);
  const FW = HX - 0.05;
  m.torus(0.12, 0.012, { x: FW + 0.06, y: 0.29, z: 0.0, ry: PI / 2, color: IRON, color2: IRON_L, grad: 0.1 }, 5, 24); m.cyl(0.02, 0.02, 0.04, 8, { x: FW + 0.05, y: 0.29, z: 0.0, rz: PI / 2, color: IRON_L, grad: 0 });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3; m.rod([FW + 0.06, 0.29, 0.0], [FW + 0.06, 0.29 + Math.cos(a) * 0.115, Math.sin(a) * 0.115], 0.006, { color: IRON, seg: 4 }); }
  m.rod([FW + 0.06, 0.29 + 0.07, -0.07], [0.22, 0.09, 0.0], 0.007, { color: 0x8a8a92, seg: 5 });
  // the belt: from the flywheel's rim up to the head's handwheel (a flat strap as two thin boxes)
  m.rod([FW + 0.06, 0.41, 0.0], [FW + 0.06, TY + 0.12, 0.0], 0.0045, { color: 0x2a1a10, seg: 3 }); m.rod([FW + 0.06, 0.17, 0.0], [FW + 0.06, TY + 0.12, 0.02], 0.0045, { color: 0x2a1a10, seg: 3 });
  // ---------------------------------------------------------------- the machine on top: base plate, the pillar on the right, the arm, the needle head
  const MX = -0.06;
  ext(m, MX - 0.21, TY, -0.1, MX + 0.22, TY + 0.018, 0.1, { color: MAC, color2: MAC_L, grad: 0.15 });                                    // the bed
  ext(m, MX - 0.12, TY + 0.018, 0.012, MX - 0.02, TY + 0.021, 0.07, { color: 0xbab8c0, color2: 0xdad8e0, grad: 0.1 });                     // the slide plate over the bobbin
  m.box(0.09, 0.003, 0.012, { x: MX + 0.1, y: TY + 0.0195, z: 0.09, color: 0xbab8c0, grad: 0 });
  ext(m, MX + 0.12, TY + 0.018, -0.1, MX + 0.215, TY + 0.2, -0.015, { color: MAC, color2: MAC_L, grad: 0.15 });                           // the pillar
  m.sphere(0.04, { x: MX + 0.17, y: TY + 0.2, z: -0.05, sx: 1.2, sy: 0.9, sz: 1.0, color: MAC, color2: MAC_L, grad: 0.15 }, 10, 6);
  ext(m, MX - 0.19, TY + 0.2, -0.085, MX + 0.2, TY + 0.275, -0.015, { color: MAC, color2: MAC_L, grad: 0.15 });                           // the arm
  ext(m, MX - 0.2, TY + 0.2, -0.083, MX - 0.12, TY + 0.275, -0.017, { color: MAC, grad: 0.1 }); m.box(0.09, 0.05, 0.065, { x: MX - 0.17, y: TY + 0.188, z: -0.05, color: MAC_L, grad: 0.1 });   // the head
  m.rod([MX - 0.17, TY + 0.19, -0.018], [MX - 0.17, TY + 0.048, -0.018], 0.0045, { color: 0xc0c0c8, seg: 4 });                           // the presser bar
  m.box(0.034, 0.008, 0.03, { x: MX - 0.17, y: TY + 0.045, z: -0.008, color: 0xc0c0c8, grad: 0 }); m.rod([MX - 0.17, TY + 0.19, -0.056], [MX - 0.17, TY + 0.03, -0.056], 0.0015, { color: 0xe8e8f0, seg: 3 });   // foot and needle
  m.box(0.39, 0.004, 0.003, { x: MX + 0.005, y: TY + 0.268, z: -0.0132, color: GOLD, grad: 0 }); m.box(0.43, 0.004, 0.003, { x: MX + 0.005, y: TY + 0.016, z: 0.0995, color: GOLD, grad: 0 }); m.box(0.004, 0.17, 0.003, { x: MX + 0.2, y: TY + 0.11, z: -0.0132, color: GOLD, grad: 0 });
  // the handwheel on the right end, spoked; the stitch dial; the spool pin with a red spool and the thread to the needle
  m.cyl(0.06, 0.06, 0.014, 18, { x: MX + 0.235, y: TY + 0.2, z: -0.05, rz: PI / 2, color: MAC_L, color2: 0x4a4a54, grad: 0.1 }); m.cyl(0.02, 0.02, 0.02, 10, { x: MX + 0.245, y: TY + 0.2, z: -0.05, rz: PI / 2, color: 0xc0c0c8, grad: 0.1 });
  m.cyl(0.016, 0.016, 0.008, 10, { x: MX - 0.19, y: TY + 0.225, z: -0.017, rx: PI / 2, color: 0xc0c0c8, grad: 0.1 });
  m.rod([MX + 0.02, TY + 0.275, -0.05], [MX + 0.02, TY + 0.32, -0.05], 0.004, { color: 0xc0c0c8, seg: 4 }); m.cyl(0.02, 0.02, 0.04, 10, { x: MX + 0.02, y: TY + 0.3, z: -0.05, color: 0xc83a32, color2: 0xe05a4a, grad: 0.15 }); m.cyl(0.024, 0.024, 0.004, 10, { x: MX + 0.02, y: TY + 0.28, z: -0.05, color: 0xe8e0c0, grad: 0 }); m.cyl(0.024, 0.024, 0.004, 10, { x: MX + 0.02, y: TY + 0.32, z: -0.05, color: 0xe8e0c0, grad: 0 });
  bentRod(THREE, m, [[MX + 0.02, TY + 0.325, -0.05], [MX - 0.06, TY + 0.31, -0.06], [MX - 0.15, TY + 0.275, -0.05], [MX - 0.17, TY + 0.2, -0.056], [MX - 0.17, TY + 0.03, -0.056]], 0.0012, 0.0012, { color: 0xc83a32, seg: 3, nojoint: true });
  // on the table beside it: a tomato pincushion, scissors, a coiled measuring tape, two spools
  m.sphere(0.03, { x: 0.36, y: TY + 0.025, z: 0.12, sy: 0.8, color: 0xc82a22, color2: 0xe84a3a, grad: 0.2 }, 8, 6); m.cone(0.014, 0.012, 5, { x: 0.36, y: TY + 0.05, z: 0.12, rx: PI, color: 0x3a8a3a, grad: 0 });
  for (const [dx, c] of [[-0.012, 0xe8e0d0], [0.012, 0xe8e0d0]]) m.rod([0.36 + dx, TY + 0.04, 0.12], [0.36 + dx * 3, TY + 0.05, 0.095], 0.0012, { color: 0xc0c0c8, seg: 3 }), void c;
  m.torus(0.04, 0.004, { x: -0.31, y: TY + 0.004, z: 0.15, rx: PI / 2, ry: 0, color: 0xf0d050, grad: 0 }, 3, 12) && 0;
  m.cyl(0.026, 0.026, 0.006, 14, { x: -0.33, y: TY + 0.004, z: 0.15, color: 0xf0d050, grad: 0 }); m.cyl(0.02, 0.02, 0.008, 12, { x: -0.33, y: TY + 0.008, z: 0.15, color: 0xf8e070, grad: 0 });
  m.cyl(0.012, 0.012, 0.03, 8, { x: 0.28, y: TY + 0.015, z: 0.16, rz: PI / 2, ry: 0.5, color: 0x3a78c0, grad: 0.1 }); m.cyl(0.012, 0.012, 0.03, 8, { x: 0.31, y: TY + 0.015, z: 0.17, rz: PI / 2, ry: -0.3, color: 0xe8a030, grad: 0.1 });
  for (const [dx, dy] of [[-0.2, 0.0], [-0.2, 0.0]]) void dx, void dy;
  const body = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); body.name = 'sewing_body'; g.add(body);
  // gold decal on the arm's front face, and on the pillar; the cloth half sewn under the foot (flowered, with a fold)
  const dm = new kit.Mesher(); const dp = new THREE.PlaneGeometry(0.26, 0.06); dp.translate(MX + 0.0, TY + 0.238, -0.0135); dm.add(dp, { color: 0xffffff, grad: 0 });
  const decalMesh = new THREE.Mesh(dm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 256, 64, decal, null), vertexColors: true, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, emissive: 0x3a3010 })); decalMesh.name = 'sewing_decal'; g.add(decalMesh);
  const cm = new kit.Mesher(); const cp = new THREE.PlaneGeometry(0.34, 0.26, 8, 4); const q = cp.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, Math.sin(x * 30) * 0.005 + (y < 0 ? y * 0.15 : 0)); }
  cp.computeVertexNormals(); cp.rotateX(-PI / 2 + 0.1); cp.translate(MX - 0.18, TY + 0.03, 0.09); cm.add(cp, { color: 0xffffff, grad: 0 });
  const cloth = new THREE.Mesh(cm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 128, 96, flowers, null), vertexColors: true, side: THREE.DoubleSide })); cloth.name = 'sewing_cloth'; g.add(cloth);
  void taperRod;
  return g;
}

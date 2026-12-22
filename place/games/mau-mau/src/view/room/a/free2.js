// ROOM VERSION A, free thing 2: the radio-gramophone ("radio-gramofon"), the walnut console every flat had: a veneered cabinet on tapered legs, a gold grille cloth, a lit tuning dial
// (made-up station names of cities, four knobs), the lid raised over a turntable where a record spins (update(dt)), a tonearm, and two record sleeves leaning on its front.
// 1.1 wide x 0.6 deep x 1.3 high (lid up). Origin: the footprint centre on the floor, front +z. userData.proposal: the west wall's north end, under the plates.
import { rng, TAU, PI } from './util.js';
import { tube } from './bits.js';

function grilleTex(kit) {
  return kit.canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#b8924a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? 'rgba(80,50,10,0.35)' : 'rgba(230,200,120,0.35)'; x.fillRect(i * 2, 0, 1, h); x.fillRect(0, i * 2, w, 1); }
    for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(60,40,10,0.18)'; x.fillRect(Math.random() * 0 + (i * 37) % 128, (i * 91) % 128, 1, 1); } });
}
function dialTex(kit) {
  return kit.canvasTex(256, 48, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f3c35a'); g.addColorStop(1, '#d88a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a1608'; x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; ['BEOGRAD', 'ZAGREB', 'SARAJEVO', 'SKOPJE'].forEach((n, i) => x.fillText(n, 34 + i * 62, 17));
    x.fillRect(0, 22, w, 1.5); for (let i = 0; i < 64; i++) x.fillRect(4 + i * 4, 24, 1, i % 4 ? 5 : 10); x.fillStyle = '#c8261c'; x.fillRect(120, 6, 2.5, h - 8); });
}
function sleeveTex(kit, c1, c2, c3, seed) {
  return kit.canvasTex(128, 128, (x, w, h) => { const R = rng(seed); x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; x.beginPath(); x.arc(64, 60, 40, 0, TAU); x.fill(); x.fillStyle = c3; x.beginPath(); x.arc(64, 60, 22, 0, TAU); x.fill();
    x.fillStyle = c1; for (let i = 0; i < 5; i++) x.fillRect(20 + i * 18, 104, 10, 6 + R() * 10); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); });
}

export function buildFree2(THREE, kit) {
  const g = new THREE.Group(); g.name = 'radiogram';
  const m = new kit.Mesher();
  const WAL = 0x5a3220, WAL2 = 0x7a4a2c, LIGHT = 0x946034, BRASS = 0xc99a3c, CREAM = 0xe6dcc0;
  const CW = 1.04, CD = 0.46, LEG = 0.24, TOP = 0.82;       // cabinet width, depth, leg height, top surface height
  // ---- legs (tapered, splayed a little) and the cabinet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(THREE, m, [sx * (CW / 2 - 0.05), LEG + 0.01, sz * (CD / 2 - 0.05)], [sx * (CW / 2 - 0.02), 0, sz * (CD / 2 - 0.02)], 0.026, 0.014, { color: WAL, color2: WAL2, grad: 0.2, seg: 6 });
  m.box(CW, TOP - LEG, CD, { y: (TOP + LEG) / 2, color: WAL, color2: WAL2, grad: 0.15 });
  m.box(CW + 0.02, 0.02, CD + 0.02, { y: TOP + 0.002, color: WAL2, color2: LIGHT, grad: 0.1 });                                  // the top rim
  m.box(CW - 0.05, 0.012, CD - 0.05, { y: TOP + 0.014, color: 0xc8c2b0, color2: 0xdcd6c4, grad: 0 });                          // the deck plate
  // ---- the front: a veneer frame with the grille cloth on the left and the dial with knobs on the right; brass trim lines
  const FZ = CD / 2;
  m.box(0.56, 0.4, 0.012, { x: -0.2, y: (TOP + LEG) / 2 + 0.0, z: FZ + 0.004, color: WAL2, color2: LIGHT, grad: 0.1 });         // the grille's frame
  m.box(CW - 0.04, 0.018, 0.012, { y: TOP - 0.04, z: FZ + 0.005, color: BRASS, color2: 0xe6bb5a, grad: 0 });
  m.box(0.3, 0.1, 0.012, { x: 0.3, y: (TOP + LEG) / 2 + 0.12, z: FZ + 0.004, color: 0x2a1608, grad: 0 });                       // the dial's frame
  for (let i = 0; i < 4; i++) { const kx = 0.2 + i * 0.07; m.cyl(0.024, 0.026, 0.026, 10, { x: kx, y: (TOP + LEG) / 2 - 0.02, z: FZ + 0.015, rx: PI / 2, color: 0x2a1c14, grad: 0 }); m.cyl(0.018, 0.018, 0.006, 10, { x: kx, y: (TOP + LEG) / 2 - 0.02, z: FZ + 0.03, rx: PI / 2, color: BRASS, color2: 0xe6bb5a, grad: 0 }); m.box(0.004, 0.02, 0.004, { x: kx, y: (TOP + LEG) / 2 - 0.012, z: FZ + 0.034, color: 0x2a1c14, grad: 0 }); }
  m.box(0.3, 0.012, 0.02, { x: 0.3, y: (TOP + LEG) / 2 - 0.12, z: FZ + 0.006, color: BRASS, grad: 0 }); m.box(0.07, 0.016, 0.004, { x: 0.3, y: (TOP + LEG) / 2 - 0.18, z: FZ + 0.006, color: 0xc8a040, grad: 0 });   // a made-up badge
  // ---- the turntable on the deck: the platter hub, a switch, the tonearm with its rest; the lid, hinged at the back, raised past upright
  const DY = TOP + 0.02, TX = -0.15, TZ = 0.02;
  m.cyl(0.165, 0.17, 0.014, 20, { x: TX, y: DY + 0.003, z: TZ, color: 0x8a8a90, grad: 0 });                                           // the platter's well
  m.cyl(0.012, 0.012, 0.03, 8, { x: TX, y: DY + 0.03, z: TZ, color: 0xd0d0d0, grad: 0 });                                              // the spindle
  const AX = 0.2, AZ = -0.1;
  m.cyl(0.025, 0.03, 0.03, 10, { x: AX, y: DY + 0.014, z: AZ, color: 0x2a2a2e, grad: 0 });                                            // the arm's base
  tube(THREE, m, [AX, DY + 0.05, AZ], [AX - 0.06, DY + 0.05, AZ + 0.05], 0.005, 0.005, { color: 0xd0d0d0, seg: 5, grad: 0 });
  tube(THREE, m, [AX - 0.06, DY + 0.05, AZ + 0.05], [TX + 0.06, DY + 0.042, TZ + 0.0], 0.004, 0.004, { color: 0xd0d0d0, seg: 5, grad: 0 });
  m.box(0.03, 0.012, 0.014, { x: TX + 0.055, y: DY + 0.038, z: TZ - 0.0, ry: 0.5, color: 0x2a2a2e, grad: 0 });                       // the head
  m.cyl(0.012, 0.012, 0.006, 8, { x: 0.38, y: DY + 0.003, z: 0.16, color: 0xc0392b, grad: 0 }); m.cyl(0.012, 0.012, 0.006, 8, { x: 0.43, y: DY + 0.003, z: 0.16, color: 0x2a2a2e, grad: 0 });
  const th = 1.78, L = CD - 0.02, hy = TOP + 0.024, hz = -CD / 2 + 0.01, c = Math.cos(th), s = Math.sin(th);                       // the lid, raised 102 degrees from flat
  m.box(CW - 0.02, 0.028, L, { y: hy + 0.5 * L * s, z: hz + 0.5 * L * c, rx: -th, color: WAL2, color2: LIGHT, grad: 0.1 });
  m.box(CW - 0.07, 0.006, L - 0.05, { y: hy + 0.5 * L * s + 0.017 * c * 0 + 0.002, z: hz + 0.5 * L * c + 0.0 + 0.0 + 0.0, rx: -th, color: 0xd8c8a0, grad: 0 });   // (the lid's pale lining on its inside)
  for (const sx of [-1, 1]) tube(THREE, m, [sx * 0.4, hy, hz + 0.02], [sx * 0.4, hy + 0.3, hz + 0.1], 0.006, 0.006, { color: 0xc8c8c8, seg: 4, grad: 0 });   // the lid stays
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'cabinet' }));
  // ---- the grille cloth and the lit dial (their own small meshes)
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), new THREE.MeshLambertMaterial({ map: grilleTex(kit) })); gr.position.set(-0.2, (TOP + LEG) / 2, FZ + 0.0112); gr.name = 'grille'; g.add(gr);
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.06), new THREE.MeshBasicMaterial({ map: dialTex(kit), color: 0xe8e0d0 })); dial.position.set(0.3, (TOP + LEG) / 2 + 0.12, FZ + 0.0112); dial.name = 'dial'; g.add(dial);
  // ---- the spinning record: a black disc with a red label and a pale spot, on its own pivot (update turns it at 33 rpm)
  const rec = new THREE.Group(); rec.position.set(TX, DY + 0.016, TZ); rec.name = 'record'; g.add(rec);
  const rm = new kit.Mesher();
  rm.cyl(0.15, 0.15, 0.003, 28, { y: 0.0015, color: 0x151517, color2: 0x232328, grad: 0 });
  for (const r of [0.13, 0.11, 0.09]) rm.torus(r, 0.0008, { y: 0.0034, rx: PI / 2, color: 0x35353c, grad: 0 }, 3, 28);
  rm.cyl(0.05, 0.05, 0.0035, 18, { y: 0.0022, color: 0xc0302a, color2: 0xe05040, grad: 0 });
  rm.box(0.016, 0.001, 0.016, { x: 0.03, y: 0.0042, z: 0.0, color: 0xf0e0c0, grad: 0 }); rm.box(0.12, 0.001, 0.003, { x: 0.0, y: 0.0035, z: 0.1, color: 0x50505a, grad: 0 });
  rec.add(Object.assign(new THREE.Mesh(rm.build(), kit.lambert()), { name: 'recordDisc' }));
  // ---- two record sleeves leaning on the right side (made-up covers)
  [[0.42, 0.3, sleeveTex(kit, '#2a5a8a', '#f0c040', '#c0302a', 3), 0.06], [0.47, 0.285, sleeveTex(kit, '#c0302a', '#f0e0b0', '#2a3a6a', 8), -0.05]].forEach(([x, z, tx, k]) => {
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); sl.position.set(x, 0.15, z); sl.rotation.set(-0.16, 0, k); sl.name = 'sleeve'; g.add(sl); });
  g.userData.update = (dt) => { rec.rotation.y -= dt * 3.46; };
  g.userData.proposal = { name: 'Radio-gramofon', wall: 'W', along: -2.15, why: 'the west wall has the sofa in the middle and only the high plates and antlers at its ends: a low walnut console with a spinning record fills the floor under the plates' };
  return g;
}

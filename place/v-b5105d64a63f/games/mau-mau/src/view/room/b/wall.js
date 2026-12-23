// B / the wall pieces: plates, antlers, scarves, calendar. Each faces +z with its back at z = 0 (the wall), origin the centre of its back; pure builds.
import { PI, TAU, PAL, mix, R } from './util.js';

// a tapered rod between two points (radius r0 at a, r1 at b)
function taper(m, THREE, a, b, r0, r1, o = {}) {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = v.length(); v.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return m.cyl(r1, r0, len, o.seg || 6, { ...o, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z });
}

// ---------------------------------------------------------------------------------------------------------------------------- plates
// B / plates: a carved walnut shelf with a scalloped apron, three souvenir plates hung above it on the wall, two stood on it, a crystal bowl heaped
// with wrapped sweets and a plastic rose in a bottle. The plates' scenes are one painted sheet (a rooster, a sea, a mountain, a mill, a dance, cherries);
// the bowl is the one see-through thing. Origin: the centre of the back plate (the wall behind the middle of the shelf). 0.9 x 0.25 x 0.6.
export function buildPlates(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'plates';
  const m = new Mesher();
  const WAL = 0x6a3418, WALH = 0x8e4e2a, GOLD = 0xe0b040, GOLDH = 0xfff0a0;
  const SY = -0.17;                                      // the shelf's top
  // the shelf, its apron with scallops, two brackets, a little plate rail along the front
  m.box(0.9, 0.03, 0.2, { x: 0, y: SY - 0.015, z: 0.1, color: WAL, color2: WALH, grad: 0.2 });
  m.box(0.9, 0.05, 0.03, { x: 0, y: SY - 0.055, z: 0.035, color: WAL, color2: WALH, grad: 0.2 });
  for (let i = 0; i < 11; i++) m.sphere(0.035, { x: -0.4 + i * 0.08, y: SY - 0.085, z: 0.036, sz: 0.4, sy: 1.0, color: WAL, color2: WALH, grad: 0.2 }, 8, 5);
  for (const s of [-1, 1]) { m.box(0.03, 0.1, 0.12, { x: s * 0.4, y: SY - 0.06, z: 0.06, color: WAL, grad: 0.2 }); m.sphere(0.022, { x: s * 0.4, y: SY - 0.115, z: 0.11, color: GOLD, color2: GOLDH, grad: 0 }, 6, 4); }
  m.box(0.88, 0.012, 0.012, { x: 0, y: SY + 0.012, z: 0.19, color: WALH, grad: 0 });
  for (const s of [-1, 1]) m.box(0.012, 0.025, 0.012, { x: s * 0.44, y: SY + 0.012, z: 0.19, color: WALH, grad: 0 });
  // the plates: a painted disc (textured) with a gold rim (a torus) and, on the hung ones, a hook
  const pm = new Mesher();
  const plate = (x, y, z, r, cell, tilt = 0) => {
    const cg = new THREE.CircleGeometry(r, 22), uv = cg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((cell % 3) + uv.getX(i)) / 3, 1 - (Math.floor(cell / 3) + 1 - uv.getY(i)) / 2);
    pm.add(cg, { x, y, z, rx: -tilt, color: 0xffffff, grad: 0 });
    m.torus(r, 0.011, { x, y, z, rx: -tilt, color: GOLD, color2: GOLDH, grad: 0 }, 5, 22);
    m.cyl(r + 0.004, r + 0.004, 0.012, 22, { x, y, z: z - 0.007, rx: PI / 2 - tilt, color: 0xf6f0e0, grad: 0 });                     // the plate's body
  };
  plate(-0.3, 0.16, 0.022, 0.115, 0); plate(0.0, 0.18, 0.022, 0.12, 1); plate(0.3, 0.16, 0.022, 0.115, 2);
  for (const x of [-0.3, 0, 0.3]) { const hy = (x === 0 ? 0.18 + 0.12 : 0.16 + 0.115) + 0.005; m.sphere(0.008, { x, y: hy, z: 0.005, color: 0x8a6a2a, grad: 0 }, 4, 3); m.rod([x, hy, 0.005], [x, hy - 0.025, 0.022], 0.003, { color: 0xb09a60, seg: 3, grad: 0 }); }
  plate(-0.33, SY + 0.095, 0.09, 0.1, 3, 0.18); plate(-0.12, SY + 0.095, 0.09, 0.1, 4, 0.18);
  for (const x of [-0.33, -0.12]) m.box(0.08, 0.012, 0.03, { x, y: SY + 0.006, z: 0.145, color: WALH, grad: 0 });                          // the little ledge that holds a plate
  // a plastic rose in a green bottle, and a porcelain dog with a hat, for the gap
  m.cyl(0.02, 0.032, 0.11, 8, { x: 0.06, y: SY + 0.055, z: 0.11, color: 0x2a8a4a, color2: 0x4ac078, grad: 0.3 });
  m.cyl(0.011, 0.02, 0.05, 8, { x: 0.06, y: SY + 0.135, z: 0.11, color: 0x2a8a4a, color2: 0x4ac078, grad: 0.1 });
  m.rod([0.06, SY + 0.13, 0.11], [0.065, SY + 0.26, 0.11], 0.004, { color: 0x2a6a2a, seg: 4, grad: 0 });
  m.sphere(0.028, { x: 0.065, y: SY + 0.275, z: 0.11, sy: 0.9, color: 0xd8203a, color2: 0xff5a6a, grad: 0.1 }, 7, 5);
  m.sphere(0.018, { x: 0.065, y: SY + 0.285, z: 0.125, color: 0xb81020, grad: 0 }, 6, 4);
  // the crystal bowl: foot, stem, cut bowl (see-through), a rim, sweets in every colour heaped inside (those are solid)
  const bx = 0.29, bz = 0.1;
  m.cyl(0.055, 0.06, 0.012, 10, { x: bx, y: SY + 0.006, z: bz, color: 0xe8f4ff, grad: 0 });
  m.cyl(0.015, 0.022, 0.05, 8, { x: bx, y: SY + 0.037, z: bz, color: 0xf0f8ff, grad: 0 });
  m.sphere(0.03, { x: bx, y: SY + 0.05, z: bz, sy: 0.5, color: 0xf0f8ff, grad: 0 }, 8, 4);
  const cols = [0xe83a4a, 0xf0c030, 0x3ab8e0, 0x6ad060, 0xf08ad0, 0xff8a2a, 0xffffff];
  for (let i = 0; i < 16; i++) { const a = i * 2.4, rr = 0.012 + 0.07 * Math.sqrt((i + 0.5) / 16) * 0.85, y = SY + 0.098 + (0.045 - rr * 0.5) * (1 - i / 22); m.sphere(0.024, { x: bx + Math.cos(a) * rr, y, z: bz + Math.sin(a) * rr, sx: 1.4, rz: a, color: cols[i % cols.length], grad: 0 }, 5, 3); }
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const gm = new Mesher();
  gm.cyl(0.125, 0.06, 0.095, 10, { x: bx, y: SY + 0.1, z: bz, color: 0xc8ecff, color2: 0xf4fcff, grad: 0.1 });
  gm.torus(0.125, 0.007, { x: bx, y: SY + 0.1475, z: bz, rx: PI / 2, color: 0xffffff, grad: 0 }, 4, 10);
  const glass = new THREE.Mesh(gm.build(), lambert({ transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide })); glass.name = 'crystal'; glass.renderOrder = 2; g.add(glass);
  // the painted sheet: six scenes on 256 px cells, each in a cream ring with a gold-leaf border
  const sheet = canvasTex(768, 512, (x, w, h) => {
    const cell = (i, draw) => {
      x.save(); x.translate((i % 3) * 256, Math.floor(i / 3) * 256);
      x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, 256, 256);
      x.beginPath(); x.arc(128, 128, 98, 0, TAU); x.clip();
      draw(); x.restore();
      x.save(); x.translate((i % 3) * 256, Math.floor(i / 3) * 256); x.strokeStyle = '#d8a828'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 99, 0, TAU); x.stroke();
      x.strokeStyle = '#2a5ab8'; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke();
      x.fillStyle = '#e03a3a'; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; x.beginPath(); x.arc(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112, 3.5, 0, TAU); x.fill(); } x.restore();
    };
    const sky = (c0, c1) => { const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, c0); gr.addColorStop(1, c1); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); };
    const word = (t, y = 215) => { x.font = 'bold 22px Arial Black, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = '#2a2a6a'; x.lineWidth = 5; x.strokeText(t, 128, y); x.fillText(t, 128, y); };
    cell(0, () => {   // a red rooster on a blue ground
      sky('#7ac0f0', '#cfeaff'); x.fillStyle = '#5ab04a'; x.fillRect(0, 170, 256, 90);
      x.fillStyle = '#d82a2a'; x.beginPath(); x.ellipse(120, 140, 44, 34, -0.2, 0, TAU); x.fill();
      x.beginPath(); x.arc(158, 96, 22, 0, TAU); x.fill(); x.fillStyle = '#ffd030'; x.beginPath(); x.moveTo(176, 92); x.lineTo(200, 100); x.lineTo(176, 106); x.fill();
      x.fillStyle = '#e83030'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(150 + i * 9, 72, 8, 0, TAU); x.fill(); }
      x.fillStyle = '#2a6ae0'; x.beginPath(); x.moveTo(78, 120); x.quadraticCurveTo(40, 60, 60, 40); x.quadraticCurveTo(90, 90, 100, 118); x.fill(); x.beginPath(); x.moveTo(78, 130); x.quadraticCurveTo(30, 100, 36, 70); x.quadraticCurveTo(80, 110, 96, 134); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(162, 92, 3, 0, TAU); x.fill(); x.strokeStyle = '#e8a020'; x.lineWidth = 4; x.beginPath(); x.moveTo(112, 170); x.lineTo(112, 190); x.moveTo(132, 170); x.lineTo(132, 190); x.stroke();
      word('ZDRAVO');
    });
    cell(1, () => {   // a sailboat on a bright sea, a fat sun
      sky('#ffd070', '#ffe8b0'); x.fillStyle = '#ffb030'; x.beginPath(); x.arc(190, 70, 30, 0, TAU); x.fill();
      x.fillStyle = '#2a88e0'; x.fillRect(0, 150, 256, 120); x.strokeStyle = '#a8dcff'; x.lineWidth = 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(i * 50 + (j % 2) * 25, 165 + j * 20, 12, PI, 0); x.stroke(); }
      x.fillStyle = '#7a3a1a'; x.beginPath(); x.moveTo(70, 150); x.lineTo(180, 150); x.lineTo(160, 178); x.lineTo(90, 178); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(122, 60); x.lineTo(122, 144); x.lineTo(78, 144); x.fill(); x.fillStyle = '#e83a3a'; x.beginPath(); x.moveTo(130, 76); x.lineTo(130, 144); x.lineTo(166, 144); x.fill();
      word('MORE');
    });
    cell(2, () => {   // a mountain with firs and a cable car
      sky('#9ad0ff', '#e8f4ff'); x.fillStyle = '#7a8ab0'; x.beginPath(); x.moveTo(10, 190); x.lineTo(110, 50); x.lineTo(210, 190); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(110, 50); x.lineTo(82, 92); x.lineTo(100, 86); x.lineTo(112, 100); x.lineTo(128, 86); x.lineTo(140, 92); x.fill();
      x.fillStyle = '#3a9a4a'; x.fillRect(0, 175, 256, 90);
      x.fillStyle = '#1a6a3a'; for (const fx of [30, 60, 196, 226]) { x.beginPath(); x.moveTo(fx, 120); x.lineTo(fx + 20, 185); x.lineTo(fx - 20, 185); x.fill(); x.beginPath(); x.moveTo(fx, 98); x.lineTo(fx + 15, 140); x.lineTo(fx - 15, 140); x.fill(); }
      x.strokeStyle = '#222'; x.lineWidth = 2; x.beginPath(); x.moveTo(60, 190); x.lineTo(110, 56); x.stroke(); x.fillStyle = '#e83a3a'; x.fillRect(84, 112, 16, 14);
      word('PLANINA');
    });
    cell(3, () => {   // a mill by a river, a duck
      sky('#bfe4ff', '#f4fbff'); x.fillStyle = '#6ab04a'; x.fillRect(0, 150, 256, 120); x.fillStyle = '#3a9ae0'; x.beginPath(); x.moveTo(0, 200); x.quadraticCurveTo(128, 160, 256, 205); x.lineTo(256, 256); x.lineTo(0, 256); x.fill();
      x.fillStyle = '#e8d8b0'; x.fillRect(60, 100, 90, 70); x.fillStyle = '#c04a2a'; x.beginPath(); x.moveTo(50, 102); x.lineTo(105, 56); x.lineTo(160, 102); x.fill();
      x.fillStyle = '#5a3a1a'; x.fillRect(96, 130, 18, 40); x.strokeStyle = '#5a3a1a'; x.lineWidth = 5; x.beginPath(); x.arc(160, 150, 30, 0, TAU); x.moveTo(160, 120); x.lineTo(160, 180); x.moveTo(130, 150); x.lineTo(190, 150); x.stroke();
      x.fillStyle = '#ffd030'; x.beginPath(); x.ellipse(208, 196, 17, 11, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(222, 184, 8, 0, TAU); x.fill(); x.fillStyle = '#e87020'; x.fillRect(228, 183, 9, 4);
      word('VODENICA');
    });
    cell(4, () => {   // the kolo: a ring of dancers in wide skirts
      sky('#ffe0a8', '#fff2d8'); x.fillStyle = '#6ab04a'; x.fillRect(0, 160, 256, 100);
      const cols2 = ['#e83a3a', '#2a62c8', '#f0c030', '#2a9a5a', '#c83ac8'];
      for (let i = 0; i < 5; i++) { const px = 40 + i * 44, py = 150; x.fillStyle = cols2[i]; x.beginPath(); x.moveTo(px, py - 20); x.lineTo(px + 22, py + 36); x.lineTo(px - 22, py + 36); x.fill(); x.fillStyle = '#f0c8a0'; x.beginPath(); x.arc(px, py - 32, 11, 0, TAU); x.fill(); x.fillStyle = '#3a2a1a'; x.beginPath(); x.arc(px, py - 36, 11, PI, 0); x.fill(); x.strokeStyle = '#f0c8a0'; x.lineWidth = 5; x.beginPath(); x.moveTo(px - 24, py - 6); x.lineTo(px + 24, py - 6); x.stroke(); }
      word('KOLO');
    });
    cell(5, () => {   // a pair of cherries
      sky('#fff0c8', '#ffe8a8'); x.strokeStyle = '#3a8a3a'; x.lineWidth = 6; x.beginPath(); x.moveTo(128, 40); x.quadraticCurveTo(90, 70, 80, 130); x.moveTo(128, 40); x.quadraticCurveTo(170, 70, 176, 140); x.stroke();
      x.fillStyle = '#3aaa3a'; x.beginPath(); x.ellipse(150, 50, 36, 15, -0.3, 0, TAU); x.fill();
      x.fillStyle = '#d81030'; x.beginPath(); x.arc(80, 150, 34, 0, TAU); x.fill(); x.beginPath(); x.arc(176, 158, 34, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.arc(68, 138, 9, 0, TAU); x.fill(); x.beginPath(); x.arc(164, 146, 9, 0, TAU); x.fill();
      word('VISNJE');
    });
  });
  const pmesh = new THREE.Mesh(pm.build(), lambert({ map: sheet, side: THREE.DoubleSide })); pmesh.name = 'paintedPlates'; g.add(pmesh);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- antlers
// B / antlers: a twelve-pointer's antlers on a dark oval plaque with brass nails, the bone-coloured skull cap between them, a green felt hunter's hat with
// a feather hung on the left tip and a strand of red tinsel looped between the tines (it is December). Origin: the centre of the plaque. 0.7 x 0.35 x 0.6.
export function buildAntlers(THREE, kit) {
  const { Mesher, lambert } = kit;
  const g = new THREE.Group(); g.name = 'antlers';
  const m = new Mesher();
  const WAL = 0x4a2412, WALH = 0x6a3a1e, BONE = 0xe8dcc0, BONEH = 0xfff6e0, BONEL = 0xb8a880;
  // the plaque: an oval board with a raised rim, brass nails round it and a small brass label
  const PY = -0.16;
  m.cyl(1, 1, 0.03, 24, { z: 0.015, y: PY, rx: PI / 2, sx: 0.19, sz: 0.145, color: WAL, color2: WALH, grad: 0.2 });
  m.cyl(1, 1, 0.014, 24, { z: 0.035, y: PY, rx: PI / 2, sx: 0.175, sz: 0.13, color: WALH, color2: 0x8a4a2a, grad: 0.1 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.sphere(0.011, { x: Math.cos(a) * 0.165, y: PY + Math.sin(a) * 0.12, z: 0.043, sz: 0.6, color: 0xe0b040, color2: 0xfff0a0, grad: 0 }, 5, 3); }
  m.box(0.1, 0.026, 0.008, { x: 0, y: PY - 0.075, z: 0.044, color: 0xe0b040, color2: 0xfff0a0, grad: 0.1 });
  // the skull cap: a bone dome with a snout stub and two knobbly pedicles
  const SYK = -0.07;
  m.sphere(0.085, { x: 0, y: SYK, z: 0.07, sx: 1.15, sy: 0.9, sz: 0.62, color: BONE, color2: BONEH, grad: 0.3 }, 12, 8);
  m.sphere(0.034, { x: 0, y: SYK - 0.065, z: 0.1, sx: 1.2, sy: 0.7, sz: 0.55, color: BONEL, color2: BONE, grad: 0.1 }, 8, 5);
  for (const s of [-1, 1]) m.sphere(0.013, { x: s * 0.03, y: SYK - 0.022, z: 0.12, color: 0x2a2018, grad: 0 }, 5, 4);
  // the antlers: a main beam each side, fat at the base, sweeping out then up in a lyre, tines sprouting up and forward from every knuckle
  const beam = (s) => {
    const P = [[0.05, 0.0, 0.085], [0.11, 0.025, 0.11], [0.17, 0.06, 0.14], [0.225, 0.11, 0.17], [0.255, 0.17, 0.2], [0.26, 0.23, 0.23]].map(([x, y, z]) => [s * x, y + SYK + 0.03, z]);
    const rr = [0.033, 0.03, 0.027, 0.023, 0.019, 0.013];
    for (let i = 0; i < P.length - 1; i++) taper(m, THREE, P[i], P[i + 1], rr[i], rr[i + 1], { color: BONE, color2: BONEH, grad: 0.1, seg: 6 });
    for (let i = 1; i < P.length - 1; i++) m.sphere(rr[i] * 1.12, { x: P[i][0], y: P[i][1], z: P[i][2], color: BONEL, grad: 0 }, 6, 4);        // knuckles
    const T = [[1, -0.01, 0.09, 0.05], [2, 0.0, 0.12, 0.05], [3, 0.0, 0.14, 0.05], [4, -0.015, 0.1, 0.04]];
    for (const [pi, dx, dy, dz] of T) { const a = P[pi], b = [a[0] + s * dx, a[1] + dy, a[2] + dz]; taper(m, THREE, a, b, 0.016, 0.005, { color: BONE, color2: BONEH, grad: 0, seg: 5 }); }
    taper(m, THREE, P[5], [P[5][0] - s * 0.03, P[5][1] + 0.07, P[5][2] + 0.04], 0.013, 0.004, { color: BONE, color2: BONEH, grad: 0, seg: 5 });  // the crown tip
    taper(m, THREE, P[0], [P[0][0] + s * 0.025, P[0][1] + 0.08, P[0][2] + 0.1], 0.016, 0.005, { color: BONE, color2: BONEH, grad: 0, seg: 5 });      // the brow tine
    return P;
  };
  const PL = beam(-1), PR = beam(1);
  // tinsel: a red strand with gold beads looped between the tips
  const a = [PL[5][0], PL[5][1] + 0.03, PL[5][2] + 0.03], b = [PR[5][0], PR[5][1] + 0.03, PR[5][2] + 0.03];
  for (let i = 0; i <= 14; i++) { const t = i / 14, x = a[0] + (b[0] - a[0]) * t, y = a[1] - Math.sin(t * PI) * 0.11; m.sphere(i % 2 ? 0.014 : 0.011, { x, y, z: a[2] + 0.02 * Math.sin(t * PI), color: i % 2 ? 0xe0b040 : 0xd82030, color2: i % 2 ? 0xfff0a0 : 0xff5a60, grad: 0 }, 5, 4); }
  // the hunter's hat, hung by its brim on the left rack's tines: a tilted felt hat with a band, a badge and a long feather
  const hx = PL[3][0] - 0.03, hy = PL[3][1] + 0.0, hz = PL[3][2] + 0.09, tilt = 0.75;
  const hat = new Mesher();
  hat.cyl(0.05, 0.068, 0.09, 12, { y: 0.055, color: 0x3a7a4a, color2: 0x5aa060, grad: 0.3 });
  hat.cyl(0.036, 0.05, 0.02, 12, { y: 0.108, color: 0x3a7a4a, color2: 0x5aa060, grad: 0 });
  hat.cyl(0.11, 0.11, 0.012, 16, { y: 0.01, color: 0x2e6a3e, color2: 0x4a9858, grad: 0 });
  hat.cyl(0.07, 0.07, 0.024, 12, { y: 0.03, color: 0x7a1a20, grad: 0 });
  hat.sphere(0.015, { x: 0.045, y: 0.035, z: 0.045, color: 0xe0b040, color2: 0xfff0a0, grad: 0 }, 6, 4);
  taper(hat, THREE, [0.05, 0.04, 0.0], [0.1, 0.15, -0.02], 0.007, 0.002, { color: 0xe8e0c0, seg: 4, grad: 0 });
  hat.sphere(0.018, { x: 0.085, y: 0.11, z: -0.012, sx: 0.4, sy: 1.8, sz: 0.5, rz: -0.3, color: 0xc83030, color2: 0xf06a5a, grad: 0 }, 6, 4);
  const hg = hat.build(), mm = new THREE.Matrix4().compose(new THREE.Vector3(hx, hy, hz), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0.0, tilt)), new THREE.Vector3(1, 1, 1)); hg.applyMatrix4(mm);
  const body = new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })); g.add(body);
  g.add(new THREE.Mesh(hg, lambert({ side: THREE.DoubleSide })));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- scarves
// B / scarves: two knitted football scarves, one red and white and one black and white, pinned up crossed over each other like a banner: broad
// stripes, a heavy fringe, a thumbtack at every end, a sag between. No crests, no club names, only the colours. Origin: centre of the back. 1.4 x 0.06 x 0.6.
export function buildScarves(THREE, kit) {
  const { Mesher, lambert } = kit;
  const g = new THREE.Group(); g.name = 'scarves';
  const m = new Mesher();
  const scarf = (p0, p1, sag, z0, c1, c2, c3, width, nseg) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const pt = (t) => [p0[0] + dx * t, p0[1] + dy * t - sag * Math.sin(t * PI)];
    let prev = pt(0);
    for (let i = 0; i < nseg; i++) {
      const t1 = (i + 1) / nseg, cur = pt(t1), sx = cur[0] - prev[0], sy = cur[1] - prev[1], sl = Math.hypot(sx, sy), a = Math.atan2(sy, sx);
      const col = [0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0][i % 11] ? c2 : c1;
      const wob = 0.004 * Math.sin(i * 1.7);
      m.box(sl * 1.04, width, 0.016, { x: (prev[0] + cur[0]) / 2, y: (prev[1] + cur[1]) / 2, z: z0 + wob, rz: a, color: col, color2: mix(col, 0xffffff, 0.12), grad: 0.1 });
      prev = cur;
    }
    // the fringe at both ends: little tassels hanging down
    for (const [p, dir] of [[p0, -1], [p1, 1]]) for (let i = 0; i < 7; i++) {
      const off = (i / 6 - 0.5) * width * 0.9, ca = Math.cos(ang + (dir < 0 ? 0 : 0)), sa2 = Math.sin(ang);
      const ex = p[0] + dir * 0.02 * ca - sa2 * off, ey = p[1] + dir * 0.02 * sa2 + ca * off;
      m.box(0.013, 0.08, 0.008, { x: ex + dir * 0.012 * ca, y: ey - 0.04, z: z0 + 0.003, rz: -dir * 0.06, color: i % 2 ? c1 : c2, grad: 0 });
    }
    // the pins: a big round head at each end
    for (const p of [p0, p1]) { m.sphere(0.017, { x: p[0], y: p[1], z: z0 + 0.01, sz: 0.5, color: 0xe0b040, color2: 0xfff0a0, grad: 0 }, 6, 4); }
  };
  // red and white: upper left to lower right; black and white: upper right to lower left (in front)
  scarf([-0.64, 0.22], [0.62, -0.13], 0.09, 0.014, 0xd8202c, 0xf6f2ea, 0xd8202c, 0.15, 26);
  scarf([0.64, 0.2], [-0.62, -0.15], 0.07, 0.03, 0x1c1c20, 0xf6f2ea, 0x1c1c20, 0.15, 26);
  // a third thing in the middle where they cross: a tiny red-and-black pompom on a string (club colours of nobody)
  m.sphere(0.035, { x: 0.0, y: -0.04, z: 0.03, color: 0xd8202c, color2: 0xff5a5a, grad: 0.1 }, 8, 6);
  m.sphere(0.025, { x: 0.015, y: -0.03, z: 0.04, color: 0x1c1c20, grad: 0 }, 6, 4);
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- calendar
// B / calendar: the butcher's wall calendar, "MESARA ZLATNI PRASE" (a made-up shop), a big cartoon piglet in a chef's hat holding a sausage on the
// picture, the month's grid under it with the Sundays in red and the days crossed off, a tear-off pad, and a pencil on a string. Origin: the centre of its back.
// 0.35 x 0.03 x 0.5.
export function buildCalendar(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'calendar';
  const m = new Mesher();
  m.box(0.34, 0.46, 0.012, { z: 0.006, color: 0xf4efe0, grad: 0.1 });                                              // the board
  m.box(0.34, 0.035, 0.02, { y: 0.2125, z: 0.01, color: 0xd82a2a, color2: 0xf05a4a, grad: 0.1 });                  // the red header bar the pages hang from
  m.torus(0.014, 0.004, { y: 0.24, z: 0.012, color: 0x888890, grad: 0 }, 4, 8);                                    // the hanging loop
  m.box(0.016, 0.004, 0.008, { y: 0.2325, z: 0.014, color: 0xb8b8c0, grad: 0 });
  for (let i = 0; i < 5; i++) m.box(0.31 - i * 0.002, 0.0016, 0.014 + i * 0.0006, { y: -0.2275 + i * 0.0016, z: 0.014, color: i % 2 ? 0xe8e2d0 : 0xf8f4ea, grad: 0 });   // the pad of pages' edges at the bottom
  m.box(0.34, 0.012, 0.016, { y: -0.226, z: 0.012, color: 0x7a1a1a, grad: 0 });
  // the pencil on a string, hung from the left corner of the header
  m.rod([-0.15, 0.2, 0.02], [-0.158, 0.05, 0.022], 0.0018, { color: 0xe8e0c8, seg: 3, grad: 0 });
  m.rod([-0.16, 0.05, 0.022], [-0.148, -0.04, 0.024], 0.006, { color: 0xf0c020, seg: 6, grad: 0 });
  m.cone(0.006, 0.02, 6, { x: -0.1465, y: -0.05, z: 0.024, rz: -0.12, color: 0xe8c898, grad: 0 });
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const tex = canvasTex(256, 366, (x, w, h) => {
    x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w, h);
    // the picture: a sunny meadow, a piglet in a chef's hat with a huge sausage
    const py0 = 10, ph = 178;
    const sk = x.createLinearGradient(0, py0, 0, py0 + ph); sk.addColorStop(0, '#6ac0f0'); sk.addColorStop(1, '#d8f0ff'); x.fillStyle = sk; x.fillRect(8, py0, w - 16, ph);
    x.fillStyle = '#58b048'; x.beginPath(); x.moveTo(8, py0 + 120); x.quadraticCurveTo(100, py0 + 90, w - 8, py0 + 125); x.lineTo(w - 8, py0 + ph); x.lineTo(8, py0 + ph); x.fill();
    x.fillStyle = '#ffd840'; x.beginPath(); x.arc(212, py0 + 36, 20, 0, TAU); x.fill();
    const cx = 120, cy = py0 + 112;
    x.fillStyle = '#f6a0b0'; x.beginPath(); x.ellipse(cx, cy + 14, 58, 44, 0, 0, TAU); x.fill();                  // body
    x.beginPath(); x.arc(cx - 20, cy - 14, 36, 0, TAU); x.fill();                                                  // head
    x.fillStyle = '#e8708a'; x.beginPath(); x.moveTo(cx - 52, cy - 38); x.lineTo(cx - 40, cy - 62); x.lineTo(cx - 26, cy - 40); x.fill(); x.beginPath(); x.moveTo(cx + 2, cy - 40); x.lineTo(cx + 6, cy - 64); x.lineTo(cx - 14, cy - 44); x.fill();   // ears
    x.fillStyle = '#ee8098'; x.beginPath(); x.ellipse(cx - 20, cy - 4, 20, 14, 0, 0, TAU); x.fill(); x.fillStyle = '#7a2a3a'; x.beginPath(); x.arc(cx - 27, cy - 4, 3.5, 0, TAU); x.arc(cx - 13, cy - 4, 3.5, 0, TAU); x.fill();
    x.fillStyle = '#222'; x.beginPath(); x.arc(cx - 34, cy - 22, 4, 0, TAU); x.arc(cx - 6, cy - 22, 4, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 33, cy - 23, 1.5, 0, TAU); x.arc(cx - 5, cy - 23, 1.5, 0, TAU); x.fill();
    x.strokeStyle = '#7a2a3a'; x.lineWidth = 3; x.beginPath(); x.arc(cx - 20, cy + 6, 10, 0.2, PI - 0.2); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 40, cy - 56, 14, 0, TAU); x.arc(cx - 20, cy - 64, 17, 0, TAU); x.arc(cx, cy - 56, 14, 0, TAU); x.fill(); x.fillRect(cx - 42, cy - 56, 44, 18); x.strokeStyle = '#d0d0d8'; x.lineWidth = 2; x.strokeRect(cx - 42, cy - 56, 44, 18);   // the chef's hat
    x.save(); x.translate(cx + 36, cy + 12); x.rotate(-0.5); x.fillStyle = '#a8442a'; x.beginPath(); x.roundRect(-14, -50, 28, 100, 14); x.fill(); x.fillStyle = '#c85a3a'; x.beginPath(); x.roundRect(-9, -46, 8, 70, 4); x.fill(); x.fillStyle = '#ffd030'; x.beginPath(); x.moveTo(-14, -10); x.quadraticCurveTo(0, -20, 14, -10); x.lineTo(14, -4); x.quadraticCurveTo(0, -14, -14, -4); x.fill(); x.restore();   // the sausage with mustard
    x.fillStyle = '#f6a0b0'; x.beginPath(); x.ellipse(cx + 22, cy + 10, 12, 9, 0.2, 0, TAU); x.fill();
    // the banner with the shop's name (made up)
    x.fillStyle = '#d82a2a'; x.fillRect(8, py0 + ph - 34, w - 16, 34); x.fillStyle = '#ffe070'; x.font = 'bold 17px Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MESARA  ZLATNI PRASE', w / 2, py0 + ph - 17);
    // the month: header, week letters, 31 days from a Tuesday
    const gy = py0 + ph + 8;
    x.fillStyle = '#2a2a6a'; x.font = 'bold 22px Arial Black, sans-serif'; x.fillText('DECEMBAR  2026', w / 2, gy + 14);
    const cw = (w - 16) / 7, ch = 19, top = gy + 46;
    x.font = 'bold 13px Arial, sans-serif'; ['P', 'U', 'S', 'C', 'P', 'S', 'N'].forEach((d, i) => { x.fillStyle = i === 6 ? '#d82a2a' : '#555'; x.fillText(d, 8 + cw * (i + 0.5), top - 8); });
    x.font = 'bold 14px Arial, sans-serif';
    for (let d = 1; d <= 31; d++) { const idx = d - 1 + 1, col = idx % 7, row = Math.floor(idx / 7), px = 8 + cw * (col + 0.5), py = top + ch * (row + 0.5);
      x.fillStyle = col === 6 ? '#d82a2a' : '#222'; x.fillText(String(d), px, py);
      if (d <= 20) { x.strokeStyle = 'rgba(216,42,42,0.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 8, py - 8); x.lineTo(px + 8, py + 8); x.stroke(); }
      if (d === 31) { x.strokeStyle = '#2a62c8'; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 10, 0, TAU); x.stroke(); } }
    x.strokeStyle = '#bbb'; x.lineWidth = 1; for (let r = 0; r <= 6; r++) { x.beginPath(); x.moveTo(8, top + r * ch); x.lineTo(w - 8, top + r * ch); x.stroke(); }
  });
  const cm = new Mesher(); cm.plane(0.31, 0.4335, { x: 0, y: -0.0125, z: 0.0125, color: 0xffffff, grad: 0 });
  const face = new THREE.Mesh(cm.build(), lambert({ map: tex })); face.name = 'calendarFace'; g.add(face);
  return g;
}

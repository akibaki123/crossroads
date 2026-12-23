// ROOM VERSION A, slot `plates`: souvenir plates and a crystal bowl, as on every grandma's wall: a dark walnut board with a carved top and a shelf with a lip, three
// plates leaning on the shelf and two hung above, each with a painted scene made up for it (a bay with a sailboat, a snowy village, a girl in a folk costume, a rooster,
// a stone bridge, a jug of flowers) inside a gold rim, and a faceted crystal bowl full of wrapped sweets. 0.9 wide x 0.2 deep x 0.6 high. Origin: the centre of the back plate.
import { rng, TAU, PI } from './util.js';
import { mergeGeos } from './bits.js';

function platesTex(kit) {
  return kit.canvasTex(768, 512, (x, w, h) => {
    const R = rng(17), S = 256;                               // a 3 x 2 grid of 256 px cells
    const cell = (i, draw) => { x.save(); x.translate((i % 3) * S, Math.floor(i / 3) * S); x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, TAU); x.clip(); draw(); x.restore(); };
    const rim = (col) => { x.strokeStyle = col; x.lineWidth = 16; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 12, 0, TAU); x.stroke(); x.strokeStyle = '#2a4a9a'; x.lineWidth = 5; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 28, 0, TAU); x.stroke(); };
    cell(0, () => { let g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#9cd4f0'); g.addColorStop(0.5, '#e6f3f8'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = '#f6d84a'; x.beginPath(); x.arc(190, 70, 20, 0, TAU); x.fill();
      x.fillStyle = '#7a9a58'; x.beginPath(); x.moveTo(0, 140); x.quadraticCurveTo(60, 100, 130, 140); x.lineTo(130, 170); x.lineTo(0, 170); x.fill();
      const roofs = [[16, 140], [44, 130], [72, 136], [98, 138]]; x.fillStyle = '#f2ede0'; for (const [a, b] of roofs) x.fillRect(a, b, 20, 16); x.fillStyle = '#c8402a'; for (const [a, b] of roofs) { x.beginPath(); x.moveTo(a - 2, b); x.lineTo(a + 10, b - 9); x.lineTo(a + 22, b); x.fill(); }
      g = x.createLinearGradient(0, 160, 0, S); g.addColorStop(0, '#2f8ac4'); g.addColorStop(1, '#14508a'); x.fillStyle = g; x.fillRect(0, 160, S, S);
      x.fillStyle = '#f6f6f2'; x.beginPath(); x.moveTo(150, 80); x.lineTo(150, 175); x.lineTo(110, 175); x.fill(); x.fillStyle = '#e8524a'; x.beginPath(); x.moveTo(158, 95); x.lineTo(158, 175); x.lineTo(190, 175); x.fill(); x.fillStyle = '#4a2a16'; x.fillRect(100, 175, 100, 8);
      x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(30 + R() * 160, 195 + i * 9); x.lineTo(60 + R() * 160, 195 + i * 9); x.stroke(); } rim('#d9a441'); });
    cell(1, () => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#5a7ab8'); g.addColorStop(1, '#d9e6f2'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = '#f2f6fb'; x.beginPath(); x.moveTo(0, 150); x.quadraticCurveTo(120, 110, 256, 150); x.lineTo(256, 256); x.lineTo(0, 256); x.fill();
      x.fillStyle = '#c9b48a'; x.fillRect(96, 100, 44, 56); x.fillStyle = '#b04a2a'; x.beginPath(); x.moveTo(90, 102); x.lineTo(118, 62); x.lineTo(146, 102); x.fill(); x.fillStyle = '#c9b48a'; x.fillRect(116, 34, 10, 30); x.fillStyle = '#b04a2a'; x.beginPath(); x.moveTo(112, 36); x.lineTo(121, 14); x.lineTo(130, 36); x.fill(); x.fillStyle = '#f6d84a'; x.fillRect(110, 124, 12, 20);
      for (const [a, b] of [[40, 160], [170, 150], [200, 170]]) { x.fillStyle = '#8a5a3a'; x.fillRect(a, b, 26, 18); x.fillStyle = '#f2f6fb'; x.beginPath(); x.moveTo(a - 3, b); x.lineTo(a + 13, b - 12); x.lineTo(a + 29, b); x.fill(); }
      for (const [a, b, s] of [[20, 200, 22], [230, 120, 20], [64, 124, 18]]) { x.fillStyle = '#1e4a38'; x.beginPath(); x.moveTo(a, b - s); x.lineTo(a - s * 0.5, b); x.lineTo(a + s * 0.5, b); x.fill(); } rim('#d9a441'); });
    cell(2, () => { x.fillStyle = '#f2e6c4'; x.fillRect(0, 0, S, S); x.fillStyle = '#c8e0a8'; x.beginPath(); x.arc(S / 2, 270, 150, 0, TAU); x.fill();
      x.fillStyle = '#f0c8a0'; x.beginPath(); x.arc(128, 74, 24, 0, TAU); x.fill(); x.fillStyle = '#3a2410'; x.beginPath(); x.arc(128, 62, 25, PI, TAU); x.fill(); x.fillRect(103, 60, 8, 56); x.fillRect(145, 60, 8, 56);
      x.fillStyle = '#d83a30'; x.fillRect(100, 98, 56, 18); x.fillStyle = '#f4f0e6'; x.beginPath(); x.moveTo(104, 112); x.lineTo(152, 112); x.lineTo(176, 190); x.lineTo(80, 190); x.fill(); x.fillStyle = '#2a4a9a'; x.fillRect(100, 140, 56, 12); x.fillStyle = '#d83a30'; x.fillRect(86, 176, 84, 10);
      x.fillStyle = '#233a6a'; x.fillRect(110, 190, 14, 26); x.fillRect(132, 190, 14, 26); x.fillStyle = '#f4f0e6'; x.fillRect(72, 124, 30, 9); x.fillRect(154, 124, 30, 9);
      for (let i = 0; i < 10; i++) { const a = 30 + i * 20, b = 220 + (i % 2) * 8; x.fillStyle = ['#d83a30', '#f6d84a', '#2a5ac8'][i % 3]; x.beginPath(); x.arc(a, b, 7, 0, TAU); x.fill(); } rim('#c89a38'); });
    cell(3, () => { x.fillStyle = '#f7ecc4'; x.fillRect(0, 0, S, S); x.fillStyle = '#8fbf6a'; x.fillRect(0, 190, S, 70);
      x.fillStyle = '#c8321e'; x.beginPath(); x.ellipse(120, 140, 52, 40, -0.3, 0, TAU); x.fill(); x.beginPath(); x.arc(168, 84, 24, 0, TAU); x.fill(); x.fillStyle = '#e8a020'; x.beginPath(); x.moveTo(190, 84); x.lineTo(214, 92); x.lineTo(190, 98); x.fill();
      x.fillStyle = '#1e5a8a'; x.beginPath(); x.moveTo(78, 120); x.quadraticCurveTo(28, 50, 56, 40); x.quadraticCurveTo(62, 90, 94, 110); x.fill(); x.fillStyle = '#2a8a4a'; x.beginPath(); x.moveTo(74, 130); x.quadraticCurveTo(16, 100, 24, 70); x.quadraticCurveTo(50, 100, 90, 125); x.fill();
      x.fillStyle = '#e83a28'; x.beginPath(); x.arc(160, 62, 8, 0, TAU); x.arc(170, 60, 8, 0, TAU); x.arc(180, 64, 8, 0, TAU); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(172, 82, 3, 0, TAU); x.fill();
      x.strokeStyle = '#e8a020'; x.lineWidth = 6; x.beginPath(); x.moveTo(110, 178); x.lineTo(108, 212); x.moveTo(132, 176); x.lineTo(136, 212); x.stroke(); rim('#d9a441'); });
    cell(4, () => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#f0d8a0'); g.addColorStop(0.5, '#f8ecd0'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = '#6a8a5a'; x.beginPath(); x.moveTo(0, 130); x.quadraticCurveTo(60, 90, 120, 130); x.lineTo(256, 118); x.lineTo(256, 256); x.lineTo(0, 256); x.fill();
      x.fillStyle = '#4a96b8'; x.fillRect(0, 170, S, 90); x.fillStyle = '#d8cdb4'; x.fillRect(20, 120, 216, 24); x.fillRect(20, 144, 216, 46);
      x.fillStyle = '#4a96b8'; for (const a of [60, 128, 196]) { x.beginPath(); x.arc(a, 190, 26, PI, TAU); x.fill(); } x.strokeStyle = '#a89c80'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(20 + i * 18, 144); x.lineTo(20 + i * 18, 160); x.stroke(); }
      x.fillStyle = '#d8cdb4'; x.fillRect(200, 80, 26, 50); x.fillStyle = '#a8402a'; x.beginPath(); x.moveTo(196, 82); x.lineTo(213, 60); x.lineTo(230, 82); x.fill(); rim('#d9a441'); });
    cell(5, () => { x.fillStyle = '#e6f0e0'; x.fillRect(0, 0, S, S); x.fillStyle = '#2a5ac8'; x.beginPath(); x.moveTo(98, 150); x.lineTo(158, 150); x.lineTo(170, 230); x.lineTo(86, 230); x.fill(); x.fillStyle = '#f2e6c4'; x.fillRect(96, 170, 64, 10);
      for (const [a, b, c] of [[100, 90, '#d83a30'], [128, 70, '#f6d84a'], [156, 92, '#d83a30'], [112, 116, '#f6f0e6'], [146, 118, '#9a4ac0'], [128, 104, '#e8782a']]) { x.strokeStyle = '#3a7a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b + 12); x.lineTo(128, 150); x.stroke(); x.fillStyle = c; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(a + Math.cos(k * 1.05) * 11, b + Math.sin(k * 1.05) * 11, 9, 0, TAU); x.fill(); } x.fillStyle = '#6a3a10'; x.beginPath(); x.arc(a, b, 5, 0, TAU); x.fill(); } rim('#c89a38'); });
  });
}

export function buildPlates(THREE, kit) {
  const g = new THREE.Group(); g.name = 'plates';
  const m = new kit.Mesher();
  const WAL = 0x4a2b1f, WAL2 = 0x6a4028, LIGHT = 0x8a5a38, GOLD = 0xd9a441;
  const BW = 0.86, BH = 0.6;
  m.box(BW, BH - 0.04, 0.02, { y: -0.02, z: 0.01, color: WAL, color2: WAL2, grad: 0.15 });
  m.box(BW - 0.05, BH - 0.09, 0.006, { y: -0.02, z: 0.023, color: 0x58341f, color2: 0x6a4028, grad: 0.1 });
  m.box(BW, 0.014, 0.026, { y: BH / 2 - 0.045, z: 0.013, color: LIGHT, grad: 0 });
  for (let i = 0; i < 11; i++) m.cyl(0.032, 0.032, 0.02, 10, { x: -BW / 2 + 0.044 + i * 0.079, y: BH / 2 - 0.035, z: 0.01, rx: PI / 2, color: WAL2, color2: LIGHT, grad: 0.1 });
  const SY = -0.205;
  m.box(BW + 0.01, 0.026, 0.14, { y: SY, z: 0.07, color: WAL2, color2: LIGHT, grad: 0.1 });
  m.box(BW + 0.01, 0.02, 0.012, { y: SY + 0.023, z: 0.135, color: WAL, grad: 0 });
  m.box(BW + 0.01, 0.018, 0.012, { y: SY - 0.022, z: 0.135, color: LIGHT, grad: 0 });
  for (const s of [-1, 1]) m.box(0.03, 0.07, 0.12, { x: s * (BW / 2 - 0.06), y: SY - 0.05, z: 0.06, color: WAL, grad: 0.1 });
  // the crystal bowl: a faceted dish on a foot, pale blue-white, with wrapped sweets
  const bx = -0.3, by = SY + 0.013;
  m.cyl(0.05, 0.05, 0.012, 10, { x: bx, y: by + 0.006, z: 0.07, color: 0xe4f0f6, grad: 0 });
  m.cyl(0.012, 0.012, 0.03, 8, { x: bx, y: by + 0.025, z: 0.07, color: 0xf0f8fc, grad: 0 });
  m.cyl(0.095, 0.04, 0.085, 10, { x: bx, y: by + 0.085, z: 0.07, color: 0xd2e6f2, color2: 0xf4fbff, grad: 0.2 });
  m.torus(0.095, 0.006, { x: bx, y: by + 0.128, z: 0.07, rx: PI / 2, color: 0xffffff, grad: 0 }, 4, 10);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, col = [0xc0392b, 0x2f6ab0, 0xe0b030, 0x3a8a4c, 0xe8e0d0][i % 5]; m.sphere(0.017, { x: bx + Math.cos(a) * (0.015 + (i % 3) * 0.025), y: by + 0.118 + (i % 3) * 0.01, z: 0.07 + Math.sin(a) * (0.015 + (i % 3) * 0.02), sx: 1.4, color: col, grad: 0 }, 5, 4); }
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'board' }));
  // the plates (one textured mesh, a 3 x 2 atlas) and their gold rims
  const geos = [], rims = new kit.Mesher();
  const plate = (cx, cy, cz, r, cell, lean) => {
    const geo = new THREE.CircleGeometry(r, 28), uv = geo.attributes.uv, col = cell % 3, row = Math.floor(cell / 3);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + uv.getX(i)) / 3, 1 - (row + 1 - uv.getY(i)) / 2);
    geo.rotateX(-lean); geo.translate(cx, cy, cz + 0.002); geos.push(geo);
    rims.torus(r, 0.005, { x: cx, y: cy, z: cz + 0.002, rx: -lean, color: GOLD, color2: 0xf0c868, grad: 0.1 }, 4, 22);
    rims.cyl(r * 0.99, r * 0.99, 0.004, 22, { x: cx, y: cy, z: cz - 0.001, rx: PI / 2 - lean, color: 0xf2ece0, grad: 0 });
  };
  const L = 0.16, PY = SY + 0.013 + 0.1 * Math.cos(L);
  plate(-0.06, PY, 0.04, 0.1, 0, L); plate(0.15, PY, 0.04, 0.1, 1, L); plate(0.36, PY, 0.04, 0.1, 2, L);
  plate(-0.18, 0.1, 0.03, 0.115, 3, 0.06); plate(0.17, 0.1, 0.03, 0.115, 4, 0.06);
  plate(0.0, 0.215, 0.03, 0.065, 5, 0.04);
  for (const hx of [-0.18, 0.17]) { rims.rod([hx, 0.215, 0.024], [hx, 0.235, 0.03], 0.0025, { color: 0x2a2018, seg: 3, grad: 0 }); rims.sphere(0.006, { x: hx, y: 0.236, z: 0.03, color: GOLD, grad: 0 }, 5, 4); }
  g.add(Object.assign(new THREE.Mesh(mergeGeos(THREE, geos), new THREE.MeshLambertMaterial({ map: platesTex(kit) })), { name: 'plateFaces' }));
  g.add(Object.assign(new THREE.Mesh(rims.build(), kit.lambert()), { name: 'plateRims' }));
  return g;
}

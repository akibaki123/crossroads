// ROOM VERSION A, slot `wallunit`: the dark walnut wall unit ("elementi"), 3.2 x 0.5 x 2.33, facing +z, origin on the floor at the middle of its footprint.
// From the left: a glass cabinet (crystal and a tea set, lit from inside), the TV in the open niche up at the top (its board at 1.8 m: over the heads of
// the players, so the whole picture is seen from every seat) with the shelf of the photo, a bottle, a vase and the radio below it,
// open shelves (folded towels, the hi-fi with two speakers), and a two-door wardrobe at the end. Cupboard doors below and above, brass pulls.
// Markers: tvSpot (the top niche, on its board), catSpot (the top, on a doily). Meshes: wood and things (vertex colours), glass, glow, the photo.
import { rng, texMat, marker, PI } from './util.js';

const W = 3.2, D = 0.46, H = 2.33, PL = 0.07, BASE = 0.76, MID = 1.62, T = 0.03;
const TVY = 1.8;   // the TV's board: high in the niche, so its whole screen is seen over the heads of the players (the room round, one-world rule: room/sight.js)
const WALNUT = 0x4d2e21, DOOR = 0x65402b, DOOR2 = 0x6e4630, LINE = 0x321a10, BACK = 0x2b1913, BRASS = 0xcfa243;
const BAYS = [[-1.6, -0.8], [-0.8, 0.1], [0.1, 0.9], [0.9, 1.6]];

export function buildWallunit(THREE, kit) {
  const g = new THREE.Group(); g.name = 'wallunit';
  const m = new kit.Mesher(), glow = new kit.Mesher(), R = rng(17);
  const FZ = D / 2;
  // ---- the carcass
  m.box(W - 0.04, PL, D - 0.08, { y: PL / 2, z: -0.02, color: 0x1f120c, grad: 0 });                       // the plinth, set back in shadow
  m.box(W, T, D, { y: H - T / 2, color: WALNUT, color2: 0x5a3626, grad: 0.1 });                          // the top board
  m.box(W - 0.02, H - PL, 0.02, { y: (H + PL) / 2, z: -FZ + 0.011, color: BACK, grad: 0.2 });          // the back
  for (let i = 0; i <= BAYS.length; i++) { const x = i === 0 ? -W / 2 + T / 2 : i === BAYS.length ? W / 2 - T / 2 : BAYS[i][0]; m.box(T, H - PL, D - 0.02, { x, y: (H + PL) / 2, z: -0.01, color: WALNUT, color2: 0x5a3626, grad: 0.15 }); }
  const shelf = (b, y, z = -0.01, d = D - 0.04) => m.box(BAYS[b][1] - BAYS[b][0] - T, T * 0.8, d, { x: (BAYS[b][0] + BAYS[b][1]) / 2, y, z, color: WALNUT, color2: 0x5a3626, grad: 0.1 });
  for (let b = 0; b < 4; b++) { shelf(b, BASE); if (b !== 1) shelf(b, MID); }
  shelf(1, TVY - T * 0.4); shelf(1, 1.4); shelf(2, 1.06); shelf(2, 1.38); shelf(3, 1.5);

  // ---- a door: slab, a thin moulding frame, a brass pull. cx, y0..y1, w, the pull's side (-1 left edge, +1 right edge)
  const door = (cx, y0, y1, w, side, o = {}) => {
    const h = y1 - y0, cy = (y0 + y1) / 2, k = 1 + (R() - 0.5) * 0.1, c = o.color || DOOR;
    m.box(w - 0.006, h - 0.006, 0.022, { x: cx, y: cy, z: FZ - 0.011, color: c, color2: o.color2 || DOOR2, grad: 0.12 + R() * 0.06 });
    const fz = FZ + 0.0015, ih = h - 0.1, iw = w - 0.1;
    if (iw > 0.08 && ih > 0.08) m.box(iw, ih, 0.006, { x: cx, y: cy, z: fz + 0.001, color: DOOR2, color2: 0x7a4e35, grad: 0.15 });
    const px = cx + side * (w / 2 - 0.05), py = y0 < 0.1 ? Math.min(y1 - 0.1, 1.0) : y0 + 0.1;
    m.box(0.011, 0.11, 0.008, { x: px, y: py, z: FZ + 0.024, color: BRASS, grad: 0.1 });
    for (const sy of [-1, 1]) m.box(0.011, 0.011, 0.02, { x: px, y: py + sy * 0.045, z: FZ + 0.014, color: 0xa87f2a, grad: 0 });
    return k;
  };
  const pair = (b, y0, y1, o) => { const [a, c] = BAYS[b], mid = (a + c) / 2, w = (c - a - T) / 2; door(mid - w / 2 - 0.0, y0, y1, w, 1, o); door(mid + w / 2, y0, y1, w, -1, o); };
  for (let b = 0; b < 3; b++) pair(b, PL + 0.005, BASE - 0.005, { color: 0x5c3925 });                 // the cupboards below
  for (let b = 0; b < 3; b++) if (b !== 1) pair(b, MID + 0.003, H - T - 0.003, {});                    // the cupboards above (bay 1 is the open TV niche)
  pair(3, PL + 0.005, 1.5 - 0.003, { color: 0x5c3925 }); pair(3, 1.5 + 0.003, H - T - 0.003, {});         // the wardrobe: a lower and an upper pair

  // ---- bay 0: the glass cabinet: a mirror back lit warm, two glass shelves, the crystal and the tea set
  const g0 = BAYS[0], cx0 = (g0[0] + g0[1]) / 2, bw0 = g0[1] - g0[0] - T;
  glow.box(bw0 - 0.01, MID - BASE - 0.03, 0.01, { x: cx0, y: (MID + BASE) / 2, z: -FZ + 0.03, color: 0xf1d7a1, color2: 0xc9a46a, grad: 0.35 });
  glow.box(bw0 - 0.01, 0.01, D - 0.1, { x: cx0, y: MID - 0.02, z: -0.04, color: 0xfff0c8, grad: 0 });   // the light strip under the top
  m.box(bw0, 0.012, D - 0.1, { x: cx0, y: 1.2, z: 0.0, color: 0xcfe6e8, grad: 0 }); m.box(bw0, 0.012, D - 0.1, { x: cx0, y: 1.43, z: 0.0, color: 0xcfe6e8, grad: 0 });
  const GL = 0xdcecf2, GLW = 0xf6fbfd;
  const stem = (x, y, z, s = 1) => { m.cyl(0.026 * s, 0.026 * s, 0.003, 6, { x, y: y + 0.0015, z, color: GL, grad: 0 }); m.cyl(0.004, 0.004, 0.06 * s, 4, { x, y: y + 0.03 * s, z, color: GL, grad: 0 });
    m.cyl(0.03 * s, 0.014 * s, 0.062 * s, 7, { x, y: y + 0.09 * s, z, color: GL, color2: GLW, grad: 0.2 }); };
  for (let i = 0; i < 5; i++) stem(cx0 - 0.28 + i * 0.14, 1.206, -0.09, 1);                               // the crystal on the lower glass shelf (back row)
  for (let i = 0; i < 4; i++) stem(cx0 - 0.2 + i * 0.14, 1.436, -0.06, 0.85);                          // upper shelf: smaller glasses
  const cup = (x, y, z, c = 0xf7f3ea) => { m.cyl(0.05, 0.04, 0.008, 8, { x, y: y + 0.004, z, color: c, grad: 0 }); m.cyl(0.034, 0.022, 0.05, 7, { x, y: y + 0.033, z, color: c, color2: 0xffffff, grad: 0.15 }); m.box(0.016, 0.03, 0.006, { x: x + 0.04, y: y + 0.035, z, color: c, grad: 0 }); };
  for (let i = 0; i < 4; i++) cup(cx0 - 0.27 + i * 0.1, BASE + 0.01, 0.1);                                  // cups and saucers on the bottom
  for (let i = 0; i < 2; i++) cup(cx0 - 0.15 + i * 0.1, BASE + 0.01, -0.02, 0xefe6cf);
  m.sphere(0.075, { x: cx0 + 0.2, y: BASE + 0.085, z: 0.0, sy: 0.85, color: 0xf3eee2, color2: 0xffffff, grad: 0.15 }, 9, 6);   // the teapot
  m.cyl(0.035, 0.04, 0.02, 7, { x: cx0 + 0.2, y: BASE + 0.15, z: 0.0, color: 0xf3eee2 }); m.sphere(0.014, { x: cx0 + 0.2, y: BASE + 0.168, z: 0.0, color: 0x2f5fa8 }, 5, 4);
  m.rod([cx0 + 0.15, BASE + 0.09, 0.0], [cx0 + 0.07, BASE + 0.13, 0.0], 0.012, { color: 0xf3eee2, seg: 5 }); m.box(0.012, 0.06, 0.012, { x: cx0 + 0.27, y: BASE + 0.09, z: 0.0, color: 0xf3eee2 });
  m.sphere(0.05, { x: cx0 - 0.25, y: BASE + 0.07, z: -0.12, sy: 0.9, color: 0xf3eee2 }, 8, 5); m.sphere(0.012, { x: cx0 - 0.25, y: BASE + 0.13, z: -0.12, color: 0x2f5fa8 }, 5, 4);  // a sugar bowl
  m.cyl(0.09, 0.09, 0.006, 10, { x: cx0 + 0.02, y: BASE + 0.003, z: -0.15, color: 0xd9ae4a, grad: 0 }); // a gilt plate
  // the glass doors in front: slim stiles
  for (const sx of [-1, 1]) { m.box(0.014, MID - BASE, 0.02, { x: cx0 + sx * (bw0 / 2 - 0.007), y: (MID + BASE) / 2, z: FZ - 0.01, color: 0x45291b });
    m.box(0.014, MID - BASE, 0.02, { x: cx0 + sx * 0.007, y: (MID + BASE) / 2, z: FZ - 0.01, color: 0x45291b }); }
  m.box(bw0, 0.02, 0.02, { x: cx0, y: MID - 0.012, z: FZ - 0.01, color: 0x45291b }); m.box(bw0, 0.02, 0.02, { x: cx0, y: BASE + 0.012, z: FZ - 0.01, color: 0x45291b });
  for (const sx of [-1, 1]) m.box(0.01, 0.1, 0.012, { x: cx0 + sx * 0.04, y: 1.18, z: FZ + 0.012, color: BRASS });

  // ---- bay 1: the TV niche (its board is the TV's floor), the shelf above it: a photo, a bottle, a vase, books
  const g1 = BAYS[1], cx1 = (g1[0] + g1[1]) / 2;
  const sillY = 1.4 + T * 0.4 + 0.0;
  // the photo (a cartoon family in a small wooden frame on a little easel)
  m.box(0.17, 0.2, 0.015, { x: cx1 - 0.3, y: sillY + 0.1, z: -0.04, rx: -0.12, color: 0x7a4a2a, grad: 0.1 });
  m.box(0.015, 0.14, 0.01, { x: cx1 - 0.3, y: sillY + 0.07, z: -0.1, rx: 0.3, color: 0x4a2b1c });
  // the bottle and a vase
  const bx = cx1 + 0.04;
  m.cyl(0.03, 0.03, 0.1, 8, { x: bx, y: sillY + 0.05, z: -0.04, color: 0x2e4a2a, color2: 0x3f6a38, grad: 0.15 }); m.cyl(0.012, 0.03, 0.04, 8, { x: bx, y: sillY + 0.12, z: -0.04, color: 0x2e4a2a });
  m.cyl(0.011, 0.011, 0.05, 8, { x: bx, y: sillY + 0.165, z: -0.04, color: 0x2e4a2a }); m.cyl(0.013, 0.013, 0.012, 8, { x: bx, y: sillY + 0.195, z: -0.04, color: 0xcfa243 }); m.cyl(0.0305, 0.0305, 0.04, 8, { x: bx, y: sillY + 0.045, z: -0.04, color: 0xe8dcc0, grad: 0 });
  m.sphere(0.055, { x: cx1 + 0.22, y: sillY + 0.07, z: -0.05, sy: 1.2, color: 0xf0ece0, color2: 0xffffff, grad: 0.1 }, 8, 6); m.cyl(0.02, 0.03, 0.05, 8, { x: cx1 + 0.22, y: sillY + 0.15, z: -0.05, color: 0xf0ece0 });
  m.cyl(0.0565, 0.0565, 0.012, 8, { x: cx1 + 0.22, y: sillY + 0.07, z: -0.05, color: 0x2f5fa8, grad: 0 });
  for (let i = 0; i < 4; i++) { const hh = 0.14 + R() * 0.04; m.box(0.025, hh, 0.12, { x: cx1 + 0.3 + i * 0.027, y: sillY + hh / 2, z: -0.05, color: [0x7a2a24, 0x2a4a6a, 0xa8873a, 0x3a5a3a][i], grad: 0.15 }); }

  // the open niche below the shelf (the TV used to stand here): a valve radio with a lit dial, a stack of records in their sleeves, a pot plant on a doily
  { const by = BASE + T * 0.4, rx = cx1 - 0.18;
    m.box(0.34, 0.2, 0.15, { x: rx, y: by + 0.1, z: 0.0, color: 0x7a4a2a, color2: 0x95603a, grad: 0.2 });                                // the radio's wooden case
    m.box(0.2, 0.15, 0.006, { x: rx - 0.05, y: by + 0.1, z: 0.078, color: 0xc9b98a, color2: 0xe0d2a2, grad: 0.15 });                       // the speaker cloth
    glow.box(0.08, 0.05, 0.004, { x: rx + 0.11, y: by + 0.145, z: 0.079, color: 0xffc070, color2: 0xffe0a0, grad: 0.2 });                  // the lit dial
    m.cyl(0.016, 0.016, 0.014, 8, { x: rx + 0.11, y: by + 0.075, z: 0.085, rx: PI / 2, color: 0x2a1a10, grad: 0 }); m.cyl(0.016, 0.016, 0.014, 8, { x: rx + 0.14, y: by + 0.045, z: 0.085, rx: PI / 2, color: 0xcfa243, grad: 0 });   // two knobs
    for (let i = 0; i < 5; i++) m.box(0.31, 0.006, 0.31, { x: cx1 + 0.12, y: by + 0.003 + i * 0.009, z: 0.01, ry: (i - 2) * 0.05, color: [0x2a4a6a, 0x7a2a24, 0xe8dcc0, 0x3a5a3a, 0x1a1a1a][i], grad: 0 });   // the records
    m.cyl(0.14, 0.14, 0.004, 12, { x: cx1 + 0.12, y: by + 0.052, z: 0.01, color: 0xf6efdc, grad: 0 });                                    // a lace doily on the sleeves
    m.cyl(0.045, 0.032, 0.07, 8, { x: cx1 + 0.12, y: by + 0.089, z: 0.01, color: 0xb5603a, color2: 0xd0785a, grad: 0.15 }); m.sphere(0.07, { x: cx1 + 0.12, y: by + 0.17, z: 0.01, sy: 0.8, color: 0x3a7a3a, color2: 0x5aa04a, grad: 0.3 }, 7, 5);   // the pot and the plant
  }

  // ---- bay 2: open shelves. Folded towels at the bottom, the hi-fi in the middle, more towels at the top.
  const g2 = BAYS[2], cx2 = (g2[0] + g2[1]) / 2, bw2 = g2[1] - g2[0] - T;
  const towels = (y0, cols, w = 0.62) => { let y = y0; cols.forEach((c, i) => { const th = 0.04 + R() * 0.012, ww = w - R() * 0.04, dd = 0.3 - R() * 0.03;
      m.box(ww, th, dd, { x: cx2 + (R() - 0.5) * 0.03, y: y + th / 2, z: 0.03, color: c, color2: c, grad: 0.1 });
      m.box(ww + 0.002, 0.004, dd * 0.99, { x: cx2, y: y + th * 0.5, z: 0.03, color: 0xffffff, grad: 0 }); y += th; }); return y; };
  towels(BASE + 0.016, [0xf1e6c8, 0xa7cfc0, 0xe3a3a0, 0x9fb7d4, 0xf2d58a, 0xe9e2d6]);
  towels(1.38 + 0.012, [0xd9a0a8, 0xf0ead8, 0x9cc4b8, 0xcfc08a]);
  // the hi-fi: a deck in the middle (cassette window, buttons, a lit display) and a speaker each side, on the board at 1.06
  const hy = 1.06 + T * 0.4, hx = cx2;
  m.box(0.34, 0.2, 0.2, { x: hx, y: hy + 0.1, z: 0.04, color: 0x2e2e32, color2: 0x4a4a52, grad: 0.2 });
  m.box(0.3, 0.07, 0.006, { x: hx, y: hy + 0.13, z: 0.143, color: 0x15151a, grad: 0 });             // the cassette window
  glow.box(0.26, 0.04, 0.003, { x: hx, y: hy + 0.13, z: 0.147, color: 0x354a42, color2: 0x6a8a74, grad: 0.1 });
  glow.box(0.07, 0.016, 0.003, { x: hx + 0.09, y: hy + 0.175, z: 0.146, color: 0x7dffb0, grad: 0 });   // the display
  for (let i = 0; i < 6; i++) m.box(0.03, 0.016, 0.01, { x: hx - 0.12 + i * 0.045, y: hy + 0.055, z: 0.143, color: 0xc8c4b8, grad: 0 });
  m.cyl(0.015, 0.015, 0.012, 8, { x: hx - 0.1, y: hy + 0.175, z: 0.145, rx: PI / 2, color: 0xb9b5a8 });
  for (const sx of [-1, 1]) { const sxp = hx + sx * 0.27;
    m.box(0.19, 0.31, 0.2, { x: sxp, y: hy + 0.155, z: 0.04, color: 0x3a2a20, color2: 0x4e3a2c, grad: 0.15 });
    m.cyl(0.07, 0.07, 0.008, 10, { x: sxp, y: hy + 0.105, z: 0.144, rx: PI / 2, color: 0x1a1a1c, grad: 0 }); m.cyl(0.032, 0.032, 0.01, 8, { x: sxp, y: hy + 0.105, z: 0.146, rx: PI / 2, color: 0x32323a, grad: 0 });
    m.cyl(0.03, 0.03, 0.008, 8, { x: sxp, y: hy + 0.24, z: 0.144, rx: PI / 2, color: 0x1a1a1c, grad: 0 }); }

  // ---- bay 3 is the wardrobe: tall doors, a trim line across between its lower and upper pair
  m.box(0.7 - T, 0.02, 0.026, { x: (BAYS[3][0] + BAYS[3][1]) / 2, y: 1.5, z: FZ - 0.006, color: LINE, grad: 0 });

  // ---- the plinth line and a thin top cornice

  const wood = new THREE.Mesh(m.build(), kit.lambert()); wood.name = 'wood'; g.add(wood);
  const gl = new THREE.Mesh(glow.build(), kit.basic()); gl.name = 'glow'; g.add(gl);
  // the glass of the cabinet: a pale film in front of the crystal (transparent, so the mirror back shows through)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(bw0 - 0.03, MID - BASE - 0.03), new THREE.MeshLambertMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.12, depthWrite: false }));
  glass.position.set(cx0, (MID + BASE) / 2, FZ - 0.012); glass.name = 'glass'; g.add(glass);
  // the photo's picture: a cartoon family of three
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.165), new THREE.MeshLambertMaterial({ map: photoTex(kit) }));
  photo.position.set(cx1 - 0.3, sillY + 0.1, -0.0305); photo.rotation.x = -0.12; photo.name = 'photo'; g.add(photo);
  marker(THREE, g, 'tvSpot', cx1, TVY, 0);
  marker(THREE, g, 'catSpot', 0.55, H + 0.002, 0);
  return g;
}

// a drawn family portrait, three round-faced cartoon people (made up: nobody real)
function photoTex(kit) {
  return kit.canvasTex(128, 160, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9c8a2'); g.addColorStop(1, '#b8a47c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const face = (cx, cy, r, skin, hair, mouth) => {
      x.fillStyle = '#4a3a8a'; x.beginPath(); x.ellipse(cx, cy + r * 2.0, r * 1.3, r * 1.1, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = hair; x.beginPath(); x.arc(cx, cy - r * 0.2, r * 1.08, Math.PI, 0); x.fill();
      x.fillStyle = skin; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.fillStyle = hair; x.beginPath(); x.arc(cx, cy - r * 0.35, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(cx - r * 0.35, cy, r * 0.1, 0, 7); x.arc(cx + r * 0.35, cy, r * 0.1, 0, 7); x.fill();
      x.strokeStyle = '#7a2a2a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy + r * 0.2, r * 0.45, 0.2, Math.PI - 0.2); x.stroke();
    };
    face(36, 78, 22, '#e8b88a', '#5a3a22'); face(92, 72, 22, '#d9a272', '#2a2a2a'); face(64, 104, 15, '#e8b88a', '#b8803a');
    x.strokeStyle = '#6a4a2a'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
  }, {});
}

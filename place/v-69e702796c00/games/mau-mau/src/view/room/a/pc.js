// ROOM VERSION A, slot `pc`: an old computer of about 1990 on its own desk, as it stood in a flat: a beige CRT monitor (deep, with a curved glass showing
// green text and a blinking cursor), a beige desktop box under it with two floppy drives and a turbo light, a beige keyboard, a mouse on a pad, floppy
// disks (a stack and a flip-top box), a cup of pencils, all on a laminate desk with a drawer pedestal, and a little vinyl chair pushed into its knee space.
// No brand: the badge says only "RACUNAR". About 1.2 x 0.68 x 1.3. Origin: the desk's footprint centre on the floor, its back toward -z, facing +z.
// Marker `screen` ({ w, h }) on the glass. update(dt) blinks the cursor.
import { rng, marker, TAU, PI } from './util.js';

const SW = 0.30, SH = 0.225;           // the glass (m)

function screenTex(kit) {
  return kit.canvasTex(320, 240, (x, w, h) => {
    x.fillStyle = '#07150b'; x.fillRect(0, 0, w, h);
    const g = x.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.62); g.addColorStop(0, 'rgba(60,130,70,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.font = 'bold 17px monospace'; x.textBaseline = 'top'; x.fillStyle = '#5dff7c';
    const lines = ['RACUNAR  1.0   (c) 1991', '', 'C:\\> DIR', ' KARTE    EXE   14336', ' MAUMAU   BAS    2048', ' TESTERA  TXT     512', ' 3 FILE(S)  FREE 1.2M', '', 'C:\\> MAUMAU'];
    lines.forEach((l, i) => x.fillText(l, 12, 12 + i * 22));
    for (let y = 0; y < h; y += 3) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, y, w, 1); }   // scanlines
  });
}

export function buildPc(THREE, kit) {
  const g = new THREE.Group(); g.name = 'pc';
  const m = new kit.Mesher();
  const R = rng(4);
  const BEIGE = 0xd8cfb4, BEIGE2 = 0xe6dec6, BEIGED = 0xb3a98c, DARK = 0x1c1a18, LAM = 0xc79a62, LAM2 = 0xd8ad74, EDGE = 0x5a3820;
  const DW = 1.2, DD = 0.6, DT = 0.74;           // the desk: width, depth, top height

  // ---- the desk: a top with a dark edge, a drawer pedestal on the left, a panel leg on the right, a back modesty panel
  m.box(DW, 0.03, DD, { y: DT - 0.015, color: LAM, color2: LAM2, grad: 0.1 });
  m.box(DW + 0.004, 0.012, DD + 0.004, { y: DT - 0.036, color: EDGE, grad: 0 });
  m.box(0.4, DT - 0.04, DD - 0.04, { x: -DW / 2 + 0.22, y: (DT - 0.04) / 2, z: -0.0, color: LAM, color2: LAM2, grad: 0.2 });
  for (let i = 0; i < 3; i++) {
    const dy = 0.1 + i * 0.205;
    m.box(0.36, 0.185, 0.012, { x: -DW / 2 + 0.22, y: dy + 0.09, z: DD / 2 - 0.036, color: 0xb98a55, color2: 0xcf9f68, grad: 0.1 });
    m.box(0.36, 0.006, 0.014, { x: -DW / 2 + 0.22, y: dy + 0.0, z: DD / 2 - 0.036, color: EDGE, grad: 0 });
    m.cyl(0.014, 0.014, 0.016, 8, { x: -DW / 2 + 0.22, y: dy + 0.09, z: DD / 2 - 0.022, rx: PI / 2, color: 0x2a1c12, grad: 0 });
  }
  m.box(0.02, DT - 0.04, DD - 0.04, { x: DW / 2 - 0.03, y: (DT - 0.04) / 2, color: LAM, color2: LAM2, grad: 0.2 });
  m.box(DW - 0.46, 0.3, 0.015, { x: 0.18, y: DT - 0.2, z: -DD / 2 + 0.03, color: 0xa87848, grad: 0.1 });

  // ---- the box: a beige desktop case on the desk's back half, under the monitor
  const bx = -0.1, bw = 0.44, bd = 0.36, bh = 0.13, bz = -0.1, by = DT;
  m.box(bw, bh, bd, { x: bx, y: by + bh / 2, z: bz, color: BEIGE, color2: BEIGE2, grad: 0.18 });
  m.box(bw + 0.004, 0.006, bd + 0.004, { x: bx, y: by + bh, z: bz, color: BEIGE2, grad: 0 });
  const fz = bz + bd / 2 + 0.001;
  m.box(bw - 0.02, bh - 0.02, 0.004, { x: bx, y: by + bh / 2, z: fz, color: BEIGE2, grad: 0.1 });                            // the front plate
  for (const [dx, nm] of [[-0.12, 0], [0.04, 1]]) {
    m.box(nm ? 0.11 : 0.14, nm ? 0.05 : 0.036, 0.006, { x: bx + dx, y: by + 0.07, z: fz + 0.004, color: 0x6a6354, grad: 0 });       // the bezel of a drive
    m.box(nm ? 0.085 : 0.115, 0.004, 0.008, { x: bx + dx, y: by + 0.07, z: fz + 0.006, color: DARK, grad: 0 });                     // its slot
    m.box(0.012, 0.006, 0.008, { x: bx + dx + (nm ? 0.035 : 0.05), y: by + 0.045, z: fz + 0.006, color: 0xd0c020, grad: 0 });      // its light
  }
  m.box(0.045, 0.022, 0.008, { x: bx + 0.165, y: by + 0.095, z: fz + 0.005, color: 0x1a1a1a, grad: 0 });                          // the turbo display
  m.box(0.012, 0.008, 0.01, { x: bx + 0.158, y: by + 0.095, z: fz + 0.008, color: 0xff2a1a, grad: 0 });
  m.box(0.012, 0.008, 0.01, { x: bx + 0.173, y: by + 0.095, z: fz + 0.008, color: 0x2aff4a, grad: 0 });
  m.cyl(0.012, 0.012, 0.01, 8, { x: bx + 0.165, y: by + 0.045, z: fz + 0.006, rx: PI / 2, color: 0x8a8272, grad: 0 });             // the power knob
  m.box(0.05, 0.012, 0.003, { x: bx - 0.17, y: by + 0.02, z: fz + 0.003, color: 0xc8a040, grad: 0 });                             // the made-up badge

  // ---- the monitor: a chunky CRT, deep. A front bezel, a tapering back, a swivel foot, a vent grille, the buttons
  const mx = -0.1, mw = 0.4, mh = 0.37, mf = 0.12, my = by + bh + 0.025;                  // front face z = mf
  m.cyl(0.14, 0.16, 0.025, 16, { x: mx, y: by + bh + 0.0125, z: bz - 0.02, color: BEIGED, grad: 0 });                             // the swivel foot
  m.box(mw, mh, 0.07, { x: mx, y: my + mh / 2, z: mf - 0.035, color: BEIGE, color2: BEIGE2, grad: 0.15 });                        // the front
  m.box(mw * 0.84, mh * 0.82, 0.12, { x: mx, y: my + mh / 2 + 0.005, z: mf - 0.13, color: BEIGE, color2: BEIGE2, grad: 0.15 });  // the taper
  m.box(mw * 0.62, mh * 0.62, 0.12, { x: mx, y: my + mh / 2 + 0.01, z: mf - 0.24, color: BEIGED, color2: BEIGE, grad: 0.15 });    // the neck
  m.box(mw * 0.4, mh * 0.4, 0.05, { x: mx, y: my + mh / 2 + 0.015, z: mf - 0.325, color: 0x8f8670, grad: 0.1 });
  // the bezel: a dark rim round the glass, the glass opening
  const cy = my + mh / 2 + 0.02, rim = (w, h, x0, y0) => m.box(w, h, 0.01, { x: mx + x0, y: cy + y0, z: mf + 0.002, color: 0x2a2822, grad: 0 });
  rim(SW + 0.05, 0.026, 0, SH / 2 + 0.013); rim(SW + 0.05, 0.026, 0, -SH / 2 - 0.013); rim(0.025, SH, -SW / 2 - 0.0125, 0); rim(0.025, SH, SW / 2 + 0.0125, 0);
  m.box(mw - 0.02, 0.046, 0.006, { x: mx, y: my + 0.03, z: mf + 0.002, color: BEIGE2, grad: 0 });                                  // the lower strip: buttons and a light
  for (let i = 0; i < 3; i++) m.box(0.022, 0.012, 0.008, { x: mx + 0.09 + i * 0.03, y: my + 0.03, z: mf + 0.008, color: BEIGED, grad: 0 });
  m.box(0.05, 0.012, 0.004, { x: mx - 0.14, y: my + 0.03, z: mf + 0.006, color: 0x6a6354, grad: 0 });                              // the made-up badge
  m.box(0.016, 0.007, 0.008, { x: mx + 0.17, y: my + 0.03, z: mf + 0.008, color: 0x2aff4a, grad: 0 });                             // the power light
  m.rod([mx + 0.1, my + 0.2, mf - 0.33], [mx + 0.18, by + bh + 0.01, -DD / 2 + 0.02], 0.006, { color: 0x1c1a18, seg: 4, grad: 0 });  // the cables go down behind
  m.rod([bx - 0.1, by + 0.06, bz - bd / 2], [bx - 0.2, DT, -DD / 2 + 0.02], 0.006, { color: 0x1c1a18, seg: 4, grad: 0 });

  // ---- the keyboard: a beige slab, a dark key field (a texture, the rows of keys), a space bar, a curly cable to the box
  const kx = -0.12, kz = 0.2, ky = DT;
  m.box(0.46, 0.012, 0.17, { x: kx, y: ky + 0.006, z: kz, color: BEIGE, color2: BEIGE2, grad: 0.1 });
  m.box(0.46, 0.016, 0.03, { x: kx, y: ky + 0.014, z: kz - 0.06, color: BEIGE, color2: BEIGE2, grad: 0.1, rx: -0.0 });
  const rows = [14, 14, 13, 12];
  rows.forEach((n, r) => { const rw = 0.42 / n; for (let c = 0; c < n; c++) m.box(rw - 0.004, 0.011, 0.024, { x: kx - 0.21 + rw * (c + 0.5) + (r === 3 ? 0.03 : 0), y: ky + 0.016, z: kz - 0.045 + r * 0.03, color: (c === 0 || c === n - 1) ? 0xb9ad90 : 0xe4dcc4, grad: 0.1 }); });
  m.box(0.19, 0.011, 0.024, { x: kx + 0.0, y: ky + 0.016, z: kz + 0.075, color: 0xe4dcc4, grad: 0.1 });
  for (let i = 0; i < 3; i++) m.box(0.012, 0.005, 0.003, { x: kx + 0.17 + i * 0.016, y: ky + 0.014, z: kz - 0.075, color: 0x2a3a2a, grad: 0 });
  m.rod([kx - 0.0, ky + 0.01, kz - 0.085], [bx - 0.0, by + 0.03, bz - 0.0 + bd / 2 - 0.02], 0.004, { color: 0x1c1a18, seg: 4, grad: 0 });

  // ---- the mouse on its pad, with its tail
  const px = 0.35, pz = 0.17;
  m.box(0.2, 0.004, 0.17, { x: px, y: ky + 0.002, z: pz, color: 0x2f4a78, color2: 0x3b5a8e, grad: 0 });                              // the pad
  m.box(0.062, 0.03, 0.1, { x: px, y: ky + 0.02, z: pz, color: BEIGE, color2: BEIGE2, grad: 0.1 });
  m.sphere(0.04, { x: px, y: ky + 0.018, z: pz + 0.0, sx: 0.78, sy: 0.4, sz: 1.2, color: BEIGE2, grad: 0 }, 8, 5);
  m.box(0.002, 0.004, 0.045, { x: px, y: ky + 0.035, z: pz - 0.03, color: BEIGED, grad: 0 });
  m.rod([px, ky + 0.015, pz - 0.05], [px - 0.1, ky + 0.004, pz - 0.2], 0.0035, { color: BEIGED, seg: 4, grad: 0 });
  m.rod([px - 0.1, ky + 0.004, pz - 0.2], [bx + 0.15, by + 0.03, bz + bd / 2 - 0.0], 0.0035, { color: BEIGED, seg: 4, grad: 0 });

  // ---- floppy disks: a stack on the desk, one on the keyboard side, and a flip-top box
  const fl = (x, y, z, ry, c) => { m.box(0.09, 0.003, 0.09, { x, y, z, ry, color: 0x1e1e22, grad: 0 }); m.box(0.05, 0.0035, 0.025, { x, y: y + 0.0005, z: z + 0.015, ry, color: c, grad: 0 }); m.box(0.035, 0.004, 0.028, { x, y: y + 0.0005, z: z - 0.03, ry, color: 0xb8b8b8, grad: 0 }); };
  fl(0.42, DT + 0.002, -0.12, 0.3, 0xc0392b); fl(0.43, DT + 0.006, -0.12, -0.15, 0xe0b030); fl(0.415, DT + 0.01, -0.125, 0.5, 0x3a8a4c); fl(0.44, DT + 0.014, -0.115, 0.05, 0x2f6ab0);
  fl(0.14, DT + 0.002, 0.2, 1.0, 0xe0e0e0);
  m.box(0.14, 0.05, 0.1, { x: 0.5, y: DT + 0.025, z: -0.22, color: 0x4a4a54, color2: 0x6a6a76, grad: 0.1 });                       // the box (smoked plastic)
  m.box(0.14, 0.012, 0.1, { x: 0.5, y: DT + 0.056, z: -0.22 - 0.04, rx: 0.9, color: 0x3a3a44, grad: 0 });                              // the lid, flipped up
  for (let i = 0; i < 4; i++) m.box(0.003, 0.05, 0.09, { x: 0.455 + i * 0.027, y: DT + 0.07, z: -0.22, color: [0xc0392b, 0x2f6ab0, 0xe0b030, 0x1e1e22][i], grad: 0 });

  // ---- a cup of pencils
  m.cyl(0.03, 0.026, 0.08, 10, { x: -0.5, y: DT + 0.04, z: -0.22, color: 0xc0392b, color2: 0xd44a3a, grad: 0.15 });
  for (let i = 0; i < 4; i++) m.rod([-0.5 + (i - 1.5) * 0.008, DT + 0.07, -0.22], [-0.5 + (i - 1.5) * 0.022, DT + 0.15 + (i % 2) * 0.02, -0.22 + (i % 2 ? 0.02 : -0.01)], 0.0035, { color: [0xe0b030, 0x3a8a4c, 0x2f6ab0, 0xe0b030][i], seg: 4, grad: 0 });

  // ---- the little chair, pushed into the desk's knee space (between the drawer pedestal and the right panel; its backrest stays under the top and behind its front edge):
  // a vinyl seat, a low back between two tube back legs that rise from the floor, two shorter front legs, all standing on the floor
  const cx = 0.2, cz = 0.06, CS = 0.36, SY = 0.45, LX = CS / 2 - 0.02, LZ = CS / 2 - 0.02, BKY = 0.62;
  m.box(CS, 0.05, CS, { x: cx, y: SY - 0.025, z: cz, color: 0xa65a2a, color2: 0xbc6c38, grad: 0.1 });                     // the seat, its top at 0.45
  m.box(CS - 0.06, 0.15, 0.03, { x: cx, y: BKY, z: cz + LZ, color: 0xa65a2a, color2: 0xbc6c38, grad: 0.1 });              // the back, top at 0.695 (under the desk top's 0.71)
  for (const sx of [-1, 1]) {
    m.cyl(0.009, 0.009, 0.65 - 0.0, 6, { x: cx + sx * LX, y: 0.325, z: cz + LZ, color: 0xc8c8c8, grad: 0 });                  // a back leg: floor to just under the desk top
    m.cyl(0.009, 0.009, SY - 0.05, 6, { x: cx + sx * LX, y: (SY - 0.05) / 2, z: cz - LZ, color: 0xc8c8c8, grad: 0 });          // a front leg: floor to the seat's underside
  }

  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'pc' }));

  // ---- the screen: a curved glass with the text on it, a cursor that blinks
  const sg = new THREE.PlaneGeometry(SW, SH, 10, 8), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / (SW / 2), v = sp.getY(i) / (SH / 2); sp.setZ(i, 0.012 * (1 - 0.5 * (u * u + v * v))); }
  sg.computeVertexNormals();
  const glass = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: screenTex(kit), color: 0xdddddd })); glass.position.set(mx, cy, mf + 0.002); glass.name = 'glass'; g.add(glass);
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(0.0125, 0.017), new THREE.MeshBasicMaterial({ color: 0x5dff7c })); cur.position.set(mx - SW / 2 + (12 + 11 * 10.2 + 5) / 320 * SW, cy + SH / 2 - (12 + 8 * 22 + 10) / 240 * SH, mf + 0.0145); cur.name = 'cursor'; g.add(cur);
  marker(THREE, g, 'screen', mx, cy, mf + 0.0152, { w: SW, h: SH });
  let t = 0; g.userData.update = (dt) => { t += dt; cur.visible = (t % 1) < 0.55; };
  return g;
}

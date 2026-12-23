// C / pc (walls round): an old computer on its own desk, 1.3 x 0.75 x 1.45, origin the desk's footprint centre on the floor, faces +z.
// His words: "make pc look old with ctr monitor". So: a yellowed-beige CRT with a fat tapered tube and a doily on top (the family put a
// doily on everything), a flat beige case under it with two floppy bays (a disk half in one), a TURBO button and a two-digit display, a
// clacky keyboard on its curly cable, a ball mouse on a pad, floppies and a smoked-lid disk box, a gooseneck lamp, a mug of pens, a
// school-desk-brown desk with a drawer pedestal and a vinyl chair pushed in. No brand anywhere: the badge says made-up words.
// `screen` (w 0.27, h 0.21) is the glass; my own phosphor text lies 1 mm behind it, a glare sheet 1 mm in front of it.
import { PI, ext, shade, tex } from './util.js';
import { taperBox, bentRod, roundRect, doilyMesh } from './wall-util.js';

const BEIGE = 0xd3c7a2, BEIGE_D = 0xb3a67f, BEIGE_L = 0xe3d9b9, KEY = 0xe4dcc0, KEY_D = 0x9e9676, BLACK = 0x17171a, WOOD = 0x7a4a2a, WOOD_L = 0x93603a;

function screenText(x, w, h) {
  x.fillStyle = '#04100a'; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.7); g.addColorStop(0, 'rgba(40,120,70,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.font = 'bold 17px monospace'; x.textBaseline = 'top'; x.fillStyle = '#7dffa8';
  const L = ['MIKRO-DOS  v3.30', '(c) 1989  Radna Zajednica', '', 'C:\\> DIR /W', ' TETRIS.EXE   PAC.COM', ' ZMIJA.EXE    MAUMAU.EXE', ' AUTOEXEC.BAT CONFIG.SYS', '   5 file(s)   311296 bytes', '', 'C:\\> MAUMAU_'];
  L.forEach((s, i) => x.fillText(s, 10, 10 + i * 19));
  x.fillStyle = '#7dffa8'; x.fillRect(10 + 8.4 * 13, 10 + 9 * 19, 10, 16);                       // the cursor block
  x.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);       // scanlines
}
function glare(x, w, h) {
  x.clearRect(0, 0, w, h);
  const g = x.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.66); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,0.11)'; x.beginPath(); x.moveTo(w * 0.06, h * 0.08); x.lineTo(w * 0.38, h * 0.08); x.lineTo(w * 0.2, h * 0.5); x.lineTo(w * 0.06, h * 0.5); x.closePath(); x.fill();
}
function floppy(m, x, y, z, ry = 0, col = BLACK, lab = 0xece6d4, flat = true) {
  m.box(0.133, 0.0026, 0.133, { x, y, z, ry, color: col, grad: 0 });
  const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => ({ x: x + dx * c + dz * s, z: z - dx * s + dz * c });
  m.box(0.07, 0.0016, 0.036, { ...at(0, 0.04), y: y + 0.002, ry, color: lab, grad: 0 });
  m.box(0.05, 0.0016, 0.003, { ...at(0, 0.034), y: y + 0.003, ry, color: 0x3a4aa0, grad: 0 });
  m.cyl(0.02, 0.02, 0.0016, 10, { ...at(0, -0.01), y: y + 0.002, ry, color: 0x8a8a90, grad: 0 });
  m.box(0.02, 0.0016, 0.006, { ...at(0.045, -0.04), y: y + 0.002, ry, color: 0x2a2a30, grad: 0 });
  void flat;
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'pc_c';
  const m = new kit.Mesher();
  const Z0 = -0.375, ZF = 0.275, TOP = 0.74, DX = 0.6;   // the desk: 1.2 wide, z -0.375..0.275 (0.65 deep)
  // ---------------------------------------------------------------- the desk
  ext(m, -DX, TOP - 0.035, Z0, DX, TOP, ZF, { color: WOOD, color2: WOOD_L, grad: 0.15 });
  ext(m, -DX - 0.005, TOP - 0.012, ZF - 0.001, DX + 0.005, TOP + 0.002, ZF + 0.012, { color: 0x4a2a14, grad: 0 });                  // the front edge's dark lip
  // left: a pedestal with two drawers on a plinth; right: a solid side panel; back: a modesty panel
  ext(m, -DX, 0.04, Z0 + 0.01, -0.22, TOP - 0.035, ZF - 0.02, { color: WOOD, color2: WOOD_L, grad: 0.2 });
  ext(m, -DX, 0, Z0 + 0.01, -0.22, 0.04, ZF - 0.03, { color: 0x2a1a10, grad: 0 });
  for (const [y0, y1] of [[0.37, 0.69], [0.06, 0.35]]) {
    ext(m, -DX + 0.02, y0, ZF - 0.025, -0.24, y1, ZF - 0.012, { color: WOOD_L, color2: shade(WOOD_L, 1.12), grad: 0.15 });
    ext(m, -DX + 0.05, (y0 + y1) / 2 - 0.006, ZF - 0.012, -0.27, (y0 + y1) / 2 + 0.006, ZF - 0.004, { color: 0x1c120a, grad: 0 });            // the finger slot
    m.cyl(0.011, 0.011, 0.014, 8, { x: -0.43, y: y1 - 0.045, z: ZF - 0.008, rx: PI / 2, color: 0xc9a24a, grad: 0.2 });
  }
  ext(m, DX - 0.025, 0, Z0 + 0.01, DX, TOP - 0.035, ZF - 0.03, { color: WOOD, color2: WOOD_L, grad: 0.2 });
  ext(m, -0.22, 0.30, Z0 + 0.005, DX - 0.025, TOP - 0.035, Z0 + 0.025, { color: shade(WOOD, 0.8), grad: 0.1 });
  // the cables from the back of the case down behind the desk to a socket (three black rods and a coil)
  m.rod([-0.05, 0.78, Z0 + 0.03], [-0.05, 0.35, Z0 + 0.03], 0.006, { color: 0x0e0e10, seg: 4 }); m.rod([-0.02, 0.78, Z0 + 0.03], [0.1, 0.05, Z0 + 0.02], 0.006, { color: 0xd8d4c0, seg: 4 });
  // ---------------------------------------------------------------- the case: flat, beige, on the desk
  const CX = -0.08, CZ = -0.16, CY0 = TOP, CY1 = TOP + 0.125, CW = 0.44, CD = 0.34;
  ext(m, CX - CW / 2, CY0, CZ - CD / 2, CX + CW / 2, CY1, CZ + CD / 2, { color: BEIGE, color2: BEIGE_L, grad: 0.12 });
  ext(m, CX - CW / 2 - 0.004, CY1 - 0.012, CZ - CD / 2, CX + CW / 2 + 0.004, CY1, CZ + CD / 2 + 0.004, { color: BEIGE_D, grad: 0 });                // the lid's lip
  const FZ = CZ + CD / 2;                                                                                                                        // the front face z
  for (const bx of [-0.12, 0.04]) {
    ext(m, CX + bx - 0.07, CY0 + 0.05, FZ, CX + bx + 0.07, CY0 + 0.105, FZ + 0.005, { color: shade(BEIGE, 0.88), grad: 0 });                // a drive's bezel
    ext(m, CX + bx - 0.058, CY0 + 0.072, FZ, CX + bx + 0.058, CY0 + 0.08, FZ + 0.007, { color: 0x0c0c0e, grad: 0 });                          // the slot
    m.box(0.02, 0.018, 0.012, { x: CX + bx + 0.03, y: CY0 + 0.06, z: FZ + 0.007, color: 0x2a2a2e, grad: 0 });                                  // the latch
    m.box(0.006, 0.006, 0.004, { x: CX + bx - 0.055, y: CY0 + 0.095, z: FZ + 0.007, color: bx < 0 ? 0xd02a1a : 0x2a8a2a, grad: 0 });         // the LED
  }
  floppy(m, CX - 0.12, CY0 + 0.0775, FZ + 0.045, 0, BLACK, 0xece6d4);                                                                          // a disk half in the left bay (sticking out)
  m.box(0.1, 0.004, 0.09, { x: CX - 0.12, y: CY0 + 0.0775, z: FZ + 0.0, color: BLACK, grad: 0 });
  // the right end: key lock, TURBO button, two-digit display
  ext(m, CX + 0.15, CY0 + 0.07, FZ, CX + 0.205, CY0 + 0.105, FZ + 0.004, { color: 0x1a1210, grad: 0 });
  for (const [dx, on] of [[0.162, 1], [0.178, 1], [0.194, 0]]) m.box(0.008, 0.02, 0.002, { x: CX + dx, y: CY0 + 0.0875, z: FZ + 0.0045, color: on ? 0xff4020 : 0x4a1a10, grad: 0 });
  m.cyl(0.011, 0.011, 0.014, 8, { x: CX + 0.175, y: CY0 + 0.045, z: FZ + 0.006, rx: PI / 2, color: 0xc9a24a, grad: 0.2 });                        // the key lock
  m.box(0.002, 0.014, 0.003, { x: CX + 0.175, y: CY0 + 0.045, z: FZ + 0.014, color: 0x2a2a2a, grad: 0 });
  m.box(0.03, 0.012, 0.012, { x: CX + 0.195, y: CY0 + 0.03, z: FZ + 0.005, color: 0xc03a2a, grad: 0.1 });                                       // TURBO
  m.box(0.045, 0.006, 0.002, { x: CX + 0.19, y: CY0 + 0.018, z: FZ + 0.0015, color: 0x6a5a3a, grad: 0 });
  m.box(0.035, 0.012, 0.012, { x: CX + 0.145, y: CY0 + 0.03, z: FZ + 0.005, color: 0x9a9276, grad: 0.1 });                                      // RESET
  // ---------------------------------------------------------------- the CRT monitor on top, on a little swivel foot
  const MX = CX, MY = CY1 + 0.016, MW = 0.40, MH = 0.335, MD = 0.075, MZ = CZ + 0.03;                                                              // front shell; its front face at z = MZ + MD/2
  m.cyl(0.11, 0.13, 0.016, 14, { x: MX, y: CY1 + 0.008, z: MZ - 0.02, color: BEIGE_D, grad: 0.1 });                                              // the swivel foot
  const my = MY + MH / 2, fz = MZ + MD / 2;
  ext(m, MX - MW / 2, my - MH / 2, MZ - MD / 2, MX + MW / 2, my + MH / 2, MZ + MD / 2, { color: BEIGE, color2: BEIGE_L, grad: 0.1 });            // the front shell
  m.add(taperBox(THREE, MW - 0.03, MH - 0.03, 0.2, 0.62, 0.66), { x: MX, y: my + 0.004, z: MZ - MD / 2 - 0.1, color: BEIGE_D, color2: BEIGE, grad: 0.18 });   // the tube's cone
  for (let i = 0; i < 8; i++) m.box(0.18, 0.004, 0.008, { x: MX, y: my + MH / 2 - 0.045 + 0.037 * 0, z: MZ - 0.05 - i * 0.024, color: 0x5a523a, grad: 0 });   // vent slots in the cone's top
  const sw = 0.27, sh = 0.21, sx = MX, sy = my + 0.022, bt = 0.03;
  const BZ = { color: BEIGE_L, color2: 0xf0e8cc, grad: 0.1 };
  ext(m, sx - sw / 2 - bt, sy + sh / 2, fz - 0.004, sx + sw / 2 + bt, sy + sh / 2 + bt * 0.9, fz + 0.012, BZ);                                       // bezel: four bars round the glass, a thick chin below
  ext(m, sx - sw / 2 - bt, sy - sh / 2 - 0.058, fz - 0.004, sx + sw / 2 + bt, sy - sh / 2, fz + 0.012, BZ);
  ext(m, sx - sw / 2 - bt, sy - sh / 2, fz - 0.004, sx - sw / 2, sy + sh / 2, fz + 0.012, BZ); ext(m, sx + sw / 2, sy - sh / 2, fz - 0.004, sx + sw / 2 + bt, sy + sh / 2, fz + 0.012, BZ);
  ext(m, sx - sw / 2 - 0.004, sy - sh / 2 - 0.004, fz - 0.003, sx + sw / 2 + 0.004, sy + sh / 2 + 0.004, fz + 0.0005, { color: 0x0e0e10, grad: 0 });    // the black lip round the glass
  ext(m, sx - sw / 2, sy - sh / 2, fz - 0.002, sx + sw / 2, sy + sh / 2, fz + 0.0012, { color: 0x12201a, grad: 0 });                                // the glass (dark green-black)
  // the chin: two knobs, a power switch with a green lamp, the made-up badge
  for (const dx of [0.085, 0.125]) { m.cyl(0.012, 0.012, 0.012, 10, { x: MX + dx, y: sy - sh / 2 - 0.03, z: fz + 0.016, rx: PI / 2, color: 0x6a6048, grad: 0.1 }); m.box(0.002, 0.012, 0.003, { x: MX + dx, y: sy - sh / 2 - 0.026, z: fz + 0.023, color: 0xeee6cc, grad: 0 }); }
  m.box(0.034, 0.016, 0.01, { x: MX + 0.04, y: sy - sh / 2 - 0.03, z: fz + 0.016, color: 0x8a8068, grad: 0.1 }); m.sphere(0.004, { x: MX + 0.013, y: sy - sh / 2 - 0.03, z: fz + 0.014, color: 0x40ff60, grad: 0 }, 5, 4);
  m.box(0.075, 0.012, 0.003, { x: MX - 0.11, y: sy - sh / 2 - 0.03, z: fz + 0.0125, color: 0xc9a24a, grad: 0.1 }); m.box(0.056, 0.004, 0.0035, { x: MX - 0.11, y: sy - sh / 2 - 0.03, z: fz + 0.0135, color: 0x4a3410, grad: 0 });
  // a yellow sticky note on the bezel's corner and a tiny sticker
  m.box(0.04, 0.04, 0.002, { x: MX + MW / 2 - 0.028, y: sy + sh / 2 + 0.02, z: fz + 0.013, rz: -0.12, color: 0xf2e060, grad: 0 }); m.box(0.026, 0.002, 0.0015, { x: MX + MW / 2 - 0.028, y: sy + sh / 2 + 0.024, z: fz + 0.0145, rz: -0.12, color: 0x5a4a20, grad: 0 });
  // ---------------------------------------------------------------- the keyboard on its curly cable
  const KX = CX, KZ = 0.16, KY = TOP + 0.011, KW = 0.46, KD = 0.17;
  m.box(KW, 0.02, KD, { x: KX, y: KY, z: KZ, rx: -0.07, color: BEIGE, color2: BEIGE_L, grad: 0.1 });
  const pitch = 0.0235, kw = 0.0195, ky = (r) => KY + 0.012 + (3 - r) * 0.0025;
  const kz = (r) => KZ - 0.062 + r * pitch;                                                                                                    // rows from the back
  const key = (x, r, w = kw, col = KEY) => m.box(w, 0.008, kw, { x, y: ky(r) + 0.001, z: kz(r) + 0.0, rx: -0.07, color: col, color2: shade(col, 1.08), grad: 0.15 });
  for (let c = 0; c < 2; c++) for (let r = 0; r < 4; r++) key(KX - 0.196 + c * pitch, r, kw, KEY_D);                                                // the F-key columns on the left
  for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) { if (r === 3 && c > 2 && c < 10) continue; key(KX - 0.12 + c * pitch, r, kw, (c === 0 || c === 12 || r === 3) ? KEY_D : KEY); }
  m.box(7 * pitch - 0.004, 0.008, kw, { x: KX - 0.12 + 6.0 * pitch, y: ky(3) + 0.001, z: kz(3), rx: -0.07, color: KEY, grad: 0.15 });                // the space bar
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) key(KX + 0.17 + c * pitch - 0.0, r, kw, c === 2 && r > 1 ? KEY_D : KEY);                        // the number pad
  m.box(0.008, 0.002, 0.012, { x: KX + 0.19, y: KY + 0.0128, z: KZ - 0.082, color: 0xe03a20, grad: 0 });                                         // a lamp
  bentRod(THREE, m, [[KX - 0.05, KY, KZ - KD / 2], [KX - 0.07, KY - 0.002, KZ - 0.13], [KX - 0.02, KY - 0.003, KZ - 0.15], [KX - 0.05, KY - 0.003, KZ - 0.17], [KX - 0.01, KY - 0.003, KZ - 0.19], [CX - 0.0, TOP + 0.04, CZ + CD / 2 + 0.01]], 0.0035, 0.0035, { color: 0x151515, seg: 4, nojoint: true });
  // ---------------------------------------------------------------- the mouse (a ball one) on a pad
  const PXc = 0.33, PZc = 0.14;
  m.box(0.21, 0.004, 0.18, { x: PXc, y: TOP + 0.002, z: PZc, ry: 0.08, color: 0x8a2a2a, grad: 0 }); m.box(0.19, 0.0015, 0.004, { x: PXc, y: TOP + 0.0045, z: PZc + 0.082, ry: 0.08, color: 0xeee0b0, grad: 0 });
  m.box(0.058, 0.022, 0.095, { x: PXc, y: TOP + 0.015, z: PZc, ry: 0.15, color: BEIGE, color2: BEIGE_L, grad: 0.1 }); m.sphere(0.03, { x: PXc, y: TOP + 0.015, z: PZc, sx: 1.0, sy: 0.5, sz: 1.5, ry: 0.15, color: BEIGE_L, grad: 0.05 }, 8, 4);
  for (const sg of [-1, 1]) m.box(0.025, 0.006, 0.03, { x: PXc + sg * 0.014 - 0.002, y: TOP + 0.027, z: PZc - 0.032, ry: 0.15, color: BEIGE_D, grad: 0 });
  bentRod(THREE, m, [[PXc - 0.01, TOP + 0.014, PZc - 0.05], [PXc - 0.05, TOP + 0.006, PZc - 0.13], [PXc - 0.11, TOP + 0.006, PZc - 0.17], [PXc - 0.16, TOP + 0.006, PZc - 0.3], [CX + CW / 2, TOP + 0.03, CZ + 0.1]], 0.0035, 0.0035, { color: 0x151515, seg: 4, nojoint: true });
  // ---------------------------------------------------------------- the floppies: loose ones, a smoked-lid box with a row of them standing in it
  floppy(m, 0.28, TOP + 0.0016, -0.2, 0.3, BLACK, 0xf0d060); floppy(m, 0.31, TOP + 0.0042, -0.18, -0.2, BLACK, 0xece6d4); floppy(m, 0.265, TOP + 0.0068, -0.15, 0.7, 0x2a2a52, 0xd0e6d0);
  floppy(m, KX + 0.12, KY + 0.036, KZ + 0.012, -0.3, BLACK, 0xe8c0c0);      // one lying on the keyboard
  const BX = -0.5, BZc = -0.15;
  ext(m, BX - 0.1, TOP, BZc - 0.085, BX + 0.1, TOP + 0.085, BZc + 0.085, { color: 0x6a6a72, color2: 0x84848c, grad: 0.15 });                       // the box (smoked plastic)
  ext(m, BX - 0.1, TOP + 0.085, BZc - 0.085, BX + 0.1, TOP + 0.088, BZc - 0.0, { color: 0x56565e, grad: 0 });
  for (let i = 0; i < 9; i++) m.box(0.003, 0.07, 0.135, { x: BX - 0.085 + i * 0.0215, y: TOP + 0.12, z: BZc + 0.02, rz: 0.0, color: i % 3 ? BLACK : 0x2a2a52, grad: 0 });   // the disks standing in a row
  m.box(0.2, 0.0025, 0.09, { x: BX, y: TOP + 0.155 + 0.0, z: BZc - 0.087, rx: -1.15, color: 0x7a7a84, grad: 0.1 });
  // ---------------------------------------------------------------- a gooseneck lamp, a mug of pens
  const LX = 0.5, LZ = -0.25;
  m.cyl(0.05, 0.055, 0.02, 12, { x: LX, y: TOP + 0.01, z: LZ, color: 0x2a4a32, grad: 0.1 });
  bentRod(THREE, m, [[LX, TOP + 0.02, LZ], [LX, TOP + 0.2, LZ + 0.02], [LX - 0.05, TOP + 0.3, LZ + 0.07], [LX - 0.12, TOP + 0.31, LZ + 0.12]], 0.006, 0.006, { color: 0x3a6a46, seg: 5 });
  m.cone(0.055, 0.08, 12, { x: LX - 0.14, y: TOP + 0.285, z: LZ + 0.14, rx: 2.2, color: 0x2a5a3a, color2: 0x3f8a58, grad: 0.2 }); m.sphere(0.02, { x: LX - 0.135, y: TOP + 0.265, z: LZ + 0.13, color: 0xfff2b0, grad: 0 }, 6, 4);
  m.cyl(0.032, 0.028, 0.08, 10, { x: 0.43, y: TOP + 0.04, z: -0.06, color: 0xc03a2a, color2: 0xd85a4a, grad: 0.2 });
  for (const [dx, dz, c, tl] of [[-0.01, 0.0, 0x2a3a9a, 0.04], [0.012, 0.006, 0xf0e060, 0.03], [0.0, -0.012, 0x111111, 0.05]]) m.rod([0.43 + dx, TOP + 0.05, -0.06 + dz], [0.43 + dx * 2.5, TOP + 0.1 + tl, -0.06 + dz * 2.5], 0.003, { color: c, seg: 4 });
  // ---------------------------------------------------------------- the chair, pushed in: vinyl seat on chrome tube
  const HX = 0.18, HZ = 0.15, SEAT = 0.455;
  m.box(0.4, 0.045, 0.36, { x: HX, y: SEAT, z: HZ, color: 0x3d5a3a, color2: 0x4a6a46, grad: 0.15 });
  m.box(0.4, 0.2, 0.026, { x: HX, y: SEAT + 0.17, z: HZ + 0.19, rx: 0.12, color: 0x3d5a3a, color2: 0x4a6a46, grad: 0.15 });
  for (const sx of [-1, 1]) { m.rod([HX + sx * 0.16, 0.0, HZ - 0.15], [HX + sx * 0.16, SEAT - 0.02, HZ - 0.15], 0.011, { color: 0xc8c8d0, seg: 6 }); m.rod([HX + sx * 0.17, 0.0, HZ + 0.16], [HX + sx * 0.17, SEAT - 0.02, HZ + 0.16], 0.011, { color: 0xc8c8d0, seg: 6 }); m.rod([HX + sx * 0.16, 0.12, HZ - 0.15], [HX + sx * 0.17, 0.12, HZ + 0.16], 0.008, { color: 0xc8c8d0, seg: 5 }); m.rod([HX + sx * 0.17, SEAT - 0.02, HZ + 0.16], [HX + sx * 0.17, SEAT + 0.12, HZ + 0.19], 0.009, { color: 0xc8c8d0, seg: 5 }); }
  const body = new THREE.Mesh(m.build(), kit.lambert()); body.name = 'pc_body'; g.add(body);
  // a lace doily on top of the CRT (his family covers everything)
  const dl = doilyMesh(THREE, kit, 0.25, MX, my + 0.1325, MZ - MD / 2 - 0.1, 0.8, 0.25); dl.name = 'doily_on_crt'; g.add(dl);
  // the phosphor text, the marker, the glare
  const plane = (w, h, z, map, op = 1) => { const mm = new kit.Mesher(); const pl = new THREE.PlaneGeometry(w, h); pl.translate(sx, sy, z); mm.add(pl, { color: 0xffffff, grad: 0 }); return new THREE.Mesh(mm.build(), new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: op < 1, opacity: op, depthWrite: op >= 1, fog: false })); };
  const txt = plane(sw - 0.004, sh - 0.004, fz + 0.0025, tex(THREE, kit, 256, 200, screenText, null)); txt.name = 'screen_text'; g.add(txt);
  const marker = new THREE.Object3D(); marker.name = 'screen'; marker.position.set(sx, sy, fz + 0.0035); marker.userData = { w: sw, h: sh }; g.add(marker);
  const gl = plane(sw, sh, fz + 0.0045, tex(THREE, kit, 128, 100, glare, null), 1); gl.material.transparent = true; gl.material.depthWrite = false; gl.name = 'glare'; gl.renderOrder = 5; g.add(gl);
  let t = 0;
  g.userData.update = (dt) => { t += dt; txt.material.color.setScalar(0.94 + 0.06 * Math.sin(t * 40) * Math.sin(t * 2.3)); };
  return g;
}

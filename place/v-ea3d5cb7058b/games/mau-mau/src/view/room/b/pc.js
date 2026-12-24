// B / pc: an old computer on its own desk, about 1991: a fat yellowed-beige CRT monitor stood on a flat desktop box with a big floppy slot and a
// TURBO button, a clunky keyboard, a ball mouse on a pad, a heap of floppies (the 3.5" and one floppy of the big flexible kind), a mug of pens, and an
// orange-vinyl swivel chair pushed under the desk. The desk is a brown-orange veneer one with a drawer pedestal and a bare back panel.
// Origin: the desk's footprint centre on the floor (the wall is z = -0.37), faces +z. 1.3 x 0.75 x 1.45.
// Marker `screen` {w, h} on the CRT's glass, facing +z. The glass already shows a DOS prompt (an unlit texture, its cursor blinking in update()).
import { PI, TAU, PAL, mix } from './util.js';

export function buildPC(THREE, kit) {
  const { Mesher, lambert, basic, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'pc';
  const m = new Mesher();
  const V = 0xb8682c, VH = 0xd88a48, VL = 0x7a3c18, BG = 0xdacb9a, BGH = 0xf0e4b8, BGL = 0xa89a6a, DK = 0x24242a;
  const DZ0 = -0.37, DZ1 = 0.25, DW = 1.2, TOP = 0.76;      // the desk's back and front edge, its width, its top surface
  const dcz = (DZ0 + DZ1) / 2, dd = DZ1 - DZ0;
  // ---------------------------------------------------------------- the desk
  m.box(DW + 0.04, 0.035, dd + 0.02, { x: 0, y: TOP - 0.0175, z: dcz + 0.01, color: V, color2: VH, grad: 0.15 });                     // the top, overhanging
  m.box(DW + 0.04, 0.012, 0.02, { x: 0, y: TOP - 0.03, z: DZ1 + 0.02, color: VL, grad: 0 });                                       // the dark edge band
  m.box(0.03, TOP - 0.035, dd, { x: DW / 2 - 0.015, y: (TOP - 0.035) / 2, z: dcz, color: V, color2: VH, grad: 0.3 });                   // the right panel
  m.box(DW - 0.4, 0.34, 0.02, { x: 0.1 - 0.0, y: TOP - 0.035 - 0.17, z: DZ0 + 0.012, color: VL, grad: 0.1 });                          // the back (modesty) panel
  // the drawer pedestal on the left: three drawers with brass pulls and a chunky plinth
  const px0 = -DW / 2, pw = 0.36;
  m.box(pw, TOP - 0.035 - 0.04, dd - 0.02, { x: px0 + pw / 2, y: 0.04 + (TOP - 0.075) / 2, z: dcz - 0.01, color: VL, color2: V, grad: 0.3 });
  m.box(pw + 0.02, 0.04, dd - 0.0, { x: px0 + pw / 2, y: 0.02, z: dcz, color: 0x2a1a10, grad: 0 });
  const dh = (TOP - 0.075) / 3 - 0.012;
  for (let i = 0; i < 3; i++) {
    const y = 0.05 + dh / 2 + i * (dh + 0.012) + 0.01;
    m.box(pw - 0.02, dh, 0.02, { x: px0 + pw / 2, y, z: DZ1 - 0.02, color: i === 1 ? 0xe0a030 : V, color2: i === 1 ? 0xf6c860 : VH, grad: 0.25 });
    m.box(0.12, 0.014, 0.018, { x: px0 + pw / 2, y: y + dh * 0.22, z: DZ1 - 0.0, color: 0xe8c050, color2: 0xfff0a0, grad: 0.1 });
    m.box(0.03, 0.03, 0.003, { x: px0 + pw / 2 + 0.11, y: y - dh * 0.05, z: DZ1 - 0.008, color: 0x2a1a10, grad: 0 });                  // a key lock
  }
  // ---------------------------------------------------------------- the desktop box, the monitor
  const cx = -0.04, cz0 = -0.31, cz1 = 0.04;            // the case: back and front
  m.box(0.46, 0.13, cz1 - cz0, { x: cx, y: TOP + 0.065, z: (cz0 + cz1) / 2, color: BG, color2: BGH, grad: 0.3 });
  m.box(0.47, 0.012, cz1 - cz0 + 0.01, { x: cx, y: TOP + 0.134, z: (cz0 + cz1) / 2, color: BGH, grad: 0 });                          // the lid's lip
  // front: a 5.25" slot (wide, dark, a lever), a 3.5" slot, two LEDs, the TURBO button, a lock
  m.box(0.17, 0.035, 0.008, { x: cx - 0.1, y: TOP + 0.085, z: cz1 + 0.002, color: BGL, grad: 0 }); m.box(0.145, 0.008, 0.01, { x: cx - 0.1, y: TOP + 0.085, z: cz1 + 0.004, color: DK, grad: 0 });
  m.box(0.02, 0.026, 0.012, { x: cx - 0.045, y: TOP + 0.085, z: cz1 + 0.006, rz: 0.3, color: DK, grad: 0 });
  m.box(0.095, 0.03, 0.008, { x: cx + 0.04, y: TOP + 0.085, z: cz1 + 0.002, color: BGL, grad: 0 }); m.box(0.07, 0.006, 0.01, { x: cx + 0.04, y: TOP + 0.087, z: cz1 + 0.004, color: DK, grad: 0 });
  m.box(0.012, 0.01, 0.01, { x: cx + 0.075, y: TOP + 0.07, z: cz1 + 0.004, color: 0x38d050, grad: 0 });
  m.box(0.012, 0.01, 0.01, { x: cx + 0.095, y: TOP + 0.07, z: cz1 + 0.004, color: 0xe03a2a, grad: 0 });
  m.box(0.05, 0.022, 0.012, { x: cx + 0.17, y: TOP + 0.085, z: cz1 + 0.006, color: 0xe8e0c8, grad: 0.1 }); m.box(0.05, 0.004, 0.003, { x: cx + 0.17, y: TOP + 0.06, z: cz1 + 0.004, color: 0x2a2a30, grad: 0 });
  m.cyl(0.011, 0.011, 0.012, 8, { x: cx + 0.19, y: TOP + 0.04, z: cz1 + 0.006, rx: PI / 2, color: 0xc0c0c8, grad: 0 });
  // the monitor: swivel foot, the fat stepped tube housing, the bezel; yellowed like a tooth
  const mz = 0.0;                                         // the monitor's front face z
  m.cyl(0.12, 0.13, 0.025, 14, { x: cx, y: TOP + 0.1425 + 0.01, z: -0.14, color: BGL, color2: BG, grad: 0.1 });
  const my0 = TOP + 0.17, mh = 0.43, mw = 0.5, myc = my0 + mh / 2;
  m.box(mw, mh, 0.07, { x: cx, y: myc, z: mz - 0.035, color: BG, color2: BGH, grad: 0.15 });                                         // the bezel block
  m.box(mw - 0.03, mh - 0.04, 0.14, { x: cx, y: myc, z: mz - 0.135, color: mix(BG, 0x000000, 0.04), color2: BGH, grad: 0.15 });          // the housing, step one
  m.box(mw - 0.14, mh - 0.14, 0.1, { x: cx, y: myc + 0.01, z: mz - 0.25, color: BGL, color2: BG, grad: 0.15 });                       // step two: the neck
  for (let i = 0; i < 6; i++) m.box(mw - 0.2, 0.006, 0.01, { x: cx, y: myc + 0.08 + i * 0.02, z: mz - 0.19 - 0.063 + 0.04, color: 0x6a5a38, grad: 0 });  // vents (on the top of step two, along z)
  // the dark rim round the glass, and the controls under it
  const sw = 0.37, sh = 0.3, sy = myc + 0.02;
  m.box(sw + 0.05, sh + 0.05, 0.006, { x: cx, y: sy, z: mz + 0.001, color: 0x3a3830, grad: 0 });
  m.box(0.07, 0.018, 0.006, { x: cx - 0.14, y: myc - mh / 2 + 0.032, z: mz + 0.002, color: BGL, grad: 0 });                            // a sticker
  for (const kx of [0.15, 0.19]) m.cyl(0.011, 0.011, 0.01, 8, { x: cx + kx, y: myc - mh / 2 + 0.032, z: mz + 0.004, rx: PI / 2, color: 0x4a4a52, grad: 0 });
  m.sphere(0.006, { x: cx + 0.22, y: myc - mh / 2 + 0.032, z: mz + 0.004, color: 0x38d050, grad: 0 }, 5, 4);
  // ---------------------------------------------------------------- the keyboard (the slab; the keys are a texture below), its cable, the mouse and pad
  const kx = -0.04, kz = 0.17, kw = 0.44, kd = 0.15;
  m.box(kw, 0.022, kd, { x: kx, y: TOP + 0.011 + 0.004, z: kz, rx: -0.11, color: BG, color2: BGH, grad: 0.2 });
  m.box(kw, 0.03, 0.01, { x: kx, y: TOP + 0.015, z: kz - kd / 2 - 0.002, color: BGL, grad: 0 });
  m.rod([kx, TOP + 0.015, kz - kd / 2 - 0.01], [kx + 0.02, TOP + 0.012, cz1 + 0.01], 0.004, { color: 0x2a2a2a, seg: 4, grad: 0 });
  m.rod([kx + 0.02, TOP + 0.012, cz1 + 0.01], [kx + 0.05, TOP + 0.03, cz0 + 0.02], 0.004, { color: 0x2a2a2a, seg: 4, grad: 0 });
  const msx = 0.37, msz = 0.1;
  m.box(0.2, 0.004, 0.17, { x: msx, y: TOP + 0.002, z: msz, color: 0x2a4a8a, color2: 0x3a62a8, grad: 0 });                            // the mouse mat
  m.box(0.2, 0.0035, 0.01, { x: msx, y: TOP + 0.0042, z: msz + 0.08, color: 0xe03a2a, grad: 0 });
  m.sphere(0.036, { x: msx, y: TOP + 0.01 + 0.004, z: msz, sy: 0.5, sz: 1.35, color: BG, color2: BGH, grad: 0.3 }, 10, 6);
  m.box(0.002, 0.003, 0.03, { x: msx, y: TOP + 0.034, z: msz - 0.03, color: BGL, grad: 0 });
  m.rod([msx, TOP + 0.018, msz - 0.045], [msx - 0.02, TOP + 0.008, msz - 0.1], 0.0035, { color: 0x2a2a2a, seg: 4, grad: 0 });
  m.rod([msx - 0.02, TOP + 0.008, msz - 0.1], [cx + 0.2, TOP + 0.04, cz0 + 0.02], 0.0035, { color: 0x2a2a2a, seg: 4, grad: 0 });
  // ---------------------------------------------------------------- the heap: floppies (3.5" in four colours, a 5.25" in its sleeve), a mug of pens, a floppy box
  const fl = (x, z, ry, c, y = 0, big = false) => {
    if (big) { m.box(0.135, 0.002, 0.135, { x, y: TOP + 0.002 + y, z, ry, color: 0x1a1a1e, grad: 0 }); m.box(0.04, 0.0025, 0.03, { x, y: TOP + 0.0035 + y, z: z + 0.03, ry, color: 0xe8e0c8, grad: 0 }); return; }
    m.box(0.09, 0.0035, 0.09, { x, y: TOP + 0.00175 + y, z, ry, color: c, grad: 0 }); m.box(0.05, 0.0038, 0.03, { x, y: TOP + 0.002 + y, z: z - 0.025, ry, color: 0xb8b8c0, grad: 0 }); m.box(0.05, 0.004, 0.03, { x: x + Math.sin(ry) * 0.03, y: TOP + 0.002 + y, z: z + Math.cos(ry) * 0.03, ry, color: 0xf0eee0, grad: 0 });
  };
  fl(0.48, -0.15, 0.3, 0x2a62c8); fl(0.46, -0.14, -0.2, 0xd83a3a, 0.0035); fl(0.5, -0.12, 0.7, 0x2a2a2e, 0.007); fl(0.4, -0.03, 0.4, 0xe8c030); fl(0.3, -0.2, -0.5, 0x38a850, 0, false);
  fl(0.5, -0.26, 0.1, 0, 0, true);
  m.box(0.14, 0.08, 0.2, { x: -0.5, y: TOP + 0.04, z: -0.06, color: 0xe8dcb8, color2: 0xfff0d0, grad: 0.2 });                              // the floppy box, lid open at the back
  m.box(0.14, 0.01, 0.2, { x: -0.5, y: TOP + 0.085, z: -0.06, color: 0x2a62c8, grad: 0 });
  for (let i = 0; i < 4; i++) m.box(0.1, 0.0035, 0.09, { x: -0.5, y: TOP + 0.09 + i * 0.002, z: -0.06 - 0.05 + i * 0.012, rx: -0.2 - i * 0.04, color: [0xd83a3a, 0xe8c030, 0x38a850, 0x2a62c8][i], grad: 0 });
  m.cyl(0.04, 0.034, 0.095, 10, { x: -0.5, y: TOP + 0.0475, z: 0.14, color: 0xe83a3a, color2: 0xff6a5a, grad: 0.25 });                    // the mug (red), pens and a ruler
  m.cyl(0.032, 0.032, 0.003, 10, { x: -0.5, y: TOP + 0.085, z: 0.14, color: 0x3a1a0a, grad: 0 });
  for (const [dx, dz, c, t] of [[-0.012, 0.0, 0x2a62c8, 0.3], [0.014, 0.008, 0xe8c030, -0.25], [0.0, -0.014, 0x2a2a2e, 0.1]]) m.rod([-0.5 + dx * 0.3, TOP + 0.05, 0.14 + dz * 0.3], [-0.5 + dx + Math.sin(t) * 0.04, TOP + 0.17, 0.14 + dz], 0.005, { color: c, seg: 5, grad: 0 });
  m.torus(0.03, 0.007, { x: -0.5 + 0.038, y: TOP + 0.05, z: 0.14, ry: PI / 2, color: 0xe83a3a, grad: 0 }, 4, 8);
  // a yellow sticky note on the monitor's side and a green one on the case, because every desk has them
  m.box(0.07, 0.07, 0.002, { x: cx - 0.23, y: myc + 0.12, z: mz + 0.0025, rz: 0.1, color: 0xf6e860, grad: 0 });
  m.box(0.06, 0.06, 0.002, { x: cx + 0.22, y: myc - 0.08, z: mz + 0.0025, rz: -0.12, color: 0xf08aa0, grad: 0 });
  // ---------------------------------------------------------------- the chair, pushed half under on the right: star base, gas lift, orange seat, a low back
  const chx = 0.4, chz = -0.07;
  const OR = 0xe06a1a, ORH = 0xff9a4a;
  m.cyl(0.03, 0.03, 0.26, 8, { x: chx, y: 0.24, z: chz, color: 0x2a2a30, grad: 0 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, ex = chx + Math.cos(a) * 0.22, ez = chz + Math.sin(a) * 0.22; m.rod([chx, 0.1, chz], [ex, 0.045, ez], 0.013, { color: 0x2a2a30, seg: 5, grad: 0 }); m.sphere(0.032, { x: ex, y: 0.03, z: ez, color: 0x18181c, grad: 0 }, 6, 4); }
  m.box(0.4, 0.06, 0.38, { x: chx, y: 0.43, z: chz, color: OR, color2: ORH, grad: 0.3 }); m.box(0.37, 0.03, 0.35, { x: chx, y: 0.47, z: chz, sx: 1, color: ORH, color2: 0xffb878, grad: 0.1 });
  m.rod([chx - 0.12, 0.4, chz + 0.18], [chx - 0.12, 0.54, chz + 0.26], 0.016, { color: 0x2a2a30, seg: 5, grad: 0 }); m.rod([chx + 0.12, 0.4, chz + 0.18], [chx + 0.12, 0.54, chz + 0.26], 0.016, { color: 0x2a2a30, seg: 5, grad: 0 });
  m.box(0.38, 0.24, 0.06, { x: chx, y: 0.64, z: chz + 0.27, rx: -0.12, color: OR, color2: ORH, grad: 0.3 });
    g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));

  // ---------------------------------------------------------------- the keys (a texture on the slab), the screen, a faint glare
  const kt = canvasTex(256, 96, (x, w, h) => {
    x.fillStyle = '#c8b888'; x.fillRect(0, 0, w, h);
    const rows = [14, 14, 13, 12], col = ['#3a3a42', '#4a4a52', '#3a3a42', '#4a4a52'];
    rows.forEach((n, j) => { const kw2 = (w - 20) / 14, ox = 10 + (j === 1 ? kw2 * 0.4 : j === 2 ? kw2 * 0.7 : j === 3 ? kw2 * 1.1 : 0); for (let i = 0; i < n; i++) { x.fillStyle = col[(i + j) % 2 ? 0 : 1]; x.fillRect(ox + i * kw2 + 1.5, 6 + j * 16 + 1, kw2 - 3, 12); } });
    x.fillStyle = '#e8e0c0'; x.fillRect(w * 0.25, 6 + 4 * 16 + 1 - 2, w * 0.4, 11);
  }, { nearest: true });
  const kb = new Mesher(); kb.plane(kw - 0.03, kd - 0.02, { x: kx, y: TOP + 0.0235 + 0.004, z: kz, rx: -PI / 2 - 0.11, color: 0xffffff, grad: 0 });
  const kmesh = new THREE.Mesh(kb.build(), lambert({ map: kt })); kmesh.name = 'keys'; g.add(kmesh);

  const st = canvasTex(256, 200, (x, w, h) => {
    x.fillStyle = '#05100a'; x.fillRect(0, 0, w, h);
    x.font = 'bold 17px monospace'; x.textBaseline = 'top'; x.fillStyle = '#5af08a';
    const L = ['MAU-DOS Version 6.22', '(c) nobody, 1991', '', 'C:\\> MAU.EXE /KARTE', 'Ucitavam....... 87%', '[##########....]', 'Rakija: OK   Pivo: OK', 'Svi igraci spremni.', '', 'C:\\> '];
    L.forEach((t, i) => x.fillText(t, 10, 8 + i * 18));
    const gr = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.22)'; for (let j = 0; j < h; j += 3) x.fillRect(0, j, w, 1);
  });
  const sm = new Mesher(); sm.plane(sw, sh, { x: cx, y: sy, z: mz + 0.0075, color: 0xffffff, grad: 0 });
  const smesh = new THREE.Mesh(sm.build(), basic({ map: st, fog: false })); smesh.name = 'glass'; g.add(smesh);
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.022), new THREE.MeshBasicMaterial({ color: 0x5af08a, fog: false })); cur.position.set(cx - sw / 2 + (10 + 5 * 10.2 + 3.5) / 256 * sw, sy + sh / 2 - (8 + 9 * 18 + 9) / 200 * sh, mz + 0.0082); cur.scale.set(sw / 0.31, sh / 0.245, 1); g.add(cur);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false, fog: false })); gl.position.set(cx, sy, mz + 0.0086); g.add(gl);
  const sc = new THREE.Object3D(); sc.name = 'screen'; sc.position.set(cx, sy, mz + 0.0078); sc.userData = { w: sw, h: sh }; g.add(sc);
  let t = 0;
  g.userData.update = (dt) => { t += dt; cur.visible = Math.sin(t * Math.PI * 2 * 1.1) > 0; gl.material.opacity = 0.045 + 0.02 * Math.sin(t * 40) * Math.sin(t * 3.1); };
  return g;
}

// B / lamps: returns a group with two children, `ceiling` and `floor`, each with its own origin (the foundation moves each to its spot).
//   ceiling: the three-shade ceiling lamp. ORIGIN = where the cord meets the ceiling (the top of the cord); it hangs DOWN from there, 1.0 m
//            in all, so with the ceiling at 2.6 m the shades' lips are at 1.6 m. Three fat milky tulip shades on curling brass arms, a twisted
//            brown cord. Marker `ceilingLight` at the middle of the shades.
//   floor:   the floor lamp. ORIGIN = footprint centre on the floor, 1.7 m high. A stacked wooden base, a bamboo-ish pole with a pull cord
//            and a bead, a big cream drum shade with a striped band and pom-poms. Marker `floorLight` inside the shade.
// The shades glow (unlit material); everything else is one lit vertex-colour mesh per lamp. userData.update: the ceiling lamp sways a hair.
import { PI, TAU, PAL, mix } from './util.js';

function tulip(THREE, H, lip) {
  // a lathe profile, neck at the top (y = 0), mouth at the bottom (y = -H): a fat bell that flares at the lip
  const pts = [[0.018, 0.0], [0.045, -0.15], [0.09, -0.4], [0.105, -0.6], [0.095, -0.85], [0.12 * lip, -1.0]];
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * 0.88, y * H)), 12);
}

export function buildLamps(THREE, kit) {
  const { Mesher, lambert, basic } = kit;
  const root = new THREE.Group(); root.name = 'lamps';

  // ============================================================ the ceiling lamp
  const c = new THREE.Group(); c.name = 'ceiling'; root.add(c);
  const m = new Mesher(), gl = new Mesher();
  const BR = PAL.brass, BRH = 0xf0cc60;
  m.cyl(0.07, 0.085, 0.035, 12, { y: -0.0175, color: 0xf2ead8, grad: 0.2 });                                           // the ceiling cup
  m.cyl(0.012, 0.012, 0.016, 6, { y: -0.043, color: BR, grad: 0 });
  for (let i = 0; i < 14; i++) m.cyl(0.0105, 0.0105, 0.03, 5, { y: -0.052 - i * 0.027, x: Math.sin(i * 1.3) * 0.004, z: Math.cos(i * 1.3) * 0.004, ry: i * 0.6, rz: 0.15 * (i % 2 ? 1 : -1), color: 0x4a2a18, color2: 0x6a4a30, grad: 0.1 });   // the twisted brown cord
  const hy = -0.5;
  m.sphere(0.05, { y: hy, color: BR, color2: BRH, grad: 0.2 }, 10, 7); m.cyl(0.028, 0.028, 0.06, 8, { y: hy + 0.06, color: BR, grad: 0.1 });
  m.cyl(0.06, 0.04, 0.04, 10, { y: hy - 0.055, color: BR, color2: BRH, grad: 0.2 });
  m.cone(0.03, 0.09, 8, { y: hy - 0.14, rx: PI, color: BR, color2: BRH, grad: 0.2 });                                  // the acorn finial
  const SR = 0.25, shadeTop = -0.76, H = 0.24;
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + PI / 2 * 0.0, cx = Math.cos(a), cz = Math.sin(a);
    // an arm: out from the hub, up in a curl, down to the shade's neck
    const P = [[0, hy - 0.01], [0.1, hy + 0.04], [0.2, hy + 0.08], [SR - 0.03, hy + 0.05], [SR, hy - 0.04], [SR, shadeTop + 0.05]];
    for (let k = 0; k < P.length - 1; k++) m.rod([cx * P[k][0], P[k][1], cz * P[k][0]], [cx * P[k + 1][0], P[k + 1][1], cz * P[k + 1][0]], 0.013, { color: BR, color2: BRH, grad: 0.1, seg: 5 });
    m.sphere(0.02, { x: cx * 0.2, y: hy + 0.08, z: cz * 0.17, color: BRH, grad: 0 }, 6, 4);
    m.cyl(0.026, 0.02, 0.05, 8, { x: cx * SR, y: shadeTop + 0.025, z: cz * SR, color: BR, color2: BRH, grad: 0.1 });    // the socket cap on the neck
    // the shade (glow) and the bulb in it
    gl.add(tulip(THREE, H, 1.05), { x: cx * SR, y: shadeTop, z: cz * SR, ry: -a, color: 0xdcc890, color2: 0xfff3c8, grad: 0 });
    gl.sphere(0.04, { x: cx * SR, y: shadeTop - 0.1, z: cz * SR, color: 0xffffff, grad: 0 }, 8, 6);
  }
  // a little tassel hanging from the acorn
  m.cyl(0.004, 0.004, 0.08, 4, { y: hy - 0.22, color: 0xc42030, grad: 0 }); m.sphere(0.014, { y: hy - 0.265, color: 0xc42030, grad: 0 }, 6, 4);
  c.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const cg = new THREE.Mesh(gl.build(), basic({ side: THREE.DoubleSide, fog: false })); c.add(cg);
  const cl = new THREE.Object3D(); cl.name = 'ceilingLight'; cl.position.set(0, shadeTop - 0.08, 0); c.add(cl);

  // ============================================================ the floor lamp
  const f = new THREE.Group(); f.name = 'floor'; root.add(f);
  const fm = new Mesher(), fg = new Mesher();
  const WD = 0x8a4a26, WDH = 0xb26a3a, BAM = 0xd6b04a, BAMD = 0x8a6a22;
  fm.cyl(0.2, 0.22, 0.03, 14, { y: 0.015, color: WD, color2: WDH, grad: 0.3 }); fm.cyl(0.14, 0.17, 0.04, 14, { y: 0.05, color: WDH, color2: 0xd08a4a, grad: 0.3 }); fm.sphere(0.09, { y: 0.1, sy: 0.7, color: WD, color2: WDH, grad: 0.3 }, 10, 6);
  const top = 1.3;                                                                                                 // the pole's top
  for (let i = 0; i < 6; i++) { const y0 = 0.12 + i * (top - 0.12) / 6, y1 = y0 + (top - 0.12) / 6; fm.cyl(0.0175, 0.019, y1 - y0 - 0.02, 7, { y: (y0 + y1) / 2, color: BAM, color2: 0xf0d878, grad: 0.3 }); fm.cyl(0.026, 0.026, 0.022, 7, { y: y1, color: BAMD, grad: 0.1 }); }
  // the pull cord with a bead and a little red tassel, hanging from the shade's hub on the pole's side
  fm.rod([0.03, 1.28, 0.0], [0.07, 0.94, 0.02], 0.0035, { color: 0xf0e8d0, seg: 3, grad: 0 }); fm.sphere(0.017, { x: 0.07, y: 0.935, z: 0.02, color: 0xc42030, grad: 0 }, 6, 4);
  fm.cyl(0.04, 0.04, 0.03, 8, { y: top + 0.015, color: BR, color2: BRH, grad: 0.1 });
  // the spokes up to the shade's ring
  const sy0 = 1.34, sy1 = 1.6, sr0 = 0.24, sr1 = 0.17;
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; fm.rod([0, top + 0.02, 0], [Math.cos(a) * sr1 * 0.95, sy1 - 0.1, Math.sin(a) * sr1 * 0.95], 0.006, { color: BR, seg: 4, grad: 0 }); }
  // the drum shade (glow): a wide cone-drum, a wide cream band at the lip and a thin red stripe, pom-poms on the hem
  const prof = [[sr1, sy1 - sy0], [sr0 * 0.96, 0.0], [sr0, -0.01]].map(([r, y]) => new THREE.Vector2(r, y));
  fg.add(new THREE.LatheGeometry(prof, 16), { y: sy0, color: 0xf0d8a0, color2: 0xfff0c8, grad: 0 });
  fg.add(new THREE.CylinderGeometry(sr0 * 1.002, sr0 * 1.002, 0.045, 16, 1, true), { y: sy0 + 0.04, color: 0xe8482e, grad: 0 });
  fg.sphere(0.04, { y: sy0 + 0.18, color: 0xffffff, grad: 0 }, 8, 6);                                              // the bulb
  fm.cyl(0.02, 0.02, 0.06, 6, { y: sy1 + 0.02, color: BR, grad: 0 }); fm.sphere(0.03, { y: sy1 + 0.07, color: BRH, grad: 0 }, 7, 5);   // the finial
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; fm.rod([Math.cos(a) * sr0, sy0 - 0.005, Math.sin(a) * sr0], [Math.cos(a) * sr0, sy0 - 0.045, Math.sin(a) * sr0], 0.0035, { color: 0xf0e0b0, seg: 3, grad: 0 }); fm.sphere(0.017, { x: Math.cos(a) * sr0, y: sy0 - 0.055, z: Math.sin(a) * sr0, color: i % 2 ? 0xe8482e : 0xf6efe0, grad: 0 }, 5, 4); }
  f.add(new THREE.Mesh(fm.build(), lambert({ side: THREE.DoubleSide })));
  f.add(new THREE.Mesh(fg.build(), basic({ side: THREE.DoubleSide, fog: false })));
  const fl = new THREE.Object3D(); fl.name = 'floorLight'; fl.position.set(0, sy0 + 0.17, 0); f.add(fl);

  let t = 0;
  c.userData.update = (dt) => { t += dt; c.rotation.z = Math.sin(t * 0.6) * 0.004; c.rotation.x = Math.sin(t * 0.47 + 1) * 0.004; };
  return root;
}

// B / the small pieces: phone table, slippers, socks, doily. Pure builds; the origin of each is in its header.
import { PI, TAU, PAL, mix, R, paintDoily } from './util.js';

// ---------------------------------------------------------------------------------------------------------------------------- phone
// B / phone: a little oval phone table (walnut top, teal splayed legs with brass feet, a low shelf), an orange rotary telephone with a coiled cord on a
// crocheted doily, the phone book on the shelf so fat it has a pencil stuck in it. Origin: the footprint centre on the floor, faces +z.
// Marker `handset` on the receiver (its middle). 0.5 x 0.4 x 0.95.
export function buildPhone(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'phone';
  const m = new Mesher();
  const WAL = 0x6a3418, WALH = 0x9a5a30, TEAL = 0x2f8a78, TEALH = 0x56b8a0, BR = 0xe0b040, BRH = 0xfff0a0;
  const TY = 0.6, PS = 1.4;                                            // the table top's upper face; the telephone is drawn 1.4 times the size of a real one
  m.cyl(1, 1, 0.035, 22, { y: TY - 0.0175, sx: 0.225, sz: 0.16, color: WAL, color2: WALH, grad: 0.15 });
  m.cyl(1, 1, 0.014, 22, { y: TY - 0.045, sx: 0.21, sz: 0.145, color: BR, color2: BRH, grad: 0 });                // a gold edge band
  m.cyl(1, 1, 0.02, 20, { y: 0.24, sx: 0.185, sz: 0.125, color: WAL, color2: WALH, grad: 0.15 });                // the low shelf
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    m.rod([sx * 0.13, TY - 0.04, sz * 0.085], [sx * 0.2, 0.02, sz * 0.14], 0.021, { color: TEAL, color2: TEALH, grad: 0.1, seg: 6 });
    m.sphere(0.02, { x: sx * 0.2, y: 0.02, z: sz * 0.14, color: BR, color2: BRH, grad: 0 }, 6, 4);
  }
  // the phone book on the shelf: yellow cover, cream page block, a black label strip, a pencil stuck in; fat, a little crooked
  m.box(0.17, 0.08, 0.235, { x: -0.01, y: 0.29, z: 0.0, ry: 0.15, color: 0xf0c820, color2: 0xffe860, grad: 0.15 });
  m.box(0.155, 0.068, 0.22, { x: -0.005, y: 0.29, z: 0.0, ry: 0.15, color: 0xf4eed8, grad: 0 });
  m.box(0.172, 0.082, 0.04, { x: -0.0 - 0.025, y: 0.29, z: 0.116, ry: 0.15, color: 0xf0c820, grad: 0 });
  m.box(0.1, 0.02, 0.005, { x: -0.03, y: 0.335, z: 0.06, ry: 0.15, rx: -PI / 2, color: 0x2a2a30, grad: 0 });
  m.rod([0.04, 0.33, -0.08], [0.08, 0.46, -0.12], 0.005, { color: 0xd82a2a, seg: 5, grad: 0 });
  // the doily under the phone is its own thin disc (textured below); the telephone: a fat orange base, a dial plate, the cradle, the handset
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const OR = 0xe85a1a, ORH = 0xff8a4a, PX = 0, PZ = 0;
  const m2 = new Mesher();
  const TLT = 0.42, cT = Math.cos(TLT), sT = Math.sin(TLT);
  m2.box(0.23, 0.05, 0.2, { x: PX, y: TY + 0.025 + 0.003, z: PZ, color: OR, color2: ORH, grad: 0.2 });                              // the fat base
  m2.box(0.23, 0.07, 0.075, { x: PX, y: TY + 0.085, z: PZ - 0.07, color: OR, color2: ORH, grad: 0.15 });                            // the raised back that carries the cradle
  m2.box(0.2, 0.014, 0.12, { x: PX, y: TY + 0.066, z: PZ + 0.03, rx: TLT, color: OR, color2: ORH, grad: 0 });                       // the sloping dial plate
  // the dial: a cream disc on the plate, ten finger holes in an arc, a silver finger stop, a red centre
  const DY = TY + 0.075, DZ = PZ + 0.032;
  m2.cyl(0.062, 0.062, 0.012, 18, { x: PX, y: DY + 0.002, z: DZ, rx: TLT, color: 0xf4efe0, color2: 0xffffff, grad: 0 });
  for (let i = 0; i < 10; i++) { const a = 0.35 + i / 10 * TAU * 0.78, lx = Math.cos(a) * 0.043, lz = Math.sin(a) * 0.043; m2.cyl(0.0085, 0.0085, 0.016, 6, { x: PX + lx, y: DY + 0.004 - lz * sT, z: DZ + lz * cT, rx: TLT, color: 0x2a2a30, grad: 0 }); }
  m2.cyl(0.02, 0.02, 0.018, 10, { x: PX, y: DY + 0.005, z: DZ, rx: TLT, color: 0xe8e0d0, grad: 0 });
  m2.cyl(0.011, 0.011, 0.02, 8, { x: PX, y: DY + 0.006, z: DZ, rx: TLT, color: 0xd82a2a, grad: 0 });
  m2.box(0.014, 0.03, 0.008, { x: PX + 0.048, y: DY + 0.012 - 0.03 * sT, z: DZ + 0.03 * cT, rx: TLT, rz: 0.3, color: 0xc0c0c8, grad: 0 });
  // the cradle: two forks on the raised back, and the handset lying in them (a bar with two big cups)
  for (const s of [-1, 1]) m2.box(0.022, 0.05, 0.03, { x: PX + s * 0.1, y: TY + 0.14, z: PZ - 0.07, rz: -s * 0.3, color: OR, color2: ORH, grad: 0.1 });
  const hy = TY + 0.175, hz = PZ - 0.07;
  m2.cyl(0.02, 0.02, 0.2, 8, { x: PX, y: hy, z: hz, rz: PI / 2, color: OR, color2: ORH, grad: 0.1 });
  for (const s of [-1, 1]) { m2.sphere(0.04, { x: PX + s * 0.115, y: hy - 0.012, z: hz, sx: 0.9, sy: 0.85, color: OR, color2: ORH, grad: 0.2 }, 8, 5); m2.cyl(0.033, 0.033, 0.012, 10, { x: PX + s * 0.115, y: hy - 0.05, z: hz, color: 0x2a2a30, grad: 0 }); }
  // the cord: a coil of beads from the left end of the handset to the side of the base, and a plain cord from the base to the back (the wall)
  for (let i = 0; i < 18; i++) { const t = i / 17, a = t * TAU * 3; m2.sphere(0.0075, { x: PX - 0.115 - 0.02 * t + Math.cos(a) * 0.012, y: hy - 0.06 - t * 0.07 + Math.sin(a) * 0.014, z: hz + 0.06 * t + Math.cos(a) * 0.014, color: 0x1a1a1a, grad: 0 }, 4, 3); }
  m2.rod([PX + 0.11, TY + 0.03, PZ - 0.1], [PX + 0.16, TY + 0.005, PZ - 0.1], 0.005, { color: 0x1a1a1a, seg: 4, grad: 0 });
  m2.rod([PX + 0.16, TY + 0.005, PZ - 0.1], [PX + 0.17, TY - 0.2, PZ - 0.12], 0.004, { color: 0x1a1a1a, seg: 4, grad: 0 });
  { const pg = m2.build(); pg.applyMatrix4(new THREE.Matrix4().makeTranslation(0, TY, 0).multiply(new THREE.Matrix4().makeScale(PS, PS, PS)).multiply(new THREE.Matrix4().makeTranslation(0, -TY, 0))); g.add(new THREE.Mesh(pg, lambert({ side: THREE.DoubleSide }))); }
  // the doily
  const dt = canvasTex(128, 128, paintDoily);
  const dm = new Mesher(); dm.plane(0.34, 0.34, { y: TY + 0.002, rx: -PI / 2, color: 0xfff4dc, grad: 0 });
  const doily = new THREE.Mesh(dm.build(), lambert({ map: dt, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); doily.name = 'tableDoily'; g.add(doily);
  const h = new THREE.Object3D(); h.name = 'handset'; h.position.set(PX, TY + (hy - TY) * PS, hz * PS); h.userData = { w: 0.28, h: 0.07 }; g.add(h);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- slippers
// B / slippers: four pairs of guests' slippers in a row, toes toward the room: red plaid felt ones, blue fluffy ones, green frogs with big googly eyes and
// small pink bunnies (the children's). Origin: the row's centre on the floor. 0.9 x 0.3 x 0.15.
export function buildSlippers(THREE, kit) {
  const { Mesher, lambert } = kit;
  const g = new THREE.Group(); g.name = 'slippers';
  const m = new Mesher();
  const slipper = (x, z, ry, kind, sc = 1) => {
    const o = (v) => v * sc;
    const sole = { red: 0xf0e4c4, blue: 0xe8e0d0, green: 0x6ab04a, pink: 0xf6e8e0 }[kind];
    m.cyl(1, 1, o(0.016), 14, { x, y: o(0.008), z, ry, sx: o(0.054), sz: o(0.135), color: sole, grad: 0 });                       // the sole
    const up = { red: 0xc82030, blue: 0x4a8ae0, green: 0x4aa83a, pink: 0xf08ab8 }[kind], upH = mix(up, 0xffffff, 0.25);
    const at = (dx, dy, dz) => ({ x: x + dx * Math.cos(ry) + dz * Math.sin(ry), y: dy, z: z - dx * Math.sin(ry) + dz * Math.cos(ry) });
    const toe = at(0, o(0.03), o(0.035));
    m.sphere(1, { ...toe, ry, sx: o(0.05), sy: o(0.04), sz: o(0.098), color: up, color2: upH, grad: 0.3 }, kind === 'blue' ? 12 : 10, 7);                      // the toe box
    const hl = at(0, o(0.022), o(-0.095));
    m.sphere(1, { ...hl, ry, sx: o(0.04), sy: o(0.016), sz: o(0.036), color: mix(sole, 0xffffff, 0.2), grad: 0 }, 8, 4);                          // the heel pad
    if (kind === 'red') {   // plaid: a darker band and a cream stripe, a pompom
      const b = at(0, o(0.04), o(0.04)); m.sphere(1, { ...b, ry, sx: o(0.045), sy: o(0.0075), sz: o(0.08), color: 0xf0e4c4, grad: 0 }, 8, 3);
      const pp = at(0, o(0.058), o(0.07)); m.sphere(o(0.014), { ...pp, color: 0xf6f2e6, color2: 0xffffff, grad: 0 }, 6, 4);
    }
    if (kind === 'blue') {  // fluff tufts
      for (let i = 0; i < 6; i++) { const t = at(Math.sin(i * 2.1) * o(0.032), o(0.04 + (i % 2) * 0.012), o(0.0 + i * 0.016)); m.sphere(o(0.018), { ...t, color: 0xb8d8ff, color2: 0xffffff, grad: 0 }, 6, 4); }
    }
    if (kind === 'green') { // frog: two bug eyes on top of the toe, a wide mouth line
      for (const s of [-1, 1]) { const e = at(s * o(0.026), o(0.062), o(0.03)); m.sphere(o(0.024), { ...e, color: 0x5ac84a, color2: 0x8aea6a, grad: 0 }, 7, 5); const w = at(s * o(0.026), o(0.07), o(0.045)); m.sphere(o(0.017), { ...w, color: 0xffffff, grad: 0 }, 7, 5); const p = at(s * o(0.026), o(0.072), o(0.06)); m.sphere(o(0.008), { ...p, color: 0x111111, grad: 0 }, 5, 4); }
      const mo = at(0, o(0.028), o(0.1)); m.box(o(0.06), o(0.006), o(0.008), { ...mo, ry, color: 0x8a1a1a, grad: 0 });
    }
    if (kind === 'pink') {  // bunny: two long ears standing up from the toe
      for (const s of [-1, 1]) { const e = at(s * o(0.02), o(0.075), o(0.03)); m.capsule(o(0.014), o(0.06), { ...e, rz: s * 0.15, rx: -0.2, color: 0xf08ab8, color2: 0xffc8de, grad: 0 }, 3, 6); const i2 = at(s * o(0.02), o(0.077), o(0.036)); m.capsule(o(0.007), o(0.04), { ...i2, rz: s * 0.15, rx: -0.2, color: 0xfff0f4, grad: 0 }, 3, 5); }
      for (const s of [-1, 1]) { const e = at(s * o(0.016), o(0.026), o(0.088)); m.sphere(o(0.008), { ...e, color: 0x222222, grad: 0 }, 4, 3); }
      const nz = at(0, o(0.022), o(0.105)); m.sphere(o(0.009), { ...nz, color: 0xe02a5a, grad: 0 }, 5, 4);
    }
  };
  const kinds = ['red', 'blue', 'green', 'pink'], R2 = R(5);
  kinds.forEach((k, i) => {
    const cx = -0.335 + i * 0.223, sc = k === 'pink' ? 0.78 : k === 'green' ? 1.0 : 1.08;
    for (const s of [-1, 1]) slipper(cx + s * 0.052, (R2() - 0.5) * 0.02, (R2() - 0.5) * 0.18, k, sc);
  });
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- socks
// B / socks: three mismatched socks and a checked dishcloth hung over a radiator's top front edge: a striped one, a blue one with a hole and a pink toe
// poking out, a yellow one with a darned heart. Origin: the middle of the line where they hang over the top front edge; the room is +z, the radiator's
// top lies behind (z < 0, y = 0). 0.8 x 0.15 x 0.3.
export function buildSocks(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'socks';
  const m = new Mesher();
  const sock = (x, len, rings, toeCol, o = {}) => {
    const w = 0.048, th = 0.02;
    // the leg lies back on the top (z < 0), the foot hangs down in front
    m.box(w * 1.9, 0.016, 0.075, { x, y: 0.009, z: -0.0375, ry: o.rot || 0, color: rings[0], grad: 0 });
    m.cyl(0.5, 0.5, w * 1.9, 8, { x, y: 0.0, z: 0.0, rz: PI / 2, sx: 0.016, sz: 0.5 * 0.02 * 2, color: rings[0], grad: 0 });
    const n = Math.round(len / 0.028);
    for (let i = 0; i < n; i++) { const y = -0.012 - i * (len / n) - len / n / 2; m.cyl(1, 1, len / n * 1.04, 8, { x: x + (o.sway || 0) * (i / n), y, z: 0.014, sx: w, sz: th, color: rings[i % rings.length], color2: mix(rings[i % rings.length], 0xffffff, 0.12), grad: 0.15 }); }
    m.sphere(1, { x: x + (o.sway || 0), y: -0.012 - len, z: 0.014, sx: w, sy: 0.034, sz: th, color: toeCol, color2: mix(toeCol, 0xffffff, 0.1), grad: 0.15 }, 8, 5);               // the toe
    m.sphere(1, { x: x + (o.sway || 0) * 0.5, y: -0.012 - len * 0.55, z: 0.026, sx: w * 0.95, sy: 0.032, sz: 0.014, color: toeCol, color2: mix(toeCol, 0xffffff, 0.1), grad: 0 }, 8, 4);   // the heel bump
  };
  sock(-0.3, 0.2, [0xd8202c, 0xf6f2ea], 0xd8202c, { rot: 0.1, sway: 0.01 });                                   // red and white stripes
  sock(-0.08, 0.17, [0x3a62c8, 0x2a4ea8], 0x2a4ea8, { rot: -0.12, sway: -0.012 });                                // blue with a hole
  const px = -0.08 - 0.012;
  m.sphere(0.014, { x: px - 0.0, y: -0.012 - 0.17, z: 0.026, sy: 1.3, color: 0xf0b898, color2: 0xffd8c0, grad: 0 }, 6, 4);   // the toe poking out
  m.sphere(0.006, { x: px, y: -0.012 - 0.17 - 0.013, z: 0.034, color: 0xe08a8a, grad: 0 }, 4, 3);                       // the nail, painted
  sock(0.1, 0.15, [0xf0c020, 0xe8a820], 0xf0c020, { rot: 0.05, sway: 0.008 });                                  // yellow with a darned heart
  m.sphere(0.012, { x: 0.1 + 0.004, y: -0.012 - 0.15 * 0.55, z: 0.04, sx: 1.2, sz: 0.5, color: 0xd82a4a, grad: 0 }, 5, 4);
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  // the dishcloth: a checked cloth over the edge, on the right; two planes (the top and the hanging part), a little sag
  const ct = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#f4efe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a7ac8'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2 === 0) x.fillRect(i * 16, j * 16, 16, 16); x.fillStyle = '#d82a4a'; x.fillRect(0, 56, w, 5); }, { nearest: true });
  const cm = new Mesher();
  cm.plane(0.17, 0.2, { x: 0.3, y: -0.1, z: 0.016, rx: 0.06, color: 0xffffff, grad: 0 });
  cm.plane(0.17, 0.07, { x: 0.3, y: 0.003, z: -0.04, rx: -PI / 2, color: 0xffffff, grad: 0 });
  const cloth = new THREE.Mesh(cm.build(), lambert({ map: ct, side: THREE.DoubleSide })); cloth.name = 'dishcloth'; g.add(cloth);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- doily
// B / doily: one crocheted doily, lying flat (its normal is +y; the origin is its centre on whatever it lies on): a big cream round of loops and a star,
// a scalloped edge with a bobble in every scallop and a fat pink pompom in the middle. 0.45 x 0.02 x 0.45.
export function buildDoily(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'doily';
  const m = new Mesher();
  m.cyl(0.07, 0.07, 0.004, 14, { y: 0.004, color: 0xf8ecd0, grad: 0 });                                              // a solid ground under the lace so it doesn't see-through to nothing
  const n = 16;
  for (let i = 0; i < n; i++) { const a = i / n * TAU; m.sphere(0.017, { x: Math.cos(a) * 0.208, y: 0.007, z: Math.sin(a) * 0.208, sy: 0.55, color: 0xfff4dc, color2: 0xffffff, grad: 0 }, 6, 4); }
  m.sphere(0.026, { y: 0.008, sy: 0.5, color: 0xf08ab0, color2: 0xffb8d0, grad: 0.1 }, 9, 6);                                    // the pompom
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; m.sphere(0.011, { x: Math.cos(a) * 0.075, y: 0.007, z: Math.sin(a) * 0.075, sy: 0.6, color: 0xf8d8e8, grad: 0 }, 5, 3); }
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const tex = canvasTex(256, 256, (x, w, h) => { paintDoily(x, w, h); }); tex.anisotropy = 4;
  const lm = new Mesher(); lm.plane(0.44, 0.44, { y: 0.003, rx: -PI / 2, color: 0xfff6e0, grad: 0 });
  const lace = new THREE.Mesh(lm.build(), lambert({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide })); lace.name = 'lace'; g.add(lace);
  return g;
}

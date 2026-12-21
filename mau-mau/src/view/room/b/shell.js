// B / shell: the room box and the wall plan's fixed spans, pushed goofy: mustard medallion wallpaper over a teal painted dado,
// a ridiculous red kilim on the floor and one on the wall, heavy rust drapes with lace, a cast-iron radiator with socks on it,
// three plants on the sill, (the door is its own slot).
// Origin: the room's centre on the floor, in room coordinates (x east, z south, y up). 6 x 6 x 2.6 m. Meshes: 6.
import { PI, TAU, PAL, mix, R, worldUV, paintWallpaper, paintParquet, paintKilim, paintLace } from './util.js';

export function buildShell(THREE, kit) {
  const { Mesher, lambert, basic, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'shell';
  const H = 2.6, HALF = 3;
  const rand = R(21);

  // ------------------------------------------------------------------ the wallpaper (textured): panels round the window and the door
  const wp = new Mesher();
  const rect = (wall, u0, u1, v0, v1) => {
    if (u1 - u0 < 1e-4 || v1 - v0 < 1e-4) return;
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2, w = u1 - u0, h = v1 - v0, o = { color: 0xffffff, grad: 0 };
    if (wall === 'N') wp.plane(w, h, { ...o, x: u, y: v, z: -HALF });
    if (wall === 'S') wp.plane(w, h, { ...o, x: u, y: v, z: HALF, ry: PI });
    if (wall === 'E') wp.plane(w, h, { ...o, x: HALF, y: v, z: u, ry: -PI / 2 });
    if (wall === 'W') wp.plane(w, h, { ...o, x: -HALF, y: v, z: u, ry: PI / 2 });
  };
  rect('S', -HALF, HALF, 0, H); rect('W', -HALF, HALF, 0, H);
  rect('N', -HALF, HALF, 0, H);                                                                  // the north wall runs through: the door is its own slot now
  rect('E', -HALF, -0.8, 0, H); rect('E', 0.8, HALF, 0, H); rect('E', -0.8, 0.8, 0, 0.85); rect('E', -0.8, 0.8, 2.2, H); // the window's hole: z -0.8..0.8, 0.85..2.2
  const wallGeo = worldUV(wp.build(), 1 / 0.9);
  const wallTex = canvasTex(256, 256, paintWallpaper, { repeat: [1, 1] }); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.anisotropy = 8;
  const wallMesh = new THREE.Mesh(wallGeo, lambert({ map: wallTex, side: THREE.DoubleSide })); wallMesh.name = 'walls'; g.add(wallMesh);

  // ------------------------------------------------------------------ the floor (parquet)
  const fl = new Mesher(); fl.plane(6, 6, { rx: -PI / 2, y: 0, color: 0xffffff, grad: 0 });
  const floorGeo = worldUV(fl.build(), 1 / 1.0);
  const parTex = canvasTex(256, 256, paintParquet, { repeat: [1, 1] }); parTex.wrapS = parTex.wrapT = THREE.RepeatWrapping; parTex.anisotropy = 8;
  const floorMesh = new THREE.Mesh(floorGeo, lambert({ map: parTex })); floorMesh.name = 'floor'; g.add(floorMesh);

  // ------------------------------------------------------------------ the floor rug under the table: 3.4 (x) by 2.6 (z), with fringe at both short ends
  const rg = new Mesher(); rg.plane(3.4, 2.6, { rx: -PI / 2, y: 0.012, color: 0xffffff, grad: 0 });
  const rug = new THREE.Mesh(rg.build(), lambert({ map: canvasTex(680, 520, (x, w, h) => { x.save(); x.translate(w, 0); x.rotate(PI / 2); paintKilim(x, h, w, { n: 5 }); x.restore(); }) }));
  // (the painter draws a portrait kilim: it is turned on its side so the diamonds run along the 3.4 m)
  rug.name = 'floorRug'; g.add(rug);

  // ------------------------------------------------------------------ the hanging rug (west wall): 2.0 wide (z), 1.0..2.4 high
  const hg = new Mesher(); hg.plane(2.0, 1.4, { x: -HALF + 0.03, y: 1.7, z: 0, ry: PI / 2, color: 0xffffff, grad: 0 });
  const hang = new THREE.Mesh(hg.build(), lambert({ map: canvasTex(640, 448, (x, w, h) => paintKilim(x, w, h, { n: 3, red: '#c42030', dark: '#5a0e1a' })) })); hang.name = 'hangingRug'; g.add(hang);

  // ------------------------------------------------------------------ the dusk outside the window (unlit)
  const oc = canvasTex(512, 320, (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#3a3f8a'); sky.addColorStop(0.55, '#c86a8a'); sky.addColorStop(1, '#f6b060'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
    const r = R(8);
    // far blocks of flats, near blocks, lit windows
    const block = (bx, bw, bh, col, lit) => { x.fillStyle = col; x.fillRect(bx, h - bh, bw, bh); for (let wy = h - bh + 10; wy < h - 12; wy += 20) for (let wx = bx + 8; wx < bx + bw - 12; wx += 18) { x.fillStyle = r() < lit ? '#ffd870' : 'rgba(20,20,50,0.55)'; x.fillRect(wx, wy, 9, 12); } };
    for (let i = 0; i < 7; i++) block(i * 80 - 10, 74, 90 + r() * 50, '#4a3a6a', 0.35);
    block(40, 120, 220, '#2e2858', 0.55); block(300, 150, 190, '#2a2450', 0.5);
    x.fillStyle = '#1a1830'; x.fillRect(0, h - 26, w, 26);
    x.fillStyle = '#0e2a2a'; x.beginPath(); x.arc(460, h - 70, 52, 0, TAU); x.fill(); x.fillRect(456, h - 70, 8, 70);   // a tree
    x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(250, 60, 22, 0, TAU); x.fill();                                      // the moon, much too big
  });
  const og = new Mesher(); og.plane(3.4, 2.2, { x: HALF + 0.095, y: 1.45, z: 0, ry: -PI / 2, color: 0xffffff, grad: 0 });
  const outside = new THREE.Mesh(og.build(), basic({ map: oc, fog: false })); outside.name = 'outside'; g.add(outside);

  // ------------------------------------------------------------------ the lace (translucent, gathered): a pelmet over the window and a panel each side
  const laceTex = canvasTex(256, 512, paintLace); laceTex.wrapS = laceTex.wrapT = THREE.RepeatWrapping;
  // build by hand in world coordinates (z across, x depth), then merge into one geometry
  const lacePos = [], laceUv = [], laceIdx = []; let ln = 0;
  const addLace = (z0, z1, y0, y1, nrip, rip, uRep) => {
    const nx = nrip * 6;
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= nx; i++) {
      const ux = i / nx, vy = j; lacePos.push(HALF - 0.17 - Math.sin(ux * nrip * TAU) * rip * (0.55 + 0.45 * vy), y0 + vy * (y1 - y0), z0 + ux * (z1 - z0)); laceUv.push(ux * uRep, vy);
    }
    for (let i = 0; i < nx; i++) { const a = ln + i, b = a + 1, c = ln + nx + 1 + i, d = c + 1; laceIdx.push(a, c, b, b, c, d); }
    ln += (nx + 1) * 2;
  };
  addLace(-0.78, 0.78, 2.04, 2.3, 7, 0.018, 3);        // the pelmet: a short gathered frill across the top
  addLace(-0.82, -0.3, 0.92, 2.3, 3, 0.03, 1.1);        // left panel (looking at the window from inside it is the north side)
  addLace(0.3, 0.82, 0.92, 2.3, 3, 0.03, 1.1);          // right panel
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lacePos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(laceUv, 2)); lg.setIndex(laceIdx); lg.computeVertexNormals();
  const lace = new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ map: laceTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xfff6e0 })); lace.name = 'lace'; lace.renderOrder = 2; g.add(lace);

  // ------------------------------------------------------------------ everything geometric (vertex colours): one mesh
  const m = new Mesher();
  const WALN = PAL.walnut, TEAL = PAL.teal, CREAM = PAL.cream, RUST = 0xa8502c, GOLD = PAL.brass;
  // ceiling: plain cream with a round ceiling rose and a faint damp stain, a cove strip round the edge
  m.plane(6, 6, { rx: PI / 2, y: H, color: 0xf4e6c4, grad: 0 });
  m.cyl(0.26, 0.3, 0.05, 20, { y: H - 0.025, color: 0xfff6dc, grad: 0.1 }); m.cyl(0.12, 0.2, 0.04, 16, { y: H - 0.06, color: 0xf4e6c4, grad: 0.1 });
  m.cyl(0.5, 0.5, 0.002, 18, { y: H - 0.002, x: 1.9, z: -1.9, color: 0xd8b878, grad: 0 });
  for (const [x, z, w, d] of [[0, -HALF + 0.05, 6, 0.1], [0, HALF - 0.05, 6, 0.1], [-HALF + 0.05, 0, 0.1, 6], [HALF - 0.05, 0, 0.1, 6]]) m.box(w, 0.1, d, { x, y: H - 0.05, z, color: 0xfff2d0, color2: 0xf6e4bc, grad: 0.15 });
  // skirting (dark wood) and the painted teal dado with its cream rail, per wall
  const dado = (x, z, w, d) => {          // (w, d) = the wall's long and thin sides along x and z
    const ns = w > d;                      // a north/south wall runs along x
    const out = (k) => ns ? { w: w, d: k } : { w: k, d: d };
    let o = out(0.014); m.box(o.w, 0.8, o.d, { x, y: 0.4, z, color: TEAL, color2: 0x4aa890, grad: 0.35 });
    o = out(0.03); m.box(o.w, 0.045, o.d, { x, y: 0.8, z, color: CREAM, grad: 0.1 });                  // the rail
    o = out(0.03); m.box(o.w, 0.1, o.d, { x, y: 0.05, z, color: PAL.walnutLo, grad: 0.2 });            // skirting
  };
  dado(0, -HALF + 0.007, 6, 0.014); dado(0, HALF - 0.007, 6, 0.014); dado(-HALF + 0.007, 0, 0.014, 6); dado(HALF - 0.007, 0, 0.014, 6);
  // light switches and a socket, because every flat has a wobbly one
  for (const [x, y, z, ry] of [[-0.45, 1.25, -HALF + 0.012, 0], [-1.1, 1.25, HALF - 0.012, PI]]) { m.box(0.085, 0.085, 0.014, { x, y, z, ry, color: 0xf4efe0, grad: 0.1 }); m.box(0.03, 0.05, 0.02, { x, y, z: z + (ry ? -0.01 : 0.01), ry, color: 0xd8d0b8, grad: 0 }); }

  // ---------------- the window: z -0.8..0.8, sill 0.85, top 2.2, reveal 0.14 deep, double casement with a transom
  const WX = HALF;   // wall plane
  const wc = 0xf6f1e3;
  m.box(0.1, 0.07, 1.78, { x: WX + 0.05, y: 0.85 - 0.035 + 0.0, z: 0, color: wc, grad: 0.1 });                     // reveal sill
  m.box(0.1, 0.07, 1.78, { x: WX + 0.05, y: 2.2 + 0.035, z: 0, color: wc, grad: 0.1 });
  for (const s of [-1, 1]) m.box(0.1, 1.42, 0.07, { x: WX + 0.05, y: 1.525, z: s * (0.8 + 0.035), color: wc, grad: 0.1 });
  const FX = WX + 0.06;        // frame plane
  // outer frame
  m.box(0.05, 0.06, 1.6, { x: FX, y: 0.88, z: 0, color: wc }); m.box(0.05, 0.06, 1.6, { x: FX, y: 2.17, z: 0, color: wc });
  for (const s of [-1, 1]) m.box(0.05, 1.35, 0.06, { x: FX, y: 1.525, z: s * 0.77, color: wc });
  m.box(0.05, 1.3, 0.06, { x: FX - 0.01, y: 1.525, z: 0, color: wc });                           // the mullion
  m.box(0.05, 0.05, 1.6, { x: FX - 0.01, y: 1.82, z: 0, color: wc });                              // the transom
  // handles
  for (const s of [-1, 1]) { m.box(0.03, 0.12, 0.02, { x: FX - 0.045, y: 1.5, z: s * 0.07, color: 0x8a6a2a }); }
  // sill board (inside): protrudes 0.2 into the room, rounded front
  m.box(0.34, 0.04, 1.9, { x: WX - 0.12, y: 0.85, z: 0, color: 0xf2ead4, color2: 0xfff8e8, grad: 0.15 });
  m.cyl(0.02, 0.02, 1.9, 8, { x: WX - 0.29, y: 0.85, z: 0, rx: PI / 2, color: 0xf2ead4, grad: 0.1 });

  // ---------------- the radiator under it: 14 cast-iron sections, a pipe to the floor, (the socks come from their own slot)
  for (let i = 0; i < 14; i++) {
    const z = -0.62 + i * (1.24 / 13);
    m.box(0.09, 0.56, 0.065, { x: WX - 0.1, y: 0.42, z, color: 0xf3efe2, color2: 0xfffaf0, grad: 0.3 });
    m.cyl(0.036, 0.036, 0.56, 8, { x: WX - 0.145, y: 0.42, z, color: 0xf3efe2, color2: 0xfffaf0, grad: 0.25 });
  }
  for (const y of [0.14, 0.7]) m.box(0.1, 0.05, 1.34, { x: WX - 0.12, y, z: 0, color: 0xe6e0d0, grad: 0.2 });
  m.cyl(0.03, 0.03, 0.16, 8, { x: WX - 0.12, y: 0.08, z: -0.55, color: 0xcfc8b4 }); m.cyl(0.03, 0.03, 0.16, 8, { x: WX - 0.12, y: 0.08, z: 0.55, color: 0xcfc8b4 });
  m.cyl(0.05, 0.05, 0.05, 8, { x: WX - 0.12, y: 0.17, z: -0.55, color: 0xd8d0b8 });

  // ---------------- three plants on the sill: a cactus in a coffee tin, a spider plant, a geranium
  const pot = (z, col, r, hgt) => { m.cyl(r, r * 0.74, hgt, 12, { x: WX - 0.15, y: 0.87 + hgt / 2, z, color: col, color2: mix(col, 0xffffff, 0.2), grad: 0.3 }); m.cyl(r * 1.1, r * 1.1, 0.025, 12, { x: WX - 0.15, y: 0.87 + hgt, z, color: mix(col, 0x000000, 0.1) }); m.cyl(r * 0.92, r * 0.92, 0.012, 12, { x: WX - 0.15, y: 0.883, z, color: 0xb86a3a, grad: 0 }); };
  pot(-0.55, 0xd8642a, 0.075, 0.12);                                                                                                // terracotta
  m.capsule(0.05, 0.16, { x: WX - 0.15, y: 1.08, z: -0.55, color: 0x3f9a4a, color2: 0x6fba5a, grad: 0.4 }, 4, 10); m.capsule(0.028, 0.08, { x: WX - 0.15, y: 1.12, z: -0.5, rz: 0.9, color: 0x3f9a4a, color2: 0x6fba5a, grad: 0.3 }, 3, 8); m.capsule(0.025, 0.07, { x: WX - 0.19, y: 1.1, z: -0.59, rz: -0.9, rx: 0.5, color: 0x3f9a4a, color2: 0x6fba5a, grad: 0.3 }, 3, 8);
  m.sphere(0.022, { x: WX - 0.15, y: 1.25, z: -0.55, color: 0xf06a98, grad: 0 }, 8, 6);                                                       // the cactus flower
  pot(0.0, 0x3a6aa8, 0.085, 0.13);                                                                                                  // blue pot: the spider plant
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.rod([WX - 0.15, 1.02, 0], [WX - 0.15 + Math.cos(a) * 0.2, 1.1 - 0.04 * (i % 3), Math.sin(a) * 0.2], 0.012, { color: i % 2 ? 0x5aae3a : 0x8ad04a, seg: 4, grad: 0.2 }); m.cone(0.014, 0.1, 4, { x: WX - 0.15 + Math.cos(a) * 0.21, y: 1.05 - 0.04 * (i % 3), z: Math.sin(a) * 0.21, rz: Math.cos(a) * 1.9, rx: -Math.sin(a) * 1.9, color: 0x8ad04a, grad: 0 }); }
  pot(0.55, 0xe8c42a, 0.08, 0.13);                                                                                                  // yellow pot: the geranium
  m.rod([WX - 0.15, 1.0, 0.55], [WX - 0.15, 1.22, 0.55], 0.014, { color: 0x3a7a3a });
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, rr = 0.09; m.sphere(0.055, { x: WX - 0.15 + Math.cos(a) * rr, y: 1.18 + 0.03 * (i % 2), z: 0.55 + Math.sin(a) * rr, sy: 0.5, color: 0x3f9a3f, color2: 0x7aca5a, grad: 0.3 }, 7, 5); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5; m.sphere(0.04, { x: WX - 0.15 + Math.cos(a) * 0.05, y: 1.27 + 0.02 * i, z: 0.55 + Math.sin(a) * 0.05, color: 0xe8203a, grad: 0 }, 7, 5); }

  // ---------------- drapes: heavy rust folds either side, a rod with gold finials, tie-backs with tassels
  m.cyl(0.015, 0.015, 3.0, 8, { x: WX - 0.2, y: 2.36, z: 0, rx: PI / 2, color: GOLD, grad: 0.2 });
  for (const s of [-1, 1]) {
    m.sphere(0.035, { x: WX - 0.2, y: 2.36, z: s * 1.52, color: GOLD, grad: 0.1 }, 8, 6);
    const nf = 8, z0 = s * 0.84, z1 = s * 1.5;
    for (let i = 0; i < nf; i++) {
      const t = i / (nf - 1), z = z0 + (z1 - z0) * t, taper = 1 - 0.5 * Math.abs(t - (s > 0 ? 0.0 : 0.0)) * 0; // folds
      const lean = (i % 2 ? 0.015 : -0.01);
      const fc = i % 2 ? mix(RUST, 0x000000, 0.18) : mix(RUST, 0xffb070, 0.12); m.cyl(0.062 + (i % 2) * 0.012, 0.075 + (i % 2) * 0.012, 2.3, 8, { x: WX - 0.2 + lean + (i % 2) * 0.02, y: 1.2, z, color: fc, color2: mix(fc, 0xffc08a, 0.3), grad: 0.4 });
    }
    // tie-back: gathered at 1.1
    m.torus(0.1, 0.02, { x: WX - 0.2, y: 1.15, z: s * 0.9, rx: PI / 2, ry: 0, rz: 0, color: GOLD, grad: 0 });
    m.box(0.025, 0.035, 0.7, { x: WX - 0.26, y: 1.15, z: s * 1.17, color: GOLD, grad: 0.1 });
    // fringe at the hem
    m.box(0.15, 0.06, 0.68, { x: WX - 0.19, y: 0.06, z: s * 1.17, color: GOLD, color2: 0xf0c860, grad: 0.3 });
    // the drapes' pelmet: a gold-trimmed board across the top
    m.box(0.14, 0.14, 0.7, { x: WX - 0.17, y: 2.3, z: s * 1.17, color: mix(RUST, 0x000000, 0.2), color2: RUST, grad: 0.2 }); m.box(0.145, 0.025, 0.7, { x: WX - 0.17, y: 2.235, z: s * 1.17, color: GOLD, grad: 0 });
  }

  // the hanging rug's rod: a dowel with two brass knobs and a row of tassels
  m.cyl(0.018, 0.018, 2.2, 8, { x: -HALF + 0.05, y: 2.4, z: 0, rx: PI / 2, color: 0x6a3a1e, grad: 0.2 });
  for (const s of [-1, 1]) m.sphere(0.035, { x: -HALF + 0.05, y: 2.4, z: s * 1.1, color: GOLD, grad: 0.1 }, 8, 6);
  for (let i = 0; i < 11; i++) { const z = -0.95 + i * 0.19; m.cyl(0.012, 0.018, 0.1, 5, { x: -HALF + 0.05, y: 0.96, z, color: i % 2 ? 0xf0e0b0 : 0xc42030, grad: 0.2 }); }
  // the floor rug's fringe: along both short ends, cream tassels
  for (const sx of [-1, 1]) for (let i = 0; i < 24; i++) { const z = -1.2 + i * (2.4 / 23); m.box(0.12, 0.008, 0.028, { x: sx * 1.76, y: 0.014, z, color: 0xf0e2bc, grad: 0 }); }

  const body = new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })); body.name = 'shellBody'; g.add(body);
  // where the foundation hangs the picked socks: the middle of the radiator's top front edge (the top bar's room-side face)
  const rt = new THREE.Object3D(); rt.name = 'radiatorTop'; rt.position.set(WX - 0.12 - 0.05, 0.725, 0); g.add(rt);
  g.userData.update = () => {};
  return g;
}

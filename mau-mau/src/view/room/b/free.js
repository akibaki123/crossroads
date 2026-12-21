// B / the two free things: free1 = the New Year tree (jelka), free2 = the snoring dog in his basket. Pure builds; each carries userData.proposal.
import { PI, TAU, PAL, mix, R } from './util.js';

// ---------------------------------------------------------------------------------------------------------------------------- free1: the jelka
// B / free1: a plastic New Year tree (the kind that comes in a box and is put up on the 20th), five fat tiers of bottle-brush green, silver and red tinsel,
// glass baubles, a gold star, a ring of coloured bulbs that chase each other (update()), a white cotton-wool "snow" skirt and three presents with ribbons
// under it. Origin: the footprint centre on the floor, faces +z. About 0.8 x 0.8 x 1.95.
export function buildFree1(THREE, kit) {
  const { Mesher, lambert, basic } = kit;
  const g = new THREE.Group(); g.name = 'free1';
  const m = new Mesher();
  const GR = [0x1f6a34, 0x2a8044, 0x1a5a2c];
  // the stand: a red cross-foot hidden by the skirt, the trunk
  m.cyl(0.04, 0.05, 1.8, 8, { y: 0.9, color: 0x5a3a1a, grad: 0 });
  // the tiers: two cones each (one turned a little) so the edge looks bristly
  const NT = 5, base0 = 0.2, step = 0.29, th = 0.45, r0 = 0.37;
  const envR = (y) => Math.max(0.02, r0 * (1 - (y - base0) / (NT * step - step + th - 0.02 + 0.02)) );
  for (let i = 0; i < NT; i++) {
    const rr = r0 * (1 - i * 0.18), y = base0 + i * step + th / 2;
    m.cone(rr, th, 10, { y, ry: 0.15 * i, color: GR[i % 3], color2: 0x4aa860, grad: 0.4 });
    m.cone(rr * 0.9, th * 0.9, 7, { y: y - 0.02, ry: 0.4 + 0.2 * i, color: mix(GR[(i + 1) % 3], 0x000000, 0.1), color2: 0x3a9858, grad: 0.4 });
  }
  const top = base0 + (NT - 1) * step + th;
  // the star
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; m.cone(0.03, 0.12, 4, { x: Math.sin(a) * 0.05, y: top + 0.03 + Math.cos(a) * 0.05, z: 0, rz: -a, sz: 0.5, color: 0xf0c030, color2: 0xfff0a0, grad: 0 }); }
  m.sphere(0.035, { y: top + 0.03, color: 0xfff0a0, grad: 0 }, 6, 4);
  // the tinsel: a spiral of silver and red beads from the bottom to the top, each bead a little proud of the cone
  const NB = 50;
  for (let i = 0; i < NB; i++) { const t = i / (NB - 1), y = 0.3 + t * (top - 0.3 - 0.12), a = t * 3.2 * TAU, rr = envR(y) * 1.02 + 0.03; m.sphere(0.016, { x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, color: i % 3 === 0 ? 0xd82030 : 0xe6e8f0, color2: i % 3 === 0 ? 0xff6a70 : 0xffffff, grad: 0 }, 4, 3); }
  // the baubles: glass balls hung at the tier edges, in four colours
  const R2 = R(9), bc = [[0xd82030, 0xff6a70], [0xe8b030, 0xfff0a0], [0x2a62c8, 0x7aaaf0], [0xe6e8f0, 0xffffff]];
  for (let i = 0; i < 18; i++) { const y = 0.34 + (i / 18) * 1.3 + (R2() - 0.5) * 0.06, a = i * 2.4 + R2(), rr = envR(y) * 1.02 + 0.05, c = bc[i % 4]; m.sphere(0.038 - (y / 1.8) * 0.012, { x: Math.cos(a) * rr, y: y - 0.03, z: Math.sin(a) * rr, color: c[0], color2: c[1], grad: 0.2 }, 7, 5); }
  // the skirt: a cotton-wool disc with a bumpy edge; the presents: three boxes with a ribbon cross and a bow
  m.cyl(0.37, 0.4, 0.04, 14, { y: 0.02, color: 0xf6f6f8, color2: 0xffffff, grad: 0.1 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.sphere(0.06, { x: Math.cos(a) * 0.35, y: 0.04, z: Math.sin(a) * 0.35, sy: 0.55, color: 0xf6f6f8, color2: 0xffffff, grad: 0 }, 6, 4); }
  const gift = (x, z, w, h, d, ry, c, rib) => {
    m.box(w, h, d, { x, y: 0.04 + h / 2, z, ry, color: c, color2: mix(c, 0xffffff, 0.2), grad: 0.2 });
    m.box(w + 0.006, h + 0.006, 0.022, { x, y: 0.04 + h / 2, z, ry, color: rib, grad: 0 }); m.box(0.022, h + 0.006, d + 0.006, { x, y: 0.04 + h / 2, z, ry, color: rib, grad: 0 });
    for (const s of [-1, 1]) m.sphere(0.03, { x: x + s * 0.025 * Math.cos(ry), y: 0.04 + h + 0.012, z: z - s * 0.025 * Math.sin(ry), sx: 1.2, sy: 0.6, sz: 0.7, ry, rz: s * 0.4, color: rib, grad: 0 }, 6, 4);
  };
  gift(0.18, 0.27, 0.16, 0.12, 0.16, 0.3, 0xd82030, 0xf0c840);
  gift(-0.12, 0.3, 0.12, 0.17, 0.12, -0.2, 0x2a62c8, 0xe8e8f0);
  gift(0.3, 0.1, 0.1, 0.09, 0.14, 0.6, 0x2a9a5a, 0xd82030);
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  // the bulbs: small unlit globes in a spiral, each with its own vertex range so update() can chase the colours
  const bm = new Mesher(), NBL = 26, ranges = [], lc = [0xff2a2a, 0xffd030, 0x30c8ff, 0x50ff60];
  for (let i = 0; i < NBL; i++) { const t = i / (NBL - 1), y = 0.4 + t * (top - 0.4 - 0.18), a = t * 4.1 * TAU + 1.2, rr = envR(y) * 1.02 + 0.045, s0 = bm.n; bm.sphere(0.022, { x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, color: lc[i % 4], grad: 0 }, 5, 3); ranges.push([s0, bm.n, lc[i % 4]]); }
  const bg = bm.build(), col = bg.attributes.color;
  const bulbs = new THREE.Mesh(bg, basic({ fog: false })); bulbs.name = 'bulbs'; g.add(bulbs);
  const base = ranges.map(([a, b, c]) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; });
  let t = 0;
  const light = () => { ranges.forEach(([a, b], i) => { const ph = Math.sin(t * 3.2 - i * 0.55), k = 0.25 + 0.75 * Math.max(0, ph), [r, gg, bb] = base[i]; for (let v = a; v < b; v++) col.setXYZ(v, r * k, gg * k, bb * k); }); col.needsUpdate = true; };
  g.userData.update = (dt) => { t += dt; light(); };
  light();
  g.userData.proposal = { name: 'Jelka', wall: 'N', along: 0.35, why: 'a lit New Year tree gives the north wall a warm corner between the slippers and the computer, and it is exactly what a flat has on 20 December' };
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------- free2: the dog
// B / free2: a fat tan dog asleep in a round wicker basket on a red cushion, snoring: his chest rises and falls, three Zs float up and fade, a squeaky rubber
// chicken lies where he dropped it and a bone sits beside the basket. Origin: the basket's footprint centre on the floor, faces +z (his nose points that way).
// About 1.1 x 0.76 x 0.45 (with the Zs up to 0.9). No real dog's likeness.
export function buildFree2(THREE, kit) {
  const { Mesher, lambert, basic, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'free2';
  const m = new Mesher();
  const WIC = 0xc8883a, WICH = 0xe8b068, TAN = 0xc8924e, TANH = 0xe8b878, CRM = 0xf2e2c0, EAR = 0x7a4a24;
  // the basket: a wicker drum with woven bands, a thick rim, two carry handles, a red cushion
  m.cyl(0.36, 0.32, 0.1, 18, { y: 0.05, color: WIC, color2: WICH, grad: 0.25 });
  for (const y of [0.025, 0.07]) m.torus(0.34, 0.012, { y, rx: PI / 2, color: mix(WIC, 0x000000, 0.25), grad: 0 }, 4, 20);
  m.torus(0.355, 0.026, { y: 0.105, rx: PI / 2, color: WICH, color2: 0xf4c888, grad: 0.1 }, 6, 22);
  for (const s of [-1, 1]) m.torus(0.05, 0.012, { x: s * 0.36, y: 0.075, ry: PI / 2, color: WIC, grad: 0 }, 4, 8);
  m.cyl(0.31, 0.31, 0.04, 18, { y: 0.115, color: 0xc82a30, color2: 0xe85a58, grad: 0.1 });
  m.torus(0.31, 0.018, { y: 0.132, rx: PI / 2, color: 0xe85a58, grad: 0 }, 5, 20);
  // the dog, curled: head on his front paws at the front, rump and tail round the back; all one tan
  const dy = 0.2;
  m.sphere(0.1, { x: 0.0, y: dy - 0.0, z: -0.17, sx: 1.25, sy: 1.0, sz: 1.2, color: TAN, color2: TANH, grad: 0.3 }, 10, 7);           // the rump
  m.cyl(0.04, 0.045, 0.2, 8, { x: 0.11, y: dy + 0.015, z: -0.2, rz: 0.4, rx: 0.5, color: TAN, color2: TANH, grad: 0.2 });               // a back leg tucked up
  m.sphere(0.04, { x: 0.15, y: dy - 0.06, z: -0.08, sx: 1.2, sy: 0.7, sz: 1.5, color: CRM, grad: 0 }, 7, 5);                              // the hind paw
  // the tail: a curl round to the front on the cushion
  for (let i = 0; i < 9; i++) { const a = PI * 0.5 + i * 0.28, rr = 0.2; m.sphere(0.028 - i * 0.0016, { x: -0.02 + Math.cos(a) * rr * 0.95 - 0.12, y: 0.15, z: -0.12 - Math.sin(a) * rr * 0.9 + 0.12, color: i > 6 ? CRM : TAN, color2: TANH, grad: 0 }, 6, 4); }
  m.cyl(0.03, 0.035, 0.12, 8, { x: -0.13, y: dy - 0.035, z: 0.02, rz: 0.3, rx: -0.2, color: TAN, grad: 0.2 });                           // a front leg
  m.sphere(0.042, { x: -0.07, y: dy - 0.075, z: 0.2, sx: 1.1, sy: 0.7, sz: 1.5, color: CRM, grad: 0 }, 7, 5);                            // the two front paws, crossed under his chin
  m.sphere(0.042, { x: 0.07, y: dy - 0.075, z: 0.2, sx: 1.1, sy: 0.7, sz: 1.5, color: CRM, grad: 0 }, 7, 5);
  // the head
  const hy = dy - 0.025, hz = 0.21;
  m.sphere(0.092, { x: 0.0, y: hy + 0.015, z: hz - 0.04, sx: 1.05, color: TAN, color2: TANH, grad: 0.25 }, 10, 7);
  m.sphere(0.058, { x: 0.0, y: hy - 0.015, z: hz + 0.06, sx: 0.95, sy: 0.8, sz: 1.2, color: CRM, color2: 0xfff4dc, grad: 0.2 }, 9, 6);   // the muzzle
  m.sphere(0.022, { x: 0.0, y: hy + 0.005, z: hz + 0.12, sy: 0.8, color: 0x1a1414, color2: 0x3a3030, grad: 0 }, 6, 4);                    // the nose
  m.box(0.1, 0.0035, 0.004, { x: 0.0, y: hy - 0.04, z: hz + 0.11, color: 0x5a3a2a, grad: 0 });                                          // the mouth line
  for (const s of [-1, 1]) {
    m.torus(0.017, 0.004, { x: s * 0.04, y: hy + 0.04, z: hz + 0.04, rx: PI, color: 0x2a1a10, grad: 0 }, 3, 8, PI);                       // a shut eye, an upside-down smile
    m.sphere(0.05, { x: s * 0.098, y: hy + 0.01, z: hz - 0.03, sx: 0.5, sy: 1.25, sz: 0.85, rz: -s * 0.35, color: EAR, color2: mix(EAR, 0xffffff, 0.15), grad: 0.1 }, 8, 6);   // floppy ears
    m.sphere(0.014, { x: s * 0.05, y: hy + 0.075, z: hz + 0.03, sx: 1.4, sy: 0.5, color: 0x7a5a34, grad: 0 }, 5, 3);                       // the brow
  }
  // the squeaky rubber chicken on the floor, and the bone
  const cx = 0.47, cz = 0.12;
  m.sphere(0.07, { x: cx, y: 0.05, z: cz, sx: 1.3, sy: 0.85, sz: 0.9, ry: 0.5, color: 0xf6d62a, color2: 0xfff070, grad: 0.3 }, 9, 6);
  m.sphere(0.04, { x: cx + 0.085, y: 0.08, z: cz - 0.05, color: 0xf6d62a, color2: 0xfff070, grad: 0.1 }, 7, 5);
  m.cone(0.016, 0.035, 5, { x: cx + 0.125, y: 0.075, z: cz - 0.075, rz: -PI / 2, ry: 0.5, color: 0xf08a1a, grad: 0 });
  m.cone(0.012, 0.03, 4, { x: cx + 0.085, y: 0.12, z: cz - 0.05, color: 0xd82a2a, grad: 0 });
  m.sphere(0.006, { x: cx + 0.1, y: 0.095, z: cz - 0.02, color: 0x111111, grad: 0 }, 4, 3);
  for (const s of [-1, 1]) m.rod([cx - 0.07, 0.03, cz + s * 0.02], [cx - 0.12, 0.02, cz + s * 0.04], 0.007, { color: 0xf08a1a, seg: 4, grad: 0 });
  const bx = -0.5, bz = 0.22;
  m.cyl(0.014, 0.014, 0.17, 6, { x: bx, y: 0.016, z: bz, rz: PI / 2, ry: 0.6, color: 0xf2ead0, grad: 0 });
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) m.sphere(0.017, { x: bx + sx * 0.085 * Math.cos(0.6) + sz * 0.012, y: 0.016, z: bz - sx * 0.085 * Math.sin(0.6) + sz * 0.012 * 0, color: 0xf2ead0, grad: 0 }, 6, 4);
  const body = new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })); g.add(body);
  // the chest: his barrel, its own mesh so it can breathe
  const cm = new Mesher(); cm.sphere(0.12, { y: 0, z: 0, sx: 1.15, sy: 0.95, sz: 1.3, color: TAN, color2: TANH, grad: 0.3 }, 11, 7);
  cm.sphere(0.08, { y: -0.02, z: 0.1, sx: 1.05, sy: 0.8, sz: 1.2, color: CRM, color2: 0xfff4dc, grad: 0.1 }, 8, 6);
  const chest = new THREE.Mesh(cm.build(), lambert({ side: THREE.DoubleSide })); chest.position.set(0, dy + 0.012, -0.02); g.add(chest);
  // the Zs: three textured planes, rising and fading in turn, always facing +z (the room's open side)
  const zt = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.font = 'bold 52px Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#2a2a6a'; x.lineWidth = 7; x.strokeText('Z', w / 2, h / 2 + 3); x.fillStyle = '#ffffff'; x.fillText('Z', w / 2, h / 2 + 3); });
  const zs = [];
  for (let i = 0; i < 3; i++) { const mat = new THREE.MeshBasicMaterial({ map: zt, transparent: true, opacity: 0, depthWrite: false, fog: false }); const z = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); z.renderOrder = 4; g.add(z); zs.push({ z, mat, ph: i / 3 }); }
  let t = 0;
  g.userData.update = (dt) => {
    t += dt;
    const b = 0.5 + 0.5 * Math.sin(t * 2.3), br = 1 + 0.045 * b;
    chest.scale.set(1 + 0.02 * b, br, 1 + 0.02 * b);
    for (const s of zs) {
      s.ph = (s.ph + dt * 0.22) % 1; const k = s.ph, sc = 0.07 + k * 0.1;
      s.z.position.set(0.02 + k * 0.16 + Math.sin(k * 7) * 0.02, 0.38 + k * 0.5, 0.3); s.z.scale.set(sc, sc, 1); s.z.rotation.z = -0.25 + k * 0.5; s.mat.opacity = Math.min(1, k * 6) * (1 - k * k) * 0.95;
    }
  };
  g.userData.update(0);
  g.userData.proposal = { name: 'Dog asleep in his basket', wall: 'W', along: -2.2, why: 'the sofa wall has the sofa and the stove corner but nothing on the floor at its north end, and a sleeping dog is what every Balkan living room has in the evening' };
  return g;
}

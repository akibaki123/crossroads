// B / stove: a smederevac, the cream-enamelled cast-iron wood stove of every Serbian flat, made fat and friendly: stubby ball feet, a firebox door with a
// little mica window that glows, an oven door with a thermometer, a black cooking plate with two rings and a lid, a nickel rail with a checked dishcloth,
// a coal bucket with a poker, a blue speckled kettle on the plate with steam coming out, and a stovepipe that rises, bends and goes back (-z) into the wall
// behind it, ending in a nickel rosette. Origin: footprint centre on the floor, faces +z. 0.65 x 0.9 x 2.4. The pipe's end is at z = -0.45.
// Motion (userData.update): the steam puffs rise, swell and fade, the fire window flickers, a soft glow breathes on the floor in front of it.
// The glow is emissive colour (unlit meshes), never a light.
import { PI, TAU, PAL, mix } from './util.js';

export function buildStove(THREE, kit) {
  const { Mesher, lambert, canvasTex } = kit;
  const g = new THREE.Group(); g.name = 'stove';
  const m = new Mesher();
  const CR = 0xf0e6c8, CRH = 0xfffaea, GRN = 0x2f7a4a, GRNH = 0x4aa066, BLK = 0x222226, BLKH = 0x3c3c44, NI = 0xc8ccd0, NIH = 0xf4f6f8;
  const BW = 0.56, BD = 0.56, Y0 = 0.17, BH = 0.62, ZC = 0.0;               // the body's width, depth, bottom, height; centre z
  const TOP = Y0 + BH, ZF = ZC + BD / 2, ZB = ZC - BD / 2;
  // feet: fat balls with a little claw
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.sphere(0.05, { x: sx * 0.23, y: 0.06, z: ZC + sz * 0.22, sy: 1.1, color: BLK, color2: BLKH, grad: 0.1 }, 8, 6); m.cyl(0.04, 0.05, 0.06, 8, { x: sx * 0.23, y: Y0 - 0.02, z: ZC + sz * 0.22, color: BLK, grad: 0 }); }
  // the body: cream enamel, a green band at the base and under the plate, a skirt box for the ash pan
  m.box(BW, BH, BD, { x: 0, y: Y0 + BH / 2, z: ZC, color: CR, color2: CRH, grad: 0.22 });
  m.box(BW + 0.01, 0.07, BD + 0.01, { x: 0, y: Y0 + 0.035, z: ZC, color: GRN, color2: GRNH, grad: 0.2 });
  m.box(BW + 0.01, 0.045, BD + 0.01, { x: 0, y: TOP - 0.0225, z: ZC, color: GRN, color2: GRNH, grad: 0.2 });
  // the cooking plate: black cast iron, overhanging, two rings and a lid with a lifter
  m.box(BW + 0.05, 0.03, BD + 0.05, { x: 0, y: TOP + 0.015, z: ZC, color: BLK, color2: BLKH, grad: 0.15 });
  m.torus(0.11, 0.008, { x: -0.1, y: TOP + 0.031, z: ZC + 0.02, rx: PI / 2, color: 0x6a6a72, grad: 0 }, 4, 14);
  m.torus(0.075, 0.008, { x: -0.1, y: TOP + 0.031, z: ZC + 0.02, rx: PI / 2, color: 0x6a6a72, grad: 0 }, 4, 12);
  m.cyl(0.095, 0.095, 0.012, 14, { x: 0.12, y: TOP + 0.036, z: ZC + 0.08, color: 0x34343a, color2: 0x4a4a52, grad: 0 });
  m.cyl(0.015, 0.015, 0.03, 6, { x: 0.12, y: TOP + 0.057, z: ZC + 0.08, color: NI, grad: 0 });
  // ---- front: firebox door (left), oven door (right), ash door (below the firebox)
  const fz = ZF + 0.012;
  const doorY = Y0 + 0.07 + 0.2, doorH = 0.3;
  m.box(0.25, doorH, 0.024, { x: -0.14, y: doorY + 0.08, z: ZF + 0.003, color: GRN, color2: GRNH, grad: 0.2 });                       // firebox door (green enamel)
  m.box(0.25, 0.1, 0.024, { x: -0.14, y: Y0 + 0.07 + 0.05 + 0.0, z: ZF + 0.003, color: GRN, color2: GRNH, grad: 0.1 });                // ash door
  m.box(0.19, 0.005, 0.01, { x: -0.14, y: Y0 + 0.1, z: ZF + 0.015, color: BLK, grad: 0 }); m.box(0.19, 0.005, 0.01, { x: -0.14, y: Y0 + 0.12, z: ZF + 0.015, color: BLK, grad: 0 });  // ash vents
  m.box(0.25, doorH + 0.08, 0.024, { x: 0.14, y: doorY + 0.04, z: ZF + 0.003, color: CR, color2: CRH, grad: 0.1 });                    // oven door
  m.box(0.21, doorH + 0.04, 0.012, { x: 0.14, y: doorY + 0.04, z: ZF + 0.014, color: 0xe4d8b4, color2: 0xf6edd0, grad: 0.1 });
  // handles: nickel bars on bold little posts; the oven's thermometer (a disc) and the firebox's damper wheel
  m.box(0.015, 0.11, 0.015, { x: -0.03, y: doorY + 0.08, z: ZF + 0.03, color: NI, color2: NIH, grad: 0 }); m.box(0.02, 0.02, 0.022, { x: -0.03, y: doorY + 0.03, z: ZF + 0.02, color: NI, grad: 0 }); m.box(0.02, 0.02, 0.022, { x: -0.03, y: doorY + 0.13, z: ZF + 0.02, color: NI, grad: 0 });
  m.box(0.015, 0.13, 0.015, { x: 0.02 + 0.0, y: doorY + 0.04, z: ZF + 0.034, color: NI, color2: NIH, grad: 0 }); m.box(0.02, 0.02, 0.026, { x: 0.02, y: doorY - 0.02, z: ZF + 0.024, color: NI, grad: 0 }); m.box(0.02, 0.02, 0.026, { x: 0.02, y: doorY + 0.1, z: ZF + 0.024, color: NI, grad: 0 });
  m.cyl(0.04, 0.04, 0.012, 14, { x: 0.18, y: doorY + 0.15, z: ZF + 0.022, rx: PI / 2, color: NI, color2: NIH, grad: 0 });                 // the thermometer
  m.box(0.003, 0.032, 0.004, { x: 0.18, y: doorY + 0.15, z: ZF + 0.03, rz: -0.9, color: 0xc02020, grad: 0 });
  m.cyl(0.025, 0.025, 0.014, 10, { x: -0.14, y: Y0 + 0.125, z: ZF + 0.022, rx: PI / 2, color: NI, grad: 0 });                          // the ash pan knob
  // rivets in two lines down the green door and little nickel hinges
  for (let i = 0; i < 4; i++) m.sphere(0.008, { x: -0.255, y: doorY - 0.03 + i * 0.075, z: ZF + 0.017, color: NI, grad: 0 }, 5, 3);
  // the nickel rail along the front for the towel, on two posts, and a little nameplate (made up: no brand, a made-up word)
  const ry = TOP - 0.05, rz = ZF + 0.07;
  m.cyl(0.009, 0.009, BW + 0.06, 6, { x: 0, y: ry, z: rz, rz: PI / 2, color: NI, color2: NIH, grad: 0 });
  for (const sx of [-1, 1]) { m.sphere(0.017, { x: sx * (BW / 2 + 0.03), y: ry, z: rz, color: NI, color2: NIH, grad: 0 }, 6, 4); m.rod([sx * (BW / 2 + 0.02), ry, rz], [sx * (BW / 2 + 0.02), ry, ZF], 0.007, { color: NI, seg: 5, grad: 0 }); }
  m.box(0.12, 0.028, 0.006, { x: 0, y: TOP - 0.025, z: ZF + 0.006, color: NI, color2: NIH, grad: 0 });
  // ---- the pipe: out of the plate at the back, up, a joint, then back into the wall; collars, a damper handle, a few rivets; and soot
  const px = 0.1, pz = ZB + 0.12, PT = TOP + 0.03, PH = 2.04, pr = 0.07;
  const pipe = (a, b) => m.rod(a, b, pr, { color: BLK, color2: BLKH, grad: 0.15, seg: 10 });
  m.cyl(pr + 0.018, pr + 0.025, 0.04, 10, { x: px, y: PT + 0.02, z: pz, color: BLKH, grad: 0 });                                       // the collar on the plate
  pipe([px, PT, pz], [px, PH, pz]);
  for (const y of [0.78, 1.22, 1.62]) m.cyl(pr + 0.01, pr + 0.01, 0.03, 10, { x: px, y, z: pz, color: 0x58585f, grad: 0 });
  m.sphere(pr + 0.012, { x: px, y: PH, z: pz, color: BLK, color2: BLKH, grad: 0.1 }, 10, 7);                                           // the bend
  pipe([px, PH, pz], [px, PH, -0.43]);
  for (const z of [pz - 0.1, pz - 0.2]) m.cyl(pr + 0.01, pr + 0.01, 0.03, 10, { x: px, y: PH, z, rx: PI / 2, color: 0x58585f, grad: 0 });
  m.cyl(0.12, 0.12, 0.018, 16, { x: px, y: PH, z: -0.441, rx: PI / 2, color: NI, color2: NIH, grad: 0.1 });                            // the rosette at the wall
  m.cyl(0.075, 0.075, 0.03, 12, { x: px, y: PH, z: -0.432, rx: PI / 2, color: 0x58585f, grad: 0 });
  m.rod([px, 1.2, pz + pr], [px + 0.1, 1.2, pz + pr + 0.04], 0.006, { color: NI, seg: 4, grad: 0 }); m.sphere(0.014, { x: px + 0.1, y: 1.2, z: pz + pr + 0.04, color: 0x8a2a1a, grad: 0 }, 5, 4);   // the damper handle
  m.cyl(pr + 0.004, pr + 0.004, 0.2, 10, { x: px, y: 1.04, z: pz, color: 0x1a1a1c, grad: 0 });                                          // a sooty patch
  // ---- the kettle on the left ring: a blue speckled enamel kettle with a fat belly, a cap and a bent spout
  const kx = -0.1, kz = ZC + 0.02, ky = TOP + 0.03;
  m.cyl(0.12, 0.13, 0.015, 12, { x: kx, y: ky + 0.0075, z: kz, color: 0x2a5aa8, grad: 0 });
  m.sphere(0.125, { x: kx, y: ky + 0.115, z: kz, sy: 0.88, color: 0x2a62b8, color2: 0x5a98e0, grad: 0.35 }, 12, 8);
  m.cyl(0.075, 0.095, 0.03, 12, { x: kx, y: ky + 0.215, z: kz, color: 0xf2f2f0, grad: 0 });
  m.sphere(0.05, { x: kx, y: ky + 0.235, z: kz, sy: 0.5, color: 0x2a62b8, color2: 0x5a98e0, grad: 0 }, 8, 5); m.sphere(0.016, { x: kx, y: ky + 0.262, z: kz, color: 0xf2f2f0, grad: 0 }, 6, 4);
  m.torus(0.1, 0.012, { x: kx, y: ky + 0.2, z: kz, ry: PI / 2, rz: 0, color: 0x1a1a1e, grad: 0 }, 5, 12, PI);                                     // the handle, over the top, to the side
  const sa = 0.6, sdx = Math.sin(sa), sdz = Math.cos(sa);
  m.rod([kx + sdx * 0.1, ky + 0.07, kz + sdz * 0.1], [kx + sdx * 0.19, ky + 0.19, kz + sdz * 0.19], 0.022, { color: 0x2a62b8, color2: 0x5a98e0, seg: 7, grad: 0 });
  m.cone(0.03, 0.04, 7, { x: kx + sdx * 0.2, y: ky + 0.2, z: kz + sdz * 0.2, rx: -0.5, color: 0x2a62b8, grad: 0 });
  for (const [a, b] of [[0.7, 0.12], [-0.9, 0.16], [2.2, 0.14], [3.4, 0.17], [4.4, 0.1]]) m.sphere(0.008, { x: kx + Math.cos(a) * 0.11, y: ky + 0.08 + b, z: kz + Math.sin(a) * 0.11, color: 0xf6f6f2, grad: 0 }, 4, 3);   // the speckles
  // ---- the coal bucket and the poker, at the front right
  m.cyl(0.085, 0.07, 0.17, 10, { x: 0.22, y: 0.085, z: ZF + 0.06, color: 0x6a6a72, color2: 0x8a8a92, grad: 0.3 });
  m.sphere(0.075, { x: 0.22, y: 0.17, z: ZF + 0.06, sy: 0.45, color: 0x1a1a1c, grad: 0 }, 8, 4);
  m.torus(0.08, 0.006, { x: 0.22, y: 0.2, z: ZF + 0.06, ry: PI / 2, color: 0x2a2a2e, grad: 0 }, 4, 10, PI);
  m.rod([0.19, 0.09, ZF + 0.07], [0.12, 0.5, ZF + 0.02], 0.007, { color: 0x2a2a2e, seg: 5, grad: 0 });
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));

  // ---- the dishcloth on the rail (a checked cloth, hanging both sides of the bar)
  const ct = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#f4efe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8283a'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2 === 0) x.fillRect(i * 16, j * 16, 16, 16); x.fillStyle = 'rgba(255,255,255,0.0)'; }, { nearest: true });
  const cm = new Mesher();
  cm.plane(0.17, 0.2, { x: 0.12, y: ry - 0.1 + 0.005, z: rz + 0.013, color: 0xffffff, grad: 0 });
  cm.plane(0.17, 0.17, { x: 0.12, y: ry - 0.085, z: rz - 0.012, ry: PI, color: 0xffffff, grad: 0 });
  const cloth = new THREE.Mesh(cm.build(), lambert({ map: ct, side: THREE.DoubleSide })); cloth.name = 'dishcloth'; g.add(cloth);

  // ---- the fire: a window in the firebox door (a dark frame, glowing mica with a bright flame shape), and a soft glow spilled on the floor
  const wy = doorY + 0.08, wx = -0.14;
  const fm = new Mesher();
  fm.box(0.15, 0.12, 0.004, { x: wx, y: wy, z: ZF + 0.017, color: 0x14100c, grad: 0 });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.095), new THREE.MeshBasicMaterial({ color: 0xff7a1a, fog: false })); fire.position.set(wx, wy, ZF + 0.02);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 6), new THREE.MeshBasicMaterial({ color: 0xffd860, fog: false })); flame.position.set(wx, wy - 0.01, ZF + 0.021); flame.scale.z = 0.05;
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 5), new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false })); flame2.position.set(wx + 0.03, wy - 0.02, ZF + 0.0215); flame2.scale.z = 0.05;
  const frame = new THREE.Mesh(fm.build(), lambert({ side: THREE.DoubleSide })); g.add(frame); g.add(fire); g.add(flame); g.add(flame2);
  const gt = canvasTex(64, 64, (x, w, h) => { const r = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,150,40,0.85)'); r.addColorStop(0.5, 'rgba(255,110,20,0.3)'); r.addColorStop(1, 'rgba(255,90,0,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
  const glowMat = new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, fog: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), glowMat); glow.rotation.x = -PI / 2; glow.position.set(-0.08, 0.004, ZF + 0.04); g.add(glow);
  // ---- steam: six soft puffs from the kettle's spout
  const sp = [kx + sdx * 0.2, ky + 0.22, kz + sdz * 0.2];
  const puffs = [];
  const sgeo = new THREE.SphereGeometry(0.03, 7, 5);
  for (let i = 0; i < 7; i++) { const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }); const p = new THREE.Mesh(sgeo, mat); p.renderOrder = 3; g.add(p); puffs.push({ p, mat, ph: i / 7 }); }
  let t = 0;
  g.userData.update = (dt) => {
    t += dt;
    for (const s of puffs) {
      s.ph = (s.ph + dt * 0.45) % 1; const k = s.ph;
      s.p.position.set(sp[0] + Math.sin(k * 6 + s.ph * 13) * 0.025 * k + k * 0.05, sp[1] + k * 0.5, sp[2] + k * 0.08);
      const sc = 0.55 + k * 2.6; s.p.scale.set(sc, sc * 0.9, sc); s.mat.opacity = 0.36 * Math.sin(k * PI) * (1 - k * 0.4);
    }
    const f = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 5.3 + 1) + 0.08 * Math.sin(t * 27);
    fire.material.color.setRGB(1, 0.42 + 0.14 * f, 0.08); flame.scale.y = 0.8 + 0.5 * f; flame.position.y = wy - 0.01 + 0.012 * f; flame2.scale.y = 0.7 + 0.6 * Math.sin(t * 13 + 2) * 0.5 + 0.3;
    glowMat.opacity = 0.35 + 0.2 * f;
  };
  g.userData.update(0);
  return g;
}

// ROOM VERSION A, slot `stove`: a wood stove of the "smederevac" kind (cast iron and enamel, no brand): cream enamel body on four cast feet, a black cast
// top with two ring lids, a firebox door with a little mica window where the fire glows and flickers, an ash drawer, a nickel towel rail with a checked
// tea towel, a blue enamel kettle steaming on the plate, a poker and shovel on the side hooks, and a black stovepipe that rises from the back of the
// top, turns at the height of 1.97 m and runs back (-z) to a rosette whose back is the piece's back (z = -0.5): the foundation stands it so that touches the wall.
// 0.62 wide x 0.8 deep (pipe included) x 2.03 high. Origin: the footprint centre on the floor, front +z.
// update(dt): the fire's glow flickers, the steam rises from the kettle's spout.
import { rng, marker, TAU, PI } from './util.js';

function fireTex(kit) {
  return kit.canvasTex(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h * 0.9, 4, w / 2, h * 0.75, w * 0.75); g.addColorStop(0, '#fff2a0'); g.addColorStop(0.3, '#ffb030'); g.addColorStop(0.7, '#e0501a'); g.addColorStop(1, '#6a1a08');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const R = rng(7);
    for (let i = 0; i < 6; i++) { const cx = 20 + i * 18 + R() * 6, top = 20 + R() * 40; x.fillStyle = i % 2 ? 'rgba(255,240,150,0.85)' : 'rgba(255,170,50,0.8)'; x.beginPath(); x.moveTo(cx - 10, h); x.quadraticCurveTo(cx - 6, top + 40, cx + (R() - 0.5) * 10, top); x.quadraticCurveTo(cx + 6, top + 40, cx + 10, h); x.fill(); }
    x.fillStyle = '#3a1608'; x.beginPath(); x.ellipse(w * 0.3, h * 0.96, 26, 10, 0.1, 0, TAU); x.fill(); x.beginPath(); x.ellipse(w * 0.72, h * 0.97, 24, 9, -0.1, 0, TAU); x.fill();   // logs
  });
}

export function buildStove(THREE, kit) {
  const g = new THREE.Group(); g.name = 'stove';
  const m = new kit.Mesher();
  const CREAM = 0xe4d6b4, CREAM2 = 0xf0e4c6, BROWN = 0x6a3a1e, BROWN2 = 0x84502c, BLACK = 0x1c1a19, BLACK2 = 0x302d2a, NICK = 0xcfcfc8, NICK2 = 0xe8e8e2;
  const W = 0.56, D = 0.5, Y0 = 0.12, Y1 = 0.82, ZF = D / 2;

  // ---- feet and the base
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    m.cyl(0.03, 0.022, Y0, 8, { x: sx * 0.24, y: Y0 / 2, z: sz * 0.2, color: BLACK, color2: BLACK2, grad: 0.1 });
    m.sphere(0.03, { x: sx * 0.24, y: Y0, z: sz * 0.2, sy: 0.6, color: BLACK2, grad: 0 }, 6, 4);
  }
  m.box(W + 0.02, 0.05, D + 0.02, { y: Y0 + 0.025, color: BROWN, color2: BROWN2, grad: 0.15 });
  // ---- the body: cream enamel with a brown frame and a darker panel border
  m.box(W, Y1 - Y0 - 0.1, D, { y: (Y0 + 0.05 + Y1 - 0.05) / 2, color: CREAM, color2: CREAM2, grad: 0.2 });
  m.box(W + 0.02, 0.06, D + 0.02, { y: Y1 - 0.03, color: BROWN, color2: BROWN2, grad: 0.1 });                                 // the upper band
  for (const sx of [-1, 1]) m.box(0.03, Y1 - Y0 - 0.1, 0.02, { x: sx * (W / 2 - 0.015), y: (Y0 + Y1) / 2, z: ZF + 0.003, color: BROWN, color2: BROWN2, grad: 0.1 });   // the front's brown stiles
  // ---- the front: the firebox door (upper), the ash drawer (lower)
  const doorY = 0.56, doorH = 0.3, doorW = 0.4;
  m.box(doorW, doorH, 0.02, { y: doorY, z: ZF + 0.01, color: BROWN, color2: BROWN2, grad: 0.1 });
  m.box(doorW - 0.04, doorH - 0.04, 0.008, { y: doorY, z: ZF + 0.02, color: 0x7a4624, color2: 0x8e5a34, grad: 0.1 });
  // the little window: a nickel frame with bars, the glow behind (its own mesh)
  const wy = doorY + 0.0, ww = 0.17, wh = 0.12;
  m.box(ww + 0.03, 0.016, 0.014, { y: wy + wh / 2 + 0.008, z: ZF + 0.026, color: NICK, color2: NICK2, grad: 0 });
  m.box(ww + 0.03, 0.016, 0.014, { y: wy - wh / 2 - 0.008, z: ZF + 0.026, color: NICK, grad: 0 });
  for (const s of [-1, 1]) m.box(0.016, wh + 0.032, 0.014, { x: s * (ww / 2 + 0.008), y: wy, z: ZF + 0.026, color: NICK, color2: NICK2, grad: 0 });
  for (const s of [-1, 0, 1]) m.box(0.006, wh, 0.01, { x: s * 0.04, y: wy, z: ZF + 0.025, color: 0x2a2826, grad: 0 });             // the grille bars across the glow
  m.box(doorW + 0.02, 0.012, 0.024, { y: doorY + doorH / 2 + 0.002, z: ZF + 0.012, color: BLACK2, grad: 0 });
  m.box(0.03, 0.014, 0.012, { x: doorW / 2 - 0.035, y: doorY - 0.1, z: ZF + 0.026, color: NICK, grad: 0 });
  // the latch handle: a nickel lever on the right, a hinge on the left
  m.cyl(0.012, 0.012, 0.014, 8, { x: doorW / 2 - 0.03, y: doorY + 0.0, z: ZF + 0.028, rx: PI / 2, color: NICK, grad: 0 });
  m.rod([doorW / 2 - 0.03, doorY, ZF + 0.04], [doorW / 2 - 0.03, doorY - 0.075, ZF + 0.05], 0.007, { color: NICK, seg: 5, grad: 0 });
  m.sphere(0.012, { x: doorW / 2 - 0.03, y: doorY - 0.082, z: ZF + 0.052, color: BLACK2, grad: 0 }, 6, 4);
  for (const hy of [doorY + 0.09, doorY - 0.09]) m.cyl(0.008, 0.008, 0.045, 6, { x: -doorW / 2 - 0.002, y: hy, z: ZF + 0.024, color: BLACK, grad: 0 });
  // the ash drawer
  m.box(0.34, 0.1, 0.018, { y: 0.27, z: ZF + 0.009, color: BROWN, color2: BROWN2, grad: 0.1 });
  m.box(0.3, 0.008, 0.012, { y: 0.27, z: ZF + 0.02, color: BLACK, grad: 0 });
  m.cyl(0.014, 0.014, 0.014, 8, { y: 0.255, z: ZF + 0.026, rx: PI / 2, color: NICK, grad: 0 });
  // a thermometer dial on the cream face to the right of the door's top? (no room): a little nickel plate with a made-up badge on the left stile
  m.box(0.06, 0.016, 0.004, { x: 0.0, y: 0.7, z: ZF + 0.012, color: 0xc8a040, grad: 0 });
  // ---- the top: a black cast plate, a lip, two rings with lids, a damper knob on the pipe
  m.box(W + 0.04, 0.03, D + 0.04, { y: Y1 + 0.015, color: BLACK, color2: BLACK2, grad: 0.1 });
  m.box(W + 0.05, 0.014, 0.014, { y: Y1 + 0.037, z: ZF + 0.026, color: BLACK2, grad: 0 });
  for (const [rx_, rz_] of [[-0.08, 0.02], [0.14, 0.02]]) {
    m.cyl(0.1, 0.1, 0.008, 16, { x: rx_, y: Y1 + 0.034, z: rz_, color: BLACK2, grad: 0 });
    m.cyl(0.06, 0.06, 0.012, 14, { x: rx_, y: Y1 + 0.04, z: rz_, color: BLACK, color2: 0x3a3632, grad: 0 });
    m.cyl(0.012, 0.012, 0.008, 6, { x: rx_, y: Y1 + 0.05, z: rz_, color: 0x55504a, grad: 0 });
  }
  // ---- the towel rail on the front: two posts, a nickel bar, a checked tea towel
  const ry = 0.7;
  for (const s of [-1, 1]) m.rod([s * (W / 2 + 0.01), ry, ZF - 0.02], [s * (W / 2 + 0.01), ry, ZF + 0.07], 0.007, { color: NICK, seg: 5, grad: 0 });
  m.rod([-W / 2 - 0.01, ry, ZF + 0.07], [W / 2 + 0.01, ry, ZF + 0.07], 0.008, { color: NICK, color2: NICK2, seg: 6, grad: 0 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.box(0.032, 0.036, 0.006, { x: 0.18 + 0.032 * (i - 2.5) * 0.9, y: ry - 0.025 - j * 0.036 + 0.0, z: ZF + 0.082, color: (i + j) % 2 ? 0xd8322a : 0xf4ede0, grad: 0.05 });
  // ---- the poker and the shovel on side hooks (the right side)
  m.rod([W / 2 + 0.012, 0.78, 0.1], [W / 2 + 0.03, 0.78, 0.1], 0.006, { color: BLACK, seg: 4, grad: 0 });
  m.rod([W / 2 + 0.012, 0.78, -0.1], [W / 2 + 0.03, 0.78, -0.1], 0.006, { color: BLACK, seg: 4, grad: 0 });
  m.rod([W / 2 + 0.03, 0.8, 0.1], [W / 2 + 0.03, 0.3, 0.1], 0.008, { color: BLACK2, seg: 5, grad: 0 });
  m.box(0.07, 0.1, 0.006, { x: W / 2 + 0.03, y: 0.3, z: -0.1, color: BLACK2, grad: 0 }); m.rod([W / 2 + 0.03, 0.8, -0.1], [W / 2 + 0.03, 0.34, -0.1], 0.008, { color: BLACK, seg: 5, grad: 0 });
  // ---- the kettle on the left ring: blue enamel with a white rim and lid, a spout, a bent handle over the top
  const kx = -0.08, kz = 0.02, ky = Y1 + 0.046;
  m.cyl(0.074, 0.09, 0.15, 12, { x: kx, y: ky + 0.075, z: kz, color: 0x2f5a9a, color2: 0x4a78bc, grad: 0.15 });
  m.cyl(0.076, 0.076, 0.012, 12, { x: kx, y: ky + 0.15, z: kz, color: 0xf2f0ea, grad: 0 });
  m.sphere(0.07, { x: kx, y: ky + 0.152, z: kz, sy: 0.45, color: 0x2f5a9a, color2: 0x5a88cc, grad: 0.1 }, 10, 5);
  m.sphere(0.014, { x: kx, y: ky + 0.186, z: kz, color: BLACK2, grad: 0 }, 6, 4);
  m.cyl(0.092, 0.092, 0.01, 12, { x: kx, y: ky + 0.005, z: kz, color: 0xf2f0ea, grad: 0 });                          // the white foot band
  const spoutTip = [kx - 0.14, ky + 0.19, kz + 0.04];
  m.rod([kx - 0.07, ky + 0.06, kz + 0.01], spoutTip, 0.017, { color: 0x2f5a9a, color2: 0x4a78bc, seg: 7, grad: 0 });
  m.sphere(0.02, { x: spoutTip[0], y: spoutTip[1], z: spoutTip[2], color: 0x23497e, grad: 0 }, 7, 4);
  m.torus(0.075, 0.008, { x: kx, y: ky + 0.15, z: kz, color: BLACK2, grad: 0 }, 4, 12, PI);
  for (let i = 0; i < 7; i++) m.sphere(0.006, { x: kx + Math.sin(i * 2.4) * 0.06, y: ky + 0.04 + (i % 4) * 0.027, z: kz + 0.075 - Math.abs(Math.sin(i * 2.4)) * 0.03, color: 0xf4f2ec, grad: 0 }, 4, 3);   // white speckles
  // ---- the pipe: up from the top plate's back, a joint, then back to the wall. Black pipes with brown joint bands and a damper knob.
  const PZ = -0.12, PR = 0.052, PT = 1.97;
  m.cyl(PR + 0.012, PR + 0.012, 0.03, 12, { z: PZ, y: Y1 + 0.045, color: BLACK2, grad: 0 });                          // the collar on the plate
  m.cyl(PR, PR, PT - Y1 - 0.045, 12, { z: PZ, y: (PT + Y1 + 0.045) / 2, color: BLACK, color2: 0x2a2826, grad: 0.1 });
  for (const hy of [1.22, 1.62]) m.cyl(PR + 0.008, PR + 0.008, 0.03, 12, { z: PZ, y: hy, color: 0x241f1c, color2: 0x3a332e, grad: 0 });
  m.rod([PR, 1.05, PZ], [PR + 0.05, 1.05, PZ], 0.006, { color: NICK, seg: 4, grad: 0 }); m.sphere(0.013, { x: PR + 0.055, y: 1.05, z: PZ, color: BLACK2, grad: 0 }, 6, 4);    // the damper handle
  m.sphere(PR + 0.004, { y: PT, z: PZ, color: BLACK, color2: 0x2a2826, grad: 0.1 }, 12, 8);                                // the elbow
  m.cyl(PR, PR, 0.5 + PZ + 0.0, 12, { y: PT, z: (-0.5 + PZ) / 2, rx: PI / 2, color: BLACK, color2: 0x2a2826, grad: 0.1 });   // the run back, to z = -0.5 (length 0.38 + overlap)
  m.cyl(PR + 0.008, PR + 0.008, 0.03, 12, { y: PT, z: -0.3, rx: PI / 2, color: 0x241f1c, color2: 0x3a332e, grad: 0 });
  m.cyl(0.09, 0.09, 0.012, 16, { y: PT, z: -0.494, rx: PI / 2, color: 0x2a2220, color2: 0x3a302c, grad: 0 });          // the rosette on the wall
  m.cyl(0.07, 0.07, 0.006, 16, { y: PT, z: -0.5, rx: PI / 2, color: BLACK2, grad: 0 });
  // the soot streaks above the elbow (a darker vertical band on the wall side) are left to the wall

  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'stove' }));

  // ---- the fire seen through the little window (an unlit glow), and the draught slit under the door
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: fireTex(kit) })); fire.position.set(0, wy, ZF + 0.0252); fire.name = 'fire'; g.add(fire);
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.008), new THREE.MeshBasicMaterial({ color: 0xff7a22 })); slit.position.set(0, 0.395, ZF + 0.0215); slit.name = 'draught'; g.add(slit);
  // ---- the steam: five soft puffs rising from the spout
  const steam = new THREE.Group(); steam.name = 'steam'; g.add(steam);
  const sg = new THREE.SphereGeometry(1, 8, 6), puffs = [];
  for (let i = 0; i < 6; i++) { const mt = new THREE.MeshBasicMaterial({ color: 0xf2f4f6, transparent: true, opacity: 0, depthWrite: false, fog: true }); const p = new THREE.Mesh(sg, mt); steam.add(p); puffs.push({ p, mt, ph: i / 6 }); }
  let t = 0;
  g.userData.update = (dt) => {
    t += dt;
    const k = 0.82 + 0.18 * Math.sin(t * 9.3) * Math.sin(t * 5.1 + 1) + 0.06 * Math.sin(t * 23);
    fire.material.color.setRGB(Math.min(1, 0.9 * k + 0.1), 0.78 * k + 0.05, 0.62 * k + 0.05);
    slit.material.color.setRGB(1, 0.42 * k + 0.1, 0.14 * k);
    for (const q of puffs) {
      const u = (t * 0.32 + q.ph) % 1;
      q.p.position.set(spoutTip[0] - 0.01 - u * 0.03 + Math.sin(t * 1.6 + q.ph * 9) * 0.01 * u, spoutTip[1] + 0.02 + u * 0.4, spoutTip[2] + Math.cos(t + q.ph * 7) * 0.015);
      const r = 0.016 + u * 0.03; q.p.scale.set(r, r * 0.9, r);
      q.mt.opacity = 0.5 * Math.sin(Math.min(1, u * 1.15) * PI) * (1 - u * 0.5);
    }
  };
  g.userData.update(0);
  return g;
}

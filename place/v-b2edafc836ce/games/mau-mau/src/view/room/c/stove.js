// C / stove (walls round): a cast-iron-and-enamel wood stove of the smederevac kind (no brand), 0.65 x 0.9 x 2.4 with its pipe, origin the
// footprint centre on the floor, faces +z. The pipe runs up from the back of the top plate, turns at 2.2 m and runs back (-z) to a wall rosette at
// z = -0.45; the foundation stands the stove so that rosette touches the west wall. Cream enamel box on cast legs, black cast top with two
// ring-lid hobs, a black fire door with a mica window that glows and flickers, an ash door with slits, nickel trim and a towel rail with a
// checked towel on it, a zinc sheet under it, kindling leaning on one side, a poker and tongs on the other, a blue enamel kettle on the
// hob steaming from its spout. `update(dt)`: steam, flicker. The glow is emissive colour only.
import { PI, ext, shade, tex } from './util.js';
import { taperRod, bentRod } from './wall-util.js';

const CREAM = 0xe4d8b8, CREAM_D = 0xc9bc98, IRON = 0x25252a, IRON_L = 0x3a3a42, NICKEL = 0xc6cace, PIPE = 0x2d2d33, BLUE = 0x3b6fb0;

function fireTex(x, w, h) {
  const g = x.createRadialGradient(w / 2, h * 0.9, 2, w / 2, h * 0.75, h * 0.85); g.addColorStop(0, '#fff2a8'); g.addColorStop(0.25, '#ffb43a'); g.addColorStop(0.6, '#e2551a'); g.addColorStop(1, '#6a1608');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  let s = 3; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 7; i++) { const cx = rn() * w, bw = 8 + rn() * 10; const lg = x.createLinearGradient(0, h, 0, h * 0.2); lg.addColorStop(0, 'rgba(255,230,120,0.95)'); lg.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = lg; x.beginPath(); x.moveTo(cx - bw, h); x.quadraticCurveTo(cx - bw * 0.3, h * 0.5, cx + (rn() - 0.5) * 12, h * (0.12 + rn() * 0.3)); x.quadraticCurveTo(cx + bw * 0.4, h * 0.55, cx + bw, h); x.closePath(); x.fill(); }
  x.fillStyle = '#3a1208'; x.fillRect(0, h * 0.9, w, h * 0.1); for (let i = 0; i < 4; i++) { x.fillStyle = '#ff9a3a'; x.fillRect(rn() * w, h * 0.88, 6 + rn() * 8, 4); }   // embers on the grate
}
function towelTex(x, w, h) {
  x.fillStyle = '#f2ead4'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(190,40,34,0.85)';
  for (let i = 0; i < 6; i++) x.fillRect(i * (w / 6), 0, w / 12, h); for (let j = 0; j < 8; j++) x.fillRect(0, j * (h / 8), w, h / 16);
  x.fillStyle = 'rgba(120,20,16,0.3)'; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) x.fillRect(i * (w / 6), j * (h / 8), w / 12, h / 16);
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'stove_c';
  const m = new kit.Mesher();
  const W = 0.23, D = 0.27, Y0 = 0.14, Y1 = 0.78, FZ = D;                // the box: x +-0.23, z +-0.27
  // the zinc sheet on the floor and the legs
  ext(m, -0.325, 0, -0.3, 0.325, 0.004, 0.45, { color: 0x8c9096, color2: 0xa6aab0, grad: 0.1 });
  ext(m, -0.325, 0.0, 0.43, 0.325, 0.006, 0.45, { color: 0x6a6e74, grad: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    m.box(0.05, Y0, 0.05, { x: sx * (W - 0.03), y: Y0 / 2 + 0.004, z: sz * (D - 0.025), color: IRON, grad: 0.1 });
    m.box(0.075, 0.016, 0.075, { x: sx * (W - 0.03), y: 0.012, z: sz * (D - 0.025), color: IRON_L, grad: 0 });
  }
  // the enamel box: cream, with a black cast base rail and top rail
  ext(m, -W, Y0, -D, W, Y1, D, { color: CREAM, color2: shade(CREAM, 1.06), grad: 0.18 });
  ext(m, -W - 0.004, Y0, -D - 0.004, W + 0.004, Y0 + 0.03, D + 0.004, { color: IRON, grad: 0 });
  ext(m, -W - 0.004, Y1 - 0.025, -D - 0.004, W + 0.004, Y1, D + 0.004, { color: IRON, grad: 0 });
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) ext(m, sx * W, Y0 + 0.1 + i * 0.12, -0.2, sx * (W + 0.003), Y0 + 0.108 + i * 0.12, 0.2, { color: CREAM_D, grad: 0 });   // pressed ribs on the sides
  // the top: a cast plate with two ring-lid hobs, a collar at the back for the pipe, a nickel edge
  ext(m, -W - 0.015, Y1, -D - 0.015, W + 0.015, Y1 + 0.03, D + 0.02, { color: IRON, color2: IRON_L, grad: 0.1 });
  ext(m, -W - 0.017, Y1 + 0.028, -D - 0.017, W + 0.017, Y1 + 0.034, -D - 0.011, { color: NICKEL, grad: 0 }); ext(m, -W - 0.017, Y1 + 0.028, D + 0.014, W + 0.017, Y1 + 0.034, D + 0.02, { color: NICKEL, grad: 0 });
  ext(m, -W - 0.017, Y1 + 0.028, -D - 0.017, -W - 0.011, Y1 + 0.034, D + 0.02, { color: NICKEL, grad: 0 }); ext(m, W + 0.011, Y1 + 0.028, -D - 0.017, W + 0.017, Y1 + 0.034, D + 0.02, { color: NICKEL, grad: 0 });
  const TY = Y1 + 0.03;
  for (const hx of [-0.09, 0.1]) {
    m.cyl(0.085, 0.085, 0.004, 18, { x: hx, y: TY + 0.002, z: 0.08, color: 0x111114, grad: 0 });
    m.cyl(0.073, 0.073, 0.007, 18, { x: hx, y: TY + 0.0035, z: 0.08, color: IRON_L, color2: 0x4a4a52, grad: 0.1 }); m.cyl(0.05, 0.05, 0.01, 16, { x: hx, y: TY + 0.005, z: 0.08, color: IRON, color2: IRON_L, grad: 0.1 });
    m.cyl(0.026, 0.026, 0.012, 12, { x: hx, y: TY + 0.006, z: 0.08, color: 0x16161a, grad: 0 });
  }
  m.cyl(0.075, 0.08, 0.04, 14, { x: 0, y: TY + 0.02, z: -0.17, color: IRON, color2: IRON_L, grad: 0.1 });   // the pipe's collar
  // a pot on the left hob: speckled cream enamel with a navy rim
  m.cyl(0.07, 0.07, 0.065, 14, { x: -0.09, y: TY + 0.037, z: 0.08, color: 0xd8d0b8, color2: 0xece6d0, grad: 0.18 });
  m.cyl(0.072, 0.072, 0.008, 14, { x: -0.09, y: TY + 0.066, z: 0.08, color: 0x2a4a8a, grad: 0 }); m.cyl(0.066, 0.066, 0.006, 14, { x: -0.09, y: TY + 0.074, z: 0.08, color: 0xd8d0b8, grad: 0 }); m.sphere(0.012, { x: -0.09, y: TY + 0.086, z: 0.08, color: 0x2a2a2a }, 6, 4);
  // the front: a black cast door with the mica window, an ash door below
  const FY0 = 0.5, FY1 = 0.74, AY0 = 0.2, AY1 = 0.45;
  ext(m, -0.15, FY0, FZ, 0.15, FY1, FZ + 0.014, { color: IRON, color2: IRON_L, grad: 0.1 });
  ext(m, -0.15, AY0, FZ, 0.15, AY1, FZ + 0.014, { color: IRON, color2: IRON_L, grad: 0.1 });
  for (const [y0, y1] of [[FY0, FY1], [AY0, AY1]]) { ext(m, -0.158, y0 - 0.008, FZ + 0.012, 0.158, y0, FZ + 0.02, { color: NICKEL, grad: 0 }); ext(m, -0.158, y1, FZ + 0.012, 0.158, y1 + 0.008, FZ + 0.02, { color: NICKEL, grad: 0 }); ext(m, -0.158, y0, FZ + 0.012, -0.15, y1, FZ + 0.02, { color: NICKEL, grad: 0 }); ext(m, 0.15, y0, FZ + 0.012, 0.158, y1, FZ + 0.02, { color: NICKEL, grad: 0 }); }
  // the window's frame (the glow sheet lies inside)
  const WX = 0.085, WY0 = 0.55, WY1 = 0.69;
  ext(m, -WX - 0.02, WY0 - 0.02, FZ + 0.014, WX + 0.02, WY0, FZ + 0.024, { color: IRON_L, grad: 0 }); ext(m, -WX - 0.02, WY1, FZ + 0.014, WX + 0.02, WY1 + 0.02, FZ + 0.024, { color: IRON_L, grad: 0 });
  ext(m, -WX - 0.02, WY0, FZ + 0.014, -WX, WY1, FZ + 0.024, { color: IRON_L, grad: 0 }); ext(m, WX, WY0, FZ + 0.014, WX + 0.02, WY1, FZ + 0.024, { color: IRON_L, grad: 0 });
  ext(m, -0.004, WY0, FZ + 0.0155, 0.004, WY1, FZ + 0.0215, { color: IRON, grad: 0 });                                                          // a mullion
  for (const sx of [-1, 1]) m.torus(0.022, 0.0045, { x: sx * 0.115, y: 0.725, z: FZ + 0.018, color: NICKEL, grad: 0 }, 4, 10, PI * 1.4);
  m.cyl(0.012, 0.012, 0.022, 8, { x: 0.12, y: 0.52, z: FZ + 0.025, rx: PI / 2, color: NICKEL, grad: 0.1 }); m.sphere(0.016, { x: 0.12, y: 0.52, z: FZ + 0.038, color: NICKEL, color2: 0xf0f2f4, grad: 0.1 }, 8, 6);
  for (let i = 0; i < 5; i++) m.box(0.15, 0.007, 0.004, { x: 0, y: AY0 + 0.07 + i * 0.026, z: FZ + 0.0145, color: 0x0a0a0c, grad: 0 });   // slits in the ash door
  m.box(0.13, 0.014, 0.006, { x: 0, y: AY0 + 0.02, z: FZ + 0.017, color: NICKEL, grad: 0 }); m.cyl(0.011, 0.011, 0.016, 8, { x: 0.0, y: AY0 + 0.2, z: FZ + 0.022, rx: PI / 2, color: NICKEL, grad: 0 });
  m.box(0.07, 0.022, 0.004, { x: 0, y: 0.47, z: FZ + 0.0025, color: IRON_L, grad: 0 }); m.box(0.052, 0.006, 0.0035, { x: 0, y: 0.47, z: FZ + 0.004, color: 0xd8b04a, grad: 0 });   // a cast plate, made-up
  // the towel rail along the front: two posts and a nickel bar
  for (const sx of [-1, 1]) { m.rod([sx * (W + 0.004), Y1 + 0.03, D - 0.02], [sx * (W + 0.004), Y1 + 0.13, D + 0.04], 0.007, { color: NICKEL, seg: 5 }); m.rod([sx * (W + 0.004), Y1 + 0.13, D + 0.04], [sx * (W + 0.004), Y1 + 0.13, D + 0.075], 0.007, { color: NICKEL, seg: 5 }); }
  m.rod([-W - 0.004, Y1 + 0.13, D + 0.075], [W + 0.004, Y1 + 0.13, D + 0.075], 0.006, { color: NICKEL, seg: 6 });
  // kindling leaning on the right side and a poker and tongs on the left
  for (let i = 0; i < 8; i++) { const z = -0.2 + i * 0.058, c = [0x9a6a3a, 0x7a5028, 0xb08050, 0x8a5a2e][i % 4]; taperRod(THREE, m, [W + 0.04 + (i % 2) * 0.006, 0.0, z], [W + 0.008, 0.62 + (i % 3) * 0.04, z + 0.01 * (i % 2 ? 1 : -1)], 0.014, 0.012, { color: c, color2: shade(c, 1.1), grad: 0.15, seg: 5 }); }
  m.rod([W + 0.03, 0.2, -0.205], [W + 0.03, 0.2, 0.2], 0.004, { color: 0x6a5a3a, seg: 3 });
  for (const [dx, dz] of [[-0.012, 0.0], [0.012, 0.03]]) m.rod([-W - 0.02 + dx * 2, 0.0, 0.18 + dz], [-W - 0.012, 0.58, 0.16 + dz], 0.006, { color: IRON_L, seg: 4 });
  m.sphere(0.012, { x: -W - 0.012, y: 0.6, z: 0.16, color: IRON_L }, 5, 4);
  // ---------------------------------------------------------------- the kettle on the right hob: blue enamel, a cream band, a wire handle over the top, a spout to the left-front
  const KX = 0.1, KY = TY + 0.012, KZ = 0.08;
  m.cyl(0.085, 0.09, 0.02, 14, { x: KX, y: KY + 0.01, z: KZ, color: 0x2a4f84, grad: 0.1 });
  m.sphere(0.1, { x: KX, y: KY + 0.1, z: KZ, sy: 0.82, color: BLUE, color2: 0x5a8ed0, grad: 0.3 }, 14, 10);
  m.cyl(0.09, 0.098, 0.012, 14, { x: KX, y: KY + 0.07, z: KZ, color: 0xefe6cc, grad: 0.05 });
  m.cyl(0.054, 0.075, 0.03, 14, { x: KX, y: KY + 0.185, z: KZ, color: BLUE, color2: 0x5a8ed0, grad: 0.2 }); m.cyl(0.046, 0.046, 0.01, 12, { x: KX, y: KY + 0.205, z: KZ, color: 0xefe6cc, grad: 0.05 }); m.sphere(0.015, { x: KX, y: KY + 0.222, z: KZ, color: 0x15151a }, 6, 4);
  bentRod(THREE, m, [[KX - 0.06, KY + 0.13, KZ + 0.05], [KX - 0.1, KY + 0.15, KZ + 0.075], [KX - 0.14, KY + 0.185, KZ + 0.105], [KX - 0.16, KY + 0.215, KZ + 0.122]], 0.016, 0.01, { color: BLUE, color2: 0x5a8ed0, seg: 7 });   // the spout
  m.torus(0.1, 0.0045, { x: KX, y: KY + 0.18, z: KZ, color: 0x15151a, grad: 0 }, 4, 14, PI);                                                       // the wire handle: a half hoop over the lid
  m.box(0.05, 0.018, 0.018, { x: KX, y: KY + 0.285, z: KZ, color: 0x2a1a10, grad: 0 });
  for (const [a, b, c] of [[0.06, 0.1, 0.07], [-0.05, 0.13, 0.08], [0.03, 0.05, 0.1]]) m.sphere(0.008, { x: KX + a, y: KY + b, z: KZ + c * 0.8 + 0.02, sz: 0.4, color: 0x1a1a1e, grad: 0 }, 5, 3);   // chips in the enamel
  // ---------------------------------------------------------------- the pipe: up from the collar, an elbow at 2.2 m, back to a rosette on the wall
  const PR = 0.055, PZ = -0.17, PT = 2.2, WZ = -0.44;
  m.cyl(PR, PR, PT - (TY + 0.04), 12, { x: 0, y: (PT + TY + 0.04) / 2, z: PZ, color: PIPE, color2: shade(PIPE, 1.35), grad: 0.25 });
  for (const y of [TY + 0.09, 1.25, 1.68]) m.cyl(PR + 0.008, PR + 0.008, 0.03, 12, { x: 0, y, z: PZ, color: shade(PIPE, 0.8), grad: 0 });   // seam collars
  m.sphere(PR + 0.002, { x: 0, y: PT, z: PZ, color: PIPE, color2: shade(PIPE, 1.3) }, 12, 8);
  m.cyl(PR, PR, PZ - WZ, 12, { x: 0, y: PT, z: (PZ + WZ) / 2, rx: PI / 2, color: PIPE, color2: shade(PIPE, 1.3), grad: 0.25 });
  m.cyl(PR + 0.008, PR + 0.008, 0.03, 12, { x: 0, y: PT, z: -0.3, rx: PI / 2, color: shade(PIPE, 0.8), grad: 0 });
  m.cyl(0.095, 0.1, 0.012, 16, { x: 0, y: PT, z: WZ + 0.006, rx: PI / 2, color: shade(IRON_L, 1.1), color2: IRON_L, grad: 0.1 });   // the rosette, flat on the wall at z = -0.45
  m.torus(0.088, 0.004, { x: 0, y: PT, z: WZ + 0.014, color: NICKEL, grad: 0 }, 4, 16);
  m.rod([0, 1.0, PZ + PR], [0.06, 1.0, PZ + PR + 0.05], 0.006, { color: IRON, seg: 4 }); m.sphere(0.012, { x: 0.065, y: 1.0, z: PZ + PR + 0.055, color: IRON_L }, 6, 4);   // the damper's handle
  m.box(0.045, 0.2, 0.002, { x: 0, y: 1.45, z: PZ + PR + 0.0005, color: 0x16161a, grad: 0 });   // a soot streak down the front
  const body = new THREE.Mesh(m.build(), kit.lambert()); body.name = 'stove_body'; g.add(body);
  // the checked towel (textured, double-sided), a little drape over the rail
  const tm = new kit.Mesher(); const tp = new THREE.PlaneGeometry(0.17, 0.2, 3, 4); const pp = tp.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 40 + pp.getY(i) * 9) * 0.006 + (0.1 - pp.getY(i)) * 0.05); tp.computeVertexNormals(); tp.translate(0.05, Y1 + 0.03, D + 0.086); tm.add(tp, { color: 0xffffff, grad: 0 });
  const towel = new THREE.Mesh(tm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 96, 128, towelTex, null), vertexColors: true, side: THREE.DoubleSide })); towel.name = 'towel'; g.add(towel);
  // the fire: a sheet behind the window's frame, basic (emissive colour); a patch of light on the zinc in front
  const fm = new kit.Mesher(); const fp = new THREE.PlaneGeometry(2 * WX, WY1 - WY0); fp.translate(0, (WY0 + WY1) / 2, FZ + 0.0165); fm.add(fp, { color: 0xffffff, grad: 0 });
  const fire = new THREE.Mesh(fm.build(), new THREE.MeshBasicMaterial({ map: tex(THREE, kit, 64, 64, fireTex, null), vertexColors: true, fog: false, toneMapped: false })); fire.name = 'fire'; g.add(fire);
  const gm = new kit.Mesher(); const gp = new THREE.PlaneGeometry(0.4, 0.16); gp.rotateX(-PI / 2); gp.translate(0, 0.008, 0.37); gm.add(gp, { color: 0xffffff, grad: 0 });
  const gtex = kit.canvasTex(64, 32, (x, w, h) => { const r = x.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,160,60,0.6)'); r.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
  const spill = new THREE.Mesh(gm.build(), new THREE.MeshBasicMaterial({ map: gtex, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); spill.name = 'fire_spill'; g.add(spill);
  // steam: five soft puffs rising from the spout, each its own small sphere that grows and fades
  const puffs = []; const puffGeo = new THREE.SphereGeometry(1, 6, 4);
  for (let i = 0; i < 5; i++) { const mt = new THREE.MeshBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0, depthWrite: false, fog: false }); const me = new THREE.Mesh(puffGeo, mt); me.name = 'steam' + i; g.add(me); puffs.push(me); }
  const SP = [KX - 0.165, KY + 0.222, KZ + 0.125];
  let t = 0;
  const run = (dt) => {
    t += dt;
    for (let i = 0; i < puffs.length; i++) { const ph = ((t * 0.55 + i / puffs.length) % 1), p = puffs[i]; p.position.set(SP[0] - 0.05 * ph + Math.sin(t * 1.3 + i * 2) * 0.03 * ph, SP[1] + ph * 0.5, SP[2] + 0.06 * ph); const r = 0.018 + ph * 0.07; p.scale.set(r, r * 0.8, r); p.material.opacity = Math.sin(Math.min(1, ph) * PI) * 0.5 * (1 - ph * 0.3); }
    const f = 0.82 + 0.18 * Math.sin(t * 9.3) * Math.sin(t * 5.1 + 1) + 0.05 * Math.sin(t * 23);
    fire.material.color.setRGB(f, f * (0.9 + 0.1 * Math.sin(t * 7)), f * 0.85); fire.material.map.offset.x = Math.sin(t * 3) * 0.03; fire.material.map.offset.y = Math.sin(t * 4.3) * 0.02;
    spill.material.color.setScalar(0.65 + 0.35 * f);
  };
  run(0.3);
  g.userData.update = run;
  return g;
}

// C / free1 (walls round): "Akvarijum", a lit fish tank on a teak cabinet. 0.8 x 0.38 x 1.2, origin the footprint centre on the floor, faces +z.
// Why: every flat of the era had one, it glows in the evening room like a second TV, and it moves (nobody else's piece does that much). A cabinet with
// two doors and brass knobs, a black-framed tank with a painted reef poster on its back glass, gravel, rocks, a sunken castle, a diver with a string
// of bubbles, fronds; a hood with a glowing tube; a food tin on top; four fish swim (two goldfish, a striped angelfish, a tiny shoal of
// neon blue ones). `update(dt)` swims them and rises the bubbles. Glow is emissive colour only. userData.proposal says where it wants to stand.
import { PI, ext, shade, tex } from './util.js';
import { bentRod, taperRod, doilyMesh } from './wall-util.js';

const TEAK = 0x6a3f22, TEAK_L = 0x8a5a34;

function poster(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7ad8e8'); g.addColorStop(0.6, '#2a8ab8'); g.addColorStop(1, '#144a78'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,220,0.35)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(w * (0.1 + i * 0.14), 0); x.lineTo(w * (0.13 + i * 0.14), 0); x.lineTo(w * (0.25 + i * 0.12), h * 0.8); x.lineTo(w * (0.18 + i * 0.12), h * 0.8); x.fill(); }
  const coral = (cx, base, s, col) => { x.strokeStyle = col; x.lineWidth = 7 * s; x.lineCap = 'round'; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(cx, base); x.quadraticCurveTo(cx + k * 14 * s, base - 30 * s, cx + k * 26 * s, base - 60 * s - Math.abs(k) * -6 * s); x.stroke(); } };
  coral(w * 0.12, h, 1.7, '#e8508a'); coral(w * 0.3, h, 1.2, '#f08a30'); coral(w * 0.66, h, 1.5, '#a84ad8'); coral(w * 0.88, h, 1.8, '#e8508a');
  x.fillStyle = '#1a5a4a'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(w * (0.45 + i * 0.03), h); x.quadraticCurveTo(w * (0.43 + i * 0.03), h * 0.8, w * (0.47 + i * 0.03), h * 0.6); x.quadraticCurveTo(w * (0.5 + i * 0.03), h * 0.8, w * (0.49 + i * 0.03), h); x.fill(); }
  x.fillStyle = '#f8d040'; x.beginPath(); x.ellipse(w * 0.5, h * 0.4, 26, 14, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(w * 0.5 + 24, h * 0.4); x.lineTo(w * 0.5 + 46, h * 0.4 - 12); x.lineTo(w * 0.5 + 46, h * 0.4 + 12); x.fill();   // a painted fish
  x.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 18; i++) { x.beginPath(); x.arc((i * 71) % w, (i * 53) % h * 0.8, 3 + (i % 4), 0, 7); x.fill(); }
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'free1_c';
  g.userData.proposal = { name: 'Akvarijum', wall: 'N', along: 0.2, why: 'every flat of the era had one; it glows like a second TV in the evening and it moves; the north wall under the scarves has bare floor' };
  const m = new kit.Mesher(); const inside = new kit.Mesher();
  const CY = 0.7, TX = 0.36, TZ = 0.17, TH = 0.4;     // the tank: x +-0.36, z +-0.17, y 0.71..1.11
  // the cabinet: a teak box on a plinth, two doors with brass knobs, a drawer-height rail
  ext(m, -0.4, 0.05, -0.19, 0.4, CY, 0.19, { color: TEAK, color2: TEAK_L, grad: 0.15 });
  ext(m, -0.39, 0.0, -0.18, 0.39, 0.05, 0.18, { color: 0x2a1a10, grad: 0 });
  ext(m, -0.405, CY - 0.012, -0.195, 0.405, CY + 0.012, 0.195, { color: 0x4a2a14, grad: 0 });
  for (const sx of [-1, 1]) { ext(m, sx * 0.02 + (sx < 0 ? -0.36 : 0.0), 0.09, 0.19, sx * 0.02 + (sx < 0 ? -0.02 : 0.36), CY - 0.04, 0.2, { color: TEAK_L, color2: shade(TEAK_L, 1.12), grad: 0.1 }); ext(m, sx * 0.02 + (sx < 0 ? -0.33 : 0.03), 0.12, 0.2, sx * 0.02 + (sx < 0 ? -0.05 : 0.33), CY - 0.07, 0.204, { color: shade(TEAK, 0.9), grad: 0 }); m.sphere(0.014, { x: sx * 0.045, y: 0.38, z: 0.21, color: 0xc9a24a, color2: 0xf0d070, grad: 0.15 }, 8, 6); }
  // the tank's frame: four black corner posts and top and bottom bars; the glass is the water mesh
  const FK = 0x16161a;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ext(m, sx * TX - 0.012, CY, sz * TZ - 0.012, sx * TX + 0.012, CY + TH + 0.01, sz * TZ + 0.012, { color: FK, grad: 0 });
  ext(m, -TX - 0.012, CY, TZ - 0.012, TX + 0.012, CY + 0.025, TZ + 0.012, { color: FK, grad: 0 }); ext(m, -TX - 0.012, CY, -TZ - 0.012, TX + 0.012, CY + 0.025, -TZ + 0.012, { color: FK, grad: 0 });
  ext(m, -TX - 0.012, CY + TH - 0.015, TZ - 0.012, TX + 0.012, CY + TH + 0.01, TZ + 0.012, { color: FK, grad: 0 });
  ext(m, -TX - 0.012, CY, -TZ - 0.012, -TX + 0.012, CY + 0.025, TZ + 0.012, { color: FK, grad: 0 }); ext(m, TX - 0.012, CY, -TZ - 0.012, TX + 0.012, CY + 0.025, TZ + 0.012, { color: FK, grad: 0 });
  // the hood: a white-enamel lid with a front lip and a glowing tube behind a slot
  ext(m, -TX - 0.02, CY + TH + 0.01, -TZ - 0.02, TX + 0.02, CY + TH + 0.07, TZ + 0.02, { color: 0xe4e0d0, color2: 0xf4f0e0, grad: 0.15 });
  ext(m, -TX - 0.02, CY + TH + 0.0, TZ - 0.01, TX + 0.02, CY + TH + 0.03, TZ + 0.022, { color: 0x2a2a30, grad: 0 });
  m.box(0.06, 0.012, 0.012, { x: -0.3, y: CY + TH + 0.045, z: TZ + 0.024, color: 0x6a8a5a, grad: 0 }); m.box(0.05, 0.016, 0.012, { x: 0.3, y: CY + TH + 0.045, z: TZ + 0.024, color: 0x8a2a2a, grad: 0 });   // switches
  // on top: a fish-food tin
  m.cyl(0.04, 0.04, 0.06, 12, { x: 0.25, y: CY + TH + 0.1, z: 0.0, color: 0xd8a030, color2: 0xf0c050, grad: 0.15 }); m.cyl(0.042, 0.042, 0.012, 12, { x: 0.25, y: CY + TH + 0.136, z: 0.0, color: 0x2a6ab0, grad: 0 });
  // ---------------------------------------------------------------- inside (emissive-lit): gravel, rocks, a castle, a diver, fronds
  const IY = CY + 0.025;
  ext(inside, -TX + 0.012, IY, -TZ + 0.012, TX - 0.012, IY + 0.04, TZ - 0.012, { color: 0xc8b890, color2: 0xe8d8b0, grad: 0.1 });
  const rocks = [[-0.2, 0.04, -0.03, 0.06, 0x6a6a72], [-0.28, 0.03, 0.06, 0.045, 0x7a7a82], [0.22, 0.04, -0.04, 0.07, 0x5a5a64], [0.3, 0.03, 0.07, 0.04, 0x6a6a72], [0.0, 0.03, -0.1, 0.05, 0x7a7a82]];
  for (const [x, y, z, r, c] of rocks) inside.sphere(r, { x, y: IY + 0.03 + y * 0.3, z, sy: 0.7, color: c, color2: shade(c, 1.25), grad: 0.3 }, 6, 4);
  // the castle: a keep and two towers with pointed roofs and a dark door
  const CXc = 0.05, CZc = -0.04;
  ext(inside, CXc - 0.07, IY + 0.02, CZc - 0.04, CXc + 0.07, IY + 0.12, CZc + 0.04, { color: 0xb8a888, color2: 0xd8c8a8, grad: 0.15 });
  for (const sx of [-1, 1]) { inside.cyl(0.024, 0.026, 0.16, 8, { x: CXc + sx * 0.075, y: IY + 0.1, z: CZc, color: 0xb8a888, color2: 0xd8c8a8, grad: 0.15 }); inside.cone(0.032, 0.05, 8, { x: CXc + sx * 0.075, y: IY + 0.205, z: CZc, color: sx < 0 ? 0xb83a2a : 0x2a5ab8, grad: 0.1 }); }
  ext(inside, CXc - 0.015, IY + 0.02, CZc + 0.04, CXc + 0.015, IY + 0.07, CZc + 0.042, { color: 0x1a1210, grad: 0 });
  for (let i = 0; i < 4; i++) ext(inside, CXc - 0.07 + i * 0.04, IY + 0.12, CZc - 0.04, CXc - 0.045 + i * 0.04, IY + 0.135, CZc + 0.04, { color: 0xd8c8a8, grad: 0 });   // battlements
  // the diver: a little brass-helmeted man standing on the gravel, an air hose going up
  const DXc = -0.22, DZc = 0.07;
  inside.box(0.03, 0.05, 0.02, { x: DXc, y: IY + 0.07, z: DZc, color: 0x2a4aa8, grad: 0.1 }); for (const sx of [-1, 1]) inside.box(0.012, 0.045, 0.014, { x: DXc + sx * 0.011, y: IY + 0.045, z: DZc, color: 0x1a2a68, grad: 0 }); for (const sx of [-1, 1]) inside.box(0.009, 0.035, 0.009, { x: DXc + sx * 0.022, y: IY + 0.07, z: DZc + 0.01, rz: sx * 0.4, color: 0x2a4aa8, grad: 0 });
  inside.sphere(0.02, { x: DXc, y: IY + 0.115, z: DZc, color: 0xc9a24a, color2: 0xf0d070, grad: 0.15 }, 8, 6); inside.box(0.014, 0.014, 0.004, { x: DXc, y: IY + 0.115, z: DZc + 0.019, color: 0x203040, grad: 0 });
  inside.rod([DXc - 0.01, IY + 0.135, DZc - 0.005], [DXc - 0.04, IY + 0.3, DZc - 0.03], 0.003, { color: 0x2a2a2a, seg: 3 });
  // fronds: tall wavy plants (rods with leaf blobs) in two clumps, one in each back corner
  const frond = (px, pz, h, col, n, seed) => { for (let k = 0; k < n; k++) { const a = seed + k * 1.9, dx = Math.cos(a) * 0.03, dz = Math.sin(a) * 0.02; const pts = [[px + dx * 0, IY + 0.03, pz], [px + dx * 0.6, IY + h * 0.35, pz + dz * 0.6], [px + dx * 1.4, IY + h * 0.68, pz + dz * 1.4], [px + dx * 0.8, IY + h, pz + dz]]; bentRod(THREE, inside, pts, 0.005, 0.0025, { color: col, color2: shade(col, 1.3), grad: 0.2, seg: 4 }); for (let j = 1; j < 4; j++) inside.sphere(0.014, { x: pts[j][0] + 0.012, y: pts[j][1], z: pts[j][2], sy: 1.6, sz: 0.4, color: col, color2: shade(col, 1.3), grad: 0.1 }, 5, 3); } };
  frond(-0.3, -0.1, 0.28, 0x3a9a4a, 4, 0); frond(0.3, -0.1, 0.3, 0x58b858, 4, 2); frond(-0.05, 0.1, 0.16, 0x2a8a5a, 3, 1);
  const bodyMesh = new THREE.Mesh(m.build(), kit.lambert()); bodyMesh.name = 'aquarium_body'; g.add(bodyMesh);
  const inMesh = new THREE.Mesh(inside.build(), kit.lambert({ emissive: 0x0c3a46 })); inMesh.name = 'aquarium_inside'; g.add(inMesh);
  // the painted back glass, glowing (basic): a poster behind the plants
  const pm = new kit.Mesher(); const pp = new THREE.PlaneGeometry(2 * TX - 0.02, TH - 0.03); pp.translate(0, CY + 0.025 + (TH - 0.03) / 2, -TZ + 0.014); pm.add(pp, { color: 0xffffff, grad: 0 });
  const back = new THREE.Mesh(pm.build(), new THREE.MeshBasicMaterial({ map: tex(THREE, kit, 512, 256, poster, null), vertexColors: true, fog: false, toneMapped: false, color: 0xcfe8f0 })); back.name = 'aquarium_poster'; g.add(back);
  // the water: a translucent blue box; the front glass catches a faint sheen
  const wm = new kit.Mesher(); wm.box(2 * TX - 0.024, TH - 0.05, 2 * TZ - 0.024, { x: 0, y: CY + 0.025 + (TH - 0.05) / 2, z: 0, color: 0x6ad0e8, grad: 0 });
  const water = new THREE.Mesh(wm.build(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, fog: false })); water.name = 'aquarium_water'; water.renderOrder = 4; g.add(water);
  const tm = new kit.Mesher(); tm.box(2 * TX - 0.05, 0.012, 0.014, { x: 0, y: CY + TH + 0.003, z: TZ - 0.004, color: 0xfff6d0, grad: 0 });
  const tube = new THREE.Mesh(tm.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); tube.name = 'aquarium_tube'; g.add(tube);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.34).rotateX(-PI / 2).translate(0, 0.006, 0.36), new THREE.MeshBasicMaterial({ map: kit.canvasTex(64, 32, (x, w, h) => { const r = x.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(90,200,230,0.28)'); r.addColorStop(1, 'rgba(90,200,230,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); glow.name = 'aquarium_spill'; g.add(glow);
  // fish: each its own small mesh (they move): body, tail, fins
  const mkFish = (len, body, tail, fin, stripe, tall = 1, name = 'fish') => {
    const f = new kit.Mesher();
    f.sphere(len * 0.5, { sx: 1.0, sy: 0.55 * tall, sz: 0.32, color: body, color2: shade(body, 1.2), grad: 0.15 }, 8, 6);
    f.cone(len * 0.28, len * 0.4, 4, { x: -len * 0.55, rz: PI / 2, sy: 1.4 * tall, sz: 0.25, color: tail, grad: 0 });
    f.cone(len * 0.22, len * 0.35, 3, { x: -len * 0.05, y: len * 0.3 * tall, rz: 0.3, sz: 0.2, color: fin, grad: 0 });
    f.sphere(len * 0.06, { x: len * 0.3, y: len * 0.08, z: len * 0.14, color: 0x101010, grad: 0 }, 4, 3);
    if (stripe) for (const dx of [-0.1, 0.1]) f.box(len * 0.07, len * 0.5 * tall, len * 0.34, { x: len * dx, color: stripe, grad: 0 });
    const me = new THREE.Mesh(f.build(), kit.lambert({ emissive: 0x201408 })); me.name = name; return me;
  };
  const fish = [
    { me: mkFish(0.075, 0xf07a1c, 0xe8641a, 0xe8641a, null, 1, 'goldfish1'), cx: -0.05, cy: 0.92, cz: 0.04, ax: 0.24, ay: 0.06, az: 0.07, w: 0.35, p: 0.0 },
    { me: mkFish(0.06, 0xf09030, 0xe8641a, 0xe8641a, null, 1, 'goldfish2'), cx: -0.05, cy: 0.95, cz: 0.0, ax: 0.24, ay: 0.05, az: 0.07, w: 0.35, p: 0.45 },
    { me: mkFish(0.07, 0xe8e0a0, 0x2a2a30, 0x2a2a30, 0x2a2a30, 2.2, 'angelfish'), cx: 0.12, cy: 0.9, cz: 0.08, ax: 0.15, ay: 0.08, az: 0.05, w: -0.28, p: 1.4 },
    ...[0, 1, 2].map((i) => ({ me: mkFish(0.028, 0x2a8ae8, 0xe83a3a, 0x2a8ae8, null, 1, 'tetra' + i), cx: -0.18 + i * 0.01, cy: 1.0 - i * 0.03, cz: 0.1 - i * 0.03, ax: 0.1 + i * 0.02, ay: 0.03, az: 0.04, w: 0.6, p: 2.2 + i * 0.25 })),
  ];
  for (const f of fish) { f.me.userData.p = f; g.add(f.me); }
  // bubbles: five little spheres rising from the diver's hose to the surface
  const bGeo = new THREE.SphereGeometry(1, 6, 4); const bub = [];
  for (let i = 0; i < 5; i++) { const me = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.6, depthWrite: false, fog: false })); me.name = 'bubble' + i; me.renderOrder = 5; g.add(me); bub.push(me); }
  let t = 0, fright = 0, ft = 0;
  g.userData.react = (what, k = 1) => { if (what === 'hit') fright = Math.max(fright, k); };
  const run = (dt) => {
    t += dt; fright = Math.max(0, fright - dt * 0.55); ft += dt * fright * 9;   // (a fist on the table: they bolt)
    for (const f of fish) {
      const ph = (t + ft) * f.w + f.p, x = f.cx + f.ax * Math.sin(ph), y = f.cy + f.ay * Math.sin(ph * 2.1 + f.p), z = f.cz + f.az * Math.cos(ph);
      const vx = f.ax * Math.cos(ph) * f.w, vz = -f.az * Math.sin(ph) * f.w;
      f.me.position.set(x, y, z); f.me.rotation.y = Math.atan2(-vz, vx) * (vx >= 0 ? 1 : 1) + (vx < 0 ? PI * 0 : 0) + Math.sin(t * 9 + f.p) * 0.08; f.me.rotation.z = Math.sin(ph * 2.1 + f.p) * 0.1;
    }
    for (let i = 0; i < bub.length; i++) { const k = (t * 0.22 + i / bub.length) % 1, b = bub[i]; b.position.set(DXc - 0.04 + Math.sin(t * 2 + i * 1.7) * 0.012, IY + 0.31 + k * (CY + TH - 0.06 - IY - 0.31), DZc - 0.03); const r = 0.005 + 0.006 * k; b.scale.setScalar(r); b.material.opacity = 0.65 * (1 - k * 0.5); }
    tube.material.color.setScalar(0.92 + 0.08 * Math.sin(t * 50) * Math.sin(t * 0.7));
    water.material.opacity = 0.2 + 0.02 * Math.sin(t * 0.8);
  };
  run(0.2);
  g.userData.update = run;
  void taperRod; void doilyMesh;
  return g;
}

// C / cat: a fat ginger tabby loaf with white socks and a white bib, lying along x on top of the wall unit, 0.5 x 0.3 x 0.3 at rest.
// Origin: the middle of its footprint on the surface it lies on. Its head turns toward the room (+z).
// setMood('sleep'): head down on its paws, both eyes shut, slow breathing. 'eye': the head comes up a little, one eye opens (a
// yellow-green eye with a slit pupil) and the ear on that side turns; 'stretch': front paws slide out, the head goes down between
// them, the rump goes up, the tail stands. The moods ease into each other. update(dt) does the breathing, the tail's lazy twitch, the ear.
import { PI, shade } from './util.js';

const FUR = 0xe08a34, FUR2 = 0xf0a850, STR = 0x9a4a18, WHITE = 0xf6f0e4, PINK = 0xe88a8a;

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'cat_c'; g.scale.setScalar(0.88);
  const mesh = (m, mat) => new THREE.Mesh(m.build(), mat || kit.lambert());
  // ---- body: a loaf, a white belly patch, stripes across the back, the haunch
  const body = new THREE.Group(); g.add(body);
  const bm = new kit.Mesher();
  bm.sphere(1, { x: 0, y: 0.1, z: 0, sx: 0.2, sy: 0.1, sz: 0.125, color: FUR, color2: FUR2, grad: 0.3 }, 14, 10);
  bm.sphere(1, { x: 0.02, y: 0.05, z: 0.07, sx: 0.14, sy: 0.05, sz: 0.07, color: WHITE, grad: 0.1 }, 8, 5);   // the bib/belly showing on the near side
  bm.sphere(1, { x: -0.1, y: 0.09, z: 0.075, sx: 0.085, sy: 0.075, sz: 0.06, color: FUR2, grad: 0.2 }, 8, 6);  // the haunch
  for (let i = 0; i < 6; i++) { const x = -0.14 + i * 0.05, r = Math.sqrt(Math.max(0.01, 1 - (x / 0.2) ** 2)); bm.torus(1, 0.0085, { x, y: 0.1, z: 0, ry: PI / 2, sx: 0.125 * r + 0.002, sy: 0.1 * r + 0.002, sz: 1, color: STR, grad: 0 }, 4, 14, PI * 1.1); }
  body.add(mesh(bm));
  // rear paw peeking out
  const rm = new kit.Mesher(); rm.sphere(0.03, { x: -0.07, y: 0.018, z: 0.125, sx: 1.4, sy: 0.6, color: WHITE, grad: 0.1 }, 7, 5); body.add(mesh(rm));
  // ---- tail: curls round the back and along the near side; a group so it can twitch
  const tail = new THREE.Group(); tail.position.set(-0.17, 0.07, 0.03); body.add(tail);
  const tm = new kit.Mesher(); const pts = [[0, 0, 0], [-0.04, 0.0, 0.05], [-0.02, -0.01, 0.1], [0.05, -0.02, 0.12], [0.1, -0.02, 0.1], [0.15, -0.02, 0.09]];
  for (let i = 0; i < pts.length - 1; i++) tm.rod(pts[i], pts[i + 1], 0.019 - i * 0.0012, { color: i % 2 ? STR : FUR, grad: 0.2, seg: 6 });
  for (const p of pts.slice(1, -1)) tm.sphere(0.02, { x: p[0], y: p[1], z: p[2], color: FUR, grad: 0.2 }, 6, 4);
  tm.sphere(0.017, { x: 0.15, y: -0.02, z: 0.09, color: WHITE, grad: 0.1 }, 6, 4);   // a white tip
  tail.add(mesh(tm));
  // ---- the front paws: white socks, tucked under the chin; slide forward in a stretch
  const front = new THREE.Group(); front.position.set(0.17, 0, 0); body.add(front);
  const fm = new kit.Mesher();
  for (const sz of [-1, 1]) { fm.capsule(0.026, 0.06, { x: 0.05, y: 0.027, z: sz * 0.055, rz: PI / 2, color: FUR, grad: 0.15 }, 3, 7); fm.sphere(0.028, { x: 0.092, y: 0.024, z: sz * 0.055, sx: 1.2, sy: 0.75, color: WHITE, grad: 0.1 }, 7, 5); for (const k of [-1, 0, 1]) fm.box(0.004, 0.003, 0.003, { x: 0.112, y: 0.026, z: sz * 0.055 + k * 0.01, color: 0xb8a890, grad: 0 }); }
  front.add(mesh(fm));
  // ---- the head: round, ginger with a white muzzle, pink nose, whiskers; eyes shut by default
  const head = new THREE.Group(); head.position.set(0.215, 0.085, 0.01); head.rotation.y = -1.05; body.add(head);
  const hm = new kit.Mesher();
  hm.sphere(0.075, { sx: 1.0, sy: 0.88, sz: 1.1, color: FUR, color2: FUR2, grad: 0.25 }, 12, 9);
  hm.sphere(0.034, { x: 0.05, y: -0.02, z: 0, sx: 0.9, sy: 0.75, sz: 1.2, color: WHITE, grad: 0.1 }, 8, 6);   // the muzzle
  hm.sphere(0.011, { x: 0.083, y: -0.002, z: 0, sx: 0.8, sy: 0.65, color: PINK, grad: 0 }, 5, 4);
  hm.box(0.002, 0.03, 0.003, { x: 0.087, y: -0.025, z: 0, color: 0x6a3a2a, grad: 0 });
  for (const sz of [-1, 1]) {
    hm.cone(0.032, 0.066, 4, { x: -0.005, y: 0.075, z: sz * 0.048, rx: sz * 0.28, ry: PI / 4, color: FUR, grad: 0.1 }); hm.cone(0.018, 0.04, 3, { x: 0.006, y: 0.066, z: sz * 0.047, rx: sz * 0.28, ry: PI / 4, color: PINK, grad: 0 });
    for (let i = -1; i <= 1; i++) hm.rod([0.075, -0.015, sz * 0.012], [0.11, -0.005 + i * 0.018, sz * 0.075], 0.0012, { color: 0xf6f0e4, seg: 3 });
  }
  for (const k of [-1, 0, 1]) hm.box(0.004, 0.02, 0.004, { x: 0.06, y: 0.045, z: k * 0.02, rx: 0.2, color: STR, grad: 0 });  // the forehead's M
  head.add(mesh(hm));
  // eyes: closed = a dark arc; open (the one on the room's side) = a yellow-green eye with a slit pupil
  const closed = (sz) => { const e = new kit.Mesher(); e.torus(0.016, 0.0035, { x: 0.066, y: 0.026, z: sz * 0.038, ry: PI / 2, rz: PI, color: 0x2a1408, grad: 0 }, 3, 8, PI); return mesh(e, kit.basic()); };
  const cL = closed(-1), cR = closed(1); head.add(cL, cR);
  const em = new kit.Mesher(); em.sphere(0.017, { x: 0.067, y: 0.015, z: 0.038, sx: 0.5, color: 0xc8d850, color2: 0xe0f070, grad: 0.1 }, 8, 6); em.box(0.004, 0.026, 0.004, { x: 0.074, y: 0.015, z: 0.038, color: 0x101010, grad: 0 });
  const eyeOpen = mesh(em, kit.basic()); eyeOpen.visible = false; head.add(eyeOpen);
  // ---- moods and their motion
  let target = { lift: 0, stretch: 0, eye: 0 }, cur = { lift: 0, stretch: 0, eye: 0 }, t = 0, mood = 'sleep';
  g.userData.setMood = (m) => { mood = m; target = { lift: m === 'eye' ? 1 : 0, stretch: m === 'stretch' ? 1 : 0, eye: m === 'eye' ? 1 : 0 }; };
  const ease = (a, b, k) => a + (b - a) * k;
  g.userData.update = (dt) => {
    t += dt; const k = 1 - Math.exp(-4.5 * dt);
    cur.lift = ease(cur.lift, target.lift, k); cur.stretch = ease(cur.stretch, target.stretch, k * 0.8); cur.eye = ease(cur.eye, target.eye, k * 1.5);
    const s = cur.stretch, l = cur.lift, br = Math.sin(t * (mood === 'sleep' ? 1.9 : 3.0));
    body.scale.set(1, 1 + br * 0.018 - s * 0.1, 1 + br * 0.01); body.rotation.z = s * 0.1;      // a stretch lowers the front and lifts the rump a touch
    body.position.x = -s * 0.07; front.position.x = 0.17 + s * 0.12; front.position.y = s * -0.004;
    head.position.set(0.215 + s * 0.065, 0.085 + l * 0.045 - s * 0.038, 0.01); head.rotation.y = -1.05 + l * 0.25; head.rotation.z = -0.22 * (1 - l) + l * 0.22 - s * 0.2; head.rotation.x = l * -0.12;
    tail.rotation.y = Math.sin(t * 1.3) * 0.1 + (mood === 'eye' ? Math.sin(t * 6) * 0.12 : 0); tail.rotation.z = s * 0.9;
    eyeOpen.visible = cur.eye > 0.5; cR.visible = cur.eye <= 0.5;
  };
  g.userData.update(0); g.userData.setMood('sleep');
  return g;
}

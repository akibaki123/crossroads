// ROOM VERSION A, slot `cat`: the cat on top of the wall unit, a grey-brown tabby with a white chest and paws, lying along x with its head toward +x and
// turned to look into the room (+z). 0.56 x 0.3 x 0.3, origin on the floor under its middle (the foundation puts it on catSpot).
// Parts that move: rear (haunch and tail), front (chest, paws, head), head (eyes, ears). Moods through group.userData.setMood(mood):
//   'sleep'   head down on the paws, both eyes shut, slow breathing, the tail tip twitches now and then
//   'eye'     head up a little, one eye (the near one) open and looking at the table, the other shut
//   'stretch' front low with the paws reaching, the rear up, eyes squeezed shut, the tail lifted
// The change is eased in update(dt), so a mood change is never a pop.
import { PI } from './util.js';

export function buildCat(THREE, kit) {
  const g = new THREE.Group(); g.name = 'cat';
  const body = new THREE.Group(); body.name = 'body'; body.scale.setScalar(0.88); g.add(body);   // the whole cat drawn a little large, then fitted to 0.6 m
  const FUR = 0x9a8068, FUR2 = 0xb59c80, STR = 0x4f3d2e, WHITE = 0xf1ead8, PINK = 0xe8909a;
  const mat = kit.lambert();
  const part = (name, mesher, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.name = name; o.position.set(x, y, z); parent.add(o); if (mesher) o.add(Object.assign(new THREE.Mesh(mesher.build(), mat), { name: name + 'Mesh' })); return o; };
  // ---- the rear: the haunch, the hind foot, the tabby stripes over the back, and the tail
  const rm = new kit.Mesher();
  rm.sphere(0.11, { x: -0.1, y: 0.115, z: 0, sx: 1.15, sy: 0.95, sz: 0.95, color: FUR, color2: FUR2, grad: 0.3 }, 10, 7);
  rm.sphere(0.1, { x: -0.0, y: 0.11, z: 0.0, sx: 1.35, sy: 0.95, sz: 1.0, color: FUR, color2: FUR2, grad: 0.3 }, 10, 7);
  rm.sphere(0.05, { x: -0.04, y: 0.04, z: 0.095, sx: 1.4, sy: 0.7, sz: 0.8, color: WHITE, grad: 0.1 }, 7, 5);       // the hind foot tucked forward
  for (const [x, k] of [[-0.16, 0.9], [-0.1, 1.0], [-0.04, 1.0], [0.03, 0.98]]) rm.sphere(1, { x, y: 0.15, z: 0, sx: 0.012, sy: 0.075 * k, sz: 0.108 * k, color: STR, grad: 0 }, 6, 6);
  const tailPts = [[-0.27, 0.07, 0.0], [-0.285, 0.05, 0.07], [-0.24, 0.035, 0.145], [-0.16, 0.03, 0.18], [-0.08, 0.03, 0.17]];
  for (let i = 0; i < tailPts.length - 1; i++) for (let k = 0; k < 5; k++) { const u = k / 5, p = tailPts[i].map((v, j) => v + (tailPts[i + 1][j] - v) * u); rm.sphere(0.024 - (i + u) * 0.0017, { x: p[0], y: p[1], z: p[2], color: i > 2 ? STR : FUR, grad: 0.1 }, 7, 5); }
  rm.sphere(0.017, { x: tailPts[4][0], y: tailPts[4][1], z: tailPts[4][2], color: STR, grad: 0 }, 6, 4);
  const rear = part('rear', rm, body, -0.1, 0.05, 0);
  rear.children[0].position.set(0.1, -0.05, 0);      // the mesh is built in the cat's frame: shift it back
  // ---- the front: the chest (white), the shoulders, two paws; the head hangs off it
  const fm = new kit.Mesher();
  fm.sphere(0.095, { x: 0.1, y: 0.105, z: 0, sx: 1.2, sy: 1.0, sz: 1.0, color: FUR, color2: FUR2, grad: 0.3 }, 10, 7);
  fm.sphere(0.06, { x: 0.15, y: 0.085, z: 0.045, sx: 0.8, sy: 1.0, sz: 0.7, color: WHITE, grad: 0.2 }, 8, 6);     // the white chest
  for (const s of [-1, 1]) { fm.capsule(0.026, 0.06, { x: 0.2, y: 0.03, z: s * 0.04, rz: PI / 2, color: FUR, grad: 0.1 }, 3, 6); fm.sphere(0.03, { x: 0.255, y: 0.028, z: s * 0.04, sx: 1.1, sy: 0.8, sz: 0.9, color: WHITE, grad: 0.1 }, 7, 5); }
  for (const [x, k] of [[0.08, 1.0], [0.14, 0.9]]) fm.sphere(1, { x, y: 0.138, z: 0, sx: 0.012, sy: 0.07 * k, sz: 0.1 * k, color: STR, grad: 0 }, 6, 6);
  const front = part('front', fm, body, 0.1, 0.05, 0);
  front.children[0].position.set(-0.1, -0.05, 0);
  // ---- the head: round, two ears, a white muzzle and a pink nose, whiskers; eyes: shut lines and open eyes (shown by mood)
  const hm = new kit.Mesher();
  hm.sphere(0.068, { y: 0, sx: 1.05, sy: 0.9, sz: 1.0, color: FUR, color2: FUR2, grad: 0.2 }, 10, 7);
  for (const s of [-1, 1]) {
    hm.cone(0.03, 0.05, 4, { x: s * 0.043, y: 0.062, z: -0.005, rz: -s * 0.35, color: FUR, grad: 0.1 }); hm.cone(0.018, 0.03, 4, { x: s * 0.043, y: 0.058, z: 0.006, rz: -s * 0.35, color: PINK, grad: 0 });
    hm.rod([s * 0.03, 0.02, 0.06], [s * 0.11, 0.025, 0.075], 0.0012, { color: 0xf4efe2, seg: 3, grad: 0 }); hm.rod([s * 0.03, 0.005, 0.062], [s * 0.11, -0.012, 0.08], 0.0012, { color: 0xf4efe2, seg: 3, grad: 0 });
  }
  hm.sphere(0.03, { y: -0.02, z: 0.05, sx: 1.3, sy: 0.8, sz: 0.8, color: WHITE, grad: 0.1 }, 8, 6);
  hm.sphere(0.011, { y: -0.004, z: 0.073, sx: 1.2, sy: 0.8, color: PINK, grad: 0 }, 5, 4);
  for (const x of [-0.015, 0, 0.015]) hm.box(0.004, 0.026, 0.004, { x: x * 1.0, y: 0.05, z: 0.058, color: STR, grad: 0 });   // the forehead stripes
  const head = part('head', hm, front, 0.13, 0.08, 0.005);
  const lines = new kit.Mesher(), opens = new kit.Mesher(), pupils = new kit.Mesher();
  const eyeX = [-0.03, 0.03];
  for (const x of eyeX) { lines.box(0.026, 0.004, 0.004, { x, y: 0.014, z: 0.064, rz: x < 0 ? -0.2 : 0.2, color: 0x2a1c12, grad: 0 }); }
  const closed = Object.assign(new THREE.Mesh(lines.build(), mat), { name: 'eyesShut' }); head.add(closed);
  const openEye = new kit.Mesher(); openEye.sphere(0.015, { x: 0.03, y: 0.014, z: 0.058, sx: 1.0, sy: 0.9, sz: 0.5, color: 0xcfd24a, grad: 0 }, 7, 5); openEye.box(0.004, 0.022, 0.004, { x: 0.03, y: 0.014, z: 0.066, color: 0x111111, grad: 0 });
  const open = Object.assign(new THREE.Mesh(openEye.build(), mat), { name: 'eyeOpen' }); head.add(open);
  const shutLeft = new kit.Mesher(); shutLeft.box(0.026, 0.004, 0.004, { x: -0.03, y: 0.014, z: 0.064, rz: -0.2, color: 0x2a1c12, grad: 0 });
  // the eye mesh sets: 'shut' shows both lines; 'one' shows the left line and the right open eye
  const shutRight = Object.assign(new THREE.Mesh((() => { const q = new kit.Mesher(); q.box(0.026, 0.004, 0.004, { x: 0.03, y: 0.014, z: 0.064, rz: 0.2, color: 0x2a1c12, grad: 0 }); return q.build(); })(), mat), { name: 'eyeShutR' });
  closed.geometry.dispose(); closed.geometry = shutLeft.build(); head.add(shutRight);
  // ---- the moods, eased
  const S = { headPitch: 0.3, headYaw: 0.25, frontZ: 0, frontY: 0, rearZ: 0, pawX: 0, tail: 0.02, breath: 0.012 };
  const MOODS = {
    sleep: { headPitch: 0.34, headYaw: 0.3, frontZ: 0, frontY: 0, rearZ: 0, pawX: 0, tail: 0.04, breath: 0.014, open: false },
    eye: { headPitch: -0.12, headYaw: 0.15, frontZ: 0.05, frontY: 0, rearZ: 0, pawX: 0, tail: 0.12, breath: 0.01, open: true },
    stretch: { headPitch: 0.5, headYaw: 0.1, frontZ: -0.2, frontY: 0.05, rearZ: -0.1, pawX: 0.11, tail: 0.3, breath: 0.03, open: false },
  };
  let target = MOODS.sleep, t = 0, mood = 'sleep';
  const apply = () => {
    head.rotation.set(S.headPitch, S.headYaw, 0); front.rotation.z = S.frontZ; front.position.y = 0.05 + S.frontY; rear.rotation.z = S.rearZ;
    front.scale.y = 1 + Math.sin(t * 1.6) * S.breath; rear.scale.y = 1 + Math.sin(t * 1.6 + 0.4) * S.breath * 0.7;
  };
  g.userData.setMood = (m2) => { if (MOODS[m2]) { target = MOODS[m2]; mood = m2; } open.visible = !!target.open; shutRight.visible = !target.open; };
  g.userData.mood = () => mood;
  g.userData.update = (dt) => {
    t += dt; const k = 1 - Math.exp(-5 * dt);
    for (const key of Object.keys(S)) S[key] += (target[key] - S[key]) * k;
    apply();
    // the tail's tip drifts side to side, the tail rod itself is in the rear's mesh: swing the whole rear's z a hair
  };
  g.userData.setMood('sleep'); apply();
  return g;
}

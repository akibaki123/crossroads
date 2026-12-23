// C / clock: a cuckoo clock, 0.4 x 0.1 x 0.5, origin at the middle of the back plate (the plate is the house's back), faces +z.
// A carved little house under a steep roof with leaf edging, a round white dial with twelve marks, two black spade hands
// (`hourHand`, `minuteHand`: they point up at rotation.z = 0 and pivot on their own origin), a bird door under the gable that
// pops open every 24 s for a few seconds with a yellow bird on a stick, two pine-cone weights on chains, and a pendulum that swings.
import { PI, ext, shade } from './util.js';

const WD = 0x6a3a1c, WD2 = 0x8a5228, GOLD = 0xd0a840;

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'clock_c'; g.scale.setScalar(0.85);   // drawn 0.45 wide; at 0.85 it is inside 0.4 x 0.1 x 0.5
  const m = new kit.Mesher();
  // the house: back plate, front, side posts, the roof with its two boards and the gable, a rounded base
  ext(m, -0.15, -0.13, -0.005, 0.15, 0.13, 0.005, { color: 0x3a2010, grad: 0 });
  ext(m, -0.15, -0.13, 0.005, 0.15, 0.1, 0.07, { color: WD, color2: WD2, grad: 0.25 });
  ext(m, -0.16, -0.14, 0.0, 0.16, -0.12, 0.075, { color: shade(WD, 0.8), grad: 0.2 });
  m.cyl(0.14, 0.14, 0.012, 3, { x: 0, y: 0.107, z: 0.04, rx: PI / 2, rz: PI, sy: 0.43, color: shade(WD, 0.9), grad: 0.1 });   // the gable's triangle (front)
  for (const sg of [-1, 1]) {
    const a = 0.62;
    m.box(0.26, 0.014, 0.1, { x: sg * 0.1, y: 0.18, z: 0.045, rz: -sg * a, color: shade(WD, 0.75), color2: WD2, grad: 0.2 });
    m.box(0.012, 0.008, 0.1, { x: sg * 0.205, y: 0.114, z: 0.045, rz: -sg * a, color: shade(WD, 0.6), grad: 0 });
    for (let i = 0; i < 4; i++) m.sphere(0.014, { x: sg * (0.07 + i * 0.045), y: 0.215 - i * 0.034 - 0.036, z: 0.098, sx: 1.3, sy: 0.55, sz: 0.5, rz: -sg * a, color: 0x4a6a2a, color2: 0x7a9a3a, grad: 0.1 }, 6, 4);  // carved leaves along the edge
  }
  m.cone(0.012, 0.03, 5, { x: 0, y: 0.27 - 0.004, z: 0.045, color: GOLD }); void 0;
  // the dial: ring, white face, twelve marks
  const cy = -0.025, cz = 0.071;
  m.cyl(0.082, 0.082, 0.012, 22, { y: cy, z: cz, rx: PI / 2, color: GOLD, color2: 0xf0d070, grad: 0.2 }); m.cyl(0.072, 0.072, 0.008, 22, { y: cy, z: cz + 0.004, rx: PI / 2, color: 0xf4ecd4, grad: 0.05 });
  for (let k = 0; k < 12; k++) { const a = k * PI / 6, r = 0.058, big = k % 3 === 0; m.box(big ? 0.012 : 0.006, big ? 0.014 : 0.008, 0.004, { x: Math.sin(a) * r, y: cy + Math.cos(a) * r, z: cz + 0.009, rz: -a, color: 0x2a1a10, grad: 0 }); }
  // the bird's door (the door itself is a mesh below), a window frame in the gable
  ext(m, -0.032, 0.055, 0.068, 0.032, 0.12, 0.074, { color: shade(WD, 0.55), grad: 0 });
  // the weights on chains, and the nail they hang from
  for (const sg of [-1, 1]) {
    for (let i = 0; i < 5; i++) m.sphere(0.004, { x: sg * 0.09, y: -0.15 - i * 0.012, z: 0.02, color: 0xc8c8c0, grad: 0 }, 4, 3);
    m.cone(0.03, 0.075, 7, { x: sg * 0.09, y: -0.22, z: 0.02, rx: PI, color: 0x6a4a28, color2: 0x8a6a3a, grad: 0.2 });
    for (let r = 0; r < 3; r++) m.torus(0.026 - r * 0.0065, 0.0045, { x: sg * 0.09, y: -0.19 - r * 0.026, z: 0.02, rx: PI / 2, color: 0x4a3018 }, 3, 8);
  }
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'clock_house' }));
  // hands: separate meshes, pointing up from their own origin
  const hand = (len, w, col) => { const h = new kit.Mesher(); h.box(w, len, 0.004, { y: len / 2, color: col, grad: 0 }); h.cone(w * 1.1, len * 0.25, 3, { y: len + len * 0.1, color: col, grad: 0 }); h.cyl(w * 1.3, w * 1.3, 0.004, 8, { y: -len * 0.05, rx: PI / 2, color: col, grad: 0 }); return h; };
  const hh = new THREE.Group(); hh.name = 'hourHand'; hh.position.set(0, cy, cz + 0.014); hh.add(new THREE.Mesh(hand(0.036, 0.007, 0x1a1008).build(), kit.basic()));
  const mh = new THREE.Group(); mh.name = 'minuteHand'; mh.position.set(0, cy, cz + 0.018); mh.add(new THREE.Mesh(hand(0.056, 0.005, 0x1a1008).build(), kit.basic()));
  g.add(hh, mh);
  const hub = new kit.Mesher(); hub.sphere(0.007, { y: cy, z: cz + 0.021, color: GOLD, grad: 0 }, 6, 4); g.add(new THREE.Mesh(hub.build(), kit.basic()));
  // the bird: a yellow lump with a red beak on a stick, behind the door; the door: two small leaves that open
  const bm = new kit.Mesher(); bm.sphere(0.02, { y: 0, sx: 1, sy: 0.85, sz: 1.2, color: 0xf0c830, color2: 0xf8e060, grad: 0.2 }, 8, 6); bm.sphere(0.013, { y: 0.017, z: 0.014, color: 0xf0c830 }, 6, 5); bm.cone(0.006, 0.02, 4, { y: 0.017, z: 0.03, rx: PI / 2, color: 0xd83a20 }); bm.sphere(0.003, { x: 0.006, y: 0.022, z: 0.022, color: 0 }, 4, 3); bm.sphere(0.003, { x: -0.006, y: 0.022, z: 0.022, color: 0 }, 4, 3); bm.box(0.003, 0.04, 0.003, { y: -0.03, z: -0.004, color: 0x3a2010 });
  const bird = new THREE.Mesh(bm.build(), kit.lambert()); bird.position.set(0, 0.073, 0.012); g.add(bird);
  const dm = new kit.Mesher(); dm.box(0.032, 0.06, 0.006, { x: 0.016, y: 0, color: shade(WD, 0.7), color2: WD, grad: 0.2 });
  const dg = dm.build(), doorL = new THREE.Mesh(dg, kit.lambert()), doorR = new THREE.Mesh(dg.clone(), kit.lambert());
  doorL.position.set(-0.032, 0.0875, 0.077); doorR.position.set(0.032, 0.0875, 0.077); doorR.scale.x = -1; g.add(doorL, doorR);
  // the pendulum, from the base of the house: a rod and a brass leaf
  const pm = new kit.Mesher(); pm.box(0.004, 0.11, 0.004, { y: -0.055, color: 0x3a2a1a, grad: 0 }); pm.cyl(0.03, 0.03, 0.008, 14, { y: -0.12, rx: PI / 2, color: GOLD, color2: 0xf0d070, grad: 0.2 }); pm.sphere(0.012, { y: -0.12, z: 0.006, color: 0xb88a30 }, 6, 4);
  const pend = new THREE.Mesh(pm.build(), kit.lambert()); pend.position.set(0, -0.13, 0.03); g.add(pend);
  let t = 0;
  g.userData.update = (dt) => {
    t += dt; pend.rotation.z = Math.sin(t * 5.6) * 0.3;
    const c = t % 24, open = c > 20 && c < 23.2 ? Math.min(1, Math.min(c - 20, 23.2 - c) * 3) : 0;
    doorL.rotation.y = -open * 1.4; doorR.rotation.y = open * 1.4; bird.position.z = 0.012 + open * 0.045; bird.position.y = 0.073 + Math.sin(t * 30) * 0.001 * open;
  };
  return g;
}

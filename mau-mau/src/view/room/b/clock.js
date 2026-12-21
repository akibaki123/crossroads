// B / clock: a chunky cuckoo-style wall clock: a little wooden house with a fat shingled roof, a cream face with big ticks, a cuckoo door with
// the bird's head and beak out, two pine-cone weights on chains and a swinging pendulum. Origin: the centre of the back plate = the middle of
// the face. Faces +z. About 0.40 x 0.10 x 0.50. Markers `hourHand` and `minuteHand`: groups at the face's centre whose Mesh child points
// UP (+y) at rotation.z = 0; the foundation turns them (clockwise = negative rotation.z). userData.update swings the pendulum and weights.
import { PI, TAU, PAL, mix } from './util.js';

export function buildClock(THREE, kit) {
  const { Mesher, lambert } = kit;
  const g = new THREE.Group(); g.name = 'clock';
  const m = new Mesher(), sw = new Mesher();
  const WD = 0x8a4a26, WDH = 0xb26a3a, WDL = 0x5a2c16, BR = PAL.brass, FACE = 0xf6ecd0;
  const wd = (c = WD, o = {}) => ({ color: c, color2: mix(c, 0xffffff, 0.16), grad: 0.3, ...o });
  // the house: body y -0.16..0.12 (0.28 tall), 0.30 wide, 0.07 deep from the back plate
  m.box(0.3, 0.28, 0.06, { y: -0.02, z: 0.03, ...wd() });
  m.box(0.34, 0.03, 0.07, { y: -0.17, z: 0.035, ...wd(WDL) });                                         // the base board
  // the fat roof: two slabs meeting at the top, overhanging, with shingle stripes in two reds
  for (const s of [-1, 1]) {
    m.box(0.27, 0.035, 0.1, { x: s * 0.095, y: 0.195, z: 0.04, rz: s * -0.72, color: 0xa8302a, color2: 0xd8503a, grad: 0.3 });
    for (let k = 0; k < 3; k++) m.box(0.02, 0.04, 0.104, { x: s * (0.04 + k * 0.07), y: 0.215 - k * 0.055, z: 0.04, rz: s * -0.72, color: 0x6a1a18, grad: 0 });
  }
  m.box(0.04, 0.04, 0.1, { y: 0.285, z: 0.04, rz: PI / 4, color: 0xd8503a, grad: 0.2 });
  m.box(0.26, 0.05, 0.075, { y: 0.115, z: 0.04, ...wd(WDL) });                                         // the eaves
  // the face: a fat cream dial in a thick rim, twelve chunky ticks, a red centre cap
  const fz = 0.06;
  m.cyl(0.125, 0.125, 0.012, 20, { z: fz, rx: PI / 2, color: WDL, color2: WD, grad: 0.1 });
  m.cyl(0.108, 0.108, 0.014, 20, { z: fz + 0.001, rx: PI / 2, color: FACE, grad: 0 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, big = i % 3 === 0, r = 0.083; m.box(big ? 0.016 : 0.01, big ? 0.03 : 0.018, 0.006, { x: Math.sin(a) * r, y: Math.cos(a) * r, z: fz + 0.01, rz: -a, color: big ? 0xc42030 : 0x2a1a14, grad: 0 }); }
  // the cuckoo door in the gable, the bird's head and beak out of it
  m.box(0.07, 0.07, 0.01, { y: 0.19, z: 0.07, color: WDL, grad: 0 });
  m.sphere(0.028, { y: 0.19, z: 0.08, color: 0xe8c42a, color2: 0xfff070, grad: 0.1 }, 8, 6);
  m.cone(0.011, 0.04, 6, { y: 0.185, z: 0.1, rx: PI / 2, color: 0xe8603a, grad: 0 });
  for (const s of [-1, 1]) m.sphere(0.008, { x: s * 0.014, y: 0.2, z: 0.098, color: 0x1a1010, grad: 0 }, 5, 4);
  // little carved leaves and a hook at the bottom corners, brass studs
  for (const s of [-1, 1]) m.sphere(0.012, { x: s * 0.13, y: -0.15, z: 0.066, color: BR, grad: 0 }, 6, 4);
  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));

  // the swinging parts (their own group so update can move them): a pendulum on a rod and two pine-cone weights on chains
  const sg = new THREE.Group(); sg.position.set(0, -0.17, 0.045); g.add(sg);
  sw.rod([0, 0, 0], [0, -0.055, 0], 0.003, { color: 0xc8c8d0, seg: 3, grad: 0 });
  sw.cyl(0.026, 0.026, 0.008, 10, { y: -0.066, rx: PI / 2, color: BR, color2: 0xffe070, grad: 0 });
  sg.add(new THREE.Mesh(sw.build(), lambert({ side: THREE.DoubleSide })));
  const wgs = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.11, -0.17, 0.05); g.add(w);
    const wm = new Mesher(); wm.rod([0, 0, 0], [0, -0.025, 0], 0.003, { color: 0xc8c8d0, seg: 3, grad: 0 });
    wm.cone(0.022, 0.06, 7, { y: -0.055, rx: PI, color: 0x8a5a2a, color2: 0xc08a4a, grad: 0.3 }); wm.sphere(0.01, { y: -0.026, color: BR, grad: 0 }, 5, 4);
    for (let k = 0; k < 3; k++) wm.box(0.044 - k * 0.012, 0.006, 0.01, { y: -0.04 - k * 0.014, z: 0.02, color: 0x5a3a18, grad: 0 });
    w.add(new THREE.Mesh(wm.build(), lambert({ side: THREE.DoubleSide }))); wgs.push(w);
  }
  // the hands: tapered, chunky, with a counterweight tail and a spade on the hour hand
  const hand = (len, wid, col, spade) => {
    const h = new THREE.Group(), hm = new Mesher();
    hm.box(wid, len, 0.008, { y: len / 2 - 0.015, color: col, grad: 0 });
    hm.cone(wid * 0.75, 0.025, 4, { y: len + 0.0, color: col, grad: 0 });
    hm.box(wid * 1.4, 0.04, 0.008, { y: -0.03, color: col, grad: 0 });
    if (spade) hm.sphere(wid * 1.6, { y: len * 0.7, sz: 0.3, color: col, grad: 0 }, 6, 4);
    const mesh = new THREE.Mesh(hm.build(), lambert({ side: THREE.DoubleSide })); h.add(mesh); return h;
  };
  const hh = hand(0.055, 0.013, 0x1a1210, true); hh.name = 'hourHand'; hh.position.set(0, 0, fz + 0.015); g.add(hh);
  const mh = hand(0.085, 0.009, 0x1a1210, false); mh.name = 'minuteHand'; mh.position.set(0, 0, fz + 0.02); g.add(mh);
  const cap = new Mesher(); cap.sphere(0.012, { z: fz + 0.024, color: 0xc42030, grad: 0 }, 7, 5);
  g.add(new THREE.Mesh(cap.build(), lambert()));
  g.scale.setScalar(0.87);                  // as built 0.42 x 0.57: scaled into its 0.4 x 0.5
  let t = 0;
  g.userData.update = (dt) => { t += dt; sg.rotation.z = Math.sin(t * PI * 1.0) * 0.28; wgs.forEach((w, i) => { w.rotation.z = Math.sin(t * 0.7 + i * 2) * 0.04; }); };
  return g;
}

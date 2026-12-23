// THE PLACEHOLDERS (the room round, 20 Dec): the foundation's own version of every slot, letter 'p'. Plain boxes (the seats are the game's real
// ones, seat-kinds.js), so the room stands and works before any version lands, and a version that lacks a slot is shown by its placeholder.
// Same contract as a version: build(THREE, kit, opts) -> a piece facing +z; markers named as CONTRACT.md "Places" says.

import { PLACEHOLDER_SEAT } from '../seat-kinds.js';
import { stadiumCloth } from '../table-cloth.js';

const PI = Math.PI;
const mesh = (THREE, m, kit, matOpts) => new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide, ...matOpts }));
const marker = (THREE, name, x, y, z, userData) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); if (userData) Object.assign(o.userData, userData); return o; };

export const placeholders = {
  // ---- the room box: floor, ceiling, four walls (the camera is always inside), the window, the radiator, the red rugs (the door is its own slot since
  // the walls round); `radiatorTop` marks the middle of the radiator's top front edge (the socks hang there)
  shell(THREE, kit) {
    const m = new kit.Mesher(), W = 3, H = 2.6, wall = 0xd9c39a, g = new THREE.Group();
    m.plane(6, 6, { y: 0, rx: -PI / 2, color: 0x8a5a36, grad: 0 });                       // the floor
    m.plane(6, 6, { y: H, rx: PI / 2, color: 0xeee4cc, grad: 0 });                         // the ceiling
    m.plane(6, H, { y: H / 2, z: -W, color: wall, grad: 0 });                              // north (faces +z)
    m.plane(6, H, { y: H / 2, z: W, ry: PI, color: wall, grad: 0 });                       // south
    m.plane(6, H, { y: H / 2, x: -W, ry: PI / 2, color: wall, grad: 0 });                  // west
    m.plane(6, H, { y: H / 2, x: W, ry: -PI / 2, color: wall, grad: 0 });                  // east
    m.box(3.4, 0.012, 2.6, { y: 0.008, color: 0x9e2a22, grad: 0 });                        // the floor rug under the table
    m.box(0.02, 1.4, 2.0, { x: -W + 0.012, y: 1.7, color: 0x9e2a22, grad: 0 });            // the hanging rug over the sofa (west)
    m.box(0.03, 1.35, 1.6, { x: W - 0.015, y: 1.525, color: 0x7aa6c8, grad: 0 });          // the window (east): sill 0.85, top 2.2
    m.box(0.12, 0.5, 1.4, { x: W - 0.07, y: 0.55, color: 0xf0ede4, grad: 0.1 });           // the radiator under it
    for (const dz of [-1, 1]) m.box(0.5, 1.0, 0.2, { x: W - 0.28, y: 1.35, z: dz * 1.05, color: 0xe8e0c8, grad: 0 }); // the curtains either side
    g.add(mesh(THREE, m, kit), marker(THREE, 'radiatorTop', W - 0.13, 0.8, 0)); g.getObjectByName('radiatorTop').rotation.y = -PI / 2; return g;
  },

  // ---- the wall unit: a low dark body, two glass towers and a niche for the TV up at the top; tvSpot on the niche's board (1.8 m), catSpot on the top
  wallunit(THREE, kit) {
    const m = new kit.Mesher(), D = 0.45, z = 0, dark = 0x4a2d1b, doors = 0x5e3a22, glass = 0x9fb3b8, g = new THREE.Group();
    m.box(3.2, 0.8, D, { y: 0.4, color: dark, grad: 0.15 });                               // the low cabinet along the whole width
    for (let i = -3; i <= 3; i++) m.box(0.02, 0.62, 0.02, { x: i * 0.4 + 0.2 - 0.2, y: 0.42, z: D / 2 + 0.005, color: 0x2e1a0f, grad: 0 });
    m.box(1.0, 1.5, D, { x: -1.1, y: 1.55, color: dark, grad: 0.15 });                     // the glass tower on the left
    m.box(0.86, 1.3, 0.02, { x: -1.1, y: 1.55, z: D / 2 + 0.005, color: glass, grad: 0 });
    m.box(0.5, 1.5, D, { x: 1.35, y: 1.55, color: dark, grad: 0.15 });                     // the tall end on the right
    m.box(1.7, 0.98, D, { x: 0.25, y: 1.29, color: doors, grad: 0.15 });                   // the doors under the TV's niche
    m.box(1.7, 0.02, D, { x: 0.25, y: 1.79, color: 0x2e1a0f, grad: 0 });                   // the TV's board (the niche is open between 1.8 and 2.3: the set stands over the heads)
    m.box(1.7, 0.5, 0.02, { x: 0.25, y: 2.05, z: -D / 2 + 0.02, color: 0x2a190e, grad: 0 });
    m.box(1.7, 0.04, D, { x: 0.25, y: 2.31, color: dark, grad: 0.15 });                     // the top over the niche
    g.add(mesh(THREE, m, kit), marker(THREE, 'tvSpot', 0.25, 1.8, 0), marker(THREE, 'catSpot', 0.85, 2.33, 0));
    return g;
  },

  // ---- the old CRT TV: a grey-brown box with a deep tube behind a dark screen
  tv(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.64, 0.5, 0.46, { y: 0.25, color: 0x6a5a48, grad: 0.15 });
    m.box(0.5, 0.4, 0.02, { x: -0.04, y: 0.26, z: 0.231, color: 0x14161a, grad: 0 });
    for (let i = 0; i < 2; i++) m.cyl(0.022, 0.022, 0.03, 8, { x: 0.27, y: 0.38 - i * 0.1, z: 0.235, rx: PI / 2, color: 0xc0b8a8, grad: 0 });
    g.add(mesh(THREE, m, kit), marker(THREE, 'screen', -0.04, 0.26, 0.245, { w: 0.46, h: 0.36 }));
    return g;
  },

  // ---- the green sofa
  sofa(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group(), c = 0x5f7f4c, c2 = 0x759a60;
    m.box(2.0, 0.28, 0.85, { y: 0.14, color: 0x3b2a1c, grad: 0.1 });
    m.box(1.7, 0.2, 0.74, { y: 0.38, z: 0.04, color: c, color2: c2, grad: 0.2 });
    m.box(2.0, 0.55, 0.22, { y: 0.62, z: -0.31, color: c, color2: c2, grad: 0.2 });
    for (const s of [-1, 1]) m.box(0.2, 0.34, 0.85, { x: s * 0.9, y: 0.45, color: c, color2: c2, grad: 0.2 });
    g.add(mesh(THREE, m, kit)); return g;
  },

  // ---- the seats: the game's real ones (seat-kinds.js)
  kitchen: (THREE, kit, o = {}) => PLACEHOLDER_SEAT.kitchen(o.variant | 0),
  stool: () => PLACEHOLDER_SEAT.stool(),
  armchair: () => PLACEHOLDER_SEAT.armchair(),
  garden: () => PLACEHOLDER_SEAT.garden(),

  // ---- the lamps: `ceiling` (three small shades on arms, a cord up) and `floor` (a pole and one shade); the bulbs glow
  lamps(THREE, kit) {
    const out = new THREE.Group(), glow = (x, y, z, r, c) => new kit.Mesher().sphere(r, { x, y, z, color: c, grad: 0 });
    const ceil = new THREE.Group(); ceil.name = 'ceiling';
    { const m = new kit.Mesher(), b = new kit.Mesher();
      m.cyl(0.006, 0.006, 0.7, 5, { y: 0.65, color: 0x2a2a28, grad: 0 });
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2, x = Math.sin(a) * 0.26, z = Math.cos(a) * 0.26;
        m.rod([0, 0.3, 0], [x, 0.22, z], 0.008, { color: 0x2a2a28, grad: 0 });
        m.cone(0.13, 0.17, 12, { x, y: 0.14, z, color: 0xe8c890, color2: 0xf4dca8, grad: 0 }); b.sphere(0.035, { x, y: 0.06, z, color: 0xfff0c0, grad: 0 }); }
      ceil.add(mesh(THREE, m, kit), new THREE.Mesh(b.build(), kit.basic()), marker(THREE, 'ceilingLight', 0, 0.1, 0)); }
    const fl = new THREE.Group(); fl.name = 'floor';
    { const m = new kit.Mesher(), b = new kit.Mesher();
      m.cyl(0.16, 0.18, 0.03, 12, { y: 0.015, color: 0x2a2a28, grad: 0 }); m.cyl(0.012, 0.012, 1.4, 6, { y: 0.72, color: 0x3a2a1c, grad: 0 });
      m.cyl(0.1, 0.19, 0.28, 12, { y: 1.5, color: 0xe8c890, color2: 0xf4dca8, grad: 0 }); b.sphere(0.04, { y: 1.45, color: 0xfff0c0, grad: 0 });
      fl.add(mesh(THREE, m, kit), new THREE.Mesh(b.build(), kit.basic()), marker(THREE, 'floorLight', 0, 1.45, 0)); }
    out.add(ceil, fl); return out;
  },

  // ---- the frame: a dark wood plate with the picture's opening
  frame(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.4, 0.5, 0.03, { color: 0x4a2d1b, grad: 0.1 });
    g.add(mesh(THREE, m, kit), marker(THREE, 'picture', 0, 0, 0.017, { w: 0.3, h: 0.4 }));
    return g;
  },

  // ---- the clock: a round white face, two hands that the foundation turns
  clock(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.cyl(0.19, 0.19, 0.05, 20, { rx: PI / 2, color: 0x3a2a1c, grad: 0 }); m.cyl(0.165, 0.165, 0.052, 20, { rx: PI / 2, color: 0xf2ecdc, grad: 0 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; m.box(0.012, i % 3 ? 0.02 : 0.035, 0.01, { x: Math.sin(a) * 0.14, y: Math.cos(a) * 0.14, z: 0.027, rz: -a, color: 0x2a1a10, grad: 0 }); }
    g.add(mesh(THREE, m, kit));
    const hand = (name, len, w, z) => { const p = new THREE.Group(); p.name = name; const h = new kit.Mesher().box(w, len, 0.008, { y: len / 2 - 0.015, color: 0x1a1008, grad: 0 }); p.add(mesh(THREE, h, kit)); p.position.z = z; return p; };
    g.add(hand('hourHand', 0.09, 0.016, 0.03), hand('minuteHand', 0.13, 0.011, 0.034));
    return g;
  },

  // ---- the cat: a loaf with a head, ears and a tail; setMood lifts the head and stretches
  cat(THREE, kit) {
    const g = new THREE.Group(), fur = 0x9a7a5a, fur2 = 0xb99a74; g.scale.setScalar(0.75);
    const body = new kit.Mesher().sphere(0.15, { y: 0.1, sx: 1.5, sy: 0.7, sz: 1, color: fur, color2: fur2, grad: 0.2 }, 14, 10).capsule(0.035, 0.26, { x: -0.2, y: 0.045, z: 0.1, rz: PI / 2, rx: 0.5, color: fur, grad: 0.1 });
    const head = new THREE.Group(); head.position.set(0.19, 0.1, 0.02);
    head.add(mesh(THREE, new kit.Mesher().sphere(0.075, { color: fur, color2: fur2, grad: 0.15 }).cone(0.03, 0.06, 4, { x: -0.04, y: 0.07, color: fur, grad: 0 }).cone(0.03, 0.06, 4, { x: 0.04, y: 0.07, color: fur, grad: 0 }), kit));
    g.add(mesh(THREE, body, kit), head);
    let mood = 'sleep';
    g.userData.setMood = (m) => { mood = m; head.position.y = 0.1 + (m === 'eye' ? 0.05 : m === 'stretch' ? 0.02 : 0); head.rotation.z = m === 'sleep' ? -0.25 : 0; g.scale.x = m === 'stretch' ? 1.25 : 1; };
    g.userData.setMood('sleep');
    return g;
  },

  // ---- the table's cloth: the stadium's red gingham on its white plastic legs (the placeholder is the old look; the versions are the room's own)
  cloth() { return { dress: stadiumCloth, tris: 10300 }; },

  // ---- the evening: lamps on, the TV glowing (the look.js setPlace shape)
  mood() {
    return { look: {
      bg: 0x1a1008, fog: [0x2a1a10, 14, 60],
      hemi: [0xffe0b8, 0x8a5a38, 0.75], key: [0xffd8a0, 1.1], rim: [0xb8c8ff, 0.4], side: [0xffc890, 0.35], fill: [0xffe0c4, 3.5], pool: [0xffc98a, 5],
      motes: false, vig: [70, 40, 30], exposure: 1.0,
    }, lights: null };
  },

  // ======================================================================== the walls round (21 Dec): the new slots' placeholders, plain boxes
  // ---- the door: closed, with its casing, on the plain wall; the bag of bags on its handle. Origin: the casing's bottom centre on the floor
  door(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(1.2, 2.2, 0.04, { y: 1.1, z: 0.02, color: 0xe8e2d0, grad: 0 });                  // the casing
    m.box(0.92, 2.05, 0.05, { y: 1.04, z: 0.05, color: 0xd8cfb6, grad: 0.05 });            // the leaf
    m.sphere(0.03, { x: 0.36, y: 1.0, z: 0.1, color: 0xb89a50, grad: 0 });                 // the handle
    m.box(0.22, 0.3, 0.1, { x: 0.36, y: 0.78, z: 0.13, color: 0xf4f0e6, grad: 0.1 });       // the bag of bags
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- the old computer on its desk: a CRT, a beige box, a keyboard; `screen` on the glass. Origin: the desk's footprint centre on the floor
  pc(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group(), beige = 0xd8ceb0;
    m.box(1.2, 0.04, 0.65, { y: 0.74, color: 0x6a4a2e, grad: 0 });                         // the desk top
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(0.05, 0.72, 0.05, { x: sx * 0.55, y: 0.36, z: sz * 0.28, color: 0x4a321e, grad: 0 });
    m.box(0.42, 0.14, 0.4, { x: -0.3, y: 0.83, z: -0.05, color: beige, grad: 0.1 });       // the box
    m.box(0.4, 0.36, 0.38, { x: -0.3, y: 1.08, z: -0.06, color: beige, grad: 0.1 });       // the CRT
    m.box(0.32, 0.25, 0.01, { x: -0.3, y: 1.09, z: 0.135, color: 0x1a2a22, grad: 0 });
    m.box(0.45, 0.03, 0.16, { x: -0.25, y: 0.775, z: 0.22, color: beige, grad: 0 });        // the keyboard
    g.add(mesh(THREE, m, kit), marker(THREE, 'screen', -0.3, 1.09, 0.142, { w: 0.3, h: 0.23 })); return g;
  },
  // ---- the wood stove: a black box, a little fire window, a kettle, the pipe up and back (-z). Origin: its footprint centre on the floor
  stove(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.55, 0.85, 0.5, { y: 0.425, z: 0.1, color: 0x2a2826, grad: 0.1 });
    m.box(0.16, 0.1, 0.01, { y: 0.55, z: 0.355, color: 0xff7a20, grad: 0 });               // the fire's window (emissive by colour only: the placeholder is lit)
    m.cyl(0.08, 0.1, 0.14, 10, { y: 0.92, z: 0.15, color: 0x8a8478, grad: 0 });             // the kettle
    m.cyl(0.06, 0.06, 1.4, 8, { y: 1.55, z: -0.05, color: 0x1e1c1a, grad: 0 });             // the pipe up ...
    m.cyl(0.06, 0.06, 0.4, 8, { y: 2.25, z: -0.25, rx: PI / 2, color: 0x1e1c1a, grad: 0 }); // ... and back into the wall
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- the souvenir plates' shelf with a crystal bowl. Origin: the back plate's centre
  plates(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.85, 0.03, 0.18, { y: -0.2, z: 0.09, color: 0x5a3a22, grad: 0 });
    for (const x of [-0.27, 0, 0.27]) m.cyl(0.11, 0.11, 0.015, 16, { x, y: 0.0, z: 0.04, rx: PI / 2 - 0.15, color: 0xf2ecdc, grad: 0 });
    m.sphere(0.07, { x: 0.3, y: -0.14, z: 0.09, sy: 0.6, color: 0xc8dce0, grad: 0 });
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- the antlers on a wooden plaque. Origin: the back plate's centre
  antlers(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.22, 0.28, 0.03, { z: 0.015, color: 0x5a3a22, grad: 0 });
    for (const s of [-1, 1]) { m.rod([0.03 * s, 0.05, 0.05], [0.25 * s, 0.25, 0.12], 0.015, { color: 0xd8c8a8, grad: 0 }); m.rod([0.15 * s, 0.15, 0.09], [0.12 * s, 0.27, 0.13], 0.01, { color: 0xd8c8a8, grad: 0 }); }
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- two football scarves pinned up: red-white and black-white stripes. Origin: the back's centre
  scarves(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    for (let i = 0; i < 10; i++) { m.box(0.06, 0.18, 0.01, { x: -0.65 + i * 0.065, y: 0.12, z: 0.01, color: i % 2 ? 0xffffff : 0xc81e24, grad: 0 }); m.box(0.06, 0.18, 0.01, { x: 0.065 + i * 0.065, y: -0.08, z: 0.01, color: i % 2 ? 0xffffff : 0x1a1a1a, grad: 0 }); }
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- the shop's wall calendar. Origin: the centre of its back
  calendar(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.32, 0.22, 0.01, { y: 0.12, z: 0.005, color: 0x7aa0c8, grad: 0 }); m.box(0.32, 0.24, 0.01, { y: -0.12, z: 0.005, color: 0xf6f2e8, grad: 0 });
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- the little phone table, a rotary phone and a phone book; `handset` on the receiver. Origin: the footprint centre on the floor
  phone(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.box(0.45, 0.03, 0.35, { y: 0.7, color: 0x6a4a2e, grad: 0 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(0.03, 0.69, 0.03, { x: sx * 0.19, y: 0.345, z: sz * 0.14, color: 0x4a321e, grad: 0 });
    m.box(0.2, 0.09, 0.22, { x: 0.05, y: 0.76, color: 0xc8a020, grad: 0.1 }); m.box(0.18, 0.045, 0.24, { x: -0.13, y: 0.738, color: 0xe8d8a0, grad: 0 });
    const hs = new THREE.Object3D(); hs.name = 'handset'; hs.position.set(0.05, 0.83, 0);
    m.capsule(0.022, 0.16, { x: 0.05, y: 0.83, rz: PI / 2, color: 0xc8a020, grad: 0 });
    g.add(mesh(THREE, m, kit), hs); return g;
  },
  // ---- a row of guests' slippers. Origin: the row's centre on the floor
  slippers(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group(), cs = [0x8a3a30, 0x3a5a8a, 0x6a6a5a];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m.box(0.09, 0.05, 0.26, { x: -0.3 + i * 0.3 + s * 0.055, y: 0.025, color: cs[i], grad: 0 });
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- socks and a dishcloth over the radiator's top. Origin: the middle of the line where they hang over its top front edge
  socks(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    for (const [x, c] of [[-0.25, 0x2a4a8a], [-0.08, 0xd84a4a], [0.2, 0xf0e8d8]]) { m.box(0.1, 0.02, 0.1, { x, y: 0.01, z: -0.05, color: c, grad: 0 }); m.box(0.1, 0.2, 0.02, { x, y: -0.1, z: 0.01, color: c, grad: 0 }); }
    g.add(mesh(THREE, m, kit)); return g;
  },
  // ---- one crocheted doily, lying flat. Origin: its centre, on what it lies on
  doily(THREE, kit) {
    const m = new kit.Mesher(), g = new THREE.Group();
    m.cyl(0.18, 0.18, 0.004, 24, { y: 0.002, color: 0xf6f2e6, grad: 0 });
    g.add(mesh(THREE, m, kit)); return g;
  },
};

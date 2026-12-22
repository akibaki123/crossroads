// C / slippers (walls round): a row of the guests' slippers (papuce), 0.9 x 0.3 x 0.15, origin the row's centre on the floor, toes toward +z (into the
// room, where the guest steps in from the door). Four pairs, each its own character: a man's brown plaid felt with a fur cuff, fluffy pink with a
// pompom, blue-striped towelling open-toed, red leather with a bow; one of the blue ones has been kicked off and points the wrong way, the pairs a little crooked.
import { PI, shade, frame } from './util.js';

function slipper(m, x, z, ry, kind) {
  const g = frame(m, x, 0, z, ry);
  const o = (a) => a;
  const sole = { 0: 0x2a2018, 1: 0xf0e6e8, 2: 0xe8e0d0, 3: 0x3a1a14 }[kind];
  // the sole: an ellipse, a little thick
  g.cyl(0.05, 0.05, 0.016, 12, o({ x: 0, y: 0.008, z: 0.0, sz: 2.5, color: sole, grad: 0 }));
  if (kind === 0) {   // man's brown plaid felt with a fur cuff
    g.sphere(0.052, o({ x: 0, y: 0.04, z: 0.065, sx: 1.0, sy: 0.95, sz: 1.35, color: 0x7a5a3a, color2: 0x8e6a44, grad: 0.2 }), 10, 6);
    for (const [dz, c] of [[0.04, 0x4a2a1a], [0.085, 0x4a2a1a]]) g.box(0.1, 0.006, 0.008, o({ x: 0, y: 0.075, z: dz, color: c, grad: 0 }));
    for (const dx of [-0.02, 0.02]) g.box(0.006, 0.006, 0.09, o({ x: dx, y: 0.085, z: 0.065, color: 0xb04a2a, grad: 0 }));
    g.box(0.1, 0.03, 0.03, o({ x: 0, y: 0.03, z: -0.085, color: 0x6a4a2e, grad: 0.1 })); g.sphere(0.032, o({ x: 0, y: 0.04, z: -0.095, sx: 1.4, sy: 0.55, sz: 0.65, color: 0xe6dcc4, grad: 0.1 }), 8, 5);   // the heel counter and the fur
  } else if (kind === 1) {   // fluffy pink with a pompom
    g.sphere(0.056, o({ x: 0, y: 0.05, z: 0.055, sx: 1.0, sy: 1.0, sz: 1.5, color: 0xe69ab4, color2: 0xf4bcd0, grad: 0.15 }), 9, 6);
    for (let i = 0; i < 5; i++) g.sphere(0.02, o({ x: Math.sin(i * 2.2) * 0.04, y: 0.09, z: 0.01 + i * 0.03, color: 0xf6c4d6, grad: 0 }), 5, 3);   // tufts
    g.sphere(0.024, o({ x: 0, y: 0.11, z: 0.1, color: 0xfff0f4, color2: 0xffffff, grad: 0.1 }), 7, 5);
    g.sphere(0.04, o({ x: 0, y: 0.03, z: -0.09, sx: 1.2, sy: 0.7, sz: 0.7, color: 0xe69ab4, grad: 0.15 }), 7, 5);
  } else if (kind === 2) {   // blue-striped towelling, open toe: a strap over the instep
    for (let i = 0; i < 5; i++) g.box(0.098, 0.022, 0.016, o({ x: 0, y: 0.03 + (i % 2) * 0.0, z: 0.0 + i * 0.016 - 0.01, color: i % 2 ? 0xf0f0f4 : 0x3a62a8, grad: 0.1 }));
    g.sphere(0.05, o({ x: 0, y: 0.033, z: 0.04, sx: 1.0, sy: 0.9, sz: 1.0, color: 0x3a62a8, grad: 0.2 }), 8, 5);
    g.box(0.1, 0.028, 0.04, o({ x: 0, y: 0.03, z: -0.09, color: 0xf0f0f4, grad: 0.1 }));
  } else {   // red leather with a bow
    g.sphere(0.05, o({ x: 0, y: 0.045, z: 0.06, sx: 1.0, sy: 0.75, sz: 1.35, color: 0xb02a28, color2: 0xd04a44, grad: 0.3 }), 10, 6);
    g.box(0.1, 0.04, 0.03, o({ x: 0, y: 0.035, z: -0.085, color: 0xa02420, grad: 0.1 }));
    for (const sx of [-1, 1]) g.cone(0.016, 0.034, 4, o({ x: sx * 0.02, y: 0.092, z: 0.1, rz: -sx * PI / 2, color: 0x7a1414, grad: 0 })); g.sphere(0.01, o({ x: 0, y: 0.095, z: 0.1, color: 0xe8d070, grad: 0 }), 5, 3);
  }
  void shade;
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'slippers_c';
  const m = new kit.Mesher();
  // each pair: two slippers side by side, toes in, a little askew; pair centres at -0.33, -0.11, 0.11, 0.33
  const pairs = [[-0.33, 0, 0.08, -0.06], [-0.11, 1, -0.1, 0.12], [0.11, 2, 0.05, 0.0], [0.33, 3, -0.07, 0.1]];
  for (const [cx, kind, ra, rb] of pairs) {
    slipper(m, cx - 0.052, 0.0, ra, kind);
    if (kind === 2) slipper(m, cx + 0.06, -0.01, 2.5, kind); else slipper(m, cx + 0.052, 0.005, rb, kind);
  }
  const me = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); me.name = 'slippers'; g.add(me);
  return g;
}

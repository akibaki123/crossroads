// B / wallunit: the dark walnut "elementi" wall unit, 3.2 wide, 0.5 deep, 2.34 high, in four bays: a glass vitrine of crystal and teacups,
// the middle with the photo niche below and the TV niche up at the top (the set stands at 1.8 m: over the heads of the players, so the whole
// picture is seen from every seat: room/sight.js), the right with the hi-fi and folded towels, and a tall wardrobe. Chunky doors with a
// raised panel, big brass ring pulls, a couple of doors hanging a hair crooked. Origin: footprint centre on the floor, faces +z.
// Markers: tvSpot (on the top niche's board), catSpot (on top, over the right bays). One wood mesh and one glass mesh.
import { PI, TAU, PAL, mix } from './util.js';

export function buildWallunit(THREE, kit) {
  const { Mesher, lambert } = kit;
  const g = new THREE.Group(); g.name = 'wallunit';
  const m = new Mesher(), gl = new Mesher();
  const W = 0x4c2314, WHI = 0x6a3420, WLO = 0x30160c, BR = PAL.brass;
  const X0 = -1.6, X1 = 1.6, ZB = -0.25, ZF = 0.2, TOP = 2.30, LOW = 0.8, UP = 1.95, TVB = 1.796;   // TVB: the top of the TV's board
  // a flat doily: a disc and a ring of scallop discs, all single-sided circles lying face up (5 triangles each)
  const doily = (x, y, z, r, n) => { m.add(new THREE.CircleGeometry(r, 12), { x, y, z, rx: -PI / 2, color: 0xfaf0d8, grad: 0 }); for (let i = 0; i < n; i++) { const a = i / n * TAU; m.add(new THREE.CircleGeometry(r * 0.27, 5), { x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r * 0.8, rx: -PI / 2, color: 0xfaf0d8, grad: 0 }); } };
  const wood = (c = W, o = {}) => ({ color: c, color2: mix(c, 0xffffff, 0.1), grad: 0.3, ...o });

  // ------------------------------------------------ carcass
  m.box(3.2, 0.1, 0.4, { x: 0, y: 0.05, z: -0.04, ...wood(WLO) });                       // the plinth, set back
  m.box(3.2, TOP, 0.04, { x: 0, y: TOP / 2, z: ZB + 0.02, ...wood(WLO, { grad: 0.1 }) });       // the back
  m.box(3.2, 0.05, 0.46, { x: 0, y: TOP - 0.025, z: -0.02, ...wood(WHI, { grad: 0.15 }) });       // the top slab
  m.box(3.2, 0.035, 0.49, { x: 0, y: TOP + 0.0175, z: -0.005, ...wood(WHI, { grad: 0.1 }) });  // its overhanging lip
  for (const x of [X0, -0.8, 0.2, 1.0, X1]) m.box(0.04, TOP - 0.1, 0.45, { x: x + (x === X0 ? 0.02 : x === X1 ? -0.02 : 0), y: (TOP + 0.1) / 2 - 0.05 + 0.0, z: -0.025, ...wood(W) });
  const shelf = (xa, xb, y, d = 0.43) => m.box(xb - xa, 0.035, d, { x: (xa + xb) / 2, y, z: -0.03, ...wood(WHI, { grad: 0.2 }) });
  shelf(X0, X1, 0.12);                                                                       // the floor of the lower row
  shelf(X0, 0.2, LOW); shelf(0.2, X1, LOW);                                                  // the lower row's roof
  shelf(-0.8, 0.2, 1.5); shelf(0.2, 1.0, 1.35); shelf(0.2, 1.0, UP); shelf(-0.8, 0.2, TVB - 0.0175);   // the niches' shelves; the TV's board over the photo niche
  shelf(X0, -0.8, UP);                                                                      // above the vitrine
  m.box(0.76, 0.25, 0.01, { x: -1.2, y: 1.075, z: -0.215, color: 0xbfe0e8, grad: 0 });       // the vitrine's mirrored back (lit, pale)
  m.box(0.76, 1.1, 0.012, { x: -1.2, y: 1.38, z: -0.226, color: 0xc4dde4, color2: 0xe6f2f4, grad: 0.1 });

  // ------------------------------------------------ doors and pulls
  const pull = (x, y) => { m.box(0.075, 0.028, 0.014, { x, y, z: ZF + 0.04, color: BR, color2: 0xf0c860, grad: 0 }); m.plane(0.05, 0.07, { x, y, z: ZF + 0.0375, color: 0x2a1208, grad: 0 }); };
  const door = (x, y, w, h, o = {}) => {
    const z = ZF + 0.013, c = o.col || W, tilt = o.tilt || 0;
    m.box(w - 0.006, h - 0.006, 0.026, { x, y, z, rz: tilt, ...wood(c, { color2: mix(c, 0xffffff, 0.14), grad: 0.35 }) });
    const iw = w - 0.12, ih = h - 0.12;
    if (iw > 0.1 && ih > 0.1) {
      m.box(iw, ih, 0.012, { x, y, z: z + 0.016, rz: tilt, ...wood(mix(c, WHI, 0.35), { grad: 0.35 }) });
      m.plane(iw - 0.07, ih - 0.07, { x, y, z: z + 0.0225, rz: tilt, ...wood(mix(c, 0x000000, 0.14), { grad: 0.3 }) });
    }
    if (o.pull !== false) pull(x + (o.pullX ?? (w / 2 - 0.07)) * (o.pullSide || 1), o.pullY ?? y);
  };
  // lower row
  door(-1.4, 0.46, 0.4, 0.66, { pullX: 0.12, pullSide: 1 }); door(-1.0, 0.46, 0.4, 0.66, { pullX: 0.12, pullSide: -1 });
  door(-0.55, 0.46, 0.5, 0.66, { pullX: 0.14, pullSide: 1 }); door(-0.05, 0.46, 0.5, 0.66, { pullX: 0.14, pullSide: -1, tilt: 0.012 });
  for (const [y, tilt] of [[0.69, 0], [0.5, 0]]) door(0.6, y, 0.76, 0.17, { pullX: 0, pullSide: 1, tilt });     // two drawers
  door(0.4, 0.27, 0.36, 0.21, { pullX: 0.1 }); door(0.8, 0.27, 0.36, 0.21, { pullX: 0.1, pullSide: -1 });
  // the tall wardrobe
  door(1.3, 0.615, 0.56, 1.07, { pullX: 0.2, pullSide: -1, pullY: 0.9 }); door(1.3, 1.725, 0.56, 1.14, { pullX: 0.2, pullSide: -1, pullY: 1.5, tilt: -0.01 });
  // the top row
  door(-1.4, 2.12, 0.4, 0.34, { pullX: 0.12, pullY: 2.07 }); door(-1.0, 2.12, 0.4, 0.34, { pullX: 0.12, pullSide: -1, pullY: 2.07, tilt: 0.01 });   // (the middle is the open TV niche)
  door(0.4, 2.12, 0.4, 0.34, { pullX: 0.12, pullY: 2.07, tilt: -0.008 }); door(0.8, 2.12, 0.4, 0.34, { pullX: 0.12, pullSide: -1, pullY: 2.07 });
  // the vitrine's frame (the glass is a second mesh) and its lock
  const fz = ZF + 0.012;
  m.box(0.8, 0.04, 0.03, { x: -1.2, y: LOW + 0.02, z: fz, ...wood(W) }); m.box(0.8, 0.04, 0.03, { x: -1.2, y: UP - 0.02, z: fz, ...wood(W) });
  m.box(0.04, 1.15, 0.03, { x: -1.6 + 0.04, y: 1.375, z: fz, ...wood(W) }); m.box(0.04, 1.15, 0.03, { x: -0.8 - 0.02, y: 1.375, z: fz, ...wood(W) });
  m.box(0.03, 1.15, 0.03, { x: -1.2, y: 1.375, z: fz, ...wood(WHI) });                      // the door join
  m.sphere(0.022, { x: -1.215, y: 1.3, z: fz + 0.03, color: BR, grad: 0 }, 8, 6); m.sphere(0.022, { x: -1.185, y: 1.3, z: fz + 0.03, color: BR, grad: 0 }, 8, 6);
  gl.box(0.74, 1.09, 0.006, { x: -1.2, y: 1.375, z: fz + 0.01, color: 0xcfe8f2, grad: 0 });
  for (const y of [1.05, 1.34, 1.63]) gl.box(0.72, 0.014, 0.4, { x: -1.2, y, z: -0.02, color: 0xd8eef6, grad: 0 });   // glass shelves

  // ------------------------------------------------ in the vitrine: a teapot, cups on saucers, six crystal wine glasses, a dish of nothing
  const C = 0xe8f4f8, PORC = 0xf6efe0;
  const glass = (x, y, z, s = 1) => {
    m.cyl(0.03 * s, 0.03 * s, 0.006, 6, { x, y: y + 0.003, z, color: C, grad: 0 }); m.cyl(0.006 * s, 0.006 * s, 0.06 * s, 4, { x, y: y + 0.03 * s, z, color: C, grad: 0 });
    m.cyl(0.032 * s, 0.01 * s, 0.065 * s, 7, { x, y: y + 0.09 * s, z, color: C, color2: 0xffffff, grad: 0.15 });
  };
  for (let i = 0; i < 6; i++) glass(-1.46 + i * 0.12, 1.644, -0.02 + (i % 2) * 0.05, 1.2);
  for (let i = 0; i < 4; i++) { const x = -1.46 + i * 0.1 + (i > 2 ? 0.1 : 0), z = 0.02; m.cyl(0.04, 0.03, 0.008, 8, { x, y: 1.35, z, color: PORC, grad: 0 }); m.cyl(0.032, 0.022, 0.05, 8, { x, y: 1.38, z, color: PORC, color2: 0xffffff, grad: 0.2 }); m.box(0.014, 0.03, 0.008, { x: x + 0.04, y: 1.385, z, color: PORC, grad: 0 }); m.plane(0.06, 0.012, { x, y: 1.4, z: z + 0.031, color: 0x2a5aa8, grad: 0 }); }
  // the teapot: round body, a spout, a handle, a lid knob
  m.sphere(0.075, { x: -1.0, y: 1.104, z: 0.0, sy: 0.85, color: PORC, color2: 0xffffff, grad: 0.25 }, 9, 6); m.cyl(0.035, 0.04, 0.012, 8, { x: -1.0, y: 1.175, z: 0, color: 0x2a5aa8, grad: 0 }); m.sphere(0.015, { x: -1.0, y: 1.19, z: 0, color: PORC, grad: 0 }, 6, 5);
  m.rod([-0.93, 1.1, 0], [-0.88, 1.15, 0], 0.012, { color: PORC, seg: 5 }); m.box(0.012, 0.07, 0.014, { x: -1.08, y: 1.12, z: 0, color: PORC, grad: 0 });
  m.cyl(0.16, 0.12, 0.003, 10, { x: -1.32, y: 1.06, z: 0, color: PORC, grad: 0 }); m.sphere(0.065, { x: -1.32, y: 1.1, z: 0, sy: 0.9, color: PORC, color2: 0xffffff, grad: 0.3 }, 10, 7); m.cyl(0.03, 0.03, 0.012, 8, { x: -1.32, y: 1.155, z: 0, color: 0xc42030, grad: 0 });
  // the crystal dish of nothing, in the middle of the second shelf
  m.cyl(0.12, 0.06, 0.07, 12, { x: -1.2, y: 1.2, z: 0.0, color: C, color2: 0xffffff, grad: 0.15 }); m.cyl(0.06, 0.06, 0.02, 10, { x: -1.2, y: 1.15, z: 0, color: C, grad: 0 }); m.cyl(0.104, 0.052, 0.004, 12, { x: -1.2, y: 1.226, z: 0, color: 0xa8c8d4, grad: 0 });
  // ------------------------------------------------ TV niche: a doily on the shelf and the antenna's spot is the TV's own; the photo niche
  doily(-0.3, TVB + 0.0025, 0.0, 0.19, 10);                                                  // on the TV's board
  // the old TV's shelf: a crystal fruit bowl on a lace doily and a pair of old newspapers
  doily(-0.45, LOW + 0.0225, 0.02, 0.15, 9);
  m.cyl(0.011, 0.03, 0.05, 8, { x: -0.45, y: LOW + 0.0425, z: 0.02, color: C, grad: 0 }); m.cyl(0.13, 0.04, 0.075, 12, { x: -0.45, y: LOW + 0.105, z: 0.02, color: C, color2: 0xffffff, grad: 0.15 });
  for (let i = 0; i < 5; i++) m.sphere(0.034, { x: -0.45 + (i - 2) * 0.045, y: LOW + 0.155, z: 0.02 + (i % 2 - 0.5) * 0.06, color: [0xe84a3a, 0xf0c030, 0x6aa83a, 0xe8802a, 0xe84a3a][i], grad: 0.1 }, 6, 4);
  m.box(0.28, 0.02, 0.2, { x: -0.05, y: LOW + 0.0275, z: 0.04, ry: 0.15, color: 0xe8e2d0, grad: 0 }); m.box(0.27, 0.014, 0.19, { x: -0.04, y: LOW + 0.0445, z: 0.04, ry: -0.1, color: 0xd8d0b8, grad: 0 });
  // photo: a stout frame, a cartoon family of three round heads on a green hill (made up, not a real person)
  m.box(0.17, 0.21, 0.02, { x: -0.5, y: 1.62, z: 0.0, rx: -0.15, color: 0xc8962a, color2: 0xe8b840, grad: 0.2 });
  m.box(0.14, 0.18, 0.012, { x: -0.5, y: 1.621, z: 0.012, rx: -0.15, color: 0x8ac4e8, color2: 0xcce8f4, grad: 0 });
  m.sphere(0.06, { x: -0.5, y: 1.55, z: 0.0, sy: 0.55, sz: 0.2, rx: -0.15, color: 0x5aa83a, grad: 0 }, 8, 5);
  for (const [dx, dy, s, c] of [[-0.035, 1.6, 0.017, 0xf0b89a], [0.0, 1.64, 0.015, 0xf0b89a], [0.035, 1.6, 0.017, 0xf0b89a]]) { m.sphere(s, { x: -0.5 + dx, y: dy, z: 0.02, color: c, grad: 0 }, 6, 5); m.box(s * 1.2, s * 1.3, 0.004, { x: -0.5 + dx, y: dy - s * 1.9, z: 0.02, color: [0xc42030, 0x2a5aa8, 0xe8c42a][Math.round((dx + 0.035) / 0.035)], grad: 0 }); }
  // a green bottle with a cork, a vase of dried flowers
  m.cyl(0.032, 0.036, 0.17, 10, { x: -0.18, y: 1.595, z: -0.05, color: 0x2a7a3a, color2: 0x4aa05a, grad: 0.25 }); m.cyl(0.013, 0.032, 0.05, 10, { x: -0.18, y: 1.7, z: -0.05, color: 0x2a7a3a, grad: 0.2 }); m.cyl(0.012, 0.012, 0.02, 6, { x: -0.18, y: 1.735, z: -0.05, color: 0xd8b070, grad: 0 });
  m.cyl(0.04, 0.025, 0.11, 10, { x: -0.65, y: 1.57, z: 0.0, color: 0x2a5aa8, color2: 0x4a82c8, grad: 0.2 });
  for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.4; m.rod([-0.65, 1.62, 0], [-0.65 + Math.sin(a) * 0.17, 1.62 + Math.cos(a) * 0.17, 0.0], 0.004, { color: 0x8a6a2a, seg: 3 }); m.sphere(0.02, { x: -0.65 + Math.sin(a) * 0.17, y: 1.62 + Math.cos(a) * 0.17, z: 0.0, color: [0xe84a3a, 0xf0c030, 0xf06aa0][i % 3], grad: 0 }, 5, 4); }

  // ------------------------------------------------ the hi-fi: a boom box with two fat woofers, a cassette window, dials and an aerial
  const hx = 0.6, hy = 0.82;
  m.box(0.64, 0.24, 0.2, { x: hx, y: hy + 0.12, z: 0.0, color: 0x2a2a2e, color2: 0x4a4a52, grad: 0.3 });
  for (const sx of [-1, 1]) { m.cyl(0.085, 0.085, 0.01, 10, { x: hx + sx * 0.21, y: hy + 0.12, z: 0.103, rx: PI / 2, color: 0x9a9aa2, grad: 0 }); m.cyl(0.06, 0.05, 0.012, 10, { x: hx + sx * 0.21, y: hy + 0.12, z: 0.108, rx: PI / 2, color: 0x16161a, grad: 0 }); m.cyl(0.02, 0.02, 0.014, 8, { x: hx + sx * 0.21, y: hy + 0.12, z: 0.11, rx: PI / 2, color: 0xc8c8d0, grad: 0 }); }
  m.box(0.2, 0.1, 0.008, { x: hx, y: hy + 0.15, z: 0.102, color: 0x1a2a2a, grad: 0 }); m.box(0.17, 0.05, 0.004, { x: hx, y: hy + 0.155, z: 0.108, color: 0x6a9a8a, grad: 0 });
  for (let i = 0; i < 4; i++) m.cyl(0.014, 0.014, 0.012, 8, { x: hx - 0.085 + i * 0.057, y: hy + 0.065, z: 0.104, rx: PI / 2, color: i % 2 ? 0xd8d8e0 : 0xe84a3a, grad: 0 });
  m.box(0.22, 0.012, 0.014, { x: hx, y: hy + 0.215, z: 0.104, color: 0xe8c030, grad: 0 });
  m.rod([hx + 0.28, hy + 0.24, -0.06], [hx + 0.1, hy + 0.5, -0.09], 0.006, { color: 0xd8d8e0, seg: 4 });
  m.torus(0.04, 0.012, { x: hx, y: hy + 0.255, z: 0.0, rx: PI / 2, color: 0x2a2a2e, grad: 0 }, 4, 10);                       // the carry handle
  // a little stack of cassettes beside it
  for (let i = 0; i < 3; i++) m.box(0.1, 0.015, 0.065, { x: 0.93, y: 0.82 + 0.0075 + i * 0.015, z: 0.12, ry: 0.2 * i, color: [0xe84a3a, 0x3a7ac8, 0xf0c030][i], grad: 0 });

  // ------------------------------------------------ the folded towels: two stacks, six layers, every one a different colour and a slightly different fold
  const TW = [0xe84a6a, 0xf6efe0, 0x3aa89a, 0xf0b030, 0x7a5aa8, 0xe8603a];
  for (const [x0, n, w, off] of [[0.42, 5, 0.34, 0], [0.82, 4, 0.28, 2]]) for (let i = 0; i < n; i++) {
    const c = TW[(i + off) % TW.length], y = 1.375 + 0.0175 + 0.045 + i * 0.09, ox = ((i * 37) % 7 - 3) * 0.006, ry = ((i * 53) % 5 - 2) * 0.02;
    m.box(w, 0.075, 0.3, { x: x0 + ox, y, z: 0.03, ry, color: c, color2: mix(c, 0xffffff, 0.25), grad: 0.3 });
    m.cyl(0.0375, 0.0375, w, 5, { x: x0 + ox, y, z: 0.18, rz: PI / 2, ry: 0, color: mix(c, 0xffffff, 0.1), grad: 0 });          // the rolled fold at the front
    m.box(w - 0.04, 0.012, 0.012, { x: x0 + ox, y: y + 0.0, z: 0.22, color: mix(c, 0xffffff, 0.6), grad: 0 });                    // a stripe
  }
  // ------------------------------------------------ the top: a doily on each end (flat, nothing stands up: the cat lies on this top)
  for (const dx of [-1.3, 1.0]) doily(dx, TOP + 0.0375, -0.005, 0.18, 10);

  g.add(new THREE.Mesh(m.build(), lambert({ side: THREE.DoubleSide })));
  const glass_ = new THREE.Mesh(gl.build(), lambert({ transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); glass_.renderOrder = 3; g.add(glass_);
  const tv = new THREE.Object3D(); tv.name = 'tvSpot'; tv.position.set(-0.3, TVB + 0.004, 0.02); g.add(tv);
  const cat = new THREE.Object3D(); cat.name = 'catSpot'; cat.position.set(0.7, TOP + 0.035, 0.0); g.add(cat);
  return g;
}

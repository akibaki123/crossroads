// C / wallunit: the dark mahogany "elements" wall unit, 3.2 x 0.5 x 2.3 (+ what stands on top), origin on the floor, faces +z.
// Four sections: a lit glass cabinet (teapot, cups, six wine glasses, a ceramic duck), the middle with the photo shelf and a radio in the open bay,
// and the TV up in the top niche on a lace runner (its board at 1.79 m: over the heads of the players, so the whole picture is seen from every seat), the shelves (folded towels, a hi-fi with two speakers and a cassette deck), and a tall wardrobe whose door
// has a shirt sleeve caught in it. On top: jars of ajvar, a suitcase, plastic flowers. Markers: tvSpot, catSpot.
// Meshes: the wood (vertex colour), a glow (the cabinet's lit mirror, the hi-fi's lamps), the glass, the photo = 4.
import { PI, ext, shade, mix, tex } from './util.js';

const BODY = 0x5c2f20, PANEL = 0x6c3a28, DARK = 0x2a130c, INSIDE = 0x3c1d12, BRASS = 0xc9a24a;
const X0 = -1.6, X1 = 1.6, ZB = -0.25, ZF = 0.23;
const Y_PL = 0.08, Y_LOW = 0.85, Y_LOFT = 1.87, Y_TOP = 2.3, Y_TV = 1.79;   // Y_TV: the top of the TV's board (the room round, one-world rule: room/sight.js)

function family(x, w, h) {   // the photo: three invented cartoon faces in front of a blue-grey studio backdrop (nobody real)
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fb0c8'); g.addColorStop(1, '#5f86a6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const face = (cx, cy, r, hair, shirt) => {
    x.fillStyle = shirt; x.beginPath(); x.ellipse(cx, cy + r * 2.1, r * 1.4, r * 1.2, 0, 0, 7); x.fill();
    x.fillStyle = '#f0c8a0'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.fillStyle = hair; x.beginPath(); x.arc(cx, cy - r * 0.2, r * 1.05, PI, 0); x.fill();
    x.fillStyle = '#2a2018'; x.beginPath(); x.arc(cx - r * 0.35, cy, r * 0.09, 0, 7); x.arc(cx + r * 0.35, cy, r * 0.09, 0, 7); x.fill();
    x.strokeStyle = '#a04a3a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy + r * 0.2, r * 0.4, 0.2, PI - 0.2); x.stroke();
  };
  face(w * 0.5, h * 0.4, 20, '#3a2a1a', '#a03030'); face(w * 0.22, h * 0.5, 16, '#c8b050', '#3a7a5a'); face(w * 0.78, h * 0.5, 16, '#6a2a1a', '#d0a030');
  x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, h * 0.2); x.lineTo(w * 0.5, 0); x.stroke();
}

function door(m, x0, x1, y0, y1, o = {}) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  m.box(w - 0.004, h - 0.004, 0.02, { x: cx, y: cy, z: ZF - 0.01, color: BODY, color2: shade(BODY, 1.12), grad: 0.15 });
  const ins = Math.min(0.05, w * 0.12);
  m.box(w - ins * 2, h - ins * 2, 0.008, { x: cx, y: cy, z: ZF + 0.003, color: PANEL, color2: shade(PANEL, 1.15), grad: 0.1 });
  if (o.handle !== false) {
    const hx = o.hx ?? (o.side === 'L' ? x1 - 0.045 : x0 + 0.045), hy = o.hy ?? (y1 > 1.5 && y0 < 0.5 ? 0.95 : o.top ? y0 + 0.09 : y1 - 0.09);
    m.box(0.016, 0.09, 0.016, { x: hx, y: hy, z: ZF + 0.012, color: BRASS, grad: 0.2 });
  }
}
function wineGlass(m, x, y, z, k = 1) {
  const G = 0xdcecf0;
  m.cyl(0.016 * k, 0.016 * k, 0.003, 5, { x, y: y + 0.0015, z, color: G, grad: 0 });
  m.cyl(0.0035 * k, 0.0035 * k, 0.05 * k, 3, { x, y: y + 0.028 * k, z, color: G, grad: 0 });
  m.cyl(0.024 * k, 0.008 * k, 0.06 * k, 6, { x, y: y + 0.083 * k, z, color: G, color2: 0xffffff, grad: 0.1 });
}
function cup(m, x, y, z, col, ry = 0) {
  m.cyl(0.042, 0.036, 0.008, 7, { x, y: y + 0.004, z, color: 0xf4efe4, grad: 0.1 });
  m.cyl(0.03, 0.021, 0.042, 7, { x, y: y + 0.029, z, color: col, color2: shade(col, 1.15), grad: 0.1 });
  m.box(0.012, 0.02, 0.006, { x: x + Math.cos(ry) * 0.034, y: y + 0.03, z: z - Math.sin(ry) * 0.034, ry, color: col, grad: 0 });
}
function glassCabinet(m, glow) {
  const x0 = X0 + 0.02, x1 = -0.8 - 0.02, cx = (x0 + x1) / 2;
  // the lit mirror at the back (glow mesh) and the glass shelves (pale, thin, on the wood sides)
  ext(glow, x0, Y_LOW + 0.02, ZB + 0.03, x1, Y_LOFT - 0.02, ZB + 0.035, { color: 0xf2dcae, color2: 0xfff0cc, grad: 0.35 });
  for (const y of [1.16, 1.46]) ext(m, x0, y - 0.006, ZB + 0.04, x1, y + 0.006, ZF - 0.05, { color: 0xbfe0e4, grad: 0 });
    // bottom shelf: a fat teapot, three cups on saucers, a sugar bowl
  const y = Y_LOW + 0.02;
  m.sphere(0.075, { x: cx - 0.22, y: y + 0.075, z: -0.03, sy: 0.85, color: 0xf2eee0, color2: 0xffffff, grad: 0.15 }, 8, 6);
  m.cyl(0.03, 0.05, 0.02, 8, { x: cx - 0.22, y: y + 0.015, z: -0.03, color: 0xf2eee0, grad: 0.1 });
  m.sphere(0.02, { x: cx - 0.22, y: y + 0.16, z: -0.03, color: 0x2e5a8a }, 6, 4); m.cyl(0.03, 0.03, 0.015, 8, { x: cx - 0.22, y: y + 0.141, z: -0.03, color: 0xf2eee0 });
  m.rod([cx - 0.28, y + 0.07, -0.03], [cx - 0.36, y + 0.12, -0.03], 0.012, { color: 0xf2eee0, seg: 5 });
  m.box(0.012, 0.07, 0.012, { x: cx - 0.145, y: y + 0.085, z: -0.03, color: 0xf2eee0, grad: 0 });
  m.box(0.15, 0.012, 0.02, { x: cx - 0.22, y: y + 0.075, z: 0.035, color: 0x2e5a8a, grad: 0 });   // a blue band on the belly
  cup(m, cx + 0.0, y, 0.04, 0xf0e8d8, 0.1); cup(m, cx + 0.14, y, 0.02, 0x3a6aa8, -0.3); cup(m, cx + 0.04, y, -0.1, 0xd04a3a, 0.4);
  m.cyl(0.05, 0.04, 0.04, 8, { x: cx + 0.26, y: y + 0.02, z: -0.04, color: 0x3a6aa8, grad: 0.15 }); m.cyl(0.05, 0.05, 0.01, 8, { x: cx + 0.26, y: y + 0.045, z: -0.04, color: 0x2a5090 });
  // second shelf: six wine glasses in two rows and a decanter
  const y2 = 1.16 + 0.006;
  for (let i = 0; i < 2; i++) { wineGlass(m, cx - 0.04 + i * 0.1, y2, 0.05); wineGlass(m, cx + 0.01 + i * 0.1, y2, -0.04); }
  m.cyl(0.04, 0.05, 0.14, 8, { x: cx - 0.26, y: y2 + 0.07, z: -0.02, color: 0xc9e2ea, color2: 0xe8f4f8, grad: 0.1 }); m.cyl(0.011, 0.02, 0.1, 6, { x: cx - 0.26, y: y2 + 0.19, z: -0.02, color: 0xc9e2ea }); m.sphere(0.015, { x: cx - 0.26, y: y2 + 0.255, z: -0.02, color: 0xe8f4f8 }, 6, 4);
  m.cyl(0.02, 0.02, 0.01, 6, { x: cx - 0.26, y: y2 + 0.02, z: -0.02, color: 0x9a3a2a });   // a drop of something left in it
  // third shelf: a crystal fruit bowl on a foot, a ceramic duck (blue-and-white) and a little vase
  const y3 = 1.46 + 0.006;
  m.cyl(0.011, 0.025, 0.05, 6, { x: cx - 0.12, y: y3 + 0.025, z: 0, color: 0xd9ecf2 }); m.cyl(0.1, 0.03, 0.07, 8, { x: cx - 0.12, y: y3 + 0.085, z: 0, color: 0xd9ecf2, color2: 0xf4fbff, grad: 0.1 });
  for (let i = 0; i < 4; i++) m.sphere(0.028, { x: cx - 0.12 + (i - 1.5) * 0.04, y: y3 + 0.125, z: (i % 2 - 0.5) * 0.04, color: [0xc94030, 0xd8a52a, 0x6aa03a, 0xc94030][i], grad: 0.1 }, 5, 3);   // plastic fruit
  m.sphere(0.04, { x: cx + 0.18, y: y3 + 0.045, z: 0, sx: 1.3, sy: 0.9, color: 0xf6f2ea, color2: 0xffffff, grad: 0.1 }, 7, 5); m.sphere(0.026, { x: cx + 0.23, y: y3 + 0.11, z: 0, color: 0xf6f2ea }, 6, 4);
  m.cone(0.012, 0.03, 4, { x: cx + 0.265, y: y3 + 0.105, z: 0, rz: -PI / 2, color: 0xe89a30 }); m.sphere(0.006, { x: cx + 0.245, y: y3 + 0.122, z: -0.02, color: 0x1a1a1a }, 4, 3);
  m.cone(0.02, 0.04, 4, { x: cx + 0.14, y: y3 + 0.07, z: 0, rz: PI / 2 + 0.3, color: 0xf6f2ea }); m.box(0.07, 0.006, 0.02, { x: cx + 0.18, y: y3 + 0.06, z: 0, color: 0x2e5a8a }); // the blue stripe and a tail
  // a souvenir plate on a stand, top shelf area up against the mirror
  m.cyl(0.07, 0.07, 0.008, 12, { x: cx + 0.28, y: y3 + 0.09, z: -0.12, rx: PI / 2 - 0.2, color: 0xf2f2ee }); m.cyl(0.05, 0.05, 0.01, 8, { x: cx + 0.28, y: y3 + 0.09, z: -0.116, rx: PI / 2 - 0.2, color: 0x2e5a8a });
  m.box(0.14, 0.01, 0.03, { x: cx + 0.28, y: y3 + 0.005, z: -0.12, color: 0xb08a4a });
  // the glass doors: a wood frame each (the glass pane itself is the glass mesh) and a brass pull in the middle
  for (const [a, b] of [[x0, cx], [cx, x1]]) {
    ext(m, a, Y_LOW + 0.01, ZF - 0.025, b, Y_LOW + 0.045, ZF, { color: BODY, grad: 0.2 }); ext(m, a, Y_LOFT - 0.045, ZF - 0.025, b, Y_LOFT - 0.01, ZF, { color: BODY, grad: 0.2 });
    ext(m, a, Y_LOW + 0.01, ZF - 0.025, a + 0.04, Y_LOFT - 0.01, ZF, { color: BODY, grad: 0.2 }); ext(m, b - 0.04, Y_LOW + 0.01, ZF - 0.025, b, Y_LOFT - 0.01, ZF, { color: BODY, grad: 0.2 });
  }
  m.box(0.014, 0.12, 0.014, { x: cx - 0.03, y: 1.38, z: ZF + 0.007, color: BRASS, grad: 0.2 }); m.box(0.014, 0.12, 0.014, { x: cx + 0.03, y: 1.38, z: ZF + 0.007, color: BRASS, grad: 0.2 });
}
function hifi(m, glow, cx, y) {   // two speakers and a cassette deck between them on the middle shelf
  for (const sg of [-1, 1]) {
    const x = cx + sg * 0.27;
    m.box(0.2, 0.34, 0.22, { x, y: y + 0.17, z: 0.0, color: 0x2a2420, color2: 0x3a342e, grad: 0.2 });
    m.box(0.17, 0.31, 0.01, { x, y: y + 0.17, z: 0.115, color: 0x4a4038, grad: 0 });
    m.cyl(0.062, 0.062, 0.012, 10, { x, y: y + 0.12, z: 0.12, rx: PI / 2, color: 0x1a1612, grad: 0 }); m.cyl(0.03, 0.03, 0.016, 10, { x, y: y + 0.12, z: 0.124, rx: PI / 2, color: 0x4a4a46, grad: 0 });
    m.cyl(0.026, 0.026, 0.012, 10, { x, y: y + 0.26, z: 0.12, rx: PI / 2, color: 0x1a1612, grad: 0 }); m.sphere(0.012, { x, y: y + 0.26, z: 0.124, color: 0xc9c9c0 }, 6, 4);
    m.box(0.04, 0.012, 0.004, { x: x + sg * 0.04, y: y + 0.03, z: 0.122, color: 0xe0d0a0, grad: 0 });   // the brand strip (made up)
  }
  const x = cx, w = 0.3;
  m.box(w, 0.2, 0.24, { x, y: y + 0.1, z: 0.0, color: 0x2e2e32, color2: 0x4a4a50, grad: 0.2 });
  m.box(w - 0.02, 0.07, 0.006, { x, y: y + 0.13, z: 0.123, color: 0x0e0e12, grad: 0 });                 // the cassette door: dark glass with two white reels
  for (const sg of [-1, 1]) m.cyl(0.014, 0.014, 0.006, 8, { x: x + sg * 0.05, y: y + 0.13, z: 0.128, rx: PI / 2, color: 0xe8e8e0, grad: 0 });
  ext(glow, x - 0.11, y + 0.165, 0.124, x + 0.11, y + 0.18, 0.126, { color: 0xffc060, grad: 0 });         // the lit tuner dial
  ext(glow, x + 0.085, y + 0.04, 0.123, x + 0.095, y + 0.05, 0.125, { color: 0xff3a2a, grad: 0 }); ext(glow, x + 0.065, y + 0.04, 0.123, x + 0.075, y + 0.05, 0.125, { color: 0x5aff5a, grad: 0 });
  for (let i = 0; i < 5; i++) m.box(0.032, 0.016, 0.012, { x: x - 0.1 + i * 0.04, y: y + 0.05, z: 0.126, color: [0xc8c8c0, 0xc8c8c0, 0xe0a020, 0xc8c8c0, 0xc02a20][i], grad: 0 });
  for (const sg of [-1, 1]) m.cyl(0.015, 0.015, 0.02, 8, { x: x + sg * 0.11, y: y + 0.04, z: 0.13, rx: PI / 2, color: 0xb8b8b0, grad: 0.1 });
  m.rod([x + 0.09, y + 0.2, -0.05], [x + 0.2, y + 0.33, -0.1], 0.004, { color: 0xc0c0c0, seg: 3 });   // a telescopic aerial, bent
}
function towels(m, cx, y, k) {
  const cols = k ? [0xe8a0a8, 0x78b0a8, 0xf0e6d0, 0xd0788a, 0xe8c070] : [0xd8a0b0, 0xf2ecd8, 0x80b0b0, 0xc87a8a, 0xd8c070];
  let yy = y;
  cols.forEach((c, i) => { const h = 0.035 + (i % 3) * 0.006; m.box(0.34 + (i % 2) * 0.01, h, 0.29, { x: cx + ((i * 7) % 5 - 2) * 0.003, y: yy + h / 2, z: -0.02 + ((i * 3) % 3 - 1) * 0.004, ry: ((i % 3) - 1) * 0.03, color: c, color2: shade(c, 1.1), grad: 0.15 }); yy += h; });
  return yy;
}
function tvBay(m, glow) {
  const cx = -0.3;
  // the shelf the TV stands on is up in the top niche (a board at Y_TV); a lace runner with a fringe lies on it under the set
  ext(m, -0.8, Y_TV - 0.02, ZB, 0.2, Y_TV, ZF, { color: BODY, grad: 0.1 });
  m.box(0.86, 0.004, 0.46, { x: cx, y: Y_TV + 0.002, z: 0.0, color: 0xf6f0e2, grad: 0 });
  for (let i = 0; i < 9; i++) m.box(0.012, 0.003, 0.025, { x: cx - 0.4 + i * 0.1, y: Y_TV + 0.001, z: 0.232, color: 0xf6f0e2, grad: 0 });   // the fringe
  // the open bay below (the TV used to stand on the cupboard top): a valve radio with a lit dial, a stack of records, a pot plant
  { const by = Y_LOW + 0.004, rx = cx - 0.2;
    m.box(0.34, 0.2, 0.15, { x: rx, y: by + 0.1, z: 0.0, color: 0x8a5a34, color2: 0xa57244, grad: 0.2 }); m.box(0.2, 0.15, 0.006, { x: rx - 0.05, y: by + 0.1, z: 0.078, color: 0xcdbd90, color2: 0xe4d6a6, grad: 0.15 });
    ext(glow, rx + 0.08, by + 0.12, 0.076, rx + 0.15, by + 0.165, 0.08, { color: 0xffc070, grad: 0 });
    m.cyl(0.016, 0.016, 0.014, 8, { x: rx + 0.11, y: by + 0.075, z: 0.085, rx: PI / 2, color: 0x2a1a10, grad: 0 }); m.cyl(0.016, 0.016, 0.014, 8, { x: rx + 0.145, y: by + 0.045, z: 0.085, rx: PI / 2, color: BRASS, grad: 0 });
    for (let i = 0; i < 5; i++) m.box(0.31, 0.006, 0.31, { x: cx + 0.14, y: by + 0.003 + i * 0.009, z: 0.01, ry: (i - 2) * 0.05, color: [0x2a4a6a, 0x7a2a24, 0xe8dcc0, 0x3a5a3a, 0x1a1a1a][i], grad: 0 });
    m.cyl(0.04, 0.03, 0.06, 8, { x: cx + 0.14, y: by + 0.082, z: 0.01, color: 0xb5603a, color2: 0xd0785a, grad: 0.15 }); m.sphere(0.065, { x: cx + 0.14, y: by + 0.15, z: 0.01, sy: 0.8, color: 0x3a7a3a, color2: 0x5aa04a, grad: 0.3 }, 7, 5);
  }
  // the photo shelf above: books standing on the left, the photo and a bottle with a plug of paper in it on the right
  const yb = 1.40 + 0.01;
  const cols = [0x7a1e20, 0x1e3a6a, 0x2a5a3a, 0x7a1e20, 0x5a3a1a, 0x1e3a6a];
  cols.forEach((c, i) => {
    const w = 0.03 + (i % 3) * 0.008, h = 0.21 + (i % 4) * 0.012, x = cx - 0.38 + i * 0.045;
    m.box(w, h, 0.17, { x, y: yb + h / 2, z: 0.0, color: c, color2: shade(c, 1.2), grad: 0.15, rz: i === 5 ? -0.16 : 0 }); m.box(w * 0.7, 0.012, 0.172, { x, y: yb + h * 0.8, z: 0.0, color: 0xd8b860, grad: 0, rz: i === 5 ? -0.16 : 0 });
  });
  const bx = cx + 0.25;
  m.cyl(0.03, 0.03, 0.17, 8, { x: bx, y: yb + 0.085, z: -0.02, color: 0x3a5a2a, color2: 0x4a7a38, grad: 0.15 }); m.cyl(0.012, 0.03, 0.05, 8, { x: bx, y: yb + 0.195, z: -0.02, color: 0x3a5a2a }); m.cyl(0.011, 0.011, 0.07, 6, { x: bx, y: yb + 0.255, z: -0.02, color: 0x3a5a2a });
  m.cyl(0.012, 0.012, 0.016, 6, { x: bx, y: yb + 0.295, z: -0.02, color: 0xf0e8d0 }); m.box(0.05, 0.06, 0.004, { x: bx, y: yb + 0.07, z: 0.01, color: 0xe8d8a0, grad: 0 });
  // the frame stands left of the bottle (the photo itself is its own textured mesh)
  const fx = cx + 0.12;
  m.box(0.14, 0.17, 0.012, { x: fx, y: yb + 0.095, z: 0.0, rx: -0.12, color: 0x7a4a24, color2: 0x9a6a38, grad: 0.15 }); m.box(0.1, 0.13, 0.014, { x: fx, y: yb + 0.095, z: 0.003, rx: -0.12, color: 0xf2e6c8, grad: 0 });
  m.box(0.05, 0.13, 0.008, { x: fx, y: yb + 0.07, z: -0.05, rx: 0.5, color: 0x5a3a1c });
}
function topOfUnit(m) {
  const y = Y_TOP + 0.05;
  // jars of ajvar with cloth lids tied on with rubber bands, in a row; a brown suitcase; plastic flowers in a vase
  for (let i = 0; i < 3; i++) { const x = -1.5 + i * 0.09; m.cyl(0.04, 0.04, 0.1, 6, { x, y: y + 0.05, z: -0.08, color: 0xc43a1a, color2: 0xe0572a, grad: 0.1 }); m.cyl(0.043, 0.043, 0.024, 6, { x, y: y + 0.112, z: -0.08, color: [0xe8e0c0, 0x8a4a5a, 0xd8c880, 0x6a8a9a][i], grad: 0.1 }); m.box(0.07, 0.04, 0.002, { x, y: y + 0.05, z: -0.039, color: 0xf0e8c8, grad: 0 }); }
  m.box(0.5, 0.11, 0.32, { x: -0.62, y: y + 0.055, z: -0.02, color: 0x7a4a24, color2: 0x8a5a2e, grad: 0.2 }); for (const sx of [-0.14, 0.14]) m.box(0.035, 0.112, 0.324, { x: -0.62 + sx, y: y + 0.061, z: -0.02, color: 0x3a2412, grad: 0 });
  m.box(0.1, 0.02, 0.04, { x: -0.62, y: y + 0.12, z: -0.02, color: 0x2a1a0c, grad: 0 }); for (const sx of [-0.14, 0.14]) m.box(0.04, 0.016, 0.02, { x: -0.62 + sx, y: y + 0.05, z: 0.15, color: BRASS, grad: 0 });
  m.box(0.52, 0.016, 0.34, { x: -0.62, y: y + 0.118, z: -0.02, color: 0xf6f0e2, grad: 0 });   // a lace runner over the lid
  m.cyl(0.05, 0.035, 0.075, 8, { x: -0.1, y: y + 0.0375, z: 0, color: 0x2e5a8a, color2: 0x3a72ac, grad: 0.2 });
  [[0xe8402a, 0.1], [0xf0d040, 0.112], [0xe86a9a, 0.096], [0xf0f0f0, 0.108], [0xe8402a, 0.09]].forEach(([c, h], i) => { const dx = (i - 2) * 0.026; m.rod([-0.1, y + 0.07, 0], [-0.1 + dx * 2, y + h, 0.0], 0.003, { color: 0x3a7a30, seg: 3 }); m.sphere(0.024, { x: -0.1 + dx * 2, y: y + h + 0.008, z: 0, color: c, grad: 0.1 }, 6, 4); });
}
function wardrobe(m) {
  const x0 = 1.0, x1 = 1.6, mid = (x0 + x1) / 2;
  door(m, x0 + 0.02, mid, Y_PL, Y_LOFT - 0.01, { side: 'L', hy: 0.95 }); door(m, mid, x1 - 0.02, Y_PL, Y_LOFT - 0.01, { side: 'R', hy: 0.95 });
  m.box(0.03, 0.1, 0.01, { x: mid - 0.1, y: 0.98, z: ZF + 0.012, color: shade(BRASS, 0.9), grad: 0 }); m.cyl(0.006, 0.006, 0.012, 5, { x: mid - 0.1, y: 0.98, z: ZF + 0.014, rx: PI / 2, color: 0x2a2a2a, grad: 0 });
  m.box(0.07, 0.11, 0.01, { x: mid + 0.095, y: 0.26, z: ZF + 0.011, rz: 0.2, color: 0xe8e4d4, grad: 0 }); m.box(0.07, 0.04, 0.014, { x: mid + 0.095, y: 0.26, z: ZF + 0.012, rz: 0.2, color: 0xb83a30, grad: 0 });   // a checked shirt sleeve caught in the door
  m.box(0.05, 0.1, 0.006, { x: mid + 0.04, y: 0.26, z: ZF + 0.006, color: 0xe8e4d4, grad: 0 });
}
function loft(m, x0, x1) { const mid = (x0 + x1) / 2; door(m, x0 + 0.01, mid, Y_LOFT, Y_TOP - 0.01, { side: 'L', top: false, hy: Y_LOFT + 0.07 }); door(m, mid, x1 - 0.01, Y_LOFT, Y_TOP - 0.01, { side: 'R', top: false, hy: Y_LOFT + 0.07 }); }
function lowers(m, x0, x1) { const mid = (x0 + x1) / 2; door(m, x0 + 0.01, mid, Y_PL, Y_LOW, { side: 'L', hy: Y_LOW - 0.09 }); door(m, mid, x1 - 0.01, Y_PL, Y_LOW, { side: 'R', hy: Y_LOW - 0.09 }); }

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'wallunit_c';
  const m = new kit.Mesher(), glow = new kit.Mesher(), gl = new kit.Mesher();
  // the carcass
  ext(m, X0, 0, ZB, X1, Y_PL, ZF - 0.04, { color: DARK, grad: 0 });                                     // the plinth, set back
  ext(m, X0, Y_PL, ZB, X1, Y_TOP, ZB + 0.02, { color: INSIDE, grad: 0.2 });                              // the back
  for (const x of [X0, -0.8, 0.2, 1.0]) ext(m, x - (x === X0 ? 0 : 0.01), Y_PL, ZB, x + (x === X0 ? 0.02 : 0.01), Y_TOP, ZF, { color: BODY, grad: 0.2 });
  ext(m, X1 - 0.02, Y_PL, ZB, X1, Y_TOP, ZF, { color: BODY, grad: 0.2 });
  for (const [a, b] of [[X0, -0.8], [-0.8, 0.2], [0.2, 1.0]]) { ext(m, a, Y_LOW - 0.02, ZB, b, Y_LOW, ZF, { color: BODY, grad: 0.1 }); if (a !== -0.8) ext(m, a, Y_LOFT - 0.02, ZB, b, Y_LOFT, ZF, { color: BODY, grad: 0.1 }); ext(m, a, Y_PL, ZB, b, Y_PL + 0.02, ZF, { color: BODY, grad: 0.1 }); }
  ext(m, -0.8, 1.38, ZB, 0.2, 1.40, ZF, { color: BODY, grad: 0.1 }); ext(m, 0.2, 1.27, ZB, 1.0, 1.29, ZF, { color: BODY, grad: 0.1 });
  ext(m, X0, Y_TOP, ZB, X1, Y_TOP + 0.05, ZF + 0.02, { color: BODY, color2: PANEL, grad: 0.3 });  // the cornice
  ext(m, X0, Y_TOP + 0.01, ZF + 0.02, X1, Y_TOP + 0.03, ZF + 0.024, { color: shade(BODY, 0.8), grad: 0 });
  // the doors
  lowers(m, X0, -0.8); lowers(m, -0.8, 0.2); lowers(m, 0.2, 1.0); loft(m, X0, -0.8); loft(m, 0.2, 1.0); loft(m, 1.0, 1.6);   // (the middle is the open TV niche)
  wardrobe(m); glassCabinet(m, glow);
  // the TV bay, the photo shelf and the books
  tvBay(m, glow);
  // the shelves: towels at the top and the bottom of the right section, the hi-fi in the middle (it is lifted onto the 1.29 shelf)
  const cx = 0.6; hifi(m, glow, cx, 1.29 + 0.0); let yy = towels(m, cx, Y_LOW + 0.02, 1);
  void yy; towels(m, cx, 1.30 + 0.35 + 0.0, 0);
  topOfUnit(m);
  const wood = new THREE.Mesh(m.build(), kit.lambert()); wood.name = 'wood'; g.add(wood);
  const gm = new THREE.Mesh(glow.build(), kit.basic()); gm.name = 'lit'; g.add(gm);
  // the glass in front of the cabinet
  const pane = new THREE.PlaneGeometry(0.76, 0.96); pane.translate(X0 + 0.4, 1.36, ZF - 0.012); gl.add(pane, { color: 0xdff0f4, grad: 0 });
  const glass = new THREE.Mesh(gl.build(), kit.lambert({ transparent: true, opacity: 0.14, depthWrite: false })); glass.name = 'glass'; g.add(glass);
  // the photo
  const pm = new kit.Mesher(); const pp = new THREE.PlaneGeometry(0.1, 0.13); pp.rotateX(-0.12); pp.translate(-0.3 + 0.12, 1.41 + 0.095, 0.011); pm.add(pp, { color: 0xffffff, grad: 0 });
  const photo = new THREE.Mesh(pm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 100, 130, family, null), vertexColors: true })); photo.name = 'photo'; g.add(photo);
  const mk = (n, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); g.add(o); return o; };
  mk('tvSpot', -0.3, Y_TV + 0.004, 0.0); mk('catSpot', 0.55, Y_TOP + 0.05, 0.0);
  return g;
}

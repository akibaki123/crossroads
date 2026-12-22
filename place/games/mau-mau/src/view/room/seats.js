// THE SEATS OF HIS PICKS (the looks round, 22 Dec): the three wooden kitchen chairs and the stool (his A), the tufted armchair (his B), the white garden chair
// with the fan back (his C), modelled again in the same frame and the same outer size: +z toward the table, the seat's top at y = 0.45, the backrest's front
// face at z = -0.215 (CHAIR_BACK_Z), back feet near z = -0.2, at most 0.6 m wide. Forty years of sitting: a scooped seat, a rubbed top rail, a taped tear,
// a cushion that has taken his shape, a burn in the plastic.
import * as THREE from 'three';
import { FineMesher, puff, buttonsOf, loft, lathe } from './fine.js';
import { Q } from '../mats.js';
import { turned, bar, bentBoard, scooped } from './joints.js';

const PI = Math.PI, TAU = PI * 2, Y = 0.45;
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const backZ = (y) => -0.232 - Math.pow(Math.max(0, y - 0.45), 1.35) * 0.112;                                      // the posts lean back, more the higher

// the front legs turned, the back legs one steamed bar from the floor to the top rail, aprons, stretchers
function frame(m, W, W2, { seatY = Y - 0.02 } = {}) {
  const w = { color: W, color2: W2, mat: 'wood' }, LEG = [[0.0001, 0], [0.011, 0], [0.0125, 0.02], [0.0155, 0.30], [0.0205, 0.42], [0.0165, 0.445], [0.022, 0.47], [0.0165, 0.495], [0.0205, 0.52], [0.022, 0.86], [0.02, 1]];
  for (const s of [-1, 1]) {
    turned(m, [s * 0.196, 0, 0.192], [s * 0.183, seatY - 0.012, 0.182], LEG, w);
    bar(m, (t) => { const y = t * 0.93; return [s * (0.186 + 0.004 * Math.sin(t * PI)), y, y < 0.45 ? -0.219 - 0.013 * Math.sin(y / 0.45 * PI / 2) + 0.004 * (1 - y / 0.45) : backZ(y)]; }, 0.0165, 0.02, w, { n: 16, seg: 10, k: (t) => 0.86 + 0.24 * Math.sin(Math.min(1, t * 1.05) * PI) - (t > 0.9 ? (t - 0.9) * 1.4 : 0) });
    m.box(0.02, 0.05, 0.37, { x: s * 0.183, y: seatY - 0.035, z: -0.02, ...w }); turned(m, [s * 0.192, 0.17, 0.186], [s * 0.189, 0.18, -0.22], [[0.006, 0], [0.011, 0.5], [0.006, 1]], w, 8);
  }
  for (const z of [0.186, -0.205]) m.box(0.352, 0.05, 0.02, { y: seatY - 0.035, z, ...w }); turned(m, [-0.19, 0.175, -0.01], [0.19, 0.175, -0.01], [[0.006, 0], [0.0115, 0.5], [0.006, 1]], w, 8);
}
// a vinyl pad: a puffed top, a welted seam, four brass studs a side; o.tape: a tear mended with brown tape
function pad(m, col, col2, tape) {
  const [top] = puff(0.44, 0.45, 0.07, { back: false, seg: 18, round: 0.55, nx: 1, ny: 1, pull: 0.006 }); m.add(top.rotateX(-PI / 2), { y: Y - 0.034, z: 0.004, color: col, color2: col2, grad: 0, mat: 'leather' }); m.sphere(0.011, { y: Y - 0.007, z: 0.004, sy: 0.4, color: mix(col, 0, 0.35), mat: 'leather' }, 8, 5);
  const sup = (a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), 1 / 6); return [c * k * 0.2215, s * k * 0.2265]; };
  m.add(loft((u, v) => { const a = -u * TAU, [x, z] = sup(a), b = v * TAU; return [x + Math.cos(a) * Math.cos(b) * 0.0045, Y - 0.032 + Math.sin(b) * 0.0045, 0.004 + z + Math.sin(a) * Math.cos(b) * 0.0045]; }, 40, 6, { closed: true }), { color: mix(col2, 0xffffff, 0.35), grad: 0, mat: 'leather' });
  m.add(loft((u, v) => { const a = -u * TAU, [x, z] = sup(a), k = 0.985; return [x * k, Y - 0.06 + v * 0.028, 0.004 + z * k]; }, 40, 1, { closed: true }), { color: mix(col, 0, 0.2), grad: 0, mat: 'leather' });
  for (let i = 0; i < 7; i++) m.sphere(0.0055, { x: -0.18 + i * 0.06, y: Y - 0.05, z: 0.2305, color: 0xc99a3c, sz: 0.5 }, 6, 4);
  if (tape) for (const [x, z, r] of [[0.08, 0.1, 0.5], [0.095, 0.085, -0.6]]) m.box(0.085, 0.0068, 0.024, { x, y: Y - 0.0035, z, ry: r, color: 0x8a6a42, color2: 0xa8865a, grad: 0, plain: true, mat: 'satin' });
}
export function kitchenChair(v) {
  const m = new FineMesher();
  if (v === 0) {                       // ---- the ladder back: honey beech, three bent slats and a wide rubbed top rail, a scooped board seat
    const W = 0x96602e, W2 = 0xb97e46, w = { color: W, color2: W2, mat: 'wood' }; frame(m, W, W2);
    scooped(m, 0.425, 0.435, 0.032, { y: Y, z: 0.002, dip: 0.009, wide: 0.02, color: 0xa56c36, color2: 0xc98e54, mat: 'wood' });
    m.add(new THREE.CircleGeometry(0.13, 24).rotateX(-PI / 2).scale(1.1, 1, 0.9), { y: Y - 0.0045, z: 0.0, color: 0xd6a066, grad: 0, mat: 'wood' });                                 // (varnish worn through)
    for (const [y, h] of [[0.575, 0.05], [0.675, 0.054], [0.775, 0.058]]) bentBoard(m, 0.375, h, 0.015, { y, z: backZ(y) + 0.013, bow: 0.02, crest: (x) => 0.008 * (1 - x * x), ...w });
    bentBoard(m, 0.42, 0.078, 0.021, { y: 0.89, z: backZ(0.89) + 0.012, bow: 0.022, crest: (x) => 0.018 * Math.cos(x * PI * 0.5), foot: (x) => 0.006 * Math.cos(x * PI * 1.5), color: 0xa56c36, color2: 0xdca86e, mat: 'wood' });
  } else if (v === 1) {                // ---- the spindle back: dark walnut stain, seven turned spindles, a green vinyl pad with a mended tear
    const W = 0x5e3018, W2 = 0x844a28, w = { color: W, color2: W2, mat: 'wood' }; frame(m, W, W2, { seatY: Y - 0.05 }); scooped(m, 0.42, 0.43, 0.028, { y: Y - 0.055, dip: 0, ...w }); pad(m, 0x2f6a44, 0x5aa06a, true);
    bentBoard(m, 0.385, 0.038, 0.017, { y: 0.545, z: backZ(0.545) + 0.012, bow: 0.02, ...w }); bentBoard(m, 0.43, 0.07, 0.021, { y: 0.89, z: backZ(0.89) + 0.012, bow: 0.022, crest: (x) => 0.026 * Math.pow(Math.cos(x * PI * 0.5), 2), foot: () => 0, color: W2, color2: 0xa2683c, mat: 'wood' });
    for (let i = -3; i <= 3; i++) { const x = i * 0.049, b = 0.02 * (1 - Math.pow(x / 0.19, 2)); turned(m, [x, 0.555, backZ(0.555) + 0.012 - b], [x * 1.05, 0.862, backZ(0.862) + 0.012 - b], [[0.005, 0], [0.0062, 0.1], [0.0105, 0.34], [0.0065, 0.46], [0.0105, 0.5], [0.0065, 0.54], [0.0095, 0.72], [0.0055, 1]], w, 9); }
  } else {                             // ---- the splat back: red-brown, a wide carved splat with a heart cut out, a red vinyl pad
    const W = 0x74351c, W2 = 0x9c5630, w = { color: W, color2: W2, mat: 'wood' }; frame(m, W, W2, { seatY: Y - 0.05 }); scooped(m, 0.42, 0.43, 0.028, { y: Y - 0.055, dip: 0, ...w }); pad(m, 0x9c2820, 0xd04c3a, false);
    bentBoard(m, 0.385, 0.036, 0.017, { y: 0.535, z: backZ(0.535) + 0.012, bow: 0.02, ...w }); bentBoard(m, 0.45, 0.08, 0.022, { y: 0.885, z: backZ(0.885) + 0.012, bow: 0.022, crest: (x) => 0.016 * Math.cos(x * PI) + 0.012, foot: () => 0, color: W2, color2: 0xb87446, mat: 'wood' });
    const heart = (() => { const s = new THREE.Shape(), hw = [[0, 0.056], [0.06, 0.05], [0.13, 0.078], [0.2, 0.052], [0.27, 0.066], [0.31, 0.06]]; s.moveTo(-0.056, 0); for (const [y, x] of hw) s.lineTo(x, y); for (const [y, x] of hw.slice().reverse()) s.lineTo(-x, y); const h = new THREE.Path(), hy = 0.17; h.moveTo(0, hy - 0.035); h.bezierCurveTo(-0.05, hy, -0.032, hy + 0.036, 0, hy + 0.014); h.bezierCurveTo(0.032, hy + 0.036, 0.05, hy, 0, hy - 0.035); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 8 }); })();
    m.add(heart, { y: 0.548, z: backZ(0.55) - 0.016, rx: -0.075, grad: 0, grain: 'y', color: W, color2: 0xa8643a, mat: 'wood' });
    for (const s of [-1, 1]) turned(m, [s * 0.125, 0.548, backZ(0.548) + 0.004], [s * 0.13, 0.855, backZ(0.855) + 0.002], [[0.005, 0], [0.009, 0.3], [0.006, 0.5], [0.009, 0.7], [0.005, 1]], w, 9);
  }
  return m.build();
}
// ---- the stool: pale pine, square, whitewashed once: the paint is left in the corners, a knot, a drip of blue
export function stoolSeat() {
  const m = new FineMesher(), W = 0xa87c44, W2 = 0xcfa468, w = { color: W, color2: W2, mat: 'wood' };
  scooped(m, 0.385, 0.385, 0.038, { y: Y, z: 0.005, dip: 0.006, n: 7, color: 0xbe9256, color2: 0xe2ba7e, mat: 'wood' }); for (const s of [-1, 1]) m.box(0.004, 0.0052, 0.36, { x: s * 0.064, y: Y - 0.0035, z: 0.005, color: 0x5a3a1c, grad: 0, plain: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(m, (t) => [sx * (0.187 - 0.037 * t), t * 0.425, sz * (0.187 - 0.037 * t) + 0.005], 0.019, 0.019, w, { n: 4, seg: 8, sq: 0.55, k: (t) => 0.82 + 0.25 * t });
  for (const s of [-1, 1]) { m.box(0.02, 0.055, 0.29, { x: s * 0.152, y: Y - 0.066, z: 0.005, ...w }); m.box(0.29, 0.055, 0.02, { y: Y - 0.066, z: s * 0.152 + 0.005, ...w }); m.box(0.022, 0.024, 0.335, { x: s * 0.171, y: 0.18, z: 0.005, color: 0x8a6434, color2: 0xb08a54, mat: 'wood' }); }
  m.box(0.335, 0.024, 0.022, { y: 0.18, z: 0.005, color: 0x8a6434, color2: 0xb08a54, mat: 'wood' });
  for (const [x, z, r] of [[0.13, -0.12, 0.016], [0.14, -0.09, 0.008], [-0.1, 0.14, 0.01]]) m.add(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2), { x, y: Y - 0.0008, z, color: 0x5a8ab0, grad: 0, plain: true });
  return m.build();
}
// ---- the armchair: cream, overstuffed, a deep-buttoned back, rolled arms capped with wood, a crocheted headrest, a cushion with a dent
export function tuftedChair() {
  const m = new FineMesher(), C = 0xcdb68a, C2 = 0xeedfb8, D = 0x8f7448, WD = 0x6e3a1c, WD2 = 0x9a5a30, c = { color: C, color2: C2, grad: 0, mat: 'cloth' }, w = { color: WD, color2: WD2, mat: 'wood' }, lean = 0.15;
  m.box(0.53, 0.062, 0.5, { y: 0.255, z: -0.01, ease: 0.012, ...w }); for (const [x, z] of [[-0.23, 0.205], [0.23, 0.205], [-0.23, -0.2], [0.23, -0.2]]) turned(m, [x * 1.1, 0, z * 1.08], [x, 0.24, z], [[0.0001, 0], [0.013, 0], [0.015, 0.03], [0.021, 0.45], [0.029, 0.8], [0.024, 0.9], [0.03, 1]], w);
  // the seat: a loose cushion, puffed, dented where he sits, a welt round it
  { const [t, b] = puff(0.405, 0.47, 0.15, { seg: 22, round: 0.7, sag: 0.014 }); m.add(t.rotateX(-PI / 2), { y: Y - 0.073, z: 0.025, ...c }); m.add(b.rotateX(-PI / 2), { y: Y - 0.073, z: 0.025, ...c, color2: C }); }
  // the back: buttons pulled deep, its middle at the backrest's plane, a full roll over its top
  { const bw = 0.475, bh = 0.56, [t] = puff(bw, bh, 0.15, { nx: 3, ny: 3, pull: 0.026, seg: 28, round: 0.45, back: false }), o = { y: 0.735, z: -0.29, rx: -lean }; m.add(t, { ...o, ...c }); for (const [x, y] of buttonsOf(bw, bh, 3, 3)) { const zz = 0.075 - 0.024, cy = Math.cos(lean), sy = Math.sin(lean); m.sphere(0.0125, { x, y: 0.735 + y * cy + zz * sy, z: -0.29 - y * sy + zz * cy, sz: 0.55, rx: -lean, color: D, color2: mix(D, 0xffffff, 0.2), mat: 'cloth' }, 9, 6); }
    m.box(0.55, 0.56, 0.075, { y: 0.73, z: -0.335, rx: -lean, ease: 0.03, ...c, color: mix(C, 0, 0.12), color2: C });                                                                                   // the back's back: a flat panel ...
    for (const s of [-1, 1]) bar(m, (q) => { const y = 0.47 + q * 0.53; return [s * (0.262 + 0.01 * Math.sin(q * PI)), y, -0.268 - (y - 0.45) * lean]; }, 0.036, 0.062, c, { n: 12, seg: 14, k: (q) => 0.82 + 0.28 * Math.sin(Math.min(1, q * 1.1) * PI / 2) });   // ... and its wings
    bar(m, (q) => { const x = (q - 0.5) * 0.56, a = Math.abs(x) / 0.28; return [x, 1.032 - 0.022 * a * a * a, -0.345]; }, 0.062, 0.06, c, { n: 18, seg: 16, side: [0, 1, 0], k: (q) => (q < 0.04 || q > 0.96 ? 0.8 : 1) });
    for (let i = 0; i < 13; i++) m.sphere(0.0055, { x: -0.24 + i * 0.04, y: 0.505, z: -0.305 - 0.066, color: 0xc99a3c }, 6, 4); }
  // the arms: a rolled top, the front a fan of pleats round a button, a wooden cap worn pale
  for (const s of [-1, 1]) { const x = s * 0.243;
    bar(m, (q) => [x, 0.43, 0.23 - q * 0.47], 0.045, 0.145, c, { n: 6, seg: 16, side: [1, 0, 0], sq: 0.7, k: (q) => (q < 0.05 ? 0.94 : 1) }); bar(m, (q) => [x + s * 0.002, 0.556 + 0.008 * Math.sin(q * PI), 0.246 - q * 0.49], 0.054, 0.05, c, { n: 10, seg: 16, k: (q) => (q < 0.05 ? 0.9 : 1) });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.rod([x + Math.cos(a) * 0.012, 0.556 + Math.sin(a) * 0.012, 0.2475], [x + Math.cos(a) * 0.043, 0.556 + Math.sin(a) * 0.043, 0.2445], 0.0022, { color: D, grad: 0, plain: true, seg: 4 }); } m.sphere(0.011, { x, y: 0.556, z: 0.249, sz: 0.6, color: WD2, mat: 'wood' }, 9, 6);
    bar(m, (q) => [x, 0.609 + 0.007 * Math.sin(q * PI) - (q < 0.12 ? (0.12 - q) * 0.12 : 0), 0.262 - q * 0.42], 0.041, 0.0125, { color: WD2, color2: 0xc98a52, mat: 'wood', grain: 'z' }, { n: 14, seg: 12, sq: 0.7, k: (q) => (q < 0.12 ? 0.72 + q * 2.3 : 1 - Math.max(0, q - 0.75) * 0.5) }); }
  // the crocheted headrest: lace over the top, its scallops hanging down in front
  { const L = 0xf6eed8; m.add(loft((u, v) => { const x = (u - 0.5) * 0.3, a = -0.9 + v * 2.6, r = 0.0665, dn = Math.max(0, v - 0.7) / 0.3; return dn > 0 ? [x, 1.032 + Math.cos(-0.9 + 0.7 * 2.6) * r - dn * 0.1 * (0.85 + 0.15 * Math.abs(Math.cos(u * PI * 5))), -0.345 + Math.sin(-0.9 + 0.7 * 2.6) * r + 0.012 * dn] : [x, 1.032 + Math.cos(a) * r, -0.345 + Math.sin(a) * r]; }, 30, 16), { color: mix(L, D, 0.12), color2: L, grad: 0, mat: 'cloth', plain: true });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) m.torus(0.013, 0.0022, { x: -0.115 + i * 0.046, y: 0.992 - j * 0.032 - (i % 2) * 0.01, z: -0.2715 + j * 0.003, color: 0xd8c08a, plain: true, grad: 0 }, 5, 8); }
  return m.build();
}

// ---- the white plastic chair, two of them from one mould maker: a thin shell seat with a rolled lip, legs of an angled section, one piece from the arm to the leg
const WH = 0xf0ece0, WHB = 0xffffff, SH = 0xc2beb0, PL = { mat: 'plastic', plain: true };
export function mouldedSeat(m, { w = 0.455, d = 0.44, y = Y, slots = 7 } = {}) {
  const n = 5, rim = (a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n); return [c * k * w / 2, s * k * d / 2]; };
  const R = [[0.0, 0, 0.006], [0.45, 0, 0.0055], [0.8, 0, 0.0025], [0.93, 0, 0], [1.0, 0.012, 0], [1.012, 0.028, 0], [0.985, 0.05, 0], [0.955, 0.05, 0], [0.95, 0.022, 0], [0, 0.02, 0]];
  m.add(loft((u, v) => { const [r, dn, dip] = R[Math.round(v * (R.length - 1))], a = -u * TAU, [x, z] = rim(a); return [x * r, y - dn - dip, z * r]; }, Q.low ? 18 : 32, R.length - 1, { closed: true, exact: true }), { color: WH, color2: WHB, grad: 0.05, ...PL });
  for (let i = 0; i < slots; i++) { const x = (i - (slots - 1) / 2) * 0.05; m.add(new THREE.CapsuleGeometry(0.0085, 0.22 - Math.abs(x) * 0.25, 3, 8).rotateX(PI / 2).scale(1, 0.1, 1), { x, y: y - 0.0046 + Math.abs(x) * 0.006, z: 0.015, color: 0x6e6a60, grad: 0, ...PL }); }
}
export const plasticLeg = (m, a, b, k0 = 0.03, k1 = 0.022) => { bar(m, (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], k0, k0 * 0.86, { color: WH, color2: WHB, ...PL }, { n: 5, seg: 10, sq: 0.6, k: (t) => 1 + (k1 / k0 - 1) * t }); m.cyl(k1 * 1.18, k1 * 1.12, 0.014, 10, { x: b[0], y: 0.007, z: b[2], color: 0x5c5a54, grad: 0, ...PL }); };
export function fanChair() {
  const m = new FineMesher(), W = { color: WH, color2: WHB, grad: 0, ...PL }; mouldedSeat(m);
  for (const s of [-1, 1]) {
    plasticLeg(m, [s * 0.185, Y - 0.03, -0.18], [s * 0.212, 0.008, -0.205]);
    // one bar: up from the front foot, over into the arm, back to the fan
    const P = [[0.214, 0.006, 0.205], [0.222, 0.22, 0.2], [0.243, 0.45, 0.195], [0.262, 0.6, 0.18], [0.266, 0.645, 0.12], [0.266, 0.65, 0.0], [0.258, 0.652, -0.12], [0.236, 0.66, -0.232]], C = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(s * p[0], p[1], p[2])));
    bar(m, (t) => C.getPoint(t).toArray(), 0.026, 0.017, W, { n: 26, seg: 10, sq: 0.7, k: (t) => (t < 0.4 ? 0.85 + 0.3 * t : 1) }); m.cyl(0.026, 0.025, 0.014, 10, { x: s * 0.214, y: 0.007, z: 0.205, color: 0x5c5a54, grad: 0, ...PL });
    m.rod([s * 0.216, 0.17, 0.2], [s * 0.21, 0.17, -0.2], 0.0095, { ...W, seg: 8 });
  }
  m.rod([-0.21, 0.17, -0.2], [0.21, 0.17, -0.2], 0.0095, { ...W, seg: 8 }); m.box(0.4, 0.045, 0.016, { y: Y - 0.035, z: 0.2, ...W });
  // the fan: nine flat blades out of a shell at the seat's back, under one rolled rim
  const hub = [0, 0.38, -0.217], at = (a, r) => { const x = Math.sin(a) * r; return [x, hub[1] + Math.cos(a) * r, hub[2] - 0.05 * r - 0.028 * (1 - Math.pow(x / 0.26, 2)) * Math.min(1, r / 0.3)]; };
  for (let k = -4; k <= 4; k++) { const a = k * 0.118; bar(m, (t) => at(a, 0.09 + t * 0.425), 0.0155, 0.0058, W, { n: 8, seg: 8, sq: 0.7, k: (t) => 0.62 + 0.42 * t }); }
  bar(m, (t) => at((t - 0.5) * 1.12, 0.522 - 0.05 * Math.pow(Math.abs(t - 0.5) * 2, 4)), 0.0205, 0.0165, { ...W, color: 0xf8f5ea }, { n: 26, seg: 10, side: [0, 0, 1] }); bar(m, (t) => at((t - 0.5) * 1.0, 0.3), 0.0085, 0.012, W, { n: 18, seg: 8, side: [0, 0, 1] });
  for (const s of [-1, 1]) bar(m, (t) => { const p = at(s * 0.56, 0.12 + t * 0.35); return [s * (0.196 + 0.052 * t), 0.44 + t * 0.4, p[2] + 0.012 * (1 - t)]; }, 0.021, 0.0145, W, { n: 8, seg: 10 });
  bar(m, (t) => { const x = (t - 0.5) * 0.4; return [x, Y + 0.028, -0.2 - 0.022 * (1 - Math.pow(x / 0.2, 2))]; }, 0.045, 0.011, W, { n: 10, seg: 10, side: [0, 1, 0], sq: 0.7 });
  // forty summers: two burns, a crack with a stitch of wire, the yellow of the sun on its top
  for (const [x, z, r] of [[0.1, 0.12, 0.007], [-0.13, 0.03, 0.005]]) { m.add(new THREE.CircleGeometry(r * 1.7, 9).rotateX(-PI / 2), { x, y: Y + 0.0006, z, color: 0xb89a62, grad: 0, ...PL }); m.add(new THREE.CircleGeometry(r, 9).rotateX(-PI / 2), { x, y: Y + 0.0018, z, color: 0x2a1c12, grad: 0, ...PL }); }
  m.box(0.0025, 0.0066, 0.075, { x: -0.185, y: Y - 0.002, z: -0.14, ry: 0.4, color: 0x6a665c, grad: 0, ...PL }); for (let i = 0; i < 3; i++) m.rod([-0.197 - i * 0.008, Y + 0.002, -0.125 - i * 0.018], [-0.175 - i * 0.008, Y + 0.002, -0.118 - i * 0.018], 0.0012, { color: 0xc8c8d0, seg: 4 });
  return m.build();
}
void lathe; void SH;

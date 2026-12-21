// The modelled arm and hand (the people artist's). Two things live here, both pure geometry (Node runs
// the math in test/hands-check.mjs):
//
// 1. A HAND with a skeleton: a palm, four fingers of three bones each and a thumb of three, posed by joint
//    angles. A pose is 18 numbers (POSES: open, point, pinch, fist, hold, ...), so poses blend: his own
//    hand eases from one grip to the next (LiveHand: one mesh, its vertices moved on the CPU, about 2500
//    of them), and a posed hand can be baked once into a static geometry (bakeHand) for a mesh that many
//    share. Frame: Z = wrist to knuckles, Y = the back of the hand, X = Y x Z, the wrist at the origin.
//    Built as a RIGHT hand (thumb on +X); the left is its mirror.
//
// 2. An ARM skin (ArmSkin): a sleeve with folds at the elbow and a cuff, then a forearm that tapers to an
//    oval wrist, drawn along shoulder -> rounded elbow -> wrist. One mesh, rebuilt in place.

import * as THREE from 'three';
import { Mesher, lambert, markShared } from './gfx.js';
import { dress } from './fabric.js';

const PI = Math.PI;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------------------------------------
// the hand's bones (metres at scale 1): knuckle spots, bone lengths, thickness, how far each finger
// splays when the hand is spread
const FING = [
  { k: [0.0325, 0.002, 0.089], l: [0.034, 0.022, 0.02], r: 0.0136, splay: 0.11 }, // index
  { k: [0.011, 0.004, 0.094], l: [0.038, 0.025, 0.021], r: 0.014, splay: 0.03 }, // middle
  { k: [-0.011, 0.003, 0.09], l: [0.034, 0.023, 0.02], r: 0.0134, splay: -0.06 }, // ring
  { k: [-0.0315, 0.0, 0.081], l: [0.026, 0.018, 0.017], r: 0.012, splay: -0.15 }, // pinky
];
const THUMB = { k: [0.03, -0.007, 0.026], l: [0.036, 0.028, 0.025], r: 0.0152 };
export const NB = 16; // bones: 0 palm, 1..12 fingers (3 each), 13..15 thumb

// a pose: 4 fingers x [knuckle, middle, end] bend (radians, toward the palm), the spread (0..1), and the
// thumb [swing out from the palm's side, swing toward the palm, roll, middle bend, end bend]
const P = (f, spread, t) => Float32Array.from([...f.flat(), spread, ...t]);
const CURL = [1.42, 1.62, 0.62];
export const POSES = {
  open: P([[0.1, 0.2, 0.12], [0.14, 0.24, 0.14], [0.2, 0.3, 0.18], [0.27, 0.36, 0.2]], 1, [0.62, 0.3, -0.7, 0.12, 0.2]),
  flat: P([[0.02, 0.05, 0.03], [0.03, 0.06, 0.03], [0.04, 0.07, 0.04], [0.06, 0.09, 0.05]], 0.7, [0.7, 0.15, -0.5, 0.05, 0.1]),
  point: P([[0.03, 0.05, 0.03], CURL, CURL, [1.48, 1.62, 0.62]], 0.15, [-0.3, 1.1, -3.1, 0.3, 0.3]),
  fist: P([CURL, CURL, CURL, [1.48, 1.62, 0.62]], 0.12, [-0.3, 1.1, -3.1, 0.3, 0.3]),
  pinch: P([[1.1, 0.4, 0.3], [1.17, 0.45, 0.32], [1.3, 1.1, 0.5], [1.38, 1.25, 0.55]], 0.2, [0.0, 0.9, -2.7, 0.0, 0.1]),
  // the fan held from below: the fingers lie behind the cards, the thumb comes round in front and pins them
  hold: P([[0.0, 0.07, 0.06], [0.0, 0.08, 0.06], [0.02, 0.1, 0.07], [0.05, 0.14, 0.09]], 0.75, [-0.3, 0.5, -3.1, 0.15, 0.3]),
  // his own left hand under his fan, seen from his side: flat fingers hidden behind the cards, the thumb on the first card's face
  fanYou: P([[-0.12, 0.05, 0.05], [-0.12, 0.06, 0.05], [-0.1, 0.08, 0.06], [-0.08, 0.1, 0.08]], 0.35, [0.0, 1.2, -2.5, 0.9, 0.3]),
  gun: P([[0.02, 0.04, 0.02], CURL, CURL, [1.48, 1.62, 0.62]], 0.1, [1.1, 0.05, -0.5, 0.0, 0.05]),
  horns: P([[0.02, 0.04, 0.02], CURL, CURL, [0.04, 0.06, 0.04]], 0.9, [-0.3, 1.1, -3.1, 0.3, 0.3]),
  phone: P([[0.75, 0.85, 0.4], [0.8, 0.9, 0.42], [0.85, 0.92, 0.45], [0.9, 0.95, 0.5]], 0.25, [0.35, 0.75, -1.2, 0.2, 0.3]),
  // (holds round, 17 Dec; fitted by test/tmp-less numerics: the pads' distance measured on the bones) a joint held between the thumb and index pads (10 mm apart: a
  // joint's filter end), the other three fingers loosely curled; a small glass held by the thumb and the index and middle pads (44 mm: a shot glass's wall);
  // a phone cradled across the palm, the four fingers curled round its far edge, the thumb along its near edge
  smoke: P([[0.83, 0.9, 0.23], [0.95, 1.05, 0.5], [1.1, 1.2, 0.5], [1.2, 1.25, 0.55]], 0.3, [0.05, 0.89, -2.65, 0.17, 0.2]),
  // the cigar: the same hold, the pads 24 mm apart (a cigar's girth)
  cigar: P([[0.73, 0.72, 0.15], [0.95, 1.05, 0.5], [1.1, 1.2, 0.5], [1.2, 1.25, 0.55]], 0.3, [0.23, 1.03, -2.76, 0.16, 0.07]),
  cup: P([[0.87, 0.85, 0.27], [0.76, 0.98, 0.45], [1.15, 1.2, 0.5], [1.25, 1.3, 0.55]], 0.35, [0.03, 1.28, -2.84, -0.14, 0.16]),
  cradle: P([[0.6, 0.9, 0.7], [0.65, 0.95, 0.7], [0.7, 1.0, 0.7], [0.8, 1.0, 0.7]], 0.3, [0.3, 0.5, -1.6, 0.2, 0.3]),
  // the gestures round (17 Dec): the middle finger alone straight up out of a fist, the thumb tucked over the curled ones
  bird: P([CURL, [0.0, 0.02, 0.0], CURL, [1.48, 1.62, 0.62]], 0.1, [-0.3, 1.1, -3.1, 0.3, 0.3]),
  // the OK sign: thumb and index tips meeting in a ring (fitted so the two tips are 5 mm apart: test/gestures-check.mjs
  // measures it), the other three straight and fanned
  ok: P([[0.824, 0.896, 0.227], [0.05, 0.12, 0.08], [0.1, 0.16, 0.1], [0.16, 0.2, 0.12]], 0.9, [0.086, 0.9, -2.7, 0.174, 0.204]),
};
export const poseOf = (name) => POSES[name] || POSES.open;

// ------------------------------------------------------------------------------------------------
// the bones' matrices for a pose (hand frame, right hand, scale k)
const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _c = new THREE.Matrix4();
export function newBones() { return Array.from({ length: NB }, () => new THREE.Matrix4()); }
export function handBones(pose, k = 1, out = newBones()) {
  out[0].identity();
  const spread = pose[12];
  for (let i = 0; i < 4; i++) {
    const F = FING[i], b = 1 + i * 3;
    out[b].makeTranslation(F.k[0] * k, F.k[1] * k, F.k[2] * k).multiply(_a.makeRotationY(F.splay * spread)).multiply(_b.makeRotationX(pose[i * 3]));
    out[b + 1].copy(out[b]).multiply(_a.makeTranslation(0, 0, F.l[0] * k)).multiply(_b.makeRotationX(pose[i * 3 + 1]));
    out[b + 2].copy(out[b + 1]).multiply(_a.makeTranslation(0, 0, F.l[1] * k)).multiply(_b.makeRotationX(pose[i * 3 + 2]));
  }
  const T = THUMB;
  out[13].makeTranslation(T.k[0] * k, T.k[1] * k, T.k[2] * k).multiply(_a.makeRotationY(pose[13])).multiply(_b.makeRotationX(pose[14])).multiply(_c.makeRotationZ(pose[15]));
  out[14].copy(out[13]).multiply(_a.makeTranslation(0, 0, T.l[0] * k)).multiply(_b.makeRotationX(pose[16]));
  out[15].copy(out[14]).multiply(_a.makeTranslation(0, 0, T.l[1] * k)).multiply(_b.makeRotationX(pose[17]));
  return out;
}
// points on a posed hand (hand frame, right hand): the index fingertip, the thumb's tip, and the pinch point
// (between the thumb's pad and the pads of the first two fingers: a card is held there)
const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3();
export function handPoint(bones, which, k = 1, out = new THREE.Vector3()) {
  const tip = (b, l, r) => _p1.set(0, 0, (l + r * 0.55) * k).applyMatrix4(bones[b]);
  if (which === 'index') return out.copy(tip(3, FING[0].l[2], FING[0].r));
  if (which === 'middle') return out.copy(tip(6, FING[1].l[2], FING[1].r));
  if (which === 'thumb') return out.copy(tip(15, THUMB.l[2], THUMB.r));
  // pinch: pads, not tips (a little back from the end, on the palm side)
  _p2.set(0, -FING[0].r * 0.8 * k, FING[0].l[2] * 0.75 * k).applyMatrix4(bones[3]);
  _p3.set(0, -FING[1].r * 0.8 * k, FING[1].l[2] * 0.75 * k).applyMatrix4(bones[6]);
  out.addVectors(_p2, _p3).multiplyScalar(0.5);
  _p2.set(0, -THUMB.r * 0.8 * k, THUMB.l[2] * 0.7 * k).applyMatrix4(bones[15]);
  return out.add(_p2).multiplyScalar(0.5);
}

// ------------------------------------------------------------------------------------------------
// the hand's surface, each piece rigid on one bone (stored in that bone's own frame). Colours are tints
// (multiplied by the skin colour when a hand is made): nails paler, palm side a touch warmer.
// detail 1: his own hand, seen close; detail 0: a hand across the table.
const BASES = [];
export function handBase(detail = 1) {
  if (BASES[detail]) return BASES[detail];
  const m = new Mesher(), hi = detail > 0, sw = hi ? 12 : 8, sh = hi ? 8 : 5, cs = hi ? 12 : 8;
  const SKIN = new THREE.Color(1, 1, 1), NAIL = new THREE.Color(1.2, 1.12, 1.1), PAD = new THREE.Color(1.08, 0.93, 0.9), CREASE = new THREE.Color(0.91, 0.82, 0.78), KNUCK = new THREE.Color(0.93, 0.83, 0.79), WARM = new THREE.Color(1.05, 0.94, 0.9); // (polish round: a rosier palm and finger pads, darker joint creases, a warmer overall pass)
  const origin = [[0, 0, 0]];
  // ---- the palm: a squarish cushion, narrower at the wrist, the back flatter than the inside
  {
    const g = new THREE.SphereGeometry(1, hi ? 22 : 14, hi ? 14 : 9), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const q = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
      x = q(x); z = q(z); y = Math.sign(y) * Math.abs(y) ** 0.85;
      const zz = (z + 1) / 2; // 0 at the wrist end .. 1 at the knuckles
      const w = 0.036 + 0.011 * sm(0, 0.75, zz); // half width: wrist 0.036 -> knuckles 0.047
      const th = y > 0 ? 0.0155 : 0.0185; // the back flatter, the palm fuller
      const kn = 0.004 * sm(0.55, 1, zz) * (1 - x * x * 0.5); // the knuckle line follows the fingers' arc
      p.setXYZ(i, x * w - 0.0005, y * th + 0.0005, 0.046 + z * (0.047 + kn));
    }
    g.computeVertexNormals();
    m.add(g, { color: WARM, grad: 0, bone: 0 });
  }
  // (polish round) the back of the hand: four knuckles, and the palm's three lines (heart, head, life), thin ridges tinted darker
  for (let i = 0; i < 4; i++) { const F = FING[i]; m.sphere(1, { x: F.k[0], y: F.k[1] + 0.012, z: F.k[2] - 0.006, sx: 0.0105, sy: 0.0052, sz: 0.0085, color: KNUCK, grad: 0, bone: 0 }, 8, 5); }
  if (hi) {
    // (the table-life review, 21 Dec: rods of 2.2 mm standing out of the palm read as "thin tan sticks" across an open palm; now thin lines sunk into it)
    m.rod([-0.03, -0.0172, 0.066], [0.03, -0.0182, 0.076], 0.0011, { color: CREASE, grad: 0, seg: 4, bone: 0 });
    m.rod([-0.026, -0.0182, 0.052], [0.026, -0.019, 0.064], 0.0011, { color: CREASE, grad: 0, seg: 4, bone: 0 });
    m.rod([0.026, -0.0179, 0.07], [0.012, -0.0184, 0.032], 0.0011, { color: CREASE, grad: 0, seg: 4, bone: 0 });
  }
  // the wrist: a rounded oval (no flat ends: it was a capped cylinder whose back face showed when the wrist
  // bent) a little slimmer than any forearm's wrist, so the forearm's dome closes into it and it runs on into the palm
  m.sphere(1, { y: 0.0005, z: 0.006, sx: 0.0272, sy: 0.0192, sz: 0.033, color: SKIN, grad: 0, bone: 0 }, hi ? 16 : 10, hi ? 10 : 7);
  // the heel pads of the palm (thumb side and little-finger side) and the web between thumb and index
  m.sphere(1, { x: 0.02, y: -0.012, z: 0.032, sx: 0.021, sy: 0.013, sz: 0.027, color: PAD, grad: 0, bone: 0 }, sw, sh);
  m.sphere(1, { x: -0.025, y: -0.011, z: 0.036, sx: 0.016, sy: 0.012, sz: 0.03, color: PAD, grad: 0, bone: 0 }, sw, sh);
  m.sphere(1, { x: 0.031, y: -0.004, z: 0.058, sx: 0.014, sy: 0.011, sz: 0.021, color: SKIN, grad: 0, bone: 0 }, sw, sh);
  // ---- a finger or the thumb: three tapered bones with a ball at every joint, a rounded tip and a nail
  const digit = (b0, F, fat) => {
    for (let j = 0; j < 3; j++) {
      const l = F.l[j], r0 = F.r * (j === 0 ? fat : 1 - 0.05 * j), r1 = F.r * (1 - 0.05 * (j + 1));
      origin[b0 + j] = null; // (filled below from the bind chain)
      m.add(new THREE.CylinderGeometry(r1, r0, l, cs, 1, true), { z: l / 2, rx: PI / 2, color: SKIN, grad: 0, bone: b0 + j });
      m.sphere(r0 * 1.03, { color: j === 0 ? SKIN : CREASE, grad: 0, bone: b0 + j }, sw, sh);
      if (j === 2) {
        m.sphere(r1, { z: l, sz: 1.12, color: PAD, grad: 0, bone: b0 + j }, sw, sh);
        m.sphere(1, { y: r1 * 0.62, z: l * 0.66, sx: r1 * 0.7, sy: r1 * 0.42, sz: l * 0.42, color: NAIL, grad: 0, bone: b0 + j }, hi ? 10 : 6, hi ? 6 : 4);
      }
    }
  };
  for (let i = 0; i < 4; i++) digit(1 + i * 3, FING[i], 1.04);
  digit(13, THUMB, 1.22);
  const g = m.build();
  const base = { pos: g.attributes.position.array, nor: g.attributes.normal.array, tint: g.attributes.color.array, bone: new Uint8Array(g.attributes.position.count), index: Array.from(g.index.array), n: g.attributes.position.count };
  const si = g.attributes.skinIndex.array; for (let i = 0; i < base.n; i++) base.bone[i] = si[i * 4];
  base.tris = base.index.length / 3;
  BASES[detail] = base;
  return base;
}

// move a hand's vertices to a pose: out position and normal arrays (hand frame); mirror = the left hand
const _e = new Float32Array(NB * 16);
export function skinHand(base, bones, pos, nor, mirror = false, k = 1) {
  for (let b = 0; b < NB; b++) _e.set(bones[b].elements, b * 16);
  const sx = mirror ? -1 : 1, P0 = base.pos, N0 = base.nor;
  for (let i = 0; i < base.n; i++) {
    const o = i * 3, e = base.bone[i] * 16, x = P0[o] * k, y = P0[o + 1] * k, z = P0[o + 2] * k, nx = N0[o], ny = N0[o + 1], nz = N0[o + 2];
    pos[o] = sx * (_e[e] * x + _e[e + 4] * y + _e[e + 8] * z + _e[e + 12]);
    pos[o + 1] = _e[e + 1] * x + _e[e + 5] * y + _e[e + 9] * z + _e[e + 13];
    pos[o + 2] = _e[e + 2] * x + _e[e + 6] * y + _e[e + 10] * z + _e[e + 14];
    nor[o] = sx * (_e[e] * nx + _e[e + 4] * ny + _e[e + 8] * nz);
    nor[o + 1] = _e[e + 1] * nx + _e[e + 5] * ny + _e[e + 9] * nz;
    nor[o + 2] = _e[e + 2] * nx + _e[e + 6] * ny + _e[e + 10] * nz;
  }
}
function handColors(base, skinHex) {
  const c = new THREE.Color(skinHex), col = new Float32Array(base.n * 3), t = base.tint;
  for (let i = 0; i < base.n; i++) { col[i * 3] = Math.min(1, c.r * t[i * 3]); col[i * 3 + 1] = Math.min(1, c.g * t[i * 3 + 1]); col[i * 3 + 2] = Math.min(1, c.b * t[i * 3 + 2]); }
  return col;
}
const flipped = (idx) => { const o = idx.slice(); for (let i = 0; i < o.length; i += 3) { const t = o[i + 1]; o[i + 1] = o[i + 2]; o[i + 2] = t; } return o; };

// the painted shade: 1 facing the light, down to 0.62 facing away, a soft edge between
export const shadeOf = (d) => { const t = Math.min(1, Math.max(0, d * 0.5 + 0.5)); return 0.62 + 0.38 * t * t * (3 - 2 * t); };
// a hand whose pose changes every frame (his own): side -1 = right, +1 = left
export class LiveHand {
  constructor(side, skinHex, scale = 1, detail = 1) {
    const base = this.base = handBase(detail); this.side = side; this.k = scale;
    this.pos = new Float32Array(base.n * 3); this.nor = new Float32Array(base.n * 3);
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.na = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
    this.col0 = handColors(base, skinHex); this.col = Float32Array.from(this.col0); this.ca = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('normal', this.na); g.setAttribute('color', this.ca);
    g.setIndex(side > 0 ? flipped(base.index) : base.index);
    this.mesh = new THREE.Mesh(g, lambert()); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false;
    this.pose = Float32Array.from(POSES.open); this.bones = newBones();
    this.apply();
  }
  // ease the pose toward a named one (rate per second; 0 = at once)
  toward(name, dt, rate = 20) {
    const t = poseOf(name), k = rate > 0 ? 1 - Math.exp(-Math.max(0, dt) * rate) : 1, p = this.pose;
    for (let i = 0; i < 18; i++) p[i] += (t[i] - p[i]) * k;
    return this;
  }
  apply() {
    handBones(this.pose, this.k, this.bones);
    skinHand(this.base, this.bones, this.pos, this.nor, this.side > 0, this.k);
    this.pa.needsUpdate = true; this.na.needsUpdate = true;
  }
  // a light and a shadow side painted into the colours (l: the light's direction in the hand's frame), on
  // top of the scene's lights, so the hand reads round whatever the lights do
  shade(lx, ly, lz) {
    const n = this.nor, c = this.col, c0 = this.col0;
    for (let i = 0; i < c.length; i += 3) { const k = 0.74 + 0.26 * (shadeOf(n[i] * lx + n[i + 1] * ly + n[i + 2] * lz) - 0.62) / 0.38; c[i] = c0[i] * Math.pow(k, 0.5); c[i + 1] = c0[i + 1] * Math.pow(k, 0.95); c[i + 2] = c0[i + 2] * Math.pow(k, 1.2); } // (polish round: the shadow side goes warmer, redder, not grey-brown)
    this.ca.needsUpdate = true;
  }
  // a point of the posed hand in the hand's frame ('index' | 'thumb' | 'pinch'), mirrored for a left hand
  point(which, out) { handPoint(this.bones, which, this.k, out); if (this.side > 0) out.x = -out.x; return out; }
}

// a posed hand baked into a static geometry, shared by every mesh that asks for the same one
const BAKED = new Map();
export function bakeHand(shape, side, skinHex, scale = 1, detail = 0) {
  const key = `${shape}|${side}|${skinHex}|${scale.toFixed(3)}|${detail}`;
  if (BAKED.has(key)) return BAKED.get(key);
  const base = handBase(detail), n0 = base.n;
  let pos = new Float32Array(n0 * 3), nor = new Float32Array(n0 * 3), col = handColors(base, skinHex), index = side > 0 ? flipped(base.index) : base.index;
  skinHand(base, handBones(poseOf(shape), scale), pos, nor, side > 0, scale);
  if (shape === 'phone') { // the phone she films with: held in the curled fingers, its screen toward the palm's side
    const m = new Mesher(), k = scale, sx = side > 0 ? -1 : 1;
    // (fix round) it reads as a phone from any side: a bright case with rounded corners, a pale rim round a lit
    // screen, a camera bump (it was a black slab that read as a hole)
    const cx = sx * 0.002 * k, cz = 0.1 * k;
    m.box(0.064 * k, 0.009 * k, 0.135 * k, { x: cx, y: -0.047 * k, z: cz, color: 0xf07a1e, grad: 0 });
    m.box(0.07 * k, 0.009 * k, 0.123 * k, { x: cx, y: -0.047 * k, z: cz, color: 0xf07a1e, grad: 0 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.add(new THREE.CylinderGeometry(0.003 * k, 0.003 * k, 0.009 * k, 8), { x: cx + a * 0.032 * k, y: -0.047 * k, z: cz + b * 0.0615 * k, color: 0xf07a1e, grad: 0 });
    m.box(0.064 * k, 0.0012 * k, 0.128 * k, { x: cx, y: -0.0518 * k, z: cz, color: 0xdedede, grad: 0 });
    m.box(0.058 * k, 0.0012 * k, 0.118 * k, { x: cx, y: -0.0526 * k, z: cz, color: 0x8ad0ff, grad: 0 });
    m.box(0.02 * k, 0.003 * k, 0.026 * k, { x: cx - sx * 0.018 * k, y: -0.0418 * k, z: cz + 0.045 * k, color: 0x22222a, grad: 0 });
    const g2 = m.build(), a = (x, y) => { const o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return o; };
    pos = a(pos, g2.attributes.position.array); nor = a(nor, g2.attributes.normal.array); col = a(col, g2.attributes.color.array);
    index = index.concat(Array.from(g2.index.array, (i) => i + n0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index); g.computeBoundingSphere();
  markShared(g); BAKED.set(key, g);
  return g;
}
export const handTris = (detail = 0) => handBase(detail).tris;

// ------------------------------------------------------------------------------------------------
// The arm's skin. s runs 0 (shoulder) .. 1 (elbow) .. 2 (wrist). o: { sides, rSh, rEl, rWr (bare-arm radii
// at the shoulder, elbow and wrist), sleeveEnd (s where the clothes end: 2 = to the wrist), sleeve, cuff,
// skin (colours), cloth (how loose the sleeve is), cuffed (a cuff band at the sleeve's end), from (the
// first s drawn: his own left forearm starts at the elbow) }
// (fix round, 17 Dec) The tube faces OUTWARD now (it was built inside out, so the near wall was culled and the
// inside of the far wall and of the end caps showed: the "cut caps" and the dull pipes). The elbow is a round
// arc whose rings are spread by the bend's outer length, so a folded arm shows a round elbow, never a flat
// face. The wrist's last rings turn half way with the hand, and the forearm closes in a short dome inside the
// hand's rounded wrist: no cut face at any angle.
const _pc = new THREE.Color();
const _t = new THREE.Vector3(), _n = new THREE.Vector3(), _bn = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3();
const _u1 = new THREE.Vector3(), _u2 = new THREE.Vector3(), _m1 = new THREE.Vector3(), _T1 = new THREE.Vector3(), _Cc = new THREE.Vector3(), _Zh = new THREE.Vector3(), _te = new THREE.Vector3();
// the dome that closes the wrist: [how far past the wrist, how wide] (in wrist radii), then the tip
const DOME = [[0.2, 0.94], [0.36, 0.76], [0.46, 0.46]], DOME_TIP = 0.5;
const ELBOW_B = 0.2; // the bend's reach either side of the elbow (in s)
export class ArmSkin {
  constructor(o = {}) {
    const sides = this.sides = o.sides || 16, se = this.se = Math.min(1.93, o.sleeveEnd ?? 1.9), from = o.from || 0;
    this.o = { rSh: 0.05, rEl: 0.04, rWr: 0.026, cloth: 0.16, cuffed: true, ...o };
    const cuffed = this.o.cuffed && se > 0.2, cw = this.o.cuffW || 0.075; // the cuff's width in s
    // ---- which rings: even steps, closer together round the elbow (the folds and the bend), and the cuff's hard edges
    const ss = [];
    for (let s = from; s < 2 - 1e-6; s += (s > 0.74 && s < 1.26 ? 0.0325 : 0.075)) ss.push(s);
    ss.push(2);
    const edges = cuffed ? [se - cw - 0.002, se - cw, se, se + 0.002] : [se, se + 0.002];
    const extra = (o.extraS || []).filter((e) => e > from && e < 2); // (fix round) more hard edges (a watch strap)
    const keep = ss.filter((s) => edges.every((e) => Math.abs(s - e) > 0.02) && extra.every((e) => Math.abs(s - e) > 0.015));
    const all = [...keep.map((s) => ({ s })), ...edges.filter((e) => e > from && e < 2).map((s, i) => ({ s, edge: (cuffed ? i : i + 2) })), ...extra.map((s) => ({ s }))].sort((a, b) => a.s - b.s);
    for (let k = 0; k < DOME.length; k++) all.push({ s: 2, dome: k + 1 });
    const R = this.R = all.length; this.rings = all; this.RW = R - 1 - DOME.length; // RW: the wrist's ring
    const sc = new THREE.Color(o.sleeve ?? 0x6688cc), cc = new THREE.Color(o.cuff ?? 0xdde4f0), kc = new THREE.Color(o.skin ?? 0xe9b48e);
    const col = new Float32Array((R * sides + 2) * 3), idx = [];
    for (let i = 0; i < R; i++) {
      const g = all[i], s = g.s;
      // 0 sleeve, 1 cuff, 2 skin
      g.kind = s > se + 0.001 ? 2 : cuffed && s >= se - cw - 0.0005 ? 1 : 0;
      // the folds: ridges and valleys in the cloth round the elbow, and a gather just above the cuff
      const fold = g.kind === 0 ? Math.sin((s - 1) * 2 * PI / 0.13) * Math.exp(-(((s - 1) / 0.16) ** 2)) + 0.6 * Math.sin((s - se) * 2 * PI / 0.11) * Math.exp(-(((s - (se - cw)) / 0.1) ** 2)) : 0;
      g.fold = fold;
      g.puff = g.kind === 0 ? 0.08 * Math.exp(-(((se - cw - s) / 0.16) ** 2)) : 0; // the sleeve bags a little before the cuff
      const c = g.kind === 2 ? kc : g.kind === 1 ? cc : sc, dk = g.kind === 0 ? 1 - 0.13 * Math.max(0, -fold) + 0.04 * Math.max(0, fold) : g.kind === 1 ? 0.97 + 0.03 * Math.sin((s - se) * 220) : 1;
      for (let j = 0; j < sides; j++) {
        const pc = o.paint ? o.paint(s, j / sides, g.kind) : null, q = pc ? _pc.set(pc) : c, d2 = pc ? 1 : dk; // paint: a stripe, a wristband
        col.set([Math.min(1, q.r * d2), Math.min(1, q.g * d2), Math.min(1, q.b * d2)], (i * sides + j) * 3);
      }
    }
    // (polish round) what the cloth is made of, for fabric.js's shader: metres across, metres along, material code
    const fab = new Float32Array((R * sides + 2) * 3), fabSleeve = o.fab ?? 1, fk = o.fabK ?? 1;
    this.sv = new Float32Array(R * sides + 2); for (let i = 0; i < R; i++) for (let j = 0; j < sides; j++) this.sv[i * sides + j] = all[i].s; // each vertex's s, for the shoulder fade in shade()
    for (let i = 0; i < R; i++) { const g = all[i]; for (let j = 0; j < sides; j++) { const k = (i * sides + j) * 3; fab[k] = (j / sides) * 0.24 * fk; fab[k + 1] = g.s * 0.3 * fk; fab[k + 2] = g.kind === 2 ? 0 : g.kind === 1 ? 3 : fabSleeve; } }
    // the faces turn outward (counter-clockwise seen from outside)
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = (i + 1) * sides + j, d = (i + 1) * sides + (j + 1) % sides; idx.push(a, b, c, b, d, c); }
    const c0 = R * sides, c1 = c0 + 1, last = (R - 1) * sides;
    for (let j = 0; j < sides; j++) { idx.push(c0, (j + 1) % sides, j); idx.push(c1, last + j, last + (j + 1) % sides); }
    { const a = all[0].kind === 2 ? kc : sc, b = all[R - 1].kind === 2 ? kc : all[R - 1].kind === 1 ? cc : sc; col.set([a.r * 0.8, a.g * 0.8, a.b * 0.8], c0 * 3); col.set([b.r, b.g, b.b], c1 * 3); }
    this.sv[c0] = all[0].s; this.sv[c1] = 2;
    this.pos = new Float32Array((R * sides + 2) * 3);
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((R * sides + 2) * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.col0 = col; this.col = Float32Array.from(col); this.ca = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('color', this.ca); g.setAttribute('aFab', new THREE.BufferAttribute(fab, 3)); g.setIndex(idx);
    this.geo = g; this.mesh = new THREE.Mesh(g, dress(lambert(), { arm: true })); this.mesh.frustumCulled = false;
    this.p = Array.from({ length: R }, () => new THREE.Vector3()); this.tg = Array.from({ length: R }, () => new THREE.Vector3());
    this.pts = this.p.slice(0, this.RW + 1); // (fix round) the centre line where look.js's contact shadows read it (they read `pts`: arms dropped no shadow on the cloth)
    this.rad = new Float32Array(R); // the radius of each ring as last drawn (the checks read it)
    this.tris = idx.length / 3;
    this.bend = { La: 1, Lb: 1, phi: 0, d: 0, rho: 0, l1: 0, wA: 0, l2: 0, tot: 0 };
  }
  // the bare arm's radius at s
  bare(s) {
    const o = this.o;
    if (s <= 1) return o.rSh + (o.rEl - o.rSh) * s + o.rSh * 0.05 * Math.sin(PI * s) + o.rEl * 0.05 * Math.exp(-(((s - 1) / 0.07) ** 2)); // a hint of an upper arm, the elbow's knob
    const t = s - 1;
    return o.rWr + (o.rEl - o.rWr) * (1 - t) ** 1.25 + o.rEl * 0.09 * Math.exp(-(((t - 0.2) / 0.2) ** 2)) + o.rEl * 0.05 * Math.exp(-((t / 0.07) ** 2)); // the forearm's muscle, then the taper
  }
  radiusAt(g) {
    const o = this.o, r = this.bare(g.s);
    if (g.kind === 2) return r * (g.edge === 3 ? 1.01 : 1) * (o.bump ? o.bump(g.s) : 1);
    if (g.kind === 1) return r * (1 + o.cloth * 0.75) + 0.0015;
    return r * (1 + o.cloth + g.puff + 0.045 * g.fold) * (g.edge === 0 ? 0.97 : 1);
  }
  // the centre line at s and its direction: straight bones joined at the elbow by a round arc. The arc's
  // rings are spread by the length of the bend's OUTER side, so a sharp fold still gets enough of them to
  // draw a round elbow (a fold the arc can't round off becomes a ball joint, never a flat face)
  at(S, E, W, s, out, tan = _te) {
    const B = this.bend, b = ELBOW_B;
    if (s <= 1 - b || B.tot <= 0) { if (s <= 1) { out.lerpVectors(S, E, s); tan.copy(_u1); } else { out.copy(E).addScaledVector(_u2, (s - 1) * B.Lb); tan.copy(_u2); } return out; }
    if (s >= 1 + b) { out.copy(E).addScaledVector(_u2, (s - 1) * B.Lb); tan.copy(_u2); return out; }
    const lam = ((s - (1 - b)) / (2 * b)) * B.tot;
    if (lam < B.l1) { out.copy(E).addScaledVector(_u1, -(b * B.La - lam)); tan.copy(_u1); return out; }
    if (lam < B.l1 + B.wA) {
      const a = ((lam - B.l1) / B.wA) * B.phi, ca = Math.cos(a), sa = Math.sin(a);
      out.copy(_Cc).addScaledVector(_m1, -ca * B.rho).addScaledVector(_u1, sa * B.rho);
      tan.copy(_u1).multiplyScalar(ca).addScaledVector(_m1, sa).normalize();
      return out;
    }
    out.copy(E).addScaledVector(_u2, B.d + (lam - B.l1 - B.wA)); tan.copy(_u2); return out;
  }
  // S, E, W: shoulder, elbow, wrist. X, Y: the hand's side and back axes at the wrist (the wrist is an oval
  // that lies the way the hand does); left out, any frame.
  set(S, E, W, X = null, Y = null) {
    const R = this.R, RW = this.RW, sides = this.sides, p = this.p, tg = this.tg, pos = this.pos, fast = !!this.o.fast, nor = this.geo.attributes.normal.array, o = this.o, B = this.bend;
    // the bones and the bend
    B.La = S.distanceTo(E); B.Lb = E.distanceTo(W);
    _u1.subVectors(E, S); if (B.La > 1e-7) _u1.divideScalar(B.La); else _u1.subVectors(W, S).normalize();
    _u2.subVectors(W, E); if (B.Lb > 1e-7) _u2.divideScalar(B.Lb); else _u2.copy(_u1);
    if (_u1.lengthSq() < 0.5) _u1.set(0, 0, 1); if (_u2.lengthSq() < 0.5) _u2.copy(_u1);
    const cph = Math.min(1, Math.max(-1, _u1.dot(_u2)));
    B.phi = Math.acos(cph);
    _m1.copy(_u2).addScaledVector(_u1, -cph);
    const b = ELBOW_B, rr = o.rEl * (1 + o.cloth);
    if (B.phi < 1e-3 || _m1.lengthSq() < 1e-10) { B.phi = 0; B.d = 0; B.rho = 0; B.l1 = b * B.La; B.wA = 0; B.l2 = b * B.Lb; }
    else {
      _m1.normalize();
      const th = Math.tan(Math.min(B.phi, 3.1) / 2), dmax = 0.8 * b * Math.min(B.La, B.Lb);
      B.d = Math.min(rr * 1.1 * th, dmax); B.rho = B.d / th;
      B.l1 = b * B.La - B.d; B.l2 = b * B.Lb - B.d; B.wA = B.phi * (B.rho + rr);
    }
    B.tot = B.l1 + B.wA + B.l2;
    _T1.copy(E).addScaledVector(_u1, -B.d); _Cc.copy(_T1).addScaledVector(_m1, B.rho);
    // the hand's own direction (the wrist's last rings turn half way toward it)
    let hz = false;
    if (X && Y) { _Zh.crossVectors(X, Y); hz = _Zh.lengthSq() > 0.5; if (hz) _Zh.normalize(); }
    for (let i = 0; i <= RW; i++) {
      const s = this.rings[i].s;
      this.at(S, E, W, s, p[i], tg[i]);
      if (hz && s > 1.8) { const w = 0.5 * sm(1.8, 2, s); tg[i].multiplyScalar(1 - w).addScaledVector(_Zh, w).normalize(); }
    }
    // the frame: from the hand at the wrist, carried back up the arm without twisting
    const n = _n; if (X) n.copy(X); else n.set(1, 0, 0);
    let nW = null;
    for (let i = RW; i >= 0; i--) {
      const t = tg[i];
      n.addScaledVector(t, -n.dot(t)); if (n.lengthSq() < 1e-8) { n.set(0, 1, 0).addScaledVector(t, -t.y); if (n.lengthSq() < 1e-8) n.set(1, 0, 0); } n.normalize();
      const bb = _bn.crossVectors(t, n);
      const g = this.rings[i], r = this.radiusAt(g), oval = sm(1.25, 2, g.s) * (g.kind === 2 ? 1 : 0.6), rx = r * (1 + 0.16 * oval), ry = r * (1 - 0.14 * oval);
      this.rad[i] = r;
      this.ring(i, p[i], n, bb, rx, ry, 1, 0, t, fast);
      if (i === RW) { nW = _q.copy(n); this._rx = rx; this._ry = ry; }
    }
    // the dome past the wrist, along the wrist's last direction, in the wrist's own frame
    const tW = tg[RW], rW = this.rad[RW];
    if (nW) { n.copy(nW); const bb = _bn.crossVectors(tW, n);
      for (let k = 0; k < DOME.length; k++) {
        const i = RW + 1 + k, [off, wd] = DOME[k];
        p[i].copy(p[RW]).addScaledVector(tW, off * rW); tg[i].copy(tW); this.rad[i] = rW * wd;
        this.ring(i, p[i], n, bb, this._rx * wd, this._ry * wd, 1, Math.sqrt(Math.max(0, 1 - wd * wd)), tW, fast);
      } }
    const c0 = R * sides * 3;
    _d.copy(p[0]).addScaledVector(tg[0], -this.rad[0] * 0.5); pos[c0] = _d.x; pos[c0 + 1] = _d.y; pos[c0 + 2] = _d.z;
    _d.copy(p[RW]).addScaledVector(tW, rW * DOME_TIP); pos[c0 + 3] = _d.x; pos[c0 + 4] = _d.y; pos[c0 + 5] = _d.z;
    this.pa.needsUpdate = true;
    // (fast: normals straight out from the centre line, for the arms across the table; else from the surface, folds and all)
    if (fast) { const c0n = R * sides * 3; nor[c0n] = -tg[0].x; nor[c0n + 1] = -tg[0].y; nor[c0n + 2] = -tg[0].z; nor[c0n + 3] = tW.x; nor[c0n + 4] = tW.y; nor[c0n + 5] = tW.z; this.geo.attributes.normal.needsUpdate = true; }
    else this.geo.computeVertexNormals();
  }
  // one ring of vertices: centre P, frame n / bb across, radii rx ry; fast normals tilt forward by fwd (the dome)
  ring(i, P0, n, bb, rx, ry, _k, fwd, t, fast) {
    const sides = this.sides, pos = this.pos, nor = this.geo.attributes.normal.array, cw = Math.sqrt(1 - fwd * fwd);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry, o = (i * sides + j) * 3;
      pos[o] = P0.x + n.x * c + bb.x * s; pos[o + 1] = P0.y + n.y * c + bb.y * s; pos[o + 2] = P0.z + n.z * c + bb.z * s;
      if (fast) { const cu = Math.cos(a) * cw, su = Math.sin(a) * cw; nor[o] = n.x * cu + bb.x * su + t.x * fwd; nor[o + 1] = n.y * cu + bb.y * su + t.y * fwd; nor[o + 2] = n.z * cu + bb.z * su + t.z * fwd; }
    }
  }
  // a light and a shadow side painted into the colours (the light's direction, in the space the arm was set in)
  shade(lx, ly, lz) {
    const n = this.geo.attributes.normal.array, c = this.col, c0 = this.col0;
    const fd = this.o.fadeSh || 0, sv = this.sv;
    for (let i = 0; i < c.length; i += 3) { const k = (0.2 + 0.8 * shadeOf(n[i] * lx + n[i + 1] * ly + n[i + 2] * lz)) * (fd ? 1 - fd * Math.max(0, 1 - sv[i / 3] / 1.15) ** 1.5 : 1); c[i] = c0[i] * k; c[i + 1] = c0[i + 1] * k * (0.97 + 0.03 * k); c[i + 2] = c0[i + 2] * k * (0.94 + 0.06 * k); }
    this.ca.needsUpdate = true;
  }
}

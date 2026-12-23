// THE HAND'S BONES (the looks round, 22 Dec): pure math, no mesh, no picture. A pose is 18 numbers (youarm.js POSES); handBones() makes of them
// the 16 bones everything in the game counts by (0 the palm, 1..12 the fingers, 3 each, 13..15 the thumb), and behind them the helpers that
// keep the skin whole: a joint's skin follows a bone turned HALF way, so a finger closes without pinching flat; the thumb's root turns in
// three steps, so its flesh and the web to the index stretch instead of twisting; the ring and little finger's halves of the palm fold in as
// those fingers curl; the wrist runs on into the forearm.
//
// Frame: Z = wrist to knuckles, Y = the back of the hand, X = Y x Z, the wrist at the origin, metres at scale 1. A RIGHT hand (thumb on +X).
//
// The mesh (hand-mesh.js) is one closed skin, sculpted and weighted by test/hand-sculpt.mjs in the pose BIND. Change a bone's length or place, or
// BIND, and that tool and test/grip-fit.mjs run again.

import * as THREE from 'three';

export const FING = [
  { k: [0.0325, 0.002, 0.089], l: [0.034, 0.022, 0.02], r: [0.0136, 0.0130, 0.0121, 0.0111], splay: 0.11 },   // index: its knuckle's place, bone lengths, radius at the root, the two joints and the tip
  { k: [0.011, 0.004, 0.094], l: [0.038, 0.025, 0.021], r: [0.0139, 0.0133, 0.0124, 0.0114], splay: 0.03 },   // middle
  { k: [-0.011, 0.003, 0.09], l: [0.034, 0.023, 0.02], r: [0.0134, 0.0127, 0.0118, 0.0109], splay: -0.06 },   // ring
  { k: [-0.0315, 0.0, 0.081], l: [0.026, 0.018, 0.017], r: [0.0120, 0.0114, 0.0106, 0.0098], splay: -0.15 },  // little finger
];
export const THUMB = { k: [0.03, -0.007, 0.026], l: [0.036, 0.028, 0.025], r: [0.0170, 0.0146, 0.0142, 0.0127] };
export const NB = 16;    // the bones the game counts by
export const NALL = 37;  // with the helpers: 16..27 half joints of the fingers, 28 29 the thumb's root turning, 30 31 its half joints, 32 33 the folding palm (ring, little finger), 34 half wrist, 35 the forearm, 36 the thumb's web
// the pose the skin was made in: fingers straight and spread well apart, the thumb half way to everything it does
export const BIND = Float32Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.4, 0.6, 0.35, -1.6, 0, 0]);

const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _c = new THREE.Matrix4(), _R = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _s = new THREE.Quaternion(), _t = new THREE.Quaternion(), _i = new THREE.Quaternion(), _z = new THREE.Vector3(), _z0 = new THREE.Vector3();
const thumbR = (p, o) => o.makeRotationY(p[13]).multiply(_b.makeRotationX(p[14])).multiply(_c.makeRotationZ(p[15]));
const RB = thumbR(BIND, new THREE.Matrix4()), RBi = RB.clone().invert(), ZB = new THREE.Vector3(0, 0, 1).transformDirection(RB);
export function newBones() { return Array.from({ length: NALL }, () => new THREE.Matrix4()); }
// how far the palm folds for a pose: the ring and little finger's knuckles come in as those fingers curl (radians about the wrist's side)
const FOLD_Z = 0.026;
const curl = (p, f) => Math.min(1, Math.max(0, (p[f * 3] + p[f * 3 + 1] * 0.6) / 2.4));
const fold = (out, a, k) => { out.makeTranslation(0, 0, FOLD_Z * k).multiply(_a.makeRotationX(a)).multiply(_b.makeTranslation(0, 0, -FOLD_Z * k)); };
// fore: the forearm's direction in the hand's frame (elbow to wrist, a unit vector; null: straight on)
export function handBones(pose, k = 1, out = newBones(), fore = null) {
  out[0].identity(); const spread = pose[12];
  fold(out[32], 0.05 * curl(pose, 2), k); fold(out[33], 0.12 * curl(pose, 3), k);
  for (let i = 0; i < 4; i++) {
    const F = FING[i], b = 1 + i * 3, M = i >= 2 ? out[30 + i] : out[0];
    _a.makeTranslation(F.k[0] * k, F.k[1] * k, F.k[2] * k).premultiply(M);
    out[15 + b].copy(_a).multiply(_b.makeRotationY(F.splay * spread * 0.5)).multiply(_c.makeRotationX(pose[i * 3] * 0.5));
    out[b].copy(_a).multiply(_b.makeRotationY(F.splay * spread)).multiply(_c.makeRotationX(pose[i * 3]));
    for (let j = 1; j < 3; j++) {
      const P = out[b + j - 1]; _a.copy(P).multiply(_b.makeTranslation(0, 0, F.l[j - 1] * k));
      out[15 + b + j].copy(_a).multiply(_b.makeRotationX(pose[i * 3 + j] * 0.5));
      out[b + j].copy(_a).multiply(_b.makeRotationX(pose[i * 3 + j]));
    }
  }
  const T = THUMB;
  thumbR(pose, _R); out[13].makeTranslation(T.k[0] * k, T.k[1] * k, T.k[2] * k).multiply(_R);
  {
    // the root's turn from the bind pose, parted into where the thumb goes (swing) and how it rolls on itself (twist)
    _q.setFromRotationMatrix(_a.copy(_R).multiply(RBi)); _z.set(0, 0, 1).transformDirection(_R); _s.setFromUnitVectors(ZB, _z);
    _t.copy(_q).multiply(_i.copy(_s).invert()); if (_t.w < 0) { _t.x = -_t.x; _t.y = -_t.y; _t.z = -_t.z; _t.w = -_t.w; }
    const step = (b, sw, tw) => {
      _q.identity().slerp(_s, sw); _z0.copy(ZB).applyQuaternion(_q);
      const ang = 2 * Math.atan2(_t.x * _z.x + _t.y * _z.y + _t.z * _z.z, _t.w) * tw; _i.setFromAxisAngle(_z0, ang).multiply(_q);
      out[b].makeRotationFromQuaternion(_i).multiply(RB).setPosition(T.k[0] * k, T.k[1] * k, T.k[2] * k);
    };
    step(28, 0.66, 0.3); step(29, 0.94, 0.68); step(36, 0.42, 0.08);
  }
  for (let j = 1; j < 3; j++) {
    const P = out[12 + j]; _a.copy(P).multiply(_b.makeTranslation(0, 0, T.l[j - 1] * k));
    out[29 + j].copy(_a).multiply(_b.makeRotationX(pose[15 + j] * 0.5));
    out[13 + j].copy(_a).multiply(_b.makeRotationX(pose[15 + j]));
  }
  if (fore) { _z0.set(0, 0, 1); _z.copy(fore).normalize(); _s.setFromUnitVectors(_z0, _z); out[35].makeRotationFromQuaternion(_s); out[34].makeRotationFromQuaternion(_q.identity().slerp(_s, 0.5)); }
  else { out[35].identity(); out[34].identity(); }
  return out;
}

// points on a posed hand (hand frame, right hand): the index fingertip, the thumb's tip, and the pinch point (between the thumb's pad and the pads of
// the first two fingers: a card is held there)
const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3();
export function handPoint(bones, which, k = 1, out = new THREE.Vector3()) {
  const tip = (b, D) => _p1.set(0, 0, (D.l[2] + D.r[3] * 0.7) * k).applyMatrix4(bones[b]);
  if (which === 'index') return out.copy(tip(3, FING[0]));
  if (which === 'middle') return out.copy(tip(6, FING[1]));
  if (which === 'thumb') return out.copy(tip(15, THUMB));
  // pinch: pads, not tips (a little back from the end, on the palm side)
  const pad = (b, D, f, o) => o.set(0, -(D.r[2] + (D.r[3] - D.r[2]) * f) * 0.92 * k, D.l[2] * f * k).applyMatrix4(bones[b]);
  pad(3, FING[0], 0.72, _p2); pad(6, FING[1], 0.72, _p3); out.addVectors(_p2, _p3).multiplyScalar(0.5);
  pad(15, THUMB, 0.66, _p2);
  return out.add(_p2).multiplyScalar(0.5);
}

// ------------------------------------------------------------------------------------------------ the skin on the bones
// base: { n, inf (how many influences each vertex has), at (its first), ib (bone), iw (weight), ip, in (its place and normal in that bone's own
// frame) }. Writes place and normal (the shader makes the normal's length 1). mirror: the left hand.
const _e = new Float32Array(NALL * 16);
export function skinHand(base, bones, pos, nor, mirror = false, k = 1, some = null) {   // (some: only these points)
  for (let b = 0; b < bones.length; b++) _e.set(bones[b].elements, b * 16);
  const sx = mirror ? -1 : 1, { n, at, ib, iw, ip, inn } = base;
  for (let c = 0, m = some ? some.length : n; c < m; c++) {
    const i = some ? some[c] : c; let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0;
    for (let q = at[i], q1 = at[i + 1]; q < q1; q++) {
      const e = ib[q] * 16, w = iw[q], o = q * 3, a = ip[o] * k, b = ip[o + 1] * k, c = ip[o + 2] * k, u = inn[o], v = inn[o + 1], t = inn[o + 2];
      x += w * (_e[e] * a + _e[e + 4] * b + _e[e + 8] * c + _e[e + 12]); y += w * (_e[e + 1] * a + _e[e + 5] * b + _e[e + 9] * c + _e[e + 13]); z += w * (_e[e + 2] * a + _e[e + 6] * b + _e[e + 10] * c + _e[e + 14]);
      nx += w * (_e[e] * u + _e[e + 4] * v + _e[e + 8] * t); ny += w * (_e[e + 1] * u + _e[e + 5] * v + _e[e + 9] * t); nz += w * (_e[e + 2] * u + _e[e + 6] * v + _e[e + 10] * t);
    }
    const o = i * 3; pos[o] = sx * x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = sx * nx; nor[o + 1] = ny; nor[o + 2] = nz;
  }
}

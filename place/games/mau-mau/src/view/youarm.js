// The arm and the hand. (The looks round, 22 Dec: a new hand.) Pure geometry; Node runs the math in test/hands-check.mjs.
//
// 1. A HAND (LiveHand): one closed skin over a skeleton. A pose is 18 numbers (POSES: open, point, pinch, fist, hold, ...), so poses blend and every
//    hand eases from one to the next. The bones: hand-rig.js. The skin: hand-mesh.js, sculpted by test/hand-sculpt.mjs, at two details from one
//    lump (his own, 5.6k triangles; everyone else's, 1.6k). What is painted on it and whose it is: hand-paint.js. The points are moved on the CPU, only
//    when something moved (the checks and the grips read them). Frame: Z = wrist to knuckles, Y = the back of the hand, X = Y x Z, the wrist at
//    the origin. A RIGHT hand (thumb on +X); the left is its mirror.
// 2. An ARM (ArmSkin): a sleeve with a cuff, then the bare forearm to where the hand's own wrist takes over, along shoulder -> round elbow ->
//    wrist. One mesh, rebuilt in place. MySleeve: his own, seen close.
// The lab: ?handlab (hand-lab.js), any pose on both hands. The sheet: test/hand-sheet.html.

import * as THREE from 'three';
import { Mesher, lambert, markShared } from './gfx.js';
import { dress } from './fabric.js';
import { MAT } from './mats.js';
import { FING, THUMB, NB, BIND, newBones, handBones, handPoint, skinHand } from './hand-rig.js';
import { HAND_MESH } from './hand-mesh.js';
import { WHO, whoOf, handTex, RING_UV } from './hand-paint.js';
export { FING, THUMB, NB, newBones, handBones, handPoint, skinHand };

const PI = Math.PI;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// a pose: 4 fingers x [knuckle, middle, end] bend (radians, toward the palm), the spread (0..1), and the
// thumb [swing out from the palm's side, swing toward the palm, roll, middle bend, end bend]
const P = (f, spread, t) => Float32Array.from([...f.flat(), spread, ...t]);
const CURL = [1.42, 1.62, 0.62];
export const POSES = {
  open: P([[0.1, 0.2, 0.12], [0.14, 0.24, 0.14], [0.2, 0.3, 0.18], [0.27, 0.36, 0.2]], 1, [0.62, 0.3, -0.7, 0.12, 0.2]),
  flat: P([[0.02, 0.05, 0.03], [0.03, 0.06, 0.03], [0.04, 0.07, 0.04], [0.06, 0.09, 0.05]], 0.7, [0.7, 0.15, -0.5, 0.05, 0.1]),
  point: Float32Array.from([0.03, 0.05, 0.03, 1.45, 1.68, 0.75, 1.48, 1.7, 0.78, 1.52, 1.72, 0.8, 0.12, 0.064, 0.897, -2.297, 0.258, 0.427]),
  fist: Float32Array.from([1.42, 1.66, 0.72, 1.45, 1.68, 0.75, 1.48, 1.7, 0.78, 1.52, 1.72, 0.8, 0.1, -0.285, 1.129, -3.274, 0.548, 0.237]),
  pinch: Float32Array.from([1.125, 0.55, 0.2, 1.176, 0.633, 0.2, 1.28, 1.05, 0.5, 1.36, 1.2, 0.55, 0.15, -0.114, 0.91, -3.064, -0.02, 0.02]),
  // the fan held from below: the fingers lie behind the cards, the thumb comes round in front and pins them
  hold: P([[0.0, 0.07, 0.06], [0.0, 0.08, 0.06], [0.02, 0.1, 0.07], [0.05, 0.14, 0.09]], 0.75, [-0.3, 0.5, -3.1, 0.15, 0.3]),
  // his own left hand on his cards, seen from his side, from one card up: flat fingers behind them, the thumb over the front, its pad on the first card's
  // face right over the fingers' roots (test/fanfit.mjs)
  fanYou: Float32Array.from([-0.17, 0.03, 0.02, -0.17, 0.03, 0.02, -0.15, 0.04, 0.02, -0.12, 0.06, 0.03, 0.3, -0.22, 0.487, -3.084, 0.258, 0.112]),
  gun: P([[0.02, 0.04, 0.02], CURL, CURL, [1.48, 1.62, 0.62]], 0.1, [1.1, 0.05, -0.5, 0.0, 0.05]),
  horns: Float32Array.from([0.02, 0.04, 0.02, 1.45, 1.68, 0.75, 1.48, 1.7, 0.78, 0.04, 0.06, 0.04, 0.9, -0.45, 1.059, -3.102, 0.387, 0.338]),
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
  bird: Float32Array.from([1.42, 1.66, 0.72, 0, 0.02, 0, 1.48, 1.7, 0.78, 1.52, 1.72, 0.8, 0.1, 0.19, 1.189, -2.92, 0.573, 0.5]),
  // the OK sign: thumb and index tips meeting in a ring (fitted so the two tips are 5 mm apart: test/gestures-check.mjs
  // measures it), the other three straight and fanned
  ok: Float32Array.from([0.823, 0.808, 0.247, 0.05, 0.12, 0.08, 0.1, 0.16, 0.1, 0.16, 0.2, 0.12, 0.9, 0.054, 0.844, -3.114, 0.018, 0.174]),
};
// (the looks round, 22 Dec) a hand at rest: the fingers fall in a curve, more toward the little finger, the thumb beside the index. `rest` lies on the
// cloth or hangs, `restIn` a little more closed; the two halves of rolling something thin between the thumb and the first two fingers (rollPose)
POSES.rest = P([[0.22, 0.34, 0.2], [0.30, 0.42, 0.24], [0.38, 0.5, 0.28], [0.44, 0.52, 0.3]], 0.45, [0.42, 0.42, -1.25, 0.18, 0.28]);
POSES.restIn = P([[0.42, 0.62, 0.34], [0.54, 0.74, 0.4], [0.66, 0.84, 0.44], [0.74, 0.86, 0.46]], 0.3, [0.3, 0.62, -1.7, 0.24, 0.34]);
POSES.vee = Float32Array.from([0.03, 0.05, 0.03, 0.03, 0.06, 0.03, 1.48, 1.7, 0.78, 1.52, 1.72, 0.8, 2.2, -0.58, 0.857, -2.951, 0.149, 0.314]);
for (const [n, v] of [['roll0', [1.15, 0.503, 0.15, 1.146, 0.679, 0.15, 1.05, 0.85, 0.45, 1.12, 0.95, 0.5, 0.12, -0.206, 0.96, -3.411, -0.02, 0.02]], ['roll1', [1.05, 0.45, 0.15, 1.068, 0.661, 0.15, 1.05, 0.85, 0.45, 1.12, 0.95, 0.5, 0.12, -0.075, 0.821, -3.119, -0.02, 0.02]], ['roll2', [0.926, 0.45, 0.15, 0.989, 0.674, 0.15, 1.05, 0.85, 0.45, 1.12, 0.95, 0.5, 0.12, -0.045, 0.701, -3.055, -0.02, 0.02]]]) POSES[n] = Float32Array.from(v);
// something thin rolled between the thumb and the first two fingers (for the joint round): u 0 .. 1, the thumb's pad going from their tips back to
// their last joints. Either hand; the two hands of a roll take u and the same u. rollAt: where the roll lies (its middle and its axis, the hand's frame)
export function rollPose(u, out = new Float32Array(18)) { u = Math.min(1, Math.max(0, u)) * 2; const a = POSES[u < 1 ? 'roll0' : 'roll1'], b = POSES[u < 1 ? 'roll1' : 'roll2'], t = u < 1 ? u : u - 1; for (let i = 0; i < 18; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; }
const _ra = new THREE.Vector3(), _rb = new THREE.Vector3();
export function rollAt(hand, at, axis) { // hand: a LiveHand
  const B = hand.bones, k = hand.k, m = hand.side > 0 ? -1 : 1, pad = (b, D, f, o) => o.set(0, -(D.r[2] + (D.r[3] - D.r[2]) * f) * 0.95 * k, D.l[2] * f * k).applyMatrix4(B[b]);
  pad(3, FING[0], 0.5, at); pad(6, FING[1], 0.5, _rb); at.add(_rb).multiplyScalar(0.5); pad(15, THUMB, 0.62, _ra); at.add(_ra).multiplyScalar(0.5);
  axis.set(1, 0, 0).transformDirection(B[3]); axis.addScaledVector(_rb.set(1, 0, 0).transformDirection(B[6]), 1).normalize(); at.x *= m; axis.x *= m; return at;
}
export const poseOf = (name) => POSES[name] || POSES.open;

// ------------------------------------------------------------------------------------------------
// the hand's surface (hand-mesh.js, sculpted by test/hand-sculpt.mjs), unpacked and laid on the bones. detail 1: his own hand, seen close; detail
// 0: a hand across the table. bone: the one of the 16 that moves a point most (what the grips and the checks count by)
const BASES = [];
const unb64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export function handBase(detail = 1) {
  if (BASES[detail]) return BASES[detail];
  const D = HAND_MESH[detail], n = D.n, p16 = unb64(D.p, Int16Array), n8 = unb64(D.nr, Int8Array), u16 = unb64(D.uv, Uint16Array), a8 = unb64(D.a, Uint8Array), cnt = unb64(D.cnt, Uint8Array), ib = unb64(D.ib, Uint8Array), w8 = unb64(D.iw, Uint8Array);
  const m = ib.length, at = new Uint32Array(n + 1), iw = new Float32Array(m), ip = new Float32Array(m * 3), inn = new Float32Array(m * 3), uv = new Float32Array(n * 2), tint = new Float32Array(n * 3), pos = new Float32Array(n * 3);
  const inv = handBones(BIND, 1).map((x) => x.invert()), v = new THREE.Vector3();
  for (let i = 0, q = 0; i < n; i++) {
    at[i] = q; let sum = 0; for (let c = 0; c < cnt[i]; c++) sum += w8[q + c];
    for (let c = 0; c < cnt[i]; c++, q++) {
      iw[q] = w8[q] / sum; const M = inv[ib[q]];
      v.set(p16[i * 3] * 1e-5, p16[i * 3 + 1] * 1e-5, p16[i * 3 + 2] * 1e-5).applyMatrix4(M); ip[q * 3] = v.x; ip[q * 3 + 1] = v.y; ip[q * 3 + 2] = v.z;
      v.set(n8[i * 3], n8[i * 3 + 1], n8[i * 3 + 2]).transformDirection(M); inn[q * 3] = v.x; inn[q * 3 + 1] = v.y; inn[q * 3 + 2] = v.z;
    }
    for (let c = 0; c < 3; c++) pos[i * 3 + c] = p16[i * 3 + c] * 1e-5;
    uv[i * 2] = u16[i * 2] / 65535; uv[i * 2 + 1] = u16[i * 2 + 1] / 65535;
    const a = a8[i] / 255; tint[i * 3] = a ** 0.7; tint[i * 3 + 1] = a ** 1.15; tint[i * 3 + 2] = a ** 1.28;   // (a hollow goes warm and dark, not grey)
  }
  at[n] = m;
  const nail = Float32Array.from(unb64(D.nail, Uint8Array), (x) => x / 40);
  const base = { n, at, ib, iw, ip, inn, uv, tint, nail, pos, bone: unb64(D.core, Uint8Array), index: Array.from(unb64(D.ix, Uint16Array)) };
  base.tris = base.index.length / 3; BASES[detail] = base; return base;
}
const flipped = (idx) => { const o = idx.slice(); for (let i = 0; i < o.length; i += 3) { const t = o[i + 1]; o[i + 1] = o[i + 2]; o[i + 2] = t; } return o; };
// one person's hand: the shared skin, their nails' length, their rings (points added after the skin's own, so the first `n` are the same for everyone)
const DRESSED = new Map();
function dressed(id, detail) {
  const L = whoOf(id), key = (WHO[id] ? id : '-') + detail; if (DRESSED.has(key)) return DRESSED.get(key);
  const b = handBase(detail), len = L.len || 0, ip = Float32Array.from(b.ip), aMat = new Float32Array(b.n);
  for (let i = 0; i < b.n; i++) { const f = b.nail[i]; if (f < 1) continue; const v = (f - Math.floor(f)) / 0.99; aMat[i] = MAT[L.nails != null ? 'ceramic' : 'plastic']; const grow = L.bitten ? -0.0036 : len > 0.001 ? len : -0.0021; ip[b.at[i] * 3 + 2] += grow * Math.max(0, (v - 0.4) / 0.6); if (len > 0.004) { ip[b.at[i] * 3] *= 1 - 0.32 * Math.max(0, (v - 0.4) / 0.6); ip[b.at[i] * 3 + 1] -= 0.0012 * Math.max(0, (v - 0.4) / 0.6) ** 2; } }
  const o = { ...b, ip, aMat }; { const L2 = []; for (let i = 0; i < b.n; i++) for (let q = b.at[i]; q < b.at[i + 1]; q++) if (b.ib[q] === 34 || b.ib[q] === 35) { L2.push(i); break; } o.wristPts = Uint16Array.from(L2); }
  if (L.rings) {
    const P = [], N = [], U = [], I = [], bn = [], S = detail ? 18 : 10, R = detail ? 6 : 4;
    const ring = (f, z, kind) => {
      const F = FING[f], r = (F.r[0] + (F.r[1] - F.r[0]) * (z / F.l[0])) * 0.985, wd = kind === 'signet' ? 0.0022 : 0.0017, th = 0.0014, o0 = P.length / 3;
      for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = (i / S) * PI * 2, c = (j / R) * PI * 2, up = kind === 'signet' ? Math.max(0, Math.sin(a)) ** 6 : 0, rr = r + 0.0004 + Math.cos(c) * th * (1 + 0.6 * up); P.push(Math.cos(a) * rr, Math.sin(a) * rr, z + Math.sin(c) * wd * (1 + 1.5 * up)); N.push(Math.cos(a) * Math.cos(c), Math.sin(a) * Math.cos(c), Math.sin(c)); U.push(...RING_UV.gold); bn.push(1 + f * 3); }
      for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = o0 + i * R + j, b2 = o0 + ((i + 1) % S) * R + j, c = o0 + i * R + (j + 1) % R, d = o0 + ((i + 1) % S) * R + (j + 1) % R; I.push(a, b2, c, b2, d, c); }
      if (kind === 'stone') { const c0 = P.length / 3, h = r + 0.0052, y0 = r + 0.0008, e = 0.0036; const g = new THREE.OctahedronGeometry(e, 0), gp = g.attributes.position, gn = g.attributes.normal; for (let i = 0; i < gp.count; i++) { P.push(gp.getX(i), y0 + (h - y0) * 0.45 + gp.getY(i) * 0.8, z + gp.getZ(i)); N.push(gn.getX(i), gn.getY(i), gn.getZ(i)); U.push(...RING_UV.stone); bn.push(-(1 + f * 3)); I.push(c0 + i); } }
    };
    for (const [f, z, kind] of L.rings) ring(f, z, kind);
    const n1 = bn.length, m0 = b.at[b.n], cat = (T, a, c) => { const x = new T(a.length + c.length); x.set(a); x.set(c, a.length); return x; };
    o.n = b.n + n1; o.at = new Uint32Array(o.n + 1); o.at.set(b.at); for (let i = 0; i <= n1; i++) o.at[b.n + i] = m0 + i;
    o.ib = cat(Uint8Array, b.ib, bn.map(Math.abs)); o.iw = cat(Float32Array, b.iw, new Float32Array(n1).fill(1)); o.ip = cat(Float32Array, ip, P); o.inn = cat(Float32Array, b.inn, N); o.uv = cat(Float32Array, b.uv, U); o.tint = cat(Float32Array, b.tint, new Float32Array(n1 * 3).fill(1));
    o.aMat = cat(Float32Array, aMat, bn.map((x) => MAT[x < 0 ? 'ceramic' : 'chrome'])); o.index = b.index.concat(I.map((i) => i + b.n)); o.tris = o.index.length / 3;
  }
  DRESSED.set(key, o); return o;
}

// the painted shade: 1 facing the light, down to 0.62 facing away, a soft edge between
export const shadeOf = (d) => { const t = Math.min(1, Math.max(0, d * 0.5 + 0.5)); return 0.62 + 0.38 * t * t * (3 - 2 * t); };
// a hand whose pose changes (his own at detail 1, everyone else's at 0): side -1 = right, +1 = left; who: the cast's id (hand-paint.js WHO)
const _fv = new THREE.Vector3();
export class LiveHand {
  constructor(side, skinHex, scale = 1, detail = 1, who = null) {
    const base = this.base = dressed(who, detail); this.side = side; this.k = scale; this.n = base.n;
    this.pos = new Float32Array(base.n * 3); this.nor = new Float32Array(base.n * 3);
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.na = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa); g.setAttribute('normal', this.na); g.setAttribute('color', new THREE.BufferAttribute(base.tint, 3)); g.setAttribute('uv', new THREE.BufferAttribute(base.uv, 2)); g.setAttribute('aMat', new THREE.BufferAttribute(base.aMat, 1));
    g.setIndex(side > 0 ? flipped(base.index) : base.index);
    this.mesh = new THREE.Mesh(g, lambert({ kind: 'skin', map: handTex(who, skinHex, side, detail ? 1024 : 512) })); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false;
    this.pose = Float32Array.from(POSES.open); this.bones = newBones(); this.done = new Float32Array(21).fill(9); this.fore = new THREE.Vector3(0, 0, 1);
    this.apply();
  }
  // ease the pose toward a named one (rate per second; 0 = at once)
  toward(name, dt, rate = 20) { return this.towardPose(poseOf(name), dt, rate); }
  towardPose(t, dt, rate = 20) {
    const k = rate > 0 ? 1 - Math.exp(-Math.max(0, dt) * rate) : 1, p = this.pose;
    for (let i = 0; i < 18; i++) { const d = t[i] - p[i]; p[i] = Math.abs(d) < 2e-4 ? t[i] : p[i] + d * k; }
    return this;
  }
  // the forearm's direction (elbow to wrist) for a hand standing on X Y Z (all in one space): the wrist's skin runs on into it
  wrist(E, W, X, Y, Z) { _fv.subVectors(W, E); if (_fv.lengthSq() < 1e-10) return this; _fv.normalize(); this.fore.set(_fv.dot(X) * (this.side > 0 ? -1 : 1), _fv.dot(Y), _fv.dot(Z)); return this; }
  solve() { handBones(this.pose, this.k, this.bones, this.fore); return this; }   // (the bones alone: where its points are)
  // lay the skin on the bones (only when something moved)
  apply() {
    const d = this.done, p = this.pose, f = this.fore; let moved = false;
    for (let i = 0; i < 18 && !moved; i++) if (Math.abs(p[i] - d[i]) > 1e-4) moved = true;
    const bent = Math.abs(f.x - d[18]) + Math.abs(f.y - d[19]) + Math.abs(f.z - d[20]) >= (this.eps || 4e-3); if (!moved && !bent) return this;
    d.set(p); if (moved || bent) { d[18] = f.x; d[19] = f.y; d[20] = f.z; }
    handBones(p, this.k, this.bones, f); skinHand(this.base, this.bones, this.pos, this.nor, this.side > 0, this.k, moved ? null : this.base.wristPts);   // (only the wrist turned: only its points)
    this.pa.needsUpdate = true; this.na.needsUpdate = true; return this;
  }
  // a point of the posed hand in the hand's frame ('index' | 'thumb' | 'pinch'), mirrored for a left hand
  point(which, out) { handPoint(this.bones, which, this.k, out); if (this.side > 0) out.x = -out.x; return out; }
  // the thumb's pad, where it lies on a card
  padPoint(out) { out.set(0, -(THUMB.r[2] + (THUMB.r[3] - THUMB.r[2]) * 0.6) * 0.95 * this.k, THUMB.l[2] * 0.6 * this.k).applyMatrix4(this.bones[15]); if (this.side > 0) out.x = -out.x; return out; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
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
    for (let s = from; s < 2 - 1e-6; s += (s > 0.74 && s < 1.26 ? 0.0325 : 0.075) * (o.step || 1)) ss.push(s);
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
    g.setAttribute('color', this.ca); g.setAttribute('aFab', new THREE.BufferAttribute(fab, 3)); g.setIndex(idx); this.idx = Uint32Array.from(idx);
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
    const t = s - 1, slip = 1 - 0.2 * sm(Math.max(this.se - 0.01, 1.78), Math.max(this.se, 1.9), s) * (s > this.se + 0.001 ? 1 : 0);   // (the bare wrist slips inside the hand's own: hand-mesh.js runs 5 cm up the forearm)
    return slip * o.rWr + (o.rEl - o.rWr) * (1 - t) ** 1.25 + o.rEl * 0.09 * Math.exp(-(((t - 0.2) / 0.2) ** 2)) + o.rEl * 0.05 * Math.exp(-((t / 0.07) ** 2)); // the forearm's muscle, then the taper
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
    else this.normals();
  }
  // the surface's own normals, folds and all: every triangle's, summed at its corners (plain arrays: nothing is made per frame; three's
  // computeVertexNormals threw away 340 KB a frame here)
  normals() {
    const I = this.idx, p = this.pos, n = this.geo.attributes.normal.array; n.fill(0);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
    }
    for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; }
    this.geo.attributes.normal.needsUpdate = true;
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

// ------------------------------------------------------------------------------------------------
// everyone else's hands (people.js): a mesh to place, posed by name; its fingers close and open over a tenth of a second
let PHONE = null;
function phoneMesh(side, k) { // the phone she films with: held in the curled fingers, its screen toward the palm's side
  if (!PHONE) {
    const m = new Mesher(), cz = 0.1;
    m.box(0.064, 0.009, 0.135, { y: -0.047, z: cz, color: 0xf07a1e, grad: 0, mat: 'plastic' }); m.box(0.07, 0.009, 0.123, { y: -0.047, z: cz, color: 0xf07a1e, grad: 0, mat: 'plastic' });
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.add(new THREE.CylinderGeometry(0.003, 0.003, 0.009, 8), { x: a * 0.032, y: -0.047, z: cz + b * 0.0615, color: 0xf07a1e, grad: 0, mat: 'plastic' });
    m.box(0.064, 0.0012, 0.128, { y: -0.0518, z: cz, color: 0xdedede, grad: 0, mat: 'metal' }); m.box(0.058, 0.0012, 0.118, { y: -0.0526, z: cz, color: 0x8ad0ff, grad: 0, mat: 'ceramic' });
    m.box(0.02, 0.003, 0.026, { x: -0.018, y: -0.0418, z: cz + 0.045, color: 0x22222a, grad: 0, mat: 'ceramic' }); PHONE = markShared(m.build());
  }
  const o = new THREE.Mesh(PHONE, lambert()); o.scale.set((side > 0 ? -1 : 1) * k, k, k); return o;
}
export function personHand(side, skinHex, scale = 1, who = null) {
  const H = new LiveHand(side, skinHex, scale, 0, who), h = H.mesh; H.eps = 0.012; h.userData.hand = H; h.userData.shape = 'hold'; H.toward('hold', 0, 0).apply(); return h;
}
// mode: the arm's move (moves.js): a drumming hand drums finger by finger, a hand hung over a chair or on a knee falls loose; cards: has he any
const _dp = new Float32Array(18), LOOSE = new Set(['chairback', 'knee', 'belly', 'lap']);
export function poseHand(h, shape, dt, E, W, X, Y, Z, mode = '', cards = true) {
  const H = h.userData.hand, still = !(dt > 0); H.t = (H.t || 0) + (dt || 0); h.userData.shape = shape;
  if (mode === 'drum' && shape === 'open') { // little finger first, a roll of four taps, over and over
    _dp.set(POSES.open); for (let f = 0; f < 4; f++) { const u = ((H.t * 2.3 - (3 - f) * 0.16) % 1 + 1) % 1, up = u < 0.55 ? Math.sin((u / 0.55) * PI) : 0; _dp[f * 3] += 0.12 - 0.5 * up; _dp[f * 3 + 1] += 0.18 + 0.12 * up; } H.towardPose(_dp, dt || 0, still ? 0 : 40);
  } else H.toward(shape === 'hold' && !cards ? (mode === 'hold' ? 'open' : 'restIn') : shape === 'open' && LOOSE.has(mode) ? 'rest' : shape, dt || 0, still ? 0 : 16);
  if (h.userData.lay) h.userData.lay(H, W, X, Y, Z);   // (round 3, touch.js: the fingers of a hand on the cloth lie on it)
  H.wrist(E, W, X, Y, Z).apply();
  if (shape === 'phone' && !H.phone) h.add(H.phone = phoneMesh(H.side, H.k)); if (H.phone) H.phone.visible = shape === 'phone';
}

// ------------------------------------------------------------------------------------------------
// HIS OWN SLEEVE (the looks round, 22 Dec): cloth on an arm, seen close. It bunches in the crook of the elbow and stays smooth over its point, drags in
// long slanting folds, sits full above the cuff and hangs a little under the arm; the cuff is a band with a seam and an open mouth his wrist comes
// out of. Same rings, elbow and wrist as ArmSkin.
const gs = (x, w) => Math.exp(-((x / w) ** 2)), pinch = (x) => { const v = Math.abs(Math.sin(x)); return 1 - v ** 0.7 * 1.35; };   // (a fold: a round back, a narrow valley)
export class MySleeve extends ArmSkin {
  constructor(o) {
    const long = (o.sleeveEnd ?? 1.9) > 1.7, cw = o.cuffW || 0.085, se = Math.min(1.93, o.sleeveEnd ?? 1.9);
    super({ cuffW: cw, step: 0.86, extraS: [se - cw * 0.5, se - 0.016, se + 0.012, ...(o.extraS || [])], ...o });
    const S = this.sides, R = this.R, D = this.fold = new Float32Array(R * S), seed = o.seed || 0; this.bd = new THREE.Vector3(0, 1, 0); this.pk = 0; this.down = o.down || new THREE.Vector3(0, -1, 0);
    for (let i = 0; i < R; i++) { const g = this.rings[i], s = g.s; if (g.kind === 2) { if (s < se + 0.02) for (let j = 0; j < S; j++) for (let c = 0; c < 3; c++) { const q = (i * S + j) * 3 + c; this.col0[q] = [0.13, 0.09, 0.08][c]; } continue; }   // (inside the cuff's mouth: dark)
      const up = 1 - sm(0.0, 0.35, s) * 0.55, w = g.kind === 1 ? 0 : 0.034 + 0.045 * gs(s - (se - cw), long ? 0.2 : 0.1) + 0.024 * gs(s - 1, 0.35);
      for (let j = 0; j < S; j++) {
        const u = (j / S) * PI * 2, a = pinch(PI * (s * 5.3 + 0.55 * Math.sin(u + 0.6 + seed) + 0.18 * Math.sin(2 * u + s * 6))), b = pinch(PI * (s * 9.1 - 0.7 * Math.sin(u - 0.9 + seed) + 1.3)) * 0.5;
        const f = w * (a * (0.55 + 0.45 * Math.sin(u + s * 4)) + b) * up; D[i * S + j] = f + (g.kind === 1 ? 0.006 * Math.sin(u * 2 + 1) + (Math.abs(s - se + cw * 0.5) < 1e-3 ? 0.02 : 0) : 0);
        const v = Math.max(-0.3, Math.min(0.14, f * 4.6)), q = (i * S + j) * 3, seam = g.kind === 1 && Math.abs(s - (se - 0.016)) < 1e-3 ? 0.84 : g.edge === 0 ? 0.7 : 1; for (let c = 0; c < 3; c++) this.col0[q + c] = Math.min(1, this.col0[q + c] * (1 + v) * seam);
      } }
  }
  radiusAt(g) {
    const o = this.o, s = g.s, r = this.bare(s), se = this.se, cw = o.cuffW, long = se > 1.7;
    if (g.kind === 2) return r * (o.bump ? o.bump(s) : 1) * (s < se + 0.02 ? 0.84 : 1);
    if (g.kind === 1) return r * (1 + o.cloth * 0.7) + 0.0022;
    return r * (1 + o.cloth + (long ? 0.26 : 0.12) * gs(se - cw - 0.07 - s, 0.10) - (long ? 0.10 : 0.02) * gs(se - cw - s, 0.022)) * (g.edge === 0 ? 0.95 : 1);
  }
  set(S, E, W, X, Y) {
    _su.subVectors(E, S).normalize(); this.bd.subVectors(W, E).normalize(); const c = this.bd.dot(_su); this.pk = Math.min(1, Math.acos(Math.min(1, Math.max(-1, c))) / 1.5); this.bd.addScaledVector(_su, -c); if (this.bd.lengthSq() > 1e-8) this.bd.normalize(); else this.bd.set(0, 1, 0);
    super.set(S, E, W, X, Y);
  }
  ring(i, P0, n, bb, rx, ry) {
    const g = this.rings[i], S = this.sides, pos = this.pos, D = this.fold, cloth = g.kind === 0, ds = g.s - 1, near = cloth && Math.abs(ds) < 0.45, pk = this.pk, T = this.trig || (this.trig = Float32Array.from({ length: S * 2 }, (_, q) => (q % 2 ? Math.sin : Math.cos)(((q >> 1) / S) * PI * 2)));
    const bx = n.dot(this.bd), by = bb.dot(this.bd), dx = n.dot(this.down), dy = bb.dot(this.down), wv = near ? pinch(ds * PI / 0.066) * gs(ds, 0.17) : 0, e0 = gs(ds, 0.07), e1 = gs(ds, 0.1), hang = cloth ? 0.085 * sm(0.1, 0.4, g.s) * (1 - gs(g.s - this.se, 0.12)) : 0;
    for (let j = 0; j < S; j++) {
      const ca = T[j * 2], sa = T[j * 2 + 1], q = i * S + j, o = q * 3; let k = 1 + D[q];
      if (near) { const inn = ca * bx + sa * by, w = Math.max(0, 0.2 + 0.8 * inn) * pk; k += 0.15 * w * wv - 0.1 * w * e0 + 0.06 * Math.max(0, -inn) * pk * e1; }
      if (hang) { const d = ca * dx + sa * dy; if (d > 0) k += hang * d * d; }
      const c = ca * rx * k, d = sa * ry * k; pos[o] = P0.x + n.x * c + bb.x * d; pos[o + 1] = P0.y + n.y * c + bb.y * d; pos[o + 2] = P0.z + n.z * c + bb.z * d;
    }
  }
}
const _su = new THREE.Vector3();

// his watch (a short-sleeved arm wears one, so its wrist is finished): a leather strap round the wrist, a gold case, and it tells the real time
export class Watch {
  constructor(k = 1) {
    const m = new Mesher(), rx = 0.0268 * k, ry = 0.0216 * k, N = 22; this.k = k;
    const strap = new THREE.BufferGeometry(), P = [], Nn = [], I = [], sec = [[-0.0094, -0.0012], [-0.0086, 0.0021], [0.0086, 0.0021], [0.0094, -0.0012]];
    for (let i = 0; i <= N; i++) { const a = (i / N) * PI * 2, c = Math.cos(a), s = Math.sin(a), wd = 0.78 + 0.22 * Math.max(0, s); for (const [z, h] of sec) { P.push(c * (rx + h), s * (ry + h), z * wd); const l = h ? 0.94 : 0.2; Nn.push(c * l, s * l, Math.sign(z) * Math.sqrt(1 - l * l)); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; I.push(a, b, a + 1, b, b + 1, a + 1); }
    strap.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); strap.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); strap.setIndex(I);
    m.add(strap, { color: 0x4a2c18, grad: 0, mat: 'leather' }); const y = ry + 0.0006;
    m.cyl(0.0112, 0.0122, 0.0046, 18, { y: y + 0.0023, color: 0xe2b64a, grad: 0, mat: 'metal' }); m.torus(0.0104, 0.0012, { y: y + 0.0046, rx: PI / 2, color: 0xf4d27a, grad: 0, mat: 'chrome' }, 5, 18); m.cyl(0.0098, 0.0098, 0.0006, 18, { y: y + 0.0048, color: 0xf6f0de, grad: 0, mat: 'ceramic' });
    m.cyl(0.0016, 0.0016, 0.003, 8, { x: 0.0128, y: y + 0.0022, rz: PI / 2, color: 0xe2b64a, grad: 0, mat: 'metal' });
    for (let h = 0; h < 12; h++) { const a = (h / 12) * PI * 2, l = h % 3 ? 0.0012 : 0.0024; m.box(0.0007, 0.0002, l, { x: Math.sin(a) * (0.0088 - l / 2), y: y + 0.0053, z: -Math.cos(a) * (0.0088 - l / 2), ry: -a, color: 0x20242c, grad: 0 }); }
    this.h0 = m.pos.length / 3; m.box(0.0013, 0.0003, 0.0056, { z: -0.0022, color: 0x20242c, grad: 0 }); this.h1 = m.pos.length / 3; m.box(0.0009, 0.0003, 0.0082, { z: -0.0034, color: 0x20242c, grad: 0 }); this.y = [y + 0.0056, y + 0.0060];
    this.mesh = new THREE.Mesh(m.build(), lambert()); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; this.pa = this.mesh.geometry.attributes.position; this.p0 = Float32Array.from(this.pa.array); this.min = -1;
  }
  // on the wrist: W the wrist, f the forearm's way (elbow to wrist), X Y the hand's side and back
  set(W, f, X, Y) {
    _wx.copy(X).addScaledVector(f, -X.dot(f)).normalize(); _wy.crossVectors(f, _wx); if (_wy.dot(Y) < 0) { _wx.negate(); _wy.negate(); }
    this.mesh.matrix.makeBasis(_wx, _wy, f).setPosition(_wz.copy(W).addScaledVector(f, -0.033 * this.k)); this.mesh.matrixWorldNeedsUpdate = true;
    const t = Date.now() / 60000 | 0; if (t === this.min) return; this.min = t; const d = new Date(), mi = d.getMinutes(), hr = (d.getHours() % 12) + mi / 60, a = this.pa.array, n = a.length / 3;
    for (let i = this.h0; i < n; i++) { const big = i >= this.h1, an = (big ? mi / 60 : hr / 12) * PI * 2 + PI / 2, x = this.p0[i * 3], z = this.p0[i * 3 + 2], c = Math.cos(an), s = Math.sin(an); a[i * 3] = x * c - z * s; a[i * 3 + 2] = x * s + z * c; a[i * 3 + 1] = this.p0[i * 3 + 1] + this.y[big ? 1 : 0]; }
    this.pa.needsUpdate = true;
  }
}
const _wx = new THREE.Vector3(), _wy = new THREE.Vector3(), _wz = new THREE.Vector3();

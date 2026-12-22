// ON ONE FINGER (the play round, 22 Dec; his 20 Dec "keys that can be equiped on point finger ... spinning keys around"; the brief's "the spinner: keep it on
// a fingertip"). Two holds no fist makes, so they are not in grip-fit.js: the thing isn't closed on, it moves on a finger. Pure (Node measures both, on every
// vertex of the hand, in test/play-check.mjs).
//   keys  the ring hangs on the first finger, behind its last joint: the inside of the ring rests on the skin on the side away from the keys, whichever way
//         they swing; `dir` is the way the keys point (the world's down when they hang, going round when they whirl);
//   tip   the spinner stands on the first finger's tip: the middle of its under cap on the skin, its axis `n` leaning however it leans.
// The poses: the first finger straight, the others in a fist, the thumb across them (youarm.js 'point'); the finger is bent a hair back for the keys, so the
// ring sits in the bend and can't slide off.
import * as THREE from 'three';
import { handBones, POSES } from './youarm.js';
import { handParts, GRIPS, ptOf } from './grips.js';
import { KINDS } from '../things/kinds.js';
import { pieceAt } from './keys-look.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
{ const k = POSES['g:keys'] = Float32Array.from(POSES.point); k[0] = -0.1; k[1] = 0.12; k[2] = 0.32; k[12] = 0.12; const t = POSES['g:tip'] = Float32Array.from(POSES.point); t[0] = -0.04; t[1] = 0.02; t[2] = 0.02; }
// how big each is drawn against a hand of scale 1 (the ring has to go over a cartoon finger 27 mm thick)
export const ON = { keys: 1.18, tip: 1.0 };
const RING = KINDS.keys.ring, RY = KINDS.keys.points.ring[1];
// where on the hand (hand frame, scale 1): the ring's spot on the finger (bone 2, the middle one, AT of the way to the last joint), the finger's way there,
// how thick the finger is there; the fingertip's round end (its middle and radius)
const FR = 0.0136, AT = 0.019;
const SPOT = {};
{ const B = handBones(POSES['g:keys']), e = B[2].elements; SPOT.f = new V(e[8], e[9], e[10]).normalize(); SPOT.p = new V(0, 0, AT).applyMatrix4(B[2]); SPOT.up = new V(e[4], e[5], e[6]).normalize();
  const T = handBones(POSES['g:tip']); SPOT.tz = new V(T[3].elements[8], T[3].elements[9], T[3].elements[10]).normalize(); }
// the skin's own size at the two spots, off the drawn hand: the ring's spot round, by direction (24 ways); the tip along the finger
const _m = new THREE.Matrix4(), _x = new V(), _y = new V(), _z = new V(), _f = new V(), _p = new V(), _d = new V(), _q = new Q();
const AR = 48, SKIN = new Float32Array(AR); let TIP = null;
function skins() {
  if (TIP) return TIP;
  const parts = handParts(1), B = handBones(POSES['g:keys']), w = new V(), u = SPOT.up, r = new V().crossVectors(u, SPOT.f).normalize(); SPOT.r = r;
  SKIN.fill(FR * 0.8);
  // (the finger's outline where the ring goes: for each way round, how far out the skin reaches within the wire's own thickness along the finger)
  for (const b of [1, 2, 3]) { for (const i of parts[b]) { ptOf(B, i, 1, 1, w).sub(SPOT.p); const l = w.dot(SPOT.f); if (Math.abs(l) > 0.004) continue; const x = w.dot(r), y = w.dot(u); for (let k = 0; k < AR; k++) { const t = k / AR * Math.PI * 2, s = x * Math.cos(t) + y * Math.sin(t); if (s > SKIN[k]) SKIN[k] = s; } } }
  const T = handBones(POSES['g:tip']), a = parts[3]; let far = -1; const tip = new V(); let rr = 0;
  for (const i of a) { ptOf(T, i, 1, 1, w); const l = w.dot(SPOT.tz); if (l > far) { far = l; tip.copy(w); } }
  rr = 0.0115; const c = tip.clone().addScaledVector(SPOT.tz, -rr), skin = [];   // (skin: the end of the finger's points off its middle: the cap rests on whichever is highest along its axis)
  for (const i of a) { ptOf(T, i, 1, 1, w).sub(c); if (w.dot(SPOT.tz) > -0.006) skin.push(w.x, w.y, w.z); } TIP = { c, r: rr, end: tip, skin: Float32Array.from(skin) }; return TIP;
}
const skinAt = (d) => { const x = d.dot(SPOT.r), y = d.dot(SPOT.up); const t = ((Math.atan2(y, x) / (Math.PI * 2)) % 1 + 1) % 1 * AR, i = Math.floor(t) % AR, u = t - Math.floor(t); return SKIN[i] * (1 - u) + SKIN[(i + 1) % AR] * u; };
const basis = (X, Y, Z) => _q.setFromRotationMatrix(_m.makeBasis(X, Y, Z));
// the keys on a hand { X, Y, Z, W } of scale k, pointing the way `dir` (world; only its part across the finger counts). Writes pos, quat, scale
export function keysInHand(X, Y, Z, W, k, dir, out, big = 1) {   // (big: drawn that much bigger on the same finger, across the table)
  skins(); basis(X, Y, Z);
  _f.copy(SPOT.f).applyQuaternion(_q); _p.copy(SPOT.p).multiplyScalar(k).applyQuaternion(_q).add(W);
  _d.copy(dir).addScaledVector(_f, -dir.dot(_f)); if (_d.lengthSq() < 1e-8) { _d.copy(SPOT.up).multiplyScalar(-1).applyQuaternion(_q); } _d.normalize();
  const s = ON.keys * k * big, h = _z.copy(_d).negate().applyQuaternion(out._i || (out._i = new Q()).identity());
  // (in the hand's own frame: the skin's reach on the side away from the keys)
  h.applyQuaternion(_qi.copy(_q).invert()); const skin = skinAt(h) * k, off = (RING[0] - RING[1]) * s - skin;
  _z.copy(_d).negate(); _y.copy(_f); _x.crossVectors(_y, _z).normalize();
  out.quat.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); out.scale = s;
  out.pos.copy(_p).addScaledVector(_d, off).addScaledVector(_y, -RY * s); return out;
}
const _qi = new Q();
export const keysAxis = (X, Y, Z, out) => out.set(0, 0, 0).addScaledVector(X, SPOT.f.x).addScaledVector(Y, SPOT.f.y).addScaledVector(Z, SPOT.f.z);   // (the finger the ring hangs on, in the world)
export function keysSpot(X, Y, Z, W, k, out) { return out.copy(W).addScaledVector(X, SPOT.p.x * k).addScaledVector(Y, SPOT.p.y * k).addScaledVector(Z, SPOT.p.z * k); }
// the spinner on the fingertip, its axis `n` (world, unit)
export function tipInHand(X, Y, Z, W, k, n, out) {
  const T = skins(), s = ON.tip * k; _p.copy(W).addScaledVector(X, T.c.x * k).addScaledVector(Y, T.c.y * k).addScaledVector(Z, T.c.z * k);
  const x = n.dot(X), y = n.dot(Y), z = n.dot(Z), L = T.skin; let r = 0; for (let i = 0; i < L.length; i += 3) { const q = L[i] * x + L[i + 1] * y + L[i + 2] * z; if (q > r) r = q; }
  out.quat.setFromUnitVectors(_y.set(0, 1, 0), n); out.scale = s; out.pos.copy(_p).addScaledVector(n, r * k); return out;
}
export const tipSpot = (out) => out.copy(skins().c);   // (the fingertip's round end in the hand's frame)
export const ringSpot = (out) => out.copy(SPOT.p);
// measured, on every vertex of the hand (detail 0: across the table, 1: his own): keys at `dir`: { pen (m: the deepest a vertex goes into the ring's wire or a key), gap (m: from the
// wire to the skin where it rests) }; the spinner at `n`: { pen, gap }
export function measureKeys(dir, detail = 1, k = 1, big = 1) {
  const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), W = new V(), o = keysInHand(X, Y, Z, W, k, dir, { pos: new V(), quat: new Q(), scale: 1 }, big), qi = o.quat.clone().invert(), parts = handParts(detail), B = handBones(POSES['g:keys'], k), w = new V(), l = new V(), PC = [0, 1, 2, 3].map((j) => { const q = pieceAt(j, 1, 0, { position: new V(), quaternion: new Q() }); q.qi = q.quaternion.clone().invert(); return q; });
  let pen = 0, gap = Infinity;
  for (let b = 0; b < 16; b++) for (const i of parts[b]) {
    ptOf(B, i, k, detail, w).sub(o.pos).applyQuaternion(qi).divideScalar(o.scale);
    const q = Math.hypot(w.x, w.z) - RING[0], dr = (Math.hypot(q, w.y - RY) - RING[1]) * o.scale; if (dr < gap) gap = dr; if (-dr > pen) pen = -dr;
    for (let j = 0; j < 4; j++) { l.copy(w).sub(PC[j].position).applyQuaternion(PC[j].qi); const F = j === 3, inn = Math.min((F ? 0.0135 : 0.0125) - Math.abs(l.x), l.z + (F ? 0.065 : 0.077), (F ? -0.021 : -0.0134) - l.z, F ? Math.min(l.y - 0.0004, 0.0082 - l.y) : 0.0021 - Math.abs(l.y - 0.0026)) * o.scale; if (inn > pen) pen = inn; }   // (the keys and the fob as they hang)
  }
  return { pen, gap };
}
export function measureTip(n, detail = 1, k = 1) {
  const o = tipInHand(new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1), new V(), k, n, { pos: new V(), quat: new Q(), scale: 1 }), qi = o.quat.clone().invert(), parts = handParts(detail), B = handBones(POSES['g:tip'], k), w = new V(), cap = KINDS.spinner.parts[0];
  let pen = 0, gap = Infinity;
  for (let b = 0; b < 16; b++) for (const i of parts[b]) {
    ptOf(B, i, k, detail, w).sub(o.pos).applyQuaternion(qi).divideScalar(o.scale); const r = Math.hypot(w.x, w.z);
    if (r < cap[2]) { gap = Math.min(gap, Math.abs(w.y) * o.scale); if (w.y > 0 && w.y < KINDS.spinner.h) pen = Math.max(pen, w.y * o.scale); }
    else if (r < KINDS.spinner.r && w.y > 0.0012 && w.y < 0.0087) pen = Math.max(pen, Math.min(w.y - 0.0012, 0.0087 - w.y) * o.scale);   // (into the blades)
  }
  return { pen, gap };
}
// how each sits in the hand when nothing moves (whoever only wants "the thing in this hand", grips.js thingInHand): the keys hanging toward the palm, the spinner square on the tip
{ const I = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1), new V()], o = { pos: new V(), quat: new Q(), scale: 1 };
  keysInHand(...I, 1, new V(0, -1, 0), o); GRIPS.keys = { name: 'keys', thing: 'keys', pose: 'g:keys', q: o.quat.clone(), t: o.pos.clone(), s: o.scale, ax: null, finger: true };
  tipInHand(...I, 1, SPOT.tz, o); GRIPS.spinnerTip = { name: 'spinnerTip', thing: 'spinner', pose: 'g:tip', q: o.quat.clone(), t: o.pos.clone(), s: o.scale, ax: null, finger: true }; }

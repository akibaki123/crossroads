// BOTH OF HIS HANDS ON ONE THING (the joint round, 22 Dec), in the small copy's camera space (youhands.js: x right, y up, -z ahead). A hand is asked for by
// what it holds: the grip (grips.js, measured on the thing's outline), which way the thing's axis lies, which way the fingers come from, and which point of
// the thing goes where. The arm makes what it can (its reach, its wrist), and then the hand is moved so that point IS there: a hand is never beside what it holds.
// The left hand is the right one seen in a mirror (youhands.js leftFree does the same).
import * as THREE from 'three';
import { reachHand } from './gimmicks.js';
import { GRIPS, thingInHand } from './grips.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
const fr = () => ({ S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() });
const _ax = new V(), _zh = new V(), _pt = new V(), _d = new V(), _c = new V(), _w = new V();
const flip = (v) => { v.x *= -1; return v; };
// side -1 his right, +1 his left; name a grip; axis the thing's own +y (its long axis), zh the fingers' way, pt where the thing's point `at` goes. mem: an object
// of the caller's, one per hand and use (it keeps the arm from flicking between two elbows). -> { gp: the hand, pos, quat, scale: the thing in it }
export function solveGrip(gm, side, name, axis, zh, pt, at, mem, wrist = 1.0) {
  const M = mem.o || (mem.o = { gp: fr(), fr: { X: new V(), Y: new V(), Z: new V(), W: new V() }, m: {}, pos: new V(), quat: new Q(), scale: 1 }), yh = gm.v.youHands;
  _ax.copy(axis); _zh.copy(zh); _pt.copy(pt); if (side > 0) { flip(_ax); flip(_zh); flip(_pt); }
  reachHand(gm, name, _ax, _zh, _pt, at, M.fr, M.m, wrist); const hint = M.fr.hint;
  _w.copy(M.fr.W); gm.poseFrom(M.gp, { W: _w, Zd: M.fr.Z, Yd: M.fr.Y, hint, wrist }, yh);
  for (let i = 0; i < 3; i++) { thingInHand(name, M.gp.X, M.gp.Y, M.gp.Z, M.gp.W, 1, M); _d.set(at[0], at[1], at[2]).multiplyScalar(M.scale).applyQuaternion(M.quat).add(M.pos); _c.copy(_pt).sub(_d); if (_c.lengthSq() < 1e-9) break; _w.copy(M.gp.W).add(_c); gm.poseFrom(M.gp, { W: _w, Zd: M.gp.Z.clone(), Yd: M.gp.Y.clone(), hint, wrist }, yh); }
  // what the arm's reach still leaves: the whole arm comes with it (as youhands.js ik does)
  thingInHand(name, M.gp.X, M.gp.Y, M.gp.Z, M.gp.W, 1, M); _d.set(at[0], at[1], at[2]).multiplyScalar(M.scale).applyQuaternion(M.quat).add(M.pos); _c.copy(_pt).sub(_d); for (const k of ['S', 'E', 'W', 'F']) M.gp[k].add(_c); M.pos.add(_c);
  if (side > 0) unmirror(M); return M;
}
// a hand frame at a point with a plain pose (no thing): Z the fingers' way, Y the back of the hand, W the wrist
export function solveFree(gm, side, W, Z, Y, mem, wrist = 1.0) {
  const M = mem.o || (mem.o = { gp: fr(), pos: new V(), quat: new Q(), scale: 1 }); _w.copy(W); _zh.copy(Z).normalize(); _ax.copy(Y).normalize(); if (side > 0) { flip(_w); flip(_zh); flip(_ax); }
  gm.poseFrom(M.gp, { W: _w, Zd: _zh, Yd: _ax, wrist }, gm.v.youHands); if (side > 0) unmirror(M); return M;
}
// out of the mirror: the frame and the thing in it
export function unmirror(M) { const g = M.gp; for (const k of ['S', 'E', 'W', 'F', 'Y', 'Z']) flip(g[k]); g.X.crossVectors(g.Y, g.Z).normalize(); flip(M.pos); M.quat.y *= -1; M.quat.z *= -1; return M; }
// his left hand takes this frame and pose this frame (youhands.js draws it: leftHold); rate: how fast the fingers change
export function giveLeft(yh, gp, shape, rate = 20) { const L = yh.leftHold || (yh.leftHold = { gp: fr(), k: 0 }); for (const k in L.gp) L.gp[k].copy(gp[k]); L.shape = typeof shape === 'string' ? shape : null; L.pose = typeof shape === 'string' ? null : shape; L.rate = rate; return L; }
export const poseName = (grip) => GRIPS[grip].pose;

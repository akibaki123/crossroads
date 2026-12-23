// Your own two hands, first person, drawn over the world like your cards.
//
// The RIGHT hand is the mouse, on a real arm: a shoulder just below and right of the frame, an upper arm
// and a forearm of fixed length, a modelled hand (youarm.js). The arm lives in a small copy of the table
// held close to the eye (the world shrunk toward the camera by RH.mini, so a fingertip that touches the
// small table at a point is drawn exactly over that point of the real one):
// - where the cursor is within reach (your cards, the near half of the table, the pile, the deck) the
//   fingertip is exactly on the cursor: nothing on its position is smoothed;
// - beyond reach (the people, the far cloth) the arm does not grow: the hand stops short and the index
//   points along the line from the shoulder to what the cursor is on, foreshortened as an arm pointing
//   away from you is. A small ring marks the cursor wherever the finger is not on it;
// - the forearm and hand never cover the pile's top card unless the cursor is at the pile: the hand holds
//   back along its line until it is clear.
// The hand's grip follows what it does (open, pinch with a card, point, fist) and eases between grips.
// The LEFT hand holds your fan from below at its left end: fingers behind the cards, the thumb in front
// pinning them. solveRightHand() is pure math in camera space (Node runs it in test/hands-check.mjs).

import * as THREE from 'three';
import { LiveHand, MySleeve, Watch, poseOf, handBones, handPoint, newBones } from './youarm.js';
import { spring } from './gfx.js';
import { myCut, theirCuts, MY_CUT } from './cut.js';
import { CARD_W, CARD_H, MAX_WRIST, TABLE_Y, TABLE_R } from './rig.js';

const PI = Math.PI, V = THREE.Vector3;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// a cursor is kept within the frame (and a hair beyond): never NaN, never far off-screen
const clampN = (v) => (Number.isFinite(v) ? Math.max(-1.05, Math.min(1.05, v)) : 0);

// RH: the right arm's numbers (metres in the small copy; camera space is x right, y up, -z ahead)
export const RH = {
  S0: [0.25, -0.31, -0.03], // the shoulder at rest: below and right of the frame, beside the eye
  leanLo: [-0.3, -0.03, -0.15], leanHi: [0.08, 0.08, 0.0], // how far the shoulder can go with a reach (he leans, he turns)
  upper: 0.3, fore: 0.27, scale: 1.0, // bone lengths; the hand's size (it is about 0.17 long)
  rSh: 0.06, rEl: 0.044, rWr: 0.0265, // the bare arm's radii (fix round: a little slimmer, the forearm tapering more to the wrist)
  mini: 0.45, near: 0.55, far: 1.3, // the small copy's scale; the nearest and farthest a target is taken to be
  straight: 0.965, // the arm never locks: full reach is this much of its length
  point: 0.92, // beyond reach the hand comes back to this much of full reach, and points
  pileBox: [50, 40], pileNear: 150, // px at 1280x720: the pile's top card (half sizes); 'the cursor is at the pile'
};
// the painted light (camera space): from above, a little left and toward you, so the shadow side is low and right
export const LIGHT = new V(-0.4, 0.78, 0.48).normalize();
const SHOULDER_PX = 40; // (the checks) nothing of the shoulder end may show within this of the frame

// ------------------------------------------------------------------------------------------------
// what the solver needs to know of the camera: { tanH, aspect, n (the table's up, camera space), C (the
// pile: the table top's centre, camera space), pile (its place on screen, ndc) }
export function camFrame(camera, out = { n: new V(), C: new V(), pile: { x: 0, y: 0 } }) {
  const e = camera.matrixWorldInverse ? _mi.copy(camera.matrixWorld).invert() : _mi.identity();
  out.tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); out.aspect = camera.aspect;
  out.n.set(0, 1, 0).transformDirection(e); out.C.set(0, TABLE_Y, 0).applyMatrix4(e);
  const z = Math.min(-1e-3, out.C.z); out.pile.x = out.C.x / (-z * out.tanH * out.aspect); out.pile.y = out.C.y / (-z * out.tanH);
  return out;
}
const _mi = new THREE.Matrix4();
// the same for a camera described by rig.js CAM (seat 0), for Node
export function camFrameOf(CAM, aspect = 16 / 9) {
  const cam = new THREE.PerspectiveCamera(CAM.fov, aspect, 0.05, 600);
  cam.position.set(0, CAM.up, CAM.back);
  cam.lookAt(0, TABLE_Y, CAM.back - (CAM.up - TABLE_Y) / Math.tan(CAM.down));
  cam.updateMatrixWorld(true);
  return camFrame(cam);
}

const _r = new V(), _v = new V(), _u = new V(), _pole = new V(), _f = new V(), _t = new V(), _yh = new V(), _aim = new V(), _P = new V(), _ax = new V();
const TIP0 = new V(0.03, -0.004, 0.17);

// the hand's frame from its direction Z: the back of the hand up off the table (rolled a little, the thumb
// side higher), or turned away from you when it pinches a card (the thumb comes to your side of the card)
function basis(o, cf, roll, pinch) {
  _yh.copy(cf.n); _yh.x += roll; _yh.z -= 0.75 * pinch; _yh.y -= 0.25 * pinch;
  o.Y.copy(_yh).addScaledVector(o.Z, -_yh.dot(o.Z)); if (o.Y.lengthSq() < 1e-8) o.Y.set(0, 1, 0).addScaledVector(o.Z, -o.Z.y); o.Y.normalize();
  o.X.crossVectors(o.Y, o.Z).normalize(); o.Y.crossVectors(o.Z, o.X).normalize();
}
// two bones from o.S to the wrist that puts the hand's `tip` point on F, the hand aimed along aim as far
// as the wrist allows (MAX_WRIST from the forearm)
function ik(o, F, aim, tip, cf, roll, pinch) {
  const a = RH.upper, b = RH.fore, S = o.S, W = o.W, E = o.E, Z = o.Z;
  Z.copy(aim);
  for (let it = 0; it < 6; it++) {
    basis(o, cf, roll, pinch);
    W.copy(F).addScaledVector(o.X, -tip.x).addScaledVector(o.Y, -tip.y).addScaledVector(Z, -tip.z);
    const u = _u.subVectors(W, S); let L = u.length(); if (L < 1e-6) { u.set(0, 0, -1); L = 1e-6; } u.divideScalar(L);
    const Lc = clamp(L, Math.abs(a - b) + 0.05, (a + b) * 0.999);
    if (Lc !== L) W.copy(S).addScaledVector(u, Lc);
    const cosA = clamp((a * a + Lc * Lc - b * b) / (2 * a * Lc), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    // the elbow: down and out to the right, a little toward you; it tucks in when the hand is across the body
    const across = sm(0.12, -0.16, W.x);
    const pole = _pole.set(1.0 - 0.9 * across, -0.5 - 0.3 * across, 0.1); pole.addScaledVector(u, -pole.dot(u)); if (pole.lengthSq() < 1e-8) pole.set(1, 0, 0); pole.normalize();
    E.copy(S).addScaledVector(u, a * cosA).addScaledVector(pole, a * sinA);
    if (it === 5) break;
    const f = _f.subVectors(W, E).normalize(), ang = Math.acos(clamp(f.dot(aim), -1, 1));
    if (ang > MAX_WRIST) { _ax.crossVectors(f, aim); if (_ax.lengthSq() < 1e-10) _ax.set(1, 0, 0); _ax.normalize(); Z.copy(f).applyAxisAngle(_ax, MAX_WRIST); } else Z.copy(aim);
  }
  // the whole arm moves by what is left, so the fingertip is exactly on F
  _t.copy(W).addScaledVector(o.X, tip.x).addScaledVector(o.Y, tip.y).addScaledVector(Z, tip.z).sub(F);
  W.sub(_t); E.sub(_t); S.sub(_t);
}
const px = (p, cf, out) => { const z = Math.min(-1e-3, p.z); out.x = p.x / (-z * cf.tanH * cf.aspect) * 360 * cf.aspect; out.y = p.y / (-z * cf.tanH) * 360; return out; };
const _a2 = { x: 0, y: 0 };
// does the forearm or the hand lie over the pile's top card? (px at 720 high; the limb's own width counted)
export function overPile(o, cf) {
  const bx = cf.pile.x * 360 * cf.aspect, by = cf.pile.y * 360, m = 360 / cf.tanH;
  for (let i = 0; i <= 14; i++) {
    let rad;
    if (i <= 10) { _P.lerpVectors(o.E, o.W, i / 10); rad = RH.rEl * 1.15 + (RH.rWr * 1.2 - RH.rEl * 1.15) * (i / 10); } else { _P.lerpVectors(o.W, o.F, (i - 10) / 4); rad = 0.04 * RH.scale; }
    if (_P.z > -0.05) continue;
    px(_P, cf, _a2); const rp = rad / -_P.z * m * 0.85;
    if (Math.abs(_a2.x - bx) < RH.pileBox[0] + rp && Math.abs(_a2.y - by) < RH.pileBox[1] + rp) return true;
  }
  return false;
}

// The right arm for a cursor at ndc (x, y). cf: camFrame. q: { tip (the point of the hand that goes on the
// cursor, hand frame), pinch (0..1: it holds a card), point (0..1: it points), thrust (0..1: a jab), hold
// (how far along its line the hand may go, 0..1; left out, as far as it can without covering the pile) }.
// out: S E W (shoulder, elbow, wrist), F (the fingertip), T (what the cursor is on, in the small copy),
// X Y Z (the hand's frame), bend (wrist), elbow (how bent), reach (0 in reach .. 1 pointing from afar),
// inReach, onTable, hold, holdWant, len (shoulder to fingertip), full (the arm's whole length)
export function solveRightHand(ndc0, cf, q = {}, out = {}) {
  for (const k of ['S', 'E', 'W', 'F', 'T', 'X', 'Y', 'Z']) if (!out[k]) out[k] = new V();
  const tip = q.tip || TIP0, pinch = q.pinch || 0, thrust = Number.isFinite(q.thrust) ? q.thrust : 0;
  const x = clampN(ndc0.x), y = clampN(ndc0.y);
  const r = _r.set(x * cf.tanH * cf.aspect, y * cf.tanH, -1);
  // what the cursor is on: the table (in the small copy), or something far
  let dz = RH.far, onTable = 0, dzRaw = RH.far;
  const den = cf.n.dot(r), nc = cf.n.dot(cf.C);
  if (den < -1e-5) { const t = nc / den; if (t > 0) { dz = dzRaw = RH.mini * t; _v.copy(r).multiplyScalar(t).sub(cf.C); onTable = 1 - sm(TABLE_R * 0.97, TABLE_R * 1.08, _v.length()); } }
  dz = clamp(dz, RH.near, RH.far);
  const T = out.T.copy(r).multiplyScalar(dz);
  // the shoulder: it goes with a reach (a lean, a turn), only so far
  const S = out.S.set(RH.S0[0], RH.S0[1], RH.S0[2]);
  const full = RH.upper + RH.fore + tip.length(), R = full * RH.straight;
  let dist = _v.subVectors(T, S).length();
  if (dist > R) {
    // (a full lean for what it can then reach; pointing at something far, he hardly leans)
    const over = (dist - R) * 1.15 / dist * (1 - 0.7 * sm(0.3, 0.65, dist - R));
    S.x += clamp(_v.x * over, RH.leanLo[0], RH.leanHi[0]); S.y += clamp(_v.y * over, RH.leanLo[1], RH.leanHi[1]); S.z += clamp(_v.z * over, RH.leanLo[2], RH.leanHi[2]);
    dist = _v.subVectors(T, S).length();
  }
  // over your own cards (the bottom of the frame) the arm comes up from straight below the hand, so it
  // covers the foot of the card under it and never the cards beside it
  const fan = 1 - sm(0.46, 0.56, dzRaw);
  if (fan > 0) { S.x += (T.x + 0.07 - S.x) * 0.9 * fan; S.y += (RH.S0[1] - 0.06 - S.y) * fan; S.z += (-0.1 - S.z) * fan; dist = _v.subVectors(T, S).length(); }
  out.fan = fan;
  const dir = _aim.copy(_v).divideScalar(Math.max(dist, 1e-6));
  let rho = dist, reach = 0;
  if (dist > R) { reach = sm(0, 0.3, dist - R); rho = R * (1 - (1 - RH.point) * reach) + 0.035 * thrust * reach; }
  out.reach = reach; out.inReach = dist <= R; out.onTable = onTable; out.full = full;
  // the hand's direction: at what it points to; over the table it dips to the cloth; with a card, level
  const point = Math.max(q.point || 0, reach);
  const dip = 0.4 * onTable * (1 - point) * (1 - pinch) * (1 - fan) - 0.25 * pinch - 0.2 * fan;
  const roll = 0.22 + 0.3 * point;
  const S0x = S.x, S0y = S.y, S0z = S.z, dx = _v.x / Math.max(dist, 1e-6), dy = _v.y / Math.max(dist, 1e-6), dzz = _v.z / Math.max(dist, 1e-6);
  // put the fingertip h of the way along its line, dropped by `drop` (down the screen), and solve the arm;
  // a hand that is not on its line still aims at what the cursor is on
  const place = (h, drop) => {
    S.set(S0x, S0y, S0z); out.F.set(S0x + dx * rho * h, S0y + dy * rho * h - drop, S0z + dzz * rho * h);
    if (h < 0.999 || drop > 0) _aim.subVectors(T, out.F).normalize(); else _aim.set(dx, dy, dzz);
    _aim.addScaledVector(cf.n, -dip).normalize();
    ik(out, out.F, _aim, tip, cf, roll, pinch);
  };
  // never over the pile's top card unless the cursor is at it: the hand holds back along its line a little,
  // then sinks below the pile, until it is clear (and points on from there)
  const cpx = x * 360 * cf.aspect, cpy = y * 360, atPile = Math.hypot(cpx - cf.pile.x * 360 * cf.aspect, cpy - cf.pile.y * 360) <= RH.pileNear;
  let h = 1, drop = 0; place(1, 0);
  if (!atPile) for (let k = 0; k < 30 && overPile(out, cf); k++) { if (h > 0.8) h -= 0.05; else drop += 0.015; place(h, drop); }
  out.holdWant = h; out.dropWant = drop;
  if (q.hold != null && Number.isFinite(q.hold) && (Math.abs(q.hold - h) > 1e-4 || Math.abs((q.drop || 0) - drop) > 1e-4)) { h = clamp(q.hold, 0.2, 1); drop = clamp(q.drop || 0, 0, 0.6); place(h, drop); }
  out.hold = h; out.drop = drop; out.len = out.S.distanceTo(out.F); out.atPile = atPile;
  basis(out, cf, roll, pinch);
  out.bend = Math.acos(clamp(_f.subVectors(out.W, out.E).normalize().dot(out.Z), -1, 1));
  out.elbow = Math.acos(clamp(_f.dot(_u.subVectors(out.E, out.S).normalize()), -1, 1));
  return out;
}

// ------------------------------------------------------------------------------------------------
const DOWN_HAND = { back: 0.06, up: 0.012 }; // (the down round) the left hand on his stack: the wrist this far behind its top, the palm this far over it (m)
// (the looks round, 22 Dec: "the hand must hold few cards as a hand holds few cards") his left hand on his cards: which way its fingers go behind them (radians up from
// level), how far in past the first card's left edge his thumb's pad lies (m), how high on it (of its height, from its middle), how far
// the hand leans away behind them
const FAN_HAND = { turn: 0.55, in: 0.004, up: -0.065, lean: 0.16 };
const _dt = new V(), _wf = new V();
const _m = new THREE.Matrix4(), _w = new V(), _g = new V(), _zl = new V(), _yl = new V(), _xl = new V(), _el = new V(), _sl = new V();
export class YouHands {
  constructor(view, overlay, scene) {
    this.v = view; this.overlay = overlay;
    this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; overlay.add(this.group); // camera space
    this.out = {}; this.cf = null; this.shape = 'open';
    this.thrust = { x: 0, v: 0 }; this.slap = { x: 0, v: 0 }; this.pw = 0; this.ptw = 0; this.hold = 1; this.drop = 0;
    this.T = 0; this.pointT = -9; this.target = -1; this.off = 0;
    this.tip = new V(); this.tipI = new V(); this.tipP = new V();
    this.pinchM = new THREE.Matrix4(); // the right hand's pinch point, world (a carried card hangs here)
    this.pinchCam = new V(); this.handW = new V();
    // the cursor's ring: shown wherever the fingertip is not on the cursor
    const rg = new THREE.Group();
    const mk = (r0, r1, col, op) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false, depthWrite: false })); m.renderOrder = 20; rg.add(m); return m; };
    this.ringParts = [mk(0.72, 1.12, 0x1a1208, 0.6), mk(0.8, 1.0, 0xffffff, 1), mk(0, 0.16, 0xffffff, 1)];
    this.cursorRing = rg; rg.visible = false; this.group.add(rg);
    this.setLook(0xe9b48e, 0x3d4452, 1);
    // the one you picked: a ring at their feet and an arrow over their head
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
    ring.rotation.x = -PI / 2; ring.position.y = 0.02; this.ring = ring; scene.add(ring);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 4), new THREE.MeshBasicMaterial({ color: 0xffd23a })); arrow.rotation.x = PI; this.arrow = arrow; scene.add(arrow);
    ring.visible = arrow.visible = false;
  }
  // his sleeve and skin (his own character's): the sleeve in his shirt's colour lifted toward white, a
  // paler cuff, then skin. sleeveFrac: how much of the arm his clothes cover (1 = to the wrist)
  setLook(skin, sleeve, sleeveFrac = 1, fab = 1, who = null) {
    for (const o of [this.armR, this.armL, this.handR && this.handRL, this.handLL, this.watch]) if (o && o.mesh) { this.group.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); }
    const sc = new THREE.Color(sleeve), white = new THREE.Color(0xffffff); this.skin = skin;
    const sl = sc.clone().lerp(white, 0.14), cuff = sc.clone().lerp(white, 0.5); // (polish round: less washed out, it was a big pale sleeve)
    // (a short-sleeved character's own arm wears its sleeve pushed up the forearm: he sees a cuff either way, and a watch finishes the bare wrist)
    const long = sleeveFrac >= 0.9, se = long ? 1.875 : 1.5;
    const arm = (o) => { const a = new MySleeve({ rSh: RH.rSh, rEl: RH.rEl, rWr: RH.rWr, sleeveEnd: se, sleeve: sl, cuff, skin, cloth: long ? 0.17 : 0.14, fab, fabK: 2.3, fadeSh: 0.42, ...o }); this.group.add(a.mesh); return a; };
    this.armR = arm({ sides: 20 });
    this.armL = arm({ sides: 16, from: 0.9, seed: 2 });
    this.watch = long ? null : new Watch(RH.scale); if (this.watch) this.group.add(this.watch.mesh);
    const glow = new THREE.Color(skin).multiplyScalar(0.1); // (his hand is lit from the room's side, so it gets a little of its own warmth back)
    this.handRL = new LiveHand(-1, skin, RH.scale, 1, who); this.handR = this.handRL.mesh; this.handR.userData.shape = 'open'; this.handR.material.emissive = glow; this.group.add(this.handR);
    this.handLL = new LiveHand(1, skin, RH.scale, 1, who); this.handL = this.handLL.mesh; this.handL.material.emissive = glow; this.handLL.toward('fanYou', 0, 0).apply(); this.group.add(this.handL);
    this.thumbL = this.handLL.padPoint(new V()); this.leftShape = 'fanYou';
  }
  point(target) { this.pointT = this.T; this.target = target; }
  // his keys, performed by his own hand (the fun round): 'insult' (1, a wagged finger), 'laugh' (2, the hand
  // shaking with the laugh), 'clap' (3, two quick pumps, fist and open), 'accuse' (4, a jab), 'last' (Q, the
  // finger straight up). A short flourish laid on top of the solve: it turns about the fingertip, so the
  // finger stays on the cursor (only the jab leaves it, by 3 cm for a quarter of a second)
  // 'sign' (key 4, the gestures round): o = { g: 'bird' | 'slit' | 'ok' | 'wag', dur, target }: his hand leaves the cursor
  // and makes the sign at whoever it is for (signPose below), then comes back
  perform(kind, o = null) {
    if (kind !== 'sign' && kind !== 'clap' && this.v.things && this.v.things.mine) return;   // (round 3: with a thing in his hand he only says it: a flourish put the glass or the phone down while he still held the button. A sign and a clap need the hand: it is put down)
    if (kind === 'sign' && o) { this.fl = { kind, g: o.g, target: o.target ?? -1, t0: this.T, dur: o.dur || 2 }; return; }
    const dur = { insult: 1.0, laugh: 0.95, clap: 0.7, accuse: 0.45, last: 1.1, tidy: 1.9 }[kind]; if (dur) this.fl = { kind, t0: this.T, dur };
  }
  slapNow() { this.slap.v -= 3.2; }
  // (the table-life third pass) after a coin toss his hand comes back to rest at once and stays there for secs, or till he moves the mouse
  restAfter(secs) { const m = this.v.hand.mouse; this.restT = this.T + secs; this.restS = secs; this.restM = { x: m.x, y: m.y }; }
  static BESIDE = [0.36, -0.62];
  static REST = [0.7, -0.93];   // (where his hand lies at rest: low at the right of his screen, ndc)
  update(dt) {
    const v = this.v, cam = v.camera, hand = v.hand; this.T += dt; if (!(dt >= 0)) dt = 0;
    this.group.matrix.copy(cam.matrixWorld); this.group.matrixWorldNeedsUpdate = true;
    const cf = this.cf = camFrame(cam, this.cf || undefined);
    // the ring on whoever you point at
    const s = v.snap, me = s && s.seats ? s.seats[v.you] : null, t = me && me.pointing != null ? me.pointing : this.target;
    const a = t >= 0 ? v.actors[t] : null;
    this.ring.visible = this.arrow.visible = !!a;
    if (a) { this.ring.position.set(a.k.seat.elements[12], 0.02, a.k.seat.elements[14]); this.ring.scale.setScalar(1 + 0.06 * Math.sin(this.T * 6)); const p = v.persons[t]; this.arrow.position.copy(a.k.hc); this.arrow.position.y += (p ? p.tagUp : 0.25) + 0.1 + 0.02 * Math.sin(this.T * 5); }
    // ---- the right hand: what it does by where the cursor is
    const m = hand.mouse; if (this.restT > this.T && Math.hypot(m.x - this.restM.x, m.y - this.restM.y) > 0.06) this.restT = 0;
    const inside = hand.mouseIn !== false && Math.abs(m.x) <= 1.2 && Math.abs(m.y) <= 1.2;
    const jab = this.T - this.pointT < 0.7, far = this.out.reach > 0.5;
    let shape = 'open';
    if (hand.drag || hand.pressing) shape = 'pinch';
    else if (jab || hand.overPerson) shape = 'point'; // over a person: the finger aimed at them, no key needed
    else if (v.pileFx && v.pileFx.peeking) shape = 'pinch'; // his fingertips on the top card's edge (the pile round)
    else if (hand.overDeck || hand.hover >= 0) shape = 'open';
    else if (far) shape = 'point'; // out of reach: the finger shows where the cursor is
    if (v.roll && v.roll.mine && shape === 'open') shape = 'rest';   // (the joint round: at the tray his free hand is loose)
    const fl = this.fl && !hand.drag && !hand.pressing ? this.fl : null, ft = fl ? this.T - fl.t0 : 0; if (fl && ft > fl.dur) this.fl = null;
    if (fl && ft <= fl.dur) shape = fl.kind === 'sign' ? signShape(fl.g, ft) : fl.kind === 'laugh' ? 'open' : fl.kind === 'tidy' ? 'flat' : fl.kind === 'clap' ? (ft < 0.13 || (ft > 0.28 && ft < 0.41) ? 'fist' : 'open') : 'point';
    const gm = this.gimmick && this.gimmick.live ? this.gimmick : null; if (gm && gm.shape) shape = gm.shape; // (the gimmicks round: a prop gimmick has his hand: gimmicks.js)
    this.shape = shape; this.handR.userData.shape = shape;
    const H = this.handRL;
    H.toward(shape, dt, 22).solve();
    const ke = 1 - Math.exp(-dt * 22);
    this.pw += ((shape === 'pinch' ? 1 : 0) - this.pw) * ke; this.ptw += ((shape === 'point' ? 1 : 0) - this.ptw) * ke;
    spring(this.thrust, jab ? (this.T - this.pointT < 0.22 ? 1 : 0.4) : 0, 260, 18, dt);
    spring(this.slap, 0, 300, 16, dt);
    // the point of the hand that goes on the cursor: the index fingertip, or the pinch when it holds a card
    H.point('index', this.tipI); H.point('pinch', this.tipP); this.tip.lerpVectors(this.tipI, this.tipP, this.pw);
    const q = this.q || (this.q = {}); q.tip = this.tip; q.pinch = this.pw; q.point = this.ptw; q.thrust = this.thrust.x; q.hold = null;
    // (the pile round) while he peeks, the fingertips go to the lifted card's edge, not the cursor
    let mm = m; { const pf = v.pileFx; if (pf) { const pk = this.pkC || (this.pkC = new THREE.Vector2()), w = pf.mineCursor(pk); if (w > 0) { mm = this.mmC || (this.mmC = new THREE.Vector2()); mm.set(m.x + (pk.x - m.x) * w, m.y + (pk.y - m.y) * w); } } }
    if (this.restT > this.T) { const k = Math.min(1, (this.T - (this.restT - this.restS)) / 0.25), R = YouHands.REST, rr = this.mmR || (this.mmR = new THREE.Vector2()); rr.set(mm.x + (R[0] - mm.x) * k, mm.y + (R[1] - mm.y) * k); mm = rr; }   // (back to rest after a toss, in a quarter second)
    // (round 3) at the tray his free hand waits beside the work, low on his right, wherever the mouse is: it lay on the pile between two steps. The ring shows the mouse
    { const w = v.roll && v.roll.mine && !v.roll.pressing && !gm && shape === 'rest' ? 1 : 0; this.tw = v.roll && v.roll.pressing ? 0 : (this.tw || 0) + (w - (this.tw || 0)) * (1 - Math.exp(-dt * 9)); if (this.tw > 0.002) { const r = this.mmT || (this.mmT = new THREE.Vector2()), B = YouHands.BESIDE; r.set(mm.x + (B[0] - mm.x) * this.tw, mm.y + (B[1] - mm.y) * this.tw); mm = r; } }
    let o = solveRightHand(mm, cf, q, this.out);
    // holding back from the pile, or coming on again, is eased (everything else is the cursor, at once)
    if (Math.abs(o.holdWant - this.hold) > 0.002 || Math.abs(o.dropWant - this.drop) > 0.0005) { const ke2 = 1 - Math.exp(-dt * 16); this.hold += (o.holdWant - this.hold) * ke2; this.drop += (o.dropWant - this.drop) * ke2; q.hold = this.hold; q.drop = this.drop; o = solveRightHand(mm, cf, q, this.out); } else { this.hold = o.holdWant; this.drop = o.dropWant; }
    // a slap: the hand dips onto the table for a moment
    const dip = this.slap.x * 0.03;
    o.S.y += dip; o.E.y += dip; o.W.y += dip; o.F.y += dip;
    if (fl && ft <= fl.dur) { if (fl.kind === 'sign') this.signOver(o, fl, ft, cam, cf); else this.flourish(o, fl.kind, ft, fl.dur); }
    if (gm) gm.handOver(o, this, cam, cf);
    myCut(this, fl && ft <= fl.dur && fl.kind === 'sign' && fl.g === 'slit' ? ft : -1); theirCuts(v);
    this.armR.set(o.S, o.E, o.W, o.X, o.Y); this.armR.shade(LIGHT.x, LIGHT.y, LIGHT.z);
    H.wrist(o.E, o.W, o.X, o.Y, o.Z).apply(); if (this.watch) { this.watch.set(o.W, _wf.subVectors(o.W, o.E).normalize(), o.X, o.Y); this.watch.mesh.visible = inside; }
    this.handR.matrix.makeBasis(o.X, o.Y, o.Z).setPosition(o.W); this.handR.matrixWorldNeedsUpdate = true;
    this.handR.visible = this.armR.mesh.visible = inside;
    // the pinch point (a carried card hangs from it: handui.js puts the card 12 mm behind pinchCam)
    _g.copy(o.W).addScaledVector(o.X, this.tipP.x).addScaledVector(o.Y, this.tipP.y).addScaledVector(o.Z, this.tipP.z);
    this.pinchCam.copy(_g).lerp(o.F, 1 - this.pw); this.pinchCam.z += 0.012;
    this.handW.copy(o.F).applyMatrix4(cam.matrixWorld);
    this.pinchM.makeBasis(o.X, o.Y, o.Z).setPosition(_g).premultiply(cam.matrixWorld);
    // the cursor's ring, where the finger is not on the cursor
    { const z = Math.min(-1e-3, o.F.z), fx = o.F.x / (-z * cf.tanH * cf.aspect), fy = o.F.y / (-z * cf.tanH);
      const off = Math.hypot((fx - clampN(m.x)) * 360 * cf.aspect, (fy - clampN(m.y)) * 360); this.off = off;
      const phoneUp = !!(v.things && v.things.phoneUp && v.things.phoneUp());   // (the phone round: his phone up, the mouse does not move his hand; no ring over what he reads)
      const show = inside && !this.fl && (mm === m || this.tw > 0.002) && !phoneUp ? sm(8, 26, off) : 0, d = 0.4, rr = 11 / 360 * cf.tanH * d * (1 + 0.08 * Math.sin(this.T * 5));
      this.cursorRing.visible = show > 0.02;
      this.cursorRing.position.set(clampN(m.x) * cf.tanH * cf.aspect * d, clampN(m.y) * cf.tanH * d, -d); this.cursorRing.scale.setScalar(rr);
      this.ringParts[0].material.opacity = 0.55 * show; this.ringParts[1].material.opacity = show; this.ringParts[2].material.opacity = show; }
    // ---- the left hand: holds the fan from below at its left end, the thumb in front on the first card
    const L = hand.leftGrip;
    const dTop = !(L && hand.cards.length > 0) && v.flow && v.flow.mineDown && v.flow.mineDown() ? v.flow.downTop(v.you, _dt) : null;
    if (this.leftHold) this.leftHeld(dt); else this.lhk = 0;
    if (this.leftHold) { /* (the joint round: his left hand is on the paper, the grinder, the lighter: both-hands.js giveLeft) */ }
    else if (this.leftTo) this.leftFree(dt, cam);
    else if (dTop) { // (the down round) his cards lie face down in front of him: his left hand rests flat on them (a guard against a snatch)
      if (this.leftShape !== 'flat') { this.leftShape = 'flat'; }
      this.handLL.toward('flat', dt, 14).apply();
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const P = dTop.applyMatrix4(cam.matrixWorldInverse);
      // the hand's frame (youarm.js): Z wrist to knuckles, Y the back of the hand, X = Y x Z. Flat on the cards: the back up, the fingers
      // forward along the cloth, the wrist behind the stack's middle, the elbow back toward him and out to his left
      const Y = _yl.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); // world up, in camera space
      const Z = _zl.set(0, 0, -1); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); // forward along the cloth
      const X = _xl.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X).normalize();
      const br = 0.002 * Math.sin(this.T * 1.6);
      const W = _w.copy(P).addScaledVector(Z, -DOWN_HAND.back).addScaledVector(Y, DOWN_HAND.up + br);
      this.handL.matrix.makeBasis(X, Y, Z).setPosition(W); this.handL.matrixWorldNeedsUpdate = true;
      const E = _el.set(0, 0, 0).addScaledVector(Z, -0.85).addScaledVector(Y, -0.3).addScaledVector(X, 0.35).normalize().multiplyScalar(RH.fore).add(W), S = _sl.set(-0.1, -0.25, 0.12).add(E);
      this.armL.set(S, E, W, X, Y); this.armL.shade(LIGHT.x, LIGHT.y, LIGHT.z); this.handLL.wrist(E, W, X, Y, Z).apply();
      this.handL.visible = this.armL.mesh.visible = true;
    } else if (L && hand.cards.length > 0) {
      if (this.leftShape !== 'fanYou') { this.leftShape = 'fanYou'; this.handLL.toward('fanYou', 0, 0).apply(); }
      const br = 0.003 * Math.sin(this.T * 1.6);
      const F = globalThis.__LF || FAN_HAND, Z = _zl.set(Math.cos(F.turn), Math.sin(F.turn), -F.lean).normalize(), Y = _yl.set(0, -0.1, -0.99); Y.addScaledVector(Z, -Y.dot(Z)).normalize();
      const X = _xl.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X).normalize();
      // the thumb's pad on the face of the first card, FAN_HAND.in past its left edge and .up its height over its middle: beside its corner, never on it (the fan
      // round, 19 Dec: at 0.22 W in and 0.3 H up it lay on the first card's suit and the foot of its rank)
      const th = this.thumbL, kc = hand.leftK || 1, many = sm(5, 15, hand.cards.length), W = _w.set(L.x - CARD_W * kc * 0.55 + F.in * (1 - many), L.y + CARD_H * kc * (0.16 + F.up - 0.12 * many) + br, L.z - 0.035 + 0.0015).addScaledVector(X, -th.x).addScaledVector(Y, -th.y).addScaledVector(Z, -th.z);
      this.handL.matrix.makeBasis(X, Y, Z).setPosition(W); this.handL.matrixWorldNeedsUpdate = true;
      const E = _el.set(-0.62, -0.75, 0.25).normalize().multiplyScalar(RH.fore).add(W), S = _sl.set(-0.1, -0.25, 0.12).add(E);
      this.armL.set(S, E, W, X, Y); this.armL.shade(LIGHT.x, LIGHT.y, LIGHT.z); this.handLL.wrist(E, W, X, Y, Z).apply();
      this.handL.visible = this.armL.mesh.visible = true;
    } else this.handL.visible = this.armL.mesh.visible = false;
  }
}
// ------------------------------------------------------------------------------------------------
// THE HAND SIGNS, first person (17 Dec). His own hand leaves the cursor for the length of the sign and makes it at
// whoever it is for (d: camera space, toward them), held up in front of him with the forearm standing under it:
//   bird  the middle finger up, the back of the hand to them, two pumps then held;
//   ok    the ring of thumb and index up at them, palm to them, two small shakes;
//   wag   the index up, the hand and forearm tipped side to side (no no no);
//   slit  his own neck is just under his screen, so his finger goes across the foot of it from left to right, close and big, and leaves a red cut with
//         three drops (cut.js); then it points at them: you're dead.
// The wrist stays inside MAX_WRIST: where a sign wants more, the hand follows the forearm (his: "make the wrist not
// too broken"). Pure math: test/gestures-check.mjs runs it for every sign at every target.
export const signShape = (g, t) => (g === 'bird' ? 'bird' : g === 'ok' ? 'ok' : 'point');
const _sd = new V(), _sh = new V(), _sx = new V(), _sz = new V(), _sy = new V(), _sw = new V(), _sp = new V(), _sq = new THREE.Quaternion(), _sq2 = new THREE.Quaternion(), _sm = new THREE.Matrix4();
const pulseS = (t, t0, d) => (t <= t0 || t >= t0 + d ? 0 : Math.sin(((t - t0) / d) * PI) ** 2);
function elbowTo(S, W, hint, E) { // two bones from S to W, the elbow toward hint (a direction); W pulled in if out of reach
  const a = RH.upper, b = RH.fore, u = _sw.subVectors(W, S); let L = u.length(); if (L < 1e-6) { u.set(0, -1, 0); L = 1e-6; } u.divideScalar(L);
  const Lc = clamp(L, Math.abs(a - b) + 0.05, (a + b) * 0.995); if (Lc !== L) W.copy(S).addScaledVector(u, Lc);
  const cosA = clamp((a * a + Lc * Lc - b * b) / (2 * a * Lc), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  _sp.copy(hint).addScaledVector(u, -hint.dot(u)); if (_sp.lengthSq() < 1e-8) _sp.set(1, -1, 0).addScaledVector(u, -u.y); _sp.normalize();
  return E.copy(S).addScaledVector(u, a * cosA).addScaledVector(_sp, a * sinA);
}
// one stage of a sign: W, the wanted finger direction Zd and back-of-hand direction Yd, the elbow's hint
function signStage(g, t, d, up, o) {
  _sh.copy(d).addScaledVector(up, -d.dot(up)); if (_sh.lengthSq() < 1e-6) _sh.set(0, 0, -1); _sh.normalize(); // toward them, level
  _sx.crossVectors(up, _sh).normalize(); // level, across the line to them (his left)
  const x0 = clamp(0.11 + 0.3 * _sh.x, -0.08, 0.22);
  o.S.set(RH.S0[0] - 0.03, RH.S0[1] + 0.03, RH.S0[2] - 0.03); o.hint.set(0.35, -1, 0.15);
  if (g === 'slit' && t < 0.95) { // the stroke: the finger along the cut, the hand to the right of its tip, palm down
    const u = sm(0.15, 0.6, t), k = SLIT; o.W.set(MY_CUT.x0 + (MY_CUT.x1 - MY_CUT.x0) * u + k.dx, MY_CUT.y + k.dy, MY_CUT.z + k.dz);
    o.Zd.copy(k.Z).normalize(); o.Yd.copy(k.Y).normalize(); o.hint.set(1, -0.5, 0.1);
  } else if (g === 'slit') { // you're dead: the finger at them, two jabs
    const j = pulseS(t, 1.05, 0.22) + pulseS(t, 1.4, 0.22);
    o.W.set(x0 + 0.03, -0.085, -0.34).addScaledVector(d, 0.05 * j);
    o.Zd.copy(d); o.Yd.copy(up);
  } else {
    o.W.set(x0, -0.07, -0.42); if (g === 'bird') o.W.set(x0 * 0.9, -0.086, -0.352);   // (nearer than the others: one finger is thin, and it stands before the crowd)
    if (g === 'bird') { const p = pulseS(t, 0.1, 0.2) + 0.85 * pulseS(t, 0.38, 0.2) + (t > 0.75 ? 0.3 * Math.max(0, Math.sin(2 * PI * 2.6 * (t - 0.75))) ** 2 : 0); o.W.addScaledVector(_sh, 0.035 * p).addScaledVector(up, 0.02 * p); }
    if (g === 'ok') { const p = pulseS(t, 0.2, 0.22) + pulseS(t, 0.5, 0.22); o.W.addScaledVector(_sh, 0.02 * p); }
    o.Zd.copy(up).addScaledVector(_sh, g === 'bird' ? 0.3 : 0.15);
    if (g === 'wag') { const sw = Math.sin(2 * PI * 2.9 * t) * Math.min(1, t / 0.15); o.Zd.addScaledVector(_sx, 0.75 * sw); o.W.addScaledVector(_sx, 0.025 * sw); }
    o.Zd.normalize();
    if (g === 'bird') o.Yd.copy(_sh); // the back of the hand to them
    else if (g === 'ok') o.Yd.copy(_sh).multiplyScalar(-OKTURN[0]).addScaledVector(_sx, -OKTURN[1]).normalize(); // the hand turned so the ring shows to him too (seen from behind it is hidden by the knuckles)
    else o.Yd.copy(_sh).negate(); // the palm to them
  }
}
const SLIT = { dx: 0.165, dy: 0.012, dz: 0.03, Z: new V(-1, -0.02, -0.12), Y: new V(0, 1, 0.35) };
export const OKTURN = [0.35, 1];
const STG_A = { S: new V(), W: new V(), Zd: new V(), Yd: new V(), hint: new V() }, STG_B = { S: new V(), W: new V(), Zd: new V(), Yd: new V(), hint: new V() };
// the sign's pose at time t (no blending with the cursor): fills out S E W F X Y Z; tip = the index tip, hand frame
export function signPose(g, t, d, cf, tip, out) {
  for (const k of ['S', 'E', 'W', 'F', 'X', 'Y', 'Z']) if (!out[k]) out[k] = new V();
  const up = cf.n, A = STG_A;
  signStage(g, t, d, up, A);
  if (g === 'slit' && t >= 0.95 && t < 1.12) { // the stroke turns into the point
    const w = sm(0.95, 1.12, t); signStage(g, 0.9, d, up, STG_B);
    A.W.lerpVectors(STG_B.W, A.W, w); A.Zd.lerpVectors(STG_B.Zd, A.Zd, w).normalize(); A.Yd.lerpVectors(STG_B.Yd, A.Yd, w).normalize(); A.hint.lerpVectors(STG_B.hint, A.hint, w);
  }
  out.S.copy(A.S); out.W.copy(A.W);
  elbowTo(out.S, out.W, A.hint, out.E);
  // the hand: as close to the wanted direction as the wrist allows from the forearm
  const f = _sz.subVectors(out.W, out.E).normalize(), lim = MAX_WRIST * 0.95, ang = Math.acos(clamp(f.dot(A.Zd), -1, 1));
  if (ang > lim) { _sy.crossVectors(f, A.Zd); if (_sy.lengthSq() < 1e-10) _sy.set(1, 0, 0); _sy.normalize(); out.Z.copy(f).applyAxisAngle(_sy, lim); } else out.Z.copy(A.Zd);
  out.Y.copy(A.Yd).addScaledVector(out.Z, -A.Yd.dot(out.Z)); if (out.Y.lengthSq() < 1e-8) out.Y.copy(up).addScaledVector(out.Z, -up.dot(out.Z)); out.Y.normalize();
  out.X.crossVectors(out.Y, out.Z).normalize(); out.Y.crossVectors(out.Z, out.X).normalize();
  out.F.copy(out.W).addScaledVector(out.X, tip.x).addScaledVector(out.Y, tip.y).addScaledVector(out.Z, tip.z);
  return out;
}
// the sign laid over the cursor's solve o: in over 0.12 s, out over the last 0.22 s (snappy is fine: his words)
export const signEnv = (t, dur) => sm(0, 0.12, t) * (1 - sm(dur - 0.22, dur, t));
export function blendSign(o, gp, e, wrist = MAX_WRIST * 0.97) {   // (wrist: how far the hand may turn off the forearm; the grips round lets a drink bend it further)
  if (e <= 0) return o;
  _sq.setFromRotationMatrix(_sm.makeBasis(o.X, o.Y, o.Z)); _sq2.setFromRotationMatrix(_sm.makeBasis(gp.X, gp.Y, gp.Z)); _sq.slerp(_sq2, e);
  const tipW = _sd.copy(o.F).sub(o.W); const tx = tipW.dot(o.X), ty = tipW.dot(o.Y), tz = tipW.dot(o.Z);
  o.S.lerp(gp.S, e); o.W.lerp(gp.W, e);
  _sp.copy(o.E).lerp(gp.E, e).sub(o.S); const hint = _sh.copy(_sp);
  elbowTo(o.S, o.W, hint, o.E);
  o.X.set(1, 0, 0).applyQuaternion(_sq); o.Y.set(0, 1, 0).applyQuaternion(_sq); o.Z.set(0, 0, 1).applyQuaternion(_sq);
  // mid-blend the hand may lead the forearm by more than the wrist allows: the whole hand is turned back toward it
  { const f = _sz.subVectors(o.W, o.E).normalize(), ang = Math.acos(clamp(f.dot(o.Z), -1, 1)), lim = Math.max(MAX_WRIST * 0.97, wrist);
    if (ang > lim) { _sy.crossVectors(o.Z, f); if (_sy.lengthSq() > 1e-10) { _sy.normalize(); _sq2.setFromAxisAngle(_sy, ang - lim); o.X.applyQuaternion(_sq2); o.Y.applyQuaternion(_sq2); o.Z.applyQuaternion(_sq2); } } }
  o.F.copy(o.W).addScaledVector(o.X, tx).addScaledVector(o.Y, ty).addScaledVector(o.Z, tz);
  return o;
}
const _sgo = {}, _sgd = new V(), _sgi = new THREE.Matrix4();
YouHands.prototype.signOver = function (o, fl, t, cam, cf) {
  // toward whoever it is for (a person's head), or the pile when it is for the table
  const a = fl.target >= 0 && fl.target !== this.v.you ? this.v.actors[fl.target] : null;
  _sgi.copy(cam.matrixWorld).invert();
  if (a) _sgd.copy(a.k.hc).applyMatrix4(_sgi); else _sgd.copy(cf.C);
  _sgd.normalize();
  signPose(fl.g, t, _sgd, cf, this.tipI, _sgo);
  blendSign(o, _sgo, signEnv(t, fl.dur));
};
// the key flourishes: a turn about the fingertip (q, pivot F) and a shift (off), in camera space
const _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion(), _fI = new THREE.Quaternion(), _fd = new V(), _fo = new V(), _fa = new V(), _fu = new V(0, 1, -0.25).normalize();
YouHands.prototype.flourish = function (o, kind, t, dur) {
  const e = sm(0, 0.1, t) * (1 - sm(dur - 0.22, dur, t)), TAU = 2 * PI;
  const tip = this.tipI; _fd.set(0, 0, 0).addScaledVector(o.X, tip.x).addScaledVector(o.Y, tip.y).addScaledVector(o.Z, tip.z).normalize(); // the finger's way
  _fq.identity(); _fo.set(0, 0, 0);
  if (kind === 'insult') { _fa.set(0, 1, 0).addScaledVector(_fd, -_fd.y).normalize(); _fq.setFromAxisAngle(_fa, 0.45 * Math.sin(TAU * 3.2 * t) * e); } // no, no, no: the finger sweeps side to side
  else if (kind === 'laugh') { const pulse = Math.exp(-(((t - 0.12) / 0.07) ** 2)) + Math.exp(-(((t - 0.5) / 0.07) ** 2)); _fo.y = (0.009 * Math.sin(TAU * 7.5 * t) + 0.018 * pulse) * e; _fq.setFromAxisAngle(_fd, 0.25 * Math.sin(TAU * 7.5 * t) * e); }
  else if (kind === 'clap') { const p = Math.exp(-(((t - 0.07) / 0.06) ** 2)) + Math.exp(-(((t - 0.35) / 0.06) ** 2)); _fo.z = -0.03 * p; _fo.y = 0.012 * p; _fq.setFromAxisAngle(_fa.set(1, 0, 0), -0.3 * p); }
  else if (kind === 'tidy') { // the flat hand squares the heap: in from the side, in from the near edge twice, a pat (pilemoves.js is the character's)
    const u = t / dur, side = Math.sin(PI * clamp(u / 0.3, 0, 1)) * (u < 0.3 ? 1 : 0), near = Math.max(0, Math.sin(PI * clamp((u - 0.45) / 0.3, 0, 1))) + Math.max(0, Math.sin(PI * clamp((u - 0.72) / 0.18, 0, 1))), pat = u > 0.88 ? Math.sin(PI * clamp((u - 0.88) / 0.12, 0, 1)) : 0;
    _fo.x = -0.05 * side + 0.018 * Math.sin(TAU * 4 * t) * (side + near); _fo.z = -0.045 * near; _fo.y = -0.012 * pat;
    _fq.setFromAxisAngle(_fa.set(0, 1, 0), (0.3 * side - 0.12 * near) * e); _fo.multiplyScalar(e);
  }
  else if (kind === 'accuse') { const j = Math.sin(PI * Math.min(1, t / 0.28)) * (t < 0.28 ? 1 : 0); _fo.copy(_fd).multiplyScalar(0.03 * j); }
  else if (kind === 'last') { _fq2.setFromUnitVectors(_fd, _fu); _fq.slerpQuaternions(_fI.identity(), _fq2, 0.9 * e); _fo.y = 0.012 * e; } // the finger straight up
  // turn the hand (and half of the forearm) about the fingertip, then shift it all
  const F = o.F;
  o.W.sub(F).applyQuaternion(_fq).add(F);
  _fq2.slerpQuaternions(_fI.identity(), _fq, 0.5); o.E.sub(F).applyQuaternion(_fq2).add(F);
  o.X.applyQuaternion(_fq); o.Y.applyQuaternion(_fq); o.Z.applyQuaternion(_fq);
  o.E.add(_fo); o.W.add(_fo); o.F.add(_fo);
};
// HIS LEFT HAND FREE (the looks round, 22 Dec; for the joint round, not used in play yet): while his cards lie face down, view.youHands.leftTo =
// { x, y (where its point goes on the screen, ndc), shape (a pose's name) or pose (18 numbers), pinch (0..1: the pinch point goes there, else the index's tip),
// rate } moves it as the right hand moves: the same solve, seen in a mirror, its fingertip exactly there. null: back to resting on his cards.
const _mf = { n: new V(), C: new V(), pile: { x: 0, y: 0 } }, _ml = {}, _mq = { tip: new V(), pinch: 0, point: 0 }, _m1 = new V(), _m2 = new V(), _mc = new THREE.Vector2();
YouHands.prototype.leftFree = function (dt, cam) {
  const L = this.leftTo, H = this.handLL, c = this.cf; void cam; this.leftShape = 'free';
  if (L.pose) H.towardPose(L.pose, dt, L.rate ?? 18); else H.toward(L.shape || 'open', dt, L.rate ?? 18); H.solve();
  _mf.tanH = c.tanH; _mf.aspect = c.aspect; _mf.n.copy(c.n); _mf.n.x *= -1; _mf.C.copy(c.C); _mf.C.x *= -1; _mf.pile.x = -c.pile.x; _mf.pile.y = c.pile.y;
  this.lp = (this.lp ?? 0) + ((L.pinch || 0) - (this.lp ?? 0)) * (1 - Math.exp(-dt * 18));
  handPoint(H.bones, 'index', H.k, _m1); handPoint(H.bones, 'pinch', H.k, _m2); _mq.tip.lerpVectors(_m1, _m2, this.lp); _mq.pinch = this.lp; _mq.point = L.shape === 'point' ? 1 : 0;
  const o = solveRightHand(_mc.set(-L.x, L.y), _mf, _mq, _ml);
  for (const k of ['S', 'E', 'W', 'F', 'Y', 'Z']) o[k].x *= -1; o.X.crossVectors(o.Y, o.Z).normalize();
  H.wrist(o.E, o.W, o.X, o.Y, o.Z).apply(); this.handL.matrix.makeBasis(o.X, o.Y, o.Z).setPosition(o.W); this.handL.matrixWorldNeedsUpdate = true;
  this.armL.set(o.S, o.E, o.W, o.X, o.Y); this.armL.shade(LIGHT.x, LIGHT.y, LIGHT.z); this.handL.visible = this.armL.mesh.visible = true; this.leftOut = o;
};
// (the joint round, 22 Dec) his left hand where somebody asks for it, whatever lies on the table: leftHold = { gp: the frame (S E W F X Y Z), shape | pose, rate }
// (both-hands.js). It comes from wherever it was in 0.22 s, then it is exactly there
const _lq = new THREE.Quaternion(), _lq2 = new THREE.Quaternion(), _lm2 = new THREE.Matrix4();
YouHands.prototype.leftHeld = function (dt) {
  const L = this.leftHold, H = this.handLL, g = L.gp; this.leftShape = 'free'; if (L.pose) H.towardPose(L.pose, dt, L.rate); else H.toward(L.shape, dt, L.rate);
  const C = this.lhC || (this.lhC = { S: new V(), E: new V(), W: new V(), X: new V(), Y: new V(), Z: new V(), has: false });
  if (!(this.lhk > 0)) { // from where it was drawn last (or from below, if it wasn't)
    const F = this.lhF || (this.lhF = { S: new V(), E: new V(), W: new V(), q: new THREE.Quaternion() }), m = this.handL.matrix;
    if (this.handL.visible) { F.W.setFromMatrixPosition(m); F.q.setFromRotationMatrix(m); } else { F.W.copy(g.W).add(_t.set(-0.1, -0.25, 0.1)); F.q.setFromRotationMatrix(_lm2.makeBasis(g.X, g.Y, g.Z)); } F.E.copy(F.W).add(_t.copy(g.E).sub(g.W)); F.S.copy(F.E).add(_t.copy(g.S).sub(g.E));
  }
  this.lhk = Math.min(1, (this.lhk || 0) + dt / 0.22); const k = sm(0, 1, this.lhk);
  for (const n of ['S', 'E', 'W', 'X', 'Y', 'Z']) C[n].copy(g[n]);
  if (k < 1) { const F = this.lhF; for (const n of ['S', 'E', 'W']) C[n].lerpVectors(F[n], g[n], k); _lq.copy(F.q).slerp(_lq2.setFromRotationMatrix(_lm2.makeBasis(g.X, g.Y, g.Z)), k); C.X.set(1, 0, 0).applyQuaternion(_lq); C.Y.set(0, 1, 0).applyQuaternion(_lq); C.Z.set(0, 0, 1).applyQuaternion(_lq); }
  H.wrist(C.E, C.W, C.X, C.Y, C.Z).apply(); this.handL.matrix.makeBasis(C.X, C.Y, C.Z).setPosition(C.W); this.handL.matrixWorldNeedsUpdate = true;
  this.armL.set(C.S, C.E, C.W, C.X, C.Y); this.armL.shade(LIGHT.x, LIGHT.y, LIGHT.z); this.handL.visible = this.armL.mesh.visible = true;
};
// (kept for the checks that import it)
export { SHOULDER_PX, handBones, handPoint, newBones, poseOf };

// One person at the table, as pure math: what they look at, how they sit and breathe, what their
// arms and face do. It writes a pose and arm requests, and the rig (rig.js) solves the skeleton. No
// meshes here: people.js copies the result into the picture, and test/rig-check.mjs runs this very
// code to measure wrists, elbows and collisions. Everything rides on springs (gfx.spring: underdamped
// on purpose: a move overshoots a little and settles), each person on their own clocks.

import { bodyIdOf } from './custom.js';
import * as THREE from 'three';
import { spring, clamp, lerp, rng } from './gfx.js';
import {
  makeBuild, seatMatrix, viewAngle, newPose, newSkel, solveBody, collFrames, newArmState, newArmOut, solveArm, planReach,
  fanSlots, TABLE_Y, TABLE_R, armIndex,
} from './rig.js';
import { MOVES } from './moves.js';
import { ellDepth as ellDepthW } from './rig.js';
import { Way, IN_WAY } from './clear.js'; // (round 3) what stands in the way of his arms
import { Sit } from './sit.js'; // how he sits, fidgets and thinks when nothing is happening (the looks round 2)
import { seatOf } from './seat-kinds.js'; // (the room round: what he sits on says whether the chair tips and whether a hand hangs over its back)

const V = THREE.Vector3, PI = Math.PI;
// while the free hand is at his face, chest, eyes or lips, the fan goes aside so it neither hides nor cuts the hand
const FAN_ASIDE = new Set(['face', 'cover', 'kiss', 'wipe', 'whoMe', 'watchingYou', 'coy', 'kissFlick', 'blowSmoke', 'fingerUp', 'chest', 'dab', 'hush', 'swig', 'birdUp', 'okSign', 'slitThroat', 'wagUp', 'throat', 'stache', 'collar']);
// hand at the mouth or cheek: the fan goes further down, or a short person's fan hides the gesture (the looks partner, 05:05: Doris's coy needs about +1.0)
const FAN_ASIDE_FACE = new Set(['coy', 'kissFlick', 'blowSmoke', 'kiss', 'hush', 'swig']);
const _ne = new V(), _v = new V(), _v2 = new V(), _v3 = new V(), _vq = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

export function hash(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    const s = typeof x === 'number' ? String(Math.round(x * 1000)) : String(x);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= 0x9e37; h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const POSE_KEYS = ['x', 'z', 'bounce', 'tilt', 'rise', 'lean', 'side', 'twist', 'shrugL', 'shrugR', 'hYaw', 'hPitch', 'hRoll'];

import { PACE, paceFor } from '../pace.js';
const FAN_ARMS = new Set(['hold', 'fanTwo', 'fan', 'cheer']);
// a hand that must be exactly where the game put it: no drunken wobble on it
// a hand that ends ON his own face or head: the head does not push it off at the last bit (o.touch, avoid()). Until 22 Dec it did: no facepalm, no wiped eye, no
// hand over a mouth ever got there, it hung in the air beside the temple
const ON_FACE = new Set(['face', 'forehead', 'headhand', 'wipe', 'cover', 'kiss', 'dab', 'hush']);
const STEADY = new Set(['task', 'pour', 'toast', 'swig', 'show', 'handAt', 'handFree', 'toke', 'chipEat', 'hold', 'fanTwo', 'fanPick', 'tidy', 'peek']);
const SIGN_ARMS = new Set(['birdUp', 'okSign', 'wagUp', 'slitThroat']);
// hands meant to be on the head: nothing keeps them off it
const TOUCH = new Set(['face', 'forehead', 'headhand', 'wipe', 'cover', 'kiss', 'dab', 'hush', 'swig', 'toke', 'chipEat', 'kissFlick', 'blowSmoke', 'coy', 'fingerUp', 'watchingYou', 'hold', 'fanTwo', 'fanPick', 'task', 'phone', 'slitThroat', 'gimSwig']);
const FACE_HAND = new Set(['chin', 'cheek', 'dab', 'cover', 'face', 'hush', 'nose', 'stache', 'scratch', 'forehead', 'specs']);
export class Actor {
  constructor(spec, seat, n, seed = 1, you = -1, angle = null, scale = 1, seatKind = 'stadium') {
    this.sk = seatOf(seatKind); // (the room round) a seat that does not tip turns an act's rocking into a lean back; one with no back has no arm hung over it
    this.spec = spec; this.id = bodyIdOf(spec.id); this.seat = seat; this.n = n; this.you = you;
    this.B = makeBuild(spec, scale);
    this.angle = angle ?? viewAngle(seat, n, you);
    this.seatM = seatMatrix(seat, n, this.B.seatR, undefined, you, this.angle);
    this.seatInv = this.seatM.clone().invert();
    // which way your camera is from this body (its yaw), for the ones at the sides
    { const va = -you * 2 * PI / n, cx = Math.sin(va) * 1.25, cz = Math.cos(va) * 1.25, e = this.seatInv.elements, lx = cx * e[0] + cz * e[8] + e[12], lz = cx * e[2] + cz * e[10] + e[14];
      const ang = Math.atan2(lx, lz); this.camBias = you >= 0 && Math.abs(ang) > 0.9 ? clamp(ang * 0.35, -0.5, 0.5) : 0; this.sideSeat = you >= 0 && Math.abs(ang) > 0.9;
      // at the edge of your picture (over 75 degrees round the table from straight across): +1 / -1 the side of him that is out of it
      const off = Math.atan2(Math.sin(this.angle - va), Math.cos(this.angle - va)); this.edgeOut = you >= 0 && seat !== you && Math.abs(off) < 1.83 ? Math.sign(ang) || 1 : 0; }
    this.rnd = rng(hash(spec.id, seat, n, seed));
    this.k = newSkel(); this.cf = null;
    this.p = newPose(); // the pose the rig solves (spring outputs)
    this.tg = newPose(); // targets
    this.sp = {}; for (const key of POSE_KEYS) this.sp[key] = { x: 0, v: 0 };
    this.edge = this.B.seatR - TABLE_R; // distance from the hip joint to the table edge, forward
    const K = spec.k || 1;
    const pc = (x) => paceFor(you, seat, x); // (the speed round) a character's springs are slower by the table in pace.js; his own seat's are not
    this.kBody = 55 * K / pc(PACE.body) ** 2; this.cBody = 2 * 0.62 * (spec.damp || 1) * Math.sqrt(this.kBody);
    this.kHead = 120 * K / pc(PACE.head) ** 2; this.cHead = 2 * 0.6 * (spec.damp || 1) * Math.sqrt(this.kHead);
    this.kArm = 120 * K; this.armPace = pc(PACE.arm); /* (slower per move below: the hand that holds the fan keeps its old speed) */ this.cArm = 2 * 0.62 * (spec.damp || 1) * Math.sqrt(this.kArm);
    this.arms = [1, -1].map((side) => ({
      side, mode: side > 0 ? 'hold' : 'rest', P: {}, t: 0, st: newArmState(), out: newArmOut(),
      req: { grip: new V(), dir: new V(0, 0, 1), palm: new V(0, -1, 0), pole: new V(0, -1, 0), raise: false },
      o: { grip: new V(), dir: new V(), palm: new V(), pole: new V(), raise: false, shape: 'open', k: 1 },
      g: [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }], dir: new V(0, 0, 1), palm: new V(0, -1, 0), pole: new V(0, -1, 0),
      init: false, shape: 'open', impact: 0, contact: false,
    }));
    this.count = 6; this.slots = []; fanSlots(this.count, this.slots);
    this.fan = new THREE.Matrix4(); this.fanTilt = 0;
    // the face (people.js draws it)
    this.face = {
      px: [0, 0], py: [0, 0], // pupils, -1..1 (x toward his left, y up), per eye (0 = his left)
      lid: [0, 0], low: [0, 0], squeeze: 0, // upper lids closed 0..1, lower lids up 0..1, laughing shut
      brow: [{ lift: 0, tilt: 0 }, { lift: 0, tilt: 0 }], // lift -1..1, tilt + angry (inner end down)
      mouth: 'line', open: 0, mside: 1, pop: 1, red: 0, tears: 0, sweat: 0, steam: 0,
    };
    this.fsp = { // face springs
      px: [{ x: 0, v: 0 }, { x: 0, v: 0 }], py: [{ x: 0, v: 0 }, { x: 0, v: 0 }], lid: { x: 0, v: 0 }, low: { x: 0, v: 0 }, sq: { x: 0, v: 0 },
      bl: [{ x: 0, v: 0 }, { x: 0, v: 0 }], bt: [{ x: 0, v: 0 }, { x: 0, v: 0 }], open: { x: 0, v: 0 }, pop: { x: 1, v: 0 },
    };
    // attention
    this.gaze = { kind: 'pile', seat: -1, at: new V(0, TABLE_Y, 0), until: 0, head: 0.6, next: 0, lean: 0 };
    this.headAim = new V(0, TABLE_Y, 0); this.headLag = 0.12 + this.rnd() * 0.12;
    this.gazeAt = new V(0, TABLE_Y, 0); this.gazeChangedAt = -1;
    // clocks
    this.T = this.rnd() * 10;
    this.breathP = 3.4 + this.rnd() * 1.6; this.breathO = this.rnd() * 10;
    this.nextShift = 1 + this.rnd() * 4; this.shift = { side: 0, x: 0, twist: 0, lean: 0 };
    this.nextBlink = this.rnd() * 3; this.blinkT = 9; this.dblBlink = false;
    this.nextFidget = 3 + this.rnd() * 6;
    this.mood = { mouth: '', until: 0, brow: 0, lift: 0, lid: 0, low: 0 }; // short-lived face (acts set it)
    this.stand = 0; // standing: +1 ahead (taller, looser), -1 last (hunched)
    this.act = null; // the reaction playing now (reactions.js)
    this.add = newPose(); // what the act adds to the pose this frame
    this.reachAdd = newPose(); this.reachE = { x: 0, v: 0 };
    this.task = null; // a card task on the free hand (cards.js drives it)
    this.impact = 0; // the last table hit (for the cards on the table to jump a hair)
    this.headOverride = null;
    this.fx = { tears: 0, sweat: 0, steam: 0 }; this.squeeze = 0; this.pop = 1; this.sleepy = 0; this.pointAt = -1; this.pointP = {};
    this.alive = true;
    this.way = new Way(this); this.sit = new Sit(this); this.stoned = 0; this.wind = 0; this.breathPh = this.rnd() * 6; this.breathN = 0; this.followT = 0; this.sacc = [0, 0, 0]; this.dr = { nod: 0, at: 6 + this.rnd() * 6, t: 9, slip: 0 }; this.coming = 0; this.tapFan = 0;
    solveBody(this.B, this.seatM, this.p, this.k); this.cf = collFrames(this.k);
    this.update(0, null, true); this.update(0, null, true);
  }

  // --- frames: a point / direction in one of the body's frames, to world
  at(frame, x, y, z, out) { return out.set(x, y, z).applyMatrix4(this.frameM(frame)); }
  dv(frame, x, y, z, out) { return out.set(x, y, z).transformDirection(this.frameM(frame)); }
  dvx(x, y = 0, z = 0) { return (this._dvx || (this._dvx = new V())).set(x, y, z).transformDirection(this.k.chest); }
  frameM(f) { const k = this.k; return f === 'seat' ? k.seat : f === 'chest' ? k.chest : f === 'head' ? k.head : f === 'pelvis' ? k.pelvis : k.body; }
  floor(v, dir) { if (Math.hypot(v.x, v.z) < TABLE_R + 0.08) v.y = Math.max(v.y, TABLE_Y + Math.max(0.026, this.B.armR1 + 0.006) + (dir ? Math.max(0, -dir.y) * 0.04 : 0)); return v; }

  // a hand resting on the table keeps off the props (the bowl of seeds, the bottles, the ashtray)
  keepOff(v) {
    const props = this.W && this.W.props; if (!props) return v;
    for (const p of props) { const dx = v.x - p.x, dz = v.z - p.z, d = Math.hypot(dx, dz), r = p.r + 0.07; if (d < r) { const k = (r - d) / Math.max(d, 1e-3); v.x += dx * k; v.z += dz * k; } }
    return v;
  }
  // the same from the things really standing on the table now (W.things, index.js: where this screen draws them), for a hand he rests or hits the
  // table with: it lies beside the radio, the bowl, a bottle, and slides off when one is put where it lay. More than two in its way: back to the rim
  keepClear(v, pad = 0.055) {
    const L = this.W && this.W.things; if (!L || !L.length) return this.keepOff(v);
    const x0 = v.x, z0 = v.z;
    for (let it = 0; it < 4; it++) {
      let worst = 0, wp = null; for (const p of L) { const d = p.r + pad - Math.hypot(v.x - p.x, v.z - p.z); if (d > worst) { worst = d; wp = p; } }
      if (!wp) break; const dx = v.x - wp.x, dz = v.z - wp.z, d = Math.max(1e-3, Math.hypot(dx, dz)); v.x += dx / d * (worst + 0.004); v.z += dz / d * (worst + 0.004);
      const r = Math.hypot(v.x, v.z); if (r > TABLE_R - 0.02) { v.x *= (TABLE_R - 0.02) / r; v.z *= (TABLE_R - 0.02) / r; }
    }
    const m = Math.hypot(v.x - x0, v.z - z0); if (m > 0.16) { v.x = x0 + (v.x - x0) * 0.16 / m; v.z = z0 + (v.z - z0) * 0.16 / m; } // (never dragged across the table)
    return v;
  }
  setCount(n) { if (n !== this.count) { this.count = n; fanSlots(n, this.slots); } }

  // an arm starts a move. antic: a small pull the other way first (0..1)
  setMove(side, mode, P = {}, antic = 0.4) {
    if (mode === 'chairback' && !this.sk.back) mode = 'knee'; // (a stool has no back: the hand rests on the knee)
    const A = this.arms[armIndex(side)];
    if (A.mode === mode && A.P === P) return;
    if (A.mode === 'chairback' && mode !== 'chairback' && mode !== 'task' && mode !== 'shoulderPat') A.off = 0.45;
    if (ON_FACE.has(A.mode) && !ON_FACE.has(mode)) A.lv = 0.5; // (it lay on his face: the way off starts inside the margin avoid() keeps, or it hung there half a second)
    if (A.mode === 'knee' && mode !== 'knee') A.rise = 0.7;   // (round 3: out of his lap up past the rim first, not through the table top)
    A.mode = mode; A.P = P; A.t = 0;
    if (antic && A.init) { // anticipation: kick the hand's spring velocity away from where it is heading
      MOVES[mode](this, side, 0, P, A.o);
      for (let i = 0; i < 3; i++) { const g = A.g[i], d = A.o.grip.getComponent(i) - g.x; g.v -= d * antic * 4; }
    }
  }

  // --- the fan, held in the left hand: where the hand must be so the cards face the eyes
  fanHold(s, P, o) {
    if (!(this.count > 0)) { MOVES.rest(this, s, 0, P, o); return; }   // (the hands, 22 Dec: no cards, no fan: the hand lies on the table, not held up empty like a waiter's)
    const B = this.B, n = this.count, big = n > 24 ? 1 : n > 12 ? 0.5 : 0;
    const look = (this.lookOwn || 0) + (this.ownK || 0), rm = this.arms[1].mode, lower = Math.min(1.2, (this.fanLower || 0) + (FAN_ASIDE_FACE.has(rm) ? 1.0 : FAN_ASIDE.has(rm) ? 0.6 : 0) + (this.p.lean > 0.35 ? (this.p.lean - 0.35) * 2.5 : 0));
    // the pivot: right above the table's edge in front of him, a little to his left (so the forearm
    // rises from the table edge to the fan, the elbow hanging behind the rim), higher and further out
    // for a big hand; it follows his lean part of the way
    const lean = Math.max(0, this.p.lean), clap = rm === 'clap' || rm === 'fanTwo' ? 1 : 0; // (clap / fanTwo: the fan comes in to the free hand)
    // (lower: the free hand is busy at the face, so the fan goes aside, out to his left)
    // (and it turns with his shoulders: twisted away, a fan left where his hips point had his own shoulder come round
    // over it, the arm shut and the wrist turned the cards into his chest)
    { const lx = 0.13 - 0.06 * big + 0.12 * lower - 0.12 * clap, lz = this.edge + 0.06 + Math.max(0, B.belly - 0.12) * 0.25 + 0.0 * big - 0.03 * look + (rm === 'fanPick' ? 0.07 : 0) + 0.05 * lower + 0.2 * lean - 0.03 * clap;
      const tw = this.p.twist * 0.8, c = Math.cos(tw), sn = Math.sin(tw);
      this.at('body', lx * c + lz * sn, B.hipY + B.l1 + B.shY - 0.07 + 0.05 * look - 0.02 * lower + 0.07 * big - 0.1 * lean + 0.1 * clap - 0.055 * (this.tapFan || 0) + 0.004 * Math.sin(this.T * 0.9 + this.seat), -lx * sn + lz * c, _v); }
    // never closer to the face than a hand's breadth, and the cards' tips clear of the head: the
    // segment pivot..tips keeps out of a ball round the head (pushed forward and down)
    { const hc = this.k.hc, d = Math.hypot(_v.x - hc.x, _v.z - hc.z), dmin = B.headR * 1.1 + 0.1; if (d < dmin) { const k = dmin / Math.max(d, 1e-3); _v.x = hc.x + (_v.x - hc.x) * k; _v.z = hc.z + (_v.z - hc.z) * k; }
      const R = Math.max(B.headR3.x, B.headR3.y, B.headR3.z) + 0.035;
      for (let it = 0; it < 3; it++) {
        // the tips: up from the pivot along the cards (world up flattened onto the fan's plane), 0.17 long
        const nn = _v3.subVectors(hc, _v).normalize(), up = _v2.set(0, 1, 0).addScaledVector(nn, -nn.y).normalize();
        let worst = 0, wq = null;
        for (let i = 0; i <= 4; i++) { const q = _vq.copy(_v).addScaledVector(up, 0.17 * i / 4); const dd = R - q.distanceTo(hc); if (dd > worst) { worst = dd; wq = i; } }
        if (worst <= 0) break;
        _v.addScaledVector(this.dvx(0.5, 0, 0.85).normalize(), worst + 0.01);
      } }
    // faces toward the eyes
    const eye = _v2.copy(this.k.hc);
    const nrm = _v3.subVectors(eye, _v).normalize();
    // (round 3) seen edge-on from your seat a fan is a dark blade: it is turned until some of its backs show, hand and all (flow.js needleFan turned the cards alone,
    // up to 35 degrees out of the fingers that hold them); eased, and the side it shows is kept until it is well past edge-on
    if (this.W && this.W.cam && this.you >= 0) {
      const N = this.edgeOn || (this.edgeOn = { s: 0, a: 0, ax: new V() }), vd = _ne.subVectors(_v, this.W.cam).normalize(), d = nrm.dot(vd), thr = 0.36; let th = 0;
      if (!N.s || Math.abs(d) >= thr || d * N.s < -0.12) N.s = d >= 0 ? 1 : -1;
      if (d * N.s < thr) th = Math.acos(clamp(d, -1, 1)) - Math.acos(thr * N.s);
      N.a += (th - N.a) * (1 - Math.exp(-(this.dt || 0) * 5)); vd.crossVectors(nrm, vd); if (vd.lengthSq() > 1e-8 && Math.abs(N.a) > 1e-3) nrm.applyAxisAngle(vd.normalize(), N.a);
    }
    // the cards' long axis: world up, flattened onto the fan's plane, tipped back by the tilt
    o.dir.set(0, 1, 0).addScaledVector(nrm, -nrm.y).normalize();
    // the hand sits below the pivot along the cards' axis, never low over the table
    o.grip.copy(_v).addScaledVector(o.dir, -0.03);
    if (Math.hypot(o.grip.x, o.grip.z) < TABLE_R + 0.08) o.grip.y = Math.max(o.grip.y, TABLE_Y + 0.13);
    // never folded up against his own shoulder: turned hard away (a sulk twists the chest 30 degrees), the shoulder
    // came round over the fan, the arm shut to its limit and the elbow flipped across, the cards swinging into his
    // chest. The wrist stays out of the same ball avoid() keeps the hand's way out of
    { const S = this.k.sh[s > 0 ? 0 : 1], rS = Math.abs(B.upper - B.fore) + 0.19, w = _vq.copy(o.grip).addScaledVector(o.dir, -B.grip).sub(S), d = w.length();
      if (d < rS) o.grip.addScaledVector(w, (rS - d) / Math.max(d, 1e-3)); }
    o.palm.copy(nrm);
    this.dv('seat', s * 0.75, -0.65, -0.15, o.pole);
    o.shape = 'hold';
  }
  // the free hand at the fan: sorting (P.sort) or helping hold a big hand
  fanOther(s, P, o, t) {
    const F = this.fan, X = _v.setFromMatrixColumn(F, 0), Y = _v2.setFromMatrixColumn(F, 1), Z = _v3.setFromMatrixColumn(F, 2);
    o.grip.setFromMatrixPosition(F);
    if (this.count > 24 || !P.sort) { // both hands on a big hand: the right one grips its right side
      o.grip.addScaledVector(X, 0.075).addScaledVector(Y, 0.0).addScaledVector(Z, 0.02);
      o.dir.copy(Y).multiplyScalar(0.8).addScaledVector(X, -0.6).normalize();
      o.palm.copy(Z).negate(); o.shape = 'hold';
    } else { // sorting: pinches at the top of the fan, moving across
      const u = 0.5 + 0.5 * Math.sin(t * 1.7);
      o.grip.addScaledVector(Y, 0.13).addScaledVector(X, -0.06 + 0.12 * u).addScaledVector(Z, 0.03);
      o.dir.copy(Y).multiplyScalar(-0.2).addScaledVector(X, -0.7).addScaledVector(Z, -0.5).normalize();
      o.palm.copy(Z).negate(); o.shape = 'pinch';
    }
    // the hand stays within easy reach of its own shoulder (the fan comes to it, never the body to the fan)
    { const S = this.k.sh[s > 0 ? 0 : 1], lim = this.B.reach * 0.74 + this.B.grip, d = S.distanceTo(o.grip); if (d > lim) o.grip.lerp(S, 1 - lim / d); }
    this.dv('seat', s * 0.8, -0.6, -0.1, o.pole);
  }
  taskTarget(s, P, o, t) { if (this.task && this.task.target) this.task.target(this, s, P, o, t); else MOVES.rest(this, s, t, P, o); }

  // --- what to look at
  aimPoint(kind, seat, W, out) {
    if (!W) return out.set(0, TABLE_Y, 0);
    switch (kind) {
      case 'you': return out.copy(W.cam);
      case 'seat': {
        if (seat === W.you) return out.copy(W.cam);
        const o = W.actors[seat]; if (o) return out.copy(o.k.hc);
        return out.set(0, TABLE_Y + 0.1, 0);
      }
      case 'hand': { // someone's hand of cards (counting them)
        if (seat === W.you) return out.copy(W.cam).setY(W.cam.y - 0.35);
        const o = W.actors[seat]; if (o) return out.setFromMatrixPosition(o.fan);
        return out.set(0, TABLE_Y, 0);
      }
      case 'own': return out.setFromMatrixPosition(this.fan).addScaledVector(_v.setFromMatrixColumn(this.fan, 1), 0.07);
      case 'deck': return out.copy(W.deck);
      case 'away': return out.copy(W.ball || out.set(0, 0, -20));
      case 'point': return out.copy(this.gaze.pt);
      default: return out.copy(W.pile);
    }
  }
  look(kind, seat = -1, dur = 1, head = 0.65, pt = null) {
    const g = this.gaze; g.kind = kind; g.seat = seat; g.until = this.T + dur; g.head = head; if (pt) (g.pt || (g.pt = new V())).copy(pt);
  }
  chooseGaze(W) {
    const g = this.gaze, r = this.rnd();
    if (this.T < g.until) return;
    const sp = this.spec, turn = W ? W.turn : -1;
    // idle: own cards, the pile, whoever is playing, now and then you (more often from the sides), a neighbour, the match
    const wOwn = 0.3 + (this.stand < 0 ? 0.1 : 0), wPile = 0.22, wTurn = turn >= 0 && turn !== this.seat ? 0.32 : 0, wYou = (sp.lookYou || 0.2) * (this.sideSeat ? 2.2 : 1);
    const wNb = 0.1, wAway = 0.025 + (this.stand > 0 ? 0.03 : 0);
    let x = r * (wOwn + wPile + wTurn + wYou + wNb + wAway);
    const fast = this.stand < 0 ? 0.6 : this.stand > 0 ? 1.4 : 1;
    const dur = (0.7 + this.rnd() * 1.9) * fast;
    if ((x -= wOwn) < 0) this.look('own', -1, dur, 0.55);
    else if ((x -= wPile) < 0) this.look('pile', -1, dur, 0.6);
    else if ((x -= wTurn) < 0) this.look('seat', turn, dur, 0.7);
    else if ((x -= wYou) < 0) this.look('you', W ? W.you : -1, dur * 0.8, 0.75);
    else if ((x -= wNb) < 0) { const nb = (this.seat + (this.rnd() < 0.5 ? 1 : this.n - 1)) % this.n; this.look('seat', nb, dur, 0.7); }
    else this.look('away', -1, dur * 0.7, 0.5);
  }

  // ------------------------------------------------------------------------------------------------
  update(dt, W, first = false) {
    this.T += dt; if (W) this.W = W;
    const T = this.T, sp = this.spec, B = this.B, tg = this.tg, add = this.add;
    this.dt = dt;
    this.chooseGaze(W);
    // --- the act (reaction) writes its adds
    for (const key of POSE_KEYS) add[key] = 0;
    this.handBig = 0; // (a hand sign makes the right hand bigger than life while it lasts: the act sets it every frame, people.js draws it)
    if (this.act) { const done = this.act.step(this, dt, W, add); if (done) this.act = null; }
    // (reading his own cards, he brings them up a little)
    this.ownK = (this.ownK || 0) + ((this.gaze.kind === 'own' && !this.act ? 0.3 : 0) - (this.ownK || 0)) * (1 - Math.exp(-dt * 3));
    // a drag on the joint goes to his head (acts: gimmick-acts.js GToke; once a drag, as the smoke goes out)
    if (this.act && this.act.tag === 'gtoke' && this.act.kind === 'toke' && this.act.t > 2.75 && !this.act.counted) { this.act.counted = true; this.stoned = Math.min(2.2, this.stoned + 1); }
    // --- body targets
    // breathing: each his own time; out of breath after a big laugh or a bang on the table (wind: acts.js laugh, the table hits), deep and slow asleep
    const live = !!(this.act && !this.act.ended), asleep = this.drunk && this.drunk.out ? 1 : 0;
    this.wind = Math.max(0, this.wind - dt * (live ? 0.1 : 0.2));
    this.pant = (this.pant || 0) + ((live ? 0 : this.wind) - (this.pant || 0)) * (1 - Math.exp(-dt * 4)); // (the breath is paid back when the laugh lets go of him)
    this.breathPh += dt * 2 * PI / this.breathP * (1 + 1.5 * this.pant - 0.25 * asleep);
    const deep = 1 + 1.6 * this.pant + 1.4 * asleep, wave = Math.sin(this.breathPh + 0.35 * Math.sin(this.breathPh)), breath = wave * deep; // (in slower than out)
    const st = this.stand, s = this.shift;
    tg.lean = s.lean + 0.06 * (st < 0 ? 1 : 0) * -st - 0.05 * Math.max(0, st) + (this.turnLean || 0) + this.gaze.lean;
    tg.lean += 0.007 * breath; tg.side = s.side; tg.twist = s.twist; tg.x = s.x; tg.z = 0;
    tg.bounce = 0; tg.tilt = 0; tg.rise = 0;
    tg.shrugL = 0.009 * breath + (st < 0 ? 0.015 : 0); tg.shrugR = tg.shrugL;
    // the head: toward the gaze (a share of it; the eyes do the rest), after its own small lag
    const g = this.gaze;
    this.aimPoint(g.kind, g.seat, W, this.gazeAt);
    if (!this.headTarget) { this.headTarget = new V().copy(this.gazeAt); this.headFrom = new V(); }
    if (this.gazeAt.distanceToSquared(this.headTarget) > 1e-4) {
      if (this.gazeChangedAt < 0) this.gazeChangedAt = T;
      if (T - this.gazeChangedAt > this.headLag) { this.headTarget.copy(this.gazeAt); this.gazeChangedAt = -1; }
    } else this.gazeChangedAt = -1;
    // head angles relative to the chest
    _m.copy(this.k.chest).invert();
    const hl = _v.copy(this.headTarget).applyMatrix4(_m).sub(_v2.set(0, B.l2 + B.neck + B.headC.y, 0));
    const yaw = Math.atan2(hl.x, hl.z), pit = Math.atan2(-hl.y, Math.hypot(hl.x, hl.z));
    const hw = g.head;
    tg.hYaw = clamp(yaw * hw + (this.camBias || 0) * (g.kind === 'you' ? 0 : 0.45), -0.85, 0.85); tg.hPitch = clamp((pit - 0.05) * hw + 0.08 * (st < 0 ? 1 : 0), -0.5, 0.75); tg.hRoll = 0.04 * Math.sin(T * 0.37 + this.seat);
    tg.hPitch -= 0.012 * breath; // (the head rides the breath, a hair behind the chest)
    // the head leads, the body follows: look at somebody long enough and the shoulders come round too
    { const e = this.seatInv.elements, h = this.headTarget, x = h.x * e[0] + h.z * e[8] + e[12], z = h.x * e[2] + h.z * e[10] + e[14];
      const want = live || g.kind === 'pile' || g.kind === 'own' || g.head < 0.4 ? 0 : clamp(Math.atan2(x, z) * 0.3, -0.24, 0.24);
      this.followT += (want - this.followT) * (1 - Math.exp(-dt * 1.7)); tg.twist += this.followT; }
    // how he sits, what his hands do meanwhile, his thinking (sit.js)
    if (W && !first) this.sit.update(dt, W, tg);
    // standing: ahead sits taller and looser (leans back), last hunches
    if (st > 0) { tg.lean -= 0.06 * st; tg.hPitch -= 0.06 * st; }
    // their own ways of sitting still
    const tm = sp.temper;
    if (sp.jit) { tg.twist += 0.03 * sp.jit * Math.sin(T * 13.1) * Math.sin(T * 2.3); tg.hYaw += 0.04 * sp.jit * Math.sin(T * 9.7 + 1); tg.bounce += 0.004 * sp.jit * Math.abs(Math.sin(T * 11)); } // Laki can't sit still
    if (tm === 'heavy') { tg.shrugL += 0.012 * breath; tg.shrugR += 0.012 * breath; tg.lean += 0.02 * breath; } // Baja breathes like a bellows
    if (tm === 'metal') tg.hPitch += 0.05 * Math.max(0, Math.sin(T * 2 * PI * 1.9)) ** 3; // Zile nods to a song in his head
    if (tm === 'doze') { tg.hPitch += 0.06; tg.lean += 0.04; } // Deda sinks a little
    if (tm === 'loud') tg.hYaw += 0.12 * Math.sin(T * 0.6 + this.seat); // Kum looks round the whole stadium
    if (tm === 'neat') { tg.lean -= 0.04; tg.side *= 0.3; } // Cica sits up straight
    // (the drunk-high round) how drunk he is, as everyone sees him (index.js drunkBodies sets this.drunk = { lv, k, out, away, t }): pink cheeks from
    // Warm, a grin and a little sway at Loose, the head wobbling at Drunk, slumped with the eyes half shut at Gone, face-down on the table OUT or
    // DEAD; `away`: somebody this drunk sits beside him and he leans away (+1 / -1: the side). Slow moves only.
    this.sleepy = this.act && !this.act.ended ? this.sleepy : 0; this.drunkRed = 0; this.wobble = 0; this.dEye = 0; this.sit.slip = 0;
    if (this.drunk) this.drunkBody(dt, tg, live);
    if (this.stoned > 0.02) this.highBody(dt, tg, live);
    if (this.task && !this.task.done && this.task.bodyAdd && !first) this.task.bodyAdd(tg);
    if (this.talk) this.talk.body(this, add); // (the talk round: his head goes with his words, talk.js)
    // add the act
    for (const key of POSE_KEYS) tg[key] += add[key];
    // (round 3) shoulder to shoulder at a full table: where two would lean into each other each gives way, back and to his free side
    if (W && W.actors && !first) {
      let bk = 0, sd = 0; const e = this.seatInv.elements, S0 = this.k.sh[0], S1 = this.k.sh[1], cx = (S0.x + S1.x) / 2, cz = (S0.z + S1.z) / 2;
      for (const b of W.actors) { if (!b || b === this) continue; const dx = (b.k.sh[0].x + b.k.sh[1].x) / 2 - cx, dz = (b.k.sh[0].z + b.k.sh[1].z) / 2 - cz, o = B.shW + b.B.shW + 0.9 * (B.armR + b.B.armR) + 0.03 - Math.hypot(dx, dz); if (o <= 0) continue; const lx = dx * e[0] + dz * e[8]; bk = Math.max(bk, o); sd -= Math.sign(lx) * o; }
      const c = this.crowd || (this.crowd = [0, 0]), k = 1 - Math.exp(-dt * 7); c[0] += (Math.min(0.16, bk) - c[0]) * k; c[1] += (clamp(sd, -0.12, 0.12) - c[1]) * k;
      if (c[0] > 1e-3) { tg.lean -= 2.6 * c[0]; tg.rise *= 1 - 3 * c[0]; tg.side += 1.1 * c[1]; tg.x += 0.25 * c[1]; }
    }
    // weight: the body goes with the arm (the shoulder behind a hand going out, down with a fist coming down) and the head, heavy, lags a hard swing of the trunk
    { const R = this.arms[1], e = this.seatInv.elements, vx = R.g[0].v, vy = R.g[1].v, vz = R.g[2].v, fz = vx * e[2] + vz * e[10], fx = vx * e[0] + vz * e[8];
      const w = (this.push || (this.push = [0, 0, 0])), k = 1 - Math.exp(-dt * 9);
      w[0] += (clamp(fz * 0.055, -0.1, 0.1) - w[0]) * k; w[1] += (clamp(fx * 0.03, -0.05, 0.05) - w[1]) * k; w[2] += (clamp(vy * 0.014, -0.02, 0.03) - w[2]) * k;
      tg.twist += w[0]; tg.lean += Math.abs(w[0]) * 0.25; tg.side += w[1]; tg.shrugR += w[2];
      tg.hPitch -= clamp(this.sp.lean.v * 0.05, -0.12, 0.12); tg.hRoll -= clamp(this.sp.side.v * 0.05, -0.1, 0.1); }
    // --- arms: targets from their moves; a target out of reach makes the body lean (feed-forward)
    for (const A of this.arms) {
      const o = A.o;
      o.k = 1; o.raise = false; o.relax = A.side > 0 && A.mode === 'hold' ? 0.15 : 0.45; o.lean = 0; o.side = 0; o.twist = 0; o.lips = false; o.wrist = 0; o.touch = false;
      MOVES[A.mode](this, A.side, A.t, A.P, o); if (ON_FACE.has(A.mode)) { o.touch = true; o.k = Math.max(o.k, 1.8); }
      if (this.gripHold && A === this.arms[1] && (A.mode === 'rest' || A.mode === 'drum' || A.mode === 'handAt' || A.mode === 'handFree' || A.mode === 'point')) this.gripHold(this, A, o);   // (the play round: what he holds while his hand does nothing else stands upright in it, play-acts.js holdLevel)
      if (this.wobble > 0 && A.side < 0 && !STEADY.has(A.mode)) { const w = this.wobble; o.grip.x += w * 0.035 * Math.sin(T * 1.9 + this.seat); o.grip.z += w * 0.035 * Math.sin(T * 1.37 + 2); if (!FACE_HAND.has(A.mode)) o.grip.y += w * 0.02 * Math.sin(T * 2.3); } // (a drunk hand does not go straight where it is sent)
      // off the chair's back the arm comes round wide (straight home it folded shut past its own shoulder and the elbow flipped)
      if (A.off > 0 && !first) { { const e = this.seatInv.elements, z = A.g[0].x * e[2] + A.g[1].x * e[6] + A.g[2].x * e[10] + e[14]; if (z > -0.1 || (A.offT = (A.offT || 0) + dt) > 0.9) { A.off -= dt; if (A.off <= 0) A.offT = 0; } }   // (round 3: until it is in front of the chair's back)
        this.at('seat', A.side * (B.shW + (this.n >= 6 ? 0.27 : 0.34)), Math.max(0.8, TABLE_Y + 0.06), 0.06, o.grip); this.dv('seat', A.side * 0.8, -0.2, 0.6, o.dir); o.raise = true; o.k = Math.min(o.k, 1.4); o.touch = o.lips = false; }
      if (A.lv > 0) A.lv -= dt;
      if (A.rise > 0 && !first) { A.rise -= dt; if (A.g[1].x > TABLE_Y + 0.05) A.rise = 0; else { const gx = A.g[0].x, gz = A.g[2].x, r = Math.hypot(gx, gz) || 1, m = Math.max(r, TABLE_R + 0.13); o.grip.set(gx / r * m, TABLE_Y + 0.13, gz / r * m); o.touch = o.lips = false; } }
      A.t += dt / paceFor(this.you, this.seat, PACE.moveClock);
      if (!first) { this.way.gather(armIndex(A.side), W || this.W, A); this.way.nook(A, armIndex(A.side), o, dt); }
      this.floor(o.grip, o.dir); // a hand over the table stays on or above it
      // an arm still up from a raised move is still raised until the hand is down past the shoulder
      const S = this.k.sh[armIndex(A.side)];
      if (o.raise) A.raised = true; else if (A.raised) { if (A.g[1].x < S.y - 0.06 && A.out.E.y < S.y) A.raised = false; else o.raise = true; }
      // the body helps the move (lean in to the hand at the chin, sit back for the arm over the chair)
      const w = A.side > 0 && A.mode === 'hold' ? 0 : 1;
      tg.lean += o.lean * w; tg.side += o.side * w; tg.twist += o.twist * w;
      // the hand goes round the body, never through it: a waypoint off the straight path if needed
      // (round 3) a hand on its way to his face turns over in front of it and only then comes up to it: it swung round with the thumb through his nose
      if (A.init && FACE_HAND.has(A.mode) && !o.lips) { const an = Math.max(A.dir.angleTo(o.dir), 0.7 * A.palm.angleTo(o.palm)), u = clamp((an - 0.3) / 0.9, 0, 1); if (u > 0) o.grip.addScaledVector(_v3.set(A.side * 0.35, -0.3, 0.9).transformDirection(this.k.head), 0.17 * u); }
      if (A.init) this.avoid(A);
    }
    let need = 0, needArm = 0;
    for (const A of this.arms) {
      const ai = armIndex(A.side);
      const d = this.k.sh[ai].distanceTo(A.o.grip);
      // an arm going up overhead, pointing, or out in a gesture is placed from the shoulder and never pulls
      // him out of his chair; the free hand at the fan has the fan come to it. Reaches to the table, across
      // it and to his own face still lean as before.
      const free = !A.o.raise && !['up', 'horns', 'point', 'gun', 'fist', 'throw', 'hug', 'shrug', 'fanTwo', 'hold', 'clap', 'handFree'].includes(A.mode);
      if (free && d > B.reach * 0.78 + B.grip) { const e = planReach(B, this.seatM, this.p, A.side, A.o.grip, this.reachAdd); if (e > need) { need = e; needArm = A.side; } }
    }
    spring(this.reachE, need, this.kBody * 1.4, this.cBody * 1.2, dt);
    if (this.reachE.x > 0.001) {
      const r = this.reachAdd; planReachAdd(this.reachE.x, needArm || -1, r);
      tg.lean += r.lean; tg.twist += r.twist; tg.rise = Math.max(tg.rise, r.rise);
    }
    // --- springs on the body
    const kb = first ? 1e9 : this.kBody, cb = this.cBody;
    for (const key of POSE_KEYS) {
      const isHead = key[0] === 'h' && key !== 'x';
      if (first) { this.sp[key].x = tg[key]; this.sp[key].v = 0; }
      else spring(this.sp[key], tg[key], isHead ? this.kHead : key === 'bounce' ? kb * 3 : kb, isHead ? this.cHead : key === 'bounce' ? cb * 1.4 : cb, dt);
      this.p[key] = this.sp[key].x;
    }
    this.p.breath = breath;
    // limits that keep bodies whole
    if (this.sk.rock < 1 && this.p.tilt > 0) { this.p.lean -= this.p.tilt * 0.9; this.p.tilt *= this.sk.rock; } // (the armchair and the stool do not tip: he leans back instead)
    this.p.lean = clamp(this.p.lean, -0.35, this.act && !this.act.ended && this.act.leanCap ? this.act.leanCap : 0.85); this.p.tilt = clamp(this.p.tilt, 0, 0.3); this.p.rise = clamp(this.p.rise, 0, 1);
    this.p.hPitch = clamp(this.p.hPitch, -0.6, 0.8); this.p.hYaw = clamp(this.p.hYaw, -1.1, 1.1); this.p.hRoll = clamp(this.p.hRoll, -0.45, 0.45);
    solveBody(B, this.seatM, this.p, this.k);
    this.cf = collFrames(this.k, this.cf || undefined);
    // --- arms: springs on the grip (world), smoothing on directions, then the two-bone solve
    for (const A of this.arms) {
      const o = A.o;
      if (!A.init || first) { for (let i = 0; i < 3; i++) { A.g[i].x = o.grip.getComponent(i); A.g[i].v = 0; } A.dir.copy(o.dir); A.palm.copy(o.palm); A.pole.copy(o.pole); A.init = true; }
      const sg = (FAN_ARMS.has(A.mode) ? 1 : this.armPace ** 2) * (SIGN_ARMS.has(A.mode) ? paceFor(this.you, this.seat, PACE.signArm) ** 2 : 1); // (the speed round) the signs' hands are quick springs: slowed more
      const kk = this.kArm * (o.k || 1) / sg, cc = this.cArm * Math.sqrt(o.k || 1) / Math.sqrt(sg);
      for (let i = 0; i < 3; i++) spring(A.g[i], o.grip.getComponent(i), kk, cc, dt);
      if (A.P === this.sit.P && !first) { const v = Math.hypot(A.g[0].v, A.g[1].v, A.g[2].v), c = 4.2 / v; if (c < 1) for (const q of A.g) { q.x -= q.v * dt * (1 - c); q.v *= c; } }   // (round 3: a fidget's hand never shoots across)
      // the hand's spring never runs on past the arm's full length: chasing a target out of reach it waits at
      // arm's length, so the hand comes back from where it really is (a spring left a metre beyond the hand
      // swings the real hand, held at arm's length, through the chest on its way back) and avoid() plans the
      // way round from there
      if (!first) {
        const S = this.k.sh[armIndex(A.side)], gx = A.g[0].x - S.x, gy = A.g[1].x - S.y, gz = A.g[2].x - S.z, d = Math.hypot(gx, gy, gz), lim = B.reach + B.grip;
        if (d > lim) {
          const k = lim / d, ux = gx / d, uy = gy / d, uz = gz / d, vr = A.g[0].v * ux + A.g[1].v * uy + A.g[2].v * uz;
          A.g[0].x = S.x + gx * k; A.g[1].x = S.y + gy * k; A.g[2].x = S.z + gz * k;
          if (vr > 0) { A.g[0].v -= vr * ux; A.g[1].v -= vr * uy; A.g[2].v -= vr * uz; }
        }
      }
      const req = A.req;
      req.grip.set(A.g[0].x, A.g[1].x, A.g[2].x);
      // the table stops a hand (a slap lands, and the cards on the table feel it)
      A.contact = false;
      const fl = TABLE_Y + Math.max(0.026, B.armR1 + 0.006) + Math.max(0, -A.dir.y) * 0.04;
      if (Math.hypot(req.grip.x, req.grip.z) < TABLE_R + 0.08 && req.grip.y < fl) {
        if (A.g[1].v < -0.6) { this.impact = Math.max(this.impact, Math.min(1, -A.g[1].v / 3)); }
        const y = first ? fl : Math.min(fl, req.grip.y + dt * 3); /* (coming up from under the rim it is not snapped on top of it) */
        req.grip.y = y; A.g[1].x = y; if (A.g[1].v < 0) A.g[1].v *= -0.15; A.contact = true;
      }
      // a slap or a fist coming down on the table: heard as it lands (view/index.js tableHits). The arm's spring brakes just over the cloth, so
      // the landing is where a fast way down (over 0.5 m/s) has nearly stopped, the hand within 7 cm of the table
      if (A.mode === 'slap' || A.mode === 'pound') {
        const vy = A.g[1].v; A.down = Math.min(A.down || 0, vy);
        if (A.down < -0.5 && vy > -0.3) { if (req.grip.y < TABLE_Y + 0.07) { const k = Math.min(1, -A.down / 1.4); this.tableHit = { k, fist: A.mode === 'pound' }; if (!first) { this.sp.lean.v += 0.22 * k; this.sp.bounce.v -= 0.05 * k; this.sp.hPitch.v += 0.5 * k; this.wind = Math.min(1, this.wind + 0.06 * k); } /* (the blow goes up the arm: the trunk after it, the head nods) */ } A.down = 0; }
      } else A.down = 0;
      // a hand on its way past his head goes round it (the head swings into its way too: avoid() only plans the straight line)
      if (!first && !TOUCH.has(A.mode) && !o.lips && !o.touch) for (let j = 0; j < 2; j++) {
        _v.copy(req.grip).addScaledVector(A.dir, j ? 0.05 : -0.03); const d = ellDepthW(this.k.head, B.headC, B.headR3, _v, 0.045, this.cf.headI); if (d <= 0) continue;
        _v2.subVectors(_v, this.k.hc); _v2.y *= 0.4; _v2.normalize(); const vr = A.g[0].v * _v2.x + A.g[1].v * _v2.y + A.g[2].v * _v2.z, m = Math.min(d, dt * 1.1);
        for (let i = 0; i < 3; i++) { const c = _v2.getComponent(i); A.g[i].x += c * m; if (vr < 0) A.g[i].v -= vr * c; } req.grip.set(A.g[0].x, A.g[1].x, A.g[2].x);
      }
      if (!first) this.way.push(A, armIndex(A.side), req, o, dt);
      // (and off it the same way round: away first, then over)
      let r = 1 - Math.exp(-dt * 14 * (o.k || 1)); if (!first && !o.lips && !o.touch && !FACE_HAND.has(A.mode) && A.mode !== 'toast') { const d = req.grip.distanceTo(this.k.hc) - B.headR3.z; if (d < 0.17) r *= 0.2 + 0.8 * clamp((d - 0.07) / 0.1, 0, 1); }
      A.dir.lerp(o.dir, first ? 1 : r).normalize(); A.palm.lerp(o.palm, first ? 1 : r).normalize(); A.pole.lerp(o.pole, first ? 1 : r).normalize();
      req.dir.copy(A.dir); req.palm.copy(A.palm); req.pole.copy(A.pole); req.raise = o.raise; req.relax = o.relax; req.wrist = o.wrist;
      IN_WAY.on = this.way.O[armIndex(A.side)]; solveArm(B, A.side, this.k, this.cf, req, A.st, A.out, dt || 1 / 60); IN_WAY.on = null; if (!first) this.way.clear(A, armIndex(A.side), o, dt);
      if (A.nudge) { A.out.W.add(A.nudge); A.out.G.add(A.nudge); }   // (the looks round: the last cm to a clink, drinks.js lastBit)
      A.shape = A === this.arms[1] && this.gripShape ? this.gripShape : o.shape;   // (the grips round: a thing in his right hand takes its grip's pose: things.js)
    }
    // --- the fan rides the left hand: fan x = hand X, fan y = hand Z, fan z = -hand Y
    const L = this.arms[0].out;
    _v.copy(L.Y).negate();
    this.fan.makeBasis(L.X, L.Z, _v).setPosition(_v2.copy(L.G).addScaledVector(L.Z, 0.028));
    // --- the face
    if (this.talk) this.talk.face(this); // (the talk round: while he speaks, the line's feeling and its syllables; his voice asked for as his mouth opens)
    this.updateFace(dt, W, first);
    const F = this.face, fx = this.fx;
    F.tears = fx.tears; F.sweat = fx.sweat; F.steam = fx.steam;
    fx.tears = Math.max(0, fx.tears - dt * 0.6); fx.sweat = Math.max(0, fx.sweat - dt * 0.3); fx.steam = Math.max(0, fx.steam - dt * 0.5);
    if (!this.act) { this.squeeze = Math.max(0, this.squeeze - dt * 3); this.pop += (1 - this.pop) * Math.min(1, dt * 4); }
  }

  // if the straight path from the hand to its target runs through the head or the chest, aim first
  // for a point beside it (out to the arm's side and forward), then go on
  avoid(A) {
    const B = this.B, k = this.k, cf = this.cf, o = A.o;
    const from = _v.set(A.g[0].x, A.g[1].x, A.g[2].x);
    let worst = 0, wi = -1;
    const fanPad = A.side > 0 && this.count > 0 ? 0.13 : 0; // the hand with the fan keeps the cards clear too
    // and round its own shoulder: a hand that passes right by it (forward over the shoulder to the chair back) folds
    // the arm shut on the way. The wrist keeps out of a ball the arm can still reach with the elbow open (when the
    // target itself is outside it)
    const S = k.sh[armIndex(A.side)], rS = Math.abs(B.upper - B.fore) + 0.17;
    const shOK = _vq.copy(o.grip).addScaledVector(o.dir, -B.grip).distanceTo(S) > rS + 0.02;
    // (o.touch, sit.js: a hand that is meant to end on his own head or neck: the way there is watched as any other, closer, but not its last bit)
    const tc = o.touch ? 1 : 0, tk = tc || A.lv > 0 ? 0.45 : 1, tb = tc && !ON_FACE.has(A.mode) ? 0.7 : 1;
    for (let i = 1; i <= 8; i++) {
      _v2.lerpVectors(from, o.grip, i / 9); if (tc && _v2.distanceToSquared(o.grip) < (A.mode === 'scratch' ? 0.003 : 0.011)) break;
      // (the grips round: o.lips, a move that brings a thing's mouth to his lips, is meant to end at his face: the head does not push it off)
      let d = Math.max(o.lips ? -1 : ellDepthW(k.head, B.headC, B.headR3, _v2, 0.075 * tk + fanPad, cf.headI), ellDepthW(k.chest, B.chestC, B.chestR, _v2, 0.07 * tb, cf.chestI), ellDepthW(k.pelvis, B.bellyC, B.bellyR, _v2, 0.06 * tb, cf.pelvisI));
      if (shOK) d = Math.max(d, rS - _vq.copy(_v2).addScaledVector(o.dir, -B.grip).distanceTo(S));
      if (d > worst) { worst = d; wi = i; }
    }
    if (wi < 0) { A.wp = false; return; }
    _v2.lerpVectors(from, o.grip, wi / 9);
    // push out: away from the body's middle line, to the arm's side, and forward
    _v3.set(A.side * 0.85, 0.1, 0.6).transformDirection(k.chest);
    o.grip.copy(_v2).addScaledVector(_v3, worst + 0.1);
    A.wp = true;
  }

  // drunk, as everyone sees him (index.js drunkBodies sets this.drunk = { lv, k, out, away, t }), a stage at a time, the body first:
  //   Warm   pink cheeks, a little looser                 Loose  a grin, the trunk going round in a slow circle, bigger ways of sitting
  //   Drunk  the head too heavy: it sinks, and jerks back up with the eyes wide; the hand misses a little; one eye lags; an elbow slides off the table
  //   Gone   hung over the table, listing to one side, one eye shut, the head swinging
  //   OUT    down on the table with his face, the arm where it fell, breathing slow (k eases it in: he sways, tips, drops)
  // `away`: somebody this drunk sits beside him and he leans off him (+1 / -1: the side)
  drunkBody(dt, tg, live) {
    const dz = this.drunk, T = this.T, lv = dz.lv || 0, sm = (a, b) => clamp((lv - a) / (b - a), 0, 1), loose = sm(2.2, 3), drunk = sm(3.2, 4.2), gone = sm(4.4, 7), w = this.seat * 1.7, D = this.dr;
    this.drunkRed = 0.9 * sm(1.2, 2.2);
    const calm = live ? 0.45 : 1; // (a reaction still reads: the sway gives way to it)
    // round and round: the trunk goes in a slow uneven circle, the head half a beat after it
    const ph = T * 0.62 + w + 0.7 * Math.sin(T * 0.23 + w), R = (0.03 * loose + 0.06 * drunk + 0.05 * gone) * calm;
    tg.side += R * Math.sin(ph) * 1.25; tg.lean += R * Math.cos(ph); tg.twist += 0.5 * R * Math.sin(ph * 0.7);
    tg.hRoll += (0.05 * loose + 0.11 * drunk + 0.1 * gone) * calm * Math.sin(ph - 0.9); tg.hPitch += (0.03 * loose + 0.06 * drunk) * calm * Math.cos(ph - 0.9);
    const down = dz.out ? clamp(dz.k ?? 1, 0, 1) : 0;
    // the head sinks (2.4 s), then jerks back up
    if (drunk > 0.2 && !down) {
      D.t += dt; if (T > D.at && !live && !this.task) { D.t = 0; D.at = T + 6 + 7 * this.rnd() - 2.5 * gone; D.woke = false; }
      const S = 2.4, sink = D.t < S ? ease3(D.t / S) : 0, up = D.t >= S ? Math.exp(-(D.t - S) * 2.2) : 0;
      if (D.t >= S && !D.woke) { D.woke = true; if (D.t < S + 0.3) { this.sp.hPitch.v -= 3.2; this.sp.lean.v -= 0.7; this.pop = 1.25; this.nextBlink = T + 0.5; Object.assign(this.mood, { mouth: 'o', until: T + 0.7, brow: 0, lift: 0.9, lid: 0, low: 0, open: 0.4, asym: 0 }); } }
      tg.hPitch += (0.5 * sink) * drunk; tg.lean += 0.12 * sink * drunk; tg.hRoll += 0.12 * sink * Math.sin(w);
      D.slip = sink > 0.75 ? (sink - 0.75) * 4 : D.slip * Math.exp(-dt * 6); this.sit.slip = D.slip * drunk;
      this.sleepy = Math.max(this.sleepy, 0.85 * sink * drunk); if (up > 0.2) this.sleepy = 0; else this.sleepy = Math.max(this.sleepy, 0.25 * drunk + 0.3 * gone);
    }
    // which way he hangs, and falls: the side with less standing on the table there (picked while he still sits, kept once he is going)
    if (!this.hang || !(down > 0)) { const side = (sg) => { this.at('seat', sg * 0.2, 0, this.edge + 0.14, _vq); let n = Math.max(0, Math.hypot(_vq.x, _vq.z) - 0.55) * 0.8; /* (and on the table, not past its rim) */ for (const p of (this.W && (this.W.things || this.W.props)) || []) { n += Math.max(0, p.r + 0.17 - Math.hypot(p.x - _vq.x, p.z - _vq.z)); } return n; }; const L = side(1), Rr = side(-1); this.hang = Math.abs(L - Rr) < 0.02 ? (w % 2 > 1 ? 1 : -1) : L < Rr ? 1 : -1; }
    const list = this.hang;
    tg.lean += 0.14 * gone; tg.side += 0.1 * gone * list; tg.hPitch += 0.16 * gone; tg.hRoll += 0.14 * gone * list; tg.shrugL -= 0.012 * gone; tg.shrugR -= 0.012 * gone;
    this.wobble = (0.35 * loose + 0.65 * drunk) * (live ? 0.5 : 1); this.dEye = 0.5 * drunk + 0.5 * gone;
    if (down > 0) { // tips forward, drops the last bit, bounces once, lies there breathing
      const fall = down < 0.7 ? 0.35 * ease3(down / 0.7) : 0.35 + 0.65 * ease3((down - 0.7) / 0.3), kk = fall;
      tg.lean += 0.68 * kk; tg.hPitch += 0.55 * kk; tg.hRoll += 0.32 * kk * list; tg.hYaw = tg.hYaw * (1 - kk) + 0.2 * kk * list; tg.side += (0.13 * list - tg.side) * kk * 0.8; tg.twist += (0.22 * list - tg.twist) * kk; this.sleepy = Math.max(this.sleepy, kk > 0.3 ? 1 : 0.6); tg.shrugL -= 0.015 * kk; tg.shrugR -= 0.015 * kk;
      this.wobble *= 1 - kk;
      if (!this.task && !live && !this.remoteOn && !this.gripShape) { if (this.arms[1].mode !== 'sprawl') this.setMove(-1, 'sprawl', {}, 0); if (this.arms[0].mode !== 'fanDrop' && this.count > 0 && this.count <= 24) this.setMove(1, 'fanDrop', {}, 0); this.wasOut = true; }
    } else if (this.wasOut) { this.wasOut = false; if (this.arms[1].mode === 'sprawl') this.setMove(-1, 'rest', {}, 0.1); if (this.arms[0].mode === 'fanDrop') this.setMove(1, 'hold', {}, 0.1); }
    if (dz.away) { tg.lean -= 0.07; tg.side -= 0.06 * dz.away; tg.hRoll -= 0.05 * dz.away; }
  }
  // a joint shared round the table shows on the ones who smoke it (stoned: +1 a drag, gone in about a minute and a half): sunk back in the chair, everything
  // slower, the lids half down, a smile that comes for no reason, and now and then a silent giggle nobody else knows the reason for
  highBody(dt, tg, live) {
    const k = clamp(this.stoned, 0, 1.6) / 1.6, T = this.T, c = live ? 0.3 : 1; this.stoned = Math.max(0, this.stoned - dt * 0.017);
    tg.lean -= 0.08 * k * c; tg.shrugL -= 0.014 * k; tg.shrugR -= 0.014 * k; tg.hPitch -= 0.05 * k * c; tg.hRoll += 0.09 * k * c * Math.sin(T * 0.33 + this.seat); tg.side += 0.03 * k * c * Math.sin(T * 0.21 + this.seat * 2);
    this.sleepy = Math.max(this.sleepy, 0.42 * k);
    if (!(this.gigAt > 0)) this.gigAt = T + 5 + 9 * this.rnd();
    if (T > this.gigAt && !live && !this.task) { const u = T - this.gigAt, e = u < 2.2 ? Math.sin(PI * u / 2.2) : 0; tg.shrugL += 0.03 * e * Math.max(0, Math.sin(u * 21)); tg.shrugR += 0.03 * e * Math.max(0, Math.sin(u * 21)); tg.bounce += 0.008 * e * Math.sin(u * 21); tg.hPitch += 0.12 * e; Object.assign(this.mood, { mouth: 'grin', until: T + 0.1, brow: -0.2, lift: 0.4, lid: 0.3, low: 0.6 * e, open: 0.4, asym: 0 }); if (u > 2.2) this.gigAt = T + 9 + 14 * this.rnd(); }
  }

  updateFace(dt, W, first) {
    const F = this.face, fs = this.fsp, T = this.T, sp = this.spec, B = this.B;
    // pupils: where the gaze point is, in the head's frame
    _m.copy(this.k.head).invert();
    // eyes never rest dead still on a thing: small quick jumps, each on his own clock; a blink goes with a big look elsewhere
    const sc = this.sacc; sc[2] -= dt; if (sc[2] <= 0) { sc[2] = 0.25 + 1.1 * this.rnd(); sc[0] = (this.rnd() - 0.5) * 0.13; sc[1] = (this.rnd() - 0.5) * 0.09; }
    const gk = this.gaze.kind + this.gaze.seat; if (gk !== this.gk) { this.gk = gk; if (this.rnd() < 0.45 && this.nextBlink > T + 0.05) this.nextBlink = T + 0.02; }
    const dE = this.dEye || 0;
    for (let i = 0; i < 2; i++) {
      const ex = (i ? -1 : 1) * 0.36 * B.headR3.x;
      const L = _v.copy(this.gazeAt).applyMatrix4(_m).sub(_v2.set(ex, B.headC.y + 0.02, B.headC.z + B.headR3.z));
      const yaw = Math.atan2(L.x, L.z), pit = Math.atan2(L.y, Math.hypot(L.x, L.z));
      const tx = clamp(yaw / 0.75 + sc[0] + dE * (0.16 * Math.sin(T * 0.8 + i * 1.9 + this.seat) + (i ? 0.14 : -0.14)), -1, 1), ty = clamp(pit / 0.65 + sc[1] + dE * 0.12 * Math.sin(T * 0.63 + i * 2.4), -1, 1); // (drunk: the two eyes do not quite agree)
      if (first) { fs.px[i].x = tx; fs.py[i].x = ty; }
      spring(fs.px[i], tx, 520, i ? 24 : 28, dt); spring(fs.py[i], ty, 520, i ? 24 : 28, dt); // loose on purpose: googly
      F.px[i] = clamp(fs.px[i].x, -1.1, 1.1); F.py[i] = clamp(fs.py[i].x, -1.1, 1.1);
    }
    // blinks (some double), own clock
    if (T > this.nextBlink) { this.blinkT = 0; this.nextBlink = T + (0.6 + this.rnd() * 2) / ((sp.blink || 0.25) * 3) * (this.stand > 0 ? 1.6 : 1); this.dblBlink = this.rnd() < 0.18; }
    this.blinkT += dt;
    const bt = this.blinkT, blink = bt < 0.13 ? Math.sin((bt / 0.13) * PI) : this.dblBlink && bt > 0.2 && bt < 0.33 ? Math.sin(((bt - 0.2) / 0.13) * PI) : 0;
    const m = this.mood, live = T < m.until;
    const lidBase = (this.stand > 0 ? 0.28 : 0.08) + (live ? m.lid : 0) + (this.sleepy || 0);
    spring(fs.lid, lidBase, 300, 30, dt); spring(fs.low, live ? m.low : 0, 300, 30, dt); spring(fs.sq, this.squeeze || 0, 260, 26, dt);
    { const lag = dE * (0.3 + 0.35 * Math.max(0, Math.sin(T * 0.47 + this.seat * 1.3))), odd = this.seat % 2; for (let i = 0; i < 2; i++) F.lid[i] = clamp(Math.max(fs.lid.x + (i === odd ? lag : 0), blink), 0, 1); } F.low[0] = F.low[1] = clamp(fs.low.x, 0, 1); F.squeeze = clamp(fs.sq.x, 0, 1);
    // brows
    const lift = live ? m.lift : 0, tilt = live ? m.brow : (this.stand < 0 ? 0.25 : 0), asym = live ? (m.asym || 0) : 0;
    for (let i = 0; i < 2; i++) {
      spring(fs.bl[i], lift + (i === 0 ? asym : 0), 240, 22, dt); spring(fs.bt[i], tilt, 240, 22, dt);
      F.brow[i].lift = fs.bl[i].x; F.brow[i].tilt = fs.bt[i].x;
    }
    // mouth
    const mouth = live && m.mouth ? m.mouth : this.drunk && this.drunk.lv >= 2.5 && !this.drunk.out ? 'grin' : this.restMouth();   // (the drunk-high round: Loose grins)
    F.mouth = mouth; F.mside = m.mside || 1;
    spring(fs.open, live ? (m.open ?? 0.5) : this.restOpen(T), 400, 26, dt); F.open = clamp(fs.open.x, 0, 1.3);
    spring(fs.pop, this.pop || 1, 300, 14, dt); F.pop = fs.pop.x;
  }
  restMouth() {
    const t = this.spec.temper;
    if (t === 'deadpan') return 'chew';
    if (this.stand > 0) return 'smirk';
    if (this.stand < 0) return 'frown';
    if (t === 'cocky' || t === 'ruthless') return 'smirk';
    if (t === 'loud' || t === 'drama') return 'smile';
    return 'line';
  }
  restOpen(T) { return this.spec.temper === 'deadpan' ? 0.5 + 0.5 * Math.sin(T * 7.5) : 0.4; }
}

const ease3 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// the reach parts for an effort (the same mapping as rig.reachEffort)
function planReachAdd(e, side, add) {
  const l = Math.min(e, 1), r = Math.max(0, e - 1) / 0.5;
  add.lean = 0.52 * l + 0.12 * r; add.twist = -side * 0.34 * l; add.rise = Math.min(1, r);
  return add;
}

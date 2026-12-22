// One person at the table, as pure math: what they look at, how they sit and breathe, what their
// arms and face do. It writes a pose and arm requests, and the rig (rig.js) solves the skeleton. No
// meshes here: people.js copies the result into the picture, and test/rig-check.mjs runs this very
// code to measure wrists, elbows and collisions. Everything rides on springs (gfx.spring: underdamped
// on purpose: a move overshoots a little and settles), each person on their own clocks.

import * as THREE from 'three';
import { spring, clamp, lerp, rng } from './gfx.js';
import {
  makeBuild, seatMatrix, viewAngle, newPose, newSkel, solveBody, collFrames, newArmState, newArmOut, solveArm, planReach,
  fanSlots, TABLE_Y, TABLE_R, armIndex,
} from './rig.js';
import { MOVES } from './moves.js';
import { ellDepth as ellDepthW } from './rig.js';
import { seatOf } from './seat-kinds.js'; // (the room round: what he sits on says whether the chair tips and whether a hand hangs over its back)

const V = THREE.Vector3, PI = Math.PI;
// while the free hand is at his face, chest, eyes or lips, the fan goes aside so it neither hides nor cuts the hand
const FAN_ASIDE = new Set(['face', 'cover', 'kiss', 'wipe', 'whoMe', 'watchingYou', 'coy', 'kissFlick', 'blowSmoke', 'fingerUp', 'chest', 'dab', 'hush', 'swig', 'birdUp', 'okSign', 'slitThroat', 'wagUp', 'throat']);
// hand at the mouth or cheek: the fan goes further down, or a short person's fan hides the gesture (the looks partner, 05:05: Doris's coy needs about +1.0)
const FAN_ASIDE_FACE = new Set(['coy', 'kissFlick', 'blowSmoke', 'kiss', 'hush', 'swig']);
const _v = new V(), _v2 = new V(), _v3 = new V(), _vq = new V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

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
const SIGN_ARMS = new Set(['birdUp', 'okSign', 'wagUp', 'slitThroat']);
export class Actor {
  constructor(spec, seat, n, seed = 1, you = -1, angle = null, scale = 1, seatKind = 'stadium') {
    this.sk = seatOf(seatKind); // (the room round) a seat that does not tip turns an act's rocking into a lean back; one with no back has no arm hung over it
    this.spec = spec; this.id = spec.id; this.seat = seat; this.n = n; this.you = you;
    this.B = makeBuild(spec, scale);
    this.angle = angle ?? viewAngle(seat, n, you);
    this.seatM = seatMatrix(seat, n, this.B.seatR, undefined, you, this.angle);
    this.seatInv = this.seatM.clone().invert();
    // which way your camera is from this body (its yaw), for the ones at the sides
    { const va = -you * 2 * PI / n, cx = Math.sin(va) * 1.25, cz = Math.cos(va) * 1.25, e = this.seatInv.elements, lx = cx * e[0] + cz * e[8] + e[12], lz = cx * e[2] + cz * e[10] + e[14];
      const ang = Math.atan2(lx, lz); this.camBias = you >= 0 && Math.abs(ang) > 0.9 ? clamp(ang * 0.35, -0.5, 0.5) : 0; this.sideSeat = you >= 0 && Math.abs(ang) > 0.9; }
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
  setCount(n) { if (n !== this.count) { this.count = n; fanSlots(n, this.slots); } }

  // an arm starts a move. antic: a small pull the other way first (0..1)
  setMove(side, mode, P = {}, antic = 0.4) {
    if (mode === 'chairback' && !this.sk.back) mode = 'knee'; // (a stool has no back: the hand rests on the knee)
    const A = this.arms[armIndex(side)];
    if (A.mode === mode && A.P === P) return;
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
    const look = this.lookOwn || 0, rm = this.arms[1].mode, lower = Math.min(1.2, (this.fanLower || 0) + (FAN_ASIDE_FACE.has(rm) ? 1.0 : FAN_ASIDE.has(rm) ? 0.6 : 0) + (this.p.lean > 0.35 ? (this.p.lean - 0.35) * 2.5 : 0));
    // the pivot: right above the table's edge in front of him, a little to his left (so the forearm
    // rises from the table edge to the fan, the elbow hanging behind the rim), higher and further out
    // for a big hand; it follows his lean part of the way
    const lean = Math.max(0, this.p.lean), clap = rm === 'clap' || rm === 'fanTwo' ? 1 : 0; // (clap / fanTwo: the fan comes in to the free hand)
    // (lower: the free hand is busy at the face, so the fan goes aside, out to his left)
    // (and it turns with his shoulders: twisted away, a fan left where his hips point had his own shoulder come round
    // over it, the arm shut and the wrist turned the cards into his chest)
    { const lx = 0.13 - 0.06 * big + 0.12 * lower - 0.12 * clap, lz = this.edge + 0.06 + Math.max(0, B.belly - 0.12) * 0.25 + 0.0 * big - 0.03 * look + 0.05 * lower + 0.2 * lean - 0.03 * clap;
      const tw = this.p.twist * 0.8, c = Math.cos(tw), sn = Math.sin(tw);
      this.at('body', lx * c + lz * sn, B.hipY + B.l1 + B.shY - 0.07 + 0.05 * look - 0.02 * lower + 0.07 * big - 0.1 * lean + 0.1 * clap, -lx * sn + lz * c, _v); }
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
    // --- idle clocks: breathing, weight shifts, fidgets
    if (T > this.nextShift) {
      this.nextShift = T + 2.5 + this.rnd() * 5;
      const s = this.shift; s.side = (this.rnd() - 0.5) * 0.09 * (sp.lean || 1); s.x = (this.rnd() - 0.5) * 0.03; s.twist = (this.rnd() - 0.5) * 0.14; s.lean = (this.rnd() - 0.4) * 0.08;
    }
    if (W && !this.task && !this.act && T > this.nextFidget) this.idleFidget(W);
    if (this.backTo && T > this.backTo) { this.backTo = 0; if (!this.task && !this.act) this.setMove(-1, 'rest', {}, 0.2); }
    this.chooseGaze(W);
    // --- the act (reaction) writes its adds
    for (const key of POSE_KEYS) add[key] = 0;
    this.handBig = 0; // (a hand sign makes the right hand bigger than life while it lasts: the act sets it every frame, people.js draws it)
    if (this.act) { const done = this.act.step(this, dt, W, add); if (done) this.act = null; }
    // --- body targets
    const breath = Math.sin(((T + this.breathO) / this.breathP) * 2 * PI);
    const st = this.stand, s = this.shift;
    tg.lean = s.lean + 0.06 * (st < 0 ? 1 : 0) * -st - 0.05 * Math.max(0, st) + (this.turnLean || 0) + this.gaze.lean;
    tg.side = s.side; tg.twist = s.twist; tg.x = s.x; tg.z = 0;
    tg.bounce = 0; tg.tilt = 0; tg.rise = 0;
    tg.shrugL = 0.01 * breath + (st < 0 ? 0.015 : 0); tg.shrugR = tg.shrugL;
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
    this.sleepy = 0; this.drunkRed = 0;
    const dz = this.drunk;
    if (dz) {
      const lv = dz.lv || 0, sm = (a, b) => clamp((lv - a) / (b - a), 0, 1), loose = sm(2.2, 3), drunk = sm(3.2, 4.2), gone = sm(4.4, 7), w = this.seat * 1.7;
      this.drunkRed = 0.9 * sm(1.2, 2.2);
      tg.side += (0.025 * loose + 0.04 * drunk + 0.05 * gone) * Math.sin(T * 0.45 + w);
      tg.hRoll += (0.06 * drunk + 0.1 * gone) * Math.sin(T * 0.7 + w) + 0.04 * loose * Math.sin(T * 0.4 + w);
      tg.hPitch += (0.05 * drunk) * Math.sin(T * 0.9 + w * 2) + 0.22 * gone; tg.lean += 0.1 * gone;
      this.sleepy = 0.25 * drunk + 0.35 * gone;
      const down = dz.out ? clamp(dz.k ?? 1, 0, 1) : 0;   // (face-down: k eases in)
      if (down > 0) { tg.lean += 0.75 * down; tg.hPitch += 0.6 * down; tg.hRoll += 0.25 * down; tg.hYaw *= 1 - down; this.sleepy = Math.max(this.sleepy, down); }
      if (dz.away) { tg.lean -= 0.07; tg.side -= 0.06 * dz.away; tg.hRoll -= 0.05 * dz.away; }
    }
    // add the act
    for (const key of POSE_KEYS) tg[key] += add[key];
    // --- arms: targets from their moves; a target out of reach makes the body lean (feed-forward)
    for (const A of this.arms) {
      const o = A.o;
      o.k = 1; o.raise = false; o.relax = A.side > 0 && A.mode === 'hold' ? 0.15 : 0.45; o.lean = 0; o.side = 0; o.twist = 0; o.lips = false;
      MOVES[A.mode](this, A.side, A.t, A.P, o);
      A.t += dt / paceFor(this.you, this.seat, PACE.moveClock);
      this.floor(o.grip, o.dir); // a hand over the table stays on or above it
      // an arm still up from a raised move is still raised until the hand is down past the shoulder
      const S = this.k.sh[armIndex(A.side)];
      if (o.raise) A.raised = true; else if (A.raised) { if (A.g[1].x < S.y - 0.06 && A.out.E.y < S.y) A.raised = false; else o.raise = true; }
      // the body helps the move (lean in to the hand at the chin, sit back for the arm over the chair)
      const w = A.side > 0 && A.mode === 'hold' ? 0 : 1;
      tg.lean += o.lean * w; tg.side += o.side * w; tg.twist += o.twist * w;
      // the hand goes round the body, never through it: a waypoint off the straight path if needed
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
        req.grip.y = fl; A.g[1].x = fl; if (A.g[1].v < 0) A.g[1].v *= -0.15; A.contact = true;
      }
      // a slap or a fist coming down on the table: heard as it lands (view/index.js tableHits). The arm's spring brakes just over the cloth, so
      // the landing is where a fast way down (over 0.5 m/s) has nearly stopped, the hand within 7 cm of the table
      if (A.mode === 'slap' || A.mode === 'pound') {
        const vy = A.g[1].v; A.down = Math.min(A.down || 0, vy);
        if (A.down < -0.5 && vy > -0.3) { if (req.grip.y < TABLE_Y + 0.07) this.tableHit = { k: Math.min(1, -A.down / 1.4), fist: A.mode === 'pound' }; A.down = 0; }
      } else A.down = 0;
      const r = 1 - Math.exp(-dt * 14 * (o.k || 1));
      A.dir.lerp(o.dir, first ? 1 : r).normalize(); A.palm.lerp(o.palm, first ? 1 : r).normalize(); A.pole.lerp(o.pole, first ? 1 : r).normalize();
      req.dir.copy(A.dir); req.palm.copy(A.palm); req.pole.copy(A.pole); req.raise = o.raise; req.relax = o.relax;
      solveArm(B, A.side, this.k, this.cf, req, A.st, A.out, dt || 1 / 60);
      if (A.nudge) { A.out.W.add(A.nudge); A.out.G.add(A.nudge); }   // (the looks round: the last cm to a clink, drinks.js lastBit)
      A.shape = A === this.arms[1] && this.gripShape ? this.gripShape : o.shape;   // (the grips round: a thing in his right hand takes its grip's pose: things.js)
    }
    // --- the fan rides the left hand: fan x = hand X, fan y = hand Z, fan z = -hand Y
    const L = this.arms[0].out;
    _v.copy(L.Y).negate();
    this.fan.makeBasis(L.X, L.Z, _v).setPosition(_v2.copy(L.G).addScaledVector(L.Z, 0.028));
    // --- the face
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
    for (let i = 1; i <= 8; i++) {
      _v2.lerpVectors(from, o.grip, i / 9);
      // (the grips round: o.lips, a move that brings a thing's mouth to his lips, is meant to end at his face: the head does not push it off)
      let d = Math.max(o.lips ? -1 : ellDepthW(k.head, B.headC, B.headR3, _v2, 0.075 + fanPad, cf.headI), ellDepthW(k.chest, B.chestC, B.chestR, _v2, 0.07, cf.chestI), ellDepthW(k.pelvis, B.bellyC, B.bellyR, _v2, 0.06, cf.pelvisI));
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

  idleFidget(W) {
    const sp = this.spec, r = this.rnd();
    this.nextFidget = this.T + 4 + this.rnd() * 7;
    const R = this.arms[1];
    if (!['rest', 'grip', 'chairback', 'knee', 'fanTwo', 'drum', 'forehead', 'dismiss', 'phone'].includes(R.mode)) return;
    let m = 'rest', P = {};
    const tm = sp.temper;
    if (this.count > 24) m = 'fanTwo';
    else if (this.stand > 0 && r < 0.45) m = 'chairback';
    else if (tm === 'cocky' && r < 0.4) m = 'chairback';
    else if (tm === 'neat' && r < 0.55) { m = 'fanTwo'; P = { sort: true }; } // Cica keeps her cards in order
    else if (tm === 'twitch' && r < 0.45) m = 'drum'; // Laki drums
    else if (tm === 'pedant' && r < 0.3) m = 'forehead'; // Profa pushes his glasses up
    else if (tm === 'drama' && r < 0.25) m = 'dismiss'; // Sef talks with his hands
    else if (tm === 'deadpan' && r < 0.2) m = 'phone'; // Seka checks her phone
    else if (r < 0.2) m = 'grip';
    else if (r < 0.42) { m = 'fanTwo'; P = { sort: true }; }
    else { m = 'rest'; P = { tap: this.rnd() < 0.3 }; }
    if (m === 'forehead' || m === 'dismiss' || m === 'phone') this.backTo = this.T + 1.6 + this.rnd(); // a short one, then back to rest
    this.setMove(-1, m, P, 0.25);
    if (m === 'fanTwo') this.look('own', -1, 1.6, 0.6);
  }

  updateFace(dt, W, first) {
    const F = this.face, fs = this.fsp, T = this.T, sp = this.spec, B = this.B;
    // pupils: where the gaze point is, in the head's frame
    _m.copy(this.k.head).invert();
    for (let i = 0; i < 2; i++) {
      const ex = (i ? -1 : 1) * 0.36 * B.headR3.x;
      const L = _v.copy(this.gazeAt).applyMatrix4(_m).sub(_v2.set(ex, B.headC.y + 0.02, B.headC.z + B.headR3.z));
      const yaw = Math.atan2(L.x, L.z), pit = Math.atan2(L.y, Math.hypot(L.x, L.z));
      const tx = clamp(yaw / 0.75, -1, 1), ty = clamp(pit / 0.65, -1, 1);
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
    F.lid[0] = F.lid[1] = clamp(Math.max(fs.lid.x, blink), 0, 1); F.low[0] = F.low[1] = clamp(fs.low.x, 0, 1); F.squeeze = clamp(fs.sq.x, 0, 1);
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

// the reach parts for an effort (the same mapping as rig.reachEffort)
function planReachAdd(e, side, add) {
  const l = Math.min(e, 1), r = Math.max(0, e - 1) / 0.5;
  add.lean = 0.52 * l + 0.12 * r; add.twist = -side * 0.34 * l; add.rise = Math.min(1, r);
  return add;
}

// The gimmicks as the OTHER screens see them (17 Dec; the owner: "funny things to click, do around the table"; "if its game is a bit
// more readable for others what each person is doing"). When somebody (a friend, or a bot) clicks a prop, the host sends the event
// `prop { by, g, target, v }` and every screen but the clicker's plays the clicker's character doing it with his right hand:
//   swig    the beer by his right hand to his mouth, three glugs, a burp, down with a clunk          (the Swig act, fun-acts.js)
//   seed    a seed from the bowl (or from his own heap when the bowl is out of reach), flicked at `target` (the Seed act)
//   spin    a chip flicked on the table in front of him: it stands up on its edge, rattles and buzzes flat   (GSpin, here)
//   toke    the joint (or the cigar: puff) from where it lies into his fingers, a drag at the lips (the ember glows), a held breath, a big
//           cloud (a thin plume and sometimes a ring, for the cigar), and back where it lay   (GToke, here; the smoke round, 19 Dec)
// and the table notices: the one a seed hits flinches and turns to look, a neighbour snickers, now and then somebody says something.
// This file: two arm moves (chipFlick, toke), the two acts, and performRemote(), which gimmicks.js calls from its event().

import * as THREE from 'three';
import { MOVES } from './moves.js';
import { TABLE_Y } from './rig.js';

const V = THREE.Vector3;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pulse = (t, t0, dur) => (t <= t0 || t >= t0 + dur ? 0 : Math.sin(((t - t0) / dur) * Math.PI) ** 2);
const sIdx = (s) => (s > 0 ? 0 : 1);
const _t = new V(), _u = new V(), _w = new V(), _p = new V(), _p2 = new V(), _p3 = new V(), _q = new V(), _up = new V(0, 1, 0);
const _x = new V(), _x0 = new V(), _x1 = new V(), _x2 = new V(), _z = new V(), _z0 = new V(), _z1 = new V(), _z2 = new V(), _y = new V(), _zz = new V(), _xx = new V();
// the rig's mulberry, small: the same event gives the same dice on every screen
const dice = (seed) => { let s = (seed | 0) + 0x6d2b79f5; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------------------------------------- the smoke (the smoke round, 19 Dec)
// The numbers of somebody else's drag, on the act's own clock (the people move at pace.js's speed: every second here is 1.3 real ones).
//   pick   the pinch closes on the prop where it lies and it leaves the table      lips   it is at his lips
//   d0..d1 the drag: the ember brightens, the chest lifts, (the joint: the eyes half shut)
//   d1..out0 the held breath   out0..out1 the smoke goes out (a big cloud for the joint, a lazy puff for the cigar)
//   put    it is back where it lay, the hand lets go (the prop goes home in the same frame)
//   joint: a cough now and then after the blow (cough, coughLen) and a lazy grin; cigar: a ring now and then (ring)
export const SMOKE = {
  toke: { dur: 4.9, pick: 0.5, lips: 1.15, lighter: 1.2, d0: 1.3, d1: 2.25, out0: 2.75, out1: 3.95, put: 3.5, cough: 4.0, coughLen: 0.62 },
  puff: { dur: 4.1, pick: 0.5, lips: 1.1, lighter: 1.15, d0: 1.2, d1: 1.95, out0: 2.2, out1: 3.5, put: 3.3, ring: 3.0 },
};
// where the thumb and the index pads meet, in the hand's own frame (the wrist at the origin; youarm.js POSES.smoke and POSES.cigar, measured on the pose)
export const SMK_HAND = { toke: [0.028, -0.054, 0.092], puff: [0.034, -0.061, 0.094] };
// the stick lies across the index and middle pads (the hand's X) with the thumb on it; it can turn in the pinch about the palm's normal, so it is held turned by this much from X toward
// the wrist (negative: -Z): the lit end then points out and level from the lips, not up at the eye (radians)
export const SMK_TURN = -0.7;
// the grip (the knuckle point the arm is aimed at) that puts the pinch at `pt` for a hand whose fingers point Zd and whose thumb side points Xd (made square to Zd);
// writes the hand's direction and palm too
function pinchPose(A, kind, pt, Zd, Xd, o) {
  const hs = A.B.handScale || 1, k = SMK_HAND[kind];
  _z.copy(Zd).normalize(); _x.copy(Xd).addScaledVector(_z, -Xd.dot(_z)).normalize(); _y.crossVectors(_z, _x);     // Y = Z x X: the back of the hand
  o.grip.copy(pt).addScaledVector(_x, -k[0] * hs).addScaledVector(_y, -k[1] * hs).addScaledVector(_z, -(k[2] - A.B.grip) * hs);
  o.dir.copy(_z); o.palm.copy(_y).negate();
}

// ---------------------------------------------------------------------------------------------- the arm moves
// A move writes where the grip goes, which way the hand points, where the palm faces and where the elbow sticks out (world space), like moves.js.
const home = (A, s, o) => { A.dv('seat', s * 0.7, -0.6, -0.2, o.pole); };
export const GIM_MOVES = {
  // the hand to a chip on the table at P.at (0..0.35: it comes down in a pinch), a quick flick away from him (0.38..0.55, the chip is let go at 0.5), back up and open
  chipFlick(A, s, t, P, o) {
    const S = A.k.sh[sIdx(s)], at = P.at || A.at('seat', s * 0.15, TABLE_Y, A.edge + 0.2, _t);
    // big on purpose (it has to read from across the table): the hand drops onto the chip from high up (0..0.3), cocks back (0.3..0.42), snaps forward (0.42..0.55),
    // follows through and rises (0.55..1.0); the chip is let go at 0.5
    const dn = ease(t / 0.3), cock = ease((t - 0.3) / 0.12) * (1 - ease((t - 0.42) / 0.06)), snap = ease((t - 0.42) / 0.1), up = ease((t - 0.62) / 0.4);
    _u.copy(at).sub(S); _u.y = 0; _u.normalize();                         // away from the shoulder, level
    o.grip.copy(at); o.grip.y += 0.012 + 0.13 * (1 - dn) + 0.05 * cock + 0.11 * up - 0.02 * snap * (1 - up); o.grip.addScaledVector(_u, -0.05 * (1 - dn) - 0.07 * cock + 0.13 * snap * (1 - 0.5 * up));
    o.dir.copy(at).sub(S); o.dir.y = -0.5 + 0.2 * cock + 0.35 * up; o.dir.normalize();
    A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize(); home(A, s, o);
    o.shape = t < 0.52 ? 'pinch' : 'open'; o.raise = up > 0.2; o.k = t > 0.38 && t < 0.62 ? 7 : 2.6;
  },
  // a joint or a cigar, as he smokes it (the smoke round, 19 Dec): the hand goes down to where it lies (P.rest: the pinch's spot and the lit end's way, world), pinches it near the
  // end (P.pick), lifts it to the lips, holds it there through the drag, takes it down in front of the chest through the held breath and the blow, and puts it back where it lay
  // (P.put). All the times are in SMOKE below (the act's own clock). The grip is worked out from where the pinch has to be: the hand's frame (fingers Z, thumb side X) is
  // chosen first, the grip is then the pinch's spot minus the pinch's offset in that frame (SMK_HAND, the measured spots of the 'smoke' and 'cigar' hand poses).
  toke(A, s, t, P, o) {
    const T = P.T || SMOKE.toke, K = P.kind || 'toke', B = A.B, S = A.k.sh[sIdx(s)];
    const R = P.rest || (P.rest = { pinch: A.at('seat', s * 0.2, TABLE_Y + 0.011, A.edge + 0.25, new V()), axis: new V(-s, 0, 0.2).normalize() });   // (no prop given, as in the rig check: one lying in front of him)
    // a pinch's spot at rest, hovering `h` above it
    const hov = (h, out) => out.copy(R.pinch).setY(R.pinch.y + h);
    // 1. the hand over the prop: fingers away from the shoulder and down, the thumb side along the prop (the lit end's side of it)
    _u.copy(R.pinch).sub(S); _u.y = 0; _u.normalize();
    const Zt = _w.copy(_u); Zt.y = -0.62; Zt.normalize(); const Z0 = _z0.copy(Zt);
    const X0 = _x0.copy(R.axis); X0.y = 0; X0.addScaledVector(Z0, -X0.dot(Z0)); if (X0.lengthSq() < 1e-4) X0.copy(_u).cross(_up); X0.normalize();
    if (X0.dot(R.axis) < 0) X0.negate();
    // 2. the hand at the lips (in the head's frame; +x his left): the fingers up and across, the back of the hand toward the room, the thumb side out to his right and forward
    const mY = B.headC.y - B.headR3.y * 0.4, mZ = B.headC.z + B.headR3.z;
    A.dv('head', -s * 0.35, 0.9, 0.08, _z1); A.dv('head', s * 0.85, 0.3, 0.45, _x1); // (the stick's lit end along the head frame's z1 and its side x1: out and level, not at the eye)
    // 3. low, in front of the chest, while he holds his breath and blows
    A.dv('head', -s * 0.3, 0.75, 0.55, _z2); A.dv('head', s * 0.8, 0.15, 0.55, _x2);
    const u1 = ease((t - T.pick) / (T.lips - T.pick)), dn = ease((t - T.d1) / 0.55), back = ease((t - (T.put - 0.7)) / 0.6), rel = ease((t - T.put) / 0.35);
    // where the pinch goes
    const lips = A.at('head', -s * 0.03 + s * 0.012 * Math.sin(t * 5.5) * (t > T.lips ? 1 : 0), mY - 0.004, mZ + 0.02 - 0.012 * ease((t - T.d0) / 0.2) * (1 - ease((t - T.d1 + 0.1) / 0.25)), _p);
    const low = A.at('head', s * -0.07, mY - 0.17, mZ + 0.17, _p2);
    let pt = _p3;
    if (t < T.pick) { hov(0.14 * (1 - ease(t / (T.pick - 0.05))) + 0.006, pt); }
    else if (t < T.d1) { hov(0.0, _q).setY(_q.y + 0.07 * Math.sin(Math.PI * u1)); pt.lerpVectors(_q, lips, u1); }
    else { pt.lerpVectors(lips, low, dn); if (back > 0) { hov(0.05 * (1 - ease((t - (T.put - 0.3)) / 0.3)), _q); pt.lerp(_q, back); } }
    // the hand's frame: table -> lips on the lift, lips -> low on the way down, low -> table on the way back
    const Z = _zz.copy(Z0), X = _xx.copy(X0);
    if (t >= T.pick) { Z.lerp(_z1, u1); X.lerp(_x1, u1); }
    if (t > T.d1) { Z.lerp(_z2, dn); X.lerp(_x2, dn); }
    if (back > 0) { Z.lerp(Z0, back); X.lerp(X0, back); }
    if (rel > 0) { Z.y += rel * 0.8; }
    pinchPose(A, K, pt, Z, X, o);
    if (rel > 0) o.grip.y += 0.1 * rel;
    home(A, s, o);
    o.shape = t < T.pick - 0.12 || t >= T.put ? 'open' : K === 'puff' ? 'cigar' : 'smoke'; o.raise = u1 > 0.5 && back < 0.5; o.k = 2.2;
  },
};
for (const k of Object.keys(GIM_MOVES)) if (!MOVES[k]) MOVES[k] = GIM_MOVES[k];

// ---------------------------------------------------------------------------------------------- the acts
export function gimmickActs(K) {
  const { Act, env, ease: easeK, clamp, TAU, laugh } = K;
  void easeK; void TAU;

  // a chip flicked on the table: eyes on it, the head dipped, the hand's flick, then a grin as it rattles
  class GSpin extends Act {
    constructor(a, o) { super(a, o, o.dur || 2.2); this.tag = 'gspin'; this.peak = null; this.chip = o.chip || null; this.obj = o.obj || null; this.gm = o.gm || null; this.kind = o.kind ?? 0; this.onFlick = o.onFlick || null; }
    run(t, add) {
      const a = this.a, e = env(t, 0.2, this.main, 0.4), rattle = clamp((t - 0.55) / 1.6, 0, 1) * (1 - clamp((t - 2.1) / 0.3, 0, 1));
      if (this.chip) a.look('point', -1, 0.3, 0.2, this.chip);
      this.aim(add, -1, { k: 0.55 * e, kb: 0, open: 0.4, pitch: 0.22 * e });
      add.lean += 0.05 * e + 0.02 * rattle;
      if (t < 1.4) this.arm(-1, 'chipFlick', 'cf', { at: this.chip });
      if (this.chip && this.gm && t >= 0.5 && this.once('go')) { if (this.onFlick) this.onFlick(this); else this.gm.startRemoteSpin(this, this.chip, this.kind); }
      this.face(t < 0.5 ? 'smirk' : 'grin', { lift: 0.4, lid: 0.2, open: 0.3 });
    }
  }
  // somebody else's toke (the joint) or puff (the cigar), the smoke round (19 Dec: "improve animation of smoking what others see", "it barely reads as you smoked"):
  // his hand picks it up where it lies (gimmicks.js carries the prop itself in his fingers), the lips, the drag (the ember flares, the chest lifts, the joint's eyes half
  // shut), the held breath, then the smoke goes out in a plume (gm.exhale: a big cloud for the joint, a lazy one and now and then a ring for the cigar), the prop goes back
  // where it lay; the joint: a cough now and then and a lazy grin. 17 Dec 20:14: the joint is the one that gets you high, the cigar is just smoke. The times are SMOKE's.
  class GToke extends Act {
    constructor(a, o) {
      const kind = o.kind === 'puff' ? 'puff' : 'toke', T = SMOKE[kind];
      super(a, o, o.dur || T.dur + (o.cough ? T.coughLen : 0));
      this.tag = 'gtoke'; this.peak = null; this.gm = o.gm || null; this.kind = kind; this.T = T; this.cough = !!o.cough && kind === 'toke'; this.ring = !!o.ring && kind === 'puff';
      this.rest = o.rest || null; this.onBeat = o.onBeat || null; this.lt = 0; this.sm = 0;
    }
    beat(name) { if (this.once(name)) { if (this.gm) this.gm.smokeBeat(this, name); if (this.onBeat) this.onBeat(name); } }
    run(t, add) {
      const a = this.a, T = this.T, J = this.kind === 'toke', e = env(t, 0.25, this.main, 0.5);
      const drag = clamp((t - T.d0) / 0.25, 0, 1) * (1 - clamp((t - T.d1) / 0.2, 0, 1)),              // the drag (chest up, ember up)
        held = clamp((t - T.d1) / 0.2, 0, 1) * (1 - clamp((t - T.out0) / 0.15, 0, 1)),                // the held breath
        out = clamp((t - T.out0) / 0.25, 0, 1) * (1 - clamp((t - T.out1) / 0.4, 0, 1)),               // the blow
        high = J ? ease((t - T.d0) / 0.9) * (1 - ease((t - (this.dur - 0.55)) / 0.5)) : 0;           // the joint's eyes half shut, from the drag to the end
      const cT = T.cough, cough = this.cough ? pulse(t, cT, 0.13) + pulse(t, cT + 0.154, 0.13) * 0.8 + pulse(t, cT + 0.292, 0.13) * 0.65 : 0;
      const coughing = this.cough && t >= cT - 0.05 && t < cT + T.coughLen;
      // the head: down at the prop, level at the lips, up for the blow, the joint's lazy tilt at the end
      const pitch = 0.2 * (1 - ease((t - T.pick) / 0.5)) - 0.12 * (drag + held) - 0.42 * out + 0.25 * cough;
      this.aim(add, -1, { k: 0.45 * e, kb: 0, open: 0.3, pitch });
      add.lean += -0.065 * (drag + 0.8 * held) + 0.025 * out + 0.07 * cough; add.bounce += 0.011 * (drag + held) + 0.012 * cough; add.shrugL += 0.03 * (drag + held) + 0.025 * cough; add.shrugR += 0.03 * (drag + held) + 0.025 * cough;
      if (J && !coughing && t > T.out1) add.hRoll += 0.12 * high * ease((t - T.out1) / 0.5);
      // the eyes: on the prop, then drifting up and away (a joint: half shut and far away)
      if (t < T.pick + 0.2 && this.rest) a.look('point', -1, 0.35, 0.3, this.rest.pinch); else if (t < T.out0) a.look('pile', -1, 0.5, 0.2); else a.look('own', -1, 0.5, 0.2);
      a.squeeze = J ? Math.max(held * 0.5, coughing ? 1 : 0, out > 0.5 && J ? 0.25 : 0) : 0;
      if (this.rest && t < T.put + 0.5) this.arm(-1, 'toke', 'tk', { T, kind: this.kind, rest: this.rest });
      if (t >= T.lighter) this.beat('lighter');
      if (t >= T.d0) this.beat('inhale');
      if (t >= T.out0) this.beat('out');
      if (this.gm && t >= T.out0 && t < T.out1) this.gm.exhale(a, this.kind, (t - T.out0) / (T.out1 - T.out0), Math.max(0, t - this.lt));
      if (this.ring && t >= T.ring) this.beat('ring');
      if (this.cough && t >= cT) this.beat('cough');
      if (t >= T.out1 - 0.3) this.beat('say');
      this.lt = t;
      // the face: the eyes' lids are the joint's tell; the mouth goes with the phase
      const lid = 0.12 + (J ? 0.5 : 0.08) * Math.max(high, drag * 0.5);
      if (t < T.lips) this.face('smirk', { lift: 0.25, lid: 0.12, open: 0.3 });
      else if (t < T.d1) this.face('kiss', { lift: 0.2, lid, open: 0.3 });
      else if (t < T.out0) this.face(J ? 'tight' : 'pressed', { lift: J ? 0.4 : 0.2, lid: lid + 0.1 * held, open: 0.2 });
      else if (t < T.out1) this.face('o', { lift: 0.25, lid, open: 0.35 + 0.3 * out });
      else if (coughing) this.face('open', { lift: 0.5, lid: 0.3, open: 0.5 + 0.5 * cough, brow: -0.2 });
      else this.face(J ? 'grin' : 'smirk', { lift: J ? 0.35 : 0.25, lid, open: 0.3 });
    }
  }
  // a phone held up: the buzz, a look at the screen, brows up, then a laugh at what it says (the phone in his hand is gimmicks.js's: phones.js).
  // o.at: where it lies: his hand goes down to it first (o.take s), and puts it back there at the end (the phones round, 19 Dec)
  class GPhone extends Act {
    constructor(a, o) { super(a, o, o.dur || 2.6); this.tag = 'gphone'; this.peak = null; this.gm = o.gm || null; this.at = o.at || null; this.take = this.at ? (o.take ?? 0.4) : 0; }
    run(t0, add) {
      const a = this.a, k = this.take, t = t0 - k, e = env(t0, 0.3, this.main, 0.45), rd = clamp((t - 0.7) / 0.3, 0, 1);
      this.aim(add, -1, { k: 0.5 * e, kb: 0, open: 0.35, pitch: 0.3 * e });
      add.lean += 0.04 * e - 0.03 * rd;
      const hold = this.dur - k - 0.45; // (the phone stays up until here: 2.15 s of the old 2.6, now his 2.5 s of holding, 01:02)
      if (this.at && (t < 0 || t >= hold)) { this.arm(-1, 'phoneTake', 'pt', { at: this.at }); a.look('point', -1, 0.25, 0.1, this.at); } // (to the phone where it lies, and back down onto it)
      else { a.look('own', -1, 0.3, 0.2); if (t < hold) this.arm(-1, 'phone', 'ph'); }
      if (t > hold - 0.95) laugh(this, t - (hold - 0.95), 0.55 * clamp((t - (hold - 0.95)) / 0.3, 0, 1) * (1 - clamp((t - hold - 0.05) / 0.4, 0, 1)), add);
      else this.face(rd > 0.2 ? 'o' : 'smirk', { open: 0.4, lift: 0.7 * rd, lid: 0.1 });
    }
  }
  return { NEW: {}, SPECIAL: { GSpin, GToke, GPhone } };
}

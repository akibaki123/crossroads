// SOMEBODY ELSE WITH A JOINT, AND ROLLING ONE (the joint round, 22 Dec; "Everyone sees all of it"). Two acts and their arm moves, registered with fun-acts.js's.
//   JointHold  a joint in his right hand: `low` in front of his chest, `up` at his lips (a drag: the chest lifts, the eyes half shut), `out` the smoke goes out of him
//              in a cloud, then low again, `offer` held out to somebody. joint.js calls go(state, to); the joint itself is drawn from the hand (things.js place)
//   RollHold   both hands on the work in front of him, as far as the table says he is (roll.js set(step, u, on, work)); the paper in them is roll.js's
import * as THREE from 'three';
import { TABLE_Y } from './rig.js';
import { MOVES } from './moves.js';
import { handForAxis, pointOf } from './grips.js';
import { lipsOf } from './lips.js';

const V = THREE.Vector3, F = () => ({ X: new V(), Y: new V(), Z: new V(), W: new V() });
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const F1 = F(), F2 = F(), F3 = F(), F4 = F(), _p = new V(), _x = new V(), _z = new V(), _w = new V();
// lighting his own (a bot, a friend; the other hand has the cards): the joint to his lips, it stays there while the same hand goes down for the lighter and
// strikes it under the end, and comes back to it once it burns. u: s since he began, u1: s since it burns (null before)
export const STRIKE = { LIPS: 0.42, UP: 0.5, FLAME: 0.95, AWAY: 0.08, BACK: 0.36, DIP: 0.16 };
export const strikeOf = (S, now) => { if (!S) return null; const u = now - S.t0, u1 = S.t1 == null ? null : now - S.t1, back = u1 == null ? 0 : ease((u1 - STRIKE.AWAY) / STRIKE.BACK), k = ease((u - STRIKE.LIPS) / STRIKE.UP) * (1 - back); return { k, lips: u > STRIKE.LIPS && back < 1, lighter: k > 0.5, flame: u > STRIKE.FLAME && (u1 == null || u1 < STRIKE.AWAY + 0.05) }; };
// the joint between his lips, held by nobody: { pos, quat, tip } (len: its length now)
export function lipsPose(A, out) { const L = lipsOf(A.B); A.at('head', 0.014, L.y, L.z - 0.004, out.pos); A.dv('head', -0.4, -0.1, 1, _x); out.quat.setFromUnitVectors(UP, _x.normalize()); return out; }
const UP = new V(0, 1, 0), LP = { pos: new V(), quat: new THREE.Quaternion() };
export const JOINT_MOVES = {
  // P.up 0..1 at the lips, P.off 0..1 held out toward P.at (a head); else low in front of the chest
  jointHand(A, s, t, P, o) {
    const B = A.B, hs = B.handScale || 1, gp = pointOf('joint', 'grip'), mp = pointOf('joint', 'mouth'), L = lipsOf(B), mY = L.y, mZ = L.z, up = ease(P.up || 0), off = ease(P.off || 0);
    A.at('head', s * 0.17, mY - 0.2, mZ + 0.17, _p); _p.y = Math.max(_p.y, TABLE_Y + 0.13); A.dv('seat', s * 0.25, 0.4, 1, _x); A.dv('seat', -s * 0.35, 0.85, -0.1, _z);   /* (round 3: the lit end away from him: across his front it lay in his chest) */ handForAxis('joint', _x, _z, _p, gp, hs, F1);
    const fr = { W: _w.copy(F1.W), Y: F1.Y, Z: F1.Z };
    if (up > 0) { A.at('head', -s * 0.014 + s * 0.006 * Math.sin(t * 5.5), mY, mZ - 0.004, _p); A.dv('head', s * 0.4, -0.1, 1, _x); A.dv('head', -s * 0.2, 1, -0.3, _z); handForAxis('joint', _x, _z, _p, mp, hs, F2); fr.W.lerp(F2.W, up); fr.Y.lerp(F2.Y, up); fr.Z.lerp(F2.Z, up); fr.W.addScaledVector(A.dv('head', 0, 0, 1, _z), 0.28 * up * (1 - up)); }   // (it comes to his lips from in front, not up through his chin)
    if (off > 0 && P.at) { const S = A.k.sh[s > 0 ? 0 : 1]; _z.copy(P.at).sub(S); _z.y = 0; _z.normalize(); _p.copy(S).addScaledVector(_z, B.reach * 0.86); _p.y = Math.max(TABLE_Y + 0.2, S.y - 0.12) + 0.01 * Math.sin(t * 3); _x.set(_z.z * -s, 0.55, _z.x * s).addScaledVector(_z, 0.3).normalize(); handForAxis('joint', _x, _z, _p, gp, hs, F3); fr.W.lerp(F3.W, off); fr.Y.lerp(F3.Y, off); fr.Z.lerp(F3.Z, off); }
    const K = P.strike; let lit = false;
    if (K && K.k > 0) { lipsPose(A, LP); _p.set(0, K.len, 0).applyQuaternion(LP.quat).add(LP.pos); _p.y -= 0.012 + STRIKE.DIP * Math.sin(Math.PI * K.k); A.dv('seat', -s * 0.12, 1, 0.1, _x); A.dv('seat', -s * 0.85, 0.2, -0.2, _z); handForAxis('lighter', _x, _z, _p, K.at, hs, F4); fr.W.lerp(F4.W, K.k); fr.Y.lerp(F4.Y, K.k); fr.Z.lerp(F4.Z, K.k); lit = K.k > 0.5; }
    fr.Z.normalize(); fr.Y.addScaledVector(fr.Z, -fr.Y.dot(fr.Z)).normalize();
    o.grip.copy(fr.W).addScaledVector(fr.Z, B.grip); o.dir.copy(fr.Z); o.palm.copy(fr.Y).negate(); A.dv('seat', s * 0.7, -0.6, -0.2, o.pole); A.keepOff(o.grip);
    o.shape = lit ? 'g:lighter' : 'g:joint'; o.raise = up > 0.5; o.lips = up > 0.4; o.relax = 0; o.k = 2.2;
  },
  // one hand of the two at the work: P.step, P.on, P.ph (how far round), P.rub
  rollHand(A, s, t, P, o) {
    const e = A.edge, st = P.step, on = P.on ? 1 : 0, ph = P.ph || 0, y = TABLE_Y + 0.17 + 0.05 * (P.lk || 0), z = e + 0.2 - 0.05 * (P.lk || 0); let dx = 0.075, dy = 0, dz = 0, sh = 'roll1', px = 0, py = -0.2, pz = -1, fx = -s * 0.8, fy = 0.35, fz = 0.45;
    if (st === 'grind') { if (s > 0) { dx = 0.03; dy = -0.02; px = -0.3; py = 0.6; pz = -0.6; fy = 0.1; fz = 0.7; sh = 'g:grindBody'; } else { dx = -0.02 + 0.02 * Math.cos(ph) * on; dy = 0.09; dz = 0.02 * Math.sin(ph) * on; px = 0; py = -1; pz = 0; fy = -0.1; fz = 0.6; sh = 'g:grindLid'; } }
    else if (st === 'paper' || st === 'filter') { if (s < 0) { dx = 0.1 + 0.05 * Math.sin(t * 3) * on; dy = 0.02; sh = 'pinch'; } }
    else if (st === 'fill') { if (s < 0) { dx = 0.02 + 0.045 * Math.sin(t * 2.2) * on; dy = 0.13; px = 0.2; py = -0.7; pz = -0.3; sh = 'g:grindBody'; } }
    else if (st === 'roll') { dy = 0.012 * Math.sin(t * 9) * on; sh = 'g:rollThin'; dx = 0.065; }
    else if (st === 'lick') { dx = 0.06; dy = 0.02 * on; sh = 'g:rollThin'; if (on) { A.at('head', s * -0.0 + s * dx + 0.03 * Math.sin(t * 2.6), lipsOf(A.B).y - 0.012, lipsOf(A.B).z + 0.05, o.grip); } }
    else if (st === 'twist') { sh = s < 0 ? 'pinch' : 'g:rollThin'; if (s < 0) { dy = 0.012 * Math.sin(ph) * on; dz = 0.012 * Math.cos(ph) * on; } }
    if (!(st === 'lick' && on)) A.at('seat', s * dx, y + dy, z + dz, o.grip);
    A.keepOff(o.grip); A.dv('seat', fx, fy, fz, o.dir); A.dv('seat', px, py, pz, o.palm); A.dv('seat', s * 0.85, -0.55, -0.2, o.pole); o.shape = sh; o.k = 2.2; o.relax = 0;
  },
};
for (const k of Object.keys(JOINT_MOVES)) if (!MOVES[k]) MOVES[k] = JOINT_MOVES[k];

// who points at him now, or -1
const pointerAt = (gm, seat) => { const S = gm && gm.v.snap && gm.v.snap.seats; if (!S) return -1; for (const q of S) if (q && q.seat !== seat && q.pointing === seat) return q.seat; return -1; };
export function jointActs(K) {
  const { Act, clamp } = K;
  class JointHold extends Act {
    constructor(a, o) { super(a, o, 1e6); this.tag = 'joint'; this.peak = null; this.gm = o.gm || null; this.st = 'low'; this.up = 0; this.off = 0; this.to = -1; this.t1 = 0; this.stopAt = -1; this.lt = 0; }
    go(st, to = -1) { if (st === this.st && to === this.to) return; if (this.st === 'out' && st === 'low') return; this.st = st; this.to = to; this.t1 = this.t; if (st === 'out') this.cough = this.rnd() < 0.35; }
    stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + 0.05; } }
    run(t, add) {
      const a = this.a, dt = clamp(t - this.lt, 0, 0.1), st = this.st, u = t - this.t1; this.lt = t;
      this.up += ((st === 'up' ? 1 : 0) - this.up) * Math.min(1, dt * 7); this.off += ((st === 'offer' ? 1 : 0) - this.off) * Math.min(1, dt * 6);
      const drag = st === 'up' ? ease((u - 0.35) / 0.4) : 0, blow = st === 'out' && u > 0.35 ? clamp((u - 0.35) / 0.2, 0, 1) * (1 - clamp((u - 1.4) / 0.4, 0, 1)) : 0, cg = this.cough && st === 'out' && u > 2.0 && u < 2.7 ? Math.abs(Math.sin((u - 2.0) * 14)) : 0;
      if (st === 'out' && u > 0.35 && u < 1.6 && this.gm) this.gm.exhale(a, 'toke', (u - 0.35) / 1.25, dt);
      if (cg > 0 && this.once('cough' + Math.floor(this.t1))) this.gm.smokeBeat(this, 'cough');
      if (st === 'out' && u > 3.2) { this.st = 'low'; this.t1 = t; }
      const pt = pointerAt(this.gm, a.seat);   // (a finger at him: he looks at whoever it is, the joint still at his lips)
      if (pt >= 0) { const to = this.gm.v.you === pt ? -2 : pt; this.eyes(to); this.aim(add, pt, { k: 0.9, kb: 0.5, open: 1.05, pitch: -0.1 * drag }); }
      else if (st === 'offer') { this.eyes(this.to); this.aim(add, this.to, { k: 0.6, kb: 0.4, open: 0.5, body: 0.5 }); add.lean += 0.12 * this.off; }
      else { a.look(st === 'low' ? 'pile' : 'own', -1, 0.4, 0.2); this.aim(add, -1, { k: 0.35, kb: 0, open: 0.3, pitch: -0.1 * drag - 0.4 * blow + 0.25 * cg }); }
      add.lean += -0.06 * drag + 0.03 * blow + 0.07 * cg; add.shrugL += 0.03 * drag; add.shrugR += 0.03 * drag; add.bounce += 0.01 * drag; a.squeeze = cg > 0 ? 1 : 0.35 * drag;
      this.arm(-1, 'jointHand', 'jh', { up: this.up, off: this.off, strike: this.strike, at: this.to >= 0 ? this.at(this.to) : null });
      if (this.up > 0.5) this.face('kiss', { lift: 0.2, lid: 0.35, open: 0.25 }); else if (blow > 0) this.face('o', { lift: 0.25, lid: 0.45, open: 0.35 + 0.3 * blow }); else if (cg > 0) this.face('open', { lift: 0.5, lid: 0.3, open: 0.4 + 0.5 * cg }); else this.face(st === 'offer' ? 'grin' : 'smirk', { lift: 0.3, lid: st === 'out' ? 0.5 : 0.3, open: 0.25 });
    }
  }
  class RollHold extends Act {
    constructor(a, o) { super(a, o, 1e6); this.tag = 'rolling'; this.gm = o.roll ? o.roll.gm : null; this.peak = null; this.s = 'grind'; this.u = 0; this.on = false; this.ph = 0; this.lt = 0; this.lk = 0; this.stopAt = -1; }
    set(s, u, on, w) { this.s = s; this.u = u; this.on = on; this.w = w; }
    stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + 0.05; } }
    run(t, add) {
      const a = this.a, dt = clamp(t - this.lt, 0, 0.1), on = this.on, still = this.still = on ? 0 : (this.still || 0) + dt, nap = a.spec.id === 'deda' && !a.human && this.s === 'roll' ? ease((still - 1.2) / 1.5) : 0, lick = this.s === 'lick' && on; this.lt = t; if (on) this.ph += dt * (this.s === 'grind' ? 6.5 : 8);
      this.lk += ((lick ? 1 : 0) - this.lk) * Math.min(1, dt * 6);
      const pt = pointerAt(this.gm, a.seat); if (pt >= 0) { this.eyes(this.gm.v.you === pt ? -2 : pt); this.aim(add, pt, { k: 0.9, kb: 0.4, open: 1.05 }); } else { a.look('own', -1, 0.4, 0.1); this.aim(add, -1, { k: 0.4, kb: 0, open: 0.3, pitch: 0.42 - 0.2 * this.lk }); } add.lean += 0.08;
      if (nap > 0) { add.hPitch += (0.5 + 0.06 * Math.sin(t * 1.7)) * nap; add.lean += 0.1 * nap; add.bounce += 0.006 * Math.sin(t * 1.7) * nap; }   // (Gramps nods off over it)
      const P = { step: this.s, on, ph: this.ph, lk: this.lk }; this.arm(1, 'rollHand', 'rl', P, 0.15); this.arm(-1, 'rollHand', 'rr', P, 0.15);
      if (nap > 0.5) { a.squeeze = 1; a.nextBlink = Math.max(a.nextBlink, a.T + 0.3); this.face('o', { open: 0.25 + 0.2 * Math.sin(t * 1.7), lift: 0.2, lid: 1 }); return; }
      if (lick) this.face('o', { open: 0.3, lift: 0.2, lid: 0.35 }); else this.face(on ? 'tight' : 'line', { lift: -0.1, lid: 0.25, open: 0.2, side: Math.sin(t * 0.7) > 0 ? 1 : -1, asym: 0.4 });
    }
  }
  return { jointHold: { sizes: [1], make: (a, o) => new JointHold(a, o) }, rollHold: { sizes: [1], make: (a, o) => new RollHold(a, o) } };
}

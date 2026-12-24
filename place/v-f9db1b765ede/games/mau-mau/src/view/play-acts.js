// THE ACTS OF THE PLAY ROUND (22 Dec): what somebody else's body does with the things on the table, beside fun-acts.js's. Same rules: pure math, an arm move
// (MOVES) for where the hand is, an Act for the body and the face. Registered into PROP_ACTS when this file loads (play.js starts them).
//   dangle, KeysHold   the keys hung on his first finger, whirling: the hand out in front of the chest, the finger out toward the table, so every seat sees the
//                      ring go round it
//   tipUp, TipHold     a spinner on his fingertip: the finger straight up beside his face, his eyes glued to it, his tongue out
//   bowlToss, BowlToss the bowl of chips in his hand: brought up under his chin, a flick of the wrist, a chip hops out of it into his mouth
//   HandOut            what he holds, held out to another seat for him to take (the keys on the finger, the rest upright, drinks.js's raised glass's move)
//   Reach              a bot's hand going to what is held out to it
//   Root               the coin is in the air: leaning in, the eyes on it
import * as THREE from 'three';
import { PROP_ACTS, ACT_KIT } from './acts.js';
import { MOVES } from './moves.js';
import { GRIPS, handForAxis, handForZ, gripAt, pointOf } from './grips.js';
import { TABLE_Y } from './rig.js';

const { Act } = ACT_KIT, V = THREE.Vector3, _p = new V(), _d = new V();
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), bump = (t, a, d) => (t <= a || t >= a + d ? 0 : Math.sin((t - a) / d * Math.PI) ** 2);
const toPalm = (o, up) => { o.palm.copy(up).addScaledVector(o.dir, -up.dot(o.dir)); if (o.palm.lengthSq() < 1e-6) o.palm.set(0, -1, 0); o.palm.normalize(); };

// a hand round a thing that has to be somewhere: the thing's axis `ax` (its foot to its top) with its point `pt` (its own frame) at `at`, in its measured grip; the fingers' way taken on
// from the forearm as it was last frame, the wrist bent `bend` rad at most
const _fr = { X: new V(), Y: new V(), Z: new V(), W: new V(), quat: new THREE.Quaternion() }, _sw = new V(), _zz = new V(), _ax = new V(), _UP = new V(0, 1, 0);
function round(A, s, o, gn, ax, at, pt, bend = 0.5) {
  const G = GRIPS[gn], hs = A.B.handScale || 1, S = A.k.sh[s > 0 ? 0 : 1], arm = A.arms[s > 0 ? 0 : 1].out;
  if (arm && arm.E && arm.W && arm.W.distanceToSquared(arm.E) > 1e-6) _sw.subVectors(arm.W, arm.E).normalize(); else _sw.copy(at).sub(S).normalize();
  handForAxis(gn, ax, _sw, at, pt, hs, _fr); const ang = Math.acos(Math.max(-1, Math.min(1, _sw.dot(_fr.Z))));
  if (ang > bend) { _zz.copy(_sw).lerp(_fr.Z, bend / ang).normalize(); handForZ(gn, _zz, ax, at, pt, hs, _fr); }
  o.grip.copy(_fr.W).addScaledVector(_fr.Z, A.B.grip); o.dir.copy(_fr.Z); o.palm.copy(_fr.Y).negate(); o.relax = 0; o.shape = G.pose;
}
// what somebody holds while his hand does nothing with it (a friend's hand where his mouse is, a bot between two acts): it stands upright in his grip, its foot clear of the cloth.
// (The hand lay palm down whatever was in it, so a bottle lay on its side and the bowl went through the table)
const _la = new V(), FOOT = 0.045, WRIST = 1.05;
const level = (gn, thing) => (A0, A, o) => {
  const gp = pointOf(thing, gripAt(gn)), k = GRIPS[gn].s * (A0.B.handScale || 1); _la.copy(o.grip); const air = A.mode === 'handFree' || A.mode === 'point'; if (A.mode === 'rest' || A.mode === 'drum') A0.at('seat', A.side * 0.2, 0, A0.edge + 0.17, _la);
  _la.y = air ? Math.max(o.grip.y, TABLE_Y + FOOT + gp[1] * k) : Math.max(o.grip.y - 0.07, TABLE_Y) + FOOT + gp[1] * k; round(A0, A.side, o, gn, _UP, _la, gp, WRIST); o.wrist = WRIST; A0.dv('seat', A.side * 0.9, -0.5, -0.1, o.pole);
};
export const HOLD_LEVEL = Object.fromEntries(['glass', 'bottle', 'rakija', 'radio', 'bowl'].map((k) => [k, level(k, k)]));

Object.assign(MOVES, {
  dangle(A, s, t, P, o) {
    const S = A.k.sh[s > 0 ? 0 : 1], to = P.to || null, out = to ? 0.68 : 0.6;
    if (to) { _d.copy(to).sub(S).setY(0).normalize(); o.grip.copy(S).addScaledVector(_d, A.B.reach * out); o.grip.y = S.y + 0.02; o.dir.copy(_d).setY(0.12).normalize(); }
    else { A.at('seat', s * 0.17, 0, A.edge + 0.16, o.grip); o.grip.y = S.y + 0.01; A.dv('seat', -s * 0.85, 0.25, 0.7, o.dir); }   // (the finger across him: the ring goes round it in every seat's sight, and the keys' flat sides show)
    if (P.phi != null) { const a = P.phi; o.grip.y += 0.012 * Math.cos(a); o.grip.addScaledVector(A.dv('seat', 1, 0, 0, _d), 0.012 * Math.sin(a)); }   // (the wrist goes round a little with them)
    toPalm(o, _d.set(0, -1, 0)); A.dv('seat', s * 0.8, -0.7, 0, o.pole); o.shape = 'g:keys'; o.raise = true; o.k = 4; o.relax = 0;
  },
  tipUp(A, s, t, P, o) {
    const B = A.B, L = P.lean || null; A.at('seat', s * 0.2, 0, A.edge + 0.08, o.grip); o.grip.y = A.k.sh[s > 0 ? 0 : 1].y - 0.02;
    if (L) { o.grip.addScaledVector(A.dv('seat', 1, 0, 0, _d), L.x * 0.12).addScaledVector(A.dv('seat', 0, 0, 1, _d), L.y * 0.08); }   // (he goes after it as it leans)
    A.dv('seat', -s * 0.06, 1, 0.1, o.dir); A.dv('seat', -s * 0.3, 0, 1, _d); toPalm(o, _d); A.dv('seat', s * 0.9, -0.7, 0.1, o.pole); o.shape = 'g:tip'; o.raise = true; o.k = 5; o.relax = 0; void B;
  },
  bowlToss(A, s, t, P, o) {   // (the bowl's rim middle: over the table, up under his chin, the flick tips it to his face)
    const B = A.B, h = B.headR3, up = ease(t / 0.32) * (1 - ease((t - 1.05) / 0.35)), fl = P.sad ? 0 : bump(t, 0.38, 0.2) - 0.45 * bump(t, 0.26, 0.16), hs = B.handScale || 1;
    A.at('seat', s * 0.18, 0, A.edge + 0.17, _la); _la.y = TABLE_Y + 0.13 * hs; A.at('head', s * 0.06, B.headC.y - h.y + 0.01, B.headC.z + h.z + 0.12 + 0.1 * hs + 0.5 * (B.belly || 0) * 0.3, _p); _la.lerp(_p, up); _la.y += 0.05 * fl;
    A.dv('seat', 0, 1, -(P.sad ? 1 : 0) * up - 0.55 * Math.max(0, fl), _ax).normalize(); round(A, s, o, 'bowl', _ax, _la, pointOf('bowl', 'grip'), 0.8);
    A.dv('seat', s * 0.95, -0.45, 0.1, o.pole); o.raise = up > 0.3; o.k = 5;
  },
  reachTo(A, s, t, P, o) {
    const S = A.k.sh[s > 0 ? 0 : 1], u = ease(t / 0.55); A.at('seat', s * 0.15, 0, A.edge + 0.12, o.grip); o.grip.y = S.y - 0.2;
    if (P.at) { _p.copy(P.at); _d.copy(_p).sub(S); const L = _d.length(), m = A.B.reach * 0.97; if (L > m) _p.copy(S).addScaledVector(_d, m / L); o.grip.lerp(_p, u); o.dir.copy(_d).normalize(); } else A.dv('seat', 0, 0, 1, o.dir);
    toPalm(o, A.dv('seat', -s, -0.3, 0, _d)); A.dv('seat', s * 0.9, -0.6, 0, o.pole); o.shape = 'open'; o.raise = true; o.k = 3.4;
  },
});

class Held extends Act {
  constructor(a, o, tag) { super(a, o, 1e6); this.tag = tag; this.peak = null; this.stopAt = -1; }
  stop(back = 0.25) { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + back; } }
  get k() { return ease(this.t / 0.3) * (this.stopAt < 0 ? 1 : 1 - ease((this.t - this.stopAt) / 0.25)); }
}
class KeysHold extends Held {
  constructor(a, o) { super(a, o, 'keys'); this.ang = o.ang || null; }
  run(t, add) { const a = this.a; this.aim(add, -1, { k: 0.4 * this.k, kb: 0, open: 0.3, pitch: 0.05 }); a.look('pile', -1, 0.3, 0.2); this.arm(-1, 'dangle', 'kd', { to: null, phi: this.ang ? this.ang() : null }); this.face('smirk', { lift: 0.45, open: 0.2 }); add.hRoll += 0.05 * Math.sin(t * 3.1) * this.k; }
}
class TipHold extends Held {
  constructor(a, o) { super(a, o, 'tip'); this.lean = o.lean || null; this.pt = o.pt || null; }
  run(t, add) {
    const a = this.a, L = this.lean ? this.lean() : null, p = this.pt ? this.pt() : null; if (p) a.look('point', -1, 0.3, 0.5, p);
    this.aim(add, -1, { k: 0.45 * this.k, kb: 0, open: 0.45, pitch: -0.12 }); this.arm(-1, 'tipUp', 'tu', { lean: L });
    if (L) { add.side += 0.05 * L.x * this.k; add.hRoll -= 0.16 * L.x * this.k; add.lean += 0.05 * L.y * this.k; }   // (his whole body leans after it)
    this.face('bleh', { lift: 0.7, lid: 0.15, open: 0.4 });
  }
}
class BowlToss extends Act {
  constructor(a, o) { super(a, o, 1.75); this.tag = 'bowlToss'; this.peak = null; this.sad = !!o.sad; }
  run(t, add) {
    const a = this.a, c = bump(t, 0.3, 0.6); a.look('pile', -1, 0.3, 0.1); this.aim(add, -1, { k: 0.35 * ease(t / 0.3) * (1 - ease((t - 1.3) / 0.4)), kb: 0, open: 0.3, pitch: -0.42 * c });
    if (t < 1.4) this.arm(-1, 'bowlToss', 'bt', { sad: this.sad });
    if (this.sad) { this.face(t < 0.5 ? 'smile' : 'sad', { lift: t < 0.5 ? 0.3 : 0.6, open: 0.2 }); return; }   // (empty: tipped to his eyes, looked into)
    add.lean -= 0.07 * c; if (t > 0.74 && this.once('snap')) this.kick('bounce', 0.012);   // (his head snaps shut on it)
    const chew = t > 0.8 ? 0.5 + 0.5 * Math.sin((t - 0.8) * 22) : 0; this.face(t < 0.3 ? 'smirk' : t < 0.76 ? 'open' : 'chew', { lift: t < 0.76 ? 0.7 : 0.35, open: t > 0.3 && t < 0.76 ? 1 : 0.12 + 0.3 * chew });
  }
}
class HandOut extends Held {
  constructor(a, o) { super(a, o, 'handout'); this.to = o.to ?? -1; this.grip = o.grip || 'glass'; }
  run(t, add) {
    const v = this.to; this.eyes(v); this.aim(add, v, { k: 0.6 * this.k, kb: 0.35 * this.k, open: 0.5, body: 0.6 }); add.lean += 0.06 * this.k;
    if (this.grip === 'keys') this.arm(-1, 'dangle', 'ho', { to: this.at(v) }); else this.arm(-1, 'toast', 'ho', { to: this.at(v), meet: null, mk: 0, axis: null, grip: this.grip });
    this.face('smile', { lift: 0.55 + 0.15 * Math.sin(t * 5), open: 0.4 });   // (well? take it)
  }
}
class Reach extends Act {
  constructor(a, o) { super(a, o, o.dur || 1.1); this.tag = 'reach'; this.peak = null; this.pt = o.pt || null; this.from = o.from ?? -1; }
  run(t, add) { const p = this.pt ? this.pt() : null, k = ease(t / 0.4) * (1 - ease((t - this.dur + 0.3) / 0.3)); if (p) this.a.look('point', -1, 0.3, 0.3, p); this.aim(add, this.from, { k: 0.5 * k, kb: 0.35 * k, open: 0.5, body: 0.6 }); add.lean += 0.12 * k; if (p) this.arm(-1, 'reachTo', 'rt', { at: p }); this.face('grin', { lift: 0.5, open: 0.4 }); }
}
// the coin is up: he leans in, brows up, his eyes on it; when it lies still he has won or lost his bet on it (`won()`: true, false, or null still)
class Root extends Act {
  constructor(a, o) { super(a, o, o.dur || 3); this.tag = 'root'; this.peak = null; this.pt = o.pt; this.hope = o.hope || 0.6; }
  run(t, add) { const p = this.pt(), k = ease(t / 0.25) * (1 - ease((t - this.dur + 0.35) / 0.35)); if (p) this.eyesAt(p, 0.25); this.aim(add, -1, { k: 0.4 * k, kb: 0, open: 0.3, pitch: 0.16 }); add.lean += (0.1 + 0.05 * this.hope) * k; this.osc(add, 'bounce', 0.0035 * k, 5.5); this.face('o', { lift: 0.8 * k, open: 0.3 + 0.2 * Math.sin(t * 9) }); }
}
Object.assign(PROP_ACTS, {
  keysHold: { sizes: [1], make: (a, o) => new KeysHold(a, o) }, tipHold: { sizes: [1], make: (a, o) => new TipHold(a, o) }, bowlToss: { sizes: [1], make: (a, o) => new BowlToss(a, o) },
  handOut: { sizes: [1], make: (a, o) => new HandOut(a, o) }, reach: { sizes: [1], make: (a, o) => new Reach(a, o) }, root: { sizes: [1], make: (a, o) => new Root(a, o) },
});

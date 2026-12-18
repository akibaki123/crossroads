// The gimmicks as the OTHER screens see them (17 Dec; the owner: "funny things to click, do around the table"; "if its game is a bit
// more readable for others what each person is doing"). When somebody (a friend, or a bot) clicks a prop, the host sends the event
// `prop { by, g, target, v }` and every screen but the clicker's plays the clicker's character doing it with his right hand:
//   swig    the beer by his right hand to his mouth, three glugs, a burp, down with a clunk          (the Swig act, fun-acts.js)
//   seed    a seed from the bowl (or from his own heap when the bowl is out of reach), flicked at `target` (the Seed act)
//   spin    a chip flicked on the table in front of him: it stands up on its edge, rattles and buzzes flat   (GSpin, here)
//   toke    a blunt from his pocket, a long drag (the ember flares), a cloud blown out over the table       (GToke, here)
// and the table notices: the one a seed hits flinches and turns to look, a neighbour snickers, now and then somebody says something.
// This file: two arm moves (chipFlick, toke), the two acts, and performRemote(), which gimmicks.js calls from its event().

import * as THREE from 'three';
import { MOVES } from './moves.js';
import { TABLE_Y } from './rig.js';

const V = THREE.Vector3;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pulse = (t, t0, dur) => (t <= t0 || t >= t0 + dur ? 0 : Math.sin(((t - t0) / dur) * Math.PI) ** 2);
const sIdx = (s) => (s > 0 ? 0 : 1);
const _t = new V(), _u = new V(), _w = new V();
// the rig's mulberry, small: the same event gives the same dice on every screen
const dice = (seed) => { let s = (seed | 0) + 0x6d2b79f5; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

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
  // a blunt at the mouth: the hand comes up from the table (0..0.4), the pinch to the lips (0.4..0.55), held there through the drag (to 1.3), down (1.3..1.7)
  toke(A, s, t, P, o) {
    const B = A.B, h = B.headR3, rise = ease(t / 0.45) * (1 - ease((t - 1.35) / 0.4)), pull = ease((t - 0.5) / 0.15) * (1 - ease((t - 1.25) / 0.1));
    A.at('head', -s * 0.02 - s * 0.05 * (1 - rise), B.headC.y - h.y * 0.32 - 0.14 * (1 - rise), B.headC.z + h.z + 0.07 + 0.07 * (1 - pull) + 0.08 * (1 - rise), o.grip);
    A.dv('head', -s * 0.25, 0.8, -0.35, o.dir); A.dv('head', 0, 0.2, 1, o.palm); home(A, s, o);
    o.shape = 'pinch'; o.raise = rise > 0.5; o.k = 2.2;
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
  // a toke: the blunt out of the pocket (a held mesh gimmicks.js puts in the hand), the drag, the cloud
  class GToke extends Act {
    constructor(a, o) { super(a, o, o.dur || 2.7); this.tag = 'gtoke'; this.peak = null; this.gm = o.gm || null; this.sm = 0; }
    run(t, add) {
      const a = this.a, e = env(t, 0.25, this.main, 0.5), drag = clamp((t - 0.55) / 0.7, 0, 1) * (1 - clamp((t - 1.3) / 0.1, 0, 1)), out = clamp((t - 1.5) / 0.9, 0, 1) * (1 - clamp((t - 2.3) / 0.3, 0, 1));
      this.aim(add, -1, { k: 0.4 * e, kb: 0, open: 0.3, pitch: -0.12 * drag });
      add.lean += -0.05 * drag + 0.03 * out; add.shrugL += 0.02 * drag; add.shrugR += 0.02 * drag;
      a.look('pile', -1, 0.4, 0.2); a.squeeze = out > 0.3 ? 1 : 0;
      if (t < 1.75) this.arm(-1, 'toke', 'tk');
      if (this.gm && t >= 1.45 && this.once('blow')) this.gm.blowSmoke(a, 1);
      this.face(drag > 0.2 ? 'kiss' : out > 0.2 ? 'open' : 'smirk', { lift: 0.3, lid: 0.45, open: 0.3 + 0.4 * out });
    }
  }
  // a phone held up: the buzz, a look at the screen, brows up, then a laugh at what it says (a held phone mesh with the message is gimmicks.js's)
  class GPhone extends Act {
    constructor(a, o) { super(a, o, o.dur || 2.6); this.tag = 'gphone'; this.peak = null; this.gm = o.gm || null; }
    run(t, add) {
      const a = this.a, e = env(t, 0.3, this.main, 0.45), rd = clamp((t - 0.7) / 0.3, 0, 1);
      this.aim(add, -1, { k: 0.5 * e, kb: 0, open: 0.35, pitch: 0.3 * e });
      a.look('own', -1, 0.3, 0.2);
      add.lean += 0.04 * e - 0.03 * rd;
      const hold = this.dur - 0.45; // (the phone stays up until here: 2.15 s of the old 2.6, now his 2.5 s of holding, 01:02)
      if (t < hold) this.arm(-1, 'phone', 'ph');
      if (t > hold - 0.95) laugh(this, t - (hold - 0.95), 0.55 * clamp((t - (hold - 0.95)) / 0.3, 0, 1) * (1 - clamp((t - hold - 0.05) / 0.4, 0, 1)), add);
      else this.face(rd > 0.2 ? 'o' : 'smirk', { open: 0.4, lift: 0.7 * rd, lid: 0.1 });
    }
  }
  return { NEW: {}, SPECIAL: { GSpin, GToke, GPhone } };
}

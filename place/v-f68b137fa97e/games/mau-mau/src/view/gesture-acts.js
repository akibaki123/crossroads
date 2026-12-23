// The hand signs (17 Dec, the gestures round): the four signs a person throws at someone (his wheel on key 4, a
// friend's, a bot's), and how the one it is aimed at answers, by temper. Same rules as acts.js (pure math, the face
// plays to the viewer's seat). Registered through fun-acts.js, so rig-check and acts-check run them like the others.
//   sign        the sign itself on his right hand, bigger than life (o.g: bird | slit | ok | wag, o.dur)
//   signAnswer  the answer (o.mode): offended, comeAtMe, gasp, nod, thumbsUp, eyeRoll (the rest of the answers are
//               the finger's: pointAnswer squint / whoMe / swat, and a 'sign' of his own: the bird flipped back)
// His words: "make the wrist not too broken so that the whole thing reads as emote ... if its chopped its ok just
// needs to be readable for others what the fuck you just did." So: one clear silhouette each, snappy is fine.

export const SIGN_T = { bird: 3, slit: 2.4, ok: 1.8, wag: 1.8 };
const ANSWER_T = { offended: 2.1, comeAtMe: 2.4, gasp: 1.8, nod: 1.6, thumbsUp: 1.7, eyeRoll: 1.9 };
// how much bigger his right hand is drawn while he signs (1 + this): a single finger has to read at about 80 px
export const SIGN_BIG = { bird: 0.75, slit: 0.45, ok: 0.7, wag: 0.6 };
const RUDE_FACE = { fuse: 'snarl', cocky: 'grin', loud: 'grin', metal: 'snarl', ruthless: 'smirk', twitch: 'grin' };

import { PACE } from '../pace.js';
export function gestureActs(K) {
const { Act, laugh, win, env, clamp, TAU } = K;

class Sign extends Act {
  constructor(a, o) { const g = o.g || 'bird'; super(a, o, o.dur || SIGN_T[g] || 2); this.tag = 'sign'; this.g = g; this.pace = 1; /* (the speed round) the sign's own clock is not slowed: the hold stays as long as GESTURE_T says */ this.peak = [0.3, Math.max(0.5, this.main - 0.45)]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.1 * PACE.signRise, T, 0.3 * PACE.signFall), at = this.at(v), g = this.g, sd = this.sideOf(v);
    this.eyes(v);
    a.handBig = (SIGN_BIG[g] || 0.5) * e;
    if (g === 'bird') {
      const pump = win(t, 0.08, 0.3, 0.05, 0.1) + 0.8 * win(t, 0.36, 0.58, 0.05, 0.1);
      this.aim(add, v, { k: e, kb: e * 0.8, open: 0.5, body: 0.85, pitch: -0.08 * e });
      add.lean += 0.12 * e + 0.05 * pump; add.rise += 0.05 * e; add.shrugR += 0.03 * e; add.hRoll -= 0.08 * sd * e;
      if (t > 0.02 && t < T - 0.22) this.arm(-1, 'birdUp', 'bd', { at });
      this.face(RUDE_FACE[a.spec.temper] || 'sneer', { brow: 0.85, lid: 0.3, low: 0.3, lift: 0.35, open: 0.45, side: sd });
      if (a.spec.temper === 'fuse') a.fx.steam = Math.max(a.fx.steam, 0.3 * e);
    } else if (g === 'slit') {
      // the stroke across his own throat (chin up so it shows), then the finger at whoever it was for: you're dead
      const stroke = win(t, 0, 0.95, 0.12, 0.2), point = win(t, 0.95, T, 0.12, 0.3);
      this.aim(add, v, { k: e, kb: e * 0.7, open: 0.5, body: 0.8, pitch: -0.22 * stroke + 0.04 * point });
      add.lean += 0.06 * stroke + 0.16 * point; add.hRoll += 0.06 * sd * stroke;
      if (t > 0.02 && t < 0.95) this.arm(-1, 'slitThroat', 'sl', { t0: 0.18 });
      else if (t < T - 0.25) this.arm(-1, 'pointBack', 'pb', { at, push: 0.7, jab: 1 });
      a.nextBlink = Math.max(a.nextBlink, a.T + 0.3);
      if (t < 0.95) this.face('snarl', { brow: 0.9, lid: 0.5, low: 0.4, lift: -0.1, open: 0.35 });
      else this.face('grin', { brow: 0.8, lid: 0.45, low: 0.35, lift: 0.3, open: 0.3, side: sd });
    } else if (g === 'ok') {
      this.aim(add, v, { k: e, kb: e * 0.6, open: 0.5, body: 0.7, pitch: 0 });
      add.lean += 0.08 * e; add.hRoll += 0.1 * sd * e;
      this.osc(add, 'hPitch', 0.05 * e, 2.2);
      if (t > 0.02 && t < T - 0.22) this.arm(-1, 'okSign', 'ok', { at });
      this.face('smile', { lift: 0.8, lid: 0.3, asym: 0.6, side: sd, open: 0.35 });
    } else { // wag: no no no, the head shaking against the finger
      this.aim(add, v, { k: e, kb: e * 0.6, open: 0.5, body: 0.7, pitch: -0.05 * e });
      add.lean += 0.08 * e;
      add.hYaw += 0.14 * Math.sin(TAU * 2.9 * t + Math.PI) * e;
      if (t > 0.02 && t < T - 0.22) this.arm(-1, 'wagUp', 'wg', { at });
      this.face('pressed', { brow: 0.75, lid: 0.3, low: 0.2, lift: -0.2, side: sd });
    }
  }
}

// the answer to a sign, by temper (reactions.js picks the mode, never the same twice running)
class SignAnswer extends Act {
  constructor(a, o) { super(a, o, o.dur || ANSWER_T[o.mode] || 1.8); this.tag = 'signAnswer'; this.mode = o.mode || 'offended'; this.peak = [0.25, Math.max(0.45, this.main - 0.4)]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.12, T, 0.35), at = this.at(v), sd = this.sideOf(v), m = this.mode;
    if (m === 'offended') { // a gasp, the hand flat on his chest, pulled back, brows up; then a hurt pout at him
      const shock = win(t, 0.02, 1.1, 0.08, 0.3);
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.5, open: 0.5, body: 0.5, pitch: -0.1 * shock });
      if (this.once('j')) { this.kick('lean', -0.05); this.kick('shrugL', 0.03); this.kick('shrugR', 0.03); }
      add.lean -= 0.15 * win(t, 0.02, T, 0.12, 0.4); add.shrugL += 0.04 * shock; add.shrugR += 0.04 * shock;
      a.pop = 1 + 0.2 * shock;
      if (t > 0.08 && t < T - 0.3) this.arm(-1, 'chest', 'ch');
      this.face(t < 1.0 ? 'o' : 'pout', t < 1.0 ? { open: 0.85, lift: 1, low: 0 } : { brow: 0.7, lid: 0.3, lift: -0.3 });
    } else if (m === 'comeAtMe') { // a laugh in his face, then the chin up and "come on then": the beckon
      const lg = win(t, 0, 0.95, 0.08, 0.2), dare = win(t, 0.85, T, 0.15, 0.35);
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.8, open: 0.5, body: 0.8, pitch: -0.12 * dare });
      if (lg > 0.02) laugh(this, t, 0.75 * lg, add);
      add.lean += 0.14 * dare; add.shrugR += 0.03 * dare;
      if (t > 0.85 && t < T - 0.3) this.arm(-1, 'beckon', 'bk');
      if (lg < 0.3) this.face('shout', { brow: 0.85, lid: 0.25, lift: 0.3, open: 0.4 + 0.3 * Math.abs(Math.sin(TAU * 2.6 * t)), side: sd });
    } else if (m === 'gasp') { // scared: jolted back, the mouth an o, the hand to his chest, eyes wide on him
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.4, open: 0.5, body: 0.4, pitch: -0.06 * e });
      if (this.once('j')) { this.kick('lean', -0.08); this.kick('shrugL', 0.045); this.kick('shrugR', 0.045); this.kick('bounce', 0.008); }
      add.lean -= 0.12 * e; add.shrugL += 0.05 * e; add.shrugR += 0.05 * e; a.pop = 1 + 0.25 * e;
      if (t > 0.1 && t < T - 0.3) this.arm(-1, 'chest', 'ch');
      this.face('aw', { open: 0.95, lift: 1, low: 0 });
      a.nextBlink = Math.max(a.nextBlink, a.T + 0.4);
    } else if (m === 'nod' || m === 'thumbsUp') { // fair enough: a nod and a smile (and the thumb up at him)
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.5, open: 0.5, body: 0.5, pitch: 0 });
      this.osc(add, 'hPitch', 0.12 * win(t, 0.1, T * 0.8, 0.1, 0.25), 2.2);
      add.lean += 0.04 * e;
      if (m === 'thumbsUp' && t > 0.15 && t < T - 0.3) this.arm(-1, 'thumbsUp', 'tu', { at });
      this.face(m === 'thumbsUp' ? 'grin' : 'smile', { lift: 0.7, lid: 0.25, side: sd, open: 0.3 });
    } else { // eyeRoll: the eyes up to the sky, the head tipped back and over, a wave of the hand: oh please
      const roll = win(t, 0.05, 1.2, 0.2, 0.25);
      if (roll > 0.4) { const p = this._up || (this._up = a.k.hc.clone()); p.copy(a.k.hc); p.y += 0.9; this.eyesAt(p, 0.3); } else this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.4, open: 0.5, body: 0.4, pitch: -0.18 * roll });
      add.hRoll += 0.14 * sd * roll; add.lean -= 0.05 * e; add.shrugL += 0.03 * roll; add.shrugR += 0.03 * roll;
      if (t > 0.7 && t < T - 0.3) this.arm(-1, 'dismiss', 'dm');
      this.face('pressed', { lid: 0.35 + 0.25 * roll, low: 0.2, brow: 0.3, lift: -0.15, side: -sd });
    }
  }
}

const NEW = {
  sign: { sizes: [1], make: (a, o) => new Sign(a, o) },
  signAnswer: { sizes: [1], make: (a, o) => new SignAnswer(a, o) },
};
// one name each, so the checks (rig-check, acts-check) run every one on every character
for (const g of Object.keys(SIGN_T)) NEW['sign_' + g] = { sizes: [1], make: (a, o) => new Sign(a, { ...o, g }) };
for (const m of Object.keys(ANSWER_T)) NEW['signAnswer_' + m] = { sizes: [1], make: (a, o) => new SignAnswer(a, { ...o, mode: m }) };
return NEW;
}

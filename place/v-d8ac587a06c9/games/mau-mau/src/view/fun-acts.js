// The fun round's acts (media/review/FUN-PLAN.md): the people at the table answer each other and him.
// Same rules as acts.js (pure math, the face plays to the viewer's seat, a laugh is a rhythm); registered
// into ACTS when this file loads, so rig-check and acts-check run them like the others.
//   noticed      a finger is on him: the eyes flick to it, brows up (0.75 s)
//   pointAnswer  the full answer by temper: whoMe, squint, pointBack (the POINT DUEL), swat
//   glare        a grudge (or the last one at the first): eyes narrowed on him, mouth pressed
//   watching     "I'm watching you": two fingers to his own eyes, then at him
//   killer       the killer card: the slam with a look at the victim, then the signature
//   gasp         the race for the pile, the 0.3 s before the card lands
//   lunge        a racer's body going for the pile (the hand is the card task's)
//   burned       beaten to the pile: shakes his burned hand, slaps the cloth, points at the winner
//   gloat        the winner of the race
//   flinch       a seed hits him
//   swig, seed, pat   hands with things to do (each only when its arm move exists in acts-moves.js)

// (acts.js calls funActs() with its own base class and helpers at the end of its load, so whoever
// imports acts.js gets these too: the rig check runs them like every other act)
import { MOVES } from './moves.js';
import { jointActs } from './joint-acts.js'; // (the joint round: a joint in somebody's hand, somebody rolling one)
import { gestureActs } from './gesture-acts.js'; // the hand signs (17 Dec): registered with these

const mv = (name, fb) => (MOVES[name] ? name : fb); // a move the looks partner has not built yet falls back

// a reach's body for an effort e (0 .. 1): leaning in and turning the shoulder to it first, then up off the chair (drinks.js reachEffort finds e)
export const reachPose = (e) => { const l = Math.min(1, e / 0.6), r = Math.max(0, (e - 0.6) / 0.4); return { lean: 0.85 * l + 0.2 * r, twist: 0.34 * l, rise: r }; };
export const REACH_LEAN = 1.05;   // (a far clink: standing, it bends over the table further than a seated body ever leans: actor.js leanCap)
export function funActs(K) {
const { Act, laugh, win, env, ease, clamp, TAU } = K;

// ------------------------------------------------------------------------------------------------
class Noticed extends Act {
  constructor(a, o) { super(a, o, o.dur || 0.8); this.tag = 'noticed'; this.peak = [0.15, Math.max(0.6, this.main - 0.3)]; this.pt = o.pt || null; this.open = o.open ?? 0.5; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.1, this.main, 0.3), held = this.main - 0.3; // (a held point: the head stays on him until near the end)
    if (this.pt && t < 0.5 && v !== (a.W && a.W.you)) this.eyesAt(this.pt, 0.3); else this.eyes(v);
    this.aim(add, v, { k: ease(t / 0.18) * (1 - ease((t - held) / 0.3)), kb: this.main > 1 ? 0.35 * e : 0, body: 0.35, open: this.open, pitch: -0.04 });
    if (this.once('j')) { this.kick('bounce', 0.006); this.kick('shrugL', 0.012); this.kick('shrugR', 0.012); }
    add.lean -= 0.04 * e; a.pop = 1 + 0.12 * e;
    this.face('o', { open: 0.35, lift: 0.75 * e, low: 0 });
  }
}

// eyes that follow a finger: first to whoever points (o.from: a seat, -2 him), then to whoever it points at
// (o.target, -2 him), the head turning with them. Short, so it can break into a stall or the idle
class Follow extends Act {
  constructor(a, o) { super(a, o, o.dur || 1.7); this.tag = 'follow'; this.peak = null; this.from = o.from ?? -2; this.f0 = o.f0 ?? 0.32; }
  run(t, add) {
    const a = this.a, to = t < this.f0 ? this.from : this.target, e = env(t, 0.12, this.main, 0.4);
    this.eyes(to);
    this.aim(add, to, { k: e, kb: e * 0.35, open: 0.5, body: 0.4, pitch: 0 });
    add.lean += 0.04 * e;
    if (t > this.f0) this.face(this.o.smirk ? 'smirk' : 'line', { lift: 0.55, side: this.sideOf(to), asym: 0.3 });
  }
}

// the answer to a finger, by temper; never the same twice running (social.js picks the mode)
const ANSWER_T = { whoMe: 1.9, squint: 2.0, pointBack: 3.0, swat: 1.6 };
class PointAnswer extends Act {
  constructor(a, o) { super(a, o, o.dur || ANSWER_T[o.mode] || 1.8); this.tag = 'pointAnswer'; this.mode = o.mode || 'whoMe'; this.peak = [0.3, Math.min(1.6, this.main - 0.2)]; this.pt = o.pt || null; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.15, T, 0.4), m = this.mode, at = this.at(v), sd = this.sideOf(v);
    if (m === 'whoMe') { // ME? the hand flat on his chest, pulled back, brows to the hairline; a look round the table: him?
      const round = win(t, 0.95, 1.35, 0.06, 0.1);
      if (round > 0.5) this.eyes((a.seat + (sd > 0 ? a.n - 1 : 1)) % a.n); else this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.4, open: 0.45, body: 0.4, pitch: -0.08 * e, yaw: -0.15 * sd * round });
      add.lean -= 0.14 * win(t, 0.05, T, 0.15, 0.4); add.shrugL += 0.045 * e; add.shrugR += 0.045 * e; add.hRoll += 0.12 * sd * e;
      a.pop = 1 + 0.15 * e;
      if (t > 0.1 && t < 1.0) this.arm(-1, mv('whoMe', 'chest'), 'wm', { taps: 2 }); else if (t < T - 0.35) this.arm(-1, 'shrug', 'sg'); // then the palm turned up: a shape that reads across the table
      add.shrugL += 0.04 * win(t, 1.0, T, 0.15, 0.35); add.shrugR += 0.04 * win(t, 1.0, T, 0.15, 0.35);
      this.face(t < 0.9 ? 'o' : 'aw', { open: 0.55, lift: 1, low: 0, asym: 0.2 });
    } else if (m === 'squint') { // narrowed eyes, leaning in slow, the head cocked: what are YOU pointing at
      const lean = win(t, 0.1, T, 0.6, 0.4);
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.7, open: 0.5, body: 0.7, pitch: 0.12 * lean });
      add.lean += 0.16 * lean; add.hRoll -= 0.12 * sd * lean; add.hYaw += 0.04 * Math.sin(TAU * 0.7 * t) * lean;
      a.nextBlink = Math.max(a.nextBlink, a.T + 0.4);
      this.face('sneer', { lid: 0.55, low: 0.55, brow: 0.85, lift: -0.25, side: -sd, open: 0.2 });
      if (t > 0.9 && t < T - 0.35) this.arm(-1, mv('watchingYou', 'point'), 'wy', { at, lazy: true });
    } else if (m === 'pointBack') { // NO, YOU: a finger back at him, leaning in harder and harder, talking
      const push = clamp((t - 0.2) / 2.2, 0, 1);
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e, open: 0.55, body: 0.9, pitch: 0.03 });
      add.lean += (0.08 + 0.18 * ease(push)) * e - 0.05 * win(t, 0, 0.2, 0.06, 0.1);
      a.pop = 1 + 0.12 * push * e; a.fanLower = 0.5 * e;
      if (t > 0.12 && t < T - 0.3) this.arm(-1, mv('pointBack', 'point'), 'pb', { at, push, jab: 1 });
      this.face('open', { open: 0.25 + 0.65 * Math.abs(Math.sin(TAU * 3.1 * t)), brow: 0.95, lift: 0.1 });
      if (a.spec.temper === 'fuse') { a.fx.steam = Math.max(a.fx.steam, 0.4 * push); a.red = push; }
    } else { // swat: the finger is batted away, the head turned off him, chin up
      const hit = win(t, 0.12, 0.6, 0.06, 0.2), away = win(t, 0.55, T, 0.2, 0.4);
      if (away > 0.5) this.eyes(-1); else this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.6, open: 0.45, body: 0.6, pitch: -0.12 * away, yaw: 0.35 * sd * away });
      add.lean += 0.1 * hit - 0.08 * away; add.twist += 0.08 * sd * hit;
      if (t > 0.08 && t < 0.95) this.arm(-1, mv('swat', 'dismiss'), 'sw', { at });
      this.face(away > 0.4 ? 'pressed' : 'grit', { brow: 0.7, lid: 0.35 * away, lift: 0.1, side: -sd });
    }
  }
  release() { this.a.fanLower = 0; super.release(); }
}

// a grudge in looks only: the eyes narrowed on him, the head turned to him, the mouth pressed
class Glare extends Act {
  constructor(a, o) { super(a, o, o.dur || 1.4); this.tag = 'glare'; this.peak = [0.3, this.main - 0.3]; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.2, this.main, 0.35);
    this.eyes(v);
    this.aim(add, v, { k: e, kb: e * 0.4, open: 0.5, body: 0.5, pitch: 0.1 * e });
    add.lean += 0.05 * e; add.hRoll -= 0.05 * this.sideOf(v) * e;
    a.nextBlink = Math.max(a.nextBlink, a.T + 0.3);
    this.face(a.spec.temper === 'fuse' ? 'grit' : 'pressed', { brow: 0.9, lid: 0.42, low: 0.35, lift: -0.2 });
  }
}

// I'm watching you: two fingers to his own eyes, then at him; the face a sneer
class Watching extends Act {
  constructor(a, o) { super(a, o, 1.9); this.tag = 'watching'; this.peak = [0.3, 1.5]; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.2, this.main, 0.4), at = this.at(v);
    this.eyes(v);
    this.aim(add, v, { k: e, kb: e * 0.6, open: 0.5, body: 0.7, pitch: 0.06 });
    add.lean += 0.08 * e;
    if (MOVES.watchingYou) { if (t > 0.05 && t < this.main - 0.3) this.arm(-1, 'watchingYou', 'wy', { at }); }
    else if (t > 0.05 && t < 0.55) this.arm(-1, 'forehead', 'fh'); else if (t < this.main - 0.3) this.arm(-1, 'point', 'pt', { at, jab: 1 });
    this.face('sneer', { lid: 0.5, low: 0.45, brow: 0.8, lift: -0.15, side: -this.sideOf(v), open: 0.2 });
  }
}

// the killer card (a 7 onto someone, the 2 or the 10 of diamonds): the hand comes up and slams the table
// by the pile, the head locked on the victim; then their own signature (Chef kisses his fingers, Chad
// blows the smoke off his finger gun, Damien throws the horns, the rest their flourish)
const SIG = { sef: 'kissFlick', gaga: 'blowSmoke', zile: 'hornsUp', zoki: 'windupFist', kum: 'throw', laki: 'cheer', mica: 'coy', cica: 'wag', profa: 'count', baja: 'point', seka: 'dismiss', deda: 'shrug' };
const SIG_FB = { kissFlick: 'kiss', blowSmoke: 'gun', windupFist: 'fist', coy: 'forehead', wag: 'count' };
class Killer extends Act {
  constructor(a, o) { super(a, o, 2.4); this.tag = 'killer'; this.peak = [0.3, 1.8]; this.slamAt = -1; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.1, T, 0.45), at = this.at(v), id = a.spec.id;
    this.eyes(v);
    if (this.slamAt < 0 && this.free() && t < 0.7) this.slamAt = t; // the hand comes free from the card
    const ts = this.slamAt < 0 ? -1 : t - this.slamAt, up = ts >= 0 ? win(ts, 0, 0.42, 0.18, 0.06) : 0, hit = ts >= 0 ? win(ts, 0.36, 0.8, 0.03, 0.3) : 0;
    this.aim(add, v, { k: e, kb: e, open: 0.55, body: 0.9, pitch: 0.06 * hit - 0.1 * win(t, 0.9, T, 0.2, 0.4) });
    add.lean += -0.06 * up + 0.2 * hit - 0.12 * win(t, 0.95, T, 0.25, 0.4); add.rise += 0.12 * up; add.shrugR += 0.04 * up;
    if (ts >= 0.36 && this.once('slam')) { a.impact = Math.max(a.impact, 0.8); this.kick('bounce', -0.01); }
    if (ts >= 0 && ts < 0.85) this.arm(-1, MOVES.windup ? 'windup' : 'slap', 'wu', { at, n: 1, per: 0.4 });
    else if (t > 0.9 && t < T - 0.35) {
      const sig = SIG[id] || 'point', m = SIG_FB[sig] ? mv(sig, SIG_FB[sig]) : sig;
      this.arm(-1, m, 'sig', { at, beat: t * 1.6, shape: 'fist', f: 9, high: 0.5, lazy: true });
    }
    if (t < 0.9) this.face('grit', { brow: 0.8, lift: 0.1, open: 0.4 });
    else if (id === 'sef') this.face(t < 1.5 ? 'kiss' : 'grin', { lift: 0.7, lid: 0.25 });
    else if (id === 'gaga') this.face(t < 1.7 ? 'kiss' : 'smirk', { lift: 0.5, lid: 0.35, side: this.sideOf(v) });
    else this.face(id === 'seka' ? 'chew' : 'grin', { lift: 0.5 + 0.3 * Math.sin(TAU * 2.4 * t), lid: 0.3, side: this.sideOf(v), open: 0.45 });
  }
}

// the race for the pile: a gasp from the table in the 0.3 s before the card lands
class Gasp extends Act {
  constructor(a, o) { super(a, o, 0.9); this.tag = 'gasp'; this.peak = [0.1, 0.6]; }
  run(t, add) {
    const a = this.a, e = win(t, 0, this.main, 0.08, 0.4);
    a.look('pile', -1, 0.3, 0);
    this.aim(add, -1, { k: e, kb: e * 0.5, open: 0.5, pitch: 0.15 });
    if (this.once('j')) { this.kick('shrugL', 0.03); this.kick('shrugR', 0.03); this.kick('bounce', 0.008); }
    add.lean += 0.12 * e; add.shrugL += 0.03 * e; add.shrugR += 0.03 * e; a.pop = 1 + 0.22 * e;
    this.face('aw', { open: 0.9, lift: 1, low: 0 });
  }
}
// a racer: the body goes for the pile with the hand (the hand is the card's task)
class Lunge extends Act {
  constructor(a, o) { super(a, o, o.dur || 0.9); this.tag = 'lunge'; this.peak = null; }
  run(t, add) {
    const a = this.a, e = win(t, 0, this.main, 0.12, 0.3);
    a.look('pile', -1, 0.3, 0);
    this.aim(add, -1, { k: e, kb: 0, open: 0.5, pitch: 0.2 });
    add.lean += 0.22 * e; add.rise += 0.12 * e; add.shrugL += 0.02 * e;
    this.face('grit', { brow: 0.6, lift: 0.3, open: 0.3 });
  }
}
// beaten to the pile: the burned hand shaken, a slap on the cloth, then the finger at whoever beat him
class Burned extends Act {
  constructor(a, o) { super(a, o, 2.5); this.tag = 'burned'; this.peak = [0.3, 2.1]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.1, T, 0.4), at = this.at(v), shake = win(t, 0, 0.85, 0.05, 0.1), blame = win(t, 1.2, T, 0.15, 0.4);
    if (t < 0.85) a.look('pile', -1, 0.3, 0); else this.eyes(v);
    this.aim(add, t < 0.85 ? -1 : v, { k: e, kb: e * 0.7, open: 0.5, body: 0.8, pitch: 0.12 * shake });
    add.lean += -0.1 * shake + 0.16 * blame; add.shrugL += 0.03 * shake; add.shrugR += 0.05 * shake; add.hRoll += 0.08 * Math.sin(TAU * 7 * t) * shake;
    if (t < 0.85) this.arm(-1, mv('burnedShake', 'throw'), 'bs');
    else if (t < 1.2) this.arm(-1, 'slap', 'sl', { n: 1, per: 0.35 });
    else if (t < T - 0.3) this.arm(-1, 'point', 'pt', { at, jab: 1 });
    this.face(t < 0.85 ? 'grit' : t < 1.2 ? 'open' : 'pressed', { brow: 0.9, lid: t < 0.85 ? 0.5 : 0.2, lift: 0.1, open: 0.7 });
    if (a.spec.temper === 'fuse') a.fx.steam = Math.max(a.fx.steam, 0.5 * blame);
  }
}
// the race's winner: sits back, chin up, brows going, the finger gun (or the arm over the chair) at the loser
class Gloat extends Act {
  constructor(a, o) { super(a, o, 2.2); this.tag = 'gloat'; this.peak = [0.4, 1.8]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.25, T, 0.45), at = this.at(v);
    this.eyes(t < 1.4 ? v : -2);
    this.aim(add, t < 1.4 ? v : -2, { k: e, kb: e * 0.6, open: 0.45, body: 0.5, pitch: -0.14 * e });
    add.lean -= 0.14 * e; add.tilt += 0.03 * e;
    if (t > 0.3 && t < T - 0.4) this.arm(-1, a.spec.temper === 'cocky' ? 'gun' : t < 1.3 ? 'point' : 'chairback', t < 1.3 ? 'g' : 'cb', { at, lazy: true });
    this.face('grin', { lift: 0.5 + 0.4 * Math.max(0, Math.sin(TAU * 2.4 * t)), lid: 0.35, side: this.sideOf(v), open: 0.3 });
  }
}
// thumbs down at whoever just messed up (a wrong card, a wrong accusation): the smug ones
class Thumbs extends Act {
  constructor(a, o) { super(a, o, 1.6); this.tag = 'thumbs'; this.peak = [0.3, 1.2]; }
  run(t, add) {
    const v = this.target, e = env(t, 0.15, this.main, 0.35);
    this.eyes(v); this.aim(add, v, { k: e, kb: e * 0.5, open: 0.5, body: 0.6, pitch: -0.06 * e });
    add.lean += 0.06 * e;
    if (t > 0.1 && t < this.main - 0.2) this.arm(-1, mv('thumbsDown', 'fist'), 'td', { at: this.at(v) });
    this.face('sneer', { lift: 0.4, lid: 0.3, side: this.sideOf(v), open: 0.2 });
  }
}
// a seed hit him: a flinch, eyes shut, then a look at whoever threw it
class Flinch extends Act {
  constructor(a, o) { super(a, o, 1.3); this.tag = 'flinch'; this.peak = [0.2, 1.0]; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.06, this.main, 0.4), f = win(t, 0, 0.4, 0.04, 0.2);
    if (this.once('j')) { this.kick('lean', -0.06); this.kick('shrugL', 0.04); this.kick('shrugR', 0.04); }
    if (t > 0.4) this.eyes(v);
    this.aim(add, t > 0.4 ? v : -2, { k: e, kb: 0, open: 0.45, pitch: -0.06 * f, yaw: 0.25 * this.sideOf(v) * f });
    a.squeeze = f > 0.4 ? 1 : 0;
    this.face(t < 0.4 ? 'grit' : 'pressed', { brow: t < 0.4 ? -0.3 : 0.8, lid: 0.3 });
  }
}

// a beer thrown at him burst on his head (the beer round): a flinch with his eyes shut, a palm wiping his face, then a glare at whoever threw it
class Drenched extends Act {
  constructor(a, o) { super(a, o, 2.9); this.tag = 'drenched'; this.peak = [0.2, 2.5]; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.05, this.main, 0.4), f = win(t, 0, 0.45, 0.03, 0.2), glare = t > 1.55;
    if (this.once('j')) { this.kick('lean', -0.09); this.kick('shrugL', 0.05); this.kick('shrugR', 0.05); }
    if (glare) this.eyes(v);
    this.aim(add, glare ? v : -2, { k: e, kb: glare ? e * 0.4 : 0, open: 0.5, pitch: (glare ? 0.1 : -0.1) * e, yaw: 0.25 * this.sideOf(v) * f });
    if (t > 0.3 && t < 1.6) this.arm(-1, 'face', 'wf');
    if (glare) add.lean += 0.05 * e;
    a.squeeze = t < 1.45 ? 1 : 0;
    if (glare) a.nextBlink = Math.max(a.nextBlink, a.T + 0.3);
    this.face(t < 0.45 ? 'grit' : !glare ? 'pressed' : a.spec.temper === 'fuse' ? 'grit' : 'pressed', glare ? { brow: 0.9, lid: 0.42, low: 0.35, lift: -0.2 } : { brow: -0.4, lid: 0.3 });
  }
}
// a swig from his beer after a laugh (the bottle is put in his hand by table-set.js while the move runs)
class Swig extends Act {
  constructor(a, o) { super(a, o, 2.3); this.tag = 'swig'; this.peak = null; this.bottle = o.bottle || null; this.grip = o.grip || 'glass'; }
  run(t, add) {
    const a = this.a, tip = win(t, 0.85, 1.65, 0.2, 0.2);
    this.aim(add, -1, { k: 0.6 * env(t, 0.3, this.main, 0.4), kb: 0, open: 0.4, pitch: -0.45 * tip });
    a.look('pile', -1, 0.3, 0.2); a.squeeze = tip > 0.5 ? 1 : 0;
    add.lean -= 0.06 * tip;
    if (this.bottle && t < 2.2) this.arm(-1, 'swig', 'sw', { at: this.bottle, grip: this.grip });
    this.face(tip > 0.3 ? 'kiss' : 'smile', { lift: 0.3, open: 0.3 });
  }
}
// (the glass fix, 20 Dec) somebody drinks from what he holds for as long as his right button is down: his fist goes to his mouth (the swig move,
// 0.5 to 0.9), tips it (0.9 to 1.15) and holds it there; stop() (he let go) brings it down at once (1.6 to 2.2) and the act ends. o.bottle: where
// it is in his hand when he starts
class DrinkHold extends Act {
  constructor(a, o) { super(a, o, 1e6); this.tag = 'drink'; this.peak = null; this.bottle = o.bottle || null; this.grip = o.grip || 'glass'; this.stopAt = -1; this.g0 = o.grab ? 0.5 : 0; this.sad = !!o.sad; }   // (the drinks round: o.grab, a bot reaches for it on the table first; o.sad, an empty glass: only looked into)
  stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + 0.62; } }
  tau(t) { const g = this.g0; if (this.stopAt < 0 && t < g) return t; const t2 = t - g; return this.stopAt < 0 ? 0.5 + Math.min(t2, 0.4) + (this.sad ? 0 : Math.min(Math.max(0, t2 - 0.4), 0.25)) : 1.6 + Math.min(0.6, t - this.stopAt); }
  run(t0, add) {
    const t = this.stopAt < 0 ? Math.max(0, t0 - this.g0) : t0 - this.g0;
    const a = this.a, u = this.tau(t0), tip = this.sad ? 0 : this.stopAt < 0 ? ease((t - 0.4) / 0.2) : 1 - ease((t0 - this.stopAt) / 0.25);
    this.aim(add, -1, { k: 0.6 * (this.stopAt < 0 ? ease(t / 0.3) : 1 - ease((t - this.stopAt) / 0.5)), kb: 0, open: 0.4, pitch: -0.45 * tip });
    a.look('pile', -1, 0.3, 0.2); a.squeeze = tip > 0.5 ? 1 : 0;
    add.lean -= 0.06 * tip;
    if (this.bottle && this.arm(-1, 'swig', 'dr', { at: this.bottle, grip: this.grip })) a.arms[1].t = u;
    this.face(tip > 0.3 ? 'kiss' : 'smile', { lift: 0.3, open: 0.3 });
  }
}
// (the drinks round, 21 Dec) somebody pours from the rakija bottle in his hand: his hand goes over where its stream lands (o.over, a function: this
// screen's point under the spout, the glass's mouth or the cloth) and tips it; stop() brings it upright and back. A bot reaches for it where it stands
// first (o.at, o.grab) and at the end puts it back there (o.until: the act's own length)
class PourHold extends Act {
  constructor(a, o) { super(a, o, 1e6); this.tag = 'pour'; this.peak = null; this.foot = o.at || null; this.over = o.over || null; this.g0 = o.grab ? 0.55 : 0; this.stopAt = -1; this.back = !!o.grab; this.pt = null; }
  stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + (this.back ? 1.0 : 0.5); } }
  run(t, add) {
    const a = this.a, pt = (this.over && this.over()) || this.pt; if (pt) this.pt = pt.clone ? pt.clone() : pt;
    const on = this.stopAt < 0, tip = on ? ease((t - this.g0 - 0.25) / 0.3) : 1 - ease((t - this.stopAt) / 0.3);
    if (pt) a.look('point', -1, 0.25, 0, pt);
    this.aim(add, -1, { k: 0.5, kb: 0, open: 0.35, pitch: 0.12 });
    const mode = (on && t < this.g0) || (!on && this.back && t - this.stopAt > 0.45) ? 'grab' : 'over';
    if (this.arm(-1, 'pour', 'po', { at: this.foot, over: pt ? (this._o || (this._o = pt.clone())).copy(pt).setY(pt.y + 0.1) : null, tip, mode, grip: 'rakija' })) a.arms[1].t = t;
    this.face('pressed', { lift: 0.2, lid: 0.3 });
  }
}
// (the drinks round) a glass raised toward somebody (o.to: a seat): his arm out toward him; meet(point) brings it to the clink and back; a bot
// reaches for it on the table first (o.at, o.grab)
class ToastHold extends Act {
  constructor(a, o) { super(a, o, 1e6); this.tag = 'toast'; this.peak = null; this.to = o.to ?? -1; this.foot = o.at || null; this.g0 = o.grab ? 0.5 : 0; this.stopAt = -1; this.grip = o.grip || 'glass'; this.mp = null; this.mk = 0; this.eff = 0; this.back = !!o.grab; }
  stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + (this.back ? 0.9 : 0.5); } }
  // (the coordinator's final review: the two glasses meet) drinks.js sets mp (where its glass's grip spot goes for the clink), mk (0 .. 1: how far
  // in it is) and eff (the least reach that gets it there, drinks.js reachEffort: leaning in and turning, then up off the chair; measured: seated
  // about 0.6 m from its seat, leaning all the way 0.88, standing and leaning about 1.03)
  run(t, add) {
    const a = this.a, v = this.to, on = this.stopAt < 0, mk = this.mp ? this.mk : 0;
    if (v >= 0) this.eyes(v);
    this.aim(add, v >= 0 ? v : -1, { k: 0.6, kb: 0.3, open: 0.5, body: 0.5 });
    if ((on && t < this.g0) || (!on && this.back && t - this.stopAt > 0.4)) { if (this.foot) this.arm(-1, 'pour', 'tg', { at: this.foot, mode: 'grab', grip: this.grip }); }
    else this.arm(-1, 'toast', 'to', { to: v >= 0 ? this.at(v) : null, meet: mk > 0 ? this.mp : null, mk, axis: mk > 0 ? this.ma : null, grip: this.grip });
    // reaching for the clink: in over the table, up off the chair for a far one (from the start of the reach, so the body is there by the clink)
    if (this.meetOn && on && this.eff > 0) {   // (from the moment the clink is known: the body is slower than the arm; the face kept up to the other's)
      const R = reachPose(this.eff); add.lean += R.lean; add.twist += R.twist; add.rise = Math.max(add.rise || 0, R.rise); add.hPitch -= 1.0 * R.lean; this.leanCap = REACH_LEAN; } else this.leanCap = 0;
    this.face(mk > 0.9 ? 'grin' : 'smile', { lift: 0.5, open: 0.4 });
  }
}
// (the table-life round) somebody spins the spinner or lights a lighter in his hand: the hand comes up halfway to his face (the swig move held at
// SHOW_T: from the table to the mouth is 0.5 to 0.9), in front of his chest, where everyone sees it spin or burn; down when he stops
const SHOW_T = 0.6;
class ShowHold extends DrinkHold {
  constructor(a, o) { super(a, o); this.tag = 'show'; }
  // (stopped, it ends at once where it is: going back down the swig move took the hand to where the thing was first seen, an arm thrown out
  // sideways in the review's clip; the arm's own rest takes it from there)
  stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + 0.05; } }
  tau(t) { return 0.5 + (SHOW_T - 0.5) * Math.min(1, t / 0.35); }
  run(t, add) {
    const a = this.a;
    this.aim(add, -1, { k: 0.4 * ease(t / 0.3), kb: 0, open: 0.3, pitch: 0.1 });
    a.look('pile', -1, 0.3, 0.2);
    if (this.grip === 'spinner') this.arm(-1, 'show', 'sh', { grip: this.grip });   // (a spinner's face to the table: acts-moves.js show)
    else if (this.bottle && this.arm(-1, 'swig', 'dr', { at: this.bottle, grip: this.grip, show: true })) a.arms[1].t = this.tau(t);
    this.face('smirk', { lift: 0.3, open: 0.2 });
  }
}
// (the phone round, 21 Dec) somebody's phone up in his hand (things' phone-use.js): his hand brings it up in front of his face, its screen to him (the
// phone move, in the phone's grip), his eyes on it; over the snake (o.app 'zmija') he hunches, head down; reading or texting, less. Held until
// stop() (he lowered it), then down in 0.45 s. `app` may change while it runs (he went to another app)
class PhoneUp extends Act {
  constructor(a, o) { super(a, o, 1e6); this.tag = 'phone'; this.peak = null; this.app = o.app || 'home'; this.stopAt = -1; this.hk = 0; }
  stop() { if (this.stopAt < 0) { this.stopAt = Math.max(0, this.t); this.dur = this.stopAt + 0.45; } }
  run(t, add) {
    const a = this.a, k = this.stopAt < 0 ? ease(t / 0.35) : 1 - ease((t - this.stopAt) / 0.4), want = this.app === 'zmija' ? 1 : 0.35;
    this.hk += (want - this.hk) * 0.08;
    this.aim(add, -1, { k: 0.5 * k, kb: 0, open: 0.35, pitch: (0.12 + 0.3 * this.hk) * k });
    add.lean += (0.04 + 0.08 * this.hk) * k;
    a.look('own', -1, 0.3, 0.2);
    if (k > 0.04) this.arm(-1, 'phone', 'ph', { grip: 'phoneBig', lift: 0.12 - 0.08 * this.hk });   // (up in front of his chest to read and type, his head bowed to it; lower, his head down over it, for the snake)
    this.face(this.hk > 0.6 ? 'o' : 'smirk', { open: 0.25 + 0.2 * this.hk, lift: 0.3, lid: 0.2 });
  }
}
// (the glass fix) somebody's flick at a standing glass or bottle (o.at): his hand drops onto it and the finger snaps it over (the chip's flick)
class FlickAt extends Act {
  constructor(a, o) { super(a, o, 1.0); this.tag = 'flick'; this.peak = null; this.spot = o.at || null; }
  run(t, add) {
    const a = this.a; if (this.spot) a.look('point', -1, 0.2, 0, this.spot);
    if (this.spot && t < 0.95) this.arm(-1, 'chipFlick', 'fk', { at: this.spot });
    this.face(t < 0.5 ? 'smirk' : 'grin', { lift: 0.4, open: 0.3 });
  }
}
// a seed from the bowl, flicked at the one who is eating (social.js flies the seed)
class Seed extends Act {
  constructor(a, o) { super(a, o, 1.7); this.tag = 'seed'; this.peak = [0.8, 1.5]; this.bowl = o.bowl || null; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.2, this.main, 0.3), at = this.at(v);
    if (t < 0.75) a.look('point', -1, 0.3, 0, this.bowl); else this.eyes(v);
    this.aim(add, t < 0.75 ? -1 : v, { k: e, kb: e * 0.5, open: 0.5, body: 0.6, pitch: t < 0.75 ? 0.2 : 0 });
    if (t < 0.8) this.arm(-1, 'seedPinch', 'sp', { at: this.bowl }); else if (t < 1.5) this.arm(-1, 'seedFlick', 'sf', { at });
    this.face(t < 0.8 ? 'smirk' : 'grin', { lift: 0.5, lid: 0.3, side: this.sideOf(v), open: 0.3 });
    this.flickAt = 0.8 + 0.25; // the seed leaves the hand (social.js reads it)
  }
}
// (the chips round, 21 Dec) a chip from the bowl (o.at, where it stands on this screen) to his mouth, bitten, chewed; o.sad: the bowl is empty: his hand
// stops over it, he looks into it, a pout and a small shake of the head
class ChipEat extends Act {
  constructor(a, o) { super(a, o, o.sad ? 1.6 : 2.0); this.tag = 'chipEat'; this.peak = null; this.bowlAt = o.at || null; this.sad = !!o.sad; }
  run(t, add) {
    const a = this.a, at = this.bowlAt;   // (bowlAt: `at` is Act's own method)
    if (at && (t < 0.5 || this.sad)) a.look('point', -1, 0.3, 0, at); else a.look('pile', -1, 0.3, 0.1);
    this.aim(add, -1, { k: 0.35 * ease(t / 0.3), kb: 0, open: 0.3, pitch: this.sad ? 0.25 : 0.12 });
    if (at && t < (this.sad ? 1.1 : 1.5)) this.arm(-1, 'chipEat', 'ce', { at, sad: this.sad });
    if (this.sad) { this.face('pout', { brow: -0.6, lift: 0.3, lid: 0.3 }); if (t > 0.6) add.hYaw += 0.1 * Math.sin((t - 0.6) * 14) * (1 - ease((t - 0.6) / 0.8)); return; }
    const chew = t > 0.75 && t < 1.9 ? 0.5 + 0.5 * Math.sin((t - 0.75) * 22) : 0;
    this.face(t < 0.7 ? 'smirk' : 'grin', { lift: 0.3, open: t > 0.6 && t < 0.78 ? 0.75 : 0.12 + 0.3 * chew });
  }
}
// the side neighbour's mock-sympathy pat on the victim's shoulder, then the snicker he cannot hold
class Pat extends Act {
  constructor(a, o) { super(a, o, 2.2); this.tag = 'pat'; this.peak = [0.4, 1.8]; this.spot = o.spot || null; }
  run(t, add) {
    const a = this.a, v = this.target, e = env(t, 0.25, this.main, 0.4), sn = win(t, 1.5, this.main, 0.1, 0.3);
    this.eyes(t < 1.5 ? v : -2);
    if (this.spot && this.once('up')) { const o = a.W && a.W.actors[v]; if (o && o.sit) { o.sit.stop(); o.sit.shift('up'); } } // (the one patted sits up: his head was tipped onto that shoulder)
    this.aim(add, t < 1.5 ? v : -2, { k: e, kb: e * 0.6, open: 0.45, body: 0.6, pitch: 0.06 });
    if (t > 0.35 && t < 1.7) { if (this.spot) this.arm(-1, 'shoulderPat', 'pat', { at: this.spot, n: 3 }); else this.arm(-1, mv('patAir', 'dismiss'), 'pa', { at: this.at(v) }); } // (out of reach: there, there, patted in the air)
    if (t < 1.5) this.face('pout', { brow: -0.8, lift: 0.4, lid: 0.25 }); else { laugh(this, t, 0.6 * sn, add); }
  }
}

const NEW = {
  noticed: { sizes: [1], make: (a, o) => new Noticed(a, o) },
  follow: { sizes: [1], make: (a, o) => new Follow(a, o) },
  pointAnswer: { sizes: [1], make: (a, o) => new PointAnswer(a, o) },
  answerWhoMe: { sizes: [1], make: (a, o) => new PointAnswer(a, { ...o, mode: 'whoMe' }) },
  answerSquint: { sizes: [1], make: (a, o) => new PointAnswer(a, { ...o, mode: 'squint' }) },
  answerPointBack: { sizes: [1], make: (a, o) => new PointAnswer(a, { ...o, mode: 'pointBack' }) },
  answerSwat: { sizes: [1], make: (a, o) => new PointAnswer(a, { ...o, mode: 'swat' }) },
  glare: { sizes: [1], make: (a, o) => new Glare(a, o) },
  watching: { sizes: [1], make: (a, o) => new Watching(a, o) },
  killer: { sizes: [1], make: (a, o) => new Killer(a, o) },
  gasp: { sizes: [1], make: (a, o) => new Gasp(a, o) },
  lunge: { sizes: [1], make: (a, o) => new Lunge(a, o) },
  burned: { sizes: [1], make: (a, o) => new Burned(a, o) },
  gloat: { sizes: [1], make: (a, o) => new Gloat(a, o) },
  flinch: { sizes: [1], make: (a, o) => new Flinch(a, o) },
  drenched: { sizes: [1], make: (a, o) => new Drenched(a, o) },
  thumbs: { sizes: [1], make: (a, o) => new Thumbs(a, o) },
  patAir: { sizes: [1], make: (a, o) => new Pat(a, { ...o, spot: null }) },
};
// the ones that need a prop or a spot only run where they are given one (the checks give none: skipped)
const PROPS = {
  swig: { sizes: [1], needs: 'swig', make: (a, o) => new Swig(a, o) },
  drinkHold: { sizes: [1], needs: 'swig', make: (a, o) => new DrinkHold(a, o) },
  showHold: { sizes: [1], needs: 'swig', make: (a, o) => new ShowHold(a, o) },
  phoneUp: { sizes: [1], make: (a, o) => new PhoneUp(a, o) },   // (the phone round: a phone up at his face, phone-use.js)   // (the table-life round: a spinner spun, a lighter lit, shown in front of him)   // (the glass fix: held while his right button is)
  flickAt: { sizes: [1], needs: 'chipFlick', make: (a, o) => new FlickAt(a, o) },   // (the glass fix: a glass flicked over)
  pourHold: { sizes: [1], needs: 'pour', make: (a, o) => new PourHold(a, o) },   // (the drinks round: the rakija bottle poured)
  toastHold: { sizes: [1], needs: 'toast', make: (a, o) => new ToastHold(a, o) },   // (the drinks round: a glass raised toward somebody, živeli)
  seed: { sizes: [1], needs: 'seedFlick', make: (a, o) => new Seed(a, o) },
  chipEat: { sizes: [1], needs: 'chipEat', make: (a, o) => new ChipEat(a, o) },   // (the chips round)
  pat: { sizes: [1], needs: 'shoulderPat', make: (a, o) => new Pat(a, o) },
};
Object.assign(NEW, gestureActs(K)); Object.assign(PROPS, jointActs(K));
return { NEW, PROPS };
}

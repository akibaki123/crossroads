// THE SMALL NOISES OF PEOPLE AND THE PLACE (22 Dec; his 03:30 "there is no variations in the sounds between these peoples", his 21 Dec 23:13 "it just fires off
// randomly. It feels stupid"). Everything here is seen before it is heard, and all of it waits for his picks: while there is no recording of a thing (audio.has)
// neither its sound nor its act happens, so the table is as it was.
//   idle      a sneeze, a sniff, a throat cleared, a chair that creaks as somebody leans back: ONE A MINUTE at the most at the whole table, never while
//             somebody talks or a voice is heard, never the one whose turn it is, never a friend's person (his mouth is his own)
//   drunk     a hiccup from whoever is Drunk (drunk.js's stage), a jolt through the whole body
//   Gramps    nodding off (acts.js Stall), face down, or over a joint: a snore
//   rolling   somebody else's hands on a joint (joint-acts.js RollHold): the grinder, the paper, the lick (his own are roll.js's, by what his mouse does)
//   the room  the cat's purr while it sleeps, its meow when it stretches or jumps, the dog's breath with his chest, the clock, the stove, the room itself; at the
//             stadium the ground far away
// A person's noise goes through view.onVoice like every other voice (sound-director.js); its answer, how long until the loudest moment, is when the body jolts.
import { Act } from './acts.js';
import { SOUSE } from '../drunk.js';
import { hash } from './actor.js';
import { rng } from './gfx.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const WOMEN = new Set(['mica', 'cica', 'seka']), mw = (n, a) => n + (WOMEN.has(a.id) ? '_f' : '_m');
export const LIFE = { FIRST: 40, GAP: 60, MORE: 50, QUIET: 1.2, HICCUP: [20, 45], SNORE: 9, MEOW: 45, DOG: 22, TILT: 0.028, ASK: 0.3 };
const IDLE = [['sniff', 3], ['throat', 3], ['chair', 3], ['sneeze', 1.5]];
const ROLL = { grind: 'grinder', paper: 'paper', roll: 'paper', lick: 'lick' };

// one noise out of a body: AT the frame it starts, then the jolt on its loudest moment (the act's own clock may run slow, so the moments are the actor's seconds)
class Noise extends Act {
  constructor(a, o, dur, at) { super(a, o, dur); this.life = o.life; this.at0 = at; this.hitAt = Infinity; this.tag = 'small'; }
  sound(kind) { if (this.t < this.at0 || !this.once('snd')) return; const s = this.life.voice(this.a, this, kind); this.hitAt = this.a.T + (Number.isFinite(s) ? s : 0.1); }
  get since() { return this.a.T - this.hitAt; }                          // s since the loudest moment (negative before it)
  jolt(k) { if (this.since >= 0 && this.once('jolt')) for (const [key, amp] of Object.entries(k)) this.kick(key, amp); }
}
class Sneeze extends Noise {   // the head goes back, the eyes shut, the hand comes up; then all of him forward
  constructor(a, o) { super(a, o, 2.3, 0.6); }
  run(t, add) {
    const up = ease(t / 0.6); this.sound('sneeze'); const u = this.since, gone = u >= 0 ? Math.exp(-u * 3.2) : 0, back = u < 0 ? up : 0;
    add.hPitch += -0.3 * back + 0.42 * gone; add.lean += -0.07 * back + 0.16 * gone; add.shrugL += 0.03 * (back + gone); add.shrugR += 0.03 * (back + gone);
    this.jolt({ bounce: 0.014, hPitch: 0.08 }); if (t > 0.25 && !(u > 0.7)) this.arm(-1, 'cover', 'cv');
    if (u < 0) this.face('aw', { open: 0.25 + 0.5 * up, lift: 0.7 * up, lid: 0.3 + 0.4 * up }); else if (u < 0.35) this.face('grit', { brow: 0.4, open: 0.6, lid: 0.7 }); else this.face('wobble', { lift: 0.2, lid: 0.3 });
    this.a.squeeze = u > -0.12 && u < 0.4 ? 1 : 0;
  }
}
class Sniff extends Noise {   // the nose up with it, and down
  constructor(a, o) { super(a, o, 1.1, 0.18); }
  run(t, add) { this.sound('sniff'); const u = this.since, k = ease((t - 0.1) / 0.25) * (1 - ease((u - 0.1) / 0.4)); add.hPitch -= 0.1 * k; add.shrugL += 0.012 * k; add.shrugR += 0.012 * k; this.jolt({ hPitch: -0.03 }); this.face('pressed', { lift: 0.25 * k, lid: 0.3, asym: 0.4 }); }
}
class Throat extends Noise {   // a fist's worth of manners in front of the mouth, the chin down
  constructor(a, o) { super(a, o, 1.8, 0.5); }
  run(t, add) {
    const k = ease(t / 0.4) * (1 - ease((t - 1.3) / 0.4)); this.sound('throat'); add.hPitch += 0.12 * k; add.lean += 0.03 * k; this.jolt({ hPitch: 0.05, bounce: 0.006 });
    if (t > 0.1 && t < 1.35) this.arm(-1, 'cover', 'cv'); this.face('grit', { brow: 0.2, lid: 0.35, open: 0.3 });
  }
}
class Hiccup extends Noise {   // it takes him: up off the seat a hair, the eyes wide, the mouth popped open
  constructor(a, o) { super(a, o, 0.9, 0.02); }
  run(t, add) { this.sound('hiccup'); const u = this.since, k = u >= 0 ? Math.exp(-u * 7) : 0; this.jolt({ bounce: 0.024, shrugL: 0.03, shrugR: 0.03, hPitch: -0.07 }); add.hPitch -= 0.06 * k; this.a.pop = 1 + 0.16 * k; this.face(u < 0 ? 'pressed' : 'o', { open: 0.3 + 0.5 * k, lift: 0.8 * k }); }
}
const ACT = { sneeze: Sneeze, sniff: Sniff, throat: Throat };

export function createLife(view) {
  const L = { log: [], last: -999, next: LIFE.FIRST, n: 0, kind: '' }, tilt = [], hic = [], roll = [], snore = { t: -99 };
  let ask = 0, mood = 'sleep', meowT = -99, dogT = -99, breath = 1;
  const A = () => view.audio, has = (n) => { const a = A(); return !!(a && a.has && a.has(n)); };
  const pan = (s) => (view.things && view.things.panOf ? view.things.panOf(s) : 0);
  const play = (n, o) => { L.log.push({ T: view.T, n, who: o && o.seat != null && view.actors[o.seat] ? view.actors[o.seat].id : null }); try { return A().play(n, o); } catch (e) { return undefined; /* sound is optional */ } };
  L.voice = (a, act, kind) => { L.log.push({ T: view.T, n: kind, who: a.id }); if (!view.onVoice) return undefined; try { return view.onVoice({ T: view.T, who: a.seat, cast: a.id, kind, size: 1, word: null, feeling: null, beat: act }); } catch (e) { return undefined; /* sound is optional */ } };
  // nobody talks, nobody is about to, no voice is in the air
  L.quiet = () => { const t = view.talk, a = A(); return !(a && a.voiceOn) && !(t && (t.cur || t.due.length || view.T - t.endAt < LIFE.QUIET)); };
  const free = (a) => a && (!a.act || a.act.ended) && !a.task && !(a.drunk && a.drunk.out);
  const does = (a, C) => { const act = new C(a, { life: L, seed: 1 + L.n, size: 1 }); a.act = act; act.pri = 0.6; return act; };
  // left or right on this screen and how far, of a thing in the room
  function where(o) { const c = view.camera; if (!c || !o) return { pan: 0, dist: 2 }; o.updateWorldMatrix(true, false); const m = o.matrixWorld.elements, e = c.matrixWorldInverse.elements, x = e[0] * m[12] + e[4] * m[13] + e[8] * m[14] + e[12], y = e[1] * m[12] + e[5] * m[13] + e[9] * m[14] + e[13], z = e[2] * m[12] + e[6] * m[13] + e[10] * m[14] + e[14]; return { pan: clamp(x / Math.max(0.5, Math.hypot(x, z)) * 0.8, -0.8, 0.8), dist: Math.hypot(x, y, z) }; }

  function people() {
    const T = view.T, s = view.snap; if (!s || s.phase !== 'play' || s.pause) return;
    for (const a of view.actors) {
      if (!a) continue; const i = a.seat, act = a.act && !a.act.ended ? a.act : null;
      // the chair on its way back
      const was = tilt[i] ?? 0, now = a.p.tilt; tilt[i] = now;
      if (was < LIFE.TILT && now >= LIFE.TILT && has('chair') && T - L.last >= LIFE.GAP && L.quiet()) { L.last = T; L.next = Math.max(L.next, T + LIFE.GAP); play('chair', { seat: i, pan: pan(i), gain: 1 }); }
      // Gramps, asleep
      if (a.id === 'deda' && !a.human && has('sleep') && L.quiet()) {
        const nod = act && act.constructor.name === 'Stall' && act.size <= 2 && act.t > 0.7, gone = (a.drunk && a.drunk.out && a.drunk.k > 0.95) || (act && act.tag === 'rolling' && act.still > 2.7);
        if (nod ? !act.snored && T - snore.t > 5 : gone && T - snore.t > LIFE.SNORE) { if (nod) act.snored = true; snore.t = T; L.voice(a, act || { who: i }, 'sleep'); }
      }
      // a hiccup
      const lv = a.drunk && !a.drunk.out ? a.drunk.lv || 0 : 0;
      if (lv < SOUSE.STAGES[3]) hic[i] = null; else if (has(mw('hiccup', a))) { const r = rng(hash('hic', i, L.n)); hic[i] = hic[i] ?? T + 3 + 6 * r(); if (T >= hic[i] && free(a) && L.quiet()) { L.n++; hic[i] = T + LIFE.HICCUP[0] + (LIFE.HICCUP[1] - LIFE.HICCUP[0]) * r(); does(a, Hiccup); } }
      // hands on a joint
      if (act && act.tag === 'rolling' && act.on) hands(i, act.s, T);
    }
    // one small thing now and then
    if (T < L.next || T - L.last < LIFE.GAP) return; if (!L.quiet()) { L.next = T + 0.7; return; }
    const r = rng(hash('life', L.n, s.round || 0)), can = view.actors.filter((a) => free(a) && !a.human && !a.remoteOn && a.seat !== s.turn && !(a.pointAt >= 0)), list = [];
    for (const [k, w] of IDLE) { if (k === L.kind) continue; const l = can.filter((a) => (k === 'chair' ? has('chair') && a.sit && a.sit.name !== 'back' && a.sk && a.sk.rock >= 1 && !a.edgeOut : has(mw(k, a)))); if (l.length) list.push([k, w, l]); }
    if (!list.length) { L.next = T + 3; L.kind = ''; return; }
    let x = r() * list.reduce((q, e) => q + e[1], 0), e = list[0]; for (const q of list) { x -= q[1]; if (x <= 0) { e = q; break; } }
    L.n++; L.kind = e[0]; if (e[0] !== 'chair') L.last = T; L.next = T + LIFE.GAP + LIFE.MORE * r(); const who = e[2][Math.floor(r() * e[2].length)];
    if (e[0] === 'chair') who.sit.shift('back'); else does(who, ACT[e[0]]);   // (sit.js: back in the chair, on its two legs, the arm over it; the creak comes as it tilts, above)
  }
  function hands(seat, step, T) { const n = ROLL[step]; if (!n || !has(n) || T < (roll[seat] || 0)) return; roll[seat] = T + (n === 'lick' ? 1.1 : 0.5); play(n, { seat, pan: pan(seat) }); }   // (asked for again while it goes on: one at a time, audio.js)

  function place(dt) {
    const a = A(), f = view.stadium, S = f && f.id === 'soba' && f.parts ? f.parts.S : null, T = view.T;
    if (S) {
      const m = S.catMood || 'sleep', cat = S.cur && S.cur.cat && S.cur.cat.obj;
      if (m !== mood) { mood = m; if (cat && (m === 'stretch' || m === 'startle') && T - meowT > LIFE.MEOW && has('cat_meow') && L.quiet()) { meowT = T; play('cat_meow', where(cat)); } }
      const dog = S.free && S.free['free:b2'], D = dog && dog.on && dog.obj && dog.obj.userData;
      if (D && D.breath != null) { if (D.asleep && breath < 0.12 && D.breath >= 0.12 && T - dogT > LIFE.DOG && has('dog')) { dogT = T; play('dog', where(dog.obj)); } breath = D.breath; }
    }
    if ((ask -= dt) > 0 || !a || !a.bed) return; ask = LIFE.ASK;
    if (!S) { a.bed('far_stadium'); return; }
    a.bed('room'); const c = S.cur || {}; if (c.clock) a.bed('clock', where(c.clock.obj)); if (c.stove) a.bed('stove', where(c.stove.obj)); if (c.cat && c.cat.obj && mood === 'sleep') a.bed('cat_purr', where(c.cat.obj));
  }
  // last thing of every frame, after everything is placed (view/index.js)
  L.update = (dt) => { if (!(dt > 0) || !A() || !A().has) return; people(); place(dt); if (L.log.length > 400) L.log.splice(0, 200); };
  return L;
}

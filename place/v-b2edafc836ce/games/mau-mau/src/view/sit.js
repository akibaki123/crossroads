// How somebody sits when nothing is happening to him (the looks round 2, "how the people move"): the way real people sit at a card table for two
// hours. Pure math like actor.js, which owns one of these (a.sit) and asks it every frame; the rig check and the acts check run it.
//   1. POSTURES: a way of sitting held for 6 to 16 s, each of the twelve with his own favourites (LIKES): forearms on the table, chin in the hand,
//      cheek on the fist, slid down in the chair, back with the arm over it, off on one hip, a hand flat on the cloth. Getting from one to another is
//      a move with weight: he gathers himself, lifts a little off the seat, lands in the new one and breathes out.
//   2. FIDGETS: a second or two of something, by who he is: a scratch, the moustache, the glasses, the cap, a neck rolled, a stretch with a yawn,
//      a sigh, the fingers drumming, the cards tapped straight on the table.
//   3. HIS TURN: a bot thinks for 4 to 6 s: his hand goes to the fan, over one card, another, starts to pull one, thinks better of it, a look at the pile.
//   4. THE EMPTY HAND: with no cards the hand that holds the fan lies on the table (it used to stay up where a fan would be, palm to the sky, like a
//      waiter's: his 22 Dec).
// Nothing here says anything about his cards: the card his fingers stop at is picked by dice.
// It only ever takes a hand that lies at rest or that it placed itself (own): an act, a card, a thing in the hand, a friend's streamed hand win.

import { TABLE_Y, TABLE_R } from './rig.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const win = (t, a, b, i, o) => ease((t - a) / i) * (1 - ease((t - (b - o)) / o));

// a way of sitting: the body (as the pose's channels) and where the free hand is
export const POSTURES = {
  up: { lean: 0.02, hand: 'rest' },
  in: { lean: 0.17, shrug: 0.008, hPitch: -0.03, hand: 'forearm' },                       // both elbows in the game
  chin: { lean: 0.12, side: -0.03, hPitch: 0.03, hand: 'chin' },                            // chin in the hand, the elbow on the table
  cheek: { lean: 0.1, side: -0.1, hRoll: -0.17, hYaw: 0.05, hand: 'cheek' },                // the head's whole weight on a fist
  slouch: { lean: -0.17, z: 0.03, bounce: -0.012, hPitch: 0.1, shrug: -0.008, hand: 'knee' }, // slid down
  back: { lean: -0.12, tilt: 0.045, side: -0.03, hand: 'chairback' },                       // the arm over the chair's back, the chair on two legs
  askew: { lean: -0.03, side: 0.1, x: 0.018, twist: 0.1, hRoll: -0.07, hand: 'rest' },      // all his weight on one hip
  askewR: { lean: 0.07, side: -0.11, x: -0.02, twist: -0.08, hRoll: 0.06, hand: 'forearm' },
  hold: { lean: 0.05, hand: 'grip' },                                                       // a fist on the table's edge
};
// who sits how (by temper; the numbers are chances)
const LIKES = {
  fuse: { up: 2, in: 4, hold: 3, askewR: 1 }, ruthless: { up: 4, in: 2, chin: 3 }, cocky: { back: 5, slouch: 2, askew: 2, askewR: 1 },
  heavy: { slouch: 3, in: 4, hold: 2, askew: 2 }, neat: { up: 6, chin: 2, hold: 1 }, twitch: { up: 2, in: 2, askew: 2, askewR: 2, cheek: 1, chin: 1 },
  pedant: { up: 3, chin: 4, in: 1 }, loud: { in: 3, back: 3, hold: 1, askew: 1 }, deadpan: { slouch: 4, cheek: 4, chin: 1 },
  doze: { slouch: 3, cheek: 4, in: 1 }, metal: { slouch: 4, askew: 2, askewR: 1, in: 1 }, drama: { chin: 2, back: 2, askew: 2, askewR: 1, cheek: 1 },
};
const WIDE = new Set(['gaga', 'kum', 'baja', 'zile']), OUT = new Set(['stretch', 'drum', 'cap']);
const PACE_OF = { twitch: 0.5, heavy: 1.5, doze: 1.6, neat: 1.3, fuse: 0.8 };
// [name, chance] by temper; `any` for everyone. The rakija glass, the phone and the like are the gimmicks' business
const FIDGETS = {
  any: [['sort', 3], ['tapfan', 1.6], ['scratch', 1], ['sigh', 1.2], ['shoulders', 1], ['nose', 0.6]],
  fuse: [['stache', 3], ['knuckles', 2]], ruthless: [['glasses', 3]], cocky: [['neck', 2], ['stretch', 1]], heavy: [['yawn', 2], ['sigh', 2]], neat: [['sort', 5], ['collar', 2]],
  twitch: [['drum', 5], ['cap', 2]], pedant: [['glasses', 4], ['count', 1]], loud: [['stretch', 2], ['drum', 1]], deadpan: [['phone', 2], ['yawn', 1]],
  doze: [['yawn', 4], ['stache', 2], ['cap', 1]], metal: [['neck', 3], ['drum', 2]], drama: [['stache', 3], ['collar', 1], ['stretch', 1]],
};
const LEN = { sort: 3.4, tapfan: 1.7, scratch: 2.0, sigh: 2.2, shoulders: 1.9, nose: 1.4, stache: 2.4, knuckles: 1.8, glasses: 1.3, neck: 2.8, stretch: 3.4, yawn: 2.8, collar: 1.6, wriggle: 2.6, drum: 3.2, cap: 1.7, count: 1.8, phone: 2.8 };
export const FIDGET_NAMES = Object.keys(LEN);
const NEVER = 1e8, CRAMPED = new Set(['rest', 'forearm', 'grip', 'fanPick', 'drum', 'chin', 'cheek']);

export class Sit {
  constructor(a) {
    this.a = a; this.name = 'up'; this.cur = { lean: 0, side: 0, twist: 0, x: 0, z: 0, bounce: 0, tilt: 0, hPitch: 0, hYaw: 0, hRoll: 0, shrug: 0 };
    if (a.edgeOut) this.cur.side = -0.055 * a.edgeOut;
    this.from = { ...this.cur }; this.to = { ...this.cur }; this.u = 1; this.moveT = 9; this.moveD = 1; this.k = 1; this.amp = 0;
    this.P = {}; this.LP = {}; this.free = 0; this.wait = 0.5; this.fid = null; this.think = null; this.turnT = 0; this.lift = null; this.jx = 0; this.lt = 0; this.elb = 0; this.full = false; this.sqAt = 0;
  }
  // may the free hand be taken by the idle life now?
  handFree() {
    const a = this.a, A = a.arms[1];
    return a.nextFidget < NEVER && !a.act && !a.task && !a.remoteOn && !a.pileMove && !a.gripShape && !(a.pointAt >= 0) && (A.mode === 'rest' || A.P === this.P);
  }
  hand(mode, o = null, antic = 0.25) {
    const a = this.a, A = a.arms[1]; if (A.tight > 0.35 && A.mode !== 'knee') { this.lap = a.T + 7; A.tight = 0; } if (this.lap > a.T && CRAMPED.has(mode)) mode = 'knee';   // (round 3: no room for that arm there: his lap for a while)
    if (mode === 'knee' && this.lap > a.T && this.onBelly) mode = 'belly';   // (his lap or his belly)
    if (o) Object.assign(this.P, o);
    if (A.mode === mode && A.P === this.P) return;
    if (A.mode === 'chairback' && mode !== 'rest') { mode = 'rest'; this.free = 0; this.wait = 0.9; this.fid = null; } // (from behind the chair the arm comes round to the table first: straight to his face or his cards it folded shut past its own shoulder)
    a.setMove(-1, mode, this.P, antic);
  }
  pick(list) { let s = 0; for (const [, w] of list) s += w; let r = this.a.rnd() * s; for (const [n, w] of list) if ((r -= w) < 0) return n; return list[0][0]; }

  // somebody close on both sides of him?
  between(L) {
    const a = this.a, m = a.seatInv.elements; let l = false, r = false;
    for (const b of L) { if (!b || b === a) continue; const x = (b.k.sh[0].x + b.k.sh[1].x - a.k.sh[0].x - a.k.sh[1].x) / 2, z = (b.k.sh[0].z + b.k.sh[1].z - a.k.sh[0].z - a.k.sh[1].z) / 2; if (x * x + z * z > 0.74) continue; if (x * m[0] + z * m[8] > 0) l = true; else r = true; }
    return l && r;
  }
  // a new way of sitting (name: that one; else by who he is and how the game goes for him)
  shift(name = null) {
    const a = this.a, tm = a.spec.temper, L = LIKES[tm] || LIKES.fuse, st = a.stand, dz = a.drunk ? a.drunk.lv || 0 : 0;
    if (!name) {
      const list = []; for (const n in L) { let w = L[n]; if (n === this.name) w *= 0.15; if (a.edgeOut && (n === 'cheek' || n === 'chin')) w *= 0.45; if (st > 0 && (n === 'back' || n === 'slouch')) w = w * 2 + 1; if (st < 0 && (n === 'in' || n === 'chin' || n === 'cheek')) w = w * 1.6 + 1; if (dz > 2.8 && (n === 'cheek' || n === 'in')) w = w * 2 + 2; if ((a.stoned || 0) > 0.5 && n === 'slouch') w = w * 2 + 3; list.push([n, w]); }
      name = this.pick(list);
    }
    const p = POSTURES[name], j = () => 0.8 + 0.4 * a.rnd(), ln = a.spec.lean || 1;
    this.name = name; Object.assign(this.from, this.cur);
    for (const k in this.to) this.to[k] = (p[k] || 0) * j() * (k === 'lean' || k === 'side' || k === 'twist' ? 0.6 + 0.4 * ln : 1);
    this.to.side += (a.rnd() - 0.5) * 0.05; this.to.twist += (a.rnd() - 0.5) * 0.08; this.to.x += (a.rnd() - 0.5) * 0.02;
    if (a.edgeOut) { const out = a.edgeOut, t = this.to; if (t.side * out > 0) t.side *= 0.3; t.side -= 0.055 * out; if (t.x * out > 0) t.x = 0; if (t.lean < 0) t.lean *= 0.45; t.tilt *= 0.4; } // (at the edge of the picture: never out of it)
    this.u = 0; this.moveT = 0; this.moveD = 0.75 + 0.35 * a.rnd() + (tm === 'heavy' || tm === 'doze' ? 0.45 : 0);
    let d = 0; for (const k of ['lean', 'side', 'twist']) d += Math.abs(this.to[k] - this.from[k]); this.amp = clamp(d / 0.3, 0.25, 1);
    a.nextShift = a.T + (6 + 9 * a.rnd()) * (PACE_OF[tm] || 1);
      }
  fidget(name = this.next || null) {
    this.next = null;
    const a = this.a, tm = a.spec.temper;
    if (!name) { let list = FIDGETS.any.concat(FIDGETS[tm] || []).filter(([n]) => n !== this.last); if (this.full) { list = list.filter(([n]) => !OUT.has(n)); if (this.last !== 'wriggle') list.push(['wriggle', 5]); } name = this.pick(list); }
    this.last = name; this.fid = { n: name, t: 0, T: LEN[name] * (0.9 + 0.25 * a.rnd()), r: a.rnd(), s: a.rnd() < 0.5 ? 1 : -1 };
    a.nextFidget = a.T + this.fid.T + (3 + 6 * a.rnd()) * (PACE_OF[tm] || 1);
  }
  stop() { if (this.fid) { this.fid = null; } this.think = null; }

  // every frame, before the springs: adds the way he sits to the targets tg
  update(dt, W, tg) {
    const a = this.a, T = a.T, C = this.cur, busy = !!(a.act && !a.act.ended), A1 = a.arms[1];
    if (T >= this.sqAt && W && W.actors) { this.sqAt = T + 0.5; this.full = WIDE.has(a.id) && this.between(W.actors); }   // (a big one squeezed in between two)
    // in a reaction the way he sat gives way to it, and comes back after
    this.k += ((busy || a.pointAt >= 0 || (A1.mode !== 'rest' && A1.mode !== 'task' && A1.P !== this.P) ? 0.3 : a.task ? 0.6 : 1) - this.k) * (1 - Math.exp(-dt * 5));
    if (a.nextShift >= NEVER) { for (const c in C) C[c] *= Math.exp(-dt * 6); this.u = 1; this.moveT = 9; this.name = 'up'; this.elb = 0; } // (the clocks stopped, as the checks and the menu do: he sits plainly)
    if (T > a.nextShift && !busy && !a.task) this.shift();
    // the move itself: gather (0..0.3), up off the seat a hair and over, land, breathe out
    if (this.u < 1) {
      this.moveT += dt; const m = this.moveT / this.moveD; this.u = ease((m - 0.18) / 0.62); if (m >= 1) this.u = 1;
      for (const k in C) C[k] = this.from[k] + (this.to[k] - this.from[k]) * this.u;
    } else this.moveT += dt;
    const m = this.moveT / this.moveD, q = this.amp;
    if (m < 1.8) {
      const up = win(m, 0.08, 0.7, 0.25, 0.3), out = win(m, 0.8, 1.8, 0.25, 0.5);
      tg.lean += (0.05 * win(m, 0, 0.45, 0.2, 0.2)) * q; tg.bounce += 0.016 * up * q; tg.shrugL += (0.018 * up - 0.012 * out) * q; tg.shrugR += (0.018 * up - 0.012 * out) * q; tg.hPitch += 0.05 * out * q;
    }
    const k = this.k;
    tg.lean += C.lean * (C.lean > 0 ? 0.55 + 0.45 * k : k); /* (leaning in already, he does not sit back up to react) */ tg.side += C.side * k; tg.twist += C.twist * k; tg.x += C.x * k; tg.z += C.z * k; tg.bounce += C.bounce * k; tg.hPitch += C.hPitch * k; tg.hYaw += C.hYaw * k; tg.hRoll += C.hRoll * k;
    tg.shrugL += C.shrug * k; tg.shrugR += C.shrug * k;
    if (C.tilt > 0.001 && a.sk.rock >= 1) tg.tilt += (C.tilt + 0.014 * Math.sin(T * 1.3 + a.seat)) * k; // (on two legs he keeps his balance)

    // chin or cheek in the hand: he leans in and brings that shoulder round until the elbow is down on the table (as far as a body goes)
    { const o = A1.out, on = (A1.mode === 'chin' || A1.mode === 'cheek') && A1.P === this.P && !busy, r = on ? Math.hypot(o.E.x, o.E.z) : 0;
      if (on && A1.t > 0.5) { const off = r > TABLE_R - 0.03 || o.E.y < TABLE_Y + a.B.armR; this.elb = clamp(this.elb + dt * (off ? 0.7 : o.E.y > TABLE_Y + a.B.armR + 0.05 ? 0.25 : 0), 0, 1); } else if (!on) this.elb *= Math.exp(-dt * 3);
      const q2 = ease(this.elb) * k; tg.lean += 0.17 * q2; tg.twist += 0.24 * q2; tg.side -= 0.03 * q2; tg.hYaw -= 0.16 * q2; tg.hPitch -= 0.1 * q2; }

    // --- the left hand with no cards to hold
    const L = a.arms[0], none = a.count === 0 && !(a.coming > 0);
    if (none && !busy) { this.lt += dt; if (this.lt > 0.35 && L.mode === 'hold') a.setMove(1, this.name === 'slouch' || this.name === 'back' ? 'knee' : a.spec.temper === 'neat' || this.name === 'in' || this.name === 'chin' || this.name === 'cheek' ? 'forearm' : 'rest', (this.LP = { empty: true }), 0.15); }
    else if (!none) { this.lt = 0; if (L.P === this.LP && L.mode !== 'hold') { a.setMove(1, 'hold', {}, 0.15); } }

    // --- the free hand
    // (a hand that went with his words, talk.js: back down when they are said; Doris kept a palm up for 12 s after hers)
    if (a.backTo && a.T > a.backTo) { a.backTo = 0; if (!a.act && !a.task && !a.remoteOn && !a.pileMove && !a.gripShape && !(a.pointAt >= 0) && A1.mode !== 'rest' && A1.P !== this.P) a.setMove(-1, 'rest', {}, 0.15); }
    if (!this.handFree()) { this.free = 0; this.wait = 0.6 + 0.6 * ((a.seat * 0.37 + T * 0.13) % 1); this.stop(); this.unlift(); return; }
    this.free += dt; const settled = this.free > 0.85; // (the hand is down on the table again before it goes anywhere near his face or his cards)
    // his turn: he thinks with his hand (a bot; a person's own hand is his own)
    const mine = W && W.turn === a.seat && !a.human && a.count > 0 && a.count <= 24 && !(a.drunk && a.drunk.out);
    this.turnT = mine ? this.turnT + dt : 0;
    if (mine && settled && this.turnT > 0.45 + 0.4 * ((a.seat * 0.31) % 1)) { if (!this.think) this.startThink(); this.fid = null; this.thinkStep(dt, W, tg); return; }
    this.think = null;
    if (!this.fid && settled && T > a.nextFidget && this.u >= 1 && !(a.drunk && a.drunk.out)) this.fidget();
    if (this.fid) { this.unliftIf(); this.fidStep(dt, tg); return; }
    this.unlift();
    if (a.count > 24) { this.hand('fanTwo', { sort: false }, 0.15); return; }
    if (this.free > this.wait) {
      let h = POSTURES[this.name].hand; if (h === 'chairback' && !a.sk.back) h = 'knee';
      if (a.way && a.way.N[1].stuck && a.way.N[1].mode === h) { this.lap = T + 9; this.onBelly = a.rnd() < 0.4; }   // (round 3: no room for that arm among what stands in front of him: his hand goes to his lap for a while)
      this.hand(h, { tap: false, sort: false, slip: this.slip || 0 }, 0.2);
    }
  }

  // his eyes to something of his own, but not in the first moment somebody starts talking (talk.js hear): he hears him out before he goes back to his cards
  eye(kind, seat, dur, head, pt = null) { const a = this.a, c = a.talk && a.talk.cur; if (c && a.hear === c && a.talk.T - c.t0 < 1.4) return; a.look(kind, seat, dur, head, pt); }
  // --- his turn
  startThink() { const a = this.a; this.think = { t: 0, i: -1, until: 0, u: 0.5, u1: 0.5, pull: 0, n: 0, look: a.rnd() < 0.5 }; }
  thinkStep(dt, W, tg) {
    const a = this.a, Q = this.think, n = a.slots.length; Q.t += dt;
    if (Q.t > Q.until) { // the next card (or a look at the pile, the hand waiting; now and then the chin)
      Q.n++; const r = a.rnd(); Q.k = Q.n > 1 && r < 0.3 ? 'pile' : Q.n > 2 && r < 0.45 ? 'chin' : 'card';
      Q.t0 = Q.t; Q.until = Q.t + (Q.k === 'chin' ? 1.5 : 0.7) + 0.6 * a.rnd() * (a.spec.temper === 'heavy' ? 1.6 : 1);
      if (Q.k === 'card') { let i = Math.floor(a.rnd() * n); if (i === Q.i && n > 1) i = (i + 1) % n; Q.i = i; Q.wants = a.rnd() < 0.6; this.eye('own', -1, Q.until - Q.t + 0.1, 0.6); }
      else this.eye(Q.k === 'pile' ? 'pile' : a.rnd() < 0.5 ? 'pile' : 'seat', (a.seat + 1) % a.n, Q.until - Q.t + 0.1, 0.65);
    }
    const t = Q.t - Q.t0, D = Q.until - Q.t0;
    Q.u1 = n > 1 ? clamp(Q.i, 0, n - 1) / (n - 1) : 0.5; Q.u += (Q.u1 - Q.u) * (1 - Math.exp(-dt * 7));
    const want = Q.k === 'card' && Q.wants ? win(t, 0.35, D, 0.2, 0.15) : 0; Q.pull += (want - Q.pull) * (1 - Math.exp(-dt * 12));
    this.setLift(Q.i, 0.02 * Q.pull);
    tg.lean += 0.05; tg.hRoll += 0.06 * Math.sin(Q.t * 1.1 + a.seat) ; tg.shrugR += 0.008;
    if (Q.k === 'chin') this.hand('chin', { slip: 0 }, 0.15); else this.hand('fanPick', { u: Q.u, pull: Q.pull, over: Q.k === 'pile' ? 1 : 0 }, 0.15);
    const M = a.mood; if (a.T >= M.until || M.sit) { M.sit = true; M.mouth = Q.k === 'chin' ? 'pressed' : Q.pull > 0.5 ? 'pressed' : ''; if (!M.mouth) M.until = 0; else { M.until = a.T + 0.12; M.brow = 0.35; M.lift = 0.1; M.lid = 0.12; M.low = 0.15; M.open = 0.3; M.asym = 0.35; M.mside = 1; } }
  }
  // a card of the fan drawn a little out of it by the fingers (the slot itself: flow.js lays the card there)
  setLift(i, d) {
    this.unlift(); const s = this.a.slots[i]; if (!s || d < 1e-4) return;
    const dx = -Math.sin(s.ang) * d, dy = Math.cos(s.ang) * d; s.x += dx; s.y += dy; this.lift = { s, dx, dy };
  }
  unlift() { const L = this.lift; if (L) { L.s.x -= L.dx; L.s.y -= L.dy; this.lift = null; } }
  unliftIf() { if (this.lift && (!this.fid || this.fid.n !== 'sort')) this.unlift(); }

  // --- a second or two of something
  fidStep(dt, tg) {
    const a = this.a, F = this.fid, M = a.mood; F.t += dt; const t = F.t, T = F.T, e = win(t, 0, T, 0.35, 0.45), on = t < T - 0.35;
    const face = (mouth, o = {}) => { M.sit = true; M.mouth = mouth; M.until = a.T + 0.12; M.brow = o.brow || 0; M.lift = o.lift || 0; M.lid = o.lid || 0; M.low = o.low || 0; M.open = o.open ?? 0.4; M.asym = o.asym || 0; M.mside = 1; };
    const n = a.slots.length;
    switch (F.n) {
      case 'sort': { // a card pulled out, moved over the others, put back
        if (on) this.hand('fanPick', { u: 0.5 + 0.42 * Math.sin(t * 1.5 + F.r * 6), pull: 0.6, over: 0 }, 0.15);
        if (n) this.setLift(Math.round((n - 1) * (0.5 + 0.42 * Math.sin(t * 1.5 + F.r * 6))), 0.012 * e);
        if (a.T >= a.gaze.until - 0.2) this.eye('own', -1, 0.6, 0.6); tg.hPitch += 0.03 * e; break;
      }
      case 'tapfan': a.tapFan = e * Math.max(0, Math.sin(t * 9)); if (!on) a.tapFan = 0; tg.lean += 0.03 * e; break; // the fan knocked straight on the cloth's edge
      case 'scratch': if (on) this.hand('scratch', { s: F.s }); tg.hRoll += 0.1 * e; tg.hPitch += 0.05 * e; face('line', { lid: 0.3, asym: 0.4, lift: 0.2 }); break;
      case 'nose': if (on) this.hand('nose', { yawn: false }); tg.hPitch += 0.06 * e; face('pressed', { lid: 0.35, low: 0.3 }); break;
      case 'stache': if (on) this.hand('stache', {}); tg.hPitch -= 0.05 * e; tg.hYaw += 0.05 * Math.sin(t * 2.2) * e; face('smirk', { lid: 0.3, asym: 0.5, lift: 0.25 }); break;
      case 'glasses': if (on) this.hand('specs', {}); tg.hPitch -= 0.06 * win(t, 0.3, T, 0.2, 0.3); break;
      case 'cap': if (on) this.hand('headhand', {}); tg.hPitch += 0.08 * e; tg.hRoll += 0.05 * Math.sin(t * 7) * e; break;
      case 'collar': if (on) this.hand('collar', {}); tg.hYaw += 0.16 * Math.sin(t * 4) * e; tg.hPitch -= 0.1 * e; tg.shrugL += 0.01 * e; tg.shrugR += 0.01 * e; break;
      case 'knuckles': if (on) this.hand('grip', {}); { const p = win(t, 0.5, 0.8, 0.1, 0.15) + win(t, 1.0, 1.3, 0.1, 0.15); tg.shrugR += 0.03 * p; tg.hRoll -= 0.08 * p; } break;
      case 'drum': if (on) this.hand('drum', {}); tg.hPitch += 0.035 * Math.sin(t * 9.4) * e; break;
      case 'count': if (on) this.hand('fanPick', { u: clamp(t / T, 0, 1), pull: 0.3, over: 0 }, 0.1); this.eye('own', -1, 0.3, 0.6); face('open', { open: 0.15 + 0.2 * Math.abs(Math.sin(t * 8)) }); break;
      case 'phone': if (on) this.hand('phone', {}); this.eye('point', -1, 0.3, 0.6, a.arms[1].out.G); tg.hPitch += 0.08 * e; break;
      case 'shoulders': { const p = t * 5; tg.shrugL += 0.028 * e * Math.max(0, Math.sin(p)); tg.shrugR += 0.028 * e * Math.max(0, Math.sin(p - 0.9)); tg.twist += 0.07 * Math.sin(p * 0.5) * e; tg.hRoll += 0.07 * Math.sin(p * 0.5 + 1) * e; break; }
      case 'wriggle': { // squeezed in, he works himself some room: hips, one shoulder, the other; whoever sits beside him feels it; it changes nothing, and he lets the air out
        const p = t * 6.5, w = win(t, 0.1, 1.7, 0.2, 0.3), o = win(t, 1.6, T, 0.2, 0.5); tg.twist += 0.13 * Math.sin(p) * w; tg.x += 0.012 * Math.sin(p) * w; tg.shrugL += 0.035 * w * Math.max(0, Math.sin(p)) - 0.02 * o; tg.shrugR += 0.035 * w * Math.max(0, -Math.sin(p)) - 0.02 * o; tg.bounce += 0.012 * Math.abs(Math.sin(p)) * w; tg.hPitch += 0.08 * o;
        const h = Math.floor(p / Math.PI); if (w > 0.5 && h !== F.h) { F.h = h; for (const b of (a.W && a.W.actors) || []) { if (!b || b === a) continue; const dx = b.k.hc.x - a.k.hc.x, dz = b.k.hc.z - a.k.hc.z; if (dx * dx + dz * dz > 0.74) continue; const m = b.seatInv.elements; b.sp.side.v += (dx * m[0] + dz * m[8] > 0 ? -1 : 1) * 0.22 * (h % 2 ? 1 : 0.6); b.sp.hRoll.v += 0.3 * (h % 2 ? 1 : -1); } }
        if (w > 0.2) face('pressed', { brow: 0.4, lid: 0.25 }); else if (o > 0.1) face('o', { open: 0.25, lid: 0.3 }); break; }
      case 'neck': { const p = (t / T) * 2 * Math.PI * F.s; tg.hRoll += 0.3 * Math.sin(p) * e; tg.hPitch += 0.2 * (0.5 - 0.5 * Math.cos(p)) * e; tg.shrugL -= 0.012 * e; tg.shrugR -= 0.012 * e; face('pressed', { lid: 0.75 }); break; }
      case 'sigh': { const i = win(t, 0, 1.0, 0.7, 0.3), o = win(t, 0.9, T, 0.3, 0.7); tg.shrugL += 0.028 * i - 0.016 * o; tg.shrugR += 0.028 * i - 0.016 * o; tg.lean += -0.05 * i + 0.05 * o; tg.hPitch += -0.06 * i + 0.1 * o; if (o > 0.1) face('o', { open: 0.25, lid: 0.25 }); break; }
      case 'yawn': { const y = win(t, 0.3, 2.1, 0.6, 0.5); tg.hPitch -= 0.2 * y; tg.lean -= 0.07 * y; tg.shrugL += 0.03 * y; tg.shrugR += 0.03 * y; if (on) this.hand('nose', { yawn: true }); if (y > 0.15) { face('laugh', { open: 0.95 * y, lift: 0.7, lid: 0.2 }); a.squeeze = Math.max(a.squeeze, y > 0.6 ? 1 : 0); } break; }
      case 'stretch': { const y = win(t, 0.2, 2.8, 0.7, 0.6); tg.lean -= 0.2 * y; tg.hPitch -= 0.14 * y; tg.twist += 0.1 * F.s * Math.sin(t * 2) * y; if (t > 0.1 && t < 2.5) this.hand('cheer', { shape: 'fist', f: 1.5, wide: 0.55, high: 0.75, slow: true }, 0.1); else this.hand('rest', {}); if (y > 0.2) { face('laugh', { open: 0.7 * y, lift: 0.4 }); a.squeeze = Math.max(a.squeeze, y > 0.5 ? 1 : 0); } break; }
      default: break;
    }
    if (t >= T) { a.tapFan = 0; this.fid = null; this.unlift(); this.free = 0; this.wait = 0.55; this.hand('rest', {}, 0.1); }
  }
}

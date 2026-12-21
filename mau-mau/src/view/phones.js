// THE PHONES, ANYONE'S (19 Dec, his 00:02: "put it so other people can use other peoples phones"). The table's two lit phones (shared-layout.js
// `phone`, `phoneB`; the switched-off `phoneC` keeps its own battery alert) are anyone's to pick up:
//   - he clicks one: his hand takes it off the table (one across the table, farFrom, slides over the cloth to him first, as the joint and the
//     cigar do), holds it up and reads its message for 2.5 s (his 18 Dec 01:02), and it goes back exactly where it lay;
//   - every other screen sees his character take that very phone (the table's own mesh leaves the cloth for his hand: never two phones, never two
//     hands on one), hold it up with its screen lit and the same message (it travels as its number), and put it back; the one the phone lies by
//     notices (a jerk of the head and a glare at whoever took it, now and then a line);
//   - a phone in somebody's hand is nobody else's (engine.js PHONE): a grab is shown on a screen only once the engine has taken it (his own too:
//     his hand leans toward it while the host answers), and a refused one gets the "not now", two quick knocks of his knuckle on it.
// Every length here is the engine's (PHONE: SLIDE, TAKE, HOLD, BACK), so every screen's picture ends inside the time the engine holds it.
// Methods mixed into Gimmicks (gimmicks.js); pure three.js, no DOM.

import * as THREE from 'three';
import { thingInHand } from './grips.js';
import { TABLE_Y } from './rig.js';
import { MOVES } from './moves.js';
import { PHONE } from '../engine.js';
import { phoneSide } from './shared-layout.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _a = new V(), _b = new V(), _c = new V(), _m = new THREE.Matrix4(), _q = new Q(), _e = new THREE.Euler(), PH = { pos: new V(), quat: new Q(), scale: 1 };
export const PHONE_IDS = PHONE.IDS;
export const PHONE_T = {
  WAIT: 4,         // his hand gives up waiting for the host's answer after this long (it comes in one round trip)
  ARM_WAIT: 1.2,   // on another screen, a taker whose hand is busy with a card gets this long; then the phone lights where it lies instead
  MSG0: 0.55, MSG1: 3.05, // the message on its screen, from the lift (2.5 s, his 01:02; the same as his own hold's STEPS.phone)
  BIG: 1.5,        // a phone in somebody's hand is drawn this much bigger (it has to read from across the table)
  UP: 0.06,        // held by its lower half: its middle this far above his grip (up the screen), clear of the cards in his other hand
};
const PRI = 3.5; // an act's priority: a grab outranks a laugh or a look (the engine has taken it: it must be seen)
const dice = (seed) => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---- the arm move: the hand down to a phone lying at P.at (to take it, and to put it back)
MOVES.phoneTake = MOVES.phoneTake || function (A, s, t, P, o) {
  const S = A.k.sh[s > 0 ? 0 : 1], r = A.B.reach * 0.97;
  o.grip.copy(P.at); o.grip.y += 0.03;
  const d = o.grip.distanceTo(S); if (d > r) o.grip.sub(S).multiplyScalar(r / d).add(S); // (out of reach: as far as it goes, toward it)
  o.dir.copy(P.at).sub(S); o.dir.y = 0; o.dir.normalize(); o.dir.y = -0.7; o.dir.normalize();
  A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
  A.dv('seat', s * 0.7, -0.6, -0.2, o.pole);
  o.shape = 'open'; o.raise = false; o.k = 2.6;
};

// ---- his own hand's parts (gimmicks.js SETUPS / STEPS / ENDS)
export function phoneSetups(SETUPS, STEPS, ENDS, DUR) {
  // the host is asked: his hand leans toward the phone a little and waits
  SETUPS.phonewait = (gm, P) => {
    P.shape = 'open'; P.nudgeOnly = (g, o, P2, ax) => { const k = sm(0, 0.25, P2.t); for (const J of [o.W, o.F]) J.addScaledVector(ax.fw, 0.012 * k).addScaledVector(ax.up, -0.006 * k); };
  };
  // a phone across the table slides over to him (the hand stays where it is meanwhile)
  SETUPS.phoneslide = (gm, P) => { P.shape = 'open'; P.nudgeOnly = () => {}; };
  ENDS.phoneslide = (gm, P, cancelled) => {
    if (cancelled) { gm.phoneDown({ e: P.e, far: true }); return; }
    gm.later(0, () => { if (!gm.start('phone', P.e, { slid: true, silent: true, v: P.v })) gm.phoneDown({ e: P.e, far: true }); });
  };
  // the "not now" (somebody else got it first): two quick knocks of his knuckle on it, a small shake; nothing moves
  SETUPS.phoneno = (gm, P, e) => SETUPS.beerno(gm, P, e);
  STEPS.phoneno = (gm, P) => { const t = P.t, F = P.fired; if (t > 0.11 && !F.k1) { F.k1 = 1; gm.sfx('gl_tick', { gain: 0.5, pitch: 0.7 }); } if (t > 0.29 && !F.k2) { F.k2 = 1; gm.sfx('gl_tick', { gain: 0.45, pitch: 0.65 }); } };
  DUR.phonewait = PHONE_T.WAIT; DUR.phoneno = DUR.beerno || 0.62;
}

export const phoneMethods = {
  // ---- a click on a lit phone (gimmicks.js click): ask the engine; the hand leans toward it until the answer comes
  phoneClick(e) {
    const v = this.v, M = this.MESSAGES || [0], vv = Math.floor(Math.random() * M.length);
    const P = this.cur = { g: 'phonewait', e, t: 0, dur: PHONE_T.WAIT, v: vv, target: -1, fired: {}, nudge: new V() };
    this.live = true; this.hoverName = null; this.setup(P);
    this.log.push({ T: v.T, g: 'phonewait', prop: e.name });
    v.onIntent({ type: 'prop', g: 'phone', id: e.name, target: -1, v: vv });
    return true;
  },
  // the engine refused his grab (somebody else's hand got there first): the "not now"
  phoneRefused(m) {
    const P = this.cur;
    this.log.push({ T: this.v.T, g: 'phoneno', prop: m && m.id, why: m && m.why });
    if (P && P.g === 'phonewait' && (!m || !m.id || m.id === P.e.name)) { const e = P.e; this.finish(true); this.cool = 0; this.start('phoneno', e, { silent: true }); }
  },
  // his own grab, taken by the engine: the phone is his for PHONE.HOLD (after a slide when it lies across the table)
  phoneMine(ev) {
    const e = this.entry(ev.id); if (!e || !e.group) return;
    this.phSeen(ev);
    const P = this.cur; if (P && P.g === 'phonewait' && P.e === e) this.finish(true);
    const h = this.v.hand, yh = this.v.youHands;
    const free = !this.cur && h && !h.drag && !h.pressing && !(h.picked && h.picked.length) && !(h.landing && h.landing.length) && !(yh && yh.fl);
    if (!free) { this.phPush({ e, by: ev.by, v: ev.v | 0, t0: ev.t, lit: true, hold: PHONE.HOLD }); return; } // (his hand went back to the game meanwhile: the phone lights where it lies, his)
    e.busy = true; this.phOwn = e;
    const far = this.farFrom(e, this.v.you);
    this.phNotice(ev, e, PHONE.TAKE + (far ? PHONE.SLIDE : 0));
    this.log.push({ T: this.v.T, g: 'phone', prop: e.name, far, v: ev.v | 0 });
    if (far) {
      const a = this.v.camYaw, to = { x: Math.sin(a) * 0.5 + Math.cos(a) * 0.2, z: Math.cos(a) * 0.5 - Math.sin(a) * 0.2 }; // (where the joint comes to: in front of him, a little to his right)
      this.slideTo(e, to.x, to.z, PHONE.SLIDE);
      this.cur = { g: 'phoneslide', e, t: 0, dur: PHONE.SLIDE, v: ev.v | 0, target: -1, fired: {}, nudge: new V() }; this.live = true; this.hoverName = null; this.setup(this.cur);
    } else this.start('phone', e, { silent: true, v: ev.v | 0 });
  },
  // his hold is over (gimmicks.js ENDS.phone, ENDS.phoneslide): one from across the table slides back to where it lay; then it is free
  phoneDown(P) {
    const e = P.e, done = () => { e.busy = false; if (this.phOwn === e) this.phOwn = null; };
    if (P.far && e.base) this.slideTo(e, e.base.x, e.base.z, PHONE.BACK, done); else done();
  },

  // ---- somebody else's grab (the event `prop`, g 'phone'): his character takes it, reads it, puts it back
  phoneRemote(ev) {
    const e = this.entry(ev.id); if (!e || !e.group) return;
    this.phSeen(ev);
    if (this.cur && this.cur.e === e) { this.pend = null; this.finish(true); } // (he was reaching for that very phone: the other got it; his refusal comes too)
    this.phPush({ e, by: ev.by, v: ev.v | 0, t0: ev.t, far: this.farFrom(e, ev.by), ev });
  },
  // the snapshot: a phone held that this screen never saw taken (a friend who came in late, a screen put right) is shown held for what is left
  phoneApply(snap) {
    const H = snap && snap.phones; if (!H || !this.gim) return;
    for (const id of PHONE_IDS) {
      const h = H[id], e = this.entry(id); if (!h || !e || !e.group) continue;
      if ((this.phLast || {})[id] === h.at || e.busy || this.phOwn === e || (this.phShows || []).some((S) => S.e === e) || (this.cur && this.cur.e === e)) continue;
      const left = h.until - snap.now - PHONE.MARGIN; if (!(left > 0.6)) continue;
      (this.phLast || (this.phLast = {}))[id] = h.at;
      this.phPush({ e, by: h.by, v: h.v | 0, t0: h.at, late: true, lit: h.by === this.v.you, hold: Math.min(left, PHONE.TAKE + PHONE.HOLD) });
    }
  },
  phSeen(ev) { (this.phLast || (this.phLast = {}))[ev.id] = ev.t; },
  phPush(S) { Object.assign(S, { phase: 'queue', t: 0 }); (this.phShows || (this.phShows = [])).push(S); },

  // the one the phone lies by turns on whoever took it (a jerk of the head, a glare; now and then a line); a phone of his own: a neighbour looks
  phNotice(ev, e, after) {
    const v = this.v, R = v.reactions, n = v.n || (v.snap && v.snap.seats ? v.snap.seats.length : 0), r = dice(((ev.t || 0) * 1000 | 0) ^ (ev.by * 7919) ^ ((ev.v | 0) * 131));
    if (!R || !n) return;
    const owner = phoneSide(n, e.name);
    this.later(after, () => {
      const w = owner >= 0 && owner !== ev.by && owner !== v.you ? v.actors[owner] : null;
      if (w) {
        try { R.play(w, 'insultedOffended', { target: ev.by, size: 1, delay: 0, seed: Math.floor(r() * 1e6) }, 2.4); } catch (err) { /* no act */ }
        this.later(0.5, () => R.say(w, 'gim_phone_taken', 1, { name: R.nameOf(ev.by) }, r, 0.6));
      } else {
        const L = v.actors.filter((x) => x && x.seat !== ev.by && (!x.act || x.act.ended || (x.act.pri || 0) < 1));
        if (L.length) { const x = L[Math.floor(r() * L.length)]; x.look('seat', ev.by, 1.6, 0.2); this.later(1.0, () => R.say(x, 'gim_phone', 1, { name: R.nameOf(ev.by) }, r, 0.5)); }
      }
      for (const x of v.actors) if (x && x !== w && x.seat !== ev.by && x.seat !== owner && (!x.act || x.act.ended || (x.act.pri || 0) < 1) && r() < 0.5) x.look('seat', ev.by, 1.4, 0.15 + 0.3 * r());
    });
  },

  // ---- the frame (gimmicks.js update)
  stepPhones(dt) {
    const L = this.phShows; if (!L || !L.length) return;
    for (let i = 0; i < L.length; i++) {
      const S = L[i];
      if (S.phase === 'queue') { // (a phone this screen still shows in another hand, or in his own, waits for it: never two hands on one phone)
        if (L.some((o, j) => j < i && o.e === S.e) || this.phOwn === S.e || (this.cur && this.cur.e === S.e)) continue;
        this.phBegin(S);
      }
      S.t += dt; this.phStep(S, dt);
      if (S.phase === 'done') L.splice(i--, 1);
    }
  },
  phBegin(S) {
    const e = S.e, a = this.v.actors[S.by];
    e.busy = true; e.flying = true; this.restore(e); if (e.screen && e.screen.canvas) this.paintScreen(e.screen, null, 0);
    S.r = dice(((S.t0 || 0) * 1000 | 0) ^ (S.by * 7919) ^ (S.v * 131)); S.fired = {};
    S.home = new Q().setFromEuler(_e.set(0, e.home.yaw || 0, 0));
    if (S.lit || !a) { S.phase = 'lit'; S.t = 0; return; }
    if (S.far && !S.late) {
      const q = a.at('seat', -0.2, TABLE_Y + 0.003, a.edge + 0.25, new V());
      this.slideTo(e, q.x, q.z, PHONE.SLIDE); S.phase = 'slide'; S.t = 0; S.dest = new V(q.x, e.home.y, q.z);
      this.sfx('gl_tick', { gain: 0.35, pitch: 0.8, pan: this.panOf(S.by) });
      return;
    }
    S.phase = 'arm'; S.t = 0;
  },
  phStep(S, dt) {
    const v = this.v, e = S.e, M = this.MESSAGES || [];
    if (S.phase === 'slide') { if (S.t >= PHONE.SLIDE - PHONE.TAKE) { S.phase = 'arm'; S.t = 0; } return; } // (his hand sets off for it while it is still coming: it is there as the phone arrives)
    if (S.phase === 'arm') {
      const a = v.actors[S.by], R = v.reactions, G = this.GIM_ACTS;
      if (a && R && G && G.GPhone && !a.task) {
        const take = S.late ? 0 : PHONE.TAKE, act = new G.GPhone(a, { gm: this, gesture: !!a.human, seed: Math.floor(S.r() * 1e6), dur: S.late ? Math.max(1.2, S.hold) : take + PHONE.HOLD, at: S.late ? null : S.dest || new V(e.home.x, e.home.y, e.home.z), take });
        act.pace = 1; // (its own clock is not slowed, as a hand sign's: every screen's picture ends inside the engine's PHONE.TOTAL)
        const cur = a.act;
        if (!(cur && !cur.ended && (cur.pri || 0) > PRI && cur.t < cur.dur - 0.4)) {
          a.act = act; act.pri = PRI; S.act = act; S.take = take; S.phase = 'act'; S.t = 0; S.spot = new V();
          if (!S.late && S.ev) { this.phNotice(S.ev, e, take); this.later(take + 1.4, () => { if (S.r() < 0.5) R.say(a, 'gim_phone_self', 1, { name: R.nameOf(S.by) }, S.r, 1); }); }
          return;
        }
      }
      if (S.t >= PHONE_T.ARM_WAIT) { S.phase = 'lit'; S.t = 0; } // (no hand for it: it lights where it lies, nobody's hand on it)
      return;
    }
    if (S.phase === 'act') {
      const act = S.act, a = v.actors[S.by], A = a && a.arms ? a.arms[1] : null, k = S.take, T = act.t, end = act.dur;
      const lost = !a || a.act !== act || act.ended || T >= end - 0.02;
      const on = !lost && A && A.out && (A.mode === 'phone' || A.mode === 'phoneTake');
      // the message, the buzz and the ping, as on his own screen
      const u = T - k;
      if (e.screen && e.screen.canvas) { if (u >= PHONE_T.MSG0 && u < PHONE_T.MSG1 && !lost) this.paintScreen(e.screen, M[S.v % M.length], u - PHONE_T.MSG0); else if (e.screen.busy) this.paintScreen(e.screen, null, 0); }
      const pan = this.panOf(S.by);
      if (u > 0.42 && !S.fired.buzz) { S.fired.buzz = 1; this.sfx('gl_buzz', { gain: 0.6, pan }); }
      if (u > 0.62 && !S.fired.ping) { S.fired.ping = 1; this.sfx('gl_ping', { gain: 0.5, pan }); }
      if (lost) { this.phPut(S); return; }
      // where it is: lying at its spot until his hand is there, then in his hand, its screen to his face, and down onto its spot again at the end
      const inW = S.late ? sm(0, 0.35, T) : sm(k - 0.1, k + 0.12, T), outW = sm(end - 0.3, end - 0.06, T), w = on ? inW * (1 - outW) : (S.w || 0) * Math.max(0, 1 - dt * 6);
      S.w = w;
      const up = S.late ? sm(0, 0.4, T) : sm(k, k + 0.35, T), down = sm(end - 0.5, end - 0.15, T), turn = on ? up * (1 - down) : 0;
      const g = e.group;
      if (on && A.mode === 'phone') {
        // (the grips round, 21 Dec) in his measured grip (grips.js 'phoneBig': in the palm, the fingers round its far edge, the thumb on its near one,
        // its screen out of the palm to his face), from the hand that really is there. (It was laid on his baked 'phone' hand, which has a phone of its
        // own in it: two phones in one place, his 01:07 "its almost like the phone has 2 screen sides")
        thingInHand('phoneBig', A.out.X, A.out.Y, A.out.Z, A.out.W, a.B.handScale || 1, PH);
        S.held = S.held || new V(); S.held.copy(PH.pos); S.heldQ = (S.heldQ || new Q()).copy(PH.quat); S.heldS = PH.scale;
      }
      S.spot.set(e.home.x, e.home.y, e.home.z); // (where it lies: still sliding over to him at first, its home moving with it)
      if (S.held) g.position.copy(S.spot).lerp(S.held, w); else g.position.copy(S.spot);
      g.quaternion.copy(S.home); if (S.heldQ) g.quaternion.slerp(S.heldQ, Math.max(turn, w));
      g.scale.setScalar(1 + ((S.heldS || PHONE_T.BIG) - 1) * w);
      this.phGlow(S, turn * (u >= PHONE_T.MSG0 && u < PHONE_T.MSG1 ? 1 : 0.35));
      return;
    }
    if (S.phase === 'lit') { // (no hand for it, or his own that his hand let go of: the message on it where it lies)
      const u = S.t, H = S.hold || PHONE.HOLD;
      if (e.screen && e.screen.canvas) { if (u >= 0.2 && u < 0.2 + (PHONE_T.MSG1 - PHONE_T.MSG0)) this.paintScreen(e.screen, M[S.v % M.length], u - 0.2); else if (e.screen.busy) this.paintScreen(e.screen, null, 0); }
      if (u > 0.15 && !S.fired.buzz) { S.fired.buzz = 1; this.sfx('gl_buzz', { gain: 0.5, pan: this.panOf(S.by) }); }
      if (u >= H) this.phPut(S);
      return;
    }
    if (S.phase === 'back' || S.phase === 'wait') { if (S.phase === 'back') { S.phase = 'wait'; const done = () => { S.phase = 'done'; this.phFree(S); }; if (S.far && !S.late && e.base) this.slideTo(e, e.base.x, e.base.z, PHONE.BACK, done); else done(); } }
  },
  // down on its spot, flat, its screen resting (then back where it lay)
  phPut(S) {
    const e = S.e; this.restore(e); if (e.screen && e.screen.canvas) this.paintScreen(e.screen, null, 0); this.phGlow(S, 0);
    S.phase = 'back';
    if (e.flying) e.flying = false;
  },
  phFree(S) { const e = S.e; e.busy = false; e.flying = false; this.restore(e); },
  // the screen's light on the face of whoever holds it (from across the table a phone's face is not seen: its glow is)
  phGlow(S, k) {
    let sp = S.e.phGlow;
    if (!sp) {
      if (!(k > 0.01) || !this.v.scene) return;
      sp = S.e.phGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.phDot(), color: 0xa8c8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      sp.renderOrder = 7; this.v.scene.add(sp);
    }
    sp.visible = k > 0.01; if (!sp.visible) return;
    const a = this.v.actors[S.by]; if (!a) { sp.visible = false; return; }
    sp.position.copy(S.e.group.position).lerp(a.k.hc, 0.62); sp.scale.setScalar(0.3); sp.material.opacity = 0.75 * k;
  },
  phDot() {
    if (this._phDot) return this._phDot;
    const n = 32, d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), al = Math.max(0, 1 - r) ** 2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * al); }
    const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return (this._phDot = t);
  },
  phDispose() {
    for (const S of this.phShows || []) { const e = S.e; e.busy = false; e.flying = false; if (e.phGlow) e.phGlow.visible = false; }
    for (const id of PHONE_IDS) { const e = this.gim && this.gim[id]; if (e) { e.busy = false; e.flying = false; if (e.phGlow) { e.phGlow.removeFromParent(); e.phGlow.material.dispose(); e.phGlow = null; } } }
    this.phShows = []; this.phLast = {}; this.phOwn = null;
  },
  // (the checks) what this screen shows of a phone now: 'table' | 'his' (his own hand) | seat number (that person's hand) | 'lit'
  phoneState(id) {
    const e = this.entry(id); if (!e) return null;
    if (this.cur && this.cur.e === e && this.cur.g === 'phone') return 'his';
    const S = (this.phShows || []).find((o) => o.e === e && o.phase !== 'queue');
    if (S) return S.phase === 'act' && (S.w || 0) > 0.5 ? S.by : S.phase === 'lit' ? 'lit' : 'busy';
    return e.busy ? 'busy' : 'table';
  },
};

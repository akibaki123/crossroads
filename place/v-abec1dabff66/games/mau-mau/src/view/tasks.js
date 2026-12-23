// Cards moved by hands. A play: the free hand goes to the fan, pinches the card, lifts it out,
// carries it over the table in an arc (about half a second) and puts it down where it landed, in
// that player's own style; the card leaves the hand at the pile, not before, and lands with a small
// bounce. A draw: the hand goes to the deck, slides the top card off, brings it to the fan (in a
// diamond hunt it is shown face up to the table first). Hands get slower the more a player has eaten.

import * as THREE from 'three';
import { TABLE_Y, TABLE_R, CARD_W, CARD_H, CARD_T, DECK, CLOTH_TOP } from './rig.js';
import { TABLE_SCALE, FAN_C, faceIndex } from './cards.js';
import { clamp } from './gfx.js';
import { liftAbove, antiNeedle, LIE_T, STEP } from './flow.js';
import { planTurn, turnQuat, wrapPi, SLIDE_TAU, SLIDE_DUR } from './throw.js';
const _land2 = { p: new THREE.Vector3(), yaw: 0 };
const _fp = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fs = new THREE.Vector3(), _fe = new THREE.Euler(), _hv = new THREE.Vector3(), _hn = new THREE.Vector3(), _hz = new THREE.Vector3(), _hx = new THREE.Vector3(), _fm = new THREE.Matrix4();

const PI = Math.PI;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _s2 = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler();
const bez = (a, b, c, t, out) => { const u = 1 - t; return out.set(u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y, u * u * a.z + 2 * u * t * b.z + t * t * c.z); };

// how each one puts a card down: drop height, speed of the last bit, and a spin; wind: how high the hand goes up over the pile before it comes down
// (a jump-in is always a slam: JUMP_WIND), follow: how far it flies up again after it lets go (a slammed hand stays down on the card)
const STYLE = {
  slap: { wind: 0.2, follow: 0.004, from: 0.14, last: 0.07, spin: 0.15, hit: 1, slide: 0.022, settle: 0.07 }, bang: { wind: 0.3, follow: 0.004, from: 0.22, last: 0.08, spin: 0.1, hit: 1.4, slide: 0.026, settle: 0.06 },
  flick: { wind: 0.04, follow: 0.1, from: 0.07, last: 0.1, spin: 0.9, release: 0.06, slide: 0.034, settle: 0.1 }, toss: { wind: 0.05, follow: 0.075, from: 0.06, last: 0.1, spin: 0.5, release: 0.04, slide: 0.03, settle: 0.09 },
  square: { wind: 0, follow: 0.012, from: 0.05, last: 0.2, spin: 0, slide: 0.006, settle: 0.02 }, neat: { wind: 0.015, follow: 0.03, from: 0.06, last: 0.15, spin: 0.05, slide: 0.012, settle: 0.035 }, plop: { wind: 0.03, follow: 0.02, from: 0.08, last: 0.14, spin: 0.2, slide: 0.016, settle: 0.05 },
};
// (the throw round, 17 Dec) a played card is held like this: pinched at its near edge, the card's centre this far ahead of
// the fingers (in card widths of the hand-held size) and a hair below them
const HOLD_AHEAD = CARD_H * TABLE_SCALE * 0.42, HOLD_DOWN = 0.022, PILE_R = 0.16;
const smooth = (u) => { u = u <= 0 ? 0 : u >= 1 ? 1 : u; return u * u * (3 - 2 * u); };
const JUMP_WIND = 0.26;
const _pc = { x: 0, z: 0, rot: 0 }, _spotT = { x: 0, z: 0, y: 0, rot: 0 };
const _land = { p: new THREE.Vector3(), yaw: 0 }, _sv = new THREE.Vector3(), _gg = new THREE.Vector3(), _tmpC = { id: 0, kind: 'pile', pv: null, pr: 0 };
const _lp = new THREE.Vector3(), _lq = new THREE.Quaternion(), _ls = new THREE.Vector3(), _lm = new THREE.Matrix4(), _lm2 = new THREE.Matrix4(), _f2 = new THREE.Vector3(), _f3 = new THREE.Vector3(), _fq2 = new THREE.Quaternion();

export class Task {
  constructor(flow, actor, kind, ids, o) {
    this.flow = flow; this.a = actor; this.kind = kind; this.ids = ids; this.o = o; this.t = 0; this.done = false;
    this.attached = false; this.released = false;
    this.offs = ids.map(() => ({ from: new THREE.Matrix4(), to: new THREE.Matrix4(), M: new THREE.Matrix4() }));
    this.speed = o.speed || 1;
    this.pinchAt = new THREE.Vector3(); this.hand = new THREE.Vector3();
    this.target = (A, s, P, out, t) => this.handTarget(A, s, out);
  }
  // the timeline (seconds at speed 1)
  get T() {
    return this.kind === 'play'
      ? { reach: 0.26, lift: 0.42, carry: 0.68, place: this.style.last, back: 0.36 }
      : { reach: 0.28, slide: 0.42, lift: 0.62, show: this.o.shown ? (this.o.put ? 0.85 : 0.5) : 0, insert: 0.16, back: 0.3 };
  }
  get style() { return STYLE[this.o.style] || STYLE.neat; }
  get wind() { return this.o.jump ? Math.max(JUMP_WIND, this.style.wind || 0) : this.style.wind || 0; }
  // the body behind the hand (actor.js adds it to his targets): a wind-up away from the throw, the shoulder and the trunk into it, the settle after; for a
  // draw, heavier the more he has eaten: the head follows the card, the shoulders go down with it
  bodyAdd(tg) {
    const t = this.t * this.speed, T = this.T, s = -1;
    if (this.o.hold && !this.o.go) return;
    if (this.kind === 'play' && !this.o.cancel) {
      const tt = this.touch, u = clamp((t - T.reach) / Math.max(0.01, tt - T.reach), 0, 1), w = Math.min(1.25, this.wind / 0.22), up = smooth((u - 0.15) / 0.35) * (1 - smooth((u - 0.6) / 0.22)), dn = smooth((u - 0.68) / 0.24) * (1 - smooth((t - tt - 0.1) / 0.4)), sq = this.o.style === 'square' && !this.o.jump ? 1 : 0;
      tg.twist += -s * (-0.13 * up + 0.15 * dn) * w; tg.lean += (-0.07 * up + 0.13 * dn) * w + 0.07 * sq * dn; tg.shrugR += 0.035 * up * w - 0.015 * dn * w; tg.hPitch += 0.05 * dn * w + 0.12 * sq * dn; tg.bounce += (0.01 * up - 0.008 * dn) * w; tg.rise = Math.max(tg.rise || 0, (this.o.jump ? 0.35 : 0) * smooth((u - 0.1) / 0.3) * (1 - smooth((t - tt - 0.15) / 0.4)));
      tg.hRoll += 0.1 * sq * dn;
    } else if (this.kind === 'draw') {
      const k = clamp((this.o.eaten || 0) / 14, 0, 1), e = smooth(t / 0.3);
      tg.shrugL -= 0.022 * k * e; tg.shrugR -= 0.014 * k * e; tg.lean += 0.05 * k * e; tg.hPitch += 0.1 * k * e; tg.hRoll += 0.07 * k * Math.sin(this.t * 2.3 + this.a.seat);
    }
  }
  // the moment (timeline units) the card touches the pile: the engine's `lands` when a swipe was timed
  // where a swipe waits for the engine's play: a hair (about a frame) before the touch, so the card lands the moment the play comes
  get pin() { return this.touch - 0.02 * this.speed; }
  get touch() { const T = this.T; return T.reach + T.carry + T.place * 0.97; }

  // where the free hand must be now (world), written into out (the 'task' move)
  handTarget(A, s, out) {
    let t = this.t * this.speed; const T = this.T, f = this.flow;
    // a swipe started on 'reach': the card touches the pile at the time the engine said; until the play
    // arrives, the hand holds it there (a hair over the pile); 'beaten': it goes back to the fan
    if (this.o.reach && !this.o.cancel && (!this.o.played || this.waitBelow())) { const touch = this.pin; if (t > touch) { t = touch; this.t = touch / this.speed; } }
    if (this.o.cancel) return this.pullBack(A, s, out);
    // pre-holding (ULETANJE: a card out of the fan, ready): the hand holds it low over his side of the
    // table, back toward the table; once the others can see it (revealed), it is held up a little, careless
    if (this.o.hold && !this.o.go) return this.holdReady(A, s, out, t, T);
    out.shape = 'pinch'; out.k = 2.2; out.relax = 0.3;
    A.dv('seat', s * 0.85, -0.45, -0.2, out.pole);
    if (this.kind === 'play') {
      const tr = T.reach, tt = this.touch, tf = tt + 0.12, tb = tf + T.back, st = this.style;
      if (t < tr) { // to the card in the fan
        this.cardTop(this.ids[0], out.grip);
        A.dv('seat', -s * 0.3, -0.4, 0.6, out.dir); A.dv('seat', 0, -0.2, 1, out.palm);
      } else if (t < tt) { // pinched: out of the fan, low and over the table; the card touches down at tt exactly
        const u = (t - tr) / Math.max(0.01, tt - tr);
        this.flightGrip(A, u, out.grip);
        A.dv('seat', 0, -0.45, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
        out.k = 2.2 + 3 * Math.min(1, this.wind / 0.2) * smooth(u / 0.2) + (1.2 + 2 * (this.o.jump ? 1.4 : st.hit || 0)) * smooth((u - 0.5) / 0.5);
        if (st.release && u > 0.9) out.shape = 'open'; // a flick lets go a hair before it lands
      } else if (t < tf) { // let go: the hand opens and follows the card a little, then lifts
        if (!this.released) this.release();
        const w = smooth((t - tt) / (tf - tt)), L0 = this.landing(0, _land), sv = this.slideVec(_sv, L0);
        this.gripEnd(A, L0, sv, out.grip); out.grip.addScaledVector(sv, 0.7 * w); out.grip.y += (st.follow ?? 0.035) * w * (this.o.jump ? 0.3 : 1);
        A.dv('seat', 0, -0.45 + (0.3 + 4 * (st.follow || 0)) * w, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
        out.shape = this.released ? 'open' : 'pinch'; out.k = 3 + (st.hit || 0) * 2;
      } else if (t < tb) { // back
        if (!this.released) this.release();
        out.shape = 'open'; out.k = 1;
        A.at('seat', s * 0.12, TABLE_Y + 0.04, A.edge + 0.17, out.grip); A.dv('seat', -s * 0.3, -0.05, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
      } else this.finish();
    } else { // draw
      const tr = T.reach, ts = tr + 0.04 + (T.slide - T.reach), tl = ts + (T.lift - T.slide), th = tl + T.show, ti = th + T.insert, tb = ti + T.back;
      const top = this.deckTop(_p2);
      if (t < tr) { out.grip.copy(top); out.grip.y += 0.03; A.dv('seat', -s * 0.2, -0.3, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm); out.k = 1.6; }
      else if (t < ts) { // slide the top card off toward himself
        if (!this.attached) this.attach();
        const u = ease((t - tr) / (ts - tr));
        _v.copy(A.k.sh[1]).sub(top); _v.y = 0; _v.normalize();
        out.grip.copy(top).addScaledVector(_v, 0.13 * u); out.grip.y += 0.03 + 0.02 * u;
        A.dv('seat', -s * 0.2, -0.3, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
      } else if (t < tl) { // up, toward the fan (or up to show it)
        const u = ease((t - ts) / (tl - ts));
        this.showAt(_p, A, s); const dest = this.o.shown ? _p : this.fanMouth(_p);
        _v.copy(top); _v.y += 0.05;
        out.grip.lerpVectors(_v, dest, u); const drag = this.kind === 'draw' && !this.o.shown && this.ids.length > 1; // (a penalty: a handful raked in along the cloth, only picked up at the end)
        if (drag) out.grip.y = _v.y + (dest.y - _v.y) * u * u * u; else out.grip.y += Math.sin(PI * u) * 0.08;
        A.dv('seat', -s * 0.3, 0.2, 1, out.dir); A.dv('seat', 0, -0.5, 1, out.palm);
      } else if (t < th) { // shown face up to the whole table
        this.showAt(out.grip, A, s); out.grip.y += 0.01 * Math.sin((t - tl) * 20);
        A.dv('seat', -s * 0.1, 1, 0.25, out.dir); A.dv('seat', 0, 0.2, -1, out.palm);
      } else if (t < ti) { // into the fan
        const u = ease((t - th) / Math.max(0.01, ti - th));
        if (this.o.put) { // a put-back card: back on top of the deck, face up
          this.showAt(_p, A, s); _v.copy(top); _v.y += 0.04; out.grip.lerpVectors(_p, _v, u);
          A.dv('seat', -s * 0.2, -0.3, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
        } else { this.fanMouth(out.grip); A.dv('seat', -s * 0.6, 0.6, 0.4, out.dir); A.dv('seat', 0, 0, -1, out.palm); }
        if (u > 0.75 && !this.released) this.release();
      } else if (t < tb) {
        if (!this.released) this.release();
        out.shape = 'open'; out.k = 1;
        A.at('seat', s * 0.12, TABLE_Y + 0.04, A.edge + 0.17, out.grip); A.dv('seat', -s * 0.3, -0.05, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
      } else this.finish();
    }
  }

  // ---- (the throw round) the card's own flight to the pile -------------------------------------------------
  // where card k lies once down (its centre; the heap's own place for it) and the heading it lies at. Once the engine's
  // play has come the snapshot knows it exactly (the card's real place); before, it is worked out from the drop.
  landing(k, out) {
    const f = this.flow, id = this.ids[k], idx = f.pile.indexOf(id);
    let pc, at;
    if (idx >= 0 && f.snap && f.snap.pile[idx]) { pc = f.snap.pile[idx]; at = idx; }
    else { // not there yet: the engine puts card k of the bundle at the drop, 0.014 along its heading and 0.09 turned each, pulled in to the heap
      const d = this.o.drop, r0 = Math.hypot(d.x, d.z), q = r0 > PILE_R ? PILE_R / r0 : 1, rot = d.rot || 0;
      pc = _pc; pc.x = d.x * q + k * 0.014 * Math.cos(rot); pc.z = d.z * q - k * 0.014 * Math.sin(rot); pc.rot = rot + k * 0.09;
      at = f.pile.length + (f.unjudgedBelow ? f.unjudgedBelow(this.pinSeq ?? Infinity) : 0) + k; // (above what touched the heap before it here: mpfix)
    }
    const sp = f.pileSpot(pc, at, _spotT);
    out.p.set(sp.x, sp.y, sp.z); out.yaw = sp.rot; return out;
  }
  // how far it slides after the touch (its way from the pinch to the spot, a few centimetres by the player's style)
  slideVec(out, L0) {
    out.set(L0.p.x - this.pinchAt.x, 0, L0.p.z - this.pinchAt.z); const l = out.length();
    if (l < 1e-4) out.set(0, 0, 1); else out.divideScalar(l);
    return out.multiplyScalar(this.style.slide);
  }
  // the settle: the few degrees (each card its own) it lands turned past where it ends
  settle(k) { return (((this.ids[k] * 7919) % 97) / 97 - 0.5) * 2 * this.style.settle; }
  // the fingers' place when card 0's centre is at the end of its way (the touch, a slide short of its place)
  gripEnd(A, L0, sv, out) {
    A.dv('seat', 0, 0, 1, _gg); _gg.y = 0; _gg.normalize();
    out.copy(L0.p).sub(sv).addScaledVector(_gg, -HOLD_AHEAD); out.y += HOLD_DOWN; return out;
  }
  // the hand's way from the fan to the touch, u 0..1: down to a low carry in the first third, then low across the cloth
  // and down onto the pile, arriving with a little of its speed left (which is the slide)
  flightGrip(A, u, out) {
    const st = this.style, S = this.pinchAt, L0 = this.landing(0, _land), sv = this.slideVec(_sv, L0), g = this.gripEnd(A, L0, sv, _gg);
    const hc0 = Math.max(0.1, S.y - HOLD_DOWN - L0.p.y), low = 0.03 + st.from * 0.45;
    const a = 1 - (1 - clamp(u / 0.3, 0, 1)) ** 2, b = clamp((u - 0.3) / 0.7, 0, 1), hc = (hc0 + (low - hc0) * a) * (1 - b * b);
    const D = Math.max(0.2, Math.hypot(g.x - S.x, g.z - S.z)), dtF = (this.touch - this.T.reach) / this.speed;
    const rho = clamp(sv.length() / SLIDE_TAU * dtF / D, 0.05, 0.7), hp = (1 - rho) * smooth(u) + rho * u;
    const wd = this.wind * smooth((u - 0.05) / 0.45) * (1 - clamp((u - 0.68) / 0.32, 0, 1) ** 2); // (up over the pile, then down on it)
    out.set(S.x + (g.x - S.x) * hp, L0.p.y + hc + wd + HOLD_DOWN, S.z + (g.z - S.z) * hp);
    return out;
  }
  startFlight(H) {
    const inv = _lm.copy(H).invert(), cs = this.flow.cs;
    return this.ids.map((id) => {
      cs.M[id].decompose(_lp, _lq, _ls);
      return { p0L: _lp.clone().applyMatrix4(inv), s0: _ls.clone(), plan: planTurn(_lq) };
    });
  }
  // per frame while a played card is in the hand: where it is, how it lies (position from the fingers until the last
  // part, which brings it exactly to its place; its turn is the tip and the yaw of throw.js, nothing else)
  flightUpdate(t, T, H) {
    const f = this.flow, cs = f.cs, n = this.ids.length;
    if (this.o.reach && !this.o.cancel && (!this.o.played || this.waitBelow())) { t = Math.min(t, this.pin); if (this.pinSeq == null && !this.o.played && t >= this.pin - 1e-6) this.pinSeq = (f.touchSeq = (f.touchSeq || 0) + 1); }
    const tr = T.reach, tt = this.touch, u = clamp((t - tr) / Math.max(0.01, tt - tr), 0, 1);
    const fl = this.fl || (this.fl = this.startFlight(H));
    const e = smooth((t - tr) / 0.22), te = smooth(u / 0.4), ey = smooth(u / 0.85), wF = smooth((u - 0.55) / 0.45), thin = smooth((u - 0.75) / 0.25);
    _hx.set(H.elements[8], 0, H.elements[10]); if (_hx.lengthSq() < 0.04) this.a.dv('seat', 0, 0, 1, _hx); _hx.y = 0; _hx.normalize();
    _hz.set(_hx.z, 0, -_hx.x); // sideways, for a bundle
    const L0 = this.landing(0, _land), sv = this.slideVec(_sv, L0), G = _hv.setFromMatrixPosition(H);
    this.ids.forEach((id, k) => {
      const o = fl[k], Lk = k ? this.landing(k, _land2) : L0, off = k - (n - 1) / 2;
      // where the fingers hold it: its centre ahead of them, a hair below, a bundle spread a little and stacked
      _p.copy(o.p0L).applyMatrix4(H);
      _p2.copy(G).addScaledVector(_hx, HOLD_AHEAD).addScaledVector(_hz, off * 0.03); _p2.y += -HOLD_DOWN + k * 0.0016;
      _p.lerp(_p2, e);
      // the last part brings it exactly to its place less the slide
      { const y = _p.y, wy = wF + (smooth((u - 0.8) / 0.2) - wF) * clamp(this.wind / 0.12, 0, 1); _p2.copy(Lk.p).sub(sv); _p.lerp(_p2, wF); _p.y = y + (_p2.y - y) * wy; } // (a card slammed down stays in the hand until the slam: it does not fall out of it on the way)
      const yT = Lk.yaw + this.settle(k) - o.plan.psi;
      // (the turn is the short way, and for a bundle the same way round for every card: the first card decides, the rest follow its side)
      o.yawT = o.yawT === undefined ? (k ? fl[0].yawT + wrapPi(yT - fl[0].yawT) : wrapPi(yT)) : o.yawT + wrapPi(yT - o.yawT); // continuous: the spot may be refined when the play arrives, never a whole turn round
      const yaw = o.yawT * ey;
      turnQuat(o.plan, te, yaw, _q);
      _s.copy(o.s0).lerp(_s2.set(TABLE_SCALE, 1, TABLE_SCALE), e); _s.y = _s.y + (0.4 - _s.y) * thin;
      const M = cs.M[id]; M.compose(_p, _q, _s);
      if (f.pile.indexOf(id) < 0) liftAbove(M, f.pileTop() + 0.00005, 0, 0, 0.55); // never below the heap it comes to
      liftAbove(M, CLOTH_TOP + 0.001, 0, 0, TABLE_R); // nor the cloth
      cs.layer[id] = 0;
    });
  }

  // a hand pointing down-forward toward the drop, palm down
  downDir(out, u) { const A = this.a; A.dv('seat', 0, -0.35 - 0.25 * u, 1, out); }
  // the top of a card in the fan (where the fingers pinch it), and above the pile spot
  cardTop(id, out) { const M = this.flow.cs.M[id]; out.set(0, 0, CARD_H * 0.42).applyMatrix4(M); this.pinchAt.copy(out); return out; }
  over(out, h) { const d = this.o.drop; out.set(d.x, this.landY() + h, d.z); return out; }
  landY() { return this.flow.pileTopY(this.o.drop.x, this.o.drop.z) + 0.016; }
  deckTop(out) { return out.set(DECK.x, this.flow.deckTopY(), DECK.z); }
  fanMouth(out) { const F = this.a.fan; out.set(0.03, 0.2, 0.05).applyMatrix4(F); return out; }
  // a shown card: in front of the chest, under the chin (never over the face), tilted toward you
  showAt(out, A, s) { A.at('chest', -s * 0.06, -0.06, A.B.chestD + 0.3 + A.B.belly * 0.4, out); out.y = Math.max(out.y, TABLE_Y + 0.1); return out; }

  // the card(s) join the hand (from wherever they are: no pop)
  attach() {
    this.attached = true;
    const H = this.handM(_m2), inv = _m.copy(H).invert();
    this.ids.forEach((id, k) => {
      const o = this.offs[k];
      o.from.multiplyMatrices(inv, this.flow.cs.M[id]);
      // how it rides in the hand: flat under the fingers, face up, sticking out forward (a play) /
      // the same for a draw, face down until it is in the fan
      const sc = this.kind === 'play' ? TABLE_SCALE : 1;
      _e.set(-PI / 2, 0, 0); _q.setFromEuler(_e);
      // card-local -> hand-local: card y (face) = hand Y (back of the hand, up), card z (top) = hand Z
      o.to.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
      if ((this.kind === 'draw' && !this.o.shown) || this.kind === 'play') o.to.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1));
      o.to.setPosition((k - (this.ids.length - 1) / 2) * 0.02, -0.022 - k * CARD_T * 1.5, CARD_H * sc * 0.42);
      o.to.scale(_s.set(sc, 1, sc));
      this.flow.C[id].task = this;
    });
  }
  handM(out) { const o = this.a.arms[1].out; return out.copy(o.hand).setPosition(o.G); }
  holdReady(A, s, out, t, T) {
    out.relax = 0.3;
    if (t < T.reach) { this.cardTop(this.ids[0], out.grip); A.dv('seat', -s * 0.3, -0.4, 0.6, out.dir); A.dv('seat', 0, -0.2, 1, out.palm); out.shape = 'pinch'; out.k = 2.2; return; }
    const u = Math.min(1, (t - T.reach) / 0.35), rv = this.o.revealed ? Math.min(1, (this.t - (this.o.revT || 0)) / 0.25) : 0;
    A.at('seat', -s * 0.04, TABLE_Y + 0.1 + 0.08 * rv + 0.006 * Math.sin(this.t * 3), A.edge + 0.2 + 0.04 * rv, _hv);
    out.grip.lerpVectors(this.pinchAt, _hv, u * u * (3 - 2 * u));
    A.dv('seat', -s * 0.15, -0.35 + 0.3 * rv, 1, out.dir); A.dv('seat', 0, -1 + rv, 0.3 + rv, out.palm);
    out.shape = 'pinch'; out.k = 1.8;
  }
  // beaten to it: the card goes back into the fan, quick and annoyed (it turns back the way it came: no tumble)
  pullBack(A, s, out) {
    if (!this.released) { this.released = true; const f = this.flow; this.ids.forEach((id) => { const c = f.C[id]; c.task = null; c.after = null; f.pullToFan(c, this.a.seat, 0.26); }); this.backT = this.t; }
    out.shape = 'fist'; out.k = 2.5;
    A.at('seat', -s * 0.05, TABLE_Y + 0.2, A.edge + 0.12, out.grip); A.dv('seat', 0, 0.2, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
    if (this.t - this.backT > 0.45) this.finish();
  }
  // (the mpfix round, 18 Dec) played, but a card that counted before it is still on its way down on this screen (another person's,
  // flying in from his fan): this one waits a hair over the pile, at most 0.6 s, so the card that counts first lands first here too
  waitBelow() {
    if (!this.o.played || this.released) return false;
    const f = this.flow; let k = Infinity;
    for (const id of this.ids) { const i = f.pile.indexOf(id); if (i >= 0 && i < k) k = i; }
    return Number.isFinite(k) && this.t - (this.playedT ?? this.t) < 0.6 && f.belowInAir(k);
  }
  release() {
    if (this.released) return;
    if (this.o.reach && !this.o.played && !this.o.cancel) return; // held over the pile until the play arrives
    if (this.o.reach && !this.o.cancel && this.waitBelow()) return;
    if (this.o.hold && !this.o.go && !this.o.cancel) return; // held ready
    this.released = true;
    const f = this.flow;
    this.ids.forEach((id, k) => {
      const c = f.C[id]; c.task = null;
      // a drawn card ends in the drawer's fan (a snapshot that came while the card still sat on the deck says 'deck': stale); a put-back card ends on the deck
      // (mpfix: unless he has played it meanwhile, a person's draw then a quick play: it goes on from his hand to the pile)
      const w = this.kind === 'draw' && !this.o.put ? (f.pile.includes(id) ? { kind: 'pile' } : { kind: 'fan', seat: this.a.seat }) : c.after || (this.kind === 'play' ? { kind: 'pile' } : { kind: 'fan', seat: this.a.seat });
      c.after = null;
      if (w.kind === 'fan') { const di = f.deck.indexOf(id); if (di >= 0) f.deck.splice(di, 1); } // (it is not in the deck any more, whatever the last snapshot said)
      // (the mpfix round, 18 Dec) a card the engine has played lies on the pile: the place a snapshot gave it while it was still in
      // the hand (its fan) is stale. Sent there, it hopped back off the heap (about 3 cm) and came down again, under any card that
      // landed meanwhile (his 00:34: "which one is last card sometimes it bugs out")
      if (this.kind === 'play' && (w.kind === 'pile' || this.o.played)) { // down: it already is where it lies, less the slide it still has
        const L0 = this.landing(0, _land), sv = this.slideVec(_sv, L0);
        f.landFlat(c, sv, this.settle(k));
      } else if (this.kind === 'draw' && w.kind === 'pile') f.flyToPile(c, 0.25);
      else f.moveTo(c, w, 0.12, 0.01);
    });
    { const hit = this.o.jump ? 1.4 : this.style.hit; if (this.kind === 'play' && hit) { const a = this.a; a.impact = Math.max(a.impact, 0.5 * hit); a.sp.lean.v += 0.2 * hit; a.sp.bounce.v -= 0.04 * hit; a.sp.hPitch.v += 0.35 * hit; } } // (the slam goes back up the arm)
  }
  finish() {
    if (!this.released) this.release();
    this.done = true;
    if (this.a.task === this) {
      const a = this.a; a.task = null; a.setMove(-1, 'rest', {}, 0.2); a.lookOwn = 0;
      // (a few new cards in his hand: he puts them where they belong, sit.js)
      if (this.kind === 'draw' && !this.o.put && (this.o.eaten || 0) >= 3 && a.sit && !((this.flow.queue[a.seat] || []).length) && a.nextFidget < 1e8) { a.nextFidget = a.T + 0.9; a.sit.next = 'sort'; }
    }
  }
  // per frame, after the actor: the attached cards follow the hand
  update(dt) {
    const prev = this.t; this.t += dt;
    const t = this.t * this.speed, T = this.T;
    if (this.kind === 'play' && !this.attached && t >= T.reach) this.attach();
    if (!this.attached || this.released) return;
    const H = this.handM(_m2);
    if (this.kind === 'play' && !(this.o.hold && !this.o.go)) { this.flightUpdate(t, T, H); return; }
    const blendT = this.kind === 'play' ? clamp((t - T.reach) / 0.22, 0, 1) : clamp((t - T.reach) / 0.2, 0, 1);
    const e = ease(blendT);
    this.ids.forEach((id, k) => {
      const o = this.offs[k];
      o.from.decompose(_p, _q, _s); o.to.decompose(_p2, _q2, _s2);
      _p.lerp(_p2, e); _q.slerp(_q2, e); _s.lerp(_s2, e);
      if (this.kind === 'draw' && this.o.shown) { /* face shown: as built */ }
      o.M.compose(_p, _q, _s);
      this.flow.cs.M[id].multiplyMatrices(H, o.M);
      // a card being played travels flat and face down (it turns face up only as it lands): only its turn
      // about the vertical follows the hand, never a card stood on its edge over the pile
      if (this.kind === 'play' && e >= 1) {
        const M = this.flow.cs.M[id]; M.decompose(_fp, _fq, _fs);
        if (this.o.hold && this.o.revealed && !this.o.go) {
          // the others can see it: its face turned to your seat, tilted up 50 degrees, a pop as it turns
          const cam = this.flow.v.camera.position, hz = _hv.set(cam.x - _fp.x, 0, cam.z - _fp.z).normalize();
          const a = 0.87, ca = Math.cos(a), sa = Math.sin(a), nn = _hn.set(hz.x * sa, ca, hz.z * sa), zc = _hz.set(-hz.x * ca, sa, -hz.z * ca), xc = _hx.crossVectors(nn, zc);
          _fm.makeBasis(xc, nn, zc); _fq.setFromRotationMatrix(_fm);
          const pop = 1 + 0.35 * Math.max(0, 1 - (this.t - (this.o.revT || 0)) / 0.3);
          _fp.addScaledVector(nn, 0.004 + 0.002 * k); _fs.set(1.25 * pop, 1, 1.25 * pop);
        } else {
          const zx = M.elements[8], zz = M.elements[10]; _fe.set(0, Math.atan2(zx, zz), PI, 'YXZ'); _fq.setFromEuler(_fe);
        }
        M.compose(_fp, _fq, _fs);
      }
      // (fix round) a card in a hand is never a needle either: turned a little about the fingers so some of it shows
      if (this.flow.v.camera) antiNeedle(this.flow.cs.M[id], this.flow.v.camera.position, 0.26 * e, _hv.setFromMatrixPosition(H));
      // a card in a hand over the pile or the deck never dips into them (the hand stays where it is)
      liftAbove(this.flow.cs.M[id], this.flow.pileTop() + 0.0005, 0, 0, 0.55);
      liftAbove(this.flow.cs.M[id], this.flow.deckTopY() + 0.0005, DECK.x, DECK.z, 0.3);
      this.flow.cs.layer[id] = 0;
    });
  }
}

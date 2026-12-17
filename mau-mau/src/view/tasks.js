// Cards moved by hands. A play: the free hand goes to the fan, pinches the card, lifts it out,
// carries it over the table in an arc (about half a second) and puts it down where it landed, in
// that player's own style; the card leaves the hand at the pile, not before, and lands with a small
// bounce. A draw: the hand goes to the deck, slides the top card off, brings it to the fan (in a
// diamond hunt it is shown face up to the table first). Hands get slower the more a player has eaten.

import * as THREE from 'three';
import { TABLE_Y, CARD_W, CARD_H, CARD_T, DECK } from './rig.js';
import { TABLE_SCALE, FAN_C, faceIndex } from './cards.js';
import { clamp } from './gfx.js';
import { liftAbove, antiNeedle } from './flow.js';
const _fp = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fs = new THREE.Vector3(), _fe = new THREE.Euler(), _hv = new THREE.Vector3(), _hn = new THREE.Vector3(), _hz = new THREE.Vector3(), _hx = new THREE.Vector3(), _fm = new THREE.Matrix4();

const PI = Math.PI;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _s2 = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler();
const bez = (a, b, c, t, out) => { const u = 1 - t; return out.set(u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y, u * u * a.z + 2 * u * t * b.z + t * t * c.z); };

// how each one puts a card down: drop height, speed of the last bit, and a spin
const STYLE = {
  slap: { from: 0.14, last: 0.07, spin: 0.15, hit: 1 }, bang: { from: 0.22, last: 0.08, spin: 0.1, hit: 1.4 },
  flick: { from: 0.07, last: 0.1, spin: 0.9, release: 0.06 }, toss: { from: 0.06, last: 0.1, spin: 0.5, release: 0.04 },
  square: { from: 0.05, last: 0.2, spin: 0 }, neat: { from: 0.06, last: 0.15, spin: 0.05 }, plop: { from: 0.08, last: 0.14, spin: 0.2 },
};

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
      : { reach: 0.28, slide: 0.42, lift: 0.62, show: this.o.shown ? 0.5 : 0, insert: 0.16, back: 0.3 };
  }
  get style() { return STYLE[this.o.style] || STYLE.neat; }

  // where the free hand must be now (world), written into out (the 'task' move)
  handTarget(A, s, out) {
    let t = this.t * this.speed; const T = this.T, f = this.flow;
    // a swipe started on 'reach': the card touches the pile at the time the engine said; until the play
    // arrives, the hand holds it there (a hair over the pile); 'beaten': it goes back to the fan
    if (this.o.reach && !this.o.played && !this.o.cancel) { const touch = T.reach + T.carry + T.place * 0.97; if (t > touch) { t = touch; this.t = touch / this.speed; } }
    if (this.o.cancel) return this.pullBack(A, s, out);
    // pre-holding (ULETANJE: a card out of the fan, ready): the hand holds it low over his side of the
    // table, back toward the table; once the others can see it (revealed), it is held up a little, careless
    if (this.o.hold && !this.o.go) return this.holdReady(A, s, out, t, T);
    out.shape = 'pinch'; out.k = 2.2; out.relax = 0.3;
    A.dv('seat', s * 0.85, -0.45, -0.2, out.pole);
    if (this.kind === 'play') {
      const tr = T.reach, tl = tr + 0.1, tc = tl + (T.carry - 0.1), tp = tc + T.place, tb = tp + T.back;
      if (t < tr) { // to the card in the fan
        this.cardTop(this.ids[0], out.grip);
        A.dv('seat', -s * 0.3, -0.4, 0.6, out.dir); A.dv('seat', 0, -0.2, 1, out.palm);
      } else if (t < tc) { // pinched: out of the fan, up and over in an arc
        const u = ease((t - tr) / (tc - tr));
        this.over(_p2, 0.05); _v.copy(this.pinchAt); _v.y += 0.04;
        const mid = _p.lerpVectors(_v, _p2, 0.5); mid.y = Math.max(_v.y, _p2.y) + 0.04; // low over the cloth
        bez(_v, mid, _p2, u, out.grip);
        this.downDir(out.dir, u); A.dv('seat', 0, -1, 0, out.palm);
      } else if (t < tp) { // down onto the pile, in style
        const u = (t - tc) / Math.max(0.01, T.place), st = this.style;
        this.over(_p2, 0.05); const low = this.landY() + 0.02;
        out.grip.copy(_p2); out.grip.y = low + (st.from + 0.13 - 0.13) * (1 - u * u) + 0.0;
        if (u < 0.3) out.grip.y += (0.13 - st.from) * (1 - u / 0.3);
        this.downDir(out.dir, 1); A.dv('seat', 0, -1, 0, out.palm);
        out.k = 3 + (st.hit || 0) * 2;
        if (st.release && !this.released && u > 0.55) this.release();
        if (u >= 0.98 && !this.released) this.release();
        out.shape = this.released ? 'open' : 'pinch';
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
        out.grip.lerpVectors(_v, dest, u); out.grip.y += Math.sin(PI * u) * 0.08;
        A.dv('seat', -s * 0.3, 0.2, 1, out.dir); A.dv('seat', 0, -0.5, 1, out.palm);
      } else if (t < th) { // shown face up to the whole table
        this.showAt(out.grip, A, s); out.grip.y += 0.01 * Math.sin((t - tl) * 20);
        A.dv('seat', -s * 0.1, 1, 0.25, out.dir); A.dv('seat', 0, 0.2, -1, out.palm);
      } else if (t < ti) { // into the fan
        const u = ease((t - th) / Math.max(0.01, ti - th));
        this.fanMouth(out.grip); A.dv('seat', -s * 0.6, 0.6, 0.4, out.dir); A.dv('seat', 0, 0, -1, out.palm);
        if (u > 0.75 && !this.released) this.release();
      } else if (t < tb) {
        if (!this.released) this.release();
        out.shape = 'open'; out.k = 1;
        A.at('seat', s * 0.12, TABLE_Y + 0.04, A.edge + 0.17, out.grip); A.dv('seat', -s * 0.3, -0.05, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
      } else this.finish();
    }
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
  // beaten to it: the card goes back into the fan, quick and annoyed
  pullBack(A, s, out) {
    if (!this.released) { this.released = true; const f = this.flow; this.ids.forEach((id) => { const c = f.C[id]; c.task = null; c.after = null; f.moveTo(c, { kind: 'fan', seat: this.a.seat, i: 0 }, 0.18, 0.03); }); this.backT = this.t; }
    out.shape = 'fist'; out.k = 2.5;
    A.at('seat', -s * 0.05, TABLE_Y + 0.2, A.edge + 0.12, out.grip); A.dv('seat', 0, 0.2, 1, out.dir); A.dv('seat', 0, -1, 0, out.palm);
    if (this.t - this.backT > 0.45) this.finish();
  }
  release() {
    if (this.released) return;
    if (this.o.reach && !this.o.played && !this.o.cancel) return; // held over the pile until the play arrives
    if (this.o.hold && !this.o.go && !this.o.cancel) return; // held ready
    this.released = true;
    const f = this.flow;
    this.ids.forEach((id) => {
      const c = f.C[id]; c.task = null;
      const w = c.after || (this.kind === 'play' ? { kind: 'pile' } : { kind: 'fan', seat: this.a.seat });
      c.after = null;
      if (this.kind === 'play') f.landOnPile(c, this.style); else f.moveTo(c, w, 0.12, 0.01);
      if (w.kind !== c.kind) f.moveTo(c, w, 0.12, 0.01);
    });
    if (this.kind === 'play' && this.style.hit) this.a.impact = Math.max(this.a.impact, 0.5 * this.style.hit);
  }
  finish() {
    if (!this.released) this.release();
    this.done = true;
    if (this.a.task === this) { this.a.task = null; this.a.setMove(-1, 'rest', {}, 0.2); this.a.lookOwn = 0; }
  }
  // per frame, after the actor: the attached cards follow the hand
  update(dt) {
    const prev = this.t; this.t += dt;
    const t = this.t * this.speed, T = this.T;
    if (this.kind === 'play' && !this.attached && t >= T.reach) this.attach();
    if (!this.attached || this.released) return;
    const H = this.handM(_m2);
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

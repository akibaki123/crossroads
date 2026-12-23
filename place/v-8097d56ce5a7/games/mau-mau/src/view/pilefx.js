// Handling the pile, in the picture (the pile round, 17 Dec; his words: "when someone clicks on the cards on table they get cleaned up
// a bit ... like irl someone would adjust them"; "see what cards were thrown before ... on left click raise one or something like
// that to see under"; "or you can hold to start raising more but the moment you let go they go back to place").
//
//   TIDY  the engine squares the landed cards (the numbers move, so every screen has the same pile) and sends `tidy { by }`; here the
//         hand of whoever did it squares the heap (his own first-person hand, or the character's free hand) while the cards ease to
//         their new places slowly enough to be seen (flow.pileRate), instead of the fast slide a landing uses.
//   PEEK  `peek { by, on, n }`: a hand lifts the top card's near edge so the card under it shows; while it is held one more card lifts
//         about every half second (to 5, never the last card of the heap); on `on: false` they all drop back. His own screen sends the
//         count it lifts (n) each time it grows, so on the others' screens exactly those cards lift (the fixes round, 21 Dec). Only a picture, no state
//         in the game: a play (or a swipe) ends it at once, and a missed release ends by itself after 9 s.
// The lift is one rule for every card: the top few turn about ONE hinge line (the far edge of the farthest-back of them, across the
// way he looks) by angles that grow toward the top, so they fan like a thumbed deck and no card is ever cut by another or goes under
// the cloth. Everything here is the view's; the cards' real places (flow.pileSpot) are never touched.
import * as THREE from 'three';
import { CARD_W, CARD_H, TABLE_Y } from './rig.js';
import { TABLE_SCALE } from './cards.js';
import { spring, clamp } from './gfx.js';
import { TIDY_LENGTH } from './pilemoves.js';
import { PACE, paceFor } from '../pace.js';

const W2 = CARD_W * TABLE_SCALE / 2, H2 = CARD_H * TABLE_SCALE / 2; // a pile card's half width and half length (m)
const MAXN = 5, THETA = 0.9; // how many lift at most; the top card's angle (rad, about 52 degrees)
const MAXN_HAND = 2; // a character's hand lifts two cards at most
const THETA_HAND = 0.6; // a character's hand reaches the middle of the table with its arm stretched: its peek lifts less (about 34 degrees)
const STEPS = [0.7, 1.2, 1.7, 2.2]; // seconds into a hold when the 2nd, 3rd, 4th and 5th card lift
const CLICK_T = 0.3, LINGER = 2; // a press shorter than this is a click: each click lifts one more card, they stay LINGER s after the last click and then drop (his 18:44; 2 s, his 19:32)
const MIN_ON = 0.45; // a quick click still shows the card under it this long
const HIT_R = 0.3; // the pile's reach for a click (m from the middle)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _l = new THREE.Vector3(), _h = new THREE.Vector3();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _r = new THREE.Matrix4(), _ray = new THREE.Raycaster();

export class PileFx {
  constructor(view, flow) {
    this.v = view; this.f = flow;
    this.pk = null; // the peek: { seat, me, t0, on, offAt, st: [{x, v}], ids, depth }
    this.edge = new THREE.Vector3(); this.edgeOn = false; // the top card's near edge, world (for the hand)
    this.tidies = []; // { seat, t0 } hands squaring the heap now (characters'; his own is the first-person hand)
    this.hinge = 0; this.dir = new THREE.Vector3(0, 0, 1); this.top = new Map(); // id -> depth, while a peek is up
    flow.pileRate = 10;
    this.rateUntil = 0;
  }
  // ---- where a click on the heap lands
  topY() { return this.f.pileTop(); }
  pileHit(ndc) {
    const f = this.f, cam = this.v.camera; if (!cam || !f.pile.length) return false;
    _ray.setFromCamera(ndc, cam);
    const o = _ray.ray.origin, d = _ray.ray.direction; if (d.y > -1e-4) return false;
    const t = (this.topY() - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    return Math.hypot(x, z) < HIT_R;
  }
  // ---- his own presses (index.js): the peek starts at once on his screen, and goes to the table as an intent
  mineDown() {
    const v = this.v, f = this.f; if (!v.snap || f.pile.length < 2) return false;
    const pk = this.pk;
    if (pk && pk.me && pk.lingering && !pk.on) { pk.on = true; pk.t0 = v.T; pk.offAt = null; return true; } // another click while the last ones are still up: one more
    this.startPeek(v.you, true);
    v.onIntent({ type: 'peek', on: true, n: 1 }); this.pk.sentN = 1;   // (the count goes to the table each time it grows: update)
    return true;
  }
  mineUp() {
    const pk = this.pk; if (!pk || !pk.me || !pk.on) return;
    const v = this.v, T = v.T;
    if (v.heldFor(pk.t0) < CLICK_T) { // a click: what is up stays up (one more than before), and drops LINGER s after the last click
      pk.base = pk.n; pk.on = false; pk.lingering = true; pk.offAt = T + LINGER; pk.endT = T; return;
    }
    pk.lingering = false; this.endPeek(T);
    v.onIntent({ type: 'peek', on: false });
  }
  get peeking() { return !!(this.pk && this.pk.me && this.pk.on); }
  // his own hand follows the lifted edge: the weight (0..1) and where, in ndc (index.js / youhands.js)
  mineCursor(out) {
    const pk = this.pk; if (!pk || !pk.me || !this.edgeOn) return 0;
    const w = clamp((this.v.T - pk.t0) / 0.22, 0, 1), k = pk.on ? w * w * (3 - 2 * w) : Math.max(0, 1 - (this.v.T - (pk.endT || 0)) / 0.2);
    if (k <= 0) return 0;
    _a.copy(this.edge).project(this.v.camera); out.set(_a.x, _a.y); return k;
  }

  // ---- events (every screen: the engine's tidy and peek, and the plays that cancel a peek)
  event(ev) {
    const v = this.v;
    if (ev.type === 'tidy') this.startTidy(ev.by);
    else if (ev.type === 'peek') {
      if (ev.by === v.you) return;
      if (!ev.on) { this.endPeek(v.T); return; }
      // (the fixes round, 21 Dec) a new count from the same peek: the same cards he lifts (a page that sends none: one more every half second, as before)
      const pk = this.pk;
      if (pk && !pk.me && pk.seat === ev.by && ev.n && (pk.on || pk.offAt == null || v.T < pk.offAt)) { pk.fixedN = ev.n; pk.on = true; pk.offAt = null; pk.t0 = v.T; return; }
      this.startPeek(ev.by, false); if (this.pk && ev.n) this.pk.fixedN = ev.n;
    }
    else if ((ev.type === 'play' || ev.type === 'reach') && this.pk) this.cancelPeek();
  }
  seatXZ(seat, out) {
    const v = this.v, a = v.actors[seat];
    if (seat === v.you || !a) { const c = v.camera ? v.camera.position : v.eye; out.set(c ? c.x : 0, 0, c ? c.z : 1); }
    else out.set(a.k.seat.elements[12], 0, a.k.seat.elements[14]);
    const L = Math.hypot(out.x, out.z) || 1; out.x /= L; out.z /= L; return out;
  }
  startTidy(seat) {
    const v = this.v, f = this.f;
    this.rateUntil = v.T + 1.6; f.pileRate = 3.2;
    if (seat === v.you) { if (v.youHands) v.youHands.perform('tidy'); return; }
    const a = v.actors[seat]; if (!a || (a.task && !a.task.done)) return;
    this.endHand(seat);
    a.pileMove = 'tidy'; a.setMove(-1, 'tidy', { top: f.pileTop() }, 0.2); a.nextFidget = a.T + TIDY_LENGTH + 2;
    a.look('point', -1, 1.6, 0.6, _a.set(0, TABLE_Y, 0));
    this.tidies.push({ seat, t0: v.T });
  }
  startPeek(seat, me) {
    const v = this.v, f = this.f, T = v.T;
    if (f.pile.length < 2) return;
    if (this.pk) this.cancelPeek();
    this.pk = { seat, me, t0: T, on: true, offAt: null, endT: 0, st: Array.from({ length: MAXN }, () => ({ x: 0, v: 0 })), n: 1 };
    if (!me) {
      const a = v.actors[seat]; if (!a || (a.task && !a.task.done)) return;
      this.endHand(seat);
      a.pileMove = 'peek'; a.setMove(-1, 'peek', { top: f.pileTop(), edge: this.edge, th: () => (this.pk ? this.pk.st[0].x : 0) }, 0.2); a.nextFidget = a.T + 12;
      a.look('point', -1, 2, 0.6, _a.set(0, TABLE_Y, 0));
    }
  }
  endPeek(T) { const pk = this.pk; if (!pk || !pk.on) return; pk.on = false; pk.offAt = Math.max(T, pk.t0 + MIN_ON); pk.endT = pk.offAt; }
  cancelPeek() { // a play came: they drop flat now
    const pk = this.pk; if (!pk) return;
    this.releaseHand(pk.seat); this.pk = null; this.edgeOn = false; this.top.clear();
  }
  endHand(seat) { // another thing of this seat's hand is under way: it ends
    this.tidies = this.tidies.filter((x) => x.seat !== seat);
    const a = this.v.actors[seat]; if (a && a.pileMove) { a.pileMove = null; }
  }
  releaseHand(seat) {
    const a = this.v.actors[seat]; if (!a || !a.pileMove) return;
    a.pileMove = null; if (!(a.task && !a.task.done)) a.setMove(-1, 'rest', {}, 0.25);
  }

  // ---- per frame, before the cards are placed: the peek's angles and hinge, the hands' ends
  update(dt) {
    const v = this.v, f = this.f, T = v.T;
    if (T > this.rateUntil && f.pileRate !== 10) f.pileRate = 10;
    for (let i = this.tidies.length - 1; i >= 0; i--) {
      const x = this.tidies[i];
      if (T - x.t0 > TIDY_LENGTH * paceFor(v.you, x.seat, PACE.moveClock) + 0.1) { this.releaseHand(x.seat); this.tidies.splice(i, 1); }
    }
    const pk = this.pk; if (!pk) return;
    if (pk.on && pk.t0 + 9 < T) this.endPeek(T); // a release that never came
    if (pk.on === false && pk.offAt != null && T < pk.offAt) { /* a quick click: still up for its minimum */ }
    const held = pk.on || (pk.offAt != null && T < pk.offAt) || !!pk.lingering;
    const len = f.pile.length, most = pk.me ? MAXN : MAXN_HAND, cap = Math.min(most, len - 1);
    if (pk.lingering && !pk.on && T >= pk.offAt) { pk.lingering = false; v.onIntent({ type: 'peek', on: false }); } // the clicks' time is up: they drop (and the table is told)
    let n = (pk.base || 0) + 1; if (pk.lingering && !pk.on) n = pk.base; else if (held) { const age = pk.me && pk.on ? v.heldFor(pk.t0) : T - pk.t0; for (const s of STEPS) if (age >= s) n++; }
    if (pk.fixedN != null) n = pk.fixedN;   // another's peek with its count: exactly the cards he lifts (to five)
    n = held ? Math.min(n, pk.fixedN != null ? Math.min(MAXN, len - 1) : cap) : 0; pk.n = n;
    if (pk.me && held && n > 0 && n !== pk.sentN) { pk.sentN = n; v.onIntent({ type: 'peek', on: true, n }); }   // his count, to the table
    // the angles: the top one stands at THETA whatever lifts under it, the ones below follow at less
    this.seatXZ(pk.seat, this.dir);
    let any = false;
    for (let i = 0; i < MAXN; i++) {
      const target = i < n ? (pk.me ? THETA : THETA_HAND) * (0.38 + 0.62 * (n - i) / n) : 0, s = pk.st[i];
      spring(s, target, 300, held ? 30 : 24, dt);
      if (s.x < 0) { s.x = 0; if (s.v < 0) s.v = 0; }
      if (s.x > 0.002 || Math.abs(s.v) > 0.05) any = true;
    }
    if (!held && !any) { this.releaseHand(pk.seat); this.pk = null; this.edgeOn = false; this.top.clear(); return; }
    // the hinge: the far edge, across the way he looks, of the farthest-back of the cards that can lift
    const C = f.C; this.top.clear();
    let hinge = Infinity;
    for (let i = 0; i < Math.max(cap, n); i++) {
      const id = f.pile[len - 1 - i], c = C[id]; this.top.set(id, i);
      if (!c || c.kind !== 'pile' || !c.pv) { continue; }
      const sn = Math.sin(c.pr), cs = Math.cos(c.pr), d = this.dir; // the card's long axis (sin, cos) and its width axis (cos, -sin)
      const ext = Math.abs(cs * d.x - sn * d.z) * W2 + Math.abs(sn * d.x + cs * d.z) * H2;
      hinge = Math.min(hinge, c.pv.x * d.x + c.pv.z * d.z - ext);
    }
    this.hinge = Number.isFinite(hinge) ? hinge : 0;
    this.edgeOn = false;
  }
  // ---- per card, after it is placed (flow.update): the lifted ones turn about the hinge
  lift(c, M) {
    const pk = this.pk; if (!pk) return;
    const i = this.top.get(c.id); if (i === undefined) return;
    const th = pk.st[i].x; if (th < 0.0005) { if (i === 0) this.edgeOn = false; return; }
    const d = this.dir, e = M.elements;
    // the card's near edge, before it turns (which of its four edges faces him)
    const ax = _a.set(e[0], 0, e[2]).normalize(), az = _b.set(e[8], 0, e[10]).normalize();
    const dx = ax.x * d.x + ax.z * d.z, dz = az.x * d.x + az.z * d.z;
    let ex = 0, ez = 0; if (Math.abs(dx) * W2 > Math.abs(dz) * H2) ex = Math.sign(dx) * CARD_W / 2; else ez = Math.sign(dz) * CARD_H / 2;
    // the hinge line: level, across his look, through (hinge along d) at the card's own height; turn the card up about it
    _l.set(-d.z, 0, d.x);
    _h.set(this.hinge * d.x, e[13], this.hinge * d.z);
    _m1.makeTranslation(-_h.x, -_h.y, -_h.z); _r.makeRotationAxis(_l, th); _m2.makeTranslation(_h.x, _h.y, _h.z);
    M.premultiply(_m1); M.premultiply(_r); M.premultiply(_m2);
    if (i === 0) { this.edge.set(ex, 0, ez).applyMatrix4(M); this.edgeOn = true; }
  }
}

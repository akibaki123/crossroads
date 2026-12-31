// Where every one of the 160 cards is, and how it gets from one place to the next. Places: the deck
// (a squared stack, face down), the pile (where each hand put it, the messy heap growing in height),
// a person's fan (in their left hand), your hand (handui.js), a person's hand (carried), the air (a
// flick, a deal), laid open on the cloth (round end). A card never pops: every change of place starts
// from where the card is now.

import * as THREE from 'three';
import { TABLE_Y, TABLE_R, DECK, CARD_T, CARD_W, CARD_H, seatAngle, CLOTH_TOP } from './rig.js';
import { faceIndex, flatMatrix, FAN_C } from './cards.js';
import { FLIP_T, flipEase } from './handui.js';
import { clamp } from './gfx.js';
import { Task } from './tasks.js';
import { PileFx } from './pilefx.js';
import { planTurn, turnQuat, wrapPi, heading, slideLeft, SLIDE_TAU, SLIDE_DUR } from './throw.js';
import { TABLE_SCALE, suitPath } from './cards.js';
// Cards lying on the cloth (the pile, the deck, cards laid open) are drawn thin (40% of a card in the hand)
// and stacked by order only: card k of a stack at its base + k * STEP, STEP 1.3x their thickness. They
// lie perfectly flat, so no two can ever cut through each other whatever their turn or offset (the
// owner: 'cards are clipping sometimes'). A card landing on a stack is held above the one under it.
export const LIE_T = CARD_T * 0.4, STEP = LIE_T * 1.3;
// The picked symbol, on the jack or joker that picked it (the owner: 'the card that made the change should
// show on itself the change'): a big round sticker in the middle of that card, 60% of its width, slapped
// on with a small bounce, there for as long as the card lies on the pile.
const STICK_TEX = {};
function stickerTex(suit, label = '') {
  const key = suit + label; if (STICK_TEX[key]) return STICK_TEX[key];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.arc(128, 134, 118, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(128, 128, 116, 0, Math.PI * 2); x.fill();
  x.lineWidth = 10; x.strokeStyle = '#ffb627'; x.beginPath(); x.arc(128, 128, 108, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 3; x.strokeStyle = '#1a1a1a'; x.beginPath(); x.arc(128, 128, 116, 0, Math.PI * 2); x.stroke();
  const col = suit === 'H' || suit === 'D' ? '#c8141e' : '#141418';
  if (label) { // a joker: it became the 7 of the symbol under it ('7' and that symbol)
    x.fillStyle = col; x.font = '900 120px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 92, 132);
    suitPath(x, suit, 178, 132, 92); x.fill();
  } else { suitPath(x, suit, 128, 132, 150); x.fillStyle = col; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (STICK_TEX[key] = t);
}
const STICK_GEO = new THREE.CircleGeometry(CARD_W * 0.3, 40).rotateX(-Math.PI / 2);
const _lieS = new THREE.Vector3(TABLE_SCALE, 0.4, TABLE_SCALE), _deckS = new THREE.Vector3(1.45, 0.4, 1.45); // the deck: one card's footprint (a smaller card, tall stack)
const _c4 = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
// raise a card's matrix so its lowest corner is at least `floor` (only when it is over the stack: within r of x, z)
export function liftAbove(M, floor, x = 0, z = 0, r = 0.6) {
  const e = M.elements, px = e[12], pz = e[14];
  if ((px - x) ** 2 + (pz - z) ** 2 > r * r) return 0;
  let lo = Infinity, i = 0;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const v = _c4[i++].set(sx * CARD_W / 2, sy * CARD_T / 2, sz * CARD_H / 2).applyMatrix4(M); if (v.y < lo) lo = v.y;
  }
  const up = floor - lo; if (up > 0) { e[13] += up; return up; }
  return 0;
}

// (fix round, 17 Dec) A card in flight never reads as a needle: a card seen edge-on (its face plane through
// the eye) is a thin white splinter. While it flies, it is tilted toward the eye just enough that at least
// `thr` of its face shows (|normal . view| >= thr); w (0..1) fades the tilt in and out so nothing pops at the
// ends of a flight. A card that must turn over (face down to face up) crosses edge-on in one frame. The turn
// is about `pivot` (its centre, or the fingers holding it).
const _an = new THREE.Vector3(), _ap = new THREE.Vector3(), _avd = new THREE.Vector3(), _aax = new THREE.Vector3(), _aq = new THREE.Quaternion(), _am = new THREE.Matrix4(), _am2 = new THREE.Matrix4();
export function antiNeedle(M, eye, thr, pivot = null) {
  if (!(thr > 0.001) || !eye) return 0;
  const e = M.elements;
  _an.set(e[4], e[5], e[6]); const nl = _an.length(); if (nl < 1e-9) return 0; _an.divideScalar(nl);
  _ap.set(e[12], e[13], e[14]); _avd.subVectors(_ap, eye); const dl = _avd.length(); if (dl < 1e-6) return 0; _avd.divideScalar(dl);
  const d = _an.dot(_avd); if (Math.abs(d) >= thr) return 0;
  const want = d >= 0 ? thr : -thr, th = Math.acos(Math.max(-1, Math.min(1, d))) - Math.acos(want);
  _aax.crossVectors(_an, _avd); if (_aax.lengthSq() < 1e-12) return 0; _aax.normalize();
  _aq.setFromAxisAngle(_aax, th); const P = pivot || _ap;
  _am.makeTranslation(-P.x, -P.y, -P.z).premultiply(_am2.makeRotationFromQuaternion(_aq)).premultiply(_am2.makeTranslation(P.x, P.y, P.z));
  M.premultiply(_am);
  return th;
}
// a turned card in another's fan rises this much (m) out of it: mid-spin, and while it is shown
const FLIP_UP = 0.012;
// once turned: risen this much (m) out of the fan, straightened this share of its lean in the fan, tilted (rad) so its face looks
// up toward the table's middle rather than down into the cloth
const FLIP_LOOK = { rise: 0.055, straight: -0.9, tilt: -0.35 };
// a wrong card from another seat (bounceOut): its flight down to the pile, how long it lies there face up, its flight back (s)
const BOUNCE = { down: 0.35, lie: 0.8, up: 0.45 };
const NEEDLE = 0.32, _fanP = new THREE.Vector3(); // the least of its face a flying card shows
const PILE_R = 0.16; // the engine's: a card let go further out is pulled in to the heap (metres from the centre)

const PI = Math.PI;
const _p3 = new THREE.Vector3(), _p4 = new THREE.Vector3(), _p5 = new THREE.Vector3(), _p6 = new THREE.Vector3(), _p7 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion(), _q5 = new THREE.Quaternion(), _s3 = new THREE.Vector3();
const DECK_HOME = { x: DECK.x, z: DECK.z };
const DOWN_REST = { tap: false }; // (the down round) the left hand's rest by his stack
const _spot = { x: 0, z: 0, y: 0, rot: 0 };
const ease = (u) => u * u * (3 - 2 * u);
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();

export class Flow {
  constructor(view, cs, hand) {
    this.v = view; this.cs = cs; this.hand = hand;
    this.C = Array.from({ length: 160 }, (_, id) => ({ id, kind: 'deck', seat: -1, i: 0, mv: null, task: null, card: null, pos: new THREE.Vector3(DECK.x, TABLE_Y, DECK.z), quat: new THREE.Quaternion(), held: null, open: false }));
    this.deck = []; for (let i = 0; i < 160; i++) this.deck.push(i);
    this.pile = []; this.pileH = []; this.pileM = new Map();
    this.fx = new PileFx(view, this); // handling the pile: tidy, peek (pilefx.js); this.pileRate: how fast a landed card eases to its spot
    this.stickers = new Map(); // card id -> { mesh, t } (the picked symbol on the jack or joker that picked it)
    this.fans = []; // per seat: ids in fan order (the snapshot's)
    this.snap = null; this.tasks = [];
    this.deckCut = null; this.cutHover = -1;
    this.pending = new Map(); // your cards let go over the table, waiting for the engine's word
    this.seenUp = new Set(); // ids lying face up on the deck (the engine's deckSeen)
        this.flyIn = new Map(); // cards coming into your hand from the deck: their world matrix to start from
    this.queue = []; // per seat: tasks waiting for the hand
    this.reaching = {}; // per seat: a swipe under way (reach event), waiting for its play
    this.holding = {}; // per seat: cards held ready out of the fan (ULETANJE pre-hold), a task with o.hold
    this.cut = null; // the cut, while it is shown: { t, ids (the lifted block, bottom card = the start card), seat, ... }
    this.dealQ = []; // dealt cards waiting for the dealer's hand (they fly one at a time once the cut is shown)
    this.dealT = 0; this.splitAt = -1;
    this.downs = []; // (the down round) per seat: the ids lying face down in front of him (in his fan's order), or null
    this.myDown = null; // his own C, before the engine's word: { on, t } (the snapshot wins once it agrees, or after 1.5 s)
  }
  // ---- LAID FACE DOWN (the down round, 20 Dec; his 14:30 "put cards on the table facing down while you do some of these stuff").
  // A seat's cards lying face down on the cloth in front of him, a little loose: where his left hand rests (an actor's 'rest' pose).
  // Is his own stack down: his own C first (shown at once), then the engine's word
  mineDown(s = this.snap) {
    const st = s && s.seats && s.seats[this.v.you], eng = !!(st && st.down > 0);
    const m = this.myDown;
    if (m && (m.on === eng || this.v.T - m.t > 1.5)) this.myDown = null;
    return this.myDown ? this.myDown.on : eng;
  }
  // his C (or a click on the stack, or a deck click while down): the picture now, the intent to the engine
  setMyDown(on) {
    if (on === this.mineDown()) return false;
    const s = this.snap; if (!s || !s.you || (on && !(s.you.hand || []).length)) return false;
    if (on && !(s.phase === 'deal' || s.phase === 'play')) return false;
    this.myDown = { on, t: this.v.T };
    this.v.onIntent({ type: on ? 'down' : 'up' });
    this.apply(s);
    return true;
  }
  // where a seat's stack lies (world x, z) and which way it is turned
  downSpot(seat, out) {
    const a = this.v.actors[seat], ang = seat === this.v.you || !a ? this.v.camYaw : a.angle;
    // inside the props' ring (shared-layout.js: nothing nearer the middle than 0.53), between it and the pile, straight in front of his
    // seat, so it reads from every chair; the dealer's goes a little to his left of the deck, which lies in front of him
    const r = 0.41, dealer = this.snap && this.snap.dealer === seat, side = dealer ? 0.15 : 0, lx = -Math.cos(ang), lz = Math.sin(ang);
    out.x = Math.sin(ang) * r + lx * side; out.z = Math.cos(ang) * r + lz * side; out.rot = ang + 0.3;
    return out;
  }
  downMatrix(c, out) {
    const sp = this.downSpot(c.seat, _spot), k = c.i || 0;
    // loose, as a real stack put down by hand: each card a little off (its edge shows, so the stack reads as so many cards)
    const j = ((c.id * 7919) % 97) / 97 - 0.5, j2 = ((c.id * 104729) % 89) / 89 - 0.5;
    return flatMatrix(out, sp.x + j * 0.022, CLOTH_TOP + LIE_T / 2 + 0.0004 + k * STEP, sp.z + j2 * 0.022, sp.rot + j * 0.35, true, 0, 0, _lieS);
  }
  // the top of a seat's stack (world), for the hand that rests on it and the click that picks it up; null when nothing lies there
  downTop(seat, out) {
    const ids = this.downs[seat]; if (!ids || !ids.length) return null;
    const sp = this.downSpot(seat, _spot);
    return out.set(sp.x, CLOTH_TOP + ids.length * STEP + LIE_T, sp.z);
  }
  downHit(ndc) {
    const top = this.downTop(this.v.you, _p4); if (!top) return false;
    const r = new THREE.Raycaster(); r.setFromCamera(ndc, this.v.camera);
    const R = CARD_H * TABLE_SCALE * 0.6 + 0.01;
    const box = new THREE.Box3(new THREE.Vector3(top.x - R, TABLE_Y, top.z - R), new THREE.Vector3(top.x + R, top.y + 0.01, top.z + R));
    return !!r.ray.intersectBox(box, _p5);
  }

  // ------------------------------------------------------------------------------------------------
  apply(s) {
    const fresh = !this.snap; // (mpfix) the first snapshot of a rebuilt table (a friend joined or left): every card is put where it is, no flight
    this.snap = s;
    const C = this.C, want = new Map(); // id -> { kind, seat, i }
    (s.pile || []).forEach((c, i) => { want.set(c.id, { kind: 'pile', i, x: c.x, z: c.z, rot: c.rot }); C[c.id].card = c; });
    for (const st of s.seats || []) {
      if (st.seat === this.v.you) continue;
      // (the down round) laid face down in front of him: his cards are a stack on the cloth, his fan empty
      if (st.down > 0) { const ids = (st.ids || []).slice(); ids.forEach((id, i) => want.set(id, { kind: 'down', seat: st.seat, i })); this.downs[st.seat] = ids; this.fans[st.seat] = []; continue; }
      this.downs[st.seat] = null;
      (st.ids || []).forEach((id, i) => want.set(id, { kind: 'fan', seat: st.seat, i }));
      const ids = (st.ids || []).slice();
      // a card a hand is about to take out of this fan stays in it (at its old spot) until pinched
      for (const c of C) if (c.task && !c.task.attached && c.kind === 'fan' && c.seat === st.seat && !ids.includes(c.id)) ids.splice(Math.min(c.fanAt ?? ids.length, ids.length), 0, c.id);
      this.fans[st.seat] = ids;
    }
    // cards turned round to the table in other hands (the flip round): their faces are public now
    this.shown = new Set();
    for (const st of s.seats || []) if (st.seat !== this.v.you) for (const c of st.shown || []) { this.shown.add(c.id); C[c.id].card = c; this.cs.setFace(c.id, faceIndex(c)); }
    const myDn = s.you && s.you.hand ? this.mineDown(s) : false;
    this.downs[this.v.you] = myDn ? s.you.hand.map((c) => c.id) : null;
    if (s.you && s.you.hand && myDn) { // (the down round) his own cards lying face down: the fan is empty, they are a stack in front of him
      s.you.hand.forEach((c, i) => { want.set(c.id, { kind: 'down', seat: this.v.you, i }); C[c.id].card = c; });
      for (const [id] of this.pending) if (!s.you.hand.some((c) => c.id === id) || this.v.T - this.pending.get(id).t > 4) { this.pending.delete(id); if (!s.you.hand.some((c) => c.id === id)) C[id].fromHand = true; }
      this.hand.set([], null); this.hand.picked = []; this.flyIn.clear();
    } else if (s.you && s.you.hand) {
      for (const c of s.you.hand) { want.set(c.id, { kind: 'you' }); C[c.id].card = c; }
      // (the down round) picked up: each card flies from where it lay on the cloth into its slot (the hand's own fly-in)
      for (const c of s.you.hand) { const k = C[c.id]; if (k.kind === 'down' && !k.task) { this.flyIn.set(c.id, this.cs.M[c.id].clone()); k.kind = 'you'; k.seat = -1; k.mv = null; } }
      // cards you let go stay on the cloth until the engine answers (a play lands them, a bounce returns them)
      for (const [id, p] of this.pending) if (!s.you.hand.some((c) => c.id === id) || this.v.T - p.t > 4) { this.pending.delete(id); if (!s.you.hand.some((c) => c.id === id)) C[id].fromHand = true; }
      this.hand.set(s.you.hand.filter((c) => !this.pending.has(c.id)), this.flyIn);
      this.flyIn.clear();
    }
    if (s.reveal) for (const r of s.reveal) r.hand.forEach((c, i) => { C[c.id].card = c; });
    // faces we know
    for (const c of s.pile || []) this.cs.setFace(c.id, faceIndex(c));
    if (s.you) for (const c of s.you.hand || []) this.cs.setFace(c.id, faceIndex(c));
    // the pile's heights: a card lies on whatever it overlaps
    this.pile = (s.pile || []).map((c) => c.id);
    this.layPile(s.pile || []);
    // everything else is in the deck (kept in a stable order; new arrivals go under)
    const inDeck = new Set();
    for (let id = 0; id < 160; id++) if (!want.has(id)) inDeck.add(id);
    this.deck = this.deck.filter((id) => inDeck.has(id));
    for (const id of inDeck) if (!this.deck.includes(id)) this.deck.unshift(id);
    // (his 16 Dec 23:48) the cards put back on the deck that everyone saw: they lie face up on top, in the engine's order
    this.seenUp = new Set((s.deckSeen || []).map((c) => c.id));
    if (s.deckSeen) for (let j = s.deckSeen.length - 1; j >= 0; j--) { const id = s.deckSeen[j].id, k = this.deck.indexOf(id); if (k >= 0) { this.deck.splice(k, 1); this.deck.push(id); } }
    // a card a hand is about to draw stays on top of the deck until the fingers have it
    for (const c of C) if (c.task && !c.task.attached && c.kind === 'deck') { const i = this.deck.indexOf(c.id); if (i >= 0) this.deck.splice(i, 1); this.deck.push(c.id); inDeck.add(c.id); }
    this.deck.forEach((id, i) => want.set(id, { kind: 'deck', i }));
    // move every card whose place changed (unless a hand is carrying it: the task lands it)
    for (let id = 0; id < 160; id++) {
      const c = C[id], w = want.get(id);
      if (c.task) { c.after = w; continue; }
      if (c.bounce) { if (fresh) c.bounce = null; else { c.after = w; continue; } }   // (a wrong card on its way down and back: bounceOut)
      if (this.pending.has(id)) continue;
      if (fresh && w.kind !== 'you') { c.kind = w.kind; c.seat = w.seat ?? -1; c.i = w.i ?? 0; c.mv = null; c.fl = null; c.pv = null; continue; } // (it used to fly there from the deck: the whole pile hopped)
      if (c.fromHand) { c.fromHand = false; if (w.kind === 'pile' && (c.kind === 'you' || c.kind === 'down')) { this.settle(c, w); continue; } }   // ('down': played while his cards lay on the cloth: it landed and then flew there once more, 22 Dec)
      if (this.cut && this.cut.ids.includes(id) && w.kind === 'deck') { c.kind = 'deck'; continue; } // the cut moves it
      if (this.cut && id === this.cut.start) { c.kind = w.kind; c.seat = -1; continue; } // laid down by the cut
      // the deal: a card leaving the deck for a fan waits for the dealer's hand (one at a time, rhythmic)
      if ((c.kind === 'deck' || c.kind === 'dealwait') && w.kind === 'fan' && (this.cut || this.dealQ.length || (s.phase === 'deal'))) { if (c.kind !== 'dealwait') { c.kind = 'dealwait'; c.dealTo = w; this.dealQ.push(id); } else c.dealTo = w; continue; }
      if (c.kind === 'dealwait') { if (w.kind === 'fan') { c.dealTo = w; continue; } const q = this.dealQ.indexOf(id); if (q >= 0) this.dealQ.splice(q, 1); }
      if (c.kind !== w.kind || c.seat !== (w.seat ?? -1)) this.moveTo(c, w, c.kind === 'deck' || w.kind === 'deck' ? 0.45 : 0.35);
      else { c.i = w.i; }
    }
    if (s.deckSeen) for (const c of s.deckSeen) this.cs.setFace(c.id, faceIndex(c));
  }
  moveTo(c, w, dur = 0.35, arc = 0.06) {
    c.pv = null; c.fl = null; c.slide = null;
    const fromM = this.cs.M[c.id];
    const had = c.kind !== 'init';
    c.mv = { fp: new THREE.Vector3(), fq: new THREE.Quaternion(), fs: new THREE.Vector3(), t: 0, dur, arc, layer0: this.cs.layer[c.id] };
    fromM.decompose(c.mv.fp, c.mv.fq, c.mv.fs);
    if (fromM.elements[0] === 0 && fromM.elements[5] === 0) c.mv = null; // never drawn yet: no move
    c.kind = w.kind; c.seat = w.seat ?? -1; c.i = w.i ?? 0;
  }
  // (the mpfix round, 18 Dec) his own card, lying on the heap since he let go of it: the engine's word puts it on the pile where it
  // lies (its place is the one it was shown at, worked out the engine's way; its height is its place in the engine's order). It used
  // to hover 3 cm up and then hop to its place in a 6 cm arc, coming down under any card that landed meanwhile
  settle(c, w) { c.kind = 'pile'; c.seat = -1; c.i = w.i ?? 0; c.mv = null; c.fl = null; c.slide = null; c.pv = null; }
  // where his card lies while the engine has not answered: its spot on the heap as the engine will make it (pulled in to PILE_R,
  // a bundle spread the engine's way), on top of everything landed so far (it is the latest card he knows of)
  pendingMatrix(pd, out) {
    const sp = this.pileSpot(pd, this.pile.length + this.unjudgedBelow(pd.seq), _spot);
    return flatMatrix(out, sp.x, sp.y, sp.z, sp.rot, false, 0, 0, _lieS);
  }
  layPile(pile) {
    this.pileH.length = 0;
    for (let k = 0; k < pile.length; k++) this.pileH.push(this.pileY(k));
  }
  // ---- THE HEAP'S LAYOUT, in one place (the owner's later "tidy": ease the cards toward a neater stack HERE).
  // pileY(k): the height of the centre of the k-th card from the bottom. pileSpot(pc, k, out): where that card lies,
  // from its entry pc (x, z in metres from the centre, rot) in the snapshot, or from the drop before the engine's play
  // has come: out = { x, z, y, rot } with rot already turned to read from your seat (readRot). The flight of a played card
  // (tasks.js landing(), flow.js tracks) and placeMatrix's 'pile' case ask only this, so nothing else knows the layout.
  pileY(k) { return CLOTH_TOP + LIE_T / 2 + 0.0004 + k * STEP; }
  pileSpot(pc, k, out) {
    let x = pc.x, z = pc.z, rot = this.readRot(pc.rot || 0);
    const y = k < this.pileH.length ? this.pileH[k] : this.pileY(k);
    // a stack of 7s standing: its cards fanned out across the top of the pile so each one counts
    const d = this.snap && this.snap.debt, L = this.pile.length;
    if (d && (d.kind === 'seven') && d.stack >= 2 && k >= L - d.stack && this.snap.pile[k] === pc) {
      const j = k - (L - d.stack), s = d.stack, ya = this.v.camYaw, rx = Math.cos(ya), rz = -Math.sin(ya), tx = Math.sin(ya), tz = Math.cos(ya);
      const top = this.snap.pile[L - s] || pc, off = (j - (s - 1) / 2) * 0.085;
      x = top.x * 0.5 + rx * off + tx * (0.02 * j - 0.03); z = top.z * 0.5 + rz * off + tz * (0.02 * j - 0.03);
      rot = this.v.camYaw + PI + (j - (s - 1) / 2) * -0.16;
    }
    out.x = x; out.z = z; out.y = y; out.rot = rot; return out;
  }
  stick(id, suit, label = '') {
    const old = this.stickers.get(id); if (old) { this.v.scene.remove(old.mesh); old.mesh.material.dispose(); }
    const m = new THREE.Mesh(STICK_GEO, new THREE.MeshLambertMaterial({ map: stickerTex(suit, label), transparent: true, alphaTest: 0.02 }));
    m.matrixAutoUpdate = false; m.frustumCulled = false; this.v.scene.add(m);
    this.stickers.set(id, { mesh: m, t: 0, suit });
  }
  updateStickers(dt) {
    if (this.jokerWait != null && this.snap && this.snap.wantSuit) { this.stick(this.jokerWait, this.snap.wantSuit, '7'); this.jokerWait = null; }
    for (const [id, st] of this.stickers) {
      const c = this.C[id];
      if (!c || c.kind !== 'pile') { this.v.scene.remove(st.mesh); st.mesh.material.dispose(); this.stickers.delete(id); continue; }
      st.t += dt;
      // slapped on: it comes in big and a hair high, lands, bounces once and settles
      const u = Math.min(1, st.t / 0.6), k = 1 + 0.5 * Math.exp(-6 * u) * Math.cos(7 * u), lift = 0.03 * Math.max(0, 1 - u / 0.2);
      // on the card's face, between it and the card above (card-local units: the card's own matrix scales them)
      // on the card's face (between it and the card above), always turned to read from your seat
      const e = this.cs.M[id].elements, sc = TABLE_SCALE * k;
      _e.set(0, this.v.camYaw, 0, 'YXZ'); _q.setFromEuler(_e);
      st.mesh.matrix.compose(_p.set(e[12], e[13] + LIE_T / 2 + 0.00004 + lift * 0.4, e[14]), _q, _s.set(sc, 1, sc)); _s.set(1, 1, 1);
      st.mesh.matrixWorldNeedsUpdate = true;
      st.mesh.visible = this.cs.layer[id] !== 2;
    }
  }
  // the top face of the whole pile (a card arriving must stay above it)
  pileTop() { const n = this.pile.length; return n ? this.pileH[n - 1] + LIE_T / 2 : CLOTH_TOP; }

  // ------------------------------------------------------------------------------------------------
  // events: hands move the cards
  event(ev) {
    const v = this.v, C = this.C;
    this.fx.event(ev);
    if (ev.type === 'reach') { this.reachStart(ev); return; }
    // (the down round) a bot's picked-out cards leave its fan: their faces come now, so they read in the air (engine.js MOMENTS)
    if (ev.type === 'flight') { const t = this.reaching[ev.seat]; for (const c of ev.cards || []) if (c.rank && this.C[c.id].task) this.cs.setFace(c.id, faceIndex(c)); else if (c.rank && t && t.ids.length === (ev.cards || []).length) this.cs.setFace(t.ids[(ev.cards || []).indexOf(c)], faceIndex(c)); return; }
    if (ev.type === 'cut') { this.cutStart(ev); return; }
    if (ev.type === 'hold') { this.holdStart(ev.seat, ev.n || 1, ev.shown); return; }
    if (ev.type === 'revealed') { this.holdReveal(ev.seat, ev.cards || []); return; }
    if (ev.type === 'unhold') { this.holdEnd(ev.seat); return; }
    if (ev.type === 'bounce' && ev.why === 'beaten' && this.reaching[ev.seat]) { const t = this.reaching[ev.seat]; t.o.cancel = true; delete this.reaching[ev.seat]; return; }
    if (ev.type === 'play' && ev.seat !== v.you && !this.reaching[ev.seat] && this.holding[ev.seat]) { this.reachStart({ seat: ev.seat, n: ev.cards.length, drop: ev.drop, t: 0, lands: 0.25 }); }
    if (ev.type === 'play' && ev.seat !== v.you && this.reaching[ev.seat]) { this.reachPlay(ev); }
    else if (ev.type === 'play') {
      // a joker becomes the 7 of the symbol under it: its sticker says so (from the event, or the snapshot's wantSuit)
      for (const c of ev.cards || []) if (c.rank === 'JK') { const su = ev.jokerSuit || ev.suit || (this.snap && this.snap.wantSuit); if (su) this.stick(c.id, su, '7'); else this.jokerWait = c.id; }
      if (ev.seat === v.you) { for (const c of ev.cards) { if (this.pending.has(c.id)) { this.pending.delete(c.id); C[c.id].fromHand = true; } this.cs.setFace(c.id, faceIndex(c)); } return; }
      const a = v.actors[ev.seat]; if (!a) return;
      for (const c of ev.cards) this.cs.setFace(c.id, faceIndex(c));
      const ids = ev.cards.map((c) => c.id).filter((id) => C[id].kind === 'fan' || C[id].kind === 'deck');
      if (!ids.length) return;
      // another human's play (his hand is streamed with setHand): it goes down at once, from where it is
      if (a.human) { ids.forEach((id, k) => this.flyToPile(C[id], 0.2, k, ids.length)); return; }
      for (const id of ids) C[id].fanAt = (this.fans[ev.seat] || []).indexOf(id);
      this.startTask(a, 'play', ids, { drop: ev.drop || { x: 0, z: 0, rot: 0 }, style: a.spec.place, jump: ev.jump, speed: ev.jump ? 1.6 : 1 });
    } else if (ev.type === 'draw') {
      const ids = ev.cards.map((c) => c.id);
      for (const c of ev.cards) if (c.rank && (ev.shown || ev.seat === v.you)) this.cs.setFace(c.id, faceIndex(c));
      if (ev.cheat != null || ev.finger != null) { if (ev.seat !== v.you) for (const id of ids) this.cs.M[id].makeScale(0, 0, 0); if (this.onEvent) this.onEvent(ev); return; }   // (teleported, engine.js `handed`: gone from the deck, there in the hand; moveTo leaves out the way of a card that wasn't drawn)
      if (ev.seat === v.you) { // into your hand: from the top of the deck
        for (const id of ids) { const m = new THREE.Matrix4(); this.placeMatrix({ id, kind: 'deck' }, m); m.setPosition(DECK.x, this.deckTopY() + 0.01, DECK.z); this.flyIn.set(id, m); }
        return;
      }
      const a = v.actors[ev.seat]; if (!a) return;
      // a big grab is taken a few at a time by one hand; a hunt shows each card
      const per = ev.shown ? 1 : Math.max(1, Math.ceil(ids.length / 3));
      for (let k = 0; k < ids.length; k += per) {
        const part = ids.slice(k, k + per);
        this.startTask(a, 'draw', part, { shown: !!ev.shown, eaten: ev.eaten || 0, speed: 1 / (1 + 0.03 * (ev.eaten || 0)) });
      }
    } else if (ev.type === 'putback') {
      // the cards after the diamond that ended the hunt: lifted off the deck, shown face up to the table, laid back on top
      const cards = ev.cards || [];
      for (const c of cards) if (c.rank) this.cs.setFace(c.id, faceIndex(c));
      // top first in the event: the first card is the one the next draw takes, so it is laid last (it ends on top)
      const ids = cards.map((c) => c.id).reverse();
      if (ev.seat === v.you) {
        ids.forEach((id, k) => { const c = C[id]; if (c.kind !== 'deck') return; this.moveTo(c, { kind: 'deck' }, 0.95, 0.16); if (c.mv) { c.mv.t = -0.5 - 0.35 * k; c.mv.spin = 0.9; } });
        return;
      }
      const a = v.actors[ev.seat]; if (!a) return;
      for (const id of ids) {
        this.startTask(a, 'draw', [id], { shown: true, put: true, speed: 1 });
        C[id].after = { kind: 'deck', seat: -1, i: 0 };
      }
    } else if (ev.type === 'suit' && ev.suit) {
      const id = this.pile.length ? this.pile[this.pile.length - 1] : -1;
      if (id >= 0) this.stick(id, ev.suit);
    } else if (ev.type === 'bounce') {
      if (ev.seat === v.you) { for (const c of ev.cards) { this.pending.delete(c.id); const m = this.cs.M[c.id].clone(); this.flyIn.set(c.id, m); } }
      else if (ev.why !== 'beaten') this.bounceOut(ev);
    }
    if (this.onEvent) this.onEvent(ev);
  }
  // ------------------------------------------------------------------------------------------------
  // THE CUT (the owner: 'improve cutting animation and how it works'). The deck stands in front of the
  // cutter. On the cut event: the top block (at of the deck) lifts clear, turns so its bottom card faces
  // you, held up about a second (big), that card goes down face up in the middle as the start card, the
  // rest of the block goes back on the deck and the deck slides to the dealer, who then flicks the
  // dealt cards round one at a time. About 2.5 s. The cutter's character does it with its own hand.
  seatDir(seat, out) {
    const a = this.v.actors[seat], ang = seat === this.v.you || !a ? this.v.camYaw : a.angle;
    return out.set(Math.sin(ang), 0, Math.cos(ang));
  }
  deckHome(dt) {
    const s = this.snap, ph = s && s.phase, g = _p3;
    if (this.cut && this.cut.t < 2.0) this.seatDir(this.cut.seat, g).multiplyScalar(0.42);
    else if (ph === 'cut' && s.cutter >= 0) this.seatDir(s.cutter, g).multiplyScalar(0.42);
    else if (s && s.dealer >= 0 && s.seats) {
      // between the dealer and the pile (during the deal and the play); if he is the dealer, off to the side of his own hand
      this.seatDir(s.dealer, g).multiplyScalar(0.38);
      if (s.dealer === this.v.you) { const a = this.v.camYaw + 0.95; g.set(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); }
    } else g.set(DECK_HOME.x, 0, DECK_HOME.z);
    const k = Math.min(1, dt * 4); DECK.x += (g.x - DECK.x) * k; DECK.z += (g.z - DECK.z) * k;
  }
  cutStart(ev) {
    const L = this.deck.length; if (!L) return;
    const at = Math.min(0.9, Math.max(0.1, +ev.at || 0.5)), k = Math.min(L - 1, Math.max(2, Math.round(at * L)));
    const start = ev.card && ev.card.id != null ? ev.card.id : this.deck[L - k];
    // the start card is the block's bottom card (the deck's cards are all alike from outside: swap it there)
    const si = this.deck.indexOf(start), bi = L - k;
    if (si >= 0 && si !== bi) { [this.deck[si], this.deck[bi]] = [this.deck[bi], this.deck[si]]; }
    if (ev.card) this.cs.setFace(start, faceIndex(ev.card));
    const ids = this.deck.slice(L - k);
    this.cut = { t: 0, ids, start, seat: ev.seat, base: CLOTH_TOP + LIE_T / 2 + 0.0004 + (L - k) * STEP, q0: new THREE.Quaternion(), done: false };
    this.splitAt = -1;
    const a = this.v.actors[ev.seat]; if (a) { a.cutP = { at: new THREE.Vector3(), shape: 'pinch' }; }
  }
  cutOwns(id) { return this.cut.ids.includes(id) && this.cut.t < 1.6; }
  updateCut(dt) {
    this.deckHome(dt);
    // the split under your fingers while you are the cutter (handui sets cutHover)
    const s = this.snap;
    this.splitAt = s && s.phase === 'cut' && s.cutter === this.v.you && this.cutHover > 0 && !this.cut ? this.cutHover : -1;
    const cut = this.cut;
    // a bot (or a friend) about to cut: its hand at the side of the stack, feeling up and down for the spot
    if (!cut && s && s.phase === 'cut' && s.cutter !== this.v.you) {
      const a = this.v.actors[s.cutter];
      if (a && !(a.task && !a.task.done)) { a.cutP = a.cutP || { at: new THREE.Vector3(), shape: 'open' }; const h = this.deckTopY() - TABLE_Y; a.cutP.at.set(DECK.x, TABLE_Y + h * (0.45 + 0.3 * Math.sin(this.v.T * 2.2)) + 0.02, DECK.z); a.setMove(-1, 'handAt', a.cutP, 0.1); a.cutWait = true; }
    }
    if (cut) {
      cut.t += dt; const t = cut.t, cs = this.cs, n = cut.ids.length;
      const cam = this.v.camera.position, base = _p3.set(DECK.x, cut.base, DECK.z);
      const toYou = _v4.set(cam.x - DECK.x, 0, cam.z - DECK.z).normalize();
      // the block's pose: flat face down on the deck -> lifted -> turned to face your eyes, held up -> back
      const lift = ease(Math.min(1, t / 0.35)), turn = ease(clamp((t - 0.3) / 0.45, 0, 1)), back = ease(clamp((t - 1.65) / 0.4, 0, 1));
      // shown low, between the deck and the pile, under the cutter's chin, never over a face
      // shown low on the cloth between the deck and the pile, face up and tilted 40 degrees toward your seat
      // (it reads like a card on a stand; it never stands up in front of anybody's face)
      const show = _p4.copy(base).lerp(_p5.set(0, 0, 0), 0.4); show.y = TABLE_Y + 0.02 + CARD_H * TABLE_SCALE * 1.15 * 0.5 * Math.sin(0.7);
      const up = base.clone(); up.y += 0.09 * lift;
      const P = _p6.copy(up).lerp(show, turn * (1 - back)); if (back > 0) P.lerp(_p5.copy(base).setY(base.y + 0.004), back);
      // facing you: the bottom card's face toward the camera, its top edge up
      const hz = _v4.set(cam.x - show.x, 0, cam.z - show.z).normalize(), ct = Math.cos(0.7), stt = Math.sin(0.7);
      const nrm = _v5.set(hz.x * stt, ct, hz.z * stt), zc = _v6.set(-hz.x * ct, stt, -hz.z * ct), xc = _v7.crossVectors(nrm, zc);
      _m.makeBasis(xc, nrm, zc); const qShow = _q3.setFromRotationMatrix(_m);
      _e.set(0, PI / 2, PI, 'YXZ'); const qFlat = _q4.setFromEuler(_e);
      const Q = _q5.copy(qFlat).slerp(qShow, turn * (1 - back));
      const big = 1 + 0.15 * turn * (1 - back); // at most 1.15x a pile card
      const scl = _s3.set(TABLE_SCALE * big, 0.4, TABLE_SCALE * big);
      // the stack's own 'down' (from its bottom card into the block): along -normal when shown, up when flat
      const into = _v8.set(0, 1, 0).applyQuaternion(Q).multiplyScalar(-1); // the face of a face-down card looks down: the block sits on its back
      for (let j = 0; j < n; j++) {
        const id = cut.ids[j]; if (t >= 1.6) continue; // the rest of the block is back in the deck the moment the start card leaves
        const pos = _p7.copy(P).addScaledVector(into, j * STEP * big);
        cs.M[id].compose(pos, Q, scl); cs.layer[id] = 0;
      }
      // the start card goes down in the middle, face up (the snapshot has it on the pile)
      if (t >= 1.6 && !cut.laid) { cut.laid = true;
        for (const id of cut.ids) { const c = this.C[id]; if (id === cut.start || c.mv || c.fl) continue; const m = { t: 0, dur: 0.5, arc: 0, block: true, fp: new THREE.Vector3(), fq: new THREE.Quaternion(), fs: new THREE.Vector3() }; cs.M[id].decompose(m.fp, m.fq, m.fs); c.mv = m; }   // (round 3: the block goes back down in half a second: 64 cards popped 20 cm in one frame)
        const c = this.C[cut.start]; c.kind = 'pile'; this.moveTo(c, { kind: 'pile' }, 0.32, 0.05); c.kind = 'pile'; }
      // the cutter's hand rides with the block
      const a = this.v.actors[cut.seat];
      if (a && a.cutP && !(a.task && !a.task.done)) { a.cutP.at.copy(P); a.cutP.at.y = Math.max(P.y, TABLE_Y + 0.06); a.setMove(-1, 'handAt', a.cutP, 0.1); }
      if (t >= 1.9) { this.cut = null; if (a && a.cutP) { a.cutP = null; a.setMove(-1, 'rest', {}, 0.2); } this.dealT = 0.25; }
    }
    // the deal: the dealer flicks them round one at a time once the cut is shown
    if (!this.cut && this.dealQ.length) {
      this.dealT -= dt;
      if (this.dealT <= 0) {
        const id = this.dealQ.shift(), c = this.C[id];
        if (c && c.kind === 'dealwait') { const w = c.dealTo || { kind: 'deck' }; c.kind = 'deck'; this.moveTo(c, w, 0.26, 0.07); c.dealTo = null; if (c.mv) c.mv.spin = (id % 2 ? 1 : -1) * (0.7 + 0.5 * ((id * 37) % 11) / 11); } // (fix round) a dealt card tumbles a little on its way (a spin about the upright), so it never flies as a flat needle
        this.dealT = 0.1; // the engine's DEAL_GAP
        const d = s && this.v.actors[s.dealer];
        if (d && !(d.task && !d.task.done)) { d.dealP = d.dealP || { at: new THREE.Vector3(), shape: 'pinch' }; d.dealP.at.set(DECK.x, TABLE_Y + 0.08 + 0.03 * (this.dealQ.length % 2), DECK.z); d.setMove(-1, 'handAt', d.dealP, 0.3); d.dealing = true; }
      }
    } else if (!this.cut && s && this.v.actors[s.dealer] && this.v.actors[s.dealer].dealing) { const d = this.v.actors[s.dealer]; d.dealing = false; d.setMove(-1, 'rest', {}, 0.2); }
  }
  // ------------------------------------------------------------------------------------------------
  // HOLDING (the owner: "if you hold card for more then 2 sec others can see it"): a player holding cards
  // ready out of his fan; after 2 s the faces are known to everyone and the card turns to your seat
  holdStart(seat, n, shown) {
    if (seat === this.v.you || this.holding[seat] || this.reaching[seat]) return;
    const a = this.v.actors[seat]; if (!a) return;
    const fan = (this.fans[seat] || []).filter((id) => this.inFan(id) && !this.C[id].task);
    const sel = this.v.readable ? this.v.readable.selIds(seat).filter((id) => fan.includes(id)) : [];
    const ids = sel.length === n ? sel : this.takeFromFan(fan, n, shown); if (!ids.length) return; // (a person's clicked-up cards are the ones he takes out; else a turned card it names, else the last)
    if (a.task && !a.task.done) a.task.finish();
    for (const id of ids) { this.C[id].fanAt = fan.indexOf(id); }
    const t = new Task(this, a, 'play', ids, { drop: { x: 0, z: 0, rot: 0 }, style: a.spec.place, hold: true });
    for (const id of ids) this.C[id].task = t;
    (this.queue[a.seat] || (this.queue[a.seat] = [])).unshift(t);
    this.holding[seat] = t;
  }
  holdReveal(seat, cards) {
    let t = this.holding[seat];
    if (!t) { this.holdStart(seat, cards.length || 1); t = this.holding[seat]; if (!t) return; }
    if (t.o.revealed) return;
    // the cards in his hand become the real ones (their faces are public now)
    cards.forEach((c, k) => {
      const ph = t.ids[k], rid = c.id; if (rid == null) return;
      this.cs.setFace(rid, faceIndex(c));
      if (ph == null || ph === rid) return;
      const P = this.C[ph], R = this.C[rid];
      if (R.task && R.task !== t && R.task.attached && !R.task.released) return; // (in another hand right now: it stays there)
      this.cs.M[rid].copy(this.cs.M[ph]); this.cs.layer[rid] = this.cs.layer[ph];
      this.claim(rid, t); R.mv = null; R.pv = null; R.after = null; R.fanAt = P.fanAt; P.task = null; P.mv = null; P.pv = null; P.after = null;
      t.ids[k] = rid;
      const fan = this.fans[seat]; if (fan) { const i = fan.indexOf(rid), j = fan.indexOf(ph); if (i >= 0 && j >= 0) { fan[i] = ph; fan[j] = rid; } }
    });
    t.o.revealed = true; t.o.revT = t.t;
    this.flashAt(seat);
  }
  // (the fixes round, 21 Dec; his 16 Dec 23:13: "people tend to make fun of you or look like you stupid when you do that") another's wrong
  // card, on every screen: it goes down on the pile face up from wherever it is (his fan, his hand), lies there a moment for everyone to
  // see, then goes back into his fan. The event carries its face (engine MOMENTS: bounce 'all'). Bounced cards lie on top of the heap
  // ('open'), a little toward him; the snapshot's word on them waits until they are back (apply: c.bounce).
  bounceOut(ev) {
    const a = this.v.actors[ev.seat]; if (!a) return;
    const cards = (ev.cards || []).filter((c) => c && this.C[c.id]); if (!cards.length) return;
    for (const c of cards) this.claim(c.id, null);              // out of a hand's task (a card held ready, a play on its way)
    if (this.holding[ev.seat]) this.holdEnd(ev.seat);
    const d = this.seatDir(ev.seat, _p7), n = cards.length;
    cards.forEach((card, k) => {
      const c = this.C[card.id]; if (card.rank) this.cs.setFace(card.id, faceIndex(card));
      const side = (k - (n - 1) / 2) * 0.07;
      c.ox = d.x * 0.09 + d.z * side; c.oz = d.z * 0.09 - d.x * side; c.orot = this.readRot(a.angle + PI + (k - (n - 1) / 2) * 0.2); c.oi = k;
      c.bounce = { t: 0, seat: ev.seat, back: BOUNCE.down + BOUNCE.lie + k * 0.08 };
      c.after = null;
      this.track(c, 'open', -1, BOUNCE.down, { arc: 0.07 });
    });
  }
  bounceStep(dt) {
    for (const c of this.C) {
      const b = c.bounce; if (!b) continue;
      b.t += dt; if (b.t < b.back) continue;
      const w = c.after; c.bounce = null; c.after = null;
      if (!w || w.kind === 'fan') { this.pullToFan(c, w ? w.seat : b.seat, BOUNCE.up); c.fl.keep = true; }
      else if (w.kind === 'pile') this.flyToPile(c, 0.2);     // (the engine took it after all: a replay)
      else this.moveTo(c, w, BOUNCE.up);
    }
  }
  holdEnd(seat) { const t = this.holding[seat]; if (!t) return; delete this.holding[seat]; t.o.cancel = true; }
  // a quick small flash at the moment a held card becomes visible
  flashAt(seat) {
    if (!this.flash) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); this.flash.renderOrder = 30; this.v.scene.add(this.flash);
    }
    this.flash.userData = { seat, t: 0 };
  }
  updateHolds(dt) {
    // the snapshot's holding is the truth when it is there
    const s = this.snap;
    if (s && s.seats) for (const st of s.seats) {
      if (st.seat === this.v.you || st.holding === undefined) continue;
      const h = st.holding;
      if (h && h.n > 0 && !this.holding[st.seat] && !this.reaching[st.seat]) this.holdStart(st.seat, h.n);
      if (h && h.faces && h.faces.length && this.holding[st.seat] && !this.holding[st.seat].o.revealed) this.holdReveal(st.seat, h.faces);
      if (!h && this.holding[st.seat] && !this.holding[st.seat].o.go) this.holdEnd(st.seat);
    }
    for (const k in this.holding) { const t = this.holding[k]; if (t.done) delete this.holding[k]; }
    const f = this.flash;
    if (f && f.userData.seat != null) {
      const d = f.userData; d.t += dt; const t = this.holding[d.seat];
      if (!t || d.t > 0.45) { f.visible = false; d.seat = null; }
      else { f.visible = true; f.position.setFromMatrixPosition(this.cs.M[t.ids[0]]); const k = Math.sin(Math.PI * Math.min(1, d.t / 0.45)); f.scale.setScalar(0.5 * k + 0.05); f.material.opacity = k; }
    }
  }
  // which cards a hand takes out of a fan for a reach or a hold whose faces are not known yet: the shown ones it
  // names first (a turned card being played goes from its own slot), then from the end, never another turned card
  takeFromFan(fan, n, shown) {
    n = Math.max(1, n || 1);
    const named = (shown || []).filter((id) => fan.includes(id)).slice(0, n);
    const rest = fan.filter((id) => !named.includes(id) && !(this.shown && this.shown.has(id)));
    let ids = named.concat(rest.slice(Math.max(0, rest.length - (n - named.length))));
    if (ids.length < n) ids = ids.concat(fan.filter((id) => !ids.includes(id)).slice(-(n - ids.length)));
    return ids;
  }
  // the turn of each card in another's fan (c.turnOut, 0..1): toward 1 while the snapshot says it is shown (the next frame's placeMatrix uses it)
  updateShown(dt) {
    for (const c of this.C) {
      const want = c.kind === 'fan' && this.shown && this.shown.has(c.id) ? 1 : 0;
      if (want || c.turnOut > 0) c.turnOut = clamp((c.turnOut || 0) + clamp(want - (c.turnOut || 0), -dt / FLIP_T, dt / FLIP_T), 0, 1);
    }
  }
  // a bot starts its swipe: the hand takes n cards from the fan now and is timed to touch the pile at
  // ev.lands (host seconds); the play (with the faces) arrives then and the card is already down
  reachStart(ev) {
    const a = this.v.actors[ev.seat]; if (!a) return;
    const h = this.holding[ev.seat];
    if (h && !h.o.cancel && !h.done) { // the card he was holding ready goes now, timed to land at 'lands'
      delete this.holding[ev.seat];
      h.o.go = true; h.o.hold = false; h.o.reach = true; h.o.drop = ev.drop || h.o.drop;
      h.pinchAt.setFromMatrixPosition(this.cs.M[h.ids[0]]); // the carry starts where he holds it
      const T = h.T, dur = Math.max(0.2, (ev.lands ?? ev.t + 0.6) - (ev.t ?? 0) - this.lateBy(ev));
      h.t = (T.reach + 0.01) / h.speed; h.speed = (T.carry + T.place * 0.97) / dur; h.t = (T.reach + 0.01) / h.speed;
      h.lands = ev.lands; this.reaching[ev.seat] = h; return;
    }
    const fan = (this.fans[ev.seat] || []).filter((id) => this.inFan(id) && !this.C[id].task);
    // (optional) a swipe that names its cards (ev.cards, with faces) takes exactly those out of the fan and shows their faces
    // from the first moment, so the card reads in the air; else the cards it picked out (the event's ids, when it says: they
    // stand raised in its fan until `from`); else a card turned round to the table that it names (ev.shown, the flip round),
    // then the last n, and the faces come with the play
    const named = ev.cards && ev.cards.length && ev.cards.every((c) => c && c.id != null && fan.includes(c.id));
    const picked = !named && Array.isArray(ev.ids) && ev.ids.length && ev.ids.every((id) => fan.includes(id)) ? ev.ids.slice() : null;
    const ids = named ? ev.cards.map((c) => c.id) : picked || this.takeFromFan(fan, ev.n, ev.shown); if (!ids.length) return;
    if (named) for (const c of ev.cards) if (c.rank) this.cs.setFace(c.id, faceIndex(c));
    // faces in flight (his 18:10): the swipe names its cards, so each card in the hand shows its face from the first moment (the fan's
    // ids may be placeholders: the faces go to the cards by place, and the play swaps in the real ones)
    if (!named && ev.cards && ev.cards.length === ids.length) ids.forEach((id, k) => { const c = ev.cards[k]; if (c && c.rank) this.cs.setFace(id, faceIndex(c)); });
    if (a.task && !a.task.done) a.task.finish();
    for (const id of ids) this.C[id].fanAt = fan.indexOf(id);
    // (mpfix) timed so it touches the pile at `lands` on this screen's clock: what this screen got late (lateBy) comes off the
    // picking-out beat first, then off the swipe
    const late = this.lateBy(ev), beat = ev.from != null && ev.t != null ? Math.max(0, ev.from - ev.t) : 0, wait = Math.max(0, beat - late);
    const t = new Task(this, a, 'play', ids, { drop: ev.drop || { x: 0, z: 0, rot: 0 }, style: a.spec.place, reach: true, jump: !!ev.jump || (this.snap && this.snap.turn >= 0 && this.snap.turn !== ev.seat), ...(wait > 0.02 ? { sel: true, startAt: this.v.T + wait } : {}) });
    const T = t.T, dur = Math.max(0.3, (ev.lands ?? ev.t + 0.9) - (ev.t ?? 0) - late - wait);
    t.speed = (T.reach + T.carry + T.place * 0.97) / dur; t.lands = ev.lands;
    for (const id of ids) this.C[id].task = t;
    (this.queue[a.seat] || (this.queue[a.seat] = [])).unshift(t);
    this.reaching[ev.seat] = t;
  }
  // (the mpfix round, 18 Dec) how late this screen got an event of engine time ev.t: the clock this screen's own plays are timed by
  // (view.clockNow: the host's real clock, or a friend's estimate of it) minus ev.t. The engine counts a bot's card at `lands` on that
  // clock, so its swipe is shortened by this much and touches the pile here at that moment. It used to touch the host's pile the
  // host's wait later (up to 150 ms) and a friend's that plus the one-way delay later: a card thrown while the bot's still showed in
  // the air counted second (his 17 Dec 03:06: "its about who does the swipe animation first and faster")
  lateBy(ev) {
    const f = this.v.clockNow; if (typeof f !== 'function' || !Number.isFinite(ev.t)) return 0;
    const n = f(); return Number.isFinite(n) ? clamp(n - ev.t, 0, 1.5) : 0;
  }
  // (mpfix) cards lying or touching on the heap on this screen that the engine has not placed yet (his own, let go; a bot's swipe
  // touching down): they stack in the order they touched here, above the heap. How many of them touched before `seq`
  unjudgedBelow(seq) {
    let n = 0;
    for (const q of this.pending.values()) if (q.seq < seq) n++;
    for (const k in this.reaching) { const t = this.reaching[k]; if (t.pinSeq != null && t.pinSeq < seq && !t.o.played) n += t.ids.length; }
    return n;
  }
  // the play of a swipe: the cards in the hand become the real ones (faces) and go down now
  reachPlay(ev) {
    const t = this.reaching[ev.seat]; delete this.reaching[ev.seat];
    const real = ev.cards.map((c) => c.id);
    real.forEach((rid, k) => {
      const ph = t.ids[k]; this.cs.setFace(rid, faceIndex(ev.cards[k]));
      if (ph == null) { this.moveTo(this.C[rid], { kind: 'pile' }, 0.15, 0.02); return; }
      if (ph === rid) return;
      const P = this.C[ph], R = this.C[rid];
      this.cs.M[rid].copy(this.cs.M[ph]); this.cs.layer[rid] = this.cs.layer[ph];
      this.claim(rid, t); R.mv = P.mv; R.pv = null; R.after = null; P.task = null; P.mv = null; P.pv = null; P.after = null;
      t.ids[k] = rid; t.offs[k] && (t.offs[k].from.copy(t.offs[k].from));
    });
    for (const rid of real) if (this.C[rid].task !== t && t.ids.includes(rid)) this.claim(rid, t); // (named cards: any other task that still lists one lets it go)
    t.o.played = true; t.playedT = t.t; if (ev.drop) t.o.drop = ev.drop; // (the engine's own drop: pulled in to the heap)
    // touching already (or late): down now, unless a card before it is still on its way down here (then it touches down after
    // that one: the next frames, Task.waitBelow); early: it finishes its last few centimetres
    const touch = t.touch;
    // (not in his hand yet, this screen being late: the hand goes for it fast; released at once it popped from the fan onto the pile)
    if (!t.attached) t.speed *= 3; else if (t.t * t.speed < touch - 0.02 * t.speed - 0.02) t.speed *= 1.5;
  }
  // (the mpfix round, 18 Dec) a card handed to the task t leaves any other task that still lists it (a draw still queued for a card
  // he has just drawn and now plays: left there, that draw picked the card up again off the pile later and carried it to his fan)
  claim(id, t) {
    const R = this.C[id], o = R.task;
    if (o && o !== t) { const j = o.ids.indexOf(id); if (j >= 0) { o.ids.splice(j, 1); if (o.offs) o.offs.splice(j, 1); if (o.fl) o.fl.splice(j, 1); } }
    R.task = t;
  }
  // (mpfix) a card of the pile still on its way down on this screen: in a hand, in a flight, moving to its place
  inAir(id) { const c = this.C[id]; return !!(c && (c.fl || (c.mv && c.kind === 'pile') || (c.task && !c.task.released && c.task.kind === 'play') || this.hand.landing.some((L) => L.ids.includes(id)))); }
  // is a card before index k of the pile (the engine's order) still on its way down here? (a card never lands before one that
  // counted before it: his "the first card to land counts", on every screen)
  belowInAir(k) { for (let i = Math.max(0, k - 6); i < k; i++) if (this.inAir(this.pile[i])) return true; return false; }
  startTask(a, kind, ids, o) {
    const t = new Task(this, a, kind, ids, o);
    for (const id of ids) this.C[id].task = t;
    // (fix round) a drawn card waits on top of the deck for the hand: if the snapshot already sent it off
    // toward the fan (it came before the event), it goes back on the deck, so it never flies on its own
    // (it used to fly to the fan alone, then back to the hand at the deck, then to the fan again)
    if (kind === 'draw') for (const id of ids) {
      const c = this.C[id]; if (c.kind === 'deck' && !c.mv) continue;
      if (c.kind !== 'deck' && c.kind !== 'fan') continue; // (only a card just leaving the deck)
      if (c.kind === 'fan' && !(c.mv && c.mv.t < 0.2)) continue;
      c.after = c.after || { kind: c.kind, seat: c.seat, i: c.i }; c.mv = null; c.kind = 'deck'; c.seat = -1;
      const k = this.deck.indexOf(id); if (k >= 0) this.deck.splice(k, 1); this.deck.push(id);
      this.placeMatrix(c, this.cs.M[id]);
    }
    (this.queue[a.seat] || (this.queue[a.seat] = [])).push(t);
  }
  // the next task for each free hand; a long queue makes the hand faster
  runQueues() {
    for (const a of this.v.actors) {
      if (!a) continue;
      const q = this.queue[a.seat]; if (!q || !q.length) continue;
      if (a.task && !a.task.done) continue;
      while (q.length && !q[0].ids.length) q.shift().done = true; // (its cards went to another task: mpfix)
      if (!q.length) continue;
      if (q[0].o.startAt != null && this.v.T < q[0].o.startAt && !q[0].o.cancel) continue; // picked out first (readable.js): the hand sets off at `from`
      const t = q.shift();
      t.speed *= 1 + 1.3 * Math.min(5, q.length);
      a.task = t; a.lookOwn = t.kind === 'play' ? 0.6 : 0.2;
      a.setMove(-1, 'task', {}, 0.15);
      if (t.kind === 'play') a.look('point', -1, 1.0, 0.7, new THREE.Vector3(t.o.drop.x, TABLE_Y, t.o.drop.z));
      else a.look('deck', -1, 0.9, 0.6);
    }
  }
  // the height of the pile's top at a spot (the heap a landing card rests on)
  pileTopY(x, z) {
    return this.pileTop() + 0.001;
  }
  // ---- (the throw round) a card that is not in a hand on its way to or from the pile --------------------------------
  // landFlat: a hand's card has touched down: it lies where the heap puts it, with the slide it still has (applied in
  // update) and the few degrees it landed turned past its place
  landFlat(c, sv, dy) {
    const from = this.cs.M[c.id]; from.decompose(_p6, _q5, _s3);
    c.kind = 'pile'; c.seat = -1; c.i = 0; c.mv = null; c.fl = null; c.pv = null;
    c.slide = { t: 0, vx: sv.x, vz: sv.z, dy, x0: _p6.x, z0: _p6.z, r0: heading(_q5), chk: true };
  }
  // a card's flight without a hand (another human's play, a beaten card going back): from the pose it has now to its
  // place, a tip and a yaw and a low path, and a tiny slide at the end of a landing
  track(c, kind, seat, dur, o = {}) {
    const from = this.cs.M[c.id], p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3();
    from.decompose(p0, q0, s0);
    c.mv = null; c.pv = null; c.slide = null;
    c.kind = kind; c.seat = seat; c.i = 0;
    c.fl = { t: 0, dur, p0, q0, s0, plan: null, back: !!o.back, arc: o.arc ?? 0.03, k: o.k || 0, n: o.n || 1, psi0: heading(q0) };
  }
  flyToPile(c, dur, k = 0, n = 1) { this.track(c, 'pile', -1, dur, { k, n }); }
  pullToFan(c, seat, dur) { this.track(c, 'fan', seat, dur, { back: true, arc: 0.05 }); }
  stepTrack(c, dt, M) { // M holds the place's matrix now; it is overwritten with the card's pose
    const tr = c.fl; tr.t += dt;
    // (mpfix) onto the pile: it waits a hair over its place while a card before it is still coming down here (at most 0.6 s)
    if (c.kind === 'pile' && !tr.back && tr.t > tr.dur * 0.85) { const k = this.pile.indexOf(c.id); if (k > 0 && this.belowInAir(k) && (tr.held = (tr.held || 0) + dt) < 0.6) tr.t = tr.dur * 0.85; }
    const u = clamp(tr.t / tr.dur, 0, 1);
    M.decompose(_p6, _q5, _s3); // the target
    const toPile = c.kind === 'pile', L = toPile ? 0.014 : 0;
    if (!tr.plan) tr.plan = planTurn(toPile ? tr.q0 : _q5);
    const plan = tr.plan;
    let e, te, yaw;
    if (!tr.back) { // forward: to flat, face up: the tip by the first half, the yaw over nearly all of it
      const psiB = heading(_q5), sl = 0.012;
      tr.yawT = tr.yawT === undefined ? wrapPi(psiB - plan.psi) : tr.yawT + wrapPi(psiB - plan.psi - tr.yawT); // (kept continuous: the target may shift a little, never a whole turn)
      te = ease(clamp(u / 0.5, 0, 1)); yaw = tr.yawT * ease(clamp(u / 0.9, 0, 1));
      const rho = 0.25; e = (1 - rho) * ease(u) + rho * u;
      _p7.copy(_p6); // the end: its place less the slide
      if (toPile) { _v7.set(_p6.x - tr.p0.x, 0, _p6.z - tr.p0.z); const l = _v7.length(); if (l > 1e-4) _v7.multiplyScalar(sl / l); else _v7.set(0, 0, 0); _p7.sub(_v7); tr.sv = tr.sv || new THREE.Vector3(); tr.sv.copy(_v7); }
      _p2.lerpVectors(tr.p0, _p7, e); _p2.y += Math.sin(PI * u) * tr.arc * (1 - u);
      turnQuat(plan, te, yaw, _q2);
      _s.lerpVectors(tr.s0, _s3, ease(clamp(u / 0.8, 0, 1))); _s.y = tr.s0.y + (_s3.y - tr.s0.y) * ease(clamp((u - 0.7) / 0.3, 0, 1));
    } else { // back: the way it came: the yaw first
      e = 1 - (1 - u) * (1 - u); const psiA = heading(tr.q0), planB = (tr.planB = planTurn(_q5, tr.planB));
      if (tr.yawA === undefined) tr.yawA = wrapPi(psiA - planB.psi); // (decided once at the start: the fan shifts a few degrees as it goes, and at half a turn that would flip the way round)
      const yawA = tr.yawA;
      yaw = yawA * (1 - ease(clamp(u / 0.8, 0, 1))); te = 1 - ease(clamp(u / 0.8, 0, 1));
      _p2.lerpVectors(tr.p0, _p6, e); _p2.y += Math.sin(PI * u) * tr.arc;
      turnQuat(planB, te, yaw, _q2);
      _s.lerpVectors(tr.s0, _s3, e);
    }
    M.compose(_p2, _q2, _s); _s.set(1, 1, 1);
    // never below the heap or the cloth on the way
    if (toPile) { const k = this.pile.indexOf(c.id); if (k > 0) liftAbove(M, this.pileH[k - 1] + LIE_T / 2 + 0.0002, this.snap.pile[k].x, this.snap.pile[k].z); }
    liftAbove(M, CLOTH_TOP + 0.001, 0, 0, TABLE_R);
    if (u >= 1) {
      c.fl = null;
      if (toPile) c.slide = { t: 0, vx: tr.sv ? tr.sv.x : 0, vz: tr.sv ? tr.sv.z : 0, dy: 0 };
    }
  }
  // (the game round, 22 Dec) a card has come down: the heap feels it. Its top cards jump a few millimetres apart and slide back (their own easing in
  // placeMatrix, c.pv), k: how hard. Only the picture: their places are the engine's
  jolt(k = 1) {
    for (let j = 1; j <= Math.min(7, this.pile.length - 1); j++) {
      const c = this.C[this.pile[this.pile.length - 1 - j]]; if (!c || !c.pv || c.kind !== 'pile' || c.mv || c.fl) continue;
      const h = Math.sin((c.id + 1) * 12.9898 + this.pile.length) * 43758.5453, a = (h - Math.floor(h)) * 2 * PI, r = 0.0045 * k * (1 - j / 9);
      c.pv.x += Math.cos(a) * r; c.pv.z += Math.sin(a) * r; c.pr += Math.sin(a * 3) * 0.03 * k;
    }
  }
  threat() { const s = this.snap; if (!s || !s.debt || s.turn < 0) return false; return (s.debt.targets || []).includes(s.turn); }

  // ------------------------------------------------------------------------------------------------
  pre(dt, W) {
    this.runQueues();
    // fans: how many cards each person holds right now (the ones physically in the fan)
    for (const a of this.v.actors) {
      if (!a) continue;
      const ids = this.fans[a.seat] || [];
      let n = 0; for (const id of ids) if (this.inFan(id)) n++;
      a.setCount(n); a.coming = ids.length; // (cards on their way to him count: his fan hand comes up for them, sit.js)
      // (the down round) his cards lie face down in front of him: the left hand leaves the fan and rests on the table, by the stack
      const dn = !!(this.downs[a.seat] && this.downs[a.seat].length), L = a.arms[0];
      if (dn && L.mode === 'hold') { a.setMove(1, 'rest', DOWN_REST, 0.2); a.downRest = true; }
      else if (!dn && a.downRest) { a.downRest = false; if (L.mode === 'rest') a.setMove(1, 'hold', {}, 0.2); }
    }
    // where the pile's top is (everyone looks at it)
    const top = this.pile.length ? this.pile[this.pile.length - 1] : -1;
    if (top >= 0) { const c = this.snap.pile[this.snap.pile.length - 1]; W.pile.set(c.x, TABLE_Y + 0.01, c.z); } else W.pile.set(0, TABLE_Y, 0);
    W.deck.set(DECK.x, this.deckTopY(), DECK.z);
  }
  // a card on the pile is turned so it reads the right way up from your seat, keeping a little of
  // the angle it was thrown at (the mess stays, the top card's corner reads)
  readRot(rot) { const up = this.v.camYaw + PI; let d = rot - up; d = ((d + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return up + d * 0.28; }
  inFan(id) { const c = this.C[id]; return c.kind === 'fan' && !(c.task && c.task.attached); }
  // (readable.js) a selected card stands out of its fan; a little more the further the fan is from your eye, so it reads from across the table too
  selLift(id, a) {
    const r = this.v.readable, l = r ? r.liftOf(id) : 0; if (!l || !a || !this.v.camera) return l;
    const e = a.fan.elements, c = this.v.camera.position, d = Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z);
    return l * clamp(d / 2.0, 0.85, 1.35);
  }
  deckTopY() { return CLOTH_TOP + 0.0004 + this.deck.length * STEP + LIE_T; }
  // the place's matrix for a card right now
  placeMatrix(c, out) {
    const id = c.id;
    switch (c.kind) {
      case 'pile': {
        const k = this.pile.indexOf(id), pc = this.snap.pile[k];
        if (!pc) return flatMatrix(out, 0, CLOTH_TOP + 0.002, 0, 0);
        const sp = this.pileSpot(pc, k, _spot), x = sp.x, z = sp.z, y = sp.y, rot = sp.rot;
        // eased: a card moving on the pile slides there
        if (!c.pv) { c.pv = new THREE.Vector3(x, y, z); c.pr = rot; }
        const kk = Math.min(1, (this.dtNow || 0.016) * (this.pileRate || 10));
        c.pv.x += (x - c.pv.x) * kk; c.pv.y += (y - c.pv.y) * kk; c.pv.z += (z - c.pv.z) * kk;
        let dr = rot - c.pr; dr = ((dr + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; c.pr += dr * kk;
        if (c.mv) { c.pv.set(x, y, z); c.pr = rot; }
        c.pv.y = y; // the height is never eased: a card is always above every card under it
        return flatMatrix(out, c.pv.x, c.pv.y, c.pv.z, c.pr, false, 0, 0, _lieS);
      }
      case 'fan': {
        const a = this.v.actors[c.seat];
        if (!a) return flatMatrix(out, DECK.x, TABLE_Y, DECK.z, 0, true);
        const ids = this.fans[c.seat] || [];
        let j = 0, n = 0; for (const x of ids) { if (this.inFan(x)) { if (x === id) j = n; n++; } }
        const sl = a.slots[Math.min(j, a.slots.length - 1)];
        if (!sl) return out.copy(a.fan);
        _e.set(0, 0, sl.ang); _q.setFromEuler(_e);
        const rl = this.selLift(id, a); // (readable.js) a selected card stands a little out of its fan, along its own up
        _m.compose(_p.set(sl.x - Math.sin(sl.ang) * rl, sl.y + Math.cos(sl.ang) * rl, sl.z), _q, _s).multiply(FAN_C);
        out.multiplyMatrices(a.fan, _m);
        // turned round to the table (the flip round): half a turn about its long side, in its own slot
        if (c.turnOut > 0) { const u = flipEase(c.turnOut), F = FLIP_LOOK; out.multiply(_m.makeTranslation(0, 0, FLIP_UP * Math.sin(Math.PI * c.turnOut) + F.rise * u)).multiply(_m2.makeRotationY(-sl.ang * F.straight * u)).multiply(_m2.makeRotationX(F.tilt * u)).multiply(_m2.makeRotationZ(PI * u)); }
        // (fix round) a fan seen edge-on (a near neighbour's, side on) was a dark blade: it turns a little about
        // the hand that holds it, so some of its backs show
        if (this.v.camera) this.needleFan(a, out);
        // (the fixes round, 21 Dec) a turned card turns a touch more toward this screen's eye, about its own middle: at least 0.55 of its face
        // shows from a near seat and 0.95 from the far ones (1.4-1.75 m off), where its rank was 14 x 9.5 px at 1280x720 and only just read
        // (now 14 x 11.6: the letter is no longer squeezed sideways; brought nearer, it would leave the hand, which the flip round keeps it in)
        if (c.turnOut > 0 && this.v.camera) { const eye = this.v.camera.position, far = clamp((_fanP.setFromMatrixPosition(out).distanceTo(eye) - 1.4) / 0.35, 0, 1); const fu = flipEase(c.turnOut); antiNeedle(out, eye, fu * (0.55 + 0.4 * far)); }
        return out;
      }
      case 'you': return out; // the hand UI writes it
      case 'down': return this.downMatrix(c, out); // (the down round) face down on the cloth in front of his seat
      case 'open': return flatMatrix(out, c.ox, this.pileTop() + LIE_T / 2 + 0.0004 + (c.oi || 0) * STEP, c.oz, c.orot, false, 0, 0, _lieS);
      case 'dealwait': { // dealt but not yet flicked: on top of the deck
        const q = this.dealQ.indexOf(id);
        return flatMatrix(out, DECK.x, CLOTH_TOP + LIE_T / 2 + 0.0004 + (this.deck.length + (this.dealQ.length - q)) * STEP, DECK.z, PI / 2, true, 0, 0, _deckS);
      }
      default: { // the deck: a squared stack, face down, with a hair of mess
        const i = this.deck.indexOf(id);
        // the cutter's fingers on the side of the stack: it opens there (the top block rides up a little)
        if (this.splitAt >= 0 && i >= this.deck.length * this.splitAt) {
          const j = ((id * 7919) % 97) / 97 - 0.5;
          return flatMatrix(out, DECK.x + j * 0.002, CLOTH_TOP + LIE_T / 2 + 0.0004 + i * STEP + 0.016, DECK.z + j * 0.0015, PI / 2 + j * 0.03 + 0.05, true, 0, 0.04, _deckS);
        }
        const j = ((id * 7919) % 97) / 97 - 0.5;
        // a put-back card everyone has seen lies face up, turned to read from your seat (while a hand holds it, it is face down in the deck)
        if (this.seenUp.has(id) && !c.task) return flatMatrix(out, DECK.x + j * 0.002, CLOTH_TOP + LIE_T / 2 + 0.0004 + i * STEP, DECK.z + j * 0.0015, this.v.camYaw + PI + j * 0.06, false, 0, 0, _deckS);
        return flatMatrix(out, DECK.x + j * 0.002, CLOTH_TOP + LIE_T / 2 + 0.0004 + i * STEP, DECK.z + j * 0.0015, PI / 2 + j * 0.03, true, 0, 0, _deckS);
      }
    }
  }
  // (round 3: what is left of it: the hand turns with its cards now, actor.js fanHold; the turn is the fan's own, once a frame, and eased: as the fan swung through edge-on every card of it popped 35 degrees round in one frame)
  needleFan(a, out) {
    const N = a.needle || (a.needle = { T: -1, r: new THREE.Vector3(), q: new THREE.Quaternion(), s: 0 }), P = _fanP.setFromMatrixPosition(a.fan);
    if (N.T !== this.v.T) {
      N.T = this.v.T; const e = a.fan.elements, n = _an.set(e[8], e[9], e[10]).normalize(), v = _avd.subVectors(P, this.v.camera.position).normalize(), d = n.dot(v), thr = 0.1; let th = 0;
      if (!N.s || Math.abs(d) >= thr || d * N.s < -0.12) N.s = d >= 0 ? 1 : -1;   // (the side it shows is kept until it is well past edge-on)
      if (d * N.s < thr) th = Math.acos(Math.max(-1, Math.min(1, d))) - Math.acos(thr * N.s);
      _aax.crossVectors(n, v); if (_aax.lengthSq() > 1e-8) _aax.normalize().multiplyScalar(th); else _aax.set(0, 0, 0);
      N.r.lerp(_aax, 1 - Math.exp(-(this.dtNow || 0.016) * 7)); const L = N.r.length(); N.on = L > 1e-4; if (N.on) N.q.setFromAxisAngle(_aax.copy(N.r).divideScalar(L), L);
    }
    if (N.on) { _am.makeTranslation(-P.x, -P.y, -P.z).premultiply(_am2.makeRotationFromQuaternion(N.q)).premultiply(_am2.makeTranslation(P.x, P.y, P.z)); out.premultiply(_am); }
  }
  update(dt, W) {
    const cs = this.cs; this.dtNow = dt;
    // (his 18 Dec 02:54 and 23:51: "can opponents sometimes flash they cards when they move their hands") a card in another's fan
    // faces its holder: its face side is blank unless it is turned round to the table (shown) or out of the fan in his hand (c.task: a
    // card held ready, a reach, a draw on its way); a card in the deck lies face down. A face learned earlier (a card drawn face up in a
    // 2♦ hunt, a bounced card, a hold) is forgotten once the card is back in a fan or the deck, so no face shows from inside a fan, and
    // none survives a shuffle: the engine re-deals which face an id carries at every shuffle, so a remembered face would be a wrong card
    // (measured 18 Dec: from the second round on, opponents' fans showed old, wrong faces).
    for (const c of this.C) {
      if (c.task || c.bounce || (c.fl && c.fl.keep && c.fl.t < c.fl.dur * 0.5) || !(cs.face[c.id] >= 0)) continue;   // (a bounced card: kept while it lies face up and the first half of its way back, still turned up; then blank in his fan)
      if (c.kind === 'down' ? c.seat !== this.v.you : c.kind === 'fan' ? c.seat !== this.v.you && !(this.shown && this.shown.has(c.id))
        : c.kind === 'deck' && !this.seenUp.has(c.id) && !(this.cut && this.cut.ids && this.cut.ids.includes(c.id))) cs.setFace(c.id, -1);
    }
    { const d = this.snap && this.snap.phase === 'play' && this.snap.debt; this.shiver = d && d.kind === 'seven' && d.stack >= 2 && !this.snap.pause ? Math.min(4, d.stack - 1) : 0; }
    this.topSix = new Set(this.pile.slice(-6)); // (the cards that may lift for one still coming in under them)
    // (mpfix) his cards waiting for the engine's word lift a hair together while a card the engine counted before them still comes in
    { const want = this.pending.size && this.belowInAir(this.pile.length) ? 0.008 : 0; this.pendLw = (this.pendLw || 0) + (want - (this.pendLw || 0)) * Math.min(1, dt * 22); if (this.pendLw < 1e-5 && !want) this.pendLw = 0; }
    this.bounceStep(dt);
    for (const a of this.v.actors) if (a && a.task) a.task.update(dt);
    this.fx.update(dt);
    for (const c of this.C) {
      if (this.pending.has(c.id)) { // your card on the heap: the hand UI's landing puts it there, then it lies on top until the engine answers
        const pd = this.pending.get(c.id);
        if (pd.down) {
          this.pendingMatrix(pd, cs.M[c.id]); cs.layer[c.id] = 0;
          cs.M[c.id].elements[13] += this.pendLw; // (lifted a hair, all of his together, while one the engine counted before them comes in)
        }
        continue;
      }
      if (this.cut && this.cutOwns(c.id)) continue; // the cut places it
      if (c.kind === 'you' && !c.mv && !c.task) continue; // the hand UI places it
      if (c.task && c.task.attached && !c.task.released) continue; // in a hand
      const M = cs.M[c.id];
      this.placeMatrix(c, M);
      if (c.fl) { this.stepTrack(c, dt, M); cs.layer[c.id] = 0; continue; }
      if (c.slide && c.slide.chk) { // (the first frame after the touch) is its spot where it was aimed? a seven's stack fans the cards out, so then it glides there from where it lies
        const sl = c.slide; sl.chk = false; const e = M.elements;
        if (Math.hypot(e[12] - (sl.x0 + sl.vx), e[14] - (sl.z0 + sl.vz)) > 0.012 && c.pv) { c.pv.x = sl.x0; c.pv.z = sl.z0; c.pr = sl.r0; c.slide = null; this.placeMatrix(c, M); }
      }
      if (c.slide) { // the card that has just touched down keeps a little speed along its way and a few degrees of turn
        const sl = c.slide; sl.t += dt; const w = slideLeft(sl.t);
        if (w <= 0) c.slide = null; else { const e = M.elements; e[12] -= sl.vx * w; e[14] -= sl.vz * w; M.multiply(_m.makeRotationY(sl.dy * w)); }
      }
      if (c.mv) {
        const m = c.mv; m.t += dt;
        const u = clamp(m.t / m.dur, 0, 1), e = u * u * (3 - 2 * u);
        M.decompose(_p, _q, _s);
        _p2.lerpVectors(m.fp, _p, e); _p2.y += Math.sin(PI * u) * m.arc;
        if (m.bounce) { const b = Math.max(0, (u - 0.7) / 0.3); _p2.y += Math.sin(PI * b) * 0.012 * (1 - b); }
        _q2.slerpQuaternions(m.fq, _q, e); _s.lerpVectors(m.fs, _s, e);
        if (m.spin) { _q3.setFromAxisAngle(_v4.set(0, 1, 0), m.spin * Math.sin(PI * u)); _q2.premultiply(_q3); }
        const eye = this.v.camera && this.v.camera.position;
        if (c.kind === 'you') { // into your hand: through the world, then the hand takes it
          M.compose(_p2, _q2, _s); cs.layer[c.id] = 1; antiNeedle(M, eye, NEEDLE * Math.sin(PI * u));
          if (u >= 1) c.mv = null;
          continue;
        }
        M.compose(_p2, _q2, _s); _s.set(1, 1, 1);
        if (!m.block) antiNeedle(M, eye, NEEDLE * Math.sin(PI * u));
        // landing on a stack: never below the card under it, tilted or not, bounce or not
        if (c.kind === 'pile') { const k = this.pile.indexOf(c.id); if (k > 0) liftAbove(M, this.pileH[k - 1] + LIE_T / 2 + 0.0002, this.snap.pile[k].x, this.snap.pile[k].z); }
        else if (c.kind === 'deck' && !m.block) { const i = this.deck.indexOf(c.id); if (i > 0) liftAbove(M, CLOTH_TOP + 0.0004 + i * STEP, DECK.x, DECK.z); }
        if (u >= 1) c.mv = null;
      }
      // (mpfix) a card lying on the heap while a card that counted before it is still coming in here (another person's, shown late
      // by the network: it can only slide in under it): it lifts a hair and settles back once that one is down
      if (c.kind === 'pile' && !c.mv && !c.fl) {
        const want = this.topSix.has(c.id) && this.belowInAir(this.pile.indexOf(c.id)) ? 0.008 : 0;
        if (want || c.lw) { c.lw = (c.lw || 0) + (want - (c.lw || 0)) * Math.min(1, dt * 22); if (c.lw < 1e-5 && !want) c.lw = 0; M.elements[13] += c.lw; }
      }
      // (the game round) a stack of 7s that is still standing trembles, more with every 7
      if (c.kind === 'pile' && this.shiver > 0 && !c.mv && !c.fl && this.topSix.has(c.id)) { const q = this.shiver, w = this.v.T * 34 + c.id * 2.1; M.elements[12] += Math.sin(w) * 0.0007 * q; M.elements[14] += Math.cos(w * 1.13) * 0.0007 * q; }
      if (c.kind === 'pile') this.fx.lift(c, M); // (a peek: the top cards' edge up)
      cs.layer[c.id] = 0;
    }
    this.updateStickers(dt);
    this.updateCut(dt);
    this.updateHolds(dt);
    this.updateShown(dt);
  }

  // ------------------------------------------------------------------------------------------------
  // the deck under the mouse (click to draw; during the cut, where to cut)
  deckRay(ndc) {
    const r = new THREE.Raycaster(); r.setFromCamera(ndc, this.v.camera);
    const top = this.deckTopY();
    const box = new THREE.Box3(new THREE.Vector3(DECK.x - CARD_H * 0.65 - 0.01, TABLE_Y, DECK.z - CARD_W * 0.65 - 0.01), new THREE.Vector3(DECK.x + CARD_H * 0.65 + 0.01, top + 0.01, DECK.z + CARD_W * 0.65 + 0.01));
    return r.ray.intersectBox(box, new THREE.Vector3());
  }
  deckHit(ndc) { return !!this.deckRay(ndc); }
  hoverDeck(ndc) { const p = this.deckRay(ndc); this.cutHover = p ? clamp((p.y - TABLE_Y) / Math.max(0.005, this.deckTopY() - TABLE_Y), 0.05, 0.95) : -1; }
  cutAt(ndc) {
    const s = this.snap; if (!s || s.phase !== 'cut' || s.cutter !== this.v.you) return null;
    const p = this.deckRay(ndc); if (!p) return null;
    return clamp(1 - (p.y - TABLE_Y) / Math.max(0.005, this.deckTopY() - TABLE_Y), 0.05, 0.95);
  }
  // you let go of card(s) over the table: they lie where you let go, pulled in to the heap the engine's way (PILE_R), at the pile's
  // own size, on top of it, until the engine answers (a play keeps them there, a bounce takes them back to the hand)
  dropYours(ids, p) {
    const r = Math.hypot(p.x, p.z), lim = 0.22;
    if (r > lim) { p.x *= lim / r; p.z *= lim / r; }
    const rot = this.v.camYaw + (Math.random() - 0.5) * 0.5;
    const hand = this.hand, cs = this.cs, d = { x: +p.x.toFixed(3), z: +p.z.toFixed(3), rot: +rot.toFixed(3) };
    const r1 = Math.hypot(d.x, d.z), q = r1 > PILE_R ? PILE_R / r1 : 1, X = d.x * q, Z = d.z * q;
    const targets = [], from = []; this.lastDrop = { x: X, z: Z, rot: this.readRot(d.rot) }; // (card-fx.js: where a refused card lay)
    ids.forEach((id, k) => {
      const fp = new THREE.Vector3(), fq = new THREE.Quaternion(), fs = new THREE.Vector3();
      cs.M[id].decompose(fp, fq, fs);
      const pd = { x: X + k * 0.014 * Math.cos(d.rot), z: Z - k * 0.014 * Math.sin(d.rot), rot: d.rot + k * 0.09, t: this.v.T, seq: this.touchSeq = (this.touchSeq || 0) + 1, down: false };
      this.pending.set(id, pd);
      const tp = new THREE.Vector3(), tq = new THREE.Quaternion(), ts = new THREE.Vector3();
      this.pendingMatrix(pd, _m).decompose(tp, tq, ts);
      targets.push({ p: tp, q: tq, s: ts }); from.push({ p: fp, q: fq, s: fs });
    });
    hand.landing.push({ ids, targets, from, t: 0, done: () => { for (const id of ids) { const pd = this.pending.get(id); if (pd) pd.down = true; } } });
    // (mpfix) they have left his fan now: it closes up at once. Left in it until the next snapshot, the fan drew them back in their old
    // slots the moment the landing ended (a flash of the card back in his hand, then onto the pile; up to 0.3 s for a friend)
    hand.cards = hand.cards.filter((e) => !ids.includes(e.id));
    this.v.onIntent({ type: 'play', cards: ids.slice(), drop: d });
  }
}

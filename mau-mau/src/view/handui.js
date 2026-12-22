// Your own hand: a fan of big cards along the bottom of the screen, sorted by symbol then number
// (identical cards together), tilted toward you. The card under the mouse rises; a click picks it
// (picked cards rise higher and show 1, 2, 3); a drag carries the card (or the picked set) over the
// table with nothing in between and lays it where you let go (pulled in to the heap if let go further
// out). At 40 cards the fan widens to the screen, then goes to two rows, so every card keeps its corner.
// No hints: nothing here knows or shows which cards are legal.

import * as THREE from 'three';
import { CARD_W, CARD_H, TABLE_Y, TABLE_R, DECK, CLOTH_TOP } from './rig.js';
import { FAN_C } from './cards.js';
import { spring, clamp } from './gfx.js';
import { liftAbove, LIE_T, antiNeedle } from './flow.js';

const SUIT_ORDER = { S: 0, H: 1, C: 2, D: 3, X: 4 }, RANK_ORDER = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8, J: 9, Q: 10, K: 11, A: 12, JK: 13 };
export const sortHand = (h) => h.slice().sort((a, b) => (SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit]) || (RANK_ORDER[a.rank] - RANK_ORDER[b.rank]) || (a.id - b.id));

const D = 0.6; // how far in front of the eye your hand is held
export const HUD_FREE = { w: 0.27, h: 0.31 }; // the bottom-right corner belongs to the HUD's buttons
// (the fan round, 19 Dec) his fan keeps every card's corner showing whole, at any size of hand:
// FAN_MIN_STEP: the closest two cards of a row may stand, in card widths: the next card's left edge then clears the widest rank
//   printed under it (cards.js drawFace: Q and K, 84 px Arial Black centred at 40 of 160, reach about 75), with a hair to spare
//   (was: down to 0.29, which hid the right half of every rank from about 15 cards on).
// FAN_MIN_K: a hand too long for full-size cards at that step shrinks its cards instead (all of them, the same), down to half
//   size: a smaller fan covers less of the table than a second row would (the props near him stay clickable).
// Past that (about 26 cards at 16:9) a second row stands behind, FAN_ROW_DY of a card's height higher, its cards FAN_ROWS_K of
//   full size: the row in front leaves the rank and most of the suit of the row behind showing.
// FAN_DIP: how far the ends of the arc dip (m at full size; was 0.02, which put two thirds of the end cards' suits below the
//   screen's edge). FAN_SMALL_LIFT: smaller cards stand a little higher (in card heights, times how much smaller they are), so their suits
//   clear the screen's edge too; their tops stay well below a full-size fan's, over the same props.
export const FAN_MIN_STEP = 0.48, FAN_MIN_K = 0.5, FAN_ROWS_K = 0.55, FAN_ROW_DY = 0.66, FAN_DIP = 0.005, FAN_SMALL_LIFT = 0.1;
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
// a card turned round to the table (the flip round, 17 Dec: "its turned the wrong way for you"): it spins half a turn
// about its own long side where it sits, in FLIP_T seconds, rising a hair mid-spin; then he sees its back
export const FLIP_T = 0.32;
const _rz = new THREE.Matrix4(), _lm = new THREE.Matrix4();
export const flipEase = (u) => u * u * (3 - 2 * u);
export function stepFlip(e, want, dt) { if (e.fl == null) e.fl = want; e.fl += clamp(want - e.fl, -dt / FLIP_T, dt / FLIP_T); return e.fl; }
const _sk = new THREE.Vector3(1, 1, 1), _ray = new THREE.Ray(), _plane = new THREE.Plane(), _inv = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _s4 = new THREE.Vector3();

export class HandUI {
  constructor(view) {
    this.v = view; this.cards = []; // [{ id, card, lift:{x,v}, x:{x,v}, y:{x,v}, rot:{x,v}, picked }]
    this.byId = new Map(); this.picked = []; this.hover = -1; this.drag = null; this.mouse = new THREE.Vector2(-9, -9); this.mouseIn = false;
    this.landing = []; // cards let go, on their way down to the cloth
    this.cutHover = -1;
  }
  // the hand as the snapshot says (keeps springs of cards that stay)
  set(hand, flyIn) {
    const sorted = sortHand(hand);
    const keep = new Set(sorted.map((c) => c.id));
    this.picked = this.picked.filter((id) => keep.has(id));
    if (this.drag && this.drag.ids.some((id) => !keep.has(id))) { this.drag.ids = this.drag.ids.filter((id) => keep.has(id)); if (!this.drag.ids.length) this.drag = null; }   // (the deal ended with it in his fingers: it is not his any more)
    const next = [];
    for (const c of sorted) {
      let e = this.byId.get(c.id);
      if (!e) { e = { id: c.id, card: c, lift: { x: 0, v: 0 }, x: { x: 0, v: 0 }, y: { x: -0.4, v: 0 }, rot: { x: 0, v: 0 }, tilt: { x: 0, v: 0 }, k: { x: 1, v: 0 }, fresh: true }; this.byId.set(c.id, e); }
      e.card = c; next.push(e);
      if (flyIn && flyIn.has(c.id)) e.fly = { t: 0, from: flyIn.get(c.id).clone(), via: this.v.youHands ? this.v.youHands.handW.clone() : null };
    }
    for (const [id] of this.byId) if (!keep.has(id)) this.byId.delete(id);
    this.cards = next;
  }
  // camera-space slot of card i
  layout(i, n, out) {
    const cam = this.v.camera, h = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), w = h * cam.aspect;
    const L = this.v.hudLeftFrac || 0; // the left stack's corner (main.js measures it): the fan starts right of it
    const usable = w * (1 - HUD_FREE.w - L) - CARD_W * 0.3, cx = -w / 2 + w * L + CARD_W * 0.15 + usable / 2;
    const maxW = usable;
    // one row of cards shrunk to fit (every rank whole), or rows of smaller cards when that would be less than half size
    let rows = 1, kk = 1;
    for (; ; rows++) {
      kk = Math.min(1, maxW / (CARD_W * (1 + FAN_MIN_STEP * (Math.ceil(n / rows) - 1))));
      if (rows > 1) kk = Math.min(kk, FAN_ROWS_K);
      if (kk >= FAN_MIN_K || rows >= n) break;
    }
    const per = Math.ceil(n / rows), used = Math.ceil(n / per), k = Math.floor(i / per); // k: 0 the back row (the first cards)
    const row = used - 1 - k, j = i - k * per, m = Math.min(per, n - k * per); // row: 0 the front (lowest) row
    const cw = CARD_W * kk, step = Math.min(cw * 0.72, (maxW - cw) / Math.max(1, m - 1));
    const x0 = (j - (m - 1) / 2) * step, x = cx + x0;
    const span = Math.max(0.2, ((m - 1) * step) / 2);
    const bottom = -h / 2;
    const drop = (x0 / span) * (x0 / span) * FAN_DIP * kk; // the fan's ends dip a little (an arc)
    out.x = x; out.y = bottom + CARD_H * kk * (this.v.handLift ?? 0.12) + CARD_H * (1 - kk) * FAN_SMALL_LIFT - drop + row * FAN_ROW_DY * CARD_H * kk;
    // each card lies a hair in front of the one to its left, so the left one's corner shows. The cards lean back (tilt), so a card
    // that dips also sinks behind the plane of its neighbour: at the arc's right end the dip outran the 0.9 mm step and every
    // card there went BEHIND the one to its left, which then covered its corner (his 19 Dec 00:35: "this 2 cards on right cant
    // see what they are"). The dip is paid back toward the eye, so every card stands the same 0.9 mm in front of its neighbour.
    // A row behind is raised, which brings a leaning card forward by as much: it is set back by that and 8 mm more, so the
    // row in front always covers it (the lower part only: its corner stands clear above).
    const tilt = 0.2 + row * 0.04;
    out.z = -D + j * 0.0009 + Math.tan(tilt) * drop - row * (FAN_ROW_DY * CARD_H * kk * Math.tan(tilt) + 0.008);
    out.rot = -x0 / Math.max(0.35, span * 1.6) * 0.3;
    out.k = kk;
    out.row = row;
    return out;
  }
  // the first card of the front (lowest) row: the one his left hand holds
  frontFirst(n) { const s = {}; for (let i = 0; i < n; i++) if (this.layout(i, n, s).row === 0) return i; return 0; }
  // world matrix of a camera-space card pose
  camMatrix(out, x, y, z, rot, tilt, k = 1) {
    _e.set(tilt, 0, rot, 'XYZ'); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _sk.set(k, k, k)).multiply(FAN_C);
    return out.multiplyMatrices(this.v.camera.matrixWorld, _m);
  }
  update(dt, cs) {
    const n = this.cards.length, slot = {};
    for (let i = 0; i < n; i++) {
      const e = this.cards[i];
      if (this.drag && this.drag.ids.includes(e.id)) continue;
      this.layout(i, n, slot);
      const pi = this.picked.indexOf(e.id);
      const lift = pi >= 0 ? 0.045 : this.hover === e.id ? 0.022 : 0;
      if (e.fresh) { e.x.x = slot.x; e.y.x = slot.y - 0.25; e.rot.x = slot.rot; e.k.x = slot.k; e.fresh = false; }
      spring(e.x, slot.x, 260, 26, dt); spring(e.y, slot.y, 260, 26, dt); spring(e.rot, slot.rot, 260, 26, dt); spring(e.lift, lift, 380, 26, dt); spring(e.k, slot.k, 260, 26, dt);
      e.z = slot.z + (pi >= 0 ? 0.004 : 0);
      const tilt = -0.2 - slot.row * 0.04;
      // the card rises along its own up (so a lifted card in a tilted fan rises out of the fan, not sideways)
      const ux = -Math.sin(e.rot.x), uy = Math.cos(e.rot.x);
      const fl = stepFlip(e, e.card && e.card.shown ? 1 : 0, dt), up = e.lift.x + Math.sin(Math.PI * fl) * 0.018;
      this.camMatrix(cs.M[e.id], e.x.x + ux * up, e.y.x + uy * up, e.z, e.rot.x, tilt, e.k.x);
      if (fl > 0) cs.M[e.id].multiply(_rz.makeRotationZ(Math.PI * flipEase(fl)));
      cs.layer[e.id] = 1; e.wm = cs.M[e.id];
      // a card coming in from the deck (or back from the cloth): it flies from there into its slot
      if (e.fly) {
        e.fly.t += dt; const u = Math.min(1, e.fly.t / 0.42), k = u * u * (3 - 2 * u);
        e.fly.from.decompose(_v, _q, _s3); cs.M[e.id].decompose(_v2, _q2, _s4);
        if (e.fly.via) { const a1 = (1 - k) * (1 - k), b1 = 2 * (1 - k) * k, c1 = k * k, V = e.fly.via; _v.set(a1 * _v.x + b1 * V.x + c1 * _v2.x, a1 * _v.y + b1 * V.y + c1 * _v2.y, a1 * _v.z + b1 * V.z + c1 * _v2.z); }
        else { _v.lerp(_v2, k); _v.y += Math.sin(Math.PI * u) * 0.08; }
        _q.slerp(_q2, k); _s3.lerp(_s4, k);
        cs.M[e.id].compose(_v, _q, _s3);
        // (the fixes round, 21 Dec) never edge-on to his eye on the way, as flow.js's flights: at least a third of its face shows (it showed
        // under 0.15 in 41 of 300 flight frames); faded in over the first sixth so it doesn't jump off the deck, and in his fan it already shows more
        if (this.v.camera) antiNeedle(cs.M[e.id], this.v.camera.position, 0.32 * Math.min(1, u / 0.16));
        cs.layer[e.id] = u < 0.5 ? 0 : 1;
        if (u >= 1) e.fly = null;
      }
    }
    // the left hand grips the fan at its left end, from below (camera space)
    // (the first card of the front row, its size: a long hand's cards are smaller)
    if (n) { this.layout(this.frontFirst(n), n, slot); this.leftK = slot.k; (this.leftGrip || (this.leftGrip = new THREE.Vector3())).set(slot.x + CARD_W * slot.k * 0.05, slot.y - CARD_H * slot.k * 0.16, slot.z + 0.035); } else this.leftGrip = null;
    // the dragged card(s): they hang from your right hand's fingers, tilting with its speed
    const YH = this.v.youHands;
    if (this.drag && YH && YH.pinchCam) {
      const d = this.drag, ids = d.ids, P = YH.pinchCam;
      spring(d.vx, (P.x - (d.px || P.x)) / Math.max(dt, 1e-3), 40, 12, dt); d.px = P.x;
      ids.forEach((id, k) => {
        const sway = clamp(-d.vx.x * 0.35, -0.5, 0.5) + (k - (ids.length - 1) / 2) * 0.14;
        _e.set(-0.2, 0, sway, 'XYZ'); _q.setFromEuler(_e);
        const cx = P.x + Math.sin(sway) * CARD_H * 0.42 + k * 0.004, cy = P.y - Math.cos(sway) * CARD_H * 0.42, cz = P.z - 0.012 - k * 0.002;
        const e = this.byId.get(id), ek = e ? e.k : null; if (ek) spring(ek, 1, 260, 26, dt); // (a card out of a long hand's smaller fan grows back to full size in his fingers)
        _m.compose(_v.set(cx, cy, cz), _q, ek ? _sk.set(ek.x, ek.x, ek.x) : _s).multiply(FAN_C);
        cs.M[id].multiplyMatrices(this.v.camera.matrixWorld, _m); cs.layer[id] = 1; if (e && e.fl > 0) cs.M[id].multiply(_rz.makeRotationZ(Math.PI * flipEase(stepFlip(e, e.card && e.card.shown ? 1 : 0, dt)))); // (still turned in his fingers)
      });
    } else if (this.drag) {
      const d = this.drag, ids = d.ids;
      const hit = this.tablePoint(this.mouse, TABLE_Y + 0.13, _v2);
      if (hit) {
        spring(d.vx, (hit.x - d.px) / Math.max(dt, 1e-3), 30, 10, dt); d.px = hit.x; d.pz = hit.z;
        const ca = this.v.camYaw;
        ids.forEach((id, k) => {
          _e.set(-0.85 + clamp(d.vx.x * 0.02, -0.2, 0.2) * 0, ca + Math.PI + clamp(-d.vx.x * 0.15, -0.35, 0.35) + (k - (ids.length - 1) / 2) * 0.12, 0, 'YXZ');
          _q.setFromEuler(_e);
          cs.M[id].compose(_v.set(hit.x + Math.cos(ca) * (k - (ids.length - 1) / 2) * 0.03, hit.y + k * 0.002, hit.z - Math.sin(ca) * (k - (ids.length - 1) / 2) * 0.03), _q, _s);
          cs.layer[id] = 1;
        });
      }
    }
    // held more than 2 s: the others can see it (the owner's ULETANJE rule): a red edge and an eye on its
    // corner, on your screen only
    this.updateSeen(cs);
    // cards let go: down to the cloth, then into the world
    for (let i = this.landing.length - 1; i >= 0; i--) {
      const L = this.landing[i]; L.t += dt;
      const u = Math.min(1, L.t / 0.16), ease = u * u;
      L.ids.forEach((id, k) => {
        const tgt = L.targets[k];
        // (mpfix) the place it comes down to is the heap's as it is now (a card counted before it may have come in meanwhile)
        { const f = this.v.flow, pd = f && f.pending.get(id); if (pd && tgt.s) f.pendingMatrix(pd, _lm).decompose(tgt.p, tgt.q, tgt.s); }
        _v.lerpVectors(L.from[k].p, tgt.p, ease); _q.slerpQuaternions(L.from[k].q, tgt.q, ease);
        if (tgt.s && L.from[k].s) _s3.lerpVectors(L.from[k].s, tgt.s, ease); else _s3.set(1, 1, 1); // (the pile's size as it lands: mpfix)
        { const f = this.v.flow, lw = f ? (f.pending.has(id) ? f.pendLw || 0 : f.C[id].lw || 0) : 0; if (lw) _v.y += lw * ease; } // (it lands lifted a hair while one that counted before it comes in under it: flow.update)
        cs.M[id].compose(_v, _q, _s3); cs.layer[id] = u < 1 ? 1 : 0;
        // above the heap it comes down on; once the engine has placed it (mpfix), above the card under it only (the whole heap's top
        // held a bundle's lower cards up at the top for a frame as they landed)
        if (this.v.flow) { const f = this.v.flow, j = f.pile.indexOf(id); liftAbove(cs.M[id], (j > 0 ? f.pileH[j - 1] + LIE_T / 2 : j === 0 ? CLOTH_TOP : f.pileTop()) + 0.0005, 0, 0, 0.55); }
      });
      if (u >= 1) { this.landing.splice(i, 1); L.done && L.done(); }
    }
  }
  updateSeen(cs) {
    const d = this.drag, T = this.v.T, s = this.v.snap, me = s && s.seats ? s.seats[this.v.you] : null;
    if (d && d.t0 == null) d.t0 = T;
    const seen = d && ((me && me.holding && me.holding.faces && me.holding.faces.length) || T - d.t0 >= 2);
    const ids = d ? d.ids : [];
    for (const id of this.seenIds || []) if (!ids.includes(id) || !seen) cs.setTint(id, 0);
    this.seenIds = seen ? ids.slice() : [];
    for (const id of this.seenIds) cs.setTint(id, -1);
    if (!this.eye) {
      const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
      x.fillStyle = '#c8141e'; x.beginPath(); x.arc(48, 48, 44, 0, Math.PI * 2); x.fill(); x.lineWidth = 5; x.strokeStyle = '#ffffff'; x.stroke();
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(48, 48, 30, 17, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(48, 48, 11, 0, Math.PI * 2); x.fill();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this.eye = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); this.eye.renderOrder = 40;
      this.v.overlay.add(this.eye);
    }
    this.eye.visible = !!seen && ids.length > 0;
    if (this.eye.visible) {
      // on the top corner of the first held card (its matrix is in the world; the overlay draws it on top)
      _v.set(-CARD_W * 0.36, 0.002, CARD_H * 0.38).applyMatrix4(cs.M[ids[0]]); this.eye.position.copy(_v);
      const dist = _v.distanceTo(this.v.camera.position), k = 0.1 * dist * (1 + 0.15 * Math.sin(T * 8));
      this.eye.scale.set(k, k, 1);
    }
  }
  // the point under the mouse on a horizontal plane at height y (world)
  tablePoint(ndc, y, out) {
    const cam = this.v.camera;
    _ray.origin.setFromMatrixPosition(cam.matrixWorld);
    _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    _plane.set(_v.set(0, 1, 0), -y);
    return _ray.intersectPlane(_plane, out);
  }
  // which of your cards is under the mouse (topmost first)
  pick(ndc) {
    const cam = this.v.camera;
    _ray.origin.setFromMatrixPosition(cam.matrixWorld);
    _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    for (let i = this.cards.length - 1; i >= 0; i--) {
      const e = this.cards[i]; if (!e.wm) continue;
      _inv.copy(e.wm).invert();
      const o = _v.copy(_ray.origin).applyMatrix4(_inv), dd = _v2.copy(_ray.direction).transformDirection(_inv);
      // card-local: the face is the plane y = 0
      if (Math.abs(dd.y) < 1e-6) continue;
      const t = -o.y / dd.y; if (t < 0) continue;
      const x = o.x + dd.x * t, z = o.z + dd.z * t;
      // in local units: transformDirection normalizes, so scale t back: points are what matter
      if (Math.abs(x) <= CARD_W / 2 && Math.abs(z) <= CARD_H / 2) return e.id;
    }
    return -1;
  }
}

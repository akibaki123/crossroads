// A bottle in somebody's left hand (the right one is for signs): Mau Mau's own bottles (thing-looks.js) in Mau Mau's own fitted grips (grips.js). Where the hand has to
// be is worked out from where the bottle has to be: upright in front of him, or its mouth on his lips. The grips are a right hand's; a left one is the same seen in a mirror.
import * as THREE from 'three';
import { GRIPS, thingInHand, handForAxis } from '../../../mau-mau/src/view/grips.js';
import { KINDS, HELD } from '../../../mau-mau/src/things/kinds.js';
import { faceSpots } from '../../../mau-mau/src/view/faces.js';
import { kept } from '../../../mau-mau/src/view/custom.js';
const V = THREE.Vector3, flip = (v) => { v.x = -v.x; return v; }, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const H = { X: new V(), Y: new V(), Z: new V(), W: new V(), quat: new THREE.Quaternion() }, O = { pos: new V(), quat: new THREE.Quaternion(), scale: 1 }, _x = new V(), _y = new V(), _z = new V(), _w = new V(), _a = new V(), _h = new V(), _p = new V(), _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
const LIPS = kept(new Map(), null, true); export function lipsOf(spec, B) { let v = LIPS.get(spec.id); if (!v) { const S = faceSpots(spec, B); v = new V(0, S.mouthY, S.z(0, S.mouthY)); LIPS.set(spec.id, v); } return v; }
export const thingOf = (kind) => (kind === 'beer' ? 'bottle' : kind);
const of = (kind) => KINDS[thingOf(kind)] || HELD[thingOf(kind)], mouthOf = (kind) => of(kind).points.mouth, gripOf = (kind) => of(kind).points.grip;
// b: the Body; h: { kind, u 0..1 how near his mouth, full 0..1, low 0..1 being put down, from: where it was taken (a Vector3) and k 0..1 out of there }. Writes the arm's goal g
export function bottleGoal(b, h, g) {
  const B = b.B, k = B.handScale || 1, name = thingOf(h.kind), G = GRIPS[name], u = ease(h.u), low = ease(h.low || 0), hc = b.k.hc;
  // carried: upright, a hand's width in front of his left side. His own goes with where he looks, so he sees it
  const yaw = b.yaw + (b.mine ? b.look : b.look * 0.25), R = (x, y, z, o) => { const s = Math.sin(yaw), c = Math.cos(yaw); return o.set(x * c + z * s, y, -x * s + z * c); }, nod = b.mine ? clamp(-b.nod, -0.9, 0.7) : 0, bob = Math.sin(b.ph * Math.PI * 4) * 0.008 * Math.min(1, b.v);
  const fx = b.mine ? 0.215 : B.shW * 0.95 + 0.02, fy = b.mine ? -0.185 : -0.47, fz = b.mine ? 0.5 : 0.27 + B.belly * 0.55, cn = Math.cos(nod), sn = Math.sin(nod);
  R(fx, 0, fz * cn - fy * sn * (b.mine ? 1 : 0), _p); _p.add(hc); _p.y += fy * cn + fz * sn + bob - low * 0.45; if (h.k < 1) _p.lerp(h.from, 1 - ease(h.k)); const J = h.kind === 'joint'; if (J) { R(-0.55, 0.45, 0.7, _a).normalize(); R(-0.3, 0.5, 0.8, _h); } else { R(0.1, 1, -0.05 + low * 0.2, _a).normalize(); R(-0.35, 0.02, 1, _h); } if (h.rest) { _p.copy(h.rest.p); _a.copy(h.rest.a); _h.copy(h.rest.h); }   /* (at a bar: it stands before him, or he holds it over the counter: rooms/klub/guests.js) */ let at = gripOf(h.kind);
  if (u > 0.001) { // at his lips: tipped further the emptier it is
    const L = lipsOf(b.spec, B); _x.copy(L).applyMatrix4(b.k.head); const tip = 0.1 + 0.75 * (1 - h.full) + 0.12 * Math.sin(b.T * 7) * 0.2; _y.set(0, 0, 1).transformDirection(b.k.head); _z.set(0, 1, 0).transformDirection(b.k.head); _w.set(1, 0, 0).transformDirection(b.k.head);
    const ax = J ? new V().addScaledVector(_y, 1).addScaledVector(_z, -0.12).addScaledVector(_w, 0.3).normalize() : new V().addScaledVector(_y, -Math.cos(tip)).addScaledVector(_z, -Math.sin(tip)).addScaledVector(_w, -0.34).normalize();                                     // (foot to mouth: in from the front, a little from his left)
    const m = mouthOf(h.kind), gr = gripOf(h.kind), s = G.s * k, pt = b.mine ? mineAt(b, yaw, nod, h, J, ax, _x).addScaledVector(ax, J ? 0 : -(m[1] - gr[1]) * s) : _x.addScaledVector(_y, 0.012).addScaledVector(ax, -(m[1] - gr[1]) * s); if (J && b.mine) at = m; _p.lerp(pt, u); _p.y -= Math.sin(Math.PI * u) * (h.rest ? -0.05 : 0.03); _a.lerp(ax, u).normalize(); _h.lerp(J ? new V().addScaledVector(_w, -0.45).addScaledVector(_z, 0.85).addScaledVector(_y, 0.25) : !J && b.mine ? b.zh : new V().addScaledVector(_w, -0.75).addScaledVector(_z, 0.75).addScaledVector(_y, -0.15), u).normalize(); }
  handForAxis(name, flip(_a), flip(_h), flip(_p), at, k, H); g.on = 1; g.W.copy(flip(H.W)); g.Y.copy(flip(H.Y)); g.Z.copy(flip(H.Z)); g.shape = G.pose; if (h.rest) R(1 - 0.2 * u, -0.42 - 0.5 * u, -0.5 + 0.1 * u, g.pole); else R(0.75, -1, -0.35, g.pole); return g;
}
// from his own eyes: real lips would put the hand in his face (it is cut open by the lens there), so the mouth of it is a little further off, just under what he sees, and its belly and foot stand up out of his fist: he sees what he drinks from
function mineAt(b, yaw, nod, h, J, ax, o) {
  const s = Math.sin(yaw), c = Math.cos(yaw), n = nod, cn = Math.cos(n), sn = Math.sin(n), V2 = (x, y, z, v) => { const Y = y * cn + z * sn, Z = z * cn - y * sn; return v.set(x * c + Z * s, Y, -x * s + Z * c); };
  if (J) V2(0.18, 0.02, 1, ax).normalize(); else { V2(0.3, -0.62 - 0.4 * (1 - h.full), -0.62, ax).normalize(); V2(-0.4, 0.2, 0.9, b.zh || (b.zh = new V())); V2(0.035, -0.135, 0.215, o); } if (J) V2(0.045, -0.115, 0.2, o); o.x += b.x + s * 0.13; o.y += b.eye.y; o.z += b.z + c * 0.13; return o;
}
// where the bottle is for the hand as it was drawn: it never leaves the fingers. arm: gait.js's out
export function bottleAt(kind, out, k, o = O) { _x.copy(out.X); _y.copy(out.Y); _z.copy(out.Z); _w.copy(out.W); flip(_x).negate(); flip(_y); flip(_z); flip(_w); thingInHand(thingOf(kind), _x, _y, _z, _w, k, o); flip(o.pos); o.quat.y = -o.quat.y; o.quat.z = -o.quat.z; return o; }
export const pointAt = (o, p, v = new V()) => v.set(p[0], p[1], p[2]).multiplyScalar(o.scale).applyQuaternion(o.quat).add(o.pos);
export const mouthAt = (kind, o, v) => pointAt(o, mouthOf(kind), v);

// ---- the picture: loaded once, when the fridge is first near
let LOOKS = null, asked = null; export const bottles = () => asked || (asked = import('../../../mau-mau/src/view/thing-looks.js').then((m) => { LOOKS = m; }).catch((e) => { asked = null; console.warn('bottles', e); }));
export const bottleLook = (kind, v = 0) => (LOOKS ? kind === 'joint' ? LOOKS.LOOKS.joint() : kind === 'glass' ? LOOKS.lookFor('glass') : LOOKS.lookFor(kind === 'rakija' ? 'rakija' : v ? 'bottleB' : 'bottleA') : null);
export const joint = (o, full, lit) => { if (LOOKS && o) LOOKS.jointSet(o, { left: Math.round(full * 10), max: 10, lit, ash: lit ? 1.5 : 0, made: null }); };
export const fill = (o, f) => { if (LOOKS && o) LOOKS.bottleFill(o, f); }; export const pour = (o, f) => { if (LOOKS && o) LOOKS.glassFill(o, f); }; export const slosh = (o, dt) => { if (LOOKS && o) LOOKS.liquidStep(o, dt); };
const _e = new V(), _eq = new THREE.Quaternion();
export class Held {
  constructor(root) { this.root = root; this.g = null; this.key = ''; }
  draw(w, h, dt) { // h as above with v (which beer), or null
    const key = h ? h.kind + (h.v || 0) : ''; if (key !== this.key || (h && !this.g)) { if (this.g) { this.root.remove(this.g); drop(this.g); this.g = null; } this.key = key; if (h) { bottles(); this.g = bottleLook(h.kind, h.v); if (this.g) { this.root.add(this.g); this.f = -1; this.g.traverse((q) => { q.frustumCulled = false; }); } } }
    if (!this.g) return; const a = w.b.arms[0]; this.g.visible = a.w > 0.25; bottleAt(h.kind, a.out, w.b.B.handScale || 1); this.g.position.copy(O.pos); this.g.quaternion.copy(O.quat); this.g.scale.setScalar(O.scale); if (w.b.mine && h.u > 0 && h.kind !== 'joint') { const b = w.b, y = b.yaw + b.look; _e.set(b.x + Math.sin(y) * 0.13, b.eye.y, b.z + Math.cos(y) * 0.13).sub(O.pos).applyQuaternion(_eq.copy(O.quat).invert()); this.g.rotateY(Math.atan2(_e.x, _e.z) * ease(h.u)); } /* (round, so it may roll in the fist: the label to his eyes while he drinks) */ if (h.kind === 'joint') { joint(this.g, h.full, h.full < 0.99 || h.u > 0.9); this.g.updateMatrixWorld(true); return; } const f = h.full * (h.kind === 'rakija' ? 1 : 0.71); if (Math.abs(f - this.f) > 0.01) { this.f = this.f < 0 ? f : this.f + (f - this.f) * Math.min(1, dt * 5); fill(this.g, this.f); } this.g.updateMatrixWorld(true); if (LOOKS) LOOKS.liquidStep(this.g, dt);
  }
  dispose() { if (this.g) { this.root.remove(this.g); drop(this.g); this.g = null; } }
}
export const drop = (g) => g.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); });

// The people of the street and how each stands: the line is poured into one mesh (bake.js), the two doormen, who is patted down and who goes in are alive.
import * as THREE from 'three';
import { Walker } from '../people/walker.js';
import { POSES as FIST } from '../../../mau-mau/src/view/youarm.js';
import { thingInHand } from '../../../mau-mau/src/view/grips.js';
import { Baker } from './bake.js';
import { LINE, DOORMEN, PATTED, ENTERS } from './lineup.js';
import { shades, earpiece, clipboard } from './kit.js';

const floor = () => 0;
// the hand under the list: the fingers straight along its back, the thumb (the phone grip's, a little more turned) over its edge onto the paper. Measured
// (test/house-street.mjs): the board's back BOARD.y under the palm, its edge BOARD.z toward the fingers from the wrist, BOARD.t thick, at a hand of scale 1
FIST['g:board'] = (() => { const P = Float32Array.from(FIST.flat); P.set(FIST['g:phone'].subarray(12), 12); P[14] += 0.2; return P; })();
export const BOARD = { y: -0.0183, z: 0.076, t: 0.01, w: 0.25, h: 0.34, up: 0.04 };
// a place of his own (x to his left, y up from the pavement, z before him) as the street's
const at = (o, x, y, z, out) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return out.set(o.x + c * x + s * z, y, o.z - s * x + c * z); };
const dir = (o, x, y, z, out) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return out.set(c * x + s * z, y, -s * x + c * z).normalize(); };
// both hands where `f(side, t)` says: [wrist x, y, z, fingers' way x, y, z, back of the hand x, y, z, shape] in his own frame, or null = hangs
const hands = (o, f, pose, kind = 'post') => ({ kind, pose, arm(b, a, i, g) { const q = f(a.side, b.T, b); if (!q) return null; g.on = 1; at(o, q[0], q[1], q[2], g.W); dir(o, q[3], q[4], q[5], g.Z); dir(o, q[6], q[7], q[8], g.Y); dir(o, a.side * 0.7, -0.7, q[10] ?? -0.3, g.pole); g.shape = q[9] || 'rest'; return g; } });
const belly = (b) => b.B.belly + 0.06, waist = (b) => b.L.hip + 0.02;

export const POSES = {
  // a doorman at rest: hands one over the other below the belt
  post: (o) => hands(o, (s, t, b) => [s * 0.07, waist(b) - 0.02 - (s < 0 ? 0 : 0.035), belly(b) + (s < 0 ? 0.11 : 0.05), -s * 0.75, -0.62, 0.05, 0, 0.1, 1, 'rest'], (b, p) => { p.lean -= 0.04; p.hPitch -= 0.04; }),
  // the list: the board in his left hand, he reads it, looks up at who is next, reads again
  list: (o) => Object.assign(hands(o, (s) => (s > 0 ? [0.235, 1.31, 0.29, -1, 0, 0, 0, -0.58, 0.81, 'g:board'] : null), (b, p) => { const k = 0.5 + 0.5 * Math.cos(Math.min(1, Math.max(0, (o.u - 2.2) / 0.8)) * Math.PI + (o.u > 4.7 ? Math.min(1, (o.u - 4.7) / 0.7) * Math.PI : 0)); p.hPitch += 0.3 * k - 0.04; p.hYaw += (1 - k) * 0.22; }), { list: true }),
  // he pats somebody down: down on his knees beside him, the hands go down the side of the trunk and the leg, a hair off the cloth
  pat: (o, his) => hands(o, (s, t) => { const k = (1 - Math.cos(o.u * 2.1)) / 2, tap = Math.abs(Math.sin(o.u * 9 + s)) * 0.022, y = 1.0 - 0.6 * k, out = 0.272 - 0.025 * k + tap; const dx = his.x - out - o.x, dz = his.z + s * -0.11 - o.z, c = Math.cos(o.yaw), sn = Math.sin(o.yaw); return [c * dx - sn * dz, y + 0.09, sn * dx + c * dz, 0.0, -1, 0.0, -Math.cos(o.yaw), 0, -Math.sin(o.yaw), 'flat']; }, (b, p) => { p.lean -= 0.62; p.hPitch += 0.12 + 0.12 * Math.sin(o.u * 1.3); }, 'sick'),
  // and who is patted holds his arms out
  spread: (o) => hands(o, (s, t, b) => [s * (b.B.shW + 0.43), b.B.hipY + 0.34 + 0.008 * Math.sin(t * 1.3 + s), 0.02, s * 0.85, -0.5, 0, 0, 0.5, 1, 'open', -0.6], (b, p) => { p.hPitch -= 0.08; p.hYaw -= 0.22; }),
  // her phone, in Mau Mau's measured phone grip (view/grips.js): upright before her chest, lying in the palm, the back of the hand away from her eyes
  phone: (o) => hands(o, (s, t, b) => { if (s > 0) return null; const x = -0.07, y = waist(b) + 0.27, z = belly(b) + 0.2, dy = y - (b.k.hc.y - o.y), dz = z - 0.08, d = Math.hypot(dy, dz) || 1; return [x, y, z, 1, 0.15, 0.1, 0, dy / d, dz / d, 'g:phone']; }, (b, p) => { p.hPitch += 0.3; }),
  fold: (o) => hands(o, (s, t, b) => [-s * 0.07, waist(b) + 0.22 + (s < 0 ? 0.045 : -0.02), belly(b) + (s < 0 ? 0.15 : 0.09), -s, 0.12, -0.25, 0, 0.1, 1, 'rest', -0.1], (b, p) => { p.lean -= 0.03; }),
  back: (o) => hands(o, (s, t, b) => [s * 0.05, waist(b) - 0.01, -(b.B.belly * 0.5 + 0.15 + (s < 0 ? 0.045 : 0)), -s * 0.8, -0.5, 0, 0, 0, -1, 'rest'], (b, p) => { p.lean += 0.05; }),
  hang: () => null,
};

// somebody alive on the street
export class Man {
  constructor(who, scene, seed, o = {}) {
    this.w = new Walker(who, '', scene, { seed, low: !!o.low }); this.w.tag.visible = false; this.scene = scene; this.o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, u: 0 }; this.does = null;
  }
  // put him there, at once, standing or doing
  put(x, z, yaw, does) {
    const o = this.o; o.x = x; o.z = z; o.yaw = yaw; o.pitch = 0; o.u = 0; this.does = does; const b = this.w.b; b.fresh = true; b.kneel = does && does.kind === 'sick' ? 1 : 0; b.mood = null; b.lean = 0; for (const a of b.arms) { a.w = 0; a.gW = null; }
    this.w.show(true); for (let i = 0; i < 24; i++) this.move(0.05, 0);
  }
  move(dt, u) { this.o.u = u; this.w.b.mood = { t: 1, mouth: this.mouth || 'line', lift: 0, brow: 0.05 }; this.w.move(dt, this.o, floor, this.does); }
  hide() { this.w.show(false); }
  dispose() { this.w.dispose(); }
}

export function doorman(which, scene, seed) {
  const m = new Man(DOORMEN[which], scene, seed); m.mouth = 'pressed'; recolour(m.w.body.geometry);
  shades(m.w); earpiece(m.w, which === 'door' ? -1 : 1);
  if (which === 'list') { m.board = clipboard(); scene.add(m.board); m.board.visible = false; }
  return m;
}
// the blazer's gold brooch and green stone (mau-mau clothes.js) don't belong on a doorman: the same points, black
function recolour(g) {
  if (g.userData.plain) return; g.userData.plain = true; const c = g.attributes.color, gold = new THREE.Color(0xffd24a), green = new THREE.Color(0x1f9a6a), near = (i, q) => Math.abs(c.getX(i) - q.r) + Math.abs(c.getY(i) - q.g) + Math.abs(c.getZ(i) - q.b) < 0.04;
  for (let i = 0; i < c.count; i++) if (near(i, gold) || near(i, green)) c.setXYZ(i, 0.006, 0.006, 0.008);
  c.needsUpdate = true;
}
export const patted = (scene) => new Man(PATTED, scene, 5);
export const enterer = (scene) => new Man(ENTERS, scene, 9);

// the list in his left hand, where the hand is
const _b = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
export function boardInHand(man) {
  const o = man.w.b.arms[0].out, k = man.w.b.B.handScale || 1, B = man.board;
  _b.makeBasis(_x.copy(o.Z).negate(), _y.copy(o.X).negate(), _z.copy(o.Y)); B.quaternion.setFromRotationMatrix(_b);   // (a left hand is the mirror: its thumb is at -X)
  B.position.copy(o.W).addScaledVector(o.Y, (BOARD.y - BOARD.t / 2) * k).addScaledVector(o.Z, BOARD.z * k + BOARD.w / 2).addScaledVector(o.X, -BOARD.up); B.scale.set(1, 1, k);
}
// a small card in the same hand, the same way (start/ : the doorman looks at his ID card); w: how far it reaches past the fingers' edge, t: thick
export function cardInHand(man, mesh, w, t) {
  const o = man.w.b.arms[0].out, k = man.w.b.B.handScale || 1;
  _b.makeBasis(_x.copy(o.Z).negate(), _y.copy(o.X).negate(), _z.copy(o.Y)); mesh.quaternion.setFromRotationMatrix(_b);
  mesh.position.copy(o.W).addScaledVector(o.Y, (BOARD.y - t / 2) * k).addScaledVector(o.Z, BOARD.z * k + w / 2).addScaledVector(o.X, -0.02);
}
// a phone as in Mau Mau (things/kinds.js: 78 x 10.4 x 154 mm, its back at the origin, the screen up +y, its top toward -z), in one colour a part
function phoneGeo() {
  const parts = [[new THREE.BoxGeometry(0.078, 0.0104, 0.154).translate(0, 0.0052, 0), 0x6a6e7a], [new THREE.PlaneGeometry(0.066, 0.14).rotateX(-Math.PI / 2).translate(0, 0.0114, 0), 0x9fc4ff]];
  return parts.map(([g, c]) => [g, new THREE.Color(c)]);
}
// the line, poured into one mesh. Built a person at a time (yields between), so a menu over it stays awake
export function bakeLine() {
  const tmp = new THREE.Scene(), bakes = [new Baker(), new Baker(), new Baker()], glass = new Baker(), shadows = [], phones = [];
  LINE.forEach(([who, x, z, yaw, pose], i) => {
    const m = new Man(who, tmp, 20 + i, { low: true }); m.does = null; const o = m.o; o.x = x; o.z = z; o.yaw = yaw;
    m.put(x, z, yaw, POSES[pose](o)); m.w.far(i > 0); for (let k = 0; k < 3; k++) m.move(0.05, 0);
    bakes[i < 2 ? 0 : i < 6 ? 1 : 2].add(m.w, i * 1.7); shadows.push([x, z, 0.3, 0.26, 0.5]);   // (in three lots, so what a picture does not see is not drawn)
    if (pose === 'phone') {
      const a = m.w.b.arms[1].out, at = thingInHand('phone', a.X, a.Y, a.Z, a.W, m.w.b.B.handScale || 1, { pos: new THREE.Vector3(), quat: new THREE.Quaternion() });
      const M = new THREE.Matrix4().compose(at.pos, at.quat, new THREE.Vector3().setScalar(at.scale));
      for (const [g, c] of phoneGeo()) glass.thing(g, M, c, x, z, i * 1.7);
      // (for the check: where the phone is, the hand that holds it and the eyes that look at it)
      const h = m.w.hands[1], hand = []; h.updateMatrixWorld(true); h.traverse((q) => { if (q.isMesh) { const P = q.geometry.attributes.position; for (let j = 0; j < P.count; j++) hand.push(new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(q.matrixWorld)); } });
      phones.push({ i, who, M, hand, frame: new THREE.Matrix4().makeBasis(a.X, a.Y, a.Z).setPosition(a.W), eyes: m.w.b.k.hc.clone(), k: m.w.b.B.handScale || 1 });
    }
    m.dispose();
  });
  return { meshes: [...bakes.map((b) => b.build()), glass.build(true)], shadows, phones };
}

// THE LITTLE PICTURE BOOK on the shelf of board games: where it stands, how big it is, where in front of a body it is held, how two hands hold it. Pure (check.mjs "igre knjiga"); its pages: pages.js, all of it alive: play.js.
// The book's own metres: its spine is x = 0, x to the reader's right, y up, z toward the reader; each half is a board W wide, H high, T thick with its face at z = 0. Shut, the left half lies on the right one.
// Everything is k times as big as said here, k the size of the hand that holds it: so one grip fits all twelve.
import * as THREE from 'three';
import { POSES } from '../../../../../mau-mau/src/view/youarm.js';
import { GRIP, matrixOf } from '../../../start/grip.js';
import { BACK } from '../pieces.js';
const V = THREE.Vector3, M4 = THREE.Matrix4, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const W = 0.17, H = 0.2, T = 0.006, YH = -0.035, TILT = 0.12;   // (YH: how high the thumbs are; TILT: how far the open halves lean toward him)
export const AT = { x: 0.2, y: 1.6065, z: BACK - 0.13, lean: 0.12 };   // on the upper stack of boxes, its cover to the room
export const HOLD = { out: 0.09, dist: 0.44, down: 0.66 };             // from the middle of his head: the eyes, the book before them, how far down he looks
export const ELBOW = [1.2, 0.1];   // out to the side, forward (1 down): so far that no wrist has to bend more than it can
export const VIEW = { y: 1.5, out: 0.12, pitch: -HOLD.down, fov: 50 };
// four may read at once, each his own copy: one use a reader, side by side before the shelf
export const uses = Object.fromEntries([0.2, 0.78, 1.36, -0.38].map((x, i) => ['prica' + i, { kind: 'play', act: 'prica', prica: true, twins: 'prica', held: true, bare: true, how: 'list', at: [AT.x, AT.y + H / 2, AT.z], stand: [x, BACK - 0.98], yaw: 0, size: 0.13, reach: 1.7, nod: -0.55, view: VIEW }]));
// a click: from page n (0: shut) of `last` to the next one; after the last it is shut
export const turn = (n, last) => (n >= last ? 0 : n + 1);
// the grips on a half (6 mm: the bouncer's hand on the card) and on the shut book (12 mm: THICK=0.012 tools/start-grip-fit.mjs 500 99); the same with the thumb off, while a page goes by
export const SHUT = { pose: [0.554, 0.895, 0.017, 0.932, 0.496, 0.011, 0.695, 1.105, 0.007, 1.285, 1.54, 0.028, 0.01, 0.197, 0.825, -2.704, 0.097, 0.005], turn: [0.537, -0.841, 0.6], at: [0.0726, -0.0281, 0.0223] };
POSES.knjiga = Float32Array.from(GRIP.pose); POSES.knjigaz = Float32Array.from(SHUT.pose); POSES.knjigau = Float32Array.from([...GRIP.pose.slice(0, 12), ...POSES.open.slice(12, 18)]);
const G = [SHUT, GRIP].map((g) => { const e = matrixOf(g.turn, g.at).elements; return { Y: new V(e[4], e[5], e[6]), Z: new V(e[8], e[9], e[10]), at: new V(...g.at) }; });
// where the book is before a body: into M (with the size of his hand in it); E: his eyes
export function before(b, M, E = new V()) {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), k = b.B.handScale || 1, sp = Math.sin(HOLD.down), cp = Math.cos(HOLD.down); E.copy(b.k.hc); E.x += s * HOLD.out; E.z += c * HOLD.out;
  const X = new V(-c, 0, s), Z = new V(-s * cp, sp, -c * cp), Y = new V().crossVectors(Z, X); return M.makeBasis(X, Y, Z).scale(new V(k, k, k)).setPosition(E.x - Z.x * HOLD.dist, E.y - Z.y * HOLD.dist, E.z - Z.z * HOLD.dist);
}
// the edge a hand is on. q: 1 the right one, -1 the left; o: how far open (0 the shut book, 1 a half). The frame of grip.js, x mirrored for the left hand
export const spine = (o) => -W / 2 * (1 - o);
export function edge(q, o, out = new M4()) { if (o < 0.5) return out.makeTranslation(q > 0 ? W / 2 : -W / 2, YH, T); return out.makeRotationY(-q * TILT).multiply(new M4().makeTranslation(q * W, YH, 0)); }
// a body's hand there: i 0 his left, 1 his right; o: how far open, busy: a page is going by
const _a = new V(), _b = new V(), _m = new M4();
export function hand(b, i, g, M, o, busy) {
  const q = i ? 1 : -1, u = ease((o - 0.15) / 0.7), put = (n, W0, Z0, Y0) => { edge(q, n, _m).premultiply(M); const s = G[n]; W0.set(q * s.at.x, s.at.y, s.at.z).applyMatrix4(_m); Z0.set(q * s.Z.x, s.Z.y, s.Z.z).transformDirection(_m); Y0.set(q * s.Y.x, s.Y.y, s.Y.z).transformDirection(_m); };
  if (u <= 0) put(0, g.W, g.Z, g.Y); else if (u >= 1) put(1, g.W, g.Z, g.Y); else { const z = new V(), y = new V(); put(0, g.W, g.Z, g.Y); put(1, _a, z, y); g.W.lerp(_a, u); g.Z.lerp(z, u).normalize(); g.Y.lerp(y, u).normalize(); if (q < 0) { _b.setFromMatrixColumn(M, 0); g.W.addScaledVector(_b, -0.05 * Math.sin(u * Math.PI)); } }   // (the left hand goes round the cover that comes over)
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), d = q * ELBOW[0]; g.on = 1; g.pole.set(-c * d + s * ELBOW[1], -1, s * d + c * ELBOW[1]); g.shape = busy || (o > 0.02 && o < 0.98) ? 'knjigau' : o < 0.5 ? 'knjigaz' : 'knjiga'; return g;
}

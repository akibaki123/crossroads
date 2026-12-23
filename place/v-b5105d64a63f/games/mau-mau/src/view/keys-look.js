// THE KEYS (the play round, 22 Dec): a steel ring with three fat keys (gold, steel, copper) and a red fob (VULE 7), the table round's models, each its own piece that
// slides round the ring. On the cloth they lie fanned; hung on a finger they fall together, the way they swing (`keysPose`), and come out flat again when they are put
// down. Drawn in the thing's own frame (kinds.js keys): the ring's middle at the origin, a key's way is -z turned by its angle.
import * as THREE from 'three';
import { Parts, rbox, slab, sticker, tableMat } from './table-kit.js';
import { KINDS } from '../things/kinds.js';

const PI = Math.PI, [RR, RT] = KINDS.keys.ring, Y = KINDS.keys.points.ring[1];
// each piece: its angle round the ring on the cloth (`lie`) and hanging (`hang`), how far it is lifted on the cloth (`y0`), and hung, how far its end leans out along the finger
// (`splay`). Hung, a key stands across the ring (the ring's wire goes through its head), so its flat side is seen from beside the finger, as on a real ring; flat in the ring's own
// plane they were seen edge on, a thin line under his finger. They fan toward the fingertip, clear of his fist
export const PIECES = [
  { lie: 0.62, hang: 0.3, y0: 0.0, splay: 0.62 }, { lie: -0.02, hang: 0.0, y0: 0.0034, splay: 0.3 }, { lie: -0.66, hang: -0.3, y0: 0.0, splay: 0.0 }, { lie: PI + 0.15, hang: -0.72, y0: 0.0012, splay: 0.42 },
];
export const HALF = [0.0026, 0.0026, 0.0026, 0.0043];   // (each piece's own middle height: it turns about it)
const KEY = [[0xffc81e, 0.036], [0xdfe8f2, 0.04], [0xf08a34, 0.034]];
export function keysLook() {
  const grp = new THREE.Group(); grp.name = 'thing-keys'; const mat = tableMat(); grp.userData.mats = [mat];
  const mk = (name, build) => { const B = new Parts(); build(B); const p = new THREE.Group(), m = new THREE.Mesh(B.build(), mat); p.name = name; p.add(m); grp.add(p); return p; };
  mk('ring', (B) => { B.add(new THREE.TorusGeometry(RR, RT, 7, 28), { y: Y, rx: PI / 2, mat: 'metal', color: 0xe8edf2, grad: 0 }); });
  // a key (plastic, not the kit's metal: that takes the dark sky's colour, and gold went olive on the cloth): a big round head and big teeth (two thin blades in a V read as scissors)
  const pieces = KEY.map(([col, L], k) => mk('key' + k, (B) => {
    const y = 0.0026, o = { mat: 'plastic', color: col, grad: 0 };
    const T = [[0.0048, 0], [0.0048, L * 0.34], [0.0115, L * 0.4], [0.0115, L * 0.56], [0.0048, L * 0.6], [0.0048, L * 0.7], [0.0098, L * 0.74], [0.0098, L * 0.88], [0.0048, L * 0.93], [0.001, L], [-0.0048, L * 0.95], [-0.0048, 0]];
    slab(B, T, [[-0.0015, 0.0003], [-0.0011, 0], [0.0011, 0], [0.0015, 0.0003]], { z: -0.037, y, ry: PI, ...o });
    B.add(new THREE.TorusGeometry(0.0092, 0.0042, 7, 18), { z: -0.0268, y, rx: PI / 2, sz: 0.5, ...o });
  }));
  pieces.push(mk('fob', (B) => {
    rbox(B, 0.027, 0.0078, 0.044, 0.003, { z: -0.043, y: 0.0043, color: 0xc81e1e, color2: 0xf04a3a, grad: 0.2 }); sticker(B, 'fob', 0.034, 0.0165, { z: -0.0465, y: 0.0087, ry: -PI / 2 }); sticker(B, 'fob', 0.034, 0.0165, { z: -0.0465, y: -0.0001, ry: PI / 2, rx: PI });
    B.add(new THREE.TorusGeometry(0.0046, 0.0014, 5, 12), { z: -0.02, y: 0.0045, rx: 0.4, mat: 'metal', color: 0xe8edf2, grad: 0 });
  }));
  grp.userData.keys = pieces;
  for (const [k, p] of Object.entries(KINDS.keys.points)) { const o = new THREE.Object3D(); o.name = k; o.position.set(p[0], p[1], p[2]); grp.add(o); }
  keysPose(grp, 0, null); return grp;
}
// open: 0 lying on the cloth .. 1 hanging on the ring; `lag`: each piece's own swing past the bunch's way (radians), or null
export function keysPose(grp, open, lag) {
  const L = grp.userData.keys; if (!L) return;
  for (let i = 0; i < L.length; i++) pieceAt(i, open, lag ? lag[i] : 0, L[i]);
}
// (its head stays on the wire: it turns round the ring's middle, and leans and twists about the wire)
const _w = new THREE.Vector3(), _e = new THREE.Euler();
export function pieceAt(i, open, lag, o) {
  const p = PIECES[i], a = p.lie + (p.hang + lag - p.lie) * open, y = p.y0 + (Y - HALF[i] - p.y0) * open;
  _e.set(p.splay * open, a, PI / 2 * open, 'YXZ'); o.quaternion.setFromEuler(_e);
  // where the wire goes through it (its own frame: RR down its length, at its middle height) has to be on the wire
  _w.set(0, HALF[i], -RR).applyQuaternion(o.quaternion); o.position.set(-Math.sin(a) * RR - _w.x, y + HALF[i] - _w.y, -Math.cos(a) * RR - _w.z); return o;
}

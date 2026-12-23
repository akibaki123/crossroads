// The free hand at the pile (the pile round, 17 Dec; the owner: "like irl someone would adjust them to make a better looking
// stack"; "with hand you on right click fix the card and on left click raise one or something like that to see under").
// Two arm moves for anyone's right hand (registered into MOVES by moves.js, so the rig check samples them like the rest):
//   tidy  the flat hand squares the heap: in from its own side, in from the near edge (twice), a pat on top;
//   peek  the fingertips take the top card's near edge and lift it; P.edge (world) is where the edge is now (the view
//         lifts the cards and tells the hand), without it a gentle default lift.
// The pile is the table's middle. In these moves u is across (his left positive), v toward him, both from the middle.
import * as THREE from 'three';
import { TABLE_Y } from './rig.js';

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const seg = (t, a, b) => ease((t - a) / (b - a));
const _d = new THREE.Vector3(), _l = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

// his side of the table: d = from the pile toward him, l = his left (both level, unit)
function frame(A) {
  const e = A.k.seat.elements; let x = e[12], z = e[14]; const L = Math.hypot(x, z);
  if (L < 1e-4) { x = 0; z = 1; } else { x /= L; z /= L; }
  _d.set(x, 0, z); _l.set(-z, 0, x); // facing the middle is (-x, -z); his left is that turned a quarter: (-z, x)
  return { d: _d, l: _l };
}
const at = (f, u, v, y, out) => out.set(f.l.x * u + f.d.x * v, y, f.l.z * u + f.d.z * v);
// the height a flat hand rides at over a surface at `top`
const rideY = (A, top) => top + Math.max(0.026, A.B.armR1 + 0.007);

// the strokes of a tidy, in order: [from (u, v, lift), to (u, v, lift), start, end] (lift: metres over the heap; the arm's own
// side first). The hand crosses between strokes high and level, then comes down to push.
const TIDY_DUR = 1.9;
function tidyPath(s, t, out) {
  const w = 0.27, n = 0.28, m = 0.11;
  const P = [
    [0.0, 0.3, [s * 0.34, 0.1, 0.075], [s * w, 0.06, 0.075]],      // in from the rest to the own side, up
    [0.3, 0.58, [s * w, 0.06, 0.075], [s * m, 0.02, 0.012]],        // stroke 1: the side pushed in
    [0.58, 0.88, [s * m, 0.02, 0.012], [s * 0.06, n, 0.075]],      // lift away, round to the near edge
    [0.88, 1.16, [s * 0.06, n, 0.075], [s * 0.04, m, 0.012]],       // stroke 2: the near edge pushed away
    [1.16, 1.4, [s * 0.04, m, 0.012], [s * 0.1, n, 0.07]],         // back out
    [1.4, 1.62, [s * 0.1, n, 0.07], [s * 0.03, 0.13, 0.012]],      // stroke 3: again, to square it
    [1.62, 1.9, [s * 0.03, 0.13, 0.012], [0, 0.0, 0.0]],            // a pat on the top
  ];
  let k = P.length - 1; for (let i = 0; i < P.length; i++) if (t < P[i][1]) { k = i; break; }
  const S = P[k], e = seg(t, S[0], S[1]);
  out[0] = S[2][0] + (S[3][0] - S[2][0]) * e; out[1] = S[2][1] + (S[3][1] - S[2][1]) * e; out[2] = S[2][2] + (S[3][2] - S[2][2]) * e;
  return k;
}
const _p = [0, 0, 0];

export const PILE_MOVES = {
  tidy(A, s, t, P, o) {
    const f = frame(A), top = P.top ?? TABLE_Y + 0.004, k = tidyPath(s, Math.min(t, TIDY_DUR), _p);
    at(f, _p[0], _p[1], rideY(A, top) + Math.max(0, _p[2]), o.grip); o.grip.y = Math.max(o.grip.y, rideY(A, top));
    A.floor(o.grip);
    // the fingers point the way it travels (across for the side strokes, away from him for the others), the palm down
    _a.copy(f.l).multiplyScalar(-s); _b.copy(f.d).multiplyScalar(-1);
    if (k === 1 || k === 0) o.dir.copy(_a).multiplyScalar(0.9); else o.dir.copy(_b).multiplyScalar(0.9); o.dir.y = -0.18; o.dir.normalize();
    o.palm.set(0, -1, 0); A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
    o.shape = 'open'; o.k = 2.2;
  },
  peek(A, s, t, P, o) {
    // the hand goes under the top card's near edge, fingers along the card, palm up, and lifts it: grip (the palm) sits on his side of the
    // edge so the fingertips reach in under it (the middle of the table is at the end of his arm; a pinch at the very edge would not reach)
    const f = frame(A), top = P.top ?? TABLE_Y + 0.004, th = P.th ? P.th() : 0.35;
    const ap = seg(t, 0, 0.3), c = Math.cos(th), sn = Math.sin(th);
    _a.set(f.d.x * -c, -sn, f.d.z * -c); // along the lifted card, from its near edge toward the hinge (down and away from him)
    _l.set(f.d.x * -sn, c, f.d.z * -sn); // the lifted card's face side, up and away from him: the palm turns to it
    at(f, s * 0.3, 0.26, rideY(A, top) + 0.05, _b); // beside the near edge, a little up
    if (P.edge) _d.copy(P.edge).addScaledVector(_a, -0.075).addScaledVector(_l, -0.022); else at(f, 0, 0.19, rideY(A, top) + 0.02 + 0.06 * Math.sin(t * 2.2), _d);
    o.grip.lerpVectors(_b, _d, ap); A.floor(o.grip);
    o.dir.copy(_a); o.palm.copy(_l); A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
    o.shape = 'open'; o.k = 1.8;
  },
};
export const TIDY_LENGTH = TIDY_DUR;

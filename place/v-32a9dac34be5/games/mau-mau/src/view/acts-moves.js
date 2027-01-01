// Arm moves the acts need that moves.js does not have. Exactly the shape of moves.js: each writes, in
// WORLD space, o.grip, o.dir, o.palm, o.pole, o.raise, o.shape, o.k (see the head of moves.js).
// acts.js registers these into MOVES when it loads (never overwriting a name moves.js has), so they
// work today; the rig coder can import this file into moves.js instead and drop that line.
//
// Why they exist: since the rig asks the body to lean for any hand target further than 0.78 of the
// arm from its shoulder (actor.js, planReach), moves.js `up` and `horns` (hand at 0.90 of the arm, fixed
// to the shoulder, so no lean can ever bring it closer) throw the whole body forward and half out of
// the chair every time an arm goes up. These keep the hand inside 0.78: the elbow stays a little bent,
// which is how an arm thrown up while laughing looks anyway.

import { lipsOf } from './lips.js'; // (round 3) where his mouth is
import { TABLE_Y } from './rig.js';
import * as THREE from 'three';
import { MOVES as BASE } from './moves.js';
import { POSES } from './youarm.js';
import { GRIPS, handForAxis, handForZ, pointOf, gripAt } from './grips.js';

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// (the grips round) scratch for the swig's hand
const _fr = { X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), W: new THREE.Vector3() }, _sw = new THREE.Vector3(), _lp = new THREE.Vector3(), _ax3 = new THREE.Vector3(), _up3 = new THREE.Vector3(0, 1, 0);
const _tq = new THREE.Quaternion(), _zz = new THREE.Vector3(), _hd = new THREE.Vector3();
const pointOfG = (gn, p) => pointOf(GRIPS[gn].thing, p) || [0, 0, 0];
export const SHOW_UP = 0.6, SHOW_OUT = 0.24;   // (the table-life review: a spinner in another's hand faces the table this far up from level, radians; check.mjs grips measures it from every seat)

export const MOVES = {
  // an arm thrown up (fist, open hand, a finger, or the fan), shaking with the laugh. P.shape, P.f (shake
  // speed), P.wide (how far out to the side, default 0.5), P.high (0..1, default 1)
  cheer(A, s, t, P, o) {
    const S = A.k.sh[s > 0 ? 0 : 1], w = 0.028 * Math.sin(t * (P.f ?? 11) + s);
    A.dv('chest', s * (P.wide ?? 0.5), 0.55 + 0.45 * (P.high ?? 1), 0.24, o.dir);
    o.grip.copy(S).addScaledVector(o.dir, A.B.reach * 0.86); o.grip.y += w;
    A.dv('chest', 0, 0, 1, o.palm); A.dv('chest', s * 0.62, -0.35, 0.7, o.pole);   // (the people round, 22 Dec: the arm nearly straight and its elbow forward; folded at 0.72 with the elbow sideways it stuck out like a wing, worst on Chad's and Damien's long arms)
    o.raise = true; o.shape = P.shape || 'fist'; o.k = P.slow ? 0.45 : 2.6; // (slow: a stretch, sit.js) (an arm up rides the shoulder: rocking side to side, a lagging hand left the arm straight up and the head rolled into it)
  },
  // devil horns, pumped on the beat (P.f: pumps per second, default 2.5)
  hornsUp(A, s, t, P, o) {
    MOVES.cheer(A, s, t, { wide: 0.4, f: 0 }, o);
    const ph = (t * (P.pump ?? 2.5)) % 1;
    o.grip.y += 0.045 * (ph < 0.3 ? ease(ph / 0.3) : 1 - ease((ph - 0.3) / 0.5)); o.shape = 'horns'; o.k = 1.7;
  },
  // a hand on his own belly, holding it while it shakes (Baja, Kum)
  belly(A, s, t, P, o) {
    const B = A.B;
    A.at('pelvis', s * (B.bellyR.x * 0.55), B.bellyC.y + B.bellyR.y * 0.25, B.bellyC.z + B.bellyR.z + 0.035, o.grip);
    A.dv('pelvis', -s * 0.9, 0.1, 0.25, o.dir); A.dv('pelvis', 0, 0, -1, o.palm); A.dv('seat', s * 0.8, -0.5, -0.3, o.pole);
    o.shape = 'open';
  },
  // knuckles dabbing a laughing eye. Like moves.js `wipe`, but the elbow may come up to the shoulder line
  // (o.raise): a short arm cannot get its hand to its eye with the elbow below the shoulder
  dab(A, s, t, P, o) {
    const B = A.B, h = B.headR3, rub = 0.014 * Math.sin(t * 14);
    A.at('head', s * h.x * 0.42 + rub, B.headC.y - h.y * 0.05, B.headC.z + h.z * 0.9 + 0.04, o.grip);
    A.dv('head', -s * 0.35, 1, 0, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.75, -0.65, 0.05, o.pole);
    o.raise = true; o.shape = 'fist';
  },
  // a hand over the mouth. Like moves.js `cover`, but the elbow may come up to the shoulder line (o.raise):
  // with the head thrown right back the mouth is above the shoulders
  hush(A, s, t, P, o) {
    const B = A.B, h = B.headR3;
    { const L = lipsOf(B); A.at('head', s * 0.03, L.y - 0.02, L.z + 0.035, o.grip); }
    A.dv('head', -s * 0.85, 0.5, 0, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.6, -0.8, 0.1, o.pole);
    o.raise = true; o.shape = 'open';
  },
  // a hand flat on his own chest (who, ME? / wounded)
  chest(A, s, t, P, o) {
    const B = A.B;
    A.at('chest', -s * B.shW * 0.12, B.chestC.y + B.chestR.y * 0.25, B.chestC.z + B.chestR.z + 0.04, o.grip);
    A.dv('chest', -s * 0.9, 0.35, 0.1, o.dir); A.dv('chest', 0, 0, -1, o.palm); A.dv('seat', s * 0.8, -0.6, 0.0, o.pole);
    o.shape = 'open';
  },
  // the arm folded across his front, the fist tucked by the other elbow (sulking; the other hand has the cards)
  cross(A, s, t, P, o) {
    const B = A.B;
    // the forearm lies across his front, close in: on the lower chest, just clear of the chest and the top of the belly
    // (a big belly: higher, on top of it). Pushed out in front (Baja's fist was 40 cm ahead of his chest) or down at
    // the table's edge, the elbow had to stand up in front of him; he sits back a little to make room
    const kb = Math.min(1, Math.max(0, (B.belly - 0.2) / 0.13));
    A.at('chest', -s * B.shW * 0.55, B.chestC.y - B.chestR.y * (0.05 - 0.2 * kb), B.chestC.z + B.chestR.z + 0.05 + Math.max(0, B.belly - 0.12) * 0.35, o.grip);
    o.grip.y = Math.max(o.grip.y, TABLE_Y + B.armR1 + 0.06); // (never down at the table top: the forearm across him clears the table's edge)
    A.dv('chest', -s, 0.12, 0.05, o.dir); A.dv('chest', 0, 0, -1, o.palm); A.dv('seat', s * 0.75, -0.65, 0.1, o.pole);
    o.shape = 'fist'; o.lean = -0.16;
  },
  // the fan laid down: the fist still on the cards, face down, flat just over the cloth, out to his side
  // (so a head can come down on the table beside it). For the hand that holds the fan
  fanDown(A, s, t, P, o) {
    const e = A.edge, up = 0.03 + Math.min(40, A.count || 0) * 0.0018 + Math.max(0.026, A.B.armR1 + 0.007) + 0.1 * (P.lift || 0); // (P.lift 0..1: up off the cloth, still face down)
    A.at('seat', s * 0.26, TABLE_Y + up, e + 0.2, o.grip);
    A.dv('seat', s * 0.25, 0.02, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
    o.shape = 'hold';
  },
};

// =====================================================================================================
// THE FUN ROUND (17 Dec): gestures that are aimed at somebody or that say something. Same shape as above.
// Every one is sized for the springs (see ACTS-LOG: the arm's springs are about 1.7 Hz and swallow
// small, fast motion, so the pulses here are wide and the fast ones set o.k), keeps its hand within
// 0.74 of the arm's reach from the shoulder (so the body never has to lean out of the chair for it,
// see planReach in actor.js), the wrist inside what the forearm points at (rig.js clamps it at 36
// degrees anyway: a pose that asks for more loses its aim, so each pose here is placed so the forearm
// already points where the hand does), and is written for either arm (s = +1 left, -1 right).
// P.at is a world point (a head, a shoulder, a bottle); the coder keeps it current by passing a live
// vector. INFO lists each gesture's length and the beats the coder can hang a prop or a sound on.
// =====================================================================================================

const V3 = THREE.Vector3, PI2 = Math.PI * 2;
// hand shapes bodies.js has (flip when the hands artist adds them, see FUN-LOG: FOR OTHERS)
// Two hand shapes the people artist was asked for (FUN-LOG, FOR OTHERS): registered here as joint-angle poses in youarm.js's
// POSES table (the table every baked hand reads) when nobody has added them yet; if the artist adds `thumb` / `vee`, theirs win.
// A pose: 4 fingers x [knuckle, middle, end] bend, the spread, the thumb [out, toward the palm, roll, middle bend, end bend].
const _C = [1.42, 1.62, 0.62], _Cp = [1.48, 1.62, 0.62];
const _pose = (f, spread, t) => Float32Array.from([...f.flat(), spread, ...t]);
if (!POSES.thumb) POSES.thumb = _pose([[1.42, 1.66, 0.72], [1.45, 1.68, 0.75], [1.48, 1.7, 0.78], [1.52, 1.72, 0.8]], 0.1, [1.12, 0.05, -0.6, 0.0, 0.02]); // a fist with the thumb stuck out
if (!POSES.vee) POSES.vee = _pose([[0.03, 0.05, 0.03], [0.03, 0.06, 0.03], _C, _Cp], 2.2, [-0.3, 1.1, -3.1, 0.3, 0.3]); // two fingers apart, the rest curled
const HAS = { thumb: true, vee: true };
const mk = () => ({ grip: new V3(), dir: new V3(), palm: new V3(), pole: new V3(), raise: false, shape: 'open', k: 1, lean: 0, side: 0, twist: 0, relax: 0.45 });
const _o1 = mk(), _o2 = mk(), _o3 = mk(), _pp = { at: null, jab: 0, full: false, lazy: false };
const _t1 = new V3(), _t2 = new V3();
const sIdx = (s) => (s > 0 ? 0 : 1);
const pulse = (t, t0, dur) => (t <= t0 || t >= t0 + dur ? 0 : Math.sin(((t - t0) / dur) * Math.PI) ** 2);   // one smooth 0..1..0 bump
const wave = (t, f) => Math.sin(t * PI2 * f);
// a value through keyframes [[time, value], ...], eased between them
function keys(t, k) { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[k.length - 1][1]; }
// a point out from the shoulder, in units of the arm's reach: x outward for this arm and z forward along the chest's
// horizontal axes, y straight up in the world (his chest leans, and the table is only a hand's breadth under his shoulders)
const _hx = new V3(), _hz = new V3();
function off(A, s, x, y, z, out) {
  const R = A.B.reach; A.dv('chest', 1, 0, 0, _hx); A.dv('chest', 0, 0, 1, _hz); _hx.y = 0; _hz.y = 0; _hx.normalize(); _hz.normalize();
  return out.copy(A.k.sh[sIdx(s)]).addScaledVector(_hx, s * x * R).addScaledVector(_hz, z * R).setY(A.k.sh[sIdx(s)].y + y * R);
}
// where P.at is, or (a world point out in front of him, along the seat) when the coder gave none
function target(A, s, P, out) { if (P && P.at) return out.copy(P.at); return A.at('seat', 0, 1.1, A.edge + 0.9, out); }
// copy one pose onto another, w = 0..1 (the cross-fade between two stages of a gesture)
function blend(o, b, w) {
  o.grip.lerp(b.grip, w); o.dir.lerp(b.dir, w).normalize(); o.palm.lerp(b.palm, w).normalize(); o.pole.lerp(b.pole, w).normalize();
  if (w > 0.5) { o.raise = b.raise; o.shape = b.shape; } o.k = o.k + (b.k - o.k) * w;
}
// stages: [[endTime, fn, fade], ...]; the last one runs for ever. A stage's fn gets the time since the gesture began.
function stages(A, s, t, P, o, list) {
  let i = 0; while (i < list.length - 1 && t >= list[i][0]) i++;
  const [, fn, fade = 0.22] = list[i], t0 = i ? list[i - 1][0] : 0;
  if (i > 0 && t - t0 < fade) {
    const prev = list[i - 1][1], oo = o === _o1 ? _o2 : _o1; Object.assign(oo, { raise: false, k: 1, shape: 'open' });
    prev(A, s, t, P, oo); fn(A, s, t, P, o);
    blend(oo, o, Math.min(1, (t - t0) / fade) ** 1); // oo = the mix
    o.grip.copy(oo.grip); o.dir.copy(oo.dir); o.palm.copy(oo.palm); o.pole.copy(oo.pole); o.k = oo.k; o.raise = oo.raise || o.raise; o.shape = oo.shape;
    return;
  }
  fn(A, s, t, P, o);
}


// the arm out toward P.at at `frac` of its reach, kept out in front: an arm that points across his own body
// (right hand at somebody on his left) would cross his face, so the aim is bent back toward straight ahead
// (crossMax = the sine of the furthest it may cross; outMax = how far out to his side it may go, radians: further and the
// neighbour's own body hides the hand from the viewer's seat, so the head and eyes do the rest of the turn)
const _ax = new V3(), _ay = new V3(), _az = new V3(), _ad = new V3();
function aim(A, s, P, o, frac = 0.86, lift = 0, crossMax = 0.3, elev = [-0.1, 0.5], outMax = 0.75) {
  const S = A.k.sh[sIdx(s)], at = target(A, s, P, _t2), R = A.B.reach;
  _ad.copy(at).sub(S).normalize();
  A.dv('chest', 1, 0, 0, _ax); A.dv('chest', 0, 0, 1, _az);
  let hx = _ad.dot(_ax) * s, hz = _ad.dot(_az), cy = Math.min(elev[1], Math.max(elev[0], _ad.y));
  let yaw = Math.atan2(hx, Math.max(hz, 0.05)); yaw = Math.min(outMax, Math.max(-Math.asin(crossMax), yaw));
  const hl = Math.sqrt(Math.max(0, 1 - cy * cy));
  o.dir.copy(_az).multiplyScalar(Math.cos(yaw) * hl).addScaledVector(_ax, s * Math.sin(yaw) * hl); o.dir.y += cy; o.dir.normalize();
  o.grip.copy(S).addScaledVector(o.dir, R * frac); o.grip.y += lift;
  A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
  A.dv('seat', s * 0.6, -0.8, -0.1, o.pole);
  o.raise = o.dir.y > 0.12 || lift > 0.03; o.shape = 'point';
}

// timings the coder can use: dur (a sensible length), and beats (seconds from the start) for props and sounds
export const INFO = {};

const FUN = {
  // "who, ME?": a flat hand patted on his own chest, elbow flared out so it reads from across the table.
  // P.finger: one finger pointed at himself instead.
  whoMe(A, s, t, P, o) {
    const B = A.B, n = P.taps ?? 2, ph = t - 0.2, pat = ph < 0 || ph > n * 0.4 ? 0 : Math.sin((ph % 0.4) / 0.4 * Math.PI) ** 2;
    A.at('chest', -s * B.shW * 0.2, B.chestC.y + B.chestR.y * 0.6, B.chestC.z + B.chestR.z + 0.035 + 0.065 * pat, o.grip);
    A.dv('chest', -s * 0.85, 0.45, 0.15, o.dir); A.dv('chest', 0, 0, -1, o.palm); A.dv('chest', s * 0.95, -0.05, -0.25, o.pole);
    o.shape = P.finger ? 'point' : 'open'; o.k = 2.6; o.raise = true;
  },
  // pointing back at whoever pointed: the finger snaps up at his face and stabs, two quick jabs and then more
  pointBack(A, s, t, P, o) {
    const push = P.push ?? 0;
    aim(A, s, P, o, 0.8 + 0.1 * push, 0.15 + 0.03 * push, 0.35);
    const st = Math.max(pulse(t, 0.12, 0.22), pulse(t, 0.4, 0.22), t > 0.7 ? Math.max(0, wave(t - 0.7, 1.7 + push)) ** 3 : 0);
    o.grip.addScaledVector(o.dir, (0.055 + 0.02 * push) * st); o.grip.y += 0.012 * st; o.k = 2.6;
  },
  // a hand straight up in front of his face with the finger up ("one moment" / attention / Q)
  fingerUp(A, s, t, P, o) {
    off(A, s, -0.08, 0.5, 0.48, o.grip); o.grip.y += 0.012 * wave(t, 1.3);
    A.dv('chest', -s * 0.05, 1, 0.12, o.dir); A.dv('chest', -s * 0.3, 0, 1, o.palm); A.dv('chest', s * 0.9, -0.5, -0.2, o.pole);
    o.shape = 'point'; o.raise = true; o.k = 1.8;
  },
  // a wagged finger at somebody (no no no): the arm out toward P.at, the hand swinging side to side
  wag(A, s, t, P, o) {
    aim(A, s, P, o, 0.74, 0.17, 0.3);
    // swing the finger across the line of the arm: sideways in the chest's frame
    const sw = wave(t, 2.6) * 0.09 * Math.min(1, t / 0.3);
    A.dv('chest', 1, 0, 0, _t1).multiplyScalar(sw); o.grip.add(_t1); o.dir.addScaledVector(_t1, 3.2); o.dir.y += 0.3; o.dir.normalize(); o.k = 2.6;
  },

  // two fingers to his own eyes, then at you: "I'm watching you". Stage 1 the V at the eyes (0.75 s), stage 2 the
  // arm out at P.at with a small jab. P.eyes = how long the fingers stay at the eyes (default 0.75 s)
  watchingYou(A, s, t, P, o) {
    const te = P.eyes ?? 0.5;
    stages(A, s, t, P, o, [
      [te, (A2, s2, tt, PP, oo) => {
        const B = A2.B, h = B.headR3;
        // the V held just under his eyes, a hand's length in front of his face, the fingers pointing up at them
        A2.at('head', -s2 * 0.03, B.headC.y - h.y * 0.12, B.headC.z + h.z + 0.1, oo.grip);
        A2.dv('head', s2 * 0.08, 0.9, -0.42, oo.dir); A2.dv('head', 0, -0.2, 1, oo.palm); A2.dv('head', s2 * 0.5, -0.5, 0.3, oo.pole);
        oo.grip.y += 0.006 * wave(tt, 3); oo.shape = HAS.vee ? 'vee' : 'point'; oo.raise = true; oo.k = 2;
      }],
      [99, (A2, s2, tt, PP, oo) => {
        aim(A2, s2, PP, oo, 0.88, 0.15, 0.3);
        const j = pulse(tt, te + 0.35, 0.3) + pulse(tt, te + 0.85, 0.3) * 0.7; oo.grip.addScaledVector(oo.dir, 0.05 * j);
        if (HAS.vee) oo.shape = 'vee'; oo.k = 2.2;
      }, 0.3],
    ]);
  },
  // the thumb down at somebody: the fist out at P.at, turned over, thumb down, two small downward jabs
  thumbsDown(A, s, t, P, o) {
    const j = pulse(t, 0.4, 0.26) + pulse(t, 0.85, 0.26);
    aim(A, s, P, o, 0.86, 0.16 - 0.05 * j, 0.25, [0, 0.3]);
    // the elbow out to the side and the palm turned out: that is how a thumb comes to hang down
    A.dv('chest', s, 0, 0.05, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    A.dv('chest', s * 0.95, 0.12, -0.2, o.pole);
    o.shape = HAS.thumb ? 'thumb' : 'fist'; o.k = 2.2; o.raise = true;
  },
  // "come on": the hand out in front, palm up, the fingers curling toward him again and again (2-3 rolls in 1.6 s)
  beckon(A, s, t, P, o) {
    const c = 0.5 + 0.5 * wave(t - 0.1, 1.7), k = Math.min(1, t / 0.35);
    off(A, s, 0.06, 0.04, 0.9 - 0.14 * c * k, o.grip); o.grip.y += 0.03 * c * k;
    A.dv('chest', -s * 0.1, 0.2 + 0.8 * c * k, 1, o.dir); A.dv('chest', 0, 1, 0.1, o.palm); A.dv('chest', s * 0.7, -0.75, -0.2, o.pole);
    o.shape = c > 0.62 && k > 0.5 ? 'hold' : 'open'; o.k = 2.4; o.raise = true;
  },
  // "talk to the hand": the arm out at P.at, the palm up and flat facing them like a stop sign, held; a small push on the beats
  talkHand(A, s, t, P, o) {
    const push = pulse(t, 0.3, 0.3) + pulse(t, 0.95, 0.3) * 0.8;
    aim(A, s, P, o, 0.8 + 0.07 * push, 0.1, 0.25, [0, 0.5]);
    _t1.copy(target(A, s, P, _t2)).sub(o.grip); _t1.y = 0; _t1.normalize(); o.palm.copy(_t1);
    o.dir.multiplyScalar(0.45); o.dir.y += 0.9; o.dir.normalize(); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    A.dv('chest', s * 0.8, -0.8, -0.15, o.pole);
    o.shape = 'open'; o.raise = true; o.k = 2.4;
  },
  // the burned hand: pulled back to his side at chest height and shaken fast, "ow ow ow"
  burnedShake(A, s, t, P, o) {
    const k = Math.min(1, t / 0.15), sh = wave(t, 6.5) * k * (t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) * 3));
    off(A, s, -0.02 + 0.2 * sh, 0.06 + 0.08 * Math.abs(sh), 0.62, o.grip);
    A.dv('chest', s * (0.1 + 0.9 * sh), 1, 0.3, o.dir); A.dv('chest', -s * 0.3, 0, 1, o.palm); A.dv('chest', s * 0.8, -0.7, -0.3, o.pole);
    o.shape = 'open'; o.raise = true; o.k = 7;
  },
  // a backhand swat at a finger pointed at him: from across his chest out toward P.at, once hard, then a smaller second
  swat(A, s, t, P, o) {
    aim(A, s, P, o, 0.76, 0.06, 0.6, [-0.1, 0.3], 1.3);
    A.dv('chest', 1, 0, 0, _ax); A.dv('chest', 0, 0, 1, _az);
    const hit = Math.max(0.7, Math.atan2(o.dir.dot(_ax) * s, Math.max(o.dir.dot(_az), 0.05)) + 0.3), cock = hit - 1.35, ly = keys(t, [[0, -0.2], [0.14, -0.2], [0.36, 0.02], [0.52, -0.1], [0.68, -0.2], [0.86, 0.0], [1.1, -0.15]]);
    const yaw = keys(t, [[0, cock], [0.14, cock], [0.36, hit], [0.52, cock * 0.6 + hit * 0.4], [0.68, cock + 0.1], [0.86, hit * 0.8], [1.1, cock * 0.5 + hit * 0.5]]);
    const hl = Math.hypot(o.dir.x, o.dir.z) || 1;
    o.dir.copy(_az).multiplyScalar(Math.cos(yaw)).addScaledVector(_ax, s * Math.sin(yaw)); o.dir.y = 0.05; o.dir.normalize();
    off(A, s, Math.sin(yaw) * 0.8, ly, Math.cos(yaw) * 0.8, o.grip);
    A.dv('chest', -s, 0, 0.3, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    o.shape = 'open'; o.k = t > 0.1 && t < 0.5 ? 6 : 3; o.raise = false;
  },
  // patting the air toward a neighbour: "there, there" (kept for when a real shoulder is out of reach)
  patAir(A, s, t, P, o) {
    const p = Math.max(0, wave(t, 1.6)) ** 2, k = Math.min(1, t / 0.35);
    aim(A, s, P, o, 0.88, 0.1 - 0.06 * p * k, 0.3, [-0.05, 0.25]);
    A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    o.dir.y -= 0.3 * p * k; o.dir.normalize(); o.shape = 'open'; o.k = 2.2;
  },
  // mock sympathy: the hand patting the shoulder of whoever sits beside him. P.at = that shoulder (world); P.n pats
  shoulderPat(A, s, t, P, o) {
    const n = P.n ?? 3, at = P.at || target(A, s, P, _t2), ph = t - 0.4, k = ease(t / 0.4);
    const p = ph < 0 || ph > n * 0.38 ? 0 : Math.sin((ph % 0.38) / 0.38 * Math.PI) ** 2;
    const S = A.k.sh[sIdx(s)];
    o.grip.copy(at); o.grip.y += 0.07 - 0.03 * p + (1 - k) * 0.2;
    o.dir.copy(at).sub(S); o.dir.y = -0.15; o.dir.normalize(); o.grip.addScaledVector(o.dir, -0.02);
    A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize(); A.dv('seat', s * 0.9, -0.1, 0.05, o.pole);
    o.shape = 'open'; o.k = 2.6; o.raise = true;
  },
  // a swig: the hand to the glass (or the bottle) on the table at P.at (0..0.5), up to the mouth (0.5..0.9), tipped back (0.9..1.6), back down
  // (1.6..2.2). (The grips round, 21 Dec) the hand is the one that holds it in its measured grip (src/view/grips.js; P.grip: 'glass' or
  // 'bottle'): on the table round it where it stands, at the mouth with its mouth on his lips; things.js draws it from the hand that really is there
  swig(A, s, t, P, o) {
    const at = P.at || target(A, s, P, _t2), gn = P.grip || 'glass', hs = A.B.handScale || 1, G = GRIPS[gn];
    const set = (oo) => { oo.grip.copy(_fr.W).addScaledVector(_fr.Z, A.B.grip); oo.dir.copy(_fr.Z); oo.palm.copy(_fr.Y).negate(); oo.relax = 0; };   // (relax 0: the hand exactly as asked, not eased toward the forearm: the grip decides it)
    const toBottle = (A2, s2, tt, PP, oo) => {
      const S = A2.k.sh[sIdx(s2)];
      _sw.copy(at).sub(S); _sw.y = -0.25; _sw.normalize();                                      // (the fingers' way: out from the shoulder, a little down)
      handForAxis(gn, _up3, _sw, at, [0, 0, 0], hs, _fr); set(oo);                             // (upright where it stands: its foot on the cloth)
      A2.dv('seat', s2 * 0.7, -0.6, -0.2, oo.pole); oo.shape = G ? G.pose : 'fist'; oo.raise = false; oo.k = 2;
    };
    const atMouth = (tip) => (A2, s2, tt, PP, oo) => {
      const B = A2.B, h = B.headR3, app = 1 - ease((tt - 0.5) / 0.5); // (it comes in to the lips from in front, slowing: a spring sent straight at the mouth overshoots into the face)
      const L = lipsOf(B), rm = (gn === 'glass' || gn === 'glassBase' ? 0.02 : 0.012) * hs; if (PP.show) A2.at('head', 0, B.headC.y - h.y * 0.34, B.headC.z + h.z + 0.08 * app, _lp); else A2.at('head', 0, L.y - 0.004, L.z + rm + 0.08 * app, _lp);   // (show: a lit lighter only held up, part of the way: where it showed best past his fist, grips-check)
                  // his lips
      // its axis (foot to mouth): upright, leaning to his face, then tipped until its foot is up; the glass is round, so the hand may hold it from
      // any side: the fingers' way is taken on along the forearm as it was last frame (the wrist then hardly bends and the arm can really do it)
      const b = 1.15 - 1.15 * tip; A2.dv('head', 0, Math.sin(b), -Math.cos(b), _ax3);
      const arm = A2.arms[s2 > 0 ? 0 : 1].out;
      if (arm && arm.E && arm.W && arm.W.distanceToSquared(arm.E) > 1e-6) _sw.subVectors(arm.W, arm.E).normalize(); else _sw.copy(_lp).sub(A2.k.sh[sIdx(s2)]).normalize();
      handForAxis(gn, _ax3, _sw, _lp, G ? pointOfG(gn, 'mouth') : [0, 0, 0], hs, _fr);
      // the wrist bends only so far (rig.js MAX_WRIST): the fingers' way at most 0.45 rad off the forearm, the thing's axis as near the wanted as that lets
      if (arm && arm.E && arm.W) { const ang = Math.acos(Math.max(-1, Math.min(1, _sw.dot(_fr.Z)))); if (ang > 0.45) { _zz.copy(_sw).lerp(_fr.Z, 0.45 / ang).normalize(); handForZ(gn, _zz, _ax3, _lp, pointOfG(gn, 'mouth'), hs, _fr); } }
      set(oo);
      A2.dv('seat', s2 * 1.0, -0.5 + 1.2 * tip, 0.1 - 0.3 * tip, oo.pole);   // (the elbow comes up and out as it tips, the way a shot goes down)
      oo.shape = G ? G.pose : 'fist'; oo.raise = true; oo.k = 6; oo.lips = true;   // (a stiff spring at the mouth: a lagging hand would carry the glass's mouth off his lips as it tips)
    };
    stages(A, s, t, P, o, [[0.5, toBottle], [0.9, atMouth(0)], [1.6, (A2, s2, tt, PP, oo) => atMouth(ease((tt - 0.9) / 0.25))(A2, s2, tt, PP, oo)], [99, toBottle, 0.4]]);
  },
  // (the drinks round, 21 Dec) the rakija bottle poured: P.mode 'grab' the hand round it where it stands at P.at (upright, its foot there), 'over' its
  // mouth (the spout) at P.over, the bottle tipped by P.tip (0 upright .. 1 poured: its neck down, toward the side away from his shoulder), the hand in
  // the bottle's measured grip (grips.js 'rakija'); things.js draws the bottle from the hand that really is there and the stream from its mouth
  pour(A, s, t, P, o) {
    const gn = P.grip || 'rakija', hs = A.B.handScale || 1, G = GRIPS[gn], S = A.k.sh[sIdx(s)];
    const set = () => { o.grip.copy(_fr.W).addScaledVector(_fr.Z, A.B.grip); o.dir.copy(_fr.Z); o.palm.copy(_fr.Y).negate(); o.relax = 0; o.shape = G ? G.pose : 'fist'; };
    if (P.mode === 'grab' && P.at) {
      _sw.copy(P.at).sub(S); _sw.y = -0.25; _sw.normalize();
      handForAxis(gn, _up3, _sw, P.at, [0, 0, 0], hs, _fr); set(); A.dv('seat', s * 0.7, -0.6, -0.2, o.pole); o.raise = false; o.k = 2.2; return;
    }
    const over = P.over || target(A, s, P, _t2), tip = Math.max(0, Math.min(1, P.tip ?? 0));
    _sw.copy(over).sub(S); _sw.y = 0; if (_sw.lengthSq() < 1e-8) _sw.set(0, 0, 1); _sw.normalize();
    // (the coordinator's review, 21 Dec: "a hand pouring from a bottle wraps round its body ... and the wrist turns to tip it") held as his own carry
    // is: the hand on the near side of its body, the back of the hand toward his eyes, the fingers across and round its far side; the wrist turns
    // about the way he looks, the mouth going over to his right and down, so his hand ends under its body. Measured (test/grips-check.mjs): turned
    // to his left instead, the back of his hand came up on top (0.6 to 0.9 of straight up)
    _hd.copy(over).sub(A.k.hc || S); _hd.y = 0; if (_hd.lengthSq() < 1e-8) _hd.copy(_sw); _hd.normalize();
    _zz.crossVectors(_hd, _up3).normalize(); _zz.y -= 0.15; _zz.normalize();   // (across the bottle, to his right: the back of his hand toward him)
    _tq.setFromAxisAngle(_hd, 1.7 * tip); _ax3.set(0, 1, 0).applyQuaternion(_tq); _zz.applyQuaternion(_tq);
    const gp = pointOfG(gn, 'grip'), mp = pointOfG(gn, 'mouth'), w = ease(tip * 1.5), ref = [0, gp[1] + (mp[1] - gp[1]) * w, 0];   // (upright, its middle there; tipped, its mouth)
    _lp.copy(over); _lp.y += (1 - w) * 0.06;
    handForAxis(gn, _ax3, _zz, _lp, ref, hs, _fr);
    set(); A.dv('seat', s * 1.0, -0.4 + 0.6 * tip, 0.1, o.pole); o.raise = tip > 0.4; o.k = 3;
  },
  // (the drinks round) a glass raised toward somebody (P.to: where his face is), or (P.meet) brought to the point where two glasses clink. In the
  // glass's grip, upright, held out at about his shoulder's height
  toast(A, s, t, P, o) {
    const gn = P.grip || 'glass', hs = A.B.handScale || 1, G = GRIPS[gn], S = A.k.sh[sIdx(s)];
    { const to = P.to || target(A, s, P, _t2); _sw.copy(to).sub(S); _sw.y = 0; _sw.normalize(); _lp.copy(S).addScaledVector(_sw, A.B.reach * 0.62); _lp.y = S.y + 0.06; }
    const mk = P.meet ? Math.max(0, Math.min(1, P.mk ?? 1)) : 0; if (mk > 0) _lp.lerp(P.meet, mk);   // (to the clink: drinks.js brings it in, leaning in to the other's)
    _sw.copy(_lp).sub(S); _sw.y = -0.2; _sw.normalize();
    _ax3.copy(_up3); if (mk > 0 && P.axis) _ax3.lerp(P.axis, mk).normalize();
    handForAxis(gn, _ax3, _sw, _lp, pointOfG(gn, gripAt(gn)), hs, _fr);   // (the point it is held by there: a raised glass by its foot, grips.js glassBase)
    o.grip.copy(_fr.W).addScaledVector(_fr.Z, A.B.grip); o.dir.copy(_fr.Z); o.palm.copy(_fr.Y).negate(); o.relax = 0; o.shape = G ? G.pose : 'fist';
    A.dv('seat', s * 0.9, -0.3, 0.1, o.pole); o.raise = true; o.k = mk > 0 ? 9 : 2.6; if (mk > 0) o.wrist = 0.85;
  },
  // (the table-life review, 21 Dec) a spinner spun in somebody's hand: held up in front of the chest, its face turned to the table (the axis
  // from the hand toward the table's middle, tilted up SHOW_UP), so every other seat sees its face and the blades turning, never edge on; the
  // fingers' way along the forearm, the wrist bent no more than it can (as the swig's mouth hold)
  show(A, s, t, P, o) {
    const gn = P.grip || 'spinner', hs = A.B.handScale || 1, G = GRIPS[gn], B = A.B, h = B.headR3;
    A.at('head', s * 0.07, B.headC.y - h.y * 0.34 - 0.2, B.headC.z + h.z + SHOW_OUT, _lp);   // (below his chin, a forearm out in front, a little to its own side)
    _ax3.set(-_lp.x, 0, -_lp.z); if (_ax3.lengthSq() < 1e-6) A.dv('seat', 0, 0, 1, _ax3); _ax3.y = 0; _ax3.normalize().multiplyScalar(Math.cos(SHOW_UP)); _ax3.y = Math.sin(SHOW_UP);
    const arm = A.arms[s > 0 ? 0 : 1].out;
    if (arm && arm.E && arm.W && arm.W.distanceToSquared(arm.E) > 1e-6) _sw.subVectors(arm.W, arm.E).normalize(); else _sw.copy(_lp).sub(A.k.sh[s > 0 ? 0 : 1]).normalize();
    // (a disc is the same seen from either face: the axis's way, or its opposite, whichever the wrist bends less for; things.js then tips the
    //  spun spinner on its hub between the two fingertips until its face is to the table, SPIN_FACE)
    handForAxis(gn, _ax3, _sw, _lp, pointOfG(gn, 'grip'), hs, _fr); const d1 = _sw.dot(_fr.Z);
    _ax3.negate(); handForAxis(gn, _ax3, _sw, _lp, pointOfG(gn, 'grip'), hs, _fr); if (_sw.dot(_fr.Z) < d1) { _ax3.negate(); handForAxis(gn, _ax3, _sw, _lp, pointOfG(gn, 'grip'), hs, _fr); }
    const WB = 0.45;
    if (arm && arm.E && arm.W) { const ang = Math.acos(Math.max(-1, Math.min(1, _sw.dot(_fr.Z)))); if (ang > WB) { _zz.copy(_sw).lerp(_fr.Z, WB / ang).normalize(); handForZ(gn, _zz, _ax3, _lp, pointOfG(gn, 'grip'), hs, _fr); } }
    o.grip.copy(_fr.W).addScaledVector(_fr.Z, B.grip); o.dir.copy(_fr.Z); o.palm.copy(_fr.Y).negate(); o.relax = 0;
    A.dv('seat', s * 1.0, -0.6, 0, o.pole); o.shape = G ? G.pose : 'fist'; o.raise = true; o.k = 4;
  },
  // a seed from the bowl at P.at: the hand over the bowl and a pinch (0..0.45), back to the chest (0.45..0.8)
  seedPinch(A, s, t, P, o) {
    const at = P.at || target(A, s, P, _t2);
    stages(A, s, t, P, o, [
      [0.45, (A2, s2, tt, PP, oo) => {
        const S = A2.k.sh[sIdx(s2)]; oo.grip.copy(at); oo.grip.y += 0.07 - 0.03 * pulse(tt, 0.1, 0.3);
        oo.dir.copy(at).sub(S); oo.dir.y = -0.45; oo.dir.normalize(); A2.dv('seat', 0, -1, 0, oo.palm); oo.palm.addScaledVector(oo.dir, -oo.palm.dot(oo.dir)).normalize();
        A2.dv('seat', s2 * 0.7, -0.6, -0.2, oo.pole); oo.shape = tt > 0.32 ? 'g:seed' : 'open'; oo.raise = false; oo.k = 2.4;   // (the grips round: the seed's pinch)
      }],
      [99, (A2, s2, tt, PP, oo) => {
        off(A2, s2, -0.05, 0.1, 0.5, oo.grip); A2.dv('chest', -s2 * 0.2, 0.5, 1, oo.dir); A2.dv('chest', 0, 0, -1, oo.palm); A2.dv('chest', s2 * 0.7, -0.7, -0.1, oo.pole);
        oo.shape = 'g:seed'; oo.raise = true; oo.k = 2.4;
      }, 0.3],
    ]);
  },
  // (the chips round, 21 Dec) a chip from the bowl at P.at to his mouth: the hand over the bowl, down into it and a pinch (0..0.4), up to his lips
  // (0.4..0.75), held there while he bites (to 1.15), back down. P.sad: the bowl is empty: the hand stops over it, open, and comes back
  chipEat(A, s, t, P, o) {
    const at = P.at || target(A, s, P, _t2);
    if (t < 0.4 || P.sad) {
      const S = A.k.sh[sIdx(s)], tt = Math.min(t, 0.4) / 0.4;
      o.grip.copy(at); o.grip.y += (P.sad ? 0.11 : 0.09) - (P.sad ? 0 : 0.05 * pulse(tt, 0.35, 0.8));
      o.dir.copy(at).sub(S); o.dir.y = -0.55; o.dir.normalize(); A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
      A.dv('seat', s * 0.7, -0.6, -0.2, o.pole); o.shape = !P.sad && tt > 0.7 ? 'g:chip' : 'open'; o.raise = false; o.k = 3;
      return;
    }
    // at his lips: the pinch just under and in front of the mouth, the fingers toward it (hush's place, a little lower and out)
    const B = A.B, h = B.headR3, up = ease((t - 0.4) / 0.3), back = ease((t - 1.15) / 0.3);
    { const L = lipsOf(B); A.at('head', -s * 0.02, L.y - 0.02, L.z + 0.075, _lp); }
    o.grip.copy(at).lerp(_lp, up * (1 - back)); o.grip.y += 0.08 * back * (1 - back) * 4;
    A.dv('head', -s * 0.7, 0.45, -0.4, o.dir); A.dv('head', s * 0.3, -0.2, -1, o.palm); A.dv('seat', s * 0.6, -0.8, 0.1, o.pole);
    o.shape = t < 1.05 ? 'g:chip' : 'open'; o.raise = true; o.k = 3.2;
  },
  // from the chest a flick of the pinched seed toward P.at: cocked back 0..0.2, snaps at 0.25 (the seed leaves then), held out to 0.7
  seedFlick(A, s, t, P, o) {
    const snap = ease((t - 0.2) / 0.08);
    aim(A, s, P, o, 0.4 + 0.3 * snap, 0.12, 0.3, [-0.05, 0.5]);
    o.shape = t < 0.25 ? 'g:seed' : 'open'; o.k = t > 0.15 && t < 0.5 ? 7 : 2.4;
  },
  // ----- killer-card wind-ups (before the card goes down) -----
  // the slam: the hand up beside his head (0..0.3), then flat down on the table toward P.at (hits at 0.38), resting there to 0.8
  windup(A, s, t, P, o) {
    const S = A.k.sh[sIdx(s)], at = P.at || target(A, s, P, _t2), d = ease((t - 0.2) / 0.18);
    // the slam spot: toward P.at, no further than the arm comfortably goes
    _t1.copy(at).sub(S); _t1.y = 0; const dist = _t1.length(); _t1.normalize();
    // (half toward the pile: a slam beside the victim's cards would land behind his own fan, out of the viewer's sight)
    _t2.set(-S.x, 0, -S.z).normalize(); _t1.multiplyScalar(0.15).addScaledVector(_t2, 0.85).normalize();
    off(A, s, 0.32, 0.5, 0.2, _o3.grip);
    const R = A.B.reach, reachD = Math.min(Math.max(dist, R * 0.85), R * 0.9);
    o.grip.copy(S).addScaledVector(_t1, reachD); o.grip.y = TABLE_Y + Math.max(0.026, A.B.armR1 + 0.007) + 0.004;
    o.grip.lerp(_o3.grip, 1 - d);
    o.dir.copy(_t1).multiplyScalar(0.8); o.dir.y = -0.3 + 0.9 * (1 - d); o.dir.normalize();
    A.dv('seat', 0, -1, 0, o.palm); A.dv('chest', s * 0.9, -0.5, -0.2, o.pole);
    o.shape = 'open'; o.raise = d < 0.6; o.k = t > 0.2 && t < 0.6 ? 6 : 2.4;
  },
  // Gary-style: the fist cocked back at the ear, shaking with the held-in slam
  windupFist(A, s, t, P, o) {
    const k = Math.min(1, t / 0.35), trem = 0.012 * wave(t, 9) * k;
    off(A, s, 0.28, 0.5, 0.14, o.grip); o.grip.x += trem; o.grip.y += 0.012 * wave(t, 7);
    A.dv('chest', s * 0.15, 1, 0.2, o.dir); A.dv('chest', -s, 0, 0.2, o.palm); A.dv('chest', s, -0.1, -0.6, o.pole);
    o.shape = 'fist'; o.raise = true; o.k = 2.4;
  },
  // Chef: fingertips kissed, then thrown at the victim. P.at = the victim
  kissFlick(A, s, t, P, o) {
    const tk = 0.55;
    stages(A, s, t, P, o, [
      [tk, (A2, s2, tt, PP, oo) => {
        const B = A2.B, h = B.headR3;
        { const L = lipsOf(B); A2.at('head', -s2 * 0.012, L.y, L.z + 0.06, oo.grip); }
        A2.dv('head', -s2 * 0.45, 0.85, 0.15, oo.dir); A2.dv('head', 0, 0, -1, oo.palm); A2.dv('seat', s2 * 0.6, -0.5, 0, oo.pole);
        oo.grip.addScaledVector(oo.dir, -0.085); // (the fingertips, not the palm, are at the lips)
        oo.shape = 'pinch'; oo.raise = true; oo.k = 2;
      }],
      [99, (A2, s2, tt, PP, oo) => {
        const fl = ease((tt - tk) / 0.2);
        aim(A2, s2, PP, oo, 0.55 + 0.33 * fl, 0.08, 0.3, [0, 0.5]);
        A2.dv('seat', 0, 1, 0, oo.palm); oo.palm.addScaledVector(oo.dir, -oo.palm.dot(oo.dir)).normalize();
        oo.shape = fl > 0.3 ? 'open' : 'pinch'; oo.raise = true; oo.k = 2.6;
      }, 0.18],
    ]);
  },
  // Chad: the finger gun up to the lips (0..0.35), a blow on the barrel (0.35..1.0), holstered (1.0..1.3)
  blowSmoke(A, s, t, P, o) {
    stages(A, s, t, P, o, [
      [1.0, (A2, s2, tt, PP, oo) => {
        const B = A2.B, h = B.headR3, bl = pulse(tt, 0.5, 0.35);
        { const L = lipsOf(B); A2.at('head', -s2 * 0.01, L.y, L.z + 0.08 + 0.02 * bl, oo.grip); }
        A2.dv('head', -s2 * 0.3, 1, 0.45, oo.dir); A2.dv('head', s2 * 0.3, 0, -1, oo.palm); A2.dv('seat', s2 * 0.7, -0.5, 0, oo.pole);
        oo.grip.addScaledVector(oo.dir, -0.1); // (the barrel's tip is at the lips)
        oo.shape = 'gun'; oo.raise = true; oo.k = 2.2;
      }],
      [99, (A2, s2, tt, PP, oo) => {
        off(A2, s2, 0.46, -0.02, 0.36, oo.grip); A2.dv('chest', s2 * 0.2, 0.2, 1, oo.dir); A2.dv('chest', -s2 * 0.5, -0.2, 0.5, oo.palm); A2.dv('chest', s2 * 0.8, -0.8, -0.1, oo.pole);
        oo.shape = 'gun'; oo.raise = false; oo.k = 2.2;
      }, 0.3],
    ]);
  },
  // Doris: one fingertip at the cheek, sweet as pie
  coy(A, s, t, P, o) {
    const B = A.B, h = B.headR3;
    A.at('head', -s * h.x * 0.5, B.headC.y - h.y * 0.34, B.headC.z + h.z * 0.84 + 0.03, o.grip);
    A.dv('head', s * 0.25, 0.65, -0.5, o.dir); A.dv('head', 0, -0.3, -1, o.palm); A.dv('seat', s * 0.75, -0.6, 0, o.pole);
    o.grip.addScaledVector(o.dir, -0.08); // (the fingertip, not the palm, is at the cheek)
    o.shape = 'point'; o.raise = true; o.k = 1.8;
  },
  // rubbing his hands (the free hand slides over the fist that holds the fan): a tell before a 7
  rubHands(A, s, t, P, o) {
    BASE.clap(A, s, t, { f: 0.01 }, o);
    A.dv('chest', 1, 0, 0, _t1).multiplyScalar(0.035 * wave(t, 3.2)); o.grip.add(_t1); o.k = 2.6;
  },
  // ---------------------------------------------------------------- the hand signs (17 Dec, the gestures round)
  // The owner: "just needs to be readable for others what the fuck you just did". Each is a silhouette held out
  // in front of him toward P.at at about his head's height (the act makes the hand bigger than life), the forearm
  // standing up under the hand (the elbow pole down), so the wrist stays inside its limit: the hand and the
  // forearm turn together, the wrist never folds.
  // the middle finger: two pumps at P.at, then held with a small shake; the back of the hand to P.at
  birdUp(A, s, t, P, o) {
    aim(A, s, P, o, 0.52, 0.36, 0.2, [0.15, 0.6], 0.12);
    _t1.copy(target(A, s, P, _t2)).sub(o.grip); _t1.y = 0; _t1.normalize();
    const pump = pulse(t, 0.1, 0.2) + 0.85 * pulse(t, 0.38, 0.2) + (t > 0.75 ? 0.3 * Math.max(0, wave(t - 0.75, 2.6)) ** 2 : 0);
    o.grip.addScaledVector(_t1, 0.06 * pump); o.grip.y += 0.035 * pump;
    o.dir.set(0, 1, 0).addScaledVector(_t1, 0.28).normalize();
    o.palm.copy(_t1).negate(); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    A.dv('chest', s * 0.55, -1, -0.15, o.pole);
    o.shape = 'bird'; o.raise = true; o.k = 3;
  },
  // the OK sign: the ring held up at P.at, palm toward them, two small shakes ("perfect")
  // (the three are held up in front of him, not far out to his side: out there a neighbour's head hides them from
  // the far seats; the head and eyes say who it is for)
  // (the ring is turned half toward this screen's own camera as well: from the side or behind, the knuckles hide it,
  // and every screen draws its own picture, so each one sees the ring)
  okSign(A, s, t, P, o) {
    aim(A, s, P, o, 0.52, 0.36, 0.2, [0.15, 0.6], 0.12);
    _t1.copy(target(A, s, P, _t2)).sub(o.grip); _t1.y = 0; _t1.normalize();
    const sh = pulse(t, 0.2, 0.22) + pulse(t, 0.5, 0.22);
    o.grip.addScaledVector(_t1, 0.035 * sh); o.grip.y += 0.012 * sh;
    o.dir.set(0, 1, 0).addScaledVector(_t1, 0.12).normalize();
    o.palm.copy(_t1);
    if (A.W && A.W.cam) { _az.copy(A.W.cam).sub(o.grip); _az.y = 0; if (_az.lengthSq() > 1e-6) o.palm.addScaledVector(_az.normalize(), 1.1); }
    o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    A.dv('chest', s * 0.55, -1, -0.15, o.pole);
    o.shape = 'ok'; o.raise = true; o.k = 3;
  },
  // "no no no": the index up at P.at, the hand and forearm tipped side to side like a wiper (snappy, about 3 a second)
  wagUp(A, s, t, P, o) {
    aim(A, s, P, o, 0.52, 0.36, 0.2, [0.15, 0.6], 0.12);
    _t1.copy(target(A, s, P, _t2)).sub(o.grip); _t1.y = 0; _t1.normalize();
    _ax.set(-_t1.z, 0, _t1.x); // level, across the line to P.at
    const sw = wave(t, 2.9) * Math.min(1, t / 0.15);
    o.grip.addScaledVector(_ax, 0.05 * sw);
    o.dir.set(0, 1, 0).addScaledVector(_ax, 0.62 * sw).addScaledVector(_t1, 0.12).normalize();
    o.palm.copy(_t1); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    A.dv('chest', s * 0.55, -1, -0.15, o.pole); o.pole.addScaledVector(_ax, 0.5 * sw).normalize();
    o.shape = 'point'; o.raise = true; o.k = 4.5;
  },
  // the throat slit: a flat hand drawn across his own throat, from his far side to his near side, palm down, a
  // hand's breadth wider than the neck at both ends so the stroke reads; P.t0 = when the stroke starts (default 0.15)
  slitThroat(A, s, t, P, o) {
    const B = A.B, h = B.headR3, t0 = P.t0 ?? 0.15, u = ease((t - t0) / 0.42);
    const x = -s * (h.x * 0.9 + 0.04) + s * (h.x * 1.8 + 0.12) * u; // (right hand: from his left across to his right)
    A.at('head', x, B.headC.y - h.y * 1.12, B.headC.z + h.z * 0.7 + 0.09, o.grip); // (a hand's depth in front of the throat: closer, a short arm (Tiny) folds its elbow shut)
    A.dv('head', -s, 0.05, 0.25, o.dir); A.dv('head', 0, -1, 0.1, o.palm); A.dv('seat', s * 0.9, -0.35, -0.1, o.pole);
    o.shape = 'flat'; o.raise = true; o.k = t > t0 && t < t0 + 0.45 ? 5 : 2.5;
  },
  // thumbs up at P.at: the fist out toward them, the palm turned in so the thumb stands up, two small pumps
  thumbsUp(A, s, t, P, o) {
    const j = pulse(t, 0.35, 0.24) + pulse(t, 0.75, 0.24);
    aim(A, s, P, o, 0.78, 0.2 + 0.04 * j, 0.25, [0, 0.4]);
    A.dv('chest', -s, 0, 0.05, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize();
    A.dv('chest', s * 0.8, -0.6, -0.2, o.pole);
    o.shape = HAS.thumb ? 'thumb' : 'fist'; o.k = 2.4; o.raise = true;
  },
};
Object.assign(MOVES, FUN);
Object.assign(INFO, {
  whoMe: { dur: 1.3 }, pointBack: { dur: 1.6 }, fingerUp: { dur: 1.4 }, wag: { dur: 1.6 }, watchingYou: { dur: 1.8 }, thumbsDown: { dur: 1.4 },
  beckon: { dur: 1.6 }, talkHand: { dur: 1.6 }, burnedShake: { dur: 0.9 }, swat: { dur: 1.2 },
  swig: { dur: 2.2, grab: 0.5, mouth: 0.9, tip: [0.9, 1.6], down: 1.6, bottleAxis: 'hand X (the knuckle line), neck toward the thumb side' },
  seedPinch: { dur: 0.8 }, chipEat: { dur: 1.5, mouth: [0.7, 1.15] }, seedFlick: { dur: 0.7, release: 0.25 }, shoulderPat: { dur: 1.6 }, patAir: { dur: 1.6 },
  windup: { dur: 0.8, hit: 0.38 }, windupFist: { dur: 0.8 }, kissFlick: { dur: 1.1, release: 0.55 }, blowSmoke: { dur: 1.3 }, coy: { dur: 1.4 }, rubHands: { dur: 1.4 },
  birdUp: { dur: 3 }, okSign: { dur: 1.8 }, wagUp: { dur: 1.8 }, slitThroat: { dur: 0.8, stroke: [0.15, 0.57] }, thumbsUp: { dur: 1.4 },
});
export { INFO as MOVE_INFO };

export const MOVE_NAMES = Object.keys(MOVES);

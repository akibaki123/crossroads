// The arm moves: where a hand wants to be for each move, as pure math (Node runs them in the rig
// check). Each move writes, in WORLD space: o.grip (where the fist / pinch / fingertip base goes),
// o.dir (where the hand points), o.palm (where the palm faces), o.pole (where the elbow should stick
// out: always down and/or outward), o.raise (the move lifts the arm above the shoulder line),
// o.shape (the hand's shape: open, fist, point, pinch, hold, horns, gun, phone), o.k (spring
// stiffness multiplier: impacts are fast). Positions are built in the body's frames via A.at()/A.dv():
// 'seat' (the chair, still), 'body' (moves with bounce and half-standing), 'chest', 'head'. A body frame
// is +x his left, +y up, +z forward. s = the arm's side (+1 left, -1 right).

import * as THREE from 'three';
import { lipsOf } from './lips.js';
import { TABLE_Y, TABLE_R } from './rig.js';

const PI = Math.PI;
const tri = (t) => 1 - Math.abs(((t % 2) + 2) % 2 - 1); // 0..1..0 triangle
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const env = (t, a, b) => ease(t / a) * (b ? 1 - ease((t - b) / 0.25) : 1);

// table height a resting hand sits at (half a mitten thick)
const th = (A) => TABLE_Y + Math.max(0.026, A.B.armR1 + 0.007);

const _clapV = new THREE.Vector3(), _cb = new THREE.Vector3();
const _pt = new THREE.Vector3(), _pa = new THREE.Vector3(); // (point: the finger's turn toward the target)
export const MOVES = {
  // ---------------------------------------------------------------- at rest
  rest(A, s, t, P, o) { // hand flat on the table, a little in from the edge
    const e = A.edge, tap = P.tap ? 0.006 * Math.max(0, Math.sin(t * 9)) : 0;
    A.at('seat', s * 0.12, th(A) + tap, e + 0.15, o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.32, -0.05, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
    o.shape = 'open';
  },
  drum(A, s, t, P, o) { // fingers drumming on the table (stalling: get on with it)
    const e = A.edge, b = (Math.floor(t * 11) % 4) / 3;
    A.at('seat', s * 0.15, th(A) + 0.012 * Math.abs(Math.sin(t * 34)) * (0.5 + b * 0.5), e + 0.16, o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.25, -0.12, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
    o.shape = 'open'; o.k = 2.2;
  },
  grip(A, s, t, P, o) { // holding the table edge (bracing, laughing hard)
    const e = A.edge;
    A.at('seat', s * 0.2, th(A) + 0.004, e + 0.075, o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.2, -0.45, 1, o.dir); A.dv('seat', 0, -1, 0.2, o.palm); A.dv('seat', s * 0.9, -0.3, -0.3, o.pole);
    o.shape = 'fist';
  },
  chairback(A, s, t, P, o) { // arm hung over the chair back: cocky, ahead
    // the elbow hooked over the back's corner, level with the shoulder and a little behind it, the forearm hanging down OUTSIDE the chair: from the front it reads as
    // an arm with a hand on it (it hung behind the chair, and he saw a stump)
    const S = A.k.sh[s > 0 ? 0 : 1], B = A.B; const x = B.upper * 0.62 + (B.chairW - 1) * 0.1, y = -B.fore * 1.06; A.dv('seat', s * x, y, -0.1, _cb); o.grip.copy(S).addScaledVector(_cb, Math.hypot(x, y, 0.1));
    A.dv('seat', s * 0.12, -1, 0.12, o.dir); o.dir.normalize(); o.grip.addScaledVector(o.dir, B.grip); A.dv('seat', -s, 0, 0.25, o.palm); A.dv('seat', s * 0.9, 0.35, -0.45, o.pole);
    o.shape = 'open'; o.raise = true; o.lean = -0.1; o.twist = s * 0.12;
  },
  knee(A, s, t, P, o) { // the hand in his lap, off the table: on the thigh beside his belly (the room round: a stool has no back to hang an arm over), on the armchair's arm
    // (round 3: it was aimed at a spot between a belly and the rim where there is no room, and hung over the table's edge for good)
    const B = A.B, arm = A.sk && A.sk.id === 'armchair', X = arm ? 0.26 : Math.max(0.2, B.bellyR.x * 1.12 + 0.065, B.pecs > 0.8 ? B.shW * 1.1 : 0); let u = ease((t - 0.25) / 0.45);
    { const g = A.arms[s > 0 ? 0 : 1].g, m = A.seatInv.elements, x = s * (g[0].x * m[0] + g[1].x * m[4] + g[2].x * m[8] + m[12]), y = g[1].x; if (y > TABLE_Y - 0.02) u = Math.min(u, ease((x - X + 0.09) / 0.07), ease((Math.hypot(g[0].x, g[2].x) - TABLE_R) / 0.07)); }   // (not down before it is out beside his belly: a big one's forearm went through it)
    A.at('seat', s * (X + (arm ? 0 : 0.07 * (1 - u))), arm ? 0.69 : 0.57, arm ? 0.08 : 0.07, o.grip); o.grip.y = o.grip.y * u + Math.max(o.grip.y, TABLE_Y + 0.17) * (1 - u);   // (back over the rim first, and over a glass that stands there, then down)
    { const r = Math.hypot(o.grip.x, o.grip.z), m = TABLE_R + 0.1; if (r < m) { o.grip.x *= m / r; o.grip.z *= m / r; } }
    A.dv('seat', -s * 0.1, -0.3, 1, o.dir); A.dv('seat', -s * 0.35, -1, 0, o.palm); A.dv('seat', s * 0.9, -0.2, -0.5, o.pole);
    o.shape = 'open'; o.touch = true;
  },
  // ---------------------------------------------------------------- the fan (left hand)
  hold(A, s, t, P, o) { A.fanHold(s, P, o); },
  fanTwo(A, s, t, P, o) { A.fanOther(s, P, o, t); }, // the free hand at the fan (sorting, or helping hold a big hand)
  // ---------------------------------------------------------------- pointing and taunting
  point(A, s, t, P, o) { // the arm straight at a world point P.at, index out (P.full: half standing, whole arm)
    const S = A.k.sh[s > 0 ? 0 : 1];
    o.dir.copy(P.at).sub(S); o.dir.y = Math.min(o.dir.y, o.dir.length() * 0.55); o.dir.normalize();
    // pointing across the body: the arm swings out in front instead of along the chest
    { const inw = A.dvx(-s), across = Math.max(0, o.dir.dot(inw)); if (across > 0) { o.dir.addScaledVector(A.dvx(0, 0, 1), across * 0.6).normalize(); /* 0.9 until the hands round: a left neighbour was pointed 22-45 degrees wide of; 0.6 still clears the chest (rig-check) */ } }
    // a little shake (jabs) on the beat
    const jab = (P.jab || 0) * 0.04 * Math.max(0, Math.sin(t * 13));
    o.dir.y = Math.max(o.dir.y, -0.12); o.dir.normalize();
    o.grip.copy(S).addScaledVector(o.dir, Math.min(A.B.reach * (P.full ? 0.95 : P.lazy ? 0.62 : 0.74), S.distanceTo(P.at) - 0.15) + jab);
    A.floor(o.grip);
    // the finger itself turns from that line toward who it is for (up to 28 degrees: the wrist's own bend, never past its limit), so a
    // point across the body still aims at him, not into the air in front (the hands round, 18 Dec: measured 30-45 degrees off at a left neighbour)
    { const t = _pt.copy(P.at).sub(o.grip); if (t.lengthSq() > 1e-6) { t.normalize(); const c = Math.max(-1, Math.min(1, t.dot(o.dir))), ang = Math.acos(c); if (ang > 1e-3) { const k = Math.min(1, (28 * Math.PI / 180) / ang); _pa.crossVectors(o.dir, t).normalize(); o.dir.applyAxisAngle(_pa, ang * k).normalize(); } } }
    A.dv('seat', 0, -1, 0, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir));
    A.dv('seat', s * 0.6, -0.8, -0.1, o.pole);
    o.raise = o.dir.y > 0.12; o.shape = 'point';
  },
  gun(A, s, t, P, o) { // finger gun at someone, with a recoil every so often
    MOVES.point(A, s, t, { ...P, full: false }, o);
    const rc = Math.max(0, Math.sin(t * 7)) ** 8;
    o.grip.y += 0.03 * rc; o.dir.y += 0.35 * rc; o.dir.normalize(); o.shape = 'gun'; o.k = 1.6;
  },
  fist(A, s, t, P, o) { // a fist shaken at someone (at head height, never down at the table)
    MOVES.point(A, s, t, P, o);
    if (o.dir.y < 0.1) { o.dir.y = 0.1; o.dir.normalize(); const S = A.k.sh[s > 0 ? 0 : 1]; o.grip.copy(S).addScaledVector(o.dir, A.B.reach * 0.8); }
    o.grip.addScaledVector(o.dir, -0.12 + 0.03 * Math.sin(t * 22)); o.shape = 'fist'; o.k = 1.8;
  },
  count(A, s, t, P, o) { // counting someone's cards with a finger (a dip on every count)
    MOVES.point(A, s, t, P, o);
    const ph = ((P.beat ?? t * 2.2) % 1);
    o.grip.y += -0.035 * Math.exp(-ph * 7) + 0.01; o.grip.addScaledVector(o.dir, -0.1); o.k = 1.7;
  },
  tap(A, s, t, P, o) { // index tapping the table: "come on"
    const e = A.edge;
    A.at('seat', s * 0.12, th(A) + 0.02 + 0.05 * Math.max(0, Math.sin(t * 9)), e + 0.2, o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.2, -0.75, 1, o.dir); A.dv('seat', 0, -1, 0.3, o.palm); A.dv('seat', s * 0.85, -0.3, -0.3, o.pole);
    o.shape = 'point'; o.k = 2;
  },
  // ---------------------------------------------------------------- hitting the table
  slap(A, s, t, P, o) { // one slap (or a run of them: P.n), flat hand
    const e = A.edge, per = P.per || 0.42, ph = (t % per) / per, n = P.n || 1;
    const up = t > per * n ? 0.02 : ph < 0.55 ? ease(ph / 0.55) : 1 - ease((ph - 0.55) / 0.1);
    A.at('seat', s * (0.17 + 0.02 * Math.sin(t * 3)), th(A) + 0.17 * up, e + 0.2, o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.3, -0.25 + 0.2 * up, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.9, -0.3, -0.3, o.pole);
    o.shape = 'open'; o.k = 3.2;
  },
  pound(A, s, t, P, o) { // fist pounding the table, laughing
    const e = A.edge, f = P.f || 3.2, ph = (t * f) % 1;
    const up = ph < 0.6 ? ease(ph / 0.6) : 1 - ease((ph - 0.6) / 0.12);
    A.at('seat', s * 0.2, th(A) + 0.005 + 0.15 * up, e + 0.15, o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.2, -0.3 + 0.4 * up, 1, o.dir); A.dv('seat', -s, 0, 0, o.palm); A.dv('seat', s * 0.9, -0.3, -0.3, o.pole);
    o.shape = 'fist'; o.k = 3.4;
  },
  // ---------------------------------------------------------------- the head and face
  face(A, s, t, P, o) { // palm over the face, slowly shaking (or rubbing)
    const B = A.B, h = B.headR3;
    A.at('head', -s * 0.01 + 0.012 * Math.sin(t * 3), B.headC.y - h.y * 0.2, B.headC.z + h.z + 0.035, o.grip);
    A.dv('head', -s * 0.15, 1, 0.1, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.35, -1, 0.3, o.pole);
    o.shape = 'open'; o.lean = 0.15;   // (the palm a little lower, 22 Dec: a long arm's elbow stays under the shoulder line)
  },
  forehead(A, s, t, P, o) { // heel of the hand against the forehead (oh no)
    const B = A.B, h = B.headR3;
    A.at('head', -s * 0.02, B.headC.y + h.y * 0.55, B.headC.z + h.z * 0.86 + 0.036 + 0.06 * (1 - ease(t / 0.4)), o.grip);
    A.dv('head', -s * 0.5, 0.85, -0.15, o.dir); A.dv('head', 0, -0.35, -1, o.palm); A.dv('seat', s * 0.8, -0.55, 0.1, o.pole);
    o.raise = true; o.shape = 'open';
  },
  headhand(A, s, t, P, o) { // hand on top of the head (disbelief, Sef)
    const B = A.B, h = B.headR3;
    A.at('head', s * h.x * 0.25, B.headC.y + h.y * 1.0 + 0.022, B.headC.z + 0.01, o.grip);
    A.dv('head', -s, 0.25, 0.25, o.dir); A.dv('head', 0, -1, 0, o.palm); A.dv('seat', s, 0.2, 0.1, o.pole);
    o.raise = true; o.shape = 'open';
  },
  wipe(A, s, t, P, o) { // knuckles wiping a laughing eye
    const B = A.B, h = B.headR3, rub = 0.015 * Math.sin(t * 14);
    A.at('head', s * h.x * 0.42 + rub, B.headC.y - h.y * 0.05, B.headC.z + h.z * 0.9 + 0.04, o.grip);
    A.dv('head', -s * 0.35, 1, 0, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.6, -0.8, 0, o.pole);
    o.shape = 'fist';
  },
  cover(A, s, t, P, o) { // hand over the mouth, giggling
    const B = A.B, h = B.headR3;
    { const L = lipsOf(B); A.at('head', s * 0.03, L.y - 0.02, L.z + 0.035, o.grip); }
    A.dv('head', -s * 0.85, 0.5, 0, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.5, -0.85, 0.1, o.pole);
    o.shape = 'open'; o.k = 1.8; // (the hand keeps up with the head: a laugh that folds forward ran the face into a lagging hand)
  },
  kiss(A, s, t, P, o) { // chef's kiss: fingertips at the lips, then flung open
    const B = A.B, h = B.headR3, out = ease((t - 0.45) / 0.22);
    { const L = lipsOf(B); A.at('head', -s * 0.01 + s * 0.12 * out, L.y - 0.05 + 0.16 * out, L.z + 0.045 + 0.18 * out, o.grip); }
    A.dv('head', -s * 0.4 + s * 0.6 * out, 0.85, 0.2 + 0.6 * out, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.6, -0.8, 0, o.pole);
    o.shape = out > 0.4 ? 'open' : 'pinch'; o.k = 1.6; o.raise = out > 0.2;
  },
  phone(A, s, t, P, o) { // filming on her phone: held up in front, out from her shoulder, screen toward her
    const S = A.k.sh[s > 0 ? 0 : 1], r = A.B.reach;
    o.grip.copy(S).addScaledVector(A.dvx(0, 0, 1), r * (0.62 - (P && P.lift ? P.lift * 0.5 : 0))).addScaledVector(A.dvx(0, 1, 0), r * (0.12 + (P && P.lift || 0))).addScaledVector(A.dvx(-s, 0, 0), r * 0.08);   // (the phone round: P.lift, held higher, nearer his face: fun-acts.js PhoneUp)
    A.dv('chest', 0, 1, 0.1, o.dir); A.dv('chest', 0, 0, -1, o.palm); A.dv('chest', s * 0.8, -0.6, 0, o.pole);
    // (the grips round) a real phone in his hand (P.grip: things.js holds the phone thing in the grip): the grip's pose, the fingers across to his
    // other side so the phone stands upright; else (an idle look at her own phone) the hand with its own baked-in phone
    if (P && P.grip) { A.dv('chest', -s, 0.35, 0.15, o.dir); o.shape = 'g:' + P.grip; } else o.shape = 'phone';
    o.raise = false;
  },
  // ---------------------------------------------------------------- big body
  up(A, s, t, P, o) { // arm up in the air (fist or open), shaking with the laugh
    const S = A.k.sh[s > 0 ? 0 : 1], w = 0.03 * Math.sin(t * (P.f || 11) + s);
    A.dv('chest', s * 0.45, 1, 0.22, o.dir);
    o.grip.copy(S).addScaledVector(o.dir, A.B.reach * 0.9); o.grip.y += w;
    A.dv('chest', 0, 0, 1, o.palm); A.dv('chest', s, -0.15, 0.1, o.pole);
    o.raise = true; o.shape = P.shape || 'fist';
  },
  horns(A, s, t, P, o) { // devil horns, pumped
    MOVES.up(A, s, t, { ...P, f: 0 }, o);
    o.grip.y += 0.05 * Math.max(0, Math.sin(t * 9)); o.shape = 'horns'; o.k = 1.7;
  },
  shrug(A, s, t, P, o) { // palms up, elbows in at the sides
    A.at('chest', s * (0.3 + A.B.belly * 0.4), 0.1, A.B.chestD + 0.2 + A.B.belly * 0.5, o.grip);
    A.dv('chest', s * 0.7, 0.05, 0.7, o.dir); A.dv('chest', 0, 1, 0, o.palm); A.dv('chest', s * 0.5, -0.9, -0.3, o.pole);
    o.shape = 'open';
  },
  throw(A, s, t, P, o) { // hand thrown out in exasperation
    A.at('chest', s * 0.46, 0.22, A.B.chestD + 0.22 + A.B.belly * 0.3, o.grip);
    A.dv('chest', s * 0.8, 0.2, 0.6, o.dir); A.dv('chest', s * 0.4, 1, 0.2, o.palm); A.dv('chest', s * 0.5, -0.85, -0.2, o.pole);
    o.shape = 'open'; o.k = 1.5;
  },
  hug(A, s, t, P, o) { // hugging the air
    const c = 0.5 + 0.5 * Math.sin(t * 5);
    A.at('chest', s * (0.12 + 0.26 * c), 0.22, A.B.chestD + 0.3 + A.B.belly * 0.4 - 0.06 * c, o.grip);
    A.dv('chest', -s * (0.9 - 0.5 * c), 0.05, 0.4, o.dir); A.dv('chest', -s, 0, -0.3, o.palm); A.dv('chest', s, -0.4, -0.1, o.pole);
    o.shape = 'open';
  },
  watch(A, s, t, P, o) { // checking a wrist watch (stalling)
    A.at('chest', -s * 0.03, 0.2, A.B.chestD + 0.26 + A.B.belly * 0.4, o.grip);
    A.dv('chest', -s * 0.92, 0.05, 0.3, o.dir); A.dv('chest', 0, -0.3, 1, o.palm); A.dv('chest', s, -0.4, 0, o.pole);
    o.shape = 'fist';
  },
  clap(A, s, t, P, o) { // the free hand claps against the fan hand (slow clap: P.f small)
    const f = P.f || 1.3, ph = (t * f) % 1, gap = ph < 0.7 ? ease(ph / 0.7) : 1 - ease((ph - 0.7) / 0.18);
    const L = A.arms[0].out;
    o.grip.copy(L.G).addScaledVector(L.Y, 0.035 + 0.16 * gap); // to the back of the fist holding the fan
    o.grip.addScaledVector(L.X, -0.02);
    // out in front of the belly, so the clapping arm never cuts through a round body (Mica, Baja, Kum)
    o.grip.add(A.dv('seat', 0, 0.02, 0.07 + 0.12 * (A.B.belly || 0), _clapV));
    // the hands meet in front of him: the clapping hand stays within easy reach (the body never lunges for it)
    { const S = A.k.sh[s > 0 ? 0 : 1], lim = A.B.reach * 0.74 + A.B.grip, d = S.distanceTo(o.grip); if (d > lim) o.grip.lerp(S, 1 - lim / d); }
    A.floor(o.grip);
    o.dir.copy(L.Z).multiplyScalar(0.6).addScaledVector(L.X, -0.5); o.dir.normalize();
    o.palm.copy(L.Y).negate(); A.dv('seat', s * 0.9, -0.2, 0.15, o.pole);
    o.shape = 'open'; o.k = 2.6;
  },
  dismiss(A, s, t, P, o) { // a dismissive wave
    const w = Math.sin(t * 9);
    A.at('chest', s * (0.2 + 0.08 * w), 0.27, A.B.chestD + 0.26 + A.B.belly * 0.4, o.grip);
    A.dv('chest', s * 0.5 * w, 1, 0.5, o.dir); A.dv('chest', 0, 0, 1, o.palm); A.dv('chest', s, -0.6, 0, o.pole);
    o.shape = 'open'; o.k = 1.5;
  },
  // ---------------------------------------------------------------- cards (the free hand): a path set by the actor
  task(A, s, t, P, o) { A.taskTarget(s, P, o, t); },
  // another human's hand, as his screen sends it (view.setHand): over the table, the deck or his own fan,
  // the hand hovers a little above that point, palm down, in the shape he has (open / pinch)
  handAt(A, s, t, P, o) {
    o.grip.copy(P.at); o.grip.y = Math.min(TABLE_Y + 0.22, Math.max(o.grip.y, TABLE_Y + 0.07)); // over the table: never up by the face
    { const S = A.k.sh[s > 0 ? 0 : 1], dx = o.grip.x - S.x, dz = o.grip.z - S.z, d = Math.hypot(dx, dz), m = 1.15; if (d > m) { o.grip.x = S.x + dx * m / d; o.grip.z = S.z + dz * m / d; } } // within his reach, leaning in for what is further (the pile, the deck: his own hand reaches them on his screen; the body leans as for a play)
    A.keepOff(o.grip);
    o.dir.copy(P.at).sub(A.k.sh[s > 0 ? 0 : 1]); o.dir.y = Math.min(o.dir.y, -0.3 * o.dir.length()); o.dir.normalize();
    A.dv('seat', 0, -1, 0.2, o.palm); A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
    o.shape = P.shape === 'pinch' ? 'pinch' : P.far ? 'point' : 'open'; o.k = P.k ? 1.4 + (P.k - 1.4) * Math.min(1, t / 0.22) ** 2 : 1.4; if (P.lift) o.grip.y += P.lift; // (out of his reach even leaning: the finger shows what he is over, as his own hand does on his screen)
  },
};

// another human's hand held free (over the crowd, in the air, waving to the music): the hand where his own is, from the shoulder,
// never through his body (the actor's avoid), its palm down and forward; quick springs, so a wave keeps its speed (the hands round)
MOVES.handFree = function handFree(A, s, t, P, o) {
  const S = A.k.sh[s > 0 ? 0 : 1];
  if (P.at) o.grip.copy(P.at); else A.at('seat', s * 0.2, 0.75, 0.3, o.grip); // (no hand yet: up in front of him)
  { const dx = o.grip.x - S.x, dy = o.grip.y - S.y, dz = o.grip.z - S.z, d = Math.hypot(dx, dy, dz), m = A.B.reach * 0.97 + A.B.grip; if (d > m) o.grip.set(S.x + dx * m / d, S.y + dy * m / d, S.z + dz * m / d); }
  A.keepOff(o.grip); A.floor(o.grip);
  o.dir.copy(o.grip).sub(S); if (o.dir.lengthSq() < 1e-6) o.dir.set(0, 0, 1); o.dir.normalize();
  A.dv('seat', 0, -0.6, 0.6, o.palm); o.palm.addScaledVector(o.dir, -o.palm.dot(o.dir)); if (o.palm.lengthSq() < 1e-6) A.dv('seat', 0, -1, 0, o.palm); o.palm.normalize();
  A.dv('seat', s * 0.85, -0.35, -0.4, o.pole);
  o.shape = P.shape === 'pinch' ? 'pinch' : P.shape === 'point' ? 'point' : 'open'; o.k = 1.4 + 6.6 * Math.min(1, t / 0.22) ** 2; o.raise = o.grip.y > S.y - 0.08; // (quick, to keep a wave's speed; eased in over 0.22 s when it takes the hand back from a prop act or a card: a blend, never a snap)
};
// ---------------------------------------------------------------- sitting (sit.js, the looks round 2): where a hand is while nothing happens
Object.assign(MOVES, {
  // the forearm lying across in front of him on the cloth, the hand flat (people with their elbows in the game)
  forearm(A, s, t, P, o) {
    const e = A.edge, B = A.B;
    A.at('seat', s * (0.05 + B.shW * 0.12), th(A), e + 0.13 + (s > 0 ? 0.035 : 0), o.grip); A.keepClear(o.grip);
    A.dv('seat', -s * 0.9, -0.03, 0.55, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.95, -0.25, -0.2, o.pole);
    o.shape = 'open';
  },
  // the chin on the back of the fingers, the elbow down on the table's edge. P.slip 0..1: the elbow slides off it (drunk) and the head drops after it
  chin(A, s, t, P, o) {
    if (A.spec.temper === 'heavy') return MOVES.forearm(A, s, t, P, o); // (Tiny's arm does not fold past that chest)
    const B = A.B, h = B.headR3, sl = P.slip || 0;
    A.at('head', s * h.x * 0.16, B.headC.y - h.y * 0.98 - 0.029 - 0.12 * sl, B.headC.z + h.z * 0.6 + 0.02 + 0.08 * sl + 0.05 * (1 - ease(t / 0.7)), o.grip);
    A.dv('head', -s * 0.35, 1, 0.12, o.dir); A.dv('head', 0, 0.25, -1, o.palm); A.dv('seat', s * 0.75, -0.65, 0.35, o.pole);
    o.shape = 'fist'; o.k = 1 + 2 * ease((t - 0.45) / 0.5); o.relax = 0.2; o.lean = 0.06; o.touch = true; // (it is meant to end at his face: the head does not push it off, actor.js avoid)
  },
  // the cheek on the fist, the head's weight on it
  cheek(A, s, t, P, o) {
    if (A.spec.temper === 'heavy') return MOVES.forearm(A, s, t, P, o);
    const B = A.B, h = B.headR3, sl = P.slip || 0;
    A.at('head', s * (h.x * 0.74 + 0.047 + 0.08 * (1 - ease(t / 0.7))), B.headC.y - h.y * 0.52 - 0.12 * sl, B.headC.z + h.z * 0.5 + 0.035 + 0.05 * sl, o.grip);
    A.dv('head', s * 0.2, 1, -0.05, o.dir); A.dv('head', -s, 0.1, -0.35, o.palm); A.dv('seat', s * 0.85, -0.6, 0.3, o.pole);
    o.shape = 'fist'; o.k = 1 + 2 * ease((t - 0.45) / 0.5); o.relax = 0.2; o.lean = 0.05; o.touch = true;
  },
  // the fingers over the cards of his own fan (thinking on his turn, sorting them): P.u 0..1 from his left, P.pull 0..1 a card drawn up out of it,
  // P.over 0..1 the hand waits off the fan while he looks up
  fanPick(A, s, t, P, o) {
    const F = A.fan, X = _pt.setFromMatrixColumn(F, 0), n = A.slots.length, u = (P.u ?? 0.5) * Math.max(0, n - 1), i = Math.floor(u), f = u - i;
    const a = A.slots[Math.min(i, n - 1)], b = A.slots[Math.min(i + 1, n - 1)], ang = a ? a.ang + (b.ang - a.ang) * f : 0, ov = P.over || 0, r = 0.2 + 0.018 * (P.pull || 0), hs = A.B.handScale || 1;
    o.grip.setFromMatrixPosition(F).addScaledVector(X, -Math.sin(ang) * r).addScaledVector(_pa.setFromMatrixColumn(F, 1), Math.cos(ang) * r);
    o.dir.setFromMatrixColumn(F, 1).multiplyScalar(-0.35).addScaledVector(X, -0.75).addScaledVector(_pa.setFromMatrixColumn(F, 2), -0.45).normalize(); o.palm.setFromMatrixColumn(F, 2).negate();
    // (round 3: the pads of the pinch on the card's top edge, not the fist: its fingers went 6 cm through the cards)
    { const Y = _pa.copy(o.palm).addScaledVector(o.dir, -o.palm.dot(o.dir)).normalize().negate(); o.grip.addScaledVector(Y, 0.0631 * hs).addScaledVector(o.dir, A.B.grip - 0.0854 * hs).addScaledVector(Y.cross(o.dir), 0.0221 * hs * s); }
    if (ov > 0) { _pa.setFromMatrixPosition(F).addScaledVector(X, 0.13); _pa.y -= 0.02; A.dv('seat', 0, 0, 1, o.dir); _pa.addScaledVector(o.dir, 0.03); o.grip.lerp(_pa, ov); } // (waiting: down beside the fan, off his face)
    o.dir.setFromMatrixColumn(F, 1).multiplyScalar(-0.35).addScaledVector(X, -0.75).addScaledVector(_pa.setFromMatrixColumn(F, 2), -0.45).normalize(); o.palm.setFromMatrixColumn(F, 2).negate(); o.shape = ov > 0.5 ? 'open' : 'pinch';
    { const S = A.k.sh[s > 0 ? 0 : 1], lim = A.B.reach * 0.74 + A.B.grip, d = S.distanceTo(o.grip); if (d > lim) o.grip.lerp(S, 1 - lim / d); }
    A.dv('seat', s * 0.8, -0.6, -0.1, o.pole); o.k = 1.9;
  },
  scratch(A, s, t, P, o) { // the side of the head, over the ear
    const B = A.B, h = B.headR3, r = 0.012 * Math.sin(t * 19);
    A.at('head', s * (h.x * 0.84 + 0.055 + 0.08 * (1 - ease(t / 0.5))), B.headC.y + h.y * 0.42 + r, B.headC.z + h.z * 0.2, o.grip);
    A.dv('head', -s * 0.25, 0.95, -0.2, o.dir); A.dv('head', -s, 0, 0, o.palm); A.dv('seat', s * 0.9, -0.35, 0.1, o.pole);
    o.raise = true; o.shape = 'open'; o.k = 2; o.touch = true;
  },
  nose(A, s, t, P, o) { // a knuckle rubbed under the nose (the knuckles are above the grip: aimed at the nose itself the new fist sat on his eye)
    const B = A.B, h = B.headR3, yw = P.yawn ? 1 : 0, r = (1 - yw) * 0.012 * Math.sin(t * 15); // (P.yawn: in front of the mouth, still)
    A.at('head', s * (0.012 + 0.03 * yw) + r, B.headC.y - h.y * (0.66 + 0.04 * yw), B.headC.z + h.z * (1 - 0.1 * yw) + 0.056 + 0.025 * yw + 0.07 * (1 - ease(t / 0.5)), o.grip);
    A.dv('head', -s * 0.75, 0.65, 0, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.6, -0.8, 0.05, o.pole);
    o.raise = true; o.shape = 'fist'; o.k = 2; o.touch = true;
  },
  stache(A, s, t, P, o) { // finger and thumb along the moustache, twirled at its end
    const B = A.B, h = B.headR3, u = 0.5 - 0.5 * Math.cos(t * 3.2);
    A.at('head', s * (0.008 + h.x * 0.5 * u), B.headC.y - h.y * (0.86 - 0.1 * u) + 0.006 * Math.sin(t * 14) * u, B.headC.z + h.z * (1 - 0.1 * u * u) + 0.052 + 0.07 * (1 - ease(t / 0.5)), o.grip);
    A.dv('head', -s * 0.6, 0.75, -0.1, o.dir); A.dv('head', 0, 0, -1, o.palm); A.dv('seat', s * 0.7, -0.7, 0.05, o.pole);
    o.raise = true; o.shape = 'pinch'; o.k = 2; o.touch = true;
  },
  specs(A, s, t, P, o) { // one finger pushes the glasses up his nose
    const B = A.B, h = B.headR3, up = ease((t - 0.5) / 0.25), L = 0.095 * (B.handScale || 1);
    A.dv('head', -s * 0.5, 0.8, -0.3, o.dir);
    A.at('head', 0, B.headC.y + h.y * (-0.04 + 0.07 * up), B.headC.z + h.z + 0.045 + 0.08 * (1 - ease(t / 0.45)), o.grip); o.grip.addScaledVector(o.dir, -L);
    A.dv('head', -s * 0.2, -0.3, -1, o.palm); A.dv('seat', s * 0.7, -0.7, 0.05, o.pole);
    o.raise = true; o.shape = 'point'; o.k = 2; o.touch = true;
  },
  collar(A, s, t, P, o) { // a finger round the collar
    const B = A.B;
    A.at('chest', -s * 0.02 + s * 0.05 * Math.sin(t * 4), B.chestC.y + B.chestR.y * 0.72, B.chestC.z + B.chestR.z + 0.045, o.grip);
    A.dv('chest', -s * 0.7, 0.6, -0.1, o.dir); A.dv('chest', 0, 0, -1, o.palm); A.dv('seat', s * 0.8, -0.6, 0, o.pole);
    o.shape = 'pinch';
  },
  // (passed out) the cards still in his fist, face down on the cloth wherever that arm fell, always on the table
  fanDrop(A, s, t, P, o) {
    const e = A.edge, up = 0.03 + Math.min(40, A.count || 0) * 0.0018 + Math.max(0.026, A.B.armR1 + 0.007);
    A.at('seat', s * 0.3, TABLE_Y + up, e + 0.24, o.grip); { const r = Math.hypot(o.grip.x, o.grip.z), m = TABLE_R - 0.12; if (r > m) { o.grip.x *= m / r; o.grip.z *= m / r; } } A.keepClear(o.grip, 0.1);
    A.dv('seat', s * 0.3, 0.02, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.9, -0.3, -0.35, o.pole);
    o.shape = 'hold'; o.k = 0.6;
  },
  // face down on the table: the arm lies where it fell, out over the cloth (passed out)
  sprawl(A, s, t, P, o) {
    const e = A.edge;
    A.at('seat', s * (0.27 + 0.06 * (P.wide ?? 1)), th(A), e + 0.24, o.grip); { const r = Math.hypot(o.grip.x, o.grip.z), m = TABLE_R - 0.07; if (r > m) { o.grip.x *= m / r; o.grip.z *= m / r; } } A.keepClear(o.grip);
    A.dv('seat', s * 0.15, -0.04, 1, o.dir); A.dv('seat', 0, -1, 0, o.palm); A.dv('seat', s * 0.95, -0.25, -0.3, o.pole);
    o.shape = 'open'; o.k = 0.5;
  },
});
import { PILE_MOVES } from './pilemoves.js';
Object.assign(MOVES, PILE_MOVES); // handling the pile: tidy, peek (the pile round)
export const MOVE_NAMES = Object.keys(MOVES);
export { ease, env, tri };

// THE GRIPS (the grips round, 21 Dec; his 01:00 "you are fucking dogshit at doing this position stuff where you grab objects corretcly. just pay
// attention to that one ok?"). How a hand holds each thing, measured against the thing's own outline (src/things/kinds.js `shape`), never placed by
// eye. Pure (Node runs it: test/grips-check.mjs, test/grip-fit.mjs).
//
// A grip is two things that belong together:
//   pose  the hand's 18 joint numbers (youarm.js), registered in POSES as 'g:<name>' so every hand (his LiveHand, the others' baked hands) can take it;
//   q, t, s  where the thing sits in the hand: a point p of the thing's own frame is at q(s p) + t in the hand's frame (wrist at the origin, Z to the
//         knuckles, Y the back of the hand, X the thumb's side; a right hand at scale 1). s is how big the thing is drawn against a hand of scale 1.
// A hand of scale k (the others' hands) holds the thing at k s, the same picture made bigger.
//
// The numbers come from fit() (test/grip-fit.mjs runs it and writes src/view/grip-fit.js): the thing is laid against the palm (or between the
// pads, for a pinch), then each finger and the thumb close on it, joint by joint, until they touch it. What a grip must measure (the check):
// no part of the hand inside the thing (2 mm), the thumb and at least two fingers on its surface (5 mm), the thing between the thumb and the fingers.
import * as THREE from 'three';
import { handBase, handBones, POSES } from './youarm.js';
import { KINDS, HELD } from '../things/kinds.js';
import { GRIP_FIT } from './grip-fit.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
export const shapeOf = (name) => (KINDS[name] || HELD[name]).shape;
export const pointOf = (name, p) => (KINDS[name] || HELD[name]).points[p];

// ------------------------------------------------------------------------------------------------ the outline: signed distance (m, < 0 inside)
// a lathe: the profile is a polyline of [radius, height]; closed along the axis at both ends
function latheSDF(prof) {
  const P = prof.slice(); if (P[0][0] > 0) P.unshift([0, P[0][1]]); if (P[P.length - 1][0] > 0) P.push([0, P[P.length - 1][1]]);
  return (x, y, z) => {
    const r = Math.hypot(x, z);
    let best = Infinity, inside = false;
    for (let i = 0; i < P.length - 1; i++) {
      const [r0, y0] = P[i], [r1, y1] = P[i + 1], dr = r1 - r0, dy = y1 - y0, L2 = dr * dr + dy * dy;
      const u = L2 > 0 ? Math.max(0, Math.min(1, ((r - r0) * dr + (y - y0) * dy) / L2)) : 0;
      const d = Math.hypot(r - (r0 + u * dr), y - (y0 + u * dy)); if (d < best) best = d;
      if ((y0 > y) !== (y1 > y)) { const rc = r0 + (y - y0) / (y1 - y0) * dr; if (r < rc) inside = !inside; }
    }
    // (the axis closes it: a point at r = 0 between the ends is inside when the profile is around it, counted above by the crossings)
    return inside ? -best : best;
  };
}
function boxSDF(c, h) {
  return (x, y, z) => {
    const qx = Math.abs(x - c[0]) - h[0], qy = Math.abs(y - c[1]) - h[1], qz = Math.abs(z - c[2]) - h[2];
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
    return Math.hypot(ox, oy, oz) + Math.min(Math.max(qx, qy, qz), 0);
  };
}
const SDFS = {};
// what a hand must keep off (the phone's screen: the fingers stop at its rim), as a box in the thing's frame, or null
const KEEPS = {};
export function keepOf(name) { if (name in KEEPS) return KEEPS[name]; const K = (KINDS[name] || HELD[name]).keep; return (KEEPS[name] = K ? boxSDF(K.box[0], K.box[1]) : null); }
export function sdfOf(name) { if (SDFS[name]) return SDFS[name]; const S = shapeOf(name); return (SDFS[name] = S.lathe ? latheSDF(S.lathe) : boxSDF(S.box[0], S.box[1])); }
// the thing's middle near a point (for "between"): a lathe's axis at that height, a box's centre
export function coreOf(name, p, out) { const S = shapeOf(name); if (S.lathe) return out.set(0, p.y, 0); return out.set(S.box[0][0], S.box[0][1], S.box[0][2]); }

// ------------------------------------------------------------------------------------------------ the hand's surface, per bone
const PARTS = {};
// the hand's vertices sorted by bone (0 palm, 1..12 fingers, 13..15 thumb), in each bone's own frame
export function handParts(detail = 1) {
  if (PARTS[detail]) return PARTS[detail];
  const b = handBase(detail), lists = Array.from({ length: 16 }, () => []);
  for (let i = 0; i < b.n; i++) lists[b.bone[i]].push(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]);
  return (PARTS[detail] = lists.map((l) => Float32Array.from(l)));
}
export const DIGITS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15]]; // index, middle, ring, pinky, thumb
// a grip's frame: the thing's point p (its own frame) -> the hand's frame
export function toHand(G, p, out) { return out.set(p[0] ?? p.x, p[1] ?? p.y, p[2] ?? p.z).multiplyScalar(G.s).applyQuaternion(G.q).add(G.t); }
const _qi = new Q(), _v = new V();
// measure bones' vertices against the thing: the deepest a vertex goes in (m, > 0 = inside) and the nearest one's gap (m)
function bonesVs(bones, list, parts, k, G, sdf, acc) {
  _qi.copy(G.q).invert();
  for (const b of list) {
    const e = bones[b].elements, a = parts[b];
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k;
      _v.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      _v.sub(G.t).applyQuaternion(_qi).divideScalar(G.s);
      const d = sdf(_v.x, _v.y, _v.z) * G.s;
      if (-d > acc.pen) acc.pen = -d;
      if (d < acc.gap) { acc.gap = d; acc.at = b; acc.i = i; }
    }
  }
  return acc;
}
export function measureBones(pose, G, name, list, k = 1, detail = 1) {
  const bones = handBones(pose, k), acc = { pen: 0, gap: Infinity, at: -1, i: -1 };
  return bonesVs(bones, list, handParts(detail), k, G, sdfOf(name), acc);
}

// ------------------------------------------------------------------------------------------------ the fit
const TOUCH = 0.0006;   // a joint stops when a vertex would go this far in
const MAXJ = [[-0.3, 1.65], [-0.2, 1.95], [-0.2, 1.35]];
// close one finger (or the thumb, with its own joints) on the thing: all its joints together, then, once a part touches, only the joints past it
function closeDigit(pose, d, G, name, parts, k, sdf, how) {
  const bones = DIGITS[d], J = d < 4 ? [d * 3, d * 3 + 1, d * 3 + 2] : [14, 16, 17];
  const lim = d < 4 ? MAXJ : [[-0.6, 1.7], [-0.3, 1.3], [-0.3, 1.4]];
  const rate = how.rate || (d < 4 ? [1, 1.15, 0.75] : [1, 0.8, 0.7]);
  const test = (p) => { const B = handBones(p, k); const per = bones.map((b) => bonesVs(B, [b], parts, k, G, sdf, { pen: 0, gap: Infinity })); return per; };
  // open it first if it starts inside
  let per = test(pose), n = 0;
  while (per.some((r) => r.pen > TOUCH) && n++ < 160) { for (let j = 0; j < 3; j++) pose[J[j]] = Math.max(lim[j][0], pose[J[j]] - 0.02 * rate[j]); per = test(pose); if (J.every((ji, j) => pose[ji] <= lim[j][0] + 1e-6)) break; }
  let active = [0, 1, 2];
  for (let it = 0; it < 400 && active.length; it++) {
    const p2 = Float32Array.from(pose); let moved = false;
    for (const j of active) { const v = Math.min(lim[j][1], p2[J[j]] + 0.02 * rate[j]); if (v > p2[J[j]] + 1e-7) moved = true; p2[J[j]] = v; }
    if (!moved) break;
    per = test(p2);
    const hit = per.findIndex((r) => r.pen > TOUCH);
    if (hit >= 0) { active = active.filter((j) => j > hit); continue; }
    pose.set(p2);
  }
  per = test(pose);
  return { gap: Math.min(...per.map((r) => Math.max(0, r.gap))), pen: Math.max(...per.map((r) => r.pen)) };
}
// the thing slid along +Y (toward the palm) until it rests on the palm (bones listed): the largest y with nothing deeper than TOUCH
function pressOn(G, name, parts, k, sdf, pose, bones, lo, hi) {
  const B = handBones(pose, k), y0 = G.t.y;
  const pen = (y) => { G.t.y = y; return bonesVs(B, bones, parts, k, G, sdf, { pen: 0, gap: Infinity }).pen; };
  if (pen(lo) > TOUCH) { G.t.y = y0; return false; }
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (pen(m) > TOUCH * 0.5) hi = m; else lo = m; }
  G.t.y = lo; return true;
}
const basisQ = (xh, yh, zh) => new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xh, yh, zh));   // the thing's x, y, z axes as hand directions
const nrm = (x, y, z) => new V(x, y, z).normalize();
// a grip's quality once fitted: the thumb and how many fingers touch, the deepest part, between
export function gripStats(name, G, pose, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(name);
  const per = DIGITS.map((L) => bonesVs(B, L, parts, k, G, sdf, { pen: 0, gap: Infinity }));
  const palm = bonesVs(B, [0], parts, k, G, sdf, { pen: 0, gap: Infinity });
  const pen = Math.max(palm.pen, ...per.map((r) => r.pen));
  const touch = per.map((r) => r.gap <= 0.005);
  const fingers = touch.slice(0, 4).filter(Boolean).length;
  // between: the thumb's nearest point and the touching fingers' nearest points, seen from the thing's middle there, on opposite sides
  // (where each digit touches: the middle of its vertices within 3 mm of the surface, else its nearest one)
  const qi = G.q.clone().invert(), w = new V();
  const pt = (d, r) => { const acc = new V(); let n = 0; for (const b of DIGITS[d]) { const e = B[b].elements, a = parts[b]; for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); const l = w.clone().sub(G.t).applyQuaternion(qi).divideScalar(G.s); if (sdf(l.x, l.y, l.z) * G.s < 0.003) { acc.add(w); n++; } } }
    if (n) return acc.divideScalar(n); const e = B[r.at].elements, a = parts[r.at], x = a[r.i] * k, y = a[r.i + 1] * k, z = a[r.i + 2] * k; return new V(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); };
  const loc = (h) => h.clone().sub(G.t).applyQuaternion(qi).divideScalar(G.s);
  const T = pt(4, per[4]), Fs = per.slice(0, 4).map((r, i) => (touch[i] ? pt(i, r) : null)).filter(Boolean);
  let between = -1;
  if (Fs.length) {
    const F = Fs.reduce((a, b) => a.add(b), new V()).divideScalar(Fs.length);
    const tl = loc(T), fl = loc(F), c = coreOf(name, tl.clone().lerp(fl, 0.5), new V());
    const S = shapeOf(name), a = tl.clone().sub(c), b = fl.clone().sub(c);
    a.y = 0; b.y = 0;   // (round a lathe's axis; across a box's top, its sides)
    between = a.lengthSq() > 1e-12 && b.lengthSq() > 1e-12 ? a.normalize().dot(b.normalize()) : 1;   // (< 0: on opposite sides)
  }
  // what it must keep off (the phone's screen): how far the deepest finger vertex goes into it (m)
  let over = null; const keep = keepOf(name); if (keep) { over = 0; for (let b = 1; b < 16; b++) { const e = B[b].elements, a = parts[b]; for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]).sub(G.t).applyQuaternion(qi).divideScalar(G.s); over = Math.max(over, -keep(w.x, w.y, w.z) * G.s); } } }
  return { pen, palmPen: palm.pen, gaps: per.map((r) => r.gap), thumb: touch[4], fingers, between, over, ok: pen <= 0.002 && touch[4] && fingers >= 2 && between < 0 && (over == null || over <= 0.0015) };
}

// the grips: which thing, how big against the hand, and how it lies in the hand (kind of hold). 'wrap': the fingers round it, its axis along the
// thumb's side (X) leaning toward the knuckles by `tilt`; 'top': the palm on its top, the fingers down its back, the thumb down its front; 'palm': a
// flat thing (the phone) in the palm, its screen out of the palm, the fingers round its far edge, the thumb on its near one; 'pinch': a stick or a
// seed between the thumb's pad and the index and middle pads, its mouth end toward the palm's side.
export const SPECS = {
  bottle: { thing: 'bottle', s: 0.8, hold: 'wrap', at: 'grip' },
  rakija: { thing: 'rakija', s: 0.8, hold: 'wrap', at: 'grip', tilts: [0, 0.15], leans: [0] },   // (the drinks round: the rakija bottle, round its body as the beer; laid in the hand as the beer is, nearly along the thumb: a fit tilted 0.3 left his wrist unable to hold it upright, measured on his screen)
  // (the drinks round's last review: his pour, "holds the bottle from the side, the way the friend's does, with fingers on the far side and thumb
  // near ... his hand stays low at the right") the bottle the other way round in his fist, its mouth by his little finger: his right hand under it,
  // palm up, pours to his left (held the usual way, its mouth by his thumb, a right hand pouring to its left ends on top of it: the second review)
  rakijaPour: { thing: 'rakija', s: 0.8, hold: 'wrap', at: 'grip', tilts: [Math.PI, Math.PI - 0.15], leans: [0] },
  glass: { thing: 'glass', s: 0.8, hold: 'wrap', at: 'grip', tuck: [2, 3], gx: [0.012, 0.022, 0.032] },
  // (the drinks round's last review: "both people hold up their own glass") another's glass raised to clink, held by its foot: the glass stands up
  // out of the fist, so from across the table it shows over the fingers (held round its middle, a cartoon fist hid all of it)
  glassBase: { thing: 'glass', s: 0.8, hold: 'wrap', at: 'base', tuck: [2, 3], gx: [0.012, 0.022, 0.032] },
  radio: { thing: 'radio', s: 0.8, hold: 'top', at: 'top' },
  phone: { thing: 'phone', s: 0.8, hold: 'palm', tap: true },
  phoneBig: { thing: 'phone', s: 1.2, hold: 'palm', tap: true },   // (tap: the phone round's thumb on the glass, fitTap below)
  // (fixes3, his 21 Dec 18:17: the fingers in pic 2 "big and blurry" across his view) his phone up at his face: held by its lower part (its middle 4 cm
  // further toward the thumb's side), the hand at its lower edge and side; the roll that keeps it upright on the arm (PHONE_UP, measured in check.mjs grips)
  phoneUp: { thing: 'phone', s: 0.8, hold: 'palm', tap: true, gx: [0.04], rolls: [0] },
  joint: { thing: 'joint', s: 1.0, hold: 'pinch' },
  cigar: { thing: 'cigar', s: 1.0, hold: 'pinch' },
  seed: { thing: 'seed', s: 1.0, hold: 'pinch' },
  chip: { thing: 'chip', s: 1.0, hold: 'pinch' },   // (the chips round: a chip by its edge, kinds.js HELD.chip)
  bowl: { thing: 'bowl', s: 0.8, hold: 'top' },   // (the chips round: the bowl by its rim, the palm across it)
  // (the table-life round, 21 Dec; his 01:00 "you are fucking dogshit at doing this position stuff where you grab objects corretcly. just pay
  // attention to that one ok?") the three small things, each held the way its use needs, measured the same way:
  //   spinner  'disc': pinched by its caps between the thumb's pad (on top) and the middle finger's pad (under), the index finger free beside a lobe
  //            to flick it (the prompt: "between thumb and middle finger, so the index finger can flick it")
  //   lighter  'wrapz': in the fist, its long axis (+z) up along the thumb's side, the thumb over its top end on the wheel
  //   coin     'rest': lying flat on the curled index finger and the thumbnail tucked under it, the way a coin is tossed
  // (the table-life review, 21 Dec: these three at life size against the hand, s 1: at 0.8 they were specks in a hand of a real hand's size)
  spinner: { thing: 'spinner', s: 1.0, hold: 'disc' },
  lighter: { thing: 'lighter', s: 1.0, hold: 'wrapz', ax: [0, 0, 1], thumbAt: 'wheel' },
  coin: { thing: 'coin', s: 1.0, hold: 'rest' },
};
const TUCK = [1.5, 1.6, 0.7];   // a finger not on the thing, curled into the palm
// the candidate ways to lay the thing in the hand, for one spec: [{ G, pose, press }]
function candidates(sp) {
  const out = [], P = pointOf(sp.thing, sp.at || 'grip');
  const at = (q, x, y, z) => { const G = { q, s: sp.s, t: new V() }; G.t.set(x, y, z).sub(new V(...P).multiplyScalar(sp.s).applyQuaternion(q)); return G; };
  if (sp.hold === 'wrap') {
    for (const tilt of sp.tilts || [0, 0.15, 0.3, 0.45]) for (const lean of sp.leans || [-0.15, 0, 0.15]) for (const gx of sp.gx || [-0.012, 0, 0.012]) for (const gz of [0.03, 0.045, 0.06, 0.075]) {
      const up = nrm(Math.cos(tilt), Math.sin(lean), Math.sin(tilt)), z0 = new V(0, -1, 0).addScaledVector(up, up.y).normalize(), x0 = new V().crossVectors(up, z0);
      out.push({ G: at(basisQ(x0, up, z0), gx, -0.12, gz), press: true, thumbs: 'wrap' });
    }
  } else if (sp.hold === 'wrapz') {
    // (the lighter) its long axis (+z) up along the thumb's side, a broad face (+y or -y) on the palm, its middle `gx` along X: its top end just past
    // the index so the thumb comes over onto the wheel
    for (const tilt of [0, 0.15, 0.3]) for (const lean of [-0.15, 0, 0.15]) for (const sgn of [1, -1]) for (const gx of [-0.02, -0.01, 0, 0.01]) for (const gz of [0.035, 0.05, 0.065]) {
      const zv = nrm(Math.cos(tilt), Math.sin(lean), Math.sin(tilt)), yv = new V(0, -sgn, 0).addScaledVector(zv, sgn * zv.y).normalize(), xv = new V().crossVectors(yv, zv);
      const q = basisQ(xv, yv, zv), G = { q, s: sp.s, t: new V() }; G.t.set(gx, -0.12, gz).sub(new V(...pointOf(sp.thing, 'grip')).multiplyScalar(sp.s).applyQuaternion(q));
      out.push({ G, press: true, thumbs: 'wrapz' });
    }
  } else if (sp.hold === 'top') {
    // its up = the back of the hand's way (the palm on its top), its front toward the wrist
    for (const gx of [-0.02, -0.005, 0.01]) for (const gz of [0.045, 0.055, 0.065, 0.075]) for (const yaw of [-0.3, 0, 0.3]) {
      const fr = nrm(-Math.sin(yaw), 0, -Math.cos(yaw)), up = new V(0, 1, 0), x0 = new V().crossVectors(up, fr);
      const q = basisQ(x0, up, fr), G = { q, s: sp.s, t: new V() }, top = pointOf(sp.thing, 'top');
      G.t.set(gx, -0.3, gz).sub(new V(...top).multiplyScalar(sp.s).applyQuaternion(q));
      out.push({ G, press: true, thumbs: 'top' });
    }
  } else if (sp.hold === 'palm') {
    // the screen (its +y) out of the palm (-Y), its long side (z) along the thumb's side (X, its top that way), its width across the hand (Z)
    for (const gx of sp.gx || [-0.01, 0.005, 0.02]) for (const gz of sp.gz || [0.05, 0.065, 0.08, 0.095, 0.11, 0.125]) for (const roll of sp.rolls || [-0.25, 0, 0.25]) {
      const yv = new V(0, -1, 0), zv = nrm(-Math.cos(roll), 0, -Math.sin(roll)), xv = new V().crossVectors(yv, zv);   // (its top, -z, toward the thumb's side: held up in a right hand, its screen reads upright)
      const q = basisQ(xv, yv, zv), G = { q, s: sp.s, t: new V() }, c = pointOf(sp.thing, 'grip');
      G.t.set(gx, -0.3, gz).sub(new V(...c).multiplyScalar(sp.s).applyQuaternion(q));
      out.push({ G, press: true, thumbs: 'palm' });
    }
  } else {
    // a pinch: the stick's axis (mouth -> lit end) mostly out of the back of the hand, leaning to the thumb's side; its pinch spot near the pads
    for (const ax of [[0.3, 0.9, 0.2], [0.5, 0.8, 0.0], [0.0, 0.9, 0.4], [0.6, 0.6, 0.4], [0.8, 0.3, -0.4]]) for (const py of [-0.045, -0.055, -0.065]) for (const pz of [0.085, 0.1, 0.115]) for (const px of [0.015, 0.03]) {
      const up = nrm(...ax), z0 = new V(0, 0, 1).addScaledVector(up, -up.z).normalize(), x0 = new V().crossVectors(up, z0);
      out.push({ G: at(basisQ(x0, up, z0), px, py, pz), press: false, thumbs: 'pinch' });
    }
  }
  return out;
}
// the thumb's starting swings to try: [swing out, roll] (its toward-the-palm and bends then close on the thing)
const THUMBS = {
  wrap: [[0.2, -1.2], [0.4, -1.6], [0.6, -2.0], [0.3, -2.4], [0.0, -1.8], [0.5, -0.8]],
  top: [-0.3, 0, 0.3, 0.6, 0.9].flatMap((a) => [-0.8, -1.2, -1.6, -2.0, -2.4].map((b) => [a, b])),
  palm: [[0.3, -1.2], [0.6, -1.6], [0.0, -1.6], [0.9, -1.0], [-0.2, -2.0]],
  pinch: [[0.0, -2.7], [0.1, -2.4], [0.2, -2.0], [-0.1, -3.0], [0.3, -1.6]],
  wrapz: [-0.4, -0.1, 0.2, 0.5, 0.8].flatMap((a) => [-0.6, -1.0, -1.4, -1.8, -2.2].map((b) => [a, b])),
};
// how far the fingertips stick out past a flat thing's far edge (its own +x: the edge the fingers go round), summed over the four (m)
function past(name, G, pose, k) {
  const S = shapeOf(name), edge = S.box[0][0] + S.box[1][0], B = handBones(pose, k), qi = G.q.clone().invert(), v = new V(); let sum = 0;
  for (let f = 0; f < 4; f++) { handPointTip(B, f, k, v); v.sub(G.t).applyQuaternion(qi).divideScalar(G.s); sum += Math.max(0, v.x - edge - 0.002); }
  return sum;
}
const FL = [0.02, 0.021, 0.02, 0.017], FR = [0.0136, 0.014, 0.0134, 0.012];
function handPointTip(B, f, k, out) { return out.set(0, 0, (FL[f] + FR[f] * 0.55) * k).applyMatrix4(B[f * 3 + 3]); }
// fit one spec: the best of its candidates (the thumb and the most fingers on it, nothing inside, the thing between them)
export function fit(name, o = {}) {
  const sp = SPECS[name], parts = handParts(1), sdf0 = sdfOf(sp.thing), keep = keepOf(sp.thing), k = 1;   // (his own hand's detail: the others' coarser hand lies inside it)
  if (sp.hold === 'disc' || sp.hold === 'rest' || sp.hold === 'wrapz') return fitNamed(name, o);
  const sdf = keep ? (x, y, z) => Math.min(sdf0(x, y, z), keep(x, y, z)) : sdf0;   // (the fingers close on the thing or on what they must keep off, whichever they meet first)
  let best = null;
  for (const c of candidates(sp)) {
    const pose = Float32Array.from(POSES.flat); pose[12] = sp.hold === 'pinch' ? 0.2 : 0.3;
    pose[13] = 0.9; pose[14] = -0.3; pose[15] = -0.8; pose[16] = 0; pose[17] = 0;   // (the thumb out of the way while the thing comes in)
    if (sp.hold === 'pinch') { for (const f of [2, 3]) { pose[f * 3] = TUCK[0]; pose[f * 3 + 1] = TUCK[1]; pose[f * 3 + 2] = TUCK[2]; } for (const f of [0, 1]) { pose[f * 3] = 0.6; pose[f * 3 + 1] = 0.4; pose[f * 3 + 2] = 0.2; } }
    const G = c.G;
    if (c.press && !pressOn(G, sp.thing, parts, k, sdf, pose, [0], -0.4, 0.05)) continue;
    // the fingers close
    const fing = sp.hold === 'pinch' ? [0, 1] : [0, 1, 2, 3].filter((f) => !(sp.tuck || []).includes(f));
    for (const f of fing) closeDigit(pose, f, G, sp.thing, parts, k, sdf, {});
    for (const f of [0, 1, 2, 3]) if (!fing.includes(f)) { pose[f * 3] = TUCK[0]; pose[f * 3 + 1] = TUCK[1]; pose[f * 3 + 2] = TUCK[2]; const r = measureBones(pose, G, sp.thing, DIGITS[f], k); if (r.pen > TOUCH) closeDigit(pose, f, G, sp.thing, parts, k, sdf, {}); }
    // the thumb: each starting swing, closed; the best kept
    let bestT = null;
    for (const [sw, roll] of THUMBS[c.thumbs]) {
      const p = Float32Array.from(pose); p[13] = sw; p[15] = roll; p[14] = -0.4; p[16] = 0; p[17] = 0;
      closeDigit(p, 4, G, sp.thing, parts, k, sdf, {});
      const st = gripStats(sp.thing, G, p, k, 1);
      if (sp.hold === 'pinch') { const s0 = gripStats(sp.thing, G, p, k, 0); st.between = Math.max(st.between, s0.between); st.thumb = st.thumb && s0.thumb; }   // (a small thing: the others' coarser hand must pinch it too)
      const ta = sp.thumbAt ? thumbOn(sp, G, p, k) : 0; st.thumbAt = ta;
      const score = (st.thumb ? 10 : -st.gaps[4] * 200) + st.fingers * 2 - Math.max(0, st.between + 0.35) * 12 - st.pen * 3000 - (st.thumb ? 0 : 5) - (sp.thumbAt ? Math.max(0, ta - 0.004) * 1500 : 0);   // (the lighter: the thumb on the wheel)
      if (!bestT || score > bestT.score) bestT = { p, st, score };
    }
    const st = bestT.st, pen = st.pen;
    if (sp.thumbAt) st.ok = st.ok && st.thumbAt <= 0.008;
    let score = bestT.score + (st.ok ? 20 : 0) - st.gaps.slice(0, 4).reduce((a, g) => a + Math.min(0.03, Math.max(0, g)), 0) * 40 - pen * 2000;
    if (sp.hold === 'palm') score -= past(sp.thing, G, bestT.p, k) * 600;   // (the fingertips round the far edge to its rim, not sticking out past it: the coordinator's 21 Dec review)
    if (!best || score > best.score) best = { name, score, st, pose: bestT.p, G: { q: G.q.clone(), t: G.t.clone(), s: G.s } };
  }
  if (o.log) o.log(`${name}: ${best.st.ok ? 'ok' : 'NOT OK'} pen ${(best.st.pen * 1000).toFixed(2)} mm, thumb ${best.st.thumb}, fingers ${best.st.fingers}, between ${best.st.between.toFixed(2)}`);
  return best;
}

// ------------------------------------------------------------------------------------------------ the small things' grips (the table-life round)
// where a digit touches the thing: the middle of its vertices within 3 mm of the surface, in the hand's frame (null: none that close)
export function digitContact(name, G, pose, d, k = 1, detail = 1, within = 0.003) {
  const parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(name), qi = G.q.clone().invert(), w = new V(), l = new V(), acc = new V(); let n = 0;
  for (const b of DIGITS[d]) { const e = B[b].elements, a = parts[b]; for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); if (sdf(l.x, l.y, l.z) * G.s < within) { acc.add(w); n++; } } }
  return n ? acc.divideScalar(n) : null;
}
// a digit's nearest point to the thing (hand frame)
export function nearestOf(name, G, pose, d, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(name), qi = G.q.clone().invert(), w = new V(), l = new V(); let best = Infinity, at = null;
  for (const b of DIGITS[d]) { const e = B[b].elements, a = parts[b]; for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); const dd = sdf(l.x, l.y, l.z); if (dd < best) { best = dd; at = w.clone(); } } }
  return at;
}
// how near a digit comes to a cap's face (the disc of radius 10.5 mm at height y of the spinner's own frame), in the hand's metres
function capGap(name, G, pose, d, y, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), qi = G.q.clone().invert(), w = new V(), l = new V(); let best = Infinity;
  for (const b of DIGITS[d]) { const e = B[b].elements, a = parts[b]; for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, yy = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * yy + e[8] * z + e[12], e[1] * x + e[5] * yy + e[9] * z + e[13], e[2] * x + e[6] * yy + e[10] * z + e[14]); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); best = Math.min(best, Math.hypot(Math.max(0, Math.hypot(l.x, l.z) - 0.0105), l.y - y) * G.s); } }
  return best;
}
const toLocal = (G, h) => h.clone().sub(G.t).applyQuaternion(G.q.clone().invert()).divideScalar(G.s);
// (the lighter) how far the thumb's touch is from the named point (thumbAt: the wheel), in the hand's metres; 1 when the thumb touches nothing
function thumbOn(sp, G, pose, k = 1, detail = 1) { const c = digitContact(sp.thing, G, pose, 4, k, detail); if (!c) return 1; return toHand(G, pointOf(sp.thing, sp.thumbAt), new V()).distanceTo(c); }
// what a small thing's grip must measure, beyond gripStats (nothing inside; touches), by its hold:
//   disc   the thumb on the top cap and the middle finger on the bottom one (each within the cap's radius of the axis, on its own face), the index
//          finger free (more than 3 mm from it)
//   rest   the coin on the index finger and the thumb (both within 5 mm), both under it (on its bottom face's side), its middle between them
//   wrapz  the thumb within 8 mm of the wheel (and the usual wrap: the thumb and two fingers on it, between them)
// (the table-life review, 21 Dec: the coordinator's and a fresh reviewer's look at the stills: "the pictures don't show what the checks claim". The
// first judge counted any part of a digit near the thing; now the named points of the hand as drawn must be where the grip says)
// The named points, in each bone's own frame: a fingertip's pad (the palm side near the tip), the thumb's pad and its nail, the index finger's
// middle bone's thumb-side flank (a coin lies on it)
const FLEN = [[0.034, 0.022, 0.02], [0.038, 0.025, 0.021], [0.034, 0.023, 0.02], [0.026, 0.018, 0.017]], FRAD = [0.0136, 0.014, 0.0134, 0.012], TLEN = [0.036, 0.028, 0.025], TRAD = 0.0152;
export const HAND_PTS = {
  pad: (d) => (d === 4 ? [15, [0, -TRAD * 0.85, TLEN[2] * 0.62]] : [d * 3 + 3, [0, -FRAD[d] * 0.85, FLEN[d][2] * 0.62]]),
  nail: () => [15, [0, TRAD * 0.7, TLEN[2] * 0.62]],
  flank: () => [2, [FRAD[0] * 0.9, 0, FLEN[0][1] * 0.5]],
};
const _hp = new V();
export function handPt(B, which, d, k = 1, out = new V()) { const [b, p] = HAND_PTS[which](d); return out.set(p[0] * k, p[1] * k, p[2] * k).applyMatrix4(B[b]); }
// one pass over the hand as drawn against the thing: the deepest any vertex goes in, each digit's and each bone's nearest gap
function scan(name, G, pose, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(name), qi = G.q.clone().invert(), w = new V(), l = new V();
  let pen = 0; const bone = new Array(16).fill(Infinity), digit = [Infinity, Infinity, Infinity, Infinity, Infinity];
  for (let b = 0; b < 16; b++) { const e = B[b].elements, a = parts[b], d = b === 0 ? -1 : b >= 13 ? 4 : Math.floor((b - 1) / 3);
    for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); const sd = sdf(l.x, l.y, l.z) * G.s; if (-sd > pen) pen = -sd; if (sd < bone[b]) bone[b] = sd; if (d >= 0 && sd < digit[d]) digit[d] = sd; } }
  return { pen, bone, digit, B };
}
const loc = (G, h) => h.clone().sub(G.t).applyQuaternion(G.q.clone().invert()).divideScalar(G.s);
// what each small grip must measure, on the hand as drawn (m, the hand's frame):
//   spinner  the thumb's pad on the top cap and the middle finger's pad on the bottom cap (each pad within 3 mm of its cap's middle face, on its
//            own side), the index finger 5 mm or more clear of it, nothing of the hand more than 1 mm inside;
//   lighter  the thumb's pad on the wheel (within 4 mm of it), the middle and ring fingertips on its body (3 mm), the index on it or just
//            over it (6 mm), its top end 2 cm or more out past the index finger (the hood, the wheel, a strip of its body);
//   coin     lying on the index finger's flank and the thumb's nail (each within 2 mm, under it), its middle between them, the thumb tucked up
//            under the index (the two 3 cm apart at most).
export function smallJudge(name, G, pose, k = 1, detail = 1) {
  const sp = SPECS[name], K = KINDS[sp.thing], S = scan(sp.thing, G, pose, k, detail), sdf = sdfOf(sp.thing), out = { pen: S.pen, gaps: S.digit.map((x) => Math.max(0, x)), fingers: S.digit.slice(0, 4).filter((x) => x <= 0.005).length, between: 1 };
  const tipGap = (d) => S.bone[d === 4 ? 15 : d * 3 + 3];
  const padAt = (which, d) => { const p = handPt(S.B, which, d, k), l = loc(G, p); return { p, l, sd: sdf(l.x, l.y, l.z) * G.s }; };
  if (sp.hold === 'disc') {
    const t = padAt('pad', 4), m = padAt('pad', 1), skin = (r) => r * 0.85 * k;
    out.thumbCap = Math.hypot(t.l.x, t.l.z) * G.s <= 0.006 && t.l.y > K.h * 0.5 && Math.abs(t.sd - skin(TRAD)) <= 0.003;
    out.middleCap = Math.hypot(m.l.x, m.l.z) * G.s <= 0.006 && m.l.y < K.h * 0.5 && Math.abs(m.sd - skin(FRAD[1])) <= 0.003;
    out.capT = Math.abs(t.sd - skin(TRAD)); out.capM = Math.abs(m.sd - skin(FRAD[1])); out.indexFree = S.digit[0] >= 0.005; out.between = out.thumbCap && out.middleCap ? -1 : 1;
    out.tips = [tipGap(4), tipGap(1)];
    out.ok = S.pen <= 0.001 && out.thumbCap && out.middleCap && out.indexFree && out.tips.every((g) => g <= 0.003);
  } else if (sp.hold === 'wrapz') {
    const t = handPt(S.B, 'pad', 4, k), wheel = toHand(G, pointOf(sp.thing, 'wheel'), new V());
    out.thumbAt = Math.max(0, t.distanceTo(wheel) - TRAD * 0.85 * k); out.tips = [0, 1, 2, 3].map(tipGap);
    const top = toHand(G, [0, K.h / 2, K.boxAt[2] + K.box[2]], new V()), idx = handPt(S.B, 'flank', 0, k);
    out.topOut = top.x - idx.x;
    out.ok = S.pen <= 0.001 && out.thumbAt <= 0.004 && out.tips[1] <= 0.003 && out.tips[2] <= 0.003 && out.tips[0] <= 0.006 && out.topOut >= 0.02;   // (the little finger curls in under its end: a 73 mm lighter, the top 2 cm out)
  } else if (sp.hold === 'rest') {
    const f = padAt('flank', 0), n = padAt('nail', 4);
    out.flank = S.bone[2]; out.nail = S.bone[15];
    out.under = f.l.y < K.h * 0.5 && n.l.y < K.h * 0.5;
    const a = new V(f.l.x, 0, f.l.z), b = new V(n.l.x, 0, n.l.z); out.between = a.lengthSq() > 1e-10 && b.lengthSq() > 1e-10 ? a.normalize().dot(b.normalize()) : 1;
    out.tuck = handPt(S.B, 'flank', 0, k).distanceTo(handPt(S.B, 'nail', 4, k));
    out.ok = S.pen <= 0.001 && S.bone[2] <= 0.002 && S.bone[15] <= 0.002 && out.under && out.between < -0.2 && out.tuck <= 0.03;
  }
  return out;
}
// every hand vertex of a pose in the hand's frame, with its digit (-1 the palm, 0..3 the fingers, 4 the thumb)
function handVerts(pose, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), P = [], D = [], w = new V();
  for (let b = 0; b < 16; b++) { const e = B[b].elements, a = parts[b], d = b === 0 ? -1 : b >= 13 ? 4 : Math.floor((b - 1) / 3); for (let i = 0; i < a.length; i += 3) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); P.push(w.x, w.y, w.z); D.push(d); } }
  return { P, D };
}
// (the table-life review) the three small grips' fit: one search over the thing's place and turn and the joints of the digits that hold it, by
// coordinate descent from many starts, its cost the named points' misses (smallJudge's rule as squares), what goes inside the thing, and a turn
// the eye can read (the lighter upright along the thumb's side, the coin flat across it, the spinner's face out of the palm)
const THUMB_BASE = new V(0.03, -0.007, 0.026);   // (youarm.js THUMB.k: the thumb's root in the hand's frame)
function fitNamed(name, o = {}) {
  const sp = SPECS[name], K = KINDS[sp.thing], s = sp.s, sdf = sdfOf(sp.thing), pz = handParts(1);
  const base = Float32Array.from(POSES.fist); base[12] = 0.25;
  // the joints each grip moves (pose indices) and their ranges; the rest stay as `base` says
  const J = sp.hold === 'disc' ? [3, 4, 5, 13, 14, 15, 16, 17, 6] : sp.hold === 'wrapz' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17] : [0, 1, 2, 13, 14, 15, 16, 17];
  const JLO = { 0: -0.2, 1: -0.1, 2: -0.1, 3: -0.2, 4: -0.1, 5: -0.1, 6: 0, 7: -0.1, 8: -0.1, 9: -0.1, 10: -0.1, 11: -0.1, 13: -0.6, 14: -0.4, 15: -3.1, 16: -0.3, 17: -0.3 };
  const JHI = { 0: 1.65, 1: 1.95, 2: 1.35, 3: 1.65, 4: 1.95, 5: 1.35, 6: 1.5, 7: 1.95, 8: 1.35, 9: 1.65, 10: 1.95, 11: 1.35, 13: 1.0, 14: 1.4, 15: -0.4, 16: 1.0, 17: 1.4 };
  if (sp.hold === 'disc') { base[0] = 0.1; base[1] = 0.15; base[2] = 0.1; JLO[6] = 0.55; }   // (the index straight and free; the ring and little finger follow pose[6], curled in: straight, the hand read as open and palm up, the review's "on top of an open, palm-up hand")
  if (sp.hold === 'rest') { JLO[0] = 1.0; JLO[1] = 1.0; JLO[2] = 0.4; }   // (the index curled into a hook, a loose fist: never a pointing finger, the review's "a pointing hand")
  const P0 = { disc: [0.02, -0.06, 0.13], wrapz: [0.02, -0.035, 0.07], rest: [0.04, -0.02, 0.08] }[sp.hold];
  const n = 6 + J.length, LO = [-Math.PI, -1.5, 0, P0[0] - 0.06, P0[1] - 0.05, P0[2] - 0.06, ...J.map((j) => JLO[j])], HI = [Math.PI, 1.5, 2 * Math.PI, P0[0] + 0.06, P0[1] + 0.05, P0[2] + 0.06, ...J.map((j) => JHI[j])];
  const qi = new Q(), w = new V(), l = new V();
  const build = (x) => {
    const a = new V(Math.cos(x[1]) * Math.cos(x[0]), Math.sin(x[1]), Math.cos(x[1]) * Math.sin(x[0])), e1 = Math.abs(a.x) > 0.9 ? new V(0, 0, 1) : new V(1, 0, 0);
    const ex = e1.addScaledVector(a, -e1.dot(a)).normalize().applyAxisAngle(a, x[2]), ez = new V().crossVectors(ex, a);
    // (the wrapz: a is the lighter's long axis, its own +z; its +y then is ex)
    const q = sp.hold === 'wrapz' ? basisQ(new V().crossVectors(ex, a), ex, a) : basisQ(ex, a, ez);
    const pose = Float32Array.from(base); J.forEach((j, i) => { pose[j] = x[6 + i]; });
    if (sp.hold === 'disc') { pose[9] = pose[6]; pose[7] = pose[10] = pose[6] * 1.1; pose[8] = pose[11] = pose[6] * 0.6; }
    return { G: { q, s, t: new V(x[3], x[4], x[5]) }, pose, a };
  };
  const cost = (x) => {
    const { G, pose, a } = build(x), B = handBones(pose, 1); qi.copy(G.q).invert();
    let pen = 0; const bone = new Array(16).fill(Infinity);
    for (let b = 0; b < 16; b++) { const e = B[b].elements, A = pz[b]; for (let i = 0; i < A.length; i += 3) { w.set(e[0] * A[i] + e[4] * A[i + 1] + e[8] * A[i + 2] + e[12], e[1] * A[i] + e[5] * A[i + 1] + e[9] * A[i + 2] + e[13], e[2] * A[i] + e[6] * A[i + 1] + e[10] * A[i + 2] + e[14]); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(s); const sd = sdf(l.x, l.y, l.z) * s; if (-sd > pen) pen = -sd; if (sd < bone[b]) bone[b] = sd; } }
    let c = 4e4 * Math.max(0, pen - 0.0004) ** 2;
    const at = (which, d) => { const p = handPt(B, which, d, 1), q = loc(G, p); return { p, q, sd: sdf(q.x, q.y, q.z) * s }; };
    if (sp.hold === 'disc') {
      const t = at('pad', 4), m = at('pad', 1);
      c += (t.sd - TRAD * 0.85) ** 2 + (Math.hypot(t.q.x, t.q.z) * s) ** 2 + 4 * Math.max(0, K.h * 0.8 - t.q.y) ** 2 * s * s + 4 * Math.max(0, bone[15] - 0.0015) ** 2 + 4 * Math.max(0, bone[6] - 0.0015) ** 2;   // (the thumb's and the middle finger's ends touching, as drawn)
      c += (m.sd - FRAD[1] * 0.85) ** 2 + (Math.hypot(m.q.x, m.q.z) * s) ** 2 + 4 * Math.max(0, m.q.y - K.h * 0.2) ** 2 * s * s;
      c += 20 * Math.max(0, 0.007 - bone[3]) ** 2 + 20 * Math.max(0, 0.007 - bone[2]) ** 2;   // (the index well clear)
      c += 0.0004 * (1 - Math.abs(a.y)) ** 2;   // (its face out of the palm, a little: the blades seen)
    } else if (sp.hold === 'wrapz') {
      const t = handPt(B, 'pad', 4, 1), wheel = toHand(G, pointOf(sp.thing, 'wheel'), new V());
      c += (Math.max(0, t.distanceTo(wheel) - TRAD * 0.85)) ** 2 * 4;
      for (const d of [1, 2, 3]) c += Math.max(0, bone[d * 3 + 3] - 0.001) ** 2 * 2;   // (the middle, ring and little fingers round its body; the index rests above them)
      c += Math.max(0, bone[3] - 0.004) ** 2 * 2;
      const top = toHand(G, [0, K.h / 2, K.boxAt[2] + K.box[2]], new V()), idx = handPt(B, 'flank', 0, 1);
      c += 4 * Math.max(0, 0.036 - (top.x - idx.x)) ** 2;   // (its top end well out past the index: the hood, the wheel, a strip of its body and the flame in sight)
      c += 0.0004 * (1 - a.x) ** 2;   // (upright along the thumb's side)
    } else {
      const f = at('flank', 0), nl = at('nail', 4);
      c += Math.max(0, bone[2]) ** 2 * 4 + Math.max(0, bone[15]) ** 2 * 4;
      c += 4 * (Math.max(0, f.q.y - K.h * 0.3) ** 2 + Math.max(0, nl.q.y - K.h * 0.3) ** 2) * s * s;
      const A2 = new V(f.q.x, 0, f.q.z), B2 = new V(nl.q.x, 0, nl.q.z); if (A2.lengthSq() > 1e-10 && B2.lengthSq() > 1e-10) c += 0.0002 * Math.max(0, A2.normalize().dot(B2.normalize()) + 0.5) ** 2;
      c += 0.0004 * (1 - a.x) ** 2;   // (flat across the thumb's side: lying on the fist's top when the fist stands thumb up)
      c += 4 * Math.max(0, f.p.distanceTo(nl.p) - 0.022) ** 2;   // (the thumb tucked up under the index, as for a toss: not a C with a hole under the coin)
    }
    return c;
  };
  let seed = o.seed || 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let bestX = null, bestC = Infinity;
  for (let r = 0; r < (o.starts || 40); r++) {
    const x = LO.map((lo, i) => lo + (HI[i] - lo) * rnd()); if (r === 0) { x[3] = P0[0]; x[4] = P0[1]; x[5] = P0[2]; }
    let c = cost(x), step = HI.map((h, i) => (h - LO[i]) * 0.12);
    for (let it = 0; it < (o.iters || 90); it++) { let moved = false;
      for (let i = 0; i < n; i++) for (const sg of [1, -1]) { const y = x.slice(); y[i] = Math.max(LO[i], Math.min(HI[i], y[i] + sg * step[i])); const cy = cost(y); if (cy < c) { c = cy; x[i] = y[i]; moved = true; break; } }
      if (!moved) { step = step.map((v) => v * 0.5); if (step[3] < 2e-5) break; } }
    if (c < bestC) { bestC = c; bestX = x.slice(); }
  }
  const { G, pose } = build(bestX), st = smallJudge(name, G, pose, 1, 1);
  if (o.log) o.log(`${name}: ${st.ok ? 'ok' : 'NOT OK'} cost ${bestC.toExponential(2)} pen ${(st.pen * 1000).toFixed(2)} mm ${JSON.stringify(Object.fromEntries(Object.entries(st).filter(([k2]) => !['gaps', 'pen'].includes(k2)).map(([k2, v]) => [k2, Array.isArray(v) ? v.map((q) => +(q * 1000).toFixed(1)) : typeof v === 'number' ? +v.toFixed(4) : v])))}`);
  return { name, score: -bestC, st, pose, G: { q: G.q.clone(), t: G.t.clone(), s: G.s } };
}
// ------------------------------------------------------------------------------------------------ the fitted grips, as the game uses them
export const GRIPS = {};
const Y_AX = [0, 1, 0];
for (const [name, F] of Object.entries(GRIP_FIT)) {
  GRIPS[name] = { name, thing: SPECS[name] ? SPECS[name].thing : name, pose: 'g:' + name, q: new Q(...F.q), t: new V(...F.t), s: F.s, ax: (SPECS[name] && SPECS[name].ax) || null };   // (ax: the thing's own axis the carry holds up: its +y, the lighter's +z)
  POSES['g:' + name] = Float32Array.from(F.pose);
  if (F.tap) { POSES['g:' + name + ':tap'] = Float32Array.from(F.tap); POSES['g:' + name + ':rest'] = Float32Array.from(F.rest || F.pose); GRIPS[name].tapPose = 'g:' + name + ':tap'; GRIPS[name].restPose = 'g:' + name + ':rest'; }
}
export const gripPose = (name) => 'g:' + name;
// the point of the thing where the hand holds it (its grip spot; the radio: its top)
export const gripAt = (name) => (SPECS[name] && SPECS[name].at) || 'grip';
// where the thing is for a hand frame: X, Y, Z (unit), W (the wrist), k (the hand's scale), mirrored for a left hand. Writes pos, quat, scale (uniform)
const _q = new Q(), _m = new THREE.Matrix4(), _t = new V();
export function thingInHand(name, X, Y, Z, W, k, out) {
  const G = GRIPS[name]; if (!G) return null;
  _m.makeBasis(X, Y, Z); _q.setFromRotationMatrix(_m);
  out.quat.copy(_q).multiply(G.q);
  _t.copy(G.t).multiplyScalar(k).applyQuaternion(_q); out.pos.copy(W).add(_t);
  out.scale = G.s * k; return out;
}
// the hand's wrist and axes for a wanted pose of the thing (its own frame's quat and a point of it at `at` (its own frame) where it is wanted):
// the inverse of thingInHand, for an arm that has to bring the thing somewhere (his drink: the mouth to his lips). k: the hand's scale
export function handFor(name, quat, pt, at, k, out) {
  const G = GRIPS[name]; if (!G) return null;
  _q.copy(quat).multiply(_qi.copy(G.q).invert());   // the hand's turn
  out.X.set(1, 0, 0).applyQuaternion(_q); out.Y.set(0, 1, 0).applyQuaternion(_q); out.Z.set(0, 0, 1).applyQuaternion(_q);
  // the point in the hand's frame, then the wrist
  _t.set(at[0], at[1], at[2]).multiplyScalar(G.s * k).applyQuaternion(G.q).addScaledVector(G.t, k).applyQuaternion(_q);
  out.W.copy(pt).sub(_t); return out;
}
// the hand for a wanted direction of the thing's axis (its own +y: a bottle's foot to its mouth) and a hint for the fingers' way (Z), with the
// thing's point `at` (its own frame) at `pt`: writes out.X, Y, Z, W (the hand) and out.quat (the thing's turn). The thing's turn about its own
// axis follows from the grip and the hint.
const _e1 = new V(), _e2 = new V(), _e3 = new V(), _f1 = new V(), _f2 = new V(), _f3 = new V(), _Me = new THREE.Matrix4(), _Mf = new THREE.Matrix4(), _qh = new Q();
export function handForAxis(name, axisW, zh, pt, at, k, out) {
  const G = GRIPS[name]; if (!G) return null;
  _e1.set(...(G.ax || Y_AX)).applyQuaternion(G.q); _e2.set(0, 0, 1).addScaledVector(_e1, -_e1.z); if (_e2.lengthSq() < 1e-8) _e2.set(1, 0, 0).addScaledVector(_e1, -_e1.x); _e2.normalize(); _e3.crossVectors(_e1, _e2);
  _f1.copy(axisW).normalize(); _f2.copy(zh).addScaledVector(_f1, -zh.dot(_f1)); if (_f2.lengthSq() < 1e-8) _f2.set(0, 0, -1).addScaledVector(_f1, _f1.z); _f2.normalize(); _f3.crossVectors(_f1, _f2);
  _Me.makeBasis(_e1, _e2, _e3).transpose(); _Mf.makeBasis(_f1, _f2, _f3).multiply(_Me); _qh.setFromRotationMatrix(_Mf);
  out.X.set(1, 0, 0).applyQuaternion(_qh); out.Y.set(0, 1, 0).applyQuaternion(_qh); out.Z.set(0, 0, 1).applyQuaternion(_qh);
  if (out.quat) out.quat.copy(_qh).multiply(G.q);
  _t.set(at[0], at[1], at[2]).multiplyScalar(G.s).applyQuaternion(G.q).add(G.t).multiplyScalar(k).applyQuaternion(_qh);
  out.W.copy(pt).sub(_t); return out;
}
// a round thing turned about its own axis so its front (+z: a label) faces the eye at `eye` (same space); a lathe only, so the grip is the same
const _ql = new Q(), _c = new V(), _Y = new V(0, 1, 0);
export function faceEye(pos, quat, eye) {
  _c.copy(eye).sub(pos).applyQuaternion(_ql.copy(quat).invert());
  const a = Math.atan2(_c.x, _c.z); if (Number.isFinite(a)) quat.multiply(_ql.setFromAxisAngle(_Y, a)); return quat;
}
// a prop's mesh frame from its grip frame (the grip frame of a stick: the mouth end at the origin, +y to the lit end): the mesh's quat and position
// for a grip-frame pose. `F` = { q, p }: where the grip frame's origin and axes are in the mesh's own frame (gimmicks.js propFrame)
const _qf = new Q(), _pf = new V();
export function meshPose(F, pos, quat, scale, outPos, outQuat) {
  _qf.copy(F.q).invert();                          // mesh <- grip turn, inverted
  outQuat.copy(quat).multiply(_qf);
  _pf.copy(F.p).multiplyScalar(-scale).applyQuaternion(outQuat);   // the mesh origin = the grip origin minus F.p (in the mesh's frame)
  outPos.copy(pos).add(_pf); return outPos;
}
// a point of a grip (the thing's own frame) in the hand's frame, at hand scale k
export function gripPoint(name, p, k = 1, out = new V()) { const G = GRIPS[name]; return toHand(G, p, out).multiplyScalar(k); }

// a prop's grip frame in its mesh's own frame: { q, p } (grips.js meshPose). A stick (the joint, the cigar): its mouth end and its axis toward the
// lit end (table-set.js: the joint lies along its own x, its filter end at -86.5 mm, 5.2 mm up; the cigar along `axis` through its middle, `len`
// long, the cap at the -axis end). The things and the phone: their own frame.
const PF = new WeakMap();
export function propFrame(e, thing) {
  if (e && PF.has(e) && PF.get(e).thing === thing) return PF.get(e);
  const F = { thing, q: new Q(), p: new V() };
  if (thing === 'joint') { F.q.setFromAxisAngle(new V(0, 0, 1), -Math.PI / 2); F.p.set(-0.0865, 0.0052, 0); }
  else if (thing === 'cigar') { const a = new V(...((e && e.axis) || [1, 0, 0])).normalize(); F.q.setFromUnitVectors(new V(0, 1, 0), a); F.p.copy(a).multiplyScalar(-((e && e.len) || 0.16) / 2); }
  if (e) PF.set(e, F); return F;
}
// the hand whose fingers' way (its Z) is `zw` exactly, turned about it so the thing's axis comes as near `axisW` as it can, with the thing's
// point `at` at `pt` (handForAxis the other way round: for an arm whose wrist can only bend so far, the fingers go on from the forearm)
export function handForZ(name, zw, axisW, pt, at, k, out) {
  const G = GRIPS[name]; if (!G) return null;
  _e1.set(0, 0, 1); _e2.set(...(G.ax || Y_AX)).applyQuaternion(G.q); _e2.addScaledVector(_e1, -_e2.z); if (_e2.lengthSq() < 1e-8) _e2.set(1, 0, 0); _e2.normalize(); _e3.crossVectors(_e1, _e2);
  _f1.copy(zw).normalize(); _f2.copy(axisW).addScaledVector(_f1, -axisW.dot(_f1)); if (_f2.lengthSq() < 1e-8) _f2.set(0, 1, 0).addScaledVector(_f1, -_f1.y); _f2.normalize(); _f3.crossVectors(_f1, _f2);
  _Me.makeBasis(_e1, _e2, _e3).transpose(); _Mf.makeBasis(_f1, _f2, _f3).multiply(_Me); _qh.setFromRotationMatrix(_Mf);
  out.X.set(1, 0, 0).applyQuaternion(_qh); out.Y.set(0, 1, 0).applyQuaternion(_qh); out.Z.set(0, 0, 1).applyQuaternion(_qh);
  if (out.quat) out.quat.copy(_qh).multiply(G.q);
  _t.set(at[0], at[1], at[2]).multiplyScalar(G.s).applyQuaternion(G.q).add(G.t).multiplyScalar(k).applyQuaternion(_qh);
  out.W.copy(pt).sub(_t); return out;
}

// ------------------------------------------------------------------------------------------------ the thumb on the glass (the phone round, 21 Dec)
// (his 20 Dec 14:30 "type with your finger while you hold it"; 21 Dec 01:00 "you are fucking dogshit at doing this position stuff where you grab
// objects corretcly. just pay attention to that one ok?") A phone's grip has two more poses: 'tap', the thumb's pad on the glass (the screen's
// plane, kinds.js points.screen), and 'rest', between taps: the thumb beside the screen by the tap's spot, off the glass and off the text (the
// coordinator's review of the early look: "the thumb covers the text ... a real thumb taps and comes back to the side"). Only the thumb moves (its
// four joints): the fingers keep the grip. Measured on every vertex of the hand against the phone's own outline: the thumb's pad within TAP.ON of the glass and over the screen,
// no vertex of the hand under the glass over the screen (TAP.UNDER), nothing inside the phone (2 mm, the grips' own rule).
export const TAP = { ON: 0.003, UNDER: 0.0003, MARGIN: 0.004, OFF: 0.004 };   // (OFF: how far outside the screen's edge, seen along its normal, the resting thumb keeps)
// the screen in the phone's own frame: its plane's height and its half sizes (the lit screen, kinds.js keep box's footprint)
const screenOf = (name) => { const K = (KINDS[name] || HELD[name]); return { y: K.points.screen[1], hx: K.keep.box[1][0], hz: K.keep.box[1][2] }; };
// a pose's thumb against the glass: { pad (m: the thumb's nearest vertex over the screen, above the glass; < 0 under it), under (m: the thumb's
// deepest vertex under the glass over the screen), pen (m: the deepest vertex inside the phone), at ([x, z] of the pad, the phone's frame), over (is the pad over the screen) }
export function tapStats(name, G, pose, k = 1, detail = 1) {
  const sp = SPECS[name], thing = sp ? sp.thing : name, S = screenOf(thing), parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(thing), qi = G.q.clone().invert(), w = new V();
  let pad = Infinity, at = null, under = 0, pen = 0;
  for (let b = 0; b < 16; b++) {
    const e = B[b].elements, a = parts[b];
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k;
      w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]).sub(G.t).applyQuaternion(qi).divideScalar(G.s);
      pen = Math.max(pen, -sdf(w.x, w.y, w.z) * G.s);
      const over = Math.abs(w.x) <= S.hx && Math.abs(w.z) <= S.hz; if (!over) continue;
      const d = (w.y - S.y) * G.s;
      if (b < 13) continue;   // (the thumb: the palm and the fingers behind the phone's back are below its glass, rightly)
      if (d < 0) under = Math.max(under, -d);
      if (d < pad) { pad = d; at = [w.x, w.z]; }
    }
  }
  return { pad, under, pen, at, over: at != null && Math.abs(at[0]) <= S.hx - TAP.MARGIN && Math.abs(at[1]) <= S.hz - TAP.MARGIN };
}
// the tap and the hover for a phone grip: the thumb's four joints (13 swing, 14 toward the palm, 16 and 17 its bends) searched from the grip's own
// thumb, coarse then fine, for the pad nearest the target gap (0: the tap) over the screen's inner part, nothing under
export function fitTap(name, o = {}) {
  const F = GRIP_FIT[name], G = { q: new Q(...F.q), t: new V(...F.t), s: F.s }, base = Float32Array.from(F.pose), gapAt = o.gap ?? 0;
  const score = (p) => {
    let worst = Infinity, total = 0;
    for (const detail of [1, 0]) {
      const st = tapStats(name, G, p, 1, detail); if (!st.over || !Number.isFinite(st.pad)) return -1e9;
      const miss = Math.abs(st.pad - gapAt - (gapAt ? 0 : TAP.ON * 0.3)), sc = -miss * 4000 - Math.max(0, st.under - TAP.UNDER) * 40000 - Math.max(0, st.pen - 0.001) * 40000 - Math.hypot(st.at[0], st.at[1] * 0.5) * (o.inward ?? 150);
      worst = Math.min(worst, sc); total += sc;
    }
    return worst + total * 0.1;
  };
  let best = { p: base, sc: -1e12 };
  const J = [13, 14, 16, 17], R0 = [[-0.6, 1.4], [-1.2, 1.0], [-0.3, 1.6], [-0.3, 1.6]];
  const grid = (lo, hi, n) => Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));
  for (const a of grid(...R0[0], 9)) for (const b of grid(...R0[1], 9)) for (const c of grid(...R0[2], 7)) for (const d of grid(...R0[3], 5)) {
    const p = Float32Array.from(base); p[13] = a; p[14] = b; p[16] = c; p[17] = d; const sc = score(p); if (sc > best.sc) best = { p, sc };
  }
  for (let step = 0.1; step > 0.004; step *= 0.6) for (let it = 0; it < 6; it++) {
    let moved = false;
    for (const j of J) for (const s0 of [-1, 1]) { const p = Float32Array.from(best.p); p[j] += s0 * step; const sc = score(p); if (sc > best.sc) { best = { p, sc }; moved = true; } }
    if (!moved) break;
  }
  const st = [1, 0].map((d) => tapStats(name, G, best.p, 1, d));
  if (o.log) o.log(`${name} ${gapAt ? 'hover' : 'tap'}: pad ${st.map((x) => (x.pad * 1000).toFixed(1)).join('/')} mm, under ${st.map((x) => (x.under * 1000).toFixed(2)).join('/')} mm, inside ${st.map((x) => (x.pen * 1000).toFixed(2)).join('/')} mm, at ${st[0].at.map((x) => (x * 1000).toFixed(0)).join(',')} mm`);
  return best.p;
}

// the resting thumb against the screen, seen along the screen's normal: { over (m: how far the deepest thumb vertex in front of the glass reaches in
// over the screen's edge, TAP.OFF outside it counted as over), pen, pad (m: its lowest point over the glass's plane), reach (m: its nearest vertex
// from the tap's spot, in the screen's plane) }
export function restStats(name, G, pose, tapAt, k = 1, detail = 1) {
  const sp = SPECS[name], thing = sp ? sp.thing : name, S = screenOf(thing), parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(thing), qi = G.q.clone().invert(), w = new V();
  let over = -Infinity, pen = 0, pad = Infinity, reach = Infinity;
  for (let b = 13; b < 16; b++) {
    const e = B[b].elements, a = parts[b];
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k;
      w.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]).sub(G.t).applyQuaternion(qi).divideScalar(G.s);
      pen = Math.max(pen, -sdf(w.x, w.y, w.z) * G.s);
      if (w.y < S.y - 0.003) continue;   // (behind the glass's plane: beside the phone's body, not over its face)
      const inX = S.hx + TAP.OFF - Math.abs(w.x), inZ = S.hz + TAP.OFF - Math.abs(w.z); over = Math.max(over, Math.min(inX, inZ) * G.s);
      pad = Math.min(pad, (w.y - S.y) * G.s);
      if (tapAt) reach = Math.min(reach, Math.hypot(w.x - tapAt[0], w.z - tapAt[1]) * G.s);
    }
  }
  return { over, pen, pad, reach };
}
// the rest for a phone grip: the thumb's four joints searched from the tap pose (coarse, then fine) so no part of it in front of the glass reaches
// over the screen (seen along its normal, TAP.OFF beyond its edge), nothing inside the phone, as near the tap's spot as that allows (a short tap)
export function fitRest(name, tapPose, o = {}) {
  const F = GRIP_FIT[name], G = { q: new Q(...F.q), t: new V(...F.t), s: F.s }, at = tapStats(name, G, tapPose, 1, 1).at;
  const score = (p) => { let sc = 0; for (const detail of [1, 0]) { const st = restStats(name, G, p, at, 1, detail); sc += -Math.max(0, st.over + 0.001) * 60000 - Math.max(0, st.pen - 0.0015) * 40000 - st.reach * 300 - Math.max(0, st.pad - 0.015) * 500; } return sc; };
  let best = { p: Float32Array.from(tapPose), sc: score(tapPose) };
  const J = [13, 14, 16, 17], R0 = [[-0.6, 1.4], [-1.2, 1.0], [-0.3, 1.6], [-0.3, 1.6]];
  const grid = (lo, hi, n) => Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));
  for (const a of grid(...R0[0], 9)) for (const b of grid(...R0[1], 9)) for (const c of grid(...R0[2], 7)) for (const d of grid(...R0[3], 5)) {
    const p = Float32Array.from(tapPose); p[13] = a; p[14] = b; p[16] = c; p[17] = d; const sc = score(p); if (sc > best.sc) best = { p, sc };
  }
  for (let step = 0.1; step > 0.004; step *= 0.6) for (let it = 0; it < 6; it++) {
    let moved = false;
    for (const j of J) for (const s0 of [-1, 1]) { const p = Float32Array.from(best.p); p[j] += s0 * step; const sc = score(p); if (sc > best.sc) { best = { p, sc }; moved = true; } }
    if (!moved) break;
  }
  const st = [1, 0].map((d) => restStats(name, G, best.p, at, 1, d));
  if (o.log) o.log(`${name} rest: over the screen ${st.map((x) => (x.over * 1000).toFixed(1)).join('/')} mm (< 0: off it), inside ${st.map((x) => (x.pen * 1000).toFixed(2)).join('/')} mm, pad ${st.map((x) => (x.pad * 1000).toFixed(1)).join('/')} mm over the glass, ${st.map((x) => (x.reach * 1000).toFixed(0)).join('/')} mm from the tap's spot`);
  return best.p;
}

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
// The numbers come from test/grip-fit.mjs (it writes src/view/grip-fit.js): the thing and every joint of the hand moved together until the digits lie
// on its surface with their pads, nothing inside it, no joint bent as a hand's can't be. What a grip must measure (the check):
// no part of the hand inside the thing (2 mm), the thumb and at least two fingers on its surface (5 mm), the thing between the thumb and the fingers.
import * as THREE from 'three';
import { handBase, handBones, POSES, FING, THUMB } from './youarm.js';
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
// the hand's points sorted by the bone that moves them most (0 palm, 1..12 fingers, 13..15 thumb)
export function handParts(detail = 1) {
  if (PARTS[detail]) return PARTS[detail];
  const b = handBase(detail), lists = Array.from({ length: 16 }, () => []);
  for (let i = 0; i < b.n; i++) if (b.pos[i * 3 + 2] > -0.02) lists[b.bone[i]].push(i);   // (the run of forearm behind the wrist holds nothing)
  const P = lists.map((l) => Uint16Array.from(l)); P.d = detail; return (PARTS[detail] = P);
}
// point i of the hand's skin as posed by its bones (hand frame, a right hand of scale k): the very sum the picture draws (hand-rig.js skinHand)
export function ptOf(B, i, k, detail, out) {
  const b = handBase(detail); let x = 0, y = 0, z = 0;
  for (let q = b.at[i], q1 = b.at[i + 1]; q < q1; q++) { const e = B[b.ib[q]].elements, w = b.iw[q], a = b.ip[q * 3] * k, c = b.ip[q * 3 + 1] * k, d = b.ip[q * 3 + 2] * k; x += w * (e[0] * a + e[4] * c + e[8] * d + e[12]); y += w * (e[1] * a + e[5] * c + e[9] * d + e[13]); z += w * (e[2] * a + e[6] * c + e[10] * d + e[14]); }
  return out.set(x, y, z);
}
export const DIGITS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15]]; // index, middle, ring, pinky, thumb
// a grip's frame: the thing's point p (its own frame) -> the hand's frame
export function toHand(G, p, out) { return out.set(p[0] ?? p.x, p[1] ?? p.y, p[2] ?? p.z).multiplyScalar(G.s).applyQuaternion(G.q).add(G.t); }
const _qi = new Q();
// measure bones' vertices against the thing: the deepest a vertex goes in (m, > 0 = inside) and the nearest one's gap (m)
const _L = new Float64Array(37 * 12), _Gi = new THREE.Matrix4(), _Mb = new THREE.Matrix4(), _one = new V(1, 1, 1), _done = new Uint8Array(37);
export function bonesVs(bones, list, parts, k, G, sdf, acc) {
  const b0 = handBase(parts.d), { at, ib, iw, ip } = b0; _Gi.compose(G.t, G.q, _one).invert(); const si = 1 / G.s;   // (every bone straight into the thing's own frame, once)
  const done = _done; done.fill(0);
  for (const b of list) {
    const a = parts[b];
    for (let c = 0; c < a.length; c++) {
      const i = a[c]; let x = 0, y = 0, z = 0;
      for (let q = at[i], q1 = at[i + 1]; q < q1; q++) {
        const j = ib[q], o = j * 12; if (!done[j]) { done[j] = 1; const e = _Mb.multiplyMatrices(_Gi, bones[j]).elements; for (let r = 0; r < 3; r++) for (let h = 0; h < 4; h++) _L[o + h * 3 + r] = e[h * 4 + r]; }
        const w = iw[q], p = ip[q * 3] * k, n = ip[q * 3 + 1] * k, m = ip[q * 3 + 2] * k;
        x += w * (_L[o] * p + _L[o + 3] * n + _L[o + 6] * m + _L[o + 9]); y += w * (_L[o + 1] * p + _L[o + 4] * n + _L[o + 7] * m + _L[o + 10]); z += w * (_L[o + 2] * p + _L[o + 5] * n + _L[o + 8] * m + _L[o + 11]);
      }
      const d = sdf(x * si, y * si, z * si) * G.s;
      if (-d > acc.pen) acc.pen = -d;
      if (d < acc.gap) { acc.gap = d; acc.at = b; acc.i = c; }
    }
  }
  return acc;
}
export function measureBones(pose, G, name, list, k = 1, detail = 1) {
  const bones = handBones(pose, k), acc = { pen: 0, gap: Infinity, at: -1, i: -1 };
  return bonesVs(bones, list, handParts(detail), k, G, sdfOf(name), acc);
}

// (a bowl's wall between the fingers under its rim and the thumb over it: `over`)
const overRim = (name) => Object.values(SPECS).some((q) => q.thing === name && q.over);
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
  const pt = (d, r) => { const acc = new V(); let n = 0; for (const b of DIGITS[d]) { const a = parts[b]; for (let i = 0; i < a.length; i++) {  ptOf(B, a[i], k, parts.d, w); const l = w.clone().sub(G.t).applyQuaternion(qi).divideScalar(G.s); if (sdf(l.x, l.y, l.z) * G.s < 0.003) { acc.add(w); n++; } } }
    if (n) return acc.divideScalar(n); return ptOf(B, parts[r.at][r.i], k, detail, new V()); };
  const loc = (h) => h.clone().sub(G.t).applyQuaternion(qi).divideScalar(G.s);
  const T = pt(4, per[4]), Fs = per.slice(0, 4).map((r, i) => (touch[i] ? pt(i, r) : null)).filter(Boolean);
  let between = -1;
  if (Fs.length) {
    const F = Fs.reduce((a, b) => a.add(b), new V()).divideScalar(Fs.length);
    const tl = loc(T), fl = loc(F), c = coreOf(name, tl.clone().lerp(fl, 0.5), new V());
    const S = shapeOf(name), a = tl.clone().sub(c), b = fl.clone().sub(c);
    a.y = 0; b.y = 0;   // (round a lathe's axis; across a box's top, its sides)
    if (overRim(name)) between = tl.y > fl.y + 0.01 ? -1 : 1; else between = a.lengthSq() > 1e-12 && b.lengthSq() > 1e-12 ? a.normalize().dot(b.normalize()) : 1;   // (< 0: on opposite sides)
  }
  // what it must keep off (the phone's screen): how far the deepest finger vertex goes into it (m)
  let over = null; const keep = keepOf(name); if (keep) { over = 0; for (let b = 1; b < 16; b++) { const a = parts[b]; for (let i = 0; i < a.length; i++) {  ptOf(B, a[i], k, parts.d, w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); over = Math.max(over, -keep(w.x, w.y, w.z) * G.s); } } }
  return { pen, palmPen: palm.pen, gaps: per.map((r) => r.gap), thumb: touch[4], fingers, between, over, ok: pen <= 0.002 && touch[4] && fingers >= 2 && between < 0 && (over == null || over <= 0.0015) };
}

// the grips: which thing, how big against the hand, and how it lies in the hand (kind of hold). 'wrap': the fingers round it, its axis along the
// thumb's side (X) leaning toward the knuckles by `tilt`; 'top': the palm on its top, the fingers down its back, the thumb down its front; 'palm': a
// flat thing (the phone) in the palm, its screen out of the palm, the fingers round its far edge, the thumb on its near one; 'pinch': a stick or a
// seed between the thumb's pad and the index and middle pads, its mouth end toward the palm's side.
export const SPECS = {
  bottle: { thing: 'bottle', s: 0.8, hold: 'wrap', at: 'grip' },
  // (his 22 Dec 01:47, on the hold and the pour: "that thumb placement can be better when he holds bottle and that state hand is when he pours also") held as
  // the beer is: the fingers round its far side, the thumb across its near side; the same grip pours (gimmicks.js: the forearm rolls, the hand stays)
  rakija: { thing: 'rakija', s: 0.8, hold: 'wrap', at: 'grip', like: 'bottle', high: 0.022 },
  glass: { thing: 'glass', s: 0.8, hold: 'wrap', at: 'grip', tuck: [2, 3] },
  // (the drinks round's last review: "both people hold up their own glass") another's glass raised to clink, held by its foot: the glass stands up
  // out of the fist, so from across the table it shows over the fingers (held round its middle, a cartoon fist hid all of it)
  glassBase: { thing: 'glass', s: 0.8, hold: 'wrap', at: 'base', tuck: [2, 3] },
  radio: { thing: 'radio', s: 0.8, hold: 'top', at: 'top', free: 0.018, turn: 0.12, lay: { q: [0, 1, 0, 0], t: [0.0, -0.2018, 0.055] } },
  phone: { thing: 'phone', s: 0.8, hold: 'palm', tap: true },
  phoneBig: { thing: 'phone', s: 1.2, hold: 'palm', tap: true },   // (tap: the phone round's thumb on the glass, fitTap below)
  // (fixes3, his 21 Dec 18:17: the fingers in pic 2 "big and blurry" across his view) his phone up at his face: held by its lower part (its middle 4 cm
  // further toward the thumb's side), the hand at its lower edge and side; the roll that keeps it upright on the arm (PHONE_UP, measured in check.mjs grips)
  phoneUp: { thing: 'phone', s: 0.8, hold: 'palm', tap: true },
  joint: { thing: 'joint', s: 1.0, hold: 'pinch' },
  cigar: { thing: 'cigar', s: 1.0, hold: 'pinch' },
  seed: { thing: 'seed', s: 1.0, hold: 'pinch' },
  // (the joint round, 22 Dec) the two hands of a roll, the same grip for both (a left hand is the mirror): the paper's tube across the pads of the index and the
  // middle finger, the thumb's pad on its near side, lying slantwise to the fingers, as one rolls; `rollThin` the same once it is tight. The grinder: held
  // low by its body in a ring of thumb and fingers (`grindBody`, the other hand's; also the hand that tips it over the paper), its lid by the rim in
  // the fingertips of the other, the palm up off it, so he sees it go round (`grindLid`). The bud between the pads
  rollEnd: { thing: 'tube', s: 1.0, hold: 'pinch', free: 0.02, turn: 0.3, lay: { q: [0.5344, 0, 0.4631, 0.7071], t: [0.0234, -0.056, 0.092] } },
  rollThin: { thing: 'thin', s: 1.0, hold: 'pinch', free: 0.02, turn: 0.3, lay: { q: [0.5344, 0, 0.4631, 0.7071], t: [0.0234, -0.056, 0.092] } },
  grindBody: { thing: 'grinder', s: 1.0, hold: 'wrap', at: 'grip', tuck: [3], like: 'glass', free: 0.02 },
  grindLid: { thing: 'grinder', s: 1.0, hold: 'pinch', at: 'rim', tuck: [3], free: 0.025, turn: 0.35, lay: { q: [-0.34, 0, 0, 0.94], t: [0.012, -0.088, 0.145] } },
  bud: { thing: 'bud', s: 1.0, hold: 'pinch', like: 'seed' },
  chip: { thing: 'chip', s: 1.0, hold: 'pinch' },   // (the chips round: a chip by its edge, kinds.js HELD.chip)
  // (the looks round, 22 Dec: taken by its side, the fingers round the wall under the rim, the thumb over the rim: with the palm across its top the chips came through it)
  bowl: { thing: 'bowl', s: 0.8, hold: 'wrap', at: 'grip', over: true, lay: { q: [0.5, 0.5, -0.5, 0.5], t: [-0.008, -0.1, 0.075] } },
  // (the table-life round, 21 Dec; his 01:00 "you are fucking dogshit at doing this position stuff where you grab objects corretcly. just pay
  // attention to that one ok?") the three small things, each held the way its use needs, measured the same way:
  //   spinner  'disc': pinched by its caps between the thumb's pad (on top) and the middle finger's pad (under), the index finger free beside a lobe
  //            to flick it (the prompt: "between thumb and middle finger, so the index finger can flick it")
  //   lighter  'wrapz': in the fist, its long axis (+z) up along the thumb's side, the thumb over its top end on the wheel
  //   coin     'rest': lying flat on the curled index finger and the thumbnail tucked under it, the way a coin is tossed
  // (the table-life review, 21 Dec: these three at life size against the hand, s 1: at 0.8 they were specks in a hand of a real hand's size)
  spinner: { thing: 'spinner', s: 1.0, hold: 'disc', free: 0.035, turn: 1.0 },
  lighter: { thing: 'lighter', s: 1.0, hold: 'wrapz', free: 0.03, turn: 0.8, ax: [0, 0, 1], thumbAt: 'wheel' },
  coin: { thing: 'coin', s: 1.0, hold: 'rest' },
};
// ------------------------------------------------------------------------------------------------ the small things' grips (the table-life round)
// where a digit touches the thing: the middle of its vertices within 3 mm of the surface, in the hand's frame (null: none that close)
export function digitContact(name, G, pose, d, k = 1, detail = 1, within = 0.003) {
  const parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(name), qi = G.q.clone().invert(), w = new V(), l = new V(), acc = new V(); let n = 0;
  for (const b of DIGITS[d]) { const a = parts[b]; for (let i = 0; i < a.length; i++) {  ptOf(B, a[i], k, parts.d, w); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); if (sdf(l.x, l.y, l.z) * G.s < within) { acc.add(w); n++; } } }
  return n ? acc.divideScalar(n) : null;
}
// a digit's nearest point to the thing (hand frame)
export function nearestOf(name, G, pose, d, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(name), qi = G.q.clone().invert(), w = new V(), l = new V(); let best = Infinity, at = null;
  for (const b of DIGITS[d]) { const a = parts[b]; for (let i = 0; i < a.length; i++) {  ptOf(B, a[i], k, parts.d, w); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); const dd = sdf(l.x, l.y, l.z); if (dd < best) { best = dd; at = w.clone(); } } }
  return at;
}
// how near a digit comes to a cap's face (the disc of radius 10.5 mm at height y of the spinner's own frame), in the hand's metres
function capGap(name, G, pose, d, y, k = 1, detail = 1) {
  const parts = handParts(detail), B = handBones(pose, k), qi = G.q.clone().invert(), w = new V(), l = new V(); let best = Infinity;
  for (const b of DIGITS[d]) { const a = parts[b]; for (let i = 0; i < a.length; i++) {  ptOf(B, a[i], k, parts.d, w); l.copy(w).sub(G.t).applyQuaternion(qi).divideScalar(G.s); best = Math.min(best, Math.hypot(Math.max(0, Math.hypot(l.x, l.z) - 0.0105), l.y - y) * G.s); } }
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
const FLEN = FING.map((F) => F.l), FRAD = FING.map((F) => F.r[2]), TLEN = THUMB.l, TRAD = THUMB.r[2];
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
  for (let b = 0; b < 16; b++) { const a = parts[b], d = b === 0 ? -1 : b >= 13 ? 4 : Math.floor((b - 1) / 3);
    for (let i = 0; i < a.length; i++) {  ptOf(B, a[i], k, parts.d, w);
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
// ------------------------------------------------------------------------------------------------ the fitted grips, as the game uses them
export const GRIPS = {};
const Y_AX = [0, 1, 0];
for (const [name, F] of Object.entries(GRIP_FIT)) {
  GRIPS[name] = { name, thing: SPECS[name] ? SPECS[name].thing : name, pose: 'g:' + name, q: new Q(...F.q), t: new V(...F.t), s: F.s, ax: (SPECS[name] && SPECS[name].ax) || null };   // (ax: the thing's own axis the carry holds up: its +y, the lighter's +z)
  POSES['g:' + name] = Float32Array.from(F.pose);
  if (F.tap) { POSES['g:' + name + ':tap'] = Float32Array.from(F.tap); POSES['g:' + name + ':rest'] = Float32Array.from(F.rest || F.pose); GRIPS[name].tapPose = 'g:' + name + ':tap'; GRIPS[name].restPose = 'g:' + name + ':rest'; }
}
// (the play round, 22 Dec) the two holds on one finger, the keys and the spinner on a fingertip: src/view/finger.js puts them here (how they hang still)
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

// a prop's grip frame in its mesh's own frame: { q, p } (grips.js meshPose). A stick (the cigar): its mouth end and its axis toward the
// lit end (the cigar along `axis` through its middle, `len`
// long, the cap at the -axis end). The things and the phone: their own frame.
const PF = new WeakMap();
export function propFrame(e, thing) {
  if (e && PF.has(e) && PF.get(e).thing === thing) return PF.get(e);
  const F = { thing, q: new Q(), p: new V() };
  if (thing === 'cigar') { const a = new V(...((e && e.axis) || [1, 0, 0])).normalize(); F.q.setFromUnitVectors(new V(0, 1, 0), a); F.p.copy(a).multiplyScalar(-((e && e.len) || 0.16) / 2); }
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
    const a = parts[b];
    for (let i = 0; i < a.length; i++) {
      
      ptOf(B, a[i], k, parts.d, w).sub(G.t).applyQuaternion(qi).divideScalar(G.s);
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
// the resting thumb against the screen, seen along the screen's normal: { over (m: how far the deepest thumb vertex in front of the glass reaches in
// over the screen's edge, TAP.OFF outside it counted as over), pen, pad (m: its lowest point over the glass's plane), reach (m: its nearest vertex
// from the tap's spot, in the screen's plane) }
export function restStats(name, G, pose, tapAt, k = 1, detail = 1) {
  const sp = SPECS[name], thing = sp ? sp.thing : name, S = screenOf(thing), parts = handParts(detail), B = handBones(pose, k), sdf = sdfOf(thing), qi = G.q.clone().invert(), w = new V();
  let over = -Infinity, pen = 0, pad = Infinity, reach = Infinity;
  for (let b = 13; b < 16; b++) {
    const a = parts[b];
    for (let i = 0; i < a.length; i++) {
      
      ptOf(B, a[i], k, parts.d, w).sub(G.t).applyQuaternion(qi).divideScalar(G.s);
      pen = Math.max(pen, -sdf(w.x, w.y, w.z) * G.s);
      if (w.y < S.y - 0.003) continue;   // (behind the glass's plane: beside the phone's body, not over its face)
      const inX = S.hx + TAP.OFF - Math.abs(w.x), inZ = S.hz + TAP.OFF - Math.abs(w.z); over = Math.max(over, Math.min(inX, inZ) * G.s);
      pad = Math.min(pad, (w.y - S.y) * G.s);
      if (tapAt) reach = Math.min(reach, Math.hypot(w.x - tapAt[0], w.z - tapAt[1]) * G.s);
    }
  }
  return { over, pen, pad, reach };
}

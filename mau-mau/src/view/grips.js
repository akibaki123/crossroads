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
  glass: { thing: 'glass', s: 0.8, hold: 'wrap', at: 'grip', tuck: [2, 3], gx: [0.012, 0.022, 0.032] },
  radio: { thing: 'radio', s: 0.8, hold: 'top', at: 'top' },
  phone: { thing: 'phone', s: 0.8, hold: 'palm' },
  phoneBig: { thing: 'phone', s: 1.2, hold: 'palm' },
  joint: { thing: 'joint', s: 1.0, hold: 'pinch' },
  cigar: { thing: 'cigar', s: 1.0, hold: 'pinch' },
  seed: { thing: 'seed', s: 1.0, hold: 'pinch' },
};
const TUCK = [1.5, 1.6, 0.7];   // a finger not on the thing, curled into the palm
// the candidate ways to lay the thing in the hand, for one spec: [{ G, pose, press }]
function candidates(sp) {
  const out = [], P = pointOf(sp.thing, sp.at || 'grip');
  const at = (q, x, y, z) => { const G = { q, s: sp.s, t: new V() }; G.t.set(x, y, z).sub(new V(...P).multiplyScalar(sp.s).applyQuaternion(q)); return G; };
  if (sp.hold === 'wrap') {
    for (const tilt of [0, 0.15, 0.3, 0.45]) for (const lean of [-0.15, 0, 0.15]) for (const gx of sp.gx || [-0.012, 0, 0.012]) for (const gz of [0.03, 0.045, 0.06, 0.075]) {
      const up = nrm(Math.cos(tilt), Math.sin(lean), Math.sin(tilt)), z0 = new V(0, -1, 0).addScaledVector(up, up.y).normalize(), x0 = new V().crossVectors(up, z0);
      out.push({ G: at(basisQ(x0, up, z0), gx, -0.12, gz), press: true, thumbs: 'wrap' });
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
    for (const gx of [-0.01, 0.005, 0.02]) for (const gz of [0.05, 0.065, 0.08, 0.095, 0.11, 0.125]) for (const roll of [-0.25, 0, 0.25]) {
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
      const score = (st.thumb ? 10 : -st.gaps[4] * 200) + st.fingers * 2 - Math.max(0, st.between + 0.35) * 12 - st.pen * 3000 - (st.thumb ? 0 : 5);
      if (!bestT || score > bestT.score) bestT = { p, st, score };
    }
    const st = bestT.st, pen = st.pen;
    let score = bestT.score + (st.ok ? 20 : 0) - st.gaps.slice(0, 4).reduce((a, g) => a + Math.min(0.03, Math.max(0, g)), 0) * 40 - pen * 2000;
    if (sp.hold === 'palm') score -= past(sp.thing, G, bestT.p, k) * 600;   // (the fingertips round the far edge to its rim, not sticking out past it: the coordinator's 21 Dec review)
    if (!best || score > best.score) best = { name, score, st, pose: bestT.p, G: { q: G.q.clone(), t: G.t.clone(), s: G.s } };
  }
  if (o.log) o.log(`${name}: ${best.st.ok ? 'ok' : 'NOT OK'} pen ${(best.st.pen * 1000).toFixed(2)} mm, thumb ${best.st.thumb}, fingers ${best.st.fingers}, between ${best.st.between.toFixed(2)}`);
  return best;
}

// ------------------------------------------------------------------------------------------------ the fitted grips, as the game uses them
export const GRIPS = {};
for (const [name, F] of Object.entries(GRIP_FIT)) {
  GRIPS[name] = { name, thing: SPECS[name] ? SPECS[name].thing : name, pose: 'g:' + name, q: new Q(...F.q), t: new V(...F.t), s: F.s };
  POSES['g:' + name] = Float32Array.from(F.pose);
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
  _e1.set(0, 1, 0).applyQuaternion(G.q); _e2.set(0, 0, 1).addScaledVector(_e1, -_e1.z); if (_e2.lengthSq() < 1e-8) _e2.set(1, 0, 0).addScaledVector(_e1, -_e1.x); _e2.normalize(); _e3.crossVectors(_e1, _e2);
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
  _e1.set(0, 0, 1); _e2.set(0, 1, 0).applyQuaternion(G.q); _e2.addScaledVector(_e1, -_e2.z); if (_e2.lengthSq() < 1e-8) _e2.set(1, 0, 0); _e2.normalize(); _e3.crossVectors(_e1, _e2);
  _f1.copy(zw).normalize(); _f2.copy(axisW).addScaledVector(_f1, -axisW.dot(_f1)); if (_f2.lengthSq() < 1e-8) _f2.set(0, 1, 0).addScaledVector(_f1, -_f1.y); _f2.normalize(); _f3.crossVectors(_f1, _f2);
  _Me.makeBasis(_e1, _e2, _e3).transpose(); _Mf.makeBasis(_f1, _f2, _f3).multiply(_Me); _qh.setFromRotationMatrix(_Mf);
  out.X.set(1, 0, 0).applyQuaternion(_qh); out.Y.set(0, 1, 0).applyQuaternion(_qh); out.Z.set(0, 0, 1).applyQuaternion(_qh);
  if (out.quat) out.quat.copy(_qh).multiply(G.q);
  _t.set(at[0], at[1], at[2]).multiplyScalar(G.s).applyQuaternion(G.q).add(G.t).multiplyScalar(k).applyQuaternion(_qh);
  out.W.copy(pt).sub(_t); return out;
}

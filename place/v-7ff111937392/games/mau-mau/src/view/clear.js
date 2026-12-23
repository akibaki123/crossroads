// NOTHING GOES THROUGH ANYTHING (round 3, 22 Dec): what is in the way of a person's arms, and where a hand can lie or a fan be held so that the whole arm is clear.
// Pure math, one per actor (a.way), run by actor.js every frame; test/through-check.mjs measures what is left on whole games.
//   gather   the things standing on the table near him (W.things: x, z, r, top), his neighbours' trunks, heads and forearms: rig.js IN_WAY, which the elbow's score reads
//   nook     a resting hand, or the hand with the fan, whose arm would lie in something: a better spot near the one the move wants, tried a few a frame with the real
//            arm (solveArm on a scratch), then gone to slowly. The same spot is kept until it is bad
//   push     a hand on its way: over the low things, round the tall ones, off a neighbour
import * as THREE from 'three';
import { depthHead, TABLE_Y, TABLE_R, CLOTH_DROP, CHAIR_BACK_Z, IN_WAY, wayDepth, trunkIn, solveArm, newArmState, newArmOut, bodyDepth, ellDepth } from './rig.js';

import { FING, THUMB, handBones } from './hand-rig.js';
import { poseOf } from './youarm.js';
import { headShape } from './heads.js';
import { normalAt } from './sculpt.js';

const V = THREE.Vector3, _E = new V(), _W = new V(), _c = new V(), _p = new V(), _o = new V(), _x = new V();
// the moves whose hand may lie somewhere else than asked: how far aside (m), and up
const NOOK = { rest: 1, forearm: 1, drum: 1, grip: 1, tap: 1, slap: 1, pound: 1, knuckles: 1, sprawl: 1, hold: 2, fanDrop: 1, chin: 0, cheek: 0 };
const REST = []; for (const x of [0, 0.045, -0.045, 0.09, -0.09, 0.14, -0.14, 0.19]) for (const z of [0, 0.05, -0.045, 0.1]) REST.push([x, 0, z]);
const FAN = []; for (const y of [0, 0.06, 0.12]) for (const x of [0, -0.07, 0.07, -0.14, 0.13, 0.22]) for (const z of [0, 0.06, -0.06, -0.12]) FAN.push([x, y, z]);
const PER = 3, OK = 0.004;
const _up = (B) => 0.042 * B.handScale, _bk = (B) => 0.017 * B.handScale;
const PUSH_AT = [0, 1, 2, 4, 5, 8, 11, 13, 14, 15, 16, 17, 20, 21];
const FIX_V = 2.6, HAND_AT = [1, 2, 5, 14, 17, 21];   // m/s; which of the hand's points (palm, the knuckles, the tips, the thumb)
const EXACT = new Set(['task', 'pour', 'toast', 'swig', 'toke', 'chipEat', 'fanTwo']), GRAB = new Set(['task', 'swig', 'toke', 'pour', 'chipEat', 'seedPinch', 'reachTo', 'handAt', 'chipFlick', 'give', 'show', 'tidy', 'peek', 'toast', 'playReach']);
const HIS = new Set(['handAt', 'handFree', 'point']);   // (a friend's own hand, where his mouse has it, and a finger at somebody: the elbow gives way, never the hand)
const AT_HIM = new Set(['shoulderPat', 'jointHand', 'give', 'patAir']), ON_ME = new Set(['belly', 'chest', 'cross', 'whoMe', 'collar', 'lap']);
const LIE = new Set(['rest', 'forearm', 'drum', 'grip', 'tap', 'sprawl', 'fanDrop', 'knee', 'hold', 'chin', 'cheek']);
const NEARFAN = new Set(['clap', 'fanTwo', 'rubHands']);
const CLASP = new Set(['clap', 'fanTwo', 'fanPick', 'rubHands', 'rollHand', 'hug', 'cross', 'watch', 'task', 'handAt']);
const PINCH = new Set(['fanPick', 'fanTwo', 'handAt']), _w = new V(), _fi = new THREE.Matrix4();
// the joints of a pose: { x, y, z, r } in the hand's frame, a right hand's, at its size
const SHAPES = new Map();
function shapePts(shape, k) {
  const key = shape + k.toFixed(3); let L = SHAPES.get(key); if (L) return L; const b = handBones(poseOf(shape), k); L = [];
  const add = (v, r) => L.push({ x: v.x, y: v.y, z: v.z, r }); add(new V(0, 0, 0.02 * k), 0.024 * k); add(new V(0, 0, 0.055 * k), 0.018 * k);
  for (let f = 0; f < 5; f++) { const D = f < 4 ? FING[f] : THUMB, b0 = f < 4 ? 1 + f * 3 : 13; for (let i = 0; i < 3; i++) add(new V().setFromMatrixPosition(b[b0 + i]), D.r[i] * k); add(new V(0, 0, D.l[2] * k).applyMatrix4(b[b0 + 2]), D.r[3] * k); }
  SHAPES.set(key, L); return L;
}
// the skin of his head: metres to it, in his head's frame (his own sculpted field, heads.js)
function skinOf(B) { const k = B.k || 1, B1 = { ...B, k: 1, headC: B.headC.clone().divideScalar(k), headR3: B.headR3.clone().divideScalar(k), headR: B.headR / k, neck: B.neck / k }, f = headShape(B.id, B1, 1).f; return (x, y, z) => f(x / k, y / k, z / k) * k; }

export class Way {
  constructor(a) {
    this.a = a; this.O = [0, 1].map(() => ({ near: false, nc: 0, cyl: new Float64Array(4 * 12), ns: 0, seg: new Float64Array(7 * 6), nw: 0, who: [] }));
    this.N = [0, 1].map(() => ({ mode: '', off: new V(), to: new V(), i: -1, best: 9, bx: new V(), at: 0, bad: 0 })); this.st = newArmState(); this.out = newArmOut();
  }
  // what is near arm j now. held: ids are not known here; a thing somebody holds is not on the table and not in W.things
  gather(j, W, A) {
    const a = this.a, B = a.B, O = this.O[j], S = a.k.sh[j], L = W && W.things, reach = a.B.reach + 0.2; O.nc = O.ns = O.nw = 0; O.back = a.sk && a.sk.back ? 0.235 * B.chairW : 0; O.rootI = a.cf.rootI;
    if (L) for (const p of L) { if (O.nc >= 12 || !(p.h > 0.03)) continue; const dx = p.x - S.x, dz = p.z - S.z; if (dx * dx + dz * dz > (reach + p.r) ** 2) continue; { const ux = A.g[0].x - S.x, uz = A.g[2].x - S.z, t = Math.max(0, Math.min(1, (dx * ux + dz * uz) / (ux * ux + uz * uz || 1))), ex = dx - ux * t, ez = dz - uz * t; if (ex * ex + ez * ez > (0.3 + p.r) ** 2 && Math.hypot(p.x - A.o.grip.x, p.z - A.o.grip.z) > 0.3) continue; }   // (nowhere near the arm as it lies, or where it goes)
      const o = O.nc * 4; O.cyl[o] = p.x; O.cyl[o + 1] = p.z; O.cyl[o + 2] = p.r; O.cyl[o + 3] = TABLE_Y + p.h; O.nc++; }
    if (W && W.actors) for (const b of W.actors) { if (!b || b === a || !b.cf) continue; const dx = b.k.hc.x - a.k.hc.x, dz = b.k.hc.z - a.k.hc.z; if (dx * dx + dz * dz > 1.1) continue; { const mx = (S.x + A.g[0].x) / 2 - b.k.hc.x, mz = (S.z + A.g[2].x) / 2 - b.k.hc.z, l = B.reach * 0.55 + b.B.shW + 0.16; if (mx * mx + mz * mz > l * l) continue; } if (O.nw < 3) O.who[O.nw++] = b; if (O.ns < 4) { const q = b.arms[this.facing(b)].out, o = O.ns++ * 7; O.seg[o] = q.E.x; O.seg[o + 1] = q.E.y; O.seg[o + 2] = q.E.z; O.seg[o + 3] = q.G.x; O.seg[o + 4] = q.G.y; O.seg[o + 5] = q.G.z; O.seg[o + 6] = b.B.armR * 0.75;
      if (b.count > 0 && b.arms[0].mode === 'hold' && O.ns < 4) { const g = b.arms[0].out, c = O.ns++ * 7; O.seg[c] = g.G.x; O.seg[c + 1] = g.G.y; O.seg[c + 2] = g.G.z; O.seg[c + 3] = g.G.x + g.Z.x * 0.17; O.seg[c + 4] = g.G.y + g.Z.y * 0.17; O.seg[c + 5] = g.G.z + g.Z.z * 0.17; O.seg[c + 6] = 0.05; } } }
    // his own other arm, for the free hand (unless it has business there)
    if (j === 1 && !CLASP.has(A.mode)) { const q = a.arms[0].out, seg = (P, Q, r) => { const o = O.ns++ * 7; O.seg[o] = P.x; O.seg[o + 1] = P.y; O.seg[o + 2] = P.z; O.seg[o + 3] = Q.x; O.seg[o + 4] = Q.y; O.seg[o + 5] = Q.z; O.seg[o + 6] = r; }; seg(q.E, q.W, B.armR * 0.72); _o.copy(q.W).addScaledVector(q.Z, 0.14 * B.handScale); seg(q.W, _o, 0.038); }
    O.lies = LIE.has(A.mode); O.near = O.nc + O.ns + O.nw > 0; return O;
  }
  facing(b) { const c = this.a.k.hc, l = b.k.sh[0], r = b.k.sh[1]; return (l.x - c.x) ** 2 + (l.z - c.z) ** 2 < (r.x - c.x) ** 2 + (r.z - c.z) ** 2 ? 0 : 1; }   // (the neighbour's arm on this side)
  // how much of the arm, its hand and what it holds would be in something, the hand at o.grip + off (his seat's frame)
  score(A, o, off, j) {
    const a = this.a, B = a.B, O = this.O[j], q = this.req || (this.req = { grip: new V(), dir: null, palm: null, pole: null, raise: false, relax: 0 }), s = this.st, u = this.out;
    a.dv('seat', off.x, 0, off.z, _x); _x.multiplyScalar(Math.hypot(off.x, off.z)); q.grip.copy(o.grip).add(_x); q.grip.y += off.y;
    q.dir = o.dir; q.palm = o.palm; q.pole = o.pole; q.raise = o.raise; q.relax = o.relax; q.wrist = o.wrist; s.has = false; s.rolled = false; s.swing = false; s.way = 0; s.Y.copy(A.st.Y); s.n.copy(A.st.n);
    IN_WAY.on = O; solveArm(B, A.side, a.k, a.cf, q, s, u, 0); IN_WAY.on = null; let d = Math.max(0, u.viol > 0 ? 0.006 : 0), sum = 0;
    const at = (p, r) => { const e = wayDepth(O, p.x, p.y, p.z, r + 0.008); sum += e; if (e > d) d = e; };
    for (let i = 0; i < 3; i++) at(_p.lerpVectors(u.S, u.E, 0.6 + 0.2 * i), B.armR); for (let i = 1; i <= 5; i++) at(_p.lerpVectors(u.E, u.W, i / 5), B.armR * 0.8 + (B.armR1 - B.armR * 0.8) * i / 5);
    if (j === 1 || a.count === 0) { const H = shapePts(A.shape || 'open', B.handScale || 1), sx = A.side > 0 ? -1 : 1; for (const i of HAND_AT) { const h = H[i]; at(_p.copy(u.W).addScaledVector(u.X, sx * h.x).addScaledVector(u.Y, h.y).addScaledVector(u.Z, h.z), h.r); } }   // (the thumb too: the middle of the hand lay clear and the thumb stood in the glass)
    else for (let i = 0; i < 3; i++) at(_p.copy(u.W).addScaledVector(u.Z, 0.05 + 0.055 * i), 0.03);
    if (A.mode === 'hold' && a.count > 0) { const n = a.slots.length, w = Math.abs(n ? a.slots[0].ang : 0) + 0.36, up = 0.205; for (const k of [-1, -0.5, 0, 0.5, 1]) for (const r of [0.05, 0.13, up]) { const an = k * w; _p.set(0, 0, 0).addScaledVector(u.Z, Math.cos(an) * r).addScaledVector(u.X, Math.sin(an) * r); if (a.needle && a.needle.on) _p.applyQuaternion(a.needle.q); at(_p.add(u.G).addScaledVector(u.Z, 0.028), k ? 0.02 : 0.004); }
      const e = ellDepth(a.k.head, B.headC, B.headR3, _p.copy(u.G).addScaledVector(u.Z, 0.23), 0.03, a.cf.headI); if (e > d) d = e; }
    if (j === 1 && A.mode !== 'hold') { const L = a.arms[0].out; for (const r of [0.03, 0.08]) { const e = 0.095 - _p.copy(u.W).addScaledVector(u.Z, r).distanceTo(L.G); if (e > d) d = e; } }   // (not under his own fist)
    { // (not where the way round his own head and trunk, actor.js avoid, would send the hand off again)
      const g = q.grip, e = Math.max(ellDepth(a.k.head, B.headC, B.headR3, g, 0.075 + (A.side > 0 && a.count > 0 ? 0.13 : 0), a.cf.headI), ellDepth(a.k.chest, B.chestC, B.chestR, g, 0.07, a.cf.chestI), ellDepth(a.k.pelvis, B.bellyC, B.bellyR, g, 0.06, a.cf.pelvisI)); if (e > d) d = e; }
    for (let i = 1; i <= 4; i++) { _p.lerpVectors(u.E, u.W, i / 4); const e = trunkIn(a, _p.x, _p.y, _p.z, B.armR * 0.55, false); sum += e; if (e > d) d = e; }
    if (u.miss > 0.05) d += 0.01;
    if (j === 1 && !o.raise) { _p.subVectors(u.E, u.S).normalize(); a.dv('seat', A.side, 0, 0, _x); d += 0.05 * Math.max(0, _p.y + 0.4) * Math.max(0, _p.dot(_x) - 0.5) * 4; }   // (nor with the elbow stuck straight out like a wing)
    return d * 60 + sum * 6;
  }
  // moves o.grip (the move's target, this frame) to a clear spot near it
  nook(A, j, o, dt) {
    const N = this.N[j], kind = NOOK[A.mode]; if (!kind || !this.O[j].near) { N.to.set(0, 0, 0); N.mode = A.mode; N.i = -1; N.stuck = false; }
    else {
      const L = kind === 2 ? FAN : REST; if (N.mode !== A.mode) { N.mode = A.mode; N.i = 0; N.best = 1e9; N.at = 0; N.first = true; }
      N.at -= dt; N.cool = (N.cool || 0) - dt; if (A.tight > 0.4 && N.i < 0 && N.cool < 0) { N.cool = 3; A.tight = 0; N.bad = 9; N.i = 0; N.best = 1e9; }
      if (N.i < 0 && N.at <= 0) { N.at = 0.4; N.bad = this.score(A, o, N.to, j); N.nbad = N.bad > OK * 60 ? (N.nbad || 0) + 1 : 0; N.home = (N.home || 0) + (N.to.lengthSq() > 1e-5 ? 1 : 0); if (N.nbad > 1 || N.home > 12) { N.home = 0; N.nbad = 0; N.i = 0; N.best = 1e9; } }
      if (N.i >= 0) {
        for (let k = 0, m = N.first && kind === 1 ? L.length : PER; k < m && N.i < L.length; k++, N.i++)   // (a resting hand's spot is known before the arm sets off: all of them at once, one frame of that arm)
        { const c = L[N.i], s = this.score(A, o, _o.set(c[0] * A.side, c[1], c[2]), j) + 2.2 * Math.hypot(c[0], c[1] * 1.1, c[2]) + (_o.distanceToSquared(N.to) < 1e-6 ? -0.12 : 0); if (s < N.best) { N.best = s; N.bx.copy(_o); } if (c[0] === 0 && c[1] === 0 && c[2] === 0 && s <= OK * 30) { N.i = L.length; break; } }
        if (N.i >= L.length) { N.i = -1; if (N.first || N.best < N.bad - 0.4 || N.bad < OK * 60) N.to.copy(N.bx); N.first = false; N.at = 0.35; N.stuck = N.best > (kind === 1 ? 0.9 : 1.5); }
        if (kind === 1 && A.fix && A.fix.w.y > 0.07) { if ((N.up = (N.up || 0) + dt) > 0.25) N.stuck = true; } else N.up = 0;   // (held up in the air over something tall: no place to rest either)
      }
    }
    const e = 1 - Math.exp(-dt * 5); N.off.lerp(N.to, e); if (N.off.lengthSq() < 1e-7) return;
    _x.set(N.off.x, 0, N.off.z); const l = _x.length(); if (l > 1e-5) { a_dv(this.a, _x); o.grip.addScaledVector(_x, l); } o.grip.y += N.off.y;
    if (kind === 1) { const r = Math.hypot(o.grip.x, o.grip.z), m = TABLE_R - 0.02; if (r > m && r < m + 0.2) { o.grip.x *= m / r; o.grip.z *= m / r; } }
  }
  // THE ARM MADE CLEAR: the elbow was picked for how it looks, the hand sent where the move wants it; whatever of the arm is still in something is moved out of it here.
  // Elbow and wrist are two points on two bones; everything along them (the arm's own thickness, the hand's joints, the cards it holds) that is in something pushes
  // them out the short way, a few rounds, the bones kept long. What it was moved by stays from frame to frame (Q) and changes at most FIX_V, so nothing twitches.
  // hold: how much less the hand gives way than the elbow (a hand at his lips or on a thing: it is where it has to be)
  clear(A, j, o, dt) {
    const a = this.a, B = a.B, O = this.O[j], u = A.out, S = u.S, Q = A.fix || (A.fix = { e: new V(), w: new V(), p: new V(), on: false }), keep = 1 - Math.min(0.5, dt * (o.lips || A.mode === 'toast' ? 22 : 4)), E = _E.copy(u.E).addScaledVector(Q.e, keep), W = _W.copy(u.W).addScaledVector(Q.w, keep), la = B.upper, lb = B.fore;
    const fan = j === 0 && a.count > 0 && A.shape === 'hold'; if (fan) W.addScaledVector(u.Z, _up(B)).addScaledVector(u.Y, _bk(B));   // (the hand that holds cards is drawn up into them: people.js GRIP)
    const exact = o.lips || EXACT.has(A.mode), wW = o.lips || A.mode === 'toast' || (a.human && HIS.has(A.mode)) ? 0 : exact ? 0.3 : 1, hs = B.handScale || 1, H = shapePts(A.shape || 'open', hs), sx = A.side > 0 ? -1 : 1, touch = o.touch || o.lips, chairback = A.mode === 'chairback' || o.raise;
    const C = O.cyl; let moved = false; const face = !o.lips && A.mode !== 'toast' && _x.copy(W).addScaledVector(u.Z, B.grip * 0.5).distanceTo(a.k.hc) < Math.max(B.headR3.x, B.headR3.y, B.headR3.z) * 1.45 + 0.16;
    const own = j === 1 && a.count > 0 && a.arms[0].mode === 'hold' && !NEARFAN.has(A.mode); let side = 1; if (own) { _fi.copy(a.fan).invert(); side = _x.copy(W).applyMatrix4(_fi).z >= 0 ? 1 : -1; }
    // the deepest thing a ball is in: its way out in _c, how deep returned. part: 0 upper arm, 1 forearm, 2 hand, 3 cards
    const deep = (p, r, part) => {
      let dd = 0; const x = p.x, y = p.y, z = p.z, put = (e, vx, vy, vz) => { dd = e; _c.set(vx, vy, vz); };
      for (let q = 0; q < O.nc; q++) {
        const c = q * 4, up = C[c + 3] + r - y; if (up <= 0 || y < TABLE_Y - 0.02) continue; const dx = x - C[c], dz = z - C[c + 1], rr = C[c + 2] + r, l2 = dx * dx + dz * dz; if (l2 >= rr * rr) continue;
        if (part >= 2 && GRAB.has(A.mode)) { const tx = o.grip.x - C[c], tz = o.grip.z - C[c + 1]; if (tx * tx + tz * tz < (C[c + 2] + 0.05) ** 2 && o.grip.y < C[c + 3] + 0.12) continue; }   // (the one he goes for)
        const l = Math.sqrt(l2) || 1e-3, sd = rr - l; if (Math.min(up, sd) <= dd) continue; if (up < sd) put(up, 0, up, 0); else put(sd, dx / l * sd, 0, dz / l * sd);
      }
      for (let q = 0; q < O.ns; q++) { const c = q * 7, G = O.seg, ux = G[c + 3] - G[c], uy = G[c + 4] - G[c + 1], uz = G[c + 5] - G[c + 2]; let t = ((x - G[c]) * ux + (y - G[c + 1]) * uy + (z - G[c + 2]) * uz) / (ux * ux + uy * uy + uz * uz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - G[c] - ux * t, dy = y - G[c + 1] - uy * t, dz = z - G[c + 2] - uz * t, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3, e = (G[c + 6] + (part === 3 ? 0 : r) - l) * 0.7; if (e > dd) put(e, dx / l * e, dy / l * e, dz / l * e); }
      for (let q = 0; q < O.nw; q++) { const b = O.who[q]; if (part === 2 && AT_HIM.has(A.mode)) continue; const e = trunkIn(b, x, y, z, r); if (e > dd) { const hd = y > b.k.hc.y - b.B.headR3.y * 1.05; _x.set(x, y, z).sub(hd ? b.k.hc : _o.setFromMatrixPosition(b.k.chest)); _x.y *= 0.25; _x.normalize(); put(e, _x.x * e, _x.y * e, _x.z * e); } }
      // himself: his trunk (not for the hand that lies on it), and the arm off his own face
      if (part === 1 || part === 3 || (part === 2 && (!touch || A.mode === 'knee') && !ON_ME.has(A.mode))) { const e = trunkIn(a, x, y, z, part === 3 ? 0.032 : part === 1 ? r * 0.85 : r * 1.18 + 0.01, part === 3 || (part === 1 && !touch)); if (e > dd) { if (part === 3) a.dv('chest', A.side * 0.5, 0, 0.85, _x); else { _o.setFromMatrixPosition(a.k.pelvis); _x.setFromMatrixPosition(a.k.chest).sub(_o).normalize(); const h = (x - _o.x) * _x.x + (y - _o.y) * _x.y + (z - _o.z) * _x.z; _x.multiplyScalar(-h).add(_c.set(x, y, z)).sub(_o); _x.y *= 0.3; _x.normalize(); }   /* (out from the line of his back: at his side it goes to the side, not into the table) */ put(e, _x.x * e, _x.y * e, _x.z * e); } }
      // (his own face as it is drawn: a wrist lifted over a bottle came down through his nose)
      if (face && (part === 1 || part === 2)) { _x.set(x, y, z).applyMatrix4(a.cf.headI); if (_x.y > -B.neck * 0.6) { const f = this.skin || (this.skin = skinOf(B)), e = r - f(_x.x, _x.y, _x.z); if (e > dd) { normalAt(f, _x.x, _x.y, _x.z, _o, 0.004); _o.transformDirection(a.k.head); put(e, _o.x * e, _o.y * e, _o.z * e); } } }
      if (part === 0) { const e = depthHead(a, x, y, z, r * 0.6); if (e > dd) { _x.set(x, y, z).sub(a.k.hc); _x.y = Math.min(0, _x.y); _x.normalize(); put(e, _x.x * e, _x.y * e, _x.z * e); } }
      if (own && part < 3) { _x.set(x, y, z).applyMatrix4(_fi); const e = r * 0.75 - _x.z * side; if (e > dd && e < 0.14) { const l = Math.hypot(_x.x, _x.y), w = Math.abs(a.slots.length ? a.slots[0].ang : 0) + 0.3, ed = Math.min(0.212 - l, (w - Math.abs(Math.atan2(-_x.x, _x.y))) * l); if (l > 0.03 && ed > (part === 2 && PINCH.has(A.mode) ? 0.03 : 0.008)) { _o.setFromMatrixColumn(a.fan, 2); put(Math.min(e, ed), _o.x * e * side, _o.y * e * side, _o.z * e * side); } } }
      // the table and its cloth: up onto it, or out past the rim
      { const rh = Math.sqrt(x * x + z * z), out = TABLE_R + 0.02 + r - rh, up = TABLE_Y + (part === 2 ? r * 0.4 : r) - y; if (out > 0 && up > 0 && y > TABLE_Y - CLOTH_DROP - r) { if (up < out && up > dd) put(up, 0, up, 0); else if (out <= up && out > dd) put(out, x / rh * out, 0, z / rh * out); } }
      if (dd > worst) worst = dd; return dd;
    };
    // the hand's joints and the cards, as they stand off the wrist
    let n = 0; const T = this.T || (this.T = Array.from({ length: 40 }, () => ({ v: new V(), r: 0, p: 2 })));
    for (const i of HAND_AT) { const h = H[i]; T[n].v.set(0, 0, 0).addScaledVector(u.X, sx * h.x).addScaledVector(u.Y, h.y).addScaledVector(u.Z, h.z); T[n].r = h.r * 0.85; T[n++].p = 2; }
    if (fan) { const w = Math.abs(a.slots.length ? a.slots[0].ang : 0) + 0.29; for (let q = 0; q < 5; q++) { const an = (q / 2 - 1) * w; for (const r of [0.06, 0.14, 0.215]) { if (r < 0.1 && q % 2) continue; T[n].v.set(0, 0, 0).addScaledVector(u.Z, Math.cos(an) * r).addScaledVector(u.X, Math.sin(an) * r); if (a.needle && a.needle.on) T[n].v.applyQuaternion(a.needle.q); T[n].v.addScaledVector(u.Z, B.grip + 0.028 - _up(B)).addScaledVector(u.Y, -_bk(B)); T[n].r = 0.006; T[n++].p = 3; } } }
    const bones = () => { _x.subVectors(E, S); let l = _x.length() || 1; E.copy(S).addScaledVector(_x, la / l); _x.subVectors(W, E); l = _x.length() || 1; const e = (l - lb) / l, sw = 1 + wW; E.addScaledVector(_x, e / sw); W.addScaledVector(_x, -e * wW / sw); };
    let worst = 0; for (let it = 0; it < 4; it++) {
      let any = false; worst = 0;
      for (let i = 0; i < 3; i++) { const t = 0.56 + 0.22 * i; _p.lerpVectors(S, E, t); if (deep(_p, B.armR * (i === 2 ? 0.88 : 0.97), i === 2 ? 1 : 0) > 1e-4) { E.addScaledVector(_c, 1 / t); any = true; } }
      for (let i = 1; i <= 4; i++) { const t = i / 4; _p.lerpVectors(E, W, t); if (deep(_p, B.armR * 0.82 + (B.armR1 - B.armR * 0.82) * t, 1) > 1e-4) { const q = 1 / ((1 - t) * (1 - t) + t * t * wW + 1e-3); E.addScaledVector(_c, Math.min(2, q * (1 - t))); W.addScaledVector(_c, Math.min(2, q * t * wW)); any = true; } }
      if (wW > 0) for (let i = 0; i < n; i++) { _p.copy(W).add(T[i].v); if (deep(_p, T[i].r, T[i].p) > 1e-4) { W.addScaledVector(_c, wW > 0.5 ? 1 : 0.4); any = true; } }
      if (chairback === false && O.back) { const m = O.rootI.elements, zl = m[2] * E.x + m[6] * E.y + m[10] * E.z + m[14], xl = m[0] * E.x + m[4] * E.y + m[8] * E.z + m[12], yl = m[1] * E.x + m[5] * E.y + m[9] * E.z + m[13], e = Math.min(CHAIR_BACK_Z + 0.02 + B.armR - zl, O.back + B.armR - Math.abs(xl), 0.95 + B.armR - yl); if (e > 0) { if (O.back + B.armR - Math.abs(xl) < CHAIR_BACK_Z + 0.02 + B.armR - zl) a.dv('seat', Math.sign(xl), 0, 0, _x); else a.dv('seat', 0, 0, 1, _x); E.addScaledVector(_x, e); any = true; } }
      if (!any) { bones(); break; } moved = true; bones();
    }
    A.tight = worst > 0.01 ? (A.tight || 0) + dt : Math.max(0, (A.tight || 0) - dt * 2);   // (s it has not fitted anywhere: sit.js puts the hand in his lap)
    // how far it was moved, no faster than FIX_V; easing home when nothing is in the way
    if (fan) W.addScaledVector(u.Z, -_up(B)).addScaledVector(u.Y, -_bk(B)); _x.subVectors(E, u.E).sub(Q.e); _o.subVectors(W, u.W).sub(Q.w); const m = FIX_V * dt, k = 1 - Math.exp(-dt * 26); _x.multiplyScalar(k); _o.multiplyScalar(k);   // (always from a little less than last time, and eased: held off a thing it stands still; let go and pushed again by turns it shivered)
    { const l = _x.length(); if (l > m) _x.multiplyScalar(m / l); } { const l = _o.length(); if (l > m) _o.multiplyScalar(m / l); } Q.e.add(_x); Q.w.add(_o);
    // the bones set exactly: the wrist where it went, the elbow on its circle nearest to where it went
    W.copy(u.W).add(Q.w); E.copy(u.E).add(Q.e); _x.subVectors(W, S); let L = _x.length(); _x.divideScalar(L || 1); L = Math.min(Math.max(L, Math.abs(la - lb) + 0.05), (la + lb) * 0.9999); W.copy(S).addScaledVector(_x, L);
    const ca = Math.min(1, Math.max(-1, (la * la + L * L - lb * lb) / (2 * la * L))); _o.subVectors(E, S); _o.addScaledVector(_x, -_o.dot(_x)); if (_o.lengthSq() < 1e-8) _o.copy(A.st.n); _o.normalize();
    // (it goes there eased, and never round to the other side in one frame)
    if (Q.on) { _c.copy(Q.p).addScaledVector(_x, -Q.p.dot(_x)); if (_c.lengthSq() > 0.01) { _c.normalize(); let an = Math.atan2(_E.crossVectors(_c, _o).dot(_x), _c.dot(_o)), lim = 3.2 * dt / Math.max(0.03, la * Math.sqrt(1 - ca * ca)); an *= 1 - Math.exp(-dt * 15); if (Math.abs(an) > lim) an = Math.sign(an) * lim; _o.copy(_c).applyAxisAngle(_x, an); } } Q.p.copy(_o); Q.on = true;
    u.E.copy(S).addScaledVector(_x, la * ca).addScaledVector(_o, la * Math.sqrt(1 - ca * ca)); u.W.copy(W); u.G.copy(W).addScaledVector(u.Z, B.grip); u.hand.setPosition(W);
  }
  // the hand as it really is (the frame it was drawn in last, at where its spring is now): every joint of its pose, against what it must not enter. It is moved
  // out by the deepest, at most 5 cm a frame, and its speed into the thing is gone; so a hand sent to a face ends on the skin, one over a bottle goes round it
  push(A, j, req, o, dt) {
    const a = this.a, O = this.O[j], C = O.cyl, B = a.B, hs = B.handScale || 1, H = shapePts(A.shape || 'open', hs), u = A.out, sx = A.side > 0 ? -1 : 1, hc = a.k.hc, Rh = Math.max(B.headR3.x, B.headR3.y, B.headR3.z), most = dt * 2.4; let left = most;
    const nearFace = Math.hypot(req.grip.x - hc.x, req.grip.y - hc.y, req.grip.z - hc.z) < Rh * 1.45 + 0.14, fan = j === 1 && a.count > 0 && a.arms[0].mode === 'hold' && A.mode !== 'task' && !NEARFAN.has(A.mode);
    if ((!O.near && !nearFace && !fan) || A.mode === 'toast' || (a.human && HIS.has(A.mode) && !nearFace)) return;   // (two glasses meet to the millimetre: drinks.js)
    const lips = o.lips ? 0.001 : 0, grabs = GRAB.has(A.mode);
    for (let it = 0; it < 2; it++) {
      let bx = 0, by = 0, bz = 0, dd = 0; const W = _w.copy(req.grip).addScaledVector(u.Z, -B.grip); const put = (e, x, y, z) => { dd = e; bx = x; by = y; bz = z; };
      let side = 0; if (fan) { _fi.copy(a.fan).invert(); side = _x.copy(W).applyMatrix4(_fi).z >= 0 ? 1 : -1; }
      for (const i of nearFace ? PUSH_AT : HAND_AT) {
        const h = H[i], r = h.r; _p.copy(W).addScaledVector(u.X, sx * h.x).addScaledVector(u.Y, h.y).addScaledVector(u.Z, h.z);
        if (O.near) {
          for (let q = 0; q < O.nc; q++) {
            const c = q * 4, tx = o.grip.x - C[c], tz = o.grip.z - C[c + 1]; if (grabs && tx * tx + tz * tz < (C[c + 2] + 0.05) ** 2 && o.grip.y < C[c + 3] + 0.12) continue;   // (he goes for that one)
            const up = C[c + 3] + r - _p.y; if (up <= 0 || _p.y < TABLE_Y - 0.05) continue; const dx = _p.x - C[c], dz = _p.z - C[c + 1], l = Math.hypot(dx, dz), rr = C[c + 2] + r; if (l >= rr) continue;
            const e = Math.min(up, rr - l); if (e <= dd) continue; if (up < (rr - l) * 1.6) put(e, 0, up, 0); else put(e, dx / (l || 1) * (rr - l), 0, dz / (l || 1) * (rr - l));
          }
        }
        if (nearFace) {
          const f = this.skin || (this.skin = skinOf(B)); _x.copy(_p).applyMatrix4(a.cf.headI); if (_x.y > -B.neck * 0.6) { const e = r - f(_x.x, _x.y, _x.z) - lips; if (e > dd) { normalAt(f, _x.x, _x.y, _x.z, _o, 0.004); _o.transformDirection(a.k.head); put(e, _o.x * e, _o.y * e, _o.z * e); } }
        }
        if (i > 1 && !o.lips) { const e = Math.max(ellDepth(a.k.chest, B.chestC, B.chestR, _p, r * 0.8 + 0.008, a.cf.chestI), ellDepth(a.k.pelvis, B.bellyC, B.bellyR, _p, r * 0.6, a.cf.pelvisI)); if (e > dd) { a.dv('chest', A.side * 0.35, 0, 1, _o); put(e, _o.x * e, _o.y * e, _o.z * e); } }
        if (fan) {
          _x.copy(_p).applyMatrix4(_fi); const e = r * 0.75 - _x.z * side; if (e > dd && e < 0.12) { const l = Math.hypot(_x.x, _x.y), n = a.slots.length, w = Math.abs(n ? a.slots[0].ang : 0) + 0.3, an = Math.abs(Math.atan2(-_x.x, _x.y)), ed = Math.min(0.212 - l, (w - an) * l); if (l > 0.03 && ed > (PINCH.has(A.mode) ? 0.03 : 0.008)) { _o.setFromMatrixColumn(a.fan, 2); put(e, _o.x * e * side, _o.y * e * side, _o.z * e * side); } }
        }
      }
      if (dd < 5e-4) break; const m = Math.min(1, left / dd); left -= dd * m; this.shift(A, req, bx * m, by * m, bz * m); if (left < 1e-5) break;
    }
  }
  shift(A, req, x, y, z) { const L = Math.hypot(x, y, z); if (L < 1e-7) return; const v = (A.g[0].v * x + A.g[1].v * y + A.g[2].v * z) / L, d = [x, y, z]; for (let i = 0; i < 3; i++) { A.g[i].x += d[i]; if (v < 0) A.g[i].v -= v * d[i] / L; } req.grip.set(A.g[0].x, A.g[1].x, A.g[2].x); }
}
function a_dv(a, v) { v.normalize(); a.dv('seat', v.x, v.y, v.z, v); return v; }
export { IN_WAY };

// ON HANDS AND KNEES (his 28 Dec 19:01 "he has to go on all fours"), on a body of gait.js: getting down, crawling, reaching for a thing on the floor with one hand and putting it away, getting up. Pure (test/house-drops.mjs).
// He bears on four spots, two knees and two hands. A spot on the floor keeps its place in the WORLD until it is lifted (as the feet in gait.js), a hand and the knee across from it go together. The hips hang over the knees by the
// length of his thighs, the shoulders over his hands by his arms, so whatever body he has, knees and palms lie on the floor. `fw` 0 on his feet .. 1 down: in between everything is a blend from a crouch, his knees first.
import * as THREE from 'three';
import { POSES } from '../../../mau-mau/src/view/youarm.js';
import { HOLD } from '../drops/grip.js';
const V = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
POSES.novcic = Float32Array.from(HOLD.pose);
export const FOURS = {
  DOWN: 0.95, UP: 0.85,             // s to get down, to get up
  V: 0.55, CYC: 0.46, DUTY: 0.62,    // m/s he crawls; m he goes while every hand and knee has moved once; how much of that each lies still
  HIPS: 0.2, HAND: 0.09,            // m his hips are behind the middle of him; his hands before his shoulders
  LIFT: 0.045,                      // m a hand comes up on its way
  LOW: 0.72,                        // his shoulders' height, of his arm's length
  GRAB: { REACH: 0.3, TAKE: 0.4, FACE: 0.68, POCKET: 0.92, END: 1.2 },   // s: the hand is at it; it is off the floor; before his face; in his pocket; the hand is back on the floor
};
const palmH = 0.037, ST = [0, 0.5, 0.45, 0.95];   // (how high a wrist is over a flat palm, hand of size 1; when each of the four goes: left knee, right knee, left hand, right hand. A hand goes a little before the knee across from it)
const kneeR = (b) => b.L.tr * 0.88 + 0.004;
// how high an ankle is when the shoe, turned by p, lies on the floor
const shoe = (p) => { let h = 0; for (const [y, z] of [[-0.085, 0.185], [-0.085, -0.055], [0.0, 0.19], [0.034, 0.05], [0.03, -0.04]]) h = Math.max(h, z * Math.sin(p) - y * Math.cos(p)); return h; };
const LIE = 3.02;
const homeOf = (b, i, x, z, o) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), sd = i % 2 ? -1 : 1, hand = i > 1, w = sd * (hand ? b.B.shW * 0.92 : Math.max(b.L.lx * 1.08, b.L.tr + 0.02)), f = -FOURS.HIPS + (hand ? b.B.l1 + b.B.shY * 0.95 + FOURS.HAND : 0.01); o.x = x + c * w + s * f; o.z = z - s * w + c * f; return o; };
const _h = { x: 0, z: 0 };
export function foursStart(b) { b.four = 0; b.fw = 0; b.grab = null; b.cw = { ph: 0, c: [0, 1, 2, 3].map(() => ({ x: 0, z: 0, y: 0, fx: 0, fz: 0, fy: 0, up: false, t: 0, due: false, air: 0, pat: 0 })), K: [new V(), new V()], A: [new V(), new V()], hy: 0, roll: 0, dip: 0, set: false }; }
// a frame of it, before the trunk is worked out. -> how deep he crouches for it
export function foursTick(b, dt, floor, does) {
  if (does && !b.fw) return 0; const on = b.four && !does ? 1 : 0; if (!on && !b.fw) { b.cw.set = false; b.grab = null; return 0; } const was = b.fw; b.fw = clamp(b.fw + (on ? dt / FOURS.DOWN : -dt / FOURS.UP), 0, 1); if (b.lw > 0.98) { b.fw = 0; b.grab = null; return 0; } const W = b.cw, C = W.c;
  if (!W.set || (b.fw < 0.35 && was < 0.35)) { for (let i = 0; i < 4; i++) { homeOf(b, i, b.x, b.z, _h); C[i].x = _h.x; C[i].z = _h.z; C[i].y = floor(_h.x, _h.z) ?? b.y; C[i].up = C[i].due = false; C[i].air = 0; } if (!W.set) { W.hy = 0; W.ph = 0.2; } W.set = true; }
  if (b.grab && ((b.grab.t += dt) > FOURS.GRAB.END || !on)) b.grab = null; const g = b.grab, gi = g ? g.arm + 2 : -1;
  if (b.fw >= 1) {
    const v = b.v, going = v > 0.06; if (going) { const p0 = W.ph; W.ph += v * dt / FOURS.CYC; for (let i = 0; i < 4; i++) if (Math.floor(p0 - ST[i]) !== Math.floor(W.ph - ST[i])) C[i].due = true; if (W.ph > 1) W.ph -= 1; }
    let any = C.some((c) => c.up), worst = -1, wd = 0.075; for (let i = 0; i < 4; i++) { homeOf(b, i, b.x, b.z, _h); const c = C[i], d = Math.hypot(c.x - _h.x, c.z - _h.z), pair = C[i > 1 ? 5 - i : i ^ 1]; if (i !== gi && !c.up && !pair.up && (c.due || d > 0.24)) { lift(c, v); any = true; } else if (!going && !any && i !== gi && !c.up && d > wd) { wd = d; worst = i; } } if (worst >= 0) lift(C[worst], 0);
    for (let i = 0; i < 4; i++) { const c = C[i]; if (i === gi) { c.up = false; homeOf(b, i, b.x, b.z, _h); c.x = _h.x; c.z = _h.z; c.y = floor(c.x, c.z) ?? b.y; continue; } if (!c.up) { c.air = 0; continue; } const dur = c.dur; c.t = Math.min(1, c.t + dt / dur); const ahead = (1 - c.t) * dur + FOURS.DUTY * FOURS.CYC / Math.max(v, 0.3) * 0.5; homeOf(b, i, b.x + b.vx * ahead, b.z + b.vz * ahead, _h); const e = ease(c.t), ty = floor(_h.x, _h.z) ?? b.y; c.x = mix(c.fx, _h.x, e); c.z = mix(c.fz, _h.z, e); c.air = Math.sin(PI * c.t); c.y = mix(c.fy, ty, e) + Math.abs(ty - c.fy) * 0.5 * c.air; if (c.t >= 1) { c.up = false; c.air = 0; c.y = ty; c.pat = 1; } }
  } else if (on && was < 0.62 && b.fw >= 0.62) C[0].pat = C[1].pat = 2; else if (on && was < 0.93 && b.fw >= 0.93) C[2].pat = C[3].pat = 1;
  return on || b.fw > 0.42 ? 1 : 0;
}
const lift = (c, v) => { c.dur = v > 0.06 ? clamp((1 - FOURS.DUTY) * FOURS.CYC / v, 0.24, 0.42) : 0.28; c.up = true; c.due = false; c.t = 0; c.fx = c.x; c.fz = c.z; c.fy = c.y; };
const _m = new M4(), _m2 = new M4(), _P = new M4(), _C = new M4(), _N = new M4(), _H = new M4(), q1 = new Q(), q2 = new Q(), one = new V(1, 1, 1), p1 = new V(), p2 = new V(), H = [new V(), new V()], _a = new V(), _b = new V(), _c = new V(), _d = new V(), pa = new V(), pb = new V(), W1 = new V(), Z1 = new V(), Y1 = new V(), T1 = new V();
const slerp = (m, to, w, at) => { q1.setFromRotationMatrix(m); q2.setFromRotationMatrix(to); m.compose(at, q1.slerp(q2, w), one); };
const turned = (o, yaw, roll, pitch) => o.makeRotationY(yaw).multiply(_m.makeRotationZ(roll)).multiply(_m.makeRotationX(pitch));
// hips, chest, neck and head: over solveBody's
export function foursTrunk(b, dt) {
  const k = b.k, B = b.B, L = b.L, W = b.cw, C = W.c, w = ease(b.fw / 0.86), s = Math.sin(b.yaw), c = Math.cos(b.yaw), kr = kneeR(b), th = L.thigh * 0.999, g = b.grab, G = FOURS.GRAB, br = Math.sin(b.T * 1.7);
  const dip = g ? ease(g.t / G.REACH) * (1 - ease((g.t - G.TAKE) / (G.FACE - G.TAKE))) * (g.low ?? 1) : 0; W.dip = dip;
  // the shoulders' height over his palms, the slope of his back from it
  const arm = B.upper + B.fore, hf = (C[2].y - 0) * 0.5 + C[3].y * 0.5 - 0, hs = hf + palmH * (B.handScale || 1) + arm * (FOURS.LOW - 0.2 * dip) - 0.012 * Math.max(C[2].air, C[3].air) + br * 0.003;
  const need = (i) => { const q = C[i], d = Math.hypot(q.x - H[i].x, q.z - H[i].z); return q.y + kr + LIFTK * q.air + Math.sqrt(Math.max(0.02, th * th - d * d)) - H[i].y; };
  let roll = W.roll; const base = 0.12; let y = W.hy ? b.y + W.hy : b.y + kr + th; for (let n = 0; n < 4; n++) { turned(_P, b.yaw, roll, PI / 2 - base).setPosition(b.x - s * FOURS.HIPS, y, b.z - c * FOURS.HIPS); for (const i of [0, 1]) H[i].set((i ? -1 : 1) * L.lx, -L.drop, 0).applyMatrix4(_P); const a = need(0), e = need(1); roll = clamp(roll + Math.atan((a - e) / (2 * L.lx)) * 0.9, -0.2, 0.2); y += (a + e) / 2; }
  { const q = dt > 0 && W.hy ? 1 - Math.exp(-dt * 40) : 1; W.hy = W.hy ? W.hy + (y - b.y - W.hy) * q : y - b.y; W.roll += (roll - W.roll) * q; y = b.y + W.hy; roll = W.roll; }
  turned(_P, b.yaw, roll, PI / 2 - base).setPosition(b.x - s * FOURS.HIPS, y, b.z - c * FOURS.HIPS); p1.set(0, B.l1, 0).applyMatrix4(_P); const up = clamp(Math.asin(clamp((hs - p1.y) / B.shY, -0.4, 0.75)), -0.3, 0.8), side = 0.05 * (C[2].air - C[3].air) - roll * 0.6 + (g ? (g.arm ? 1 : -1) * 0.16 * dip : 0);
  turned(_C, b.yaw + 0.05 * (C[3].air - C[2].air) + (g ? (g.arm ? 1 : -1) * 0.2 * dip : 0), side, PI / 2 - up).setPosition(p1);
  // his head: up, looking where he looks as far as a neck goes
  const hy = clamp(b.p.hYaw, -1.05, 1.05), hp = clamp(b.nod * 0.8 + 0.1, 0.06 - Math.min(0, up - 0.25), 1.05); p1.copy(B.neckBase).applyMatrix4(_C); turned(_H, b.yaw + hy, -b.p.hRoll * 0.6 + roll * 0.3, hp); q1.setFromRotationMatrix(_C); q2.setFromRotationMatrix(_H); _N.compose(p1, q1.slerp(q2, 0.38), one); p1.set(0, B.neck, 0).applyMatrix4(_N); _H.setPosition(p1);
  // from the crouch he is in to this
  const mixIn = (m, to, at) => slerp(m, to, w, at); p1.setFromMatrixPosition(k.pelvis); p2.setFromMatrixPosition(_P); p1.lerp(p2, w); mixIn(k.pelvis, _P, p1); p1.set(0, B.l1, 0).applyMatrix4(k.pelvis); mixIn(k.chest, _C, p1); p1.copy(B.neckBase).applyMatrix4(k.chest); mixIn(k.neck, _N, p1); p1.set(0, B.neck, 0).applyMatrix4(k.neck); mixIn(k.head, _H, p1);
  k.sh[0].set(B.shW, B.shY, B.shZ).applyMatrix4(k.chest); k.sh[1].set(-B.shW, B.shY, B.shZ).applyMatrix4(k.chest); k.hc.copy(B.headC).applyMatrix4(k.head); k.body.copy(k.pelvis).multiply(_m.makeTranslation(0, -B.hipY, 0)); k.root.copy(k.body); k.seat.copy(k.body); k.chair.copy(k.body);
}
const LIFTK = 0.022;   // (a knee is hardly lifted: it is dragged)
const dirOf = (A, K, E, o) => { _a.subVectors(E, A).normalize(); o.subVectors(K, A); o.addScaledVector(_a, -o.dot(_a)); return o.lengthSq() > 1e-10 ? o.normalize() : o.set(0, -1, 0); };
function bend(A, E, pole, l1, l2, out) { _a.subVectors(E, A); let d = _a.length() || 1e-6; _a.divideScalar(d); const m = clamp(d, Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.998); if (m !== d) { E.copy(A).addScaledVector(_a, m); d = m; } pole.addScaledVector(_a, -pole.dot(_a)); if (pole.lengthSq() < 1e-8) pole.set(0, 1, 0.01).addScaledVector(_a, -_a.y); pole.normalize(); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); return out.copy(A).addScaledVector(_a, l1 * c).addScaledVector(pole, l1 * Math.sqrt(1 - c * c)); }
// a leg, over gait.js leg(): the knee on its spot, the shin behind it, the shoe on its instep
export function foursLeg(b, l, floor) {
  const L = b.L, W = b.cw, i = l.side > 0 ? 0 : 1, C = W.c[i], s = Math.sin(b.yaw), c = Math.cos(b.yaw), q = ease((b.fw - 0.12) / 0.8), HP = l.hipP, K = W.K[i], A = W.A[i], ky = C.y + kneeR(b) + LIFTK * C.air;
  K.set(C.x, ky, C.z); { _a.subVectors(K, HP); const d = _a.length() || 1, m = clamp(d, L.thigh - 0.05, L.thigh + 0.022); if (m !== d) K.copy(HP).addScaledVector(_a, m / d); W.miss = Math.max(W.miss || 0, Math.abs(d - m)); }   // (on its spot to the millimetre; the skin round the knee takes up the centimetre that a stiff thigh leaves)
  { const o = l.side * 0.05, bx = -(s + c * -o), bz = -(c + s * o), n = Math.hypot(bx, bz); A.set(K.x + bx / n * L.shin, 0, K.z + bz / n * L.shin); const ay = (floor(A.x, A.z) ?? C.y) + shoe(LIE) + 0.02 * C.air, dy = clamp(ay - K.y, -L.shin * 0.7, L.shin * 0.7), h = Math.sqrt(L.shin * L.shin - dy * dy); A.set(K.x + bx / n * h, K.y + dy, K.z + bz / n * h); }
  if (q >= 1) { l.knee.copy(K); l.ank.copy(A); l.pitch = LIE; dirOf(HP, K, A, pa); } else {
    dirOf(HP, l.knee, l.ank, pa); dirOf(HP, K, A, pb); pa.lerp(pb, q); const p = mix(l.pitch, LIE, q), gy = mix(floor(l.ank.x, l.ank.z) ?? b.y, floor(A.x, A.z) ?? b.y, q); l.ank.lerp(A, q); l.ank.y = mix(Math.max(l.ank.y, gy + shoe(p)), A.y, ease((q - 0.9) / 0.1)); l.pitch = p; bend(HP, l.ank, pa, L.thigh, L.shin, l.knee); const lo = (floor(l.knee.x, l.knee.z) ?? b.y) + kneeR(b) - 0.008; for (let n = 0; n < 20 && l.knee.y < lo; n++) { l.ank.y += 0.008; pa.y += 0.15; bend(HP, l.ank, pa, L.thigh, L.shin, l.knee); } }
  const bone = (m, a, e) => { _a.subVectors(a, e).normalize(); _b.copy(pa).addScaledVector(_a, -pa.dot(_a)).normalize(); _c.crossVectors(_a, _b); m.makeBasis(_c, _a, _b).setPosition(a); }; bone(l.th, HP, l.knee); bone(l.sh, l.knee, l.ank);
  const yaw = l.yaw + wrap(b.yaw - l.side * 0.05 - l.yaw) * q, sn = Math.sin(yaw), cs = Math.cos(yaw), p = l.pitch; _a.set(0, Math.cos(p), 0).addScaledVector(_b.set(sn, 0, cs), Math.sin(p)); _b.set(sn, 0, cs).multiplyScalar(Math.cos(p)); _b.y = -Math.sin(p); _c.crossVectors(_a, _b); l.ft.makeBasis(_c, _a, _b).setPosition(l.ank);
}
// an arm, over gait.js armsStep(): the palm on its spot; or at the thing on the floor, before his face, at his pocket
export function foursArm(b, a, floor) {
  const o = a.out, B = b.B, i = a.side > 0 ? 0 : 1, sd = a.side, C = b.cw.c[i + 2], hk = B.handScale || 1, s = Math.sin(b.yaw), c = Math.cos(b.yaw), q = ease((b.fw - 0.28) / 0.68), g = b.grab && b.grab.arm === i ? b.grab : null, R = (x, y, z, v) => v.set(c * x + s * z, y, -s * x + c * z);
  o.S.copy(b.k.sh[i]); W1.set(C.x, C.y + palmH * hk + FOURS.LIFT * C.air, C.z); R(sd * 0.12, -0.25 * C.air, 1, Z1).normalize(); Y1.set(0, 1, 0); R(sd * 0.62, 0.12, -0.8, pb); let shape = C.air > 0.3 ? 'rest' : 'flat';
  if (g) { // reach, take, look at it, put it away, back to the floor
    const G = FOURS.GRAB, t = g.t, y = g.at[1], at = (k0, k1) => ease((t - k0) / (k1 - k0)); { const u = at(0, G.REACH) * (1 - at(G.POCKET, G.END)); R(-sd * 0.12, -0.93, 0.36, _d).normalize(); R(sd * 0.1, 0.36, 0.93, _c); const f = at(G.TAKE, G.FACE), p = at(G.FACE + 0.06, G.POCKET);
      grip(hk, sd, _d, _c, T1.set(g.at[0], y + 0.02 * hk, g.at[2]), p1);                                                         // (his wrist when the coin is between his fingers where it lies)
      if (b.mine) { const y1 = b.yaw + b.look, n = clamp(b.nod, -0.3, 1.1), h = Math.cos(n) * 0.4; p2.set(b.eye.x + Math.sin(y1) * h + c * sd * 0.07, b.eye.y - Math.sin(n) * 0.4 - 0.05 * Math.cos(n), b.eye.z + Math.cos(y1) * h - s * sd * 0.07); } else { p2.copy(b.k.hc); R(-sd * 0.03, 0, 0.27, _a); p2.add(_a); p2.y -= 0.1; } p1.y += 0.05 * Math.sin(PI * f) ; p1.lerp(p2, f); R(-sd * 0.5, 0.5, 0.55, _a).normalize(); _d.lerp(_a, f).normalize(); R(sd * 0.3, 0.55, 0.75, _a); _c.lerp(_a, f);
      p2.set(-sd * 0.02 + sd * 0.05, B.l2 * 0.75, B.chestD + 0.1 * hk).applyMatrix4(b.k.chest); p1.lerp(p2, p); R(-sd * 0.85, 0.25, 0.1, _a).normalize(); _d.lerp(_a, p).normalize(); R(0, -0.2, 1, _a); _c.lerp(_a, p);
      W1.y += 0.05 * Math.sin(PI * clamp(u, 0, 1)); W1.lerp(p1, u); Z1.lerp(_d, u).normalize(); Y1.lerp(_c, u); if (u > 0.35) shape = 'novcic'; pb.lerp(R(sd * 0.95, -0.45, -0.15, _a), at(0, 0.3) * (1 - at(G.POCKET, G.END))); }
    g.k = t; }
  if (q < 1) { dirOf(o.S, o.E, o.W, pa); pa.lerp(pb, q); o.W.lerp(W1, q); const lo = (floor(o.W.x, o.W.z) ?? b.y) + palmH * hk; if (o.W.y < lo) o.W.y = lo; o.Z.lerp(Z1, q).normalize(); o.Y.lerp(Y1, q); } else { pa.copy(pb); o.W.copy(W1); o.Z.copy(Z1); o.Y.copy(Y1); }
  bend(o.S, o.W, pa, B.upper, B.fore, o.E); { const lo = (floor(o.E.x, o.E.z) ?? b.y) + B.armR * 0.9; for (let n = 0; n < 6 && o.E.y < lo; n++) { pa.y += 0.5; bend(o.S, o.W, pa, B.upper, B.fore, o.E); } }
  o.Y.addScaledVector(o.Z, -o.Y.dot(o.Z)); if (o.Y.lengthSq() < 1e-6) o.Y.set(0, 1, 0); o.Y.normalize(); o.X.crossVectors(o.Y, o.Z).normalize(); o.Y.crossVectors(o.Z, o.X); o.hand.makeBasis(o.X, o.Y, o.Z).setPosition(o.W); if (q > 0.45) a.shape = shape;
}
// where a wrist has to be for the coin's middle to be at `at` (it lies flat till the fingers close, index.js frame tips it up between them): Z, Y how the hand is turned (Y is made square to Z)
const gx = new V(), gy = new V(); function grip(k, side, Z, Y, at, out) { gy.copy(Y).addScaledVector(Z, -Y.dot(Z)).normalize(); gx.crossVectors(gy, Z).normalize(); const h = HOLD.at; Y.copy(gy); return out.copy(at).addScaledVector(gx, side * h[0] * k).addScaledVector(gy, -h[1] * k).addScaledVector(Z, -h[2] * k); }
// the coin in that hand: its middle and the way its face looks
export function coinIn(b, i, pos, face) { const o = b.arms[i].out, k = b.B.handScale || 1, sg = i ? 1 : -1, h = HOLD.at, f = HOLD.face; pos.copy(o.W).addScaledVector(o.X, sg * h[0] * k).addScaledVector(o.Y, h[1] * k).addScaledVector(o.Z, h[2] * k); face.set(0, 0, 0).addScaledVector(o.X, sg * f[0]).addScaledVector(o.Y, f[1]).addScaledVector(o.Z, f[2]).normalize(); return pos; }
// how far from the middle of him a thing on the floor may lie for his hand to be at it, and with which hand. yaw: how he kneels. -> { arm, d } or null
export function reach(B, x, z, yaw, tx, tz) { const s = Math.sin(yaw), c = Math.cos(yaw), dx = tx - x, dz = tz - z, f = dx * s + dz * c, l = dx * c - dz * s, sf = -FOURS.HIPS + B.l1 + B.shY * 0.95, arm = l > 0 ? 0 : 1, d = Math.hypot(f - sf, Math.abs(l) - B.shW); return f > sf - 0.12 && d < (B.upper + B.fore) * 0.84 ? { arm, d } : null; }
// WHERE HE FITS on hands and knees: he is as long as he is. Before and behind his middle he is kept off what is there too, his head last (it is what he sees with). free(p, r): pushes p out of what is in the way of something r wide
export const LONG = [[-0.48, 0.08], [-0.2, 0.17], [0.42, 0.14]];
export function fitFours(p, yaw, free, k = 1) { const s = Math.sin(yaw), c = Math.cos(yaw); for (let n = 0; n < 2; n++) for (const [f, r] of LONG) { const q = { x: p.x + s * f * k, z: p.z + c * f * k }, X = q.x, Z = q.z; free(q, r); p.x += clamp(q.x - X, -0.05, 0.05); p.z += clamp(q.z - Z, -0.05, 0.05); } }

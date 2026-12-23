// A BODY AT THE TABLE, for him and for everybody who sees him: he sits cross-legged on his cushion, bends as far as his arm needs to get his fingers to that very field, and his head
// turns where he really looks. The trunk, the head and the arms are gait.js / Mau Mau's rig; here is only where they go. Used through a use's `does` (kind 'seat', with `pose` and `arm`).
import * as THREE from 'three';
import { solveBody, newSkel, newPose } from '../../../../../mau-mau/src/view/rig.js';
import { handBones, handPoint } from '../../../../../mau-mau/src/view/hand-rig.js';
import { POSES, poseOf } from '../../../../../mau-mau/src/view/youarm.js';
import { TABLE, SEATS, mine, spot as out } from './seats.js';
import { palmAt } from './hand.js';
const V = THREE.Vector3, M4 = THREE.Matrix4, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
// fingertips on something small, straighter than the card hand's pinch so the thing they hold is seen past them; and the same hand open over it (fitted on the bones: the pads 13 and 45 mm apart)
POSES.tip = Float32Array.from([0.76,0.46,0.18,0.82,0.54,0.2,1,0.85,0.4,1.12,0.95,0.5,0.12,-0.087,0.561,-3.055,-0.005,-0.606]); POSES.tipo = Float32Array.from([0.7,0.42,0.18,0.76,0.48,0.2,0.95,0.8,0.4,1.08,0.95,0.5,0.12,-0.009,0.968,-3.057,-0.171,-0.035]);
const GRIPS = new Map(), gripOf = (shape, k) => { const key = shape + k.toFixed(4); let g = GRIPS.get(key); if (!g) { g = shape === 'flat' ? new V(0, -0.018 * k, 0.07 * k) : handPoint(handBones(poseOf(shape), k), shape === 'fist' ? 'index' : 'pinch', k, new V()).clone(); GRIPS.set(key, g); } return g; };
const _t = [0, 0], _a = [0, 0], S1 = new M4(), K = newSkel(), P = newPose(), S0 = new M4(), W = new V(), Z = new V(), Y = new V(), X = new V(), A = new V(), D = new V(), E = new V(), F = new V(), Q = new V(), G = new V(), UP = new V(0, 1, 0);
const IN = 0.3;             // rad: the hand comes in a little from his right, so he sees past it
export const WRIST = 0.8;   // a hand bends off its forearm so far at most (gait.js stops it at 0.87)
// where the wrist must be and how the hand lies so its grip is at T: from a shoulder S. pitch: how steep the fingers point down
function wrist(B, S, T, g, pitch, side, W, Z, Y) {
  D.subVectors(T, S); D.y = 0; const l = D.length() || 1; D.divideScalar(l); { const c = Math.cos(IN), n = Math.sin(IN), x = D.x, z = D.z; D.x = x * c + z * n; D.z = z * c - x * n; } X.set(D.z, 0, -D.x);           // ahead of the shoulder, and its left
  const n = 7; let p = pitch; for (let q = 0; q < n; q++) {
    Z.copy(D).multiplyScalar(Math.cos(p)).addScaledVector(UP, -Math.sin(p)); Y.copy(D).multiplyScalar(Math.sin(p)).addScaledVector(UP, Math.cos(p)); G.crossVectors(Y, Z);
    W.copy(T).addScaledVector(G, -g.x).addScaledVector(Y, -g.y).addScaledVector(Z, -g.z);
    elbow(B, S, W, side, E); F.subVectors(W, E).normalize(); const fp = Math.asin(clamp(-F.y, -1, 1)), fd = F.angleTo(Z); if (fd < WRIST) break; p = mix(p, fp, Math.min(1, (fd - WRIST) / Math.max(0.05, fd) + 0.12));   // (too much for a wrist: the hand comes nearer the forearm)
  } return W;
}
function pole(side, o) { return o.copy(X).multiplyScalar(side * 0.75).addScaledVector(UP, -0.55).addScaledVector(D, -0.25).normalize(); }
function elbow(B, S, W, side, o) { A.subVectors(W, S); let d = A.length(); A.normalize(); d = clamp(d, Math.abs(B.upper - B.fore) + 0.09, (B.upper + B.fore) * 0.998); pole(side, Q); Q.addScaledVector(A, -Q.dot(A)).normalize(); const c = clamp((B.upper ** 2 + d * d - B.fore ** 2) / (2 * B.upper * d), -1, 1); return o.copy(S).addScaledVector(A, B.upper * c).addScaledVector(Q, B.upper * Math.sqrt(1 - c * c)); }

const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// the head: exactly where he looks (yaw, pitch of the house), as far as a neck goes, whatever his back does. S: where the body stands
export function aim(b, p, S, yaw, pitch) {
  const B = b.B, gy = b.yaw + clamp(wrap(yaw - b.yaw), -1.7, 1.7), gp = clamp(pitch, -1.45, 1.2); A.set(Math.sin(gy) * Math.cos(gp), Math.sin(gp), Math.cos(gy) * Math.cos(gp)); p.hRoll = p.hYaw = p.hPitch = 0; solveBody(B, S, p, K); S1.copy(K.chest).invert(); const dir = (v, o) => { v.transformDirection(S1); o[0] = Math.atan2(v.x, v.z); o[1] = -Math.asin(clamp(v.y, -1, 1)); }; dir(A, _t); p.hYaw = clamp(_t[0], -1.6, 1.6); p.hPitch = clamp(_t[1], -1.35, 1.1);
  for (let n = 0; n < 3; n++) { solveBody(B, S, p, K); dir(D.setFromMatrixColumn(K.head, 2), _a); p.hYaw = clamp(p.hYaw + wrap(_t[0] - _a[0]), -1.6, 1.6); p.hPitch = clamp(p.hPitch + _t[1] - _a[1], -1.35, 1.1); }
}
export class Sitter {
  // r: the room (plan.js); s: the seat. H: what his hand does now, set by whoever knows: { x, z (the table's), h, L (leant in), sh (shaking), shut (fingers closed), palm (s since a slam), yaw, pitch (the gaze, the house's), t }
  constructor(r, s) { this.r = r; this.s = s; const q = SEATS[s], p = out(r, q.x, q.z); this.x = p[0]; this.z = p[1]; this.yaw = wrap(q.yaw + r.yaw); this.y = r.y + TABLE.pit; this.top = this.y + TABLE.top; this.H = { x: 0, z: 0, h: 0.05, L: 0, sh: 0, shut: 0, palm: 9, yaw: this.yaw, pitch: -0.3, on: 0 }; this.fun = null; this.lean = 0; this.twist = 0; this.zed = 0; this.T = new V(); this.miss = 0;
    this.does = { kind: 'seat', x: this.x, y: this.y, z: this.z, yaw: this.yaw, h: TABLE.cushion, table: TABLE.top, cards: 0, cross: true, pose: (b, p) => this.pose(b, p), arm: (b, a, i, g, rt) => this.arm(b, a, i, g, rt) }; }
  // where the fingertips are, in the house
  tip(o) { const p = out(this.r, this.H.x, this.H.z), k = palmAt(this.H.palm); return o.set(p[0], this.top + mix(this.H.h, 0.012, k), p[1]); }
  shape() { const H = this.H; return H.palm < 0.7 ? 'flat' : H.sh > 0.12 ? 'fist' : H.shut > 0.5 ? 'tip' : 'tipo'; }
  grip(B, sh) { return sh === 'flat' ? gripOf('flat', B.handScale || 1) : gripOf('tip', B.handScale || 1); }
  pitchOf(sh) { return sh === 'flat' ? 0.12 : 0.42; }
  pose(b, p) {
    if (b.sit < 0.5) return; const B = b.B, H = this.H, busy = b.sg && b.sg.g !== 'shove', q = this.tip(this.T); const [u, f] = mine(this.s, H.x, H.z);
    S0.makeRotationY(b.yaw).setPosition(this.x, this.y + TABLE.cushion + 0.08 - B.hipY, this.z);
    // the least he has to bend: his shoulder near enough for the wrist
    const reach = (B.upper + B.fore) * 0.955, tw = clamp(0.1 + 0.42 * clamp(-u + 0.1, -0.2, 0.55) + 0.3 * clamp(f, 0, 0.4), -0.05, 0.6), sh = this.shape(), g = this.grip(B, sh), pt = this.pitchOf(sh);
    Object.assign(P, { x: 0, z: 0, bounce: 0, tilt: 0, rise: 0, side: 0, shrugL: 0, shrugR: 0, breath: p.breath, hYaw: 0, hPitch: 0, hRoll: 0 });
    // he bends, and for what is far he comes up off his cushion and over the table's edge
    const L0 = 0.08 + 0.16 * H.L, way = (L, o) => { const q = clamp((L - 0.55) / 0.8, 0, 1); o.lean = Math.min(L, 0.55 + 0.6 * q) - B.leanRest; o.z = 0.3 * q; o.bounce = 0.16 * q; o.shrugR = 0.025 * q; };
    const need = (L) => { way(L, P); P.twist = tw; solveBody(B, S0, P, K); wrist(B, K.sh[1], q, g, pt, -1, W, Z, Y); return W.distanceTo(K.sh[1]) - reach; };
    let L = L0; if (!busy) { let e = need(L), l0 = L, e0 = e; while (e > 0 && L < 1.35) { l0 = L; e0 = e; L += 0.12; e = need(L); } if (e <= 0 && e0 > 0) L = l0 + (L - l0) * e0 / (e0 - e) + 0.004; }
    const dt = Math.min(0.1, Math.max(0, b.T - (this.bT ?? b.T))), k = this.bT == null ? 1 : 1 - Math.exp(-dt * 16); this.bT = b.T; this.lean += (L - this.lean) * (L > this.lean ? Math.max(k, 0.5 * (dt > 0)) : k * 0.6); this.twist += ((busy ? 0 : tw) - this.twist) * k;
    way(this.lean, p); p.twist = this.twist; p.side = 0;
    // somebody was caught: whoever isn't in it laughs, leaning back and shaking; the one who eats it sinks. fun: { t, dur, k 'laugh' | 'sink', size, at (whom he points at, or null) }
    const J = this.fun; if (J) { J.t += dt; const e = smooth(J.t / 0.18) * smooth((J.dur - J.t) / 0.4), z = J.size; if (J.t >= J.dur) this.fun = null; else if (J.k === 'sink') { p.lean += 0.26 * z * e; p.bounce -= 0.05 * z * e; p.shrugL = (p.shrugL || 0) + 0.035 * z * e; p.shrugR = (p.shrugR || 0) + 0.035 * z * e; } else { const q = Math.abs(Math.sin(J.t * (15 + this.s))); p.lean += (-0.16 * z + 0.05 * q) * e; p.bounce += 0.016 * q * z * e; p.shrugL = (p.shrugL || 0) + 0.03 * q * z * e; p.shrugR = (p.shrugR || 0) + 0.03 * q * z * e; } }
    aim(b, p, S0, H.yaw, H.pitch);
  }
  arm(b, a, i, g, rt) {
    if (b.sit < 0.5) return null; if (b.sg && b.sg.g !== 'shove' && (i === 1 || b.sg.g === 'clap')) return undefined;   // (a sign goes first)
    const B = b.B, H = this.H, S = b.k.sh[i]; g.on = 1;
    if (i === 0 && this.fun && this.fun.at && this.fun.t > 0.25 && this.fun.t < this.fun.dur - 0.45) { D.subVectors(this.fun.at, S); D.y += 0.12; D.normalize(); const j = 0.05 * Math.sin(this.fun.t * 9); g.W.copy(S).addScaledVector(D, (B.upper + B.fore) * 0.74 + j); g.W.y = Math.max(g.W.y, this.top + 0.16); g.Z.copy(D); g.Y.set(0, 1, 0).addScaledVector(D, -D.y).normalize(); g.pole.set(0.8, -0.6, -0.2).applyMatrix4(rt); g.shape = 'point'; return g; }
    if (i === 0) { const [uu, ff] = [-0.235, -0.445 + 0.05 * H.L], q = SEATS[this.s], p = out(this.r, uu * q.rx + ff * q.fx, uu * q.rz + ff * q.fz); g.W.set(p[0], this.top + B.armR1 + 0.012, p[1]); g.Z.set(0.55, -0.05, 0.8).applyMatrix4(rt).normalize(); g.Z.x *= 1; g.Y.set(0, 1, 0.1).applyMatrix4(rt).normalize(); { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); g.Z.set(s * 0.85 - c * 0.5, -0.05, c * 0.85 + s * 0.5).normalize(); } g.pole.set(0.7, -0.6, -0.2).applyMatrix4(rt); g.shape = 'rest'; return g; }   // the left one lies at the table's edge
    const sh = this.shape(), gr = this.grip(B, sh); this.tip(this.T); if (sh === 'fist') this.T.y += 0.02 + 0.02 * Math.sin(b.T * 34) * H.sh;
    wrist(B, S, this.T, gr, this.pitchOf(sh), -1, W, Z, Y); this.miss = Math.max(0, W.distanceTo(S) - (B.upper + B.fore) * 0.998); g.W.copy(W); g.Z.copy(Z); g.Y.copy(Y); pole(-1, g.pole); g.shape = sh; return g;
  }
}
// how far the fingertips of a drawn body are from where they should be (the check)
export function tipOf(b, shape, o = new V()) { const u = b.arms[1].out, g = gripOf(shape === 'flat' ? 'flat' : 'tip', b.B.handScale || 1); return o.copy(u.W).addScaledVector(u.X, g.x).addScaledVector(u.Y, g.y).addScaledVector(u.Z, g.z); }

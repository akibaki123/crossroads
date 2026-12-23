// THE ONE WITH THE CUE, for him and for everybody who sees him: bent over the wood as far as his arms need, his left hand flat on the cloth with the cue in the groove between thumb and finger, his right one round it,
// his head over the cue. Upright, waiting: the cue stands beside him, its end on the floor. The trunk, the head and the arms are gait.js and Mau Mau's rig; here is only where they go.
import * as THREE from 'three';
import { solveBody, newSkel, newPose } from '../../../../../mau-mau/src/view/rig.js';
import { handBones, FING, THUMB } from '../../../../../mau-mau/src/view/hand-rig.js';
import { POSES, poseOf } from '../../../../../mau-mau/src/view/youarm.js';
import { aim } from '../../igre/table/body.js';
import { CUE } from './hand.js';
import { cueR } from './stance.js';
const V = THREE.Vector3, M4 = THREE.Matrix4, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// the bridge: fingers spread and a little arched, their tips on the cloth, the thumb up along the finger
POSES.most = Float32Array.from([-0.06, 0.22, 0.12, -0.08, 0.22, 0.12, -0.06, 0.2, 0.12, -0.02, 0.18, 0.12, 1.9, 0.41, -0.392, -1.9, 0.027, 0.4]);
const YAW = 0.42, _v = new V(), _w = new V();
// the round parts a hand is made of (the hand's own frame): [ax ay az bx by bz r] for every bone, and the palm
export function partsOf(pose, k = 1) { const B = handBones(poseOf(pose), k), L = [], bone = (b, D, j) => { const m = B[b + j].elements, r = (D.r[j] + D.r[j + 1]) / 2 * k; _v.set(0, 0, 0).applyMatrix4(B[b + j]); _w.set(0, 0, D.l[j] * k).applyMatrix4(B[b + j]); void m; L.push([_v.x, _v.y, _v.z, _w.x, _w.y, _w.z, r, b]); }; for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) bone(1 + f * 3, FING[f], j); for (let j = 0; j < 3; j++) bone(13, THUMB, j); for (const [a, r] of [[0.024, 0.0165], [0, 0.0165], [-0.022, 0.0155]]) L.push([a * k, -0.002 * k, 0.012 * k, a * 1.1 * k, 0, 0.085 * k, r * k, 0]); return L; }
// a rod lies in the groove: for every place across the hand how low it can lie on all those parts; the lowest between finger and thumb. rod: its direction (yaw off the hand's Z away from the thumb, e up), r its radius
const near = (p, o, d) => { // the smallest gap between the line o + d t and the part's segment (its own radius off)
  let m = 9; for (let i = 0; i <= 6; i++) { const u = i / 6, x = p[0] + (p[3] - p[0]) * u - o[0], y = p[1] + (p[4] - p[1]) * u - o[1], z = p[2] + (p[5] - p[2]) * u - o[2], t = x * d[0] + y * d[1] + z * d[2], l = Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - p[6]; if (l < m) m = l; } return m; };
export function groove(pose, k, yaw = 0.42, r = 0.0078, pitch = 0.03) {
  const L = partsOf(pose, k), c = Math.cos(pitch), n = Math.sin(pitch), T = L.map((p) => { const f = (y, z) => [y * c - z * n, y * n + z * c]; const [ay, az] = f(p[1], p[2]), [by, bz] = f(p[4], p[5]); return [p[0], ay, az, p[3], by, bz, p[6], p[7]]; });   // (the hand as it lies: its fingers point down by `pitch`)
  const low = Math.min(...T.map((p) => Math.min(p[1], p[4]) - p[6])), z0 = 0.085 * k, d = [-Math.sin(yaw), 0, Math.cos(yaw)]; const all = []; for (let x = 0.026; x <= 0.056; x += 0.001) { let y = 0.12; const o = [x * k, 0, z0]; for (; y > -0.03; y -= 0.0007) { o[1] = y; let g = 9; for (const p of T) g = Math.min(g, near(p, o, d) - r); if (g < 0) { y += 0.0007; break; } } all.push({ x: x * k, y, z: z0 }); }
  const m = Math.min(...all.map((q) => q.y)), best = all.filter((q) => q.y < m + 0.0015).pop();   // (down on the finger and as far as the thumb lets it)
  return { ...best, low, high: best.y - low, pitch, c, n }; }
const GR = new Map(), GY = [0.05, 0.35, 0.65, 0.95]; export const grooveOf = (k, yaw = YAW) => { const q = k.toFixed(3); let L = GR.get(q); if (!L) { L = GY.map((y) => groove('most', k, y)); const h = Math.max(...L.map((g) => g.high)); for (const g of L) { g.y += h - g.high; g.high = h; } GR.set(q, L); } const u = clamp((yaw - GY[0]) / 0.3, 0, 2.999), i = u | 0, f = u - i, a = L[i], b = L[i + 1]; return { x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), z: a.z, high: a.high, c: a.c, n: a.n }; };   // (as high whichever way the hand lies)
const FIST = new Map(); const fistOf = (k) => { const q = k.toFixed(3); let g = FIST.get(q); if (!g) { const B = handBones(poseOf('fist'), k); g = new V(); for (const b of [4, 5, 6, 7, 8, 9]) g.add(_v.set(0, 0, 0).applyMatrix4(B[b])); g.multiplyScalar(1 / 6); g.y -= 0.004; FIST.set(q, g); } return g; };
export const gripPoint = (b, i, o = new V(), lay = YAW) => { const u = b.arms[i].out, k = b.B.handScale || 1; if (i) { const g = fistOf(k); return o.copy(u.W).addScaledVector(u.X, g.x).addScaledVector(u.Y, g.y).addScaledVector(u.Z, g.z); } const g = grooveOf(k, lay), y = g.y * g.c + g.z * g.n, z = -g.y * g.n + g.z * g.c; return o.copy(u.W).addScaledVector(u.X, -g.x).addScaledVector(u.Y, y).addScaledVector(u.Z, z); };
const K = newSkel(), P = newPose(), S0 = new M4(), D = new V(), X = new V(), UP = new V(0, 1, 0), A0 = new V(), W0 = new V(), W1 = new V(), T = new V(), Q = new V();
const E = new V(), A1 = new V(), Q1 = new V();
function elbow(B, S, W, pole, o) { A1.subVectors(W, S); let d = A1.length(); A1.normalize(); d = clamp(d, Math.abs(B.upper - B.fore) + 0.09, (B.upper + B.fore) * 0.998); Q1.copy(pole).addScaledVector(A1, -pole.dot(A1)).normalize(); const c = clamp((B.upper ** 2 + d * d - B.fore ** 2) / (2 * B.upper * d), -1, 1); return o.copy(S).addScaledVector(A1, B.upper * c).addScaledVector(Q1, B.upper * Math.sqrt(1 - c * c)); }
export class Player {
  // floor: the height he stands at; top: the cloth's. C is set by whoever knows, in the house: { k 0..1 bent over it, line (stance.js, its points as V: tip, bridge, grip, hold or null), yaw (the shot), look {yaw, pitch}, stand: V where the cue's end stands, up: V its direction }
  constructor(top) { this.top = top; this.C = null; this.v = [0.7, -0.25, 0, 0]; this.miss = [0, 0]; this.eye = null; this.does = { kind: 'cue', pose: (b, p) => this.pose(b, p), arm: (b, a, i, g, rt) => this.arm(b, a, i, g, rt) }; }
  gh(k) { return grooveOf(k).high; }
  // where the wrist goes for the bridge: the groove at p, the cue along yaw, the hand flat on what it lies on (y on)
  bridge(B, C, W, Z, Y) {
    const g = grooveOf(B.handScale || 1, C.lay ?? YAW), L = C.line; if (C.line.hold) { const h = L.hold; D.subVectors(L.bridge, h).setY(0).normalize(); Z.copy(D).addScaledVector(UP, -0.12).normalize(); Y.copy(UP); W.copy(h).addScaledVector(D, -0.075).addScaledVector(UP, 0.028); return; }
    const a = C.yaw - (C.lay ?? YAW), s = Math.sin(a), c = Math.cos(a); Z.set(s * g.c, -g.n, c * g.c); Y.set(s * g.n, g.c, c * g.n); X.crossVectors(Y, Z); const y = g.y * g.c + g.z * g.n, z = -g.y * g.n + g.z * g.c; W.copy(L.bridge).addScaledVector(X, g.x).addScaledVector(Y, -y).addScaledVector(Z, -z);   // (a left hand: X mirrored)
  }
  fist(B, C, W, Z, Y) { const g = fistOf(B.handScale || 1), L = C.line; D.subVectors(L.tip, L.grip).normalize(); if (C.fore) Z.copy(C.fore); else Z.set(0, -1, 0); Z.addScaledVector(D, -Z.dot(D)).normalize(); X.copy(D); Y.crossVectors(Z, X).normalize(); W.copy(L.grip).addScaledVector(X, -g.x).addScaledVector(Y, -g.y).addScaledVector(Z, -g.z); }   // (D its axis, forward along X; round it the hand is turned as the forearm comes)
  put(b, p, v, k) { p.lean = mix(p.lean, v[0] - b.B.leanRest, k); p.twist = mix(p.twist, v[1], k); p.side = mix(p.side, v[2], k); p.z = v[3] * k; p.bounce = -0.03 * k; }
  pose(b, p) {
    const C = this.C; if (!C) { p.x = p.z = p.bounce = 0; return; } const k = soft(C.k), B = b.B; if (this.eye) { this.own(b, p, 1); return; } if (k <= 0.001 || !C.line) { p.z = p.bounce = 0; return; }
    const busy = b.sg && b.sg.g !== 'shove', M = S0.makeRotationY(b.yaw).setPosition(b.x, b.hipY - B.hipY, b.z), R = (B.upper + B.fore) * 0.985; this.bridge(B, C, W0, Q, A0); this.fist(B, C, W1, Q, A0); void busy;
    // how he bends: a few tries a picture round where he is, the best is kept, so it glides there
    const cost = (v) => { Object.assign(P, { x: 0, z: 0, bounce: 0, tilt: 0, rise: 0, side: 0, shrugL: 0, shrugR: 0, breath: 0, hYaw: 0, hPitch: 0, hRoll: 0, lean: 0, twist: 0 }); this.put(b, P, v, 1); solveBody(B, M, P, K); const l = Math.max(0, W0.distanceTo(K.sh[0]) - R), r = Math.max(0, W1.distanceTo(K.sh[1]) - R), low = Math.max(0, this.top + 0.2 - Math.min(K.sh[0].y, K.sh[1].y)); T.subVectors(K.hc, C.line.bridge); const off = Math.abs(T.x * Math.cos(C.yaw) - T.z * Math.sin(C.yaw)); return (l * l + r * r) * 90 + low * low * 60 + 0.09 * off + 0.05 * (v[0] - 1.12) ** 2 + 0.02 * (v[1] + 0.25) ** 2 + 0.05 * v[2] ** 2 + 0.2 * v[3] ** 2 + (W0.distanceTo(K.sh[0]) < 0.2 ? 0.1 : 0); };
    const v = this.v, lim = [[0.15, 1.45], [-0.85, 0.7], [-0.45, 0.45], [0, 0.14]]; let m = cost(v); const n = this.first ? 2 : 14; this.first = true; for (let q = 0; q < n; q++) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const o = v[i], h = [0.05, 0.05, 0.04, 0.02][i] * (n > 2 ? 1.6 * (1 - q / n) + 0.15 : q ? 0.3 : 1); v[i] = clamp(o + s * h, ...lim[i]); const w = cost(v); if (w < m - 1e-7) m = w; else v[i] = o; }
    const u = this.u || (this.u = v.slice()), dt = Math.min(0.1, Math.max(0, b.T - (this.bT ?? b.T))); this.bT = b.T; for (let i = 0; i < 4; i++) u[i] += (v[i] - u[i]) * (n > 2 ? 1 : 1 - Math.exp(-dt * 14)); this.put(b, p, u, k); aim(b, p, M, C.look.yaw, C.look.pitch);
  }
  // he himself while he is down: no trunk, the shoulders hang from his eyes, over the cue
  own(b, p, k) { const e = this.eye, B = b.B, C = this.C, s = Math.sin(C.yaw), c = Math.cos(C.yaw), M = S0.makeRotationY(b.yaw).setPosition(b.x, b.hipY - B.hipY, b.z); p.x = p.z = p.bounce = p.side = 0; p.twist = 0; p.lean = 0.5; b.yaw = mix(b.yaw, C.yaw, k); M.makeRotationY(b.yaw).setPosition(b.x, b.hipY - B.hipY, b.z); solveBody(B, M, p, K); T.copy(K.sh[0]).add(K.sh[1]).multiplyScalar(0.5); const x = e.x - s * 0.02 - T.x, z = e.z - c * 0.02 - T.z, S = Math.sin(b.yaw), H = Math.cos(b.yaw); p.x = (x * H - z * S) * k; p.z = (x * S + z * H) * k; p.bounce = (Math.min(e.y - 0.14, this.top + 0.34) - T.y) * k; }
  arm(b, a, i, g, rt) {
    const C = this.C; if (!C || !C.line || (b.sg && b.sg.g !== 'shove' && C.k < 0.5 && i === 1 && !C.hold)) return undefined; const B = b.B, S = b.k.sh[i], k = C.k; g.on = 1;
    if (k > (i ? -1 : 0.7)) { if (i) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), u = soft(k); g.pole.set(mix(-0.35 * c - 0.4 * s, -Math.sin(C.yaw) * 0.6, u), mix(-1, 0.9, u), mix(0.35 * s - 0.4 * c, -Math.cos(C.yaw) * 0.6, u)); } else g.pole.set(Math.cos(C.yaw) * 0.9, -0.35, -Math.sin(C.yaw) * 0.9);
      const F = i ? C.fore || (C.fore = new V(0, -1, 0)) : null; for (let n = 0; n < 4; n++) { (i ? this.fist : this.bridge).call(this, B, C, g.W, g.Z, g.Y); elbow(B, S, g.W, g.pole, E); D.subVectors(g.W, E).normalize(); if (i) F.copy(D); else if (!C.line.hold) C.lay = clamp(Math.atan2(Math.sin(C.yaw - Math.atan2(D.x, D.z)), Math.cos(C.yaw - Math.atan2(D.x, D.z))), 0.05, 0.95); } this.miss[i] = Math.max(0, g.W.distanceTo(S) - (B.upper + B.fore) * 0.998); D.subVectors(g.W, S).setY(0).normalize(); g.shape = i ? 'fist' : C.line.hold ? 'tip' : 'most'; return g; }
    return null;
  }
}
// the cue as it lies in his hands: from the drawn hand and the line, so it never leaves them. o: { pos, quat } of the cue (its tip at 0, its length along -z... see look.js: +y from the butt to the tip)
export const cueQuat = (tip, butt, q) => q.setFromUnitVectors(UP, _v.subVectors(tip, butt).normalize());
export { CUE, cueR };

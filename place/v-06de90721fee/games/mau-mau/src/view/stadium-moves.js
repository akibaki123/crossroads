// How a footballer moves (the looks round, 22 Dec): his joints, the run, and every clip he can play (a volley, a bicycle kick, a dive, a sulk).
// Pure numbers, no three.js: the match (stadium-sim.js) asks where a foot meets the ball, the picture (stadium-body.js) asks for the bones.
//
// A pose is one number a channel (K below), radians unless said. The body's own frame: +z is where he faces, +x is his LEFT, y up, metres at size 1
// (he stands about 1.95 tall). flex > 0 swings an arm or a thigh forward and up, elbow and knee > 0 fold them the way they fold, bp > 0 tips the
// body forward, br > 0 rolls it to his right, by > 0 turns it to his left. A clip says angles only: whatever touches the grass is found (fk's
// ground lock), so nobody floats or sinks; `air` lifts him off it.

export const K = ['air', 'px', 'pz', 'bp', 'br', 'by', 'sp', 'sr', 'sy', 'hp', 'hy', 'hr', 'La', 'Lb', 'Lt', 'Le', 'Ra', 'Rb', 'Rt', 'Re', 'Lh', 'Lo', 'Lk', 'Lf', 'Rh', 'Ro', 'Rk', 'Rf'];
export const NK = K.length;
export const KI = Object.fromEntries(K.map((k, i) => [k, i]));
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (t) => t * t * (3 - 2 * t);

// ------------------------------------------------------------------------------------------------ the bones
// 0 pelvis, 1 chest, 2 head, 3 L upper arm, 4 L forearm, 5 R upper arm, 6 R forearm, 7 L thigh, 8 L shin, 9 L foot, 10 R thigh, 11 R shin, 12 R foot
export const NB = 13;
export const J = { pelvis: [0, 0.95, 0], chest: [0, 1.1, 0], head: [0, 1.5, 0.005], shoulder: [0.235, 1.4, 0], elbow: [0.262, 1.115, 0], hip: [0.1, 0.93, 0], knee: [0.105, 0.51, 0.005], ankle: [0.105, 0.1, 0] };
// what may touch the ground: [bone, x, y, z, radius]
const TOUCH = [[9, 0.105, 0.03, 0.17, 0.03], [9, 0.105, 0.03, -0.07, 0.03], [12, -0.105, 0.03, 0.17, 0.03], [12, -0.105, 0.03, -0.07, 0.03], [8, 0.105, 0.52, 0.03, 0.07], [11, -0.105, 0.52, 0.03, 0.07],
  [0, 0, 0.93, -0.02, 0.15], [1, 0.14, 1.36, -0.03, 0.12], [1, -0.14, 1.36, -0.03, 0.12], [1, 0, 1.25, 0.03, 0.13], [0, 0, 1.0, 0.07, 0.14], [2, 0, 1.74, 0, 0.2], [4, 0.27, 0.86, 0, 0.05], [6, -0.27, 0.86, 0, 0.05], [3, 0.265, 1.12, 0, 0.05], [5, -0.265, 1.12, 0, 0.05]];
// the points others ask about
export const PT = { Rfoot: [12, -0.105, 0.07, 0.15], Lfoot: [9, 0.105, 0.07, 0.15], Rshin: [11, -0.105, 0.3, 0.06], head: [2, 0, 1.86, 0.17], crown: [2, 0, 1.95, 0], Lhand: [4, 0.268, 0.82, 0.02], Rhand: [6, -0.268, 0.82, 0.02], chest: [1, 0, 1.3, 0.15], pelvis: [0, 0, 0.95, 0], heel: [12, -0.105, 0.09, -0.1] };

// a bone: 12 floats, rows of a 3x4 (r00 r01 r02 tx, r10 ...). child = parent * T(p) R T(-p)
const R = new Float64Array(9), A = new Float64Array(9), B = new Float64Array(9);
const mul3 = (o, a, b) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; };
const rX = (o, a) => { const c = Math.cos(a), s = Math.sin(a); o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = c; o[5] = -s; o[6] = 0; o[7] = s; o[8] = c; };
const rY = (o, a) => { const c = Math.cos(a), s = Math.sin(a); o[0] = c; o[1] = 0; o[2] = s; o[3] = 0; o[4] = 1; o[5] = 0; o[6] = -s; o[7] = 0; o[8] = c; };
const rZ = (o, a) => { const c = Math.cos(a), s = Math.sin(a); o[0] = c; o[1] = -s; o[2] = 0; o[3] = s; o[4] = c; o[5] = 0; o[6] = 0; o[7] = 0; o[8] = 1; };
const T1 = new Float64Array(9);
const seq = (f1, a1, f2, a2, f3, a3) => { f1(A, a1); f2(B, a2); mul3(T1, A, B); f3(A, a3); mul3(R, T1, A); };  // R = f1 f2 f3
function joint(M, b, parent, p) {
  const o = b * 12, q = parent * 12, x = p[0], y = p[1], z = p[2];
  const tx = x - (R[0] * x + R[1] * y + R[2] * z), ty = y - (R[3] * x + R[4] * y + R[5] * z), tz = z - (R[6] * x + R[7] * y + R[8] * z);
  if (parent < 0) { for (let i = 0; i < 3; i++) { M[o + i * 4] = R[i * 3]; M[o + i * 4 + 1] = R[i * 3 + 1]; M[o + i * 4 + 2] = R[i * 3 + 2]; } M[o + 3] = tx; M[o + 7] = ty; M[o + 11] = tz; return; }
  for (let i = 0; i < 3; i++) {
    const a = M[q + i * 4], c = M[q + i * 4 + 1], d = M[q + i * 4 + 2];
    for (let j = 0; j < 3; j++) M[o + i * 4 + j] = a * R[j] + c * R[3 + j] + d * R[6 + j];
    M[o + i * 4 + 3] = a * tx + c * ty + d * tz + M[q + i * 4 + 3];
  }
}
const mir = (p) => [-p[0], p[1], p[2]];
const SH = [J.shoulder, mir(J.shoulder)], EL = [J.elbow, mir(J.elbow)], HI = [J.hip, mir(J.hip)], KN = [J.knee, mir(J.knee)], AN = [J.ankle, mir(J.ankle)];
export const at = (M, p, out) => { const o = p[0] * 12, x = p[1], y = p[2], z = p[3]; out[0] = M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]; out[1] = M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]; out[2] = M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]; return out; };
// fk(pose, M): the thirteen bones; the lowest thing that may touch the grass is put on it, `air` metres up
export function fk(p, M) {
  seq(rY, p[5], rX, p[3], rZ, p[4]); joint(M, 0, -1, J.pelvis);
  seq(rY, p[8], rX, p[6], rZ, p[7]); joint(M, 1, 0, J.chest);
  seq(rY, p[10], rX, p[9], rZ, p[11]); joint(M, 2, 1, J.head);
  for (let s = 0; s < 2; s++) {
    const g = s ? -1 : 1, a = 12 + s * 4, h = 20 + s * 4, ba = 3 + s * 2, bh = 7 + s * 3;
    seq(rX, -p[a], rZ, g * p[a + 1], rY, -g * p[a + 2]); joint(M, ba, 1, SH[s]);
    seq(rX, -p[a + 3], rY, 0, rZ, 0); joint(M, ba + 1, ba, EL[s]);
    seq(rX, -p[h], rZ, g * p[h + 1], rY, 0); joint(M, bh, 0, HI[s]);
    seq(rX, p[h + 2], rY, 0, rZ, 0); joint(M, bh + 1, bh, KN[s]);
    seq(rX, p[h + 3], rY, 0, rZ, 0); joint(M, bh + 2, bh + 1, AN[s]);
  }
  let lo = 1e9;
  for (let i = 0; i < TOUCH.length; i++) { const t = TOUCH[i], o = t[0] * 12 + 4, y = M[o] * t[1] + M[o + 1] * t[2] + M[o + 2] * t[3] + M[o + 3] - t[4]; if (y < lo) lo = y; }
  const dx = p[1], dy = p[0] - lo, dz = p[2];
  for (let b = 0; b < NB; b++) { M[b * 12 + 3] += dx; M[b * 12 + 7] += dy; M[b * 12 + 11] += dz; }
  return M;
}

// ------------------------------------------------------------------------------------------------ the run
const POSE = (o, base) => { const a = new Float32Array(NK); if (base) a.set(base); for (const k in o) { if (KI[k] === undefined) throw new Error('no channel ' + k); a[KI[k]] = o[k]; } return a; };
export const STAND = POSE({ La: 0.06, Lb: 0.2, Le: 0.3, Ra: 0.06, Rb: 0.2, Re: 0.3, Lh: 0.05, Lo: 0.07, Lk: 0.1, Lf: 0.05, Rh: 0.05, Ro: 0.07, Rk: 0.1, Rf: 0.05 });
const leg = (out, i, u, A1, A0, KB, out1) => {
  const c = Math.cos(u * TAU), d = (u - 0.67) / 0.155, st = Math.sin(clamp(u / 0.42, 0, 1) * PI);
  out[i] = A0 + A1 * c; out[i + 1] = out1; out[i + 2] = 0.1 + 0.22 * st * A1 + KB * Math.exp(-d * d); out[i + 3] = 0.55 * A1 * Math.exp(-(((u - 0.47) / 0.1) ** 2)) - 0.16 * A1 * Math.exp(-(((u < 0.5 ? u : u - 1) / 0.12) ** 2));
};
// how far one whole stride (two steps) takes him at v m/s, at size 1: the feet keep to the grass
export const stride = (v) => 0.95 + 0.4 * Math.min(v, 7.5);
// loco(out, ph 0..1, v m/s, lean, bank, style): ph 0 = the left foot lands
export function loco(out, ph, v, lean, bank, t, st) {
  out.set(STAND);
  const w = clamp(v / 1.4, 0, 1), r = clamp((v - 1.8) / 3.6, 0, 1), s = clamp((v - 5) / 2.5, 0, 1);
  const A1 = 0.44 * w + 0.36 * r + 0.14 * s, A0 = 0.06 + 0.2 * r + 0.06 * s, KB = 0.78 * w + 0.75 * r + 0.35 * s;
  const uL = ph, uR = (ph + 0.5) % 1;
  leg(out, 20, uL, A1, A0, KB, 0.06 * (1 - w)); leg(out, 24, uR, A1, A0, KB, 0.06 * (1 - w));
  const c = Math.cos(ph * TAU), br = Math.sin(t * 1.7 + st.ph0) * (1 - w);
  out[3] = 0.03 + 0.1 * r + 0.09 * s + lean; out[4] = bank; out[5] = -0.13 * c * w; out[8] = 0.3 * c * (0.5 * w + 0.5 * r); out[10] = -0.17 * c * w;
  out[6] = 0.05 * r + 0.015 * br; out[9] = -0.1 * r - lean * 0.6; out[11] = -bank * 0.6;
  const aa = (0.42 * w + 0.5 * r + 0.2 * s) * st.arms;
  out[12] = 0.06 + 0.16 * r - aa * c; out[16] = 0.06 + 0.16 * r + aa * c;
  out[13] = out[17] = 0.16 + 0.14 * r + 0.03 * br + st.wide; out[14] = out[18] = 0.35 * r; out[15] = 0.28 + 1.1 * r - 0.3 * r * c; out[19] = 0.28 + 1.1 * r + 0.3 * r * c;
  out[0] = 0.055 * r * (0.5 - 0.5 * Math.cos(ph * TAU * 2 - 0.5));
  out[7] = 0.05 * Math.sin(ph * TAU) * w;                // the shoulders roll a little as he walks
  return out;
}

// ------------------------------------------------------------------------------------------------ the clips
// clip(name, frames, o): frames [seconds, { channels that change }], everything else carries over from the frame before; the first starts from STAND.
// o: hit (the second his part `by` meets the ball), loop (from, to), keep (hold the last frame until told), rate (how hard he snaps into it), root: how
// fast he slides forward (m/s, [t, v] pairs) while it plays, mood, ghost (others may touch him: a pile, a tangle)
export const CLIPS = {};
function clip(name, frames, o = {}) {
  let prev = STAND; const F = frames.map(([t, ch]) => { const a = POSE(ch, prev); prev = a; return [t, a]; });
  CLIPS[name] = { name, F, dur: F[F.length - 1][0], rate: 26, ...o };
}
const both = (o) => { const r = {}; for (const k in o) if (k[0] === '_') { r['L' + k.slice(1)] = o[k]; r['R' + k.slice(1)] = o[k]; } else r[k] = o[k]; return r; };
export function sample(c, t, out) {
  const F = c.F; if (c.loop && t > c.loop[1]) t = c.loop[0] + ((t - c.loop[0]) % (c.loop[1] - c.loop[0]));
  let i = 0; while (i < F.length - 1 && F[i + 1][0] <= t) i++;
  if (i >= F.length - 1) { out.set(F[F.length - 1][1]); return out; }
  const a = F[i][1], b = F[i + 1][1], u = clamp((t - F[i][0]) / (F[i + 1][0] - F[i][0]), 0, 1), k = c.lin ? u : ease(u);
  for (let n = 0; n < NK; n++) out[n] = a[n] + (b[n] - a[n]) * k;
  return out;
}

// ---- with the ball
clip('pass', [[0, { Rh: -0.5, Rk: 0.9, Ro: 0.25, Lh: 0.15, Lk: 0.3, La: 0.5, Lb: 0.6, Ra: -0.4, bp: 0.08, by: -0.2, hp: 0.35 }], [0.16, { Rh: 0.35, Rk: 0.22, Ro: 0.35, Rf: -0.25, by: 0.1 }], [0.3, { Rh: 0.75, Rk: 0.25, Lk: 0.15, hp: 0.05 }], [0.46, { Rh: 0.2, Rk: 0.4, Ro: 0.1, La: 0.2, Lb: 0.25, Ra: 0.1, by: 0 }]], { hit: 0.16, by: 'Rfoot' });
clip('shot', [[0, { Rh: -0.35, Rk: 0.9, Lh: 0.45, Lk: 0.2, La: 0.7, Lb: 0.9, Ra: -0.7, Rb: 0.5, bp: -0.08, by: -0.35, sy: 0.3, hp: 0.3 }], [0.12, { Rh: -0.95, Rk: 1.7, Lh: 0.3, Lk: 0.35, bp: -0.12 }], [0.25, { Rh: 0.45, Rk: 0.12, Rf: 0.6, Lh: 0.05, Lk: 0.25, bp: 0.16, by: 0.25, La: -0.3, Ra: 0.3 }], [0.4, { Rh: 1.55, Rk: 0.12, Lk: 0.1, bp: 0.05, by: 0.5, La: -0.8, Lb: 0.7, Ra: 0.9, air: 0.12, hp: 0 }], [0.62, { Rh: 0.6, Rk: 0.5, Rf: 0.1, by: 0.2, air: 0, La: 0, Ra: 0.2, Lb: 0.4 }], [0.8, { Rh: 0.1, Rk: 0.15, by: 0, bp: 0 }]], { hit: 0.25, by: 'Rfoot', rate: 40 });
clip('curl', [[0, { Rh: -0.8, Rk: 1.4, Ro: 0.4, Lh: 0.3, Lk: 0.3, br: -0.12, by: -0.5, La: 0.5, Lb: 1.2, Ra: -0.5, hp: 0.3 }], [0.2, { Rh: 0.4, Rk: 0.2, Ro: 0.25, by: 0.15, br: -0.25, bp: -0.1 }], [0.4, { Rh: 1.2, Rk: 0.3, Ro: -0.35, by: 0.7, br: -0.2, La: -0.2, Ra: 0.7 }], [0.7, { Rh: 0.1, Ro: 0.05, Rk: 0.15, by: 0, br: 0, bp: 0, Lb: 0.3, Ra: 0.1 }]], { hit: 0.2, by: 'Rfoot', rate: 40 });
clip('chip', [[0, { Rh: -0.6, Rk: 1.2, bp: -0.05, La: 0.5, Lb: 0.8, hp: 0.4 }], [0.18, { Rh: 0.3, Rk: 0.5, Rf: -0.4, bp: -0.22 }], [0.34, { Rh: 0.75, Rk: 1.1, bp: -0.28, hp: -0.25 }], [0.75, { Rh: 0.1, Rk: 0.15, Rf: 0, bp: 0, hp: -0.1 }]], { hit: 0.18, by: 'Rfoot', rate: 36 });
clip('volley', [[0, { by: -1.0, br: 0.05, La: 0.7, Lb: 1.2, Ra: -0.3, Rb: 1.0, Rh: -0.3, Ro: 0.6, Rk: 1.5, Lk: 0.3, sy: 0.4 }], [0.18, { by: -0.7, br: -0.45, Rh: 0.1, Ro: 1.0, Rk: 1.75, Lk: 0.3, hy: 0.5 }], [0.32, { by: 0.1, br: -0.72, Rh: 0.75, Ro: 1.0, Rk: 0.2, Rf: 0.5, air: 0.08, La: 0.2, Lb: 1.6 }], [0.48, { by: 1.0, br: -0.5, Rh: 1.3, Ro: 0.5, Rk: 0.2, air: 0.14 }], [0.75, { by: 0.6, br: 0, Rh: 0.3, Ro: 0.15, Rk: 0.5, air: 0, Lb: 0.5, Rb: 0.4, hy: 0 }], [0.95, { by: 0, Rk: 0.1, Rh: 0.05, La: 0.1, Lb: 0.2, Ra: 0.1, Rb: 0.2, sy: 0 }]], { hit: 0.32, by: 'Rfoot', rate: 40 });
// the bicycle kick: he faces AWAY from the goal; the ball meets the foot over his head and goes behind him
clip('bicycle', [[0, both({ _k: 0.9, _h: 0.7, bp: 0.12, _a: -0.5, _b: 0.4 })], [0.16, { bp: -0.4, air: 0.35, Lh: 1.5, Lk: 0.6, Rh: 0.3, Rk: 1.2, La: 1.2, Ra: 1.2, Lb: 1.0, Rb: 1.0, hp: -0.3 }], [0.36, { bp: -1.35, air: 0.95, Lh: 0.7, Lk: 0.5, Rh: 0.9, Rk: 1.5, hp: 0.4 }], [0.5, { bp: -1.75, air: 0.9, Lh: 0.1, Lk: 0.6, Rh: 1.62, Rk: 0.08, Rf: 0.5, La: -0.4, Ra: -0.4, hp: 0.5 }], [0.68, { bp: -1.7, air: 0.4, Rh: 2.1, Rk: 0.3, Lh: 0.3, La: -0.9, Ra: -0.9 }], [0.82, { bp: -1.5, air: 0, Rh: 1.6, Rk: 0.8, Lh: 0.9, Lk: 0.9 }], [1.25, { Lh: 0.6, Lk: 1.1, Rh: 0.7, Rk: 1.2, hp: 0.5, La: 0.2, Ra: 0.2, Lb: 1.2, Rb: 1.2 }]], { hit: 0.5, by: 'Rfoot', rate: 45, down: 'back', free: true });
clip('header', [[0, both({ _k: 0.8, _h: 0.6, bp: 0.15, _a: -0.7 })], [0.18, both({ _k: 0.25, _h: -0.05, _f: 0.6, bp: -0.12, sp: -0.35, hp: -0.25, _a: 0.9, _b: 0.9, _e: 1.0, air: 0.5 })], [0.32, both({ sp: 0.35, hp: 0.35, air: 0.62, _a: -0.3, _k: 0.7, _h: 0.1 })], [0.5, both({ sp: 0.2, hp: 0.1, air: 0.3, _k: 0.4 })], [0.64, both({ air: 0, _k: 0.7, _h: 0.6, _f: 0, sp: 0.1, _a: 0.1, _b: 0.3 })], [0.85, both({ _k: 0.1, _h: 0.05, sp: 0, hp: 0 })]], { hit: 0.32, by: 'head', rate: 40, free: true });
clip('diving', [[0, both({ bp: 0.4, Lh: 0.7, Lk: 0.8, Rh: -0.3, Rk: 0.5, _a: -0.6 })], [0.2, both({ bp: 1.35, air: 0.75, _h: -0.15, _k: 0.4, _f: 0.7, _a: 0.7, _b: 0.9, hp: -0.8 })], [0.34, both({ bp: 1.5, air: 0.7, hp: -0.35, _a: 0.2 })], [0.6, both({ bp: 1.6, air: 0, _a: 2.0, _b: 0.6, _e: 0.6, hp: -0.7, _k: 0.7 })], [1.3, both({ _k: 0.2 })]], { hit: 0.34, by: 'head', rate: 45, down: 'front', free: true, root: [[0, 5], [0.55, 4.5], [0.9, 0]] });
clip('backheel', [[0, { Rh: 0.5, Rk: 0.3, bp: 0.12, La: 0.4, Lb: 0.8, Rb: 0.8 }], [0.18, { Rh: -0.1, Rk: 0.9, bp: 0.22, hy: 0.7 }], [0.3, { Rh: -0.4, Rk: 1.8, hy: 0.9 }], [0.55, { Rh: 0.05, Rk: 0.1, bp: 0, hy: 0, Lb: 0.2, Rb: 0.2 }]], { hit: 0.18, by: 'heel', rate: 36 });
clip('trap', [[0, { Rh: 0.45, Rk: 0.35, Ro: 0.2, Rf: -0.3, bp: 0.05, Lk: 0.3, Lb: 0.5, Rb: 0.5, hp: 0.4 }], [0.18, { Rh: 0.1, Rk: 0.6 }], [0.32, { Rh: 0.05, Rk: 0.1 }]], { hit: 0, by: 'Rfoot' });
clip('chestdown', [[0, both({ sp: -0.35, _a: 0.2, _b: 1.1, _e: 0.7, hp: 0.4, _k: 0.4, _h: 0.25 })], [0.2, both({ sp: 0.1, hp: 0.6, _k: 0.5 })], [0.45, both({ sp: 0, _b: 0.2, hp: 0.1, _k: 0.1, _h: 0.05 })]], { hit: 0, by: 'chest' });
clip('throwin', [[0, both({ _a: 2.6, _b: 0.15, _t: 0.3, _e: 0.5, hp: 0.1 })], [0.5, both({ _a: 3.3, _e: 1.5, sp: -0.3, bp: -0.08, _k: 0.3 })], [0.72, both({ _a: 1.9, _e: 0.2, sp: 0.25, bp: 0.12, Rf: 0.6 })], [1.1, both({ _a: 0.3, sp: 0, bp: 0, _k: 0.1 })]], { hit: 0.66, by: 'Rhand', rate: 14 });
clip('airshot', [[0, { Rh: -0.5, Rk: 1.4, by: -0.4, La: 0.7, Lb: 1.0, Ra: -0.7, hp: 0.3 }], [0.22, { Rh: 1.3, Rk: 0.1, by: 0.5, bp: -0.15 }], [0.4, { Rh: 2.0, Lh: 0.7, Lk: 0.3, bp: -0.75, air: 0.35, La: 1.6, Ra: 1.6, Rb: 1.2, Lb: 1.2 }], [0.62, { bp: -1.3, Rh: 1.6, Rk: 0.5, Lh: 1.4, Lk: 0.6, air: 0, hp: 0.5 }], [0.8, { bp: -1.2, Rh: 1.2, Lh: 1.0, Rk: 1.2, Lk: 1.0 }], [2.1, { hp: 0.3, La: 0.4, Ra: 0.4, Lb: 1.4, Rb: 1.4 }]], { hit: 0.22, by: 'Rfoot', rate: 40, down: 'back' });
// ---- tackles, falls, theatre
clip('tackle', [[0, { bp: -0.3, Rh: 0.9, Rk: 0.4, Lh: 0.4, Lk: 1.2, La: 0.6, Lb: 1.2, Ra: -0.4, Rb: 0.9 }], [0.18, { bp: -1.05, Rh: 1.35, Rk: 0.06, Rf: -0.2, Lh: 1.2, Lk: 1.9, Lo: 0.3, br: 0.25, sp: 0.35, hp: 0.4 }], [0.7, { bp: -1.0 }], [0.95, { Rh: 1.0, Rk: 0.7 }]], { rate: 30, down: 'back', root: [[0, 7], [0.35, 6], [0.95, 0]] });
clip('trip', [[0, both({ bp: 0.5, Lh: -0.6, Lk: 1.2, Rh: 0.6, Rk: 0.8, _a: 1.4, _b: 0.9 })], [0.2, both({ bp: 1.25, air: 0.4, _h: -0.4, _k: 0.9, _a: 2.0, hp: -0.6 })], [0.42, both({ bp: 1.62, air: 0, _a: 2.5, _e: 0.7, _k: 0.8, hp: -0.5 })], [0.7, both({ _k: 0.2, _h: -0.05 })]], { rate: 34, down: 'front', root: [[0, 6], [0.4, 4.5], [0.75, 0]] });
// the theatre: over and over, holding the shin nobody touched
clip('agony', [[0, both({ bp: -1.45, Rh: 1.9, Rk: 1.7, Lh: 0.5, Lk: 0.8, _a: 1.25, _e: 0.9, _t: 0.5, hp: 0.5 })], [0.3, { br: 1.5, Lh: 0.9, Lk: 1.3 }], [0.6, { br: 3.14, Lh: 0.2, Lk: 0.5 }], [0.9, { br: 4.7, Lh: 0.8 }], [1.2, { br: 6.283, Lh: 0.5, Lk: 0.8 }]], { rate: 22, lin: true, loop: [0, 1.2], down: 'back', mood: 'pain' });
clip('hurt', [[0, both({ bp: -1.35, Rh: 1.9, Rk: 1.7, Lh: 1.0, Lk: 1.6, _a: 1.25, _e: 0.9, _t: 0.5, hp: 0.3 })], [0.35, { hr: 0.5, br: 0.25, hp: -0.3 }], [0.7, { hr: -0.5, br: -0.25, hp: 0.4 }], [1.05, { hr: 0, br: 0, hp: 0.3 }]], { rate: 12, loop: [0, 1.05], down: 'back', mood: 'pain' });
clip('lieback', [[0, both({ bp: -1.5, _h: 0.08, _k: 0.15, _o: 0.25, _a: 0.1, _b: 1.3, _e: 0.2, hp: 0.05 })], [1.6, { hp: 0.25 }], [3.2, { hp: 0.05 }]], { rate: 9, loop: [0, 3.2], down: 'back', mood: 'sad' });
clip('liefront', [[0, both({ bp: 1.55, _a: 2.4, _b: 0.5, _e: 0.9, hp: -0.15, _k: 0.15, _o: 0.15 })], [0.5, { Ra: 2.9, hp: 0.1 }], [0.7, { Ra: 2.2 }], [0.95, { Ra: 2.9 }], [1.15, { Ra: 2.2 }], [1.7, { hp: -0.15 }]], { rate: 9, loop: [0, 1.7], down: 'front', mood: 'sad' });   // face in the grass, thumping it
clip('upback', [[0, both({ bp: -0.9, _h: 1.4, _k: 1.7, _a: -0.6, _b: 0.5, _e: 0.4 })], [0.35, both({ bp: 0.25, _h: 1.9, _k: 2.2, _a: 0.8 })], [0.7, both({ bp: 0.15, _h: 0.7, _k: 0.9, _a: 0.3 })], [0.9, both({ bp: 0, _h: 0.05, _k: 0.1, _a: 0.06, _b: 0.2 })]], { rate: 10 });
clip('upfront', [[0, both({ bp: 1.25, _a: 1.2, _e: 0.6, _h: 0.3, _k: 1.2 })], [0.35, both({ bp: 0.8, Lh: 1.6, Lk: 1.7, Rh: 0.2, Rk: 1.6, _a: 1.0 })], [0.7, both({ bp: 0.25, Lh: 0.8, Lk: 0.8, Rh: 0.1, Rk: 0.5, _a: 0.3 })], [0.9, both({ bp: 0, _h: 0.05, _k: 0.1, _a: 0.06 })]], { rate: 10 });
clip('brush', [[0, both({ bp: 0.25, _a: 0.35, _e: 0.5, hp: 0.5 })], [0.2, { La: 0.1, Ra: 0.6 }], [0.4, { La: 0.6, Ra: 0.1 }]], { rate: 12, loop: [0, 0.4] });
// ---- the keeper
clip('ready', [[0, both({ bp: 0.3, _h: 0.6, _k: 0.85, _o: 0.22, _a: 0.5, _b: 0.55, _e: 0.7, hp: -0.25 })], [0.35, both({ _h: 0.5, _k: 0.7 })], [0.7, both({ _h: 0.6, _k: 0.85 })]], { rate: 9, loop: [0, 0.7] });
// dives to his left (L) and right (R): he stretches along his side; the match says how far and how high
const dive = (s) => { const A1 = s > 0 ? 'L' : 'R', A2 = s > 0 ? 'R' : 'L'; return [[0, both({ bp: 0.35, _h: 0.8, _k: 1.2, _a: 0.7, _b: 0.6, br: -0.25 * s })], [0.16, { br: -0.75 * s, bp: 0.1, [A2 + 'h']: -0.05, [A2 + 'k']: 0.1, [A2 + 'o']: 0.35, [A1 + 'h']: 0.9, [A1 + 'k']: 1.3, La: 2.4, Ra: 2.4, Lb: 0.2, Rb: 0.2, Le: 0.2, Re: 0.2 }], [0.42, { br: -1.42 * s, bp: 0, La: 3.0, Ra: 3.0, Lb: 0.05, Rb: 0.05, Le: 0.05, Re: 0.05, [A1 + 'h']: 0.7, [A1 + 'k']: 1.0, [A2 + 'o']: 0.45, sr: -0.15 * s, hr: 0.35 * s }], [0.75, { br: -1.55 * s, La: 2.7, Ra: 2.7, Le: 0.5, Re: 0.5, sr: 0 }], [1.15, { [A1 + 'h']: 1.0, [A2 + 'h']: 0.7, [A2 + 'k']: 0.9, [A2 + 'o']: 0.1, La: 1.4, Ra: 1.4, Le: 1.6, Re: 1.6, hr: 0 }]]; };
clip('diveL', dive(1), { rate: 40, down: 'side', free: true, side: 1 }); clip('diveR', dive(-1), { rate: 40, down: 'side', free: true, side: -1 });
clip('catchhigh', [[0, both({ _k: 0.6, _h: 0.4, _a: 1.6 })], [0.2, both({ air: 0.35, _k: 0.3, Rk: 1.2, Rh: 0.9, _h: 0.1, _a: 3.0, _b: 0.05, _e: 0.15, hp: -0.4 })], [0.45, both({ air: 0, _a: 1.4, _e: 1.8, _t: 0.5, Rh: 0.4, _k: 0.5, hp: 0.2 })], [0.8, both({ _k: 0.1, _h: 0.05 })]], { hit: 0.2, by: 'Rhand', rate: 34, free: true });
clip('scoop', [[0, both({ bp: 0.7, _h: 1.0, _k: 1.1, _a: 1.0, _b: 0.05, _e: 0.2, hp: 0.2 })], [0.25, both({ bp: 0.4, _a: 0.9, _e: 1.9, _t: 0.5, _k: 0.8, _h: 0.7 })], [0.6, both({ bp: 0.05, _k: 0.1, _h: 0.05 })]], { hit: 0, by: 'Rhand', rate: 24 });
clip('hold', [[0, both({ _a: 0.75, _b: 0.12, _t: 0.55, _e: 1.7, hp: 0.1 })]], { rate: 10, keep: true });
clip('punt', [[0, both({ _a: 1.0, _e: 0.6, bp: 0.05 })], [0.25, { Rh: -0.7, Rk: 1.5, La: 0.9, Lb: 0.9, Ra: 0.2 }], [0.42, { Rh: 0.8, Rk: 0.1, Rf: 0.6, bp: -0.1, La: 0.3 }], [0.58, { Rh: 1.8, Rk: 0.1, bp: -0.15, air: 0.15, Rf: 0.4 }], [0.95, { Rh: 0.1, Rk: 0.1, bp: 0, air: 0, Rf: 0, La: 0.1, Lb: 0.2 }]], { hit: 0.42, by: 'Rfoot', rate: 30 });
clip('beatendown', [[0, both({ _h: 1.35, _k: 0.5, _o: 0.3, bp: -0.15, _a: 0.9, _b: 0.25, _e: 0.5, sp: 0.5, hp: 0.65 })], [1.4, { hp: 0.8, sp: 0.55 }], [2.8, { hp: 0.65, sp: 0.5 }]], { rate: 7, loop: [0, 2.8], down: 'back', mood: 'sad' });  // sits in his goal, chin on his chest
clip('kickpost', [[0, { Rh: -0.5, Rk: 1.3, bp: 0.1, Ra: 0.4, Rb: 0.3 }], [0.22, { Rh: 0.8, Rk: 0.2 }], [0.42, { Rh: 0.9, Rk: 1.6, La: 1.1, Le: 1.2, Ra: 1.1, Re: 1.2, bp: 0.35, hp: -0.5, air: 0.12, Lk: 0.4 }], [0.6, { air: 0, Lk: 0.2 }], [0.78, { air: 0.13, Lk: 0.4 }], [0.96, { air: 0 }], [1.14, { air: 0.12 }], [1.32, { air: 0 }], [1.5, { air: 0.1 }], [1.7, { air: 0 }]], { rate: 24, mood: 'pain', free: true });   // he kicks the post and hops about holding the foot
clip('turnback', [[0, both({ _a: 0.75, _b: 0.05, _t: 0.95, _e: 1.95, sp: -0.08, hp: 0.35, hy: 0.3 })]], { rate: 7, keep: true, mood: 'angry' });   // arms folded, not talking to anybody
// ---- feelings
clip('hips', [[0, both({ _a: -0.35, _b: 0.85, _t: 1.5, _e: 1.75, hp: 0.25 })]], { rate: 7, keep: true });
clip('folded', [[0, both({ _a: 0.75, _b: 0.05, _t: 0.95, _e: 1.95 })]], { rate: 7, keep: true });
clip('knees', [[0, both({ bp: 0.75, _h: 0.95, _k: 0.5, _a: 0.95, _b: 0.12, _e: 0.15, hp: -0.4 })], [0.7, both({ sp: 0.07 })], [1.4, both({ sp: 0 })]], { rate: 7, loop: [0, 1.4] });
clip('headhands', [[0, both({ _a: 2.35, _b: 0.75, _t: 0.9, _e: 2.1, sp: -0.15, hp: -0.1 })], [0.9, both({ sp: 0.25, hp: 0.4, _k: 0.3, _h: 0.25 })]], { rate: 12, keep: true, mood: 'sad' });
clip('scream', [[0, both({ bp: 0.12, sp: 0.2, _a: 0.9, _b: 0.9, _e: 1.0, hp: -0.15, _k: 0.4, _h: 0.35 })], [0.25, { La: 1.6, Le: 0.3 }], [0.5, { La: 0.9, Le: 1.0, Ra: 1.6, Re: 0.3 }], [0.75, { Ra: 0.9, Re: 1.0 }]], { rate: 16, loop: [0, 0.75], mood: 'angry' });
clip('shrug', [[0, both({ _a: 0.7, _b: 0.6, _t: -0.7, _e: 1.3, hr: 0.2 })], [0.4, both({ _b: 0.75, hr: -0.15 })], [0.8, both({ _b: 0.6, hr: 0.2 })]], { rate: 12, loop: [0, 0.8], mood: 'angry' });   // "sta sam uradio?!"
clip('plead', [[0, both({ _a: 1.35, _b: 0.02, _t: 0.45, _e: 0.75, bp: 0.2, hp: -0.2 })], [0.18, both({ _a: 1.55 })], [0.36, both({ _a: 1.35 })]], { rate: 14, loop: [0, 0.36], mood: 'angry' });
clip('wall', [[0, both({ _a: 0.42, _b: -0.12, _t: 0.75, _e: 0.65, hp: 0.15, _k: 0.15, _o: -0.03 })]], { rate: 9, keep: true });   // both hands where they matter
clip('walljump', [[0, both({ _a: 0.42, _b: -0.12, _t: 0.75, _e: 0.65, _k: 0.8, _h: 0.6, hp: 0.4 })], [0.2, both({ air: 0.5, _k: 0.3, _h: 0.1, _f: 0.6 })], [0.42, both({ air: 0.42, _k: 0.8 })], [0.62, both({ air: 0, _k: 0.7, _h: 0.5, _f: 0 })], [0.9, both({ _k: 0.12, _h: 0.05, hp: 0 })]], { rate: 30, free: true });
clip('point', [[0, { Ra: 1.55, Rb: 0.25, Re: 0.05, Lb: 0.3, hp: -0.05 }], [1.2, {}]], { rate: 13 });
// ---- the referee: everything he does he does for the back row
clip('blow', [[0, { Ra: 1.9, Rb: 0.1, Rt: 0.75, Re: 1.95, La: 0.2, Lb: 0.3, sp: -0.12, hp: -0.15 }], [0.6, { sp: 0.12 }]], { rate: 18 });
clip('card', [[0, { Ra: 0.3, Rb: 0.1, Rt: 0.9, Re: 2.0, Lb: 0.6, Lt: 1.4, Le: 1.7, La: -0.2 }], [0.45, { Ra: 0.2, hp: 0.3 }], [0.7, { Ra: 3.05, Rb: 0.12, Rt: 0, Re: 0.05, Rf: 0.7, Lf: 0.7, sp: -0.12, hp: -0.25, air: 0 }], [2.2, { sp: -0.16 }], [2.6, { Ra: 0.2, Re: 0.5, Rf: 0.05, Lf: 0.05, sp: 0 }]], { rate: 20, card: true });
clip('playon', [[0, both({ _a: 1.5, _b: 0.25, _e: 0.1 })], [0.8, both({ _a: 1.7 })]], { rate: 12 });
clip('time', [[0, { La: 0.9, Lt: 0.9, Le: 1.6, hp: 0.5, Lb: 0.1 }], [0.7, { Ra: 1.0, Rt: 0.9, Re: 1.5 }], [0.85, { Ra: 1.15 }], [1.0, { Ra: 1.0 }], [1.15, { Ra: 1.15 }], [1.5, { Ra: 1.0 }]], { rate: 12 });     // taps his watch
clip('hitback', [[0, both({ bp: 0.6, sp: -0.4, hp: -0.6, _a: 1.9, _b: 0.9, Lh: 0.5, Lk: 0.4, Rh: -0.4, Rk: 0.5 })], [0.24, both({ bp: 1.3, air: 0.15, _a: 2.3 })], [0.42, both({ bp: 1.58, air: 0, _h: 0, _k: 0.3, hp: -0.4 })], [0.55, both({ _k: 0.9 })], [0.75, both({ _k: 0.15 })], [1.6, {}]], { rate: 34, down: 'front', root: [[0, 3], [0.42, 0]], mood: 'pain' });
clip('flag', [[0, { Ra: 3.0, Rb: 0.1, Re: 0.05 }], [1.8, {}]], { rate: 14 });
// ---- the celebrations (his friends' kind of stupid)
clip('kneeslide', [[0, both({ bp: -0.1, _h: 0.2, _k: 1.2, _a: 0.6, _b: 1.0 })], [0.16, both({ bp: -0.3, sp: -0.35, _h: 0.15, _k: 2.05, _f: 0.9, _o: 0.18, _a: 0.4, _b: 1.75, _e: 0.15, hp: -0.55 })], [1.5, both({ sp: -0.45 })], [1.75, both({ _b: 1.9, _e: 0.9 })], [2.0, both({ _b: 1.7, _e: 0.2 })], [2.25, both({ _b: 1.9, _e: 0.9 })], [2.6, both({ _b: 1.75, _e: 0.15 })]], { rate: 24, down: 'knees', root: [[0, 8], [0.4, 6.5], [1.5, 0]], mood: 'happy' });
clip('plane', [[0, both({ _b: 1.6, _a: 0.1, _e: 0.02, br: 0.3, bp: 0.12 })], [0.6, { br: -0.3 }], [1.2, { br: 0.3 }]], { rate: 12, loop: [0, 1.2], over: 'arms', mood: 'happy' });      // the arms only: the legs keep running
clip('shirtrun', [[0, both({ _a: 2.5, _b: 0.4, _t: 0.5, _e: 1.2, hp: 0.2 })], [0.3, both({ _a: 2.7, br: 0.12 })], [0.6, both({ _a: 2.5, br: -0.12 })]], { rate: 14, loop: [0, 0.6], over: 'arms', shirt: true, mood: 'happy' });
clip('shirton', [[0, both({ _a: 0.7, _t: 0.8, _e: 1.6, hp: 0.5, sp: 0.2 })], [0.3, both({ _a: 2.6, _e: 1.7, hp: 0.6 })]], { rate: 14, over: 'arms' });
clip('dance', [[0, { by: 0.35, Lh: 0.35, Lk: 0.7, Rh: 0.1, Rk: 0.5, La: 2.4, Lb: 0.4, Le: 0.8, Ra: 0.4, Rb: 0.6, Rt: 1.2, Re: 1.7, br: 0.14, hr: 0.2 }], [0.24, { by: 0, Lh: 0.2, Lk: 0.4, Rk: 0.4, Rh: 0.2, br: 0, La: 1.9 }], [0.48, { by: -0.35, Rh: 0.35, Rk: 0.7, Lh: 0.1, Lk: 0.5, La: 2.4, br: -0.14, hr: -0.2 }], [0.72, { by: 0, Lk: 0.4, Rk: 0.4, br: 0, La: 1.9 }], [0.96, { by: 0.35, Lh: 0.35, Lk: 0.7, Rh: 0.1, Rk: 0.5, La: 2.4, br: 0.14, hr: 0.2 }]], { rate: 20, loop: [0, 0.96], mood: 'happy' });
clip('kolo', [[0, both({ Lh: 0.9, Lk: 1.1, Rk: 0.25, _a: 0.6, _b: 1.35, _e: 0.15, air: 0.07, sp: -0.08 })], [0.2, both({ Lh: 0.1, Lk: 0.2, air: 0 })], [0.4, both({ Rh: 0.9, Rk: 1.1, Lk: 0.25, air: 0.07 })], [0.6, both({ Rh: 0.1, Rk: 0.2, air: 0 })], [0.8, both({ Lh: 0.9, Lk: 1.1, Rk: 0.25, air: 0.07 })]], { rate: 24, loop: [0, 0.8], mood: 'happy', free: true });
clip('robot', [[0, { La: 1.5, Le: 0.0, Ra: 0, Re: 1.55, by: 0.3, hy: 0.4 }], [0.3, {}], [0.42, { La: 0, Le: 1.55, Ra: 1.5, Re: 0.0, by: -0.3, hy: -0.4 }], [0.8, {}], [0.92, { La: 1.4, Lb: 1.4, Le: 1.55, Rb: 1.4, Re: 1.55, by: 0, hy: 0, bp: 0.35 }], [1.3, {}], [1.42, { bp: 0, La: 1.5, Le: 0, Ra: 0, Re: 1.55, Lb: 0.2, Rb: 0.2, by: 0.3, hy: 0.4 }]], { rate: 40, loop: [0, 1.42], mood: 'happy' });
clip('flip', [[0, both({ _k: 1.0, _h: 0.8, bp: 0.2, _a: -0.8 })], [0.2, both({ air: 0.6, bp: -0.5, _k: 0.3, _h: 0.1, _a: 2.6 })], [0.42, both({ air: 1.05, bp: -3.1, _h: 1.8, _k: 2.0, _a: 1.0 })], [0.62, both({ air: 0.55, bp: -5.3, _h: 0.9, _k: 0.9 })], [0.76, both({ air: 0, bp: -6.183, _h: 0.9, _k: 1.2, _a: 1.0, _b: 0.6 })], [1.0, both({ bp: -6.283, _h: 0.05, _k: 0.1, _a: 2.7, _b: 0.5, sp: -0.1 })], [1.7, {}]], { rate: 60, wrap: true, mood: 'happy', free: true });
clip('sleep', [[0, both({ bp: 0, br: -1.5, _h: 1.1, _k: 1.5, _a: 1.9, _t: 0.8, _e: 2.0, _b: 0.0, hr: 0.35, hp: 0.35 })], [1.2, { sp: 0.12 }], [2.4, { sp: 0 }]], { rate: 8, loop: [0, 2.4], down: 'side', mood: 'sleep' });
clip('sit', [[0, both({ _h: 1.5, _k: 1.85, _o: 0.65, bp: 0.05, _a: 0.8, _b: 0.15, _t: 0.4, _e: 0.9, hp: 0.35 })], [0.5, { Ra: 1.5, Re: 0.3 }], [0.68, { Ra: 0.7, Re: 0.1, sp: 0.15 }], [0.95, { Ra: 0.8, Re: 0.9, sp: 0 }], [1.5, { hy: 0.4 }], [2.1, { hy: -0.4 }], [2.6, { hy: 0 }]], { rate: 9, loop: [0, 2.6], down: 'sit', cards: true, mood: 'happy' });    // four of them sit down and deal themselves a hand of mau mau
clip('row', [[0, both({ _h: 1.35, _k: 0.35, bp: 0.25, sp: 0.3, _a: 1.45, _e: 0.05, hp: -0.3 })], [0.5, both({ bp: -0.35, sp: -0.1, _a: 1.0, _e: 1.6, _k: 0.15 })], [1.1, both({ bp: 0.25, sp: 0.3, _a: 1.45, _e: 0.05, _k: 0.35 })]], { rate: 14, loop: [0, 1.1], down: 'sit', mood: 'happy' });
clip('jumpup', [[0, both({ _k: 0.7, _h: 0.5, _a: 1.6, _b: 0.4 })], [0.2, both({ air: 0.4, _k: 0.4, _h: 0.1, _a: 2.9, _b: 0.35, _e: 0.2, hp: -0.3 })], [0.42, both({ air: 0, _k: 0.6, _h: 0.45, _a: 2.4 })], [0.52, both({ _k: 0.7, _h: 0.5 })]], { rate: 22, loop: [0, 0.52], mood: 'happy', free: true });
clip('hug', [[0, both({ _a: 1.45, _b: 0.35, _t: 0.8, _e: 0.7, bp: 0.12, hr: 0.3 })], [0.3, both({ _k: 0.4, _h: 0.3 })], [0.6, both({ _k: 0.1, _h: 0.05 })]], { rate: 12, loop: [0, 0.6], mood: 'happy' });
clip('pileon', [[0, both({ bp: 0.5, _a: 2.2, _b: 0.6, Lh: 0.6, Lk: 0.9 })], [0.25, both({ bp: 1.3, air: 0.9, _a: 2.6, _b: 0.9, _h: -0.1, _k: 0.4 })], [0.5, both({ bp: 1.55, air: 0, hp: -0.4, _k: 0.5 })], [0.75, { Lk: 1.2, Rk: 0.1 }], [1.0, { Rk: 1.2, Lk: 0.1 }], [1.25, { Lk: 1.2, Rk: 0.1 }]], { rate: 26, loop: [0.75, 1.25], down: 'front', ghost: true, mood: 'happy' });
clip('fists', [[0, both({ _a: 1.2, _b: 0.3, _t: 0.4, _e: 1.6, sp: -0.1, _k: 0.35, _h: 0.25 })], [0.18, both({ _a: 0.7, _e: 1.9, sp: 0.2, _k: 0.6, _h: 0.45 })], [0.36, both({ _a: 1.2, _e: 1.6, sp: -0.1, _k: 0.35, _h: 0.25 })]], { rate: 22, loop: [0, 0.36], mood: 'happy' });
clip('applaud', [[0, both({ _a: 1.3, _b: 0.2, _t: 0.25, _e: 0.9 })], [0.14, both({ _b: -0.05, _t: 0.5 })], [0.28, both({ _b: 0.2, _t: 0.25 })]], { rate: 24, loop: [0, 0.28], over: 'arms' });
clip('wave', [[0, { Ra: 2.8, Rb: 0.4, Re: 0.3 }], [0.25, { Rb: 0.75 }], [0.5, { Rb: 0.4 }]], { rate: 16, loop: [0, 0.5], over: 'arms', mood: 'happy' });

// where the part that strikes is when it strikes, in the body's frame at size 1: [x, y, z]
{ const M = new Float64Array(NB * 12), p = new Float32Array(NK); for (const n in CLIPS) { const c = CLIPS[n]; if (c.hit === undefined || !c.by) continue; sample(c, c.hit, p); fk(p, M); c.at = at(M, PT[c.by], [0, 0, 0]); } }
export const rootSpeed = (c, t) => { const r = c.root; if (!r) return 0; if (t <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (t < r[i][0]) return r[i - 1][1] + (r[i][1] - r[i - 1][1]) * (t - r[i - 1][0]) / (r[i][0] - r[i - 1][0]); return 0; };

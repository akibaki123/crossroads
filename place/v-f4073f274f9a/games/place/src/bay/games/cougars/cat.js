// THE COUGAR, one skinned mesh made here (a skin drawn round bones, about 7 thousand triangles, 1 draw) and how he moves. What he does and where he is: crowd/hunt.js; this file only makes a body do it.
//   const cat = await buildCat(); scene.add(cat.mesh); cat.frame(dt, { x, y, z, yaw, v, act, t, len, side, turn, gaze })     cat.mouth, cat.paws: where his teeth and forepaws are (the bay's metres)     cat.gore: 0..1 how red his face is
// Model space: he looks along +z, his feet at y 0. The bones lie flat side by side (no parent): pose() works out where each joint is and how it is turned.
import { due, pause, rest } from '../../core/breath.js';
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI * 2, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const SIZE = 1.18, HEAD = 1.2;                     // a big one, with a bigger head than he should have
// ---- the bones as he stands: where each begins
const J = { pelvis: [0, 0.66, -0.42], loin: [0, 0.69, -0.12], chest: [0, 0.65, 0.24], neck: [0, 0.72, 0.44], head: [0, 0.9, 0.66], jaw: [0, 0.865, 0.72],
  t0: [0, 0.7, -0.6], t1: [0, 0.66, -0.76], t2: [0, 0.62, -0.92], t3: [0, 0.58, -1.08], t4: [0, 0.55, -1.24], t5: [0, 0.53, -1.38] };
for (const [k, s] of [['L', 1], ['R', -1]]) { J['fu' + k] = [s * 0.12, 0.58, 0.32]; J['fl' + k] = [s * 0.14, 0.38, 0.22]; J['fp' + k] = [s * 0.14, 0.12, 0.27]; J['hu' + k] = [s * 0.11, 0.62, -0.44]; J['hl' + k] = [s * 0.14, 0.4, -0.27]; J['hm' + k] = [s * 0.14, 0.24, -0.52]; J['hp' + k] = [s * 0.14, 0.07, -0.47]; }
const NAMES = Object.keys(J), ID = Object.fromEntries(NAMES.map((n, i) => [n, i])), P0 = Object.fromEntries(NAMES.map((n) => [n, V(...J[n])]));

// ---- the skin: rounded cones [bone, from, to, r0, r1, melt] melted into each other
function flesh() {
  const L = [], a = (b, p, q, r0, r1, k = 0.05) => L.push([ID[b], p, q, r0, r1, k]);
  a('pelvis', [0, 0.645, -0.5], [0, 0.655, -0.3], 0.135, 0.15, 0.08); a('loin', [0, 0.65, -0.28], [0, 0.62, 0.02], 0.142, 0.158, 0.08); a('chest', [0, 0.605, 0.04], [0, 0.6, 0.3], 0.17, 0.165, 0.08); a('chest', [0, 0.7, 0.1], [0, 0.72, 0.3], 0.1, 0.11, 0.08);
  a('neck', [0, 0.68, 0.38], [0, 0.82, 0.56], 0.145, 0.125, 0.07); a('head', [0, 0.92, 0.66], [0, 0.915, 0.72], 0.118, 0.106, 0.035); a('head', [0, 0.885, 0.76], [0, 0.872, 0.83], 0.07, 0.058, 0.03); for (const s of [-1, 1]) { a('head', [s * 0.028, 0.862, 0.83], [s * 0.03, 0.86, 0.85], 0.04, 0.036, 0.015); a('head', [s * 0.065, 0.9, 0.7], [s * 0.06, 0.885, 0.74], 0.055, 0.045, 0.03); }
  for (let i = 0; i < 5; i++) a('t' + i, J['t' + i], J['t' + (i + 1)], 0.05 - i * 0.003, 0.047 - i * 0.003, i ? 0.02 : 0.05); a('t5', J.t5, [0, 0.52, -1.46], 0.04, 0.034, 0.02);
  for (const [k, s] of [['L', 1], ['R', -1]]) { const j = (n) => J[n + k];
    a('fu' + k, [s * 0.1, 0.66, 0.26], j('fl'), 0.105, 0.068, 0.06); a('fl' + k, j('fl'), j('fp'), 0.066, 0.046, 0.03); a('fp' + k, j('fp'), [s * 0.14, 0.06, 0.3], 0.046, 0.052, 0.02); for (const q of [-1.5, -0.5, 0.5, 1.5]) a('fp' + k, [s * 0.14 + q * 0.027, 0.04, 0.325], [s * 0.14 + q * 0.03, 0.03, 0.365 - Math.abs(q) * 0.012], 0.029, 0.025, 0.008);
    a('hu' + k, [s * 0.09, 0.6, -0.44], j('hl'), 0.135, 0.078, 0.06); a('hl' + k, j('hl'), j('hm'), 0.074, 0.044, 0.03); a('hm' + k, j('hm'), j('hp'), 0.042, 0.043, 0.02); for (const q of [-1.5, -0.5, 0.5, 1.5]) a('hp' + k, [s * 0.14 + q * 0.025, 0.04, -0.43], [s * 0.14 + q * 0.028, 0.03, -0.385 - Math.abs(q) * 0.012], 0.029, 0.024, 0.008); }
  return L;
}
const JAW = [['jaw', [0, 0.838, 0.72], [0, 0.812, 0.83], 0.046, 0.034, 0.02]].map((q) => [ID[q[0]], ...q.slice(1)]);
function cone(q, x, y, z) { const [, a, b, r0, r1] = q, X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], l = X * X + Y * Y + Z * Z, u = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / l); return Math.hypot(x - a[0] - X * u, y - a[1] - Y * u, z - a[2] - Z * u) - r0 - (r1 - r0) * u; }
function field(L, x, y, z) { let d = 9; for (const q of L) { const e = cone(q, x, y, z), k = q[5], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; }
// surface nets: one point in every cell the skin passes through, a quad over every edge it cuts
async function skin(L, lo, hi, C) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / C) + 1), [a, b, c] = n, F = new Float32Array(a * b * c).fill(9), id = (i, j, k) => i + a * (j + b * k), at = (i, j, k) => [lo[0] + i * C, lo[1] + j * C, lo[2] + k * C];
  for (const q of L) { await rest(); const r = Math.max(q[3], q[4]) + 0.09, A = [0, 1, 2].map((i) => Math.max(0, Math.floor((Math.min(q[1][i], q[2][i]) - r - lo[i]) / C))), B = [0, 1, 2].map((i) => Math.min(n[i] - 1, Math.ceil((Math.max(q[1][i], q[2][i]) + r - lo[i]) / C))); for (let k = A[2]; k <= B[2]; k++) for (let j = A[1]; j <= B[1]; j++) for (let i = A[0]; i <= B[0]; i++) { const o = id(i, j, k), e = cone(q, ...at(i, j, k)), d = F[o], m = q[5], h = Math.max(m - Math.abs(d - e), 0) / m; F[o] = Math.min(d, e) - h * h * m * 0.25; } }
  const pos = [], idx = [], P = new Int32Array(a * b * c).fill(-1);
  for (let k = 0; k < c - 1; k++, await rest()) for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { let x = 0, y = 0, z = 0, m = 0; const f = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); for (const [p, q] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if (f[p] < 0 !== f[q] < 0) { const u = f[p] / (f[p] - f[q]); x += (p & 1) + ((q & 1) - (p & 1)) * u; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * u; z += (p >> 2) + ((q >> 2) - (p >> 2)) * u; m++; } if (!m) continue; P[id(i, j, k)] = pos.length / 3; const o = at(i, j, k); pos.push(o[0] + x / m * C, o[1] + y / m * C, o[2] + z / m * C); }
  for (let k = 1; k < c - 1; k++, await rest()) for (let j = 1; j < b - 1; j++) for (let i = 1; i < a - 1; i++) { const f = F[id(i, j, k)] < 0; for (const [q, r, s] of [[id(i + 1, j, k), [0, 1, 0], [0, 0, 1]], [id(i, j + 1, k), [0, 0, 1], [1, 0, 0]], [id(i, j, k + 1), [1, 0, 0], [0, 1, 0]]]) { if (F[q] < 0 === f) continue; const w = (u, v) => P[id(i - r[0] * u - s[0] * v, j - r[1] * u - s[1] * v, k - r[2] * u - s[2] * v)], A = w(0, 0), B = w(1, 0), D = w(1, 1), E = w(0, 1); if (f) idx.push(A, B, D, A, D, E); else idx.push(A, D, B, A, E, D); } }
  const nor = new Float32Array(pos.length), e = 0.004; for (let i = 0; i < pos.length; i += 3) { if (due()) await pause(); const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]; for (let g = 0; g < 2; g++) { const f0 = field(L, pos[i], pos[i + 1], pos[i + 2]), X = field(L, pos[i] + e, pos[i + 1], pos[i + 2]) - f0, Y = field(L, pos[i], pos[i + 1] + e, pos[i + 2]) - f0, Z = field(L, pos[i], pos[i + 1], pos[i + 2] + e) - f0, l = Math.hypot(X, Y, Z) || 1; nor[i] = X / l; nor[i + 1] = Y / l; nor[i + 2] = Z / l; const m = Math.max(-0.01, Math.min(0.01, f0)); pos[i] -= nor[i] * m; pos[i + 1] -= nor[i + 1] * m; pos[i + 2] -= nor[i + 2] * m; } void x; void y; void z; }
  return { pos, nor, idx };
}
const C = (h) => new THREE.Color(h).toArray(), TAN = C('#c9813c'), BACK = C('#a5602a'), CREAM = C('#f3dcb4'), WHITE = C('#fff3df'), DARK = C('#3a2018'), PINK = C('#d8707a'), MOUTH = C('#5a1420');
const blend = (a, b, t) => [0, 1, 2].map((i) => mix(a[i], b[i], clamp(t)));
async function geometry() {
  const pos = [], nor = [], col = [], si = [], sw = [], red = [], idx = [], L = flesh(), wild = (x, y, z) => Math.sin(x * 23 + z * 9) * Math.sin(y * 19 - z * 13) * 0.5;
  const point = (S, i, colour, weights, mask) => { const p = [S.pos[i], S.pos[i + 1], S.pos[i + 2]], n = [S.nor[i], S.nor[i + 1], S.nor[i + 2]], w = weights(p, n); pos.push(...p); nor.push(...n); col.push(...colour(p, n, w)); for (let k = 0; k < 4; k++) { si.push(w[k] ? w[k][0] : 0); sw.push(w[k] ? w[k][1] : 0); } red.push(mask(p, n)); };
  const add = (S, ...how) => { const o = pos.length / 3; for (let i = 0; i < S.pos.length; i += 3) point(S, i, ...how); for (const i of S.idx) idx.push(i + o); }, addBig = async (S, ...how) => { const o = pos.length / 3; for (let i = 0; i < S.pos.length; i += 3) { if (due()) await pause(); point(S, i, ...how); } for (const i of S.idx) idx.push(i + o); };
  const body = await skin(L, [-0.32, -0.03, -1.52], [0.32, 1.08, 0.93], 0.032);
  await addBig(body, (p, n, w) => { const [x, y, z] = p, b = NAMES[w[0][0]]; let c = blend(TAN, BACK, sm(0.35, 0.95, n[1]) * 0.75 + wild(x, y, z) * 0.12);
    if (/pelvis|loin|chest|neck|^hu|^fu/.test(b)) c = blend(c, CREAM, sm(-0.25, -0.75, n[1])); if (/neck/.test(b) && n[2] > 0) c = blend(c, CREAM, sm(0.2, 0.7, n[2] - n[1])); if (/^[fh][ulmp]/.test(b)) c = blend(c, CREAM, sm(0.46, 0.2, y) * 0.3 + sm(0.14, 0.02, y) * 0.35); if (/^t[45]/.test(b)) c = blend(c, DARK, sm(-1.27, -1.36, z));
    if (b === 'head') { c = blend(c, WHITE, sm(0.79, 0.825, z) * sm(0.93, 0.89, y)); const s = Math.abs(x); c = blend(c, DARK, sm(0.775, 0.795, z) * sm(0.835, 0.815, z) * sm(0.045, 0.06, s) * 0.9); if (y > 0.955) c = blend(c, WHITE, sm(0.03, 0.012, Math.abs(s - 0.045)) * sm(0.765, 0.785, z) * sm(1.0, 0.975, y) * 0.75); if (n[1] < -0.5 && z > 0.74) c = blend(c, MOUTH, 0.9); c = blend(c, DARK, sm(0.007, 0.002, s) * sm(0.868, 0.876, z) * sm(0.875, 0.865, y)); } return c; },
  (p) => { const D = {}; for (const q of L) { const d = Math.max(0.004, cone(q, ...p) + 0.03); D[q[0]] = Math.min(D[q[0]] ?? 9, d); } const o = Object.entries(D).map(([b, d]) => [+b, d ** -4]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = o.reduce((a, q) => a + q[1], 0); for (const q of o) q[1] /= s; if (o[0][0] === ID.head && p[2] > 0.72) return [[ID.head, 1]]; return o; },
  (p) => Math.max(sm(0.74, 0.84, p[2]) * sm(0.99, 0.88, p[1] + Math.sin(p[0] * 70) * 0.012), sm(0.52, 0.6, p[2]) * sm(0.8, 0.7, p[1]) * 0.5, p[2] > 0.1 ? sm(0.2, 0.08, p[1] + Math.sin(p[0] * 60 + p[2] * 50) * 0.02) * 0.9 : 0));
  await rest(); add(await skin(JAW, [-0.08, 0.72, 0.62], [0.08, 0.92, 0.9], 0.016), (p, n) => (n[1] > 0.45 ? MOUTH : blend(CREAM, WHITE, 0.5)), () => [[ID.jaw, 1]], () => 1);
  // eyes, nose, ears, teeth, tongue: small shapes, each on one bone
  const put = (g, b, c, m = 0) => { g = g.index ? g : g.toNonIndexed(); g.computeVertexNormals(); add({ pos: g.attributes.position.array, nor: g.attributes.normal.array, idx: g.index ? g.index.array : [...Array(g.attributes.position.count).keys()] }, typeof c === 'function' ? c : () => c, () => [[ID[b], 1]], () => m); };
  const ball = (x, y, z, a, b, c, n = 8, m = 6) => new THREE.SphereGeometry(1, n, m).scale(a, b, c).translate(x, y, z), spike = (x, y, z, r, h) => new THREE.ConeGeometry(r, Math.abs(h), 5).rotateX(h < 0 ? Math.PI : 0).translate(x, y + h / 2, z);
  for (const s of [-1, 1]) {
    put(ball(s * 0.047, 0.948, 0.793, 0.03, 0.026, 0.017, 10, 7), 'head', C('#1a0e0a')); put(ball(s * 0.047, 0.948, 0.799, 0.0255, 0.0215, 0.016, 10, 7), 'head', C('#ffe03a')); put(ball(s * 0.043, 0.946, 0.812, 0.0078, 0.0135, 0.005, 7, 5), 'head', C('#050302'));
    const ear = new THREE.SphereGeometry(1, 10, 6, 0, PI2, 0, 1.75).scale(0.046, 0.066, 0.02).rotateX(-0.15).rotateZ(-s * 0.42).translate(s * 0.083, 1.005, 0.655); put(ear, 'head', (p, n) => (n[2] > 0.25 ? blend(PINK, CREAM, 0.45) : blend(DARK, TAN, 0.25)));
    put(spike(s * 0.027, 0.838, 0.862, 0.0085, -0.05), 'head', C('#fffbea')); put(spike(s * 0.021, 0.836, 0.852, 0.0075, 0.038), 'jaw', C('#fffbea'));
    for (const q of [0, 1, 2]) put(new THREE.BoxGeometry(0.11, 0.0022, 0.0022).rotateZ(s * (0.16 - q * 0.16)).rotateY(s * 0.35).translate(s * 0.105, 0.872 - q * 0.012, 0.842), 'head', C('#fff8ea'));
  }
  put(ball(0, 0.888, 0.882, 0.021, 0.014, 0.012), 'head', PINK); for (const q of [-0.012, -0.004, 0.004, 0.012]) put(spike(q, 0.836, 0.873, 0.004, -0.014), 'head', C('#fffbea')); put(ball(0, 0.853, 0.79, 0.022, 0.008, 0.055), 'jaw', C('#e0606c'));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setAttribute('aRed', new THREE.Float32BufferAttribute(red, 1)); g.setIndex(idx); return g;
}

// ---- a pose in numbers. Radians and metres; pitch up, yaw to his left, roll to his left are plus. feet: x y z of the pads and how far the paw is bent back, FL FR HL HR
const K = ['y', 'z', 'pitch', 'yaw', 'roll', 'arch', 'bend', 'neckP', 'neckY', 'headP', 'headY', 'headR', 'jaw', 'tailP', 'tailY', 'tailC', 'x', 'paw'], F0 = K.length, NUM = F0 + 16, I = Object.fromEntries(K.map((k, i) => [k, i]));
const REST = [[0.14, 0, 0.3], [-0.14, 0, 0.3], [0.14, 0, -0.42], [-0.14, 0, -0.42]];
const foot = (g, i, x, y, z, b = 0) => { const o = F0 + i * 4; g[o] = x; g[o + 1] = y; g[o + 2] = z; g[o + 3] = b; };
const stand = (g) => { g.fill(0); g[I.neckP] = -0.22; g[I.headP] = 0.12; REST.forEach((r, i) => foot(g, i, ...r)); };
// going: ph in strides, v m/s (minus: backwards), k 0 walk .. 1 gallop
const WALK = [0.25, 0.75, 0, 0.5], RUN = [0.6, 0.47, 0, 0.13];
export const strideOf = (v) => { const k = sm(2.6, 5.5, Math.abs(v)); return mix(0.75 + Math.abs(v) * 0.32, 1.35 + Math.abs(v) * 0.2, k); };
function gait(g, ph, v, T, SL) {
  const a = Math.abs(v), k = sm(2.6, 5.5, a), D = mix(0.62, 0.27, k), L = strideOf(v) / SL, d = v < 0 ? -1 : 1, amp = Math.min(1, a / 0.5);
  for (let i = 0; i < 4; i++) { let p = (ph + 1 - mix(WALK[i], RUN[i], k)) % 1; const hind = i > 1, reach = L * D * d, c = REST[i][2] + (hind ? mix(0, 0.1, k) : mix(0.02, 0.06, k)); let y = 0, z, b = 0;
    if (p < D) { const u = p / D; z = c + reach * (0.5 - u); b = sm(0.65, 1, u) * mix(0.5, 1.1, k); } else { const u = (p - D) / (1 - D), e = u * u * (3 - 2 * u); z = c + reach * (e - 0.5) + Math.sin(u * PI2) * -0.05 * k; y = Math.sin(Math.min(1, u * 1.08) * Math.PI) ** 0.8 * mix(0.09, hind ? 0.17 : 0.24, k) * amp; b = mix(1.0, 1.6, k) * Math.sin(Math.min(1, u * 1.2) * Math.PI) * (1 - u * 0.35); }
    foot(g, i, REST[i][0] * mix(1, 0.72, k), y, z, b * amp); }
  // stretched when the hind feet have pushed off, gathered when the forefeet have
  const s = Math.cos(PI2 * (ph - 0.42)), w = Math.sin(PI2 * ph * 2 + 0.6), air = Math.cos(PI2 * 2 * (ph - 0.42));
  g[I.y] = mix(Math.sin(PI2 * 2 * ph + 1) * 0.012, -0.035 + air * 0.04, k) * amp; g[I.pitch] = k * Math.sin(PI2 * (ph - 0.22)) * 0.13; g[I.arch] = k * (-s * 0.42 + 0.06); g[I.z] = k * -s * 0.03;
  g[I.neckP] = mix(-0.32, -0.46 - s * 0.12, k) - g[I.pitch] * 0.6; g[I.headP] = mix(0.2, 0.3 + s * 0.1, k) - g[I.pitch] * 0.5; g[I.jaw] = k * 0.16; g[I.yaw] = (1 - k) * Math.sin(PI2 * ph) * 0.05 * amp; g[I.bend] = -g[I.yaw] * 2; g[I.roll] = (1 - k) * Math.cos(PI2 * ph) * 0.03 * amp;
  g[I.tailP] = mix(-0.25, 0.12 + Math.sin(PI2 * (ph - 0.1)) * 0.25, k); g[I.tailC] = mix(0.45, 0.05 - s * 0.14, k); g[I.tailY] = Math.sin(T * 2.2) * 0.1 * (1 - k); void w;
}
const pads = (g, z, x = 0.17, h = 0) => { for (const i of [0, 1]) foot(g, i, (i ? -1 : 1) * x, h, z, 0); };
// what he does, at t seconds into it, out of len
const ACT = {
  leap(g, t, len, q) { const u = clamp(t / len), up = sm(0, 0.45, u), dn = sm(0.55, 1, u); g[I.pitch] = mix(0.42, -0.34, sm(0.1, 0.95, u)) * Math.min(1, q.arc / 0.4 + 0.45); g[I.arch] = -0.36 * Math.sin(Math.PI * Math.min(1, u * 1.3)) + 0.3 * dn; g[I.neckP] = -0.35 - g[I.pitch] * 0.6; g[I.headP] = 0.2 - g[I.pitch] * 0.2; g[I.jaw] = 0.35 + 0.55 * sm(0.3, 0.8, u); g[I.tailP] = mix(-0.2, 0.55, u); g[I.tailC] = -0.12;
    for (const i of [0, 1]) { const s = i ? -1 : 1; foot(g, i, s * mix(0.13, 0.2, up), mix(0.3, 0.34, up) * (1 - dn) + 0.02, mix(0.42, 0.86, up) - dn * 0.12, 0.5 - up * 0.7); foot(g, i + 2, s * 0.13, mix(0.02, 0.36, up) * (1 - dn * 0.9), mix(-0.78, -0.98, Math.min(1, u * 3)) + sm(0.35, 0.95, u) * 0.86, 1.4 * (1 - dn)); } },
  maul(g, t, len, q) { const w = Math.sin(t * 34) * Math.sin(Math.min(1, t * 5) * 1.57), rip = Math.max(0, Math.sin(t * 7.5 - 1)) ** 3; g[I.y] = -0.03; g[I.pitch] = -0.2; g[I.arch] = 0.2 - rip * 0.25; g[I.z] = -0.05 - rip * 0.06; g[I.neckP] = -1.0 + rip * 0.55; g[I.neckY] = w * 0.3; g[I.headP] = -0.1 + rip * 0.35; g[I.headY] = w * 0.45; g[I.headR] = -w * 0.5; g[I.bend] = w * 0.1; g[I.jaw] = 0.45 - 0.35 * sm(0.03, 0.1, t); g[I.tailP] = 0.1; g[I.tailY] = Math.sin(t * 11) * 0.45; g[I.tailC] = 0.25;
    foot(g, 0, 0.18, 0.2, 0.47 + w * 0.02, 0.1); foot(g, 1, -0.18, 0.2, 0.52 - w * 0.02, 0.1); foot(g, 2, 0.21, 0, -0.5, 0.2); foot(g, 3, -0.21, 0, -0.38, 0); void q; },
  // over a player who lies there: into his face, then all of it
  over(g, t, len, q) { const o = 0.5 + 0.5 * Math.sin(t * 13), d = sm(0.75, 1.0, t); g[I.y] = -0.05; g[I.pitch] = -0.16; g[I.z] = -0.06 + d * 0.16; g[I.neckP] = -0.5 + Math.sin(t * 9) * 0.06 - d * 0.25; g[I.headP] = 0.3 + d * 0.1; g[I.headY] = Math.sin(t * 7) * 0.12; g[I.headR] = Math.sin(t * 5) * 0.18; g[I.jaw] = 0.45 + o * 0.35 + d * 0.3; g[I.tailP] = 0.3; g[I.tailY] = Math.sin(t * 11) * 0.45; g[I.tailC] = 0.1; foot(g, 0, 0.24, 0.02, 0.5, 0); foot(g, 1, -0.24, 0.02, 0.44, 0); foot(g, 2, 0.2, 0, -0.48, 0.1); foot(g, 3, -0.2, 0, -0.38, 0); void q; },
  toss(g, t, len, q) { const e = clamp((t - (len - 0.3)) / 0.26), w = Math.sin(t * 19) * (1 - e) * Math.min(1, t * 5); g[I.y] = -0.02 + Math.abs(w) * 0.03; g[I.pitch] = 0.1 + e * 0.12; g[I.neckP] = 0.12 - (1 - Math.min(1, t * 5)) * 0.9 + e * 0.3; g[I.neckY] = w * 0.55 + e * 0.8 * q.side; g[I.headY] = w * 0.5 + e * 0.6 * q.side; g[I.headR] = -w * 0.55; g[I.headP] = -0.1; g[I.bend] = w * 0.3 + e * 0.4 * q.side; g[I.yaw] = -w * 0.12; g[I.roll] = w * 0.1; g[I.jaw] = 0.16 + e * 0.7; g[I.tailY] = -w * 0.8; g[I.tailP] = 0.2; g[I.tailC] = 0.1;
    foot(g, 0, 0.23, Math.max(0, -w) * 0.07, 0.36, 0); foot(g, 1, -0.23, Math.max(0, w) * 0.07, 0.36, 0); foot(g, 2, 0.2, 0, -0.46, 0.1); foot(g, 3, -0.2, 0, -0.46, 0.1); },
  drag(g, t, len, q) { gait(g, q.ph, -1.9, q.T, SIZE); const w = Math.sin(t * 13); g[I.y] = -0.1 + w * 0.02; g[I.z] = -0.06 + w * 0.03; g[I.pitch] = -0.06; g[I.arch] = 0.12; g[I.neckP] = -0.72 + w * 0.12; g[I.headP] = 0.32 + w * 0.12; g[I.headR] = w * 0.12; g[I.headY] = Math.sin(t * 6.5) * 0.2; g[I.jaw] = 0.14; g[I.tailP] = 0.35; g[I.tailY] = Math.sin(t * 9) * 0.35; g[I.tailC] = 0.2; },
  swipe(g, t, len, q) { gait(g, q.ph, q.v, q.T, SIZE); const u = clamp(t / 0.42), s = q.side, i = s > 0 ? 0 : 1, a = mix(1.3, -0.9, sm(0.2, 0.75, u)), r = 0.5 * Math.sin(Math.PI * clamp(u * 1.1)) + 0.12, h = sm(0, 0.22, u) * sm(1, 0.72, u); if (h > 0) { const o = F0 + i * 4; g[o] = mix(g[o], s * (0.1 + Math.sin(a) * r), h); g[o + 1] = mix(g[o + 1], 0.62 + 0.12 * Math.sin(u * 3), h); g[o + 2] = mix(g[o + 2], 0.42 + Math.cos(a) * r, h); g[o + 3] = mix(g[o + 3], -0.3, h); } g[I.roll] = -s * 0.22 * h; g[I.bend] = s * 0.3 * Math.sin(u * 5) * h; g[I.pitch] += 0.16 * h; g[I.neckY] = s * 0.45 * (1 - u); g[I.headY] = s * 0.3 * (1 - u); g[I.jaw] = 0.75 * h; g[I.headP] += 0.12; },
  look(g, t, len, q) { const u = sm(0, 0.16, t), p = Math.sin(t * 15) * 0.5 + 0.5; g[I.neckP] = mix(-0.9, 0.42, u); g[I.headP] = mix(0, -0.3, u); g[I.headR] = sm(0.32, 0.45, t) * 0.38 * q.side; g[I.jaw] = 0.14 + p * 0.13; g[I.y] = 0.01 + p * 0.006; g[I.pitch] = 0.05 * u; g[I.headY] = Math.sin(t * 1.4) * 0.2; g[I.tailP] = -0.1; g[I.tailC] = 0.5; g[I.tailY] = Math.sin(t * 6) * 0.35; foot(g, 0, 0.17, 0.0, 0.36, 0); foot(g, 1, -0.16, 0, 0.27, 0); foot(g, 2, 0.17, 0, -0.52, 0.15); foot(g, 3, -0.17, 0, -0.36, 0); },
  roar(g, t, len, q) { const u = sm(0.05, 0.25, t) * sm(len, len - 0.15, t), s = Math.sin(t * 52) * 0.03 * u; g[I.y] = -0.05 * u; g[I.pitch] = -0.1 * u; g[I.z] = -0.04 + 0.1 * u; g[I.arch] = 0.16 - 0.34 * u; g[I.neckP] = mix(0.35, -0.3, u); g[I.headP] = mix(-0.2, 0.62, u) + s; g[I.headY] = Math.sin(t * 5) * 0.16 + s; g[I.jaw] = 0.15 + 0.95 * u; g[I.tailP] = mix(-0.2, 0.75, u); g[I.tailC] = -0.2 * u; g[I.tailY] = Math.sin(t * 13) * 0.25; foot(g, 0, 0.23, 0, 0.42, 0); foot(g, 1, -0.23, 0, 0.36, 0); foot(g, 2, 0.2, 0, -0.46, 0.1); foot(g, 3, -0.2, 0, -0.4, 0); void q; },
  // he sits down, licks a paw as if nothing had been, looks round, gets up
  lick(g, t, len, q) { const s = sm(0.05, 0.4, t) * sm(len, len - 0.3, t), l = sm(0.45, 0.65, t) * sm(len - 0.65, len - 0.85, t), n = Math.sin(t * 8.5), out = sm(len - 0.85, len - 0.65, t); g[I.y] = -0.36 * s; g[I.z] = 0.1 * s; g[I.pitch] = 0.8 * s; g[I.arch] = -0.1 * s; g[I.neckP] = mix(0, -0.1, s) - l * (0.75 + n * 0.1); g[I.headP] = -0.55 * s + l * (-0.18 + n * 0.24); g[I.headY] = -l * 0.35 + out * Math.sin((t - len) * 6) * 0.5; g[I.headR] = -l * 0.3; g[I.neckY] = -l * 0.12; g[I.jaw] = l * (0.32 + n * 0.12) + 0.05; g[I.tailP] = mix(-0.2, -0.95, s); g[I.tailC] = mix(0.4, -0.08, s); g[I.tailY] = 0.32 * s + Math.sin(t * 2.4) * 0.1;
    foot(g, 0, 0.12, 0, 0.17, 0); g[I.paw] = l; foot(g, 1, -0.12, 0, 0.17, l * -0.5); foot(g, 2, 0.2, 0, mix(-0.42, -0.2, s), 0); foot(g, 3, -0.2, 0, mix(-0.42, -0.2, s), 0); void q; },
};

// ---- from the numbers to the bones
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), X = V(1, 0, 0), t1 = V(), t2 = V(), t3 = V(), t4 = V();
const turned = (out, p, y, r) => out.setFromEuler(e1.set(-p, y, r));   // (pitch up is minus about x when one looks along +z)
export class Pose {
  constructor() { this.B = NAMES.map(() => ({ p: V(), q: new THREE.Quaternion() })); this.g = new Float32Array(NUM); this.was = new Float32Array(NUM); this.now = new Float32Array(NUM); stand(this.now); }
  b(n) { return this.B[ID[n]]; }
  hang(n, o, q) { const b = this.b(n), a = this.b(o); b.p.copy(P0[n]).sub(P0[o]).applyQuaternion(a.q).add(a.p); if (n === 'jaw') b.p.sub(a.p).multiplyScalar(HEAD).add(a.p); if (q) b.q.copy(a.q).multiply(q); else b.q.copy(a.q); return b; }   // n sits on o as it does at rest, and is turned by q against it
  limb(b, from, to, n0, n1, pole) { // a bone from a to b, its own bend plane held towards pole
    const d0 = t1.copy(P0[n1]).sub(P0[n0]).normalize(), d1 = t2.copy(to).sub(from).normalize(); b.p.copy(from); b.q.setFromUnitVectors(d0, d1); t3.copy(X).applyQuaternion(b.q); t4.copy(pole).addScaledVector(d1, -pole.dot(d1)); if (t4.lengthSq() > 1e-6) { t4.normalize(); t3.addScaledVector(d1, -t3.dot(d1)).normalize(); const c = clamp(t3.dot(t4), -1, 1), s = Math.sign(t3.cross(t4).dot(d1)) || 1; b.q.premultiply(q2.setFromAxisAngle(d1, Math.acos(c) * s)); }
  }
  set(g) {
    const p = this.b('pelvis'), qt = q1; turned(p.q, g[I.pitch] - g[I.arch] * -0.6, g[I.yaw], g[I.roll]); p.p.copy(P0.pelvis).add(t1.set(g[I.x], g[I.y] + Math.sin(g[I.pitch]) * -0.25, g[I.z])); if (g[I.pitch] > 0.5) p.p.y += Math.sin(g[I.pitch]) * 0.25;
    this.hang('loin', 'pelvis', turned(qt, -g[I.arch] * 0.6, g[I.bend] * 0.4, 0)); this.hang('chest', 'loin', turned(qt, -g[I.arch] * 0.6, g[I.bend] * 0.6, 0)); this.hang('neck', 'chest', turned(qt, g[I.neckP], g[I.neckY], g[I.headR] * 0.3)); this.hang('head', 'neck', turned(qt, g[I.headP], g[I.headY], g[I.headR] * 0.7)); this.hang('jaw', 'head', turned(qt, -g[I.jaw] * 0.75, 0, 0));
    this.hang('t0', 'pelvis', turned(qt, -g[I.tailP] - g[I.arch] * 0.4 - g[I.pitch] * 0.5, g[I.tailY] * 0.6, 0)); for (let i = 1; i < 6; i++) this.hang('t' + i, 't' + (i - 1), turned(qt, -g[I.tailC] * 0.35, g[I.tailY] * 0.42, 0));
    if (g[I.paw] > 0.01) { const h = this.b('head'), o = F0 + 4, m = V(-0.03, -0.115, 0.215).applyQuaternion(h.q).add(h.p), k = g[I.paw]; g[o] = mix(g[o], m.x, k); g[o + 1] = mix(g[o + 1], m.y, k); g[o + 2] = mix(g[o + 2], m.z, k); }   // (the paw he licks is held to his tongue)
    for (let i = 0; i < 4; i++) { const o = F0 + i * 4, s = i % 2 ? 'R' : 'L', fore = i < 2, n = fore ? ['fu', 'fl', 'fp'] : ['hu', 'hl', 'hm'], host = this.b(fore ? 'chest' : 'pelvis'), pad = t1.set(g[o], g[o + 1], g[o + 2]).clone(), bend = g[o + 3];
      const root = V().copy(P0[n[0] + s]).sub(P0[fore ? 'chest' : 'pelvis']); if (fore) root.z += clamp((pad.z - 0.34) * 0.16, -0.07, 0.08); root.applyQuaternion(host.q).add(host.p);
      const side = V(1, 0, 0).applyQuaternion(host.q); side.y *= 0.3; side.normalize();
      // the last joint over the pads: the wrist (the hock) stands up from them, further back the more the paw is bent
      const h = fore ? V(0, 0.12, -0.05) : V(0, 0.24, -0.1); h.applyAxisAngle(side, fore ? bend * 0.8 : bend * 0.62); if (!fore) h.applyAxisAngle(side, clamp((pad.z + 0.45) * -0.5, -0.35, 0.3)); const j = pad.clone().add(h);
      const l1 = P0[n[0] + s].distanceTo(P0[n[1] + s]), l2 = P0[n[1] + s].distanceTo(P0[n[2] + s]), d = j.clone().sub(root); let l = d.length(); const most = (l1 + l2) * 0.985; if (l > most) { const cut = l - most; j.addScaledVector(d, -cut / l); pad.addScaledVector(d, -cut / l); d.setLength(most); l = most; } l = Math.max(l, Math.abs(l1 - l2) + 0.02);
      const c = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), dir = d.clone().normalize(), out = side.clone().cross(dir).multiplyScalar(fore ? 1 : -1); const m = root.clone().addScaledVector(dir, l1 * c).addScaledVector(out.normalize(), l1 * Math.sqrt(Math.max(0, 1 - c * c)));
      if (!fore && m.y > root.y - 0.07) { m.y = root.y - 0.07; m.sub(root).setLength(l1).add(root); const k = j.clone(); j.sub(m).setLength(l2).add(m); pad.add(j).sub(k); }   // (a cat's knee never comes over his hip)
      this.limb(this.b(n[0] + s), root, m, n[0] + s, n[1] + s, side); this.limb(this.b(n[1] + s), m, j, n[1] + s, n[2] + s, side);
      if (fore) { const f = this.b('fp' + s); f.p.copy(j); f.q.setFromAxisAngle(side, bend * 0.8); q2.setFromUnitVectors(X, t4.set(side.x, 0, side.z).normalize()); f.q.multiply(q2); }
      else { const f = this.b('hp' + s), to = t4.copy(j).sub(h).add(t3.set(0, 0.07, -0.05).applyAxisAngle(side, bend * 0.4)).clone(); this.limb(this.b('hm' + s), j, to, 'hm' + s, 'hp' + s, side); f.p.copy(to); f.q.setFromAxisAngle(side, bend * 0.75); q2.setFromUnitVectors(X, t4.set(side.x, 0, side.z).normalize()); f.q.multiply(q2); } }
  }
}
export class Mover { // from what he does to a pose, without a jump between two things he does
  constructor() { this.pose = new Pose(); this.ph = 0; this.T = 0; this.v = 0; this.last = null; this.cut = 0.1; this.fade = 1; this.lean = 0; }
  step(dt, s) { // s: { v, act, t, len, side, turn (rad/s), arc, gazeY }
    const P = this.pose, g = P.g; this.T += dt; const v = Math.abs(s.v); this.v += (v - this.v) * (1 - Math.exp(-dt * 14)); this.ph = (this.ph + dt * (s.act === 'drag' ? -1.9 / strideOf(1.9) : this.v / strideOf(this.v)) + 1) % 1; const key = s.act + (s.act === 'run' || !ACT[s.act] ? '' : s.at);
    if (key !== this.last) { P.was.set(P.now); this.fade = 0; this.last = key; this.cut = s.act === 'leap' ? 0.09 : s.act === 'swipe' ? 0.08 : s.act === 'lick' ? 0.25 : 0.13; }
    stand(g); const q = { ph: this.ph, v: Math.max(3, this.v), T: this.T, side: s.side || 1, arc: s.arc || 0.4 };
    if (ACT[s.act]) ACT[s.act](g, s.t, s.len, q); else if (this.v > 0.15) gait(g, this.ph, this.v, this.T, SIZE); else { g[I.tailP] = -0.35; g[I.tailC] = 0.45; g[I.tailY] = Math.sin(this.T * 1.6) * 0.3; g[I.y] = Math.sin(this.T * 3) * 0.004; }
    this.lean += (clamp((s.turn || 0) * 0.07, -0.4, 0.4) - this.lean) * (1 - Math.exp(-dt * 10)); if (!ACT[s.act] || s.act === 'swipe') { const k = sm(1, 5, this.v); g[I.roll] -= this.lean * 0.55 * k; g[I.bend] += this.lean * 0.9; g[I.neckY] += this.lean * 0.8 + clamp(s.gazeY || 0, -0.7, 0.7) * 0.5; g[I.tailY] -= this.lean * 1.4; for (let i = 0; i < 4; i++) g[F0 + i * 4] += this.lean * 0.16 * k; }
    this.fade = Math.min(1, this.fade + dt / this.cut); const f = this.fade * this.fade * (3 - 2 * this.fade); for (let i = 0; i < NUM; i++) P.now[i] = mix(P.was[i], g[i], f); P.set(P.now); return P;
  }
}
export async function buildCat({ renderer = null } = {}) {
  void renderer; const g = await geometry(), U = { uGore: { value: 0 }, uLamp: { value: V(0.3, 0.26, 0.22) } }, mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute float aRed; varying float vRed; varying vec3 vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRed = aRed; vUp = objectNormal;'); s.fragmentShader = 'uniform float uGore; uniform vec3 uLamp; varying float vRed; varying vec3 vUp;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.006, 0.01), smoothstep(0.25, 0.6, vRed * uGore * 1.25));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uLamp * (0.95 + 0.5 * vUp.y);'); };
  const bones = NAMES.map((n) => { const b = new THREE.Bone(); b.position.copy(P0[n]); return b; }), mesh = new THREE.SkinnedMesh(g, mat); for (const b of bones) mesh.add(b); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.scale.setScalar(SIZE); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'cougar';
  const M = new Mover(), cat = { mesh, mover: M, tris: g.index.count / 3, gore: 0, mouth: V(), paws: [V(), V()],
    frame(dt, s) { const P = M.step(dt, s); P.B.forEach((b, i) => { bones[i].position.copy(b.p); bones[i].quaternion.copy(b.q); }); bones[ID.head].scale.setScalar(HEAD); bones[ID.jaw].scale.setScalar(HEAD); mesh.position.set(s.x, s.y, s.z); mesh.rotation.y = s.yaw; mesh.updateMatrixWorld(true); U.uGore.value = cat.gore; if (s.lamp) U.uLamp.value.set(...s.lamp); cat.mouth.set(0, -0.066, 0.2).applyQuaternion(P.b('head').q).add(P.b('head').p).applyMatrix4(mesh.matrixWorld); ['fpL', 'fpR'].forEach((n, i) => cat.paws[i].copy(P.b(n).p).applyMatrix4(mesh.matrixWorld)); },
    dispose() { g.dispose(); mat.dispose(); mesh.removeFromParent(); } };
  return cat;
}

// The small things that make it a town: lamps, palms, trees, pots, cats, laundry, cables, strings of bulbs, tables, boats.
// Each draws into the pile it is given (sketch units) and says to `col` what can't be walked through.
import * as THREE from 'three';
import { TAU, rng, turn } from './lib.js';

const WARM = '#ffc56a';
// a loudspeaker of the town's radio (bay/sound/radio.js): a grey horn on an arm, looking along yaw a little down
export function horn(c, P, x, y, z, yaw = 0) {
  P.at(x, y, z, yaw).box(0.07, 0.07, 0.34, '#2a3438', 0, 0, 0.17, { m: 'metal' }).at(0, 0, 0.36, 0, 0.18).box(0.24, 0.24, 0.2, '#4a5a60', 0, -0.12, 0, { m: 'metal' }).cyl(0.34, 0.1, 0.36, '#c8d0cc', 0, 0, 0.1, { rx: Math.PI / 2, m: 'metal', open: true }, 12).cyl(0.07, 0.07, 0.1, '#d8933a', 0, 0, 0.14, { rx: Math.PI / 2, m: 'metal' }, 8).end().end();
  (c.speakers ||= []).push([x + Math.sin(yaw) * 0.4, y, z + Math.cos(yaw) * 0.4]);
}
// one of its two sets, on a stand: a red box with a dial that glows
export function radioSet(c, P, x, y, z, yaw = 0) {
  P.at(x, y, z, yaw).cyl(0.34, 0.42, 1.05, '#7a4a28', 0, 0, 0, { m: 'planks' }, 10).box(1.15, 0.72, 0.42, '#c8342e', 0, 1.05, 0, { m: 'lacquer' }).box(1.2, 0.07, 0.47, '#f0e2c0', 0, 1.75, 0, { m: 'lacquer' }).box(0.6, 0.2, 0.02, '#ffd98a', 0.2, 1.42, 0.215, { glow: true });
  for (let i = 0; i < 5; i++) P.box(0.3, 0.03, 0.02, '#3a1414', -0.33, 1.24 + i * 0.09, 0.215); for (const s of [0, 1]) P.cyl(0.075, 0.075, 0.06, '#f0e2c0', 0.05 + s * 0.3, 1.24, 0.23, { rx: Math.PI / 2, m: 'metal' }, 12); P.rod([0.45, 1.8, 0], [0.75, 2.75, -0.1], 0.018, '#c8d0cc', { m: 'metal' }); P.end();
  c.col.circle(x, z, 0.62, y - 0.5, y + 1.9); c.lamp(x + Math.sin(yaw), y + 1.6, z + Math.cos(yaw), '#ffcf80', 0.35, 4); (c.radios ||= []).push([x, y, z]);
}
export function lamp(c, P, x, y, z, { color = '#2c4742', on = true, power = 1, h = 4, basket = false } = {}) {
  const I = '#1f2f30', M = { m: 'metal' };
  P.cyl(0.24, 0.36, 0.2, color, x, y, z, M, 8).cyl(0.13, 0.2, 0.55, color, x, y + 0.2, z, M, 8).torus(0.14, 0.04, '#b98a3e', x, y + 0.78, z, { rx: Math.PI / 2, m: 'metal' }, 4, 8).cyl(0.062, 0.095, h - 0.7, I, x, y + 0.7, z, M, 6).torus(0.1, 0.035, '#b98a3e', x, y + h * 0.74, z, { rx: Math.PI / 2, m: 'metal' }, 4, 8);
  // the lantern: a cup, six panes between thin bars, a hat with a knob
  const b = y + h; P.loose('swing', 0.5, x, y + h - 0.6, z, () => { P.cyl(0.24, 0.1, 0.16, I, x, b - 0.04, z, M, 6).cyl(0.35, 0.225, 0.64, on ? '#ffe0a0' : '#4a4640', x, b + 0.12, z, on ? { glow: true, grad: '#ffc062' } : {}, 6);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6, s = Math.sin(a), k = Math.cos(a); P.rod([x + s * 0.235, b + 0.1, z + k * 0.235], [x + s * 0.365, b + 0.78, z + k * 0.365], 0.02, I, {}, 3); }
  P.cyl(0.09, 0.47, 0.26, I, x, b + 0.76, z, M, 6).cyl(0.05, 0.13, 0.14, I, x, b + 1.0, z, M, 6).ico(0.075, '#b98a3e', x, b + 1.18, z); });
  if (basket) { const by = y + h * 0.6; P.cyl(0.3, 0.13, 0.26, '#6b4a2c', x, by, z, { m: 'planks' }, 9).torus(0.3, 0.025, '#b98a3e', x, by + 0.26, z, { rx: Math.PI / 2, m: 'metal' }, 3, 10); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.16 + (i % 4) * 0.07, low = i % 4 === 3; P.ico(i % 2 ? 0.07 : 0.115, i % 2 ? ['#ff5a7e', '#ffc23a', '#f7eef0', '#c86ae0'][(Math.round(x + 40) + (i % 3 ? 0 : 1)) % 4] : ['#3f8f4a', '#4f9f52'][(i >> 1) % 2], x + Math.cos(a) * r, by + (low ? 0.1 : 0.3 + (i % 3) * 0.05), z + Math.sin(a) * r, { m: 'leaf' }); } }
  if (on) { c.lamp(x, b + 0.4, z, WARM, 1.0 * power, 11); if (c.halo) { c.halo(x, b + 0.45, z, '#ffb458', 2.5, 0.62 * power); c.pool(x, y, z, '#ffc890', 4.2, 0.48 * power); c.streak(x, y, z, '#ffb256', h + 0.4, 0.85 * power); } }
  c.col.circle(x, z, 0.32, y, y + 3);
}
// a burning torch, a brazier, a candle: the flame is a puff of the shader's, s its height
export function flame(c, x, y, z, s = 0.6, k = 1) { c.puff({ at: [x, y, z], size: s, color: '#ffb040', a: 1, kind: 7 }); c.puff({ at: [x, y - s * 0.1, z], size: s * 0.72, color: '#ffe08a', a: 1, kind: 7 }); if (c.halo) c.halo(x, y + s * 0.3, z, '#ff8a30', s * 3.4, 0.5 * k); }
export function torch(c, P, x, y, z, { h = 1.8, power = 0.75, solid = true } = {}) {
  P.cyl(0.06, 0.09, h, '#4a3020', x, y, z, { m: 'planks' }, 6).cyl(0.2, 0.09, 0.26, '#2a2024', x, y + h - 0.02, z, { m: 'metal' }, 7).torus(0.19, 0.025, '#8a6a3a', x, y + h + 0.22, z, { rx: Math.PI / 2, m: 'metal' }, 3, 7);
  flame(c, x, y + h + 0.48, z, 0.52); c.lamp(x, y + h + 0.7, z, '#ff9a40', power, 7.5); c.pool(x, y, z, '#ff8a3a', 3.4, 0.9 * power); if (solid) c.col.circle(x, z, 0.2, y - 1, y + h);
}
// leaves: n blades out of one place, l long, bent over by their own weight
export function blades(P, x, y, z, n, l, col, r, { up = 1, w = 0.1, seg = 3 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r() * 0.7, L = l * (0.7 + r() * 0.5), lift = up * (0.5 + r() * 0.7), ca = Math.cos(a), sa = Math.sin(a), W = w * (0.8 + r() * 0.5), T = []; let p = null;
    for (let k = 0; k <= seg; k++) { const t = k / seg, d = L * t, h = L * lift * (t * 1.5 - t * t * 1.15), b = W * Math.sin(Math.min(1, t * 1.15 + 0.12) * 2.9), q = [[x + ca * d - sa * b, y + h, z + sa * d + ca * b], [x + ca * d + sa * b, y + h, z + sa * d - ca * b]]; if (p) T.push(...p[0], ...p[1], ...q[1], ...p[0], ...q[1], ...q[0]); p = q; }
    P.tris(T, Array.isArray(col) ? col[i % col.length] : col, { m: 'leaf' });
  }
}
export function pot(c, P, x, y, z, s = 1, seed = 1) {
  const r = rng(seed * 97 + 3), C = ['#b4613c', '#2f6f7c', '#c9a071', '#8a4a6a'][seed % 4];
  P.cyl(0.34 * s, 0.22 * s, 0.5 * s, C, x, y, z, { m: 'stone' }, 10).torus(0.34 * s, 0.045 * s, C, x, y + 0.5 * s, z, { rx: Math.PI / 2, m: 'stone' }, 4, 10).cyl(0.3 * s, 0.3 * s, 0.03, '#3a2418', x, y + 0.45 * s, z, {}, 8);
  blades(P, x, y + 0.45 * s, z, 13, 0.62 * s, ['#3f8f4a', '#2f7345', '#6aa04a'], r, { up: 1.5, w: 0.1 * s });
  if (seed % 3 !== 1) for (let i = 0; i < 9; i++) { const a = i * 2.4, d = (0.1 + r() * 0.3) * s, h = (0.85 + r() * 0.35) * s, f = ['#ff5a7e', '#ffd23f', '#f7eef0', '#c06ae0'][seed % 4]; P.rod([x + Math.cos(a) * d * 0.5, y + 0.5 * s, z + Math.sin(a) * d * 0.5], [x + Math.cos(a) * d, y + h, z + Math.sin(a) * d], 0.012, '#4a8a46', {}, 3).ico(0.06 * s, f, x + Math.cos(a) * d, y + h, z + Math.sin(a) * d, { sy: 0.6 }); }
}
export function cat(P, x, y, z, yaw = 0, color = '#e08a3a', lie = false) {
  P.at(x, y, z, yaw);
  if (lie) { P.ball(0.3, color, 0, 0.18, 0, { sx: 1.5, sy: 0.65, m: 'fur' }, 8, 6).ball(0.17, color, 0.45, 0.24, 0.06, {}, 8, 6).tube([[-0.4, 0.14, 0], [-0.62, 0.08, 0.2], [-0.4, 0.07, 0.36]], 0.055, color); for (const s of [-1, 1]) P.cyl(0, 0.065, 0.12, color, 0.45 + 0.02, 0.36, 0.06 + s * 0.09, {}, 4); }
  else {
    P.ball(0.24, color, 0, 0.27, -0.03, { sy: 1.25, m: 'fur' }, 8, 6).ball(0.17, color, 0, 0.66, 0.08, {}, 8, 6).ball(0.09, '#f4ead8', 0, 0.3, 0.17, { sy: 1.3 }, 6, 5);
    for (const s of [-1, 1]) P.cyl(0, 0.07, 0.15, color, s * 0.095, 0.77, 0.08, {}, 4).ball(0.028, '#d8ff6a', s * 0.065, 0.68, 0.235, { glow: true }, 4, 3).cyl(0.05, 0.06, 0.2, '#f4ead8', s * 0.1, 0, 0.14, {}, 5);
    P.tube([[0, 0.1, -0.24], [0.22, 0.06, -0.3], [0.34, 0.1, -0.06], [0.3, 0.3, 0.02]], 0.05, color);
  }
  P.end();
}
export function palm(c, P, x, y, z, h = 5, lean = 0.6, seed = 1, leaf = 1) {
  const r = rng(seed * 13 + 1), pts = [];
  for (let i = 0; i <= 4; i++) pts.push([x + lean * (i / 4) ** 2, y + h * i / 4, z]);
  P.tube(pts, 0.17, '#8a5c3c', { m: 'planks' }, 10, 6);
  for (let i = 1; i < 8; i++) { const t = i / 8; P.torus(0.19, 0.035, '#6a4128', x + lean * t * t, y + h * t, z, { rx: Math.PI / 2 }, 3, 7); }
  const tx = x + lean, ty = y + h;
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + r() * 0.4, len = (2 + r() * 0.9) * leaf, col = ['#3f9a4c', '#2d7a42', '#58a84a'][i % 3], px = -Math.sin(a) * 0.36, pz = Math.cos(a) * 0.36;
    const q = (k) => [tx + Math.cos(a) * len * k, ty + Math.sin(k * 2.6) * 0.75 - k * k * 0.75 + (i % 2) * 0.12, z + Math.sin(a) * len * k];
    const m1 = q(0.45), m2 = q(0.78), e = q(1.08), o = [tx, ty, z];
    const L = (p, k) => [p[0] + px * k, p[1] - 0.12 * k, p[2] + pz * k], R = (p, k) => [p[0] - px * k, p[1] - 0.12 * k, p[2] - pz * k];
    for (const [A, B, C] of [[o, L(m1, 1), m1], [o, m1, R(m1, 1)], [m1, L(m1, 1), L(m2, 0.8)], [m1, L(m2, 0.8), m2], [R(m1, 1), m1, m2], [R(m1, 1), m2, R(m2, 0.8)], [m2, L(m2, 0.8), e], [R(m2, 0.8), m2, e]]) P.tris([...A, ...B, ...C], col, { m: 'leaf' });
  }
  P.ico(0.2, '#6a4128', tx + 0.14, ty - 0.14, z + 0.1).ico(0.18, '#8a5c3c', tx - 0.12, ty - 0.18, z - 0.08);
  c.col.circle(x, z, 0.35, y, y + 3);
}
// a small tree of the square: a forked trunk, tufts of leaves one sees through, maybe fruit
export function tree(c, P, x, y, z, s = 1, col = '#4f8f46', seed = 1, fruit = null) {
  const r = rng(seed * 31 + 7), top = [], C = new THREE.Color(col), shade = [0.62, 0.85, 1.05, 1.3].map((k) => '#' + C.clone().multiplyScalar(k).getHexString());
  P.tube([[x, y, z], [x + 0.06 * s, y + 1.1 * s, z], [x - 0.03 * s, y + 2.1 * s, z + 0.05 * s]], 0.15 * s, '#5e3d2c', { m: 'planks' }, 6, 6);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + r(), d = (0.65 + r() * 0.4) * s, t = [x + Math.cos(a) * d, y + (2.9 + r() * 0.9) * s, z + Math.sin(a) * d]; P.rod([x, y + (1.75 + i * 0.07) * s, z], t, 0.075 * s, '#5e3d2c', { m: 'planks', r2: 0.035 * s }, 5); top.push(t); } top.push([x, y + 3.9 * s, z]);
  for (const t of top) { P.ico(0.42 * s, shade[0], t[0], t[1], t[2], { m: 'leaf', sy: 0.8, ry: r() * 6 }, 0); const T = [], K = [];
    for (let i = 0; i < 56; i++) { const u = r() * 2 - 0.75, a = r() * TAU, q = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u))), R = (0.5 + r() * 0.42) * s, p = [t[0] + Math.cos(a) * q * R, t[1] + u * R * 0.8, t[2] + Math.sin(a) * q * R], l = (0.14 + r() * 0.13) * s, b = r() * TAU, tilt = r() * 0.8 - 0.2; const e = [Math.cos(b) * l, tilt * l, Math.sin(b) * l], f = [-Math.sin(b) * l * 0.5, 0.2 * l, Math.cos(b) * l * 0.5]; T.push(p[0] - e[0], p[1] - e[1], p[2] - e[2], p[0] + f[0], p[1] + f[1], p[2] + f[2], p[0] + e[0], p[1] + e[1], p[2] + e[2], p[0] - e[0], p[1] - e[1], p[2] - e[2], p[0] + e[0], p[1] + e[1], p[2] + e[2], p[0] - f[0], p[1] - f[1], p[2] - f[2]); const k = shade[Math.min(3, Math.max(0, Math.round(1.4 + u * 1.3 + r() * 0.6)))]; K.push(k, k); }
    P.tris(T, K, { m: 'leaf' }); if (fruit) for (let i = 0; i < 4; i++) { const a = r() * TAU, R = 0.72 * s; P.ico(0.095 * s, fruit, t[0] + Math.cos(a) * R, t[1] - 0.12 * s + r() * 0.3 * s, t[2] + Math.sin(a) * R, {}, 1); } }
  c.col.circle(x, z, 0.3, y, y + 3);
}
// a sagging line from a to b; hang: what goes on it, by how far along (0..1)
export function line(P, a, b, sag, color = '#2a2230', r = 0.025, n = 8, hang = null) {
  let p = a; P.loose('swing', 0.9, (a[0] + b[0]) / 2, Math.max(a[1], b[1]), (a[2] + b[2]) / 2, () => {
  for (let i = 1; i <= n; i++) {
    const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    P.rod(p, q, r, color, {}, 3); if (hang && i < n) hang(q, i); p = q;
  }
  });
}
export function wash(P, a, b, seed = 1, c0 = null) {
  const yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]), col = ['#e2574c', '#f2c14e', '#4d9de0', '#f4f1de', '#3bb273', '#e58fb1', '#7768ae'], r = rng(seed * 11 + 5);
  line(P, a, b, 0.35, '#e8e0d0', 0.02, 9, (q, i) => {
    const w = 0.42 + r() * 0.3, h = 0.55 + r() * 0.6, c = col[(i + seed) % 7];
    if (c0) { P.at(q[0], q[1] - 0.03, q[2], yaw); if (i % 3 === 1) for (const s of [-1, 1]) c0.cloth(P, s * w * 0.24, 0, 0, w * 0.44, h, c, { k: 0.8 }); else c0.cloth(P, 0, 0, 0, w * (i % 3 ? 1 : 1.25), h * (i % 3 ? 1.1 : 0.85), c, { band: i % 3 ? '#f4f1de' : c }); for (const s of [-1, 1]) P.box(0.05, 0.1, 0.07, '#c9a071', s * w * 0.35, -0.03, 0); P.end(); return; }
    P.at(q[0], q[1] - 0.02, q[2], yaw, (r() - 0.5) * 0.25);
    if (i % 3 === 0) { P.box(w * 1.2, h * 0.6, 0.05, c, 0, -h * 0.6, 0); for (const s of [-1, 1]) P.box(0.2, 0.34, 0.05, c, s * (w * 0.6 + 0.1), -0.34, 0, { rz: s * 0.5 }); }
    else if (i % 3 === 1) { P.box(w * 0.42, h, 0.05, c, -w * 0.23, -h, 0).box(w * 0.42, h, 0.05, c, w * 0.23, -h, 0).box(w * 0.9, 0.16, 0.051, c, 0, -0.16, 0.002); }
    else P.box(w, h, 0.05, c, 0, -h, 0);
    P.box(0.05, 0.1, 0.07, '#c9a071', -w * 0.35, -0.04, 0).box(0.05, 0.1, 0.07, '#c9a071', w * 0.35, -0.04, 0);
    P.end();
  });
}
export function bulbs(c, P, a, b, sag, n = 14, light = true) {
  const col = ['#ffd88a', '#ff9a5a', '#ffe9b8', '#ff6a7a', '#8ad8ff'];
  line(P, a, b, sag, '#2a2230', 0.022, n, (q, i) => { P.ico(0.13, col[i % 5], q[0], q[1] - 0.17, q[2], { glow: true, pulse: 1 }); if (c.halo && i % 2 === 0) c.halo(q[0], q[1] - 0.17, q[2], col[i % 5], 0.85, 0.55); if (light && i % 4 === 2) c.lamp(q[0], q[1] - 0.6, q[2], col[i % 2], 0.35, 7); });
}
export function cafe(c, P, x, y, z, yaw = 0, umbrella = null) {
  P.at(x, y, z, yaw);
  P.cyl(0.62, 0.62, 0.07, '#e9e0d0', 0, 1.0, 0, { m: 'metal' }, 12).cyl(0.06, 0.06, 1.0, '#2b2236', 0, 0, 0, {}, 5).cyl(0.34, 0.34, 0.05, '#2b2236', 0, 0, 0, {}, 8);
  P.cyl(0.08, 0.06, 0.2, '#f4f1de', 0.2, 1.07, 0.1, {}, 6).cyl(0.07, 0.07, 0.24, '#c98c2e', -0.18, 1.07, -0.12, {}, 6).cyl(0.05, 0.05, 0.09, '#c8452f', 0, 1.07, -0.05, {}, 6).ico(0.045, '#ffe0a0', 0, 1.2, -0.05, { glow: true, pulse: 1, sy: 1.5 });
  for (const s of [-1, 1]) { P.cyl(0.32, 0.32, 0.08, '#a8452f', s * 1.1, 0.62, 0, {}, 8); for (let k = 0; k < 3; k++) P.rod([s * 1.1 + Math.cos(k * 2.1) * 0.24, 0, Math.sin(k * 2.1) * 0.24], [s * 1.1, 0.62, 0], 0.035, '#2b2236', {}, 4); P.torus(0.27, 0.035, '#2b2236', s * 1.36, 1.05, 0, { ry: Math.PI / 2 }, 4, 10, Math.PI).rod([s * 1.36, 0.66, -0.27], [s * 1.36, 1.05, -0.27], 0.035, '#2b2236').rod([s * 1.36, 0.66, 0.27], [s * 1.36, 1.05, 0.27], 0.035, '#2b2236'); }
  if (umbrella) { P.cyl(0.04, 0.04, 2.4, '#d8d0c0', 0, 1.0, 0, {}, 5); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU; P.tris([0, 3.65, 0, Math.cos(b) * 1.7, 2.95, Math.sin(b) * 1.7, Math.cos(a) * 1.7, 2.95, Math.sin(a) * 1.7], i % 2 ? '#f4e6c4' : umbrella); P.tris([Math.cos(a) * 1.7, 2.95, Math.sin(a) * 1.7, Math.cos(b) * 1.7, 2.95, Math.sin(b) * 1.7, Math.cos((a + b) / 2) * 1.72, 2.72, Math.sin((a + b) / 2) * 1.72], i % 2 ? '#f4e6c4' : umbrella); } }
  P.end();
  c.col.circle(x, z, 0.7, y, y + 3);
  for (const s of [-1, 1]) { const [px, pz] = turn(x, z, yaw, s * 1.15, 0); c.col.circle(px, pz, 0.35, y, y + 1.4); }
  c.lamp(x, y + 2.4, z, WARM, 0.3, 5); if (c.halo) { c.halo(x, y + 1.2, z, '#ffb060', 0.7, 0.4); c.pool(x, y, z, '#ff9a50', 2.4, 0.35); }
}
export function bench(c, P, x, y, z, yaw) {
  P.at(x, y, z, yaw).box(2.4, 0.1, 0.7, '#8a5530', 0, 0.62, 0, { m: 'planks' }).box(2.4, 0.5, 0.08, '#8a5530', 0, 0.95, -0.36, { m: 'planks' }).box(0.12, 0.62, 0.66, '#2b2236', -1.05, 0, 0).box(0.12, 0.62, 0.66, '#2b2236', 1.05, 0, 0).end();
  c.col.box(x, z, 2.4, 0.8, yaw, y, y + 1.5);
}
export function crate(c, P, x, y, z, s = 1, yaw = 0, solid = true) {
  P.loose('hop', 0.3, x, y, z, () => { P.at(x, y, z, yaw).box(s, s * 0.75, s, '#b98a50', 0, 0, 0, { m: 'planks' }); for (const h of [0.08, 0.57]) P.box(s * 1.04, s * 0.1, s * 1.04, '#8a5c34', 0, h * s, 0); P.end(); });
  if (solid) c.col.box(x, z, s, s, yaw, y, y + s);
}
export function barrel(c, P, x, y, z) { P.loose('hop', 0.3, x, y, z, () => { P.cyl(0.42, 0.42, 1.1, '#8a5530', x, y, z, { m: 'planks' }, 10); for (const h of [0.12, 0.88]) P.cyl(0.45, 0.45, 0.09, '#3a2a30', x, y + h, z, { m: 'metal' }, 10); }); c.col.circle(x, z, 0.45, y, y + 1.2); }
// a rowing boat
export function boat(P, x, y, z, yaw, len = 4, wid = 1.7, color = '#c23b2e') {
  P.at(x, y, z, yaw);
  const hull = [[-len / 2, 0], [-len * 0.34, -wid / 2], [len * 0.24, -wid / 2], [len / 2, 0], [len * 0.24, wid / 2], [-len * 0.34, wid / 2]];
  const low = hull.map((p) => [p[0] * 0.74, p[1] * 0.55]);
  for (let i = 0; i < 6; i++) { const a = hull[i], b = hull[(i + 1) % 6], A = low[i], B = low[(i + 1) % 6]; P.quad([A[0], -0.1, A[1]], [B[0], -0.1, B[1]], [b[0], 0.62, b[1]], [a[0], 0.62, a[1]], color, { m: 'planks' }); P.rod([a[0], 0.62, a[1]], [b[0], 0.62, b[1]], 0.075, '#f4e6c4'); }
  P.slab(hull.map((p) => [p[0] * 0.84, p[1] * 0.78]), 0.3, 0, '#a8743e', { m: 'planks' });
  for (const k of [-0.18, 0.14]) P.box(0.3, 0.07, wid * 0.82, '#8a5530', len * k, 0.46, 0, { m: 'planks' });
  P.rod([0.1, 0.55, -wid * 0.4], [-len * 0.3, 0.62, wid * 0.7], 0.04, '#c9a071');
  P.end();
}

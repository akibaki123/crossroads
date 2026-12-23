// A pinball machine on its legs. Its front (where you stand) looks to +z, its middle is the origin, the floor y = 0. What makes one itself is a line in
// MACHINES: its name, colours, what stands on its head; its pictures are in src/pics/ (made from the game by tools/machine-stills.mjs + machine-art.py).
import * as THREE from 'three';
import { word } from './art.js';
import { MACHINES } from './machine-list.js';
export { MACHINES };
const PI = Math.PI;
export const DIM = { w: 0.6, front: 0.64, back: -0.66, low: 0.935, high: 1.075, head: 1.83, glassW: 0.6, glassH: 0.3375, glassY: 1.585, glassZ: -0.505, tip: 0.1 };   // (glass: the 16:9 picture on its upright back)
const MEDIA = new URL('../pics/', import.meta.url).href;

export function machine(p, art, id, pulse) {
  const m = MACHINES[id], D = DIM, W = m.w || D.w, hw = W / 2, dark = new THREE.Color(m.body).multiplyScalar(0.55).getHex(), wide = W / D.w;
  const L = D.front - D.back, slope = Math.atan2(D.high - D.low, L), cz = (D.front + D.back) / 2, top = (z) => D.low + (D.front - z) / L * (D.high - D.low);
  // the legs
  for (const s of [-1, 1]) for (const [z, y] of [[D.front - 0.045, 0.6], [D.back + 0.05, 0.66]]) { p.box(0.045, y, 0.045, { x: s * (hw - 0.02), y: y / 2 + 0.02, z, color: 0xb8bcc4, mat: 'chrome' }); p.cyl(0.026, 0.03, 0.022, 10, { x: s * (hw - 0.02), y: 0.011, z, color: 0x18181a, mat: 'paint' }); }
  // the cabinet: a wedge, its long sides painted
  const sh = [[D.front, 0.56], [D.front, D.low], [D.back, D.high], [D.back, 0.62]];
  { const g = new THREE.BufferGeometry(), P = [], N = [], U = [], q = (a, b, c, d, n) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); U.push(0, 0); } }; const v = (s, i) => [s * hw, sh[i][1], sh[i][0]];
    q(v(-1, 1), v(-1, 0), v(1, 0), v(1, 1), [0, 0, 1]); q(v(1, 2), v(1, 3), v(-1, 3), v(-1, 2), [0, 0, -1]); q(v(-1, 0), v(-1, 3), v(1, 3), v(1, 0), [0, -1, 0]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); p.add(g, { color: m.body, mat: 'lacquer', gloss: 0.6 }); }
  const sideArt = art.pic('side-' + id, 300, 92, (x, w, h) => { const c = (k, s = 1) => '#' + new THREE.Color(k).multiplyScalar(s).getHexString(); x.fillStyle = c(m.body); x.fillRect(0, 0, w, h); x.fillStyle = c(m.side); for (let i = 0; i < 5; i++) { x.globalAlpha = 0.95 - i * 0.17; x.beginPath(); x.moveTo(i * 58 - 20, h); x.lineTo(i * 58 + 34, 0); x.lineTo(i * 58 + 62, 0); x.lineTo(i * 58 + 8, h); x.fill(); } x.globalAlpha = 1; word(x, m.title, w * 0.56, h * 0.5, h * 0.44, c(m.trim), { fit: w * 0.72, edge: c(m.body, 0.4), rot: -0.05, lw: 9 }); });
  for (const s of [-1, 1]) { // its sides: the picture, front to back
    const g = new THREE.BufferGeometry(), P = [], n = 4; for (let i = 0; i <= n; i++) { const t = i / n, z = D.front + (D.back - D.front) * t; P.push([z, 0.56 + 0.06 * t, t], [z, D.low + (D.high - D.low) * t, t]); } const V = [], U = [], N = [], I = []; P.forEach(([z, y, t], i) => { V.push(s * hw, y, z); N.push(s, 0, 0); U.push(s > 0 ? t : 1 - t, i % 2); }); for (let i = 0; i < n; i++) { const a = i * 2; if (s > 0) I.push(a, a + 2, a + 3, a, a + 3, a + 1); else I.push(a, a + 3, a + 2, a, a + 1, a + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); p.add(g, { mat: 'art', rect: sideArt, gloss: 0.6 });
    p.at(s * (hw - 0.012), (D.low + D.high) / 2 + 0.006, cz, 0, slope).box(0.034, 0.026, L, { color: 0xd0d4dc, mat: 'chrome' }).end();                      // the rails
    p.cyl(0.017, 0.017, 0.022, 10, { x: s * (hw + 0.011), y: D.low - 0.08, z: D.front - 0.06, rz: PI / 2, color: m.trim, mat: 'lacquer' });                       // the flippers' buttons
  }
  p.box(W + 0.03, 0.034, 0.06, { y: D.low + 0.005, z: D.front - 0.012, color: 0xd8dce4, mat: 'chrome' });                                                        // the bar he leans on
  p.box(0.24, 0.2, 0.012, { y: 0.71, z: D.front + 0.005, color: 0x1a1a1e, mat: 'metal' }); for (const s of [-1, 1]) { p.box(0.05, 0.075, 0.012, { x: s * 0.055, y: 0.76, z: D.front + 0.014, color: 0xff7a28, mat: 'glow', bright: 0.9, pulse }); p.box(0.05, 0.05, 0.014, { x: s * 0.055, y: 0.665, z: D.front + 0.012, color: 0x55585e, mat: 'chrome' }); }
  p.cyl(0.011, 0.011, 0.1, 8, { x: hw - 0.06, y: D.low - 0.075, z: D.front + 0.05, rx: PI / 2, color: 0xc8ccd4, mat: 'chrome' }); p.ball(0.022, { x: hw - 0.06, y: D.low - 0.075, z: D.front + 0.105, color: m.trim, mat: 'lacquer' }, 10, 7);                          // the plunger
  // the table under the glass: the game's own picture, lit, and a few things that stand up in it
  const field = art.file('field-' + id, `${MEDIA}${id}-field.jpg`, 180, 360, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#' + new THREE.Color(m.side).getHexString()); g.addColorStop(1, '#' + new THREE.Color(m.body).getHexString()); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const iw = W - 0.06, il = L - 0.3, zf = D.front - 0.05 - il / 2; p.at(0, top(zf) - 0.055, zf, 0, slope); p.flat(iw, il, { rx: -PI / 2, mat: 'artglow', pulse, rect: field, bright: 0.85 });
  for (const s of [-1, 1]) { p.box(0.012, 0.07, il, { x: s * iw / 2, y: 0.025, color: dark, mat: 'lacquer' }); p.box(0.105, 0.016, 0.018, { x: s * 0.068, y: 0.014, z: il / 2 - 0.13, ry: s * 0.42, color: m.trim, mat: 'lacquer' }); }
  p.tube([[-iw * 0.42, 0.02, 0.12], [-iw * 0.44, 0.05, -0.15], [-iw * 0.2, 0.056, -il * 0.46], [iw * 0.25, 0.054, -il * 0.45], [iw * 0.43, 0.04, -0.1], [iw * 0.4, 0.02, 0.16]], 0.006, { color: 0xe8ecf4, mat: 'chrome', n: 26, seg: 5 });
  p.end(); p.at(0, top(zf) + 0.004, zf, 0, slope).halo(iw, il * 0.8, { rx: -PI / 2, color: m.glow, bright: 0.1, pulse }).end();
  p.box(W - 0.05, 0.02, 0.17, { y: D.high - 0.005, z: D.back + 0.24, rx: slope, color: dark, mat: 'lacquer' });
  // the upright back: its lit picture, the score under it, two speakers
  const bw = W + 0.08, z0 = D.back + 0.07; p.box(bw, 0.78, 0.17, { y: 1.44, z: z0, color: m.body, mat: 'lacquer', gloss: 0.6, fine: 0.25 }); p.box(bw + 0.014, 0.02, 0.19, { y: D.head + 0.004, z: z0, color: m.trim, mat: 'chrome' }); for (const s of [-1, 1]) p.box(0.018, 0.78, 0.02, { x: s * (bw / 2 - 0.002), y: 1.44, z: z0 + 0.088, color: m.trim, mat: 'chrome' });
  const glass = art.file('glass-' + id, `${MEDIA}${id}-glass.jpg`, 320, 180, (x, w, h) => { x.fillStyle = '#' + new THREE.Color(m.body).getHexString(); x.fillRect(0, 0, w, h); word(x, m.title, w / 2, h / 2, h * 0.3, '#' + new THREE.Color(m.trim).getHexString(), { fit: w * 0.9, edge: '#000' }); });
  p.flat(D.glassW * wide, D.glassH * wide, { y: D.glassY, z: D.glassZ + 0.0015, mat: 'artglow', pulse, rect: glass, bright: 1.15 });
  p.box(bw - 0.06, 0.125, 0.012, { y: 1.215 + (wide > 1 ? -0.012 : 0), z: D.glassZ + 0.004, color: 0x0c0c10, mat: 'lacquer' }); for (const s of [-1, 1]) for (const r of [0.045, 0.028, 0.012]) p.cyl(r, r, 0.004 + (0.045 - r) * 0.2, 14, { x: s * (bw / 2 - 0.09), y: 1.215 - (wide > 1 ? 0.012 : 0), z: D.glassZ + 0.011, rx: PI / 2, color: r === 0.028 ? 0x33363e : 0x181a20, mat: 'metal' });
  // the light it throws: on the floor in front and under it, on the wall behind
  p.halo(1.5, 2.3, { y: 0.024, z: 0.75, rx: -PI / 2, color: m.glow, bright: 0.2, pulse }); p.halo(1.2, 1.2, { y: 1.62, z: D.glassZ + 0.03, color: m.glow, bright: 0.1, pulse });
  topper(p, m, D.head + 0.012, z0);
}
// where the score is written (its own little picture, main.js: 128 x 32 dots)
export const dmd = (id) => { const wide = (MACHINES[id].w || DIM.w) / DIM.w; return { y: 1.215 - (wide > 1 ? 0.012 : 0), z: DIM.glassZ + 0.0125, w: 0.31 * wide, h: 0.0775 * wide }; };

function topper(p, m, y, z) {
  const c = m.trim, T = { color: c, mat: 'lacquer' };
  if (m.topper === 'mammoth') { p.at(0, y, z + 0.02); const f = { color: 0x5a3a26, mat: 'carpet' }, i = { color: 0xf4ecd8, mat: 'lacquer' };
    p.ball(0.13, { y: 0.13, sx: 1.05, sy: 1.12, sz: 0.85, ...f }, 14, 10); p.ball(0.085, { y: 0.25, z: -0.01, ...f }, 12, 8); for (const s of [-1, 1]) { p.ball(0.075, { x: s * 0.155, y: 0.16, z: -0.02, sz: 0.3, sy: 1.15, color: 0x6a4630, mat: 'carpet' }, 10, 8); p.tube([[s * 0.065, 0.06, 0.09], [s * 0.13, -0.0, 0.17], [s * 0.2, 0.05, 0.24], [s * 0.17, 0.17, 0.27], [s * 0.1, 0.22, 0.25]], 0.017, { ...i, n: 18, seg: 7 }); p.ball(0.014, { x: s * 0.06, y: 0.16, z: 0.1, color: 0x101010, mat: 'lacquer' }, 8, 6); }
    p.tube([[0, 0.12, 0.1], [0, 0.05, 0.15], [0.01, -0.02, 0.16], [0.03, -0.05, 0.2]], 0.033, { ...f, n: 12, seg: 8 }); for (let k = 0; k < 9; k++) p.add(new THREE.ConeGeometry(0.02, 0.1, 5), { x: (k - 4) * 0.026, y: 0.3 - Math.abs(k - 4) * 0.012, z: 0.045, rx: 0.9 + (k % 2) * 0.3, rz: (4 - k) * 0.12, color: 0x7a5236, mat: 'carpet' });
    for (let k = 0; k < 5; k++) p.add(new THREE.OctahedronGeometry(0.05 + 0.02 * (k % 2)), { x: (k - 2) * 0.13, y: 0.03, z: 0.02, sy: 1.5, rz: (k - 2) * 0.2, color: 0x9ee4ff, mat: 'lacquer', gloss: 1 }); p.end(); }
  else if (m.topper === 'wave') { p.at(0, y, z); for (let k = 0; k < 3; k++) { const w = 0.34 - k * 0.07; p.tube([[-w, 0.02, 0.05 - k * 0.04], [-w * 0.3, 0.12 + k * 0.05, 0.05 - k * 0.04], [w * 0.35, 0.16 + k * 0.05, 0.06 - k * 0.04], [w * 0.62, 0.1 + k * 0.04, 0.08 - k * 0.04], [w * 0.4, 0.08 + k * 0.03, 0.08 - k * 0.04]], 0.026, { color: [0xf4f8f4, 0x2ad0c0, 0x0f7a90][k], mat: 'lacquer', n: 22, seg: 7 }); } p.cyl(0.03, 0.045, 0.2, 10, { x: -0.2, y: 0.1, z: -0.03, color: 0xf4efe2, mat: 'lacquer' }); p.cyl(0.0385, 0.0405, 0.05, 10, { x: -0.2, y: 0.1, z: -0.03, color: 0xe03a2a, mat: 'lacquer' }); p.cyl(0.026, 0.026, 0.035, 10, { x: -0.2, y: 0.22, z: -0.03, color: 0xfff0a0, mat: 'glow', bright: 2.2, pulse: 0 }); p.add(new THREE.ConeGeometry(0.036, 0.03, 10), { x: -0.2, y: 0.252, z: -0.03, color: 0xe03a2a, mat: 'lacquer' }); p.end(); }
  else if (m.topper === 'blocks') { p.at(0, y, z); [0xff4a3a, 0x3ac0ff, 0xffd23a, 0x5ae06a].forEach((q, k) => p.box(0.07, 0.17 + 0.035 * k, 0.05, { x: -0.21 + k * 0.125, y: 0.08 + k * 0.012, rz: -0.5 + k * 0.11, color: q, mat: 'lacquer' })); p.ball(0.045, { x: -0.3, y: 0.05, color: 0xe8ecf4, mat: 'chrome' }, 14, 10); p.end(); }
  else if (m.topper === 'magnet') { p.at(0, y, z); p.ring(0.1, 0.034, { y: 0.17, color: 0xe02a3a, mat: 'lacquer' }, 10, 18, PI); for (const s of [-1, 1]) { p.cyl(0.034, 0.034, 0.08, 12, { x: s * 0.1, y: 0.13, color: 0xe02a3a, mat: 'lacquer' }); p.cyl(0.035, 0.035, 0.05, 12, { x: s * 0.1, y: 0.07, color: 0xe8ecf4, mat: 'chrome' }); } p.add(new THREE.IcosahedronGeometry(0.042), { y: 0.09, color: 0xb0f0ff, mat: 'glow', bright: 2.4 }); p.halo(0.4, 0.4, { y: 0.09, z: 0.03, color: 0x60d0ff, bright: 0.35 }); p.end(); }
  else if (m.topper === 'cactus') { p.at(0, y, z); p.cyl(0.13, 0.13, 0.03, 20, { y: 0.1, z: -0.03, rx: PI / 2, color: 0xffa020, mat: 'glow', bright: 1.3 }); p.halo(0.6, 0.6, { y: 0.1, z: -0.01, color: 0xff8a20, bright: 0.3 }); const g = { color: 0x2f9a4a, mat: 'paint' }; p.add(new THREE.CapsuleGeometry(0.03, 0.17, 4, 9), { x: 0.13, y: 0.11, z: 0.03, ...g }); p.tube([[0.13, 0.09, 0.03], [0.2, 0.1, 0.03], [0.21, 0.17, 0.03]], 0.018, { ...g, n: 10, seg: 7 }); p.tube([[0.13, 0.12, 0.03], [0.07, 0.13, 0.03], [0.06, 0.19, 0.03]], 0.016, { ...g, n: 10, seg: 7 }); p.box(0.68, 0.02, 0.1, { y: 0.01, color: 0xd8a860, mat: 'plaster' }); p.lathe([[0.075, 0], [0.07, 0.008], [0.035, 0.012], [0.03, 0.05], [0, 0.045]], 14, { x: 0.13, y: 0.215, z: 0.03, rz: -0.12, color: 0x7a4a24, mat: 'cloth' }); p.end(); }
  else if (m.topper === 'ring') { p.at(0, y, z); p.ring(0.125, 0.018, { y: 0.15, ...T }, 8, 28); p.cyl(0.115, 0.115, 0.006, 28, { y: 0.15, rx: PI / 2, color: 0x6a2ad0, top: 0x2ae08a, mat: 'glow', bright: 0.9 }); p.add(new THREE.OctahedronGeometry(0.036), { x: 0.02, y: 0.16, z: 0.03, color: 0xfff080, mat: 'glow', bright: 1.8 }); p.halo(0.5, 0.5, { y: 0.15, z: 0.02, color: 0x8aff8a, bright: 0.22 }); p.box(0.16, 0.03, 0.08, { y: 0.015, ...T }); p.end(); }
  else if (m.topper === 'key') { p.at(0, y, z); p.cyl(0.075, 0.085, 0.045, 18, { y: 0.022, ...T }); p.cyl(0.014, 0.014, 0.09, 8, { y: 0.08, color: 0xf0d080, mat: 'chrome' }); p.end(); }      // (the key itself turns: keyTop below)
}
// Overwound's key, a thing of its own because it turns
export function keyTop(p) { const o = { color: 0xf0c050, mat: 'chrome', gloss: 1 }; p.ring(0.052, 0.014, { x: 0.058, y: 0.05, ...o }, 7, 16); p.ring(0.052, 0.014, { x: -0.058, y: 0.05, ...o }, 7, 16); p.cyl(0.017, 0.017, 0.07, 8, { y: 0.02, ...o }); }

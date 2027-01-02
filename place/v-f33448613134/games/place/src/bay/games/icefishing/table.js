// Ice fishing as it stands on the lake: the wheel on two birch trunks with a frozen fish for a pointer, the board on a block of ice, the slate over the wheel, and all that is painted on them.
// Metres in the spot's frame: the hole's middle is 0, +z towards the players, y from the ice. What stands still is one mesh, what is printed one picture.
import * as THREE from 'three';
import { piece, box, rod, ball, spun, bar, canvas, texOf } from '../roulette-kit/stuff.js';
import { GLYPH_ROW } from './atlas.js';
import { PARTS } from './rules.js';
export const HOLE_R = 1.64, R = 1.86, PEG = 1.8, WH = { x: -3.9, z: -1.3, y: 2.72, yaw: 0.5 };      // the wheel: where its middle is, which way it looks
export const inWheel = (x, y, z) => { const c = Math.cos(WH.yaw), s = Math.sin(WH.yaw); return [WH.x + x * c + z * s, WH.y + y, WH.z - x * s + z * c]; };
export const TOP = 0.88, BOARD = { x: -0.6, z: 2.78, w: 2.6, d: 0.94 };
export const FIELDS = { birch: [-1.42, 2.55, 0.8, 0.4], oak: [-1.42, 3.0, 0.8, 0.4], small: [-0.68, 2.775, 0.52, 0.85], middle: [-0.1, 2.775, 0.52, 0.85], huge: [0.44, 2.775, 0.44, 0.85] };   // x, z, w, d
export const SHELF = { z: 3.47, y: TOP - 0.05, d: 0.36 }, TRAY = [1, 5, 10, 50, 100, 500];
export const STANDS = [[-0.95, 4.05], [-0.2, 4.05], [-1.7, 4.0], [0.55, 4.0], [-2.35, 3.5], [1.15, 2.9], [-2.65, 2.75], [1.5, 1.95]];
export const WOMAN = { x: 2.42, z: -0.42, yaw: -1.36 }, CHEST = [2.75, 0.62];                       // where she stands (she looks over the hole, half towards the players), her box of ice for the catch
export const SOLID = [[BOARD.x, 2.95, 2.8, 1.4, 1.2], [WH.x, WH.z, 2.6, 0.9, 4], [WOMAN.x, WOMAN.z, 0.8, 0.8, 1.8], [CHEST[0], CHEST[1], 0.9, 0.6, 0.6]];
export const INK = { birch: '#ffe48c', oak: '#17936f', small: '#2a9df4', middle: '#ff7d1a', huge: '#d6122e' }, DEEP = { birch: '#f2ac28', oak: '#0b5a48', small: '#1160b8', middle: '#c84a08', huge: '#7e0820' }, PALE = { birch: '#fff6d8', oak: '#d8ffe6', small: '#ffffff', middle: '#fff2d8', huge: '#ffe27a' };
export const NAMES = { birch: ['BREZA', 'BIRCH'], oak: ['HRAST', 'OAK'], small: ['MALA', 'SMALL'], middle: ['SREDNJA', 'MIDDLE'], huge: ['OGROMNA', 'HUGE'] }, GIVES = { birch: '1 : 1', oak: '1 : 1', small: '3 – 100', middle: '8 – 200', huge: '20 – 500' };
const WOOD = '#8a5228', DARK = '#4a2a18', BIRCH = '#efe6d6', BRASS = '#e8b23c', SNOW = '#f4faff', RED = '#c8202e';
const snow = (x, y, z, w, h, d, i = 0) => { const g = new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) * (1 + 0.12 * Math.sin(p.getX(k) * 9 + i) * Math.cos(p.getZ(k) * 7 + i))); g.computeVertexNormals(); g.scale(w, h * 2, d); return piece(g, SNOW, 'felt', x, y, z); };
export function still() {
  const out = [], P = (...a) => out.push(piece(...a)), B = (...a) => out.push(bar(...a)), put = (L, yaw, x, y, z) => { for (const g of L) { g.rotateY(yaw); g.translate(x, y, z); out.push(g); } };
  { // the wheel's stand: two birch trunks with their black marks, leaned on two more, a beam on top with the slate's place, snow on it
    const L = [], p = (...a) => L.push(piece(...a)), b = (...a) => L.push(bar(...a)), hy = WH.y;
    for (const s of [-1, 1]) { b([s * 1.25, -0.1, -0.28], [s * 0.16, hy + 0.1, -0.24], 0.1, BIRCH, 'paint', 9); for (let i = 0; i < 7; i++) { const u = 0.1 + i * 0.125, x = s * (1.25 - 1.09 * u), y = -0.1 + (hy + 0.2) * u; b([x - 0.09 * (i % 2 ? 1 : -0.3), y, -0.2 + 0.03 * (i % 2)], [x + 0.03, y + 0.012, -0.165], 0.013, '#2a2226', 'paint', 4); } b([s * 0.75, -0.1, -0.72], [s * 0.1, hy - 0.3, -0.3], 0.07, WOOD, 'wood', 7); b([s * 1.98, hy + 0.35, -0.3], [s * 1.98, hy + 2.95, -0.3], 0.055, WOOD, 'wood', 7); b([s * 1.18, 0.12, -0.28], [s * 1.98, hy + 0.5, -0.3], 0.055, WOOD, 'wood', 7); }
    b([-2.2, hy + 2.32, -0.3], [2.2, hy + 2.32, -0.3], 0.07, WOOD, 'wood', 8); p(box(2.9, 0.13, 0.16), WOOD, 'wood', 0, 0.42, -0.34); p(rod(0.08, 0.5, 14), BRASS, 'brass', 0, hy, -0.12, Math.PI / 2);
    p(box(2.42, 0.86, 0.07), DARK, 'wood', 0, hy + 2.86, -0.3); p(box(2.5, 0.07, 0.12), RED, 'polish', 0, hy + 3.31, -0.28); p(box(2.5, 0.07, 0.12), RED, 'polish', 0, hy + 2.42, -0.28); for (const s of [-1, 1]) p(box(0.07, 0.9, 0.12), RED, 'polish', s * 1.22, hy + 2.86, -0.28);
    L.push(snow(-0.55, hy + 3.33, -0.3, 1.4, 0.13, 0.26, 1), snow(0.7, hy + 3.33, -0.3, 1.15, 0.1, 0.24, 4), snow(1.98, hy + 2.94, -0.3, 0.26, 0.09, 0.26, 2), snow(-1.98, hy + 2.94, -0.3, 0.26, 0.1, 0.26, 3));
    p(box(0.16, 0.34, 0.1), WOOD, 'wood', 0, hy + R + 0.36, -0.06); p(rod(0.03, 0.34, 8), BRASS, 'brass', 0, hy + R + 0.36, 0.1, Math.PI / 2);
    // icicles under the beam
    for (let i = 0; i < 13; i++) { const h = 0.12 + ((i * 7) % 5) * 0.05; p(new THREE.ConeGeometry(0.026, h, 5).rotateX(Math.PI), '#bfe6fb', 'ivory', -2.05 + i * 0.34, hy + 2.26 - h / 2, -0.3); }
    for (const s of [-1, 1]) { L.push(snow(s * 1.25, -0.03, -0.28, 0.62, 0.17, 0.5, s), snow(s * 0.75, -0.03, -0.75, 0.5, 0.13, 0.42, s + 3)); }
    put(L, WH.yaw, WH.x, 0, WH.z);
  }
  // the board: a red sledge's top on two blocks of clear ice
  const { x, z, w, d } = BOARD; P(box(w + 0.16, 0.08, d + 0.14), WOOD, 'wood', x, TOP - 0.045, z); for (const s of [-1, 1]) { P(box(0.05, 0.055, d + 0.18), BRASS, 'brass', x + s * (w / 2 + 0.07), TOP + 0.004, z); P(box(w + 0.18, 0.055, 0.05), BRASS, 'brass', x, TOP + 0.004, z + s * (d / 2 + 0.06)); }
  P(box(w + 0.1, 0.05, SHELF.d), '#a5232c', 'leather', x, SHELF.y - 0.026, SHELF.z); P(box(w + 0.14, 0.055, 0.035), BRASS, 'brass', x, SHELF.y, SHELF.z + SHELF.d / 2);
  for (const s of [-1, 1]) { const g = new THREE.IcosahedronGeometry(0.5, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = [q.getX(i), q.getY(i), q.getZ(i)], m = Math.max(...a.map(Math.abs)); q.setXYZ(i, ...a.map((v) => v / m * 0.5 * (0.94 + 0.06 * Math.sin(v * 11 + s)))); } g.computeVertexNormals(); P(g.scale(0.62, 0.86, 0.86), '#8fd0f2', 'ivory', x + s * 0.84, 0.4, z + 0.12); out.push(snow(x + s * 0.84, -0.02, z + 0.62, 0.8, 0.12, 0.42, s)); }
  B([x - 1.16, 0.03, z + 0.58], [x - 1.16, 0.03, z - 0.62], 0.035, RED, 'polish', 6); B([x + 1.16, 0.03, z + 0.58], [x + 1.16, 0.03, z - 0.62], 0.035, RED, 'polish', 6);
  for (const s of [-1, 1]) for (const q of [-0.45, 0.45]) B([x + s * 1.16, 0.04, z + q], [x + s * 1.1, TOP - 0.08, z + q], 0.028, WOOD, 'wood', 6);
  // her box of ice with the lid off, three small ones in it already, a thermos and a radio on its corner
  { const [cx, cz] = CHEST, c = '#2a6fb0'; for (const s of [-1, 1]) { P(box(0.86, 0.42, 0.05), c, 'ivory', cx, 0.21, cz + s * 0.25); P(box(0.05, 0.42, 0.5), c, 'ivory', cx + s * 0.42, 0.21, cz); } P(box(0.9, 0.05, 0.05), SNOW, 'ivory', cx, 0.43, cz + 0.26); P(box(0.9, 0.05, 0.05), SNOW, 'ivory', cx, 0.43, cz - 0.26); for (let i = 0; i < 12; i++) P(new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.015, 0), i % 2 ? '#d8f2ff' : '#a8dcf8', 'ivory', cx - 0.32 + (i % 6) * 0.13, 0.32 + (i % 2) * 0.02, cz - 0.12 + Math.floor(i / 6) * 0.23, i, i * 2, 0);
    P(box(0.86, 0.045, 0.5), SNOW, 'ivory', cx + 0.6, 0.25, cz + 0.02, 0, 0, 1.15); P(rod(0.05, 0.2, 10), RED, 'ivory', cx - 0.62, 0.1, cz + 0.12); P(rod(0.036, 0.06, 10), '#e8e0d0', 'ivory', cx - 0.62, 0.23, cz + 0.12); }
  // the rope round the hole's far side, so that nobody walks in: five little stakes with a red rag each
  const K = [1, 2, 3, 4, 5].map((i) => { const a = Math.PI * (1.03 + i * 0.155); return [Math.cos(a) * 2.42, 0, Math.sin(a) * 2.42]; }); K.forEach(([a, , b], i) => { B([a, -0.05, b], [a, 0.7, b], 0.03, WOOD, 'wood', 6); P(ball(0.045, 8, 6), RED, 'polish', a, 0.72, b); if (i) { const [c, , e] = K[i - 1], m = [(a + c) / 2, 0.44, (b + e) / 2]; B([a, 0.63, b], m, 0.012, '#e8d8b0', 'felt', 4); B(m, [c, 0.63, e], 0.012, '#e8d8b0', 'felt', 4); } });
  return out;
}
export function rim() { // what turns with the face
  const out = [], P = (...a) => out.push(piece(...a)); P(new THREE.CylinderGeometry(R, R, 0.12, 53).rotateX(Math.PI / 2), DARK, 'wood', 0, 0, -0.03); P(new THREE.TorusGeometry(R + 0.03, 0.085, 8, 53), RED, 'polish'); P(new THREE.TorusGeometry(R - 0.055, 0.02, 5, 53), BRASS, 'brass', 0, 0, 0.055); P(new THREE.TorusGeometry(R + 0.05, 0.026, 5, 53), BRASS, 'brass', 0, 0, 0.085);
  for (let i = 0; i < 53; i++) { const a = i / 53 * Math.PI * 2; P(rod(0.014, 0.1, 5).rotateX(Math.PI / 2), BRASS, 'brass', Math.sin(a) * PEG, Math.cos(a) * PEG, 0.09); }
  for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * Math.PI * 2; P(ball(0.032, 7, 5), '#fff0c0', 'glow', Math.sin(a) * (R + 0.09), Math.cos(a) * (R + 0.09), 0.07); }
  P(spun([[0.4, 0], [0.42, 0.04], [0.34, 0.1], [0.18, 0.13], [0.13, 0.19], [0.001, 0.22]], 28).rotateX(Math.PI / 2), BRASS, 'brass', 0, 0, 0.05); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P(ball(0.03, 7, 5), RED, 'polish', Math.sin(a) * 0.33, Math.cos(a) * 0.33, 0.15); }
  return out;
}
export const BULBS = Array.from({ length: 26 }, (_, i) => { const a = (i + 0.5) / 26 * Math.PI * 2; return [Math.sin(a) * (R + 0.09), Math.cos(a) * (R + 0.09), 0.12]; });

// ---- what is painted: one picture of 2048
export const ATLAS = 2048, FACE = [0, 0, 1024, 1024], CLOTH = [1024, 0, 1024, 372], ICON = { birch: [1024, 384, 256, 256], oak: [1280, 384, 256, 256], small: [1536, 384, 256, 256], middle: [1792, 384, 256, 256], huge: [1024, 648, 256, 256], again: [1280, 648, 128, 128], twice: [1424, 648, 128, 128] };
const star = (x, X, Y, r, n = 5, k = 0.45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * k : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); };
export function leaf(x, on, s) { // round 0, 0, s high, its stalk down
  const oak = on === 'oak', g = x.createLinearGradient(-s * 0.3, -s * 0.5, s * 0.3, s * 0.4); if (oak) { g.addColorStop(0, '#b8f29a'); g.addColorStop(0.5, '#46c264'); g.addColorStop(1, '#0f7a4a'); } else { g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ffc21c'); g.addColorStop(1, '#e8760a'); }
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#2a1408'; x.lineWidth = s * 0.075; x.beginPath(); x.moveTo(0, s * 0.3); x.quadraticCurveTo(s * 0.02, s * 0.42, s * 0.07, s * 0.5); x.stroke(); x.beginPath();
  if (oak) { const L = [[0.09, 0.32], [0.24, 0.27], [0.13, 0.15], [0.34, 0.07], [0.17, -0.07], [0.33, -0.2], [0.13, -0.27], [0.17, -0.42], [0, -0.5]]; x.moveTo(0, s * 0.34); const go = (k, A) => { for (let i = 0; i < A.length; i += 2) { const [a, b] = A[i], n = A[i + 1]; if (n) x.quadraticCurveTo(k * a * s * 1.15, b * s, k * n[0] * s, n[1] * s); else x.lineTo(k * a * s, b * s); } }; go(1, L); const M = L.slice(0, -1).reverse(); go(-1, [...M, [0, 0.34]]); }
  else { x.moveTo(0, -s * 0.5); x.bezierCurveTo(s * 0.12, -s * 0.28, s * 0.4, -s * 0.16, s * 0.38, s * 0.1); x.bezierCurveTo(s * 0.36, s * 0.3, s * 0.14, s * 0.34, 0, s * 0.33); x.bezierCurveTo(-s * 0.14, s * 0.34, -s * 0.36, s * 0.3, -s * 0.38, s * 0.1); x.bezierCurveTo(-s * 0.4, -s * 0.16, -s * 0.12, -s * 0.28, 0, -s * 0.5); }
  x.closePath(); x.fillStyle = g; x.stroke(); x.fill(); x.strokeStyle = oak ? 'rgba(6,70,40,.75)' : 'rgba(150,70,4,.75)'; x.lineWidth = s * 0.03; x.beginPath(); x.moveTo(0, s * 0.33); x.lineTo(0, -s * 0.36); for (const k of [-1, 1]) for (const v of oak ? [0.18, 0.0, -0.17] : [0.18, 0.02, -0.14]) { x.moveTo(0, v * s); x.lineTo(k * s * (oak ? 0.2 : 0.23) * (v < -0.1 ? 0.55 : 1), (v - 0.1) * s); } x.stroke();
  x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-s * 0.12, -s * 0.13, s * 0.035, s * 0.09, 0.5, 0, 7); x.fill();
}
export function fish(x, on, s) { // round 0, 0, s long, its head to the left
  const C = { small: ['#bfeaff', '#38a8f8', '#0c4fae', '#eaf8ff'], middle: ['#ffe0a0', '#ff8a1e', '#c23c06', '#fff2d0'], huge: ['#ff9a8a', '#e01c34', '#76061e', '#ffd87a'] }[on], h = s * { small: 0.36, middle: 0.44, huge: 0.5 }[on], g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, C[2]); g.addColorStop(0.38, C[1]); g.addColorStop(0.68, C[0]); g.addColorStop(1, C[3]);
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#1a0c14'; x.lineWidth = s * 0.05; const part = (f, fill) => { x.beginPath(); f(); x.closePath(); x.stroke(); x.fillStyle = fill; x.fill(); };
  part(() => { x.moveTo(s * 0.28, 0); x.quadraticCurveTo(s * 0.4, -h * 0.25, s * 0.5, -h * 0.55); x.quadraticCurveTo(s * 0.43, 0, s * 0.5, h * 0.55); x.quadraticCurveTo(s * 0.4, h * 0.25, s * 0.28, 0); }, C[1]); part(() => { x.moveTo(-s * 0.14, -h * 0.36); x.quadraticCurveTo(0, -h * 0.85, s * 0.17, -h * 0.62); x.lineTo(s * 0.15, -h * 0.24); }, C[1]); part(() => { x.moveTo(-s * 0.02, h * 0.34); x.quadraticCurveTo(s * 0.05, h * 0.75, s * 0.16, h * 0.6); x.lineTo(s * 0.12, h * 0.24); }, C[1]);
  part(() => { x.moveTo(-s * 0.48, h * 0.04); x.bezierCurveTo(-s * 0.4, -h * 0.55, s * 0.05, -h * 0.62, s * 0.34, 0); x.bezierCurveTo(s * 0.05, h * 0.62, -s * 0.4, h * 0.55, -s * 0.48, h * 0.04); }, g);
  x.strokeStyle = 'rgba(20,8,24,.35)'; x.lineWidth = s * 0.02; for (let i = 0; i < 4; i++) for (let j = -1; j < 2; j++) { x.beginPath(); x.arc(-s * 0.05 + i * s * 0.085, j * h * 0.19 + (i % 2) * h * 0.09, s * 0.045, -1.2, 1.2); x.stroke(); } x.lineWidth = s * 0.03; x.beginPath(); x.arc(-s * 0.26, 0, h * 0.34, -1.05, 1.05); x.stroke();
  x.strokeStyle = '#1a0c14'; x.beginPath(); x.moveTo(-s * 0.47, h * 0.1); x.quadraticCurveTo(-s * 0.4, h * 0.2, -s * 0.33, h * 0.14); x.stroke(); if (on === 'huge') { x.lineWidth = s * 0.028; for (const k of [0, 1]) { x.beginPath(); x.moveTo(-s * 0.43, h * 0.14); x.quadraticCurveTo(-s * (0.5 - k * 0.12), h * 0.55, -s * (0.36 - k * 0.12), h * 0.72); x.stroke(); } }
  x.fillStyle = '#fff'; x.strokeStyle = '#1a0c14'; x.lineWidth = s * 0.022; x.beginPath(); x.arc(-s * 0.33, -h * 0.13, s * 0.062, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#1a0c14'; x.beginPath(); x.arc(-s * 0.345, -h * 0.12, s * 0.032, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-s * 0.352, -h * 0.15, s * 0.012, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-s * 0.08, -h * 0.29, s * 0.14, h * 0.05, -0.06, 0, 7); x.fill();
}
export const icon = (x, on, X, Y, s) => { x.save(); x.translate(X, Y); if (on === 'birch' || on === 'oak') leaf(x, on, s); else fish(x, on, s); x.restore(); };
export function paint(renderer, w2) {
  const c = canvas(ATLAS, ATLAS), x = c.getContext('2d'), F = '"Arial Black", "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  // the face: part i lies clockwise from the top when the wheel stands at 0
  x.save(); x.translate(512, 512); const A = Math.PI * 2 / 53, RR = 510; PARTS.forEach((p, i) => { x.save(); x.rotate((i + 0.5) * A); const lf = p === 'birch' || p === 'oak', g = x.createLinearGradient(0, -RR, 0, -120); g.addColorStop(0, INK[p]); g.addColorStop(0.55, INK[p]); g.addColorStop(1, DEEP[p]); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, RR, -Math.PI / 2 - A / 2, -Math.PI / 2 + A / 2); x.closePath(); x.fill();
    if (lf) { x.save(); x.translate(0, -RR + 74); leaf(x, p, 64); x.restore(); x.fillStyle = p === 'birch' ? '#d8780c' : PALE[p]; x.globalAlpha = 0.8; star(x, 0, -RR + 134, 9); x.fill(); x.globalAlpha = 0.35; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(0, -RR + 168 + k * 30, 5 - k * 0.7, 0, 7); x.fill(); } x.globalAlpha = 1; }
    else { x.save(); x.translate(0, -RR + (p === 'huge' ? 150 : 128)); x.rotate(Math.PI / 2); fish(x, p, p === 'huge' ? 236 : p === 'middle' ? 178 : 150); x.restore(); if (p === 'huge') { x.fillStyle = '#ffd860'; for (const r of [RR - 288, RR - 322]) { star(x, 0, -r, 12); x.fill(); } } }
    x.restore(); });
  for (let i = 0; i < 53; i++) { const p = PARTS[i], q = PARTS[(i + 52) % 53], f = !(/birch|oak/.test(p) && /birch|oak/.test(q)); x.save(); x.rotate(i * A); x.strokeStyle = f ? '#fff2c0' : 'rgba(255,255,255,.55)'; x.lineWidth = f ? 5 : 2.5; x.beginPath(); x.moveTo(0, -120); x.lineTo(0, -RR); x.stroke(); x.restore(); }
  { const g = x.createRadialGradient(0, 0, 110, 0, 0, RR); g.addColorStop(0, 'rgba(10,20,60,.55)'); g.addColorStop(0.35, 'rgba(10,20,60,0)'); g.addColorStop(0.95, 'rgba(10,20,60,0)'); g.addColorStop(1, 'rgba(10,20,60,.35)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, RR, 0, 7); x.fill(); } x.restore();
  // the board
  const [cx, cy, cw, ch] = CLOTH, px = cw / BOARD.w, sx = (v) => cx + (v - BOARD.x + BOARD.w / 2) * px, sy = (z) => cy + (z - BOARD.z + BOARD.d / 2) * px; { const g = x.createLinearGradient(cx, cy, cx, cy + ch); g.addColorStop(0, '#123a5e'); g.addColorStop(1, '#0c2a48'); x.fillStyle = g; x.fillRect(cx, cy, cw, ch); x.strokeStyle = 'rgba(190,230,255,.16)'; x.lineWidth = 2; for (let i = 0; i < 26; i++) { const X = cx + (i * 211 % cw), Y = cy + (i * 97 % ch); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 40 - (i % 5) * 18, Y + 26 - (i % 3) * 24); x.lineTo(X + 70 - (i % 4) * 24, Y + 14); x.stroke(); } }
  for (const on in FIELDS) { const [a, b, fw, fd] = FIELDS[on], w = fw * px, h = fd * px, X = sx(a) - w / 2, Y = sy(b) - h / 2, g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, INK[on]); g.addColorStop(1, DEEP[on]); x.fillStyle = g; x.beginPath(); x.roundRect(X + 3, Y + 3, w - 6, h - 6, 20); x.fill(); x.lineWidth = 6; x.strokeStyle = on === 'huge' ? '#ffd860' : 'rgba(255,255,255,.85)'; x.stroke();
    x.fillStyle = PALE[on]; x.strokeStyle = 'rgba(12,8,24,.7)'; x.lineWidth = 7; const T = (s, X_, Y_, z, most) => { x.font = `900 ${z}px ${F}`; x.strokeText(s, X_, Y_, most); x.fillText(s, X_, Y_, most); };
    if (/birch|oak/.test(on)) { icon(x, on, X + w * 0.17, Y + h * 0.44, h * 0.74); T(GIVES[on], X + w * 0.17, Y + h * 0.84, 34, w * 0.3); } else { icon(x, on, X + w / 2, Y + h * 0.2, w * 0.84); T(w2(NAMES[on]), X + w / 2, Y + h * 0.42, 34, w * 0.88); T(GIVES[on], X + w / 2, Y + h * 0.545, 34, w * 0.88); } }
  // small pictures by themselves
  for (const on of ['birch', 'oak', 'small', 'middle', 'huge']) { const [X, Y, w, h] = ICON[on]; icon(x, on, X + w / 2, Y + h / 2, w * 0.86); }
  { const [X, Y] = ICON.again; x.fillStyle = '#fff4d8'; x.beginPath(); x.arc(X + 64, Y + 64, 58, 0, 7); x.fill(); x.strokeStyle = '#8a1420'; x.lineWidth = 8; x.stroke(); x.strokeStyle = '#b81c2c'; x.lineWidth = 14; x.beginPath(); x.arc(X + 64, Y + 64, 31, 0.5, 5.6); x.stroke(); x.fillStyle = '#b81c2c'; x.beginPath(); x.moveTo(X + 108, Y + 22); x.lineTo(X + 106, Y + 62); x.lineTo(X + 72, Y + 44); x.fill(); }
  { const [X, Y] = ICON.twice; x.fillStyle = '#fff4d8'; x.beginPath(); x.arc(X + 64, Y + 64, 58, 0, 7); x.fill(); x.strokeStyle = '#8a1420'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#b81c2c'; x.font = `900 62px ${F}`; x.fillText('×2', X + 64, Y + 67, 96); }
  GLYPH_ROW(x); return texOf(c, renderer);
}

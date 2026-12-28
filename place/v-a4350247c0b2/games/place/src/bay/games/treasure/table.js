// The treasure wheel as it stands: a ship's mast in the sand with a helm's wheel hung on it, the ladder up to the crow's nest, nine holes in the sand before it, the board, a barrel on the left, a drum on the right.
// Metres in the spot's frame: +z towards the players, y from the sand. Everything that stands still is one mesh; what is printed is one picture.
import * as THREE from 'three';
import { piece, box, rod, ball, spun, bar, canvas, texOf } from '../roulette-kit/stuff.js';
import { PARTS, LADDER } from './rules.js';
export const HUB = [0, 2.38, 0.3], R = 1.68, PEG = 1.6, GRIP = 2.02;          // the wheel: its middle, its rim, where the pegs are, how far the handles reach
export const TOP = 0.86, BOARD = { z: 2.6, w: 2.52, d: 0.96 }, FIELD = [0.6, 0.44];
export const FIELDS = { 1: [-0.92, 2.83], 2: [-0.307, 2.83], 5: [0.307, 2.83], 10: [0.92, 2.83], loot: [-0.92, 2.37], marbles: [-0.307, 2.37], map: [0.307, 2.37], mine: [0.92, 2.37] };
export const BARREL = [-1.86, 0.92, 2.62], DRUM = [1.86, 0.8, 2.62], HOLE = (i) => [-0.56 + (i % 3) * 0.56, 0.58 + Math.floor(i / 3) * 0.56], HOLE_R = 0.2;
export const RUNG = (k) => 4.72 + k * 0.265, MAST = -0.2, NEST = RUNG(15) + 0.3, RZ = MAST + 0.24;
export const SIGN = { x: -2.72, y: 3.5, z: 0.12, w: 1.2, h: 0.8 }, PERCH = [-1.55, 4.79, MAST + 0.02];
export const STANDS = [[-0.42, 3.86], [0.42, 3.86], [-1.12, 3.86], [1.12, 3.86], [-1.8, 3.72], [1.72, 3.8], [-2.62, 3.1], [-2.95, 2.2]];
export const SOLID = [[0, 1.6, 2.7, 3.8, 1.4], [-1.86, 2.62, 0.85, 0.85, 1.2], [1.86, 2.62, 0.85, 0.85, 1.2]];
export const DIG = { at: [-1.75, 0.18, 45.41], step: 0.73, high: 0.13 };       // the digging beach, in the bay's metres, square to its axes
export const NAMES = { 1: ['jedan', 'one'], 2: ['dva', 'two'], 5: ['pet', 'five'], 10: ['deset', 'ten'], loot: ['PLEN', 'LOOT'], marbles: ['VULKAN', 'VOLCANO'], map: ['MAPA', 'MAP'], mine: ['RUDNIK', 'MINE'] };
export const INK = { 1: '#e9cf97', 2: '#2f8f94', 5: '#c2452f', 10: '#6a3f8c', loot: '#2f7a3a', marbles: '#e8731c', map: '#2c5fa8', mine: '#17131c' }, PALE = { 1: '#4a2a14', 2: '#fff3d0', 5: '#fff3d0', 10: '#ffe9a8', loot: '#fff3d0', marbles: '#fff3d0', map: '#fff3d0', mine: '#ffd15a' };
const WOOD = '#7a4520', DARK = '#4a2813', PALEW = '#a8703a', BRASS = '#dca640', ROPE = '#c9a468';
export function still() { // all that never moves
  const out = [], P = (...a) => out.push(piece(...a)), B = (...a) => out.push(bar(...a));
  P(rod(0.19, NEST, 12, 0.13), '#8a5228', 'wood', 0, NEST / 2, MAST); for (const y of [0.5, 1.0, 3.95, 4.35]) P(new THREE.TorusGeometry(0.18, 0.035, 5, 14), ROPE, 'felt', 0, y, MAST, Math.PI / 2);
  for (const s of [-1, 1]) { B([s * 1.5, 0, MAST - 0.55], [s * 0.1, 2.5, MAST - 0.05], 0.085, WOOD, 'wood', 7); B([s * 1.35, 0, 0.5], [s * 0.2, 1.05, MAST], 0.07, WOOD, 'wood', 7); }
  P(box(3.3, 0.14, 0.5), DARK, 'wood', 0, 0.04, MAST - 0.25); P(rod(0.075, 0.5, 14), BRASS, 'brass', 0, HUB[1], 0.05, Math.PI / 2);
  // the yard, the sign's ropes, the clapper's arm
  B([-3.45, 4.66, MAST], [2.0, 4.62, MAST], 0.07, WOOD, 'wood', 8); for (const x of [-3.3, 1.85]) P(ball(0.1, 8, 6), BRASS, 'brass', x < 0 ? -3.47 : 2.02, 4.65, MAST); for (const s of [-0.5, 0.5]) B([SIGN.x + s, 4.62, MAST], [SIGN.x + s, SIGN.y + SIGN.h / 2, SIGN.z], 0.018, ROPE, 'felt', 5);
  P(box(SIGN.w + 0.12, SIGN.h + 0.12, 0.06), DARK, 'wood', SIGN.x, SIGN.y, SIGN.z - 0.04); P(box(0.2, 0.16, 0.62), DARK, 'wood', 0, HUB[1] + R + 0.42, 0.06); P(box(0.24, 0.05, 0.08), BRASS, 'brass', 0, HUB[1] + R + 0.36, 0.34);
  // ropes to the sand
  for (const [x, z] of [[-2.9, -1.0], [2.2, -1.1]]) { B([0, NEST - 0.4, MAST], [x, 0, z], 0.022, ROPE, 'felt', 5); P(rod(0.05, 0.4, 6), DARK, 'wood', x, 0.1, z); }
  // the ladder: two ropes and a board for each rung
  for (const s of [-1, 1]) B([s * 0.36, RUNG(0) - 0.15, RZ - 0.03], [s * 0.36, NEST + 0.1, RZ - 0.03], 0.022, ROPE, 'felt', 5); for (let k = 0; k < 16; k++) P(box(0.8, 0.2, 0.035), k === 15 ? BRASS : k % 2 ? PALEW : '#94602f', k === 15 ? 'brass' : 'wood', 0, RUNG(k), RZ - 0.02);
  // the crow's nest and the flag
  P(spun([[0.02, 0], [0.42, 0], [0.5, 0.42], [0.46, 0.42], [0.38, 0.05]], 14), WOOD, 'wood', 0, NEST, MAST); P(new THREE.TorusGeometry(0.49, 0.03, 5, 16), BRASS, 'brass', 0, NEST + 0.42, MAST, Math.PI / 2); B([0, NEST, MAST], [0, NEST + 1.5, MAST], 0.04, WOOD, 'wood', 6);
  // the board: a hatch cover on two kegs
  P(box(BOARD.w + 0.16, 0.09, BOARD.d + 0.16), WOOD, 'wood', 0, TOP - 0.05, BOARD.z); for (const s of [-1, 1]) { P(box(0.05, 0.05, BOARD.d + 0.2), BRASS, 'brass', s * (BOARD.w / 2 + 0.07), TOP + 0.005, BOARD.z); P(box(BOARD.w + 0.18, 0.05, 0.05), BRASS, 'brass', 0, TOP + 0.005, BOARD.z + s * (BOARD.d / 2 + 0.07)); keg(P, s * 0.8, 0, BOARD.z, 0.3, TOP - 0.09, '#8a5228'); }
  P(box(BOARD.w + 0.1, 0.045, SHELF.d), PALEW, 'wood', 0, SHELF.y - 0.022, SHELF.z); P(box(BOARD.w + 0.14, 0.05, 0.03), BRASS, 'brass', 0, SHELF.y + 0.005, SHELF.z + SHELF.d / 2); for (const s of [-1, 1]) B([s * 1.0, SHELF.y - 0.04, SHELF.z + 0.08], [s * 0.95, 0.4, 3.0], 0.025, DARK, 'wood', 5);
  // the barrel of balls (open), the drum for the dice
  keg(P, BARREL[0], 0, BARREL[2], 0.39, BARREL[1], '#8f5a2c', true); keg(P, DRUM[0], 0, DRUM[2], 0.41, DRUM[1] - 0.02, '#7a3420'); P(rod(0.42, 0.03, 24), '#e6d3ac', 'leather', DRUM[0], DRUM[1] - 0.012, DRUM[2]); P(new THREE.TorusGeometry(0.42, 0.028, 5, 24), BRASS, 'brass', DRUM[0], DRUM[1], DRUM[2], Math.PI / 2);
  // the holes' bed: sand heaped a little, stones round it, nine funnels
  out.push(bed()); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), k = 1 / Math.max(Math.abs(x), Math.abs(z)); P(new THREE.IcosahedronGeometry(0.1 + (i * 7 % 5) * 0.012, 0), ['#6b4a50', '#8a6058', '#5a3f48'][i % 3], 'paint', x * k * 0.98, 0.06, 1.14 + z * k * 0.95, i, i * 2, 0); }
  // two lanterns on posts
  for (const [x, z] of [[-3.05, 0.3], [2.35, 1.2]]) { B([x, 0, z], [x, 1.7, z], 0.045, DARK, 'wood', 6); P(rod(0.1, 0.03, 8), DARK, 'wood', x, 1.72, z); P(rod(0.07, 0.2, 8), '#ffb648', 'glow', x, 1.84, z); P(rod(0.11, 0.05, 8, 0.03), DARK, 'wood', x, 1.97, z); }
  return out;
}
function keg(P, x, y, z, r, h, c, open) { P(spun(open ? [[r * 0.9, 0], [r * 1.08, h * 0.3], [r * 1.1, h * 0.55], [r, h], [r * 0.9, h], [r * 0.95, h * 0.55], [r * 0.8, h * 0.45], [0.01, h * 0.45]] : [[r * 0.88, 0], [r * 1.07, h * 0.35], [r * 1.07, h * 0.65], [r * 0.9, h], [0.01, h]], 18), c, 'wood', x, y, z); for (const [q, k] of [[0.12, 0.98], [0.35, 1.085], [0.68, 1.085], [0.9, open ? 1.06 : 0.97]]) P(new THREE.TorusGeometry(r * k, 0.016, 4, 20), '#3a3038', 'steel', x, y + h * q, z, Math.PI / 2); }
function bed() { // a square of sand, 48 x 48, with nine funnels in it
  const N = 30, W = 1.86, g = new THREE.PlaneGeometry(W, W, N, N).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = 0.1 + 0.012 * Math.sin(x * 9) * Math.sin(z * 7); const e = Math.max(Math.abs(x), Math.abs(z)) / (W / 2); y *= 1 - Math.max(0, e - 0.85) / 0.15; for (let h = 0; h < 9; h++) { const [a, b] = HOLE(h), d = Math.hypot(x - a, z + 1.14 - b) / HOLE_R; if (d < 1.45) y = d < 1 ? 0.014 + 0.1 * d * d : y + 0.035 * Math.sin((d - 1) / 0.45 * Math.PI); } p.setY(i, y); } g.computeVertexNormals(); g.translate(0, 0, 1.14);
  const q = piece(g, '#e3b276', 'felt'), v = q.attributes.position, c = q.attributes.color; for (let i = 0; i < v.count; i++) { let k = 1; for (let h = 0; h < 9; h++) { const [a, b] = HOLE(h), d = Math.hypot(v.getX(i) - a, v.getZ(i) - b) / HOLE_R; if (d < 1) k = 0.32 + 0.5 * d; } c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * (0.9 + 0.1 * k), c.getZ(i) * k); } return q;
}
export function helm() { // what turns, seen from its own middle; +z to the players
  const out = [], P = (...a) => out.push(piece(...a)); P(new THREE.CylinderGeometry(R - 0.04, R - 0.04, 0.1, 54).rotateX(Math.PI / 2), DARK, 'wood', 0, 0, -0.01); P(new THREE.TorusGeometry(R, 0.075, 7, 54), WOOD, 'wood'); P(new THREE.TorusGeometry(R - 0.075, 0.018, 4, 54), BRASS, 'brass', 0, 0, 0.055); P(new THREE.TorusGeometry(R + 0.01, 0.022, 4, 54), BRASS, 'brass', 0, 0, 0.075);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + 0.058, g = spun([[0.036, 0], [0.036, 0.05], [0.026, 0.08], [0.046, 0.2], [0.042, 0.29], [0.02, 0.33], [0.001, 0.335]], 6); g.translate(0, R + 0.03, 0).rotateZ(-a); out.push(piece(g, i ? '#a8622c' : '#c2452f', 'polish')); }
  for (let i = 0; i < 54; i++) { const a = i / 54 * Math.PI * 2; P(rod(0.012, 0.085, 4).rotateX(Math.PI / 2), BRASS, 'brass', Math.sin(a) * PEG, Math.cos(a) * PEG, 0.085); }
  P(spun([[0.34, 0], [0.36, 0.04], [0.3, 0.09], [0.16, 0.12], [0.12, 0.17], [0.001, 0.2]], 24).rotateX(Math.PI / 2), BRASS, 'brass', 0, 0, 0.05); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(ball(0.028, 6, 5), '#8a5a1c', 'brass', Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0.145); }
  return out;
}

// ---- what is painted. One picture of 2048: the wheel's face, the board, the ladder's numbers, the letters
export const ATLAS = 2048, FACE = [0, 0, 1024, 1024], CLOTH = [1024, 0, 1024, 390], RUNGS = (k) => [1024 + (k % 4) * 256, 400 + Math.floor(k / 4) * 66, 256, 64], GL = '0123456789×+', GLYPH = [96, 128], glyph = (c) => [GL.indexOf(c) * 96, 1034, 96, 128], DOT = [1200, 1034, 128, 128], SKULLI = [1340, 1034, 128, 128], TAG = [1480, 1034, 192, 128], AGAIN = [1690, 1034, 128, 128];
export const SHELF = { z: 3.37, y: TOP - 0.03, d: 0.4 }, TRAY = [1, 5, 10, 50, 100, 500];   // the shelf before the board where his own chips stand, a pile of each
const star = (x, X, Y, r, n = 5, k = 0.45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * k : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); };
export function skullOn(x, X, Y, s, c = '#fff3d0', d = '#17131c') { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y - s * 0.1, s * 0.46, s * 0.4, 0, 0, 7); x.fill(); x.fillRect(X - s * 0.24, Y + s * 0.15, s * 0.48, s * 0.27); x.fillStyle = d; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(X + k * s * 0.19, Y - s * 0.04, s * 0.125, s * 0.14, 0, 0, 7); x.fill(); } x.beginPath(); x.moveTo(X, Y + s * 0.08); x.lineTo(X - s * 0.06, Y + s * 0.19); x.lineTo(X + s * 0.06, Y + s * 0.19); x.fill(); for (const k of [-0.1, 0.02, 0.14]) x.fillRect(X + k * s - s * 0.03, Y + s * 0.27, s * 0.025, s * 0.15); }
export function icon(x, on, X, Y, s) { // the four bonuses, s high round X, Y
  x.save(); x.translate(X, Y); x.lineJoin = 'round'; x.lineWidth = s * 0.05; x.strokeStyle = '#2a150c';
  if (on === 'loot') { x.fillStyle = '#b8743a'; x.beginPath(); x.moveTo(-s * 0.27, -s * 0.2); x.quadraticCurveTo(-s * 0.4, s * 0.14, -s * 0.27, s * 0.46); x.lineTo(s * 0.27, s * 0.46); x.quadraticCurveTo(s * 0.4, s * 0.14, s * 0.27, -s * 0.2); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#4a3038'; x.fillRect(-s * 0.33, 0, s * 0.66, s * 0.07); x.fillRect(-s * 0.33, s * 0.26, s * 0.66, s * 0.07); for (const [a, b, c] of [[-0.17, -0.27, '#d8302c'], [0.17, -0.27, '#d8302c'], [0, -0.35, '#4cc84a']]) { x.fillStyle = c; x.beginPath(); x.arc(a * s, b * s, s * 0.14, 0, 7); x.fill(); x.stroke(); } }
  if (on === 'marbles') { x.fillStyle = '#5a3440'; x.beginPath(); x.moveTo(-s * 0.48, s * 0.44); x.lineTo(-s * 0.13, -s * 0.12); x.lineTo(s * 0.13, -s * 0.12); x.lineTo(s * 0.48, s * 0.44); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffb52e'; x.beginPath(); x.moveTo(-s * 0.12, -s * 0.1); x.lineTo(s * 0.12, -s * 0.1); x.lineTo(s * 0.05, s * 0.1); x.lineTo(s * 0.09, s * 0.34); x.lineTo(-s * 0.03, s * 0.12); x.fill(); for (const [a, b, r] of [[-0.24, -0.3, 0.09], [0.03, -0.38, 0.11], [0.28, -0.24, 0.085]]) { x.fillStyle = '#ffd34a'; x.beginPath(); x.arc(a * s, b * s, r * s, 0, 7); x.fill(); x.stroke(); } }
  if (on === 'map') { x.rotate(-0.12); x.fillStyle = '#f2dca4'; x.beginPath(); x.moveTo(-s * 0.44, -s * 0.34); x.lineTo(-s * 0.14, -s * 0.4); x.lineTo(s * 0.14, -s * 0.33); x.lineTo(s * 0.44, -s * 0.4); x.lineTo(s * 0.44, s * 0.34); x.lineTo(s * 0.14, s * 0.4); x.lineTo(-s * 0.14, s * 0.33); x.lineTo(-s * 0.44, s * 0.4); x.closePath(); x.fill(); x.stroke(); x.setLineDash([s * 0.08, s * 0.06]); x.beginPath(); x.moveTo(-s * 0.32, s * 0.2); x.quadraticCurveTo(-s * 0.15, -s * 0.25, s * 0.08, 0); x.stroke(); x.setLineDash([]); x.strokeStyle = '#d3202f'; x.lineWidth = s * 0.09; x.beginPath(); x.moveTo(s * 0.1, -s * 0.1); x.lineTo(s * 0.32, s * 0.14); x.moveTo(s * 0.32, -s * 0.1); x.lineTo(s * 0.1, s * 0.14); x.stroke(); }
  if (on === 'mine') { x.fillStyle = '#c98a48'; x.beginPath(); x.moveTo(-s * 0.46, s * 0.46); x.lineTo(-s * 0.46, -s * 0.05); x.arc(0, -s * 0.02, s * 0.46, Math.PI, 0); x.lineTo(s * 0.46, s * 0.46); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#0c0810'; x.beginPath(); x.moveTo(-s * 0.32, s * 0.46); x.lineTo(-s * 0.32, 0); x.arc(0, 0, s * 0.32, Math.PI, 0); x.lineTo(s * 0.32, s * 0.46); x.fill(); skullOn(x, 0, s * 0.12, s * 0.46); }
  x.restore();
}
export function paint(renderer, w2) {
  const c = canvas(ATLAS, ATLAS), x = c.getContext('2d'), rn = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); x.textAlign = 'center'; x.textBaseline = 'middle';
  const wear = (X, Y, w, h, n) => { for (let i = 0; i < n; i++) { x.strokeStyle = rn() < 0.5 ? 'rgba(40,16,6,.13)' : 'rgba(255,236,190,.1)'; x.lineWidth = 1 + rn() * 2.4; const a = X + rn() * w, b = Y + rn() * h, l = 20 + rn() * 90; x.beginPath(); x.moveTo(a, b); x.lineTo(Math.min(X + w, a + l), b + (rn() - 0.5) * 3); x.stroke(); } };
  // the face: part i lies clockwise from the top when the wheel stands at 0
  x.save(); x.translate(512, 512); const A = Math.PI * 2 / 54, RR = 508; PARTS.forEach((p, i) => { x.save(); x.rotate((i + 0.5) * A); x.fillStyle = INK[p]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, RR, -Math.PI / 2 - A / 2, -Math.PI / 2 + A / 2); x.closePath(); x.fill(); x.fillStyle = PALE[p];
    if (+p) { x.font = `900 ${p === '10' ? 46 : 56}px Georgia, serif`; x.fillText(p, 0, -RR + 66, 54); x.globalAlpha = 0.75; star(x, 0, -RR + 122, 9); x.fill(); x.globalAlpha = 1; x.font = 'bold 30px Georgia, serif'; }
    else { icon(x, p, 0, -RR + 66, 58); x.save(); x.translate(0, -RR + 106); x.rotate(Math.PI / 2); x.textAlign = 'left'; x.font = '900 33px Georgia, serif'; x.fillText(w2(NAMES[p]), 0, 1, 210); x.restore(); }
    x.restore(); }); for (let i = 0; i < 54; i++) { const p = PARTS[i], q = PARTS[(i + 53) % 54]; x.save(); x.rotate(i * A); x.strokeStyle = !+p || !+q ? '#ffcf5a' : 'rgba(44,18,8,.85)'; x.lineWidth = !+p || !+q ? 4 : 2.5; x.beginPath(); x.moveTo(0, -100); x.lineTo(0, -RR); x.stroke(); x.restore(); }
  x.strokeStyle = '#ffcf5a'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 196, 0, 7); x.stroke(); x.fillStyle = '#5a2a14'; x.beginPath(); x.arc(0, 0, 193, 0, 7); x.fill(); for (let i = 0; i < 18; i++) { x.save(); x.rotate(i / 18 * Math.PI * 2); x.fillStyle = i % 2 ? '#dca640' : '#8a4a22'; x.beginPath(); x.moveTo(0, -186); x.lineTo(26, -112); x.lineTo(-26, -112); x.fill(); x.restore(); }
  { const g = x.createRadialGradient(0, 0, 90, 0, 0, RR); g.addColorStop(0, 'rgba(30,10,4,.35)'); g.addColorStop(0.4, 'rgba(30,10,4,0)'); g.addColorStop(0.93, 'rgba(30,10,4,0)'); g.addColorStop(1, 'rgba(30,10,4,.45)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, RR, 0, 7); x.fill(); } x.restore(); 
  // the board
  const [cx, cy, cw, ch] = CLOTH, px = cw / BOARD.w, sx = (v) => cx + (v + BOARD.w / 2) * px, sy = (z) => cy + (z - BOARD.z + BOARD.d / 2) * px; x.fillStyle = '#5a2f18'; x.fillRect(cx, cy, cw, ch); wear(cx, cy, cw, ch, 120);
  for (const on in FIELDS) { const [a, b] = FIELDS[on], w = FIELD[0] * px, h = FIELD[1] * px, X = sx(a) - w / 2, Y = sy(b) - h / 2; x.fillStyle = INK[on]; x.beginPath(); x.roundRect(X, Y, w, h, 14); x.fill(); x.lineWidth = 6; x.strokeStyle = +on ? '#f0d9a0' : '#ffcf5a'; x.stroke(); x.fillStyle = PALE[on];
    if (+on) { x.font = '900 118px Georgia, serif'; x.fillText(on, X + w * (on === '10' ? 0.3 : 0.24), Y + h * 0.5); x.font = 'bold 34px Georgia, serif'; x.fillText('1 : ' + on, X + w * 0.75, Y + h * 0.2); } else { icon(x, on, X + w * 0.24, Y + h * 0.56, 112); x.font = '900 40px Georgia, serif'; x.fillText(w2(NAMES[on]), X + w * 0.53, Y + h * 0.15, w * 0.9); } }
  // the rungs
  LADDER.forEach((v, k) => { const [X, Y, w, h] = RUNGS(k); x.fillStyle = k === 15 ? '#e8b440' : k > 9 ? '#c98a3a' : k % 2 ? '#b07a42' : '#9c6834'; x.fillRect(X, Y, w, h); wear(X, Y, w, h, 14); x.fillStyle = '#2a120a'; x.font = '900 54px Georgia, serif'; x.fillText('×' + v, X + w / 2, Y + h / 2 + 3); });
  // the letters: white with a dark rim, tinted by who uses them
  x.lineJoin = 'round'; [...GL].forEach((q) => { const [X, Y, w, h] = glyph(q); x.font = '900 118px Georgia, serif'; x.strokeStyle = '#1c0d08'; x.lineWidth = 22; x.strokeText(q, X + w / 2, Y + h / 2 + 4, w - 16); x.fillStyle = '#fff'; x.fillText(q, X + w / 2, Y + h / 2 + 4, w - 16); });
  x.fillStyle = '#fff'; x.beginPath(); x.arc(DOT[0] + 64, DOT[1] + 64, 56, 0, 7); x.fill(); x.strokeStyle = '#1c0d08'; x.lineWidth = 12; x.stroke(); skullOn(x, SKULLI[0] + 64, SKULLI[1] + 64, 118, '#fff', '#1c0d08'); x.fillStyle = '#fff'; x.strokeStyle = '#2a120a'; x.lineWidth = 9; x.beginPath(); x.roundRect(TAG[0] + 8, TAG[1] + 8, 176, 112, 24); x.fill(); x.stroke();
  { const X = AGAIN[0] + 64, Y_ = AGAIN[1] + 64; x.fillStyle = '#f2dca4'; x.beginPath(); x.arc(X, Y_, 60, 0, 7); x.fill(); x.strokeStyle = '#5a2f18'; x.lineWidth = 8; x.stroke(); x.strokeStyle = '#7a1c14'; x.lineWidth = 13; x.beginPath(); x.arc(X, Y_, 31, 0.5, 5.6); x.stroke(); x.fillStyle = '#7a1c14'; x.beginPath(); x.moveTo(X + 44, Y_ - 42); x.lineTo(X + 42, Y_ - 2); x.lineTo(X + 8, Y_ - 20); x.fill(); }
  return texOf(c, renderer);
}

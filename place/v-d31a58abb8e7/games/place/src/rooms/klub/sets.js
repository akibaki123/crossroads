// WHAT THE CLUB'S FOUR TABLES LOOK LIKE where they stand still: rugs, the two Mau Mau tables with what lies on them, their chairs, a lit sign on the wall behind every table that says which game it is, the boards with the records.
// The poker tables themselves, their chairs and dealers: rooms/poker/play.js. In the house's metres, as build.js (its pile is moved back by where the room stands).
import * as THREE from 'three';
import * as K from './draw.js';
import { word } from '../../kit/art.js';
import { litSign, poster, bottle } from '../../kit/things.js';
import { TWO, SEVEN, REKORDI, slate } from '../cards/boards.js';
import { ORIGIN, OUT, C, LATER } from './plan.js';
import { maus, MAU, POKER } from './tables.js';
const PI = Math.PI, R = PI / 180, GOLD = { color: 0xd8a848, mat: 'chrome' }, VELVET = [0x7a1430, 0x2a2a6a, 0x5a1450], TOP = MAU.top;
// where the wall is, straight out from the middle at `a` degrees: x z and which way it looks (over about as much of it as a sign is wide), `o` off it
export function wallAt(a, o = 0.05) {
  const hit = (q) => { const d = [Math.sin(q * R), Math.cos(q * R)]; let b = 99; OUT.forEach((p, i) => { const n = OUT[(i + 1) % OUT.length], e = [n[0] - p[0], n[1] - p[1]], D = d[0] * e[1] - d[1] * e[0]; if (Math.abs(D) < 1e-9) return; const w = [p[0] - C[0], p[1] - C[1]], t = (w[0] * e[1] - w[1] * e[0]) / D, u = (w[0] * d[1] - w[1] * d[0]) / D; if (t > 0 && u >= 0 && u <= 1) b = Math.min(b, t); }); return [C[0] + d[0] * b, C[1] + d[1] * b]; };
  const m = hit(a), s = hit(a - 3), t = hit(a + 3), l = Math.hypot(t[0] - s[0], t[1] - s[1]); let n = [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; if (n[0] * (C[0] - m[0]) + n[1] * (C[1] - m[1]) < 0) n = [-n[0], -n[1]]; return { x: m[0] + n[0] * o, z: m[1] + n[1] * o, ry: Math.atan2(n[0], n[1]) };
}
const angle = ([x, z]) => Math.atan2(x - C[0], z - C[1]) / R;
export const SIGNS = [...LATER.mau.map((q, i) => ({ a: angle(q), id: 'mau' + i, text: 'MAU MAU', color: '#ffb347' })), ...LATER.poker.map(({ at }, b) => ({ a: angle(at), id: 'poker' + b, text: 'POKER', under: b ? 'OPEN TABLE' : 'KNOCKOUT', color: b ? '#ff6a9a' : '#6affc0' }))], RECORDS = { a: 328, at: [336, 330.8, 325.1, 319.9] };
// no lamp and no cloth hangs on the wall there (build.js dress): [x, z, how near]
export const BARE = [...SIGNS.map((s) => { const w = wallAt(s.a); return [w.x, w.z, s.under ? 1.15 : 1.25]; }), ...RECORDS.at.map((a) => { const w = wallAt(a); return [w.x, w.z, 0.85]; })];
// a low club chair, its front +z, its seat where Mau Mau's sitters sit
function chair(p, col) {
  const cloth = { color: col, mat: 'cloth' }, wood = { color: 0x1c0c10, mat: 'lacquer', gloss: 0.8 }, h = MAU.chair; p.cyl(0.215, 0.2, 0.1, 18, { y: h - 0.05, ...cloth }); p.cyl(0.2, 0.17, 0.025, 18, { y: h - 0.112, ...wood }); p.ring(0.2, 0.006, { y: h - 0.1, rx: PI / 2, ...GOLD }, 4, 22);
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { p.rod([x * 0.12, h - 0.12, z * 0.12], [x * 0.17, 0, z * 0.17], 0.013, { ...wood }); p.cyl(0.013, 0.013, 0.03, 6, { x: x * 0.167, y: 0.016, z: z * 0.167, ...GOLD }); }
  const up = (i) => 0.37 - 0.0075 * i * i, on = (i, y, r = 0.215) => [Math.sin(PI + i * 0.29) * r, h - 0.03 + y, Math.cos(PI + i * 0.29) * r], arc = Array.from({ length: 9 }, (_, i) => i - 4);
  for (const i of arc) { const t = up(i) + 0.012; p.at(...on(i, 0), PI + i * 0.29); p.box(0.074, t, 0.05, { y: t / 2, color: col, mat: 'cloth', fine: 0.2 }); p.end(); } p.tube(arc.map((i) => on(i, up(i) + 0.012)), 0.034, { ...cloth, n: 22, seg: 7 }); p.tube(arc.map((i) => on(i, up(i) - 0.045, 0.243)), 0.006, { ...GOLD, n: 22, seg: 5 });
}
const felt = (x, w, h) => { x.fillStyle = '#143a4a'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5); g.addColorStop(0, 'rgba(120,200,220,.28)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#e0b45a'; for (const [r, l] of [[0.43, 4], [0.41, 1.5], [0.2, 2]]) { x.lineWidth = l; x.beginPath(); x.arc(w / 2, h / 2, w * r, 0, 7); x.stroke(); } for (const k of [0, 1]) { x.save(); x.translate(w / 2, h / 2); x.rotate(k * PI); word(x, 'MAU MAU', 0, h * 0.305, h * 0.09, '#e8c878', { font: 'Georgia, serif', weight: 800 }); x.restore(); } };
function mau(p, art, T, n) {
  const x = T.x + ORIGIN[0], z = T.z + ORIGIN[1]; p.at(x, 0, z, T.a0); p.cyl(1.62, 1.62, 0.01, 44, { y: 0.006, color: 0x1c2448, mat: 'carpet', gloss: 0 }); p.ring(1.5, 0.022, { y: 0.008, rx: PI / 2, sz: 0.3, color: 0xd8a848, mat: 'carpet' }, 4, 48); p.ring(1.42, 0.01, { y: 0.008, rx: PI / 2, sz: 0.3, color: 0xa02848, mat: 'carpet' }, 4, 48);
  p.add(new THREE.CircleGeometry(0.72, 44), { rx: -PI / 2, y: TOP, mat: 'art', rect: art.pic('klub-felt', 320, 320, felt), gloss: 0.08, uv: 'own' }); p.ring(0.745, 0.035, { y: TOP - 0.012, rx: PI / 2, color: 0x3a1420, mat: 'lacquer', gloss: 0.9 }, 8, 48); p.cyl(0.772, 0.74, 0.07, 44, { y: TOP - 0.05, color: 0x2c0e14, mat: 'lacquer', gloss: 0.9, open: true }); p.ring(0.768, 0.007, { y: TOP - 0.05, rx: PI / 2, ...GOLD }, 5, 48);
  p.lathe([[0.36, 0], [0.34, 0.03], [0.12, 0.07], [0.08, 0.2], [0.09, 0.5], [0.3, TOP - 0.09]], 26, { color: 0x2c0e14, mat: 'lacquer', gloss: 0.9 }); p.ring(0.35, 0.008, { y: 0.032, rx: PI / 2, ...GOLD }, 5, 32); p.ring(0.09, 0.01, { y: 0.34, rx: PI / 2, ...GOLD }, 5, 20);
  // on it: the deck and the card turned up, an ashtray, a bottle, glasses
  for (let i = 0; i < 3; i++) p.box(0.063, 0.008, 0.09, { x: 0.08, y: TOP + 0.005 + i * 0.008, z: 0.02, ry: 0.1 + i * 0.06, color: i % 2 ? 0xf4efe2 : 0xa8242c, mat: 'paint' }); p.box(0.063, 0.001, 0.09, { x: -0.05, y: TOP + 0.002, z: -0.01, ry: -0.3, color: 0xfaf6ea, mat: 'paint' }); p.box(0.02, 0.0004, 0.024, { x: -0.05, y: TOP + 0.0028, z: -0.01, ry: 0.5, color: 0xc8202a, mat: 'paint' });
  bottle(p, n ? -0.28 : 0.3, TOP, 0.24, n ? 0x6a3a1a : 0x2a5a3a, { h: 0.27, label: 0xe8d0a0 }); for (const [a, b] of n ? [[0.36, 0.3], [-0.42, -0.1], [0.12, -0.42]] : [[0.44, -0.02], [-0.34, 0.26], [-0.2, -0.4]]) { p.cyl(0.024, 0.018, 0.06, 10, { x: a, y: TOP + 0.03, z: b, color: 0xd8e0e8, mat: 'lacquer' }); p.cyl(0.02, 0.017, 0.028, 10, { x: a, y: TOP + 0.032, z: b, color: n ? 0xb8582a : 0xe8c070, mat: 'lacquer' }); }
  p.lathe([[0.0, 0.006], [0.05, 0.006], [0.056, 0.024], [0.063, 0.024], [0.058, 0], [0, 0]].reverse(), 16, { x: n ? 0.3 : -0.3, y: TOP, z: -0.16, color: 0x101018, mat: 'lacquer' }); p.end();
  T.seats.forEach((s, i) => { p.at(s.x + ORIGIN[0], 0, s.z + ORIGIN[1], s.a + PI + [0.05, -0.12, 0.14, -0.04, 0.1, -0.13][(i + n * 2) % 6]); chair(p, VELVET[(i + n) % 3]); p.end(); });
}
export function sets(kit) {
  const p = kit.pile, art = kit.art; maus.forEach((T, i) => mau(p, art, T, i));
  // the poker's rugs
  for (const { at, ry } of POKER.tables) for (const [g, y, col] of [[0, 0.006, 0xb88a3c], [0.05, 0.008, 0x1a2a2a]]) { const c = Math.cos(ry), s = Math.sin(ry), P = Array.from({ length: 40 }, (_, i) => { const t = i / 40 * 2 * PI, k = (v) => Math.sign(v) * Math.abs(v) ** 0.62, x = (2.35 - g) * k(Math.cos(t)), z = 0.18 + (1.72 - g) * k(Math.sin(t)); return [at[0] + ORIGIN[0] + x * c + z * s, at[1] + ORIGIN[1] - x * s + z * c]; }); K.flat(p, P, y, true, { color: col, mat: 'carpet', gloss: 0 }, 0.5); }
  for (const s of SIGNS) { const w = wallAt(s.a, 0.09); p.at(w.x, s.under ? 2.95 : 2.88, w.z, w.ry); litSign(p, art, 'klub-' + s.id, s.text, 1.55, 0.42, s.color, { px: 384, glow: 0, bright: 0.95, frame: 0x3a2214 }); p.halo(2.3, 1.3, { z: 0.02, color: s.color, bright: 0.16 }); if (s.under) { p.at(0, -0.36, 0); litSign(p, art, 'klub-' + s.id + '-u', s.under, 1.15, 0.2, '#ffd27a', { px: 320, glow: 0, bright: 0.85, frame: 0x3a2214 }); p.end(); } p.end(); }
  const hangs = (a, y, name, w, h, d, px) => { const q = wallAt(a, 0.05); p.at(q.x, y, q.z, q.ry); poster(p, art, name, w, h, d, { frame: 0x3a2214, px }); p.end(); }, off = [-ORIGIN[0], -ORIGIN[1]], [a2, aA, a7, aB] = RECORDS.at; hangs(a2, 1.8, 'p-dva', 0.38, 0.55, TWO, 280); hangs(a7, 1.8, 'p-sedam', 0.38, 0.55, SEVEN, 280); hangs(RECORDS.a, 2.44, 'p-rekordi', 1.16, 0.165, REKORDI, 620);
  const board = (a, t) => { const q = wallAt(a, 0.06); return slate(kit, q.x, 1.82, q.z, q.ry, t, off); }, A = board(aA, 'VUČA OD DVOJKE'), B = board(aB, 'VUČA NA SEDMICE');
  return { frame(t) { const S = kit.state(), V = S && S.vuce, now = kit.door() ? kit.door().now() : t; A.draw(V, now); B.draw(V && V.sed, now); } };
}

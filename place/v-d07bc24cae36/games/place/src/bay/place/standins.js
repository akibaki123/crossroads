// A simple stand-in at every game's spot, the size the sketch gives it, each a part of its own that goes with hide(id, true) when
// the real game comes. Each is drawn in its spot's own frame: +z is the player's side, y from its floor.
import * as THREE from 'three';
import { SPOTS } from '../spots.js';
import { losersWall } from './losers.js';
import { S, G0, TAU, SEA, rng, turn, lampSpots, CANNONS, LANDS } from './lib.js';
import { Pile } from './pile.js';
import { lamp, horn, pot, cat, boat, barrel, crate, wash, bulbs } from './dress.js';
import { window_, balcony } from './town.js';

const GOLD = '#f0bc48', WOOD = '#5a2c18', DARK = '#2b2236', CREAM = '#f4e6c4', RED = '#c5303a', FELT = '#14704c';
const CHIPS = ['#ffd23f', '#d3203f', '#4d9de0', '#f4f1de', '#3bb273'];

const stool = (P, x, z, col) => barStool(P, x, z, col);
// a stool of a good house: brass foot and rest, a leather seat with a ring round it
const barStool = (P, x, z, col = '#8a1a30') => P.cyl(0.32, 0.29, 0.13, col, x, 0.65, z, { m: 'felt' }, 16).torus(0.315, 0.032, GOLD, x, 0.66, z, { rx: Math.PI / 2, m: 'metal' }, 4, 14).cyl(0.045, 0.05, 0.6, GOLD, x, 0.06, z, { m: 'metal' }, 6).torus(0.2, 0.022, GOLD, x, 0.28, z, { rx: Math.PI / 2, m: 'metal' }, 4, 14).cyl(0.1, 0.29, 0.07, GOLD, x, 0, z, { m: 'metal' }, 16);
const chair = (P, x, z, yaw, col) => { P.at(x, 0, z, yaw); P.box(0.66, 0.16, 0.62, col, 0, 0.64, 0, { m: 'felt' }).box(0.66, 0.9, 0.14, col, 0, 0.8, -0.3, { m: 'felt' }); for (const s of [-1, 1]) for (const q of [-1, 1]) P.box(0.08, 0.64, 0.08, DARK, s * 0.27, 0, q * 0.25); P.end(); };
const pile = (P, x, y, z, n, col) => { for (let i = 0; i < n; i++) P.loose('hop', Math.min(0.99, 0.35 + i * 0.09), x + i, y, z, () => P.cyl(0.12, 0.12, 0.045, i % 4 === 3 ? '#fff' : col, x, y + i * 0.047, z, {}, 8)); };
const cards = (P, x, y, z, n, yaw = 0) => { for (let i = 0; i < n; i++) P.loose('hop', 0.7, x + i, y, z, () => P.box(0.26, 0.015, 0.38, '#fdf8ee', x + i * 0.2, y + i * 0.004, z + i * 0.02, { ry: yaw + i * 0.14 })); };
const pendant = (c, P, x, z, y = 4.2) => { P.loose('swing', 0.99, x, y + 3, z, () => P.rod([x, y + 0.3, z], [x, y + 3, z], 0.025, DARK).cyl(0.12, 0.66, 0.42, '#1f6a4a', x, y - 0.1, z, { open: true, m: 'metal' }, 14).cyl(0.4, 0.4, 0.06, '#fff0c0', x, y - 0.05, z, { glow: true }, 12)); };
// a cabinet of reels: symbols of our own, drawn from little solids
export function symbol(P, k, x, y, z, s = 1, glow = true) {
  const o = { glow }, G = '#3f9a4a';
  switch (k % 7) {
    case 0: for (const q of [-1, 1]) P.ball(0.2 * s, '#e0203a', x + q * 0.2 * s, y - 0.14 * s, z, { ...o, sz: 0.3 }, 10, 6).rod([x + q * 0.18 * s, y, z], [x + 0.06 * s, y + 0.34 * s, z], 0.03 * s, G, o); break;
    case 1: P.ball(0.3 * s, '#ffd21a', x, y, z, { ...o, sx: 1.25, sy: 0.85, sz: 0.3 }, 12, 8).ball(0.09 * s, G, x + 0.3 * s, y + 0.24 * s, z, { ...o, sz: 0.3 }, 6, 4); break;
    case 2: P.box(0.56 * s, 0.14 * s, 0.06, '#d3203f', x, y + 0.2 * s, z, o).box(0.15 * s, 0.62 * s, 0.06, '#d3203f', x + 0.06 * s, y - 0.36 * s, z + 0.002, { ...o, rz: -0.38 }); break;
    case 3: for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = a + TAU / 10, d = a - TAU / 10, pt = (r, q) => [x + Math.sin(q) * r * s, y + Math.cos(q) * r * s, z]; P.tris([...pt(0.42, a), ...pt(0.18, b), x, y, z, ...pt(0.42, a), x, y, z, ...pt(0.18, d)], '#ffb21a', o); } break;
    case 4: for (const [a, b] of [[-0.2, 0.14], [0, 0.14], [0.2, 0.14], [-0.1, -0.04], [0.1, -0.04], [0, -0.22]]) P.ball(0.12 * s, '#8a3ab0', x + a * s, y + b * s, z, { ...o, sz: 0.35 }, 8, 6); P.ball(0.1 * s, G, x + 0.1 * s, y + 0.32 * s, z, { ...o, sz: 0.3 }, 6, 4); break;
    case 5: P.box(0.72 * s, 0.34 * s, 0.05, '#1c2460', x, y - 0.17 * s, z, o).box(0.6 * s, 0.07 * s, 0.055, '#ffe27a', x, y - 0.035 * s, z, o); break;
    default: for (const q of [0.62, -0.62]) P.box(0.66 * s, 0.13 * s, 0.05, '#2a7ad0', x, y - 0.065 * s, z + q * 0.001, { ...o, rz: q * 1.2 });
  }
}
function slotCab(c, P, { w = 1.5, h = 2.9, d = 1, col = '#7a3aa0', lit = true, cols = 3, seed = 1 }) {
  P.box(w, 1.15, d, col, 0, 0, 0, { m: 'lacquer' }).box(w, h - 1.15, d * 0.7, col, 0, 1.15, -d * 0.15, { m: 'lacquer' }).box(w * 0.92, 0.1, d * 0.45, GOLD, 0, 1.15, d * 0.34, { m: 'metal' });
  const sh = h - 2.0;
  P.box(w * 0.86, sh, 0.06, lit ? '#fff4dc' : '#241c30', 0, 1.36, d * 0.21, { glow: lit, m: 'lacquer' });
  for (let i = 1; i < cols; i++) P.box(0.04, sh, 0.02, GOLD, -w * 0.43 + i * w * 0.86 / cols, 1.36, d * 0.25);
  if (lit) for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) symbol(P, i * 3 + j * 5 + seed, -w * 0.43 + (i + 0.5) * w * 0.86 / cols, 1.36 + (j + 0.5) * sh / 3, d * 0.27, Math.min(w / cols, sh / 3) * 1.1);
  P.box(w * 0.96, 0.42, d * 0.78, lit ? '#ffd87a' : '#3a3048', 0, h - 0.42, -d * 0.1, { glow: lit }).box(w * 1.02, 0.1, d * 0.86, GOLD, 0, h, -d * 0.1, { m: 'metal' });
  for (let i = 0; i < 3; i++) P.cyl(0.08, 0.08, 0.08, CHIPS[i], -0.3 + i * 0.3, 1.25, d * 0.42, { glow: lit }, 8);
  P.box(w * 0.5, 0.2, 0.2, '#140c14', 0, 0.45, d * 0.5);
  for (const s of [-1, 1]) P.box(0.07, h, 0.09, GOLD, s * w / 2, 0, d * 0.18, { m: 'metal' });
}

const DRAW = {
  roulette(c, P, id) {
    const top = [[-6.6, -1.2], [-6.2, -1.65], [-2.2, -1.65], [-1, -2], [0, -2.1], [1, -2], [2.2, -1.65], [6.2, -1.65], [6.6, -1.2], [6.6, 1.2], [6.2, 1.65], [2.2, 1.65], [1, 2], [0, 2.1], [-1, 2], [-2.2, 1.65], [-6.2, 1.65], [-6.6, 1.2]];
    P.slab(top, 1.35, 0.22, WOOD, { m: 'planks' }).box(11.6, 1.12, 2, '#3a180e', 0, 0, 0, { m: 'planks' });
    for (let i = 0; i < top.length; i++) { const a = top[i], b = top[(i + 1) % top.length]; P.rod([a[0], 1.38, a[1]], [b[0], 1.38, b[1]], 0.13, '#3a1c22', { m: 'felt' }, 7).rod([a[0] * 1.008, 1.18, a[1] * 1.02], [b[0] * 1.008, 1.18, b[1] * 1.02], 0.045, GOLD, { m: 'metal' }); }
    for (const q of [-1, 1]) {
      P.box(4.5, 0.02, 2.8, FELT, q * 4.15, 1.35, 0, { m: 'felt' });
      for (let i = 0; i < 36; i++) P.box(0.28, 0.008, 0.48, i % 2 ^ (i % 3) % 2 ? RED : '#1a161c', q * 4.15 - 1.75 + (i % 12) * 0.32, 1.372, -0.2 + Math.floor(i / 12) * 0.52);
      for (let i = 0; i < 3; i++) P.box(1.2, 0.008, 0.4, '#1f9a62', q * 4.15 - 1.27 + i * 1.28, 1.372, -0.85);
      for (let i = 0; i < 13; i++) pile(P, q * 4.15 - 1.7 + (i * 1.37) % 3.4, 1.38, -0.75 + (i * 0.71) % 1.9, 1 + (i % 4), CHIPS[i % 5]);
      pile(P, q * 2.25, 1.38, -0.9, 9, CHIPS[1]); pile(P, q * 2.55, 1.38, -0.9, 7, CHIPS[2]);
    }
    P.cyl(1.75, 1.45, 0.42, WOOD, 0, 1.2, 0, { m: 'lacquer' }, 32).cyl(1.56, 1.56, 0.04, '#2a1208', 0, 1.6, 0, {}, 32).torus(1.62, 0.09, GOLD, 0, 1.64, 0, { rx: Math.PI / 2, m: 'metal' }, 5, 40);
    for (let i = 0; i < 37; i++) { const a = i / 37 * TAU, b = (i + 1) / 37 * TAU; P.tris([0, 1.66, 0, Math.cos(b) * 1.38, 1.66, Math.sin(b) * 1.38, Math.cos(a) * 1.38, 1.66, Math.sin(a) * 1.38], i === 0 ? '#1f9a4a' : i % 2 ? RED : '#17121c', { m: 'lacquer' }); }
    P.cyl(0.88, 0.88, 0.1, '#b9852f', 0, 1.64, 0, { m: 'metal' }, 24).cyl(0.06, 0.3, 0.75, GOLD, 0, 1.72, 0, { m: 'metal' }, 12).ico(0.14, GOLD, 0, 2.52, 0, { m: 'metal' }, 1);
    for (let i = 0; i < 4; i++) P.rod([0, 2.2, 0], [Math.cos(i * TAU / 4) * 0.6, 2.2, Math.sin(i * TAU / 4) * 0.6], 0.05, GOLD, { m: 'metal' });
    P.ico(0.09, '#ffffff', 1.05, 1.76, 0.4, { glow: true }, 1);
    for (const q of [-1, 1]) { for (const x of [2.7, 4.1, 5.5]) for (const s of [-1, 1]) if (!(x === 2.7 && s < 0)) stool(P, q * x, s * 2.3); stool(P, q * 7.35, 0); }
    pendant(c, P, -4.2, 0, 4.6); pendant(c, P, 4.2, 0, 4.6);
    c.sbox(id, 0, 0, 13.2, 3.4, 1.6);
  },
  blackjack1: bj, blackjack2: bj, blackjack3: bj,
  poker(c, P, id) {
    const p = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU; return [Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.7) * 2.9, Math.sin(a) * 1.5]; });
    P.slab(p, 1.35, 0.2, WOOD, { m: 'planks' }).slab(p.map((q) => [q[0] * 0.85, q[1] * 0.8]), 1.37, 0.04, '#1f4a86', { m: 'felt' }).box(2.6, 1.15, 0.9, '#3a180e', 0, 0, 0, { m: 'planks' });
    for (let i = 0; i < 36; i++) { const a = p[i], b = p[(i + 1) % 36]; P.rod([a[0], 1.38, a[1]], [b[0], 1.38, b[1]], 0.14, '#2a1a22', { m: 'felt' }, 6); }
    cards(P, -0.5, 1.385, 0, 5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, X = Math.cos(a) * 3.5, Y = Math.sin(a) * 2.25; chair(P, X, Y, Math.atan2(-X, -Y), '#2d3a5c'); pile(P, Math.cos(a) * 2, 1.38, Math.sin(a) * 1, 3 + i % 4, CHIPS[i % 5]); cards(P, Math.cos(a) * 1.55 - 0.1, 1.385, Math.sin(a) * 0.75, 2, -a); }
    pendant(c, P, 0, 0, 4.4); c.sbox(id, 0, 0, 5.2, 2.6, 1.6);
  },
  wheel(c, P, id) {
    const Y = 3.7;
    for (const s of [-1, 1]) P.rod([s * 1.8, 0, -0.3], [s * 0.3, Y, -0.3], 0.16, WOOD, { m: 'planks' }, 7);
    P.cyl(3, 3, 0.3, WOOD, 0, Y - 0.15, -0.05, { rx: Math.PI / 2, m: 'lacquer' }, 40).torus(2.82, 0.12, GOLD, 0, Y, 0.14, { m: 'metal' }, 5, 54);
    for (let i = 0; i < 54; i++) {
      const a = i / 54 * TAU, b = (i + 1) / 54 * TAU, col = i === 0 ? '#ffffff' : i % 2 === 0 ? '#f2c14e' : i % 7 === 0 ? '#d3203f' : i % 3 ? '#2fa878' : '#3f8ad8';
      P.tris([0, Y, 0.16, Math.sin(a) * 2.7, Y + Math.cos(a) * 2.7, 0.16, Math.sin(b) * 2.7, Y + Math.cos(b) * 2.7, 0.16], col, { m: 'lacquer' });
      P.rod([Math.sin(a) * 2.5, Y + Math.cos(a) * 2.5, 0.16], [Math.sin(a) * 2.5, Y + Math.cos(a) * 2.5, 0.34], 0.04, CREAM);
      if (i % 2 === 0) P.ico(0.09, '#fff2a0', Math.sin(a) * 2.93, Y + Math.cos(a) * 2.93, 0.2, { glow: true, pulse: 2 });
    }
    P.ico(0.45, GOLD, 0, Y, 0.3, { m: 'metal', sz: 0.6 }, 1).tris([-0.3, Y + 3.3, 0.4, 0.3, Y + 3.3, 0.4, 0, Y + 2.6, 0.4], '#fff3df');
    P.box(3.6, 1.1, 0.8, WOOD, 0, 0, 1.5, { m: 'planks' }).box(3.4, 0.04, 0.7, FELT, 0, 1.1, 1.5, { m: 'felt' });
    for (let i = 0; i < 6; i++) { P.box(0.48, 0.008, 0.5, CHIPS[i % 5], -1.35 + i * 0.54, 1.142, 1.45); pile(P, -1.35 + i * 0.54, 1.15, 1.45, 1 + i % 3, CHIPS[(i + 2) % 5]); }
    c.sbox(id, 0, 0.6, 6, 2.4, 2);
  },
  plinko(c, P, id) {
    P.box(7.0, 8.3, 0.3, '#241a4a', 0, 0.4, -0.2, { m: 'lacquer' });
    for (const s of [-1, 1]) P.box(0.25, 8.6, 0.7, GOLD, s * 3.55, 0.3, 0, { m: 'metal' });
    P.box(7.35, 0.35, 0.7, GOLD, 0, 8.6, 0, { m: 'metal' }).box(7.3, 0.5, 0.8, WOOD, 0, 0, 0, { m: 'planks' });
    for (let r = 0; r < 12; r++) for (let k = 0; k <= r + 1; k++) P.cyl(0.07, 0.07, 0.32, '#eaf4ff', (k - (r + 1) / 2) * 0.5, 7.85 - r * 0.5 - 0.16, 0.1, { rx: Math.PI / 2, glow: true }, 6);
    for (let i = 0; i < 13; i++) { const e = Math.abs(i - 6); P.box(0.44, 0.75, 0.4, ['#3f8ad8', '#3f8ad8', '#2fa878', '#ffd23f', '#ff8a3c', '#e2574c', '#d3203f'][e], (i - 6) * 0.5, 0.75, 0.05, { glow: true }); }
    P.ico(0.2, '#ff5aa0', 0.75, 5.15, 0.3, { glow: true, pulse: 1 }, 1); for (let i = 0; i < 15; i++) P.ico(0.11, '#fff2a0', -3.5 + i * 0.5, 9.1, 0.35, { glow: true, pulse: 2 });
    c.sbox(id, 0, 0, 7.4, 0.9, 9);
  },
  giant(c, P, id) {
    const R = '#b02434';
    for (const s of [-1, 1]) { P.box(2.0, 8, 2.4, R, s * 2.8, 0, -0.2, { m: 'lacquer' }); for (let i = 0; i < 3; i++) P.cyl(0.52, 0.52, 0.14, ['#ffd23f', '#d3203f', '#4d9de0'][i], s * 2.8, 1 + i * 1.05, 1.0, { rx: Math.PI / 2, m: 'metal' }, 16); P.box(0.18, 8, 0.2, GOLD, s * 1.85, 0, 1.0, { m: 'metal' }).box(0.18, 8, 0.2, GOLD, s * 3.76, 0, 1.0, { m: 'metal' }); }
    P.box(3.6, 3.9, 2.3, R, 0, 4.1, -0.2, { m: 'lacquer' }).box(7.8, 0.4, 2.7, GOLD, 0, 3.95, -0.1, { m: 'metal' }).box(7.8, 0.4, 2.7, GOLD, 0, 7.95, -0.1, { m: 'metal' });
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI, b = (i + 1) / 24 * Math.PI, pt = (q) => [Math.cos(q) * 3.85, 8.3 + Math.sin(q) * 1.5, 0.9]; P.tris([0, 8.3, 0.9, ...pt(a), ...pt(b)], R, { m: 'lacquer' }).rod(pt(a), pt(b), 0.14, GOLD, { m: 'metal' }); P.ico(0.14, '#fff2a0', Math.cos(a) * 3.5, 8.32 + Math.sin(a) * 1.3, 1.05, { glow: true, pulse: 2 }); }
    symbol(P, 3, 0, 8.95, 0.96, 1.5);
    P.box(5.4, 3.3, 0.16, '#1c1018', 0, 4.5, 0.95);
    for (let i = 0; i < 3; i++) { P.box(1.62, 3.0, 0.08, '#fff4dc', -1.72 + i * 1.72, 4.65, 1.04, { glow: true }); for (let j = 0; j < 3; j++) symbol(P, [0, 3, 2, 1, 2, 4, 5, 6, 3][i * 3 + j], -1.72 + i * 1.72, 5.15 + j * 1, 1.12, 1.15); }
    P.box(3.4, 1.0, 0.5, GOLD, 0, 0.7, 0.9, { m: 'metal' }).box(2.8, 0.7, 0.55, '#2a1510', 0, 0.85, 0.92);
    for (let i = 0; i < 16; i++) P.cyl(0.18, 0.18, 0.05, '#ffc93c', -1.1 + (i * 0.37) % 2.2, 1.55 + (i % 3) * 0.03, 1.02 + (i % 4) * 0.05, { rx: (i % 3) * 0.3, m: 'metal' }, 9);
    P.box(3.2, 2.4, 0.1, '#8c1f38', 0, 0, 1.0, { m: 'carpet' });
    P.rod([3.9, 3.0, 0.3], [4.7, 3.4, 0.5], 0.2, '#c9c9d4', { m: 'metal' }, 8).rod([4.7, 3.4, 0.5], [4.9, 6.0, 0.8], 0.13, '#e8e8f0', { m: 'metal' }, 8).ico(0.48, '#e8303c', 4.92, 6.3, 0.84, { m: 'lacquer' }, 1);
    c.sbox(id, 0, -0.2, 7.8, 2.6, 8);
    const p = P.world(0, 6, 3); c.lamp(p.x, p.y, p.z, '#ffc0a0', 0.8, 9);
  },
  longdog(c, P, id) {
    // the spot faces +x of the hall; along the wall is x here
    P.box(13.6, 3, 0.2, '#c98c4e', 0, 1.1, -0.42, { m: 'planks' });
    for (let i = 0; i < 12; i++) for (let r = 0; r < 3; r++) { const x = -5.7 + i * 1.06; P.box(0.94, 0.82, 0.08, i < 3 ? '#fff3df' : '#e2b06a', x, 1.18 + r * 0.9, -0.28); if (i < 3) P.ball(0.24, ['#d3203f', '#ffd23f', '#8a5a34'][(i + r) % 3], x, 1.6 + r * 0.9, -0.2, { sz: 0.4 }, 8, 6); }
    P.box(3.4, 0.9, 0.9, WOOD, -4.7, 0, -0.05, { m: 'planks' });
    const B = '#9a5424';
    P.cyl(0.62, 0.62, 11.4, B, 0.4, 5 - 5.7, 0.15, { rz: Math.PI / 2, m: 'fur' }, 12);
    P.ball(0.66, B, -5.3, 5, 0.15, { m: 'fur' }, 10, 8).ball(0.66, B, 6.1, 5, 0.15, { m: 'fur' }, 10, 8).ball(0.74, B, -6.1, 5.7, 0.25, { sx: 1.1, m: 'fur' }, 12, 8).ball(0.4, '#b8702f', -6.95, 5.5, 0.3, { sx: 1.4, sy: 0.7, sz: 0.8 }, 8, 6).ico(0.15, '#17151c', -7.45, 5.6, 0.34, {}, 1);
    for (const s of [-1, 1]) { P.ball(0.4, '#5e2f14', -5.8, 5.5, 0.25 + s * 0.58, { sx: 0.6, sy: 1.5, sz: 0.3 }, 8, 6).ball(0.09, '#140c10', -6.5, 5.96, 0.25 + s * 0.34, {}, 6, 5); }
    for (const x of [-4.8, 5.8]) for (const s of [-0.3, 0.3]) P.cyl(0.16, 0.2, 0.9, B, x, 4.0, 0.15 + s, { m: 'fur' }, 7).ball(0.22, '#f4e6c4', x - 0.06, 4.0, 0.15 + s, { sy: 0.6 }, 6, 5);
    P.tube([[6.5, 5.2, 0.15], [7.0, 5.6, 0.15], [7.1, 6.3, 0.15]], 0.12, B);
    c.sbox(id, 0, -0.2, 13.6, 1, 6);
    for (const x of [-4, 3]) { const p = P.world(x, 6.6, 1.2); c.lamp(p.x, p.y, p.z, '#ffd090', 0.6, 7); }
  },
  cougars(c, P, id) {
    P.box(2.3, 3.5, 1.3, '#7d7468', 0, 0, 0, { m: 'paint' }).box(2, 1.35, 0.06, '#e8e0cc', 0, 1.5, 0.66, { glow: true, k: 0.55 });
    for (let k = 0; k < 5; k++) for (let r = 0; r < 3; r++) P.ball(0.12, ['#c9a071', '#6d6458', '#a98f63'][(k + r) % 3], -0.76 + k * 0.38, 1.72 + r * 0.45, 0.7, { sz: 0.3 }, 7, 5);
    P.box(2, 0.45, 0.1, '#c9a071', 0, 3, 0.66).box(2.4, 0.3, 0.7, '#5a5248', 0, 1.05, 0.7).box(1.2, 0.2, 0.2, '#201c18', 0, 0.5, 0.66);
    for (let i = 0; i < 3; i++) P.cyl(0.11, 0.11, 0.08, '#8a8078', -0.5 + i * 0.5, 1.36, 0.85, {}, 8);
    stool(P, 0, 1.8, '#5a5248'); c.sbox(id, 0, 0, 2.4, 1.4, 3.5);
  },
  slot1: off, slot2: off, slot3: off, slot4: off,
  losers: losersWall,
  book(c, P, id) {
    P.cyl(1.2, 1.6, 0.9, WOOD, 0, 0, -0.2, { m: 'planks' }, 8);
    for (const s of [-1, 1]) { P.box(3, 0.3, 3.2, '#5a2f6a', s * 1.5, 1.0, 0, { rz: s * 0.1, m: 'lacquer' }); P.box(2.8, 0.14, 3, '#fff3df', s * 1.45, 1.32, 0, { rz: s * 0.1 }); }
    P.box(4.8, 3.1, 0.12, '#f0d594', 0, 1.5, -0.8, { glow: true, k: 0.85 });
    for (let k = 0; k < 5; k++) for (let r = 0; r < 3; r++) { P.box(0.8, 0.86, 0.06, '#fff8e8', -1.84 + k * 0.92, 1.66 + r * 0.96, -0.71, { glow: true }); symbol(P, k * 2 + r, -1.84 + k * 0.92, 2.1 + r * 0.96, -0.66, 0.85); }
    for (const [x, z, h, col] of [[-2.5, -1.4, 3.9, '#c7b0d8'], [2.5, -1.4, 3.4, '#c7b0d8'], [-1.3, -1.7, 4.9, '#8fb3a8'], [1.2, -1.7, 5.3, '#e9c98f']]) { P.box(0.9, h, 0.1, col, x, 1.0, z); P.tris([x - 0.7, 1 + h, z + 0.06, x + 0.7, 1 + h, z + 0.06, x, 2.2 + h, z + 0.06], '#d3203f'); P.box(0.3, 0.4, 0.02, '#ffd870', x, h * 0.75 + 1, z + 0.07, { glow: true }); }
    c.sbox(id, 0, -0.2, 6, 3.2, 3);
    const p = P.world(0, 5, 1.6); c.lamp(p.x, p.y, p.z, '#d0a0ff', 0.6, 7);
  },
  bar1(c, P, id) {
    // the round bar: a counter of dark wood round quilted leather, a tower of bottles, glasses that hang overhead, taps
    const ring = (r, n = 40) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r]), LQ = { m: 'lacquer' }, ME = { m: 'metal' }, FL = { rx: Math.PI / 2, m: 'metal' };
    P.slab(ring(2.16), 1.42, 0.09, '#2a1518', { m: 'lacquer' }, [ring(1.42)]).torus(2.16, 0.05, GOLD, 0, 1.38, 0, FL, 6, 44).torus(1.42, 0.03, GOLD, 0, 1.38, 0, FL, 4, 36).cyl(1.92, 1.84, 1.3, '#5a1626', 0, 0.02, 0, { open: true, m: 'felt' }, 36).cyl(1.98, 1.98, 0.16, GOLD, 0, 0, 0, { open: true, m: 'metal' }, 36).torus(2.24, 0.04, GOLD, 0, 0.3, 0, FL, 5, 44);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = a + TAU / 48; P.rod([Math.cos(a) * 1.87, 0.16, Math.sin(a) * 1.87], [Math.cos(a) * 1.95, 1.3, Math.sin(a) * 1.95], 0.035, '#7a4a20', LQ, 5); for (let k = 0; k < 3; k++) P.ico(0.035, GOLD, Math.cos(b) * (1.89 + k * 0.02), 0.38 + k * 0.33, Math.sin(b) * (1.89 + k * 0.02), ME); }
    P.cyl(0.52, 0.6, 1.5, '#4a2012', 0, 0, 0, LQ, 16).cyl(0.36, 0.36, 2.35, '#3a4464', 0, 1.5, 0, LQ, 12);
    for (let r = 0; r < 3; r++) { const y = 1.52 + r * 0.72, R = 0.74 - r * 0.06; P.cyl(R + 0.08, R + 0.08, 0.05, GOLD, 0, y, 0, ME, 24).cyl(R + 0.05, R + 0.05, 0.02, '#ffd898', 0, y - 0.03, 0, { glow: true }, 24);
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + r * 0.2, x = Math.cos(a) * R * 0.88, z = Math.sin(a) * R * 0.88, k = (i * 5 + r * 3) % 7, h = 0.27 + (k % 3) * 0.05, col = ['#2f8f4f', '#c8662e', '#f0b030', '#3f9fd0', '#b83a5a', '#e8dcc0', '#7a3a8a'][k]; P.loose('hop', 0.45, i, 1.6, r, () => { P.cyl(0.07, 0.08, h, col, x, y + 0.05, z, LQ, 8).cyl(0.025, 0.05, 0.12, col, x, y + 0.05 + h, z, LQ, 6).cyl(0.03, 0.03, 0.035, '#e2b45a', x, y + 0.17 + h, z, {}, 5); if (k % 2) P.box(0.1, 0.1, 0.02, '#f8efdc', Math.cos(a) * (R * 0.88 + 0.07), y + 0.13, Math.sin(a) * (R * 0.88 + 0.07), { ry: -a + Math.PI / 2 }); }); } }
    // the canopy: cloth with a scalloped edge, bulbs, a brass rail with glasses upside down
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, q = (t, R, y) => [Math.cos(t) * R, y, Math.sin(t) * R], col = i % 2 ? CREAM : '#b8242e'; P.quad(q(a, 0.3, 4.6), q(b, 0.3, 4.6), q(b, 1.5, 4.1), q(a, 1.5, 4.1), col, { m: 'felt' }).quad(q(a, 1.5, 4.1), q(b, 1.5, 4.1), q(b, 2.4, 3.86), q(a, 2.4, 3.86), col, { m: 'felt' }).tris([...q(a, 2.4, 3.86), ...q(b, 2.4, 3.86), ...q((a + b) / 2, 2.42, 3.6)], col, { m: 'felt' }).ico(0.075, '#fff2b0', ...q(a, 2.42, 3.8), { glow: true, pulse: 2 }, 1); }
    P.ico(0.16, GOLD, 0, 4.7, 0, ME, 1).torus(1.5, 0.035, GOLD, 0, 3.3, 0, FL, 5, 36); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; P.rod([Math.cos(a) * 1.5, 3.3, Math.sin(a) * 1.5], [Math.cos(a) * 1.5, 4.1, Math.sin(a) * 1.5], 0.02, GOLD); } for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5; P.cyl(0.05, 0.05, 0.02, '#d8ecf4', x, 3.26, z, LQ, 7).cyl(0.01, 0.01, 0.12, '#d8ecf4', x, 3.14, z, {}, 4).cyl(0.03, 0.075, 0.14, '#d8ecf4', x, 3.0, z, { m: 'lacquer', open: true }, 8); }
    for (const a of [0.8, 3.9]) { P.at(Math.cos(a) * 1.72, 1.42, Math.sin(a) * 1.72, -a + Math.PI / 2).box(0.5, 0.42, 0.08, GOLD, 0, 0.1, 0, ME); for (const s of [-1, 0, 1]) P.rod([s * 0.16, 0.52, 0], [s * 0.16, 0.78, -0.03], 0.024, ['#1a1418', '#c8242e', '#2f6a4a'][s + 1], LQ, 6).rod([s * 0.16, 0.3, -0.05], [s * 0.16, 0.22, -0.14], 0.018, GOLD, ME); P.end(); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, b = a + 0.18; barStool(P, Math.cos(a) * 2.75, Math.sin(a) * 2.75); if (i % 3) P.cyl(0.07, 0.055, 0.18, ['#e8a030', '#c8304a', '#d8ecf4'][i % 3], Math.cos(b) * 1.84, 1.43, Math.sin(b) * 1.84, LQ, 8); else P.cyl(0.1, 0.07, 0.07, '#c98c4e', Math.cos(b) * 1.84, 1.43, Math.sin(b) * 1.84, {}, 9); P.cyl(0.13, 0.13, 0.012, '#f4ead4', Math.cos(b) * 1.84, 1.424, Math.sin(b) * 1.84, {}, 10); }
    c.scircle(id, 0, 0, 2.2, 3); const p = P.world(0, 3.2, 0), q = P.world(0, 2.6, 0), f = P.world(0, 0, 0); c.lamp(p.x, p.y, p.z + 1.6, '#ffc478', 0.7, 7); c.lamp(p.x, p.y, p.z - 1.6, '#ffc478', 0.5, 6); c.halo(q.x, q.y, q.z, '#ffa850', 3.4, 0.26); c.pool(f.x, f.y + 0.08, f.z, '#ffb868', 4.2, 0.45);
  },
  bar2(c, P, id) {
    // a mirror on the wall with lit shelves before it, room for whoever pours, then the counter
    P.box(4.7, 2.5, 0.06, '#e2b45a', 0, 1.35, -0.12, { m: 'metal' }).box(4.45, 2.25, 0.06, '#2c3450', 0, 1.47, -0.09, { m: 'lacquer' }).box(4.8, 0.36, 0.34, '#7a1c30', 0, 3.85, 0, { m: 'lacquer' }).box(4.9, 0.08, 0.42, GOLD, 0, 4.2, 0, { m: 'metal' }).box(4.9, 0.05, 0.4, GOLD, 0, 3.82, 0, { m: 'metal' });
    for (let r = 0; r < 3; r++) { const y = 1.62 + r * 0.68; P.box(4.4, 0.05, 0.3, GOLD, 0, y, 0.06, { m: 'metal' }).box(4.3, 0.02, 0.05, '#ffdca0', 0, y - 0.03, 0.17, { glow: true }); for (let i = 0; i < 15; i++) { const k = (i * 7 + r * 5) % 11, col = ['#2f8f4f', '#c8662e', '#f0b030', '#3f9fd0', '#b83a5a', '#e8dcc0'][(i * 5 + r * 3) % 6], h = 0.26 + (k % 4) * 0.045, x = -2.05 + i * 0.293; P.loose('hop', 0.45, i, 1.6, 0, () => P.cyl(0.07, 0.08, h, col, x, y + 0.05, 0.05, { m: 'lacquer' }, 8).cyl(0.026, 0.05, 0.12, col, x, y + 0.05 + h, 0.05, { m: 'lacquer' }, 6).cyl(0.03, 0.03, 0.035, '#e2b45a', x, y + 0.17 + h, 0.05, {}, 6)); if (k % 3) P.box(0.1, 0.1, 0.02, '#f8efdc', x, y + 0.12, 0.125); } }
    P.box(4.6, 1.28, 0.55, '#5a2c1c', 0, 0, 1.12, { m: 'planks' }).box(4.8, 0.09, 0.78, '#2a1a20', 0, 1.28, 1.12, { m: 'lacquer' }).box(4.82, 0.04, 0.8, GOLD, 0, 1.26, 1.12, { m: 'metal' }).rod([-2.2, 0.26, 1.52], [2.2, 0.26, 1.52], 0.035, GOLD, { m: 'metal' }, 6);
    for (let i = 0; i < 4; i++) P.box(0.9, 0.8, 0.03, '#7a4028', -1.65 + i * 1.1, 0.26, 1.405, { m: 'planks' }).box(0.7, 0.6, 0.02, '#4a2216', -1.65 + i * 1.1, 0.36, 1.42, { m: 'planks' });
    for (const [x, col] of [[-1.7, '#f0a030'], [-0.4, '#e8f4ff'], [1.2, '#d84a5a'], [1.45, '#e8f4ff']]) P.cyl(0.075, 0.055, 0.2, col, x, 1.37, 1.2, { m: 'lacquer' }, 8); P.cyl(0.16, 0.12, 0.1, '#c98c4e', 0.5, 1.37, 1.1, { m: 'planks' }, 9);
    for (let i = -1; i <= 1; i++) stool(P, i * 1.5, 1.95, '#7a1c30');
    c.sbox(id, 0, 0.6, 4.8, 1.7, 3.6); { const p = P.world(0, 3.2, 1.6), h = P.world(0, 2.7, 0.3); c.lamp(p.x, p.y, p.z, '#ffc478', 0.8, 6); c.halo(h.x, h.y, h.z, '#ffa850', 3.2, 0.22); }
  },
  cashier(c, P, id) {
    P.box(5, 1.3, 0.5, WOOD, 0, 0, 0, { m: 'planks' }).box(5.2, 0.12, 0.8, '#c8935a', 0, 1.3, 0.05, { m: 'lacquer' }); for (let i = 0; i < 4; i++) P.box(1.0, 0.8, 0.03, '#6a3420', -1.8 + i * 1.2, 0.26, 0.26, { m: 'planks' });
    for (let i = 0; i < 21; i++) P.cyl(0.035, 0.035, 2, GOLD, -2.4 + i * 0.24, 1.42, 0.1, { m: 'metal' }, 6);
    P.box(5.3, 0.6, 0.4, '#4a0e22', 0, 3.42, 0.1).box(5.4, 0.12, 0.6, GOLD, 0, 4.02, 0.1, { m: 'metal' });
    for (const x of [-2.55, 2.55]) P.box(0.3, 4, 1.3, '#4a0e22', x, 0, -0.35);
    c.sign('KASA', P, 0, 3.72, 0.32, 0, 2.2, 0.5, { fg: '#ffe684', bg: '#4a0e22', glow: true });
    for (let i = 0; i < 12; i++) pile(P, -1.8 + i * 0.33, 1.43, -0.18, 2 + (i * 5) % 6, CHIPS[i % 5]);
    c.sbox(id, 0, -0.35, 5.3, 1.4, 4); const p = P.world(0, 2.8, 0.8); c.lamp(p.x, p.y, p.z, '#ffd498', 0.6, 6);
  },
  pawn(c, P, id) {
    P.box(3.8, 3.5, 0.1, '#3a2a20', 0, 0, -0.28, { m: 'planks' }).box(3.6, 1.08, 0.5, WOOD, 0, 0, 1.0, { m: 'planks' }).box(3.7, 0.09, 0.66, '#c8935a', 0, 1.08, 1.0, { m: 'lacquer' }).box(3.3, 0.5, 0.03, '#2a1a18', 0, 0.4, 1.255).box(3.2, 0.42, 0.02, '#ffcf80', 0, 0.44, 1.262, { glow: true, k: 0.55 }); for (let i = 0; i < 9; i++) P.cyl(0.07, 0.07, 0.03, i % 3 ? GOLD : '#d8dce8', -1.4 + i * 0.35, 0.62 + (i % 2) * 0.05, 1.285, { rx: Math.PI / 2, m: 'metal' }, 10);
    for (let k = 0; k < 2; k++) P.box(3.4, 0.08, 0.4, '#8a5a34', 0, 1.5 + k * 0.9, -0.1);
    { const LA = (pts, col, x, y, m = 'metal') => P.add(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), 14), col, { x, y, z: -0.08, m }), cup = [[0, 0], [0.13, 0], [0.12, 0.04], [0.03, 0.1], [0.03, 0.18], [0.16, 0.3], [0.19, 0.5], [0.17, 0.5]], vase = [[0, 0], [0.09, 0], [0.17, 0.16], [0.16, 0.28], [0.07, 0.42], [0.1, 0.52]];
      P.cyl(0.25, 0.25, 0.12, '#6a3018', -1.4, 1.78, -0.1, { rx: Math.PI / 2, m: 'lacquer' }, 20).cyl(0.2, 0.2, 0.02, '#f8eed4', -1.4, 1.84, -0.02, { rx: Math.PI / 2 }, 20).rod([-1.4, 1.85, 0], [-1.4, 2.0, 0], 0.014, DARK).rod([-1.4, 1.85, 0], [-1.3, 1.82, 0], 0.014, DARK); LA(cup, GOLD, -0.85, 1.58); LA(vase, '#2f6a8a', 0.45, 1.58, 'lacquer'); LA(cup, '#d8dce8', 0.95, 1.58); LA(vase, '#8a2a3a', 1.4, 2.48, 'lacquer'); LA(cup, GOLD, -1.45, 2.48);
      P.box(0.56, 0.36, 0.22, '#1a1a22', -0.2, 1.58, -0.1, { m: 'lacquer' }).cyl(0.13, 0.13, 0.12, '#3a3a46', -0.2, 1.7, 0.05, { rx: Math.PI / 2, m: 'metal' }, 14).cyl(0.09, 0.09, 0.02, '#6ab0e0', -0.2, 1.75, 0.12, { rx: Math.PI / 2, glow: true, k: 0.5 }, 12).box(0.16, 0.08, 0.1, '#c8ccd8', -0.36, 1.94, -0.05, { m: 'metal' });
      for (let i = 0; i < 7; i++) P.box(0.05, 0.42, 0.26, i % 2 ? '#1a141a' : '#c8242e', -0.95 + i * 0.055, 2.48, -0.1, { m: 'lacquer' }); P.box(0.14, 0.46, 0.3, '#f0e8d8', -1.06, 2.47, -0.1, { m: 'lacquer' }).box(0.14, 0.46, 0.3, '#c8242e', -0.5, 2.47, -0.1, { m: 'lacquer' });
      P.ball(0.21, '#b8702f', 0.25, 2.68, -0.08, { sz: 0.35, m: 'lacquer' }, 12, 8).ball(0.16, '#b8702f', 0.25, 2.92, -0.08, { sz: 0.35, m: 'lacquer' }, 12, 8).box(0.05, 0.62, 0.04, '#3a1c10', 0.25, 2.95, -0.04).box(0.09, 0.14, 0.04, '#1a0e0a', 0.25, 3.55, -0.04).cyl(0.055, 0.055, 0.02, '#1a0e0a', 0.25, 2.78, 0, { rx: Math.PI / 2 }, 10); P.box(0.5, 0.4, 0.05, GOLD, 0.8, 2.48, -0.12, { m: 'metal', rx: -0.1 }).box(0.4, 0.3, 0.02, '#4a7a9a', 0.8, 2.53, -0.08, { rx: -0.1 }); }
    for (const [x, y] of [[-0.35, 4], [0.35, 4], [0, 3.55]]) P.ico(0.28, GOLD, x, y, 0.2, { m: 'metal' }, 1);
    c.sign('ZALAGAONICA', P, 0, 4.6, -0.2, 0, 3.6, 0.5, { fg: '#ffe684', bg: '#24140c' });
    c.sbox(id, 0, 0.5, 3.8, 1.7, 3.4); const p = P.world(0, 3, 1.6); c.lamp(p.x, p.y, p.z, '#ffd498', 0.55, 6);
  },
  flats(c, P, id) {
    const W = 6, H = 14.2, D = 3.3;
    P.box(W, H, D, '#a9a49c', 0, 0, 0, { m: 'plaster', fine: 1.1 }).box(W + 0.2, 0.9, D + 0.2, '#6a6470', 0, 0, 0, { m: 'blocks', fine: 1.1 }).box(W + 0.35, 0.3, D + 0.35, '#7a7078', 0, H, 0);
    const lit = [1, 3, 6, 7, 10, 14, 16, 17, 21, 24, 25, 28, 32, 33, 37, 41, 44, 45, 49, 52, 54];
    P.at(0, 0, D / 2);
    for (let r = 0; r < 11; r++) for (let k = 0; k < 5; k++) {
      const i = r * 5 + k, x = -2.28 + k * 1.14, y = 1.1 + r * 1.19;
      window_(c, P, x, y, 0.74, 0.76, { lit: lit.includes(i) ? ['#ffd184', '#ffd184', '#ffa8b8', '#a8d8ff'][i % 4] : null, shut: null, seed: i });
      if ((i * 7) % 5 === 0 && r > 0) { P.box(1.06, 0.3, 0.36, ['#3f8f6a', '#e0b040', '#c0673f', '#4d8ac0'][i % 4], x, y - 0.34, 0.26, { m: 'plaster' }); P.rod([x - 0.53, y + 0.14, 0.43], [x + 0.53, y + 0.14, 0.43], 0.03, DARK); }
    }
    for (const x of [-2.85, 2.85]) P.rod([x, 0.3, 0.1], [x, H, 0.1], 0.07, '#7a8a90', { m: 'metal' });
    wash(P, [-2.6, 6.0, 0.55], [0.1, 6.1, 0.55], 7); wash(P, [-0.2, 10.75, 0.55], [2.6, 10.6, 0.55], 9);
    P.box(1.4, 1.9, 0.12, '#4a3a50', 0, 0, 0.06, { m: 'planks' }).box(2.2, 0.14, 0.8, '#c5303a', 0, 2.0, 0.4, { rx: 0.2 });
    P.end();
    for (const x of [-1.8, -0.4, 1.9]) { P.rod([x, H + 0.3, 0], [x + 0.1, H + 1.9, 0], 0.035, DARK); for (let k = 0; k < 3; k++) P.rod([x - 0.35 + k * 0.08, H + 1.8 - k * 0.25, 0], [x + 0.55 - k * 0.08, H + 1.8 - k * 0.25, 0], 0.022, DARK); }
    P.cyl(0.42, 0.42, 0.1, '#d8d8d8', 1.2, H + 0.9, 0.5, { rx: 1.1 }, 14); P.cyl(0.6, 0.6, 1.1, '#8a5a3a', -2, H + 0.3, -0.5, { m: 'planks' }, 10);
    cat(P, 2.4, H + 0.3, 1.3, 0.2, '#30303a');
    c.sbox(id, 0, 0, W + 0.2, D + 0.2, H);
  },
  bighouse(c, P, id) {
    const PK = '#d9886e', ST = CREAM;
    P.box(10, 11.4, 4, PK, 0, 0, -0.4, { m: 'plaster', fine: 1.1 }).box(10.35, 0.35, 4.45, ST, 0, 3.1, -0.4).box(10.6, 0.5, 4.8, ST, 0, 11.4, -0.4).box(10.2, 0.9, 4.2, '#8a7078', 0, 0, -0.4, { m: 'blocks', fine: 1.1 });
    for (const s of [-1, 1]) P.quad([s * 5, 11.9, 1.6], [s * 4.3, 13.5, 1.0], [s * 4.3, 13.5, -1.8], [s * 5, 11.9, -2.4], '#5c4470', { m: 'roof' });
    P.quad([-5, 11.9, 1.6], [5, 11.9, 1.6], [4.3, 13.5, 1.0], [-4.3, 13.5, 1.0], '#684c7c', { m: 'roof' }).quad([-5, 11.9, -2.4], [5, 11.9, -2.4], [4.3, 13.5, -1.8], [-4.3, 13.5, -1.8], '#5c4470', { m: 'roof' }).box(8.6, 0.16, 2.8, '#4a3660', 0, 13.45, -0.4);
    for (const x of [-3, 0, 3]) { P.box(1.2, 1.2, 0.9, PK, x, 12.0, 1.1, { m: 'plaster' }).box(0.7, 0.8, 0.06, '#ffd98a', x, 12.2, 1.58, { glow: true }).cyl(0.04, 0.95, 0.6, '#5c4470', x, 13.2, 1.1, { ry: Math.PI / 4, m: 'roof' }, 4); }
    for (const x of [-4.2, 1.8]) { P.box(0.6, 1.6, 0.6, '#a8584a', x, 13.2, -1.2, { m: 'brick' }); c.puff({ at: [P.world(x, 15.4, -1.2).x, P.world(x, 15.4, -1.2).y, P.world(x, 15.4, -1.2).z], size: 0.9, color: '#8a7090', a: 0.4, kind: 3 }); }
    for (const x of [-4.75, 4.75]) for (let y = 0; y < 9; y++) P.box(0.42, 0.7, 0.1, ST, x, 3.6 + y * 0.86, 1.62);
    const fc = ['#b3202c', '#2b8a4b', '#33333b', '#c2388f'], skin = ['#f0c8a4', '#d9a07a', '#a86f4c', '#7b4a30'];
    for (let r = 0; r < 7; r++) for (let k = 0; k < 7; k++) {
      const x = -3.78 + k * 1.26, y = 3.6 + r * 1.1, f = (k * 3 + r * r + (k > 1 && k < 5 && r > 2 ? 0 : k)) % 4;
      P.box(1.04, 0.98, 0.08, ST, x, y - 0.05, 1.62).box(0.86, 0.82, 0.04, (k * 5 + r * 3) % 4 ? '#ffcf80' : '#4a5a90', x, y + 0.03, 1.68, { glow: true, k: 0.8 });
      P.cyl(0.17, 0.3, 0.28, fc[f], x, y + 0.03, 1.73, { sz: 0.4 }, 8).ball(0.2, skin[(k + r) % 4], x, y + 0.45, 1.75, { sz: 0.5 }, 8, 6).ball(0.215, f === 0 ? '#d92f3c' : fc[f], x, y + 0.55, 1.72, { sy: 0.7, sz: 0.5 }, 8, 5);
      P.box(1.12, 0.09, 0.32, ST, x, y - 0.1, 1.74);
      if ((k + r * 2) % 4 === 0) for (let i = 0; i < 4; i++) P.ico(0.11, i % 2 ? '#e2574c' : '#3f9f4a', x - 0.34 + i * 0.22, y + 0.02, 1.9);
    }
    P.box(2.7, 2.5, 0.2, ST, 0, 0, 1.6).cyl(1.35, 1.35, 0.2, ST, 0, 2.35, 1.6, { rx: Math.PI / 2 }, 20).cyl(1, 1, 0.06, '#ffcf7a', 0, 2.37, 1.72, { rx: Math.PI / 2, glow: true }, 20).box(2, 2.4, 0.06, '#ffcf7a', 0, 0, 1.72, { glow: true });
    for (const s of [-1, 1]) { P.box(1, 2.5, 0.1, '#6b3a1c', s * 1.45, 0, 2.1, { ry: s * 1.1, m: 'planks' }); window_(c, P.at(0, 0, 1.6), s * 3.3, 1.2, 1.4, 1.4, { lit: '#ffd184', shut: '#2f6a50', seed: s + 2 }); P.end(); }
    P.box(3.2, 0.2, 1, '#b8a090', 0, 0, 2.2, { m: 'blocks' });
    c.sbox(id, 0, -0.4, 10.4, 4.4, 13); const p = P.world(0, 2.5, 3); c.lamp(p.x, p.y, p.z, '#ffc478', 0.9, 9);
  },
  lift(c, P, id) {
    const A = 2.2, Y = '#ffc43a';
    for (const x of [-A, A]) for (const z of [-A, A]) P.box(0.18, 14, 0.18, Y, x, 0, z, { m: 'metal' });
    for (let i = 1; i < 7; i++) for (const q of [-1, 1]) { P.box(2 * A, 0.1, 0.1, Y, 0, i * 2.3, q * A, { m: 'metal' }).box(0.1, 0.1, 2 * A, Y, q * A, i * 2.3, 0, { m: 'metal' }); P.rod([-A, (i - 1) * 2.3, q * A], [A, i * 2.3, q * A], 0.035, '#c8901a'); }
    for (const x of [-A / 3, A / 3]) P.box(0.05, 14, 0.05, '#9ad8f0', x, 0, A - 0.02, { glow: true, k: 0.5 });
    P.box(2 * A + 0.3, 0.45, 2 * A + 0.3, '#8c1f38', 0, 14, 0).cyl(0.5, 0.5, 0.2, '#c9c9d4', 0, 14.45, 0, { rz: Math.PI / 2, m: 'metal' }, 14).ico(0.25, '#ff5a3a', 1.6, 14.8, 1.6, { glow: true, pulse: 2 }, 1);
    const y = 6.95; P.box(2.05, 0.14, 4.1, '#e0303c', -1.05, y, 0, { m: 'metal' }).box(2.05, 0.14, 4.1, '#2f6fe0', 1.5, y - 0.9, 0, { rz: -1.1, m: 'metal' });
    P.rod([0, y, 0], [0, 14, 0], 0.05, '#555560'); for (const s of [-1, 1]) P.rod([-1.05 + s, y, 2], [-1.05 + s, y + 2.4, 2], 0.05, Y); P.box(2.1, 0.08, 0.08, Y, -1.05, y + 2.4, 2);
    P.box(4.1, 0.1, 4.1, '#5a4a54', 0, 0, 0, { m: 'blocks' }); for (const s of [-1, 1]) { P.box(3.9, 1.0, 0.16, '#7a2436', 0, 0.1, s * 1.9, { m: 'felt' }).box(0.16, 1.0, 3.9, '#7a2436', s * 1.9, 0.1, 0, { m: 'felt' }).box(4.0, 0.09, 0.26, GOLD, 0, 1.08, s * 1.9, { m: 'metal' }).box(0.26, 0.09, 4.0, GOLD, s * 1.9, 1.08, 0, { m: 'metal' }); } for (let i = 0; i < 26; i++) P.ico(0.42 + (i % 3) * 0.08, ['#fff3d6', '#ffe0a0', '#f4c0d0'][i % 3], -1.4 + (i % 5) * 0.7 + Math.sin(i * 3) * 0.2, 1.1 + Math.sin(i * 7) * 0.18, -1.4 + Math.floor(i / 5) * 0.55, { ry: i });
    for (const x of [-A, A]) c.scircle(id, x, -A, 0.3, 14); for (const x of [-A, A]) c.scircle(id, x, A, 0.3, 14); c.sbox(id, 0, 0, 4.2, 4.2, 1.2);
    const p = P.world(0, 9, 3); c.lamp(p.x, p.y, p.z, '#8ad8ff', 0.6, 8);
  },
  reddoor(c, P, id) {
    // the spot is the wheel table in front of the house
    P.box(5.2, 0.2, 2.4, '#6b2a1c', 0, 1.1, 0, { m: 'planks' }).box(4.8, 0.04, 2.1, FELT, 0, 1.3, 0, { m: 'felt' }).box(4.2, 1.1, 1.6, '#4a1c14', 0, 0, 0, { m: 'planks' });
    P.cyl(1.15, 0.9, 0.35, '#5e2a14', -1.3, 1.3, 0, { m: 'lacquer' }, 24).cyl(0.95, 0.95, 0.07, '#e0303c', -1.3, 1.62, 0, { m: 'lacquer' }, 24).cyl(0.3, 0.3, 0.3, GOLD, -1.3, 1.62, 0, { m: 'metal' }, 12);
    for (let i = 0; i < 36; i++) P.box(0.28, 0.01, 0.4, i % 2 ? RED : '#1a1a1e', 0.4 + (i % 12) * 0.17, 1.345, -0.5 + Math.floor(i / 12) * 0.5, { sx: 0.55 });
    for (let i = 0; i < 7; i++) pile(P, -0.3 + i * 0.4, 1.35, 0.75, 1 + i % 4, CHIPS[i % 5]);
    c.sbox(id, 0, 0, 5.2, 2.4, 1.6);
    // the house behind: ordinary, but for its door
    P.at(0.3, 0, -3.9);
    P.box(3.1, 6, 3.2, '#4f8f84', 0, 0, 0, { m: 'plaster', fine: 1.1 }).box(3.4, 0.3, 3.5, CREAM, 0, 6, 0);
    P.quad([-1.8, 6.3, 1.9], [1.8, 6.3, 1.9], [0.6, 7.7, 0], [-0.6, 7.7, 0], '#8a3a3a', { m: 'roof' }).quad([-1.8, 6.3, -1.9], [1.8, 6.3, -1.9], [0.6, 7.7, 0], [-0.6, 7.7, 0], '#7a3030', { m: 'roof' });
    for (const s of [-1, 1]) P.tris([s * 1.8, 6.3, 1.9, s * 1.8, 6.3, -1.9, s * 0.6, 7.7, 0], '#6a2a30', { m: 'roof' });
    P.at(0, 0, 1.6);
    P.box(2.0, 3.55, 0.12, '#ffcf5a', 0, 0.1, 0.02, { glow: true });
    ['#ff4fa0', '#3a1466', '#ffb52e', '#241050', '#5cc8ff', '#1a0a2e', '#fff3a0'].forEach((col, i) => P.box(1.7 - i * 0.22, 3.2 - i * 0.42, 0.02, col, 0, 0.2 + i * 0.22, 0.09 + i * 0.012, { glow: true }));
    P.box(1.5, 3.2, 0.1, '#e0202c', 1.3, 0.1, 0.62, { ry: -1.15, m: 'lacquer' }).ico(0.09, GOLD, 1.02, 1.6, 0.98).box(1.9, 0.14, 0.9, '#ffb0a0', 0, 0.06, 0.55, { glow: true, k: 0.7 });
    window_(c, P, -0.6, 4.3, 0.7, 0.9, { lit: null, shut: '#8a3a2a', seed: 1 }); window_(c, P, 0.75, 4.3, 0.7, 0.9, { lit: '#ff88b0', shut: '#8a3a2a', seed: 2 });
    P.end(); P.end();
    for (let i = 0; i < 9; i++) P.box(0.66, 0.08, 1.8, i % 2 ? CREAM : '#e0202c', -2.34 + i * 0.66, 4.0, -1.7, { rx: 0.18, m: 'felt' });
    for (const x of [-2.6, 3.0]) P.rod([x, 0, -0.95], [x, 3.85, -0.95], 0.06, WOOD);
    const [ax, az] = P.world(0.3, 0, -3.9).toArray().filter((_, i) => i !== 1); c.col.box(ax, az, 3.3, 3.4, SPOTS.reddoor.yaw, -2, G0 + 8, id);
    const p = P.world(0.3, 2.2, -1.4); c.lamp(p.x, p.y, p.z, '#ff70a0', 1.2, 9);
  },
  fruit: (c, P, id) => stall(c, P, id, '#2f8f4a', 0), fruit2: (c, P, id) => stall(c, P, id, '#c5392f', 1),
  fishslot(c, P, id) {
    for (const x of [-2.1, 2.1]) P.rod([x, -0.2, 0], [x, 3.7, 0], 0.14, '#5e3a1e', { m: 'planks' }, 7);
    P.box(4.6, 3, 0.3, '#5e3a1e', 0, 0.8, -0.1, { m: 'planks' });
    for (let k = 0; k < 5; k++) for (let r = 0; r < 3; r++) {
      const x = -1.72 + k * 0.86, y = 1.05 + r * 0.82, col = ['#ff8a3c', '#3f8ae0', '#d3203f', '#2fa878'][(k * 2 + r) % 4];
      P.box(0.76, 0.72, 0.06, '#d6f1f5', x, y, 0.08, { glow: true, k: 0.85 }).ball(0.2, col, x - 0.05, y + 0.36, 0.13, { sx: 1.3, sy: 0.8, sz: 0.25, glow: true }, 8, 6).tris([x + 0.14, y + 0.36, 0.15, x + 0.34, y + 0.52, 0.15, x + 0.34, y + 0.2, 0.15], col, { glow: true }).ico(0.035, '#101018', x - 0.18, y + 0.41, 0.19, { glow: true });
    }
    P.ball(0.6, '#3f8ae0', 0, 4.3, 0, { sx: 1.9, sy: 0.75, sz: 0.4, m: 'lacquer' }, 12, 8).tris([0.9, 4.3, 0, 1.7, 4.85, 0, 1.7, 3.75, 0], '#2f6ac0').ico(0.1, '#fff', -0.7, 4.45, 0.22, { glow: true });
    c.sbox(id, 0, 0, 4.6, 0.5, 4); const p = P.world(0, 3.4, 1.4); c.lamp(p.x, p.y, p.z, '#c8f0ff', 0.6, 6);
  },
  dice(c, P, id) {
    const die = (x, z, ry, rz, up) => {
      P.at(x, 1.28, z, ry, 0, rz); P.box(2.4, 2.4, 2.4, '#fff3df', 0, -1.2, 0, { m: 'lacquer' });
      const s = 0.64, N = [[], [[0, 0]], [[-s, -s], [s, s]], [[-s, -s], [0, 0], [s, s]], [[-s, -s], [s, s], [-s, s], [s, -s]], [[-s, -s], [s, s], [-s, s], [s, -s], [0, 0]], [[-s, -s], [s, s], [-s, s], [s, -s], [-s, 0], [s, 0]]];
      up.forEach((n, f) => N[n].forEach(([a, b]) => { const p = [[a, 1.2, b], [a, b, 1.2], [1.2, a, b], [a, b, -1.2], [-1.2, a, b]][f]; P.ball(0.24, '#c5202f', p[0], p[1], p[2], { sx: f === 2 || f === 4 ? 0.2 : 1, sy: f === 0 ? 0.2 : 1, sz: f === 1 || f === 3 ? 0.2 : 1 }, 10, 6); }));
      P.end();
    };
    die(1.51, -1.1, 0.62, 0.0, [6, 5, 3, 2, 4]); die(-1.64, 0.52, -0.25, 0.0, [5, 6, 4, 1, 3]);
    c.scircle(id, 1.51, -1.1, 1.45, 2.6); c.scircle(id, -1.64, 0.52, 1.45, 2.6);
  },
  lamps(c, P, id) {
    // twenty street lamps round the head of the bay, their bases coloured: the bonus board
    const out = []; P.end(); P.at(0, 0, 0);
    lampSpots().forEach(([x, z], i) => {
      const col = ['#ff5a4a', '#ffcf3a', '#4db8ff', '#58d683', '#c58bff'][i % 5], on = i % 3 !== 1; if (i % 5 === 2) horn(c, P, x, G0 + 3.05, z, Math.atan2(4 - x, -6 - z));
      // a foot of stone with a ring of coloured glass let into it: the board's lights
      P.cyl(0.5, 0.54, 0.13, '#3a3240', x, G0, z, { m: 'stone' }, 14).cyl(0.455, 0.475, 0.15, col, x, G0 + 0.13, z, { glow: on, k: on ? 0.95 : 0.5 }, 14).cyl(0.38, 0.5, 0.11, '#443a4a', x, G0 + 0.28, z, { m: 'stone' }, 14);
      lamp(c, P, x, G0 + 0.38, z, { h: 3.5, power: 0.9, basket: x > -16 && i % 2 === 0 }); if (on) c.pool(x, G0 + 0.004, z, col, 1.5, 0.9);
      out.push([x, G0, z]);
    });
    c.lampSpots = out;
  },
  aviator(c, P, id) {
    P.box(3.4, 1.1, 1.1, '#c23b2e', 0, 0, -0.2, { m: 'planks' }).box(3.6, 0.12, 1.3, '#fff3d6', 0, 1.1, -0.2);
    for (const x of [-1.65, 1.65]) P.rod([x, 0, -0.7], [x, 4.6, -0.7], 0.08, '#5e3a1e');
    for (let i = 0; i < 8; i++) P.box(0.5, 0.08, 1.8, i % 2 ? CREAM : '#c23b2e', -1.75 + i * 0.5, 2.62, -0.05, { rx: 0.2, m: 'felt' });
    P.box(3.5, 1.5, 0.14, '#140c1c', 0, 3.1, -0.7);
    c.sign('1.20x  5.04x  1.00x', P, 0, 3.85, -0.61, 0, 3.3, 0.55, { fg: '#8affa0', bg: '#140c1c', glow: true }); c.sign('LETOVI', P, 0, 4.42, -0.61, 0, 2, 0.34, { fg: '#ffd87a', bg: '#140c1c', glow: true });
    for (let i = 0; i < 6; i++) P.box(0.42, 0.34, 0.03, ['#58d683', '#ff5a4a', '#ff5a4a', '#58d683', '#ffcf3a', '#ff5a4a'][i], -1.32 + i * 0.53, 3.14, -0.61, { glow: true });
    c.sbox(id, 0, -0.2, 3.6, 1.4, 4.6);
    // the plane, parked at the near end of the strip
    const y = 2.35; P.end(); P.at(-21.05, y, 19.6, 0.16);
    const R = '#d3303f';
    P.cyl(0.62, 0.3, 5.2, R, 0, -2.6, 0, { rx: Math.PI / 2, m: 'lacquer' }, 12).ball(0.63, CREAM, 0, 0, 2.6, { sz: 0.8 }, 12, 8).box(7.6, 0.14, 1.5, R, 0, 0.72, 0.7, { m: 'lacquer' }).box(7.2, 0.14, 1.4, CREAM, 0, -0.62, 0.7, { m: 'lacquer' });
    for (const x of [-2.7, 2.7]) P.box(0.1, 1.3, 0.1, '#5e3a1e', x, -0.55, 0.7); P.box(2.8, 0.1, 0.9, R, 0, 0.1, -2.3).box(0.1, 1.2, 0.9, CREAM, 0, 0.1, -2.4).box(2.4, 0.18, 0.08, DARK, 0, -0.09, 3.2);
    for (const x of [-0.7, 0.7]) P.cyl(0.32, 0.32, 0.22, '#222230', x, -1.15, 1.2, { rz: Math.PI / 2 }, 10).rod([x, -0.95, 1.2], [x * 0.5, -0.5, 1], 0.06, DARK);
    P.box(0.8, 0.5, 0.05, '#bfe8ff', 0, 0.45, 0.45, { rx: -0.4, glow: true, k: 0.6 });
    c.col.box(-21.05, 19.6, 3, 5.6, 0.16, 0.9, 4, id);
  },
  icefishing(c, P, id) {
    for (const [x, z, a] of [[0.3, 3.1, 0], [2.3, 2.3, 0.7]]) { P.cyl(0.34, 0.34, 0.14, '#8a5530', x, 0.6, z, { m: 'planks' }, 9); for (let k = 0; k < 3; k++) P.rod([x + Math.cos(k * 2.1) * 0.28, 0, z + Math.sin(k * 2.1) * 0.28], [x, 0.62, z], 0.05, '#5e3a1e'); P.rod([x - 0.3, 0.9, z - 0.2], [x - 0.4 + a * 0.2, 2.4, z - 1.7], 0.05, '#3a2415').rod([x - 0.4 + a * 0.2, 2.4, z - 1.7], [x * 0.3, 0.02, z * 0.3], 0.012, '#ffffff'); }
    // the wheel on its stand, back from the hole
    P.at(3.4, 0, 7.3, -2.7);
    for (const s of [-1, 1]) P.rod([s * 0.9, 0, -0.3], [0, 2.3, -0.15], 0.1, '#5e3a1e');
    P.cyl(1.6, 1.6, 0.22, '#7a4a24', 0, 2.19, 0, { rx: Math.PI / 2, m: 'planks' }, 28);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; P.tris([0, 2.3, 0.13, Math.cos(a) * 1.45, 2.3 + Math.sin(a) * 1.45, 0.13, Math.cos(b) * 1.45, 2.3 + Math.sin(b) * 1.45, 0.13], i % 7 === 0 ? '#d3203f' : i % 5 === 0 ? '#ff8a3c' : i % 2 ? '#5cc8ff' : '#eefaff', { m: 'lacquer' }); }
    P.ico(0.24, GOLD, 0, 2.3, 0.2, {}, 1).tris([-0.2, 4.2, 0.2, 0.2, 4.2, 0.2, 0, 3.7, 0.2], '#d3203f');
    const p = P.world(0, 3, 1.4); c.lamp(p.x, p.y, p.z, '#bfe8ff', 0.5, 6); const q = P.world(0, 0, 0); c.col.box(q.x, q.z, 3.2, 0.8, SPOTS.icefishing.yaw - 2.7, -2, 6, id); P.end();
  },
  cannons(c, P, id) { guns(c, P, id, CANNONS.filter((g) => g.s === 0.7)); },
  cannonsback(c, P, id) { guns(c, P, id, CANNONS.filter((g) => g.s < 0.7)); },
  treasure(c, P, id) {
    for (const x of [-1.7, 1.7]) P.rod([x, 0, -0.2], [0, 2.8, -0.2], 0.16, '#5e3a1e', { m: 'planks' }, 7);
    P.cyl(2.5, 2.5, 0.35, '#6b3a1c', 0, 2.62, -0.05, { rx: Math.PI / 2, m: 'planks' }, 36).torus(2.38, 0.12, GOLD, 0, 2.8, 0.16, { m: 'metal' }, 5, 48);
    for (let i = 0; i < 54; i++) { const a = i / 54 * TAU, b = (i + 1) / 54 * TAU; P.tris([0, 2.8, 0.18, Math.sin(a) * 2.28, 2.8 + Math.cos(a) * 2.28, 0.18, Math.sin(b) * 2.28, 2.8 + Math.cos(b) * 2.28, 0.18], i % 27 === 4 ? '#17151c' : i % 14 === 1 ? '#d3203f' : ['#f2c14e', '#1f8f9a', '#f4e6c4'][i % 3], { m: 'lacquer' }); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.rod([Math.sin(a) * 2.4, 2.8 + Math.cos(a) * 2.4, 0.1], [Math.sin(a) * 2.95, 2.8 + Math.cos(a) * 2.95, 0.1], 0.08, '#8a5530'); }
    P.ico(0.4, GOLD, 0, 2.8, 0.3, { sz: 0.6, m: 'metal' }, 1).tris([-0.3, 5.6, 0.3, 0.3, 5.6, 0.3, 0, 5.05, 0.3], '#fff3df');
    c.sbox(id, 0, 0, 5, 0.8, 5.4); const p = P.world(0, 3, 2.4); c.lamp(p.x, p.y, p.z, '#ffd090', 0.6, 7);
  },
  pusher(c, P, id) {
    P.box(3.6, 0.75, 2.8, '#8d8790', 0, 0, -0.2, { m: 'rock' });
    P.box(3.3, 0.08, 2.4, '#d8b060', 0, 0.75, -0.2, { m: 'metal' }).box(3.3, 0.22, 0.9, '#b88a40', 0, 0.83, -0.9, { m: 'metal' });
    for (const s of [-1, 1]) P.box(0.16, 0.6, 2.6, '#6b3a1c', s * 1.72, 0.75, -0.2, { m: 'planks' }); P.box(3.6, 1.1, 0.2, '#6b3a1c', 0, 0.75, -1.5, { m: 'planks' });
    const r = rng(41); for (let i = 0; i < 90; i++) P.cyl(0.14, 0.14, 0.045, i % 6 ? '#ffc93c' : '#e8e8f4', (r() - 0.5) * 3, i % 3 ? 0.84 : 0.88 + r() * 0.06, -0.55 + r() * 1.55, { m: 'metal', rx: (r() - 0.5) * 0.3 }, 8);
    for (let i = 0; i < 12; i++) P.cyl(0.13, 0.13, 0.045, '#ffc93c', (r() - 0.5) * 2.6, 1.06, -1.2 + r() * 0.7, { m: 'metal' }, 8);
    P.torus(0.5, 0.11, '#4d6a8a', 0, 2.1, -1.5, { m: 'metal' }, 5, 16); P.box(3.6, 0.2, 0.3, GOLD, 0, 1.8, -1.5);
    c.sbox(id, 0, -0.2, 3.7, 2.9, 2); const p = P.world(0, 2.4, 0.6); c.lamp(p.x, p.y, p.z, '#ffd060', 0.7, 6);
  },
  dig(c, P, id) {
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) P.box(0.96, 0.05, 0.96, (r + k) % 2 ? '#f9e4ae' : '#d9b06a', -3.5 + k, -0.015, -3.5 + r, { m: 'sand' });
    for (const [a, b] of [[1, 1], [5, 3], [3, 6], [6, 2], [2, 5]]) P.cyl(0.42, 0.22, 0.07, '#7a5330', -3.5 + a, 0.02, -3.5 + b, {}, 10).ico(0.3, '#c99a58', -3.5 + a + 0.6, 0.06, -3.5 + b + 0.1, { sy: 0.45 });
    for (const q of [-0.8, 0.8]) P.box(0.95, 0.04, 0.18, '#d3203f', 1.5, 0.05, -2.5, { ry: q });
    for (const s of [-1, 1]) for (const q of [-1, 1]) P.cyl(0.08, 0.1, 0.9, '#5e3a1e', s * 4.15, 0, q * 4.15, {}, 6);
    for (const s of [-1, 1]) { P.rod([s * 4.15, 0.8, -4.15], [s * 4.15, 0.8, 4.15], 0.035, '#d8a860'); P.rod([-4.15, 0.8, -4.15], [4.15, 0.8, -4.15], 0.035, '#d8a860'); }
    P.rod([4.6, 0, 1], [4.3, 1.5, 0.8], 0.06, '#8a5530').box(0.34, 0.5, 0.06, '#8a98a8', 4.62, 0, 1.02, { rz: 0.2, m: 'metal' });
  },
  fireball(c, P, id) {
    P.box(5, 0.2, 2, '#6b2a1c', 0, 1.1, 0, { m: 'planks' }).box(4.7, 0.05, 1.7, FELT, 0, 1.3, 0, { m: 'felt' }).box(4, 1.1, 1.3, '#4a1c14', 0, 0, 0, { m: 'rock' });
    P.cyl(0.95, 0.75, 0.3, '#3a1c14', 1.6, 1.3, 0, { m: 'rock' }, 24).cyl(0.78, 0.78, 0.07, '#ff5a1f', 1.6, 1.58, 0, { glow: true, pulse: 1 }, 24).cyl(0.2, 0.28, 0.3, '#2a1a18', 1.6, 1.62, 0, {}, 10).ico(0.065, '#fff0b0', 2.12, 1.68, 0.2, { glow: true, pulse: 1 }, 1);
    for (let i = 0; i < 18; i++) P.box(0.32, 0.01, 0.42, i % 2 ? RED : '#1a1a1e', -2 + (i % 6) * 0.42, 1.355, -0.5 + Math.floor(i / 6) * 0.46);
    for (let i = 0; i < 6; i++) pile(P, -2 + i * 0.5, 1.36, 0.75, 1 + i % 4, CHIPS[i % 5]);
    for (const s of [-1, 1]) { P.cyl(0.26, 0.16, 0.5, '#3a2015', s * 3.0, 0, -1.3, {}, 7).ico(0.15, '#ffb52e', s * 3.0, 0.68, -1.3, { glow: true, pulse: 1, sy: 1.6 }); const p = P.world(s * 3.0, 1.6, -0.7); c.lamp(p.x, p.y, p.z, '#ff8a30', 0.8, 6); c.scircle(id, s * 3.0, -1.3, 0.3, 1.2); }
    c.sbox(id, 0, 0, 5, 2, 1.6);
  },
  quake(c, P, id) {
    P.box(2.1, 3.5, 1.1, '#54394a', 0, 0, -0.2, { m: 'rock' }).box(1.85, 1.4, 0.06, '#ffe6a3', 0, 1.45, 0.38, { glow: true });
    for (let k = 0; k < 5; k++) for (let r = 0; r < 3; r++) P.box(0.3, 0.36, 0.03, ['#ff6a1f', '#8a5330', '#d3203f', '#6a4a8a'][(k + r * 2) % 4], -0.68 + k * 0.34, 1.55 + r * 0.42, 0.43, { glow: true });
    P.box(2.3, 0.3, 0.6, '#3a2a34', 0, 1.0, 0.45).ball(0.45, '#ff6a1f', 0, 3.75, -0.1, { glow: true, pulse: 1 }, 10, 8);
    for (const s of [-1, 1]) P.rock(0.55, '#3a2834', s * 1.1, 3.3, -0.3, { rx: s });
    c.sbox(id, 0, -0.2, 2.2, 1.3, 3.5);
  },
  bingo() {}, iceslot() {}, kladionica() {},
};
function stall(c, P, id, col, k0) { // a fruit seller's, seen from afar until the game comes
  P.box(3.4, 1, 1.5, '#8a5a34', 0, 0.1, 0, { m: 'planks' });
  for (const x of [-1.8, 1.8]) P.rod([x, 0, -0.7], [x, 3.8, -0.7], 0.06, '#5e3a1e').rod([x, 0, 1.15], [x, 3.25, 1.15], 0.05, '#5e3a1e');
  for (let i = 0; i < 6; i++) P.box(0.63, 0.08, 2.2, i % 2 ? '#fff3d6' : col, -1.575 + i * 0.63, 3.55, 0.2, { rx: 0.28, m: 'felt' });
  for (let k = 0; k < 3; k++) { P.box(0.98, 0.3, 1, '#c08a4a', -1.1 + k * 1.1, 1.1, 0.2, { m: 'planks' }); const f = ['#e0203a', '#ffb02e', '#8a3fa0', '#7bbf3f'][(k + k0) % 4]; for (let i = 0; i < 12; i++) P.ico(0.14, f, -1.4 + k * 1.1 + (i % 4) * 0.2, 1.44, i > 7 ? 0.5 : i > 3 ? 0.25 : 0, { ry: i }, 0); }
  c.sbox(id, 0, 0.15, 3.65, 2.2, 1.6); const p = P.world(0, 2.4, 1); c.lamp(p.x, p.y, p.z, '#ffd090', 0.6, 6);
}
function bj(c, P, id) {
  const p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; p.push([Math.cos(a) * 2, Math.sin(a) * 1.75]); }
  P.slab([[-2, -0.35], ...p.slice().reverse(), [2, -0.35]], 1.35, 0.2, WOOD, { m: 'planks' }).slab(p.map((q) => [q[0] * 0.87, q[1] * 0.85]), 1.37, 0.03, FELT, { m: 'felt' }).cyl(0.4, 0.75, 1.15, '#3a180e', 0, 0, 0.5, { m: 'planks' }, 10);
  for (let i = 0; i < 16; i++) P.rod([p[i][0], 1.38, p[i][1]], [p[i + 1][0], 1.38, p[i + 1][1]], 0.13, '#3a1c22', { m: 'felt' }, 6);
  for (let i = 0; i < 6; i++) { const a = 0.32 + i / 5 * (Math.PI - 0.64), X = Math.cos(a), Y = Math.sin(a); cards(P, X * 1.3 - 0.1, 1.385, Y * 1.14, 2, -a + Math.PI / 2); pile(P, X * 0.98, 1.385, Y * 0.86, 1 + i % 4, CHIPS[i % 5]); stool(P, X * 2.6, Y * 2.4); }
  cards(P, -0.35, 1.385, 0.1, 3); for (let i = 0; i < 7; i++) pile(P, -0.8 + i * 0.27, 1.37, -0.22, 6, CHIPS[i % 5]);
  P.box(0.5, 0.3, 0.34, '#1c1420', 1.5, 1.35, -0.05, { m: 'lacquer' });
  pendant(c, P, 0, 0.4, 4.2); c.sbox(id, 0, 0.45, 3.9, 1.7, 1.6);
}
// a machine that sleeps: good old cabinet, polished, its lamps out; behind the dark glass the reels stand where they stopped
function off(c, P, id) {
  const [col, trim, seed] = { slot1: ['#1f4a78', '#d8dce6', 2], slot2: ['#5c2470', '#d8dce6', 5], slot3: ['#1d5c48', '#e2b04a', 1], slot4: ['#8a2430', '#e2b04a', 7] }[id], L = { m: 'lacquer' }, C = { m: 'metal' }, W = 1.44;
  P.box(W + 0.08, 0.16, 1.02, '#17131c', 0, 0, 0, L).box(W, 1.0, 0.94, col, 0, 0.16, 0, L);
  P.box(W * 0.8, 0.62, 0.03, '#120d16', 0, 0.38, 0.475, L).box(W * 0.62, 0.3, 0.02, trim, 0, 0.72, 0.492, C).box(W * 0.58, 0.26, 0.02, '#2a2030', 0, 0.74, 0.5, L);   // the belly, a plate, below it the tray
  P.box(W * 0.6, 0.08, 0.2, trim, 0, 0.32, 0.56, C).box(W * 0.6, 0.14, 0.03, trim, 0, 0.32, 0.655, C).box(W * 0.52, 0.02, 0.14, '#1a141c', 0, 0.4, 0.57);
  P.quad([-W / 2, 1.16, 0.62], [W / 2, 1.16, 0.62], [W / 2, 1.36, 0.3], [-W / 2, 1.36, 0.3], '#2a2230', L).box(W, 0.12, 0.2, col, 0, 1.05, 0.52, L).box(W + 0.02, 0.05, 0.05, trim, 0, 1.15, 0.62, C);   // the deck with its buttons
  for (let i = 0; i < 5; i++) P.cyl(0.065, 0.075, 0.05, ['#b8b0a8', '#b8b0a8', '#b8b0a8', '#c8a24a', '#a8323c'][i], -0.48 + i * 0.24, 1.235, 0.47, { rx: 0.56, m: 'lacquer' }, 10);
  P.box(W, 1.62, 0.6, col, 0, 1.16, -0.17, L).box(W * 0.88, 1.12, 0.03, trim, 0, 1.42, 0.13, C).box(W * 0.82, 1.03, 0.03, '#f2e6cc', 0, 1.465, 0.142, { k: 0.34 });
  const cw = W * 0.82 / 3; for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) symbol(P, k * 3 + r * 5 + seed, -W * 0.41 + (k + 0.5) * cw, 1.465 + (r + 0.5) * 0.343, 0.178, 0.3, false);
  for (let k = 0; k <= 3; k++) P.box(0.028, 1.03, 0.05, '#3a2a30', -W * 0.41 + k * cw, 1.465, 0.17, L); P.box(W * 0.82, 0.018, 0.02, '#a8323c', 0, 1.97, 0.215);
  for (const y of [1.465, 2.38]) P.box(W * 0.82, 0.115, 0.03, '#0c080e', 0, y, 0.2, { m: 'lacquer' });   // (shadow at the drums' edges)
  // the head: an arch with its name's glass dark, bulbs round it that do not burn
  P.cyl(W / 2, W / 2, 0.58, col, 0, 2.78 - 0.29, -0.17, { rx: Math.PI / 2, sz: 0.62, m: 'lacquer' }, 28).cyl(W * 0.42, W * 0.42, 0.05, '#2c2036', 0, 2.8 - 0.025, 0.13, { rx: Math.PI / 2, sz: 0.58, m: 'lacquer' }, 24).torus(W * 0.44, 0.03, trim, 0, 2.8, 0.15, { sy: 0.6, m: 'metal' }, 5, 24, Math.PI).box(W * 0.9, 0.05, 0.05, trim, 0, 2.76, 0.15, C);
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; P.ico(0.036, '#d8c8a0', Math.cos(a) * W * 0.47, 2.8 + Math.sin(a) * W * 0.47 * 0.6, 0.15, { m: 'lacquer' }, 1); }
  symbol(P, seed + 3, 0, 2.96, 0.19, 0.62, false); for (const s of [-1, 1]) P.ico(0.07, trim, s * W * 0.29, 2.93, 0.16, C, 1);
  for (const s of [-1, 1]) P.rod([s * (W / 2 + 0.01), 0.16, 0.44], [s * (W / 2 + 0.01), 1.12, 0.44], 0.035, trim, C, 6).rod([s * (W / 2 + 0.01), 1.36, 0.14], [s * (W / 2 + 0.01), 2.78, 0.14], 0.035, trim, C, 6).box(0.012, 0.5, 0.5, trim, s * (W / 2 + 0.004), 0.42, 0, C);
  P.cyl(0.09, 0.09, 0.1, trim, W / 2 + 0.05, 1.5, -0.05, { rz: Math.PI / 2, m: 'metal' }, 10).rod([W / 2 + 0.12, 1.55, -0.05], [W / 2 + 0.2, 2.15, 0.02], 0.03, '#d8dce6', C, 6).ico(0.085, '#a8323c', W / 2 + 0.2, 2.2, 0.03, L, 1);   // the arm
  P.ico(0.022, '#ff4a3a', W * 0.36, 1.27, 0.45, { glow: true, pulse: 1 }); { const q = P.world(W * 0.36, 1.27, 0.5); c.halo(q.x, q.y, q.z, '#ff3a2a', 0.22, 0.7); }   // asleep, not dead
  const near = id === 'slot3' || id === 'slot4' ? 1.03 : 1.45;   // (the two against the wall: their stools pushed in)
  P.cyl(0.3, 0.3, 0.13, '#7a1c30', 0, 0.68, near, { m: 'felt' }, 14).torus(0.3, 0.03, trim, 0, 0.69, near, { rx: Math.PI / 2, m: 'metal' }, 4, 16).cyl(0.05, 0.05, 0.6, trim, 0, 0.06, near, C, 8).cyl(0.24, 0.29, 0.06, trim, 0, 0, near, C, 14); c.sbox(id, 0, 0, 1.6, 1.1, 2.9);
}
function guns(c, P, id, list) {
  P.end(); P.at(0, 0, 0);
  list.forEach(({ at: [x, z], y, to, land, s: size }) => {
    const q = LANDS[land || to].at, r = Math.atan2(q[0] - x, q[1] - z), kk = size / 0.7;
    P.at(x, y, z, r, 0, 0, size);
    P.at(0, -0.75, -0.9, 0, 0.78);
    const BR = '#2e2a30', B2 = '#a87632', DK = '#3a2a22', BB = '#b88a44', V = (q) => new THREE.Vector2(...q), ME = { m: 'metal' }, FL = { rx: Math.PI / 2, m: 'metal' };
    // an old ship's gun: rings, a band of leaves, two dolphins to lift it by, green where the salt got at it
    P.add(new THREE.LatheGeometry([[0, 0], [0.95, 0.1], [1.42, 0.4], [1.6, 0.95], [1.58, 1.5], [1.46, 1.62], [1.46, 2.5], [1.36, 2.62], [1.24, 4.2], [1.3, 4.36], [1.5, 4.62], [1.62, 4.95], [1.6, 5.2], [1.36, 5.27], [1.1, 5.22], [1.05, 4.0], [0, 3.9]].map(V), 18), BR, { m: 'metal', grad: '#4c4448' });
    for (const [q, w, h] of [[0.62, 1.62, 0.1], [1.42, 1.64, 0.16], [2.52, 1.47, 0.14], [4.22, 1.33, 0.14]]) P.cyl(w, w, h, B2, 0, q, 0, ME, 18).torus(w, 0.045, BB, 0, q + h, 0, FL, 3, 18);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P.at(Math.cos(a) * 1.38, 3.4 + 0.18 * (i % 2 ? 1 : -1), Math.sin(a) * 1.38, -a).ball(0.13, B2, 0, 0, 0, { sx: 0.35, sy: 1.5 }, 5, 4).end(); P.ico(0.06, '#d8b060', Math.cos(a) * 1.63, 1.5, Math.sin(a) * 1.63, ME); }
    for (const s of [-1, 1]) P.tube([[s * 0.42, 1.95, 1.36], [s * 0.5, 2.2, 1.72], [s * 0.42, 2.5, 1.36]], 0.09, BB, ME, 10, 6);
    P.cyl(1.04, 1.04, 0.05, '#ff8a2a', 0, 4.35, 0, { glow: true, pulse: 1 }, 20); for (let i = 0; i < 8; i++) P.ico(0.1, '#ffcf5a', Math.cos(i * TAU / 8) * 1.47, 5.2, Math.sin(i * TAU / 8) * 1.47, { glow: true, pulse: 2 }, 1);
    P.end();
    // where one climbs in: a hatch with a wheel to turn, light inside
    P.cyl(1.42, 1.38, 1.3, BR, 0, 0.7, -1.42, FL, 18).cyl(1.55, 1.55, 0.26, B2, 0, 1.25, -2.12, FL, 18).torus(1.55, 0.07, BB, 0, 1.38, -2.27, ME, 4, 18).cyl(1.12, 1.12, 0.08, '#ff9a3a', 0, 1.34, -2.27, { rx: Math.PI / 2, glow: true, grad: '#ffd070' }, 20).torus(0.62, 0.05, DK, 0, 1.38, -2.36, ME, 4, 14); for (let i = 0; i < 3; i++) P.rod([Math.cos(i * 1.05) * 0.62, 1.38 + Math.sin(i * 1.05) * 0.62, -2.36], [-Math.cos(i * 1.05) * 0.62, 1.38 - Math.sin(i * 1.05) * 0.62, -2.36], 0.035, DK); for (let i = 0; i < 12; i++) P.ico(0.06, '#d8b060', Math.cos(i * TAU / 12) * 1.32, 1.38 + Math.sin(i * TAU / 12) * 1.32, -2.27, ME);
    // the carriage: two cheeks of oak in steps, bolts, four small wheels, a rope, balls
    for (const s of [-1, 1]) { for (const [w, h, y1, z1] of [[2.9, 0.62, -0.1, -0.6], [2.1, 0.45, 0.5, -0.35], [1.2, 0.4, 0.93, -0.05]]) P.box(0.34, h, w, '#6e4426', s * 1.62, y1, z1, { m: 'planks' }); for (const q of [-1.7, 0.45]) P.cyl(0.52, 0.52, 0.26, '#5a3420', s * 1.95, 0.12, q, { rz: Math.PI / 2, m: 'planks' }, 12).torus(0.5, 0.06, DK, s * 1.95, 0.25, q, { ry: Math.PI / 2, m: 'metal' }, 4, 18).cyl(0.14, 0.14, 0.34, BB, s * 1.97, 0.08, q, { rz: Math.PI / 2, m: 'metal' }, 8); for (const q of [-1.5, -0.4, 0.5]) P.ico(0.07, DK, s * 1.8, 0.28, q, ME); }
    P.tube([[1.75, 0.55, -1.7], [2.4, 0.1, -2.3], [2.6, 0.02, -1.4], [2.35, 0.02, -0.6], [2.9, 0.02, -0.4]], 0.07, '#c9a071', {}, 18, 5); for (let i = 0; i < 5; i++) P.ball(0.27, '#3a3640', 2.75 + (i % 3) * 0.5 + (i > 2 ? 0.25 : 0), i > 2 ? 0.62 : 0.2, 0.7, ME, 8, 6);
    P.end();
    c.col.circle(x, z, 1.25 * kk, y - 2.6, y + 3.4, id);
    const lx = x - Math.sin(r) * 2 * kk, lz = z - Math.cos(r) * 2 * kk; c.lamp(lx, y + 1.6 * kk, lz, '#ffa040', 0.6, 6);
    // where it goes, on a board beside the hatch, for who comes up to climb in
    const [bx, bz] = turn(x, z, r, -2.05 * kk - 0.25, -1.5 * kk), [sr, en] = LANDS[to].sign; P.at(bx, y, bz, r + Math.PI + 0.3);
    P.cyl(0.07, 0.09, 1.95, '#6e4426', 0, 0, 0, { m: 'planks' }, 6).box(1.62, 0.74, 0.1, '#8a5530', 0, 1.3, 0.06, { m: 'planks' }).box(1.72, 0.08, 0.14, '#5a3420', 0, 2.03, 0.06, { m: 'planks' });
    c.sign(sr, P, 0, 1.77, 0.125, 0, 1.5, 0.42, { fg: '#ffe9a8', bg: '#3a1c12', glow: 0.55 }); c.sign(en, P, 0, 1.44, 0.125, 0, 1.5, 0.22, { fg: '#e8c890', bg: '#3a1c12', glow: 0.55 }); P.end(); c.col.circle(bx, bz, 0.16, y - 1, y + 2.2, id);
  });
}

// draw them all; returns what moves
export function buildStandins(c) {
  const hall = c.pile('tables'), out = c.pile('things');
  for (const id of Object.keys(SPOTS)) {
    const s = SPOTS[id], fn = DRAW[id]; if (!fn || id === 'bingo' || id === 'iceslot' || id === 'kladionica') continue;
    const P = (s.at[2] / S < -11.5 && s.at[1] / S > 2) || id === 'losers' ? hall : out;
    const depth = P.st.length;
    c.part(id, P, () => { P.at(s.at[0] / S, s.at[1] / S, s.at[2] / S, s.yaw); c.spot = { at: s.at.map((v) => v / S), yaw: s.yaw }; fn(c, P, id); P.end(); if (P.st.length !== depth) console.warn('a frame left open', id, P.st.length); P.st.length = depth; });
  }
  return { raft: raft(c), door: iceslot(c) };
}

// ---------- the bingo boat: it sails the bay, so it is a mesh of its own ----------
function raft(c) {
  const P = c.own('bingo');
  P.cyl(2.75, 2.5, 0.55, '#8a4a22', 0, -0.1, 0, { m: 'planks' }, 20).cyl(2.6, 2.6, 0.06, '#c98c4e', 0, 0.45, 0, { m: 'planks' }, 20);
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; P.torus(0.34, 0.14, i % 2 ? '#fff3d6' : '#d3203f', Math.cos(a) * 2.72, 0.3, Math.sin(a) * 2.72, { ry: -a + Math.PI / 2 }, 6, 10); }
  P.cyl(1.35, 1.35, 0.12, '#b3202c', 0, 1.25, 0, { m: 'felt' }, 24).cyl(0.5, 0.8, 0.85, '#5e2a14', 0, 0.45, 0, { m: 'planks' }, 12).cyl(0.55, 0.6, 0.3, '#ffb52e', 0, 1.35, 0, { m: 'metal' }, 16);
  for (let i = 0; i < 3; i++) P.torus(0.7, 0.04, '#e8f4ff', 0, 2.3, 0, { ry: i * Math.PI / 3, m: 'metal' }, 4, 24);
  for (let i = 0; i < 12; i++) P.ico(0.13, ['#e2574c', '#f2c14e', '#4d9de0', '#3bb273', '#f4f1de'][i % 5], Math.sin(i * 2.4) * 0.4, 2.0 + (i % 4) * 0.18, Math.cos(i * 1.7) * 0.4, { glow: true });
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, x = Math.cos(a) * 2, z = Math.sin(a) * 2; P.cyl(0.3, 0.3, 0.6, '#5e3a1e', x, 0.48, z, { m: 'planks' }, 8); P.box(0.4, 0.02, 0.5, '#fff', Math.cos(a) * 1.02, 1.375, Math.sin(a) * 1.02, { ry: -a }); }
  P.rod([0, 2.3, 0], [0, 4.4, 0], 0.05, '#5e3a1e'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; P.rod([0, 4.3, 0], [Math.cos(a) * 2.6, 1.6, Math.sin(a) * 2.6], 0.012, '#3a2a30', {}, 3); for (const k of [0.33, 0.66, 0.95]) P.ico(0.11, ['#ffd88a', '#ff7a6a', '#8ad8ff'][i % 3], Math.cos(a) * 2.6 * k, 4.3 - 2.7 * k - 0.12, Math.sin(a) * 2.6 * k, { glow: true, pulse: 1 }); }
  return P;
}

// ---------- the giant ice slot: the door he comes out of. An arch of ice that stands, and a leaf that swings ----------
const EXIT = [3.25, 5.0, -0.15];   // ahead of the ice slot and to its side, in its frame (sketch units), and its turn. In front of the mammoth's trunk (further back it hung over the word, his 30 Dec); words on both faces: who arrives has it at his side, its back to the slot
function iceslot(c) {
  const s = SPOTS.iceslot, x = s.at[0] / S, y = s.at[1] / S, z = s.at[2] / S, P = c.pile('things'), leaf = c.own('iceslot'), W = 4.2, H = 5.9;
  c.part('iceslot', P, () => {
    P.at(x, y, z, s.yaw);
    const r = rng(14);
    for (const side of [-1, 1]) { for (let i = 0; i < 6; i++) { const k = 0.66 + r() * 0.3; P.rock(k, ['#a8d8f4', '#d4eefc', '#8cc4e8'][i % 3], side * (W / 2 + 0.55 + (r() - 0.5) * 0.3), 0.4 + i * 1.02, -0.25 + (r() - 0.5) * 0.3, { m: 'ice', rx: i, ry: r() * 6 }); } c.col.box(...turn(x, z, s.yaw, side * (W / 2 + 0.55), -0.2), 1.3, 1.6, s.yaw, -2, y + H, 'iceslot'); P.cyl(0.03, 0.6, 2.4, '#e4f6ff', side * (W / 2 + 1.5), 0, -0.3, { m: 'ice', rz: side * -0.2 }, 6); }
    for (let i = 0; i <= 8; i++) { const t = i / 8; P.rock(0.6 + r() * 0.16, ['#d4eefc', '#a8d8f4'][i % 2], -W / 2 - 0.3 + t * (W + 0.6), H + 0.25 + Math.sin(t * Math.PI) * 0.25, -0.25, { m: 'ice', rx: i * 2, ry: i }); if (i > 0 && i < 8) P.cyl(0.02, 0.14, 0.5 + r() * 0.5, '#eafaff', -W / 2 + t * W, H - 0.75, 0.15, { rx: Math.PI, m: 'ice' }, 5); }
    // behind the door: the deep blue of the ice
    for (let i = 0; i < 5; i++) P.box(W - i * 0.55, H - 0.2 - i * 0.7, 0.04, ['#123a66', '#164a7c', '#0f3660', '#0b2a4e', '#06182f'][i], 0, 0, -0.95 + i * 0.012, { glow: true });
    P.box(W + 0.6, H, 0.4, '#8cc4e8', 0, 0, -1.25, { m: 'ice' });
    P.slab([[-W / 2, -0.9], [W / 2, -0.9], [W / 2, 1.2], [-W / 2, 1.2]], 0.03, 0, '#9cd0ea', { m: 'ice' });
    P.end();
    c.col.box(...turn(x, z, s.yaw, 0, -0.55), W, 1.3, s.yaw, -2, y + H, 'iceslot');
    const [px, pz] = turn(x, z, s.yaw, 0, 2.2); c.lamp(px, y + 4, pz, '#9ad8ff', 1.1, 10);
  });
  // the way out, said plainly (his 29 Dec 00:54): a lit board on two posts beside it, on the town's side. main.js makes it a thing to use (core/people-spots.js)
  { const [ex, ez] = turn(x, z, s.yaw, EXIT[0], EXIT[1]); P.at(ex, y, ez, s.yaw + EXIT[2]); for (const q of [-0.92, 0.92]) P.cyl(0.07, 0.09, 3.15, '#5a3a22', q, 0, 0, { m: 'planks' }, 7); P.box(2.3, 1.34, 0.12, '#5a3a22', 0, 1.85, 0, { m: 'planks' });
    for (const [z2, ry] of [[0.075, 0], [-0.075, Math.PI]]) { c.sign('IZLAZ', P, 0, 2.71, z2, ry, 2.14, 0.73, { fg: '#ffffff', bg: '#0f7a3c', glow: true }); c.sign('EXIT', P, 0, 2.12, z2, ry, 2.14, 0.43, { fg: '#d8ffe4', bg: '#0c5c2e', glow: true }); }
    const q = P.world(0, 2.7, 0.7), f = P.world(0, 0, 0); c.lamp(q.x, q.y, q.z, '#7affa8', 0.5, 5); c.halo(q.x, q.y, q.z, '#4aff8a', 2.6, 0.3); P.end(); c.col.box(ex, ez, 2.2, 0.3, s.yaw + EXIT[2], y - 1, y + 3.3); c.exit = [f.x, y, f.z]; }   // (E's point is the board itself: a newcomer walks up to its back)
  // the leaf, hinged at its left edge: built from the hinge out
  leaf.at(W / 2, 0, 0.15);
  leaf.box(W - 0.06, H - 0.1, 0.42, '#7fbce4', 0, 0.05, 0, { m: 'ice' });
  leaf.box(3.5, 3.1, 0.08, '#0f3050', 0, 1.6, 0.24, { m: 'lacquer' });
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { const gx = -1.12 + k * 1.12, gy = 1.75 + j * 0.96; leaf.box(1.02, 0.86, 0.06, '#e4f6ff', gx, gy, 0.29, { glow: true }); symbol(leaf, k * 3 + j * 2 + 2, gx, gy + 0.43, 0.34, 1.05); }
  for (const s2 of [-1, 1]) leaf.box(0.16, 3.4, 0.16, '#d8e8f4', s2 * 1.83, 1.45, 0.28, { m: 'metal' });
  for (const gy of [1.45, 4.75]) leaf.box(3.8, 0.16, 0.18, '#d8e8f4', 0, gy, 0.28, { m: 'metal' });
  leaf.box(3.3, 0.6, 0.14, '#c5303a', 0, 5.0, 0.26, { m: 'lacquer' }); for (let i = 0; i < 9; i++) leaf.ico(0.1, '#fff2a0', -1.44 + i * 0.36, 5.3, 0.36, { glow: true, pulse: 2 });
  leaf.box(2.0, 0.45, 0.2, '#d8e8f4', 0, 0.65, 0.27, { m: 'metal' }).box(1.6, 0.14, 0.24, '#140c1c', 0, 0.8, 0.28);
  leaf.rod([-1.7, 1.3, 0.3], [-1.95, 1.5, 0.55], 0.09, '#c9c9d4', { m: 'metal' }, 7).rod([-1.95, 1.5, 0.55], [-1.95, 2.9, 0.62], 0.07, '#e8e8f0', { m: 'metal' }, 7).ico(0.22, '#e8303c', -1.95, 3.05, 0.62, { m: 'lacquer' }, 1);
  leaf.end();
  return { pile: leaf, hinge: turn(x, z, s.yaw, -W / 2, 0.15), y, yaw: s.yaw };
}

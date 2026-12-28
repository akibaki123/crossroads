// The printed playfield, the inserts and every other drawn picture. Canvas only, nothing loaded.
import * as T from '../table.js';
import { C, MODES } from '../rules.js';
import { draw as drawSign } from '../signs.js';
export const PPI = 80, TAU = Math.PI * 2;
export const F = (px) => `${px}px Anton, Impact, "Arial Black", sans-serif`;
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const rnd = (seed) => { let a = seed; return () => { a = (a * 16807 + 11) % 2147483647; return a / 2147483647; }; };
const css = (c, k = 1) => `rgb(${c.map((v) => Math.round(Math.min(1, v * k) * 255)).join(',')})`;

// ---- lamps: where every insert is. shape: arrow (points along ang), dot, pill, hex
const aim = (id, x, y, tx, ty) => ({ id: 's_' + id, shape: 'arrow', x, y, r: 1.15, ang: Math.atan2(ty - y, tx - x) });
export const LAMPS = [
  aim('orbL', 3.35, 22.6, 1.2, 28), aim('rampL', 6.45, 22.7, 5.3, 27), aim('cat', 8.55, 24.6, 7.9, 29), aim('mam', 10.75, 23.6, 10.75, 28), aim('scoop', 12.85, 24.6, 13.6, 29), aim('rampR', 15.05, 22.7, 16.2, 27), aim('orbR', 18.15, 22.6, 20.3, 28),
  ...MODES.map((m, i) => { const a = Math.PI / 2 - (i + 0.5) * TAU / 6; return { id: 'm' + i, shape: 'hex', x: 10.75 + Math.cos(a) * 2.35, y: 15.3 + Math.sin(a) * 2.35, r: 1.08, label: ['SLED', 'WHITE\nOUT', 'SABRE\nHUNT', 'THIN\nICE', 'ROCK\nFALL', 'NORTH\nLIGHTS'][i] }; }),
  ...[0, 1, 2].map((i) => ({ id: 'lock' + i, shape: 'dot', x: 9.35 + i * 1.4, y: 20.3, r: 0.58, label: String(i + 1) })),
  ...[2, 3, 4, 5, 6].map((n, i) => ({ id: 'x' + n, shape: 'dot', x: 9.15 + i * 0.8, y: 10.05, r: 0.36, label: n + 'X' })),
  { id: 'again', shape: 'pill', x: 10.75, y: 8.7, r: 0.62, w: 1.35, label: 'SHOOT AGAIN' }, { id: 'kick', shape: 'arrow', x: 2.81, y: 9.6, r: 0.55, ang: Math.PI / 2 }, { id: 'kickR', shape: 'arrow', x: T.mir(2.81), y: 9.6, r: 0.55, ang: Math.PI / 2 },
  { id: 'eb', shape: 'pill', x: 3.75, y: 19.9, r: 0.5, w: 1.15, label: 'EXTRA BALL' }, { id: 'pops', shape: 'dot', x: 15.7, y: 38.0, r: 0.42 },
  ...T.LANES.map((l, i) => ({ id: 'lane' + i, shape: 'dot', x: l.x, y: 43.05, r: 0.55, label: 'ICE'[i] })),
  ...T.TARGETS.map((t) => ({ id: (t.kind === 'drop' ? 't' : 'a') + t.id, shape: 'dot', x: t.cx + t.nx * 1.15, y: t.cy + t.ny * 1.15, r: 0.46, label: t.id })),
];
const X = (x) => x * PPI, Y = (y) => (T.H - y) * PPI;
export function lampPath(g, l, k = 1) {
  const r = l.r * PPI * k; g.beginPath();
  if (l.shape === 'dot') g.arc(X(l.x), Y(l.y), r, 0, TAU);
  else if (l.shape === 'hex') { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.lineTo(X(l.x) + Math.cos(a) * r, Y(l.y) + Math.sin(a) * r); } g.closePath(); }
  else if (l.shape === 'pill') { const w = l.w * PPI * k; g.roundRect(X(l.x) - w, Y(l.y) - r, w * 2, r * 2, r); }
  else { const c = Math.cos(l.ang), s = -Math.sin(l.ang), P = (a, b) => g.lineTo(X(l.x) + (a * c - b * s) * r, Y(l.y) + (a * s + b * c) * r); P(1.25, 0); P(-0.15, -0.95); P(-0.15, -0.42); P(-1.15, -0.42); P(-1.15, 0.42); P(-0.15, 0.42); P(-0.15, 0.95); g.closePath(); }
}
const lampText = (g, l, col) => { if (!l.label) return; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = l.label.split('\n'), s = l.shape === 'hex' ? 40 : l.shape === 'pill' ? 34 : l.r * PPI * 1.15; g.font = F(s); L.forEach((t, i) => g.fillText(t, X(l.x), Y(l.y) + (i - (L.length - 1) / 2) * s * 1.02 + s * 0.05)); };

// what the light shines through: white where the insert is, words dark
export function lampArt() {
  const [c, g] = cv(T.W * PPI, T.H * PPI); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  for (const l of LAMPS) { const q = g.createRadialGradient(X(l.x), Y(l.y), 0, X(l.x), Y(l.y), (l.w || l.r) * PPI * 1.15); q.addColorStop(0, '#fff'); q.addColorStop(0.55, '#c8c8c8'); q.addColorStop(1, '#777'); g.fillStyle = q; lampPath(g, l, 0.95); g.fill(); lampText(g, l, '#101010'); }
  return c;
}

const poly = (g, pts, fill, stroke, w = 5) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = w; g.strokeStyle = stroke; g.lineJoin = 'round'; g.stroke(); } };
export function mammothShape(g, col, eye) { // a mammoth facing right in a box about -100..110, -90..80
  g.fillStyle = col; g.beginPath(); g.moveTo(-95, 5); g.bezierCurveTo(-100, -45, -60, -62, -20, -58); g.bezierCurveTo(-8, -72, 4, -92, 26, -90); g.bezierCurveTo(52, -88, 62, -60, 66, -40); g.bezierCurveTo(78, -20, 80, 10, 92, 34); g.bezierCurveTo(96, 44, 108, 40, 106, 28); g.lineTo(112, 30); g.bezierCurveTo(114, 52, 92, 58, 82, 42); g.bezierCurveTo(72, 28, 66, 14, 60, 2); g.lineTo(52, 8); g.lineTo(50, 22);
  g.lineTo(44, 74); g.lineTo(22, 74); g.lineTo(20, 38); g.lineTo(8, 34); g.lineTo(2, 74); g.lineTo(-18, 74); g.lineTo(-20, 36); g.lineTo(-46, 34); g.lineTo(-50, 74); g.lineTo(-72, 74); g.lineTo(-76, 34); g.lineTo(-90, 40); g.closePath(); g.fill();
  g.strokeStyle = eye; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(54, -8); g.bezierCurveTo(60, 34, 92, 30, 98, -14); g.stroke(); g.fillStyle = eye; g.beginPath(); g.arc(48, -44, 4.5, 0, TAU); g.fill();
}
const fir = (g, x, y, s) => { for (let i = 0; i < 3; i++) { poly(g, [[x - (1 - i * 0.24) * s, y + i * 0.62 * s], [x + (1 - i * 0.24) * s, y + i * 0.62 * s], [x, y + (1.25 + i * 0.62) * s]], ['#0f5a55', '#14706a', '#1a8a80'][i], '#06283a', 4); poly(g, [[x - 0.3 * s * (1 - i * 0.2), y + (0.85 + i * 0.62) * s], [x + 0.3 * s * (1 - i * 0.2), y + (0.85 + i * 0.62) * s], [x, y + (1.25 + i * 0.62) * s]], '#eefaff'); } };

export function playfieldArt() {
  const [c, g] = cv(T.W * PPI, T.H * PPI), r = rnd(5);
  const bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, '#1b1150'); bg.addColorStop(0.22, '#1a3f9c'); bg.addColorStop(0.45, '#1572c4'); bg.addColorStop(0.68, '#0f55a6'); bg.addColorStop(1, '#0a2a66'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  // the glacier: big facets of ice
  for (let i = 0; i < 230; i++) { const x = r() * 23, y = r() * 46, s = 0.8 + r() * 2.6, a = r() * TAU; const p = []; for (let k = 0; k < 4 + r() * 2; k++) { const b = a + k * TAU / 5 + r() * 0.6; p.push([x + Math.cos(b) * s, y + Math.sin(b) * s * 0.8]); } poly(g, p, r() < 0.55 ? `rgba(120,220,255,${0.03 + r() * 0.09})` : `rgba(4,16,70,${0.04 + r() * 0.12})`); }
  // aurora up top
  g.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { g.lineWidth = 60 + i * 26; g.strokeStyle = ['rgba(40,255,160,.16)', 'rgba(60,220,255,.13)', 'rgba(190,80,255,.16)', 'rgba(255,70,190,.10)', 'rgba(40,255,160,.10)'][i]; g.beginPath(); for (let x = -1; x <= 24; x += 0.5) g.lineTo(X(x), Y(40.5 + i * 1.5 + Math.sin(x * 0.45 + i * 1.3) * 1.5)); g.stroke(); } g.globalCompositeOperation = 'source-over';
  // mountains along both sides of the middle, snow caps
  const range = (pts, base, col, dk) => { for (const [x, y, w] of pts) { poly(g, [[x - w, base], [x + w, base], [x, y]], col, '#071c44', 6); poly(g, [[x, y], [x + w, base], [x + w * 0.12, base]], dk); const h = y - base; poly(g, [[x, y], [x - w * 0.36, y - h * 0.36], [x - w * 0.16, y - h * 0.28], [x, y - h * 0.4], [x + w * 0.18, y - h * 0.27], [x + w * 0.36, y - h * 0.36]], '#f2fbff', '#071c44', 4); } };
  range([[2.2, 21.4, 2.6], [5.2, 20.0, 2.2], [19.3, 21.4, 2.6], [16.3, 20.0, 2.2]], 16.6, '#2c7fd0', '#1a55a4');
  // snow drifts at the edges
  for (const m of [0, 1]) { const q = (x) => (m ? T.PW - x : x); g.fillStyle = '#9fd0ea'; g.strokeStyle = '#0b2f66'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(q(-0.5)), Y(3)); for (const [a, b, d, e] of [[0, 17, 2.3, 17.2], [3.4, 16.6, 3.0, 15], [2.4, 13.5, 3.5, 12], [3.4, 9.6, 6.2, 8.4], [8.4, 6.8, 9.6, 3]]) g.quadraticCurveTo(X(q(a)), Y(b), X(q(d)), Y(e)); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = 'rgba(90,170,215,.7)'; g.lineWidth = 8; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X(q(0.3)), Y(14 - k * 2.6)); g.quadraticCurveTo(X(q(1.6)), Y(14.2 - k * 2.7), X(q(2.7 + k * 0.9)), Y(12.4 - k * 2.7)); g.stroke(); } }
  // the crack running from the beast to the flippers
  const crack = (pts, w) => { g.lineJoin = 'miter'; g.strokeStyle = '#052050'; g.lineWidth = w; g.beginPath(); pts.forEach((p) => g.lineTo(X(p[0]), Y(p[1]))); g.stroke(); g.strokeStyle = '#7fe6ff'; g.lineWidth = w * 0.36; g.stroke(); };
  crack([[8.6, 28], [7.7, 25.6], [8.2, 23.2], [7.2, 20.8], [7.8, 18.9]], 15); crack([[12.9, 28], [13.8, 25.6], [13.3, 23.2], [14.3, 20.8], [13.7, 18.9]], 15); crack([[7.7, 25.6], [5.8, 24.4], [5.1, 22.6]], 9); crack([[13.8, 25.6], [15.7, 24.4], [16.4, 22.6]], 9); crack([[7.2, 20.8], [5.6, 19.2], [4.4, 18.9]], 9); crack([[14.3, 20.8], [15.9, 19.2], [17.1, 18.9]], 9);
  // light rays behind the ring, the ring itself
  g.save(); g.translate(X(10.75), Y(15.3)); for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); g.fillStyle = i % 2 ? 'rgba(255,198,61,.92)' : 'rgba(255,122,43,.92)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -314); g.lineTo(34, -314); g.fill(); } g.restore();
  const ring = (R0, f, s, w) => { g.beginPath(); g.arc(X(10.75), Y(15.3), R0 * PPI, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
  ring(3.92, null, '#071c44', 16); ring(3.55, '#0c2f70', '#ffe9b0', 8); ring(1.32, '#d8322c', '#ffe9b0', 9);
  g.save(); g.translate(X(10.72), Y(15.22)); g.scale(0.86, 0.86); mammothShape(g, '#ffe9b0', '#d8322c'); g.restore();
  // the six signs of the old people, scratched faintly into the ring between the lamps (signs.js: the same ones are cut elsewhere)
  for (let i = 0; i < 6; i++) { const a = Math.PI / 2 - i * TAU / 6; g.fillStyle = 'rgba(150,205,255,.42)'; drawSign(g, i, X(10.75 + Math.cos(a) * 2.98), Y(15.3 + Math.sin(a) * 2.98), 70); }
  // name under the beast
  const word = (t, x, y, s, col, rot = 0, out = '#071c44') => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.font = F(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * 0.22; g.strokeStyle = out; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
  word('MAMMOTH', 10.75, 21.75, 92, '#fff3d6');
  word('SPINNER', 2.05, 26.0, 34, '#ffc63d', -1.2); word('LEFT RAMP', 6.0, 24.75, 40, '#ff9a3c', -0.24); word('RIGHT RAMP', 15.5, 24.75, 40, '#ff9a3c', 0.24); word('BASE CAMP', 13.4, 26.3, 34, '#6dffa0', 0.1); word('ORBIT', 19.6, 26.0, 36, '#ffc63d', 1.2);
  word('KICKBACK', 2.81, 11.4, 25, '#d8322c', -Math.PI / 2, '#fff'); word('KICKBACK', 18.69, 11.0, 25, '#d8322c', Math.PI / 2, '#fff');
  // trees and paw prints
  for (const [x, y, s] of [[4.3, 17.4, 0.7], [17.2, 17.4, 0.7], [3.6, 23.7, 0.5], [17.9, 23.9, 0.5]]) fir(g, x, y, s);
  g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 7; i++) { const x = 5.9 + i * 0.32 + (i % 2) * 0.45, y = 12.0 + i * 1.05; g.beginPath(); g.ellipse(X(x - 0.25), Y(y), 13, 18, 0.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X(T.PW - x + 0.25), Y(y), 13, 18, -0.4, 0, TAU); g.fill(); }
  // stars at the top
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.beginPath(); g.arc(r() * c.width, r() * 13 * PPI, 1 + r() * 3.2, 0, TAU); g.fill(); }
  // pop bumper stars
  for (const p of T.POPS) { g.save(); g.translate(X(p.x), Y(p.y)); g.fillStyle = '#ffc63d'; g.strokeStyle = '#071c44'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24, q = i % 2 ? 190 : 138; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
  // the shooter lane
  g.fillStyle = '#7a1f22'; g.fillRect(X(21.5), 0, 2 * PPI, c.height); g.fillStyle = '#ffc63d'; for (let y = 6; y < 36; y += 2.2) { g.beginPath(); g.moveTo(X(22.25), Y(y + 1)); g.lineTo(X(22.75), Y(y)); g.lineTo(X(21.75), Y(y)); g.fill(); }
  for (const [t, p] of [['I', 0.13], ['C', 0.34], ['E', 0.72]]) { const y = 8 + 26 * p; g.fillStyle = '#071c44'; g.beginPath(); g.arc(X(22.25), Y(y), 50, 0, TAU); g.fill(); g.strokeStyle = '#ffe9b0'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#7fe6ff'; g.font = F(66); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X(22.25), Y(y) + 4); }
  // inserts, unlit: a dark collar, a tinted plastic, the word
  const AT = { s_orbL: C.gold, s_rampL: C.orange, s_cat: C.orange, s_mam: C.ice, s_scoop: C.green, s_rampR: [0.2, 0.62, 1], s_orbR: C.gold }, tint = {  t: C.gold, a: C.orange, m: [0.8, 0.86, 0.95], l: C.gold, x: C.ice, k: C.red, e: C.green, p: C.violet };
  for (const l of LAMPS) { g.lineJoin = 'round'; lampPath(g, l, 1.0); g.strokeStyle = '#06183c'; g.lineWidth = 13; g.stroke(); g.strokeStyle = '#ffe9b0'; g.lineWidth = 4; g.stroke(); const t = l.id.startsWith('m') ? C[MODES[+l.id[1]].c] : AT[l.id] || tint[l.id[0]]; g.fillStyle = css(t, 0.5); lampPath(g, l, 0.95); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 3; for (let k = -6; k < 7; k++) { g.beginPath(); g.arc(X(l.x), Y(l.y), Math.abs(k) * l.r * PPI / 5, 0, TAU); g.stroke(); } g.restore(); lampText(g, l, 'rgba(0,0,0,.75)'); }
  return c;
}
// where the general light falls: pools round the bulbs
export const BULBS = [[4.3, 12], [5.0, 15.6], [6.4, 11.4], [17.2, 12], [16.5, 15.6], [15.1, 11.4], [1.2, 17.6], [20.3, 17.6], [7.0, 26.8], [14.5, 26.8], [3.6, 27.4], [18, 27.4], [2.6, 33], [18.8, 34], [12.2, 35], [10.5, 44.5], [16.2, 44.6], [13.4, 41], [18.6, 41.5], [2.0, 24.8], [19.5, 24.8]];
export function giArt(art) {
  const [c, g] = cv(T.W * 40, T.H * 40); g.fillStyle = '#1c1c22'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
  for (const [x, y] of BULBS) { const q = g.createRadialGradient(x * 40, (T.H - y) * 40, 0, x * 40, (T.H - y) * 40, 5.2 * 40); q.addColorStop(0, 'rgba(255,240,214,.75)'); q.addColorStop(0.25, 'rgba(255,220,170,.3)'); q.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); }
  g.globalCompositeOperation = 'multiply'; g.drawImage(art, 0, 0, c.width, c.height); return c;
}

// the snowy shoulders beside the outlanes: the expedition's camp from above
export function shoulderArt(mir) { // the right side shows it mirrored, so its word is written backwards
  const [c, g] = cv(340, 2240), r = rnd(21), S = 100, Y2 = (y) => (26.4 - y) * S, X2 = (x) => x * S; const bg = g.createLinearGradient(0, 0, 0, 2240); bg.addColorStop(0, '#dff3fb'); bg.addColorStop(0.35, '#bfe3f3'); bg.addColorStop(1, '#6fb4dc'); g.fillStyle = bg; g.fillRect(0, 0, 340, 2240);
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(30,110,170,${0.12 + r() * 0.14})`; g.lineWidth = 7; g.beginPath(); const y = r() * 2240; g.moveTo(-20, y); g.bezierCurveTo(90, y - 46, 200, y + 46, 360, y - 12); g.stroke(); }
  const word = (t, x, y, s, col, rot) => { g.save(); g.translate(X2(x), Y2(y)); g.rotate(rot); if (mir) g.scale(1, -1); g.font = F(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * 0.2; g.strokeStyle = '#fff'; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
  const igloo = (x, y, s) => { g.save(); g.translate(X2(x), Y2(y)); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#0c3f7a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 62, Math.PI, 0); g.lineTo(62, 10); g.lineTo(-62, 10); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 3; for (const q of [-20, -40]) { g.beginPath(); g.moveTo(-Math.sqrt(3844 - q * q), q); g.lineTo(Math.sqrt(3844 - q * q), q); g.stroke(); } g.fillStyle = '#0c2f70'; g.beginPath(); g.arc(0, 10, 24, Math.PI, 0); g.fill(); g.fillStyle = '#ffc63d'; g.beginPath(); g.arc(0, 10, 13, Math.PI, 0); g.fill(); g.restore(); };
  const tent = (x, y, s, col) => { g.save(); g.translate(X2(x), Y2(y)); g.scale(s, s); g.strokeStyle = '#5c0f10'; g.lineWidth = 6; g.lineJoin = 'round'; g.fillStyle = col; g.beginPath(); g.moveTo(-60, 40); g.lineTo(0, -58); g.lineTo(60, 40); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffe9b0'; g.beginPath(); g.moveTo(-20, 40); g.lineTo(0, -24); g.lineTo(20, 40); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  const tree = (x, y, s) => { for (let i = 0; i < 3; i++) { g.fillStyle = ['#0f6a5c', '#14806c', '#1b987e'][i]; g.strokeStyle = '#06303a'; g.lineWidth = 4; const w = (46 - i * 10) * s, b = Y2(y) - i * 30 * s; g.beginPath(); g.moveTo(X2(x) - w, b); g.lineTo(X2(x) + w, b); g.lineTo(X2(x), b - 56 * s); g.closePath(); g.fill(); g.stroke(); } };
  igloo(1.05, 13.6, 0.95); tent(1.2, 11.4, 0.95, '#d8322c'); tree(0.55, 9.6, 1); tree(1.5, 9.1, 0.8); igloo(1.15, 7.0, 0.9); tree(0.6, 15.6, 0.9); tree(1.7, 16.0, 0.6); tent(0.75, 22.0, 0.6, '#ff7a2b'); tree(0.4, 19.8, 0.7);
  g.fillStyle = 'rgba(12,63,122,.55)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(X2(1.75 + Math.sin(i * 0.9) * 0.25 + (i % 2) * 0.16), Y2(7.6 + i * 0.5), 7, 10, 0.2, 0, TAU); g.fill(); } word(mir ? 'SOUTH' : 'NORTH', 0.45, 12.4, 46, '#d8322c', -Math.PI / 2);
  return c;
}
export function haloArt() { const [c, g] = cv(128, 128), q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.18, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }
export function windowArt(dawn) {
  const [c, g] = cv(920, 800), r = rnd(44), sky = g.createLinearGradient(0, 0, 0, 800); sky.addColorStop(0, dawn ? '#3d7fd0' : '#0c0a3a'); sky.addColorStop(0.55, dawn ? '#ffb46a' : '#1d4aa8'); sky.addColorStop(1, dawn ? '#ff7a4a' : '#3fa6d8'); g.fillStyle = sky; g.fillRect(0, 0, 920, 800); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,255,255,${r()})`; if (!dawn) g.fillRect(r() * 920, r() * 420, 3, 3); }
  if (dawn) { for (let i = 0; i < 26; i++) { g.save(); g.translate(460, 430); g.rotate(i * TAU / 26); g.fillStyle = i % 2 ? 'rgba(255,240,170,.35)' : 'rgba(255,200,110,.18)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-60, -900); g.lineTo(60, -900); g.fill(); g.restore(); } g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(460, 430, 105, 0, TAU); g.fill(); }
  else g.globalCompositeOperation = 'screen'; for (let i = 0; i < (dawn ? 0 : 5); i++) for (let x = 0; x < 920; x += 6) { const y = 250 + i * 40 + Math.sin(x * 0.008 + i) * 80, h = 210 + Math.sin(x * 0.03 + i * 3) * 60, q = g.createLinearGradient(0, y - h, 0, y), col = ['60,255,170', '80,230,255', '200,90,255', '60,255,170', '255,80,190'][i]; q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(1, `rgba(${col},.2)`); g.fillStyle = q; g.fillRect(x, y - h, 6, h); } g.globalCompositeOperation = 'source-over';
  for (let L = 0; L < 2; L++) for (let i = 0; i < 6; i++) { const x = i * 190 + r() * 90, w = 200, y = 400 + L * 90 + r() * 90, b = 720; g.fillStyle = (dawn ? ['#c0567a', '#e8845a'] : ['#2a63b8', '#3f93d0'])[L]; g.beginPath(); g.moveTo(x - w, b); g.lineTo(x, y); g.lineTo(x + w, b); g.fill(); g.fillStyle = '#f2fbff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - w * 0.3, y + (b - y) * 0.3); g.lineTo(x, y + (b - y) * 0.2); g.lineTo(x + w * 0.3, y + (b - y) * 0.3); g.fill(); } g.fillStyle = '#e4f4fb'; g.fillRect(0, 690, 920, 110); return c;
}

// ---- the backbox picture
export function transliteArt() {
  const [c, g] = cv(1600, 900), r = rnd(9);
  const sky = g.createLinearGradient(0, 0, 0, 900); sky.addColorStop(0, '#130a42'); sky.addColorStop(0.5, '#1d4fae'); sky.addColorStop(0.8, '#37b6d8'); g.fillStyle = sky; g.fillRect(0, 0, 1600, 900);
  g.globalCompositeOperation = 'screen'; for (let i = 0; i < 7; i++) { for (let x = 0; x < 1600; x += 8) { const y = 230 + i * 26 + Math.sin(x * 0.005 + i) * 90 + Math.sin(x * 0.013 + i * 2) * 30, h = 210 + Math.sin(x * 0.02 + i * 3) * 80; const q = g.createLinearGradient(0, y - h, 0, y); const col = ['60,255,170', '80,230,255', '200,90,255', '255,80,190', '60,255,170', '90,255,210', '160,110,255'][i]; q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(1, `rgba(${col},.17)`); g.fillStyle = q; g.fillRect(x, y - h, 8, h); } } g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${r()})`; g.fillRect(r() * 1600, r() * 420, 2.5, 2.5); }
  for (let L = 0; L < 3; L++) for (let i = 0; i < 9; i++) { const x = i * 200 + r() * 120 - 40, w = 190 + r() * 130, y = 330 + L * 105 + r() * 120, b = 700 + L * 60; g.fillStyle = ['#2a63b8', '#2f86cc', '#57b9e0'][L]; g.beginPath(); g.moveTo(x - w, b); g.lineTo(x, y); g.lineTo(x + w, b); g.fill(); g.fillStyle = '#f2fbff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - w * 0.3, y + (b - y) * 0.3); g.lineTo(x - w * 0.1, y + (b - y) * 0.22); g.lineTo(x + w * 0.06, y + (b - y) * 0.36); g.lineTo(x + w * 0.16, y + (b - y) * 0.22); g.lineTo(x + w * 0.3, y + (b - y) * 0.3); g.fill(); }
  g.fillStyle = '#e9f7fd'; g.beginPath(); g.moveTo(0, 760); g.bezierCurveTo(400, 690, 1200, 700, 1600, 770); g.lineTo(1600, 900); g.lineTo(0, 900); g.fill();
  for (const [x, s, col] of [[360, 2.6, '#7a3517'], [1290, 2.3, '#7a3517'], [800, 4.4, '#a24a1c']]) { g.save(); g.translate(x, 800 - s * 74); g.scale(x > 1000 ? -s : s, s); mammothShape(g, col, '#fff0cc'); g.restore(); }
  g.textAlign = 'center'; g.font = F(330); g.lineJoin = 'round'; g.lineWidth = 60; g.strokeStyle = '#0a1c4a'; g.strokeText('MAMMOTH', 800, 330); g.lineWidth = 26; g.strokeStyle = '#ffc63d'; g.strokeText('MAMMOTH', 800, 330); const q = g.createLinearGradient(0, 60, 0, 340); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#bff0ff'); q.addColorStop(0.52, '#4db9ea'); q.addColorStop(1, '#eafaff'); g.fillStyle = q; g.fillText('MAMMOTH', 800, 330);
  return c;
}
export function woodArt(a = '#8a4f28', b = '#6e3b1c', planks = 6) {
  const [c, g] = cv(1024, 1024), r = rnd(3); g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); const w = 1024 / planks;
  for (let i = 0; i < planks; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,190,120' : '30,10,0'},${r() * 0.14})`; g.fillRect(i * w, 0, w, 1024); g.strokeStyle = b; for (let k = 0; k < 14; k++) { g.globalAlpha = 0.15 + r() * 0.35; g.lineWidth = 1 + r() * 3; g.beginPath(); const x = i * w + r() * w; for (let y = 0; y <= 1024; y += 64) g.lineTo(x + Math.sin(y * 0.006 + k) * 7, y); g.stroke(); } g.globalAlpha = 1; g.fillStyle = 'rgba(20,6,0,.75)'; g.fillRect(i * w, 0, 5, 1024); g.fillRect(i * w, r() * 1024, w, 5); }
  return c;
}
export function sideArt() { const [c, g] = cv(2048, 512); g.fillStyle = '#b3231f'; g.fillRect(0, 0, 2048, 512); g.fillStyle = '#ffc63d'; g.fillRect(0, 30, 2048, 16); g.fillRect(0, 466, 2048, 16); for (let i = 0; i < 6; i++) { g.save(); g.translate(180 + i * 340, 268); g.scale(1.6, 1.6); mammothShape(g, '#ffe9b0', '#b3231f'); g.restore(); } return c; }

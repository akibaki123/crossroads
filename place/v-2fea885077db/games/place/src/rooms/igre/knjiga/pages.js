// WHAT IS IN THE PICTURE BOOK. PAGES: the cover first, then one line a spread (both pages of the open book): a click turns to the next, after the last it is shut. A story goes in between: a line each, before the signs.
// draw(g, w, h): the whole spread in w x h dots (the cover: one board); text: one or two sentences, [Serbian, English], the first under the left page, the second under the right. gives: what he knows once he has
// seen it (main.js `learn`). Keep the lower outer corners free: his thumbs lie there. Which four signs: only signs.js knows.
import { SIGNS, draw, four } from '../../../../../pinball-classic-opus/src/signs.js';
const PAPER = '#efe2c4', rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const FONT = '"Comic Sans MS", "Chalkboard SE", "Comic Neue", "Segoe Print", cursive';
// a shape filled the way a child fills it: strokes of a crayon, a little over its edge
function crayon(g, i, x, y, s, col, seed) {
  const n = Math.ceil(s * 1.3), c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'), R = rnd(seed); q.fillStyle = '#000'; draw(q, i, n / 2, n / 2, s); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.globalAlpha = 1; q.fillRect(0, 0, n, n);
  q.globalCompositeOperation = 'source-atop'; q.lineCap = 'round'; for (let k = -n; k < n; k += s * 0.045) { q.strokeStyle = R() > 0.5 ? 'rgba(255,248,226,.2)' : 'rgba(20,10,30,.16)'; q.lineWidth = s * (0.012 + 0.02 * R()); q.beginPath(); q.moveTo(k + R() * 6, -4); q.lineTo(k + n * 0.75 + R() * 14, n + 4); q.stroke(); }
  g.drawImage(c, x - n / 2, y - n / 2);
}
const snow = (g, w, h, y, col, a, f, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 60) g.lineTo(x, y + Math.sin(x / w * f + seed) * a + Math.sin(x / w * f * 2.7 + seed * 3) * a * 0.3); g.lineTo(w, h); g.fill(); };
function worn(g, w, h, seed, n) { const R = rnd(seed); for (let i = 0; i < n; i++) { const e = (R() * 4) | 0, u = R(), d = R() ** 3 * h * 0.05, x = e < 2 ? u * w : e === 2 ? d : w - d, y = e < 2 ? (e ? h - d : d) : u * h; g.fillStyle = `rgba(236,222,190,${0.15 + 0.4 * R()})`; g.beginPath(); g.ellipse(x, y, h * 0.004 + R() * h * 0.018, h * 0.003 + R() * h * 0.008, R() * 3, 0, 7); g.fill(); } }
export const PAGES = [
  { draw(g, w, h) { g.fillStyle = '#2d5f78'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(w * 0.74, h * 0.24, w * 0.1, 0, 7); g.fill(); snow(g, w, h, h * 0.76, '#cfe0e4', h * 0.03, 5, 1); snow(g, w, h, h * 0.85, '#eef2ea', h * 0.02, 7, 2); crayon(g, SIGNS.findIndex((s) => s.id === 'mammoth'), w * 0.5, h * 0.55, w * 0.68, '#7a4526', 11); g.strokeStyle = '#e9d7a8'; g.lineWidth = w * 0.012; g.strokeRect(w * 0.05, h * 0.045, w * 0.9, h * 0.91); g.strokeStyle = 'rgba(240,226,196,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.8, h); g.lineTo(w * 0.93, h * 0.86); g.lineTo(w, h * 0.83); g.stroke(); worn(g, w, h, 5, 260); } },
  { gives: 'mammoth', text: [['Četiri znaka, jedan za drugim.', 'Four signs, one after another.'], ['Zapamti kojim redom idu.', 'Remember the order they go in.']],
    draw(g, w, h) { snow(g, w, h, h * 0.6, '#d3e2e4', h * 0.03, 9, 4); snow(g, w, h, h * 0.69, '#e6ebe2', h * 0.02, 13, 1); const C = ['#b5422f', '#2f6a8a', '#c98a1c', '#4d7a3c']; four().forEach((s, i) => { const x = w * [0.135, 0.365, 0.635, 0.865][i], y = h * (0.37 + (i % 2 ? 0.025 : -0.015)); crayon(g, s, x, y, w * 0.185, C[i], 31 + i * 7); }); g.fillStyle = 'rgba(90,70,60,.55)'; for (const i of [0, 1, 2]) for (const k of [-1, 0, 1]) { const x = w * ([0.25, 0.5, 0.75][i] + k * 0.013); if (i === 1 && !k) continue; g.beginPath(); g.ellipse(x, h * (0.665 + (k & 1 ? 0.012 : -0.008)), w * 0.005, w * 0.0035, 0, 0, 7); g.fill(); } } },
];
export const LAST = PAGES.length - 1;
// page n as a picture, old paper and its words under it. en: 0 Serbian, 1 English
export function picture(n, en) {
  const P = PAGES[n], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = n ? 1400 : 700; c.height = Math.round(700 * 0.2 / 0.17); const { width: w, height: h } = c;
  if (!n) { P.draw(g, w, h); return c; }
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h); const R = rnd(n * 97 + 5); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,110,60,${0.02 + 0.05 * R()})`; g.beginPath(); g.arc(R() * w, R() * h, 4 + R() * 46, 0, 7); g.fill(); } P.draw(g, w, h);
  g.fillStyle = '#3a2a22'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const s of [0, 1]) if (P.text && P.text[s]) { let z = h * 0.05; do g.font = `bold ${z}px ${FONT}`; while (g.measureText(P.text[s][en]).width > w * 0.36 && (z -= 1) > 12); g.fillText(P.text[s][en], w * (s ? 0.72 : 0.28), h * 0.89); }
  const f = g.createLinearGradient(w * 0.44, 0, w * 0.56, 0); f.addColorStop(0, 'rgba(60,40,20,0)'); f.addColorStop(0.5, 'rgba(60,40,20,.5)'); f.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = f; g.fillRect(w * 0.44, 0, w * 0.12, h); return c;
}

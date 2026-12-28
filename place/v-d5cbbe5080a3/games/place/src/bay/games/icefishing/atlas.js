// The letters of the painted picture, where treasure/quads.js looks for them (its atlas: 2048, the letters 96 x 128 from y 1034): white with a dark rim, tinted by who uses them.
import { glyph, DOT, TAG } from '../treasure/table.js';
export function GLYPH_ROW(x) {
  x.save(); x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of '0123456789×+') { const [X, Y, w, h] = glyph(q); x.font = '900 104px "Arial Black", "Trebuchet MS", sans-serif'; x.strokeStyle = '#140a1c'; x.lineWidth = 22; x.strokeText(q, X + w / 2, Y + h / 2 + 4, w - 20); x.fillStyle = '#fff'; x.fillText(q, X + w / 2, Y + h / 2 + 4, w - 20); }
  x.fillStyle = '#fff'; x.beginPath(); x.arc(DOT[0] + 64, DOT[1] + 64, 56, 0, 7); x.fill(); x.strokeStyle = '#140a1c'; x.lineWidth = 10; x.stroke(); x.lineWidth = 9; x.beginPath(); x.roundRect(TAG[0] + 8, TAG[1] + 8, 176, 112, 26); x.fill(); x.stroke(); x.restore();
}

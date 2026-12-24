// THE FLAT THINGS THAT HANG IN THE PICTURE (the looks round, 22 Dec, the screen part): name tags, their marks (SLEDEĆI, PRESKAČE, whose turn, what he
// draws) and what people say. All of them small matchbox labels in the page's inks and letters (etiketa.js, lettering.js), painted once on a canvas each.
// Every texture carries userData.aspect; a bubble's also userData.tip: where its tail's end is, a fraction of its width and height from the top left.
import * as THREE from 'three';
import { INK, labelPath } from '../etiketa.js';
import { FONT } from '../lettering.js';

const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
let probe = null;
const widthOf = (font, text) => { if (!probe) probe = document.createElement('canvas').getContext('2d'); probe.font = font; return probe.measureText(text).width || text.length * 18; };
function done(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.aspect = c.width / c.height; return t; }
const hex = (v) => (typeof v === 'string' ? v : '#' + new THREE.Color(v).getHexString());
const lumOf = (h) => { const v = parseInt(h.slice(1), 16); return (0.3 * ((v >> 16) & 255) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };

// a small label with a point under it (64 px high): his colour, the ink that reads on it, a printed line
function tag(text, fill, ink, line, o = {}) {
  const font = `900 38px ${FONT}`, w = Math.min(640, Math.max(74, widthOf(font, text) + 44)), c = make(w, 64), x = c.getContext('2d');
  const h = o.point === false ? 54 : 48;
  x.fillStyle = 'rgba(0,0,0,0.4)'; labelPath(x, 3, 6, w - 6, h, 8); x.fill();
  if (o.point !== false) { x.beginPath(); x.moveTo(w / 2 - 11, h); x.lineTo(w / 2, 62); x.lineTo(w / 2 + 11, h); x.closePath(); x.fillStyle = INK.ink; x.fill(); }
  labelPath(x, 3, 3, w - 6, h - 1, 8); x.fillStyle = fill; x.fill(); x.lineWidth = 4.5; x.strokeStyle = INK.ink; x.stroke();
  labelPath(x, 8.5, 8.5, w - 17, h - 12, 8); x.lineWidth = 2; x.strokeStyle = line; x.stroke();
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = ink; x.fillText(text, w / 2, h / 2 + 16, w - 26);
  return done(c);
}
export function nameTex(name, shirt) { const col = hex(shirt), light = lumOf(col) > 0.52; return tag(String(name), col, light ? INK.ink : '#fff6df', light ? 'rgba(33,19,12,0.45)' : 'rgba(255,246,223,0.6)'); }
export const turnTex = (text) => tag(text, INK.must, INK.ink, INK.deep);          // whose turn it is: his label goes mustard
export const oweTex = (text) => tag(text, INK.red, '#fff6df', '#ffdf9a');         // he draws +n: red
export const markTex = (text, red) => (red ? tag(text, INK.paper, INK.red, INK.red, { point: false }) : tag(text, INK.paper, INK.ink, INK.must, { point: false })); // SLEDEĆI, PRESKAČE

// ---- what people say. How loud it is decides its shape: a whisper (small, a broken line), talk (a cut paper bubble), a shout (a jagged burst, big red letters)
export function loudOf(text, o = {}) {
  if (o.loud) return o.loud;
  const s = String(text), L = s.replace(/[^A-Za-zČĆŽŠĐčćžšđ]/g, ''), caps = L.length > 2 && L === L.toUpperCase();
  // (the talk round's word for it: feeling R rage, X a shock, L a laugh, F fear ...; size 1 small .. 4 the evening's biggest) a long line is never a burst: too much to read
  if (o.feeling && s.length <= 46 && (o.feeling === 'R' && (o.size || 1) >= 2 || (o.size || 1) >= 3 && 'RXOPL'.includes(o.feeling) || o.feeling === 'X' && /!$/.test(s))) return 'shout';
  if (o.feeling && s.length > 46) return 'talk';
  if (caps || /!!/.test(s) || (/!$/.test(s) && s.length <= 22)) return 'shout';
  if (/^\(|^\*|^(psst|zzz|mm+|hm+|ugh)\b/i.test(s) || /(…|\.\.\.)$/.test(s)) return 'whisper';
  return 'talk';
}
const LOUD = { whisper: { px: 27, weight: 600, max: 300 }, talk: { px: 33, weight: 800, max: 350 }, shout: { px: 42, weight: 900, max: 400 } };
function wrap(font, text, max) {
  const lines = []; let cur = '';
  for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (widthOf(font, t) > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
// side: which way its tail leans (-1: the bubble stands to the right of the mouth and the tail goes down left, 1 the other way)
export function bubbleTex(text, loud = 'talk', side = -1) {
  const L = LOUD[loud], font = `${L.weight} ${L.px}px ${FONT}`; let lines = wrap(font, text, L.max); if (lines.length > 3) lines = wrap(font, text, L.max * 1.5).slice(0, 4);
  const lh = L.px * 1.08, tw = Math.max(...lines.map((l) => widthOf(font, l))), pad = loud === 'shout' ? 40 : 24, bw = Math.max(96, tw + pad * 2), bh = lines.length * lh + (loud === 'shout' ? 52 : 30), tail = loud === 'whisper' ? 26 : 38, m = 8;
  const w = bw + m * 2, h = bh + tail + m * 2, c = make(w, h), x = c.getContext('2d'), base = side < 0 ? m + bw * 0.24 : m + bw * 0.76, tip = [side < 0 ? m + bw * 0.1 : m + bw * 0.9, h - 4];
  x.lineJoin = 'round'; x.lineCap = 'round';
  const body = () => {
    x.beginPath();
    if (loud === 'shout') { // a burst: points round an oval, a longer one toward the mouth
      const n = Math.max(16, Math.round((bw + bh) / 26)) * 2, cx = m + bw / 2, cy = m + bh / 2; let far = -1, fd = 1e9;
      const P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = i % 2 ? 0.86 : 1 + ((i * 37) % 7) * 0.006, sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55), sy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.55); P.push([cx + sx * bw / 2 * k, cy + sy * bh / 2 * k]); if (!(i % 2)) { const d = Math.hypot(P[i][0] - base, P[i][1] - (m + bh)); if (d < fd) { fd = d; far = i; } } }
      P[far] = tip; P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath();
    } else {
      const r = Math.min(26, bh / 2 - 2), X = m, Y = m, R = m + bw, B = m + bh;
      x.moveTo(X + r, Y); x.lineTo(R - r, Y); x.quadraticCurveTo(R, Y, R, Y + r); x.lineTo(R, B - r); x.quadraticCurveTo(R, B, R - r, B);
      x.lineTo(base + 15, B); x.quadraticCurveTo(base + (side < 0 ? 4 : 13), B + tail * 0.55, tip[0], tip[1]); x.quadraticCurveTo(base - (side < 0 ? 13 : 4), B + tail * 0.35, base - 13, B); x.lineTo(X + r, B); x.quadraticCurveTo(X, B, X, B - r); x.lineTo(X, Y + r); x.quadraticCurveTo(X, Y, X + r, Y); x.closePath();
    }
  };
  x.save(); x.translate(2, 4); body(); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fill(); x.restore();
  body(); x.fillStyle = loud === 'shout' ? '#ffe08a' : loud === 'whisper' ? '#efe4cc' : INK.paper; x.fill();
  x.lineWidth = loud === 'shout' ? 6 : loud === 'whisper' ? 3 : 4.5; x.strokeStyle = INK.ink; if (loud === 'whisper') x.setLineDash([9, 8]); x.stroke(); x.setLineDash([]);
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const y0 = m + (bh - lines.length * lh) / 2 + L.px * 0.88;
  lines.forEach((l, i) => { if (loud === 'shout') { x.lineWidth = 7; x.strokeStyle = '#fff6df'; x.strokeText(l, m + bw / 2, y0 + i * lh); } x.fillStyle = loud === 'shout' ? '#b3200f' : INK.ink; x.fillText(l, m + bw / 2, y0 + i * lh); });
  const t = done(c); t.userData.tip = [tip[0] / c.width, tip[1] / c.height]; return t;
}

// one finger raised (POSLEDNJA KARTA's sign, the same as the speaker's hand), so the big label reads without its words
function finger(x, cx, cy, s, col) {
  x.save(); x.translate(cx, cy); x.scale(s / 64, s / 64); x.fillStyle = col; x.strokeStyle = INK.ink; x.lineWidth = 6; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(-20, 4); x.lineTo(-20, 26); x.quadraticCurveTo(-20, 36, -10, 36); x.lineTo(14, 36); x.quadraticCurveTo(24, 36, 24, 26); x.lineTo(24, 8); x.quadraticCurveTo(24, 0, 16, 0);
  x.lineTo(-2, 0); x.lineTo(-2, -30); x.quadraticCurveTo(-2, -38, -9, -38); x.quadraticCurveTo(-16, -38, -16, -30); x.lineTo(-16, -2); x.quadraticCurveTo(-20, 0, -20, 4); x.closePath(); x.stroke(); x.fill();
  x.beginPath(); x.moveTo(-2, 12); x.lineTo(22, 12); x.moveTo(-2, 22); x.lineTo(22, 22); x.lineWidth = 3; x.stroke(); x.restore();
}
// POSLEDNJA KARTA!: a red label with the raised finger at its left end (o.finger), its point down at whoever said it
export function plateTex(text, o = {}) {
  const font = `900 62px ${FONT}`, fw = o.finger ? 62 : 0, w = widthOf(font, text) + 76 + fw, c = make(w, 122), x = c.getContext('2d'), h = 94;
  x.fillStyle = 'rgba(0,0,0,0.42)'; labelPath(x, 5, 10, w - 10, h, 15); x.fill();
  x.beginPath(); x.moveTo(w / 2 - 22, h - 2); x.lineTo(w / 2, 119); x.lineTo(w / 2 + 22, h - 2); x.closePath(); x.fillStyle = INK.ink; x.fill();
  labelPath(x, 5, 5, w - 10, h - 3, 15); x.fillStyle = INK.red; x.fill(); x.lineWidth = 7; x.strokeStyle = INK.ink; x.stroke();
  labelPath(x, 15, 15, w - 30, h - 23, 15); x.lineWidth = 3.5; x.strokeStyle = '#ffdf9a'; x.stroke();
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = INK.ink; x.strokeText(text, w / 2 + fw / 2, 74); x.fillStyle = '#fff6df'; x.fillText(text, w / 2 + fw / 2, 74);
  if (fw) finger(x, 30 + fw / 2, 53, 56, '#ffd23a');
  return done(c);
}

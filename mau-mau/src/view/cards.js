// The 160 cards: real objects with thickness (rounded corners, cream faces with big corner marks,
// one back), all of them in ONE instanced draw call for the world and one for your own hand (drawn
// after the world with the depth cleared, so nothing ever comes between your mouse and your cards).
// Faces come from one canvas atlas; each instance says which face it shows.

import * as THREE from 'three';
import { markShared } from './gfx.js';
import { CARD_W, CARD_H, CARD_T } from './rig.js';

export const SUITS = ['S', 'H', 'D', 'C'], RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const JOKER = 52, BACK = 53, EDGE = 54;
// the face side of a card this screen may not know (the others' hands, a card in flight): blank card stock, not a second back
// (his 18 Dec 02:54: "cards that persons around me hold thats facing towards them should be blank on their side and not have the
// backside on both sides ... they read bad because they have 2 back sides")
export const BLANK = 55;
const COLS = 11, ROWS = 6, TW = 160, TH = 224;
export const faceIndex = (c) => (!c || !c.rank ? -1 : c.rank === 'JK' || c.suit === 'X' ? JOKER : SUITS.indexOf(c.suit) * 13 + RANKS.indexOf(c.rank));
const RED = '#c8141e', BLACK = '#141418';

// ------------------------------------------------------------------------------------------------
// suit symbols as paths (centred, size = height)
export function suitPath(x, s, cx, cy, size) {
  const k = size / 2;
  x.beginPath();
  if (s === 'D') { x.moveTo(cx, cy - k); x.quadraticCurveTo(cx + k * 0.35, cy - k * 0.3, cx + k * 0.78, cy); x.quadraticCurveTo(cx + k * 0.35, cy + k * 0.3, cx, cy + k); x.quadraticCurveTo(cx - k * 0.35, cy + k * 0.3, cx - k * 0.78, cy); x.quadraticCurveTo(cx - k * 0.35, cy - k * 0.3, cx, cy - k); }
  else if (s === 'H') {
    x.moveTo(cx, cy + k * 0.95);
    x.bezierCurveTo(cx - k * 0.2, cy + k * 0.6, cx - k * 1.0, cy + k * 0.15, cx - k * 0.95, cy - k * 0.38);
    x.bezierCurveTo(cx - k * 0.9, cy - k * 0.95, cx - k * 0.15, cy - k * 1.0, cx, cy - k * 0.45);
    x.bezierCurveTo(cx + k * 0.15, cy - k * 1.0, cx + k * 0.9, cy - k * 0.95, cx + k * 0.95, cy - k * 0.38);
    x.bezierCurveTo(cx + k * 1.0, cy + k * 0.15, cx + k * 0.2, cy + k * 0.6, cx, cy + k * 0.95);
  } else if (s === 'S') {
    x.moveTo(cx, cy - k * 0.98);
    x.bezierCurveTo(cx + k * 0.2, cy - k * 0.6, cx + k * 1.0, cy - k * 0.25, cx + k * 0.92, cy + k * 0.25);
    x.bezierCurveTo(cx + k * 0.85, cy + k * 0.7, cx + k * 0.25, cy + k * 0.72, cx + k * 0.06, cy + k * 0.42);
    x.quadraticCurveTo(cx + k * 0.12, cy + k * 0.8, cx + k * 0.38, cy + k * 0.98); x.lineTo(cx - k * 0.38, cy + k * 0.98);
    x.quadraticCurveTo(cx - k * 0.12, cy + k * 0.8, cx - k * 0.06, cy + k * 0.42);
    x.bezierCurveTo(cx - k * 0.25, cy + k * 0.72, cx - k * 0.85, cy + k * 0.7, cx - k * 0.92, cy + k * 0.25);
    x.bezierCurveTo(cx - k * 1.0, cy - k * 0.25, cx - k * 0.2, cy - k * 0.6, cx, cy - k * 0.98);
  } else if (s === 'C') {
    const r = k * 0.43;
    x.arc(cx, cy - k * 0.5, r, 0, Math.PI * 2); x.moveTo(cx - k * 0.42 + r, cy + k * 0.12); x.arc(cx - k * 0.46, cy + k * 0.12, r, 0, Math.PI * 2);
    x.moveTo(cx + k * 0.46 + r, cy + k * 0.12); x.arc(cx + k * 0.46, cy + k * 0.12, r, 0, Math.PI * 2);
    x.moveTo(cx - k * 0.1, cy); x.lineTo(cx + k * 0.1, cy); x.quadraticCurveTo(cx + k * 0.12, cy + k * 0.75, cx + k * 0.4, cy + k * 0.98); x.lineTo(cx - k * 0.4, cy + k * 0.98); x.quadraticCurveTo(cx - k * 0.12, cy + k * 0.75, cx - k * 0.1, cy);
  }
  x.closePath();
}
function suit(x, s, cx, cy, size, flip = false) {
  x.save(); if (flip) { x.translate(cx, cy); x.rotate(Math.PI); x.translate(-cx, -cy); }
  x.fillStyle = s === 'H' || s === 'D' ? RED : BLACK; suitPath(x, s, cx, cy, size); x.fill(); x.restore();
}
const PIPS = { // pip spots for 2..10 in a 3-column grid (x: -1 0 1, y: -1..1)
  2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]], 7: [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  8: [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [0, 0.5], [-1, 1], [1, 1]], 9: [[-1, -1], [1, -1], [-1, -0.33], [1, -0.33], [0, 0], [-1, 0.33], [1, 0.33], [-1, 1], [1, 1]],
  10: [[-1, -1], [1, -1], [0, -0.66], [-1, -0.33], [1, -0.33], [-1, 0.33], [1, 0.33], [0, 0.66], [-1, 1], [1, 1]],
};

function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// paper: a faint warm gradient from the middle to the edge, a few fibres and specks, a thin printed border
// (polish round, 17 Dec: the card faces were flat cream; these are a printed card, a little worn)
function paper(x, seed) {
  const W = TW, H = TH;
  const g = x.createRadialGradient(W * 0.46, H * 0.42, 20, W / 2, H / 2, H * 0.72);
  g.addColorStop(0, '#fbf5e4'); g.addColorStop(0.6, '#f6eed8'); g.addColorStop(1, '#eadfc2');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  let a = seed * 2654435761 >>> 0; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  x.lineWidth = 1;
  for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(120,96,56,${0.035 + rnd() * 0.04})`; const px = rnd() * W, py = rnd() * H, an = rnd() * 6.28, l = 3 + rnd() * 7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke(); }
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '90,70,40' : '255,255,250'},${0.035 + rnd() * 0.05})`; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
}
function printedBorder(x, ink) {
  const W = TW, H = TH;
  x.strokeStyle = 'rgba(110,88,56,0.30)'; x.lineWidth = 2.5; rr(x, 4, 4, W - 8, H - 8, 12); x.stroke();
  x.strokeStyle = ink; x.globalAlpha = 0.16; x.lineWidth = 1.5; rr(x, 9, 9, W - 18, H - 18, 8); x.stroke(); x.globalAlpha = 1;
}
// a court card's bust: a tile with a cartoon king, queen or jack (in the game's own goofy style), drawn in an 84 x 82 box
function bust(x, rank, ink, red) {
  const tile = rank === 'K' ? '#f4cf58' : rank === 'Q' ? '#f2a2c6' : '#86bcf0', tileD = rank === 'K' ? '#c99a1e' : rank === 'Q' ? '#c86a98' : '#4a86c8';
  const coat = red ? '#c8141e' : '#22243c', skin = '#f4cba0';
  const g = x.createLinearGradient(0, 0, 0, 82); g.addColorStop(0, tile); g.addColorStop(1, tileD);
  x.fillStyle = g; rr(x, 1, 1, 82, 80, 9); x.fill(); x.strokeStyle = ink; x.lineWidth = 2.6; x.stroke();
  x.save(); rr(x, 1, 1, 82, 80, 9); x.clip();
  // the coat, a white collar and a gold button line
  x.fillStyle = coat; x.beginPath(); x.moveTo(-4, 90); x.lineTo(-4, 78); x.quadraticCurveTo(10, 56, 31, 58); x.lineTo(53, 58); x.quadraticCurveTo(74, 56, 88, 78); x.lineTo(88, 90); x.closePath(); x.fill();
  x.fillStyle = '#fbf8ee'; x.beginPath(); x.moveTo(31, 57); x.lineTo(42, 72); x.lineTo(53, 57); x.lineTo(60, 62); x.lineTo(42, 82); x.lineTo(24, 62); x.closePath(); x.fill();
  x.fillStyle = '#f2c230'; for (const by of [73, 80]) { x.beginPath(); x.arc(42, by, 2.1, 0, 6.3); x.fill(); }
  // the head
  if (rank === 'Q') { x.fillStyle = '#7a3e1c'; for (const sx of [-1, 1]) { x.beginPath(); x.arc(42 + sx * 20, 44, 10, 0, 6.3); x.fill(); } x.beginPath(); x.ellipse(42, 32, 20, 17, 0, 0, 6.3); x.fill(); }
  x.fillStyle = skin; x.beginPath(); x.ellipse(42, 44, 17.5, 19, 0, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(60,30,10,0.55)'; x.lineWidth = 1.3; x.stroke();
  x.fillStyle = 'rgba(232,110,100,0.55)'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(42 + sx * 11.5, 52, 4.2, 3, 0, 0, 6.3); x.fill(); }
  // the googly eyes
  for (const sx of [-1, 1]) { x.fillStyle = '#fff'; x.strokeStyle = '#1a1414'; x.lineWidth = 1.3; x.beginPath(); x.arc(42 + sx * 7.2, 44, 5.2, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = '#1a1414'; x.beginPath(); x.arc(42 + sx * 7.2 + 1.2, 45, 2.5, 0, 6.3); x.fill(); }
  x.strokeStyle = '#1a1414'; x.lineWidth = 2.2; for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(42 + sx * 3.5, 36.5 - (rank === 'J' ? 0 : 0)); x.lineTo(42 + sx * 11.5, rank === 'K' ? 34 : 35.5); x.stroke(); }
  if (rank === 'K') { // a white beard and a big moustache, a crown
    x.fillStyle = '#f0f0ec'; x.strokeStyle = 'rgba(60,60,60,0.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(25, 50); x.quadraticCurveTo(24, 74, 42, 76); x.quadraticCurveTo(60, 74, 59, 50); x.quadraticCurveTo(50, 62, 42, 58); x.quadraticCurveTo(34, 62, 25, 50); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#e8e8e4'; x.beginPath(); x.ellipse(36, 56, 7.5, 3.4, -0.25, 0, 6.3); x.ellipse(48, 56, 7.5, 3.4, 0.25, 0, 6.3); x.fill();
    x.fillStyle = '#f7cf3a'; x.strokeStyle = '#1a1414'; x.lineWidth = 2; x.beginPath(); x.moveTo(24, 31); x.lineTo(22, 10); x.lineTo(32, 21); x.lineTo(42, 6); x.lineTo(52, 21); x.lineTo(62, 10); x.lineTo(60, 31); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#d81e2a'; x.beginPath(); x.arc(42, 20, 3, 0, 6.3); x.fill(); x.fillStyle = '#2a8ae0'; for (const sx of [-1, 1]) { x.beginPath(); x.arc(42 + sx * 14, 24, 2.2, 0, 6.3); x.fill(); }
  } else {
    x.strokeStyle = '#7a2a1e'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.arc(42, 53, 6, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); x.lineCap = 'butt';
    if (rank === 'Q') { x.fillStyle = '#f7cf3a'; x.strokeStyle = '#1a1414'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(27, 28); x.lineTo(28, 17); x.lineTo(35, 24); x.lineTo(42, 13); x.lineTo(49, 24); x.lineTo(56, 17); x.lineTo(57, 28); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#d81e2a'; x.beginPath(); x.arc(42, 22, 2.6, 0, 6.3); x.fill(); x.fillStyle = '#d83a2a'; x.beginPath(); x.ellipse(42, 56.5, 3.4, 1.6, 0, 0, 6.3); x.fill(); }
    else { // the jack: a jaunty cap with a feather, a thin moustache
      x.fillStyle = coat; x.strokeStyle = '#1a1414'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(23, 34); x.quadraticCurveTo(24, 12, 44, 12); x.quadraticCurveTo(60, 13, 63, 24); x.lineTo(70, 30); x.lineTo(58, 33); x.quadraticCurveTo(44, 30, 23, 34); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = '#f5d040'; x.lineWidth = 3.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(58, 17); x.quadraticCurveTo(76, 6, 78, -4); x.stroke(); x.lineCap = 'butt';
      x.strokeStyle = '#2a1a14'; x.lineWidth = 2; x.beginPath(); x.moveTo(34, 53); x.quadraticCurveTo(42, 50, 50, 53); x.stroke();
    }
  }
  x.restore();
}
const COURT = (x, rank, s, ink, red) => {
  const draw = (flip) => { x.save(); if (flip) { x.translate(TW, TH); x.rotate(Math.PI); } x.translate(72, 7); bust(x, rank, ink, red); x.restore(); };
  draw(false); draw(true);
};
// pips: the big index sits in two opposite corners, and the row between them is its two suits, so the pips live in the two
// FREE quarters (top right, and the same turned half way round at the bottom left); an odd one stands in the middle
const QUAD = { // per quarter: [u, v] in the quarter's box (76 x 78), and the pip size
  1: { sz: 42, p: [[0.5, 0.5]] }, 2: { sz: 29, p: [[0.5, 0.26], [0.5, 0.74]] }, 3: { sz: 27, p: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.75]] },
  4: { sz: 27, p: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]] }, 5: { sz: 24, p: [[0.25, 0.2], [0.75, 0.2], [0.5, 0.5], [0.25, 0.8], [0.75, 0.8]] },
};
const PIPQ = (x, n, s) => {
  const k = Math.floor(n / 2), q = QUAD[k];
  for (const flip of [false, true]) {
    x.save(); if (flip) { x.translate(TW, TH); x.rotate(Math.PI); }
    for (const [u, v] of q.p) suit(x, s, 74 + u * 76, 14 + v * 78, q.sz, flip === false ? false : false);
    x.restore();
  }
  if (n % 2) suit(x, s, TW / 2, TH / 2, 26);
};

function drawFace(x, rank, s) {
  const W = TW, H = TH, red = s === 'H' || s === 'D', ink = red ? RED : BLACK;
  paper(x, (RANKS.indexOf(rank) + 1) * 7 + SUITS.indexOf(s) * 131);
  printedBorder(x, ink);
  // the corner marks: BIG (they must read in a 40-card hand)
  const corner = (flip) => {
    x.save(); if (flip) { x.translate(W, H); x.rotate(Math.PI); }
    x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const ten = rank === '10';
    x.font = `900 ${ten ? 74 : 84}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
    if (ten) { x.save(); x.scale(0.62, 1); x.fillText('10', 40 / 0.62, 74); x.restore(); } else x.fillText(rank, 40, 76);
    suit(x, s, 40, 112, 50);
    x.restore();
  };
  if (RANKS.indexOf(rank) <= 8) { // number cards: pips (a narrow column pair and a middle line, so the big index never sits on them)
    PIPQ(x, +rank, s);
  } else if (rank === 'A') {
    for (const flip of [false, true]) { x.save(); if (flip) { x.translate(W, H); x.rotate(Math.PI); } suit(x, s, 112, 52, 66); x.restore(); }
  } else COURT(x, rank, s, ink, red);
  corner(false); corner(true);
}
function drawJoker(x) {
  const W = TW, H = TH;
  paper(x, 997); printedBorder(x, '#1e3f8f');
  // a jester: three-pointed hat with bells, a grin
  x.save(); x.translate(W / 2 - 2, H / 2 + 10); x.scale(0.82, 0.82); x.translate(-W / 2, -H / 2);
  const cx = W / 2 + 12, cy = H / 2 + 18;
  const cols = ['#d81e2a', '#1e7ad8', '#20a040'];
  for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9; x.fillStyle = cols[i]; x.beginPath(); x.moveTo(cx - 30 + i * 30 - 14, cy - 18); x.quadraticCurveTo(cx + Math.sin(a) * 50, cy - 70, cx + Math.sin(a) * 62, cy - 50 - Math.cos(a) * 18); x.lineTo(cx - 30 + i * 30 + 14, cy - 18); x.closePath(); x.fill(); x.strokeStyle = '#141418'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#f2c230'; x.beginPath(); x.arc(cx + Math.sin(a) * 62, cy - 50 - Math.cos(a) * 18, 8, 0, Math.PI * 2); x.fill(); x.stroke(); }
  x.fillStyle = '#f2d0b0'; x.beginPath(); x.arc(cx, cy + 8, 30, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(60,30,10,0.55)'; x.lineWidth = 1.6; x.stroke();
  x.fillStyle = 'rgba(232,110,100,0.5)'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(cx + sx * 19, cy + 14, 6, 4, 0, 0, 6.3); x.fill(); }
  for (const sx of [-1, 1]) { x.fillStyle = '#fff'; x.strokeStyle = '#141418'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx + sx * 11, cy, 7, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = BLACK; x.beginPath(); x.arc(cx + sx * 11 + 1.5, cy + 1.2, 3.4, 0, 6.3); x.fill(); }
  x.strokeStyle = '#a01020'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy + 10, 17, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  x.fillStyle = '#d81e2a'; x.beginPath(); x.arc(cx, cy + 9, 5, 0, Math.PI * 2); x.fill();
  x.restore();
  // corners: JOKER down the side, in colours
  x.textAlign = 'center'; x.font = '900 30px "Arial Black", Arial, sans-serif';
  'JOKER'.split('').forEach((ch, i) => { x.fillStyle = cols[i % 3]; x.fillText(ch, 24, 36 + i * 30); });
  x.save(); x.translate(W, H); x.rotate(Math.PI); 'JOKER'.split('').forEach((ch, i) => { x.fillStyle = cols[i % 3]; x.fillText(ch, 24, 36 + i * 30); }); x.restore();
}
// an unknown card's face: the face's own cream stock and its fine inner rule, nothing printed on it
function drawBlank(x) {
  const W = TW, H = TH;
  const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.7); g.addColorStop(0, '#fbf8ef'); g.addColorStop(1, '#efe8d6');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(150,135,105,0.35)'; x.lineWidth = 1.6; rr(x, 9, 9, W - 18, H - 18, 9); x.stroke();
}
function drawBack(x) {
  const W = TW, H = TH;
  // a cream edge, a blue field with a fine diamond lattice, a double rule, corner stars, a medallion with the M M
  const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.7); g.addColorStop(0, '#f8f2e2'); g.addColorStop(1, '#ebe1c6');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const f = x.createLinearGradient(0, 0, W, H); f.addColorStop(0, '#2a62b8'); f.addColorStop(0.5, '#1d4c9c'); f.addColorStop(1, '#173e82');
  x.fillStyle = f; rr(x, 10, 10, W - 20, H - 20, 10); x.fill();
  x.save(); rr(x, 10, 10, W - 20, H - 20, 10); x.clip();
  x.strokeStyle = 'rgba(255,255,255,0.30)'; x.lineWidth = 2;
  for (let i = -12; i < 20; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + H, H); x.stroke(); x.beginPath(); x.moveTo(i * 16 + H, 0); x.lineTo(i * 16, H); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,0.20)'; for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) { const px = 8 + i * 16 + (j % 2 ? 8 : 0), py = 6 + j * 16; x.beginPath(); x.arc(px, py, 1.6, 0, 6.3); x.fill(); }
  x.restore();
  x.strokeStyle = '#f4efe2'; x.lineWidth = 3.5; rr(x, 17, 17, W - 34, H - 34, 8); x.stroke();
  x.strokeStyle = 'rgba(244,239,226,0.7)'; x.lineWidth = 1.4; rr(x, 22, 22, W - 44, H - 44, 6); x.stroke();
  // corner stars
  x.fillStyle = '#f4efe2'; for (const [px, py] of [[34, 34], [W - 34, 34], [34, H - 34], [W - 34, H - 34]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3.6 : 8; x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } x.closePath(); x.fill(); }
  // the medallion
  x.fillStyle = '#c99a1e'; x.beginPath(); x.ellipse(W / 2, H / 2, 40, 48, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#f4efe2'; x.beginPath(); x.ellipse(W / 2, H / 2, 36, 44, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#1d4c9c'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(W / 2, H / 2, 31, 39, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#c8141e'; x.font = '900 34px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('M', W / 2, H / 2 - 10); x.fillStyle = '#1d4c9c'; x.fillText('M', W / 2, H / 2 + 16);
}

let ATLAS = null;
export function cardAtlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = COLS * TW; c.height = ROWS * TH;
  const x = c.getContext('2d');
  const at = (i, f) => { x.save(); x.translate((i % COLS) * TW, Math.floor(i / COLS) * TH); x.beginPath(); x.rect(0, 0, TW, TH); x.clip(); f(); x.restore(); };
  for (let si = 0; si < 4; si++) for (let ri = 0; ri < 13; ri++) at(si * 13 + ri, () => drawFace(x, RANKS[ri], SUITS[si]));
  at(JOKER, () => drawJoker(x)); at(BACK, () => drawBack(x));
  at(EDGE, () => { x.fillStyle = '#e8e0cc'; x.fillRect(0, 0, TW, TH); });
  at(BLANK, () => drawBlank(x));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  ATLAS = markShared(t); ATLAS.userData.canvas = c;
  return ATLAS;
}

// ------------------------------------------------------------------------------------------------
// one card's geometry: a rounded slab, face +y, top +z. aSide: 0 face, 1 back, 2 edge.
let CARD_GEO = null;
export function cardGeo() {
  if (CARD_GEO) return CARD_GEO;
  const w = CARD_W / 2, h = CARD_H / 2, r = 0.008, seg = 4, t = CARD_T / 2;
  const ring = [];
  for (const [cx, cz, a0] of [[w - r, h - r, 0], [-w + r, h - r, Math.PI / 2], [-w + r, -h + r, Math.PI], [w - r, -h + r, Math.PI * 1.5]]) {
    for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; ring.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  }
  const pos = [], nor = [], uv = [], side = [], idx = [];
  const n = ring.length;
  for (const [face, y, ny] of [[0, t, 1], [1, -t, -1]]) {
    const base = pos.length / 3;
    pos.push(0, y, 0); nor.push(0, ny, 0); uv.push(0.5, 0.5); side.push(face);
    for (const [x, z] of ring) { pos.push(x, y, z); nor.push(0, ny, 0); uv.push(face === 0 ? 0.5 - x / CARD_W : 0.5 + x / CARD_W, 0.5 + z / CARD_H); side.push(face); }
    for (let i = 0; i < n; i++) { const a = base + 1 + i, b = base + 1 + (i + 1) % n; if (face === 0) idx.push(base, b, a); else idx.push(base, a, b); }
  }
  const base = pos.length / 3;
  for (let i = 0; i < n; i++) {
    const [x, z] = ring[i], [x2, z2] = ring[(i + 1) % n]; const nx = z2 - z, nz = -(x2 - x), l = Math.hypot(nx, nz) || 1;
    pos.push(x, t, z, x, -t, z); nor.push(nx / l, 0, nz / l, nx / l, 0, nz / l); uv.push(0.5, 0.5, 0.5, 0.5); side.push(2, 2);
  }
  for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  CARD_GEO = g;
  return g;
}

function cardMaterial(overlay) {
  const m = new THREE.MeshLambertMaterial({ map: cardAtlas(), color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aSide;\nattribute float aFace;\nattribute float aTint;\nvarying float vTint;\nvarying float vSide;\nvarying float vInst;\nvarying vec2 vCardUv;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vCardUv = uv; vSide = aSide; vInst = float(gl_InstanceID);
      #ifdef USE_MAP
        float tile = aSide < 0.5 ? (aFace < 0.0 ? ${BLANK}.0 : aFace) : (aSide < 1.5 ? ${BACK}.0 : ${EDGE}.0);
        float col = mod(tile, ${COLS}.0), row = floor(tile / ${COLS}.0);
        vec2 q = aSide < 1.5 ? uv : vec2(0.5);
        vMapUv = vec2((col + 0.012 + q.x * 0.976) / ${COLS}.0, 1.0 - (row + 0.012 + (1.0 - q.y) * 0.976) / ${ROWS}.0);
      #endif
      vTint = aTint;`);
    sh.fragmentShader = 'varying float vTint;\nvarying float vSide;\nvarying float vInst;\nvarying vec2 vCardUv;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ // (polish round) a little sheen on the printed face (a card catches the light as it tilts), the cut edge a touch greyer\n        vec3 cL = normalize(vec3(0.28, 0.72, 0.62));\n        float cd = max(dot(normal, cL), 0.0);\n        outgoingLight += vec3(1.0, 0.96, 0.88) * (vSide < 1.5 ? pow(cd, 36.0) * 0.16 + pow(cd, 7.0) * 0.02 : 0.0);\n        float cH = fract(sin(vInst * 12.9898) * 43758.5453);\n        if (vSide > 1.5) outgoingLight *= 0.8 + 0.2 * cH;\n        else outgoingLight *= 0.975 + 0.05 * cH;\n        // (fix round) a card turned down to the cloth is lit by the cloth: never darker than this much of its own colour (a near fan's backs went a dark green blade)\n        outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.36);\n      }\n      #include <opaque_fragment>`).replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 0.86, 0.55), max(vTint, 0.0));
      // a negative tint: a soft red edge (your held card: the others can see it)
      float edgeD = min(min(vCardUv.x, 1.0 - vCardUv.x), min(vCardUv.y, 1.0 - vCardUv.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.12, 0.1), max(-vTint, 0.0) * (1.0 - smoothstep(0.04, 0.12, edgeD)));`);
  };
  m.customProgramCacheKey = () => 'mm-card' + (overlay ? 'o' : 'w');
  return m;
}

// ------------------------------------------------------------------------------------------------
// the 160, drawn: world[id] and overlay[id] instances; a card is visible in exactly one of them
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export class CardSet {
  constructor(scene, overlayScene) {
    const N = 160;
    const g = cardGeo().clone();
    this.faceA = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-1), 1); this.faceA.setUsage(THREE.DynamicDrawUsage);
    this.tintA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); this.tintA.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aFace', this.faceA); g.setAttribute('aTint', this.tintA);
    this.world = new THREE.InstancedMesh(g, cardMaterial(false), N); this.world.frustumCulled = false; this.world.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.over = new THREE.InstancedMesh(g, cardMaterial(true), N); this.over.frustumCulled = false; this.over.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.world); overlayScene.add(this.over);
    this.M = Array.from({ length: N }, () => new THREE.Matrix4());
    this.layer = new Uint8Array(N); // 0 world, 1 overlay, 2 hidden
    this.face = new Int16Array(N).fill(-1);
    for (let i = 0; i < N; i++) { this.world.setMatrixAt(i, ZERO); this.over.setMatrixAt(i, ZERO); }
  }
  setFace(id, f) { if (this.face[id] !== f) { this.face[id] = f; this.faceA.setX(id, f); this.faceA.needsUpdate = true; } }
  setTint(id, t) { if (this.tintA.getX(id) !== t) { this.tintA.setX(id, t); this.tintA.needsUpdate = true; } }
  commit() {
    for (let i = 0; i < 160; i++) {
      const L = this.layer[i];
      this.world.setMatrixAt(i, L === 0 ? this.M[i] : ZERO);
      this.over.setMatrixAt(i, L === 1 ? this.M[i] : ZERO);
    }
    this.world.instanceMatrix.needsUpdate = true; this.over.instanceMatrix.needsUpdate = true;
  }
}

// a card lying on the table: flat, face up (or down), turned by rot about the vertical
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
// cards lying on the table are drawn a quarter bigger than the ones in hands (they must read from
// across the table; CONTRACT.md's 0.09 x 0.126 stays the engine's size for drops)
export const TABLE_SCALE = 2.0; // a card on the pile 100 px wide at 1280x720 from the wider camera
const _ts = new THREE.Vector3(TABLE_SCALE, 1, TABLE_SCALE);
export function flatMatrix(out, x, y, z, rot, faceDown = false, tiltX = 0, tiltZ = 0, scale = true) {
  _e.set(tiltX, rot, (faceDown ? Math.PI : 0) + tiltZ, 'YXZ'); _q.setFromEuler(_e);
  return out.compose(_p.set(x, y, z), _q, scale && scale.isVector3 ? scale : scale ? _ts : _s);
}
// card-local to fan-local: x_c -> -x, y_c -> +z, z_c -> +y
export const FAN_C = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));

// THE CARDS' PICTURES (the looks round, 22 Dec): every face drawn anew in the game's own style, in a 160 x 224 box (cards.js paints them into its atlas).
// The corner marks stay exactly where and as big as they were (test/fan-check.mjs measures them: they must read in a 40-card hand). Between them:
//   - twelve court cards, each somebody else (COURT): the suits are four crowds, spades the night's, hearts the lovers, diamonds the money, clubs the village;
//     the tile behind them still says the rank from across the table (king gold, queen pink, jack blue);
//   - four aces that are each a thing of their own: a spade with a grin, a tattooed heart, a cut stone, a lucky wheel;
//   - a joker with crossed eyes and Vule's seven in his hand; and on every seven one pip that looks back at you (Vule is 7).
export const RED = '#c8141e', BLACK = '#141418';
export const W = 160, H = 224;
const TAU = Math.PI * 2, F = '"Arial Black", "Helvetica Neue", Arial, sans-serif', INK = '#1c1210';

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
const colOf = (s) => (s === 'H' || s === 'D' ? RED : BLACK);
const suit = (x, s, cx, cy, size, c = colOf(s)) => { x.fillStyle = c; suitPath(x, s, cx, cy, size); x.fill(); };

// ---- a pen: filled shapes with the same dark outline, so every face is one hand's work
const fill = (x, c, line = INK, w = 2) => { x.fillStyle = c; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = w; x.lineJoin = 'round'; x.stroke(); } };
const oval = (x, cx, cy, rx, ry, c, line = null, w = 2, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); fill(x, c, line, w); };
const poly = (x, p, c, line = INK, w = 2) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); fill(x, c, line, w); };
// a closed soft shape through points (each pair's middle joined by a curve)
const soft = (x, p, c, line = INK, w = 2) => { const n = p.length, m = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; x.beginPath(); x.moveTo(...m(0)); for (let i = 1; i <= n; i++) x.quadraticCurveTo(...p[i % n], ...m(i)); x.closePath(); fill(x, c, line, w); };
const line = (x, p, c = INK, w = 2) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); p.forEach((q, i) => (i ? (q.length === 4 ? x.quadraticCurveTo(...q) : x.lineTo(...q)) : x.moveTo(...q))); x.stroke(); };
const eye = (x, cx, cy, r, lx = 0.2, ly = 0.15, lid = 0, lidC = null) => { oval(x, cx, cy, r, r, '#fff', INK, 1.6); oval(x, cx + lx * r, cy + ly * r, r * 0.48, r * 0.48, INK); oval(x, cx + lx * r - r * 0.16, cy + ly * r - r * 0.18, r * 0.16, r * 0.16, '#fff'); if (lid) { x.save(); x.beginPath(); x.arc(cx, cy, r + 0.6, 0, TAU); x.clip(); x.fillStyle = lidC; x.fillRect(cx - r - 1, cy - r - 1, 2 * r + 2, 2 * r * lid + 1); x.restore(); line(x, [[cx - r, cy - r + 2 * r * lid], [cx + r, cy - r + 2 * r * lid]], INK, 1.6); } };
const eyes = (x, y, o = {}) => { for (const s of [-1, 1]) eye(x, 42 + s * (o.d || 7.4), y, o.r || 5.6, o.cross ? -s * 0.4 : o.lx ?? 0.2, o.ly ?? 0.15, o.lid || 0, o.lidC); };
const brows = (x, y, tilt, w = 3, c = INK, d = 7.4) => { for (const s of [-1, 1]) line(x, [[42 + s * (d - 5), y + tilt], [42 + s * (d + 5.5), y - tilt]], c, w); };
const blush = (x, y = 53, c = 'rgba(230,90,80,0.55)') => { for (const s of [-1, 1]) oval(x, 42 + s * 12.5, y, 4.2, 2.8, c); };
const crown = (x, cx, y, w, h, c = '#ffd23a', gem = '#d81e2a') => { const l = cx - w / 2, r = cx + w / 2; poly(x, [[l, y], [l - 2, y - h * 0.8], [l + w * 0.24, y - h * 0.38], [cx, y - h], [r - w * 0.24, y - h * 0.38], [r + 2, y - h * 0.8], [r, y]], c); line(x, [[l + 2, y - 3], [r - 2, y - 3]], '#b87a10', 2); for (const [q, g] of [[l - 2, y - h * 0.8], [cx, y - h], [r + 2, y - h * 0.8]]) oval(x, q, g, 2.3, 2.3, '#fff3b0', INK, 1.2); oval(x, cx, y - h * 0.42, 2.8, 2.8, gem, INK, 1); };
const head = (x, skin, w = 17, h = 19, cy = 45) => { for (const s of [-1, 1]) oval(x, 42 + s * (w + 0.5), cy + 1, 3.6, 5, skin, INK, 1.6); oval(x, 42, cy, w, h, skin, INK, 2); };
const coat = (x, c, trim = null) => { x.beginPath(); x.moveTo(-6, 92); x.lineTo(-4, 80); x.quadraticCurveTo(8, 60, 31, 60); x.lineTo(53, 60); x.quadraticCurveTo(76, 60, 88, 80); x.lineTo(90, 92); x.closePath(); fill(x, c); if (trim) line(x, [[10, 90], [16, 70], [30, 61]], trim, 3); if (trim) line(x, [[74, 90], [68, 70], [54, 61]], trim, 3); };
const heartAt = (x, cx, cy, s, c, l = INK) => { suitPath(x, 'H', cx, cy, s); fill(x, c, l, 1.3); };

// ------------------------------------------------------------------------------------------------ the twelve, each in an 84 x 82 box (the head at 42, 45)
const COURT = {
  // the night
  KS(x) { // Gazda: he owns the place and it is always dark enough for his glasses
    coat(x, '#1e2038', '#e8b830'); poly(x, [[30, 60], [42, 80], [54, 60]], '#fbf8ee'); line(x, [[34, 64], [42, 74, 50, 64]], '#ffd23a', 3.4);
    head(x, '#d89a6a'); soft(x, [[24, 46], [23, 62], [32, 73], [42, 76], [52, 73], [61, 62], [60, 46], [52, 55], [42, 53], [32, 55]], '#18141c'); soft(x, [[33, 57], [42, 55], [51, 57], [48, 64], [42, 65], [36, 64]], '#fff', INK, 1.6); line(x, [[42, 57], [42, 64]], INK, 1); poly(x, [[37, 57.5], [41, 57], [41, 63.6], [38, 63]], '#ffc82a', INK, 1);
    for (const s of [-1, 1]) soft(x, [[42 + s * 1, 38], [42 + s * 17, 37], [42 + s * 16, 49], [42 + s * 4, 49]], '#0c0c12', '#e8b830', 1.8); line(x, [[41, 39], [43, 39]], '#e8b830', 2.4); for (const s of [0, 1]) line(x, [[30 + s * 16, 41], [34 + s * 16, 45]], 'rgba(255,255,255,0.7)', 2); oval(x, 42, 51.5, 4.4, 3.4, '#c88254', INK, 1.4); crown(x, 42, 31, 36, 21, '#ffd23a', '#2a2a48');
  },
  QS(x) { // Baba: a black scarf, one tooth, sees everything
    coat(x, '#22202e'); soft(x, [[17, 38], [20, 20], [42, 12], [64, 20], [67, 38], [66, 62], [54, 76], [42, 80], [30, 76], [18, 62]], '#2a2638'); for (const [a, b] of [[24, 27], [33, 18], [51, 18], [60, 27], [22, 60], [62, 60]]) { oval(x, a, b, 2.6, 2.6, '#e0405a'); oval(x, a, b, 1, 1, '#ffd23a'); }
    oval(x, 42, 46, 16, 18.5, '#eab890', INK, 2); eyes(x, 42, { r: 5.2, lx: 0.5, ly: 0.1, lid: 0.42, lidC: '#d8a078' }); brows(x, 35, -1.8, 2.4, '#8a8a92'); soft(x, [[39, 44], [45, 44], [49, 53], [42, 56], [37, 53]], '#dc9a70', INK, 1.5); oval(x, 50, 55, 1.6, 1.6, '#7a4a30');
    for (const s of [-1, 1]) { line(x, [[42 + s * 12, 48], [42 + s * 9, 50]], '#b87a58', 1.4); line(x, [[42 + s * 8, 57], [42 + s * 10, 62]], '#b87a58', 1.4); } soft(x, [[34, 59], [42, 57], [51, 59], [42, 65]], '#5a1a1a', INK, 1.5); poly(x, [[42, 58.5], [46, 58.5], [45.6, 62.6], [42.6, 62.6]], '#fff', INK, 0.9);
    poly(x, [[36, 76], [42, 72], [48, 76], [54, 86], [42, 80], [30, 86]], '#2a2638'); crown(x, 42, 20, 22, 14, '#e8e8f4', '#7a3ac8');
  },
  JS(x) { // the one who comes home when others go to work
    coat(x, '#2c2c40'); soft(x, [[16, 44], [18, 18], [42, 8], [66, 18], [68, 44], [62, 66], [50, 76], [34, 76], [22, 66]], '#34344e'); soft(x, [[24, 40], [27, 26], [42, 21], [57, 26], [60, 40], [56, 60], [42, 68], [28, 60]], '#15151f', null);
    oval(x, 42, 47, 15.5, 17.5, '#f0c4a0', INK, 2); poly(x, [[27, 38], [32, 27], [44, 25], [56, 32], [57, 39], [48, 34], [44, 39], [37, 33], [33, 40]], '#141420'); for (const s of [-1, 1]) oval(x, 42 + s * 7.4, 50, 6, 3.4, 'rgba(110,70,140,0.55)'); eyes(x, 45, { r: 5.4, lx: -0.1, ly: 0.2, lid: 0.5, lidC: '#e0ac88' });
    line(x, [[42, 48], [44, 53], [41, 54]], INK, 1.6); line(x, [[36, 60], [44, 59], [49, 57]], INK, 2.2); line(x, [[45, 59], [62, 54]], '#e8c078', 2.2); x.save(); x.translate(53, 54); x.rotate(0.5); x.fillStyle = '#f6dcb0'; x.fillRect(-5, -2, 10, 4); x.strokeStyle = INK; x.lineWidth = 1; x.strokeRect(-5, -2, 10, 4); x.restore(); line(x, [[34, 72], [33, 84]], '#f4f4f4', 2.4); line(x, [[50, 72], [51, 84]], '#f4f4f4', 2.4);
  },
  // the lovers
  KH(x) { // the wedding singer
    coat(x, '#c8141e', '#fff'); poly(x, [[30, 60], [42, 82], [54, 60]], '#f2c09a'); line(x, [[36, 66], [38, 70]], '#5a2a14', 1.4); line(x, [[45, 66], [44, 71]], '#5a2a14', 1.4); for (const s of [-1, 1]) poly(x, [[42 + s * 12, 58], [42 + s * 28, 66], [42 + s * 16, 80]], '#ffffff');
    head(x, '#f2c09a'); for (const s of [-1, 1]) soft(x, [[42 + s * 18, 32], [42 + s * 13, 40], [42 + s * 12, 55], [42 + s * 18, 58]], '#23120c'); soft(x, [[23, 40], [18, 22], [26, 6], [46, 2], [66, 10], [66, 26], [60, 38], [54, 30], [38, 34]], '#23120c'); line(x, [[28, 22], [40, 10, 58, 16]], '#6a4030', 3); line(x, [[32, 28], [44, 18, 60, 24]], '#6a4030', 2);
    eye(x, 34.6, 44, 5.6, 0.2, 0.1, 0.3, '#e0a880'); line(x, [[45, 44], [50, 41, 55, 45]], INK, 2.4); brows(x, 35.5, -1.2, 3.2, '#23120c'); oval(x, 42, 51, 4, 3, '#dc9c74', INK, 1.4); soft(x, [[33, 56], [42, 58], [52, 54], [47, 65], [39, 65]], '#7a1420', INK, 1.6); x.fillStyle = '#fff'; x.fillRect(37, 57.6, 11, 3); crown(x, 51, 16, 20, 12);
    line(x, [[66, 82], [58, 64]], '#8a8a94', 5); oval(x, 57, 61, 6.4, 6.4, '#50505c', INK, 1.8); oval(x, 55, 59, 2, 2, '#c0c0cc');
  },
  QH(x) { // everybody's fatal mistake
    for (const [a, b, r] of [[16, 34, 13], [13, 54, 13], [22, 70, 12], [68, 34, 13], [71, 54, 13], [62, 70, 12], [28, 18, 13], [56, 18, 13], [42, 14, 13]]) oval(x, a, b, r, r, '#e8501c', INK, 1.8); coat(x, '#d81e3a'); poly(x, [[24, 61], [42, 84], [60, 61], [42, 68]], '#fbd0b0', null); oval(x, 42, 40, 25, 26, '#e8501c');
    head(x, '#fbd0b0', 16, 18.5); eyes(x, 43, { r: 5.8, lx: 0.1, ly: 0, lid: 0.38, lidC: '#8a5ad8' }); for (const s of [-1, 1]) for (const q of [0, 1, 2]) line(x, [[42 + s * (10 + q * 1.6), 40 + q], [42 + s * (13 + q * 2.4), 35.5 + q * 1.8]], INK, 1.7); brows(x, 32.5, 0.6, 2, '#8a2a10', 8); blush(x, 52, 'rgba(240,70,90,0.5)'); oval(x, 52.5, 56, 1.3, 1.3, INK); line(x, [[41, 50], [43.5, 51]], '#b87a58', 1.6);
    heartAt(x, 42, 58.5, 11, '#e0102a'); line(x, [[37, 57.5], [42, 59.5, 47, 57.5]], '#7a0010', 1.4); crown(x, 42, 25, 27, 15, '#ffd23a', '#e0102a');
  },
  JH(x) { // in love, with whom changes weekly
    coat(x, '#e23a50', '#ffd0d8'); poly(x, [[34, 60], [42, 70], [50, 60]], '#fff'); head(x, '#fbd3b2'); soft(x, [[22, 46], [20, 26], [32, 14], [52, 14], [64, 26], [62, 46], [58, 34], [42, 30], [26, 34]], '#f2c84a'); line(x, [[32, 20], [30, 30]], '#c8962a', 1.6); line(x, [[44, 17], [44, 29]], '#c8962a', 1.6); line(x, [[55, 21], [56, 31]], '#c8962a', 1.6);
    for (const s of [-1, 1]) heartAt(x, 42 + s * 8, 43, 15, '#ff2038'); for (const s of [-1, 1]) oval(x, 39 + s * 8, 40, 1.6, 2, '#fff'); oval(x, 42, 51, 3, 2.4, '#e8a888', INK, 1.3); soft(x, [[33, 55], [42, 57], [51, 55], [47, 66], [37, 66]], '#7a1420', INK, 1.6); oval(x, 43, 63, 4.6, 2.6, '#f07080'); line(x, [[49, 60], [50, 66]], '#8ad0ff', 2.4);
    x.save(); x.translate(56, 54); x.rotate(-0.4); heartAt(x, 0, 0, 6, '#e0102a', null); x.restore(); soft(x, [[20, 22], [26, 9], [46, 5], [60, 12], [68, 24], [42, 20]], '#c8141e'); line(x, [[58, 13], [70, 4, 76, -4]], '#ffffff', 4); heartAt(x, 12, 20, 11, '#ff5a70', null); heartAt(x, 72, 34, 8, '#ff5a70', null);
  },
  // the money
  KD(x) { // the tycoon: a monocle, three chins, a cigar bigger than the conversation
    coat(x, '#3a2a5a', '#ffd23a'); poly(x, [[28, 62], [42, 84], [56, 62]], '#fff'); poly(x, [[34, 67], [42, 71], [50, 67], [50, 76], [42, 72], [34, 76]], '#d81e2a'); oval(x, 42, 58, 21, 13, '#f4b896', INK, 2); head(x, '#f8c4a2', 19, 19, 44); line(x, [[28, 61], [42, 67, 56, 61]], '#c07a5a', 1.8);
    for (const s of [-1, 1]) line(x, [[42 + s * 18, 34], [42 + s * 22, 36], [42 + s * 20, 40]], '#b8b8b8', 3); line(x, [[35, 24], [38, 28, 36, 31]], '#fff', 2.4); eye(x, 34, 43, 5, 0.3, 0.1, 0.4, '#e8b08c'); eye(x, 51, 43, 7.6, 0, 0.1); x.beginPath(); x.arc(51, 43, 8.8, 0, TAU); x.strokeStyle = '#e8b020'; x.lineWidth = 2.8; x.stroke(); line(x, [[58, 49], [62, 60], [60, 72]], '#e8b020', 1.5); brows(x, 32.5, 1, 3, '#a8a8a8', 8.6); oval(x, 41, 51, 5.4, 4.2, '#ee9c78', INK, 1.5); line(x, [[33, 59], [44, 60]], INK, 2.4);
    line(x, [[36, 60], [18, 66]], INK, 8.4); line(x, [[36, 60], [18, 66]], '#7a4420', 5.8); line(x, [[20, 65.4], [17, 66.4]], '#ff7a20', 5.8); line(x, [[14, 62], [10, 54, 16, 48]], 'rgba(255,255,255,0.85)', 2.6); crown(x, 42, 27, 25, 16, '#ffe05a', '#2aa0e8');
  },
  QD(x) { // the diva: a turban, a stone in it, no autographs
    coat(x, '#e88a1a', '#fff2a0'); poly(x, [[30, 61], [42, 74], [54, 61]], '#c88a5e', null); head(x, '#c88a5e', 16, 18.5, 47); soft(x, [[20, 40], [16, 24], [28, 8], [44, 3], [60, 10], [68, 26], [64, 40], [42, 33]], '#e0389a'); line(x, [[22, 34], [36, 12, 58, 12]], '#a01a68', 2); line(x, [[26, 37], [44, 20, 64, 24]], '#a01a68', 2); line(x, [[62, 36], [50, 18, 30, 12]], '#a01a68', 2);
    suitPath(x, 'D', 42, 23, 19); fill(x, '#7ae8ff', INK, 1.8); line(x, [[38.5, 22], [42, 16]], '#fff', 1.8); for (const s of [-1, 1]) soft(x, [[42 + s * 1.5, 41], [42 + s * 14, 36], [42 + s * 20, 35], [42 + s * 15, 50], [42 + s * 5, 51]], '#1a1030', '#ffd23a', 1.8); line(x, [[29, 42], [34, 47]], 'rgba(255,255,255,0.75)', 2.2); line(x, [[48, 42], [52, 47]], 'rgba(255,255,255,0.75)', 2.2);
    line(x, [[42, 50], [44, 54], [41, 55]], '#7a4a2a', 1.6); soft(x, [[36, 60], [40, 57], [42, 58.5], [44, 57], [49, 60], [42, 65]], '#d01040', INK, 1.4); line(x, [[37, 60.4], [48, 60.4]], '#5a0018', 1.2); for (const s of [-1, 1]) { line(x, [[42 + s * 18, 52], [42 + s * 18.5, 58]], '#ffd23a', 2); suitPath(x, 'D', 42 + s * 18.8, 63, 12); fill(x, '#7ae8ff', INK, 1.3); }
  },
  JD(x) { // the gambler: owes everyone at this table
    coat(x, '#f4efe2'); for (const s of [-1, 1]) line(x, [[42 + s * 14, 61], [42 + s * 18, 90]], '#c8141e', 4); poly(x, [[32, 61], [42, 66], [52, 61], [52, 70], [42, 66], [32, 70]], '#1a1a1a'); head(x, '#f0c29a'); soft(x, [[25, 34], [26, 18], [42, 11], [58, 18], [59, 34], [42, 26]], '#5a3218'); line(x, [[34, 16], [38, 24]], '#8a5a30', 2); line(x, [[44, 14], [46, 23]], '#8a5a30', 2);
    eyes(x, 45, { r: 5.4, lx: 0.55, ly: 0, lid: 0.25, lidC: '#d8a47c' }); soft(x, [[21, 36], [28, 28], [56, 28], [66, 36], [70, 42], [42, 36], [14, 42]], 'rgba(30,170,80,0.94)'); line(x, [[24, 35], [42, 31, 62, 35]], '#a8f0b8', 1.8); oval(x, 43, 53, 4, 3, '#dc9c74', INK, 1.4); line(x, [[34, 57], [42, 55.5], [50, 57]], '#3a1a0c', 2.6); line(x, [[37, 62], [47, 62.6, 53, 58]], INK, 2.2);
    x.save(); x.translate(64, 26); x.rotate(0.3); x.beginPath(); x.roundRect(-6, -9, 12, 17, 2); fill(x, '#fff', INK, 1.4); suit(x, 'D', 0, 0, 10); x.restore(); x.save(); x.translate(14, 66); x.rotate(-0.3); x.beginPath(); x.roundRect(-8, -8, 16, 16, 3); fill(x, '#fff', INK, 1.8); for (const [a, b] of [[-4, -4], [4, 4], [0, 0], [4, -4], [-4, 4]]) oval(x, a, b, 1.7, 1.7, '#c8141e'); x.restore();
  },
  // the village
  KC(x) { // the head of the household: the moustache arrives first
    coat(x, '#3a6a34'); poly(x, [[31, 60], [42, 82], [53, 60]], '#fbf3dc'); for (const s of [-1, 1]) { line(x, [[42 + s * 13, 61], [42 + s * 16, 88]], '#7a4a20', 4); } for (const y of [68, 76]) oval(x, 42, y, 1.8, 1.8, '#c8141e'); head(x, '#eab088', 18, 19); poly(x, [[22, 34], [25, 14], [34, 19], [42, 16], [50, 19], [59, 14], [62, 34], [42, 29]], '#5c6a44'); line(x, [[42, 17], [42, 29]], '#3a4428', 1.8); line(x, [[26, 30], [42, 25, 58, 30]], '#3a4428', 1.6);
    eyes(x, 43, { r: 5.2, lx: 0, ly: 0.1 }); brows(x, 35, 0.8, 5, '#b04a10', 8); oval(x, 42, 51, 6, 5, '#e07a5a', INK, 1.7); oval(x, 40, 49.6, 1.6, 1.3, '#ffc8b0'); soft(x, [[42, 54], [32, 52], [20, 58], [8, 52], [10, 64], [24, 69], [36, 65], [42, 61], [48, 65], [60, 69], [74, 64], [76, 52], [64, 58], [52, 52]], '#d8661a'); line(x, [[38, 58], [22, 64]], '#8a3a0a', 1.6); line(x, [[46, 58], [62, 64]], '#8a3a0a', 1.6); crown(x, 42, 19, 24, 14, '#ffd23a', '#2a8a3a');
    line(x, [[74, 80], [70, 60]], '#c89a30', 2); for (const k of [0, 1, 2, 3]) for (const s of [-1, 1]) oval(x, 70 + s * 2.6 - k * 0.9, 60 - k * 4.4, 1.8, 3, '#f0c040', '#a87a18', 0.9, s * 0.5);
  },
  QC(x) { // the bride everyone's mother has picked
    coat(x, '#fbf6e8', '#c8141e'); for (const s of [-1, 1]) for (const [k, q] of [[0, 54], [1, 63], [2, 72], [3, 80]]) oval(x, 42 + s * (21 + (k % 2) * 1.6), q, 6.4, 6, '#f0c040', INK, 1.6); for (const s of [-1, 1]) poly(x, [[42 + s * 16, 80], [42 + s * 28, 76], [42 + s * 28, 86], [42 + s * 16, 90]], '#d81e2a'); oval(x, 42, 38, 22, 24, '#f0c040', INK, 2);
    head(x, '#fcd2b0', 16.5, 18.5); soft(x, [[24, 38], [30, 24], [42, 22], [42, 30], [30, 38]], '#f0c040', INK, 1.5); soft(x, [[60, 38], [54, 24], [42, 22], [42, 30], [54, 38]], '#f0c040', INK, 1.5); eyes(x, 44, { r: 5.8, lx: 0, ly: -0.05 }); blush(x, 53, 'rgba(240,80,80,0.65)'); for (const [a, b] of [[36, 51], [48, 51], [33, 53], [51, 53]]) oval(x, a, b, 0.9, 0.9, '#b86a40'); oval(x, 42, 51.5, 3, 2.3, '#eaa684', INK, 1.3); soft(x, [[33, 56], [42, 57], [51, 56], [42, 67]], '#8a1a24', INK, 1.6); x.fillStyle = '#fff'; x.fillRect(38, 57.2, 3.4, 3.6); x.fillRect(43, 57.2, 3.4, 3.6);
    for (const [a, b, c] of [[22, 25, '#fff'], [31, 16, '#e8344a'], [42, 13, '#fff'], [53, 16, '#4a7ae8'], [62, 25, '#fff']]) { for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; oval(x, a + Math.cos(q) * 3.8, b + Math.sin(q) * 3.8, 3.2, 3.2, c, INK, 0.9); } oval(x, a, b, 2.4, 2.4, '#ffd23a', INK, 0.9); } for (const [a, b] of [[27, 21], [37, 14], [48, 14], [58, 21]]) oval(x, a, b, 2, 3.6, '#2a9a3a', INK, 0.9, 0.6);
  },
  JC(x) { // the kid who broke the window
    coat(x, '#f0b820'); line(x, [[24, 70], [60, 70]], '#1d4c9c', 5); line(x, [[14, 80], [70, 80]], '#1d4c9c', 5); head(x, '#fccaa4', 17.5, 18.5, 47); for (const s of [-1, 1]) oval(x, 42 + s * 19.5, 47, 5, 6.5, '#fccaa4', INK, 1.7); poly(x, [[26, 38], [30, 28], [35, 35], [40, 27], [45, 35], [51, 28], [58, 38]], '#a83a10'); soft(x, [[23, 34], [24, 14], [42, 7], [60, 14], [61, 34], [42, 28]], '#2a7ae0'); poly(x, [[22, 32], [42, 27], [62, 32], [62, 37], [42, 32], [22, 37]], '#1a4a98'); oval(x, 42, 9, 3, 2.4, '#ffd23a', INK, 1.3); soft(x, [[58, 32], [72, 30], [80, 37], [64, 39]], '#1a4a98');
    oval(x, 49.6, 45, 8, 7.4, 'rgba(110,60,150,0.6)'); eyes(x, 45, { r: 5.6, lx: -0.3, ly: 0.05 }); brows(x, 36.5, -1, 2.6, '#a83a10'); for (const [a, b] of [[31, 53], [34, 55], [30, 56], [51, 54], [54, 52], [53, 56]]) oval(x, a, b, 1, 1, '#c06a38'); oval(x, 42, 51, 3.4, 2.8, '#f0a07c', INK, 1.3); soft(x, [[31, 56], [42, 59], [53, 56], [48, 66], [36, 66]], '#7a1a20', INK, 1.7); x.fillStyle = '#fff'; x.fillRect(35, 58, 4.4, 3.4); x.fillRect(45, 58, 4.4, 3.4);
    line(x, [[12, 82], [13, 66]], INK, 6.6); line(x, [[13, 66], [5, 54]], INK, 6); line(x, [[13, 66], [21, 54]], INK, 6); line(x, [[12, 82], [13, 66]], '#a86a30', 3.6); line(x, [[13, 66], [5, 54]], '#a86a30', 3.2); line(x, [[13, 66], [21, 54]], '#a86a30', 3.2); line(x, [[5, 54], [13, 60, 21, 54]], '#e0405a', 1.8);
  },
};
function bust(x, rank, s, ink) {
  const [t0, t1, t2] = rank === 'K' ? ['#ffe07a', '#e8aa28', '#f6c440'] : rank === 'Q' ? ['#ffc0da', '#e2789e', '#f49ac0'] : ['#a4d2ff', '#4e92dc', '#74b2f0'];
  x.save(); x.beginPath(); x.roundRect(1, 1, 82, 80, 10); const g = x.createLinearGradient(0, 0, 0, 82); g.addColorStop(0, t0); g.addColorStop(1, t1); x.fillStyle = g; x.fill(); x.clip();
  x.fillStyle = t2; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(42, 46); x.arc(42, 46, 90, k * TAU / 9 - 0.17, k * TAU / 9 + 0.17); x.closePath(); x.fill(); }
  COURT[rank + s](x); x.restore();
  x.beginPath(); x.roundRect(1, 1, 82, 80, 10); x.strokeStyle = ink; x.lineWidth = 3; x.stroke();
}
// both halves (a card is the same turned round): fn draws the upper right one
const twice = (x, fn) => { for (const f of [0, 1]) { x.save(); if (f) { x.translate(W, H); x.rotate(Math.PI); } fn(f); x.restore(); } };

// ------------------------------------------------------------------------------------------------ the aces, each in the upper right (its middle at 114, 50)
const ACE = {
  S(x) { suit(x, 'S', 114, 50, 80); x.save(); suitPath(x, 'S', 114, 50, 80); x.clip(); x.fillStyle = '#34344a'; x.beginPath(); x.ellipse(98, 40, 9, 26, 0.5, 0, TAU); x.fill(); x.restore(); for (const s of [-1, 1]) { oval(x, 114 + s * 10.5, 48, 7.2, 8, '#fff'); oval(x, 114 + s * 8.4, 50, 3.2, 3.6, '#c8141e'); line(x, [[114 + s * 3, 40], [114 + s * 19, 34]], '#fff', 3); } soft(x, [[97, 58], [114, 63], [131, 58], [124, 71], [104, 71]], '#fff', null); for (const q of [-9, -3, 3, 9]) line(x, [[114 + q, 60], [114 + q * 0.9, 71]], BLACK, 1.6); },
  H(x) { suit(x, 'H', 114, 48, 78); x.save(); suitPath(x, 'H', 114, 48, 78); x.clip(); x.fillStyle = '#ff5a64'; x.beginPath(); x.ellipse(94, 30, 9, 14, 0.6, 0, TAU); x.fill(); x.restore(); line(x, [[78, 74], [93, 63]], '#7a4a20', 4); line(x, [[132, 32], [151, 17]], '#7a4a20', 4); poly(x, [[155, 13], [142, 15], [152, 26]], '#8a8f9a', INK, 1.4); for (const k of [0, 4.5, 9]) { line(x, [[78 + k, 74 - k * 0.75], [72 + k, 73 - k * 0.75]], '#f0c040', 2.4); line(x, [[78 + k, 74 - k * 0.75], [79 + k, 81 - k * 0.75]], '#f0c040', 2.4); }
    poly(x, [[80, 40], [88, 47], [80, 56], [96, 56], [96, 40]], '#e8c878', INK, 1.6); poly(x, [[148, 40], [140, 47], [148, 56], [132, 56], [132, 40]], '#e8c878', INK, 1.6); poly(x, [[87, 37], [114, 33], [141, 37], [141, 53], [114, 49], [87, 53]], '#fff3c8', INK, 1.8); x.fillStyle = '#7a1018'; x.font = `900 16px ${F}`; x.textAlign = 'center'; x.fillText('MAMA', 114, 47.5); },
  D(x) { suitPath(x, 'D', 114, 50, 82); x.fillStyle = RED; x.fill(); x.save(); x.clip(); const c = [114, 50]; for (const [a, b, d, k] of [[[114, 9], [84, 50], [100, 44], '#ff8a90'], [[114, 9], [144, 50], [128, 44], '#e83a48'], [[114, 9], [100, 44], [128, 44], '#ffc4c8'], [[114, 91], [84, 50], [100, 56], '#a00a18'], [[114, 91], [144, 50], [128, 56], '#7a0410'], [[114, 91], [100, 56], [128, 56], '#d02030'], [[84, 50], [100, 44], [100, 56], '#e83a48'], [[144, 50], [128, 44], [128, 56], '#b01020']]) poly(x, [a, b, d], k, null); poly(x, [[100, 44], [128, 44], [128, 56], [100, 56]], '#ff5a66', null); void c; x.restore(); line(x, [[107, 47], [113, 44]], '#fff', 2.4);
    for (const [a, b, r] of [[139, 22, 9], [90, 80, 6]]) { x.fillStyle = '#ffd23a'; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4 - Math.PI / 2, e = i % 2 ? r * 0.28 : r; x.lineTo(a + Math.cos(q) * e, b + Math.sin(q) * e); } x.closePath(); x.fill(); } },
  C(x) { suit(x, 'C', 114, 50, 84); for (const [a, b] of [[114, 29], [94.7, 55], [133.3, 55]]) { oval(x, a, b, 13, 13, '#2aa84a'); for (let k = 0; k < 6; k++) { const q = k / 6 * TAU + 0.3; line(x, [[a, b], [a + Math.cos(q) * 12, b + Math.sin(q) * 12]], '#dff6e2', 2); } oval(x, a, b, 3.6, 3.6, '#ffd23a', BLACK, 1.4); x.beginPath(); x.arc(a, b, 13, 0, TAU); x.strokeStyle = '#dff6e2'; x.lineWidth = 2; x.stroke(); } },
};
const QUAD = { // the pips of one quarter: [u, v] in its box (76 x 78), and their size
  1: { sz: 44, p: [[0.5, 0.5]] }, 2: { sz: 30, p: [[0.5, 0.26], [0.5, 0.74]] }, 3: { sz: 28, p: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.75]] },
  4: { sz: 28, p: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]] }, 5: { sz: 25, p: [[0.25, 0.2], [0.75, 0.2], [0.5, 0.5], [0.25, 0.8], [0.75, 0.8]] },
};
// ------------------------------------------------------------------------------------------------ the stock: warm white, a little darker toward the edge
export function paper(x, a = '#fffaec', b = '#f0e6cc') { const g = x.createRadialGradient(W * 0.46, H * 0.42, 30, W / 2, H / 2, H * 0.72); g.addColorStop(0, a); g.addColorStop(0.6, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); }
function rule(x, ink) { x.beginPath(); x.roundRect(5, 5, W - 10, H - 10, 12); x.strokeStyle = 'rgba(110,88,56,0.28)'; x.lineWidth = 2.4; x.stroke(); x.beginPath(); x.roundRect(9.5, 9.5, W - 19, H - 19, 8); x.strokeStyle = ink; x.globalAlpha = 0.2; x.lineWidth = 1.5; x.stroke(); x.globalAlpha = 1; }

export function drawFace(x, rank, s) {
  const ink = colOf(s); paper(x); rule(x, ink);
  if (rank === 'A') {
    twice(x, () => { x.save(); x.beginPath(); x.roundRect(73, 8, 82, 84, 10); x.clip(); x.translate(114, 50); x.fillStyle = s === 'H' || s === 'D' ? 'rgba(232,170,60,0.24)' : 'rgba(80,110,190,0.17)'; for (let k = 0; k < 14; k++) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 80, k * TAU / 14, k * TAU / 14 + TAU / 28); x.closePath(); x.fill(); } x.restore(); x.translate(114, 45); x.scale(0.84, 0.84); x.translate(-114, -50); ACE[s](x); });
  } else if ('KQJ'.includes(rank)) twice(x, () => { x.translate(72, 7); bust(x, rank, s, ink); });
  else {
    const n = +rank, q = QUAD[Math.floor(n / 2)]; twice(x, () => { for (const [u, v] of q.p) suit(x, s, 74 + u * 76, 14 + v * 78, q.sz); });
    if (n % 2) { const z = rank === '7' ? 31 : 27; suit(x, s, W / 2, H / 2, z); if (rank === '7') for (const e of [-1, 1]) { oval(x, W / 2 + e * 4.8, H / 2 + 0.5, 4.3, 4.8, '#fff'); oval(x, W / 2 + e * 3.4, H / 2 + 1.3, 1.9, 2.1, '#141418'); } }   // (the seven that looks back)
  }
  // the corner marks: BIG (they must read in a 40-card hand)
  twice(x, () => {
    x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const ten = rank === '10'; x.font = `900 ${ten ? 74 : 84}px ${F}`;
    if (ten) { x.save(); x.scale(0.62, 1); x.fillText('10', 40 / 0.62, 74); x.restore(); } else x.fillText(rank, 40, 76);
    suit(x, s, 40, 112, 50);
  });
}
export function drawJoker(x) {
  paper(x); rule(x, '#1e3f8f'); const cols = ['#d81e2a', '#1e6ad0', '#1c9a40'];
  x.save(); x.beginPath(); x.ellipse(82, 112, 44, 84, 0, 0, TAU); x.clip(); x.translate(82, 118); for (let k = 0; k < 18; k++) { x.fillStyle = ['#ffe07a', '#ffc44a'][k % 2]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 120, k * TAU / 18, (k + 1) * TAU / 18 + 0.01); x.closePath(); x.fill(); } x.restore(); x.beginPath(); x.ellipse(82, 112, 44, 84, 0, 0, TAU); x.strokeStyle = '#1e3f8f'; x.lineWidth = 3; x.stroke();
  x.save(); x.translate(81, 113); x.scale(1.02, 1.02); x.translate(-42, -50);
  // the ruff and the coat, two halves
  x.save(); x.beginPath(); x.rect(-10, 40, 104, 90); x.clip(); poly(x, [[42, 66], [16, 78], [8, 116], [42, 122]], cols[0]); poly(x, [[42, 66], [68, 78], [76, 116], [42, 122]], cols[1]); for (const y of [84, 95]) oval(x, 42, y, 3.4, 3.4, '#ffd23a', INK, 1.4); x.restore();
  for (let k = 0; k < 7; k++) { const a = -0.15 + k * (Math.PI + 0.3) / 6; oval(x, 42 + Math.cos(a) * 19, 62 + Math.sin(a) * 9, 7, 6, k % 2 ? '#fff' : '#ffe07a', INK, 1.6); }
  // the hat: three horns, three bells, one of them hanging in his eye
  soft(x, [[24, 34], [12, 20], [-6, 24], [-8, 40], [2, 38], [12, 44], [24, 46]], cols[0]); soft(x, [[60, 34], [72, 18], [88, 20], [94, 36], [84, 34], [74, 42], [60, 46]], cols[1]); soft(x, [[26, 36], [26, 12], [40, -10], [60, -8], [54, 4], [56, 20], [58, 36]], cols[2]); for (const [a, b] of [[-5, 43], [92, 39], [62, -6]]) { oval(x, a, b, 5.6, 5.6, '#ffd23a', INK, 1.7); line(x, [[a - 3, b + 1.5], [a + 3, b + 1.5]], INK, 1.3); }
  head(x, '#fbd2ae', 19, 20, 47); poly(x, [[22, 38], [32, 30], [42, 36], [52, 30], [62, 38], [62, 31], [42, 25], [22, 31]], '#ffd23a'); eyes(x, 44, { r: 7, d: 8, cross: true, ly: 0.2 }); line(x, [[27, 34], [36, 31]], INK, 3); line(x, [[48, 29], [58, 33]], INK, 3); for (const e of [-1, 1]) oval(x, 42 + e * 14, 54, 4.6, 3.6, '#ff8a80');
  soft(x, [[30, 58], [42, 60], [56, 55], [50, 69], [36, 68]], '#7a1420', INK, 1.8); x.fillStyle = '#fff'; x.fillRect(36, 58.6, 4.6, 4); x.fillRect(45, 58.4, 4.4, 4); soft(x, [[43, 64], [51, 63], [53, 76], [48, 80], [43, 75]], '#f2607a', INK, 1.6); line(x, [[47.4, 66], [48, 74]], '#b8304a', 1.4); oval(x, 42, 52, 7, 6.4, '#e8242e', INK, 1.8); oval(x, 39.8, 49.6, 2, 1.7, '#ffc0c0');
  // Vule's seven, held up, and the hand that holds it
  x.save(); x.translate(66, 93); x.rotate(0.2); x.beginPath(); x.roundRect(-11, -16, 22, 31, 3); fill(x, '#fff', INK, 1.8); x.fillStyle = RED; x.font = `900 22px ${F}`; x.textAlign = 'center'; x.fillText('7', 0, 7); x.restore(); for (const k of [0, 1, 2]) oval(x, 56 + k * 1.4, 98 + k * 4.6, 4.6, 2.9, '#fff', INK, 1.4, 0.3);
  x.restore();
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 30px ${F}`;
  twice(x, () => 'JOKER'.split('').forEach((ch, i) => { x.lineWidth = 5; x.strokeStyle = '#fffaec'; x.lineJoin = 'round'; x.strokeText(ch, 24, 36 + i * 30); x.fillStyle = cols[i % 3]; x.fillText(ch, 24, 36 + i * 30); }));
}
// an unknown card's face: the same stock and its fine inner rule, nothing printed on it
export function drawBlank(x) { paper(x, '#fdf9ee', '#f0e8d4'); x.strokeStyle = 'rgba(150,135,105,0.35)'; x.lineWidth = 1.6; x.beginPath(); x.roundRect(9, 9, W - 18, H - 18, 9); x.stroke(); }
// the back: big plain shapes, nothing thinner than it can be drawn across the table (the old 16 px lattice of 2 px lines shimmered): a kilim's stepped diamonds in two
// blues round the M M medallion, a white frame. The same half way round
export function drawBack(x) {
  x.fillStyle = '#fdf6e4'; x.fillRect(0, 0, W, H);
  x.save(); x.beginPath(); x.roundRect(10, 10, W - 20, H - 20, 11); x.clip(); x.fillStyle = '#1c4fa4'; x.fillRect(0, 0, W, H);
  const dia = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - r * 1.3); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r * 1.3); x.lineTo(cx - r, cy); x.closePath(); x.fill(); };
  for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { const cx = 80 + i * 47, cy = 112 + j * 61 * 0.5 * 2 + (i % 2 ? 30.5 : 0); dia(cx, cy, 22, '#2f6ac8'); dia(cx, cy, 11, '#16408a'); dia(cx, cy, 5, '#e8c65a'); }
  x.restore();
  x.strokeStyle = '#fdf6e4'; x.lineWidth = 5; x.beginPath(); x.roundRect(19, 19, W - 38, H - 38, 8); x.stroke();
  twice(x, () => { for (const cx of [19, W - 19]) { x.fillStyle = '#fdf6e4'; dia(cx, 19, 11, '#fdf6e4'); dia(cx, 19, 6, '#c8141e'); } });
  oval(x, W / 2, H / 2, 45, 54, '#16408a'); oval(x, W / 2, H / 2, 42, 51, '#e8b83a'); oval(x, W / 2, H / 2, 37, 46, '#fdf6e4');
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 42px ${F}`;
  twice(x, (f) => { x.fillStyle = f ? '#1c4fa4' : '#c8141e'; x.fillText('M', W / 2, H / 2 - 17); }); x.textBaseline = 'alphabetic';
}

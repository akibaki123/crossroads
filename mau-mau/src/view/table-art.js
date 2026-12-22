// THE TABLE'S PICTURES (the looks round, 22 Dec): one 1024 sheet with every label, pack, mat and print that lies on the table, drawn here once.
// Our own drawings and made-up packs (JELEN and LAV are his words, 17 Dec; no real label, crest or logo is copied). SHEET: name -> [x, y, w, h] in pixels.
const TAU = Math.PI * 2, F = '"Arial Black", "Helvetica Neue", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
export const SHEET_SIZE = 1024;
export const SHEET = {
  white: [0, 0, 40, 40], clover: [48, 0, 96, 96], seven: [148, 0, 96, 96], capA: [248, 0, 96, 96], capB: [348, 0, 96, 96], brand: [448, 0, 190, 46], fob: [448, 50, 96, 46], poker: [644, 0, 96, 96], seal: [744, 0, 96, 96],
  jelen: [0, 100, 440, 240], lav: [444, 100, 440, 240], leaf: [888, 100, 136, 136], papers: [888, 240, 136, 100],
  rakija: [0, 344, 700, 200], napkin: [704, 344, 200, 200], neckA: [908, 344, 116, 60], neckB: [908, 408, 116, 60],
  matA: [0, 548, 180, 180], matB: [184, 548, 180, 180], pack: [368, 548, 140, 216], bag: [512, 548, 256, 256],
  tray: [0, 770, 420, 240], grille: [430, 810, 256, 90],
  weed: [772, 552, 252, 252], ground: [772, 808, 252, 212],   // (round 3, 22 Dec: a bud's skin and what the grinder makes of it: weed.js)
};
const star = (x, cx, cy, r, k = 0.45, n = 5, a0 = -Math.PI / 2) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, q = i % 2 ? r * k : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); };
const dot = (x, cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const oval = (x, cx, cy, rx, ry, c, a = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); x.fill(); };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const words = (x, t, cx, cy, size, c, font = F, w = 900) => { x.fillStyle = c; x.font = `${w} ${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(t, cx, cy); };
// text squeezed to a width, with an edge of its own colour
const banner = (x, t, cx, cy, size, w, c, edge = null, ew = 6) => { x.save(); x.font = `900 ${size}px ${F}`; x.textAlign = 'center'; const m = x.measureText(t).width || w; x.translate(cx, cy); x.scale(Math.min(1.25, w / m), 1); if (edge) { x.strokeStyle = edge; x.lineWidth = ew; x.lineJoin = 'round'; x.strokeText(t, 0, 0); } x.fillStyle = c; x.fillText(t, 0, 0); x.restore(); };
const eyes = (x, cx, cy, d, r, look = [0, 0], look2 = look) => { for (const [s, l] of [[-1, look], [1, look2]]) { dot(x, cx + s * d, cy, r + 1.6, '#1a1210'); dot(x, cx + s * d, cy, r, '#fff'); dot(x, cx + s * d + l[0] * r, cy + l[1] * r, r * 0.45, '#140c0a'); } };
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// an old paper's wear: a yellowed edge, a few rubbed spots
function worn(x, w, h, k = 1) {
  x.strokeStyle = `rgba(120,80,20,${0.22 * k})`; x.lineWidth = 5; x.strokeRect(1, 1, w - 2, h - 2); x.strokeStyle = 'rgba(255,250,230,0.5)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h);
  for (let i = 0; i < 26 * k; i++) { x.fillStyle = `rgba(255,248,226,${0.1 + rnd() * 0.22})`; const px = rnd() * w, py = rnd() < 0.5 ? rnd() * 10 : h - rnd() * 10; x.fillRect(px, py, 2 + rnd() * 9, 1 + rnd() * 2.5); }
}
export function clover(x, cx, cy, R, c = '#2aa84a', stem = '#1f8a3a') {
  x.strokeStyle = stem; x.lineWidth = R * 0.14; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + R * 0.2, cy + R * 0.6, cx + R * 0.6, cy + R * 0.95); x.stroke();
  x.fillStyle = c; for (let k = 0; k < 4; k++) { x.save(); x.translate(cx, cy); x.rotate(k * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-R * 0.55, -R * 0.25, -R * 0.62, -R * 0.95, -R * 0.24, -R); x.bezierCurveTo(-R * 0.06, -R, 0, -R * 0.88, 0, -R * 0.76); x.bezierCurveTo(0, -R * 0.88, R * 0.06, -R, R * 0.24, -R); x.bezierCurveTo(R * 0.62, -R * 0.95, R * 0.55, -R * 0.25, 0, 0); x.fill(); x.restore(); }
}
export function leafPath(x, cx, cy, S) { // the seven-fingered leaf, serrated, pointing up from (cx, cy); S = the middle finger's length
  for (const [ang, len, wid] of [[0, 1, 0.13], [-0.52, 0.86, 0.11], [0.52, 0.86, 0.11], [-1.02, 0.66, 0.09], [1.02, 0.66, 0.09], [-1.5, 0.42, 0.075], [1.5, 0.42, 0.075]]) {
    x.save(); x.translate(cx, cy); x.rotate(ang); x.beginPath(); x.moveTo(0, 0);
    for (let i = 1; i <= 12; i++) { const t = i / 12, w = Math.sin(Math.PI * Math.pow(t, 0.75)) * wid * S * (1 + (i % 2 ? 0.22 : -0.1)); x.lineTo(-w, -t * len * S); }
    x.lineTo(0, -len * S * 1.04);
    for (let i = 12; i >= 1; i--) { const t = i / 12, w = Math.sin(Math.PI * Math.pow(t, 0.75)) * wid * S * (1 + (i % 2 ? 0.22 : -0.1)); x.lineTo(w, -t * len * S); }
    x.closePath(); x.fill(); x.restore();
  }
  x.beginPath(); x.rect(cx - S * 0.03, cy - S * 0.02, S * 0.06, S * 0.26); x.fill();
}
// the JELEN stag: a long daft face, antlers, eyes that look at each other
function stag(x, cx, cy, k) {
  x.save(); x.translate(cx, cy); x.scale(k, k); x.lineCap = x.lineJoin = 'round';
  for (const [c, w] of [['#2a140a', 9], ['#e8b84a', 5]]) { x.strokeStyle = c; x.lineWidth = w; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 10, -24); x.quadraticCurveTo(s * 14, -46, s * 38, -52); x.quadraticCurveTo(s * 54, -56, s * 56, -74); x.moveTo(s * 24, -47); x.lineTo(s * 20, -68); x.moveTo(s * 41, -53); x.lineTo(s * 38, -74); x.stroke(); } }
  for (const s of [-1, 1]) { oval(x, s * 31, -17, 15, 7, '#2a140a', s * -0.35); oval(x, s * 31, -17, 12, 4.6, '#c8824a', s * -0.35); }
  oval(x, 0, 2, 24, 34, '#2a140a'); oval(x, 0, 2, 21.5, 31.5, '#a85e2a'); oval(x, 0, 20, 16, 14, '#e2b078');
  oval(x, 0, 12, 8, 5.5, '#2a140a'); oval(x, -2, 10, 2.4, 1.4, '#fff'); x.strokeStyle = '#2a140a'; x.lineWidth = 2.4; x.beginPath(); x.arc(0, 20, 7, 0.25, Math.PI - 0.25); x.stroke(); oval(x, 4, 29, 4, 5.5, '#e2485a', -0.2);
  eyes(x, 0, -9, 9, 7.4, [0.45, 0.25], [-0.45, 0.25]); x.restore();
}
// the LAV lion: a mane like a sun, a small crown, very sure of himself
function lion(x, cx, cy, k) {
  x.save(); x.translate(cx, cy); x.scale(k, k); x.lineJoin = 'round';
  x.fillStyle = '#7a3a0c'; star(x, 0, 0, 50, 0.76, 14); x.fill(); x.fillStyle = '#e0861a'; star(x, 0, 0, 45, 0.78, 14); x.fill();
  for (const s of [-1, 1]) { dot(x, s * 23, -21, 9, '#7a3a0c'); dot(x, s * 23, -21, 6, '#f6c866'); }
  oval(x, 0, 2, 29, 27, '#7a3a0c'); oval(x, 0, 2, 26.5, 24.5, '#f8cf62'); oval(x, -7, 14, 10, 8, '#fff2c8'); oval(x, 7, 14, 10, 8, '#fff2c8'); oval(x, 0, 7, 6.5, 4.5, '#4a1c0c');
  x.strokeStyle = '#4a1c0c'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 11); x.lineTo(0, 15); x.moveTo(-10, 17); x.quadraticCurveTo(-3, 23, 0, 15); x.quadraticCurveTo(5, 24, 13, 13); x.stroke();
  eyes(x, 0, -6, 10, 7, [0.2, 0.3]); x.strokeStyle = '#4a1c0c'; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 4, -13); x.lineTo(s * 18, -17); x.stroke(); }
  x.fillStyle = '#ffe04a'; x.strokeStyle = '#7a3a0c'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-17, -29); x.lineTo(-20, -49); x.lineTo(-9, -39); x.lineTo(0, -54); x.lineTo(9, -39); x.lineTo(20, -49); x.lineTo(17, -29); x.closePath(); x.fill(); x.stroke(); x.restore();
}
// Deka on the rakija: a cap, a red nose, a moustache as wide as the label lets it be
function deka(x, cx, cy, k) {
  x.save(); x.translate(cx, cy); x.scale(k, k); dot(x, 0, 0, 43, '#1d2a8a'); dot(x, 0, 0, 39, '#fff3c4');
  oval(x, 0, 6, 25, 27, '#5a2a14'); oval(x, 0, 6, 23, 25, '#f2b98c'); for (const s of [-1, 1]) oval(x, s * 24, 6, 5, 8, '#f2b98c');
  x.fillStyle = '#4a5240'; x.beginPath(); x.moveTo(-27, -8); x.lineTo(-22, -32); x.quadraticCurveTo(0, -24, 22, -32); x.lineTo(27, -8); x.quadraticCurveTo(0, -17, -27, -8); x.closePath(); x.fill(); x.strokeStyle = '#2a3020'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.moveTo(-3, -27); x.lineTo(1, -13); x.stroke();
  eyes(x, 0, 0, 9, 5.4, [0.35, 0.2], [-0.2, 0.3]); x.strokeStyle = '#e8e8e8'; x.lineWidth = 4; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 4, -9); x.quadraticCurveTo(s * 10, -13, s * 17, -8); x.stroke(); }
  x.fillStyle = '#f4f4f0'; x.strokeStyle = '#8a8a86'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 13); x.quadraticCurveTo(-16, 8, -34, 19); x.quadraticCurveTo(-30, 9, -36, 6); x.quadraticCurveTo(-40, 24, -20, 26); x.quadraticCurveTo(-6, 27, 0, 20); x.quadraticCurveTo(6, 27, 20, 26); x.quadraticCurveTo(40, 24, 36, 6); x.quadraticCurveTo(30, 9, 34, 19); x.quadraticCurveTo(16, 8, 0, 13); x.closePath(); x.fill(); x.stroke();
  dot(x, 0, 9, 7.5, '#a81c1c'); dot(x, 0, 9, 6.2, '#ec4a3a'); dot(x, -2, 7, 1.8, '#ffc0b0'); x.restore();
}
const DRAW = {
  white(x, w, h) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); },
  clover(x, w, h) { dot(x, 48, 48, 46, '#fff'); clover(x, 48, 42, 32); words(x, 'LUCKY WHEELS', 48, 88, 9.5, '#1a1a1a'); },
  seven(x) { dot(x, 48, 48, 46, '#c8141e'); dot(x, 48, 48, 39, '#fff6dc'); words(x, '7', 48, 72, 66, '#c8141e'); },
  capA(x) { dot(x, 48, 48, 48, '#e2b424'); dot(x, 48, 48, 37, '#b8261c'); stag(x, 48, 57, 0.5); },
  capB(x) { dot(x, 48, 48, 48, '#d8dcd8'); dot(x, 48, 48, 37, '#1f6a2c'); lion(x, 48, 50, 0.58); },
  brand(x, w, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2f4f6'); g.addColorStop(0.5, '#aeb6be'); g.addColorStop(1, '#dfe4e8'); x.fillStyle = g; x.fillRect(0, 0, w, h); banner(x, 'LERDI 78', w / 2, 35, 34, 164, '#8a1420'); },
  fob(x, w, h) { x.fillStyle = '#fff6dc'; x.fillRect(0, 0, w, h); banner(x, 'VULE 7', w / 2, 35, 32, 82, '#c8141e'); },
  poker(x) { dot(x, 48, 48, 48, '#f6f0e0'); x.fillStyle = '#c92b2b'; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(48, 48); x.arc(48, 48, 47, k * TAU / 8, k * TAU / 8 + TAU / 16); x.closePath(); x.fill(); } dot(x, 48, 48, 33, '#f6f0e0'); x.strokeStyle = '#c9a03a'; x.lineWidth = 3; x.beginPath(); x.arc(48, 48, 29, 0, TAU); x.stroke(); clover(x, 48, 46, 20); },
  seal(x, w, h) { x.fillStyle = '#c81c1c'; star(x, 48, 48, 47, 0.86, 18); x.fill(); words(x, '73%', 48, 60, 34, '#fff2c0'); },
  jelen(x, w, h) {
    x.fillStyle = '#f6e7bd'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h / 2, w * 0.55); g.addColorStop(0, 'rgba(255,255,240,0.9)'); g.addColorStop(1, 'rgba(214,160,70,0.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(190,120,40,0.16)'; for (let k = 0; k < 26; k++) { x.beginPath(); x.moveTo(w / 2, 100); x.arc(w / 2, 100, 420, k * TAU / 26, k * TAU / 26 + TAU / 52); x.closePath(); x.fill(); }
    x.fillStyle = '#b01e18'; x.fillRect(0, 0, w, 22); x.fillRect(0, h - 40, w, 40); x.fillStyle = '#e0b030'; x.fillRect(0, 22, w, 7); x.fillRect(0, h - 47, w, 7);
    dot(x, w / 2, 88, 66, '#7a1a12'); dot(x, w / 2, 88, 61, '#e0b030'); dot(x, w / 2, 88, 55, '#c22a20'); stag(x, w / 2, 98, 1.02);
    banner(x, 'JELEN', w / 2, 188, 66, 250, '#b01e18', '#fff6dc', 13); words(x, 'SVETLO  •  0,5 L  •  HLADNO I TAČKA', w / 2, h - 14, 17, '#ffe9ae');
    for (const s of [-1, 1]) { words(x, 'od 1978.', w / 2 + s * 168, 74, 20, '#7a1a12', SERIF, 'italic 700'); x.fillStyle = '#c22a20'; star(x, w / 2 + s * 168, 104, 15); x.fill(); }
    worn(x, w, h);
  },
  lav(x, w, h) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c7a34'); g.addColorStop(1, '#0e4a1e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#e8c040'; x.lineWidth = 7; x.strokeRect(11, 11, w - 22, h - 22); x.lineWidth = 2; x.strokeRect(20, 20, w - 40, h - 40);
    x.fillStyle = '#fbf3cf'; x.beginPath(); x.ellipse(w / 2, 112, 196, 82, 0, 0, TAU); x.fill(); x.strokeStyle = '#e8c040'; x.lineWidth = 6; x.stroke();
    lion(x, 116, 114, 1.18); banner(x, 'LAV', 282, 145, 92, 200, '#14602a', '#fff', 6);
    x.fillStyle = '#c8281e'; x.beginPath(); x.moveTo(60, 180); x.lineTo(w - 60, 180); x.lineTo(w - 78, 199); x.lineTo(w - 60, 218); x.lineTo(60, 218); x.lineTo(78, 199); x.closePath(); x.fill(); words(x, 'NAJJAČI U KOMŠILUKU', w / 2, 206, 20, '#fff6dc');
    worn(x, w, h, 0.7);
  },
  leaf(x, w, h) { x.fillStyle = '#ffffff'; leafPath(x, 68, 104, 92); x.strokeStyle = 'rgba(140,170,130,1)'; x.lineWidth = 2.4; for (const [a, l] of [[0, 1], [-0.52, 0.86], [0.52, 0.86], [-1.02, 0.66], [1.02, 0.66], [-1.5, 0.42], [1.5, 0.42]]) { x.save(); x.translate(68, 104); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l * 80); x.stroke(); x.restore(); } },
  papers(x, w, h) { x.fillStyle = '#c99a58'; x.fillRect(0, 0, w, h); x.fillStyle = '#dfb670'; x.fillRect(0, 0, w, 9); x.fillStyle = '#f8f0d8'; rr(x, 44, 14, 86, 72, 6); x.fill(); x.fillStyle = '#2a8a3a'; leafPath(x, 22, 70, 42); banner(x, 'ROLL', 87, 50, 32, 74, '#1a1a1a'); banner(x, 'POLAKO', 87, 70, 15, 70, '#d02828'); x.fillStyle = '#2a8a3a'; x.fillRect(52, 76, 70, 4); },
  rakija(x, w, h) {
    x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe36a'; for (let k = 0; k < 40; k++) { x.beginPath(); x.moveTo(k * 35 - 20, 0); x.lineTo(k * 35 - 4, 0); x.lineTo(k * 35 - 44, h); x.lineTo(k * 35 - 60, h); x.closePath(); x.fill(); }
    x.fillStyle = '#1d2a8a'; x.fillRect(0, 0, w, 20); x.fillRect(0, h - 20, w, 20); x.fillStyle = '#fff3c4'; x.fillRect(0, 22, w, 4); x.fillRect(0, h - 26, w, 4);
    for (let k = 0; k < 35; k++) { x.fillStyle = '#fff3c4'; star(x, k * 20 + 10, 10, 5, 0.5, 4); x.fill(); star(x, k * 20 + 10, h - 10, 5, 0.5, 4); x.fill(); }
    for (const cx of [0, w / 2, w]) { banner(x, 'RAKIJA', cx, 112, 68, 214, '#b3121a', '#fff3c4', 9); words(x, 'DEKINA ŠLJIVOVICA', cx, 144, 20, '#1d2a8a', SERIF, 'bold'); words(x, 'leči sve sem pameti', cx, 164, 15, '#8a4a10', SERIF, 'italic 700'); }   // ("cures everything but the head")
    for (const cx of [w / 4, w * 3 / 4]) deka(x, cx, 100, 1.45);
    worn(x, w, h);
  },
  napkin(x, w, h) {
    x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d83a3a'; x.lineWidth = 7; x.strokeRect(12, 12, w - 24, h - 24); x.lineWidth = 2; x.strokeRect(21, 21, w - 42, h - 42);
    x.strokeStyle = 'rgba(150,140,120,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    // somebody kept the books on it
    x.save(); x.translate(100, 100); x.rotate(-0.09); x.fillStyle = '#2038a8'; x.textAlign = 'left'; x.font = 'italic 700 25px "Comic Sans MS", "Segoe Print", cursive'; x.fillText('Vule (7)', -66, -36); x.fillText('dužan', -66, -8); x.font = 'italic 700 34px "Comic Sans MS", cursive'; x.fillText('2000 din', -66, 30); x.strokeStyle = '#2038a8'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(-66, 40); x.quadraticCurveTo(0, 34, 72, 41); x.moveTo(-62, 47); x.quadraticCurveTo(0, 42, 64, 48); x.stroke(); x.restore();
  },
  neckA(x, w, h) { x.fillStyle = '#b01e18'; x.fillRect(0, 0, w, h); x.fillStyle = '#e0b030'; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7); banner(x, 'JELEN', w / 2, 40, 28, 84, '#fff2c8'); },
  neckB(x, w, h) { x.fillStyle = '#fbf3cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8281e'; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7); banner(x, 'LAV', w / 2, 41, 30, 62, '#14602a'); },
  matA(x) { dot(x, 90, 90, 90, '#f3e4bc'); x.strokeStyle = '#b01e18'; x.lineWidth = 12; x.beginPath(); x.arc(90, 90, 77, 0, TAU); x.stroke(); x.strokeStyle = '#e0b030'; x.lineWidth = 3; x.beginPath(); x.arc(90, 90, 67, 0, TAU); x.stroke(); stag(x, 90, 88, 0.8); banner(x, 'PIVO JE HRANA', 90, 142, 17, 104, '#b01e18'); mug(x, 90); },
  matB(x) { dot(x, 90, 90, 90, '#eaf2dc'); x.strokeStyle = '#1f6a2c'; x.lineWidth = 14; x.beginPath(); x.arc(90, 90, 76, 0, TAU); x.stroke(); lion(x, 90, 80, 0.92); banner(x, 'NE LJULJAJ STO', 90, 142, 16, 104, '#1f6a2c'); mug(x, 90); },
  pack(x, w, h) {   // KAŠALJ ("cough"), extra strong
    x.fillStyle = '#f4efe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0241c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, 92); x.lineTo(w / 2, 128); x.lineTo(0, 92); x.closePath(); x.fill(); x.strokeStyle = '#e0b030'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 98); x.lineTo(w / 2, 134); x.lineTo(w, 98); x.stroke();
    banner(x, 'KAŠALJ', w / 2, 66, 36, 120, '#fff6dc'); words(x, 'extra jak', w / 2, 90, 17, '#ffd9a0', SERIF, 'italic 700'); x.fillStyle = '#1a1a1a'; x.fillRect(8, 152, w - 16, 54); words(x, 'DOKTOR JE', w / 2, 174, 16, '#fff'); words(x, 'REKAO NE', w / 2, 195, 16, '#fff');
    x.strokeStyle = 'rgba(60,20,10,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 34); x.lineTo(w, 34); x.stroke();
  },
  bag(x, w, h) {   // the chips: a potato with a face
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#f2a80c'); g.addColorStop(0.5, '#ffdc3c'); g.addColorStop(1, '#f2a80c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#d02418'; x.fillRect(0, 0, w, 20); x.fillRect(0, h - 20, w, 20); x.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 20; k++) { x.fillRect(k * 13, 2, 3, 15); x.fillRect(k * 13, h - 17, 3, 15); }
    x.save(); x.translate(w / 2, 78); x.rotate(-0.06); x.fillStyle = '#d02418'; x.beginPath(); x.ellipse(0, 0, 112, 45, 0, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); banner(x, 'KRC KRC', 0, 20, 52, 184, '#fff'); x.restore();
    oval(x, w / 2, 182, 57, 45, '#6a3c12', 0.1); oval(x, w / 2, 182, 53, 41, '#d89a4a', 0.1); for (const [a, b] of [[-34, -14], [30, 16], [-20, 24], [38, -10]]) dot(x, w / 2 + a, 182 + b, 3, '#9a6424');
    eyes(x, w / 2, 172, 17, 12, [0.3, 0.2]); x.fillStyle = '#7a1c12'; x.beginPath(); x.arc(w / 2, 192, 20, 0.05, Math.PI - 0.05); x.closePath(); x.fill(); oval(x, w / 2, 205, 11, 5, '#ec6a5a'); x.fillStyle = '#fff'; x.fillRect(w / 2 - 12, 193, 24, 5);
  },
  grille(x, w, h) {   // the radio's chrome slats over its red cloth (as thin boxes they were under two pixels each across the table, and shimmered)
    x.fillStyle = '#5a2a1c'; x.fillRect(0, 0, w, h); for (let j = 0; j < 6; j++) { const y = 5 + j * 14, g = x.createLinearGradient(0, y, 0, y + 8); g.addColorStop(0, '#f6f8fa'); g.addColorStop(1, '#8a9098'); x.fillStyle = g; x.fillRect(4, y, w - 8, 8); x.fillStyle = 'rgba(20,6,4,0.5)'; x.fillRect(4, y + 8, w - 8, 2); }
  },
  weed(x, w, h) {   // a bud's skin, its foot at the bottom, its tip at the top, going round: leafy drops over each other, frost, rusty hairs
    x.fillStyle = '#1f3a16'; x.fillRect(0, 0, w, h); const wrap = (px, fn) => { for (const d of [-w, 0, w]) { x.save(); x.translate(px + d, 0); fn(); x.restore(); } };
    for (let j = 0; j < 18; j++) for (let i = 0; i < 12; i++) { const px = (i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.7) * w / 12, py = -6 + j * (h + 20) / 17 + (rnd() - 0.5) * 11, S = 14 + rnd() * 13, a = (rnd() - 0.5) * 1.9, t = rnd();
      wrap(px, () => { x.translate(0, py); x.rotate(a); const g = x.createLinearGradient(0, S * 0.75, 0, -S); g.addColorStop(0, '#24451a'); g.addColorStop(0.42, t < 0.3 ? '#4f8030' : t < 0.75 ? '#6b9a38' : '#8bb14c'); g.addColorStop(0.8, t < 0.3 ? '#8cb35a' : '#b4cd7c'); g.addColorStop(1, '#eef3d2');
        x.beginPath(); x.moveTo(0, -S); for (const [q, r] of [[-0.55, 0.2], [-0.42, 0.24], [-0.1, 0.42], [0.0, 0.4], [0.35, 0.44], [0.75, 0.2]]) x.lineTo(S * r, S * q); for (const [q, r] of [[0.75, 0.2], [0.35, 0.44], [0.05, 0.4], [-0.05, 0.42], [-0.38, 0.24], [-0.5, 0.2]]) x.lineTo(-S * r, S * q); x.closePath(); x.fillStyle = g; x.strokeStyle = 'rgba(20,40,12,0.75)'; x.lineWidth = 1.8; x.stroke(); x.fill(); }); }
    for (let i = 0; i < 950; i++) { x.fillStyle = `rgba(250,252,232,${0.35 + rnd() * 0.5})`; const r = 0.6 + rnd() * 1.1; x.beginPath(); x.arc(rnd() * w, rnd() * h, r, 0, TAU); x.fill(); }
    for (let i = 0; i < 38; i++) { const px = rnd() * w, py = rnd() * h, a = rnd() * TAU, L = 11 + rnd() * 14, k = rnd() < 0.5 ? 1 : -1, c = rnd() < 0.7 ? '#d8621a' : '#f0963a'; wrap(px, () => { x.translate(0, py); x.rotate(a); x.lineCap = 'round'; for (const [col, lw] of [['rgba(50,24,8,0.55)', 5], [c, 3]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.4, -L * 0.5 * k, L * 0.8, -L * 0.3 * k, L, L * 0.35 * k); x.stroke(); } }); }
  },
  ground(x, w, h) {   // ground: dry little flakes with corners, dark between them, a hair here and there
    x.fillStyle = '#1c3413'; x.fillRect(0, 0, w, h); const C = ['#3f6a22', '#5a8a2c', '#7aa63c', '#9dbd58', '#4c7a28', '#35591f', '#c3d294', '#68983a'];
    for (let i = 0; i < 1100; i++) { const px = rnd() * w, py = rnd() * h, r = 4 + rnd() * 7, a = rnd() * TAU, n = 3 + Math.floor(rnd() * 3); x.beginPath(); for (let k = 0; k < n; k++) { const q = a + (k + rnd() * 0.5) / n * TAU, rr2 = r * (0.6 + rnd() * 0.6); x.lineTo(px + Math.cos(q) * rr2, py + Math.sin(q) * rr2); } x.closePath(); x.fillStyle = C[Math.floor(rnd() * (i < 200 ? 6 : 8))]; x.strokeStyle = 'rgba(16,30,10,0.6)'; x.lineWidth = 1.5; x.stroke(); x.fill(); }
    x.lineCap = 'round'; for (let i = 0; i < 34; i++) { const px = rnd() * w, py = rnd() * h, a = rnd() * TAU, L = 7 + rnd() * 8; x.strokeStyle = rnd() < 0.7 ? '#d8621a' : '#f0963a'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L, py + Math.sin(a) * L, px + Math.cos(a + 0.7) * L * 1.6, py + Math.sin(a + 0.7) * L * 1.6); x.stroke(); }
  },
  tray(x, w, h) {   // the tray's printed bed: a quiet night blue (what lies on it is what counts), its badge printed tone on tone: a leaf in shades, POLAKO, BRATE
    x.fillStyle = '#1c2348'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a4788'; x.lineWidth = 4; x.beginPath(); x.roundRect(9, 9, w - 18, h - 18, 14); x.stroke();
    dot(x, 262, 170, 58, '#e9c04a'); dot(x, 262, 170, 53, '#26305e'); x.fillStyle = '#4f9a3c'; leafPath(x, 262, 204, 74); x.fillStyle = '#141a38'; rr(x, 236, 160, 23, 14, 5); x.fill(); rr(x, 265, 160, 23, 14, 5); x.fill(); x.fillRect(256, 161, 12, 4);
    banner(x, 'POLAKO, BRATE', 292, 108, 22, 176, '#ffd23a');
  },
};
// a glass's wet ring printed over a beer mat
function mug(x, c) { x.strokeStyle = 'rgba(120,80,30,0.35)'; x.lineWidth = 5; x.beginPath(); x.arc(c + 7, c - 5, 60, 0.4, 4.6); x.stroke(); }
export function drawSheet(x) {
  seed = 5; x.clearRect(0, 0, SHEET_SIZE, SHEET_SIZE);
  for (const k in SHEET) { const [px, py, w, h] = SHEET[k]; x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); x.translate(px, py); (DRAW[k] || (() => {}))(x, w, h); x.restore(); }
}

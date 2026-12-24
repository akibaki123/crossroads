// VINDOUS 95, the start picture (1600 x 900): a sky, seven letters of our own, and where the number would stand the back of the 95 on the bridge to Borča, its lit sign the number.
// All of it drawn here (his photo was only looked at: no face, plate, mark or address of it is in the game). `steps` are painted one a frame, so nobody's picture stops for it.
import { BLOCKS } from './power.js';
export const PW = 1600, PH = 900;
const rnd = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const poly = (x, p, c) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.closePath(); if (c) { x.fillStyle = c; x.fill(); } };
const box = (x, X, Y, w, h, r, c) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (c) { x.fillStyle = c; x.fill(); } };
const line = (x, c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.stroke(); };
const fall = (x, x0, y0, x1, y1, ...c) => { const g = x.createLinearGradient(x0, y0, x1, y1); c.forEach((q, i) => g.addColorStop(i / (c.length - 1), q)); return g; };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
// the street's own numbers: S scales them, the bus's upper left corner lies at AT
const S = 0.56, AT = [905, 92], street = (x) => { x.translate(AT[0] - 590 * S, AT[1] - 280 * S); x.scale(S, S); };

function clouds(x, seed, L) {
  const c = sheet(PW / 2, PH / 2), R = rnd(seed);
  for (const [cx, cy, w, h, k] of L) {
    for (const [dy, col, n, a] of [[h * 0.16, '150,178,208', 34, 0.3], [0, '255,255,255', 60, 0.5]]) for (let i = 0; i < n; i++) { const u = (R() + R()) - 1, px = cx + u * w * 0.62, r = h * (0.24 + 0.42 * R()) * (1 - 0.6 * Math.abs(u)), py = cy + dy + h * 0.25 - R() * h * 0.62 * (1 - Math.abs(u)), g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},${a * k})`); g.addColorStop(0.55, `rgba(${col},${a * k * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(px - r, py - r, 2 * r, 2 * r); }
  }
  x.imageSmoothingQuality = 'high'; x.drawImage(c.canvas, 0, 0, PW, PH);
}
function sky(x) {
  x.fillStyle = fall(x, 0, 0, 0, PH, '#2f78c8', '#5ea2e0', '#a5cff0', '#dcedf8'); x.fillRect(0, 0, PW, PH);
  clouds(x, 95, [[120, 70, 200, 60, 0.9], [330, 40, 150, 34, 0.6], [330, 318, 300, 60, 0.8], [60, 395, 240, 80, 0.95], [620, 410, 380, 70, 0.95], [30, 215, 110, 34, 0.5]]);
}
// the bridge: girders in a row, rust and green, leaning by turns, down to the far end; the lamps; the wall, the road. It comes out of the clouds on the left
function bridge(x) {
  const q = sheet(PW, PH), R = rnd(7); q.save(); street(q);
  const far = 1935, foot = (X) => { const t = (far - X) / (far - 590); return 815 + 90 * t + 40 * t * t; }, head = (X) => (X < 1480 ? -200 : -190 + (X - 1480) * 1.46);
  // the river's far bank through the gaps, the light behind
  q.fillStyle = fall(q, 0, 300, 0, 900, 'rgba(214,232,244,0)', 'rgba(206,224,232,.85)', '#a9bfa8'); q.fillRect(100, 300, 1900, 600);
  const cols = ['#7d4a38', '#4b6038', '#8f5444', '#566b3c', '#6c4334', '#3f5a34', '#93594a', '#5d6e44'];
  let X = 40, i = 0; while (X < far - 4) { const t = Math.max(0.03, (far - X) / (far - 40)), w = 172 * t ** 1.12 + 3, lean = (i % 2 ? -1 : 1) * 74 * t, y0 = head(X), y1 = foot(X), green = i === 5 || i === 13, c = green ? '#19b566' : cols[i % cols.length], n = X + w + (i % 2 ? 3 : 15) * t ** 1.1 + 0.4;
    poly(q, [X + lean, y0, X + lean + w, y0, X + w, y1, X, y1], c); poly(q, [X + lean + w * 0.76, y0, X + lean + w, y0, X + w, y1, X + w * 0.76, y1], 'rgba(20,14,14,.34)'); poly(q, [X + lean, y0, X + lean + w * 0.1, y0, X + w * 0.1, y1, X, y1], 'rgba(255,232,210,.2)');
    if (w > 16) for (let k = 0; k < w * 0.7; k++) { const v = R(), u = 0.06 + 0.68 * R(), px = X + lean * (1 - v) + u * w, py = y0 + (y1 - y0) * v; q.fillStyle = R() < 0.5 ? 'rgba(70,34,22,.3)' : R() < 0.6 ? 'rgba(92,112,60,.3)' : 'rgba(236,226,214,.5)'; const s = R() * 7 * t + 1; q.fillRect(px, py, s, s * (1 + R() * 9)); }
    X = n; i++; }
  poly(q, [1400, -206, 1476, -206, far + 4, 464, far + 4, 482, 1440, -178, 1380, -206], '#4b423c'); line(q, 'rgba(255,240,225,.4)', 4, 1474, -208, far + 4, 463);
  q.fillStyle = fall(q, 0, 790, 0, 960, '#8a857c', '#b9b4aa'); poly(q, [40, 912, far, 812, far, 842, 40, 1130]); q.fill(); for (let k = 0; k < 16; k++) { const X2 = 40 + k * 46; line(q, '#5d4a42', 9, X2, 905 - k * 2.4, X2, 1000 - k * 5.4); } line(q, '#6b564c', 14, 40, 912, 1000, 852);
  // the road, its edge on the right, a white line under the bus
  q.fillStyle = fall(q, 0, 830, 0, 1600, '#8f979e', '#6c737b', '#596069'); poly(q, [40, 1110, far, 838, 2080, 838, 2080, 1700, 40, 1700]); q.fill(); poly(q, [2010, 840, 2080, 840, 2080, 1200, 1560, 1700, 1420, 1700], '#b9b2a6'); poly(q, [560, 1400, 700, 1318, 755, 1318, 640, 1400], '#e6e6e2'); poly(q, [1700, 936, 1745, 922, 1755, 924, 1712, 940], '#eceae4');
  for (let k = 0; k < 320; k++) { q.fillStyle = R() < 0.5 ? 'rgba(40,44,50,.12)' : 'rgba(255,255,255,.08)'; q.fillRect(60 + R() * 1900, 1130 + R() * 450, 10 + R() * 60, 2 + R() * 3); }
  // the lamps, smaller and smaller
  for (const [a, b, w] of [[1444, 110, 64], [1541, 208, 54], [1613, 283, 47], [1669, 341, 42], [1714, 386, 37], [1751, 426, 33], [1782, 457, 30], [1808, 484, 27], [1830, 508, 24], [1849, 529, 21], [1866, 548, 18]]) { q.fillStyle = '#f4f6fa'; q.beginPath(); q.ellipse(a, b, w / 2, w * 0.19, 0, 0, 7); q.fill(); q.fillStyle = 'rgba(96,112,134,.5)'; q.beginPath(); q.ellipse(a, b + w * 0.08, w / 2, w * 0.1, 0, 0, 7); q.fill(); }
  line(q, '#40464e', 7, 240, -10, 380, 78, 520, 116, 620, 108, 712, 74); line(q, '#40464e', 6, 712, 74, 800, 200, 950, 300); q.restore();
  q.globalCompositeOperation = 'destination-in'; q.fillStyle = fall(q, 842, 0, 905, 0, 'rgba(0,0,0,0)', 'rgba(0,0,0,.75)', '#000'); q.fillRect(0, 0, PW, PH); q.fillStyle = fall(q, 0, 690, 0, 790, '#000', 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)'); q.fillRect(0, 0, PW, PH); x.drawImage(q.canvas, 0, 0); clouds(x, 31, [[412, 8, 120, 50, 0.8], [436, 52, 66, 60, 0.8], [428, 104, 96, 50, 0.75], [444, 150, 50, 50, 0.6], [436, 206, 40, 90, 0.5], [436, 322, 80, 60, 0.9], [420, 366, 130, 66, 1], [470, 408, 200, 56, 1], [700, 410, 220, 44, 0.9]]);
}
// five of them behind the glass, nobody's portrait
function people(x) {
  const head = (X, Y, r, skin, hair, o = {}) => { x.fillStyle = skin; box(x, X - r * 0.34, Y + r * 0.6, r * 0.68, r, r * 0.2, skin); x.beginPath(); x.ellipse(X, Y, r * 0.82, r, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(60,20,10,.22)'; x.beginPath(); x.ellipse(X + r * 0.34, Y + r * 0.1, r * 0.5, r * 0.86, 0, 0, 7); x.fill();
    x.fillStyle = hair; x.beginPath(); if (o.back) { x.ellipse(X, Y, r * 0.95, r * 1.08, 0, 0, 7); x.fill(); return; } x.ellipse(X, Y - r * 0.3, r * 0.92, r * 0.82, 0, Math.PI * 0.98, Math.PI * 2.02); x.fill();
    x.fillStyle = '#2a1a16'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(X + s * r * 0.3 + (o.dx || 0), Y + r * 0.04, r * 0.09, r * 0.1, 0, 0, 7); x.fill(); line(x, hair, r * 0.13, X + s * r * 0.48 + (o.dx || 0), Y - r * 0.17, X + s * r * 0.14 + (o.dx || 0), Y - r * (o.cross ? 0.08 : 0.2)); } line(x, 'rgba(120,50,36,.7)', r * 0.1, X + (o.dx || 0), Y + r * 0.08, X + (o.dx || 0) * 1.4, Y + r * 0.34); if (o.stache) line(x, hair, r * 0.2, X - r * 0.36, Y + r * 0.54, X, Y + r * 0.44, X + r * 0.36, Y + r * 0.54); else line(x, '#7c3428', r * 0.09, X - r * 0.22, Y + r * 0.6, X + r * 0.22, Y + r * (o.cross ? 0.6 : 0.62)); };
  const body = (X, Y, w, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X - w / 2, 720); x.lineTo(X - w / 2, Y + w * 0.24); x.quadraticCurveTo(X - w / 2, Y, X - w * 0.2, Y); x.lineTo(X + w * 0.2, Y); x.quadraticCurveTo(X + w / 2, Y, X + w / 2, Y + w * 0.24); x.lineTo(X + w / 2, 720); x.fill(); };
  // (the ones further in, only their shapes)
  for (const [a, b] of [[860, 545], [1110, 530], [1215, 560]]) { x.fillStyle = '#26363c'; x.beginPath(); x.ellipse(a, b, 34, 42, 0, 0, 7); x.fill(); x.fillRect(a - 52, b + 40, 104, 200); }
  body(752, 604, 150, '#d9b04a'); head(752, 556, 45, '#d79f7c', '#8d8f92', { dx: -9, stache: 1 }); x.fillStyle = '#4c5a6a'; x.beginPath(); x.ellipse(752, 520, 50, 20, -0.06, 0, 7); x.fill(); x.fillRect(700, 516, 60, 11);   // (a grandfather in a cap)
  body(912, 610, 122, '#3f6f8e'); head(912, 562, 42, '#c98f6c', '#2a1c18', { dx: 7 }); line(x, '#f1efe6', 6, 872, 566, 868, 540, 886, 518, 912, 512, 938, 518, 956, 540, 953, 566); box(x, 862, 550, 16, 34, 7, '#e8e6de'); box(x, 946, 550, 16, 34, 7, '#e8e6de');   // (one with headphones)
  body(1052, 596, 130, '#efe7dc'); head(1052, 556, 46, '#e2ab88', '#7a2f22', { back: 1 }); x.fillStyle = '#7a2f22'; x.beginPath(); x.ellipse(1052, 498, 25, 22, 0, 0, 7); x.fill(); line(x, '#a63b50', 9, 1034, 512, 1070, 512); line(x, '#38506b', 11, 1010, 604, 1082, 716);   // (her back, a bun)
  body(1186, 620, 112, '#5b7a4a'); head(1186, 580, 40, '#d49a78', '#3b2a22', { dx: -5 }); box(x, 1160, 660, 54, 60, 6, '#d6d2c4');   // (a schoolboy with a bag)
  body(1310, 600, 140, '#7d3440'); head(1298, 548, 47, '#dba380', '#c9c4bd', { cross: 1, dx: -4 }); x.fillStyle = '#b9465a'; x.beginPath(); x.ellipse(1298, 530, 54, 46, 0, Math.PI, 0); x.lineTo(1348, 580); x.lineTo(1338, 612); x.quadraticCurveTo(1342, 552, 1298, 518); x.quadraticCurveTo(1254, 552, 1258, 612); x.lineTo(1248, 580); x.fill();   // (a grandmother in a headscarf, and not amused)
}
const DOTS = { 9: ['01110', '11011', '11011', '11011', '01111', '00011', '00011', '11011', '01110'], 5: ['11111', '11000', '11000', '11110', '11011', '00011', '00011', '11011', '01110'] };
// the 95 in light dots, its box in the window
function sign(x) {
  box(x, 868, 366, 290, 146, 12, '#0c1112'); x.lineWidth = 5; x.strokeStyle = '#5d6c6c'; x.stroke(); box(x, 882, 378, 262, 122, 5, '#141b18');
  const d = 12.6, y0 = 384 + 5; for (let i = 0; i < 20; i++) for (let j = 0; j < 9; j++) { const X = 893 + i * d, Y = y0 + j * d, on = i >= 4 && i < 9 ? DOTS[9][j][i - 4] === '1' : i >= 11 && i < 16 ? DOTS[5][j][i - 11] === '1' : false; if (!on) { x.fillStyle = '#252e28'; x.beginPath(); x.arc(X, Y, 3.4, 0, 7); x.fill(); } }
  x.save(); x.shadowColor = '#d2ff3a'; x.shadowBlur = 16 * S; x.fillStyle = '#dcff4e'; for (const [n, o] of [[9, 4], [5, 11]]) for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) if (DOTS[n][j][i] === '1') { x.beginPath(); x.arc(893 + (o + i) * d, y0 + j * d, 6, 0, 7); x.fill(); } x.restore();
}
function bus(x) {
  const R = rnd(1995), red = '#e0202c'; x.save(); street(x); x.lineCap = 'butt';
  // what it throws on the road, its wheels, the dark under it
  { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(14,16,22,.85)'); g.addColorStop(0.65, 'rgba(14,16,22,.6)'); g.addColorStop(1, 'rgba(14,16,22,0)'); x.save(); x.translate(1120, 1352); x.scale(600, 78); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  box(x, 1606, 1160, 32, 92, 12, '#15161a'); box(x, 1524, 1170, 86, 134, 22, '#17181c'); box(x, 716, 1270, 110, 110, 18, '#141519'); box(x, 1396, 1250, 110, 138, 22, '#141519'); poly(x, [640, 1250, 1500, 1250, 1500, 1306, 640, 1306], '#0e0f13'); box(x, 700, 1270, 208, 74, 4, '#1c1b1c');
  // the long side, going away: cream above, windows, red below, the bellows in the middle, wheel arches
  x.fillStyle = fall(x, 1440, 0, 1670, 0, '#b41a26', '#c8232f', '#8e1622'); poly(x, [1440, 430, 1655, 540, 1668, 1140, 1610, 1190, 1475, 1300, 1440, 1290]); x.fill();
  poly(x, [1425, 320, 1560, 388, 1645, 462, 1656, 548, 1558, 498, 1440, 446], '#e9dfca'); poly(x, [1425, 320, 1560, 388, 1645, 462, 1646, 476, 1560, 404, 1430, 338], '#fff8ea'); line(x, 'rgba(80,60,50,.4)', 4, 1440, 448, 1558, 500, 1656, 550);
  poly(x, [1448, 456, 1552, 504, 1556, 800, 1464, 800], '#1b2730'); poly(x, [1576, 514, 1652, 548, 1658, 800, 1580, 800], '#1b2730');
  for (const [a, b, c, d] of [[1484, 474, 1504, 484], [1510, 486, 1528, 495], [1534, 498, 1550, 505], [1584, 522, 1600, 530], [1606, 532, 1622, 540], [1630, 543, 1646, 551]]) { x.fillStyle = fall(x, 0, b, 0, 800, '#cfe0ea', '#7f98a8', '#9ab0bc'); poly(x, [a, b + 8, c, d + 8, c + 5, 790, a + 6, 790]); x.fill(); line(x, '#2a3238', 3, a + 2, b + 80, c + 2, d + 78); }
  poly(x, [1556, 392, 1576, 402, 1584, 1218, 1562, 1236], '#30343a'); for (let i = 0; i < 4; i++) line(x, '#5c626a', 2, 1560 + i * 5, 396 + i * 3, 1566 + i * 5, 1228 - i * 4);
  poly(x, [1452, 470, 1476, 482, 1500, 1246, 1482, 1262], '#23282e'); poly(x, [1458, 500, 1472, 507, 1484, 1040, 1474, 1050], '#8fa6b2'); poly(x, [1520, 520, 1534, 526, 1552, 1180, 1540, 1192], '#23282e');   // (its back door)
  x.fillStyle = '#17181c'; x.beginPath(); x.ellipse(1518, 1168, 17, 92, 0.02, 0, 7); x.fill(); x.beginPath(); x.ellipse(1606, 1112, 12, 80, 0.02, 0, 7); x.fill(); x.fillStyle = 'rgba(120,16,24,.6)'; poly(x, [1490, 1234, 1562, 1184, 1562, 1236, 1494, 1290]); x.fill(); for (const [a, b] of [[1645, 890], [1504, 1140]]) box(x, a, b, 18, 10, 3, '#ff9a2a');
  line(x, '#23282e', 7, 1656, 636, 1690, 640); box(x, 1672, 654, 44, 90, 14, '#1c2127'); box(x, 1680, 662, 26, 74, 10, '#7690a0');   // (the mirror)
  // the back: cream roof with the hatch, red below, bent in at the foot
  poly(x, [945, 318, 978, 290, 1040, 279, 1160, 277, 1174, 288, 1156, 318], '#e8dcc4'); poly(x, [978, 290, 1040, 279, 1160, 277, 1174, 288, 1092, 296, 990, 300], '#fff9ec');
  x.beginPath(); x.moveTo(593, 460); x.lineTo(593, 368); x.quadraticCurveTo(596, 338, 640, 334); x.quadraticCurveTo(1010, 304, 1400, 320); x.quadraticCurveTo(1440, 324, 1442, 360); x.lineTo(1446, 446); x.closePath(); x.fillStyle = fall(x, 0, 312, 0, 460, '#fffaf0', '#f6ecd8', '#eadfc6'); x.fill();
  x.fillStyle = fall(x, 593, 0, 1475, 0, '#b8141f', '#e5232f', '#ee3640', '#e2202c', '#c51926'); poly(x, [592, 459, 1446, 445, 1462, 860, 1475, 1300, 1390, 1262, 700, 1276, 625, 1311, 609, 1306, 596, 900]); x.fill();
  x.fillStyle = fall(x, 0, 700, 0, 1310, 'rgba(255,255,255,.1)', 'rgba(255,255,255,0)', 'rgba(60,0,10,.3)'); poly(x, [592, 459, 1446, 445, 1462, 860, 1475, 1300, 1390, 1262, 700, 1276, 625, 1311, 609, 1306, 596, 900]); x.fill(); poly(x, [1390, 1262, 1475, 1300, 1470, 1262, 1408, 1236], '#f04a4c'); poly(x, [625, 1311, 700, 1276, 690, 1262, 609, 1290], '#8e121c');
  // patches, dents, rust, scratches
  poly(x, [1392, 852, 1461, 846, 1466, 1050, 1398, 1062], '#d0121f'); poly(x, [1364, 1062, 1467, 1050, 1472, 1262, 1366, 1250], '#f2303a'); poly(x, [598, 960, 664, 960, 668, 1240, 606, 1246], 'rgba(255,90,80,.28)'); poly(x, [860, 1040, 928, 1040, 928, 1206, 860, 1210], 'rgba(150,8,20,.2)');
  for (const [a, b, rx, ry] of [[1300, 905, 74, 34], [790, 985, 58, 30], [1190, 1218, 90, 24], [640, 1180, 26, 54]]) { x.fillStyle = 'rgba(110,4,16,.24)'; x.beginPath(); x.ellipse(a, b, rx, ry, 0.12, 0, 7); x.fill(); x.fillStyle = 'rgba(255,130,126,.22)'; x.beginPath(); x.ellipse(a + rx * 0.12, b + ry * 0.34, rx * 0.82, ry * 0.62, 0.12, 0, 7); x.fill(); x.fillStyle = red; x.beginPath(); x.ellipse(a + rx * 0.06, b + ry * 0.12, rx * 0.72, ry * 0.6, 0.12, 0, 7); x.fill(); }
  for (let i = 0; i < 46; i++) { x.fillStyle = R() < 0.6 ? 'rgba(255,150,100,.75)' : 'rgba(110,20,16,.6)'; x.fillRect(610 + R() * 46 * (R() < 0.7 ? 1 : 0.4), 868 + R() * 110, 3 + R() * 14, 2 + R() * 3); } for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(96,30,20,.6)'; x.fillRect(1448 + R() * 16, 1080 + R() * 190, 3 + R() * 6, 3 + R() * 9); } x.fillStyle = '#d8cc5a'; x.beginPath(); x.ellipse(1454, 992, 11, 38, 0.05, 0, 7); x.fill(); line(x, 'rgba(255,190,180,.5)', 3, 1210, 1010, 1330, 996); line(x, 'rgba(120,10,20,.45)', 3, 604, 716, 1460, 706);
  // the big back window
  x.save(); box(x, 664, 354, 698, 366, 44, '#14171a'); box(x, 676, 366, 674, 342, 34); x.clip(); x.fillStyle = fall(x, 0, 366, 0, 710, '#1e2c31', '#2c4046', '#344a4e'); x.fillRect(664, 354, 700, 370); poly(x, [676, 420, 800, 366, 870, 366, 690, 470], '#3a5057'); poly(x, [1350, 420, 1250, 366, 1190, 366, 1340, 470], '#3a5057'); for (const [a, b] of [[850, 11], [1168, 13], [1236, 9], [765, 8]]) x.fillRect(a, 366, b, 340); for (const [a, b] of [[850, 11], [1168, 13], [1236, 9], [765, 8]]) box(x, a, 366, b, 344, 0, '#9fb8ae');
  people(x); sign(x);
  for (const y of [608, 680]) { line(x, 'rgba(10,20,20,.4)', 8, 676, y + 9, 1352, y + 3 - 8); line(x, '#cfe3d4', 12, 676, y, 1352, y - 10); line(x, '#f3fff4', 3, 676, y - 3, 1352, y - 13); }
  for (const [a, b, c] of [[978, 600, '#c98f6c'], [1100, 670, '#e2ab88'], [826, 674, '#d79f7c'], [1240, 596, '#dba380']]) { box(x, a - 21, b - 13, 42, 28, 11, c); for (let i = 0; i < 3; i++) line(x, 'rgba(90,40,24,.45)', 2.5, a - 10 + i * 10, b - 11, a - 10 + i * 10, b + 12); }
  x.fillStyle = 'rgba(214,236,246,.13)'; poly(x, [690, 366, 850, 366, 720, 710, 676, 710, 676, 400]); x.fill(); poly(x, [1210, 366, 1290, 366, 1170, 710, 1090, 710]); x.fill(); x.restore(); x.lineWidth = 9; box(x, 668, 358, 690, 358, 42); x.strokeStyle = '#1a1d20'; x.stroke(); line(x, 'rgba(255,255,255,.35)', 3, 706, 354, 1320, 347);
  // the lamps: orange, dark red, a pale one; small ones on the roof
  const lamp = (X, Y, w, h, c) => { box(x, X, Y, w, h, 4, c); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(X + 5, Y + 5, w - 10, h * 0.2); x.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 1; i < 4; i++) x.fillRect(X + 3, Y + h * (0.28 + i * 0.16), w - 6, 2.5); };
  for (const [a, b, w] of [[666, 740, 86], [1284, 728, 84], [676, 1126, 162], [1208, 1114, 162]]) box(x, a, b, w, 64, 5, '#4a1218'); for (const [a, b, c] of [[671, 746, '#ff8a1c'], [710, 746, '#8f1420'], [1289, 734, '#8f1420'], [1327, 734, '#ff8a1c'], [682, 1132, '#ff8a1c'], [720, 1132, '#d41826'], [758, 1132, '#8f1420'], [796, 1132, '#d9d2c4'], [1214, 1120, '#e4dcae'], [1252, 1120, '#d41826'], [1290, 1120, '#d41826'], [1328, 1120, '#ee8420']]) lamp(a, b, 36, 52, c); box(x, 653, 338, 38, 17, 5, '#8a1a22'); box(x, 1324, 325, 38, 17, 5, '#8a1a22');
  // the round 50, the lane sticker, the plate that says it is long, a bar where the maker's name would be, a plate nobody can read, the hole for the hook
  x.fillStyle = '#ffd92e'; x.beginPath(); x.arc(695, 831, 28, 0, 7); x.fill(); x.fillStyle = '#17140c'; x.font = '900 34px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('50', 695, 833);
  box(x, 655, 894, 106, 106, 6, '#e8eef6'); box(x, 659, 898, 98, 98, 4, '#2456b8'); line(x, '#e8eef6', 4, 676, 906, 676, 990); line(x, '#e8eef6', 4, 742, 990, 742, 938, 712, 904); x.setLineDash([12, 8]); line(x, '#e8eef6', 4, 700, 906, 700, 990); line(x, '#e8eef6', 3, 722, 930, 722, 990); x.setLineDash([]); box(x, 725, 924, 13, 36, 3, '#ffd92e');
  x.save(); x.translate(755, 1092); x.rotate(-0.025); box(x, -90, -30, 180, 60, 4, '#f6cf45'); x.lineWidth = 3; x.strokeStyle = '#b8902a'; x.stroke(); for (const [a, w] of [[-76, 56], [-8, 84]]) { box(x, a, -23, w, 22, 3, '#2a2416'); x.fillStyle = '#f6cf45'; for (let i = 0; i < w / 13 - 1; i++) x.fillRect(a + 5 + i * 13, -19, 9, 8); for (const k of [0.22, 0.8]) { x.fillStyle = '#2a2416'; x.beginPath(); x.arc(a + w * k, 0, 5.5, 0, 7); x.fill(); } } x.fillStyle = '#2a2416'; x.font = '900 25px Arial, sans-serif'; x.fillText('ДУГО ВОЗИЛО', 0, 17, 168); x.restore();
  box(x, 906, 792, 216, 50, 4, '#2c2e36'); x.fillStyle = '#4b4e58'; x.fillRect(906, 792, 216, 6); box(x, 928, 1070, 188, 42, 4, '#e9e8e2'); x.lineWidth = 3; x.strokeStyle = '#4a4a4a'; x.stroke(); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(92,78,62,${0.12 + R() * 0.2})`; x.beginPath(); x.ellipse(936 + R() * 172, 1080 + R() * 26, 10 + R() * 18, 5 + R() * 8, R(), 0, 7); x.fill(); }
  box(x, 946, 1114, 158, 88, 3, '#120c0e'); x.fillStyle = '#5a1a1e'; x.fillRect(950, 1144, 150, 18); box(x, 1004, 1132, 50, 32, 4, '#3a2426');
  // the road's dirt low on it
  x.fillStyle = fall(x, 0, 1120, 0, 1300, 'rgba(70,50,40,0)', 'rgba(70,50,40,.34)'); poly(x, [603, 1120, 1469, 1110, 1475, 1300, 1390, 1262, 700, 1276, 625, 1311, 609, 1306]); x.fill(); x.restore();
}
// V I N D O U S, letters of our own: heavy, cut square, as deep as a bus is long, in the bus's two colours
function letters(x) {
  const H = 200, L = 36, y = 330, W = { V: 98, I: 0, N: 76, D: 72, O: 80, U: 74, S: 68 }, gap = 17; let X = 50 + L / 2; const go = [];
  for (const k of 'VINDOUS') { const w = W[k], a = X, b = X + w, t = y + L / 2, m = y + H - L / 2, r = Math.min(w / 2, 40); go.push((q) => { q.beginPath();
    if (k === 'V') { q.moveTo(a - 2, y); q.lineTo((a + b) / 2, y + H - L * 0.12); q.lineTo(b + 2, y); } else if (k === 'I') { q.moveTo(a, y); q.lineTo(a, y + H); } else if (k === 'N') { q.moveTo(a, y + H); q.lineTo(a, y); q.moveTo(b, y + H); q.lineTo(b, y); q.moveTo(a, y + L * 0.45); q.lineTo(b, y + H - L * 0.45); }
    else if (k === 'D') { q.moveTo(a - L / 2, t); q.lineTo(b - r, t); q.arcTo(b, t, b, t + r, r); q.lineTo(b, m - r); q.arcTo(b, m, b - r, m, r); q.lineTo(a - L / 2, m); q.moveTo(a, t); q.lineTo(a, m); } else if (k === 'O') q.roundRect(a, t, w, m - t, r);
    else if (k === 'U') { q.moveTo(a, y); q.lineTo(a, m - r); q.arcTo(a, m, a + r, m, r); q.lineTo(b - r, m); q.arcTo(b, m, b, m - r, r); q.lineTo(b, y); } else { const s = (m - t) / 4, e = w / 2; q.moveTo(b + 10, t); q.lineTo(a + e, t); q.ellipse(a + e, t + s, e, s, 0, -Math.PI / 2, -Math.PI * 1.5, true); q.ellipse(b - e, m - s, e, s, 0, -Math.PI / 2, Math.PI / 2); q.lineTo(a - 10, m); }
    q.stroke(); }); X = b + L + gap; }
  x.save(); x.lineJoin = 'miter'; x.miterLimit = 3; x.lineWidth = L; x.shadowColor = 'rgba(10,34,72,.55)'; x.shadowBlur = 26; x.shadowOffsetY = 14; x.strokeStyle = '#6d0d18'; x.save(); x.translate(13, 13); for (const f of go) f(x); x.restore(); x.shadowColor = 'transparent';
  for (let i = 12; i > 0; i--) { x.save(); x.translate(i, i); x.strokeStyle = i > 8 ? '#7d101c' : '#b01724'; for (const f of go) f(x); x.restore(); } x.strokeStyle = fall(x, 0, y, 0, y + H, '#ffffff', '#fff6e2', '#f0e0c0'); for (const f of go) f(x); x.restore(); return X;
}
export const steps = [sky, bridge, bus, letters];
// the plain bar: a sunk frame, square blocks from the left; k of N of them
export const BARBOX = [446, 808, 708, 40];
export function bar(x, k) { const [X, Y, w, h] = BARBOX, b = (w - 12) / BLOCKS; x.fillStyle = '#8d9aa8'; x.fillRect(X - 3, Y - 3, w + 6, h + 6); x.fillStyle = '#fbfdff'; x.fillRect(X, Y, w + 3, h + 3); x.fillStyle = '#d9e0e6'; x.fillRect(X, Y, w, h); x.fillStyle = '#17459a'; for (let i = 0; i < Math.min(BLOCKS, k); i++) x.fillRect(X + 7 + i * b, Y + 6, b - 4, h - 12); }

// What of SREĆNIH 6 is painted: the balls, the board every screen shows, a slip as it is printed and crossed off, the form he fills in. Canvases only; nothing here knows the time or the money, all of it is handed in.
import * as R from '../../../lucky6/rules.js';
export const HUE = ['#e0322e', '#2f7de0', '#1fa04c', '#f2b01c', '#8a48c8', '#e2701a', '#12a3a8', '#d64a94'];   // a colour each column of the form
const DEEP = '#0b1430', INK = '#1c1a2a', PAPER = '#fbf6e6', RED = '#c8202a', F = (px, w = 900) => `${w} ${px}px "Trebuchet MS", "DejaVu Sans", sans-serif`;
export const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const mult = (x) => 'x' + (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10), words = (x, t, a, b, px, c, al = 'center', w = 900, most = 0) => { x.font = F(px, w); x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; if (most) x.fillText(t, a, b, most); else x.fillText(t, a, b); };
const rr = (x, a, b, w, h, r, f, s, l = 2) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = l; x.stroke(); } };
export function clover(x, a, b, r, c = '#2fbf4a') { x.save(); x.translate(a, b); x.strokeStyle = '#0c5a22'; x.lineWidth = r * 0.16; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * 0.15, r * 0.7, r * 0.5, r * 1.1); x.stroke(); x.fillStyle = c; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-r * 0.95, -r * 0.25, -r * 0.55, -r * 1.15, 0, -r * 0.72); x.bezierCurveTo(r * 0.55, -r * 1.15, r * 0.95, -r * 0.25, 0, 0); x.fill(); x.restore(); } x.restore(); }

// ---- the balls, all 48 on one sheet: 8 across, 6 down
let BALLS = null; const BC = 128;
export function balls() {
  if (BALLS) return BALLS; const c = BALLS = sheet(BC * 8, BC * 6), x = c.getContext('2d'); for (let n = 1; n <= R.N; n++) { const k = R.colourOf(n), a = k * BC + BC / 2, b = Math.floor((n - 1) / 8) * BC + BC / 2, r = BC * 0.47, g = x.createRadialGradient(a - r * 0.35, b - r * 0.4, r * 0.1, a, b, r * 1.05);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, HUE[k]); g.addColorStop(0.8, HUE[k]); g.addColorStop(1, 'rgba(0,0,0,.75)'); x.fillStyle = HUE[k]; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = '#fffdf4'; x.beginPath(); x.arc(a, b, r * 0.64, 0, 7); x.fill(); words(x, n, a, b + BC * 0.03, BC * 0.42, INK); }
  return c;
}
export const ball = (x, n, a, b, r) => x.drawImage(balls(), R.colourOf(n) * BC, Math.floor((n - 1) / 8) * BC, BC, BC, a - r, b - r, r * 2, r * 2);

// ---- the board on the screens, 1024 by 576. s: { r, out, code (is it out), left (s to the draw, 0: it draws), pot, prev (the code before), mine: Set of numbers his slips have in this round }
export const BW = 1024, BH = 576, DRUM = { x: 168, y: 214, r: 118 }, BIG = { x: 168, y: 432, r: 74 }, GRID = { x: 342, y: 84, w: 94, h: 86, n: 7 };
export const cellAt = (place) => [GRID.x + ((place - 1) % GRID.n + 0.5) * GRID.w, GRID.y + (Math.floor((place - 1) / GRID.n) + 0.5) * GRID.h];
export function board(x, s, w) {
  const D = R.draw(s.r), g = x.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, '#1b2c6a'); g.addColorStop(1, DEEP); x.fillStyle = g; x.fillRect(0, 0, BW, BH);
  x.fillStyle = '#0a1026'; x.fillRect(0, 0, BW, 66); x.fillStyle = '#ffc93a'; x.fillRect(0, 66, BW, 4); words(x, w(['SREĆNIH 6', 'SIX OF LUCK']), 22, 36, 42, '#ffd85a', 'left'); words(x, w(['KOLO ', 'ROUND ']) + (s.r % 10000), 330, 37, 26, '#b9c8ff', 'left', 700); words(x, w([`DŽEKPOT ZA ULOG ${R.TOP}`, `JACKPOT AT ${R.TOP}`]), 738, 37, 22, '#ff9a86', 'right', 900, 232); words(x, money(s.pot), 1004, 37, 42, '#ffffff', 'right', 900, 250);
  for (let p = 1; p <= R.DRAWN; p++) { // the 35 places in their order: what the sixth number pays there, and the ball that came
    const [a, b] = cellAt(p), n = p <= s.out ? D.balls[p - 1] : 0, pay = R.payAt(p), my = n && s.mine && s.mine.has(n); rr(x, a - 43, b - 40, 86, 80, 12, my ? '#8a6a08' : n ? '#22357e' : D.clover.includes(p) ? '#14502e' : '#141f4c', p === s.out && s.left <= 0 ? '#ffffff' : my ? '#ffe27a' : null, 4);
    words(x, p + '.', a + 39, b - 29, 13, '#8fa0dc', 'right', 700); if (n) { if (pay) words(x, pay, a - 38, b - 28, 19, '#ffe9a0', 'left'); ball(x, n, a + 1, b + 9, 30); } else words(x, pay || '–', a, b + 9, pay >= 1000 ? 30 : pay >= 100 ? 40 : 44, pay ? '#ffe27a' : '#4a5c9e');
    if (D.clover.includes(p)) clover(x, n ? a + 31 : a - 27, n ? b + 25 : b - 25, n ? 14 : 15, '#4ee06a');
  }
  rr(x, 14, 80, 312, 484, 18, '#101a42'); x.fillStyle = '#0a1230'; x.beginPath(); x.arc(DRUM.x, DRUM.y, DRUM.r + 8, 0, 7); x.fill();
  if (s.left > 0) { words(x, w(['UPLATA JOŠ', 'BETS OPEN']), BIG.x, 366, 26, '#b9c8ff'); const t = Math.ceil(s.left); words(x, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, BIG.x, 438, 96, t <= 10 ? '#ff6a5a' : '#ffffff'); words(x, w(['zatim 35 kuglica', 'then 35 balls']), BIG.x, 506, 22, '#7f90cc', 'center', 700); }
  else if (s.out) { ball(x, D.balls[s.out - 1], BIG.x, BIG.y, BIG.r); }
  if (s.left <= 0) words(x, `${s.out} / ${R.DRAWN}`, BIG.x, 542, 26, '#b9c8ff');
  x.fillStyle = '#0a1026'; x.fillRect(342, 520, 658, 44); const yes = s.code; words(x, yes ? w(['KOD DŽEKPOTA', 'JACKPOT CODE']) : w(['PROŠLI KOD', 'LAST CODE']), 356, 543, 22, '#ff9a86', 'left'); words(x, R.four(yes ? D.code : s.prev), 566, 543, 34, yes ? '#ffffff' : '#8a96c4', 'left'); clover(x, 690, 541, 12, '#4ee06a'); words(x, w(['tvoj broj: x2, oba: x4', 'your number: x2, both: x4']), 710, 543, 22, '#d8e2ff', 'left', 700, 284);
}

// ---- a slip, 640 by 256. q: the slip (book.js); s: { r, out, code, pot, hot: { n: 0..1 how far the pen is across a number }, again: over the PONOVI button }
export const SW = 640, SH = 256;
export function slip(x, q, s, w) {
  x.save(); x.fillStyle = PAPER; x.fillRect(0, 0, SW, SH); x.fillStyle = '#e9dfc2'; x.fillRect(0, 0, SW, 50); x.strokeStyle = '#cbbd96'; x.setLineDash([9, 7]); x.lineWidth = 3; x.beginPath(); x.moveTo(0, SH - 2); x.lineTo(SW, SH - 2); x.stroke(); x.setLineDash([]);
  const done = q.log.length >= q.of, live = !done && q.r === s.r && s.out > 0, D = R.draw(live ? q.r : s.r), k = live ? s.out : 0, i = Math.min(q.of, q.log.length + 1);
  words(x, `${money(q.s)} × ${q.of}`, 14, 27, 32, INK, 'left'); words(x, w([`KOLO ${i}/${q.of}`, `ROUND ${i}/${q.of}`]), 330, 27, 26, '#6a5a3a', 'center', 700);
  if (!done) { const hit = q.r === s.r && s.code && R.codeOf(q.id, q.r) === D.code; words(x, w(['KOD ', 'CODE ']) + R.four(R.codeOf(q.id, q.r)), SW - 14, 27, 32, hit ? '#1a9a3a' : RED, 'right'); }
  const n = q.n.length, p = n > 6 ? 62 : 80, r = n > 6 ? 28 : 37, x0 = n > 6 ? (SW - (n - 1) * p) / 2 : 48; q.n.forEach((v, j) => { const a = x0 + j * p, b = 107, on = live && D.at[v] && D.at[v] <= k; x.globalAlpha = done ? 0.5 : 1; ball(x, v, a, b, r); x.globalAlpha = 1; if (on) { const u = s.hot && s.hot[v] !== undefined ? s.hot[v] : 1; x.strokeStyle = RED; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - r * 0.85, b - r * 0.7); x.lineTo(a - r * 0.85 + r * 1.7 * Math.min(1, u * 2), b - r * 0.7 + r * 1.4 * Math.min(1, u * 2)); x.stroke(); if (u > 0.5) { x.beginPath(); x.moveTo(a + r * 0.85, b - r * 0.7); x.lineTo(a + r * 0.85 - r * 1.7 * (u - 0.5) * 2, b - r * 0.7 + r * 1.4 * (u - 0.5) * 2); x.stroke(); } if (D.clover.includes(D.at[v])) clover(x, a + r * 0.7, b + r * 0.7, 15); } });
  if (live) { const m = R.times(q.n, D, k), c = q.n.filter((v) => D.at[v] && D.at[v] <= k).length; if (n <= 6) { words(x, m ? mult(m) : `${c}/6`, 562, 107, m ? 44 : 40, m ? '#1a8a34' : '#8a7a5a', 'center', 900, 140); } else if (m) { rr(x, SW / 2 - 90, 84, 180, 48, 10, '#1a8a34'); words(x, mult(m), SW / 2, 109, 36, '#fff'); } } else if (!done && n <= 6) words(x, w(['čeka', 'waits']), 562, 107, 24, '#a89a78', 'center', 700);
  for (let j = 0; j < q.of; j++) { const a = 12 + j * 41, L = q.log[j], won = L && L[1] > 0; rr(x, a, 160, 38, 34, 5, L ? (L[2] ? '#ffcf3a' : won ? '#cdeec4' : '#ece2c8') : '#fffdf4', j === q.log.length && !done ? RED : '#cbbd96', j === q.log.length && !done ? 3 : 1.5); if (L) words(x, won ? mult(L[0]) : '–', a + 19, 178, won ? 16 : 22, won ? '#14702a' : '#9a8a68', 'center', 900, 34); }
  const sum = q.log.reduce((t, L) => t + L[1] + L[2], 0) + (live ? q.got : 0); words(x, w(['DOBITAK', 'WON']), 14, 226, 24, '#6a5a3a', 'left', 700); words(x, sum ? '+' + money(sum) : '0', 140, 226, 38, sum ? '#14802e' : '#9a8a68', 'left');
  if (done) { rr(x, 424, 158, 206, 88, 14, s.again ? '#28b04c' : '#1a8a34', '#0e5a20', 3); words(x, w(['PONOVI', 'AGAIN']), 527, 188, 34, '#fff'); words(x, money(q.s * q.of), 527, 224, 26, '#d8ffd8'); } else words(x, w(['KOD VREDI ', 'CODE PAYS ']) + money(R.jackOf(s.pot, q.s)), SW - 14, 178, 23, RED, 'right', 900, 200); x.restore();
}

// ---- the form on the table, 1024 by 656. f: { n: [picked], s, of }, s: { hot: what the mouse is on, pot, left, draws, gold, slips: how many he has, no: why it can't be paid }
export const FW = 1024, FH = 656, CELL = { x: 20, y: 96, w: 82, h: 78 };
const B = { all: [20, 574, 210, 66], clear: [244, 574, 170, 66], tv: [428, 574, 248, 66], sm: [706, 150, 74, 66], sp: [930, 150, 74, 66], om: [706, 262, 74, 66], op: [930, 262, 74, 66], pay: [706, 470, 298, 170] };
export const formAt = (a, b) => { for (const k in B) { const [x, y, w, h] = B[k]; if (a >= x && a <= x + w && b >= y && b <= y + h) return k; } const c = Math.floor((a - CELL.x) / CELL.w), r = Math.floor((b - CELL.y) / CELL.h); if (c < 0 || c > 7) return null; if (b >= 44 && b < CELL.y) return 'c' + c; return r >= 0 && r < 6 ? 'n' + (r * 8 + c + 1) : a > 700 && b > 130 && b < 350 ? (b < 240 ? 'stake' : 'rounds') : null; };
export const wheelOf = (a, b) => (a > 690 && b > 110 && b < 235 ? 's' : a > 690 && b >= 235 && b < 345 ? 'o' : null);
export function form(x, f, s, w, blank = false) {
  x.fillStyle = PAPER; x.fillRect(0, 0, FW, FH); x.fillStyle = '#1b2c6a'; x.fillRect(0, 0, FW, 40); words(x, w(['SREĆNIH 6', 'SIX OF LUCK']), 20, 21, 28, '#ffd85a', 'left'); if (!blank) words(x, s.left > 0 ? w([`sledeće izvlačenje za ${Math.ceil(s.left)} s`, `next draw in ${Math.ceil(s.left)} s`]) : w(['izvlači se · listić od sada igra od sledećeg kola', 'drawing · a slip handed in now plays from the next round']), FW - 18, 21, 21, '#d8e2ff', 'right', 700, 760);
  const n = f.n.length, hot = s.hot; for (let c = 0; c < 8; c++) { const a = CELL.x + c * CELL.w; rr(x, a + 3, 50, CELL.w - 6, 38, 8, HUE[c], hot === 'c' + c ? INK : null, 4); words(x, w(['SVIH 6', 'ALL 6']), a + CELL.w / 2, 70, 19, '#fff', 'center', 900, CELL.w - 12); for (let r = 0; r < 6; r++) { const v = r * 8 + c + 1, b = CELL.y + r * CELL.h, on = f.n.includes(v), over = hot === 'n' + v; rr(x, a + 3, b + 3, CELL.w - 6, CELL.h - 6, 10, on ? HUE[c] : over ? '#ffeeb0' : '#fffef8', on ? '#6a0c12' : HUE[c], on ? 4 : 2.5); words(x, v, a + CELL.w / 2, b + CELL.h / 2 + 2, 36, on ? '#fff' : INK); if (on) { x.strokeStyle = INK; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(a + 14, b + 15); x.lineTo(a + CELL.w - 14, b + CELL.h - 13); x.moveTo(a + CELL.w - 14, b + 15); x.lineTo(a + 14, b + CELL.h - 13); x.stroke(); words(x, v, a + CELL.w / 2, b + CELL.h / 2 + 2, 36, '#fff'); } } }
  const btn = (k, t, c, ink = '#fff', px = 28, t2) => { const [a, b, W, H] = B[k]; rr(x, a, b, W, H, 12, c, hot === k ? INK : 'rgba(0,0,0,.25)', hot === k ? 5 : 2); words(x, t, a + W / 2, b + H / 2 + (t2 ? -20 : 2), px, ink, 'center', 900, W - 14); if (t2) words(x, t2, a + W / 2, b + H / 2 + 36, px * 0.62, ink, 'center', 900, W - 14); };
  btn('all', w(['NASUMIČNO', 'RANDOM']), '#2f5ec0'); btn('clear', w(['OBRIŠI', 'CLEAR']), '#8a7a5a'); btn('tv', w(['SPACE: EKRAN', 'SPACE: SCREEN']), '#1c1a2a', '#ffe9a0', 26);
  words(x, n > 6 ? w([`SISTEM 6/${n}`, `SYSTEM 6/${n}`]) : w([`${n} OD 6 BROJEVA`, `${n} OF 6 NUMBERS`]), 855, 68, 30, INK, 'center', 900, 300); words(x, n > 6 ? w([`${R.sixes(n)} šestica, ulog se deli`, `${R.sixes(n)} sixes share the stake`]) : w(['6 do 10 brojeva', '6 to 10 numbers']), 855, 100, 20, '#6a5a3a', 'center', 700, 300);
  words(x, w(['ULOG ZA KOLO', 'STAKE A ROUND']), 855, 134, 19, '#6a5a3a', 'center', 700); btn('sm', '–', '#2f5ec0', '#fff', 46); btn('sp', '+', '#2f5ec0', '#fff', 46); words(x, f.s, 855, 184, 52, INK);
  words(x, w(['KOLA ZAREDOM', 'ROUNDS']), 855, 246, 19, '#6a5a3a', 'center', 700); btn('om', '–', '#2f5ec0', '#fff', 46); btn('op', '+', '#2f5ec0', '#fff', 46); words(x, f.of, 855, 296, 52, INK);
  words(x, w(['ako šesti broj padne prvih 6: x7000', 'the sixth number among the first 6: x7000']), 855, 362, 17, '#8a7a5a', 'center', 700, 300); words(x, w([`DŽEKPOT ZA ULOG ${f.s}`, `JACKPOT AT ${f.s}`]), 855, 389, 18, RED, 'center', 900, 300); words(x, money(R.jackOf(blank ? R.POT : s.pot, f.s)), 855, 415, 32, RED, 'center', 900, 300); words(x, blank ? '' : w([`listića: ${s.slips} od 4`, `slips: ${s.slips} of 4`]), 855, 448, 19, '#6a5a3a', 'center', 700);
  const ok = n >= 6 && !s.no; btn('pay', s.no || (n < 6 ? w([`JOŠ ${6 - n}`, `${6 - n} MORE`]) : w(['UPLATI', 'PAY'])), ok ? '#1a8a34' : '#a89f88', '#fff', s.no ? 30 : 56, ok ? money(f.s * f.of) + w([' para', '']) : undefined);
}

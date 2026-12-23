// ALL THAT THE PC ROOM HAS FOR TIRE: what stands on the monitor of who rides, and the question before it opens. Named in its line of src/door/games.js (`room`); without that line the room knows nothing of it.
import { word } from '../../kit/art.js';
import { PICK, pick, LEVELS } from '../../door/choice.js';
const SANS = '"Segoe UI", Tahoma, system-ui, sans-serif';
// what stands on the monitor of who rides, for the others: how far he is and his time (his own picture stays with him: another page may not look into it)
export function paintRide(x, w, h, q) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f7f8c'); g.addColorStop(1, '#06303a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2d28a'; x.lineWidth = 16; x.lineCap = 'round'; const at = (u) => [24 + u * (w - 48), h * 0.62 + Math.sin(u * 9) * 16]; x.beginPath(); for (let i = 0; i <= 40; i++) x[i ? 'lineTo' : 'moveTo'](...at(i / 40)); x.stroke();
  const [bx, by] = at(q.d || 0); x.fillStyle = '#15171c'; x.beginPath(); x.arc(bx, by - 12, 17, 0, 7); x.fill(); x.fillStyle = '#f5c431'; x.beginPath(); x.arc(bx, by - 12, 7, 0, 7); x.fill(); word(x, 'TIRE', 20, 28, 34, '#fff', { align: 'left' }); word(x, q.s === 'load' ? 'UČITAVA' : q.s === 'pause' ? 'PAUZA' : `${Math.floor((q.t || 0) / 60)}:${String(Math.floor(q.t || 0) % 60).padStart(2, '0')}`, w - 20, 28, 34, '#f5c431', { align: 'right', fit: 170 });
}
// the window on the desktop before it opens: which level, nothing else (his 23 Dec 23:34 and 23:53), and a word of warning
const BX = (i) => { const n = LEVELS.length, w = (900 - (n - 1) * 20) / n; return [40 + i * (w + 20), 74, w, 290]; }, within = (b, x, y) => x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3];
export const at = (x, y) => { for (let i = 0; i < LEVELS.length; i++) if (within(BX(i), x, y)) return 10 + i; return 0; };
export const press = (q) => { if (q < 10 || !LEVELS[q - 10]) return false; pick('tire', { area: LEVELS[q - 10][0] }); return true; };
function tire(x, X, Y, r) { x.fillStyle = '#15171c'; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.strokeStyle = '#2c3038'; x.lineWidth = r * 0.16; x.setLineDash([r * 0.3, r * 0.2]); x.beginPath(); x.arc(X, Y, r * 0.9, 0, 7); x.stroke(); x.setLineDash([]); x.fillStyle = '#f5c431'; x.beginPath(); x.arc(X, Y, r * 0.46, 0, 7); x.fill(); x.fillStyle = '#15171c'; x.beginPath(); x.arc(X, Y, r * 0.16, 0, 7); x.fill(); }
const hills = (x, X, Y, w, h, c, f) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y + h); for (let i = 0; i <= 44; i++) x.lineTo(X + (w * i) / 44, Y + h * f(i / 44)); x.lineTo(X + w, Y + h); x.fill(); };
function level(x, k, X, Y, w, h) {
  const g = x.createLinearGradient(0, Y, 0, Y + h); x.save(); x.beginPath(); x.roundRect(X, Y, w, h, 12); x.clip();
  if (k === 'reef') {
    g.addColorStop(0, '#5fd8d2'); g.addColorStop(0.5, '#1f93a6'); g.addColorStop(1, '#0b3f58'); x.fillStyle = g; x.fillRect(X, Y, w, h); x.fillStyle = 'rgba(255,255,255,.16)'; for (const a of [0.1, 0.36, 0.68]) { x.beginPath(); x.moveTo(X + w * a, Y); x.lineTo(X + w * (a + 0.09), Y); x.lineTo(X + w * (a - 0.06), Y + h); x.lineTo(X + w * (a - 0.24), Y + h); x.fill(); }
    hills(x, X, Y, w, h, '#14607a', (u) => 0.5 + Math.sin(u * 7 + 1) * 0.07 - u * 0.12); for (const [a, b, r, c] of [[0.08, 0.7, 30, '#ff8f5e'], [0.2, 0.78, 22, '#e0556b'], [0.86, 0.5, 34, '#ffd27a'], [0.94, 0.62, 24, '#e0556b']]) { x.strokeStyle = c; x.lineWidth = r * 0.34; x.lineCap = 'round'; for (const q of [-0.7, -0.25, 0.2, 0.65]) { x.beginPath(); x.moveTo(X + w * a, Y + h * b + r * 1.4); x.quadraticCurveTo(X + w * a + q * r * 0.6, Y + h * b, X + w * a + q * r * 1.7, Y + h * b - r * (1.3 - Math.abs(q))); x.stroke(); } }
    hills(x, X, Y, w, h, '#f2d28a', (u) => 0.62 + u * 0.2 + Math.sin(u * 5) * 0.03); tire(x, X + w * 0.5, Y + h * 0.63, 27);
  } else {
    g.addColorStop(0, '#6f8fd0'); g.addColorStop(0.7, '#f3c9a0'); g.addColorStop(1, '#ffe2b8'); x.fillStyle = g; x.fillRect(X, Y, w, h); hills(x, X, Y, w, h, '#8ea3d6', (u) => 0.52 - Math.abs(((u * 3.2 + 0.3) % 1) - 0.5) * 0.5); hills(x, X, Y, w, h, '#5d74b4', (u) => 0.66 - Math.abs(((u * 2.3) % 1) - 0.5) * 0.52);
    hills(x, X, Y, w, h, '#eaf0ff', (u) => 0.36 + u * 0.44 + Math.sin(u * 6) * 0.03); hills(x, X, Y, w, h, '#b9c8f2', (u) => 0.7 + u * 0.2 + Math.sin(u * 8 + 2) * 0.02); for (const [a, b, r] of [[0.74, 0.76, 24], [0.83, 0.82, 32], [0.93, 0.86, 26]]) { x.fillStyle = '#23407a'; x.beginPath(); x.moveTo(X + w * a, Y + h * b - r * 2.2); x.lineTo(X + w * a + r * 0.8, Y + h * b); x.lineTo(X + w * a - r * 0.8, Y + h * b); x.fill(); } tire(x, X + w * 0.42, Y + h * 0.47, 27);
  } x.restore();
}
export function ask(D, x, w) {
  const [X, Y, , h] = w.box, hot = D.btn(D.mx, D.my), P = PICK.tire, line = (t, dx, y, c = '#e8ecf2', f = `500 27px ${SANS}`) => { x.textAlign = 'left'; x.fillStyle = c; x.font = f; x.fillText(t, X + dx, Y + y); };
  LEVELS.forEach(([k, name], i) => { const [bx, by, bw, bh] = BX(i), on = P.area === k; level(x, k, X + bx, Y + by, bw, bh); x.fillStyle = 'rgba(8,10,20,.62)'; x.beginPath(); x.roundRect(X + bx, Y + by + bh - 58, bw, 58, [0, 0, 12, 12]); x.fill(); line(name, bx + 20, by + bh - 18, on ? '#ffdc6a' : '#fff', `800 33px ${SANS}`); x.strokeStyle = on ? '#f5c431' : hot === 10 + i ? '#fff' : 'rgba(255,255,255,.22)'; x.lineWidth = on ? 7 : 3; x.beginPath(); x.roundRect(X + bx, Y + by, bw, bh, 12); x.stroke(); });
  line('Pet deonica u jednom spustu, oko 20 minuta. Svaki put druga staza.', 44, 418, '#fff'); line('Teška igra: traži dobru grafičku i dugo se učitava.', 44, 464); line('TAB te vraća na desktop. Ili ESC, pa Get up.', 44, 510, '#7dffa8');
  for (const [i, bx, bw, t] of [[1, 40, 240, 'OTVORI'], [2, 304, 200, 'NEĆU']]) { x.fillStyle = i === 1 ? (hot === i ? '#ffdc6a' : '#f5c431') : hot === i ? '#4a5878' : '#2c3a50'; x.beginPath(); x.roundRect(X + bx, Y + h - 96, bw, 64, 8); x.fill(); x.fillStyle = i === 1 ? '#16202f' : '#fff'; x.font = `800 29px ${SANS}`; x.textAlign = 'center'; x.fillText(t, X + bx + bw / 2, Y + h - 54); } x.textAlign = 'left';
}

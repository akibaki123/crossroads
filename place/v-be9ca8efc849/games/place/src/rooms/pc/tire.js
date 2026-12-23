// ALL THAT THE PC ROOM HAS FOR TIRE: what stands on the monitor of who rides, and the question before it opens. Named in its line of src/door/games.js (`room`); without that line the room knows nothing of it.
import { word } from '../../kit/art.js';
const SANS = '"Segoe UI", Tahoma, system-ui, sans-serif';
// what stands on the monitor of who rides, for the others: how far he is and his time (his own picture stays with him: another page may not look into it)
export function paintRide(x, w, h, q) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f7f8c'); g.addColorStop(1, '#06303a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2d28a'; x.lineWidth = 16; x.lineCap = 'round'; const at = (u) => [24 + u * (w - 48), h * 0.62 + Math.sin(u * 9) * 16]; x.beginPath(); for (let i = 0; i <= 40; i++) x[i ? 'lineTo' : 'moveTo'](...at(i / 40)); x.stroke();
  const [bx, by] = at(q.d || 0); x.fillStyle = '#15171c'; x.beginPath(); x.arc(bx, by - 12, 17, 0, 7); x.fill(); x.fillStyle = '#f5c431'; x.beginPath(); x.arc(bx, by - 12, 7, 0, 7); x.fill(); word(x, 'TIRE', 20, 28, 34, '#fff', { align: 'left' }); word(x, q.s === 'load' ? 'UČITAVA' : q.s === 'pause' ? 'PAUZA' : `${Math.floor((q.t || 0) / 60)}:${String(Math.floor(q.t || 0) % 60).padStart(2, '0')}`, w - 20, 28, 34, '#f5c431', { align: 'right', fit: 170 });
}
// the window on the desktop before it opens
export function ask(D, x, w, icon) {
  const [X, Y, , h] = w.box, hot = D.btn(D.mx, D.my), line = (t, y, c = '#e8ecf2', f = `500 29px ${SANS}`) => { x.fillStyle = c; x.font = f; x.fillText(t, X + 200, Y + y); }; icon(x, w.id, X + 108, Y + 136, 130, D.games[w.id]);
  line('Teška igra: traži dobru grafičku i dugo se učitava.', 110); line('TAB te vraća na desktop. Ili ESC, pa Get up.', 170, '#7dffa8');
  for (const [i, bx, bw, t] of [[1, 40, 240, 'OTVORI'], [2, 304, 200, 'NEĆU']]) { x.fillStyle = i === 1 ? (hot === i ? '#ffdc6a' : '#f5c431') : hot === i ? '#4a5878' : '#2c3a50'; x.beginPath(); x.roundRect(X + bx, Y + h - 96, bw, 64, 8); x.fill(); x.fillStyle = i === 1 ? '#16202f' : '#fff'; x.font = `800 29px ${SANS}`; x.textAlign = 'center'; x.fillText(t, X + bx + bw / 2, Y + h - 54); } x.textAlign = 'left';
}

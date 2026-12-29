// THE BOXES ON THE SHELF, and where each is now. A box is one thing in one place: on the shelf (''), in somebody's hands (his id), on a table ('a', 'b'). Whoever asks first has it; the rest is as if they had not asked.
// Pure: every page runs it on the same acts. s.box[name] where it is, s[table] the game that lies there or null. A new game: a line here, its folder, its line in GAMES of index.js.
import { TABLES } from './pieces.js';
// game: which; shelf: where it stands there, [x along the back wall, y, z from the wall], how it leans; use: what on the shelf one points at (two boxes of one game are one thing to him)
export const TRY = /[?&]toranj=igra/.test((globalThis.location && location.search) || '') ? 'toranj' : null;   // (?toranj=igra: the tower stands on the sunken table already)
export const BOXES = {
  sah: { game: 'sah', use: 'sah', shelf: [0.6, 0.955, 0.27, 0.1] },
  sah2: { game: 'sah', use: 'sah', shelf: [0.66, 0.955, 0.15, 0.06] },
  toranj: { game: 'toranj', use: 'toranj', shelf: [0.64, 1.395, 0.16, 0] },
  vojvoda: { game: 'vojvoda', use: 'vojvoda', shelf: [0.18, 0.955, 0.2, 0.12], only: 'a' },   // (six sit round it: it goes only on the big table)
  bezi: { game: 'bezi', use: 'bezi', shelf: [1.02, 0.519, 0.2, 0.12] },
};
const ids = TABLES.map((T) => T.id), isTable = (w) => ids.includes(w);
export const start = () => Object.fromEntries(Object.keys(BOXES).map((b) => [b, '']));
// the box somebody carries, the one on a table, the first of a game that is home
export const carried = (s, id) => (id && !isTable(id) ? Object.keys(BOXES).find((b) => s.box[b] === id) || null : null);
export const onTable = (s, T) => Object.keys(BOXES).find((b) => s.box[b] === T) || null;
export const gameOn = (s, T) => { const b = onTable(s, T); return b ? BOXES[b].game : null; };
export const home = (s, use) => Object.keys(BOXES).find((b) => BOXES[b].use === use && s.box[b] === '') || null;
const busy = (s, T) => !!(s[T] && s[T].seat.some(Boolean));
// use: what was pressed ('sah', 'bezi' on the shelf; 'table_a'); games: { name: { start(t, n) } }
export function rule(s, use, m, who, t, games) {
  if (!m || typeof m !== 'object') return false; who = String(who || '');
  if (m.k === 'home') { const b = BOXES[m.box] ? m.box : null; if (b && s.box[b] && !isTable(s.box[b]) && (s.box[b] === who || s.box[b] === m.of)) s.box[b] = ''; return true; }
  if (m.k === 'tap' && Object.values(BOXES).some((b) => b.use === use)) { const mine = carried(s, who); if (mine) { if (BOXES[mine].use === use) s.box[mine] = ''; return true; } const b = home(s, use); if (b && who && !isTable(who)) s.box[b] = who; return true; }
  if (m.k === 'tap' && use.startsWith('table_')) { // (m.busy: whoever clicked sees people at a game that is played on a page of its own) a click on a table: what he carries is put down there; with empty hands the game nobody plays is packed. m.s: the seat he stands nearest to (white looks at him)
    const T = use.slice(6); if (!isTable(T) || !who || busy(s, T) || m.busy) return true; const mine = carried(s, who), lies = onTable(s, T); if (mine && BOXES[mine].only && BOXES[mine].only !== T) return true;
    if (!mine) { if (lies) { s.box[lies] = who; s[T] = null; } return true; } if (lies) s.box[lies] = ''; s.box[mine] = T; s.laid = (s.laid | 0) + 1; s[T] = games[BOXES[mine].game].start(t, s.laid, TABLES.find((q) => q.id === T), Number.isInteger(m.s) ? m.s : -1); return true; }
  return false;
}

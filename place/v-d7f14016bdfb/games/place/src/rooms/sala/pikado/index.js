// Darts in the hall: 301, in the room itself, up to four at it or one from the house. rule.js the flight, the board, the game (pure) · hand.js the mouse, his eyes, the numbers of its feel (pure) · grip.js the dart and the hand on it ·
// body.js how he stands and throws · bot.js who throws for the house · play.js all of it alive · look.js · sound.js.
import { rule, start, keep, mine, seatOf, LAW, LINE, BOARD } from './rule.js';
const PI = Math.PI, uses = {};
// its own metres: the wall behind it is x 0, whoever throws stands at -x and looks to +x, his right is +z. Four places: whoever comes takes the first one free; the first stands at the line, the others wait behind it
export const WAIT = [[LINE + 0.78, -0.38], [LINE + 0.78, 0.38], [LINE + 0.4, 0.45], [LINE + 0.4, -0.45]];   // [from the board's face, to his right]
export const X = (u) => -BOARD.deep - u;
WAIT.forEach(([u, r], i) => { uses[i] = { kind: 'play', free: true, act: 'pikado', at: [X(0), 1.62, 0], stand: [X(LINE + 0.3), 0], yaw: PI / 2, size: 0.62, reach: 3.35, eyes: { y: 1.55, out: 0.08, to: [X(0), BOARD.y, 0], fov: 50 },
  when: (st, t, L, all, me) => { const S = st.pikado, real = S.P.filter((q) => !q.bot); if (real.length >= LAW.MOST || seatOf(S, me) >= 0) return false; const on = (k) => real.some((q) => q.u === String(k)); return !on(i) && [0, 1, 2, 3].slice(0, i).every(on); } }; void u; void r; });
export const LAMP = [X(0.62), 2.2];
export default {
  id: 'pikado', uses, near: true, state: start, keep,
  rule(S, m, who, t) { if (m && m.k === 'mine') mine(S, m); else rule(S, m, who, t); },
  lights: [{ at: [LAMP[0], LAMP[1] - 0.03, 0], color: 0xffe0b0, power: 0.62, soft: 0.05, size: 0.07, far: 2.6, free: 1, shine: 0 }],
  build: (kit, T) => import('./play.js').then((m) => m.build(kit, T)),
};

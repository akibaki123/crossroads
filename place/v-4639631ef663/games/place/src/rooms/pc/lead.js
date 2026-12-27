// Who leads the match, as the PC room's lights say it (pure: test/house-touch.mjs). Positive: the red half (+z), negative: the blue one; 0: nothing running, or level. From what door.match already says.
import { halfOf } from './wall.js';
export const LEAD = { FULL: 6, TOWER: 2, B: 0.45, REACH: 3.8, RUN: 1.3 };   // FULL: kills ahead at which the lights say all they can; a tower is worth TOWER kills; B: where the two colours meet on the side walls when level; REACH: m it creeps; RUN: s a kill takes through a side
export function lead(m) {
  if (!m || !m.score || (m.state !== 'play' && m.state !== 'paused' && m.state !== 'over')) return 0;
  const red = halfOf(0, m); if (red === 2) return 0; const tw = m.towers || [0, 0], d = (m.score[0] - m.score[1]) + LEAD.TOWER * ((tw[0] || 0) - (tw[1] || 0));   // (towers: how many still stand)
  return Math.max(-1, Math.min(1, (red === 1 ? -d : d) / LEAD.FULL));
}
export const meet = (L) => LEAD.B - L * LEAD.REACH;
// whose side a kill or a fallen tower runs through (0 red's half, 1 blue's, -1 nobody's)
export function ran(ev, m) { if (!ev || (ev.what !== 'kill' && ev.what !== 'tower')) return -1; const team = ev.what === 'tower' ? 1 - ev.team : ev.who ? ev.who.team : ev.whom ? 1 - ev.whom.team : null; if (team !== 0 && team !== 1) return -1; const h = halfOf(team, m); return h === 2 ? team : h; }

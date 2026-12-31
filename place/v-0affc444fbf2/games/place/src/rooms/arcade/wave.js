// What moves by itself in the pinball room, as numbers (pure: test/house-touch.mjs): the wave of light that runs round the machines, the record that sets one off, where a clown's head turns, the claw's twitch.
// Everything is a sum of the shared clock, of where people stand, or of what the room already knows (the boxer's last blow, a machine's best score): nothing of its own is sent.
import { PINS, DUMMIES, BOXER } from './places.js';
// EVERY: s between two waves that come by themselves; STEP: s from one machine to the next round the room; LONG: s one machine is lit; SPEED: m/s a wave runs out from the machine it starts at; HARD: a blow this hard starts one
export const WAVE = { EVERY: 19, STEP: 0.17, LONG: 0.7, SPEED: 5, HARD: 600, ECHO: 0.85 };
// the way round: along the row, then on round the room, the boxer last
export const RING = ['high-tide', 'overwound', 'noon', 'mammoth', 'knock-on', 'magnetar', 'elsewhere', 'light', 'ball', 'whack', 'water', 'basket', 'shoot', 'clowns', 'shoot2', 'loop', 'claw', 'bokser'];
export const spotOf = (id) => PINS.find((m) => m.id === id) || DUMMIES[id] || (id === 'bokser' ? BOXER : null);
const bump = (u) => (u > 0 && u < WAVE.LONG ? Math.sin(Math.PI * u / WAVE.LONG) ** 2 : 0);
// how much brighter machine `id` is at time t (0 .. 1.6). ev: null, or { from: a machine's id, t: when it started }; while one of those runs, the one that comes by itself waits
export function boost(id, t, ev) {
  if (ev && t >= ev.t && t - ev.t < 5) { const a = spotOf(ev.from), b = spotOf(id); if (!a || !b) return 0; const u = t - ev.t - Math.hypot(a.x - b.x, a.z - b.z) / WAVE.SPEED; return 1.6 * Math.max(bump(u), bump(u - WAVE.ECHO)); }   // (twice from the same place: where it happened can't be missed)
  const i = RING.indexOf(id); return i < 0 ? 0 : bump((((t % WAVE.EVERY) + WAVE.EVERY) % WAVE.EVERY) - i * WAVE.STEP);
}
// a record on a pinball: somebody's score goes past the best there was when his game began. w: what this page keeps of one machine ({}); sc: door.score(use). true: it happened now
export function record(w, sc) {
  if (!sc) return false; const n = sc.score || 0, best = sc.best || 0;
  if (w.mark === undefined) { w.mark = best; w.fired = false; } else if (n < w.last) { w.mark = w.best; w.fired = false; }   // (a new game)
  w.last = n; w.best = Math.max(w.best || 0, best); if (w.fired || !(w.mark > 0) || !(n > w.mark)) return false; w.fired = true; return true;
}
// where a clown's head looks, from straight ahead: at whoever is nearest before the booth, else slowly to and fro. head: [x, z]; front: the booth's way; people: [[x, z]], the room's metres
export const TURN = 1.15;
export function clownYaw(head, front, people, t, i) {
  let best = null, bd = 6; for (const [x, z] of people) { const d = Math.hypot(x - head[0], z - head[1]), a = Math.atan2(x - head[0], z - head[1]) - front, w = Math.atan2(Math.sin(a), Math.cos(a)); if (d < bd && Math.abs(w) < 2.2) { bd = d; best = w; } }
  return best == null ? 0.6 * Math.sin(t * 0.35 + i * 2.1) : Math.max(-TURN, Math.min(TURN, best));
}
// the claw twitches now and then: { x: sideways, y: down }, metres
export function claw(t) { const u = ((t % 7.3) + 7.3) % 7.3, again = ((t % 29) + 29) % 29; const q = u < 1.1 ? u : again > 3 && again < 4.1 ? again - 3 : -1; if (q < 0) return { x: 0, y: 0 }; const k = Math.exp(-q * 3.5); return { x: Math.sin(q * 24) * 0.04 * k, y: q < 0.5 ? -Math.sin(q / 0.5 * Math.PI) * 0.07 : 0 }; }

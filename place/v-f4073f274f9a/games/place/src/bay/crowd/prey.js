// WHICH PLAYER A BEAST GOES FOR, AND WHEN (his 1 Jan 2027: "i noticed cougar rarely killed me when my friend activated it", and his yes to: after its first few guests it goes for the players on purpose, wherever they are in the casino, about 9 times out of 10; only running out of the door in time saves you).
// Only the house's keeper asks this; what comes out of it goes over the line (`prey`), so every page has the same hunt. How it goes after him: hunt.js.
//   prey(E, t): E: [{ who, x, y, z }] the players as they are now -> { who, x, z, out } to tell everybody, or null. x, z: where he will be when what the crowd does now is seen
import { DT, LATE } from './sim.js';
export const PREY = { TAKES: 0.9, AFTER: [2, 3], GAP: 3, EACH: 3.2, EVERY: 0.2, RUN: 6, DOOR: 4 };   // how many of ten it wants at all; so many guests come first; at most so many guests between two players; s a player takes it; s between two looks; m/s at most; m from the door from where on one more stride may be outside
const AHEAD = LATE + DT;   // (and what is drawn is a step behind that)
// the same die for the same player and the same hunt, whoever keeps the house by then
const die = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function createPrey({ sim, place }) {
  let at = 0, was = new Map(), last = null; const y0 = place.hall ? place.hall.from[1] : 0, door = place.hall && place.hall.pass, room = place.indoors || (() => true);
  // in the room, on its floor or on something that stands on it, in the middle of a jump too; not before the door
  const inside = (q) => room(q.x, q.y, q.z) && q.y > y0 - 0.6 && q.y < y0 + 1.9;
  return (E, t) => {
    const B = sim.beast; if (!B) { was.clear(); return null; } if (t - at < PREY.EVERY && t >= at) return null; at = t;
    const now = new Map(), L = E.map((q) => { const o = was.get(q.who), dt = o ? t - o.t : 0; let x = 0, z = 0; if (o && dt < 1) { x = (q.x - o.x) / dt; z = (q.z - o.z) / dt; const v = Math.hypot(x, z); if (v > PREY.RUN) x = z = 0; } now.set(q.who, { t, x: q.x, z: q.z }); const p = { who: q.who, x: q.x + x * AHEAD, y: q.y, z: q.z + z * AHEAD }; const on = inside(p); if (!on && inside(q) && door && Math.hypot(q.x - door[0], q.z - door[1]) > PREY.DOOR) return { ...q, in: true }; return { ...p, in: on }; }); was = now;   // (running along a wall he isn't outside yet: there is one door)
    if (B.over || B.gone) return null; const say = (q, out) => ({ who: q.who, x: Math.round(q.x * 100) / 100, z: Math.round(q.z * 100) / 100, ...(out ? { out: 1 } : {}) });
    const id = B.next ? B.next.who : B.who;
    if (id) { if (!B.kills) return null; const q = L.find((p) => p.who === id); if (!q) return say({ who: id, x: 0, z: 0 }, true); return !q.in || B.next || B.act === 'run' || B.act === 'leap' ? say(q, !q.in) : null; }
    const want = L.filter((q) => q.in && !B.had.includes(q.who) && die(q.who + ':' + B.t0) < PREY.TAKES); if (!want.length) return null;
    // mixed in with the guests, so that it doesn't look like a list; when there are many players or little time, one right after the other
    const left = B.secs - (sim.tick - B.t0) * DT, first = !B.had.some((w) => w !== B.by) && !B.ran.length, gap = left < want.length * PREY.EACH + 3 ? 0 : Math.min(PREY.GAP, Math.floor((B.n - B.kills) / (want.length + 1)));
    if (first ? B.kills < PREY.AFTER[die('first' + B.t0) < 0.5 ? 0 : 1] : B.kills - B.pk < gap) return null;
    const stay = last && t - last.t < 1 && want.find((q) => q.who === last.who), q = stay || want.sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z) || (a.who < b.who ? -1 : 1))[0]; if (!stay) last = { who: q.who, t }; return say(q);   // (the crowd's clock hears of it a moment later: till then it is the same one)
  };
}

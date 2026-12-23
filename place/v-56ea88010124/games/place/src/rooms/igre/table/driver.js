// Which page thinks for the people from the house: the one who came first of those awake in the room. The same answer on every page.
import { roomAt } from '../../../plan.js';
export function driverOf(kit) { const d = kit.door(); let b = null; for (const p of d.people.values()) { if (p.away) continue; const my = d.me && p.id === d.me.id, w = my ? kit.body(p.id) : null, o = my ? w && w.b : d.at(p.id, 0); if (!o) continue; const q = roomAt(kit.H, o.x, o.z); if (!q || q.id !== kit.room.id) continue; if (!b || (p.n ?? 0) < (b.n ?? 0)) b = p; } return !!(b && d.me && b.id === d.me.id); }

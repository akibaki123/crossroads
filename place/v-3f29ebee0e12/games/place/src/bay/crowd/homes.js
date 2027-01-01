// EVERY PLACE HAS ITS OWN PEOPLE (his 1 Jan 2027: "when you get cougar casino is empty. when you sit at that slot making people, casino is empty ... just spawn"). On the keeper's page only; what it decides goes to everybody as { k: 'crowd', put } (sim.js).
//   quarters: the casino's hall, its terrace, the town, the ice corner (place.quarter), each shore no way leads to. How many belong to each: as many as are there when the evening opens.
//   Whoever is needed somewhere (a winner of the big house, a medic, a new dealer) is somebody who isn't here, then somebody of a place that has too many, last somebody of a place without a player in it; never so that a place is left empty.
//   A place that has too few gets them back one by one: on a free chair or on his feet where no player can see it; where everything is seen they come in on foot from outside.
import { LOST } from './hunt.js';
export const HOMES = { HIDE: 14, CONE: [-0.25, 0.35], HIGH: 1.3, INTO: 19,   // m from any player somebody may appear or vanish behind his back; how far to the side a player sees (cosine; the widest screen sees 60 degrees, this is 70, and the first one right behind his back, 105: he may turn round meanwhile); who is up in the air sees further round under him: m for each m of height; from farther than this the casino's room is only a picture in its door (place/index.js `see`)
  SLACK: [2, 0.09], EVERY: 1, LEAST: 0.85,               // so many may be missing before somebody comes (people, or a part of them); s between two; so full a place stays when the big house takes people out of it
  CALM: 8, NEAR: 1.1, WALK: 34, DOOR: 2.3 };             // s after a beast has gone out; m from the next one; m somebody walks in from at most; m to either side of the middle of the casino's door one sees through
const hyp = Math.hypot;

export function createHomes({ sim, place, shores }) {
  const { G, H, part } = sim, N = G.N, quarter = place.quarter || (() => 'town'), room = (x, y, z) => !!(place.indoors && place.indoors(x, y, z)), D = place.hall && place.hall.pass;   // (pass: the middle of the casino's door, x z)
  const nodeQ = N.map((n, i) => (shores.has(part[i]) ? 'shore' + part[i] : quarter(n.x, n.y, n.z))), perchQ = H.map((h) => (shores.has(part[h.node]) ? 'shore' + part[h.node] : quarter(h.at[0], h.at[1], h.at[2]))), names = [...new Set(nodeQ)];
  const of = (p) => (p.home >= 0 ? perchQ[p.home] : p.st === 'back' && p.goal >= 0 ? nodeQ[p.goal] : shores.has(part[p.n]) ? 'shore' + part[p.n] : quarter(p.x, p.y, p.z)), here = (p) => p.st !== 'gone' && !LOST[p.st] && !(p.job && p.job.do !== 'work');
  const count = () => { const o = {}; for (const q of names) o[q] = { all: 0, sit: 0 }; for (const p of sim.L) if (here(p)) { const c = o[of(p)]; if (c) { c.all++; if (p.home >= 0) c.sit++; } } return o; }, aim = count();
  // ---- who sees what. E: [{ x, y, z, yaw }], a player's eyes; who sits at a game has two: his body's and his game's camera's
  const through = (e, x, z) => { if (!D) return true; const a = e.z - D[1], b = z - D[1]; if (!e.room && hyp(e.x - D[0], a) > HOMES.INTO) return false; if (Math.abs(a) < 3 && Math.abs(e.x - D[0]) < 4) return true; if (a * b >= 0) return hyp(x - D[0], b) < 5; return Math.abs(e.x + (x - e.x) * a / (a - b) - D[0]) < HOMES.DOOR; };   // (into the casino and out of it one sees only through its door)
  const looks = (e, X, Z, d) => { let m = -1; for (const s of e.turn > 0.3 || e.turn < -0.3 ? [0, 0.25, 0.5, 0.75] : [0]) { const a = e.yaw + e.turn * s; m = Math.max(m, (X * Math.sin(a) + Z * Math.cos(a)) / d); } return m; };   // (how near the middle of his picture it is, 1 right in it; who is turning round, where he will look till everybody's page has shown it)
  const unseen = (E, x, z, r = HOMES.HIDE, y = 1, cone = HOMES.CONE[1]) => { let m = 1e9; const inside = room(x, Math.max(y, 1.79), z); for (const e of E) { const X = x - e.x, Z = z - e.z, d = hyp(X, Z), up = Math.abs((e.y ?? y) - y) * HOMES.HIGH; if (d < Math.max(3, r * 0.5)) return -1; if (inside !== (e.room ??= room(e.x, e.y ?? 1.79, e.z)) && !through(e, x, z)) { m = Math.min(m, d); continue; } if (d < Math.max(r, up) || looks(e, X, Z, d) > cone) return -1; m = Math.min(m, d); } return m; };   // (m to the nearest player, or -1: somebody would see it)
  const back = (E, x, z, y) => unseen(E, x, z, HOMES.HIDE, y, HOMES.CONE[0]) > 0;
  const C = {
    aim, count, of, unseen, names,
    // somebody who can be taken away: [i, ...], at most n, the best first. to: the quarter he is wanted in (who is there already doesn't make it emptier); first(p): of two alike this one. The ones nobody would miss only, if `last` is not set
    spare(E, n, { to = null, first = null, last = true, ok = null } = {}) {
      const now = count(), seats = new Set(E.map((e) => e.q ??= quarter(e.x, e.y ?? 1, e.z))), L = [];
      for (const p of sim.L) { if (ok && !ok(p)) continue; if (p.st === 'gone') { L.push([0, 1e6, p]); continue; } if ((p.st !== 'walk' && p.st !== 'idle') || p.f || p.wait || p.job) continue; const q = of(p); if (q.startsWith('shore')) continue; const d = unseen(E, p.x, p.z, HOMES.HIDE, p.y); if (d < 0) continue; const over = now[q].all - aim[q].all; L.push([q === to ? 1 : over > 0 ? 2 : seats.has(q) ? 9 : 3, d + (first && first(p) ? 1e4 : 0) + (back(E, p.x, p.z, p.y) ? 1e3 : 0), p, q]); }
      L.sort((a, b) => a[0] - b[0] || b[1] - a[1]); const out = []; for (const [k, , p, q] of L) { if (out.length >= n) break; if (k === 9 || (k > 2 && !last)) break; if (k > 1) { const c = now[q], floor = k === 2 ? aim[q].all : aim[q].all * HOMES.LEAST; if (c.all <= floor) continue; c.all--; } out.push(p.i); } return out;
    },
    // the place that misses most, for its size (shut: not this one now; any: be it only one)
    wants(shut = null, any = false) { const now = count(); let b = null; for (const q of names) { if (q === shut) continue; const a = aim[q].all, m = a - now[q].all; if (m < (any ? 1 : Math.max(HOMES.SLACK[0], a * HOMES.SLACK[1]))) continue; if (!b || m / a > b.part) b = { q, part: m / a, sit: aim[q].sit - now[q].sit }; } return b; },
    // where somebody can appear there: { h } a chair or a place to watch from, { node } on his feet, { node, h | to } on his feet outside, and he walks in; null: everybody looks
    spot(E, { q, sit = 0 }, rnd = Math.random) {
      const busy = (x, z) => sim.L.some((p) => p.st !== 'gone' && hyp(p.x - x, p.z - z) < HOMES.NEAR), pick = (L) => L[Math.floor(rnd() * L.length)], best = (L, f) => { const o = L.filter((i) => back(E, ...f(i))); return pick(o.length ? o : L); }, chairs = H.map((h, i) => i).filter((i) => perchQ[i] === q && sim.open(i)), ok = (x, y, z) => unseen(E, x, z, HOMES.HIDE, y) > 0 && !busy(x, z);
      if (sit > 0) { const L = chairs.filter((i) => ok(...H[i].at)); if (L.length) return { h: best(L, (i) => [H[i].at[0], H[i].at[2], H[i].at[1]]) }; } const F = N.map((n, i) => i).filter((i) => nodeQ[i] === q && !sim.closed(i) && ok(N[i].x, N[i].y, N[i].z)); if (F.length) return { node: best(F, (i) => [N[i].x, N[i].z, N[i].y]) };
      if (q.startsWith('shore')) return null; const h = chairs.length ? pick(chairs) : -1, to = h >= 0 ? H[h].node : pick(N.map((n, i) => i).filter((i) => nodeQ[i] === q)), W = G.way(to).D; let b = -1, bd = HOMES.WALK; N.forEach((n, i) => { if (nodeQ[i] !== q && W[i] < bd && ok(n.x, n.y, n.z)) { bd = W[i]; b = i; } }); return b < 0 ? null : h >= 0 ? { node: b, h } : { node: b, to };
    },
  };
  return C;
}

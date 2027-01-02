// The crowd of the bay: what they do (sim.js, the same on every page), how they look (look.js, bodies.js), and the little that goes over the line: what frightens them, who has to make room, and the sum of it all.
import { createSim, roomOf, roomCut, CROWD, DT, LATE } from './sim.js';
import { rest, due, pause } from '../core/breath.js';
export { roomOf };
import { readBodies } from './bodies.js';
import { CrowdLook } from './look.js';
import { navOf, LOST } from './hunt.js';
import { Gore } from './gore.js';
import { createPrey } from './prey.js';   // (which player a beast goes for, and when)
import { createHomes, HOMES } from './homes.js';   // (how many belong to the hall, the town, the ice, and who is taken from where)
export const FIT = { people: CROWD.COUNT, GUESTS: 20, MOST: 13 };   // so many people in the bay, players among them; at most so many of the big house's own people at a time; so many at most on a shore no way leads to (the volcano), who work there not counted
export async function createCrowd({ scene, place, count = FIT.people, bodies = null, extra = [] }) {
  if (!place.walks || !place.walks.length) return null;
  // extra: bodies a game brings along (its `people`): nobody of the town wears them until they come out of its door
  const own = bodies || readBodies(await (await fetch(new URL('./bodies.bin', import.meta.url))).arrayBuffer()), B = own.concat(extra); await rest(); const nav = place.hall ? navOf(place, place.hall) : null; await rest(); const cut = roomCut(place); let room = null; for (;;) { const q = cut.next(); if (q.done) { room = q.value; break; } if (due()) await pause(); } const sim = createSim({ walks: place.walks, perches: place.perches || [], count, bodies: own.length, nav, room }); await rest(); const made = await CrowdLook.shapes(B, place.perches || []), look = new CrowdLook(scene, sim, B, place.perches || [], place.lightAt, made); await rest(); let begun = false, slow = 0, line = null, capAt = 0, sumAt = 0, needAt = -9; const prey = createPrey({ sim, place }); const told = {}, gore = new Gore(scene, sim, look, place);   // (place.hall: where things may hunt)
  const C = {
    mooch(e) { if (!sim.input(e, e.t)) need(); },   // (core/mooch.js: somebody comes up to a player)
    sim, look, count, gore, set news(f) { gore.news = f; },
    input(e) { if (e.what === 'come') { if (line && line.keeps) bring(e); return; } if (!sim.input(e.play ? { k: 'play', v: e.at, spot: e.spot } : { k: e.seat ? 'seats' : e.k, what: e.what, at: e.at, s: e.s, r: e.r, secs: e.secs, spot: e.spot, on: e.on, out: e.out, in: e.in, node: e.node, put: e.put, come: e.come, hunt: e.hunt, prey: e.prey, staff: e.staff, crew: e.crew, fell: e.fell, fled: e.fled }, e.t)) need(); },
    seats(spot, seats, t) { const on = seats.map((x) => !!x), k = JSON.stringify(on); if (told[spot] === k || !sim.tables[spot]) return; told[spot] = k; if (line && line.keeps) line.tell([{ e: { k: 'crowd', seat: 1, spot, on, t } }]); },
    save: () => sim.save(), load(d) { if (sim.load(d)) begun = true; for (const e of look.P) e.fresh = true; look.stepped(); look.stepped(); for (const e of look.P) e.jump = false; },
    // the keeper, now and then: who goes and who comes (never before anybody's eyes), and the sum everybody can hold his own against
    keep(l, me, seatOf = null, here = true) {   // (here: false while he himself is in another room of the house; seatOf(id): the spot a player sits at, for where his game's camera looks from)
      if (seatOf) spotOf = seatOf; const t = l.now(); if (begun) for (let k = 0, w = Math.floor((t - LATE) / DT) - 5; sim.tick < w && k < 60; k++) sim.step();   // (a page behind another window keeps the house, and draws nothing)
      const E = eyes(l, me); hurtOnes(l, me, t, here); if (t - capAt > HOMES.EVERY) { capAt = t; const put = (i, o) => l.tell([{ e: { k: 'crowd', put: { i, ...o }, t } }]);
        const want = Math.max(0, C.count - players(l)), here = sim.L.filter((p) => p.st !== 'gone').length, over = here - want; if (sim.beast) calm = t + HOMES.CALM;
        // too many (a player has come in, who was hurt has got up): out of the places that have too many, seen by nobody
        if (over > 0) { const lost = sim.L.filter((p) => p.st === 'down' && !p.job && sim.tick - p.hx > 700 && homes.unseen(E, p.x, p.z, HOMES.HIDE, p.y) > 0).map((p) => p.i), o = lost.concat(homes.spare(E, over, { ok: (p) => p.st !== 'gone' })).slice(0, over); if (o.length) l.tell([{ e: { k: 'crowd', out: o, t } }]); }
        // a place that misses somebody: who isn't here, or one of too many elsewhere, is there now. The hall waits till the beast has gone: it is meant to be felt
        else { const w = homes.wants(t < calm ? 'hall' : null) || (over < 0 ? homes.wants(t < calm ? 'hall' : null, true) : null); if (w) { const [i] = homes.spare(E, 1, { last: false, ok: over < 0 ? (p) => p.st === 'gone' : null }), at = i === undefined ? null : homes.spot(E, w); if (at) put(i, at); } }
        for (const k of shores) { const L = sim.L.filter((p) => p.st !== 'gone' && p.st !== 'work' && !LOST[p.st] && !p.job && sim.part[p.n] === k); if (L.length <= FIT.MOST) continue;   // (an evening kept from before may have half the town over there: they are in the town again, two a second, the furthest first)
          const o = L.filter((p) => p.st === 'walk' || p.st === 'idle').map((p) => [homes.unseen(E, p.x, p.z, HOMES.HIDE, p.y), p.i]).filter((q) => q[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, Math.min(2, L.length - FIT.MOST)); for (const [, i] of o) { const at = homes.spot(E, { q: 'town' }); if (at) put(i, at); } } }
      if (t - sumAt > 8 && l.people.size > 1) { sumAt = t; const k = [...sim.sums.keys()].filter((q) => q < sim.tick - 10).pop(); if (k) l.ev('crowdsum', { k, h: sim.sums.get(k) }); }
    },
    on(l) { line = l; }, ev(name, d) { if (name === 'crowdsum' && !line.keeps) { const h = sim.sums.get(d.k); if (h !== undefined && h !== d.h) need(); } },
    frame(dt, cam, now, me, friends, sunk = 0, plays = null) {   // (plays: the spot he sits or stands at himself: nobody is drawn between his eyes and it)
      const T = (now - LATE) / DT; if (!begun) { if (now <= 0) return; begun = true; sim.start(now - LATE); } let k = 0; const w = Math.floor(T); while (sim.tick < w && k++ < 400) { sim.step(); if (w - sim.tick < 2) look.stepped(); }
      look.sight = plays; gore.frame(dt, T, sunk); look.frame(dt, Math.max(0, Math.min(1, T - sim.tick)), cam, [me, ...friends], sunk);
      slow += ((dt > 0.034 ? 1 : 0) - slow) * 0.01; if (slow > 0.6 && look.scale > 0.45) { look.scale *= 0.8; slow = 0; }   // (a slow PC sees the lighter bodies sooner)
    },
    staffed: (spot) => { let any = false; for (let i = 0; i < sim.H.length; i++) { const h = sim.H[i]; if (h.spot !== spot || (h.do !== 'work' && h.do !== 'own')) continue; any = true; if (!sim.empty.some((e) => e[0] === i)) return true; } return !any; },   // (is there a dealer left)
    react(spot, act, s) { const p = sim.player(spot); if (p && p.there) { const e = look.P[p.i]; e.fx = act; e.fxT = look.T + s; } },   // (the one who plays there: 'press', glad, sorry; only seen)
    sitters: (spot, secs = 0) => sim.L.filter((p) => p.home >= 0 && (p.st === 'sit' || (secs && p.st === 'hold')) && p.t * DT >= secs && sim.H[p.home].spot === spot).map((p) => sim.H[p.home].seat).sort((a, b) => a - b),
    stats() { const o = [0, 0, 0]; let t = 0; for (const e of look.P) if (e.shown) { o[e.size]++; t += look.tris[e.b][e.size]; } return `${o[0] + o[1] + o[2]} people ${o.join('/')} ${Math.round(t).toLocaleString('en')} tris`; }, dispose() { look.dispose(); gore.dispose(); },
  };
  const shores = (() => { const n = new Map(); for (const k of sim.part) n.set(k, (n.get(k) || 0) + 1); const L = [...n].sort((a, b) => b[1] - a[1]).map((q) => q[0]); return new Set(L.slice(1).filter((k) => n.get(k) > 6)); })(), apart = (p) => shores.has(sim.part[p.n]);   // (the ways that hang together with none of the town's: whoever is there stays there)
  const homes = createHomes({ sim, place, shores }); C.homes = homes; let mine = null, spotOf = null, calm = 0; const heads = {}; const players = (l) => [...l.people.values()].filter((p) => p.id === l.me.id || l.at(p.id)).length || 1;
  const eyes = (l, me) => { mine = me; const E = [], t = l.now(), see = (id, o) => { const w = heads[id], dt = w ? t - w.t : 9; let turn = 0; if (w && dt < 0.03) turn = w.turn; else { if (w && dt < 0.7) { const d = o.yaw - w.yaw; turn = (d - 6.28319 * Math.round(d / 6.28319)) / dt; } heads[id] = { t, yaw: o.yaw, turn }; } E.push({ x: o.x, y: o.y, z: o.z, yaw: o.yaw, turn }); const s = spotOf && spotOf(id), v = s && s.view; if (v) E.push({ x: v.at[0], y: v.at[1], z: v.at[2], yaw: Math.atan2(v.look[0] - v.at[0], v.look[2] - v.at[2]) }); }; see(l.me.id, me); for (const p of l.people.values()) if (p.id !== l.me.id) { const o = l.at(p.id); if (o) see(p.id, o); } return E; }, unseen = homes.unseen;
  // (the keeper) people come in at a door: who isn't here comes first, then those on their feet nobody looks at, the furthest from any player before the others
  function bring(e) {
    const W = Array.isArray(e.who) ? e.who.slice(0, 24).map((c) => (typeof c === 'string' ? { b: B.findIndex((q) => q.id === c) } : { c: (Number(c) | 0) & 0xffffff })).filter((q) => q.b !== -1) : [], at = e.at, ok = (q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite), num = (v, a, b, o) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : o); if (!W.length || !mine || !Array.isArray(at) || !at.every(Number.isFinite)) return; const E = eyes(line, mine);
    const guest = (p) => p.b >= own.length, many = sim.L.filter((p) => p.st !== 'gone' && guest(p)).length >= FIT.GUESTS;   // (a game's own people stay in town; when there are enough of them the next ones take their places)
    const L = homes.spare(E, W.length, { to: place.quarter ? place.quarter(...at) : 'town', first: (p) => guest(p) === many });   // (out of the street itself before any other place: homes.js)
    if (L.length) line.tell([{ e: { k: 'crowd', come: { who: L, wear: W.slice(0, L.length), at, yaw: +e.yaw || 0, wait: num(e.wait, 0, 20, 0), every: num(e.every, 0.1, 5, 0), to: Array.isArray(e.to) && e.to.length && e.to.length < 25 && e.to.every(ok) ? e.to : null }, t: line.now() } }]);
  }
  // (the keeper) a beast in the room goes for the players too (prey.js); an empty place of work gets somebody new within seconds: he comes from where nobody looks, or in at the door
  function hurtOnes(l, me, t, here) {
    { const E = here ? [{ who: l.me.id, x: me.x, y: me.y, z: me.z }] : []; if (sim.beast) for (const p of l.people.values()) if (p.id !== l.me.id) { const o = l.at(p.id); if (o) E.push({ who: p.id, x: o.x, y: o.y, z: o.z }); } const q = prey(E, t); if (q) l.tell([{ e: { k: 'crowd', prey: q, t } }]); }
    // a player on the floor: where he has dragged himself to; is he still here
    for (const f of sim.fallen) if (!f.up) { const mineNow = f.who === l.me.id, o = mineNow ? me : l.people.has(f.who) ? l.at(f.who) : null, k = 'f' + f.who, d = o ? Math.hypot(o.x - f.x, o.z - f.z) : 99; if (told[k] > t - 0.7) continue; if (!o || (d > 5 && sim.tick - f.t > 15)) { if (sim.tick - f.t > 15) { told[k] = t + 2; l.tell([{ e: { k: 'crowd', fled: f.who, t } }]); } } else if (d > 0.45 && sim.tick - f.t > 10) { told[k] = t; l.tell([{ e: { k: 'crowd', fell: { who: f.who, x: Math.round(o.x * 100) / 100, z: Math.round(o.z * 100) / 100 }, t } }]); } }
    // somebody is sent for (a medic, the cage with a new one): from the end of a way out in the street that nobody looks at, the nearest to the door
    const c = sim.call[0]; if (c && place.hall && t - (told.crew || -9) > 0.7) { told.crew = t; const E = eyes(l, me), p = sim.L[homes.spare(E, 1, { ok: (q) => q.st === 'gone' || !sim.inRoom(q) })[0]], F = place.hall.from, D = sim.G.way(sim.G.near(F[0], F[2], F[1])).D;
      const w = sim.G.N.map((n, i) => i).filter((i) => D[i] < 1e8 && D[i] > 13 && unseen(E, sim.G.N[i].x, sim.G.N[i].z, 12) > 0).sort((a, b) => D[a] - D[b])[0], n = w === undefined ? null : sim.G.N[w], W = place.hall.wake.at; if (p) l.tell([{ e: { k: 'crowd', crew: { i: p.i, do: c.do, at: n ? [n.x, n.y, n.z] : W }, t } }]); }
    for (const e of sim.empty) { if (sim.tick - e[1] < 9 || told['h' + e[0]] > t - 3) continue; told['h' + e[0]] = t; const h = sim.H[e[0]], E = eyes(l, me); if (h.do === 'own') { l.tell([{ e: { k: 'crowd', staff: { i: -1, h: e[0], at: h.at }, t } }]); continue; }
      const p = sim.L[homes.spare(E, 1, { to: 'hall' })[0]]; if (!p) continue; const n = sim.G.N.map((q) => [Math.hypot(q.x - h.at[0], q.z - h.at[2]), q]).filter(([d, q]) => d > 2.5 && Math.abs(q.y - h.at[1]) < 0.4 && sim.inRoom(q) && unseen(E, q.x, q.z, 8) > 0).sort((a, b) => a[0] - b[0])[0], d = n ? [n[1].x, n[1].y, n[1].z] : place.hall ? place.hall.door : h.at; l.tell([{ e: { k: 'crowd', staff: { i: p.i, h: e[0], at: d }, t } }]); }
  }
  const need = () => { if (line && line.mode === 'guest' && line.now() - needAt > 5) { needAt = line.now(); C.asked = (C.asked || 0) + 1; line.ask({ k: 'crowd?' }); } }; return C;
}

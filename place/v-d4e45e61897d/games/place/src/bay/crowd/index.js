// The crowd of the bay: what they do (sim.js, the same on every page), how they look (look.js, bodies.js), and the little that goes over the line: what frightens them, who has to make room, and the sum of it all.
import { createSim, roomOf, CROWD, DT, LATE } from './sim.js';
export { roomOf };
import { readBodies } from './bodies.js';
import { CrowdLook } from './look.js';
import { navOf, LOST } from './hunt.js';
import { Gore } from './gore.js';
export const FIT = { people: CROWD.COUNT, HIDE: 14, BACK: 26, GUESTS: 40, SHORE: 4, MOST: 13 };   // so many people in the bay, players among them; m from any player somebody may vanish behind his back, and come in again; so many at least and at most on a shore no way leads to (the volcano), who work there not counted
export async function createCrowd({ scene, place, count = FIT.people, bodies = null, extra = [] }) {
  if (!place.walks || !place.walks.length) return null;
  // extra: bodies a game brings along (its `people`): nobody of the town wears them until they come out of its door
  const own = bodies || readBodies(await (await fetch(new URL('./bodies.bin', import.meta.url))).arrayBuffer()), B = own.concat(extra), nav = place.hall ? navOf(place, place.hall) : null, sim = createSim({ walks: place.walks, perches: place.perches || [], count, bodies: own.length, nav, room: roomOf(place) }), look = new CrowdLook(scene, sim, B, place.perches || [], place.lightAt); let begun = false, slow = 0, line = null, capAt = 0, sumAt = 0, needAt = -9, preyAt = 0; const told = {}, asked = new Map(), gore = new Gore(scene, sim, look, place);   // (place.hall: where things may hunt)
  const C = {
    mooch(e) { if (!sim.input(e, e.t)) need(); },   // (core/mooch.js: somebody comes up to a player)
    sim, look, count, gore, set news(f) { gore.news = f; },
    input(e) { if (e.what === 'come') { if (line && line.keeps) bring(e); return; } if (!sim.input(e.play ? { k: 'play', v: e.at, spot: e.spot } : { k: e.seat ? 'seats' : e.k, what: e.what, at: e.at, s: e.s, r: e.r, secs: e.secs, spot: e.spot, on: e.on, out: e.out, in: e.in, node: e.node, come: e.come, hunt: e.hunt, prey: e.prey, staff: e.staff, crew: e.crew, fell: e.fell, fled: e.fled }, e.t)) need(); },
    seats(spot, seats, t) { const on = seats.map((x) => !!x), k = JSON.stringify(on); if (told[spot] === k || !sim.tables[spot]) return; told[spot] = k; if (line && line.keeps) line.tell([{ e: { k: 'crowd', seat: 1, spot, on, t } }]); },
    save: () => sim.save(), load(d) { if (sim.load(d)) begun = true; for (const e of look.P) e.fresh = true; look.stepped(); look.stepped(); },
    // the keeper, now and then: who goes and who comes (never before anybody's eyes), and the sum everybody can hold his own against
    keep(l, me) {
      const t = l.now(); if (begun) for (let k = 0, w = Math.floor((t - LATE) / DT) - 5; sim.tick < w && k < 60; k++) sim.step();   // (a page behind another window keeps the house, and draws nothing)
      hurtOnes(l, me, t); if (t - capAt > 1) { capAt = t; const E = eyes(l, me);
        const want = Math.max(0, C.count - E.length), here = sim.L.filter((p) => p.st !== 'gone'), seen = (x, z, r) => unseen(E, x, z, r);
        if (here.length > want) { const o = here.filter((p) => p.st !== 'work' && !p.job && !p.mo && (p.st === 'down' || !apart(p)) && (!LOST[p.st] || (p.st === 'down' && sim.tick - p.hx > 700))).map((p) => [seen(p.x, p.z, FIT.HIDE), p.i]).filter((q) => q[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, here.length - want).map((q) => q[1]); if (o.length) l.tell([{ e: { k: 'crowd', out: o, t } }]); }
        else if (here.length < want) { const o = sim.L.filter((p) => p.st === 'gone').filter((p) => { const n = sim.G.N[sim.G.ends[p.i % sim.G.ends.length]]; return seen(n.x, n.z, FIT.BACK) > 0; }).slice(0, Math.min(3, want - here.length)).map((p) => p.i); if (o.length) l.tell([{ e: { k: 'crowd', in: o, t } }]); }
        for (const k of shores) { // nobody can walk over to it, so somebody from the town is there, seen by nobody
          { const L = sim.L.filter((p) => p.st !== 'gone' && p.st !== 'work' && !LOST[p.st] && !p.job && sim.part[p.n] === k); if (L.length > FIT.MOST) { // (an evening kept from before may have half the town over there: they are in the town again, two a second, the furthest first)
            const o = L.filter((p) => p.st !== 'play').map((p) => [seen(p.x, p.z, FIT.HIDE), p.i]).filter((q) => q[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, Math.min(2, L.length - FIT.MOST)), G = sim.G; for (const [, i] of o) { const at = G.N.map((n, j) => j).filter((j) => !shores.has(sim.part[j]) && seen(G.N[j].x, G.N[j].z, FIT.HIDE) > 0); if (at.length) l.tell([{ e: { k: 'crowd', out: [i], in: [i], node: at[(i * 37 + sim.tick) % at.length], t } }]); } continue; } }
          if (sim.L.filter((p) => p.st !== 'gone' && p.st !== 'work' && !LOST[p.st] && sim.part[p.n] === k).length >= FIT.SHORE) continue; const G = sim.G, at = G.N.map((n, i) => i).filter((i) => sim.part[i] === k && seen(G.N[i].x, G.N[i].z, FIT.HIDE) > 0), p = here.length < want && sim.L.find((q) => q.st === 'gone') || sim.L.find((q) => (q.st === 'walk' || q.st === 'idle') && q.b < own.length && !q.job && !apart(q) && seen(q.x, q.z, FIT.HIDE) > 0);
          if (p && at.length) l.tell([{ e: { k: 'crowd', out: [p.i], in: [p.i], node: at[p.i % at.length], t } }]); } }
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
  let mine = null; const eyes = (l, me) => { mine = me; const E = [{ x: me.x, z: me.z, yaw: me.yaw }]; for (const p of l.people.values()) if (p.id !== l.me.id) { const o = l.at(p.id); if (o) E.push(o); } return E; };
  const unseen = (E, x, z, r) => Math.min(...E.map((e) => { const X = x - e.x, Z = z - e.z, d = Math.hypot(X, Z); return d < r || (X * Math.sin(e.yaw) + Z * Math.cos(e.yaw)) / d > 0.35 ? -1 : d; }));   // (m to the nearest player, or -1: somebody would see it)
  // (the keeper) people come in at a door: who isn't here comes first, then those on their feet nobody looks at, the furthest from any player before the others
  function bring(e) {
    const W = Array.isArray(e.who) ? e.who.slice(0, 24).map((c) => (typeof c === 'string' ? { b: B.findIndex((q) => q.id === c) } : { c: (Number(c) | 0) & 0xffffff })).filter((q) => q.b !== -1) : [], at = e.at, ok = (q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite), num = (v, a, b, o) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : o); if (!W.length || !mine || !Array.isArray(at) || !at.every(Number.isFinite)) return; const E = eyes(line, mine);
    const guest = (p) => p.b >= own.length, many = sim.L.filter((p) => p.st !== 'gone' && guest(p)).length >= FIT.GUESTS;   // (a game's own people stay in town; when there are enough of them the next ones take their places)
    const L = sim.L.map((p) => { const d = p.st === 'gone' ? 1e6 : (p.st === 'walk' || p.st === 'idle') && !apart(p) ? unseen(E, p.x, p.z, FIT.HIDE) : -1; return [d > 0 && guest(p) === many ? d + 1e4 : d, p.i]; }).filter((q) => q[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, W.length);
    if (L.length) line.tell([{ e: { k: 'crowd', come: { who: L.map((q) => q[1]), wear: W.slice(0, L.length), at, yaw: +e.yaw || 0, wait: num(e.wait, 0, 20, 0), every: num(e.every, 0.1, 5, 0), to: Array.isArray(e.to) && e.to.length && e.to.length < 25 && e.to.every(ok) ? e.to : null }, t: line.now() } }]);
  }
  // (the keeper) a beast in the room may take a player too, each at most once; an empty place of work gets somebody new within seconds: he comes from where nobody looks, or in at the door
  function hurtOnes(l, me, t) {
    const B = sim.beast; if (!B) asked.clear(); else if (!B.over && !B.gone && t - preyAt > 0.2 && B.kills > 1) { preyAt = t; const E = [{ who: l.me.id, x: me.x, y: me.y, z: me.z }]; for (const p of l.people.values()) if (p.id !== l.me.id) { const o = l.at(p.id); if (o) E.push({ who: p.id, x: o.x, y: o.y, z: o.z }); }
      const run = E.find((q) => q.who === B.who), q = run && B.act === 'run' ? run : B.who || B.next ? null : E.find((q) => !B.had.includes(q.who) && Math.hypot(q.x - B.x, q.z - B.z) < 8 && sim.inRoom(q) && (asked.has(q.who) ? asked.get(q.who) : asked.set(q.who, Math.random() < 0.7).get(q.who))); if (q) l.tell([{ e: { k: 'crowd', prey: { who: q.who, x: Math.round(q.x * 100) / 100, z: Math.round(q.z * 100) / 100 }, t } }]); }
    // a player on the floor: where he has dragged himself to; is he still here
    for (const f of sim.fallen) if (!f.up) { const mineNow = f.who === l.me.id, o = mineNow ? me : l.people.has(f.who) ? l.at(f.who) : null, k = 'f' + f.who, d = o ? Math.hypot(o.x - f.x, o.z - f.z) : 99; if (told[k] > t - 0.7) continue; if (!o || (d > 5 && sim.tick - f.t > 15)) { if (sim.tick - f.t > 15) { told[k] = t + 2; l.tell([{ e: { k: 'crowd', fled: f.who, t } }]); } } else if (d > 0.45 && sim.tick - f.t > 10) { told[k] = t; l.tell([{ e: { k: 'crowd', fell: { who: f.who, x: Math.round(o.x * 100) / 100, z: Math.round(o.z * 100) / 100 }, t } }]); } }
    // somebody is sent for (a medic, the cage with a new one): from the end of a way out in the street that nobody looks at, the nearest to the door
    const c = sim.call[0]; if (c && place.hall && t - (told.crew || -9) > 0.7) { told.crew = t; const E = eyes(l, me), p = sim.L.filter((q) => q.st === 'gone').concat(sim.L.filter((q) => (q.st === 'walk' || q.st === 'idle') && !apart(q) && !sim.inRoom(q) && unseen(E, q.x, q.z, FIT.HIDE) > 0))[0], F = place.hall.from, D = sim.G.way(sim.G.near(F[0], F[2], F[1])).D;
      const w = sim.G.N.map((n, i) => i).filter((i) => D[i] < 1e8 && D[i] > 13 && unseen(E, sim.G.N[i].x, sim.G.N[i].z, 12) > 0).sort((a, b) => D[a] - D[b])[0], n = w === undefined ? null : sim.G.N[w], W = place.hall.wake.at; if (p) l.tell([{ e: { k: 'crowd', crew: { i: p.i, do: c.do, at: n ? [n.x, n.y, n.z] : W }, t } }]); }
    for (const e of sim.empty) { if (sim.tick - e[1] < 9 || told['h' + e[0]] > t - 3) continue; told['h' + e[0]] = t; const h = sim.H[e[0]], E = eyes(l, me); if (h.do === 'own') { l.tell([{ e: { k: 'crowd', staff: { i: -1, h: e[0], at: h.at }, t } }]); continue; }
      const p = sim.L.filter((q) => q.st === 'gone').concat(sim.L.filter((q) => (q.st === 'walk' || q.st === 'idle') && unseen(E, q.x, q.z, FIT.HIDE) > 0))[0]; if (!p) continue; const n = sim.G.N.map((q) => [Math.hypot(q.x - h.at[0], q.z - h.at[2]), q]).filter(([d, q]) => d > 2.5 && d < 11 && Math.abs(q.y - h.at[1]) < 0.4 && sim.inRoom(q) && unseen(E, q.x, q.z, 4) > 0).sort((a, b) => a[0] - b[0])[0], d = n ? [n[1].x, n[1].y, n[1].z] : place.hall ? place.hall.door : h.at; l.tell([{ e: { k: 'crowd', staff: { i: p.i, h: e[0], at: d }, t } }]); }
  }
  const need = () => { if (line && line.mode === 'guest' && line.now() - needAt > 5) { needAt = line.now(); C.asked = (C.asked || 0) + 1; line.ask({ k: 'crowd?' }); } }; return C;
}

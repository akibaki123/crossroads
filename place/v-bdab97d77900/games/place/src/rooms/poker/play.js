// THE TWO TABLES, who sits at them and the bouncer, for whichever room they stand in (lay.js): build.js (?poker) and rooms/klub.
import { Walker } from '../../people/walker.js';
import { CAST_BY_ID } from '../../../../mau-mau/src/view/cast.js';
import { setVolume, frame as hear } from '../../bay/sound/index.js';
import { TOP, SEATH, chairOf } from './lay.js';
import { SEATS } from './club.js';
import { Table } from './seat.js';
import { Panel } from './panel.js';
import { Scene } from './scene.js';
export async function poker(kit, L) {
  const r = kit.room, panel = new Panel(), scene = new Scene(kit, L), tables = [0, 1].map((b) => new Table(kit, L, b, panel, scene)), play = {}, world = (x, z) => { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); return [r.x + x * c + z * s, r.z - x * s + z * c]; };
  for (const t of tables) { await t.build(); for (const s of SEATS) play[(t.b ? 'b' : 'a') + s] = t.play((t.b ? 'b' : 'a') + s, s); await kit.breath(); }
  // whoever sits on a chair, for every page: his body
  for (const u of kit.uses) { if (u.table2 == null) continue; const c = chairOf(L, u.table2, u.chair2), [x, z] = world(c.x, c.z); u.does = () => ({ kind: 'seat', x, y: r.y, z, yaw: c.yaw + r.yaw, h: SEATH, table: TOP, cards: 0, ...tables[u.table2].body(u.chair2) }); }
  // the house's own people on the empty ones
  const bots = new Map(); let i = 0;
  function people(dt) {
    const keep = new Set(); for (const t of tables) for (const s of SEATS) { const c = t.t.S.ch[s]; if (!c || !c.bot) continue; const key = t.b + ':' + s + c.bot; keep.add(key); let q = bots.get(key); if (!q) { if (i++ % 6) continue; q = { w: new Walker(c.bot, (CAST_BY_ID[c.bot] || {}).name || c.bot, kit.group, { low: true, seed: s * 7 + t.b }), T: 0 }; q.w.b.sit = 1; bots.set(key, q); } const a = chairOf(L, t.b, s), [x, z] = world(a.x, a.z), yaw = a.yaw + r.yaw; q.T += dt; const H = t.t.S.H, on = H && !H.over && H.turn >= 0 && H.p[H.turn].s === s; q.w.move(dt, { x, y: r.y, z, yaw: yaw + Math.sin(q.T * 0.4 + s) * (on ? 0.05 : 0.35), pitch: on ? -0.45 : -0.2 }, () => r.y, { kind: 'seat', x, y: r.y, z, yaw, h: SEATH, table: TOP, cards: 0 }); }
    for (const [k, q] of bots) if (!keep.has(k)) { q.w.dispose(); bots.delete(k); }
  }
  const D = kit.door(); D.on('pkown', (d) => { const t = tables[d.b]; if (t) t.own = { id: d.h, c: d.c }; }); D.on('pkspy', (d) => { for (const t of tables) t.spy(d); });
  D.on('pkchips', (d) => { const t = tables[d.b]; if (t && t.V && t.heard) t.V.seen(d.id, d.d); });   // (somebody plays with his chips)
  return {
    play, tables, scene, haul: (id) => scene.haul(id), see() {}, on(name, m, id, t) { if (name !== 'club' || !m) return; if (m.say) panel.last = m.say; for (const q of tables) q.heardOf(m, id, t); },
    hear(dt) { scene.frame(dt); },   // (the room isn't seen: the bouncer may be out before the curtain)
    frame(dt, T) { const g = kit.gl(); setVolume(kit.mouse ? kit.mouse.level() : 1); hear(dt, { cam: g.cam, seated: null, spots: {}, busy: () => true }); people(dt); scene.frame(dt); for (const t of tables) t.frame(dt, T); if (!tables.some((t) => t.mine)) { panel.t = D.now(); panel.show(null); } },
  };
}

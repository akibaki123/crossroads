// THE FLOOR OF THE CASINO TOWN: index.js put into the bay (bay/main.js). The money is the keeper's book (core/keeper.js: 'drop', 'take', 'bring'), what lies there is keeper.S.drops, a part of what every page has.
// Coins thrown in the town stay in the town. His own body is `him`, one for everything: on hands and knees here, on his feet and under the watch in held/bay.js, on the wing in bay/core/ride.js.
import { Floor } from './index.js';
import { KINDS, Kept } from './rule.js';
import { money } from './look.js';
import { Walker } from '../people/walker.js';
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
// o: { scene, place, me: the Walk, keeper, line, friends, store, sound, say(s), t, can(still), sunk(), pocket(), full(): his hand is full, a click is for what is in it }
export function bayFloor(o) {
  const { place, keeper, line, me, t } = o, key = 'bay/floor/' + line.code; let own = null; const flying = new Map();
  const S = () => keeper.S.drops, kept = new Kept({ get: () => o.store.get(key, null), set: (v) => o.store.set(key, v), alone: () => line.people.size <= 1, S, act: (m) => line.ask(m) });
  const at = (x, z, y) => { const f = place.floorAt(x, z, y); return f && f.kind !== 'water' && Math.abs(f.y - y) < 0.7 ? f.y : null; }, bad = (x, z, r) => { const f = place.floorAt(x, z, me.y); return !f || f.kind === 'water' || Math.abs(f.y - me.y) > 0.5 || place.blocked(x, z, me.y, r); };
  const free = (p, r) => { if (!bad(p.x, p.z, r)) return; for (let d = 0.03; d < 0.34; d += 0.04) for (let i = 0; i < 12; i++) { const x = p.x + Math.cos(i * Math.PI / 6) * d, z = p.z + Math.sin(i * Math.PI / 6) * d; if (!bad(x, z, r)) { p.x = x; p.z = z; return; } } };
  const F = new Floor({ scene: o.scene, S, now: () => line.now(), mine: () => line.me.id, body: (id) => { if (id === line.me.id) return own && own.b; const e = o.friends().W.get(id); return e ? e.w.b : null; }, bodies: () => [...[...o.friends().W.values()].map((e) => e.w.b), ...(own ? [own.b] : [])], can: o.can,
    before: (e) => { if (!e && o.full && o.full()) return false; F.him().bare = false; own.b.fresh = true; own.b.fw = 0; own.move(0.001, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }, ground, null); return true; },
    pay: (c) => { if (o.pocket() - F.owed() < c.v) { o.say(t('d_poor')); return null; } const q = { ...c, i: rnd() }; flying.set(q.i, [performance.now(), c.v]); money(-c.v, o.pocket() - F.owed(), t('d_pocket')); o.paid && o.paid(); return q; }, send: (m) => line.ask(m),
    ears: { coin: (x, z, k, y) => o.sound('coin_in', [x, y ?? me.y, z], { vol: k }), pat: (x, z, k, y) => o.sound('step_wood', [x, y ?? me.y, z], { vol: 0.4 }) }, world: { free, at: (x, z, y) => at(x, z, y), sees: () => true, shown: () => true, sunk: o.sunk } });
  const ground = (x, z) => { const f = place.floorAt(x, z, me.y); return f && f.kind !== 'water' && Math.abs(f.y - me.y) < 0.6 ? f.y : me.y; };
  // (coins that have left his hand and the keeper hasn't said so yet: not his any more, whatever happens to this page)
  F.owed = () => { let n = 0; for (const [i, [at, v]] of flying) if (performance.now() - at > 4000) flying.delete(i); else n += v; return n; };
  const world = F.world, land = world.at; world.at = (x, z, y) => land(x, z, y ?? me.y);
  F.told = (d) => { const e = d.e; if (e.k === 'drop' && e.c) { flying.delete(e.c.i); F.dropped(e.c, e.who); if (e.back && e.who === line.me.id) o.say(t('d_back')); kept.note(); } else if (e.k === 'take' && e.c) { F.taken(e.c, e.who); if (e.who === line.me.id) setTimeout(() => money(e.c.v, o.pocket(), t('d_pocket')), 420); kept.note(); } else if (e.k === 'bring') kept.note(); else if (e.k === 'no' && e.who === line.me.id && e.i) flying.delete(e.i); };
  F.him = () => { if (!own) { own = new Walker(line.me.person, '', o.scene, { low: true, me: true }); own.tag.visible = false; } return own; };   // (his arms too, when he holds something: held/bay.js)
  F.come = () => kept.come(); F.note = () => kept.note();
  // his own body, only while he is down there
  let wait = 5; F.own = (dt) => { if ((wait -= dt) < 0) { wait = 5; if (line.ready) kept.tell(); } if (!own) return; const b = own.b; own.show(b.fw > 0.05); if (F.on || b.fw > 0) own.move(dt, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }, ground, null); };
  void KINDS; return F;
}

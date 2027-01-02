// THE FLOOR OF THE CASINO TOWN: index.js put into the bay (bay/main.js). The money is the keeper's book (core/keeper.js: 'drop', 'take', 'bring'), what lies there is keeper.S.drops, a part of what every page has.
// Coins thrown in the town stay in the town. His own body is `him`, one for everything: on hands and knees here, on his feet and under the watch in held/bay.js, on the wing in bay/core/ride.js.
import { Floor, got, personOf } from './index.js';
import { jab } from '../people/jab.js';
import { MEETS } from './throw.js';
import { okHit } from './house.js';
import { KINDS, Kept } from './rule.js';
import { money } from './look.js';
import { Walker } from '../people/walker.js';
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
// o: { scene, place, me: the Walk, keeper, line, friends, store, sound, say(s), t, can(still), sunk(), pocket(), full(): his hand is full, a click is for what is in it }
export function bayFloor(o) {
  const HAND = 1.4, { place, keeper, line, me, t } = o, key = 'bay/floor/' + line.code; let own = null; const flying = new Map();
  const S = () => keeper.S.drops, kept = new Kept({ get: () => o.store.get(key, null), set: (v) => o.store.set(key, v), alone: () => line.people.size <= 1, S, act: (m) => line.ask(m) });
  let lvl = null; const Y = () => lvl ?? me.y;   // (how high the floor is that is asked about: where a coin has come to, or under his own feet)
  const at = (x, z, y) => { const f = place.floorAt(x, z, y); return f && f.kind !== 'water' && Math.abs(f.y - y) < 0.7 ? f.y : null; }, bad = (x, z, r) => { const y = Y(), f = place.floorAt(x, z, y); return !f || f.kind === 'water' || Math.abs(f.y - y) > 0.5 || place.blocked(x, z, y, r); };
  const free = (p, r) => { if (!bad(p.x, p.z, r)) return; for (let d = 0.03; d < 0.34; d += 0.04) for (let i = 0; i < 12; i++) { const x = p.x + Math.cos(i * Math.PI / 6) * d, z = p.z + Math.sin(i * Math.PI / 6) * d; if (!bad(x, z, r)) { p.x = x; p.z = z; return; } } };
  // everybody who can be hit. p: a player, c: one of the crowd, by his number
  const stand = () => { const L = []; for (const [id, e] of o.friends().W) if (e.w.root.visible !== false) L.push(personOf(e.w.b, 'p:' + id)); const C = o.crowd && o.crowd(); if (C) for (const p of C.sim.L) { const q = C.look.person(p.i); if (q && Math.hypot(q.h[0] - me.x, q.h[2] - me.z) < 34) L.push(q); } return L; };
  const hurt = (m, c, mine, at) => { const from = { x: +m.x, z: +m.z }, his = m.who === 'p:' + line.me.id; o.sound(m.part === MEETS.BODY ? 'coin_body' : 'coin_face', [at.x, at.y, at.z], his ? { vol: 1.4 } : undefined); if (m.who[0] === 'c') { const C = o.crowd && o.crowd(); if (C) C.look.coinHit(+m.who.slice(2), m.part, from); return; } const b = F.body(m.who.slice(2)); if (b) jab(b, m.part, from); if (his) F.ouch(m, me.yaw, { x: from.x - me.x, z: from.z - me.z }, o.calm()); };
  const F = new Floor({ scene: o.scene, S, now: () => line.now(), mine: () => line.me.id, body: (id) => { if (id === line.me.id) return own && own.b; const e = o.friends().W.get(id); return e ? e.w.b : null; }, bodies: () => [...[...o.friends().W.values()].map((e) => e.w.b), ...(own ? [own.b] : [])], can: o.can, able: o.able, rich: () => { if (o.pocket() - F.owed() >= KINDS.coin.v) return true; o.say(t('d_poor')); return false; }, people: () => stand(), folk: () => [], hurt,
    before: (e) => { if (!e && o.full && o.full()) return false; F.him().bare = false; own.b.fresh = true; own.b.fw = 0; own.move(0.001, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }, ground, null); return true; },
    pay: (c) => { if (o.pocket() - F.owed() < c.v) { o.say(t('d_poor')); return null; } const q = { ...c, i: rnd() }; flying.set(q.i, [performance.now(), c.v]); money(-c.v, o.pocket() - F.owed(), t('d_pocket')); o.paid && o.paid(); return q; }, send: (m) => line.ask(m),
    ears: { coin: (x, z, k, y) => o.sound(k < 0.5 ? 'coin_in' : 'coin_floor', [x, y ?? me.y, z], { vol: k }), tick: (x, z, k, y, what) => o.sound(what === 'flat' ? 'coin_flat' : what === 'wall' ? 'coin_wall' : 'coin_floor', [x, y, z], { vol: k }), sea: (x, z, y) => o.sound('coin_sea', [x, y, z]), whiff: (x, z, y) => o.sound('coin_throw', [x, y, z]), pat: (x, z, k, y) => o.sound('step_wood', [x, y ?? me.y, z], { vol: 0.4 }) }, world: { free, at: (x, z, y) => at(x, z, y), sees: () => true, shown: () => true, sunk: o.sunk,
      // as a coin flies through it (throw.js)
      floor: (x, z, y) => { const f = place.floorAt(x, z, y); return f ? { y: f.y, wet: f.kind === 'water', slide: f.slide } : null; }, top: (x, z, y) => place.small.over(x, z, y), side: (p, y, r) => place.small.inside(p.x, p.z, y, r), roof: () => 60, lie: (x, z, y) => { lvl = y; try { return !bad(x, z, 0.12) && got(F.world, x, z, y); } finally { lvl = null; } } } });
  const ground = (x, z) => { const f = place.floorAt(x, z, me.y); return f && f.kind !== 'water' && Math.abs(f.y - me.y) < 0.6 ? f.y : me.y; };
  // (coins that have left his hand and the keeper hasn't said so yet: not his any more, whatever happens to this page)
  F.owed = () => { let n = 0; for (const [i, [at, v]] of flying) if (performance.now() - at > 4000) flying.delete(i); else n += v; return n; };
  const world = F.world, land = world.at; world.at = (x, z, y) => land(x, z, y ?? me.y);
  F.told = (d) => { const e = d.e; if (e.k === 'drop' && e.c) { flying.delete(e.c.i); F.dropped(e.c, e.who); if (e.back && e.who === line.me.id) o.say(t('d_back')); kept.note(); } else if (e.k === 'hit' && okHit(e)) { const c = S().L.find((q) => q.i === e.i); if (c && c.f) F.turned(c, e, e.who0); } else if (e.k === 'take' && e.c) { F.taken(e.c, e.who); if (e.who === line.me.id) setTimeout(() => money(e.c.v, o.pocket(), t('d_pocket')), 420); kept.note(); } else if (e.k === 'bring') kept.note(); else if (e.k === 'no' && e.who === line.me.id && e.i) { flying.delete(e.i); F.air.delete(e.i); } };
  // (the crowd turns its heads by what the page shows, never by what it does: crowd/sim.js hears nothing of coins)
  F.eyes2 = () => { const C = o.crowd && o.crowd(); if (!C) return; const L = C.look.coinSee; L.length = 0; for (const q of F.seenAt) L.push(q); for (const b of F.bodies()) if (b.cock > 0.5) L.push({ x: b.x, z: b.z, yaw: b.yaw + (b.look || 0), k: 1, arm: 1 }); };
  F.him = () => { if (!own) { own = new Walker(line.me.person, '', o.scene, { low: true, me: true }); own.tag.visible = false; } return own; };   // (his arms too, when he holds something: held/bay.js)
  F.come = () => kept.come(); F.note = () => kept.note();
  // HIS HAND AND THE COIN STAND IN THE ROOM'S LIGHT: the town's lamps are painted on its walls, the two real lights are the evening sky's (violet), and under a roof a hand before his eyes was blue in a golden hall. What the crowd is lit by (place.lightAt) turns the colours of his own body and of the coins round him, slowly
  const SKY = [0.5, 0.4, 0.86], tint = [1, 1, 1], lamp = [0, 0, 0], tuned = new Map(); let lampIn = 0;
  const tune = (m) => { let q = m.userData.own; if (!q) q = m.userData.own = m.color.clone(); m.color.setRGB(q.r * tint[0], q.g * tint[1], q.b * tint[2]); };
  F.lamps = (dt) => { if ((lampIn -= dt) > 0 || !place.lightAt) return; lampIn = 0.1; place.lightAt(me.x, me.y + 1.3, me.z, lamp); { const k = place.lampK ? place.lampK() : 1, q = lamp.map((v, c) => v / SKY[c]), m = (q[0] + q[1] + q[2]) / 3 || 1; for (let c = 0; c < 3; c++) tint[c] += (1 + (HAND * (0.28 + 0.72 * Math.min(2, q[c] / m)) - 1) * k - tint[c]) * 0.35; } tune(F.D.coin.material);
    if (own) own.root.traverse((m) => { const a = m.isMesh && m.material; if (!a || !a.isMeshLambertMaterial || m.userData.plain) return; let b = a; if (!a.userData.his) { b = tuned.get(a); if (!b) { b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.userData = { his: true }; tuned.set(a, b); } m.material = b; } tune(b); }); };
  // his own body, only while he is down there
  let wait = 5; F.own = (dt) => { if ((wait -= dt) < 0) { wait = 5; if (line.ready) kept.tell(); } if (!own) return; const b = own.b; own.show(b.fw > 0.05); if (F.on || b.fw > 0) own.move(dt, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }, ground, null); };
  void KINDS; return F;
}

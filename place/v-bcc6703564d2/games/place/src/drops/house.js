// THE FLOOR OF THE HOUSE: index.js put into the house. The money is each man's own (purse.js), the state is state.drops, everything goes as door.act('house/drop', { k }) in the keeper's one order.
import { Floor } from './index.js';
import { start, rule, Kept } from './rule.js';
import { Purse } from './purse.js';
import { money } from './look.js';
import { kitOf } from '../sound/thump.js';
import { push, floorAt, roomAt } from '../plan.js';
import { sees } from '../guests/nav.js';
export const USE = 'house/drop'; export { start };
// hands and knees on a floor: made here, soft
export const pats = (snd) => { const K = kitOf(snd); return (x, z, k = 1) => { const s = K.ready(); if (!s) return; const A = s.ctx(), g = s.spot(x, z, 1.1), T = A.currentTime + 0.002; K.tone(A, g, 105 + Math.random() * 25, T, 0.07, 'sine', 0.05 * k, 62); K.hiss(A, g, T, 0.05, 0.05 * k, 520, 0.8, 'lowpass'); K.hiss(A, g, T + 0.015, 0.05, 0.018, 1700, 1.2, 'bandpass', 900); }; };
// o: { H, scene, S: state.drops, door, save, store, house, snd, guests, me() -> Walker, crowd, can(still), before(e), say(s), t }
export function houseFloor(o) {
  const { H, door, S, house, crowd, t } = o, purse = new Purse(o.save), key = 'keep/floor/' + door.code, my = () => door.me && door.me.id, act = (m) => door.act(USE, m), pat = pats(() => o.snd), shut = (d) => house.shut(d);
  const kept = new Kept({ get: () => o.store.get(key, null), set: (v) => o.store.set(key, v), alone: () => door.people.size <= 1, S: () => S, act }); let dirty = true, showAt = [], wait = 5;
  const F = new Floor({ scene: o.scene, S: () => S, now: () => door.now(), mine: my, body: (id) => { const w = id === my() ? o.me() : crowd.get(id); return w ? w.b : null; }, bodies: () => { const L = [...crowd.W.values()].map((e) => e.w.b), m = o.me(); if (m) L.push(m.b); return L; }, can: o.can, before: o.before,
    pay: (c) => { const q = purse.drop(c); if (!q) { o.say(t('d_poor')); return null; } money(-c.v, purse.gold, t('d_pocket')); return q; }, send: (m) => act(m.k === 'take' ? { ...m, p: purse.id } : m), ears: { coin: (x, z, k) => o.guests.ears.coin(x, z, k), pat },
    world: { free: (p, r) => push(H, p, r, shut), at: (x, z) => (roomAt(H, x, z) ? floorAt(H, x, z, true) : null), sees: (a, b, c, d) => sees(H, a, b, c, d, 0.3), shown: (x, z) => { const r = roomAt(H, x, z), v = house.wide; return !r || !v || v.has(r.id); } } });
  F.come = () => { kept.come(); dirty = true; }; F.changed = () => { kept.note(); dirty = true; }; F.thrown = () => S.L.filter((c) => c.toss && door.now() - c.t < 26).map((c) => ({ i: c.i, b: [c.b[0], c.b[2]], t: c.t })); F.purse = purse;
  door.on('act', ({ use, msg, id, t: at }) => { if (use !== USE || !msg) return; const r = rule(S, msg, at); if (msg.k === 'drop' && r) { F.dropped(r.c, id); if (r.back && r.back.p === purse.id) o.say(t('d_back')); } else if (msg.k === 'take' && r) F.taken(r, id); F.changed(); });
  door.on('state', () => { if (!S.L || !S.done) Object.assign(S, start()); F.come(); }); door.on('join', () => kept.note()); door.on('leave', () => kept.note());
  // what the floor owes him goes into his pocket, what he owes the floor is said again; every picture he is in the house (in the town his purse is the town's: town.js)
  F.settle = (dt) => { if ((wait -= dt) < 0) { wait = 5; kept.tell(); } if (dirty) { dirty = false; const r = purse.settle(S); for (const i of r.fix) act({ k: 'take', i, p: purse.id }); if (r.plus) showAt.push([0.42, r.plus]); } if (purse.f.out.length) for (const c of purse.again(performance.now() / 1000, S)) act({ k: 'drop', c }); for (const q of showAt) q[0] -= dt; while (showAt.length && showAt[0][0] <= 0) money(showAt.shift()[1], purse.gold, t('d_pocket')); };
  return F;
}

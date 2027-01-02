// THE FLOOR OF THE HOUSE: index.js put into the house. The money is each man's own (purse.js), the state is state.drops, everything goes as door.act('house/drop', { k }) in the keeper's one order.
import { Floor, got, personOf } from './index.js';
import { throwSounds } from './ears.js';
import { jab } from '../people/jab.js';
import { MEETS, lasts } from './throw.js';
import { start, rule, Kept, KINDS } from './rule.js';
import { Purse } from './purse.js';
import { money } from './look.js';
import { kitOf } from '../sound/thump.js';
import { push, floorAt, roomAt, roofAt } from '../plan.js';
import { sees } from '../guests/nav.js';
export const USE = 'house/drop', okHit = (m) => typeof m.who === 'string' && m.who.length < 60 && [MEETS.FACE, MEETS.NAPE, MEETS.BODY].includes(m.part) && Number.isFinite(m.x) && Number.isFinite(m.z); export { start };
// the house as a coin flies through it (throw.js). shut(door): it is in the way
const _q = { x: 0, z: 0 };
export const houseWorld = (H, shut) => {
  const W = { free: (p, r) => push(H, p, r, shut), at: (x, z) => (roomAt(H, x, z) ? floorAt(H, x, z, true) : null), sees: (a, b, c, d) => sees(H, a, b, c, d, 0.3),
    floor(x, z) { const y = W.at(x, z); return y == null ? null : (_f.y = y, _f); }, side: (p, y, r) => !!push(H, p, r, shut, y + r), roof: (x, z) => roofAt(H, x, z, null, 0),
    top(x, z, y) { let b = null; const r = roomAt(H, x, z); if (!r) return b; for (const L of r.blocks ? [r.solids, r.blocks] : [r.solids]) for (const s of L) if (!s.off && s[4] <= y + 0.02 && x > s[0] && x < s[2] && z > s[1] && z < s[3] && (b == null || s[4] > b)) b = s[4]; for (const s of r.rounds) if (s[3] <= y + 0.02 && Math.hypot(x - s[0], z - s[1]) < s[2] && (b == null || s[3] > b)) b = s[3]; return b; },
    lie: (x, z, y) => { _q.x = x; _q.z = z; push(H, _q, 0.12, shut); return Math.hypot(_q.x - x, _q.z - z) < 0.004 && got(W, x, z, y); } }, _f = { y: 0, wet: false }; return W;
};
// hands and knees on a floor: made here, soft
export const pats = (snd) => { const K = kitOf(snd); return (x, z, k = 1) => { const s = K.ready(); if (!s) return; const A = s.ctx(), g = s.spot(x, z, 1.1), T = A.currentTime + 0.002; K.tone(A, g, 105 + Math.random() * 25, T, 0.07, 'sine', 0.05 * k, 62); K.hiss(A, g, T, 0.05, 0.05 * k, 520, 0.8, 'lowpass'); K.hiss(A, g, T + 0.015, 0.05, 0.018, 1700, 1.2, 'bandpass', 900); }; };
// o: { H, scene, S: state.drops, door, save, store, house, snd, guests, me() -> Walker, crowd, can(still), before(e), say(s), t, able() he may hold his arm up, post() the doorman's Walker, calm() he sits at something: his picture is left alone }
export function houseFloor(o) {
  const { H, door, S, house, crowd, t } = o, purse = new Purse(o.save), key = 'keep/floor/' + door.code, my = () => door.me && door.me.id, act = (m) => door.act(USE, m), pat = pats(() => o.snd), air = throwSounds(() => o.snd, () => o.walk()), shut = (d) => house.shut(d);
  const kept = new Kept({ get: () => o.store.get(key, null), set: (v) => o.store.set(key, v), alone: () => door.people.size <= 1, S: () => S, act }); let dirty = true, showAt = [], wait = 5;
  // everybody who can be hit: [his body, his name, or where he is for who has no such body]. p: a player, g: a guest of the house, k: of the club, t: who stands in at a table, b the doorman, d the dancer. Himself never
  const klub = () => house.live.get('klub'), stand = () => { const L = [], put = (w, who) => { if (w && w.root.visible !== false) L.push([w.b, who]); }; for (const [id, e] of crowd.W) put(e.w, 'p:' + id); for (const [id, e] of o.guests.W) put(e.w, 'g:' + id); for (const [id, e] of crowd.bots) put(e.w, 't:' + id); put(o.post && o.post(), 'b'); const k = klub(); if (k) { for (const e of k.guests ? k.guests.L : []) if (e.w && !e.first) put(e.w, 'k:' + e.i); const q = k.dancer && k.dancer.person(); if (q) L.push([null, 'd', q]); } return L; };
  const hurt = (m, c, mine, at) => { const from = { x: +m.x, z: +m.z }, me = o.me(), his = m.who === 'p:' + my(); air.hit(at.x, at.z, m.part, his); if (m.who === 'd') { const k = klub(); if (k && k.dancer) k.dancer.hit(m.part, from); return; } const b = his ? me && me.b : (stand().find((q) => q[1] === m.who) || [])[0]; if (b) jab(b, m.part, from); if (his && me) F.ouch(m, o.walk().yaw, { x: from.x - me.b.x, z: from.z - me.b.z }, o.calm()); };
  const F = new Floor({ scene: o.scene, S: () => S, now: () => door.now(), mine: my, body: (id) => { const w = id === my() ? o.me() : crowd.get(id); return w ? w.b : null; }, bodies: () => { const L = [...crowd.W.values()].map((e) => e.w.b), m = o.me(); if (m) L.push(m.b); return L; }, can: o.can, before: o.before, able: o.able, rich: () => { if (purse.gold >= KINDS.coin.v) return true; o.say(t('d_poor')); return false; }, people: () => stand().map(([b, who, q]) => q || personOf(b, who)), folk: () => stand().filter(([b, who]) => b && who[0] !== 'p'), hurt,
    pay: (c) => { const q = purse.drop(c); if (!q) { o.say(t('d_poor')); return null; } money(-c.v, purse.gold, t('d_pocket')); return q; }, send: (m) => act(m.k === 'take' ? { ...m, p: purse.id } : m), ears: { coin: (x, z, k) => o.guests.ears.coin(x, z, k), pat, whiff: air.whiff, tick: air.tick },
    world: Object.assign(houseWorld(H, shut), { shown: (x, z) => { const r = roomAt(H, x, z), v = house.wide; return !r || !v || v.has(r.id); } }) });
  F.come = () => { kept.come(); dirty = true; }; F.changed = () => { kept.note(); dirty = true; }; F.thrown = () => S.L.filter((c) => c.toss && door.now() - c.t < 26).map((c) => ({ i: c.i, b: [c.b[0], c.b[2]], t: c.t + (c.f ? lasts(c.f) - 0.55 : 0) })).filter((c) => door.now() > c.t); F.purse = purse;
  door.on('act', ({ use, msg, id, t: at }) => { if (use !== USE || !msg) return; const r = rule(S, msg, at); if (msg.k === 'drop' && r) { F.dropped(r.c, id); if (r.back && r.back.p === purse.id) o.say(t('d_back')); } else if (msg.k === 'hit') { if (!r || !okHit(msg)) return; F.turned(r, msg, id); } else if (msg.k === 'take' && r) F.taken(r, id); F.changed(); });
  door.on('state', () => { if (!S.L || !S.done) Object.assign(S, start()); F.come(); }); door.on('join', () => kept.note()); door.on('leave', () => kept.note());
  // what the floor owes him goes into his pocket, what he owes the floor is said again; every picture he is in the house (in the town his purse is the town's: town.js)
  F.settle = (dt) => { if ((wait -= dt) < 0) { wait = 5; kept.tell(); } if (dirty) { dirty = false; const r = purse.settle(S); for (const i of r.fix) act({ k: 'take', i, p: purse.id }); if (r.plus) showAt.push([0.42, r.plus]); } if (purse.f.out.length) for (const c of purse.again(performance.now() / 1000, S)) act({ k: 'drop', c }); for (const q of showAt) q[0] -= dt; while (showAt.length && showAt[0][0] <= 0) money(showAt.shift()[1], purse.gold, t('d_pocket')); };
  return F;
}

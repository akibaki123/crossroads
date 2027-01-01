// RECORDS ARE NEVER LOST (his 30 Dec: "can we make sure this dont happen again?"; his 115 in KOŠARKA and two friends' scores had gone). Pure.
// both(old, now): what a browser writes is what it had and what the house says now, never only the second: a house that hasn't been told yet (just joined, a friend's) can't wipe anything.
// parts(v): what a browser brings in goes one coin machine to a message; together with the claw's pile they could pass the 4000 letters the door throws away (door/room.js).
const row = (q) => !!q && typeof q.name === 'string' && Number.isFinite(q.v ?? q.n ?? q.score), num = (q) => q.v ?? q.n ?? q.score, obj = (q) => !!q && typeof q === 'object' && !Array.isArray(q);
export function both(old, now) {
  if (now == null) return old; if (old == null) return now;
  if (Array.isArray(now)) {
    if (!Array.isArray(old) || ![...old, ...now].every(row)) return now;
    const by = new Map(); for (const q of [...old, ...now]) { const k = q.name.toLowerCase(), had = by.get(k); if (!had || num(q) >= num(had)) by.set(k, q); }
    return [...by.values()].sort((a, b) => num(b) - num(a)).slice(0, Math.max(6, old.length, now.length));
  }
  if (!obj(now) || !obj(old)) return now;
  if (row(old) && row(now)) return num(now) >= num(old) ? now : old;
  const out = { ...old }; for (const k in now) out[k] = both(old[k], now[k]); return out;
}
// what this browser remembers and the house doesn't know: said once more, room by room. Asked when he is in, when a state has come, and when he keeps the house himself (the keeper before him may have gone before he heard it)
export function bring(rooms, state, get, act) { for (const [id, r] of rooms) { const K = r.def.keep, v = K && get('keep/' + (K.as || id), null); if (v && JSON.stringify(K.get(state[id])) !== JSON.stringify(v)) for (const m of parts(v)) act(id + '/' + K.use, m); } }
export function parts(v) {
  if (!v || !v.coin) return [v];
  const { coin, ...rest } = v; return [rest, ...Object.entries(coin).map(([id, c]) => ({ k: 'mine', top: [], coin: { [id]: c } }))];
}

// THE CLAW MACHINE as the house knows it (pure: test/house-claw.mjs). The physics runs on everybody's page by itself (machine.js); the house only keeps how the pile LAY the last time it mattered: s, what save() says.
// It goes out the moment he lets the claw down (so every page plays out the very same drop), when that go is over, when he shoves it, and when he walks away in the middle of aiming. Between them only the place he aims
// at travels, as motion (look.js). It doesn't know who plays: whoever comes next finds the pile, the coins and the clock as they were left (his 27 Dec 20:42).
export const MOST = 3900;   // letters a pile may take: the door throws away news of over 4000 (door/room.js)
// The pile made small for the line: tenths of a millimetre, and no speeds for what lies still. Who plays goes on from the packed one too, so what is rounded away is rounded away for everybody.
const I = (v) => Math.round(v * 1e4), O = (v) => v / 1e4, KINDS = ['potato', 'toast', 'egg', 'cone', 'tire', 'sock', 'fish', 'cactus'], NUM = ['cable', 'cableV', 'landCable', 'slack'];
const small = (b, still) => b.slice(0, still ? 7 : 13).map(I), big = (a) => { const b = Array.from({ length: 13 }, (_, i) => O(a[i] || 0)), q = Math.hypot(b[3], b[4], b[5], b[6]) || 1; for (let i = 3; i < 7; i++) b[i] /= q; return b; };
export function pack(d) { const t = {}; for (const k in d.state) t[k] = typeof d.state[k] === 'number' ? O(I(d.state[k])) : d.state[k]; return { v: 1, a: [d.seed, d.nextId, d.claw, d.landed ? 1 : 0, d.wonThisGo], n: NUM.map((k) => I(d[k])), c: [...d.car, ...d.target].map(I), t, h: small(d.head), f: d.fingers.map((b) => small(b)), p: d.prizes.map((p) => [p.id, KINDS.indexOf(p.k), p.n, p.c | p.u << 1 | p.s << 2, I(p.w), ...small(p.b, p.s)]) }; }
export function unpack(m) { const o = { v: 1, seed: m.a[0], nextId: m.a[1], claw: m.a[2], landed: !!m.a[3], wonThisGo: m.a[4], state: { ...m.t }, car: m.c.slice(0, 4).map(O), target: m.c.slice(4).map(O), head: big(m.h), fingers: m.f.map(big), prizes: m.p.map((p) => ({ id: p[0], k: KINDS[p[1]], n: p[2], c: p[3] & 1, u: p[3] >> 1 & 1, s: p[3] >> 2 & 1, w: O(p[4]), b: big(p.slice(5)) })) }; NUM.forEach((k, i) => { o[k] = O(m.n[i]); }); return o; }
export const start = () => ({ s: null, n: 0, by: null });
const fair = (s) => !!s && s.v === 1 && !!s.t && ['a', 'n', 'c', 'h', 'f', 'p'].every((k) => Array.isArray(s[k])) && s.f.length === 3 && s.p.length > 0 && s.p.length < 60 && s.p.every((p) => Array.isArray(p) && KINDS[p[1]]) && JSON.stringify(s).length < MOST;
// m: { k: 'coin' } a coin went in (only what is heard and seen of it) · { k: 'drop' | 'end' | 'bump' | 'off', s } the pile as it is now · { k: 'mine', s } what a browser remembers from the evening before: only where nobody has played yet
export function rule(S, m, id) {
  if (m.k === 'mine') { if (!S.n && !S.s && fair(m.s)) { S.s = m.s; S.n = 1; S.by = null; } return; }
  if ((m.k === 'drop' || m.k === 'end' || m.k === 'bump' || m.k === 'off') && fair(m.s)) { S.s = m.s; S.n++; S.by = id; }
}
export const keep = (S) => (S.s && S.s.t.phase === 'idle' ? { s: S.s } : null);

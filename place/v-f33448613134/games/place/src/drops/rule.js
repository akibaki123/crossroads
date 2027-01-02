// WHAT LIES ON THE FLOOR because somebody dropped it (his 28 Dec 19:01). Pure: no page, no three.js, no clock of its own. The house keeps one of these (state.drops, acts 'house/drop'), the casino town another (keeper.js, S.drops).
//   { L: [{ i: its own name, k: what (KINDS), v: worth, p: whose it was, a: [x y z] out of whose hand, b: [x y z] where it lies, t: when, toss: 1 the guests may run for it, f: the way it flies, while it does (throw.js) }], done: [[i, p, v], ...] }
// done: what lies there no more and who got it ('' nobody: a guest of the house ran off with it). Every thing has a name nobody else's has, and is in L once, or in done, or was never here: the same word said twice, two hands on one
// coin, a keeper who goes, two halves of a house that find each other again: nothing is there twice and nothing is paid twice. Who is paid what is purse.js (the house) and keeper.js (the town).
// A NEW THING TO DROP: a line in KINDS here, a line in LOOKS (look.js), and whoever has it in his hand calls drop(kind) (index.js).
export const KINDS = { coin: { v: 5, r: 0.03, wait: 0.2 } };   // v worth; r how much room it needs on the floor (m); wait: s between two of them out of one hand
export const DROP = { MINE: 40, ALL: 160, DONE: 500, A: 12 };   // of one man's: his oldest goes back into his pocket; of everybody's: no more; how many gone ones are remembered; so many to a message
import { good, lasts } from './throw.js';
const r2 = (v) => Math.round(v * 100) / 100, okId = (s) => typeof s === 'string' && s.length > 3 && s.length < 40, three = (a) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < 5000);
export const start = () => ({ L: [], done: [] });
export const clean = (c, t = -99) => { if (!(c && okId(c.i) && Object.hasOwn(KINDS, c.k) && three(c.a) && three(c.b))) return null; const q = { i: c.i, k: c.k, v: KINDS[c.k].v, p: String(c.p ?? '').slice(0, 40), a: c.a.map(r2), b: c.b.map(r2), t: Math.round(t * 1000) / 1000, toss: c.toss ? 1 : 0 }, f = c.toss && c.f ? good(c.f, q.a, q.b) : null; if (f) q.f = f; return q; };
// s after it left his hand it lies
export const lies = (c) => (c.f ? lasts(c.f) : 0.75);
export const find = (S, i) => S.L.find((c) => c.i === i) || null;
export const known = (S, i) => !!find(S, i) || S.done.some((d) => d[0] === i);
const OLD = 15;
const end = (S, c, p) => { S.L = S.L.filter((q) => q !== c); S.done.push([c.i, p, c.v]); if (S.done.length > DROP.DONE) S.done.splice(0, S.done.length - DROP.DONE); return c; };
// put down. -> null: it has been here already; else { c, back: what went back into his own pocket for it (his oldest; or this very one, where nothing more fits), or null }
export function drop(S, m, t) {
  const c = clean({ ...m, toss: 1 }, t); if (!c || known(S, c.i)) return null; for (const q of S.L) if (q.f && t - q.t > OLD) delete q.f; S.L.push(c);   // (what lies there has no way any more: whoever comes in later is told only where it lies)
  if (S.L.length > DROP.ALL) return { c, back: end(S, c, c.p) };
  const mine = S.L.filter((q) => q.p === c.p); return { c, back: mine.length > DROP.MINE ? end(S, mine[0], c.p) : null };
}
// it has hit somebody, or something in its way that only he who threw it sees: from there on it goes another way (m: { i, p: whose it was, f, b }). Only his own coin, only while it flies. -> the thing, or null
export function turned(S, m, t) { const c = find(S, m.i); if (!c || !c.f || c.p !== String(m.p ?? '') || t - c.t > lasts(c.f) + 1.5 || !three(m.b)) return null; const b = m.b.map(r2), f = good(m.f, c.a, b); if (!f) return null; c.f = f; c.b = b; return c; }
// picked up by p ('': it is gone). -> the thing, or null: somebody was quicker
export const take = (S, i, p) => { const c = find(S, i); return c && end(S, c, String(p ?? '').slice(0, 40)); };
// what another copy of this floor knew: things that lay there, things that were gone
export function bring(S, m) { for (const d of Array.isArray(m.D) ? m.D : []) { if (!Array.isArray(d) || !okId(d[0])) continue; const c = find(S, d[0]); if (c) end(S, c, String(d[1] ?? '')); else if (!known(S, d[0])) { S.done.push([d[0], String(d[1] ?? '').slice(0, 40), d[2] | 0]); } } let n = 0; for (const q of Array.isArray(m.L) ? m.L : []) { const c = clean(q); if (c && !known(S, c.i) && S.L.length < DROP.ALL * 2) { c.toss = 0; delete c.f; S.L.push(c); n++; } } return n; }
export function rule(S, m, t) { if (m.k === 'drop') return drop(S, m.c, t); if (m.k === 'take') return take(S, m.i, m.p); if (m.k === 'hit') return turned(S, m, t); if (m.k === 'bring') return bring(S, m); return null; }
// what a copy `was` knew that S doesn't, as messages for `bring`
export function missing(was, S) {
  const L = was.L.filter((c) => !known(S, c.i)), D = was.done.filter((d) => find(S, d[0])), out = [];
  for (let k = 0; k < Math.max(L.length, D.length); k += DROP.A) out.push({ k: 'bring', L: L.slice(k, k + DROP.A).map(({ f, ...c }) => c), D: D.slice(k, k + DROP.A) }); return out;
}
// THE FLOOR OUTLIVES THE EVENING: whoever is the last one in keeps it in his browser and brings it along the next time. Only the last one: with somebody else still there it may be picked up behind his back.
//   o: { get(), set(v | null), alone(), S(), act(m) }
export class Kept {
  constructor(o) { this.o = o; this.was = start(); this.said = ''; }
  // in, or in again with another copy: what I knew and it doesn't is told to it
  come() { for (const m of missing(this.was, this.o.S())) this.o.act(m); this.up = true; this.tell(); this.note(); }
  old() { const v = this.o.get(); return v && Array.isArray(v.L) && Array.isArray(v.done) ? v : null; }
  // what I kept and nobody here has yet (said again till it is there). -> is there anything
  tell() { const v = this.old(), L = v ? missing(v, this.o.S()).filter((m) => m.L.length) : []; for (const m of L) this.o.act(m); return L.length > 0; }
  note() {
    const S = this.o.S(); this.was = { L: S.L.slice(), done: S.done.slice() }; if (!this.up || this.busy) return; const v = this.o.alone() ? { L: S.L, done: S.done.slice(-60) } : null, k = JSON.stringify(v); if (k === this.said) return;
    { this.busy = true; const o = this.old(), wait = () => o && missing(o, S).some((m) => m.L.length); if (wait() && v) this.tell(); this.busy = false; if (wait()) return; } this.said = JSON.stringify(v); this.o.set(v && v.L.length ? v : null); this.was = { L: S.L.slice(), done: S.done.slice() };   // (never written over before the others have what is in it)
  }
}

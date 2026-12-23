// WHO RIDES, WHEN, AND WHO SLEEPS IT OFF. Pure and plain: the hall's `state().bench` and the only thing that changes it, in the keeper's order, the same on every screen.
//   on: { k0: { id, r } } who sits where and whether his page has the outside standing; first: when the first of them sat; go: when it goes (null: not yet); n: how many times it went
//   nap: { 0: { id, at } } who lies in which spot of the place they wake in (nap.js), since when
// Nothing moves over the line but this: where the bench is, is a sum of `go` and the clock (way.js).
import { wayOf } from './ways.js';
export const STILL = 1.9, WAIT = 12, LATE = 0.35, HOME = 3.4, SPOTS = 3;   // s of nothing; how long the slowest page is waited for; from the last page ready to the wall; how long a bench nobody is on takes to come back; how many can lie there
export const start = () => ({ on: {}, first: null, go: null, n: 0, nap: {} });
const wayS = (S) => wayOf(S.n), total = (S) => { const w = wayS(S); return w ? w.total : 0; }, cut = (S) => { const w = wayS(S); return w ? w.T.cut : 0; };
// where the bench is now: { k: 'home' | 'still' | 'away', t: seconds since the wall began to open }
export function phase(S, now) { if (!S || S.first == null) return { k: 'home', t: -1 }; if (S.go == null || now < S.go) return { k: 'still', t: S.go == null ? -9 : now - S.go }; const t = now - S.go; return t < total(S) ? { k: 'away', t } : { k: 'home', t: -1 }; }
export const riders = (S) => Object.values(S.on);
const over = (S, t) => S.go != null && t >= S.go + cut(S);
// the spot he will wake in: his own seat's, or the next one free
export function spotFor(S, seat, id) { const k0 = +seat[1] % SPOTS, busy = (i) => S.nap[i] && S.nap[i].id !== id; for (let i = 0; i < SPOTS; i++) if (!busy((k0 + i) % SPOTS)) return (k0 + i) % SPOTS; return k0; }
// who is on the bench, and who sleeps, this moment (the ride's end is nobody's message: everybody's clock says it)
export function who(S, now) { if (!over(S, now)) return S; const q = { ...S, on: {}, nap: { ...S.nap } }; for (const k of Object.keys(S.on).sort()) q.nap[spotFor(q, k, S.on[k].id)] = { id: S.on[k].id, at: S.go + cut(S) }; return q; }
export function rule(S, seat, m, id, t) {
  if (!m || typeof m !== 'object') return; if (over(S, t)) { const q = who(S, t); S.on = {}; S.nap = q.nap; if (t >= S.go + total(S)) S.first = S.go = null; }
  const away = S.go != null && t >= S.go, off = (w) => { let n = null; for (const k in S.on) if (S.on[k].id === w) { delete S.on[k]; n = k; } return n; }, wake = (w) => { for (const k in S.nap) if (S.nap[k].id === w) delete S.nap[k]; };
  if (m.k === 'sit') { if (!/^k[0-2]$/.test(seat) || away || (S.on[seat] && S.on[seat].id !== id)) return; off(id); wake(id); S.on[seat] = { id, r: m.r ? 1 : 0 }; if (S.first == null) { S.first = t; S.n++; } plan(S, t); }
  else if (m.k === 'ready') { let had = false; for (const k in S.on) if (S.on[k].id === id && !S.on[k].r) { S.on[k].r = 1; had = true; } if (had && !away && S.first != null) plan(S, t); }
  else if (m.k === 'force') { if (!away && S.first != null && S.go == null && t >= S.first + WAIT) S.go = t + LATE; }   // (one page never got it ready: the others don't sit there all night)
  else if (m.k === 'wake') wake(id);
  else if (m.k === 'up' || m.k === 'lost') {
    const w = m.k === 'up' ? id : m.id; if (m.k === 'lost') wake(w); const k = off(w); if (k == null) return; if (away && m.k === 'up') S.nap[spotFor(S, k, w)] = { id: w, at: t };   // (out of the middle of it: he wakes, as everybody does)
    if (riders(S).length) { if (!away && S.first != null) plan(S, t); return; } if (!away) S.first = S.go = null; else S.go = Math.min(S.go, t - (total(S) - HOME));   // (nobody left on it: it comes home, there is nothing to see in there)
  }
}
function plan(S, t) { if (riders(S).some((q) => !q.r)) { S.go = null; return; } if (S.go == null) S.go = Math.max(S.first + STILL, S.first === t ? 0 : t + LATE); }

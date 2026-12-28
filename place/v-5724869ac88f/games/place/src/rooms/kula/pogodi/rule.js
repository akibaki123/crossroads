// OUR OWN GEOGUESSR, the rule (Akiman, 27 Dec: "a big world in the middle, you can play GeoGuessr there for free, our version"; "we only ever do the no move challenge"). Pure: no three.js, no page (the check reads it).
// Every page runs it on the same acts in the same order; what only the clock does (a place that runs out, the answer that ends) is worked out from the clock, never sent: `at(G, t)` is how the game stands at t.
// WHERE A PLACE IS IS NEVER SENT: only the photo's own number; each page finds the spot in its own copy of the list. A pin travels (so it counts even if its owner's page dies), the screen shows it only with the answer.
export const PLAY = {
  PLACES: 5,       // places in a game
  OPEN: 2.9,       // s: the photo comes up over what was there
  LEAD: 1.9,       // s of that before the clock runs
  TIME: 60,        // s a place
  LAST: 15,        // s the others have once somebody has locked
  WAIT: 7,         // s at most for everybody's photo
  ANSWER: 12, READ: 3.2,   // s the answer stands; so long at least when everybody presses on
  SPARE: 5,        // others kept ready for each place, if a photo fails or somebody has seen it
  END: 24,         // s the result stands and E begins the next game
};
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n), ID = /^[0-9a-f-]{36}$/, hex = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#ffc040');
// colours nobody mixes up on the globe; a person has his own unless somebody before him has nearly the same
const SPARES = ['#ffd23f', '#3fd0ff', '#ff5a4a', '#6be36b', '#d78bff', '#ff9a3c', '#ffffff', '#5a86ff', '#ff7ac0', '#22c9a5'], rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), apart = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export function colour(want, taken) { want = hex(want); for (const c of [want, ...SPARES]) if (taken.every((q) => apart(c, q) > 90)) return c; return want; }

const newRound = (p, from) => ({ p, from, t: 0, end: 0, until: 0, pins: {}, lock: {}, next: {} });
// who is waited for in round i: is here, was here when it began, and didn't let a whole place go by without a pin
export const waited = (G, i) => G.L.filter((p) => !p.out && p.from <= i && !p.idle);
const top = (o) => Math.max(...Object.values(o));

// brings G to what it is at t. Only ever called on the shared state when an act comes (every page then at the same t), else on a copy
export function settle(G, t) {
  for (let n = 0; n < 40; n++) {
    if (G.over) return G; const i = G.R.length - 1, r = G.R[i], W = waited(G, i);
    if (!r.t) { const has = G.rdy[r.p] || {}, all = W.length && W.every((p) => has[p.id]); if (all && t >= r.from) r.t = Math.max(r.from, ...W.map((p) => has[p.id])); else if (t >= r.from + PLAY.WAIT) r.t = r.from + PLAY.WAIT; else return G; }
    if (!r.end) { let e = r.t + PLAY.LEAD + PLAY.TIME; const L = Object.values(r.lock); if (L.length) { e = Math.min(e, Math.min(...L) + PLAY.LAST); if (W.every((p) => r.lock[p.id])) e = Math.min(e, Math.max(top(r.lock), r.gone || 0)); } if (t < e) return G; r.end = e; r.until = e + PLAY.ANSWER; for (const p of G.L) if (p.from <= i && !p.out && !r.pins[p.id]) p.idle = true; }
    { const N = W.length ? W : G.L.filter((p) => !p.out && p.from <= i); if (N.length && N.every((p) => r.next[p.id])) r.until = Math.min(r.until, Math.max(r.end + PLAY.READ, top(r.next))); }
    if (t < r.until) return G; if (G.R.length >= PLAY.PLACES) { G.over = r.until; return G; } G.R.push(newRound(G.P[G.R.length], r.until));
  }
  return G;
}
// the moment something changes by itself next (so a page needn't work it out in every picture)
export function until(G) { if (!G || G.over) return Infinity; const r = G.R[G.R.length - 1]; if (!r.t) return r.from + (Object.keys(G.rdy[r.p] || {}).length ? 0 : PLAY.WAIT); if (!r.end) { const L = Object.values(r.lock); return Math.min(r.t + PLAY.LEAD + PLAY.TIME, L.length ? Math.min(...L) + PLAY.LAST : Infinity); } return r.until; }
export function at(G, t) { return G && settle(JSON.parse(JSON.stringify(G)), t); }
export const running = (G, t) => !!G && !at(G, t).over;

// what the clock on the screen says: 1 .. 0 of a whole minute, and seconds left; null: no clock now
export function clock(G, t) { const r = G && !G.over && G.R[G.R.length - 1]; if (!r || !r.t || r.end) return null; const L = Object.values(r.lock), e = Math.min(r.t + PLAY.LEAD + PLAY.TIME, L.length ? Math.min(...L) + PLAY.LAST : Infinity), left = Math.max(0, Math.min(PLAY.TIME, e - t)); return { left, k: left / PLAY.TIME, hurry: L.length > 0 }; }

// G: null or { n, by, t0, P: the five photos, S: spares for each, L: who is in it, R: the rounds so far, rdy: whose photo is there since when, over }
// home: how long the room needs to come back to the Earth first (the lever stands further out)
export function rule(s, m, who, t, home = 0) {
  let G = s.geo; if (G) settle(G, t);
  if (m.k === 'start') {
    if (G && !G.over) return; const P = m.P, S = m.S; if (!Array.isArray(P) || P.length !== PLAY.PLACES || !P.every((p) => ID.test(p)) || new Set(P).size !== P.length || !Array.isArray(S)) return;
    const L = [], ids = new Set(); for (const p of Array.isArray(m.L) ? m.L.slice(0, 24) : []) { const id = clean(p && p.id, 80); if (!id || ids.has(id)) continue; ids.add(id); L.push({ id, n: clean(p.n, 14), c: colour(p.c, L.map((q) => q.c)), from: 0 }); } if (!ids.has(who)) return;
    s.geo = { n: (G ? G.n : 0) + 1, by: who, t0: t, P: [...P], S: P.map((_, i) => (Array.isArray(S[i]) ? S[i].filter((p) => ID.test(p) && !P.includes(p)).slice(0, PLAY.SPARE) : [])), L, R: [newRound(P[0], t + home)], rdy: {}, over: 0 }; return;
  }
  if (!G) return; if (m.k === 'close') { if (G.over || m.n === G.n) s.geo = null; return; } if (G.over) return;
  const i = G.R.length - 1, r = G.R[i], me = G.L.find((p) => p.id === who);
  if (m.k === 'in') { if (me) { if (me.out) { me.out = 0; me.idle = false; me.from = Math.max(me.from, i + (r.t ? 1 : 0)); } } else if (G.L.length < 24) G.L.push({ id: who, n: clean(m.n, 14), c: colour(m.c, G.L.map((q) => q.c)), from: i + (r.t ? 1 : 0) }); }
  // somebody is gone (his page says so, or the first of those still here): nobody waits for him
  else if (m.k === 'out') { const p = G.L.find((q) => q.id === (m.id || who)); if (p && !p.out) { p.out = t; r.gone = t; if (!G.L.some((q) => !q.out)) { s.geo = null; return; } } }
  else if (m.k === 'ready') { if (typeof m.p === 'string' && G.P.includes(m.p)) (G.rdy[m.p] = G.rdy[m.p] || {})[who] = t; }
  // a photo that didn't come (to anybody), or one somebody has seen before: the next spare takes its place, before it is shown or, if it failed, also while it runs
  else if (m.k === 'swap') { const j = G.P.indexOf(m.p); if (j < i || !G.S[j] || !G.S[j].length || !me) return; if (j === i && r.t && (m.why !== 'fail' || r.end)) return; if (m.why === 'fail') { me.miss = (me.miss || 0) + 1; if (me.miss > 6) return; } /* (whose own line is dead doesn't use up everybody's) */ const p = G.S[j].shift(); delete G.rdy[m.p]; G.P[j] = p; if (j === i) G.R[i] = newRound(p, Math.max(t, r.from)); }
  else if (m.k === 'pin') { if (!me || me.from > i || !r.t || r.end || r.lock[who] || m.p !== r.p || !Number.isFinite(m.lat) || !Number.isFinite(m.lon)) return; r.pins[who] = [Math.max(-90, Math.min(90, +m.lat)), ((+m.lon + 540) % 360) - 180]; me.idle = false; me.out = 0; }
  else if (m.k === 'lock') { if (me && r.pins[who] && !r.lock[who] && !r.end && m.p === r.p) r.lock[who] = t; }
  else if (m.k === 'next') { if (me && r.end && m.p === r.p) r.next[who] = t; }
  else return; settle(G, t);
}

// --- points: as the real one's map of the world
const RAD = Math.PI / 180;
export function km(a, b, c, d) { const x = Math.sin((c - a) * RAD / 2), y = Math.sin((d - b) * RAD / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a * RAD) * Math.cos(c * RAD) * y * y))); }
export const HIT = 5;   // km: so near is a hit
export const points = (d) => (d == null ? 0 : d <= HIT ? 5000 : Math.round(5000 * Math.exp(-d / 2000)));
// what everybody has made of round i, best first. where(id) -> [lat, lon] | null
export function score(G, i, where) { const r = G.R[i], w = r && where(r.p); return G.L.filter((p) => r.pins[p.id] || (p.from <= i && G.R.some((q) => q.pins[p.id]))).map((p) => { const q = r.pins[p.id], d = q && w ? km(q[0], q[1], w[0], w[1]) : null; return { ...p, pin: q || null, km: d, pts: points(d) }; }).sort((a, b) => b.pts - a.pts || (a.km ?? 1e9) - (b.km ?? 1e9)); }
export function table(G, where, upto = G.R.length - 1) { const T = new Map(G.L.map((p) => [p.id, { ...p, sum: 0, each: [] }])); for (let i = 0; i <= upto; i++) for (const q of score(G, i, where)) { const e = T.get(q.id); e.sum += q.pts; e.each[i] = q.pts; } return [...T.values()].filter((p) => G.R.some((r) => r.pins[p.id])).sort((a, b) => b.sum - a.sum); }

// --- WHICH PLACES. list: places.json; not(id): seen or marked bad by who picks. Easier first; five countries, not all in one part of the world; a country with few photos comes less often than one with many, but not by as much
export const MIX = [1, 1, 2, 2, 3];
export function pick(list, not, rnd = Math.random) {
  const F = list.fields, I = F.indexOf('id'), C = F.indexOf('country'), D = F.indexOf('difficulty'), used = new Set(), lands = new Set(), conts = {}; const cont = (c) => (list.countries[c] || {}).continent || '?';
  const one = (d, strict) => { let L = list.places.filter((p) => !used.has(p[I]) && !not(p[I])); if (!L.length) return null; for (const f of [(p) => p[D] === d, ...(strict > 0 ? [(p) => !lands.has(p[C])] : []), ...(strict > 1 ? [(p) => (conts[cont(p[C])] || 0) < 2] : [])]) { const q = L.filter(f); if (q.length) L = q; }
    const by = new Map(); for (const p of L) by.has(p[C]) ? by.get(p[C]).push(p) : by.set(p[C], [p]); let sum = 0; const W = [...by].map(([, q]) => (sum += Math.sqrt(q.length))), x = rnd() * sum, q = [...by.values()][Math.max(0, W.findIndex((w) => w >= x))], p = q[(rnd() * q.length) | 0]; used.add(p[I]); return p; };
  const P = MIX.map((d) => { const p = one(d, 2); if (p) { lands.add(p[C]); conts[cont(p[C])] = (conts[cont(p[C])] || 0) + 1; } return p && p[I]; }); if (P.some((p) => !p)) return null;
  const S = MIX.map((d) => Array.from({ length: PLAY.SPARE }, () => one(d, 1)).filter(Boolean).map((p) => p[I])); return { P, S };
}
